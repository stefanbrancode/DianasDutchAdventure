// Bitterballen thrown by Diana and Stefan in the boss fight: small golden-brown balls (drawn in
// code) that fly in a little arc, spin, and leave puffs of steam. Moved only by update(delta),
// so they freeze during dialogue and pause like everything else.
//
//   const balls = new Bitterballen(scene);
//   balls.throw('diana', from, to, { speed, arc });   flies from `from` to `to` (then a bit past it)
//   const hits = balls.update(delta, boss.hurtbox());  -> ['diana', ...] owners that hit this frame
//   balls.clear();

const TEX = 'bitterbal';
const PIXELS = [
  '...aaaa...',
  '.aabbbbaa.',
  '.abccbbba.',
  'abcbbbbbda',
  'abbbbdbbda',
  'abbdbbbbda',
  'abbbbbbdda',
  '.abbdbdda.',
  '.aaddddaa.',
  '...aaaa...',
];
const COLORS = { a: 0x5a2e0e, b: 0xc8782a, c: 0xf2c06a, d: 0x9a5520 };
const DEPTH = 6000; // in the air: above characters and the tree
const OVERSHOOT = 40; // px a ball keeps flying past its target before it drops

function ensureTexture(scene) {
  if (scene.textures.exists(TEX)) return;
  const g = scene.make.graphics({ x: 0, y: 0 }, false);
  PIXELS.forEach((row, y) => {
    [...row].forEach((ch, x) => {
      if (COLORS[ch] === undefined) return;
      g.fillStyle(COLORS[ch], 1).fillRect(x, y, 1, 1);
    });
  });
  g.generateTexture(TEX, PIXELS[0].length, PIXELS.length);
  g.destroy();
}

export class Bitterballen {
  constructor(scene) {
    this.scene = scene;
    this.list = [];
    ensureTexture(scene);
  }

  throw(owner, from, to, { speed = 300, arc = 14 } = {}) {
    let dx = to.x - from.x;
    let dy = to.y - from.y;
    let dist = Math.hypot(dx, dy);
    if (dist < 1) {
      dx = 1;
      dy = 0;
      dist = 1;
    }
    const sprite = this.scene.add.image(from.x, from.y, TEX).setDepth(DEPTH);
    this.list.push({
      owner,
      sprite,
      x: from.x,
      y: from.y,
      vx: (dx / dist) * speed,
      vy: (dy / dist) * speed,
      dist,
      traveled: 0,
      speed,
      arc: Math.min(arc, dist * 0.15),
      steamAcc: 0,
      spin: (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 6),
    });
  }

  // Moves every ball; returns the owners of the balls that hit `hurtbox` this frame.
  update(delta, hurtbox) {
    const dt = delta / 1000;
    const hits = [];
    for (const b of this.list) {
      const step = b.speed * dt;
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.traveled += step;
      const f = Math.min(1, b.traveled / b.dist);
      const lift = b.arc * Math.sin(Math.PI * f); // little arc above the straight line
      const drawY = b.y - lift;
      b.sprite.setPosition(Math.round(b.x), Math.round(drawY));
      b.sprite.rotation += b.spin * dt;

      b.steamAcc += delta;
      if (b.steamAcc > 70) {
        b.steamAcc = 0;
        this.steam(b.x, drawY - 3);
      }

      const r = 4;
      if (
        hurtbox &&
        b.x + r > hurtbox.x &&
        b.x - r < hurtbox.x + hurtbox.w &&
        drawY + r > hurtbox.y &&
        drawY - r < hurtbox.y + hurtbox.h
      ) {
        hits.push(b.owner);
        this.splat(b.x, drawY);
        b.dead = true;
      } else if (b.traveled > b.dist + OVERSHOOT || b.x < -20 || b.x > 660 || b.y < -20 || b.y > 380) {
        this.poof(b.x, drawY);
        b.dead = true;
      }
    }
    if (hits.length || this.list.some((b) => b.dead)) {
      for (const b of this.list) if (b.dead) b.sprite.destroy();
      this.list = this.list.filter((b) => !b.dead);
    }
    return hits;
  }

  steam(x, y) {
    const p = this.scene.add.circle(x + Phaser.Math.Between(-1, 1), y, 1.5, 0xffffff, 0.55).setDepth(DEPTH - 1);
    this.scene.tweens.add({ targets: p, y: y - 8, alpha: 0, scale: 2, duration: 420, onComplete: () => p.destroy() });
  }

  // Crumbs flying off the bird.
  splat(x, y) {
    for (let i = 0; i < 5; i++) {
      const c = this.scene.add
        .rectangle(x, y, 2, 2, i % 2 ? 0xc8782a : 0xf2c06a)
        .setDepth(DEPTH + 1);
      const a = Math.random() * Math.PI * 2;
      const d = 8 + Math.random() * 10;
      this.scene.tweens.add({
        targets: c,
        x: x + Math.cos(a) * d,
        y: y + Math.sin(a) * d + 6,
        alpha: 0,
        duration: 300,
        onComplete: () => c.destroy(),
      });
    }
  }

  // A miss: a small puff where it drops.
  poof(x, y) {
    const p = this.scene.add.circle(x, y, 3, 0xffffff, 0.5).setDepth(DEPTH - 1);
    this.scene.tweens.add({ targets: p, scale: 2.2, alpha: 0, duration: 260, onComplete: () => p.destroy() });
  }

  clear() {
    for (const b of this.list) b.sprite.destroy();
    this.list = [];
  }
}
