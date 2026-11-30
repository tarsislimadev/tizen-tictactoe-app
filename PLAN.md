# Tic-Tac-Toe Tizen TV App - Development Plan

## Project Overview
Build a Tic-Tac-Toe game for Samsung TV (Tizen OS) using HTML5, CSS3, and Vanilla JavaScript. The app uses a lightweight stack packaged as a Tizen Web Application (.wgt) for optimal performance on TV chipsets.

## Folder Structure
```
TicTacToeTizen/
├── config.xml        # Tizen app metadata, screen resolution, privileges
├── icon.png          # 512x423px app icon for Samsung TV launcher
├── index.html        # 1920x1080 semantic layout (HUD, 3x3 grid, controls)
├── css/
│   └── style.css     # 10-foot UI styling, focus rings, animations
└── js/
    ├── game.js       # Core board state, win detection, Minimax AI
    └── navigation.js # TV remote D-pad navigation and Return key handler
```

---

## Phase 1: Project Setup & Scaffold (Day 1)

### 1.1 Initialize Tizen Project
- [ ] Install Tizen Studio with Samsung TV Extension
- [ ] Configure Certificate Manager for TV app signing
- [ ] Create project using **TV Web Application > Empty** template
- [ ] Verify project structure matches folder structure above

### 1.2 Create `config.xml`
- [ ] Configure widget metadata (id, version, name)
- [ ] Set `tizen:application` with package ID
- [ ] Define content src as `index.html`
- [ ] Add feature for screen size: `http://tizen.org/feature/screen.size.normal.1080.1920`
- [ ] Set icon src to `icon.png`
- [ ] Configure tizen:profile as `tv-samsung`
- [ ] Set tizen:setting: screen-orientation="landscape", context-menu="disable", background-support="disable", encryption="disable", install-location="auto", hwkey-event="enable"

### 1.3 Create `icon.png`
- [ ] Design 512x423px app icon
- [ ] Place in project root

### 1.4 Build `index.html` Layout
- [ ] Semantic HTML5 structure at 1920x1080 resolution
- [ ] Include HUD area (scoreboard: X Wins, Draws, O Wins)
- [ ] Create 3x3 grid with 9 clickable/focusable cells
- [ ] Add bottom control bar with:
  - "New Game" button
  - "Mode Toggle" button (1P Easy / 1P Hard / 2P)
- [ ] Apply 5% safe margin from screen edges (overscan protection)
- [ ] Link css/style.css and js/game.js, js/navigation.js

### 1.5 Create Base `css/style.css`
- [ ] Reset and base styles for 1920x1080 canvas
- [ ] 10-foot UI typography (large, readable from distance)
- [ ] Grid layout for 3x3 board (CSS Grid)
- [ ] Focus styles: high-contrast border, scale(1.05), glow effect
- [ ] Control bar styling (below grid)
- [ ] Winning line animation container
- [ ] Modal styles for exit confirmation

---

## Phase 2: Core Game Logic & Navigation (Day 2)

### 2.1 Implement `js/game.js` - Game Engine
- [ ] **Board State Management**
  - 3x3 array representing cell values ('X', 'O', null)
  - Current player tracker ('X' or 'O')
  - Game mode state (1P-Easy, 1P-Hard, 2P)
  - Game status (playing, won, draw)

- [ ] **Win Detection**
  - Define 8 winning line combinations (3 rows, 3 cols, 2 diagonals)
  - Function `checkWin(board, player)` returning winning line indices or null
  - Function `checkDraw(board)` for full board with no winner

- [ ] **AI Implementation**
  - **Easy Mode**: Random valid move selection
  - **Hard Mode**: Minimax algorithm with alpha-beta pruning
  - Add 400ms delay before AI move for natural feel
  - AI plays as 'O' (second player)

- [ ] **Game Flow Functions**
  - `makeMove(row, col)` - place mark, check win/draw, switch player
  - `resetGame()` - clear board, reset state
  - `setMode(mode)` - switch between game modes
  - Scoreboard persistence via localStorage

### 2.2 Implement `js/navigation.js` - D-Pad Controller
- [ ] **Focus State Management**
  - Track cursor position: `focusRow` (0-2), `focusCol` (0-2) for grid
  - Track `focusArea`: 'grid' | 'controls'
  - Track `controlFocusIndex`: 0 (New Game) | 1 (Mode Toggle)

- [ ] **Key Event Handlers**
  - `ArrowUp` (38): Move up in grid; from row 0, no wrap; from controls -> grid row 2
  - `ArrowDown` (40): Move down in grid; from row 2 -> controls; from controls -> no wrap
  - `ArrowLeft` (37): Move left in grid (wrap within row); in controls move between buttons
  - `ArrowRight` (39): Move right in grid (wrap within row); in controls move between buttons
  - `Enter` (13): Place mark on focused empty cell; trigger focused control button
  - `Return` (10009): Reset match if mid-game; show exit confirmation if at main state

- [ ] **Focus Visual Updates**
  - Apply `.focused` class to active cell/button
  - Remove from previously focused element
  - Ensure smooth transitions

- [ ] **Integration with game.js**
  - Call `game.makeMove()` on Enter in grid
  - Call `game.resetGame()` on New Game button
  - Call `game.setMode()` on Mode Toggle button
  - Trigger AI move after player move in 1P modes

---

## Phase 3: Polish, Audio & Visual Effects (Day 3)

### 3.1 CSS Animations & Transitions
- [ ] X/O mark appearance animations (stroke drawing effect)
- [ ] Winning line animation: glowing strike-through across 3 cells
- [ ] Cell focus transition: border, scale(1.05), glow (0.15s ease)
- [ ] Button press feedback (scale down/up)
- [ ] Modal fade in/out

### 3.2 Web Audio API Sound Effects
- [ ] Create `AudioContext` manager
- [ ] Synthesized tones (no external files needed):
  - Cursor movement: short tick (200Hz, 50ms)
  - Mark placement: pop tone (440Hz, 100ms)
  - Victory: ascending chime (C-E-G, 300ms each)
  - Draw: buzzer (low frequency, 500ms)
  - Button press: soft click

### 3.3 Scoreboard & Persistence
- [ ] Display X Wins / Draws / O Wins in HUD
- [ ] Save/load from localStorage
- [ ] Reset scoreboard option (long press or menu)

### 3.4 Exit Confirmation Modal
- [ ] Overlay modal on Return key at main menu
- [ ] "Exit App" / "Cancel" options navigable via D-pad
- [ ] Call `tizen.application.getCurrentApplication().exit()` on confirm

---

## Phase 4: Testing, Device Deployment & Packaging (Day 4)

### 4.1 Tizen TV Emulator Testing
- [ ] Launch emulator (1920x1080 profile)
- [ ] Verify all key codes register correctly (37-40, 13, 10009)
- [ ] Test layout scaling and safe margins
- [ ] Verify focus navigation flows correctly
- [ ] Test all game modes (1P Easy, 1P Hard, 2P)
- [ ] Test win/draw detection and animations
- [ ] Test audio playback
- [ ] Test Return key behavior (reset vs exit)
- [ ] Test localStorage persistence across reloads

### 4.2 Physical Samsung TV Testing
- [ ] Enable Developer Mode on TV (Apps → 12345 → enter PC IP)
- [ ] Connect via Tizen Studio Device Manager
- [ ] Deploy and test with physical remote
- [ ] Verify D-pad responsiveness and focus visibility at 10 feet
- [ ] Test Return key on physical remote
- [ ] Verify overscan safety margins

### 4.3 Build & Package
- [ ] Build signed .wgt package in Tizen Studio
- [ ] Verify package installs and launches correctly
- [ ] Test sideload installation
- [ ] Prepare for Samsung Apps TV Seller Office submission (if applicable)

---

## Technical Checklist

### Required Tizen Features
- [ ] `hwkey-event="enable"` in config.xml for Return key (10009)
- [ ] `tizen:profile name="tv-samsung"`
- [ ] Screen size feature declaration
- [ ] Proper widget ID and versioning

### Remote Key Codes
| Key | Code | Action |
|-----|------|--------|
| ArrowUp | 38 | Move focus up |
| ArrowDown | 40 | Move focus down |
| ArrowLeft | 37 | Move focus left |
| ArrowRight | 39 | Move focus right |
| Enter | 13 | Select/Place mark |
| Return | 10009 | Reset/Exit |

### Winning Combinations (8 total)
- Rows: (0,0)-(0,1)-(0,2), (1,0)-(1,1)-(1,2), (2,0)-(2,1)-(2,2)
- Cols: (0,0)-(1,0)-(2,0), (0,1)-(1,1)-(2,1), (0,2)-(1,2)-(2,2)
- Diagonals: (0,0)-(1,1)-(2,2), (0,2)-(1,1)-(2,0)

---

## Dependencies
- **None** - Pure vanilla HTML5/CSS3/JS
- Tizen Studio for development and packaging
- Samsung TV or Emulator for testing

---

## Success Criteria
- [ ] App launches on Tizen TV Emulator and physical Samsung TV
- [ ] Full D-pad navigation works without mouse/pointer
- [ ] All 3 game modes playable
- [ ] AI (Easy/Hard) functions correctly
- [ ] Win/draw detection accurate
- [ ] Visual focus indicator clearly visible at 10 feet
- [ ] Audio feedback plays for all actions
- [ ] Return key behaves per Samsung QA requirements
- [ ] Scoreboard persists across sessions
- [ ] Signed .wgt package builds successfully
