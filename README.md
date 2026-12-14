# Diana's Christmas Adventure

A short top-down pixel art Christmas game (Phaser 3, plain JavaScript, no build step).
The design is in [GAME_DESIGN.md](GAME_DESIGN.md).

## How to run

Double-click **start_game.bat**. It starts a small local web server (Python) and opens the game in your browser.
Close the black window to stop it.

Or from a terminal in this folder: `python tools/serve.py` (then open the address it prints).

The game cannot be opened by double-clicking index.html: browsers block the code files when they come
from `file://`, so a local server is needed.

## Controls (defaults, all changeable in the Controls menu)

| | Move | Throw |
|---|---|---|
| Diana | Arrow keys | Enter / Space |
| Stefan (boss phase 3) | W A S D | Left Shift |
| Talk / confirm | Space / Enter | |
| Pause | Esc | |

The Controls menu also has a **Key test** screen: use it on the laptop the game will be played on, with both
players holding their keys at once, to check that the keyboard registers every key.

## Testing shortcuts

- On the title screen press **F9** (or type `debug`) for the scene select.
- Start in a scene from the address bar: `http://localhost:8123/?scene=Canal`
  - `&dialogue=kibbeling_snowy` opens a conversation right away
  - `&x=600&y=200` start position (Canal, GiftShop, BossArena)
  - `&pause` opens the pause menu
- Scene names: `Title, GiftShop, BikeStreet, KibbelingShop, CatchGame, Canal, BossArena, Ending, Controls, KeyTest, SceneSelect`

## Where things are

| What | Where |
|---|---|
| **All dialogue** | `src/data/dialogue.js` |
| Speakers (name colour, voice blip) | `src/data/speakers.js` |
| Portraits (swap in real art here) | `src/data/portraits.js` + PNGs in `art/portraits/` |
| Scene order | `src/data/flow.js` |
| Positions / walkable areas | `src/data/layout.js` (reads `art/processed/meta.json`) |
| Walk-behind Christmas trees (outline + base line) | `TREES` in `src/data/layout.js`, cut out by `src/systems/occluder.js` |
| Game title | `src/config.js` |
| Scenes | `src/scenes/` |
| Dialogue box, controls, menus, snow | `src/systems/` |
| Placeholder sprites (drawn in code) | `src/systems/sprites.js` |
| Backgrounds | `art/raw/` (AI originals) -> `tools/process_art.py` -> `art/processed/` |
| Phaser library | `lib/phaser.min.js` (v3.80.1) |
| Pixel font | `assets/fonts/` (Press Start 2P, SIL Open Font License) |

## Status (milestone 1)

Done: title screen, controls menu with rebinding + key test, pause menu, checkpoints (Continue),
dialogue system, Scene 1 (gift shop, kidnapping), Scene 5 (canal walk with Snowy), boss arena
(walkable, no fight yet). Scenes 2, 3, 4 and 7 are placeholders that play their dialogue, so the whole
story can be clicked through.

Next: the bike crossing, the catch game, the kibbeling shop, the boss fight, real art and sound.

## Automated browser testing (for agents)
`tools/cdp.py` drives headless Edge through the DevTools protocol (no extra packages): real key presses, screenshots and console logs.
Run the game server first (`python tools/serve.py`), then `python tools/cdp.py plan.json`.
A plan looks like `{"url": "http://localhost:8123/?scene=Canal", "steps": [{"wait": 1000}, {"down": "ArrowRight"}, {"wait": 500}, {"up": "ArrowRight"}, {"shot": "canal"}, {"eval": "1+1"}]}`.
Screenshots go to `tools/shots/` (or set the `SHOTDIR` environment variable to an absolute folder, e.g. a scratchpad). The browser profile lives in `tools/edge-cdp-profile/`. Both are git-ignored. Stop any server you start when done.
