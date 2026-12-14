// Pause menu, drawn on top of the paused game scene.

import { Menu } from '../systems/menu.js';
import { controls } from '../systems/controls.js';
import { textStyle, COLORS } from '../config.js';

export class PauseScene extends Phaser.Scene {
  constructor() {
    super('Pause');
  }

  create(data = {}) {
    this.from = data.from;
    this.add.rectangle(0, 0, 640, 360, 0x000000, 0.6).setOrigin(0);
    const g = this.add.graphics();
    g.fillStyle(COLORS.panel, 0.95).fillRect(220, 110, 200, 130);
    g.lineStyle(2, 0xffffff, 1).strokeRect(221, 111, 198, 128);
    this.add.text(320, 126, 'PAUSED', textStyle(16, COLORS.highlight)).setOrigin(0.5, 0);

    this.menu = new Menu(
      this,
      [
        { label: 'Resume', action: () => this.resumeGame() },
        { label: 'Controls', action: () => this.openControls() },
        { label: 'Quit to title', action: () => this.quit() },
      ],
      { x: 320, y: 166, spacing: 20, onBack: () => this.resumeGame() },
    );

    // scene.events outlives the scene, so swap the listener instead of adding one per pause.
    this.events.off('wake', this.onWake, this);
    this.events.on('wake', this.onWake, this);
  }

  onWake() {
    controls.consumeAll();
    this.menu.lock();
  }

  resumeGame() {
    controls.consumeAll();
    this.scene.resume(this.from);
    this.scene.stop();
  }

  openControls() {
    this.scene.launch('Controls', { returnTo: 'Pause' });
    this.scene.sleep();
  }

  quit() {
    this.scene.stop(this.from);
    this.scene.start('Title');
  }

  update() {
    this.menu.update();
  }
}
