/**
 * PlayDuo — Main Application Controller
 * Generic SPA: home → lobby → waiting → game (with result overlay)
 * Delegates all game-specific logic to plugins via GameLoader.
 */
(() => {
    const state = {
        currentView: 'home',
        gameType: '',
        gameConfig: {},
        roomCode: '',
        playerToken: '',
        playerNumber: 0,
        playerName: '',
        pollInterval: null,
        isMyTurn: false,
        gameStatus: '',
        gameFinished: false,
        lastState: null,
    };

    // ===== TOAST =====
    function showToast(msg, type = 'info') {
        const c = document.getElementById('toast-container');
        const t = document.createElement('div');
        t.className = `toast ${type}`;
        t.textContent = msg;
        c.appendChild(t);
        setTimeout(() => { t.classList.add('fade-out'); setTimeout(() => t.remove(), 300); }, 3000);
    }

    // ===== VIEW =====
    function showView(viewId) {
        document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));
        const el = document.getElementById(`view-${viewId}`);
        if (el) { el.classList.add('active'); state.currentView = viewId; }
    }

    function setLoading(btn, on) {
        btn.classList.toggle('btn-loading', on);
        btn.disabled = on;
    }

    // ===== SESSION =====
    function saveSession() {
        sessionStorage.setItem('playduo_session', JSON.stringify({
            roomCode: state.roomCode, playerToken: state.playerToken,
            playerNumber: state.playerNumber, playerName: state.playerName,
            gameType: state.gameType, gameConfig: state.gameConfig,
        }));
    }
    function loadSession() {
        const d = sessionStorage.getItem('playduo_session');
        return d ? JSON.parse(d) : null;
    }
    function clearSession() { sessionStorage.removeItem('playduo_session'); }

    // ===== POLLING =====
    function startPolling() {
        stopPolling();
        poll();
        state.pollInterval = setInterval(poll, 1500);
    }
    function stopPolling() {
        if (state.pollInterval) { clearInterval(state.pollInterval); state.pollInterval = null; }
    }

    async function poll() {
        if (!state.roomCode || !state.playerToken) return;
        try {
            const data = await API.getState(state.roomCode, state.playerToken);
            handleStateUpdate(data);
        } catch (err) {
            if (err.message === 'room_not_found' || err.message === 'invalid_token') {
                stopPolling(); clearSession(); hideGameResult();
                showToast('Phòng đã bị xóa', 'error'); showView('home');
            }
        }
    }

    function handleStateUpdate(data) {
        state.lastState = data;
        state.gameStatus = data.status;

        if (data.status === 'playing' && (state.currentView === 'waiting' || state.currentView === 'lobby')) {
            startGame(data); return;
        }
        if (data.status === 'finished' && state.currentView === 'game' && !state.gameFinished) {
            showGameResult(data); return;
        }
        if (data.status === 'playing' && state.currentView === 'game' && state.gameFinished) {
            hideGameResult();
            const game = GameLoader.getCurrent();
            if (game) {
                const board = document.getElementById('game-board');
                game.render(board, data.game_data, data.game_config);
                game.onMove(board, onPlayerMove);
            }
            updateGameUI(data);
            return;
        }
        if (state.currentView === 'game' && data.status === 'playing' && !state.gameFinished) {
            updateGameUI(data);
        }
    }

    // ===== GAME FLOW =====
    function startGame(data) {
        state.gameConfig = data.game_config;
        state.gameFinished = false;

        document.getElementById('game-p1-name').textContent = data.player1_name || 'Player 1';
        document.getElementById('game-p2-name').textContent = data.player2_name || 'Player 2';
        document.getElementById('game-room-code').textContent = state.roomCode;

        hideGameResult();
        const board = document.getElementById('game-board');
        const game = GameLoader.getCurrent();
        if (game) {
            game.render(board, data.game_data, data.game_config);
            game.onMove(board, onPlayerMove);
        }

        // Init zoom
        const zoomContainer = document.getElementById('zoom-container');
        const zoomInput = document.getElementById('zoom-input');
        ZoomController.init(zoomContainer, board, zoomInput);

        showView('game');
        updateGameUI(data);
    }

    function updateGameUI(data) {
        const game = GameLoader.getCurrent();
        if (game) game.update(document.getElementById('game-board'), data.game_data, data.last_move_data);

        state.isMyTurn = data.current_turn === state.playerNumber;
        const turnText = document.getElementById('turn-text');
        const turnDisplay = document.getElementById('turn-display');
        turnText.textContent = state.isMyTurn ? 'Lượt của bạn' : 'Lượt đối thủ';
        turnDisplay.classList.toggle('your-turn', state.isMyTurn);

        document.getElementById('panel-p1').classList.toggle('active-turn', data.current_turn === 1);
        document.getElementById('panel-p2').classList.toggle('active-turn', data.current_turn === 2);

        const myS = document.getElementById(`game-p${state.playerNumber}-status`);
        const oppN = state.playerNumber === 1 ? 2 : 1;
        const oppS = document.getElementById(`game-p${oppN}-status`);
        if (myS) { myS.textContent = '● Online'; myS.classList.remove('disconnected'); }

        const overlay = document.getElementById('disconnect-overlay');
        if (oppS) {
            if (data.opponent_connected) {
                oppS.textContent = '● Online'; oppS.classList.remove('disconnected');
                overlay.classList.add('hidden');
            } else {
                oppS.textContent = '○ Mất kết nối'; oppS.classList.add('disconnected');
                if (!state.gameFinished) overlay.classList.remove('hidden');
            }
        }
    }

    async function onPlayerMove(moveData) {
        if (!state.isMyTurn || state.gameStatus !== 'playing' || state.gameFinished) return;
        state.isMyTurn = false;
        try {
            const data = await API.makeMove(state.roomCode, state.playerToken, moveData);
            const game = GameLoader.getCurrent();
            if (game) game.update(document.getElementById('game-board'), data.game_data, data.last_move_data);

            if (data.winner > 0 || data.is_draw) {
                showGameResult(data);
            } else {
                document.getElementById('turn-text').textContent = 'Lượt đối thủ';
                document.getElementById('turn-display').classList.remove('your-turn');
                document.getElementById('panel-p1').classList.toggle('active-turn', data.current_turn === 1);
                document.getElementById('panel-p2').classList.toggle('active-turn', data.current_turn === 2);
            }
        } catch (err) {
            state.isMyTurn = true;
            showToast(err.message, 'error');
        }
    }

    // ===== RESULT OVERLAY =====
    function showGameResult(data) {
        state.gameFinished = true;
        document.getElementById('disconnect-overlay').classList.add('hidden');

        const iconEl = document.getElementById('result-icon');
        const titleEl = document.getElementById('result-title');
        const msgEl = document.getElementById('result-message');
        titleEl.className = 'result-title';

        if (data.is_draw) {
            iconEl.textContent = '🤝'; titleEl.textContent = 'Hòa!';
            titleEl.classList.add('draw'); msgEl.textContent = 'Trận đấu kết thúc hòa.';
        } else if (data.winner === state.playerNumber) {
            iconEl.textContent = '🎉'; titleEl.textContent = 'Chiến thắng!';
            titleEl.classList.add('win'); msgEl.textContent = 'Xuất sắc! Bạn đã thắng trận này!';
        } else {
            iconEl.textContent = '😢'; titleEl.textContent = 'Thua cuộc';
            titleEl.classList.add('lose'); msgEl.textContent = 'Chúc bạn may mắn lần sau!';
        }

        // Game plugin shows win effect
        const game = GameLoader.getCurrent();
        if (game && data.winner > 0) {
            game.showResult(document.getElementById('game-board'), data.game_data, data.last_move_data, data.winner);
        }

        setTimeout(() => document.getElementById('game-result-overlay').classList.remove('hidden'), 700);
    }

    function hideGameResult() {
        state.gameFinished = false;
        document.getElementById('game-result-overlay').classList.add('hidden');
        // Clear win effects
        document.querySelectorAll('.win-cell').forEach(c => c.classList.remove('win-cell'));
        const svg = document.querySelector('.win-line-svg');
        if (svg) svg.remove();
    }

    // ===== DYNAMIC HOME PAGE =====
    async function renderGameCards() {
        const config = await GameLoader.loadGamesConfig();
        const grid = document.getElementById('game-grid');
        grid.innerHTML = '';

        config.games.filter(g => g.enabled).forEach(g => {
            const card = document.createElement('div');
            card.className = 'game-card glass-card';
            card.id = `card-${g.id}`;
            card.innerHTML = `
                <div class="game-card-icon">${g.icon}</div>
                <h3>${g.name}</h3>
                <p>${g.description}</p>
                <span class="game-badge">${g.badge}</span>
            `;
            card.addEventListener('click', () => selectGame(g.id, g.name));
            grid.appendChild(card);
        });
    }

    async function selectGame(gameId, gameName) {
        try {
            state.gameType = gameId;
            await GameLoader.loadGame(gameId);
            document.getElementById('lobby-game-name').textContent = gameName;
            renderConfigOptions();
            showView('lobby');
        } catch (err) {
            showToast('Không thể tải game: ' + err.message, 'error');
        }
    }

    function renderConfigOptions() {
        const game = GameLoader.getCurrent();
        const container = document.getElementById('config-options');
        container.innerHTML = '';
        if (!game || !game.configOptions) return;

        game.configOptions.forEach(opt => {
            const group = document.createElement('div');
            group.className = 'config-group';
            group.innerHTML = `<label class="config-label">${opt.label}</label>`;

            if (opt.type === 'select') {
                const btns = document.createElement('div');
                btns.className = 'size-options';
                opt.options.forEach(o => {
                    const btn = document.createElement('button');
                    btn.className = 'size-btn' + (o.value === opt.default ? ' active' : '');
                    btn.textContent = o.label;
                    btn.dataset.key = opt.key;
                    btn.dataset.value = o.value;
                    btn.addEventListener('click', () => {
                        btns.querySelectorAll('.size-btn').forEach(b => b.classList.remove('active'));
                        btn.classList.add('active');
                    });
                    btns.appendChild(btn);
                });
                group.appendChild(btns);
            }
            container.appendChild(group);
        });
    }

    function getSelectedConfig() {
        const config = {};
        document.querySelectorAll('#config-options .size-btn.active').forEach(btn => {
            config[btn.dataset.key] = isNaN(btn.dataset.value) ? btn.dataset.value : Number(btn.dataset.value);
        });
        return config;
    }

    // ===== EVENTS =====
    function setupEvents() {
        // Lobby back
        document.getElementById('btn-back-lobby').addEventListener('click', () => showView('home'));

        // Create room
        document.getElementById('btn-create').addEventListener('click', async () => {
            const name = document.getElementById('player-name').value.trim();
            if (!name) { showToast('Vui lòng nhập tên hiển thị', 'error'); return; }

            const btn = document.getElementById('btn-create');
            setLoading(btn, true);
            try {
                const gameConfig = getSelectedConfig();
                const data = await API.createRoom(name, state.gameType, gameConfig);
                state.roomCode = data.room_code;
                state.playerToken = data.player_token;
                state.playerNumber = data.player_number;
                state.playerName = name;
                state.gameConfig = gameConfig;

                localStorage.setItem('playduo_name', name);
                saveSession();

                document.getElementById('room-code-display').textContent = state.roomCode;
                document.getElementById('waiting-p1-name').textContent = name;
                showView('waiting');
                startPolling();
            } catch (err) { showToast(err.message, 'error'); }
            finally { setLoading(btn, false); }
        });

        // Join room
        document.getElementById('btn-join').addEventListener('click', async () => {
            const name = document.getElementById('player-name').value.trim();
            if (!name) { showToast('Vui lòng nhập tên hiển thị', 'error'); return; }
            const code = document.getElementById('room-code-input').value.trim().toUpperCase();
            if (!code || code.length !== 6) { showToast('Mã phòng phải có 6 ký tự', 'error'); return; }

            const btn = document.getElementById('btn-join');
            setLoading(btn, true);
            try {
                const data = await API.joinRoom(code, name);
                state.roomCode = data.room_code;
                state.playerToken = data.player_token;
                state.playerNumber = data.player_number;
                state.playerName = name;
                state.gameType = data.game_type;
                state.gameConfig = data.game_config;

                await GameLoader.loadGame(data.game_type);
                localStorage.setItem('playduo_name', name);
                saveSession();

                const gameState = await API.getState(state.roomCode, state.playerToken);
                startGame(gameState);
                startPolling();
            } catch (err) { showToast(err.message, 'error'); }
            finally { setLoading(btn, false); }
        });

        // Copy code
        document.getElementById('btn-copy-code').addEventListener('click', () => {
            navigator.clipboard.writeText(state.roomCode)
                .then(() => showToast('Đã sao chép mã phòng!', 'success'))
                .catch(() => showToast(state.roomCode, 'info'));
        });

        // Cancel waiting
        document.getElementById('btn-cancel-wait').addEventListener('click', async () => {
            stopPolling();
            try { await API.leaveRoom(state.roomCode, state.playerToken); } catch (_) {}
            clearSession(); showView('home');
        });

        // Surrender
        document.getElementById('btn-surrender').addEventListener('click', async () => {
            if (!confirm('Bạn có chắc muốn đầu hàng?')) return;
            try {
                const data = await API.surrender(state.roomCode, state.playerToken);
                showGameResult(data);
            } catch (err) { showToast(err.message, 'error'); }
        });

        // Disconnect leave
        document.getElementById('btn-leave-disconnect').addEventListener('click', async () => {
            stopPolling();
            try { await API.leaveRoom(state.roomCode, state.playerToken); } catch (_) {}
            clearSession();
            document.getElementById('disconnect-overlay').classList.add('hidden');
            ZoomController.destroy();
            showView('home');
        });

        // Play again
        document.getElementById('btn-play-again').addEventListener('click', async () => {
            const btn = document.getElementById('btn-play-again');
            setLoading(btn, true);
            try { await API.resetRoom(state.roomCode, state.playerToken); }
            catch (err) { showToast(err.message, 'error'); }
            finally { setLoading(btn, false); }
        });

        // Go home
        document.getElementById('btn-go-home').addEventListener('click', async () => {
            stopPolling();
            try { await API.leaveRoom(state.roomCode, state.playerToken); } catch (_) {}
            clearSession(); hideGameResult(); ZoomController.destroy(); showView('home');
        });

        // Room code input
        document.getElementById('room-code-input').addEventListener('input', (e) => {
            e.target.value = e.target.value.toUpperCase().replace(/[^A-Z0-9]/g, '');
        });

        // Zoom controls
        document.getElementById('zoom-in').addEventListener('click', () => ZoomController.set(ZoomController.get() + 10));
        document.getElementById('zoom-out').addEventListener('click', () => ZoomController.set(ZoomController.get() - 10));
        document.getElementById('zoom-reset').addEventListener('click', () => ZoomController.reset());
        document.getElementById('zoom-input').addEventListener('change', (e) => {
            const v = parseInt(e.target.value);
            if (!isNaN(v)) ZoomController.set(v);
        });

        // Resize
        window.addEventListener('resize', () => {
            if (state.currentView === 'game' && state.lastState) {
                const game = GameLoader.getCurrent();
                if (game) game.render(document.getElementById('game-board'), state.lastState.game_data, state.lastState.game_config);
            }
        });

        // Visibility
        document.addEventListener('visibilitychange', () => {
            if (document.hidden) stopPolling();
            else if (state.roomCode && state.playerToken && (state.currentView === 'game' || state.currentView === 'waiting')) startPolling();
        });
    }

    // ===== INIT =====
    async function init() {
        setupEvents();

        const savedName = localStorage.getItem('playduo_name');
        if (savedName) document.getElementById('player-name').value = savedName;

        await renderGameCards();

        const session = loadSession();
        if (session && session.roomCode && session.playerToken) {
            Object.assign(state, session);
            if (state.gameType) {
                try {
                    await GameLoader.loadGame(state.gameType);
                } catch (_) {
                    clearSession(); showView('home'); return;
                }
            }
            showView('home');
            reconnect();
        } else {
            showView('home');
        }
    }

    async function reconnect() {
        try {
            const data = await API.getState(state.roomCode, state.playerToken);
            if (data.status === 'waiting') {
                document.getElementById('room-code-display').textContent = state.roomCode;
                document.getElementById('waiting-p1-name').textContent = state.playerName;
                showView('waiting'); startPolling();
            } else if (data.status === 'playing') {
                startGame(data); startPolling();
            } else if (data.status === 'finished') {
                startGame(data); startPolling(); showGameResult(data);
            }
            showToast('Đã kết nối lại!', 'success');
        } catch (err) {
            clearSession(); showView('home');
        }
    }

    document.addEventListener('DOMContentLoaded', init);
})();
