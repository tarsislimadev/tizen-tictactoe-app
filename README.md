# Tic Tac Toe TV (Tizen / Samsung TV)

A lightweight HTML5 + CSS3 + Vanilla JavaScript Tic-Tac-Toe game packaged as a
Tizen Web Application (`.wgt`) for Samsung TVs. Pure D-pad navigation, no
frameworks, works offline.

## Structure

```
config.xml        Tizen app metadata, 1080p screen feature, hwkey-event enabled
icon.png          512x423 launcher icon
index.html        1920x1080 semantic layout (HUD, 3x3 grid, controls, modal)
css/style.css     10-foot UI, focus rings, win-line + mark animations
js/game.js        Board state, win/draw detection, Minimax (alpha-beta) AI,
                  Web Audio SFX, localStorage scoreboard
js/navigation.js  D-pad focus controller, Return(10009) handling, exit modal
```

## Game modes

- **1P Easy** - AI plays random valid moves.
- **1P Hard** - Unbeatable Minimax AI (400ms natural delay).
- **2P Co-op** - Two players share one remote; turn banner shows whose move.

## Remote keys

| Key        | Code  | Action                                  |
|------------|-------|-----------------------------------------|
| ArrowUp    | 38    | Move focus up (controls -> grid row 2)  |
| ArrowDown  | 40    | Move focus down (grid row 2 -> controls)|
| ArrowLeft  | 37    | Move focus left (wraps within row)      |
| ArrowRight | 39    | Move focus right (wraps within row)     |
| Enter      | 13    | Place mark / trigger focused button     |
| Return     | 10009 | Reset match mid-game, else exit dialog  |

## Build / deploy

Open the folder in Tizen Studio (TV Web Application), then build a signed
`.wgt` and install on the Tizen TV Emulator or a Developer-Mode Samsung TV.
No external dependencies are required.