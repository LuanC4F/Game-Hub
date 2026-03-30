<?php
require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(405, ['error' => 'Method not allowed']);
}

$input = getInput();
$roomCode = strtoupper(trim($input['room_code'] ?? ''));
$playerToken = trim($input['player_token'] ?? '');

if (empty($roomCode) || empty($playerToken)) {
    jsonResponse(400, ['error' => 'Missing parameters']);
}

$db = getDB();
$stmt = $db->prepare('SELECT * FROM rooms WHERE room_code = ?');
$stmt->execute([$roomCode]);
$room = $stmt->fetch();

if (!$room) {
    jsonResponse(404, ['error' => 'Phòng không tồn tại']);
}

$playerNum = getPlayerNumber($room, $playerToken);
if ($playerNum === 0) {
    jsonResponse(403, ['error' => 'Token không hợp lệ']);
}

// Mark player as disconnected
$connField = "player{$playerNum}_connected";
$stmt = $db->prepare("UPDATE rooms SET {$connField} = 0 WHERE room_code = ?");
$stmt->execute([$roomCode]);

// Check if both players have left
$stmt = $db->prepare('SELECT * FROM rooms WHERE room_code = ?');
$stmt->execute([$roomCode]);
$room = $stmt->fetch();

$p1Gone = !$room['player1_connected'];
$p2Gone = !$room['player2_connected'] || $room['player2_name'] === null;

if ($p1Gone && $p2Gone) {
    $stmt = $db->prepare('DELETE FROM rooms WHERE room_code = ?');
    $stmt->execute([$roomCode]);
}

jsonResponse(200, ['success' => true]);
