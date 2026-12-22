// Dev settings (F9 scene select > "Dev settings"): change difficulty knobs per level, then play it.
// The knobs, their defaults and ranges are in src/systems/tuning.js; values are saved in this
// browser. Changed values are shown in pink.
//
//   level list : UP/DOWN choose, ENTER open, ESC back to the scene select
//   settings   : UP/DOWN choose, LEFT/RIGHT change (hold to repeat), ENTER on the bottom rows

import { controls } from '../systems/controls.js';
import { sfx } from '../systems/audio.js';
import { DEV_SETTINGS, devSettings, setDevSetting, resetDevSettings, formatDevValue } from '../systems/tuning.js';
import { textStyle, COLORS } from '../config.js';

const TOP = 48; // y of the first row
const ROW = 15; // row spacing
const LABEL_X = 70;
const VALUE_X = 560; // values are right-aligned here
const REPEAT_DELAY = 320; // hold LEFT/RIGHT: first repeat after this many ms...
const REPEAT_EVERY = 60; // ...then one step every this many ms

export class DevSettingsScene extends Phaser.Scene {
  constructor() {
    super('DevSettings');
  }

  create(data = {}) {
    this.group = data.group || null;
    this.index = 0;
    this.holdDir = 0;
    this.nextRepeat = 0;
    this.lockUntil = this.time.now + 150;
    this.add.rectangle(0, 0, 640, 360, 0x0d0b14, 1).setOrigin(0);
    const title = this.group ? `DEV SETTINGS: ${DEV_SETTINGS[this.group].title.toUpperCase()}` : 'DEV SETTINGS';
    this.add.text(320, 14, title, textStyle(16, COLORS.highlight)).setOrigin(0.5, 0);
    this.cursor = this.add.image(0, 0, 'heart').setOrigin(1, 0);
    this.rows = this.group ? this.settingRows() : this.levelRows();
    this.help = this.add
      .text(320, 342, '', textStyle(8, COLORS.dim))
      .setOrigin(0.5, 0)
      .setText(this.group ? 'UP/DOWN choose   LEFT/RIGHT change   ENTER select   ESC back' : 'UP/DOWN choose   ENTER open   ESC back');
    this.refresh();
  }

  // ---------------------------------------------------------------- rows

  levelRows() {
    const rows = Object.entries(DEV_SETTINGS).map(([key, g]) => ({
      label: g.title,
      enter: () => this.scene.start('DevSettings', { group: key }),
    }));
    rows.push({ label: 'Back', enter: () => this.back() });
    this.add
      .text(320, 300, 'Saved in this browser only. Tell Claude the values you\nwant to keep, to make them the game defaults.', textStyle(8, COLORS.dim, { align: 'center', lineSpacing: 4 }))
      .setOrigin(0.5, 0);
    return rows.map((r, i) => ({ ...r, text: this.add.text(LABEL_X + 120, TOP + 20 + i * 22, r.label, textStyle(8)) }));
  }

  settingRows() {
    const g = DEV_SETTINGS[this.group];
    const rows = g.items.map((s) => ({ setting: s, label: s.label }));
    rows.push({ label: 'Play this level', gap: 8, enter: () => this.scene.start(g.scene) });
    rows.push({ label: 'Reset this level to defaults', enter: () => this.reset() });
    rows.push({ label: 'Back', enter: () => this.back() });
    let y = TOP;
    return rows.map((r) => {
      y += r.gap || 0;
      const row = { ...r, text: this.add.text(LABEL_X, y, r.label, textStyle(8)) };
      if (r.setting) row.value = this.add.text(VALUE_X, y, '', textStyle(8)).setOrigin(1, 0);
      y += ROW;
      return row;
    });
  }

  refresh() {
    const values = this.group ? devSettings(this.group) : null;
    this.rows.forEach((r, i) => {
      r.text.setColor(i === this.index ? COLORS.highlight : COLORS.text);
      if (r.value) {
        const v = values[r.setting.id];
        r.value.setText(formatDevValue(r.setting, v)).setColor(v === r.setting.def ? COLORS.text : COLORS.pink);
      }
    });
    const t = this.rows[this.index].text;
    this.cursor.setPosition(Math.round(t.x - 6), Math.round(t.y + 1));
  }

  // ---------------------------------------------------------------- actions

  change(dir) {
    const r = this.rows[this.index];
    if (!r.setting) return;
    const s = r.setting;
    const cur = devSettings(this.group)[s.id];
    let v;
    if (s.fmt === 'bool') v = !cur;
    else {
      v = Phaser.Math.Clamp(cur + dir * s.step, s.min, s.max);
      v = Math.round(v / s.step) * s.step; // stay on the step grid
      v = Number(v.toFixed(4)); // no 0.30000000004
      v = Phaser.Math.Clamp(v, s.min, s.max);
    }
    if (v === cur) return;
    setDevSetting(this.group, s.id, v);
    sfx.move();
    this.refresh();
  }

  reset() {
    resetDevSettings(this.group);
    this.refresh();
  }

  back() {
    if (this.group) this.scene.start('DevSettings');
    else this.scene.start('SceneSelect');
  }

  // ---------------------------------------------------------------- input

  update(time) {
    if (time < this.lockUntil) return;
    if (controls.menuBack()) return this.back();
    if (controls.menuUp()) this.move(-1);
    if (controls.menuDown()) this.move(1);
    if (controls.menuConfirm()) {
      const r = this.rows[this.index];
      if (r.enter) {
        sfx.select();
        return r.enter();
      }
      if (r.setting && r.setting.fmt === 'bool') this.change(1);
    }
    if (!this.group) return;

    const left = controls.held.has('ArrowLeft') || controls.isDown('dianaLeft');
    const right = controls.held.has('ArrowRight') || controls.isDown('dianaRight');
    const dir = left === right ? 0 : left ? -1 : 1;
    if (dir === 0) {
      this.holdDir = 0;
    } else if (dir !== this.holdDir) {
      this.holdDir = dir;
      this.nextRepeat = time + REPEAT_DELAY;
      this.change(dir);
    } else if (time >= this.nextRepeat && this.rows[this.index].setting?.fmt !== 'bool') {
      this.nextRepeat = time + REPEAT_EVERY;
      this.change(dir);
    }
  }

  move(d) {
    this.index = (this.index + d + this.rows.length) % this.rows.length;
    this.refresh();
  }
}
