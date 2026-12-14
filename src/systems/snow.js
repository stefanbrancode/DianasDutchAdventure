// Animated falling snow, drawn on top of the scene and fixed to the screen.

import { WIDTH, HEIGHT } from '../config.js';

export class Snowfall {
  constructor(scene, { count = 90, depth = 5000, alpha = 0.85 } = {}) {
    this.scene = scene;
    this.alpha = alpha;
    this.g = scene.add.graphics().setScrollFactor(0).setDepth(depth);
    this.flakes = [];
    for (let i = 0; i < count; i++) {
      this.flakes.push({
        x: Math.random() * WIDTH,
        y: Math.random() * HEIGHT,
        size: Math.random() < 0.25 ? 2 : 1,
        vy: 12 + Math.random() * 22,
        phase: Math.random() * Math.PI * 2,
        amp: 3 + Math.random() * 8,
      });
    }
    scene.events.on('update', this.update, this);
    scene.events.once('shutdown', () => scene.events.off('update', this.update, this));
  }

  update(time, delta) {
    const d = delta / 1000;
    const g = this.g;
    g.clear();
    g.fillStyle(0xffffff, this.alpha);
    for (const f of this.flakes) {
      f.y += f.vy * d;
      f.phase += d;
      if (f.y > HEIGHT + 2) {
        f.y = -2;
        f.x = Math.random() * WIDTH;
      }
      const x = Math.round(f.x + Math.sin(f.phase) * f.amp);
      g.fillRect(x, Math.round(f.y), f.size, f.size);
    }
  }
}
