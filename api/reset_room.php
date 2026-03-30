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

if (!$room) jsonResponse(404, ['error' => 'Phòng không tồn tại']);

$playerNum = getPlayerNumber($room, $playerToken);
if ($playerNum === 0) jsonResponse(403, ['error' => 'Token không hợp lệ']);

if ($room['status'] === 'playing') {
    jsonResponse(200, ['success' => true, 'already_reset' => true]);
}

if ($room['status'] !== 'finished') {
    jsonResponse(400, ['error' => 'Game chưa kết thúc']);
}

loadGameLogic($room['game_type']);
$gameConfig = json_decode($room['game_config'], true) ?: [];
$newData = json_encode(gameInitData($gameConfig));

$stmt = $db->prepare('UPDATE rooms SET
    game_data = ?, current_turn = 1, winner = 0,
    status = "playing", last_move_data = NULL, updated_at = NOW()
    WHERE room_code = ?');
$stmt->execute([$newData, $roomCode]);

jsonResponse(200, ['success' => true, 'game_config' => $gameConfig]);
