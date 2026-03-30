<?php
require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(405, ['error' => 'Method not allowed']);
}

$input = getInput();
$roomCode = strtoupper(trim($input['room_code'] ?? ''));
$playerName = trim($input['player_name'] ?? '');

if (empty($playerName) || mb_strlen($playerName) > 20) {
    jsonResponse(400, ['error' => 'Tên hiển thị không hợp lệ']);
}
if (empty($roomCode) || strlen($roomCode) !== 6) {
    jsonResponse(400, ['error' => 'Mã phòng không hợp lệ']);
}

$db = getDB();
$stmt = $db->prepare('SELECT * FROM rooms WHERE room_code = ?');
$stmt->execute([$roomCode]);
$room = $stmt->fetch();

if (!$room) {
    jsonResponse(404, ['error' => 'Không tìm thấy phòng với mã này']);
}

$gameConfig = json_decode($room['game_config'], true) ?: [];

// Reconnect player 1
if ($room['player1_token'] && $room['player1_name'] === $playerName) {
    $stmt = $db->prepare('UPDATE rooms SET player1_last_seen = NOW(), player1_connected = 1 WHERE room_code = ?');
    $stmt->execute([$roomCode]);
    jsonResponse(200, [
        'success' => true, 'room_code' => $roomCode,
        'player_token' => $room['player1_token'], 'player_number' => 1,
        'game_config' => $gameConfig, 'game_type' => $room['game_type'], 'reconnected' => true,
    ]);
}

// Reconnect player 2
if ($room['player2_token'] && $room['player2_name'] === $playerName) {
    $stmt = $db->prepare('UPDATE rooms SET player2_last_seen = NOW(), player2_connected = 1 WHERE room_code = ?');
    $stmt->execute([$roomCode]);
    jsonResponse(200, [
        'success' => true, 'room_code' => $roomCode,
        'player_token' => $room['player2_token'], 'player_number' => 2,
        'game_config' => $gameConfig, 'game_type' => $room['game_type'], 'reconnected' => true,
    ]);
}

// New player joining waiting room
if ($room['status'] === 'waiting' && $room['player2_name'] === null) {
    $playerToken = generateToken();
    $stmt = $db->prepare('UPDATE rooms SET
        player2_name = ?, player2_token = ?,
        player2_last_seen = NOW(), player2_connected = 1,
        status = "playing"
        WHERE room_code = ? AND player2_name IS NULL');
    $stmt->execute([$playerName, $playerToken, $roomCode]);

    if ($stmt->rowCount() === 0) {
        jsonResponse(400, ['error' => 'Phòng đã đầy']);
    }

    jsonResponse(200, [
        'success' => true, 'room_code' => $roomCode,
        'player_token' => $playerToken, 'player_number' => 2,
        'game_config' => $gameConfig, 'game_type' => $room['game_type'],
        'opponent_name' => $room['player1_name'],
    ]);
}

// Replace disconnected player 2
if ($room['player2_name'] !== null && (int)$room['player2_connected'] === 0) {
    loadGameLogic($room['game_type']);
    $playerToken = generateToken();
    $newStatus = $room['status'] === 'finished' ? 'playing' : $room['status'];
    $gameData = $room['status'] === 'finished' ? json_encode(gameInitData($gameConfig)) : $room['game_data'];

    $stmt = $db->prepare('UPDATE rooms SET
        player2_name = ?, player2_token = ?,
        player2_last_seen = NOW(), player2_connected = 1,
        status = ?, game_data = ?, current_turn = 1, winner = 0, last_move_data = NULL
        WHERE room_code = ?');
    $stmt->execute([$playerName, $playerToken, $newStatus, $gameData, $roomCode]);

    jsonResponse(200, [
        'success' => true, 'room_code' => $roomCode,
        'player_token' => $playerToken, 'player_number' => 2,
        'game_config' => $gameConfig, 'game_type' => $room['game_type'],
        'opponent_name' => $room['player1_name'],
    ]);
}

jsonResponse(400, ['error' => 'Phòng đã đầy']);
