/* ============================================================
   navigation.js - TV remote D-pad navigation, focus controller,
                   Return (10009) key handling and exit modal.
   ============================================================ */
(function (global) {
    "use strict";

    var KEY = {
        UP: 38,
        DOWN: 40,
        LEFT: 37,
        RIGHT: 39,
        ENTER: 13,
        RETURN: 10009,
        BACK: 10009,     // Tizen Back/Return share 10009
        MEDIA_PLAY_PAUSE: 415,
        EXIT: 10182
    };

    var Nav = {
        area: "grid",       // 'grid' | 'controls' | 'modal'
        row: 0,
        col: 0,
        ctrlIndex: 0,       // 0 = New Game, 1 = Mode
        modalIndex: 0,      // 0 = Exit, 1 = Cancel
        cells: [],
        controls: [],
        modal: null,
        modalBtns: [],
        lastMoveTs: 0,

        init: function () {
            var self = this;
            this.cells = Array.prototype.slice.call(document.querySelectorAll(".cell"));
            this.controls = [
                document.getElementById("btnNewGame"),
                document.getElementById("btnMode")
            ];
            this.modal = document.getElementById("exitModal");
            this.modalBtns = [
                document.getElementById("btnExitConfirm"),
                document.getElementById("btnExitCancel")
            ];

            // Mouse/touch support for controls & modal (D-pad remains primary)
            this.controls.forEach(function (btn, i) {
                if (!btn) { return; }
                btn.addEventListener("mouseenter", function () {
                    if (self.area === "controls") {
                        self.ctrlIndex = i;
                        self.render();
                    }
                });
            });
            this.modalBtns.forEach(function (btn, i) {
                if (!btn) { return; }
                btn.addEventListener("mouseenter", function () {
                    if (self.area === "modal") {
                        self.modalIndex = i;
                        self.render();
                    }
                });
                btn.addEventListener("click", function () {
                    if (self.area !== "modal") { return; }
                    self.modalIndex = i;
                    self.activateModal();
                });
            });

            document.addEventListener("keydown", function (e) {
                self.onKey(e);
            });

            // Tizen hardware key events (Return / Back) for devices that
            // deliver them outside the standard keydown stream.
            if (typeof tizen !== "undefined" && tizen.tvinputdevice) {
                try {
                    tizen.tvinputdevice.registerKey("10009");
                    tizen.tvinputdevice.registerKey("Return");
                    tizen.tvinputdevice.registerKey("Back");
                } catch (e) { /* keys may already be registered */ }
            }

            this.render();
        },

        /* Throttle rapid repeats from held D-pad. */
        throttleOK: function () {
            var now = Date.now();
            if (now - this.lastMoveTs < 90) { return false; }
            this.lastMoveTs = now;
            return true;
        },

        onKey: function (e) {
            var code = e.keyCode || e.which;
            // Block native scrolling / back navigation on TV.
            if ([37, 38, 39, 40, 13, 10009, 8, 10182].indexOf(code) !== -1) {
                e.preventDefault();
            }

            if (this.area === "modal") {
                this.handleModalKey(code);
                return;
            }

            switch (code) {
                case KEY.UP:
                    this.moveUp();
                    break;
                case KEY.DOWN:
                    this.moveDown();
                    break;
                case KEY.LEFT:
                    this.moveLeft();
                    break;
                case KEY.RIGHT:
                    this.moveRight();
                    break;
                case KEY.ENTER:
                    this.activate();
                    break;
                case KEY.RETURN:
                case KEY.BACK:
                    this.handleReturn();
                    break;
                default:
                    break;
            }
        },

        /* ---------------- movement ---------------- */
        moveUp: function () {
            if (!this.throttleOK()) { return; }
            Sound.tick();
            if (this.area === "controls") {
                this.area = "grid";
                this.row = 2; // re-enter board at bottom row, keep col
                this.render();
                return;
            }
            if (this.area === "grid" && this.row > 0) {
                this.row--;
                this.render();
            }
        },
        moveDown: function () {
            if (!this.throttleOK()) { return; }
            Sound.tick();
            if (this.area === "grid") {
                if (this.row < 2) {
                    this.row++;
                    this.render();
                } else {
                    this.area = "controls";
                    this.render();
                }
            }
        },
        moveLeft: function () {
            if (!this.throttleOK()) { return; }
            Sound.tick();
            if (this.area === "grid") {
                this.col = (this.col + 2) % 3; // wrap within row
                this.render();
            } else if (this.area === "controls") {
                this.ctrlIndex = (this.ctrlIndex + 1) % 2;
                this.render();
            }
        },
        moveRight: function () {
            if (!this.throttleOK()) { return; }
            Sound.tick();
            if (this.area === "grid") {
                this.col = (this.col + 1) % 3; // wrap within row
                this.render();
            } else if (this.area === "controls") {
                this.ctrlIndex = (this.ctrlIndex + 1) % 2;
                this.render();
            }
        },

        /* ---------------- activation ---------------- */
        activate: function () {
            if (this.area === "grid") {
                Sound.click();
                Game.handleCellActivate(this.row, this.col);
            } else if (this.area === "controls") {
                Sound.click();
                this.pressControl(this.ctrlIndex);
            }
        },
        pressControl: function (index) {
            var btn = this.controls[index];
            if (btn) {
                btn.classList.add("pressed");
                var self = this;
                setTimeout(function () { btn.classList.remove("pressed"); }, 120);
                btn.click();
            }
            this.render();
        },

        /* ---------------- Return key / modal ---------------- */
        handleReturn: function () {
            Sound.click();
            var inProgress =
                Game.status === "playing" &&
                Game.board.some(function (v) { return v !== null; });

            if (inProgress) {
                // Mid-game: reset the current match.
                Game.resetGame();
                Game.toast("Match reset");
                this.area = "grid";
                this.row = 0;
                this.col = 0;
                this.render();
            } else {
                // Main / finished state: open exit confirmation.
                this.openModal();
            }
        },
        openModal: function () {
            this._prevArea = (this.area === "modal") ? "grid" : this.area;
            this.area = "modal";
            this.modalIndex = 0;
            if (this.modal) {
                this.modal.classList.add("show");
                this.modal.setAttribute("aria-hidden", "false");
            }
            this.render();
        },
        closeModal: function () {
            if (this.modal) {
                this.modal.classList.remove("show");
                this.modal.setAttribute("aria-hidden", "true");
            }
            this.area = this._prevArea || "grid";
            this.render();
        },
        handleModalKey: function (code) {
            if (code === KEY.LEFT || code === KEY.RIGHT ||
                code === KEY.UP || code === KEY.DOWN) {
                if (!this.throttleOK()) { return; }
                Sound.tick();
                this.modalIndex = (this.modalIndex + 1) % 2;
                this.render();
            } else if (code === KEY.ENTER) {
                this.activateModal();
            } else if (code === KEY.RETURN || code === KEY.BACK) {
                Sound.click();
                this.closeModal();
            }
        },
        activateModal: function () {
            Sound.click();
            if (this.modalIndex === 0) {
                this.exitApp();
            } else {
                this.closeModal();
            }
        },
        exitApp: function () {
            try {
                if (typeof tizen !== "undefined" &&
                    tizen.application &&
                    tizen.application.getCurrentApplication) {
                    tizen.application.getCurrentApplication().exit();
                    return;
                }
            } catch (e) { /* fall through */ }
            // Browser / emulator fallback.
            Game.toast("Exiting...");
            if (this.modal) {
                this.modal.classList.remove("show");
            }
        },

        /* ---------------- focus rendering ---------------- */
        render: function () {
            var i;
            for (i = 0; i < this.cells.length; i++) {
                this.cells[i].classList.remove("focused");
            }
            for (i = 0; i < this.controls.length; i++) {
                if (this.controls[i]) { this.controls[i].classList.remove("focused"); }
            }
            for (i = 0; i < this.modalBtns.length; i++) {
                if (this.modalBtns[i]) { this.modalBtns[i].classList.remove("focused"); }
            }

            if (this.area === "grid") {
                var idx = this.row * 3 + this.col;
                if (this.cells[idx]) { this.cells[idx].classList.add("focused"); }
            } else if (this.area === "controls") {
                if (this.controls[this.ctrlIndex]) {
                    this.controls[this.ctrlIndex].classList.add("focused");
                }
            } else if (this.area === "modal") {
                if (this.modalBtns[this.modalIndex]) {
                    this.modalBtns[this.modalIndex].classList.add("focused");
                }
            }
        }
    };

    global.Nav = Nav;

    if (document.readyState === "loading") {
        document.addEventListener("DOMContentLoaded", function () { Nav.init(); });
    } else {
        Nav.init();
    }
})(window);