<?php
/**
 * Caro (Gomoku) - Game Logic Plugin
 * Implements 5 required functions for PlayDuo game system.
 *
 * Config: { board_size: 10|15|20|50 }
 * Data: 2D array [row][col] = 0|1|2
 * Move: { x: row, y: col }
 * Rules: Exactly 5 in a row wins. Blocked both ends = no win. Overline (6+) = no win.
 */

function gameInitData($config) {
    $size = (int)($config['board_size'] ?? 15);
    $board = [];
    for ($i = 0; $i < $size; $i++) {
        $board[] = array_fill(0, $size, 0);
    }
    return $board;
}

function gameValidateMove($data, $move, $player, $config) {
    $size = (int)($config['board_size'] ?? 15);
    $x = (int)($move['x'] ?? -1);
    $y = (int)($move['y'] ?? -1);
    if ($x < 0 || $x >= $size || $y < 0 || $y >= $size) return false;
    return $data[$x][$y] === 0;
}

function gameApplyMove($data, $move, $player, $config) {
    $data[(int)$move['x']][(int)$move['y']] = $player;
    return $data;
}

function gameCheckWin($data, $move, $player, $config) {
    $size = (int)($config['board_size'] ?? 15);
    $row = (int)$move['x'];
    $col = (int)$move['y'];
    $opp = $player === 1 ? 2 : 1;
    $dirs = [[0,1],[1,0],[1,1],[1,-1]];

    foreach ($dirs as $d) {
        $dr = $d[0]; $dc = $d[1];
        $count = 1;
        $r = $row + $dr; $c = $col + $dc;
        while ($r >= 0 && $r < $size && $c >= 0 && $c < $size && $data[$r][$c] === $player) {
            $count++; $r += $dr; $c += $dc;
        }
        $fR = $r; $fC = $c;
        $r = $row - $dr; $c = $col - $dc;
        while ($r >= 0 && $r < $size && $c >= 0 && $c < $size && $data[$r][$c] === $player) {
            $count++; $r -= $dr; $c -= $dc;
        }
        $bR = $r; $bC = $c;

        if ($count === 5) {
            $fB = ($fR < 0 || $fR >= $size || $fC < 0 || $fC >= $size || $data[$fR][$fC] === $opp);
            $bB = ($bR < 0 || $bR >= $size || $bC < 0 || $bC >= $size || $data[$bR][$bC] === $opp);
            if (!($fB && $bB)) return true;
        }
    }
    return false;
}

function gameCheckDraw($data, $config) {
    foreach ($data as $row) {
        foreach ($row as $cell) {
            if ($cell === 0) return false;
        }
    }
    return true;
}
