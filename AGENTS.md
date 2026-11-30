# AGENTS.md

Tizen (Samsung TV) Tic-Tac-Toe. Pure HTML5/CSS3/vanilla JS, **no build step, no package manager, no dependencies**. Do not add a bundler, framework, or `package.json` unless asked.

## Verification (no test/lint tooling exists)
- Syntax-check JS after edits: `node --check js/game.js && node --check js/navigation.js`
- `config.xml` must stay well-formed XML (it is the Tizen manifest).
- There is no server-side test suite; game logic is verified by loading `js/game.js` in Node with stubbed `window`/`document`/`localStorage` globals (the IIFE only touches DOM inside `init()`).

## Architecture / wiring (not obvious from filenames)
- Two IIFE singletons attach to `window`: `Game` + `Sound` (js/game.js) and `Nav` (js/navigation.js).
- **Load order matters**: index.html loads `game.js` before `navigation.js`; `Nav` calls `Game.*` and `Sound.*` at runtime, so never reorder the `<script>` tags.
- `Game.init()` owns board state, rendering, AI, scoreboard, and DOM event binding; `Nav.init()` owns D-pad focus state and key handling. Focus state lives only in `Nav`; board state only in `Game`.
- Rendering is split: `Game.render()` updates marks/banner/scores; `Nav.render()` updates `.focused` classes. Keep them separate.

## Tizen-specific constraints
- `config.xml` must keep `hwkey-event="enable"` or the remote Return key (keyCode `10009`) will not reach JS.
- Return key (`10009`, also Back) resets an in-progress match, otherwise opens the exit modal that calls `tizen.application.getCurrentApplication().exit()`. Preserve this for Samsung QA.
- Layout is a fixed `1920x1080` landscape canvas with 5% safe margins for overscan; CSS uses fixed px, not responsive units.
- Remote keys: 37/38/39/40 arrows, 13 Enter, 10009 Return.

## Persistence
- localStorage keys: `ttt_scores_v1` (JSON `{X,O,draw}`) and `ttt_mode_v1` (mode string). All access is wrapped in try/catch; keep it that way.

## Files
- `PROMPT.md` / `PLAN.md` are the original spec and phased plan — the source of truth for intended behavior.
- `icon.png` is a generated 512x423 launcher icon; regenerate via a script if it must change (no image tooling is installed).