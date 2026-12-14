// Title screen: canal background, falling snow, Start / Continue / Controls.
// Hidden: press F9 or type D-E-B-U-G for the scene select.

import { Menu } from '../systems/menu.js';
import { Snowfall } from '../systems/snow.js';
import { controls } from '../systems/controls.js';
import { loadCheckpoint, clearCheckpoint } from '../systems/save.js';
import { FIRST_SCENE, isStoryScene } from '../data/flow.js';
import { GAME_TITLE, GAME_SUBTITLE, textStyle } from '../config.js';

const SECRET = ['KeyD', 'KeyE', 'KeyB', 'KeyU', 'KeyG'];

export class TitleScene extends Phaser.Scene {
  constructor() {
    super('Title');
  }

  create() {
    this.leaving = false;
    this.secretIndex = 0;
    this.add.image(0, 0, 'bg_title').setOrigin(0);
    this.add.rectangle(0, 0, 640, 360, 0x0a0614, 0.3).setOrigin(0);
    new Snowfall(this, { count: 110 });

    const titleStyle = textStyle(16, '#ffffff', { stroke: '#2a1630', strokeThickness: 6 });
    this.add.text(320, 64, GAME_TITLE, titleStyle).setOrigin(0.5).setDepth(10);
    const sub = this.add
      .text(320, 92, GAME_SUBTITLE, textStyle(8, '#ff9ccc', { stroke: '#2a1630', strokeThickness: 4 }))
      .setOrigin(0.5)
      .setDepth(10);
    this.add.image(sub.x - sub.width / 2 - 10, 92, 'heart').setDepth(10);
    this.add.image(sub.x + sub.width / 2 + 10, 92, 'heart').setDepth(10);

    const checkpoint = loadCheckpoint();
    const items = [{ label: 'Start', action: () => this.startNew() }];
    if (checkpoint && isStoryScene(checkpoint)) {
      items.push({ label: 'Continue', action: () => this.leave(checkpoint) });
    }
    items.push({ label: 'Controls', action: () => this.leave('Controls', { returnTo: 'Title' }) });

    const panelH = items.length * 18 + 18;
    const panel = this.add.graphics().setDepth(50);
    panel.fillStyle(0x0d0b14, 0.82).fillRect(240, 200, 160, panelH);
    panel.lineStyle(2, 0xffffff, 1).strokeRect(241, 201, 158, panelH - 2);
    this.menu = new Menu(this, items, { x: 320, y: 210, spacing: 18, depth: 60, startIndex: items.length === 3 ? 1 : 0 });

    this.add
      .text(320, 344, 'ARROWS: choose   ENTER: select', textStyle(8, '#c9ced8', { stroke: '#000000', strokeThickness: 3 }))
      .setOrigin(0.5)
      .setDepth(10);

    // Fullscreen tip, placed on whole pixels (a half-pixel offset makes the pixel font lose rows).
    const tip = this.add
      .text(0, 320, 'Press F11 or Fn + F11 for full screen!', textStyle(8, '#ffd27f', { stroke: '#000000', strokeThickness: 3 }))
      .setDepth(10);
    tip.setX(Math.round(320 - tip.width / 2));

    this.cameras.main.fadeIn(400, 0, 0, 0);
  }

  startNew() {
    clearCheckpoint();
    this.leave(FIRST_SCENE);
  }

  leave(key, data = {}) {
    if (this.leaving) return;
    this.leaving = true;
    this.menu.enabled = false;
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(key, data));
  }

  update() {
    if (this.leaving) return;
    if (controls.codePressed('F9')) {
      controls.consumeAll();
      this.leave('SceneSelect');
      return;
    }
    for (const code of controls.pressedCodes()) {
      if (code === SECRET[this.secretIndex]) {
        this.secretIndex++;
        if (this.secretIndex === SECRET.length) {
          this.leave('SceneSelect');
          return;
        }
      } else if (code.startsWith('Key')) {
        this.secretIndex = code === SECRET[0] ? 1 : 0;
      }
    }
    this.menu.update();
  }
}
