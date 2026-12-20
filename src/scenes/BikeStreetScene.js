// Scene 2 (minigame 1): cross the snowy street with its bike paths and roads, from the gift shop
// at the bottom to the kibbeling shop door at the top. Getting hit puts Diana back on the last
// safe strip (sidewalk or snowy island). Unlimited tries.
//
// The street rows (lanes, islands, curbs) come from bikeStreetLayout() in src/data/layout.js,
// the vehicle sprites from src/systems/vehicles.js, the funny hit lines from
// DIALOGUE.bike_street_hit_lines in src/data/dialogue.js.

import { GameScene } from './GameScene.js';
import { Character } from '../objects/Character.js';
import { controls } from '../systems/controls.js';
import { Snowfall } from '../systems/snow.js';
import { sfx, blip } from '../systems/audio.js';
import { bikeStreetLayout } from '../data/layout.js';
import { DIALOGUE } from '../data/dialogue.js';
import { VEHICLES, ensureVehicleTextures } from '../systems/vehicles.js';
import { textStyle } from '../config.js';

// ================================================================= TUNING (difficulty lives here)
//
// One line per traffic lane, from the BOTTOM (gift shop) to the TOP (kibbeling shop).
//   dir   :  1 = traffic goes to the right, -1 = to the left
//   speed :  pixels per second (Diana walks 95, the screen is 640 wide)
//   gap   :  [min, max] free space between two vehicles, in pixels (bumper to bumper).
//            Bigger gaps = easier. Time window to cross is roughly gap / speed seconds.
//   kinds :  vehicles in the lane, picked at random (list one twice to make it more common):
//            bike, bakfiets (cargo bike), car, scooter
// Safe snowy islands sit after lanes 3, 6, 8, 10, 13, 16 and 18. Vehicles are about as tall as Diana (56 px)
// and up to 84 px long (cars), so the gaps are wider than they look.
// Playtest 1: speeds +35%. Playtest 2: +10% more, and the street is twice as long (20 lanes):
// lanes 11-20 repeat the pattern of 1-10 another 10% faster.
const LANES = [
  { kinds: ['bike'], dir: 1, speed: 75, gap: [170, 270] }, //                          1  bike path
  { kinds: ['car', 'car', 'scooter'], dir: -1, speed: 84, gap: [200, 290] }, //           2  road
  { kinds: ['car', 'scooter'], dir: 1, speed: 95, gap: [200, 290] }, //                  3  road
  // ---- island ----
  { kinds: ['bike', 'bike', 'bike', 'bakfiets'], dir: -1, speed: 113, gap: [150, 230] }, //  4  bike path
  { kinds: ['car', 'scooter'], dir: 1, speed: 124, gap: [190, 270] }, //                  5  road
  { kinds: ['car', 'car', 'scooter'], dir: -1, speed: 136, gap: [190, 270] }, //           6  road
  // ---- island ----
  { kinds: ['scooter', 'car'], dir: 1, speed: 148, gap: [180, 270] }, //                7  road
  { kinds: ['bike', 'bike', 'bakfiets'], dir: -1, speed: 161, gap: [140, 220] }, //      8  bike path
  // ---- island ----
  { kinds: ['car', 'scooter'], dir: 1, speed: 175, gap: [170, 260] }, //                9  road
  { kinds: ['bike'], dir: -1, speed: 194, gap: [150, 230] }, //                        10  bike path
  // ---- island (between the two halves) ----
  { kinds: ['bike'], dir: 1, speed: 82, gap: [170, 270] }, //                         11  bike path
  { kinds: ['car', 'car', 'scooter'], dir: -1, speed: 92, gap: [200, 290] }, //          12  road
  { kinds: ['car', 'scooter'], dir: 1, speed: 104, gap: [200, 290] }, //                 13  road
  // ---- island ----
  { kinds: ['bike', 'bike', 'bike', 'bakfiets'], dir: -1, speed: 125, gap: [150, 230] }, // 14  bike path
  { kinds: ['car', 'scooter'], dir: 1, speed: 137, gap: [190, 270] }, //                 15  road
  { kinds: ['car', 'car', 'scooter'], dir: -1, speed: 150, gap: [190, 270] }, //          16  road
  // ---- island ----
  { kinds: ['scooter', 'car'], dir: 1, speed: 163, gap: [180, 270] }, //               17  road
  { kinds: ['bike', 'bike', 'bakfiets'], dir: -1, speed: 177, gap: [140, 220] }, //     18  bike path
  // ---- island ----
  { kinds: ['car', 'scooter'], dir: 1, speed: 192, gap: [170, 260] }, //               19  road
  { kinds: ['bike'], dir: -1, speed: 213, gap: [150, 230] }, //                        20  bike path
];

const DIANA_SPEED = 95; // walking speed, pixels per second
const HIT_INSET = 8; // vehicle hitboxes are this many px narrower on each side (forgiving)
const LANE_EDGE = 0.15; // the top 15% of a lane next to a curb or island is not dangerous yet
const TUMBLE_MS = 700; // how long Diana lies in the snow before she is put back
const BLINK_MS = 900; // after being put back she blinks for a moment (just a visual: she can be hit again)
const LINE_MS = 1600; // how long a funny line stays up
// Hop mode (F9 scene select: "Bike street (hop mode)", or ?scene=BikeStreet&mode=hop): every
// arrow press hops one tile, like the classic road-crossing arcade games. Up/down hop to the
// next lane, island or sidewalk (curbs are skipped); left/right hop `tileX` pixels.
const HOP = {
  tileX: 32, // px per left/right hop (the door is on this grid)
  ms: 140, // duration of one hop
  height: 6, // px Diana jumps up during a hop
  cooldown: 250, // ms after landing before the next hop can start (a press during it is kept)
};
const BELL = {
  distance: 150, // a cyclist may ring when it is this close (px) and riding towards Diana
  chance: 0.7, // chance that a cyclist rings (each cyclist decides once)
  cooldown: 2200, // at least this many ms between two bells
};
// ==================================================================================

const PAD = 30; // vehicles appear / disappear this far beyond the screen edge

export class BikeStreetScene extends GameScene {
  constructor() {
    super('BikeStreet');
  }

  create(data) {
    this.initBase(data);
    ensureVehicleTextures(this);
    const L = (this.L = bikeStreetLayout());

    this.add.image(0, 0, 'bg_bike_street').setOrigin(0).setDepth(-1000);
    const cam = this.cameras.main;
    cam.setBounds(0, 0, L.width, L.height);

    // Diana can walk anywhere between the goal sidewalk and the start sidewalk (not back into the shop).
    const startRow = L.rows[0];
    const goalRow = L.rows[L.rows.length - 1];
    this.bounds = { minX: 10, maxX: L.width - 10, minY: goalRow.y0 + 12, maxY: startRow.y1 - 4 };

    this.setupLanes();

    const testStart = data.startX !== undefined || data.startY !== undefined;
    const sx = Phaser.Math.Clamp(data.startX ?? L.start.x, this.bounds.minX, this.bounds.maxX);
    const sy = Phaser.Math.Clamp(data.startY ?? L.start.y, this.bounds.minY, this.bounds.maxY);
    this.diana = new Character(this, sx, sy, 'diana', { speed: DIANA_SPEED });
    this.diana.face('up');
    this.lastSafe = this.safeRowAt(sy) || startRow;
    this.hopMode = data.mode === 'hop';
    if (this.hopMode) this.setupHop();

    this.hits = 0;
    this.lineIndex = 0;
    this.lastBell = -99999;
    this.blinkUntil = 0;
    this.bubbles = [];
    this.startTime = this.time.now;

    this.addDoorArrow();
    new Snowfall(this, { count: 90 });

    cam.setFollowOffset(0, 60); // keep Diana in the lower part of the screen: more street ahead
    if (testStart || data.testDialogue) {
      this.state = 'play';
      cam.startFollow(this.diana, true, 0.1, 0.1);
      this.showHint(this.hintText());
    } else {
      // Show the kibbeling shop first, then pan down the street to Diana.
      this.state = 'intro';
      cam.scrollY = 0;
      const target = Phaser.Math.Clamp(sy - 60 - 180, 0, L.height - 360);
      this.tweens.add({
        targets: cam,
        scrollY: target,
        delay: 700,
        duration: 3400,
        ease: 'Sine.easeInOut',
        onComplete: () => this.startPlaying(),
      });
    }
    this.runTestHooks();
  }

  startPlaying() {
    if (this.state !== 'intro') return;
    this.state = 'play';
    this.startTime = this.time.now;
    this.cameras.main.startFollow(this.diana, true, 0.1, 0.1);
    this.showHint(this.hintText());
  }

  hintText() {
    return this.hopMode ? 'Hop across with the arrows! Watch out for cyclists' : 'Cross the street! Watch out for cyclists';
  }

  // ---------------------------------------------------------------- hop mode

  // Stops: one standing spot per lane, island and sidewalk (bottom to top); curbs are skipped.
  setupHop() {
    const b = this.bounds;
    const base = this.L.start.x; // the grid runs through the start spot (and the door)
    this.hopKMin = Math.ceil((b.minX - base) / HOP.tileX);
    this.hopKMax = Math.floor((b.maxX - base) / HOP.tileX);
    this.stops = this.L.rows
      .filter((r) => r.type !== 'curb')
      .map((r) => ({ row: r, y: Phaser.Math.Clamp(Math.round(r.y0 + (r.y1 - r.y0) * 0.6), b.minY, b.maxY) }));
    const d = this.diana;
    this.stopIdx = this.nearestStop(d.y);
    d.x = this.snapX(d.x);
    d.y = this.stops[this.stopIdx].y;
    d.setDepth(d.y);
    this.hopping = false;
    this.hopQueue = null;
    this.hopReadyAt = 0;
  }

  snapX(x) {
    const base = this.L.start.x;
    const k = Phaser.Math.Clamp(Math.round((x - base) / HOP.tileX), this.hopKMin, this.hopKMax);
    return base + k * HOP.tileX;
  }

  nearestStop(y) {
    let best = 0;
    this.stops.forEach((s, i) => {
      if (Math.abs(s.y - y) < Math.abs(this.stops[best].y - y)) best = i;
    });
    return best;
  }

  updateHop() {
    const moves = [['dianaUp', 0, -1], ['dianaDown', 0, 1], ['dianaLeft', -1, 0], ['dianaRight', 1, 0]];
    for (const [action, dx, dy] of moves) if (controls.justPressed(action)) this.hopQueue = [dx, dy];
    if (!this.hopping && this.hopQueue && this.time.now >= this.hopReadyAt) {
      const [dx, dy] = this.hopQueue;
      this.hopQueue = null; // one press = one hop (a press during a hop is kept for right after)
      this.hop(dx, dy);
    }
  }

  hop(dx, dy) {
    const d = this.diana;
    let { x, y } = d;
    let idx = this.stopIdx;
    let dir;
    if (dx) {
      dir = 'side';
      d.setFlipX(dx < 0);
      x = this.snapX(d.x + dx * HOP.tileX);
    } else {
      dir = dy < 0 ? 'up' : 'down';
      idx = Phaser.Math.Clamp(idx - dy, 0, this.stops.length - 1); // stops run bottom to top
      y = this.stops[idx].y;
    }
    d.dir = dir;
    if (x === d.x && y === d.y) {
      d.face(dir); // at the edge: just turn
      return;
    }
    this.stopIdx = idx;
    this.hopping = true;
    d.anims.stop();
    d.setFrame(`${dir}_1`);
    const oy = d.displayHeight; // origin is at the feet: raising the origin lifts the drawing
    this.tweens.add({
      targets: d,
      x,
      y,
      duration: HOP.ms,
      ease: 'Sine.easeOut',
      onUpdate: (tween) => {
        d.setDepth(d.y);
        d.setDisplayOrigin(d.displayWidth / 2, oy + Math.sin(Math.PI * tween.progress) * HOP.height);
      },
      onComplete: () => {
        d.setOrigin(0.5, 1);
        d.setFrame(`${dir}_0`);
        this.hopping = false;
        this.hopReadyAt = this.time.now + HOP.cooldown;
      },
    });
  }

  // ---------------------------------------------------------------- street rows and lanes

  rowAt(y) {
    return this.L.rows.find((r) => y >= r.y0 && y < r.y1) || null;
  }

  safeRowAt(y) {
    const r = this.rowAt(y);
    return r && r.safe ? r : null;
  }

  setupLanes() {
    const rows = this.L.rows;
    const isTraffic = (r) => r && (r.type === 'bike' || r.type === 'road');
    this.lanes = [];
    rows.forEach((row, i) => {
      if (!isTraffic(row)) return;
      const cfg = LANES[Math.min(this.lanes.length, LANES.length - 1)];
      const h = row.y1 - row.y0;
      // Danger band (where Diana's feet get hit). Lanes that touch another lane (the two halves
      // of a road) share their edge, so there is no safe spot on the centre line.
      const below = rows[i - 1];
      const above = rows[i + 1];
      const top = isTraffic(above) ? row.y0 : row.y0 + Math.round(h * LANE_EDGE);
      const bottom = isTraffic(below) ? row.y1 : row.y1 - 3;
      const lane = {
        index: this.lanes.length,
        row,
        cfg,
        top,
        bottom,
        feetY: row.y1 - Math.round(h * 0.2), // where the wheels touch the street
        vehicles: [],
        travelled: 0,
        need: 0,
      };
      this.lanes.push(lane);
      // Fill the lane as if the traffic has been driving for a while.
      const warmup = (640 + 2 * PAD) / cfg.speed;
      for (let t = 0; t < warmup; t += 0.1) this.updateLane(lane, 100);
    });
  }

  spawnVehicle(lane, offset) {
    const cfg = lane.cfg;
    const kindName = Phaser.Utils.Array.GetRandom(cfg.kinds);
    const kind = VEHICLES[kindName];
    // a different colour than the vehicle in front, when there is a choice
    const last = lane.vehicles[lane.vehicles.length - 1];
    const choices = kind.textures.filter((k) => !last || k !== last.texture.key);
    const key = Phaser.Utils.Array.GetRandom(choices.length ? choices : kind.textures);
    const x = cfg.dir > 0 ? -PAD - kind.hw + offset : 640 + PAD + kind.hw - offset;
    const v = this.add.sprite(x, lane.feetY, key, 'f0').setOrigin(0.5, 1).setDepth(lane.feetY);
    v.setFlipX(cfg.dir < 0);
    v.play({ key: `${key}_ride`, startFrame: Phaser.Math.Between(0, 1) });
    v.kind = kindName;
    v.hw = kind.hw;
    v.rang = false;
    lane.vehicles.push(v);
    // the next vehicle comes after this one has fully left the edge, plus a random gap
    lane.travelled = offset;
    lane.need = 2 * kind.hw + Phaser.Math.Between(cfg.gap[0], cfg.gap[1]);
  }

  updateLane(lane, delta) {
    const cfg = lane.cfg;
    const step = (cfg.speed * delta) / 1000;
    for (const v of lane.vehicles) v.x += step * cfg.dir;
    lane.vehicles = lane.vehicles.filter((v) => {
      const gone = cfg.dir > 0 ? v.x - v.hw > 640 + PAD : v.x + v.hw < -PAD;
      if (gone) v.destroy();
      return !gone;
    });
    lane.travelled += step;
    if (lane.travelled >= lane.need) this.spawnVehicle(lane, lane.travelled - lane.need);
  }

  // ---------------------------------------------------------------- main loop

  update(time, delta) {
    if (this.checkPause()) return;
    for (const lane of this.lanes) this.updateLane(lane, delta);
    this.updateBubbles();

    const d = this.diana;
    if (this.state !== 'play' || this.busy) {
      if (this.state !== 'hit') d.walk(0, 0, delta);
      return;
    }

    if (this.hopMode) {
      this.updateHop();
    } else {
      const b = this.bounds;
      const a = controls.axis('diana');
      d.walk(a.x, a.y, delta, (x, y) => x >= b.minX && x <= b.maxX && y >= b.minY && y <= b.maxY);
    }
    d.setAlpha(time < this.blinkUntil ? (Math.floor(time / 80) % 2 ? 0.35 : 1) : 1);

    const safe = this.safeRowAt(d.y);
    if (safe) this.lastSafe = safe;

    const g = this.L.goal;
    if (d.x >= g.x && d.x <= g.x + g.w && d.y >= g.y && d.y <= g.y + g.h) {
      this.reachGoal();
      return;
    }

    this.maybeRingBells(time);
    const v = this.vehicleHitting(d);
    if (v) this.hitBy(v);
  }

  // The vehicle whose (forgiving) hitbox overlaps Diana's feet, if any.
  vehicleHitting(d) {
    const fx0 = d.x - 6; // her boots
    const fx1 = d.x + 6;
    for (const lane of this.lanes) {
      if (d.y < lane.top || d.y - 3 > lane.bottom) continue;
      for (const v of lane.vehicles) {
        const hw = v.hw - HIT_INSET;
        if (fx1 > v.x - hw && fx0 < v.x + hw) return v;
      }
    }
    return null;
  }

  maybeRingBells(time) {
    if (time - this.lastBell < BELL.cooldown) return;
    const d = this.diana;
    for (const lane of this.lanes) {
      // only cyclists in the lane Diana is in, or the one just ahead of her
      if (d.y < lane.top - 45 || d.y > lane.bottom + 10) continue;
      for (const v of lane.vehicles) {
        if (v.rang || (v.kind !== 'bike' && v.kind !== 'bakfiets')) continue;
        const ahead = (d.x - v.x) * lane.cfg.dir; // > 0: riding towards Diana
        if (ahead <= 0 || ahead > BELL.distance) continue;
        v.rang = true;
        if (Math.random() > BELL.chance) continue;
        this.ringBell(v);
        return;
      }
    }
  }

  ringBell(v) {
    this.lastBell = this.time.now;
    sfx.bell();
    const t = this.add
      .text(Math.round(v.x), Math.round(v.y - v.displayHeight - 2), 'tring tring!', textStyle(8, '#ffe08a', { stroke: '#2b1d2a', strokeThickness: 3 }))
      .setOrigin(0.5, 1)
      .setDepth(7000);
    this.tweens.add({ targets: t, y: t.y - 12, alpha: 0, delay: 500, duration: 700, onComplete: () => t.destroy() });
  }

  // ---------------------------------------------------------------- getting hit

  hitBy(v) {
    const d = this.diana;
    this.hits++;
    this.state = 'hit';
    if (this.hopMode) {
      this.tweens.killTweensOf(d); // knocked out of a hop
      d.setOrigin(0.5, 1);
      this.hopping = false;
      this.hopQueue = null;
    }
    v.rang = true;
    if (v.kind === 'bike' || v.kind === 'bakfiets') sfx.bell();
    else {
      blip(330, 0.14, 'square', 0.035); // honk honk
      this.time.delayedCall(170, () => blip(330, 0.2, 'square', 0.035));
    }
    blip(110, 0.18, 'triangle', 0.08); // bump
    this.cameras.main.shake(160, 0.006);

    const dir = Math.sign(v.flipX ? -1 : 1);
    d.anims.stop();
    d.setFrame('down_0');
    d.setTintFill(0xffffff);
    this.time.delayedCall(90, () => d.clearTint());
    this.tweens.add({ targets: d, angle: 90 * dir, x: d.x + 10 * dir, duration: 260, ease: 'Quad.easeOut' });

    this.sayHitLine(v);

    this.time.delayedCall(TUMBLE_MS, () => this.respawn());
  }

  respawn() {
    const d = this.diana;
    const r = this.lastSafe;
    d.setAngle(0);
    d.x = Phaser.Math.Clamp(Math.round(d.x), this.bounds.minX + 10, this.bounds.maxX - 10);
    d.y = Phaser.Math.Clamp(Math.round(r.y0 + (r.y1 - r.y0) * 0.6), this.bounds.minY, this.bounds.maxY);
    if (this.hopMode) {
      d.x = this.snapX(d.x);
      this.stopIdx = Math.max(0, this.stops.findIndex((s) => s.row === r));
      d.y = this.stops[this.stopIdx].y;
    }
    d.setDepth(d.y);
    d.face('up');
    this.blinkUntil = this.time.now + BLINK_MS;
    this.state = 'play';
  }

  sayHitLine(v) {
    const lines = DIALOGUE.bike_street_hit_lines || [];
    if (!lines.length) return;
    // next line in order that fits this vehicle
    for (let i = 0; i < lines.length; i++) {
      const line = lines[(this.lineIndex + i) % lines.length];
      if (line.vehicle && line.vehicle !== v.kind && !(line.vehicle === 'bike' && v.kind === 'bakfiets')) continue;
      this.lineIndex = (this.lineIndex + i + 1) % lines.length;
      if (line.who === 'diana') this.showBubble(line.text, this.diana, this.diana.displayHeight + 2, false);
      else this.showBubble(line.text, v, v.height, true);
      return;
    }
  }

  // Speech bubble that follows a sprite and stays on screen. Non-blocking.
  showBubble(text, target, height, rider) {
    for (const b of this.bubbles) b.c.destroy();
    const t = this.add.text(0, 0, text, textStyle(8, rider ? '#7a1f2b' : '#2b1d2a', { align: 'center', wordWrap: { width: 220 } }));
    const w = Math.ceil(t.width) + 12;
    const h = Math.ceil(t.height) + 10;
    t.setPosition(Math.round(-w / 2 + 6), Math.round(-h + 5));
    const g = this.add.graphics();
    g.fillStyle(0x2b1d2a, 1).fillRoundedRect(-w / 2 - 1, -h - 1, w + 2, h + 2, 4);
    g.fillStyle(rider ? 0xfff1c4 : 0xffffff, 1).fillRoundedRect(-w / 2, -h, w, h, 3);
    g.fillStyle(0x2b1d2a, 1).fillTriangle(-5, -1, 5, -1, 0, 7);
    g.fillStyle(rider ? 0xfff1c4 : 0xffffff, 1).fillTriangle(-3, -1, 3, -1, 0, 4);
    const c = this.add.container(0, 0, [g, t]).setDepth(8000);
    const bubble = { c, target, height, w, h, x: target.x, y: target.y, until: this.time.now + LINE_MS };
    this.bubbles = [bubble];
    this.updateBubbles();
  }

  updateBubbles() {
    const view = this.cameras.main.worldView;
    this.bubbles = this.bubbles.filter((b) => {
      if (this.time.now > b.until) {
        this.tweens.add({ targets: b.c, alpha: 0, duration: 200, onComplete: () => b.c.destroy() });
        return false;
      }
      if (b.target.active) {
        b.x = b.target.x;
        b.y = b.target.y;
      }
      const x = Phaser.Math.Clamp(b.x, view.x + b.w / 2 + 4, view.right - b.w / 2 - 4);
      const y = Phaser.Math.Clamp(b.y - b.height - 4, view.y + b.h + 6, view.bottom - 8);
      b.c.setPosition(Math.round(x), Math.round(y));
      return true;
    });
  }

  // ---------------------------------------------------------------- goal

  // Small bobbing arrow above the kibbeling shop door.
  addDoorArrow() {
    const door = this.L.door;
    const g = this.add.graphics().setDepth(100);
    g.fillStyle(0x2b1d2a, 1).fillTriangle(-7, -1, 7, -1, 0, 8);
    g.fillStyle(0xffd27f, 1).fillTriangle(-5, 0, 5, 0, 0, 6);
    g.fillStyle(0x2b1d2a, 1).fillRect(-3, -8, 6, 8);
    g.fillStyle(0xffd27f, 1).fillRect(-2, -7, 4, 8);
    g.setPosition(Math.round(door.x), Math.round(door.y - 6));
    this.tweens.add({ targets: g, y: g.y + 4, duration: 450, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.doorArrow = g;
  }

  reachGoal() {
    this.state = 'goal';
    this.crossingTime = Math.round((this.time.now - this.startTime) / 100) / 10;
    this.diana.walk(0, 0, 16);
    this.diana.setAlpha(1);
    this.diana.face('up');
    this.doorArrow.setVisible(false);
    this.dialogue.play('bike_street_end', () => this.goTo('KibbelingShop'));
  }
}
