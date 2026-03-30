/**
 * GameLoader — Dynamic game plugin loader
 * Loads game JS/CSS from games/{id}/ folder on demand.
 */
const GameLoader = (() => {
    let currentGame = null;
    const loaded = {};
    let gamesConfig = null;

    async function loadGamesConfig() {
        if (gamesConfig) return gamesConfig;
        const res = await fetch('games.json?v=' + Date.now());
        gamesConfig = await res.json();
        return gamesConfig;
    }

    async function loadGame(gameId) {
        if (loaded[gameId]) {
            currentGame = loaded[gameId];
            return currentGame;
        }

        // Load CSS (non-blocking)
        if (!document.getElementById(`game-css-${gameId}`)) {
            const link = document.createElement('link');
            link.rel = 'stylesheet';
            link.href = `games/${gameId}/style.css`;
            link.id = `game-css-${gameId}`;
            document.head.appendChild(link);
        }

        // Load JS
        await new Promise((resolve, reject) => {
            const script = document.createElement('script');
            script.src = `games/${gameId}/game.js`;
            script.onload = resolve;
            script.onerror = () => reject(new Error(`Failed to load game: ${gameId}`));
            document.body.appendChild(script);
        });

        const game = window.PlayDuoGames && window.PlayDuoGames[gameId];
        if (!game) throw new Error(`Game '${gameId}' not registered`);

        loaded[gameId] = game;
        currentGame = game;
        return game;
    }

    function getCurrent() { return currentGame; }
    function getConfig() { return gamesConfig; }

    return { loadGamesConfig, loadGame, getCurrent, getConfig };
})();
