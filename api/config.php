<?php
header('Content-Type: application/json; charset=utf-8');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

// ====== DATABASE CONFIG ======
define('DB_HOST', 'localhost');
define('DB_NAME', 'lrofhpxy_mongtroikhongmua');
define('DB_USER', 'lrofhpxy_mongtroikhongmua');
define('DB_PASS', 'KBLCheCwTamnpxgCRaMr');
// =============================

function getDB() {
    static $pdo = null;
    if ($pdo === null) {
        try {
            $pdo = new PDO(
                'mysql:host=' . DB_HOST . ';dbname=' . DB_NAME . ';charset=utf8mb4',
                DB_USER, DB_PASS,
                [
                    PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION,
                    PDO::ATTR_DEFAULT_FETCH_MODE => PDO::FETCH_ASSOC,
                    PDO::ATTR_EMULATE_PREPARES => false,
                ]
            );
        } catch (PDOException $e) {
            jsonResponse(500, ['error' => 'Database connection failed']);
        }
    }
    return $pdo;
}

function jsonResponse($code, $data) {
    http_response_code($code);
    echo json_encode($data, JSON_UNESCAPED_UNICODE);
    exit();
}

function getInput() {
    $json = file_get_contents('php://input');
    $data = json_decode($json, true);
    return $data ?? $_POST;
}

function generateRoomCode($length = 6) {
    $chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    $code = '';
    for ($i = 0; $i < $length; $i++) {
        $code .= $chars[random_int(0, strlen($chars) - 1)];
    }
    return $code;
}

function generateToken() {
    return bin2hex(random_bytes(32));
}

function getPlayerNumber($room, $token) {
    if ($room['player1_token'] === $token) return 1;
    if ($room['player2_token'] === $token) return 2;
    return 0;
}

function loadGameLogic($gameType) {
    $safe = preg_replace('/[^a-z0-9_-]/', '', strtolower($gameType));
    $file = __DIR__ . "/../games/{$safe}/logic.php";
    if (!file_exists($file)) {
        jsonResponse(400, ['error' => "Game '{$gameType}' không tồn tại"]);
    }
    require_once $file;
}

function cleanupStaleRooms() {
    if (random_int(1, 5) > 1) return;
    $db = getDB();
    $db->exec("DELETE FROM rooms WHERE
        player2_name IS NOT NULL AND
        player1_last_seen < DATE_SUB(NOW(), INTERVAL 5 MINUTE) AND
        player2_last_seen < DATE_SUB(NOW(), INTERVAL 5 MINUTE)");
    $db->exec("DELETE FROM rooms WHERE
        status = 'waiting' AND created_at < DATE_SUB(NOW(), INTERVAL 30 MINUTE)");
    $db->exec("DELETE FROM rooms WHERE
        created_at < DATE_SUB(NOW(), INTERVAL 24 HOUR)");
}

cleanupStaleRooms();
