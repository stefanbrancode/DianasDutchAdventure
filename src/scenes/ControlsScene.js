// Controls menu: see and change every key. Settings are saved in the browser.
//   ENTER on an action: press a new key (replaces the current keys)
//   BACKSPACE on an action: press an extra key (adds a second key)
//   ESC: back
// Started from the title screen ({ returnTo: 'Title' }) or from the pause menu
// ({ returnTo: 'Pause' }, while the game scene stays paused underneath).

import { controls, ACTIONS } from '../systems/controls.js';
import { sfx } from '../systems/audio.js';
import { textStyle, COLORS } from '../config.js';

const GROUP_COLORS = { diana: COLORS.pink, stefan: COLORS.green, general: COLORS.text };
const ROW_Y = 40;
const ROW_H = 17;

export class ControlsScene extends Phaser.Scene {
  constructor() {
    super('Controls');
  }

  create(data = {}) {
    this.returnTo = data.returnTo || 'Title';
    this.index = 0;
    this.waiting = null; // { action, mode: 'replace' | 'add' }
    this.lockUntil = this.time.now + 150;

    this.add.rectangle(0, 0, 640, 360, 0x0d0b14, 1).setOrigin(0);
    this.add.text(320, 14, 'CONTROLS', textStyle(16, COLORS.highlight)).setOrigin(0.5, 0);

    this.rows = [
      ...ACTIONS.map((a) => ({ type: 'action', action: a })),
      { type: 'button', label: 'Key test (check the laptop keyboard)', run: () => this.openKeyTest() },
      { type: 'button', label: 'Reset to defaults', run: () => this.reset() },
      { type: 'button', label: 'Back', run: () => this.back() },
    ];

    this.rowTexts = this.rows.map((row, i) => {
      const y = ROW_Y + i * ROW_H;
      const label = this.add.text(70, y, row.type === 'action' ? row.action.label : row.label, textStyle(8));
      const keys = row.type === 'action' ? this.add.text(300, y, '', textStyle(8)) : null;
      return { label, keys };
    });
    this.cursor = this.add.image(0, 0, 'heart').setOrigin(1, 0);

    this.status = this.add.text(320, 318, '', textStyle(8, COLORS.highlight)).setOrigin(0.5, 0);
    this.help = this.add
      .text(320, 336, 'ENTER: change key   BACKSPACE: add extra key   ESC: back', textStyle(8, COLORS.dim))
      .setOrigin(0.5, 0);

    this.refresh();
  }

  refresh() {
    this.rows.forEach((row, i) => {
      const t = this.rowTexts[i];
      const selected = i === this.index;
      if (row.type === 'action') {
        const a = row.action;
        t.label.setColor(selected ? COLORS.highlight : GROUP_COLORS[a.group]);
        const conflicts = controls.conflictsFor(a.id);
        let keys = controls.labelFor(a.id);
        if (a.fixed) keys += '  (fixed)';
        if (conflicts.length) keys += '  !';
        t.keys.setText(keys).setColor(conflicts.length ? COLORS.warn : selected ? COLORS.highlight : COLORS.text);
      } else {
        t.label.setColor(selected ? COLORS.highlight : COLORS.text);
      }
    });
    const sel = this.rowTexts[this.index].label;
    this.cursor.setPosition(sel.x - 6, sel.y + 1);
    if (!this.waiting) {
      this.status.setColor(COLORS.warn);
      this.status.setText(controls.hasConflicts() ? 'Red keys are used by two actions!' : '');
    }
  }

  setStatus(text, color = COLORS.highlight) {
    this.status.setText(text).setColor(color);
  }

  startCapture(action, mode) {
    if (action.fixed) {
      sfx.error();
      this.setStatus('The pause key is always ESC.', COLORS.warn);
      return;
    }
    this.waiting = { action, mode };
    this.setStatus(`Press a key for ${action.label.toUpperCase()}  (ESC: cancel)`);
    controls.captureNextKey((code) => this.onCaptured(code));
  }

  onCaptured(code) {
    const { action, mode } = this.waiting;
    this.waiting = null;
    this.lockUntil = this.time.now + 150;
    if (code === 'Escape') {
      sfx.back();
      this.setStatus('Cancelled.', COLORS.dim);
      this.refresh();
      return;
    }
    if (controls.isReserved(code)) {
      sfx.error();
      this.refresh();
      this.setStatus('That key cannot be used (browser key).', COLORS.warn);
      return;
    }
    if (mode === 'add') controls.addKey(action.id, code);
    else controls.setKeys(action.id, [code]);
    sfx.select();
    this.refresh();
    if (!controls.hasConflicts()) this.setStatus(`${action.label}: ${controls.labelFor(action.id)}`, COLORS.green);
  }

  reset() {
    controls.resetDefaults();
    this.refresh();
    this.setStatus('Controls reset to defaults.', COLORS.green);
  }

  openKeyTest() {
    this.scene.start('KeyTest', { returnTo: this.returnTo });
  }

  back() {
    controls.cancelCapture();
    controls.consumeAll();
    if (this.returnTo === 'Pause') {
      this.scene.wake('Pause');
      this.scene.stop();
    } else {
      this.scene.start('Title');
    }
  }

  update() {
    if (this.waiting || this.time.now < this.lockUntil) return;
    const row = this.rows[this.index];
    if (controls.menuUp()) {
      controls.consumeAll();
      this.index = (this.index - 1 + this.rows.length) % this.rows.length;
      sfx.move();
      this.refresh();
    } else if (controls.menuDown()) {
      controls.consumeAll();
      this.index = (this.index + 1) % this.rows.length;
      sfx.move();
      this.refresh();
    } else if (controls.codePressed('Escape')) {
      controls.consumeAll();
      sfx.back();
      this.back();
    } else if (controls.codePressed('Backspace') && row.type === 'action') {
      controls.consumeAll();
      this.startCapture(row.action, 'add');
    } else if (controls.menuConfirm()) {
      controls.consumeAll();
      if (row.type === 'action') this.startCapture(row.action, 'replace');
      else {
        sfx.select();
        row.run();
      }
    }
  }
}
