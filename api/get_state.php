<?php
require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'GET') {
    jsonResponse(405, ['error' => 'Method not allowed']);
}

$roomCode = strtoupper(trim($_GET['room_code'] ?? ''));
$playerToken = trim($_GET['player_token'] ?? '');

if (empty($roomCode) || empty($playerToken)) {
    jsonResponse(400, ['error' => 'Missing parameters']);
}

$db = getDB();
$stmt = $db->prepare('SELECT * FROM rooms WHERE room_code = ?');
$stmt->execute([$roomCode]);
$room = $stmt->fetch();

if (!$room) {
    jsonResponse(404, ['error' => 'room_not_found']);
}

$playerNum = getPlayerNumber($room, $playerToken);
if ($playerNum === 0) {
    jsonResponse(403, ['error' => 'invalid_token']);
}

// Update heartbeat
$field = $playerNum === 1 ? 'player1_last_seen' : 'player2_last_seen';
$connField = $playerNum === 1 ? 'player1_connected' : 'player2_connected';
$stmt = $db->prepare("UPDATE rooms SET {$field} = NOW(), {$connField} = 1 WHERE room_code = ?");
$stmt->execute([$roomCode]);

// Check opponent connectivity
$oppNum = $playerNum === 1 ? 2 : 1;
$oppConnected = true;
$oppLastSeen = $room["player{$oppNum}_last_seen"];
if ($oppLastSeen) {
    $oppConnected = (time() - strtotime($oppLastSeen)) < 15;
}

$gameData = json_decode($room['game_data'], true);
$gameConfig = json_decode($room['game_config'], true) ?: [];
$lastMoveData = $room['last_move_data'] ? json_decode($room['last_move_data'], true) : null;

// Check draw via game logic
$isDraw = false;
if ((int)$room['winner'] === 0 && $room['status'] === 'playing') {
    $gameType = $room['game_type'];
    $logicFile = __DIR__ . "/../games/{$gameType}/logic.php";
    if (file_exists($logicFile)) {
        require_once $logicFile;
        if (function_exists('gameCheckDraw')) {
            $isDraw = gameCheckDraw($gameData, $gameConfig);
        }
    }
}

jsonResponse(200, [
    'status' => $room['status'],
    'game_type' => $room['game_type'],
    'game_data' => $gameData,
    'game_config' => $gameConfig,
    'current_turn' => (int)$room['current_turn'],
    'winner' => (int)$room['winner'],
    'last_move_data' => $lastMoveData,
    'player_number' => $playerNum,
    'player1_name' => $room['player1_name'],
    'player2_name' => $room['player2_name'],
    'opponent_connected' => $oppConnected,
    'is_draw' => $isDraw,
]);
