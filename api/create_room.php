<?php
require_once __DIR__ . '/config.php';

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    jsonResponse(405, ['error' => 'Method not allowed']);
}

$input = getInput();
$playerName = trim($input['player_name'] ?? '');
$gameType = trim($input['game_type'] ?? '');
$gameConfig = $input['game_config'] ?? [];

if (empty($playerName) || mb_strlen($playerName) > 20) {
    jsonResponse(400, ['error' => 'Tên hiển thị không hợp lệ (1-20 ký tự)']);
}
if (empty($gameType)) {
    jsonResponse(400, ['error' => 'Chưa chọn game']);
}

// Load game logic and init game data
loadGameLogic($gameType);
$gameData = json_encode(gameInitData($gameConfig));

$db = getDB();
$roomCode = '';
for ($i = 0; $i < 10; $i++) {
    $code = generateRoomCode();
    $stmt = $db->prepare('SELECT COUNT(*) FROM rooms WHERE room_code = ?');
    $stmt->execute([$code]);
    if ($stmt->fetchColumn() == 0) { $roomCode = $code; break; }
}

if (empty($roomCode)) {
    jsonResponse(500, ['error' => 'Không thể tạo mã phòng']);
}

$playerToken = generateToken();

$stmt = $db->prepare('INSERT INTO rooms
    (room_code, game_type, status, game_config, game_data, current_turn, winner,
     player1_name, player1_token, player1_last_seen, player1_connected)
    VALUES (?, ?, "waiting", ?, ?, 1, 0, ?, ?, NOW(), 1)');
$stmt->execute([$roomCode, $gameType, json_encode($gameConfig), $gameData, $playerName, $playerToken]);

jsonResponse(200, [
    'success' => true,
    'room_code' => $roomCode,
    'player_token' => $playerToken,
    'player_number' => 1,
    'game_config' => $gameConfig,
]);
