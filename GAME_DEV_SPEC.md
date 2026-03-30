# GAME_DEV_SPEC.md - Game Hub Game Plugin Specification

> **Dành cho AI Agent đọc.** File này mô tả cách tạo game mới cho hệ thống Game Hub.

## Tổng quan kiến trúc

Game Hub là SPA (Single Page Application) cho mini game 2 người chơi online.
- **Backend**: PHP (REST API) + MySQL
- **Frontend**: Vanilla HTML/CSS/JS
- **Realtime**: AJAX Polling (1.5s interval)
- **Mỗi game** là 1 plugin folder trong `games/{game_id}/`

## Cách tạo game mới (3 bước)

### Bước 1: Tạo folder game

Copy `games/_template/` thành `games/{game_id}/` (game_id = lowercase, no spaces).

```
games/your_game/
├── game.js     ← Frontend plugin (REQUIRED)
├── logic.php   ← Backend plugin (REQUIRED)
└── style.css   ← Game-specific CSS (optional)
```

### Bước 2: Implement 2 files

#### Backend: `logic.php` — 5 hàm bắt buộc

```php
<?php
/**
 * @param array $config  Game config (VD: ['board_size' => 15])
 * @return mixed  Initial game state (will be JSON encoded)
 */
function gameInitData($config) { }

/**
 * @param mixed $data    Current game state (decoded from JSON)
 * @param mixed $move    Move data from client (decoded from JSON)
 * @param int   $player  Player number (1 or 2)
 * @param array $config  Game config
 * @return bool  true if move is valid
 */
function gameValidateMove($data, $move, $player, $config) { }

/**
 * @return mixed  Updated game state after applying the move
 */
function gameApplyMove($data, $move, $player, $config) { }

/**
 * @return bool  true if the player wins with this move
 */
function gameCheckWin($data, $move, $player, $config) { }

/**
 * @return bool  true if the game is a draw
 */
function gameCheckDraw($data, $config) { }
```

#### Frontend: `game.js` — Self-registering module

```javascript
(function() {
    const MyGame = {
        id: 'your_game',       // MUST match folder name
        name: 'Display Name',
        description: 'Short description',

        // Config shown in lobby (optional)
        configOptions: [
            {
                key: 'board_size',
                label: 'Kích thước',
                type: 'select',
                options: [
                    { value: 8, label: '8×8' },
                    { value: 10, label: '10×10' },
                ],
                default: 8,
            }
        ],

        /**
         * Render the initial game board into the container element.
         * @param {HTMLElement} container - Empty div#game-board
         * @param {*} gameData - Current game state (parsed JSON)
         * @param {Object} config - Game config
         */
        render(container, gameData, config) { },

        /**
         * Bind click/tap events. Call callback(moveData) when player makes a move.
         * moveData will be sent as-is to the server's gameValidateMove().
         * @param {HTMLElement} container
         * @param {Function} callback - Call with move data object
         */
        onMove(container, callback) { },

        /**
         * Update the board display after opponent's move or polling update.
         * @param {HTMLElement} container
         * @param {*} gameData - Updated game state
         * @param {Object|null} lastMoveData - Last move (can be null)
         */
        update(container, gameData, lastMoveData) { },

        /**
         * Show win/draw visual effects (highlight winning cells, draw lines, etc.)
         * @param {HTMLElement} container
         * @param {*} gameData - Final game state
         * @param {Object|null} lastMoveData
         * @param {number} winner - Winning player (1 or 2, 0 for draw)
         */
        showResult(container, gameData, lastMoveData, winner) { },

        /**
         * Cleanup when leaving the game.
         */
        destroy(container) {
            container.innerHTML = '';
        },
    };

    // REQUIRED: Register the game
    window.PlayDuoGames = window.PlayDuoGames || {};
    window.PlayDuoGames['your_game'] = MyGame;
})();
```

### Bước 3: Đăng ký trong games.json

Thêm 1 entry vào array `games` trong file `games.json` ở root:

```json
{
    "id": "your_game",
    "name": "Game Name",
    "description": "Mô tả ngắn",
    "icon": "<svg viewBox='0 0 60 60' width='60' height='60'>...</svg>",
    "badge": "2P Online",
    "enabled": true
}
```

## Quy tắc quan trọng

1. **KHÔNG** sửa bất kỳ file nào ngoài folder `games/{game_id}/` và `games.json`
2. Game state (`gameData`) phải JSON-serializable
3. Move data (`moveData`) phải JSON-serializable
4. `id` trong game.js PHẢI match tên folder
5. CSS classes nên được prefix bằng game id (VD: `.caro-board`) để tránh xung đột

## Database (FYI - không cần tạo)

Hệ thống dùng 1 bảng `rooms` chung cho tất cả game:
- `game_type`: game id (string)
- `game_config`: JSON config (VD: `{"board_size": 15}`)
- `game_data`: JSON game state (do gameInitData() tạo)
- `last_move_data`: JSON move data (do client gửi lên)

## CSS Classes có sẵn (core)

| Class | Mô tả |
|-------|--------|
| `.board` | Container cho game board (đã có border, shadow) |
| `.cell` | Ô trong grid (hover effect, cursor) |
| `.cell.filled` | Ô đã được đánh |
| `.cell.last-move` | Ô nước đi cuối |
| `.cell.win-cell` | Ô thuộc đường thắng |
| `.piece` | Quân cờ (animation khi xuất hiện) |
| `.piece.p1` | Quân Player 1 (cyan) |
| `.piece.p2` | Quân Player 2 (orange) |
| `.win-line-svg` | SVG overlay cho win line |
| `.win-line` | SVG line element (animated) |

## Ví dụ tham khảo

Xem `games/caro/` để thấy implementation hoàn chỉnh.
