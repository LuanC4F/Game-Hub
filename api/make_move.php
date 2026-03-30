<?php
require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(405, ['error' => 'Method not allowed']);
}

$input = getInput();
$roomCode = strtoupper(trim($input['room_code'] ?? ''));
$playerToken = trim($input['player_token'] ?? '');
$moveData = $input['move_data'] ?? null;

if (empty($roomCode) || empty($playerToken) || $moveData === null) {
    jsonResponse(400, ['error' => 'Missing parameters']);
}

$db = getDB();
$stmt = $db->prepare('SELECT * FROM rooms WHERE room_code = ? FOR UPDATE');
$stmt->execute([$roomCode]);
$room = $stmt->fetch();

if (!$room) jsonResponse(404, ['error' => 'Phòng không tồn tại']);

$playerNum = getPlayerNumber($room, $playerToken);
if ($playerNum === 0) jsonResponse(403, ['error' => 'Token không hợp lệ']);
if ($room['status'] !== 'playing') jsonResponse(400, ['error' => 'Game chưa bắt đầu hoặc đã kết thúc']);
if ((int)$room['current_turn'] !== $playerNum) jsonResponse(400, ['error' => 'Chưa đến lượt của bạn']);

// Load game logic
loadGameLogic($room['game_type']);

$gameData = json_decode($room['game_data'], true);
$gameConfig = json_decode($room['game_config'], true) ?: [];

// Validate move
if (!gameValidateMove($gameData, $moveData, $playerNum, $gameConfig)) {
    jsonResponse(400, ['error' => 'Nước đi không hợp lệ']);
}

// Apply move
$gameData = gameApplyMove($gameData, $moveData, $playerNum, $gameConfig);

$nextTurn = $playerNum === 1 ? 2 : 1;
$winner = 0;
$status = 'playing';

// Check win
if (gameCheckWin($gameData, $moveData, $playerNum, $gameConfig)) {
    $winner = $playerNum;
    $status = 'finished';
}

// Check draw
if ($winner === 0 && gameCheckDraw($gameData, $gameConfig)) {
    $status = 'finished';
}

$stmt = $db->prepare('UPDATE rooms SET
    game_data = ?, current_turn = ?, winner = ?,
    status = ?, last_move_data = ?, updated_at = NOW()
    WHERE room_code = ?');
$stmt->execute([json_encode($gameData), $nextTurn, $winner, $status, json_encode($moveData), $roomCode]);

jsonResponse(200, [
    'success' => true,
    'game_data' => $gameData,
    'current_turn' => $nextTurn,
    'winner' => $winner,
    'status' => $status,
    'last_move_data' => $moveData,
    'is_draw' => ($status === 'finished' && $winner === 0),
]);
