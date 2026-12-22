// Scene 4: catch the kibbeling (minigame 2).
//
// Snowy, the chef, walks along the kitchen at the top and throws food down. Diana stands at the
// bottom with a paper tray and moves left/right. Catch 15 fish pieces and 2 sauces to win.
// Catching 3 bad items (cat kibbel, fish bones, old socks) or missing more than 5 fish loses:
// Snowy taunts, then the game restarts at once. On a win the catch_win dialogue plays, then the canal.
//
// Test hooks (browser console): s = __game.scene.getScene('CatchGame')
//   s.debugWin()               win right away
//   s.debugState()             counters and state
//   s.spawnItem('sock', 320)   drop an item at x (kinds: fish, sauce, kibbel, bone, sock)

import { GameScene } from './GameScene.js';
import { Character } from '../objects/Character.js';
import { controls } from '../systems/controls.js';
import { sfx } from '../systems/audio.js';
import { makeCatchTextures, CATCH_ITEMS, BAD_KINDS } from '../systems/catchItems.js';
import { DIALOGUE } from '../data/dialogue.js';
import { kibbelingShopLayout } from '../data/layout.js';
import { textStyle, COLORS } from '../config.js';
import { devSettings } from '../systems/tuning.js';

// ================================================================ TUNING (all numbers here)
// [start, end] pairs ramp from the start value to the end value over `rampSeconds` of play.
// The main knobs are dev settings (F9 > Dev settings, src/systems/tuning.js, group 'catch'):
// applyDev() below puts them over these base values each time the game starts.
const TUNE_BASE = {
  goalFish: 15, // fish pieces to catch
  goalSauce: 2, // sauces to catch
  maxBad: 2, // catching this many bad items loses
  maxMissed: 3, // missing MORE than this many fish loses (the 4th miss)

  rampSeconds: 60, // time to reach the end values below
  throwEvery: [1150, 700], // ms between Snowy's throws (was 1700 -> 1050 before playtest 2)
  windUp: [240, 130], // ms Snowy holds the item up before it drops (shows where it will fall)
  fallSpeed: [90, 178], // px/s, top speed of a falling item (+15% after playtest 2)
  badFallFactor: 1.15, // bad items fall this much faster, so they can catch up with food
  driftX: [22, 70], // px/s, largest sideways drift of a thrown item
  snowySpeed: [60, 115], // px/s, how fast Snowy walks along the kitchen
  tossUp: 70, // px/s, the little upward toss when an item leaves Snowy's paw
  gravity: 420, // px/s², how fast items reach their top speed

  // Chance of each kind per throw (the rest is fish). Sauce stops being needed after 2.
  chanceSauce: 0.12, // while Diana still needs sauce
  chanceSauceExtra: 0.04, // after she has 2 (extra sauce is still nice to catch)
  chanceBad: 0.48, // was 0.36 before playtest 2
  maxBadInARow: 3, // never more bad items in a row than this
  sauceAtLeastEvery: 6, // while sauce is needed: a sauce at least every N throws...
  sauceAtLeastEveryLate: 3, // ...and every N throws once Diana has `lateFish` fish
  lateFish: 11,

  // Mercy: every lost try makes the next one a little easier (up to `mercyMaxLosses` tries).
  mercyPerLoss: 0, // 0 = off (was 0.08 before playtest 2); fall speed, throw rate and bad chance drop by this fraction per loss
  mercyMaxLosses: 3,

  dianaSpeed: 180, // px/s
  catchHalfWidth: 20, // px from Diana's centre that still lands in the tray (tray is 44 px wide)

  introMs: 3200, // instructions panel
  readyMs: 900, // "Ready..."
  goMs: 600, // "GO!"
  tauntMs: 1900, // Snowy's taunt after a loss (cannot be skipped)
};
let TUNE = TUNE_BASE;

// The base values with the dev settings applied (multipliers scale the base pairs).
function applyDev() {
  const d = devSettings('catch');
  const B = TUNE_BASE;
  const scale = (pair, f) => pair.map((v) => v * f);
  return {
    ...B,
    goalFish: d.goalFish,
    goalSauce: d.goalSauce,
    maxBad: d.maxBad,
    maxMissed: d.maxMissed,
    lateFish: Math.max(1, Math.round(d.goalFish * (B.lateFish / B.goalFish))),
    rampSeconds: d.ramp,
    throwEvery: scale(B.throwEvery, 1 / d.throwRate),
    windUp: scale(B.windUp, d.warning),
    fallSpeed: scale(B.fallSpeed, d.fall),
    driftX: scale(B.driftX, d.drift),
    chanceBad: d.badPct / 100,
    chanceSauce: d.saucePct / 100,
    mercyPerLoss: d.mercy ? 0.08 : 0,
    dianaSpeed: d.dianaSpeed,
    catchHalfWidth: d.tray,
  };
}

// ================================================================ layout (screen pixels)
const SHOP_X = kibbelingShopLayout().offsetX; // the 268 px wide shop image is centred
const FIELD = { left: SHOP_X + 28, right: SHOP_X + 240 }; // where items fall and Diana walks
const DIANA_Y = 352; // Diana's feet
const PX = 2; // the food and the tray are drawn at 2x so they read clearly (the characters at 1x)
const TRAY_DY = 22; // tray top is this far above her feet (at her hands)
const SNOWY_Y = 76; // Snowy's feet, in the kitchen
const HOLD_DY = 40; // Snowy holds the next item up this far above his feet
const FLOOR_Y = 350; // missed items land here
const LEFT_PANEL_X = SHOP_X / 2; // centre of the left HUD panel
const RIGHT_PANEL_X = 640 - SHOP_X / 2;

const lerp = (a, b, t) => a + (b - a) * t;

export class CatchGameScene extends GameScene {
  constructor() {
    super('CatchGame');
  }

  create(data) {
    this.initBase(data);
    TUNE = applyDev();
    makeCatchTextures(this);
    this.losses = 0;
    this.tauntIndex = 0;

    this.buildBackdrop();

    this.snowy = new Character(this, 320, SNOWY_Y, 'snowy_chef', { sideOnly: true }).setDepth(100);
    this.diana = new Character(this, 320, DIANA_Y, 'diana').setDepth(200);
    this.tray = this.add.image(0, 0, 'catch_tray').setOrigin(0.5, 0).setDepth(202).setScale(PX);
    this.trayFill = this.add.graphics().setDepth(201).setScale(PX);

    this.buildHud();
    this.resetRound();
    this.showIntro();
    this.runTestHooks();
  }

  // ---------------------------------------------------------------- building the screen

  buildBackdrop() {
    if (this.textures.exists('bg_kibbeling_shop')) {
      this.add.image(SHOP_X, 0, 'bg_kibbeling_shop').setOrigin(0).setDepth(-1000);
    } else {
      this.add.rectangle(SHOP_X, 0, 268, 360, 0x3a2a20).setOrigin(0).setDepth(-1000);
    }
    // Dim the shop a little so the falling food stands out.
    this.add.rectangle(SHOP_X, 0, 268, 360, 0x0d0b14, 0.4).setOrigin(0).setDepth(-990);

    // Side panels for the counters.
    const g = this.add.graphics().setDepth(-980);
    for (const x of [0, 640 - SHOP_X]) {
      g.fillStyle(0x1a1424, 1).fillRect(x, 0, SHOP_X, 360);
      g.fillStyle(0x251c33, 1).fillRect(x + 10, 10, SHOP_X - 20, 340);
      g.lineStyle(2, 0x5b4a6e, 1).strokeRect(x + 11, 11, SHOP_X - 22, 338);
    }
    // Wooden frame around the shop.
    g.fillStyle(0x4a2c1a, 1).fillRect(SHOP_X - 4, 0, 4, 360).fillRect(SHOP_X + 268, 0, 4, 360);
  }

  buildHud() {
    const D = 9000;
    const label = (x, y, text, color = COLORS.dim) =>
      this.add.text(x, y, text, textStyle(8, color)).setOrigin(0.5, 0).setDepth(D);
    const icon = (x, y, key, scale = 2) => this.add.image(x, y, key).setScale(scale).setDepth(D);
    const big = (x, y) => this.add.text(x, y, '', textStyle(16, '#ffffff')).setOrigin(0, 0.5).setDepth(D);

    // Left panel: what to catch.
    const L = LEFT_PANEL_X;
    label(L, 28, 'CATCH!', COLORS.green).setFontSize(16);
    label(L, 70, 'FISH');
    icon(L - 42, 100, 'catch_fish');
    this.fishText = big(L - 18, 101);
    label(L, 146, 'SAUCE');
    icon(L - 42, 176, 'catch_sauce');
    this.sauceText = big(L - 18, 177);

    // Right panel: what to avoid.
    const R = RIGHT_PANEL_X;
    label(R, 28, 'AVOID!', COLORS.warn).setFontSize(16);
    icon(R - 46, 64, 'catch_kibbel');
    icon(R, 64, 'catch_bone');
    icon(R + 46, 64, 'catch_sock');
    label(R, 92, 'BAD STUFF');
    this.badText = big(R - 26, 120);
    label(R, 156, 'MISSED FISH');
    const miss = icon(R - 46, 184, 'catch_fish').setAlpha(0.45);
    const x = this.add.graphics().setDepth(D + 1);
    x.lineStyle(3, 0xff5f5f, 1);
    x.lineBetween(miss.x - 9, 184 - 8, miss.x + 9, 184 + 8).lineBetween(miss.x - 9, 184 + 8, miss.x + 9, 184 - 8);
    this.missedText = big(R - 26, 185);

    // Controls reminder at the bottom of the left panel.
    const keys = `${controls.labelFor('dianaLeft')} / ${controls.labelFor('dianaRight')}`;
    label(L, 300, 'MOVE');
    label(L, 314, keys, '#ffffff');
  }

  updateHud() {
    const set = (t, v, max, done, danger) => {
      t.setText(`${v}/${max}`);
      t.setColor(done ? COLORS.green : danger ? COLORS.warn : '#ffffff');
    };
    set(this.fishText, this.fish, TUNE.goalFish, this.fish >= TUNE.goalFish, false);
    set(this.sauceText, this.sauce, TUNE.goalSauce, this.sauce >= TUNE.goalSauce, false);
    set(this.badText, this.bad, TUNE.maxBad, false, this.bad >= TUNE.maxBad - 1);
    set(this.missedText, this.missed, TUNE.maxMissed, false, this.missed >= TUNE.maxMissed - 1);
    this.drawTrayFill();
  }

  // Pulse a counter when it changes.
  bump(text, color) {
    this.tweens.killTweensOf(text);
    text.setScale(1).setColor(color);
    this.tweens.add({ targets: text, scale: 1.25, duration: 90, yoyo: true, onComplete: () => this.updateHud() });
  }

  // The caught food piles up in the tray.
  drawTrayFill() {
    const g = this.trayFill;
    g.clear();
    const lumps = Math.ceil((Math.min(this.fish, TUNE.goalFish) * 7) / TUNE.goalFish);
    const spots = [-6, 2, -2, 6, -9, 9, 0];
    for (let i = 0; i < lumps; i++) {
      const lx = spots[i];
      const ly = i < 4 ? -1 : -2; // a low pile, so it never covers her face
      g.fillStyle(0x5a2a0c, 1).fillRect(lx - 2, ly - 1, 5, 4);
      g.fillStyle(0xf2b33d, 1).fillRect(lx - 1, ly, 3, 2);
      g.fillStyle(0xffe08a, 1).fillRect(lx - 1, ly, 1, 1);
    }
    for (let i = 0; i < Math.min(this.sauce, 2); i++) {
      const sx = i === 0 ? -3 : 4;
      g.fillStyle(0x2b2230, 1).fillRect(sx - 2, -4, 4, 4);
      g.fillStyle(0xfbf6e4, 1).fillRect(sx - 1, -3, 2, 2);
    }
  }

  // ---------------------------------------------------------------- round flow

  resetRound() {
    if (this.items) for (const it of this.items) it.sprite.destroy();
    this.items = [];
    this.held = null;
    this.fish = 0;
    this.sauce = 0;
    this.bad = 0;
    this.missed = 0;
    this.elapsed = 0;
    this.throwTimer = 900; // first throw comes quickly after GO
    this.windUpLeft = 0;
    this.throwsSinceSauce = 0;
    this.badInARow = 0;
    this.lastBad = null;
    this.snowyTarget = 320;
    this.state = 'ready';
    this.snowy.setPosition(320, SNOWY_Y).setScale(1);
    this.snowy.setMoving(false);
    this.diana.setPosition(320, DIANA_Y);
    this.diana.face('down');
    this.updateHud();
  }

  showIntro() {
    this.state = 'intro';
    const D = 8500;
    const parts = [];
    const panel = this.add.graphics().setDepth(D);
    panel.fillStyle(COLORS.panel, 0.92).fillRect(204, 118, 232, 104);
    panel.lineStyle(2, 0xffffff, 1).strokeRect(205, 119, 230, 102);
    parts.push(panel);
    const text = (y, s, color = '#ffffff') => {
      const t = this.add.text(320, y, s, textStyle(8, color)).setOrigin(0.5, 0).setDepth(D + 1);
      t.setX(Math.round(320 - t.width / 2)).setOrigin(0, 0);
      parts.push(t);
      return t;
    };
    text(130, 'Catch 15 fish', COLORS.highlight);
    text(144, 'and 2 sauces!', COLORS.highlight);
    parts.push(this.add.image(250, 140, 'catch_fish').setScale(2).setDepth(D + 1));
    parts.push(this.add.image(390, 140, 'catch_sauce').setScale(2).setDepth(D + 1));
    text(170, 'Avoid the bad stuff', COLORS.warn);
    ['catch_kibbel', 'catch_bone', 'catch_sock'].forEach((k, i) =>
      parts.push(this.add.image(278 + i * 42, 198, k).setScale(2).setDepth(D + 1)),
    );
    this.introParts = parts;
    this.time.delayedCall(TUNE.introMs, () => {
      for (const p of parts) this.tweens.add({ targets: p, alpha: 0, duration: 250, onComplete: () => p.destroy() });
      this.countdown(true);
    });
  }

  // "Ready..." (first time only) then "GO!", then play.
  countdown(withReady) {
    this.state = 'ready';
    const say = (s, size, ms, then) => {
      const t = this.add
        .text(320, 170, s, textStyle(size, '#ffffff', { stroke: '#000000', strokeThickness: 6 }))
        .setOrigin(0.5)
        .setDepth(8600);
      t.setPosition(Math.round(t.x), Math.round(t.y));
      this.time.delayedCall(ms, () => {
        t.destroy();
        then();
      });
    };
    // Play starts the moment GO! appears (Snowy's first throw still takes a moment).
    const go = () => {
      say('GO!', 24, TUNE.goMs, () => {});
      this.state = 'play';
    };
    if (withReady) say('Ready...', 16, TUNE.readyMs, go);
    else go();
  }

  // Difficulty 0..1 and mercy factor (1 = full difficulty).
  get ramp() {
    return Phaser.Math.Clamp(this.elapsed / 1000 / TUNE.rampSeconds, 0, 1);
  }

  get mercy() {
    return 1 - TUNE.mercyPerLoss * Math.min(this.losses, TUNE.mercyMaxLosses);
  }

  tune(pair) {
    return lerp(pair[0], pair[1], this.ramp);
  }

  // ---------------------------------------------------------------- update

  update(time, delta) {
    if (this.checkPause()) return;
    const dt = Math.min(delta, 50) / 1000;

    if (this.busy || this.state === 'won' || this.state === 'taunt') {
      if (this.state !== 'won') this.diana.setMoving(false);
      this.followDiana();
      return;
    }

    // Diana: left/right only, always facing the camera with her tray.
    const ax = controls.axis('diana').x;
    this.diana.dir = 'down';
    if (ax !== 0) {
      this.diana.x = Phaser.Math.Clamp(this.diana.x + ax * TUNE.dianaSpeed * dt, FIELD.left + 10, FIELD.right - 10);
    }
    this.diana.setMoving(ax !== 0);
    this.followDiana();

    if (this.state !== 'play') return;
    this.elapsed += delta;
    this.updateSnowy(delta, dt);
    this.updateItems(dt);
  }

  followDiana() {
    // Facing sideways (after the win) she holds the tray out in front of her.
    const front = this.diana.dir === 'side' ? (this.diana.flipX ? -5 : 5) * PX : 0;
    const x = Math.round(this.diana.x + front);
    const y = Math.round(this.diana.y - TRAY_DY);
    this.tray.setPosition(x, y);
    this.trayFill.setPosition(x, y);
  }

  updateSnowy(delta, dt) {
    const s = this.snowy;

    // Holding an item up, about to throw: stand still.
    if (this.held) {
      this.windUpLeft -= delta;
      const t = 1 - Math.max(0, this.windUpLeft) / this.held.windUp;
      this.held.sprite.setPosition(s.x, s.y - HOLD_DY - 6 * t).setScale((0.5 + 0.5 * t) * PX);
      if (this.windUpLeft <= 0) this.release();
      return;
    }

    // Walk towards the target; pick a new one on arrival.
    const speed = this.tune(TUNE.snowySpeed);
    const dx = this.snowyTarget - s.x;
    if (Math.abs(dx) < 2) {
      this.pickSnowyTarget();
    } else {
      s.x += Math.sign(dx) * Math.min(Math.abs(dx), speed * dt);
      s.setFlipX(dx < 0);
      s.setMoving(true);
    }

    this.throwTimer -= delta;
    if (this.throwTimer <= 0) this.windUpThrow();
  }

  pickSnowyTarget() {
    const s = this.snowy;
    let x = s.x;
    for (let i = 0; i < 10 && Math.abs(x - s.x) < 60; i++) x = Phaser.Math.Between(FIELD.left + 8, FIELD.right - 8);
    this.snowyTarget = x;
  }

  // ---------------------------------------------------------------- throwing

  pickKind() {
    const needFish = this.fish < TUNE.goalFish;
    const needSauce = this.sauce < TUNE.goalSauce;
    const every = this.fish >= TUNE.lateFish ? TUNE.sauceAtLeastEveryLate : TUNE.sauceAtLeastEvery;
    if (needSauce && (this.throwsSinceSauce >= every - 1 || !needFish && Math.random() < 0.6)) return 'sauce';

    const pSauce = needSauce ? TUNE.chanceSauce : TUNE.chanceSauceExtra;
    const pBad = this.badInARow >= TUNE.maxBadInARow ? 0 : TUNE.chanceBad * this.mercy;
    const r = Math.random();
    if (r < pSauce) return 'sauce';
    if (r < pSauce + pBad || !needFish) {
      // Bad item: a different one from last time.
      const choices = BAD_KINDS.filter((k) => k !== this.lastBad);
      return Phaser.Utils.Array.GetRandom(choices);
    }
    return 'fish';
  }

  windUpThrow() {
    const kind = this.pickKind();
    const s = this.snowy;
    const sprite = this.add.image(s.x, s.y - HOLD_DY, CATCH_ITEMS[kind].texture).setDepth(102).setScale(0.5 * PX);
    const windUp = this.tune(TUNE.windUp);
    this.held = { kind, sprite, windUp };
    this.windUpLeft = windUp;
    s.setMoving(false);
    // Little crouch while winding up.
    this.tweens.add({ targets: s, scaleY: 0.85, duration: windUp * 0.8, ease: 'Sine.easeOut' });
  }

  release() {
    const { kind, sprite } = this.held;
    this.held = null;
    const s = this.snowy;
    this.tweens.killTweensOf(s);
    s.setScale(1);
    // Throw: a quick hop.
    this.tweens.add({ targets: s, y: SNOWY_Y - 6, duration: 90, yoyo: true, ease: 'Sine.easeOut', onComplete: () => (s.y = SNOWY_Y) });
    this.launch(kind, sprite);

    if (kind === 'sauce') this.throwsSinceSauce = 0;
    else this.throwsSinceSauce++;
    if (CATCH_ITEMS[kind].good) this.badInARow = 0;
    else {
      this.badInARow++;
      this.lastBad = kind;
    }
    // Faster throws later on, slower again with mercy.
    this.throwTimer = this.tune(TUNE.throwEvery) / this.mercy;
  }

  launch(kind, sprite, x = null) {
    sprite.setScale(PX).setDepth(300);
    if (x !== null) sprite.setPosition(x, sprite.y);
    const drift = this.tune(TUNE.driftX);
    const item = {
      kind,
      good: CATCH_ITEMS[kind].good,
      sprite,
      vx: Phaser.Math.FloatBetween(-drift, drift),
      vy: -TUNE.tossUp,
      maxVy:
        this.tune(TUNE.fallSpeed) *
        this.mercy *
        (CATCH_ITEMS[kind].good ? 1 : TUNE.badFallFactor) *
        Phaser.Math.FloatBetween(0.92, 1.08),
      spin: kind === 'bone' ? Phaser.Math.Between(-200, 200) : 0,
      swing: kind === 'sock' ? Math.random() * 6 : null,
      done: false, // caught or missed
    };
    this.items.push(item);
    return item;
  }

  // Test hook: drop an item at x right away.
  spawnItem(kind, x = 320, y = SNOWY_Y - HOLD_DY) {
    const sprite = this.add.image(x, y, CATCH_ITEMS[kind].texture);
    const item = this.launch(kind, sprite, x);
    item.vx = 0;
    return item;
  }

  // ---------------------------------------------------------------- falling and catching

  updateItems(dt) {
    const trayTop = this.diana.y - TRAY_DY;
    for (const it of this.items) {
      const sp = it.sprite;
      if (it.landed) continue;
      it.vy = Math.min(it.vy + TUNE.gravity * dt, it.maxVy);
      sp.y += it.vy * dt;
      sp.x += it.vx * dt;
      if (sp.x < FIELD.left || sp.x > FIELD.right) {
        sp.x = Phaser.Math.Clamp(sp.x, FIELD.left, FIELD.right);
        it.vx = -it.vx;
      }
      if (it.spin) sp.angle += it.spin * dt;
      if (it.swing !== null) {
        it.swing += dt * 5;
        sp.angle = Math.sin(it.swing) * 18;
      }

      if (!it.done) {
        const bottom = sp.y + sp.displayHeight / 2;
        if (bottom >= trayTop && sp.y <= trayTop + 6) {
          if (Math.abs(sp.x - this.diana.x) <= TUNE.catchHalfWidth + sp.displayWidth * 0.25) {
            this.onCatch(it);
            if (this.state !== 'play') return;
            continue;
          }
        } else if (sp.y > trayTop + 6) {
          it.done = true;
          sp.setDepth(150); // falls behind Diana
          if (it.kind === 'fish') this.onMiss(it);
          if (this.state !== 'play') return;
        }
      }

      if (it.done && sp.y >= FLOOR_Y) {
        it.landed = true;
        sp.y = FLOOR_Y;
        this.tweens.add({ targets: sp, alpha: 0, delay: 250, duration: 350, onComplete: () => sp.destroy() });
      }
    }
    this.items = this.items.filter((it) => !it.removed && !(it.landed && !it.sprite.active));
  }

  onCatch(it) {
    it.done = true;
    it.removed = true;
    this.popItem(it.sprite);
    const k = it.kind;
    if (k === 'fish') {
      // Fish after the 15th (already in the air) just don't count any more.
      this.fish = Math.min(this.fish + 1, TUNE.goalFish);
      this.updateHud();
      sfx.catchGood();
      this.flashRing(0xffd27f);
      this.floatText('+1', COLORS.highlight);
      this.bump(this.fishText, COLORS.highlight);
    } else if (k === 'sauce') {
      // Extra sauce is caught happily but the counter stops at 2.
      this.sauce = Math.min(this.sauce + 1, TUNE.goalSauce);
      this.updateHud();
      sfx.catchGood();
      this.flashRing(0xffffff);
      this.floatText('SAUCE!', '#ffffff');
      this.bump(this.sauceText, COLORS.highlight);
    } else {
      this.bad++;
      this.updateHud();
      sfx.catchBad();
      this.cameras.main.shake(160, 0.006);
      this.diana.setTint(0xff6060);
      this.time.delayedCall(220, () => this.diana.clearTint());
      this.floatText(k === 'sock' ? 'EWW!' : k === 'bone' ? 'OUCH!' : 'BLEH!', COLORS.warn);
      this.bump(this.badText, COLORS.warn);
    }
    this.checkEnd();
  }

  onMiss(it) {
    if (this.fish >= TUNE.goalFish) return; // enough fish already: misses don't matter
    this.missed++;
    sfx.catchMiss();
    const t = this.add
      .text(Math.round(it.sprite.x), FLOOR_Y - 18, 'MISS', textStyle(8, '#c9ced8', { stroke: '#000000', strokeThickness: 3 }))
      .setOrigin(0.5)
      .setDepth(400);
    this.tweens.add({ targets: t, y: t.y - 14, alpha: 0, duration: 700, onComplete: () => t.destroy() });
    this.updateHud();
    this.bump(this.missedText, COLORS.warn);
    this.checkEnd();
  }

  popItem(sprite) {
    sprite.setDepth(400);
    this.tweens.add({
      targets: sprite,
      x: this.diana.x,
      y: this.diana.y - TRAY_DY - 4,
      scale: 1.6 * PX,
      alpha: 0,
      duration: 180,
      onComplete: () => sprite.destroy(),
    });
  }

  flashRing(color) {
    const ring = this.add.circle(this.diana.x, this.diana.y - TRAY_DY, 10).setStrokeStyle(2, color, 1).setDepth(400);
    this.tweens.add({ targets: ring, scale: 3, alpha: 0, duration: 260, onComplete: () => ring.destroy() });
  }

  floatText(s, color) {
    const t = this.add
      .text(Math.round(this.diana.x), this.diana.y - 66, s, textStyle(8, color, { stroke: '#000000', strokeThickness: 3 }))
      .setOrigin(0.5)
      .setDepth(400);
    this.tweens.add({ targets: t, y: t.y - 16, alpha: 0, duration: 650, onComplete: () => t.destroy() });
  }

  checkEnd() {
    if (this.state !== 'play') return;
    if (this.bad >= TUNE.maxBad || this.missed > TUNE.maxMissed) this.lose();
    else if (this.fish >= TUNE.goalFish && this.sauce >= TUNE.goalSauce) this.win();
  }

  // ---------------------------------------------------------------- lose: taunt, then restart

  clearItems() {
    if (this.held) {
      this.items.push({ sprite: this.held.sprite });
      this.held = null;
    }
    for (const it of this.items) {
      if (it.removed || it.landed) continue; // already popping / fading out
      const sp = it.sprite;
      this.tweens.add({ targets: sp, alpha: 0, scale: 0.5 * PX, duration: 250, onComplete: () => sp.destroy() });
    }
    this.items = [];
    this.tweens.killTweensOf(this.snowy);
    this.snowy.setScale(1).setY(SNOWY_Y);
    this.snowy.setMoving(false);
  }

  lose() {
    this.state = 'taunt';
    this.losses++;
    this.clearItems();
    this.diana.setMoving(false);
    const taunts = DIALOGUE.catch_taunts || [{ text: 'Meow! Too slow for kibbeling!' }];
    const line = taunts[this.tauntIndex % taunts.length].text;
    this.tauntIndex++;
    const bubble = this.speechBubble(line);
    // Snowy laughs: little hops.
    this.tweens.add({ targets: this.snowy, y: SNOWY_Y - 6, duration: 110, yoyo: true, repeat: 3 });
    // Timed, not skippable: holding keys can never skip it.
    this.time.delayedCall(TUNE.tauntMs, () => {
      for (const o of bubble) o.destroy();
      this.tweens.killTweensOf(this.snowy);
      this.resetRound();
      this.countdown(false);
    });
  }

  speechBubble(text) {
    const D = 8000;
    const s = this.snowy;
    const t = this.add
      .text(0, 0, text, textStyle(8, '#2a2230', { wordWrap: { width: 196 }, lineSpacing: 4, align: 'center' }))
      .setDepth(D + 1);
    const w = Math.ceil(t.width) + 16;
    const h = Math.ceil(t.height) + 14;
    const bx = Math.round(Phaser.Math.Clamp(s.x - w / 2, FIELD.left - 18, FIELD.right + 18 - w));
    const by = SNOWY_Y + 14;
    t.setPosition(bx + 8, by + 8);
    const g = this.add.graphics().setDepth(D);
    const tipX = Phaser.Math.Clamp(Math.round(s.x), bx + 10, bx + w - 10);
    g.fillStyle(0xffffff, 1).fillRect(bx, by, w, h);
    g.fillTriangle(tipX - 6, by + 1, tipX + 6, by + 1, tipX, by - 9);
    g.lineStyle(2, 0x2a2230, 1).strokeRect(bx, by, w, h);
    g.lineBetween(tipX - 6, by, tipX, by - 9).lineBetween(tipX + 6, by, tipX, by - 9);
    g.fillStyle(0xffffff, 1).fillRect(tipX - 5, by - 1, 10, 3);
    return [g, t];
  }

  // ---------------------------------------------------------------- win

  win() {
    this.state = 'won';
    this.clearItems();
    sfx.select();
    this.diana.setMoving(false);
    const yum = this.add
      .text(320, 170, 'YUM!', textStyle(24, COLORS.highlight, { stroke: '#000000', strokeThickness: 6 }))
      .setOrigin(0.5)
      .setDepth(8600);
    this.tweens.add({ targets: yum, scale: 1.2, duration: 200, yoyo: true, repeat: 1 });

    // "Come here Snowy!": Diana walks up to the counter, Snowy jumps down next to her.
    const meetY = 250;
    const d = this.diana;
    const sx = Phaser.Math.Clamp(d.x + 44, FIELD.left + 20, FIELD.right - 14);
    const dx = sx === d.x + 44 ? d.x : sx - 44;
    this.time.delayedCall(700, () => {
      yum.destroy();
      d.dir = 'up';
      d.play('diana_walk_up');
      this.tweens.add({
        targets: d,
        x: dx,
        y: meetY,
        duration: 900,
        onComplete: () => {
          d.face('side', false);
        },
      });
      const s = this.snowy;
      s.setFlipX(sx < s.x);
      this.tweens.add({ targets: s, x: sx, duration: 900 });
      this.tweens.add({
        targets: s,
        y: SNOWY_Y - 30,
        duration: 300,
        ease: 'Sine.easeOut',
        onComplete: () =>
          this.tweens.add({
            targets: s,
            y: meetY + 2,
            duration: 600,
            ease: 'Sine.easeIn',
            onComplete: () => {
              s.setFlipX(false); // looks away, to the right ("He went right...")
              // Caught: the chef disguise comes off, he's a plain cat again (as on the canal).
              s.anims.stop();
              s.sheet = 'snowy';
              s.setTexture('snowy', 'side_0');
              this.time.delayedCall(250, () => this.dialogue.play('catch_win', () => this.goTo('Canal')));
            },
          }),
      });
    });
  }

  onDialogueEvent(name) {
    if (name !== 'snowy_looks_at_diana') return;
    const s = this.snowy;
    s.setFlipX(this.diana.x < s.x);
    this.tweens.add({ targets: s, y: s.y - 5, duration: 100, yoyo: true });
  }

  // ---------------------------------------------------------------- test hooks

  debugWin() {
    if (this.state === 'won') return;
    this.fish = TUNE.goalFish;
    this.sauce = TUNE.goalSauce;
    this.updateHud();
    this.state = 'play';
    this.checkEnd();
  }

  debugState() {
    return {
      state: this.state,
      fish: this.fish,
      sauce: this.sauce,
      bad: this.bad,
      missed: this.missed,
      items: this.items.length,
      losses: this.losses,
      elapsed: Math.round(this.elapsed),
      dianaX: Math.round(this.diana.x),
      busy: this.busy,
    };
  }
}
