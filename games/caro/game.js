/**
 * Caro (Gomoku) — Game Frontend Plugin
 * Registers as window.PlayDuoGames['caro']
 */
(function () {
    const GAME_ID = 'caro';

    const CaroGame = {
        id: GAME_ID,
        name: 'Caro',
        description: 'Gomoku · 5 quân liên tiếp',

        configOptions: [
            {
                key: 'board_size', label: 'Kích thước bàn cờ', type: 'select',
                options: [
                    { value: 10, label: '10×10' },
                    { value: 15, label: '15×15' },
                    { value: 20, label: '20×20' },
                    { value: 50, label: '50×50' },
                ],
                default: 15,
            }
        ],

        _size: 15,
        _board: [],

        render(container, gameData, config) {
            this._size = config.board_size || 15;
            this._board = gameData || [];
            container.innerHTML = '';

            const vw = window.innerWidth;
            const vh = window.innerHeight;
            let cellSize = Math.min(Math.floor((vw - 24) / this._size), Math.floor((vh - 180) / this._size), 42);
            cellSize = Math.max(cellSize, 22);

            container.style.display = 'grid';
            container.style.gridTemplateColumns = `repeat(${this._size}, ${cellSize}px)`;
            container.style.gridTemplateRows = `repeat(${this._size}, ${cellSize}px)`;
            container.style.setProperty('--cell-size', cellSize + 'px');

            for (let r = 0; r < this._size; r++) {
                for (let c = 0; c < this._size; c++) {
                    const cell = document.createElement('div');
                    cell.className = 'cell';
                    cell.dataset.row = r;
                    cell.dataset.col = c;
                    const val = this._board[r] ? this._board[r][c] : 0;
                    if (val !== 0) {
                        cell.classList.add('filled');
                        const p = document.createElement('div');
                        p.className = `piece p${val}`;
                        cell.appendChild(p);
                    }
                    container.appendChild(cell);
                }
            }
        },

        onMove(container, callback) {
            container.addEventListener('click', (e) => {
                const cell = e.target.closest('.cell');
                if (!cell || cell.classList.contains('filled')) return;
                callback({ x: parseInt(cell.dataset.row), y: parseInt(cell.dataset.col) });
            });
        },

        update(container, gameData, lastMoveData) {
            this._board = gameData;
            const cells = container.querySelectorAll('.cell');
            cells.forEach(cell => {
                const r = parseInt(cell.dataset.row);
                const c = parseInt(cell.dataset.col);
                const val = this._board[r][c];
                cell.classList.remove('filled', 'last-move', 'win-cell');
                const existing = cell.querySelector('.piece');
                if (val !== 0) {
                    cell.classList.add('filled');
                    if (!existing) {
                        const p = document.createElement('div');
                        p.className = `piece p${val}`;
                        cell.appendChild(p);
                    }
                } else if (existing) {
                    existing.remove();
                }
                if (lastMoveData && r === lastMoveData.x && c === lastMoveData.y) {
                    cell.classList.add('last-move');
                }
            });
        },

        showResult(container, gameData, lastMoveData, winner) {
            if (winner <= 0 || !lastMoveData) return;
            const winCells = this._findWin(gameData, lastMoveData.x, lastMoveData.y, winner);
            if (!winCells) return;
            const cells = container.querySelectorAll('.cell');
            cells.forEach(cell => {
                const r = parseInt(cell.dataset.row);
                const c = parseInt(cell.dataset.col);
                if (winCells.some(w => w[0] === r && w[1] === c)) cell.classList.add('win-cell');
            });
            this._drawLine(container, winCells);
        },

        destroy(container) {
            container.innerHTML = '';
        },

        // === Private ===
        _findWin(board, lr, lc, player) {
            const s = this._size, opp = player === 1 ? 2 : 1;
            for (const [dr, dc] of [[0,1],[1,0],[1,1],[1,-1]]) {
                const line = [[lr, lc]];
                let r = lr+dr, c = lc+dc;
                while (r>=0 && r<s && c>=0 && c<s && board[r][c]===player) { line.push([r,c]); r+=dr; c+=dc; }
                const fR=r, fC=c;
                r=lr-dr; c=lc-dc;
                while (r>=0 && r<s && c>=0 && c<s && board[r][c]===player) { line.push([r,c]); r-=dr; c-=dc; }
                const bR=r, bC=c;
                if (line.length===5) {
                    const fB=(fR<0||fR>=s||fC<0||fC>=s||board[fR][fC]===opp);
                    const bB=(bR<0||bR>=s||bC<0||bC>=s||board[bR][bC]===opp);
                    if (!(fB&&bB)) return line;
                }
            }
            return null;
        },

        _drawLine(container, winCells) {
            const old = container.querySelector('.win-line-svg');
            if (old) old.remove();
            if (!winCells || winCells.length < 2) return;
            const firstCell = container.querySelector('.cell');
            if (!firstCell) return;
            const cs = firstCell.getBoundingClientRect().width;
            winCells.sort((a,b) => a[0]-b[0] || a[1]-b[1]);
            const f = winCells[0], l = winCells[winCells.length-1];
            const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
            svg.setAttribute('class', 'win-line-svg');
            svg.style.width = container.scrollWidth + 'px';
            svg.style.height = container.scrollHeight + 'px';
            const line = document.createElementNS('http://www.w3.org/2000/svg', 'line');
            line.setAttribute('x1', f[1]*cs+cs/2); line.setAttribute('y1', f[0]*cs+cs/2);
            line.setAttribute('x2', l[1]*cs+cs/2); line.setAttribute('y2', l[0]*cs+cs/2);
            line.setAttribute('class', 'win-line');
            svg.appendChild(line);
            container.appendChild(svg);
        },
    };

    window.PlayDuoGames = window.PlayDuoGames || {};
    window.PlayDuoGames[GAME_ID] = CaroGame;
})();
