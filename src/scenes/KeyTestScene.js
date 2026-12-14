// Key test: shows every key the keyboard currently reports as held, and lights up the
// game actions. Use it on Diana's laptop: both players hold their keys at the same time;
// if a key does not light up, that keyboard can't handle the combination (ghosting).

import { controls, keyLabel } from '../systems/controls.js';
import { textStyle, COLORS } from '../config.js';

const PLAYERS = [
  { prefix: 'diana', name: 'DIANA', color: COLORS.pink, y: 112 },
  { prefix: 'stefan', name: 'STEFAN', color: COLORS.green, y: 176 },
];
const SLOTS = [
  { suffix: 'Up', label: 'UP' },
  { suffix: 'Down', label: 'DOWN' },
  { suffix: 'Left', label: 'LEFT' },
  { suffix: 'Right', label: 'RIGHT' },
  { suffix: 'Shoot', label: 'THROW' },
];

export class KeyTestScene extends Phaser.Scene {
  constructor() {
    super('KeyTest');
  }

  create(data = {}) {
    this.returnTo = data.returnTo || 'Title';
    this.lockUntil = this.time.now + 200;
    this.add.rectangle(0, 0, 640, 360, 0x0d0b14, 1).setOrigin(0);
    this.add.text(320, 14, 'KEY TEST', textStyle(16, COLORS.highlight)).setOrigin(0.5, 0);
    this.add
      .text(
        320,
        42,
        'Both players: hold your keys at the same time.\nEvery held key should light up. If one stays dark,\nthis keyboard cannot handle that combination.',
        textStyle(8, COLORS.dim, { align: 'center', lineSpacing: 6 }),
      )
      .setOrigin(0.5, 0);

    this.boxes = [];
    for (const p of PLAYERS) {
      this.add.text(40, p.y + 12, p.name, textStyle(8, p.color));
      SLOTS.forEach((s, i) => {
        const x = 130 + i * 98;
        const g = this.add.graphics();
        const label = this.add.text(x + 44, p.y + 6, s.label, textStyle(8)).setOrigin(0.5, 0);
        const keys = this.add.text(x + 44, p.y + 20, '', textStyle(8, COLORS.dim)).setOrigin(0.5, 0);
        this.boxes.push({ action: p.prefix + s.suffix, x, y: p.y, g, label, keys, color: p.color });
      });
    }

    this.heldText = this.add.text(320, 248, '', textStyle(8, COLORS.text, { align: 'center', lineSpacing: 6 })).setOrigin(0.5, 0);
    this.add.text(320, 336, 'ESC: back', textStyle(8, COLORS.dim)).setOrigin(0.5, 0);
  }

  update() {
    for (const b of this.boxes) {
      const on = controls.isDown(b.action);
      const fill = Phaser.Display.Color.HexStringToColor(b.color).color;
      b.g.clear();
      b.g.fillStyle(on ? fill : 0x1d1a2b, 1).fillRect(b.x, b.y, 88, 36);
      b.g.lineStyle(2, on ? 0xffffff : 0x4a4560, 1).strokeRect(b.x + 1, b.y + 1, 86, 34);
      b.label.setColor(on ? '#000000' : COLORS.text);
      b.keys.setText(controls.keysFor(b.action).map(keyLabel).join('/')).setColor(on ? '#000000' : COLORS.dim);
    }

    const held = controls.heldCodes();
    this.heldText.setText(
      `Keys held right now: ${held.length}\n` + (held.length ? held.map(keyLabel).join('  ') : '(none)'),
    );

    if (this.time.now > this.lockUntil && controls.codePressed('Escape')) {
      controls.consumeAll();
      this.scene.start('Controls', { returnTo: this.returnTo });
    }
  }
}
