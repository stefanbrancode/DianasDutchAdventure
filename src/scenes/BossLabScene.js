// Developer test bench for the Magpie boss (not part of the story): ?scene=BossLab
//
// Arrow keys: move Diana   WASD: move Stefan (phase 3)   1 / 2 / 3: switch phase
// H: show hitboxes   B: dodge bot on/off   C: crash (end of phase 2)   V: defeat   K: covered look
//
// From the browser console / tools/cdp.py:
//   lab = __game.scene.getScene('BossLab')
//   lab.sim(35000, { phase: 1, bot: 'dodge' })   fast-forwards the fight without rendering and
//                                                returns hit counts and on-screen checks.

import { Character } from '../objects/Character.js';
import { MagpieBoss } from '../systems/boss/MagpieBoss.js';
import { makeStandTest } from '../systems/walk.js';
import { arenaLayout } from '../data/layout.js';
import { addOccluder } from '../systems/occluder.js';
import { textStyle } from '../config.js';

const INVINCIBLE_MS = 1200;

export class BossLabScene extends Phaser.Scene {
  constructor() {
    super('BossLab');
  }

  create() {
    const A = (this.A = arenaLayout());
    this.add.image(0, 0, 'bg_arena').setOrigin(0).setDepth(-1000);
    addOccluder(this, 'bg_arena', A.tree);
    this.canStand = makeStandTest({ polygon: A.polygon, blockers: A.blockers });

    this.players = [
      { ch: new Character(this, A.dianaStart.x + 60, A.dianaStart.y + 20, 'diana', { speed: 80 }), keys: 'arrows', hits: 0, inv: 0, alive: true },
      { ch: new Character(this, 300, 250, 'stefan', { speed: 80 }), keys: 'wasd', hits: 0, inv: 0, alive: false },
    ];
    this.players[1].ch.setVisible(false);
    this.boss = new MagpieBoss(this, A);

    this.debug = false;
    this.bot = null;
    this.gfx = this.add.graphics().setDepth(9000);
    this.info = this.add.text(4, 4, '', textStyle(8, '#ffffff', { stroke: '#000000', strokeThickness: 3 })).setDepth(9001);

    const kb = this.input.keyboard;
    this.keys = kb.addKeys('UP,DOWN,LEFT,RIGHT,W,A,S,D');
    kb.on('keydown-ONE', () => this.setPhase(1));
    kb.on('keydown-TWO', () => this.setPhase(2));
    kb.on('keydown-THREE', () => this.setPhase(3));
    kb.on('keydown-H', () => (this.debug = !this.debug));
    kb.on('keydown-B', () => (this.bot = this.bot ? null : 'dodge'));
    kb.on('keydown-K', () => this.boss.setCovered(!this.boss.covered));
    kb.on('keydown-C', () => this.crash());
    kb.on('keydown-V', () => this.defeat());
    this.paused = false;
    this.setPhase(1);
  }

  setPhase(p) {
    this.paused = false;
    this.boss.setPhase(p);
    if (p === 3) this.boss.setCovered(true);
    const st = this.players[1];
    st.alive = p === 3;
    st.ch.setVisible(p === 3);
    for (const pl of this.players) {
      pl.hits = 0;
      pl.inv = 0;
    }
    this.hitKinds = {};
    this.hitLog = [];
    this.elapsed = 0;
  }

  crash() {
    this.paused = true;
    this.boss.crash((spot) => {
      this.lastCrashSpot = spot;
      const st = this.players[1];
      st.ch.setPosition(spot.x, spot.y).setVisible(true);
    });
  }

  defeat() {
    this.paused = true;
    this.boss.defeat(() => (this.defeated = true));
  }

  hurtRect(ch) {
    const w = Math.round(ch.displayWidth * 0.45);
    const h = Math.round(ch.displayHeight * 0.6);
    return { x: ch.x - w / 2, y: ch.y - h - 2, w, h };
  }

  update(time, delta) {
    if (this.paused) return this.drawDebug();
    this.tick(delta, true);
    this.drawDebug();
  }

  // one fight step: players move (keys or bot), the boss moves/attacks, hits are counted
  tick(dt, useKeys) {
    this.elapsed += dt;
    const living = this.players.filter((p) => p.alive);
    for (const p of living) {
      let vx = 0;
      let vy = 0;
      if (this.bot) [vx, vy] = this.botMove(p, dt);
      else if (useKeys) {
        const k = this.keys;
        if (p.keys === 'arrows') {
          vx = (k.RIGHT.isDown ? 1 : 0) - (k.LEFT.isDown ? 1 : 0);
          vy = (k.DOWN.isDown ? 1 : 0) - (k.UP.isDown ? 1 : 0);
        } else {
          vx = (k.D.isDown ? 1 : 0) - (k.A.isDown ? 1 : 0);
          vy = (k.S.isDown ? 1 : 0) - (k.W.isDown ? 1 : 0);
        }
      }
      const [ox, oy] = [p.ch.x, p.ch.y];
      p.ch.walk(vx, vy, dt, this.canStand);
      // bot pressed against an edge: slide sideways towards the middle instead of standing still
      if (this.bot && (vx || vy) && Math.hypot(p.ch.x - ox, p.ch.y - oy) < 0.3) {
        p.botDir = [p.ch.x < 330 ? 1 : -1, p.ch.y > 220 ? -0.5 : 0.5];
        p.botT = 300;
      }
    }
    this.boss.update(0, dt, living.map((p) => ({ x: p.ch.x, y: p.ch.y })));
    for (const p of living) {
      p.inv -= dt;
      if (p.inv <= 0 && this.boss.hitTest(this.hurtRect(p.ch))) {
        p.hits++;
        p.inv = INVINCIBLE_MS;
        const k = this.boss.hazards.lastHit;
        this.hitKinds[k] = (this.hitKinds[k] || 0) + 1;
        (this.hitLog = this.hitLog || []).push([Math.round(this.elapsed / 100) / 10, Math.round(p.ch.x), Math.round(p.ch.y), Math.round(this.boss.gx), Math.round(this.boss.gy)]);
      }
      p.ch.setAlpha(p.inv > 0 && Math.floor(p.inv / 80) % 2 ? 0.4 : 1);
    }
    const s = this.boss.state();
    this.info.setText(`PHASE ${s.phase}  HITS ${this.players.map((p) => p.hits).join('/')}  T ${(this.elapsed / 1000).toFixed(0)}s  ${this.bot ? 'BOT ' + this.bot : ''}\n${s.action || ''}`);
  }

  // --------------------------------------------------------------- bots

  botMove(p, dt) {
    p.botT = (p.botT || 0) - dt;
    if (p.botT > 0 && p.botDir) return p.botDir;
    if (this.bot === 'still') return (p.botDir = [0, 0]);
    if (this.bot === 'wander') {
      p.botT = 600 + Math.random() * 800;
      const a = Math.random() * Math.PI * 2;
      p.botDir = Math.random() < 0.3 ? [0, 0] : [Math.cos(a), Math.sin(a)];
      return p.botDir;
    }
    // dodge: re-decide every 120 ms (a human-ish reaction time)
    p.botT = 120;
    const r = this.hurtRect(p.ch);
    const cx = r.x + r.w / 2;
    const cy = r.y + r.h / 2;
    let fx = 0;
    let fy = 0;
    for (const h of this.boss.hazards.list) {
      if (h.type === 'shot') {
        const rx = cx - h.x;
        const ry = cy - h.y;
        const vv = h.vx * h.vx + h.vy * h.vy || 1;
        const t = Math.max(0, Math.min(1.0, (rx * h.vx + ry * h.vy) / vv));
        const dx = cx - (h.x + h.vx * t);
        const dy = cy - (h.y + h.vy * t);
        const d = Math.hypot(dx, dy);
        if (d < 28 && (rx * h.vx + ry * h.vy) > -200) {
          const w = ((28 - d) / 28) * (1.3 - t) * 3;
          // head-on: sidestep towards the middle of the arena
          let n = d > 2 ? [dx / d, dy / d] : [-h.vy / Math.sqrt(vv), h.vx / Math.sqrt(vv)];
          if (d <= 2 && n[0] * (330 - p.ch.x) + n[1] * (220 - p.ch.y) < 0) n = [-n[0], -n[1]];
          fx += n[0] * w;
          fy += n[1] * w;
        }
      } else if (h.type === 'egg' && !h.landed) {
        const dx = p.ch.x - h.x;
        const dy = p.ch.y - h.y;
        const d = Math.hypot(dx, dy);
        if (d < 32) {
          fx += (d > 0.5 ? dx / d : 1) * 2.5;
          fy += (d > 0.5 ? dy / d : 0) * 2.5;
        }
      }
    }
    const a = this.boss.action;
    if (a && (a.type === 'tele' || a.type === 'swoop')) {
      const lx = a.to.x - a.from.x;
      const ly = a.to.y - a.from.y;
      const L = Math.hypot(lx, ly) || 1;
      const t = Math.max(0, Math.min(1, ((p.ch.x - a.from.x) * lx + (p.ch.y - a.from.y) * ly) / (L * L)));
      const dx = p.ch.x - (a.from.x + lx * t);
      const dy = p.ch.y - (a.from.y + ly * t);
      const d = Math.hypot(dx, dy);
      if (d < 50) {
        fx += (d > 0.5 ? dx / d : -ly / L) * 3;
        fy += (d > 0.5 ? dy / d : lx / L) * 3;
      }
    }
    // stay away from the bird and drift back to the middle of the arena
    const b = this.boss;
    const bd = Math.hypot(p.ch.x - b.gx, p.ch.y - b.gy);
    if (bd < 90) {
      fx += ((p.ch.x - b.gx) / (bd || 1)) * 0.8;
      fy += ((p.ch.y - b.gy) / (bd || 1)) * 0.8;
    }
    fx += ((330 - p.ch.x) / 200) * 0.4;
    fy += ((220 - p.ch.y) / 100) * 0.4;
    const m = Math.hypot(fx, fy);
    p.botDir = m < 0.35 ? [0, 0] : [fx / m, fy / m];
    return p.botDir;
  }

  // --------------------------------------------------------------- headless checks

  // Fast-forwards `ms` of fight in 16.7 ms steps (no rendering in between).
  sim(ms, { phase = null, bot = 'dodge' } = {}) {
    if (phase) this.setPhase(phase);
    this.bot = bot;
    const stats = { minTop: 999, minLeft: 999, maxRight: -999, maxBottom: -999, maxHazards: 0, outsideFloor: 0, kinds: {} };
    const seen = new Set();
    const steps = Math.round(ms / 16.7);
    for (let i = 0; i < steps; i++) {
      this.tick(16.7, false);
      const b = this.boss;
      const flying = b.phase > 1;
      const top = b.sprite.y - (flying ? 124 : 104);
      stats.minTop = Math.min(stats.minTop, top);
      const half = b.pose === 'stand' || b.pose === 'hop' ? 70 : 84;
      stats.minLeft = Math.min(stats.minLeft, b.sprite.x - half);
      stats.maxRight = Math.max(stats.maxRight, b.sprite.x + half);
      stats.maxBottom = Math.max(stats.maxBottom, b.sprite.y + (b.carriesStefan ? 54 : 0));
      if (!b.airOk(b.gx, b.gy)) stats.outsideFloor++;
      stats.maxHazards = Math.max(stats.maxHazards, b.hazards.list.length);
      for (const h of b.hazards.list) {
        if (!seen.has(h)) {
          seen.add(h);
          const k = h.kind || h.type;
          stats.kinds[k] = (stats.kinds[k] || 0) + 1;
        }
      }
      if (b.action && b.action.type === 'tele' && !seen.has(b.action)) {
        seen.add(b.action);
        stats.kinds.dive = (stats.kinds.dive || 0) + 1;
      }
    }
    this.bot = null;
    stats.hits = this.players.filter((p) => p.alive).map((p) => p.hits);
    stats.hitKinds = this.hitKinds;
    stats.hazardsNow = this.boss.hazards.list.length;
    stats.fxNow = this.boss.hazards.fx.length;
    for (const k of ['minTop', 'minLeft', 'maxRight', 'maxBottom']) stats[k] = Math.round(stats[k]);
    return stats;
  }

  drawDebug() {
    const g = this.gfx;
    g.clear();
    if (!this.debug) return;
    const b = this.boss.hurtbox();
    g.lineStyle(1, 0xff3040, 1).strokeRect(b.x, b.y, b.w, b.h);
    const ap = this.boss.aimPoint();
    g.fillStyle(0xff3040, 1).fillRect(ap.x - 1, ap.y - 1, 3, 3);
    for (const p of this.players) if (p.alive) {
      const r = this.hurtRect(p.ch);
      g.lineStyle(1, 0x40ff60, 1).strokeRect(r.x, r.y, r.w, r.h);
    }
    for (const h of this.boss.hazards.list) {
      if (h.type === 'shot' || h.landed) g.lineStyle(1, 0xffee00, 1).strokeCircle(h.x, h.type === 'egg' ? h.y - 3 : h.y, h.r);
      else g.lineStyle(1, 0xffee00, 0.4).strokeCircle(h.x, h.y - 3, h.r);
    }
    g.fillStyle(0x00ffff, 1).fillRect(this.boss.gx - 1, this.boss.gy - 1, 3, 3);
  }
}
