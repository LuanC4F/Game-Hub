/**
 * [GAME_ID] — Game Frontend Plugin Template
 * Copy this file and modify for your game.
 * See GAME_DEV_SPEC.md for full documentation.
 */
(function () {
    const GAME_ID = 'template'; // ← Change to your game id (must match folder name)

    const MyGame = {
        id: GAME_ID,
        name: 'Game Name',          // ← Display name
        description: 'Description', // ← Short description

        configOptions: [
            // Example config option (shown in lobby):
            // {
            //     key: 'board_size', label: 'Kích thước', type: 'select',
            //     options: [{ value: 8, label: '8×8' }, { value: 10, label: '10×10' }],
            //     default: 8,
            // }
        ],

        render(container, gameData, config) {
            container.innerHTML = '';
            // TODO: Create and append your game board elements
        },

        onMove(container, callback) {
            // TODO: Add click/tap event listeners
            // When player makes a valid move, call: callback({ key: value })
            // The moveData object you pass will be sent to server's gameValidateMove()
        },

        update(container, gameData, lastMoveData) {
            // TODO: Update the board display to reflect new game state
        },

        showResult(container, gameData, lastMoveData, winner) {
            // TODO: Highlight winning cells, draw win line, etc.
        },

        destroy(container) {
            container.innerHTML = '';
        },
    };

    window.PlayDuoGames = window.PlayDuoGames || {};
    window.PlayDuoGames[GAME_ID] = MyGame;
})();
