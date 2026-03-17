# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Running the Game

This is a pure browser game with no build system. It **must** be served over HTTP (not opened as a `file://` URL) due to audio/resource loading.

```bash
# Python (recommended)
python -m http.server
# Then open http://localhost:8000

# Or use VS Code Live Server extension on index.html
```

There are no tests, no linting, no package scripts. The `package-lock.json` has no corresponding `package.json` and can be ignored.

## Architecture

Single-page HTML5 canvas game. No frameworks, no bundler, no transpilation.

**Entry point**: `index.html` loads `game.js` then `game-improvements.js` via `<script>` tags at the bottom of `<body>`.

**File roles**:
- `game.js` (~4835 lines) — all core game logic: state variables, rendering, physics, AI, audio, shop, leaderboard
- `game-improvements.js` (~116 lines) — overflow functions that extend `game.js`: `useBomb()`, `togglePause()`, `advanceStage()`
- `style.css` (~2052 lines) — all game UI styles
- `leaderboard-styles.css` — leaderboard overlay styles
- `index.html` — canvas + all UI panels pre-declared as hidden `<div>` elements, shown/hidden by JS

**Canvas**: Fixed 800×700px. All game objects are drawn each frame; HTML elements are layered on top via CSS absolute positioning.

## Key Game Systems (all in `game.js`)

| System | Key globals | Key functions |
|--------|-------------|---------------|
| Game loop | `gameActive`, `gamePaused` | `gameLoop()` (requestAnimationFrame), `initGame()`, `startGame(difficulty)` |
| Player | `health`, `weaponLevel`, `boosterGauge` | drawn inline in `gameLoop` |
| Enemies | `enemies[]`, `enemyBullets[]`, `enemySpawnInterval` | `spawnEnemy()` (line 2290) |
| Boss | `currentBoss`, `bossActive`, `normalEnemiesDisabled` | boss spawns after 300pts per stage; 3 bosses across 3 stages |
| Stage | `currentStage`, `maxStage=3`, `stageTransitioning` | `advanceStage()` in game-improvements.js |
| Coins/Shop | `coins`, `ownedShips[]`, `currentShip` | `toggleShop()`, `buyShip()`, `selectShip()` |
| Leaderboard | localStorage key `spaceGameLeaderboard` | `showLeaderboard()`, `savePlayerName()` |
| Audio | Web Audio API (`audioContext`) + HTML5 Audio for SFX | `initAudio()` — BGM is disabled (no audio files present) |
| Developer console | `window.godMode`, `window.invincibleMode` | Activated with Ctrl+Shift+D |

## State Management

All game state is plain mutable globals at the top of `game.js`. There is no state management pattern — variables are mutated directly. `localStorage` persists only the leaderboard (`spaceGameLeaderboard`). Ship/coin data intentionally resets on every page load (cleared in `initGame()`).

## Audio

No audio files are included. BGM is stub-disabled (`startBackgroundMusic()` returns immediately). SFX paths are under `assets/audio/sfx/` — if files are added there, they load automatically. See `AUDIO_GUIDE.md` for details.

## Difficulty Scaling

- `easy`: enemy speed ×0.6, spawn rate reduced
- `normal`: enemy speed ×0.8
- `hard`: enemy speed ×1.25
- Additionally, enemy speed multiplies by 1.1 every 20 seconds of play (`enemySpeedMultiplier`)

## Controls (keyboard)

Arrow keys: move | A: shoot | Space: booster | B: bomb | Ctrl+Shift+D: dev console
