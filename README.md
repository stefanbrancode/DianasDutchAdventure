# Diana's Christmas Adventure

A short top-down pixel art Christmas game (Phaser 3, plain JavaScript, no build step).
The design is in [GAME_DESIGN.md](GAME_DESIGN.md). How it was made, the decisions and what is left: [docs/DEVELOPMENT_LOG.md](docs/DEVELOPMENT_LOG.md).

## Get the game on your computer

You need two free programs (Windows):

- **Git**, to download the code: [git-scm.com](https://git-scm.com/download/win), or in a terminal `winget install Git.Git`
- **Python 3**, for the small local web server: [python.org](https://www.python.org/downloads/) (tick
  "Add python.exe to PATH" in the installer), or `winget install Python.Python.3.13`

The repository is private: ask the owner to add your GitHub account as a collaborator first.
Then open a terminal (PowerShell or Git Bash) in the folder where you want the game and run:

    git clone https://github.com/stefanbrancode/DianasDutchAdventure.git
    cd DianasDutchAdventure

The first time, Git opens a browser window to sign in to GitHub. Then run the game as described below.

To get the latest version later, run this inside the game folder:

    git pull

No Git? On the repository page on GitHub, click **Code** > **Download ZIP**, unzip it and use that folder
(you won't be able to `git pull` updates; download the ZIP again instead).

Just want to play, without Python? Use the ready-made offline .exe in `release/` (see [Offline .exe](#offline-exe)).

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
  - `&x=600&y=200` start position (GiftShop, BikeStreet, KibbelingShop, Canal, BossArena)
- Boss fight: `?scene=BossArena&phase=2` (or 3) starts in that phase. In the console, `s = __game.scene.getScene('BossArena')`, then `s.debugGod = true` (nobody gets hurt), `s.debugSkipPhase1()`, `s.debugSetHp(0.5)`, `s.debugState()`
- `?scene=BossLab`: test bench for the Magpie alone (keys 1/2/3 switch phase, H shows hitboxes)
- F9 > `Dev settings (difficulty)`: change the knobs of the bike crossing, catch game and boss fight (defaults and ranges in `src/systems/tuning.js`), then play that level. Saved in the browser only: put a value in `def` to make it the game default
- Catch game, in the browser console: `s = __game.scene.getScene('CatchGame')`, then `s.debugWin()`, `s.debugState()` or `s.spawnItem('sock', 320)`
  - `&pause` opens the pause menu
- Scene names: `Title, GiftShop, BikeStreet, KibbelingShop, CatchGame, Canal, BossArena, Ending, Controls, KeyTest, SceneSelect`

## Where things are

| What | Where |
|---|---|
| **All dialogue** | `src/data/dialogue.js` |
| Speakers (name colour, voice blip, portraits; `both` and `trio` show several) | `src/data/speakers.js` |
| Portraits (swap in real art here) | `src/data/portraits.js` + PNGs in `art/portraits/` |
| Scene order | `src/data/flow.js` |
| Positions / walkable areas | `src/data/layout.js` (reads `art/processed/meta.json`) |
| Walk-behind Christmas trees (outline + base line) | `TREES` in `src/data/layout.js`, cut out by `src/systems/occluder.js` |
| Game title | `src/config.js` |
| Scenes | `src/scenes/` |
| Dialogue box, controls, menus, snow | `src/systems/` |
| Music (which file plays in which scene, fallbacks, default volume) | `src/data/music.js`, files in `assets/music/` |
| Placeholder sprites (drawn in code) | `src/systems/sprites.js` |
| Backgrounds | `art/raw/` (AI originals) -> `tools/process_art.py` -> `art/processed/` |
| Bike street length (traffic part stacked twice) | `tools/make_long_street.py` + `STREET_LONG` in `src/data/layout.js` |
| Final card (text, bobbing speed) | `END_CARD` in `src/scenes/stubs.js`; frames `art/raw/Final_new_1..3.png` -> `tools/process_ending.py` -> `art/processed/ending_1..3.png` |
| Phaser library | `lib/phaser.min.js` (v3.80.1) |
| Pixel font | `assets/fonts/` (Press Start 2P, SIL Open Font License) |

## Status (milestone 3)

Done: title screen, controls menu with rebinding + key test, pause menu, checkpoints (Continue),
dialogue system, Scene 1 (gift shop, kidnapping), Scene 2 (bike crossing minigame), Scene 3 (walkable
kibbeling shop, Snowy as chef), Scene 4 (kibbeling catch minigame), Scene 5 (canal walk with Snowy),
Scene 6 (boss fight, all three phases). Scene 7: the ending dialogue, then a final card ("Multumesc pentru inca un an frumos <3, Craciun fericit!").
All characters are drawn in code at 32x56 (`src/systems/sprites.js`); the Magpie in `src/systems/boss/magpieArt.js`.

Difficulty tuning: `LANES` at the top of `src/scenes/BikeStreetScene.js` (bikes), `TUNE` at the top of
`src/scenes/CatchGameScene.js` (catch game), `TUNE` at the top of `src/scenes/BossArenaScene.js` (hearts,
boss health, throwing, `AIM_MODE`) and `DIFFICULTY` at the top of `src/systems/boss/MagpieBoss.js` (attacks).

Next: music, final playtest, rebuild the .exe.

## How to add music

1. Put the music files (mp3 or ogg, ideally 1 to 3 minutes; they loop) in `assets/music/`.
2. Open `src/data/music.js` and write each file name in the `file` of its track:

       cozy: { file: 'cozy.mp3', volume: 1 },

   | Track | Plays in |
   |---|---|
   | `cozy` | title screen, gift shop |
   | `chase` | from the Magpie's crash in the gift shop, bike crossing |
   | `sneaky` | kibbeling shop |
   | `silly` | catch game |
   | `winter` | canal |
   | `boss` | boss fight |
   | `ending` | ending |

   A track without a file plays another one instead (`FALLBACK` in the same file: sneaky, winter and
   ending use cozy; silly and boss use chase), so three files (cozy, chase, boss) already give music
   everywhere. Which scene plays which track is `SCENE_MUSIC`, also in that file.
3. Refresh the game (Ctrl+F5) and listen. If one track is louder than the others, lower its `volume`
   (0 to 1). The player's own music volume is in the pause menu (Esc > Music).
4. Rebuild the exe so it contains the music: `python tools/build_exe.py`, then copy
   `dist/Diana's Christmas Adventure.exe` to `release/`, commit and push.

Browsers only allow sound after the first key press, so the title music starts when a key is pressed.
In the browser console, `__music.state()` shows which track is playing.

## Offline .exe
Build a single Windows program that needs no Python or internet:

    python -m pip install --user pyinstaller    (once)
    python tools/build_exe.py

The result is `dist/Diana's Christmas Adventure.exe` (about 20 MB). A copy of the latest build is committed in
`release/` (copy it there after rebuilding). Re-run the build after changing game files;
it always bundles the current `index.html`, `src/`, `lib/`, `assets/`, `art/processed/` and `art/portraits/`.
Double-clicking the exe starts a small local server on `http://127.0.0.1:8642/` and opens the game in a Microsoft
Edge app window. Closing that window quits everything. Saves live in the game's own Edge profile
(`%LOCALAPPDATA%\DianasChristmasAdventure\EdgeProfile`), so keep the port fixed; problems are logged to
`%LOCALAPPDATA%\DianasChristmasAdventure\launcher.log`. Without Edge it falls back to the default browser.
The exe is not signed: on first run Windows SmartScreen shows "Windows protected your PC". Click "More info",
then "Run anyway". The launcher code is `tools/launcher.py`, the icon comes from `tools/make_icon.py`.

## Automated browser testing (for agents)
`tools/cdp.py` drives headless Edge through the DevTools protocol (no extra packages): real key presses, screenshots and console logs.
Run the game server first (`python tools/serve.py`), then `python tools/cdp.py plan.json`.
A plan looks like `{"url": "http://localhost:8123/?scene=Canal", "steps": [{"wait": 1000}, {"down": "ArrowRight"}, {"wait": 500}, {"up": "ArrowRight"}, {"shot": "canal"}, {"eval": "1+1"}]}`.
Screenshots go to `tools/shots/` (or set the `SHOTDIR` environment variable to an absolute folder, e.g. a scratchpad). The browser profile lives in `tools/edge-cdp-profile/`. To run several tests at once, give each its own server port (`python tools/serve.py 8201 --no-browser`) and its own `CDP_PORT` environment variable (e.g. 9401); each CDP port gets its own profile folder. Both are git-ignored. Stop any server you start when done.
