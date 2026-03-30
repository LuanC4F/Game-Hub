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

if ($room['status'] !== 'playing') {
    jsonResponse(400, ['error' => 'Game không trong trạng thái chơi']);
}

// Player surrenders - opponent wins
$winner = $playerNum === 1 ? 2 : 1;

$stmt = $db->prepare('UPDATE rooms SET winner = ?, status = "finished" WHERE room_code = ?');
$stmt->execute([$winner, $roomCode]);

jsonResponse(200, [
    'success' => true,
    'winner' => $winner,
]);
