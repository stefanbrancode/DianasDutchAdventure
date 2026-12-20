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
    // A scene can offer one extra item (e.g. the boss fight's "Restart this phase") via pauseMenuItem().
    const fromScene = this.from ? this.scene.get(this.from) : null;
    const extra = fromScene && typeof fromScene.pauseMenuItem === 'function' ? fromScene.pauseMenuItem() : null;
    const items = [{ label: 'Resume', action: () => this.resumeGame() }];
    if (extra) items.push({ label: extra.label, action: () => this.resumeGame(extra.action) });
    items.push({ label: 'Controls', action: () => this.openControls() });
    items.push({ label: 'Quit to title', action: () => this.quit() });

    const panelH = 70 + items.length * 20;
    const panelW = extra ? 240 : 200;
    const top = Math.round(175 - panelH / 2);
    this.add.rectangle(0, 0, 640, 360, 0x000000, 0.6).setOrigin(0);
    const g = this.add.graphics();
    g.fillStyle(COLORS.panel, 0.95).fillRect(320 - panelW / 2, top, panelW, panelH);
    g.lineStyle(2, 0xffffff, 1).strokeRect(321 - panelW / 2, top + 1, panelW - 2, panelH - 2);
    this.add.text(320, top + 16, 'PAUSED', textStyle(16, COLORS.highlight)).setOrigin(0.5, 0);

    this.menu = new Menu(this, items, { x: 320, y: top + 56, spacing: 20, onBack: () => this.resumeGame() });

    // scene.events outlives the scene, so swap the listener instead of adding one per pause.
    this.events.off('wake', this.onWake, this);
    this.events.on('wake', this.onWake, this);
  }

  onWake() {
    controls.consumeAll();
    this.menu.lock();
  }

  resumeGame(then = null) {
    controls.consumeAll();
    this.scene.resume(this.from);
    this.scene.stop();
    if (typeof then === 'function') then();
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
