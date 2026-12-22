// The Magpie in the boss fight: its sprite, movement and attacks (all hazards it creates).
//
// CONTRACT between the boss scene (src/scenes/BossArenaScene.js) and this module. The scene owns
// the fight flow, players, hearts, the health bar and bitterballen; this module owns the bird and
// everything it throws. Keep these method names and meanings; add whatever you need inside.
//
//   const boss = new MagpieBoss(scene, arenaLayout());
//   boss.setPhase(1 | 2 | 3)      phase 1: hops on the ground, throws junk (coins, keys, rings, spoons)
//                                 phase 2: flies carrying Stefan, eggs (shadow first) + feather rings
//                                 phase 3: flies alone, everything faster/denser + dive-bomb
//                                 Also clears all hazards and resets attack timers (used on restart).
//   boss.update(time, delta, targets)
//                                 Call every frame while the fight runs (not while paused, during
//                                 dialogue or between phases). targets: [{ x, y }] = feet of the
//                                 living players to aim at. Everything moves by `delta` here, NOT
//                                 with scene timers/tweens that would keep running during dialogue.
//   boss.hitTest(rect)            rect = a player's hurtbox { x, y, w, h } (world pixels).
//                                 Returns true if any hazard (or the dive-bombing bird) touches it.
//                                 A projectile that hits is removed (splat/poof).
//   boss.hurtbox()                { x, y, w, h } of the bird's body, for bitterballen hits.
//   boss.flashHit()               short white flash when a bitterbal lands.
//   boss.aimPoint()               { x, y } where auto-aimed bitterballen should fly to.
//   boss.clearHazards()           remove every projectile/egg/feather/shadow at once.
//   boss.crash(onDone)            end of phase 2: falls down, drops Stefan. onDone({ x, y }) gives
//                                 the spot where Stefan lands (feet), so the scene can make him playable.
//   boss.defeat(onDone)           end of phase 3: falls over, dazed (covered in bitterballen).
//   boss.setCovered(bool)         show the "covered in bitterballen" look (phase 3 and after).
//   boss.carriesStefan            true in phase 2: the scene must not draw its own Stefan then.
//   boss.sprite                   the main Phaser game object (for depth, camera shake, etc.).
//   boss.destroy()
//
// Extras (not needed by the scene): boss.hazards.list (live hazards, used by the test bot in
// BossLabScene), boss.state() for debugging, DIFFICULTY below for tuning.
//
// Art: src/systems/boss/magpieArt.js (texture 'magpie_big'), hazards: src/systems/boss/hazards.js.
// Test bench: ?scene=BossLab (keys 1/2/3 phase, H hitboxes, B dodge bot, C crash, V defeat).

import { makeMagpieTextures, MAGPIE_ORIGIN_Y, MAGPIE_BODY } from './magpieArt.js';
import { Hazards } from './hazards.js';
import { makeStandTest } from '../walk.js';
import { sfx } from '../audio.js';
import { devSettings } from '../tuning.js';

// ------------------------------------------------------------------ DIFFICULTY (tune here)
// Times in ms, speeds in px/s. [a, b] = random between a and b, except where marked
// "start -> end" (phase 1 ramps up over rampMs).
export const DIFFICULTY = {
  1: {
    moveSpeed: 30, // hopping speed on the ground
    firstAttack: 1500, // grace time after the phase (re)starts
    rampMs: 35000, // phase 1 slowly gets harder over this time
    junkEvery: [1800, 1250], // ms between throws, start -> end
    windup: 450, // beak open + caw before each throw (the telegraph)
    junkSpeed: [90, 115], // start -> end
    spreadChance: [0, 0.3], // chance a throw is a 3-way spread, start -> end
    spreadFrom: 12000, // no spreads before this time
    spreadAngle: 0.38, // radians between the shots of a spread
    minThrowDist: 100, // no throws while a player is closer than this (hops away instead)
  },
  2: {
    moveSpeed: 55,
    altitude: 70, // height above its shadow (Stefan dangles below)
    flap: 150, // ms per wing frame
    firstAttack: 1500,
    eggEvery: [3000, 3600],
    eggTelegraph: 1100, // shadow grows this long before the egg lands
    eggsPerVolley: [1, 1], // one egg on the player (+ extras when the range allows more)
    eggScatter: 55, // extra eggs land within this distance of a player
    featherEvery: [5200, 6200],
    featherCount: 14, // feathers in a full ring...
    featherGaps: 2, // ...minus this many gaps...
    gapSize: 3, // ...of this many feathers each
    featherSpeed: 60,
    junkEvery: [4500, 5500],
    junkSpeed: 100,
    spreadChance: 0.25,
    spreadAngle: 0.38,
    windup: 400,
  },
  3: {
    moveSpeed: 75,
    altitude: 55,
    flap: 110,
    firstAttack: 1800,
    eggEvery: [3000, 3600],
    eggTelegraph: 1100,
    eggsPerVolley: [1, 2], // first eggs go on the players, then extras nearby
    eggScatter: 60,
    featherEvery: [5200, 6000],
    featherCount: 14,
    featherGaps: 2,
    gapSize: 3,
    featherSpeed: 70,
    junkEvery: [3600, 4200],
    junkSpeed: 115,
    spreadChance: 0.35,
    spreadAngle: 0.36,
    windup: 300,
    diveFirst: 5000, // first dive-bomb after this long
    diveEvery: [9500, 11500],
    diveTelegraph: 900, // flashing + dotted path line before the swoop
    diveSpeed: 300,
    diveOvershoot: 90, // the swoop continues this far past the target
    diveAlt: 10, // height during the swoop
  },
};

// Where the bird's ground point (feet / shadow) may go. The flying frames reach ~124 px above
// the claws, so the altitude is capped to keep the whole bird on the 360 px screen.
const GROUND_BOX = { x0: 110, x1: 440, y0: 160, y1: 266 };
const AIR_BOX = { 2: { x0: 92, x1: 548, y0: 196, y1: 276 }, 3: { x0: 92, x1: 548, y0: 178, y1: 278 } };
const DIVE_BOX = { x0: 92, x1: 548, y0: 160, y1: 278 };
const FLY_TOP = 126; // px from the claws to the top of the raised wings
const JUNK = ['coin', 'key', 'ring', 'spoon'];

const rand = (a, b) => a + Math.random() * (b - a);
const pick = (r) => (Array.isArray(r) ? rand(r[0], r[1]) : r);
const lerp = (a, b, t) => a + (b - a) * t;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export class MagpieBoss {
  constructor(scene, layout) {
    makeMagpieTextures(scene);
    this.scene = scene;
    this.layout = layout;
    this.phase = 1;
    this.carriesStefan = false;
    this.covered = false;
    this.t = 0;
    this.home = { x: layout.magpie.x, y: layout.magpie.y };
    this.gx = this.home.x;
    this.gy = this.home.y;
    this.alt = 0;
    this.hopY = 0;
    this.facing = -1;
    this.flashT = 0;
    this.locked = false; // true during crash/defeat cutscenes
    this.groundOk = makeStandTest({ polygon: layout.polygon, blockers: layout.blockers, halfWidth: 26 });
    this.airOk = makeStandTest({ polygon: layout.polygon, halfWidth: 6 });

    this.shadow = scene.add.image(this.gx, this.gy, 'mb_shadow').setDepth(57).setAlpha(0.3);
    this.sprite = scene.add.sprite(this.gx, this.gy, 'magpie_big', 'stand_0').setOrigin(0.5, MAGPIE_ORIGIN_Y);
    this.line = scene.add.graphics().setDepth(59); // dive-bomb path telegraph
    this.hazards = new Hazards(scene, { onSplat: () => sfx.eggSplat && sfx.eggSplat() });
    this.stars = [];
    this.extras = []; // cutscene objects (falling Stefan, feathers)
    this.pose = 'stand';
    this.frame = 'stand_0';
    this.setPhase(1);
  }

  // ---------------------------------------------------------------- contract

  setPhase(p) {
    this.phase = p;
    // Dev setting 'Magpie attack rate': every "...Every" interval is divided by it.
    const rate = devSettings('boss').attackRate;
    this.D = Object.fromEntries(
      Object.entries(DIFFICULTY[p]).map(([k, v]) => [k, k.endsWith('Every') ? (Array.isArray(v) ? v.map((x) => x / rate) : v / rate) : v]),
    );
    this.carriesStefan = p === 2;
    this.locked = false;
    this.phaseT = 0;
    this.action = null;
    this.waypoint = null;
    this.hopT = 0;
    this.hopY = 0;
    this.flashT = 0;
    this.targetIdx = 0;
    this.pose = p === 1 ? 'stand' : 'fly';
    this.frameName = p === 1 ? 'stand_0' : p === 2 ? 'carry_0' : 'fly_0';
    this.clearHazards();
    this.clearCutscene();
    this.sprite.setRotation(0).setAngle(0);
    const first = this.D.firstAttack;
    this.timers = { junk: first, egg: first + 300, feather: first + 1800, dive: this.D.diveFirst || 1e9 };
    if (p === 1) {
      this.alt = 0;
      if (!this.groundOk(this.gx, this.gy)) {
        this.gx = this.home.x;
        this.gy = this.home.y;
      }
    }
    this.render();
  }

  update(time, delta, targets) {
    if (this.locked) return;
    const dt = Math.min(delta, 50);
    this.t += dt;
    this.phaseT += dt;
    if (this.flashT > 0) this.flashT -= dt;
    const tg = targets && targets.length ? targets : [{ x: 320, y: 220 }];
    if (this.phase === 1) this.updateGround(dt, tg);
    else this.updateAir(dt, tg);
    this.hazards.update(dt);
    this.render();
  }

  hitTest(rect) {
    if (this.action && this.action.type === 'swoop') {
      const b = this.hurtbox();
      // forgiving: the middle 70% of the body
      const r = { x: b.x + b.w * 0.15, y: b.y + b.h * 0.15, w: b.w * 0.7, h: b.h * 0.7 };
      if (r.x < rect.x + rect.w && r.x + r.w > rect.x && r.y < rect.y + rect.h && r.y + r.h > rect.y) {
        this.hazards.lastHit = 'dive';
        return true;
      }
    }
    return this.hazards.hitTest(rect);
  }

  hurtbox() {
    const b = MAGPIE_BODY[this.pose] || MAGPIE_BODY.fly;
    const x = this.facing > 0 ? b.x : -(b.x + b.w);
    return { x: Math.round(this.sprite.x + x), y: Math.round(this.sprite.y + b.y), w: b.w, h: b.h };
  }

  aimPoint() {
    const b = this.hurtbox();
    return { x: b.x + b.w / 2, y: b.y + b.h / 2 };
  }

  flashHit() {
    this.flashT = 70;
    this.sprite.setTintFill(0xffffff);
    if (this.locked) this.scene.time.delayedCall(70, () => this.sprite.active && this.sprite.clearTint());
  }

  clearHazards() {
    this.hazards.clear();
    if (this.line) this.line.clear();
  }

  crash(onDone) {
    this.locked = true;
    this.flashT = 0;
    this.sprite.clearTint();
    this.carriesStefan = false;
    this.clearHazards();
    this.action = null;
    // land somewhere on the floor (keep the current ground point if it is fine)
    if (!this.groundOk(this.gx, this.gy)) {
      const p = this.findFloor(this.gx, this.gy, this.groundOk);
      this.gx = p.x;
      this.gy = p.y;
    }
    const startY = this.gy - this.alt;
    this.pose = 'fly';
    this.setFrame('fly_1');
    this.sprite.setPosition(this.gx, startY).setDepth(3000);

    // Stefan falls out of the claws
    const side = this.gx > 320 ? -1 : 1;
    const land = this.findFloor(this.gx + side * 70, this.gy + 8, makeStandTest({ polygon: this.layout.polygon, blockers: this.layout.blockers, halfWidth: 8 }));
    let stefan = null;
    if (this.scene.textures.exists('stefan_taped_mb')) {
      const h = this.scene.textures.getFrame('stefan_taped_mb').height;
      stefan = this.scene.add.image(this.gx, startY - 4 + h, 'stefan_taped_mb').setOrigin(0.5, 1).setDepth(3001);
      this.extras.push(stefan);
      this.scene.tweens.add({ targets: stefan, x: land.x, duration: 700, ease: 'Sine.easeOut' });
      this.scene.tweens.add({ targets: stefan, y: land.y, duration: 700, ease: 'Bounce.easeOut', onUpdate: () => stefan.setDepth(stefan.y) });
    }
    sfx.caw && sfx.caw();
    this.scene.tweens.add({
      targets: this.sprite,
      y: this.gy,
      angle: this.facing * 25,
      duration: 650,
      ease: 'Quad.easeIn',
      onComplete: () => {
        this.alt = 0;
        this.pose = 'crash';
        this.sprite.setAngle(0).setDepth(this.gy);
        this.setFrame('crash_0');
        this.renderShadow();
        this.hazards.poof(this.gx, this.gy - 10, 2);
        this.featherBurst();
        this.scene.cameras.main.shake(220, 0.008);
        sfx.thud && sfx.thud();
        this.startStars();
      },
    });
    this.scene.time.delayedCall(1050, () => {
      if (stefan) {
        stefan.destroy();
        this.extras = this.extras.filter((e) => e !== stefan);
      }
      if (onDone) onDone({ x: Math.round(land.x), y: Math.round(land.y) });
    });
  }

  defeat(onDone) {
    this.locked = true;
    this.flashT = 0;
    this.sprite.clearTint();
    this.clearHazards();
    this.action = null;
    if (!this.groundOk(this.gx, this.gy)) {
      const p = this.findFloor(this.gx, this.gy, this.groundOk);
      this.gx = p.x;
      this.gy = p.y;
    }
    this.covered = true;
    this.pose = 'fly';
    this.sprite.setRotation(0).setPosition(this.gx, this.gy - this.alt).clearTint();
    this.setFrame('fly_1');
    sfx.caw && sfx.caw();
    this.scene.tweens.add({
      targets: this.sprite,
      y: this.gy,
      angle: this.facing * 30,
      duration: 800,
      ease: 'Quad.easeIn',
      onComplete: () => {
        this.alt = 0;
        this.pose = 'crash';
        this.sprite.setAngle(0).setDepth(this.gy);
        this.setFrame('crash_0');
        this.renderShadow();
        this.hazards.poof(this.gx, this.gy - 10, 2.2);
        this.featherBurst();
        this.scene.cameras.main.shake(260, 0.01);
        sfx.thud && sfx.thud();
        this.startStars();
        this.scene.time.delayedCall(500, () => onDone && onDone());
      },
    });
  }

  setCovered(on) {
    this.covered = !!on;
    this.setFrame(this.frame.replace(/_c$/, ''));
  }

  destroy() {
    this.clearHazards();
    this.clearCutscene();
    this.line.destroy();
    this.shadow.destroy();
    this.sprite.destroy();
  }

  // ---------------------------------------------------------------- phase 1: hopping on the ground

  updateGround(dt, targets) {
    const D = this.D;
    const ramp = clamp(this.phaseT / D.rampMs, 0, 1);
    const target = targets[0];
    this.timers.junk -= dt;

    if (this.action) {
      // winding up a throw: stand still, beak open, facing the target
      this.action.t += dt;
      this.pose = 'stand';
      this.hopY = 0;
      this.faceTo(target.x);
      this.frameName = this.action.t < this.action.dur ? 'stand_1' : 'stand_0';
      if (this.action.type === 'windup' && this.action.t >= this.action.dur) {
        this.throwJunk(this.mouth(), target, lerp(D.junkSpeed[0], D.junkSpeed[1], ramp), this.phaseT > D.spreadFrom && Math.random() < lerp(D.spreadChance[0], D.spreadChance[1], ramp), D.spreadAngle);
        this.action = { type: 'rest', t: 0, dur: 220 };
      } else if (this.action.type === 'rest' && this.action.t >= this.action.dur) {
        this.action = null;
      }
      return;
    }

    // hop towards the waypoint: airborne for the first 60% of each 520 ms hop
    if (!this.waypoint || Math.hypot(this.waypoint.x - this.gx, this.waypoint.y - this.gy) < 6) {
      this.waypoint = this.pickGroundWaypoint(targets);
    }
    const P = 520;
    this.hopT += dt;
    const u = (this.hopT % P) / P;
    const airborne = u < 0.6;
    if (airborne) {
      const dx = this.waypoint.x - this.gx;
      const dy = this.waypoint.y - this.gy;
      const d = Math.hypot(dx, dy) || 1;
      const step = Math.min(d, ((D.moveSpeed / 0.6) * dt) / 1000);
      const nx = this.gx + (dx / d) * step;
      const ny = this.gy + (dy / d) * step;
      if (this.groundOk(nx, ny)) {
        this.gx = nx;
        this.gy = ny;
      } else this.waypoint = null;
      if (Math.abs(dx) > 2) this.facing = dx > 0 ? 1 : -1;
      this.hopY = Math.sin((Math.PI * u) / 0.6) * 9;
      this.pose = 'hop';
      this.frameName = 'hop_1';
    } else {
      this.hopY = 0;
      this.pose = 'stand';
      this.frameName = u < 0.75 || u > 0.92 ? 'hop_0' : 'stand_0';
      // fairness: never throw point-blank; hop away from a player who is too close first
      // (unless she keeps chasing the bird for over 2.5 s)
      const near = Math.hypot(target.x - this.gx, target.y - this.gy) < D.minThrowDist;
      this.closeT = near ? (this.closeT || 0) + dt : 0;
      const tooClose = near && this.closeT < 2500;
      if (tooClose && (!this.waypoint || Math.hypot(this.waypoint.x - target.x, this.waypoint.y - target.y) < D.minThrowDist + 40)) {
        this.waypoint = this.pickGroundWaypoint(targets, D.minThrowDist + 50);
      }
      if (this.timers.junk <= 0 && !tooClose) {
        this.timers.junk = lerp(D.junkEvery[0], D.junkEvery[1], ramp) * rand(0.85, 1.15);
        this.action = { type: 'windup', t: 0, dur: D.windup };
        if (Math.random() < 0.5) sfx.caw && sfx.caw();
      }
    }
  }

  pickGroundWaypoint(targets, keepAway = 80) {
    const B = GROUND_BOX;
    for (let i = 0; i < 30; i++) {
      const x = rand(B.x0, B.x1);
      const y = rand(B.y0, B.y1);
      if (Math.hypot(x - this.gx, y - this.gy) < 50) continue;
      if (targets.some((t) => Math.hypot(t.x - x, t.y - y) < keepAway)) continue;
      if (this.groundOk(x, y)) return { x, y };
    }
    return { x: this.home.x, y: this.home.y };
  }

  // ---------------------------------------------------------------- phases 2 and 3: flying

  updateAir(dt, targets) {
    const D = this.D;
    const a = this.action;
    const box = AIR_BOX[this.phase];
    let speed = D.moveSpeed;
    let wantAlt = D.altitude;

    if (a && a.type === 'tele') {
      a.t += dt;
      speed = 0;
      this.drawDiveLine(a);
      if (a.t >= a.dur) {
        this.line.clear();
        this.action = { type: 'swoop', from: a.from, to: a.to, startAlt: this.alt, dist: 0, len: Math.hypot(a.to.x - a.from.x, a.to.y - a.from.y) };
        sfx.whoosh && sfx.whoosh();
      }
    } else if (a && a.type === 'swoop') {
      const dx = (a.to.x - a.from.x) / a.len;
      const dy = (a.to.y - a.from.y) / a.len;
      a.dist = Math.min(a.len, a.dist + (D.diveSpeed * dt) / 1000);
      this.gx = a.from.x + dx * a.dist;
      this.gy = a.from.y + dy * a.dist;
      const k = clamp(a.dist / Math.max(40, a.len * 0.3), 0, 1);
      this.alt = lerp(a.startAlt, D.diveAlt, Math.sin((k * Math.PI) / 2));
      this.facing = dx >= 0 ? 1 : -1;
      if (a.dist >= a.len) {
        this.action = { type: 'recover', t: 0, dur: 700 };
        this.waypoint = null;
      }
      this.pose = 'dive';
      this.frameName = 'dive_0';
      this.capAltitude();
      return;
    } else if (a && a.type === 'recover') {
      a.t += dt;
      speed = D.moveSpeed * 0.6;
      if (a.t >= a.dur) this.action = null;
    } else if (a && a.type === 'windup') {
      a.t += dt;
      speed = D.moveSpeed * 0.4;
      if (a.t >= a.dur) {
        a.fire();
        this.action = null;
      }
    }

    // move the ground point towards the waypoint, staying in the flight box
    if (speed > 0) {
      if (!this.waypoint || Math.hypot(this.waypoint.x - this.gx, this.waypoint.y - this.gy) < 8) this.waypoint = this.pickAirWaypoint(box);
      const dx = this.waypoint.x - this.gx;
      const dy = this.waypoint.y - this.gy;
      const d = Math.hypot(dx, dy) || 1;
      const step = Math.min(d, (speed * dt) / 1000);
      this.gx += (dx / d) * step;
      this.gy += (dy / d) * step;
      if (Math.abs(dx) > 4 && !(a && a.type === 'windup')) this.facing = dx > 0 ? 1 : -1;
    }
    // altitude: take off / climb back smoothly, bob a little
    const bob = Math.sin(this.t / 320) * 4;
    const goal = wantAlt + bob;
    this.alt += clamp(goal - this.alt, (-90 * dt) / 1000, (90 * dt) / 1000);
    this.capAltitude();

    // wing flaps (faster while telegraphing a dive); beak open while winding up
    const flap = a && a.type === 'tele' ? D.flap * 0.6 : D.flap;
    const up = Math.floor(this.t / flap) % 2 === 0;
    const base = this.carriesStefan ? 'carry' : 'fly';
    const cawing = a && (a.type === 'windup' || a.type === 'tele');
    this.pose = 'fly';
    this.frameName = `${base}_${up ? (cawing ? 2 : 0) : 1}`;

    if (a) return; // one attack at a time (eggs already falling keep falling)
    this.tickAttacks(dt, targets);
  }

  tickAttacks(dt, targets) {
    const D = this.D;
    const T = this.timers;
    for (const k of Object.keys(T)) T[k] -= dt;
    if (this.phase === 3 && T.dive <= 0) {
      T.dive = pick(D.diveEvery);
      T.feather = Math.max(T.feather, 1500);
      T.junk = Math.max(T.junk, 1200);
      this.startDive(this.nextTarget(targets));
      return;
    }
    if (T.egg <= 0) {
      T.egg = pick(D.eggEvery);
      this.dropEggs(targets);
    }
    if (T.feather <= 0) {
      T.feather = pick(D.featherEvery);
      T.junk = Math.max(T.junk, 700);
      this.windup(() => this.featherRing());
    } else if (T.junk <= 0) {
      T.junk = pick(D.junkEvery);
      const target = this.nextTarget(targets);
      this.windup(() => this.throwJunk(this.mouth(), target, D.junkSpeed, Math.random() < D.spreadChance, D.spreadAngle), target);
    }
  }

  windup(fire, faceTarget = null) {
    this.action = { type: 'windup', t: 0, dur: this.D.windup, fire };
    if (faceTarget) this.faceTo(faceTarget.x);
    if (Math.random() < 0.4) sfx.caw && sfx.caw();
  }

  // phase 3 alternates between the players
  nextTarget(targets) {
    return targets[this.targetIdx++ % targets.length];
  }

  pickAirWaypoint(box) {
    for (let i = 0; i < 30; i++) {
      const x = rand(box.x0, box.x1);
      const y = rand(box.y0, box.y1);
      if (Math.hypot(x - this.gx, y - this.gy) < 80) continue;
      if (this.airOk(x, y)) return { x, y };
    }
    return { x: clamp(this.home.x, box.x0, box.x1), y: clamp(this.home.y + 30, box.y0, box.y1) };
  }

  capAltitude() {
    // keep the raised wings on screen; never below the ground
    this.alt = clamp(this.alt, 0, Math.max(0, this.gy - FLY_TOP - 2));
  }

  // ---------------------------------------------------------------- attacks

  mouth() {
    if (this.phase === 1) return { x: this.gx + this.facing * 48, y: this.gy - this.hopY - 76 };
    return { x: this.gx + this.facing * 52, y: this.gy - this.alt - 36 };
  }

  throwJunk(from, target, speed, spread, spreadAngle) {
    const base = Math.atan2(target.y - 24 - from.y, target.x - from.x);
    const angles = spread ? [base - spreadAngle, base, base + spreadAngle] : [base];
    for (const ang of angles) {
      const kind = JUNK[Math.floor(Math.random() * JUNK.length)];
      this.hazards.addJunk(from.x, from.y, Math.cos(ang) * speed, Math.sin(ang) * speed, kind);
    }
    sfx.junkThrow && sfx.junkThrow();
  }

  featherRing() {
    const D = this.D;
    const c = this.aimPoint();
    const n = D.featherCount;
    const skip = new Set();
    // gaps spread around the ring
    const first = Math.floor(Math.random() * n);
    for (let g = 0; g < D.featherGaps; g++) {
      const start = (first + Math.round((g * n) / D.featherGaps) + Math.floor(rand(-1, 2))) % n;
      for (let k = 0; k < D.gapSize; k++) skip.add((start + k) % n);
    }
    const offset = Math.random() * ((Math.PI * 2) / n);
    for (let i = 0; i < n; i++) {
      if (skip.has(i)) continue;
      const ang = offset + (i / n) * Math.PI * 2;
      const vx = Math.cos(ang) * D.featherSpeed;
      const vy = Math.sin(ang) * D.featherSpeed;
      this.hazards.addFeather(c.x + Math.cos(ang) * 22, c.y + Math.sin(ang) * 14, vx, vy);
    }
    this.hazards.poof(c.x, c.y, 1.6);
    sfx.caw && sfx.caw();
  }

  dropEggs(targets) {
    const D = this.D;
    const n = Math.round(rand(D.eggsPerVolley[0], D.eggsPerVolley[1] + 0.49));
    const spots = [];
    // one egg on each player (they have the telegraph time to step away)
    this.eggIdx = (this.eggIdx || 0) + 1;
    for (let i = 0; i < targets.length && spots.length < n; i++) {
      const t = targets[(i + this.eggIdx) % targets.length];
      spots.push({ x: t.x + rand(-8, 8), y: t.y + rand(-4, 4) });
    }
    for (let tries = 0; spots.length < n && tries < 30; tries++) {
      const t = targets[Math.floor(Math.random() * targets.length)];
      const ang = Math.random() * Math.PI * 2;
      const r = rand(28, D.eggScatter);
      const p = { x: t.x + Math.cos(ang) * r, y: t.y + Math.sin(ang) * r * 0.7 };
      if (this.airOk(p.x, p.y) && spots.every((s) => Math.hypot(s.x - p.x, s.y - p.y) > 26)) spots.push(p);
    }
    for (const s of spots) this.hazards.addEgg(Math.round(clamp(s.x, 8, 632)), Math.round(clamp(s.y, 120, 300)), D.eggTelegraph * rand(0.95, 1.1));
  }

  startDive(target) {
    const D = this.D;
    const from = { x: this.gx, y: this.gy };
    let dx = target.x - from.x;
    let dy = target.y - from.y;
    let d = Math.hypot(dx, dy);
    if (d < 1) {
      dx = this.facing;
      dy = 0;
      d = 1;
    }
    dx /= d;
    dy /= d;
    // continue past the target until the dive box edge (at most overshoot)
    let len = d + D.diveOvershoot;
    const B = DIVE_BOX;
    const limit = (p, v, lo, hi) => (v > 0 ? (hi - p) / v : v < 0 ? (lo - p) / v : Infinity);
    len = Math.min(len, limit(from.x, dx, B.x0, B.x1), limit(from.y, dy, B.y0, B.y1));
    len = Math.max(len, 0);
    while (len > 20 && !this.airOk(from.x + dx * len, from.y + dy * len)) len -= 8; // end on the floor
    const to = { x: from.x + dx * len, y: from.y + dy * len };
    this.action = { type: 'tele', t: 0, dur: D.diveTelegraph, from, to };
    this.facing = dx >= 0 ? 1 : -1;
    sfx.caw && sfx.caw();
  }

  drawDiveLine(a) {
    const g = this.line;
    g.clear();
    const len = Math.hypot(a.to.x - a.from.x, a.to.y - a.from.y);
    if (len < 4) return;
    const ux = (a.to.x - a.from.x) / len;
    const uy = (a.to.y - a.from.y) / len;
    const alpha = 0.25 + 0.25 * Math.sin(a.t / 60);
    g.fillStyle(0xff3040, alpha);
    for (let s = 0; s < len; s += 10) g.fillRect(Math.round(a.from.x + ux * s) - 2, Math.round(a.from.y + uy * s) - 1, 5, 3);
    g.lineStyle(2, 0xff3040, alpha + 0.2);
    const ex = a.to.x;
    const ey = a.to.y;
    g.lineBetween(ex - 6, ey - 4, ex + 6, ey + 4);
    g.lineBetween(ex - 6, ey + 4, ex + 6, ey - 4);
  }

  // ---------------------------------------------------------------- drawing

  faceTo(x) {
    if (Math.abs(x - this.gx) > 4) this.facing = x > this.gx ? 1 : -1;
  }

  setFrame(name) {
    this.frame = this.covered && !name.endsWith('_c') ? name + '_c' : name;
    this.sprite.setFrame(this.frame);
  }

  render() {
    if (this.locked) return;
    const flying = this.phase > 1;
    this.setFrame(this.frameName || (flying ? 'fly_0' : 'stand_0'));
    this.sprite.setPosition(Math.round(this.gx), Math.round(this.gy - this.alt - this.hopY));
    this.sprite.setFlipX(this.facing < 0);
    this.sprite.setDepth(flying ? 3000 : this.gy);
    if (this.action && this.action.type === 'swoop') {
      const a = this.action;
      const dy = (a.to.y - a.from.y) / a.len;
      this.sprite.setRotation(clamp(dy * 0.7, -0.6, 0.6) * this.facing);
    } else this.sprite.setRotation(0);
    // tint: white flash on hit, red/white blinking while telegraphing a dive
    if (this.flashT > 0) this.sprite.setTintFill(0xffffff);
    else if (this.action && this.action.type === 'tele') {
      const k = Math.floor(this.action.t / 100) % 2;
      if (k) this.sprite.setTintFill(0xffffff);
      else this.sprite.setTint(0xff6060);
    } else this.sprite.clearTint();
    this.renderShadow();
  }

  renderShadow() {
    const k = clamp(this.alt / 120, 0, 1);
    this.shadow.setPosition(Math.round(this.gx), Math.round(this.gy) + 1);
    this.shadow.setScale(lerp(1.35, 0.95, k), lerp(1.2, 0.9, k)).setAlpha(lerp(0.32, 0.2, k));
  }

  // ---------------------------------------------------------------- cutscene bits

  findFloor(x, y, ok) {
    if (ok(x, y)) return { x, y };
    for (let r = 6; r < 300; r += 6) {
      for (let a = 0; a < 16; a++) {
        const px = x + Math.cos((a / 16) * Math.PI * 2) * r;
        const py = y + Math.sin((a / 16) * Math.PI * 2) * r * 0.6;
        if (px > 30 && px < 610 && ok(px, py)) return { x: px, y: py };
      }
    }
    return { x: this.home.x, y: this.home.y };
  }

  featherBurst() {
    for (let i = 0; i < 7; i++) {
      const f = this.scene.add.image(this.gx, this.gy - 20, 'mb_feather').setDepth(4000);
      this.extras.push(f);
      const ang = rand(Math.PI * 1.05, Math.PI * 1.95);
      this.scene.tweens.add({
        targets: f,
        x: this.gx + Math.cos(ang) * rand(30, 70),
        y: this.gy - 20 + Math.sin(ang) * rand(20, 50) + 40,
        angle: rand(-200, 200),
        alpha: 0,
        duration: rand(900, 1400),
        ease: 'Sine.easeOut',
        onComplete: () => {
          f.destroy();
          this.extras = this.extras.filter((e) => e !== f);
        },
      });
    }
  }

  startStars() {
    const cx = this.gx + this.facing * 38;
    const cy = this.gy - 36;
    for (let i = 0; i < 3; i++) this.stars.push(this.scene.add.image(cx, cy, 'mb_star').setDepth(this.gy + 1));
    this.starTween = this.scene.tweens.addCounter({
      from: 0,
      to: Math.PI * 2,
      duration: 1300,
      repeat: -1,
      onUpdate: (tw) => {
        const v = tw.getValue();
        this.stars.forEach((s, i) => {
          const a = v + (i * Math.PI * 2) / 3;
          s.setPosition(Math.round(cx + Math.cos(a) * 18), Math.round(cy + Math.sin(a) * 6));
          s.setDepth(Math.sin(a) > 0 ? this.gy + 1 : this.gy - 1);
        });
      },
    });
  }

  clearCutscene() {
    if (this.starTween) {
      this.starTween.remove();
      this.starTween = null;
    }
    for (const s of this.stars) s.destroy();
    this.stars = [];
    for (const e of this.extras) e.destroy();
    this.extras = [];
  }

  state() {
    return { phase: this.phase, gx: Math.round(this.gx), gy: Math.round(this.gy), alt: Math.round(this.alt), action: this.action && this.action.type, hazards: this.hazards.count(), frame: this.frame, locked: this.locked };
  }
}
