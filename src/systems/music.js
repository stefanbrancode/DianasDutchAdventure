// Background music with cross-fades, using the browser's own <audio> (Phaser audio is off).
// Which track plays where is set in src/data/music.js; this file only plays them.
//
//   music.attach(game)   once, in main.js: follows the running scene and picks its track
//   music.cue('chase')   switch the current scene to another track (until the scene changes)
//   music.volume / music.setVolume(v)   0-1, saved in this browser (pause menu)
//
// Browsers only allow sound after the first key press, so a track that could not start yet is
// started again on the next key press.

import { MUSIC_DIR, MUSIC_TRACKS, FALLBACK, SCENE_MUSIC, FADE_MS, DEFAULT_VOLUME } from '../data/music.js';

const VOLUME_KEY = 'dianas_adventure_music_volume';

class Music {
  constructor() {
    this.volume = loadVolume();
    this.sceneKey = null;
    this.current = null; // { track, file, el, level, target }
    this.fading = []; // tracks fading out
    this.last = performance.now();
  }

  attach(game) {
    this.game = game;
    game.events.on('step', () => this.tick());
    // A track that was blocked (no key pressed yet) starts on the next key press.
    window.addEventListener('keydown', () => this.retry(), true);
  }

  // Track name -> { track, file } with the fallbacks applied (null if no file anywhere).
  resolve(track) {
    const seen = new Set();
    while (track && !seen.has(track)) {
      seen.add(track);
      const t = MUSIC_TRACKS[track];
      if (t && t.file) return { track, file: MUSIC_DIR + t.file, gain: t.volume ?? 1 };
      track = FALLBACK[track];
    }
    return null;
  }

  cue(track) {
    const want = this.resolve(track);
    if (want && this.current && this.current.file === want.file) return; // already playing
    if (this.current) {
      this.current.target = 0;
      this.fading.push(this.current);
      this.current = null;
    }
    if (!want) return;
    const el = new Audio(want.file);
    el.loop = true;
    el.volume = 0;
    this.current = { ...want, el, level: 0, target: 1 };
    this.play(this.current);
  }

  play(t) {
    const p = t.el.play();
    if (p && p.catch) p.catch(() => (t.blocked = true));
  }

  retry() {
    const t = this.current;
    if (t && t.blocked && t.el.paused) {
      t.blocked = false;
      this.play(t);
    }
  }

  setVolume(v) {
    this.volume = Math.max(0, Math.min(1, v));
    try {
      localStorage.setItem(VOLUME_KEY, String(this.volume));
    } catch {
      // storage blocked: the volume lasts until the page is closed
    }
    this.applyVolume(this.current);
  }

  applyVolume(t) {
    if (t) t.el.volume = Math.max(0, Math.min(1, t.level * t.gain * this.volume));
  }

  // The running scene that has music in SCENE_MUSIC (menus and the pause overlay don't count).
  mainScene() {
    for (const s of this.game.scene.getScenes(true)) {
      if (s.scene.key in SCENE_MUSIC) return s.scene.key;
    }
    return null;
  }

  tick() {
    const now = performance.now();
    const step = Math.min(100, now - this.last) / FADE_MS;
    this.last = now;

    const key = this.mainScene();
    if (key && key !== this.sceneKey) {
      this.sceneKey = key;
      this.cue(SCENE_MUSIC[key]);
    }

    const t = this.current;
    if (t && t.level < t.target) {
      t.level = Math.min(t.target, t.level + step);
      this.applyVolume(t);
    }
    this.fading = this.fading.filter((f) => {
      f.level = Math.max(0, f.level - step);
      this.applyVolume(f);
      if (f.level > 0) return true;
      f.el.pause();
      f.el.removeAttribute('src'); // let the browser free it
      return false;
    });
  }

  // For the browser console / tests: what is playing.
  state() {
    const t = this.current;
    return t
      ? { scene: this.sceneKey, track: t.track, file: t.file, playing: !t.el.paused, time: +t.el.currentTime.toFixed(2), volume: +t.el.volume.toFixed(2) }
      : { scene: this.sceneKey, track: null };
  }
}

function loadVolume() {
  try {
    const v = parseFloat(localStorage.getItem(VOLUME_KEY));
    return Number.isFinite(v) ? Math.max(0, Math.min(1, v)) : DEFAULT_VOLUME;
  } catch {
    return DEFAULT_VOLUME;
  }
}

export const music = new Music();
