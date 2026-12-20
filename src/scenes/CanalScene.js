// Scene 5: walking along the canal from left to right, Snowy following.
// Dialogue triggers at a few points; at the right end it fades to the boss arena.

import { GameScene } from './GameScene.js';
import { Character } from '../objects/Character.js';
import { controls } from '../systems/controls.js';
import { Snowfall } from '../systems/snow.js';
import { canalLayout } from '../data/layout.js';

export class CanalScene extends GameScene {
  constructor() {
    super('Canal');
  }

  create(data) {
    this.initBase(data);
    const L = (this.L = canalLayout());

    this.add.image(0, 0, 'bg_canal').setOrigin(0).setDepth(-1000);
    this.cameras.main.setBounds(0, 0, L.width, 360);

    const startX = Phaser.Math.Clamp(data.startX ?? L.startX, L.minX, L.maxX);
    this.diana = new Character(this, startX, L.feetY, 'diana', { speed: 92, sideOnly: true });
    this.snowy = new Character(this, startX - L.snowyGap, L.feetY + 3, 'snowy', { speed: 108, sideOnly: true });
    this.cameras.main.startFollow(this.diana, true, 0.12, 0.12);

    new Snowfall(this, { count: 80 });
    // Triggers behind the start position (when testing with ?x=) count as already done.
    this.triggers = L.triggers.map((t) => ({ ...t, done: t.x <= startX }));

    this.showHint('LEFT / RIGHT: walk');
    this.runTestHooks();
  }

  updateSnowy(delta) {
    const d = this.diana;
    const s = this.snowy;
    const behind = d.flipX ? 1 : -1;
    const targetX = d.x + behind * this.L.snowyGap;
    const dx = targetX - s.x;
    if (Math.abs(dx) > 3) {
      s.walk(Math.sign(dx), 0, delta);
    } else {
      s.walk(0, 0, delta);
      s.setFlipX(d.x < s.x);
    }
  }

  update(time, delta) {
    if (this.checkPause()) return;
    const L = this.L;

    if (this.busy) {
      this.diana.walk(0, 0, delta);
      this.updateSnowy(delta);
      return;
    }

    const ax = controls.axis('diana').x;
    this.diana.walk(ax, 0, delta, (x) => x >= L.minX && x <= L.maxX);
    this.updateSnowy(delta);

    for (const t of this.triggers) {
      if (!t.done && this.diana.x >= t.x) {
        t.done = true;
        this.dialogue.play(t.id);
        return;
      }
    }

    if (this.diana.x >= L.endX) this.goTo('BossArena');
  }
}
