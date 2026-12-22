// Scene 6: the boss fight in front of the Christmas tree (GAME_DESIGN.md, "Scene 6").
//
//   arrive -> confrontation dialogue -> PHASE 1 dodge (survive TUNE.phase1Ms)
//   -> boss_phase1_end + tutorial pop-up -> PHASE 2 Diana throws bitterballen (Magpie flies with Stefan)
//   -> at 50% health the Magpie crashes and drops Stefan -> boss_phase2_half + controls card
//   -> PHASE 3 Diana + Stefan together (shared hearts) -> Magpie defeated -> Ending
//
// Losing all hearts: the Magpie gloats (boss_fail_lines), then the CURRENT phase restarts.
// The current phase is saved, so Continue resumes there. Pause menu: "Restart this phase".
// The Magpie itself (movement, attacks, hazards) lives in src/systems/boss/MagpieBoss.js.
//
// Testing: ?scene=BossArena&phase=2 jumps straight into a phase. In the console:
//   s = __game.scene.getScene('BossArena'); s.debugState(); s.debugSetHp(0.51); s.debugHurt('diana')

import { GameScene } from './GameScene.js';
import { Character } from '../objects/Character.js';
import { controls } from '../systems/controls.js';
import { blip } from '../systems/audio.js';
import { Snowfall } from '../systems/snow.js';
import { makeStandTest } from '../systems/walk.js';
import { arenaLayout } from '../data/layout.js';
import { addOccluder } from '../systems/occluder.js';
import { saveBossPhase, loadBossPhase, clearBossPhase } from '../systems/save.js';
import { DIALOGUE } from '../data/dialogue.js';
import { MagpieBoss } from '../systems/boss/MagpieBoss.js';
import { BossHud } from '../systems/boss/hud.js';
import { Bitterballen } from '../systems/boss/bitterballen.js';
import { textStyle } from '../config.js';
import { devSettings } from '../systems/tuning.js';

// How bitterballen are aimed: 'auto' = at the Magpie, 'walk' = in the direction you last walked.
const AIM_MODE = 'auto';

// ---------------------------------------------------------------- TUNING (all difficulty knobs)
// Some are dev settings (F9 > Dev settings, src/systems/tuning.js, group 'boss'), put over these
// base values by applyDev() when the fight starts. The Magpie's attacks: DIFFICULTY in MagpieBoss.js.
const TUNE_BASE = {
  phase1Ms: 35000, // phase 1: how long Diana has to survive
  dianaHearts: 5, // phases 1 and 2
  sharedHearts: 10, // phase 3: one pool for Diana and Stefan
  invulnMs: 1200, // blinking after a hit, no damage
  knockback: 16, // px pushed away from the Magpie on a hit
  playerSpeed: 110, // walking speed in the fight (px/s)
  fireMs: 260, // hold the throw key: one bitterbal every fireMs (~4 per second)
  ballSpeed: 320, // px/s
  ballArc: 14, // px height of the little throw arc
  walkRange: 230, // AIM_MODE 'walk': how far a bitterbal flies
  bossHp: 1000, // Magpie health (bar = 100%)
  damage: { 2: 3.5, 3: 1.6 }, // health per bitterbal hit, per phase (phase 2: ~143 hits to 50%; phase 3: ~313 hits, two throwers)
  failMs: 1800, // the Magpie's gloating line after losing all hearts (cannot be skipped)
  flashGapMs: 200, // the Magpie flashes white on a hit at most this often
};
let TUNE = TUNE_BASE;

function applyDev() {
  const d = devSettings('boss');
  return {
    ...TUNE_BASE,
    phase1Ms: d.phase1Sec * 1000,
    dianaHearts: d.dianaHearts,
    sharedHearts: d.sharedHearts,
    invulnMs: d.invulnMs,
    playerSpeed: d.playerSpeed,
    fireMs: d.fireMs,
    bossHp: TUNE_BASE.bossHp * d.bossHealth,
  };
}

const LIVE = 'fight';

export class BossArenaScene extends GameScene {
  constructor() {
    super('BossArena');
  }

  create(data) {
    this.initBase(data);
    TUNE = applyDev();
    const A = (this.A = arenaLayout());

    this.add.image(0, 0, 'bg_arena').setOrigin(0).setDepth(-1000);
    addOccluder(this, 'bg_arena', A.tree); // walk behind the Christmas tree

    // The pink plushie sits in the nest at the top of the tree (falls out in the ending).
    this.plushie = this.add.image(A.plushie.x, A.plushie.y, 'plushie').setDepth(-500);
    this.tweens.add({ targets: this.plushie, angle: { from: -6, to: 6 }, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.easeInOut' });

    // Snowy watches from the back left, on the pavement outside the walkable square.
    this.snowyPos = { x: 62, y: 134 };
    this.snowy = new Character(this, this.snowyPos.x, this.snowyPos.y, 'snowy', { sideOnly: true });
    this.snowy.face('side', false);

    this.canStand = makeStandTest({ polygon: A.polygon, blockers: A.blockers });

    this.dianaStart = { x: data.startX ?? A.dianaStart.x, y: data.startY ?? A.dianaStart.y };
    this.diana = new Character(this, this.dianaStart.x, this.dianaStart.y, 'diana', { speed: TUNE.playerSpeed });
    this.diana.face('side', false);
    this.stefan = null; // playable Stefan, made in phase 3
    this.stefanSpot = { x: 470, y: 250 };
    this.makeTiedStefan(A.stefan);

    this.boss = new MagpieBoss(this, A);
    this.boss.setPhase(1);
    this.balls = new Bitterballen(this);
    this.hud = new BossHud(this);
    this.events.once('shutdown', () => {
      this.balls.clear();
      this.boss.destroy();
    });

    new Snowfall(this, { count: 80 });

    this.state = 'intro';
    this.phase = 1;
    this.hp = TUNE.bossHp;
    this.hearts = TUNE.dianaHearts;
    this.fightTime = 0;
    this.failIndex = 0;
    this.failTimer = null;
    this.failUi = [];
    this.hitBy = { diana: false, stefan: false };
    this.player = {
      diana: { ch: this.diana, prefix: 'diana', invulnUntil: 0, cooldown: 0, lastDir: { x: 1, y: 0 } },
      stefan: { ch: null, prefix: 'stefan', invulnUntil: 0, cooldown: 0, lastDir: { x: -1, y: 0 } },
    };

    // Where to begin: ?phase=N (first visit only), else the saved phase (Continue), else the intro.
    const params = new URLSearchParams(window.location.search);
    let startPhase = loadBossPhase();
    if (!BossArenaScene.usedUrlPhase && params.get('scene') === 'BossArena' && params.has('phase')) {
      BossArenaScene.usedUrlPhase = true;
      startPhase = Phaser.Math.Clamp(Number(params.get('phase')) || 1, 1, 3);
    }

    if (data.testDialogue) {
      this.runTestHooks();
    } else if (startPhase >= 1 && startPhase <= 3) {
      this.time.delayedCall(400, () => this.resumeAt(startPhase));
    } else {
      this.time.delayedCall(500, () => this.dialogue.play('canal_tree_confrontation', () => this.startPhase(1)));
      if (data.testPause) this.time.delayedCall(100, () => this.openPause());
    }
  }

  // Stefan tied up in the corner (phase 1 and the dialogue after it).
  makeTiedStefan(pos) {
    const hasTied = this.textures.get('stefan').has('tied_0');
    this.tied = this.add.container(pos.x, pos.y).setDepth(pos.y);
    const img = this.add.image(0, 0, 'stefan', hasTied ? 'tied_0' : 'down_0').setOrigin(0.5, 1);
    this.tied.add(img);
    if (!hasTied) {
      // Rope drawn over the placeholder sprite.
      const w = img.displayWidth;
      const h = img.displayHeight;
      const g = this.add.graphics();
      g.lineStyle(2, 0xc9a26b, 1);
      for (const f of [0.42, 0.55, 0.68]) g.lineBetween(-w / 2 - 1, -h * f, w / 2 + 1, -h * f + 2);
      this.tied.add(g);
    }
  }

  // Continue / test hook: straight into a phase, with only that phase's own pop-up.
  resumeAt(n) {
    this.boss.setPhase(n); // the right pose behind the pop-up (startPhase sets it again)
    this.tied.setVisible(n === 1);
    if (n === 1) {
      this.startPhase(1);
    } else if (n === 2) {
      this.dialogue.play('boss_phase2_tutorial', () => this.startPhase(2));
    } else {
      this.makeStefan(this.stefanSpot);
      this.boss.setCovered(true);
      this.dialogue.play('boss_phase3_tutorial', () => this.startPhase(3));
    }
  }

  makeStefan(spot) {
    const p = this.findStandSpot(spot);
    this.stefanSpot = p;
    if (!this.stefan) {
      this.stefan = new Character(this, p.x, p.y, 'stefan', { speed: TUNE.playerSpeed });
      this.player.stefan.ch = this.stefan;
    }
    this.stefan.setPosition(p.x, p.y).setVisible(true).setAlpha(1);
    this.stefan.face('side', true);
    this.tied.setVisible(false);
  }

  // Nearest spot to p where a player can stand and is not hidden behind the tree.
  findStandSpot(p) {
    const tree = new Phaser.Geom.Polygon(this.A.tree.polygon.flat());
    const ok = (x, y) => this.canStand(x, y) && !(y < this.A.tree.baseY + 4 && Phaser.Geom.Polygon.Contains(tree, x, y - 10));
    if (ok(p.x, p.y)) return { x: Math.round(p.x), y: Math.round(p.y) };
    for (let r = 4; r < 300; r += 4) {
      for (let a = 0; a < 16; a++) {
        const x = p.x + Math.cos((a / 16) * Math.PI * 2) * r;
        const y = p.y + Math.sin((a / 16) * Math.PI * 2) * r;
        if (ok(x, y)) return { x: Math.round(x), y: Math.round(y) };
      }
    }
    return { x: 470, y: 250 };
  }

  // ---------------------------------------------------------------- phases

  // (Re)starts phase n from its beginning: full hearts, hazards cleared, positions reset.
  startPhase(n) {
    this.cancelFail();
    this.clearHint();
    this.phase = n;
    saveBossPhase(n);
    this.balls.clear();
    this.fightTime = 0;
    this.lastFlash = -1e9;
    this.hitBy = { diana: false, stefan: false };
    this.shownBothHint = false;
    this.hearts = n === 3 ? TUNE.sharedHearts : TUNE.dianaHearts;
    this.hp = n === 3 ? TUNE.bossHp / 2 : TUNE.bossHp;

    // Positions
    const dStart = n === 1 ? this.dianaStart : { x: 150, y: 230 };
    this.diana.setPosition(dStart.x, dStart.y).setAlpha(1).clearTint();
    this.diana.face('side', false);
    if (n === 3) {
      this.makeStefan(this.stefanSpot);
      this.stefan.setAlpha(1).clearTint();
    } else if (this.stefan) {
      this.stefan.setVisible(false);
    }
    this.tied.setVisible(n === 1).setAlpha(1);
    for (const p of Object.values(this.player)) {
      p.invulnUntil = 0;
      p.cooldown = 0;
    }

    this.boss.setPhase(n);
    this.boss.setCovered(n === 3);

    this.hud.setMode(n === 1 ? 'survive' : 'boss', n === 3);
    this.hud.setValue(n === 1 ? 0 : this.hp / TUNE.bossHp);
    this.hud.setMarker('diana', false);
    this.hud.setMarker('stefan', false);
    this.updateHearts();
    controls.consumeAll();
    this.state = LIVE;
    if (n === 1) this.fightHint('Dodge the junk! Survive!', 2500);
  }

  endPhase1() {
    this.state = 'cutscene';
    this.stopAction();
    this.hud.setValue(1);
    this.time.delayedCall(400, () => {
      this.dialogue.play('boss_phase1_end', () => {
        this.dialogue.play('boss_phase2_tutorial', () => {
          // The Magpie grabs Stefan and takes off.
          this.tweens.add({ targets: this.tied, alpha: 0, duration: 250 });
          this.startPhase(2);
        });
      });
    });
  }

  endPhase2() {
    this.state = 'cutscene';
    this.stopAction();
    this.hp = TUNE.bossHp / 2;
    this.hud.setValue(0.5);
    blip(200, 0.3, 'sawtooth', 0.05);
    this.boss.crash((spot) => {
      this.cameras.main.shake(200, 0.01);
      this.makeStefan(spot || this.stefanSpot);
      this.time.delayedCall(300, () => {
        this.dialogue.play('boss_phase2_half', () => {
          this.boss.setCovered(true);
          this.dialogue.play('boss_phase3_tutorial', () => this.startPhase(3));
        });
      });
    });
    this.boss.flashHit(); // final impact flash (also clears a flash that was still showing)
  }

  win() {
    this.state = 'won';
    this.stopAction();
    this.hp = 0;
    this.hud.setValue(0);
    clearBossPhase();
    blip(660, 0.12, 'square', 0.05);
    this.time.delayedCall(140, () => blip(990, 0.2, 'square', 0.05));
    this.boss.defeat(() => this.time.delayedCall(700, () => this.goTo('Ending')));
    this.boss.flashHit(); // final impact flash (also clears a flash that was still showing)
  }

  // Freeze the action: no bitterballen, no hazards, nobody walking.
  stopAction() {
    this.clearHint();
    this.balls.clear();
    this.boss.clearHazards();
    for (const p of Object.values(this.player)) {
      if (!p.ch) continue;
      p.ch.walk(0, 0, 0);
      p.ch.setAlpha(1);
    }
  }

  // ---------------------------------------------------------------- losing

  fail() {
    this.state = 'fail';
    this.stopAction();
    const lines = DIALOGUE.boss_fail_lines || [{ text: 'BhAhAhA! AgAiN!' }];
    const line = lines[this.failIndex % lines.length].text;
    this.failIndex++;
    blip(300, 0.12, 'sawtooth', 0.05);
    this.time.delayedCall(130, () => blip(240, 0.18, 'sawtooth', 0.05));
    this.failUi = this.speechBubble(line);
    // Timed, not skippable: held keys can never skip it.
    this.failTimer = this.time.delayedCall(TUNE.failMs, () => {
      this.failTimer = null;
      this.startPhase(this.phase);
    });
  }

  // Hint text under the bar at the top (removed when the phase ends or restarts).
  fightHint(text, ms) {
    this.clearHint();
    const t = this.add
      .text(320, 40, text, textStyle(8, '#ffd27f', { stroke: '#000000', strokeThickness: 3 }))
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(9000);
    this.hint = t;
    this.tweens.add({ targets: t, alpha: 0, delay: ms, duration: 600, onComplete: () => this.clearHint(t) });
  }

  clearHint(only = null) {
    if (!this.hint || (only && this.hint !== only)) return;
    this.tweens.killTweensOf(this.hint);
    this.hint.destroy();
    this.hint = null;
  }

  cancelFail() {
    if (this.failTimer) this.failTimer.remove(false);
    this.failTimer = null;
    for (const o of this.failUi) o.destroy();
    this.failUi = [];
  }

  // The Magpie's gloating line in a bubble at the top of the screen.
  speechBubble(text) {
    const t = this.add.text(0, 0, text, textStyle(8, '#2a2230', { wordWrap: { width: 300 }, lineSpacing: 4, align: 'center' }));
    const name = this.add.text(0, 0, 'MAGPIE', textStyle(8, '#3d6bd8'));
    const w = Math.ceil(Math.max(t.width, name.width)) + 20;
    const h = Math.ceil(t.height) + 34;
    const left = -Math.round(w / 2);
    const top = -Math.round(h / 2);
    name.setPosition(left + 10, top + 8);
    t.setPosition(left + 10, top + 24);
    const g = this.add.graphics();
    g.fillStyle(0xffffff, 1).fillRect(left, top, w, h);
    g.lineStyle(2, 0x2a2230, 1).strokeRect(left, top, w, h);
    const box = this.add.container(320, 44 + Math.round(h / 2), [g, name, t]).setDepth(9500).setScrollFactor(0);
    box.setScale(0.6);
    this.tweens.add({ targets: box, scale: 1, duration: 160, ease: 'Back.easeOut' });
    return [box];
  }

  // ---------------------------------------------------------------- pause menu hook

  // PauseScene asks for an extra menu item.
  pauseMenuItem() {
    if (this.state !== LIVE && this.state !== 'fail') return null;
    return { label: 'Restart this phase', action: () => this.startPhase(this.phase) };
  }

  // ---------------------------------------------------------------- frame

  update(time, delta) {
    if (this.checkPause()) return;
    if (this.busy || this.state !== LIVE) {
      if (this.state !== 'won') {
        this.diana.walk(0, 0, delta);
        if (this.stefan && this.stefan.visible) this.stefan.walk(0, 0, delta);
      }
      return;
    }
    delta = Math.min(delta, 50); // a slow frame never teleports anything
    this.fightTime += delta;

    // Players: move, blink while invulnerable, throw.
    const living = this.livingPlayers();
    for (const p of living) {
      const a = controls.axis(p.prefix);
      p.ch.walk(a.x, a.y, delta, this.canStand);
      if (a.x || a.y) p.lastDir = { x: a.x, y: a.y };
      const blinking = this.fightTime < p.invulnUntil;
      p.ch.setAlpha(blinking && Math.floor(this.fightTime / 80) % 2 ? 0.25 : 1);
      p.cooldown -= delta;
      if (this.phase >= 2 && controls.isDown(p.prefix + 'Shoot') && p.cooldown <= 0) {
        p.cooldown = TUNE.fireMs;
        this.throwBall(p);
      } else if (p.cooldown < 0) {
        p.cooldown = 0;
      }
    }

    // The Magpie and its hazards.
    this.boss.update(time, delta, living.map((p) => ({ x: p.ch.x, y: p.ch.y })));
    for (const p of living) {
      if (this.state !== LIVE) break;
      if (this.boss.hitTest(this.hurtbox(p.ch))) this.hurtPlayer(p);
    }
    if (this.state !== LIVE) return;

    // Bitterballen.
    const hits = this.balls.update(delta, this.boss.hurtbox());
    for (const who of hits) this.bossHit(who);
    if (this.state !== LIVE) return;

    if (this.phase === 1) {
      this.hud.setValue(this.fightTime / TUNE.phase1Ms);
      if (this.fightTime >= TUNE.phase1Ms) this.endPhase1();
    }
  }

  livingPlayers() {
    const out = [this.player.diana];
    if (this.phase === 3 && this.stefan) out.push(this.player.stefan);
    return out;
  }

  // A forgiving box around the body (smaller than the sprite), from the sprite's real size.
  hurtbox(ch) {
    const w = ch.displayWidth * 0.5;
    const h = ch.displayHeight * 0.62;
    return { x: ch.x - w / 2, y: ch.y - ch.displayHeight * 0.08 - h, w, h };
  }

  throwBall(p) {
    const ch = p.ch;
    const from = { x: ch.x + (ch.flipX ? -6 : 6), y: ch.y - ch.displayHeight * 0.55 };
    let to;
    if (AIM_MODE === 'walk') {
      const len = Math.hypot(p.lastDir.x, p.lastDir.y) || 1;
      to = { x: from.x + (p.lastDir.x / len) * TUNE.walkRange, y: from.y + (p.lastDir.y / len) * TUNE.walkRange };
    } else {
      to = this.boss.aimPoint();
    }
    this.balls.throw(p.prefix, from, to, { speed: TUNE.ballSpeed, arc: TUNE.ballArc });
    blip(p.prefix === 'diana' ? 720 : 520, 0.025, 'triangle', 0.02);
  }

  bossHit(who) {
    if (this.state !== LIVE) return;
    // With two throwers hits land ~7 times a second: flash at most every flashGapMs so the bird
    // and the bar blink instead of turning solid white.
    if (this.fightTime - (this.lastFlash || -1e9) >= TUNE.flashGapMs) {
      this.lastFlash = this.fightTime;
      this.boss.flashHit();
      this.hud.flashBar(50);
      blip(260 + Math.random() * 60, 0.05, 'square', 0.03);
    }
    if (this.phase === 3 && !this.hitBy[who]) {
      this.hitBy[who] = true;
      this.hud.setMarker(who, true);
    }
    this.hp -= TUNE.damage[this.phase] || 0;
    if (this.phase === 2) {
      this.hud.setValue(Math.max(0.5, this.hp / TUNE.bossHp));
      if (this.hp <= TUNE.bossHp / 2) this.endPhase2();
      return;
    }
    if (this.phase === 3) {
      if (this.hp < 1 && !(this.hitBy.diana && this.hitBy.stefan)) {
        this.hp = 1; // both of you have to hit it at least once
        if (!this.shownBothHint) {
          this.shownBothHint = true;
          const missing = this.hitBy.diana ? 'Stefan' : 'Diana';
          this.fightHint(`${missing} has to hit the Magpie too!`, 3000);
        }
      }
      this.hud.setValue(this.hp / TUNE.bossHp);
      if (this.hp <= 0) this.win();
    }
  }

  hurtPlayer(p, force = false) {
    if (this.fightTime < p.invulnUntil || this.state !== LIVE) return;
    if (this.debugGod && !force) return; // test helper: nobody gets hurt
    p.invulnUntil = this.fightTime + TUNE.invulnMs;
    this.hearts = Math.max(0, this.hearts - 1);
    this.updateHearts();
    this.hud.pulseHearts();
    this.cameras.main.shake(140, 0.006);
    blip(180, 0.16, 'square', 0.05);
    const ch = p.ch;
    ch.setTintFill(0xff4060);
    this.time.delayedCall(90, () => ch.clearTint());
    // Knockback away from the Magpie, in small steps so nobody ends up inside a wall.
    const bx = this.boss.sprite ? this.boss.sprite.x : 320;
    const by = this.boss.sprite ? this.boss.sprite.y : 200;
    let dx = ch.x - bx;
    let dy = ch.y - by;
    const len = Math.hypot(dx, dy) || 1;
    dx /= len;
    dy /= len;
    for (let i = 0; i < TUNE.knockback; i += 2) {
      if (this.canStand(ch.x + dx * 2, ch.y)) ch.x += dx * 2;
      if (this.canStand(ch.x, ch.y + dy * 2)) ch.y += dy * 2;
    }
    ch.setDepth(ch.y);
    if (this.hearts <= 0) this.fail();
  }

  updateHearts() {
    const max = this.phase === 3 ? TUNE.sharedHearts : TUNE.dianaHearts;
    this.hud.setHearts(this.hearts, max, this.phase === 3 ? 'DIANA + STEFAN' : 'DIANA');
  }

  // ---------------------------------------------------------------- test helpers (console / cdp)

  debugState() {
    return {
      state: this.state,
      phase: this.phase,
      hp: this.hp,
      hpPct: Math.round((this.hp / TUNE.bossHp) * 100),
      hearts: this.hearts,
      hitBy: { ...this.hitBy },
      fightTime: Math.round(this.fightTime),
      balls: this.balls.list.length,
      dialogue: this.dialogue.active,
      diana: { x: Math.round(this.diana.x), y: Math.round(this.diana.y), alpha: this.diana.alpha },
      stefan: this.stefan ? { x: Math.round(this.stefan.x), y: Math.round(this.stefan.y), visible: this.stefan.visible } : null,
      tiedVisible: this.tied.visible,
      carries: this.boss.carriesStefan,
    };
  }

  debugSetHp(frac) {
    this.hp = TUNE.bossHp * frac;
    this.hud.setValue(this.hp / TUNE.bossHp);
  }

  debugHurt(who = 'diana') {
    const p = this.player[who];
    if (!p || !p.ch) return;
    p.invulnUntil = 0;
    this.hurtPlayer(p, true);
  }

  debugSkipPhase1() {
    this.fightTime = TUNE.phase1Ms;
  }
}

BossArenaScene.usedUrlPhase = false;
