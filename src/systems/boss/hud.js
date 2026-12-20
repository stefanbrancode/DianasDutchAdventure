// Boss fight HUD: hearts (top left) and a bar at the top centre. The bar shows either the
// phase-1 survival progress ("SURVIVE!") or the Magpie's health ("MAGPIE"), with two small
// markers (pink D, green S) that light up once Diana / Stefan have landed a hit (phase 3).
// Everything is fixed to the screen and drawn above the game, below the dialogue box.

import { textStyle } from '../../config.js';

const DEPTH = 9000;
const BAR = { x: 220, y: 10, w: 200, h: 10 };
const HEART_SCALE = 2;
const HEART_STEP = 17;

export class BossHud {
  constructor(scene) {
    this.scene = scene;
    const fixed = (o, d = 0) => o.setScrollFactor(0).setDepth(DEPTH + d);
    this.hearts = [];
    this.heartLabel = fixed(scene.add.text(10, 26, '', textStyle(8, '#ffffff', { stroke: '#000000', strokeThickness: 3 })));
    this.barG = fixed(scene.add.graphics());
    this.barLabel = fixed(
      scene.add.text(320, BAR.y + BAR.h + 4, '', textStyle(8, '#ffffff', { stroke: '#000000', strokeThickness: 3 })).setOrigin(0.5, 0),
    );
    this.markers = {
      diana: this.makeMarker(BAR.x + BAR.w + 12, 'D', 0xff9ccc),
      stefan: this.makeMarker(BAR.x + BAR.w + 28, 'S', 0x7fd18b),
    };
    this.mode = 'none';
    this.value = 0;
    this.flashUntil = 0;
    this.setMode('none');
  }

  makeMarker(x, letter, color) {
    const g = this.scene.add.graphics().setScrollFactor(0).setDepth(DEPTH);
    const t = this.scene.add
      .text(x, BAR.y + BAR.h / 2 + 1, letter, textStyle(8, '#ffffff'))
      .setOrigin(0.5)
      .setScrollFactor(0)
      .setDepth(DEPTH + 1);
    return { g, t, x, color, lit: false };
  }

  // Up to `max` hearts, `n` of them full.
  setHearts(n, max, label = '') {
    while (this.hearts.length < max) {
      const i = this.hearts.length;
      this.hearts.push(
        this.scene.add
          .image(10 + i * HEART_STEP, 10, 'heart')
          .setOrigin(0, 0)
          .setScale(HEART_SCALE)
          .setScrollFactor(0)
          .setDepth(DEPTH),
      );
    }
    this.hearts.forEach((h, i) => {
      h.setVisible(i < max);
      if (i < n) h.clearTint().setAlpha(1);
      else h.setTint(0x303040).setAlpha(0.7);
    });
    this.heartLabel.setText(label).setY(10 + 6 * HEART_SCALE + 4);
  }

  // Short pulse on the hearts after a hit.
  pulseHearts() {
    for (const h of this.hearts) {
      this.scene.tweens.add({ targets: h, scale: HEART_SCALE * 1.25, duration: 80, yoyo: true });
    }
  }

  // mode: 'none' | 'survive' | 'boss'. showMarkers: the D/S hit markers (phase 3).
  setMode(mode, showMarkers = false) {
    this.mode = mode;
    const on = mode !== 'none';
    this.barG.setVisible(on);
    this.barLabel.setVisible(on).setText(mode === 'survive' ? 'SURVIVE!' : 'MAGPIE');
    for (const m of Object.values(this.markers)) {
      m.g.setVisible(on && showMarkers);
      m.t.setVisible(on && showMarkers);
    }
    this.draw();
  }

  // v: 0..1 (survival progress, or boss health fraction).
  setValue(v) {
    this.value = Phaser.Math.Clamp(v, 0, 1);
    this.draw();
  }

  flashBar(ms = 70) {
    this.flashUntil = this.scene.time.now + ms;
    this.draw();
    this.scene.time.delayedCall(ms + 5, () => this.draw());
  }

  setMarker(who, lit) {
    const m = this.markers[who];
    if (!m || m.lit === lit) return;
    m.lit = lit;
    this.drawMarker(m);
    if (lit) this.scene.tweens.add({ targets: m.t, scale: 1.6, duration: 120, yoyo: true });
  }

  drawMarker(m) {
    const y = BAR.y + BAR.h / 2;
    m.g.clear();
    m.g.fillStyle(0x000000, 0.8).fillCircle(m.x, y, 8);
    m.g.fillStyle(m.lit ? m.color : 0x44404c, 1).fillCircle(m.x, y, 6);
    m.t.setColor(m.lit ? '#ffffff' : '#8a8494');
  }

  draw() {
    const g = this.barG;
    g.clear();
    if (this.mode === 'none') return;
    const { x, y, w, h } = BAR;
    g.fillStyle(0x000000, 0.75).fillRect(x - 3, y - 3, w + 6, h + 6);
    g.fillStyle(0x3a3346, 1).fillRect(x, y, w, h);
    const flash = this.scene.time.now < this.flashUntil;
    let color = this.mode === 'survive' ? 0x8fd3ff : 0xe0455a;
    if (flash) color = 0xffffff;
    const fw = Math.round(w * this.value);
    if (fw > 0) {
      g.fillStyle(color, 1).fillRect(x, y, fw, h);
      g.fillStyle(0xffffff, flash ? 0 : 0.25).fillRect(x, y, fw, 2); // shine
    }
    if (this.mode === 'boss') {
      g.fillStyle(0xffffff, 0.5).fillRect(x + w / 2, y, 1, h); // halfway tick (end of phase 2)
    }
    g.lineStyle(2, 0xffffff, 1).strokeRect(x - 1, y - 1, w + 2, h + 2);
    for (const m of Object.values(this.markers)) this.drawMarker(m);
  }
}
