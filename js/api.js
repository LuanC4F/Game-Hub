/**
 * PlayDuo API — Communication layer
 */
const API = (() => {
    const BASE = 'api';

    async function request(endpoint, method, body) {
        const opts = { method, headers: { 'Content-Type': 'application/json' } };
        let url = `${BASE}/${endpoint}`;

        if (method === 'GET' && body) {
            url += '?' + new URLSearchParams(body).toString();
            delete opts.body;
            delete opts.headers;
        } else if (body) {
            opts.body = JSON.stringify(body);
        }

        const res = await fetch(url, opts);
        const data = await res.json();
        if (!res.ok) throw new Error(data.error || 'Lỗi không xác định');
        return data;
    }

    return {
        createRoom: (name, gameType, gameConfig) =>
            request('create_room.php', 'POST', { player_name: name, game_type: gameType, game_config: gameConfig }),
        joinRoom: (code, name) =>
            request('join_room.php', 'POST', { room_code: code, player_name: name }),
        getState: (code, token) =>
            request('get_state.php', 'GET', { room_code: code, player_token: token }),
        makeMove: (code, token, moveData) =>
            request('make_move.php', 'POST', { room_code: code, player_token: token, move_data: moveData }),
        leaveRoom: (code, token) =>
            request('leave_room.php', 'POST', { room_code: code, player_token: token }),
        resetRoom: (code, token) =>
            request('reset_room.php', 'POST', { room_code: code, player_token: token }),
        surrender: (code, token) =>
            request('surrender.php', 'POST', { room_code: code, player_token: token }),
    };
})();
