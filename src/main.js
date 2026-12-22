// Entry point: waits for the pixel font, then starts Phaser with every scene.
//
// Testing shortcuts (add to the URL):
//   ?scene=Canal                start directly in a scene (Title, GiftShop, BikeStreet, KibbelingShop,
//                               CatchGame, Canal, BossArena, Ending, Controls, KeyTest, SceneSelect)
//   &dialogue=kibbeling_snowy   open a conversation right away
//   &x=600&y=200                start position (GiftShop, BikeStreet, KibbelingShop, Canal, BossArena)
//   &pause                      open the pause menu right away

import { controls } from './systems/controls.js';
import { music } from './systems/music.js';
import { WIDTH, HEIGHT, FONT } from './config.js';
import { PreloadScene } from './scenes/PreloadScene.js';
import { TitleScene } from './scenes/TitleScene.js';
import { GiftShopScene } from './scenes/GiftShopScene.js';
import { CanalScene } from './scenes/CanalScene.js';
import { BossArenaScene } from './scenes/BossArenaScene.js';
import { BikeStreetScene } from './scenes/BikeStreetScene.js';
import { KibbelingShopScene } from './scenes/KibbelingShopScene.js';
import { CatchGameScene } from './scenes/CatchGameScene.js';
import { EndingStub } from './scenes/stubs.js';
import { BossLabScene } from './scenes/BossLabScene.js';
import { SceneSelectScene } from './scenes/SceneSelectScene.js';
import { DevSettingsScene } from './scenes/DevSettingsScene.js';
import { ControlsScene } from './scenes/ControlsScene.js';
import { KeyTestScene } from './scenes/KeyTestScene.js';
import { PauseScene } from './scenes/PauseScene.js';

async function waitForFont() {
  try {
    await Promise.race([document.fonts.load(`8px ${FONT}`), new Promise((r) => setTimeout(r, 3000))]);
  } catch (e) {
    // fall back to the default font
  }
}

async function start() {
  await waitForFont();
  const game = new Phaser.Game({
    type: Phaser.AUTO,
    parent: 'game',
    width: WIDTH,
    height: HEIGHT,
    backgroundColor: '#0d0b14',
    pixelArt: true,
    roundPixels: true,
    scale: { mode: Phaser.Scale.FIT, autoCenter: Phaser.Scale.CENTER_BOTH },
    audio: { noAudio: true }, // sound effects use our own WebAudio blips (systems/audio.js)
    // Order matters: later scenes are drawn on top (Pause must be last).
    scene: [
      PreloadScene,
      TitleScene,
      GiftShopScene,
      BikeStreetScene,
      KibbelingShopScene,
      CatchGameScene,
      CanalScene,
      BossArenaScene,
      EndingStub,
      BossLabScene,
      SceneSelectScene,
      DevSettingsScene,
      ControlsScene,
      KeyTestScene,
      PauseScene,
    ],
  });
  controls.attach(game);
  music.attach(game); // background music per scene (src/data/music.js)
  window.__game = game; // handy for debugging in the browser console
  window.__music = music; // __music.state() shows what is playing
}

start();
