// A vertical text menu with a heart cursor. Arrow keys (and Diana/Stefan up/down) move,
// Enter/Space selects, Esc calls onBack.

import { controls } from './controls.js';
import { sfx } from './audio.js';
import { textStyle, COLORS } from '../config.js';

export class Menu {
  constructor(scene, items, { x, y, spacing = 18, size = 8, align = 'center', depth = 100, onBack = null, startIndex = 0 }) {
    this.scene = scene;
    this.items = items;
    this.index = startIndex;
    this.onBack = onBack;
    this.align = align;
    this.enabled = true;
    this.lockUntil = scene.time.now + 150;
    this.texts = items.map((it, i) =>
      scene.add
        .text(x, y + i * spacing, it.label, textStyle(size))
        .setOrigin(align === 'center' ? 0.5 : 0, 0)
        .setScrollFactor(0)
        .setDepth(depth),
    );
    this.cursor = scene.add.image(0, 0, 'heart').setOrigin(1, 0).setScrollFactor(0).setDepth(depth);
    this.refresh();
  }

  refresh() {
    this.texts.forEach((t, i) => t.setColor(i === this.index ? COLORS.highlight : COLORS.text));
    const t = this.texts[this.index];
    const left = this.align === 'center' ? t.x - t.width / 2 : t.x;
    this.cursor.setPosition(Math.round(left - 6), Math.round(t.y + 1));
  }

  lock(ms = 150) {
    this.lockUntil = this.scene.time.now + ms;
  }

  update() {
    if (!this.enabled || this.scene.time.now < this.lockUntil) return;
    if (controls.menuUp()) {
      controls.consumeAll();
      this.move(-1);
    } else if (controls.menuDown()) {
      controls.consumeAll();
      this.move(1);
    } else if (controls.menuConfirm()) {
      controls.consumeAll();
      sfx.select();
      const item = this.items[this.index];
      if (item.action) item.action(item);
    } else if (this.onBack && controls.menuBack()) {
      controls.consumeAll();
      sfx.back();
      this.onBack();
    }
  }

  move(d) {
    const n = this.items.length;
    this.index = (this.index + d + n) % n;
    sfx.move();
    this.refresh();
  }
}
