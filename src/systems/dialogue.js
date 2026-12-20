// The dialogue box at the bottom of the screen: speaker name and typewriter text on the left,
// portrait on the right, with a blip sound. Lines without a portrait use the full width.
// A speaker or line with `portraits: [...]` shows several side by side (e.g. the trio's last line).
//
//   this.dialogue = new DialogueBox(scene);
//   this.dialogue.play('kibbeling_snowy', () => { ...after the last line... });
//
// Space/Enter: the first press finishes the line, the next press goes to the next line.
// A new box ignores input for OPEN_LOCK_MS and only reacts to fresh key presses, so a key
// held down during a fight can never skip lines.
// { event: 'name' } lines emit scene.events 'dialogue-event' (name, line).

import { controls } from './controls.js';
import { blip } from './audio.js';
import { DIALOGUE } from '../data/dialogue.js';
import { SPEAKERS } from '../data/speakers.js';
import { PORTRAIT_SIZE, portraitTextureKey } from '../data/portraits.js';
import { textStyle, COLORS } from '../config.js';

const BOX = { x: 8, y: 266, w: 624, h: 88 };
const CHAR_MS = 28;
const PUNCTUATION_PAUSE_MS = 90;
const OPEN_LOCK_MS = 300;
const LINE_LOCK_MS = 120;
const DEPTH = 10000;
const PAD = 14; // text margin inside the box
const PORTRAIT_X = BOX.x + BOX.w - 10 - PORTRAIT_SIZE; // portrait sits in the right end of the box
const PORTRAIT_BOTTOM = BOX.y + BOX.h - 8; // bottom edge; the top rises above the box
const PORTRAIT_GAP = 12; // space between the text and the portrait
const PORTRAIT_STEP = PORTRAIT_SIZE + 8; // spacing when several portraits are shown
const MAX_PORTRAITS = 3;

function resolveTokens(text) {
  return text.replace(/\{key:(\w+)\}/g, (_, action) => controls.labelFor(action));
}

export class DialogueBox {
  constructor(scene) {
    this.scene = scene;
    this.active = false;
    this.queue = [];
    this.onDone = null;
    this.typing = false;
    this.full = '';
    this.shown = 0;
    this.acc = 0;
    this.lockUntil = 0;

    const fixed = (obj, d = 0) => obj.setScrollFactor(0).setDepth(DEPTH + d);
    this.bg = fixed(scene.add.graphics());
    this.portraits = [];
    for (let i = 0; i < MAX_PORTRAITS; i++) {
      this.portraits.push(fixed(scene.add.image(PORTRAIT_X - i * PORTRAIT_STEP, PORTRAIT_BOTTOM, '__WHITE').setOrigin(0, 1), 1));
    }
    this.frames = fixed(scene.add.graphics(), 0.5); // under the portraits: white frame around each visible portrait
    this.nameText = fixed(scene.add.text(0, BOX.y + 9, '', textStyle(8)), 2);
    this.text = fixed(scene.add.text(0, BOX.y + 26, '', textStyle(8, COLORS.text, { lineSpacing: 6 })), 2);
    this.arrow = fixed(scene.add.graphics(), 2);
    this.arrow.fillStyle(0xffffff, 1);
    this.arrow.fillTriangle(0, 0, 8, 0, 4, 5);

    this.drawBox();
    this.setVisible(false);

    scene.events.on('update', this.update, this);
    scene.events.once('shutdown', () => scene.events.off('update', this.update, this));
  }

  drawBox() {
    const g = this.bg;
    g.clear();
    g.fillStyle(COLORS.panel, 0.94);
    g.fillRect(BOX.x, BOX.y, BOX.w, BOX.h);
    g.lineStyle(2, COLORS.panelLine, 1);
    g.strokeRect(BOX.x + 1, BOX.y + 1, BOX.w - 2, BOX.h - 2);
  }

  setVisible(v) {
    this.bg.setVisible(v);
    this.nameText.setVisible(v);
    this.text.setVisible(v);
    this.arrow.setVisible(false);
    if (!v) {
      this.portraits.forEach((p) => p.setVisible(false));
      this.frames.clear();
    }
  }

  // source: a conversation id from dialogue.js, or an array of lines.
  play(source, onDone = null) {
    const lines = Array.isArray(source) ? source : DIALOGUE[source];
    if (!lines) {
      console.warn('Unknown dialogue:', source);
      if (onDone) onDone();
      return;
    }
    this.queue = lines.slice();
    this.onDone = onDone;
    this.active = true;
    this.lockUntil = this.scene.time.now + OPEN_LOCK_MS;
    this.setVisible(true);
    this.advance();
  }

  advance() {
    while (this.queue.length && this.queue[0].event) {
      const ev = this.queue.shift();
      this.scene.events.emit('dialogue-event', ev.event, ev);
    }
    if (!this.queue.length) {
      this.close();
      return;
    }
    this.showLine(this.queue.shift());
  }

  close() {
    this.active = false;
    this.typing = false;
    this.setVisible(false);
    controls.consume('confirm');
    const cb = this.onDone;
    this.onDone = null;
    if (cb) cb();
  }

  showLine(line) {
    const sp = SPEAKERS[line.who] || SPEAKERS.system;
    let pKeys;
    if (line.portraits) pKeys = line.portraits;
    else if (line.portrait !== undefined) pKeys = [line.portrait];
    else pKeys = sp.portraits || [sp.portrait];
    // Listed left to right; drawn from the right end of the box.
    const texKeys = pKeys
      .filter(Boolean)
      .map(portraitTextureKey)
      .filter((k) => this.scene.textures.exists(k))
      .slice(0, MAX_PORTRAITS)
      .reverse();
    this.portraits.forEach((img, i) => {
      if (i < texKeys.length) img.setTexture(texKeys[i]).setDisplaySize(PORTRAIT_SIZE, PORTRAIT_SIZE).setVisible(true);
      else img.setVisible(false);
    });
    this.frames.clear();
    for (let i = 0; i < texKeys.length; i++) {
      const x = PORTRAIT_X - i * PORTRAIT_STEP;
      const y = PORTRAIT_BOTTOM - PORTRAIT_SIZE;
      this.frames.fillStyle(COLORS.panel, 1).fillRect(x - 4, y - 4, PORTRAIT_SIZE + 8, PORTRAIT_SIZE + 8);
      this.frames.lineStyle(2, COLORS.panelLine, 1).strokeRect(x - 3, y - 3, PORTRAIT_SIZE + 6, PORTRAIT_SIZE + 6);
    }
    const hasPortrait = texKeys.length > 0;

    // Text always starts at the left; with portraits it stops short of them.
    const textX = BOX.x + PAD;
    const leftmost = PORTRAIT_X - (texKeys.length - 1) * PORTRAIT_STEP;
    const textRight = hasPortrait ? leftmost - PORTRAIT_GAP : BOX.x + BOX.w - PAD;
    const textW = textRight - textX;
    this.arrow.setPosition(textRight - 8, BOX.y + BOX.h - 13);

    if (sp.name) {
      this.nameText.setText(sp.name).setColor(sp.color).setX(textX).setVisible(true);
      this.text.setY(BOX.y + 26);
    } else {
      this.nameText.setVisible(false);
      this.text.setY(BOX.y + 14);
    }

    // Wrap the whole line first, so words don't jump to the next line while typing.
    const full = resolveTokens(line.text || '');
    this.text.setX(textX).setWordWrapWidth(textW);
    const wrapped = this.text.getWrappedText(full).join('\n');
    this.text.setWordWrapWidth(null).setText('');

    this.speaker = sp;
    this.full = wrapped;
    this.shown = 0;
    this.acc = 0;
    this.typing = true;
    this.arrow.setVisible(false);
    this.lockUntil = Math.max(this.lockUntil, this.scene.time.now + LINE_LOCK_MS);
  }

  finishTyping() {
    this.shown = this.full.length;
    this.text.setText(this.full);
    this.typing = false;
  }

  update(time, delta) {
    if (!this.active) return;

    if (this.typing) {
      this.acc += delta;
      while (this.acc >= CHAR_MS && this.shown < this.full.length) {
        this.acc -= CHAR_MS;
        this.shown++;
        const ch = this.full[this.shown - 1];
        if ('.!?'.includes(ch)) this.acc -= PUNCTUATION_PAUSE_MS;
        if (ch.trim() && this.shown % 2 === 0) blip(this.speaker.pitch, 0.035, this.speaker.wave, 0.03);
      }
      this.text.setText(this.full.slice(0, this.shown));
      if (this.shown >= this.full.length) this.typing = false;
    }

    this.arrow.setVisible(!this.typing && Math.floor(time / 400) % 2 === 0);

    if (time < this.lockUntil) {
      controls.consume('confirm');
      return;
    }
    if (controls.justPressed('confirm')) {
      controls.consume('confirm');
      if (this.typing) this.finishTyping();
      else this.advance();
    }
  }
}
