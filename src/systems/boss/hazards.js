// Everything the Magpie throws or drops: flying projectiles (junk, feathers), eggs that fall onto
// a growing shadow, and the small effects (poofs, sparkles, splats). Moved only by update(dt),
// so nothing runs on while the fight is paused or in dialogue.
//
// Hitboxes are deliberately smaller than the art (circles, radius in `HIT`).

const HIT = { junk: 4, feather: 3, egg: 11 };
const DEPTH = { splat: 55, shadow: 58, shot: 4000, fx: 4100, egg: 4200 };
const EGG_FALL_MS = 420; // the egg is visible for the last part of the telegraph
const EGG_ACTIVE_MS = 140; // after landing, the splash hurts for this long
const SCREEN = { x0: -24, y0: -24, x1: 664, y1: 384 };

function circleHitsRect(cx, cy, r, rect) {
  const nx = Math.max(rect.x, Math.min(cx, rect.x + rect.w));
  const ny = Math.max(rect.y, Math.min(cy, rect.y + rect.h));
  return (cx - nx) ** 2 + (cy - ny) ** 2 <= r * r;
}

export class Hazards {
  constructor(scene, { onSplat = null } = {}) {
    this.scene = scene;
    this.list = []; // live hazards: { type: 'shot' | 'egg', x, y, ... }
    this.fx = []; // effects that only look nice
    this.onSplat = onSplat;
  }

  // A spinning, glittering piece of stolen junk. kind: coin | key | ring | spoon.
  addJunk(x, y, vx, vy, kind) {
    const s = this.scene.add.image(x, y, 'mb_' + kind).setDepth(DEPTH.shot);
    this.list.push({ type: 'shot', kind, sprite: s, x, y, vx, vy, r: HIT.junk, t: 0, spin: (Math.random() < 0.5 ? -1 : 1) * (8 + Math.random() * 4), sparkleIn: 150 + Math.random() * 400 });
  }

  addFeather(x, y, vx, vy) {
    const s = this.scene.add.image(x, y, 'mb_feather').setDepth(DEPTH.shot);
    s.setRotation(Math.atan2(vx, -vy));
    this.list.push({ type: 'shot', kind: 'feather', sprite: s, x, y, vx, vy, r: HIT.feather, t: 0, wobble: Math.random() * 6 });
  }

  // An egg landing at (x, y) on the floor after `telegraphMs`; its shadow grows until then.
  addEgg(x, y, telegraphMs) {
    const shadow = this.scene.add.image(x, y, 'mb_shadow').setDepth(DEPTH.shadow).setAlpha(0.15).setScale(0.15, 0.2);
    const egg = this.scene.add.image(x, y, 'mb_egg').setDepth(DEPTH.egg).setVisible(false);
    this.list.push({ type: 'egg', x, y, t: 0, dur: telegraphMs, shadow, egg, landed: false, active: 0, r: HIT.egg });
  }

  poof(x, y, scale = 1) {
    const s = this.scene.add.image(x, y, 'mb_poof').setDepth(DEPTH.fx).setScale(0.5 * scale);
    this.fx.push({ sprite: s, life: 0, max: 260, kind: 'poof', scale });
  }

  sparkle(x, y) {
    const s = this.scene.add.image(x, y, 'mb_sparkle').setDepth(DEPTH.fx + 1).setScale(0.3);
    this.fx.push({ sprite: s, life: 0, max: 240, kind: 'sparkle' });
  }

  splat(x, y) {
    const s = this.scene.add.image(x, y, 'mb_splat').setDepth(DEPTH.splat).setScale(0.6);
    this.fx.push({ sprite: s, life: 0, max: 2400, kind: 'splat' });
  }

  update(dt) {
    const sec = dt / 1000;
    for (let i = this.list.length - 1; i >= 0; i--) {
      const h = this.list[i];
      h.t += dt;
      if (h.type === 'shot') {
        h.x += h.vx * sec;
        h.y += h.vy * sec;
        h.sprite.setPosition(Math.round(h.x), Math.round(h.y));
        if (h.kind === 'coin') h.sprite.setScale(Math.max(0.2, Math.abs(Math.cos(h.t / 90))), 1);
        else if (h.kind === 'feather') h.sprite.setRotation(Math.atan2(h.vx, -h.vy) + Math.sin(h.t / 90 + h.wobble) * 0.25);
        else h.sprite.rotation += (h.spin * dt) / 1000;
        if (h.sparkleIn !== undefined) {
          h.sparkleIn -= dt;
          if (h.sparkleIn <= 0) {
            h.sparkleIn = 250 + Math.random() * 450;
            this.sparkle(h.x + (Math.random() - 0.5) * 10, h.y + (Math.random() - 0.5) * 10);
          }
        }
        if (h.x < SCREEN.x0 || h.x > SCREEN.x1 || h.y < SCREEN.y0 || h.y > SCREEN.y1 || h.t > 12000) this.remove(i);
      } else if (h.type === 'egg') {
        if (!h.landed) {
          const u = Math.min(1, h.t / h.dur);
          // the shadow grows and darkens; it blinks just before the egg lands
          const blink = h.dur - h.t < 300 && Math.floor(h.t / 60) % 2 === 0;
          h.shadow.setScale(0.15 + 0.5 * u, 0.2 + 0.85 * u).setAlpha(blink ? 0.6 : 0.15 + 0.3 * u);
          const rem = h.dur - h.t;
          if (rem <= EGG_FALL_MS) {
            const fall = 1 - rem / EGG_FALL_MS; // 0 at the top -> 1 on the ground
            h.egg.setVisible(true).setPosition(h.x, Math.round(h.y - 4 - 260 * (1 - fall * fall))).setRotation(fall * 3);
          }
          if (h.t >= h.dur) {
            h.landed = true;
            h.active = EGG_ACTIVE_MS;
            h.egg.destroy();
            h.shadow.destroy();
            h.egg = h.shadow = null;
            this.splat(h.x, h.y);
            this.poof(h.x, h.y - 4, 0.8);
            if (this.onSplat) this.onSplat(h);
          }
        } else {
          h.active -= dt;
          if (h.active <= 0) this.list.splice(i, 1);
        }
      }
    }
    for (let i = this.fx.length - 1; i >= 0; i--) {
      const f = this.fx[i];
      f.life += dt;
      const u = f.life / f.max;
      if (u >= 1) {
        f.sprite.destroy();
        this.fx.splice(i, 1);
        continue;
      }
      if (f.kind === 'poof') f.sprite.setScale((0.5 + 0.7 * u) * f.scale).setAlpha(1 - u);
      else if (f.kind === 'sparkle') f.sprite.setScale(0.3 + Math.sin(u * Math.PI) * 0.9);
      else if (f.kind === 'splat') {
        f.sprite.setScale(Math.min(1, 0.6 + u * 8));
        f.sprite.setAlpha(u < 0.6 ? 1 : 1 - (u - 0.6) / 0.4);
      }
    }
  }

  // Removes and returns true for the first hazard touching rect.
  hitTest(rect) {
    for (let i = 0; i < this.list.length; i++) {
      const h = this.list[i];
      if (h.type === 'shot' && circleHitsRect(h.x, h.y, h.r, rect)) {
        this.lastHit = h.kind;
        this.poof(h.x, h.y, 0.7);
        this.remove(i);
        return true;
      }
      if (h.type === 'egg' && h.landed && h.active > 0 && circleHitsRect(h.x, h.y - 3, h.r, rect)) {
        h.active = 0;
        this.lastHit = 'egg';
        return true;
      }
    }
    return false;
  }

  remove(i) {
    const h = this.list[i];
    if (h.sprite) h.sprite.destroy();
    if (h.egg) h.egg.destroy();
    if (h.shadow) h.shadow.destroy();
    this.list.splice(i, 1);
  }

  clear() {
    while (this.list.length) this.remove(this.list.length - 1);
    for (const f of this.fx) f.sprite.destroy();
    this.fx = [];
  }

  count() {
    return this.list.length;
  }
}
