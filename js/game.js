/* ============================================================
   game.js - Core board state, win detection, Minimax AI,
             scoreboard persistence and Web Audio sound effects.
   ============================================================ */
(function (global) {
    "use strict";

    var WIN_LINES = [
        [0, 1, 2], [3, 4, 5], [6, 7, 8], // rows
        [0, 3, 6], [1, 4, 7], [2, 5, 8], // cols
        [0, 4, 8], [2, 4, 6]             // diagonals
    ];

    var MODES = ["1P-Easy", "1P-Hard", "2P"];
    var SCORE_KEY = "ttt_scores_v1";
    var MODE_KEY = "ttt_mode_v1";
    var AI_DELAY = 400;

    /* --------------------- Audio manager --------------------- */
    var Sound = {
        ctx: null,
        ensure: function () {
            if (!this.ctx) {
                var AC = global.AudioContext || global.webkitAudioContext;
                if (AC) { this.ctx = new AC(); }
            }
            if (this.ctx && this.ctx.state === "suspended") {
                this.ctx.resume();
            }
            return this.ctx;
        },
        tone: function (freq, dur, type, gain, when) {
            var ctx = this.ensure();
            if (!ctx) { return; }
            var t0 = when != null ? when : ctx.currentTime;
            var osc = ctx.createOscillator();
            var g = ctx.createGain();
            osc.type = type || "sine";
            osc.frequency.value = freq;
            g.gain.setValueAtTime(0.0001, t0);
            g.gain.exponentialRampToValueAtTime(gain || 0.2, t0 + 0.01);
            g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
            osc.connect(g);
            g.connect(ctx.destination);
            osc.start(t0);
            osc.stop(t0 + dur + 0.02);
        },
        tick: function () { this.tone(200, 0.05, "square", 0.08); },
        place: function () { this.tone(440, 0.10, "triangle", 0.22); },
        click: function () { this.tone(320, 0.06, "sine", 0.14); },
        victory: function () {
            var ctx = this.ensure();
            if (!ctx) { return; }
            var base = ctx.currentTime;
            var notes = [523.25, 659.25, 783.99]; // C-E-G
            for (var i = 0; i < notes.length; i++) {
                this.tone(notes[i], 0.30, "triangle", 0.22, base + i * 0.18);
            }
        },
        draw: function () {
            var ctx = this.ensure();
            if (!ctx) { return; }
            var base = ctx.currentTime;
            this.tone(140, 0.5, "sawtooth", 0.18, base);
            this.tone(110, 0.5, "sawtooth", 0.14, base + 0.02);
        }
    };

    /* --------------------- Game object --------------------- */
    var Game = {
        board: [null, null, null, null, null, null, null, null, null],
        current: "X",
        mode: "1P-Easy",
        status: "playing", // playing | won | draw
        winCombo: null,
        winPlayer: null,
        scores: { X: 0, O: 0, draw: 0 },
        aiTimer: null,
        cells: [],
        els: {},

        init: function () {
            this.els = {
                board: document.getElementById("board"),
                banner: document.getElementById("banner"),
                bannerText: document.getElementById("bannerText"),
                scoreX: document.getElementById("scoreX"),
                scoreDraw: document.getElementById("scoreDraw"),
                scoreO: document.getElementById("scoreO"),
                winLine: document.getElementById("winLine"),
                btnMode: document.getElementById("btnMode"),
                toast: document.getElementById("toast")
            };
            var self = this;
            this.cells = Array.prototype.slice.call(
                document.querySelectorAll(".cell")
            );
            this.cells.forEach(function (cell) {
                cell.addEventListener("click", function () {
                    self.handleCellActivate(
                        parseInt(cell.dataset.row, 10),
                        parseInt(cell.dataset.col, 10)
                    );
                });
            });

            this.loadScores();
            this.loadMode();
            this.bindControls();
            this.resetGame();
        },

        bindControls: function () {
            var self = this;
            var newBtn = document.getElementById("btnNewGame");
            var modeBtn = document.getElementById("btnMode");
            if (newBtn) {
                newBtn.addEventListener("click", function () {
                    Sound.click();
                    self.resetGame();
                });
            }
            if (modeBtn) {
                modeBtn.addEventListener("click", function () {
                    Sound.click();
                    self.cycleMode();
                });
            }
        },

        /* ---------- persistence ---------- */
        loadScores: function () {
            try {
                var raw = localStorage.getItem(SCORE_KEY);
                if (raw) {
                    var s = JSON.parse(raw);
                    this.scores.X = s.X || 0;
                    this.scores.O = s.O || 0;
                    this.scores.draw = s.draw || 0;
                }
            } catch (e) { /* ignore corrupt storage */ }
        },
        saveScores: function () {
            try {
                localStorage.setItem(SCORE_KEY, JSON.stringify(this.scores));
            } catch (e) { /* ignore */ }
        },
        loadMode: function () {
            try {
                var m = localStorage.getItem(MODE_KEY);
                if (m && MODES.indexOf(m) !== -1) { this.mode = m; }
            } catch (e) { /* ignore */ }
        },
        saveMode: function () {
            try { localStorage.setItem(MODE_KEY, this.mode); } catch (e) {}
        },
        resetScores: function () {
            this.scores = { X: 0, O: 0, draw: 0 };
            this.saveScores();
            this.renderScores();
            this.toast("Scoreboard reset");
        },

        /* ---------- mode ---------- */
        cycleMode: function () {
            var idx = MODES.indexOf(this.mode);
            this.mode = MODES[(idx + 1) % MODES.length];
            this.saveMode();
            this.resetGame();
            this.toast(this.modeLabel());
        },
        modeLabel: function () {
            if (this.mode === "1P-Easy") { return "Mode: 1P Easy"; }
            if (this.mode === "1P-Hard") { return "Mode: 1P Hard"; }
            return "Mode: 2P Co-op";
        },
        setMode: function (mode) {
            if (MODES.indexOf(mode) === -1) { return; }
            this.mode = mode;
            this.saveMode();
            this.resetGame();
        },
        isAIMode: function () {
            return this.mode === "1P-Easy" || this.mode === "1P-Hard";
        },

        /* ---------- game flow ---------- */
        resetGame: function () {
            if (this.aiTimer) { clearTimeout(this.aiTimer); this.aiTimer = null; }
            for (var i = 0; i < 9; i++) { this.board[i] = null; }
            this.current = "X";
            this.status = "playing";
            this.winCombo = null;
            this.winPlayer = null;
            this.hideWinLine();
            this.render();
        },

        handleCellActivate: function (row, col) {
            if (this.status !== "playing") { return; }
            if (this.isAIMode() && this.current === "O") { return; }
            this.makeMove(row, col);
        },

        makeMove: function (row, col) {
            if (this.status !== "playing") { return false; }
            var idx = row * 3 + col;
            if (this.board[idx] !== null) { return false; }

            this.board[idx] = this.current;
            Sound.place();
            this.render();

            var combo = this.checkWin(this.board, this.current);
            if (combo) {
                this.finishWin(this.current, combo);
                return true;
            }
            if (this.checkDraw(this.board)) {
                this.finishDraw();
                return true;
            }

            this.switchPlayer();
            this.render();
            this.maybeAIMove();
            return true;
        },

        switchPlayer: function () {
            this.current = this.current === "X" ? "O" : "X";
        },

        maybeAIMove: function () {
            if (!this.isAIMode()) { return; }
            if (this.status !== "playing") { return; }
            if (this.current !== "O") { return; }
            var self = this;
            if (this.aiTimer) { clearTimeout(this.aiTimer); }
            this.aiTimer = setTimeout(function () {
                self.aiTimer = null;
                if (self.status !== "playing" || self.current !== "O") { return; }
                var move = self.mode === "1P-Hard"
                    ? self.bestMove()
                    : self.randomMove();
                if (move) {
                    self.makeMove(move.row, move.col);
                }
            }, AI_DELAY);
        },

        finishWin: function (player, combo) {
            this.status = "won";
            this.winPlayer = player;
            this.winCombo = combo;
            if (player === "X") { this.scores.X++; }
            else { this.scores.O++; }
            this.saveScores();
            Sound.victory();
            this.render();
            this.showWinLine(combo);
        },

        finishDraw: function () {
            this.status = "draw";
            this.scores.draw++;
            this.saveScores();
            Sound.draw();
            this.render();
        },

        /* ---------- win / draw detection ---------- */
        checkWin: function (board, player) {
            for (var i = 0; i < WIN_LINES.length; i++) {
                var l = WIN_LINES[i];
                if (board[l[0]] === player &&
                    board[l[1]] === player &&
                    board[l[2]] === player) {
                    return l.slice();
                }
            }
            return null;
        },
        checkDraw: function (board) {
            for (var i = 0; i < 9; i++) {
                if (board[i] === null) { return false; }
            }
            return true;
        },

        /* ---------- AI ---------- */
        availableMoves: function (board) {
            var moves = [];
            for (var i = 0; i < 9; i++) {
                if (board[i] === null) { moves.push(i); }
            }
            return moves;
        },
        randomMove: function () {
            var moves = this.availableMoves(this.board);
            if (!moves.length) { return null; }
            var idx = moves[Math.floor(Math.random() * moves.length)];
            return { row: Math.floor(idx / 3), col: idx % 3 };
        },
        bestMove: function () {
            var bestScore = -Infinity;
            var bestIdx = -1;
            var moves = this.availableMoves(this.board);
            for (var i = 0; i < moves.length; i++) {
                var idx = moves[i];
                this.board[idx] = "O";
                var score = this.minimax(this.board, false, 0, -Infinity, Infinity);
                this.board[idx] = null;
                if (score > bestScore) {
                    bestScore = score;
                    bestIdx = idx;
                }
            }
            if (bestIdx === -1) { return null; }
            return { row: Math.floor(bestIdx / 3), col: bestIdx % 3 };
        },
        minimax: function (board, isMax, depth, alpha, beta) {
            var winO = this.checkWin(board, "O");
            if (winO) { return 10 - depth; }
            var winX = this.checkWin(board, "X");
            if (winX) { return depth - 10; }
            if (this.checkDraw(board)) { return 0; }

            if (isMax) {
                var best = -Infinity;
                var moves = this.availableMoves(board);
                for (var i = 0; i < moves.length; i++) {
                    board[moves[i]] = "O";
                    best = Math.max(best, this.minimax(board, false, depth + 1, alpha, beta));
                    board[moves[i]] = null;
                    alpha = Math.max(alpha, best);
                    if (beta <= alpha) { break; }
                }
                return best;
            } else {
                var worst = Infinity;
                var moves2 = this.availableMoves(board);
                for (var j = 0; j < moves2.length; j++) {
                    board[moves2[j]] = "X";
                    worst = Math.min(worst, this.minimax(board, true, depth + 1, alpha, beta));
                    board[moves2[j]] = null;
                    beta = Math.min(beta, worst);
                    if (beta <= alpha) { break; }
                }
                return worst;
            }
        },

        /* ---------- rendering ---------- */
        render: function () {
            for (var i = 0; i < 9; i++) {
                this.renderCell(i);
            }
            this.renderBanner();
            this.renderScores();
            if (this.els.btnMode) {
                this.els.btnMode.textContent = this.modeLabel();
            }
        },
        renderCell: function (idx) {
            var cell = this.cells[idx];
            if (!cell) { return; }
            var val = this.board[idx];
            cell.classList.remove("cell--x", "cell--o", "filled", "win");
            if (val === null) {
                cell.textContent = "";
                return;
            }
            cell.classList.add("filled", val === "X" ? "cell--x" : "cell--o");
            var span = document.createElement("span");
            span.className = "mark";
            span.textContent = val;
            cell.textContent = "";
            cell.appendChild(span);

            if (this.status === "won" && this.winCombo &&
                this.winCombo.indexOf(idx) !== -1) {
                cell.classList.add("win");
            }
        },
        renderBanner: function () {
            var b = this.els.banner;
            var t = this.els.bannerText;
            if (!b || !t) { return; }
            b.classList.remove("is-x", "is-o", "is-draw");
            if (this.status === "won") {
                var who = this.winPlayer === "X" ? "X" : "O";
                if (this.isAIMode() && this.winPlayer === "O") {
                    t.textContent = "AI (O) Wins!";
                } else if (this.isAIMode() && this.winPlayer === "X") {
                    t.textContent = "You Win!";
                } else {
                    t.textContent = "Player " + who + " Wins!";
                }
                b.classList.add(this.winPlayer === "X" ? "is-x" : "is-o");
                return;
            }
            if (this.status === "draw") {
                t.textContent = "It's a Draw!";
                b.classList.add("is-draw");
                return;
            }
            if (this.isAIMode()) {
                if (this.current === "X") {
                    t.textContent = "Your turn (X)";
                    b.classList.add("is-x");
                } else {
                    t.textContent = "AI thinking...";
                    b.classList.add("is-o");
                }
            } else {
                t.textContent = "Player " + this.current + "'s turn";
                b.classList.add(this.current === "X" ? "is-x" : "is-o");
            }
        },
        renderScores: function () {
            if (this.els.scoreX) { this.els.scoreX.textContent = this.scores.X; }
            if (this.els.scoreDraw) { this.els.scoreDraw.textContent = this.scores.draw; }
            if (this.els.scoreO) { this.els.scoreO.textContent = this.scores.O; }
        },

        /* ---------- win line ---------- */
        showWinLine: function (combo) {
            var line = this.els.winLine;
            if (!line) { return; }
            var first = this.cells[combo[0]];
            var last = this.cells[combo[2]];
            if (!first || !last) { return; }
            var boardRect = this.els.board.getBoundingClientRect();
            var a = first.getBoundingClientRect();
            var b = last.getBoundingClientRect();
            var x1 = a.left + a.width / 2 - boardRect.left;
            var y1 = a.top + a.height / 2 - boardRect.top;
            var x2 = b.left + b.width / 2 - boardRect.left;
            var y2 = b.top + b.height / 2 - boardRect.top;
            var dx = x2 - x1;
            var dy = y2 - y1;
            var len = Math.sqrt(dx * dx + dy * dy);
            var angle = Math.atan2(dy, dx) * 180 / Math.PI;
            line.style.left = x1 + "px";
            line.style.top = (y1 - 7) + "px";
            line.style.width = len + "px";
            line.style.transformOrigin = "left center";
            line.style.transform = "rotate(" + angle + "deg) scaleX(0)";
            line.classList.remove("show");
            // force reflow then animate
            void line.offsetWidth;
            line.style.transform = "rotate(" + angle + "deg) scaleX(1)";
            line.classList.add("show");
        },
        hideWinLine: function () {
            var line = this.els.winLine;
            if (!line) { return; }
            line.classList.remove("show");
            line.style.transform = "scaleX(0)";
        },

        /* ---------- toast ---------- */
        toast: function (msg) {
            var el = this.els.toast;
            if (!el) { return; }
            el.textContent = msg;
            el.classList.add("show");
            var self = this;
            clearTimeout(this._toastTimer);
            this._toastTimer = setTimeout(function () {
                el.classList.remove("show");
            }, 1600);
        }
    };

    global.Game = Game;
    global.Sound = Sound;

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", function () { Game.init(); });
    } else {
        Game.init();
    }
})(window);