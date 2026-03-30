<?php
/**
 * [GAME_NAME] — Game Backend Logic Template
 * Copy this file and modify for your game.
 * See GAME_DEV_SPEC.md for full documentation.
 *
 * ALL 5 functions below are REQUIRED.
 * $config = decoded JSON from game_config column (e.g. ['board_size' => 8])
 * $data   = decoded JSON from game_data column (your game state)
 * $move   = decoded JSON from client's moveData
 * $player = 1 or 2
 */

function gameInitData($config) {
    // TODO: Return initial game state
    // Example for grid game:
    // $size = (int)($config['board_size'] ?? 8);
    // return array_fill(0, $size, array_fill(0, $size, 0));
    return [];
}

function gameValidateMove($data, $move, $player, $config) {
    // TODO: Return true if the move is valid
    return false;
}

function gameApplyMove($data, $move, $player, $config) {
    // TODO: Apply the move to game state and return updated state
    return $data;
}

function gameCheckWin($data, $move, $player, $config) {
    // TODO: Return true if this player wins after the move
    return false;
}

function gameCheckDraw($data, $config) {
    // TODO: Return true if game is a draw
    return false;
}
