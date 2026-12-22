// Pause menu, drawn on top of the paused game scene. The 'Music' item changes the music volume:
// ENTER steps down (100% ... off, then back to 100%), LEFT/RIGHT go 10% down/up.

import { Menu } from '../systems/menu.js';
import { controls } from '../systems/controls.js';
import { music } from '../systems/music.js';
import { sfx } from '../systems/audio.js';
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
    this.musicItem = { label: this.musicLabel(), action: () => this.stepMusic() };
    items.push(this.musicItem);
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

  musicLabel() {
    const pct = Math.round(music.volume * 100);
    return pct ? `Music: ${pct}%` : 'Music: off';
  }

  // ENTER: 100 -> 80 -> 60 -> 40 -> 20 -> off -> 100.
  stepMusic() {
    const v = Math.round(music.volume * 10) / 10;
    this.setMusic(v <= 0 ? 1 : Math.max(0, Math.ceil(v * 5 - 1e-6) / 5 - 0.2));
  }

  setMusic(v) {
    music.setVolume(Math.round(v * 10) / 10);
    const i = this.menu.items.indexOf(this.musicItem);
    this.menu.texts[i].setText(this.musicLabel());
    this.menu.refresh();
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
    if (this.menu.items[this.menu.index] !== this.musicItem) return;
    const left = controls.pressed.has('ArrowLeft') || controls.justPressed('dianaLeft');
    const right = controls.pressed.has('ArrowRight') || controls.justPressed('dianaRight');
    if (left !== right) {
      this.setMusic(music.volume + (right ? 0.1 : -0.1));
      sfx.move();
    }
  }
}
