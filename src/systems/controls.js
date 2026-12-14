// Keyboard input with rebindable actions.
//
// Every action has a list of keys (KeyboardEvent.code values, so the physical key
// counts, not the letter it types). Bindings are saved in localStorage.
//
//   controls.isDown('dianaShoot')       -> key is held right now (movement, auto-fire)
//   controls.justPressed('confirm')     -> key went down this frame (menus, dialogue)
//   controls.consume('confirm')         -> mark that press as used, so nothing else reacts to it
//
// "Pressed" is cleared after every game step, and key repeat is ignored, so holding a key
// never counts as a new press.

import { unlockAudio } from './audio.js';
import { loadJSON, saveJSON } from './save.js';

const BINDINGS_KEY = 'dcr.bindings.v1';

export const ACTIONS = [
  { id: 'dianaUp', label: 'Diana up', group: 'diana' },
  { id: 'dianaDown', label: 'Diana down', group: 'diana' },
  { id: 'dianaLeft', label: 'Diana left', group: 'diana' },
  { id: 'dianaRight', label: 'Diana right', group: 'diana' },
  { id: 'dianaShoot', label: 'Diana throw', group: 'diana' },
  { id: 'stefanUp', label: 'Stefan up', group: 'stefan' },
  { id: 'stefanDown', label: 'Stefan down', group: 'stefan' },
  { id: 'stefanLeft', label: 'Stefan left', group: 'stefan' },
  { id: 'stefanRight', label: 'Stefan right', group: 'stefan' },
  { id: 'stefanShoot', label: 'Stefan throw', group: 'stefan' },
  { id: 'confirm', label: 'Talk / confirm', group: 'general' },
  { id: 'pause', label: 'Pause', group: 'general', fixed: true },
];

export const DEFAULT_BINDINGS = {
  dianaUp: ['ArrowUp'],
  dianaDown: ['ArrowDown'],
  dianaLeft: ['ArrowLeft'],
  dianaRight: ['ArrowRight'],
  dianaShoot: ['Enter', 'Space'],
  stefanUp: ['KeyW'],
  stefanDown: ['KeyS'],
  stefanLeft: ['KeyA'],
  stefanRight: ['KeyD'],
  stefanShoot: ['ShiftLeft'],
  confirm: ['Space', 'Enter'],
  pause: ['Escape'],
};

// Keys that may never be bound: Alt opens browser menus, the others are browser/OS keys.
const RESERVED = new Set([
  'Escape', 'AltLeft', 'AltRight', 'MetaLeft', 'MetaRight', 'OSLeft', 'OSRight',
  'ContextMenu', 'Tab', 'CapsLock', 'F5', 'F11', 'F12',
]);

// Keys whose browser default (scrolling, etc.) is always blocked while the game has focus.
const ALWAYS_PREVENT = new Set([
  'ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Space', 'Enter', 'Backspace',
  'Tab', 'AltLeft', 'AltRight',
]);

const NAMED_LABELS = {
  ArrowUp: 'UP', ArrowDown: 'DOWN', ArrowLeft: 'LEFT', ArrowRight: 'RIGHT',
  Space: 'SPACE', Enter: 'ENTER', NumpadEnter: 'NUM ENTER', Escape: 'ESC',
  ShiftLeft: 'L-SHIFT', ShiftRight: 'R-SHIFT', ControlLeft: 'L-CTRL', ControlRight: 'R-CTRL',
  AltLeft: 'L-ALT', AltRight: 'R-ALT', Backspace: 'BACKSPACE', Tab: 'TAB',
  CapsLock: 'CAPS', Minus: '-', Equal: '=', BracketLeft: '[', BracketRight: ']',
  Backslash: '\\', Semicolon: ';', Quote: "'", Backquote: '`', Comma: ',', Period: '.',
  Slash: '/', Delete: 'DEL', Insert: 'INS', Home: 'HOME', End: 'END',
  PageUp: 'PG UP', PageDown: 'PG DN', IntlBackslash: '\\',
};

export function keyLabel(code) {
  if (NAMED_LABELS[code]) return NAMED_LABELS[code];
  if (code.startsWith('Key')) return code.slice(3);
  if (code.startsWith('Digit')) return code.slice(5);
  if (code.startsWith('Numpad')) return 'NUM ' + code.slice(6).toUpperCase();
  return code.toUpperCase();
}

function cloneBindings(b) {
  const out = {};
  for (const k of Object.keys(b)) out[k] = [...b[k]];
  return out;
}

function groupOf(actionId) {
  const a = ACTIONS.find((x) => x.id === actionId);
  return a ? a.group : 'general';
}

class Controls {
  constructor() {
    this.held = new Set();
    this.pressed = new Set();
    this.capture = null;
    this.attached = false;
    this.bindings = this.load();
  }

  attach(game) {
    if (this.attached) return;
    this.attached = true;
    window.addEventListener('keydown', (e) => this.onKeyDown(e), true);
    window.addEventListener('keyup', (e) => this.onKeyUp(e), true);
    window.addEventListener('blur', () => this.held.clear());
    game.events.on('poststep', () => this.pressed.clear());
  }

  // ---- raw keyboard events ----

  onKeyDown(e) {
    unlockAudio();
    const code = e.code || e.key;
    if (this.shouldPrevent(code)) e.preventDefault();
    if (e.repeat) return;
    if (this.capture) {
      const cb = this.capture;
      this.capture = null;
      e.preventDefault();
      cb(code);
      return;
    }
    this.held.add(code);
    this.pressed.add(code);
  }

  onKeyUp(e) {
    const code = e.code || e.key;
    this.held.delete(code);
    if (this.shouldPrevent(code)) e.preventDefault();
  }

  shouldPrevent(code) {
    if (/^F\d+$/.test(code)) return false; // keep F5 / F12 working
    return ALWAYS_PREVENT.has(code) || this.isBound(code) || !!this.capture;
  }

  // ---- queries ----

  keysFor(action) {
    return this.bindings[action] || [];
  }

  isDown(action) {
    return this.keysFor(action).some((c) => this.held.has(c));
  }

  justPressed(action) {
    return this.keysFor(action).some((c) => this.pressed.has(c));
  }

  codeDown(code) {
    return this.held.has(code);
  }

  codePressed(code) {
    return this.pressed.has(code);
  }

  heldCodes() {
    return [...this.held];
  }

  pressedCodes() {
    return [...this.pressed];
  }

  // Movement direction for a player prefix ('diana' or 'stefan'): x and y in -1..1.
  axis(prefix) {
    const x = (this.isDown(prefix + 'Right') ? 1 : 0) - (this.isDown(prefix + 'Left') ? 1 : 0);
    const y = (this.isDown(prefix + 'Down') ? 1 : 0) - (this.isDown(prefix + 'Up') ? 1 : 0);
    return { x, y };
  }

  consume(action) {
    for (const c of this.keysFor(action)) this.pressed.delete(c);
  }

  consumeAll() {
    this.pressed.clear();
  }

  // ---- menu helpers (arrow keys and Enter always work in menus) ----

  menuUp() {
    return this.pressed.has('ArrowUp') || this.justPressed('dianaUp') || this.justPressed('stefanUp');
  }

  menuDown() {
    return this.pressed.has('ArrowDown') || this.justPressed('dianaDown') || this.justPressed('stefanDown');
  }

  menuConfirm() {
    return this.pressed.has('Enter') || this.pressed.has('NumpadEnter') || this.justPressed('confirm');
  }

  menuBack() {
    return this.pressed.has('Escape') || this.justPressed('pause');
  }

  // ---- rebinding ----

  captureNextKey(callback) {
    this.capture = callback;
  }

  cancelCapture() {
    this.capture = null;
  }

  isReserved(code) {
    return RESERVED.has(code);
  }

  isBound(code) {
    return Object.values(this.bindings).some((list) => list.includes(code));
  }

  setKeys(action, codes) {
    this.bindings[action] = [...new Set(codes)];
    this.save();
  }

  addKey(action, code) {
    this.setKeys(action, [...this.keysFor(action), code]);
  }

  resetDefaults() {
    this.bindings = cloneBindings(DEFAULT_BINDINGS);
    this.save();
  }

  labelFor(action) {
    const keys = this.keysFor(action);
    return keys.length ? keys.map(keyLabel).join(' / ') : '(none)';
  }

  // Keys of `action` that another player action also uses (confirm/pause overlaps are fine).
  conflictsFor(action) {
    if (groupOf(action) === 'general') return [];
    return this.keysFor(action).filter((code) =>
      ACTIONS.some((o) => o.id !== action && o.group !== 'general' && this.keysFor(o.id).includes(code)),
    );
  }

  hasConflicts() {
    return ACTIONS.some((a) => this.conflictsFor(a.id).length > 0);
  }

  // ---- storage ----

  load() {
    const saved = loadJSON(BINDINGS_KEY, null);
    const b = cloneBindings(DEFAULT_BINDINGS);
    if (saved && typeof saved === 'object') {
      for (const a of ACTIONS) {
        if (a.fixed) continue;
        const list = saved[a.id];
        if (Array.isArray(list) && list.every((c) => typeof c === 'string')) b[a.id] = [...list];
      }
    }
    return b;
  }

  save() {
    saveJSON(BINDINGS_KEY, this.bindings);
  }
}

export const controls = new Controls();
