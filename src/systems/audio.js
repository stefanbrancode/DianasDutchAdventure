// Tiny WebAudio sound effects (no files needed). The audio context can only start
// after a key press, so controls.js calls unlockAudio() on every keydown.

let ctx = null;

export function unlockAudio() {
  if (!ctx) {
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
    } catch (e) {
      ctx = null;
    }
  }
  if (ctx && ctx.state === 'suspended') ctx.resume();
}

export function blip(freq = 440, duration = 0.04, wave = 'square', volume = 0.04) {
  if (!ctx || ctx.state !== 'running') return;
  const t = ctx.currentTime;
  const osc = ctx.createOscillator();
  const gain = ctx.createGain();
  osc.type = wave;
  osc.frequency.setValueAtTime(freq, t);
  gain.gain.setValueAtTime(volume, t);
  gain.gain.exponentialRampToValueAtTime(0.0001, t + duration);
  osc.connect(gain).connect(ctx.destination);
  osc.start(t);
  osc.stop(t + duration + 0.01);
}

export const sfx = {
  move: () => blip(520, 0.03, 'square', 0.03),
  select: () => blip(780, 0.07, 'square', 0.04),
  back: () => blip(300, 0.07, 'square', 0.04),
  error: () => blip(140, 0.15, 'sawtooth', 0.04),
  // Scene 4 catch game
  catchGood: () => {
    blip(880, 0.05, 'square', 0.035);
    setTimeout(() => blip(1320, 0.07, 'square', 0.03), 55);
  },
  catchBad: () => blip(130, 0.22, 'sawtooth', 0.05),
  catchMiss: () => blip(220, 0.1, 'triangle', 0.05),
  bell: () => bikeBell(),
  // Magpie boss (src/systems/boss/)
  caw: () => {
    blip(640, 0.09, 'sawtooth', 0.035);
    setTimeout(() => blip(560, 0.13, 'sawtooth', 0.035), 120);
  },
  eggSplat: () => blip(110, 0.12, 'triangle', 0.06),
  whoosh: () => [260, 340, 430, 520, 600].forEach((f, i) => setTimeout(() => blip(f, 0.06, 'triangle', 0.03), i * 35)),
  junkThrow: () => blip(1500, 0.03, 'sine', 0.02),
  thud: () => blip(70, 0.25, 'triangle', 0.08),
};

// Bike bell "tring tring": two quick double pings of a few inharmonic metallic partials.
function bikeBell(volume = 0.035) {
  if (!ctx || ctx.state !== 'running') return;
  const t0 = ctx.currentTime;
  const partials = [[2600, 1], [3450, 0.6], [5300, 0.25]];
  for (const start of [0, 0.085, 0.3, 0.385]) {
    for (const [freq, amp] of partials) {
      const t = t0 + start;
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = freq < 3000 ? 'triangle' : 'sine';
      osc.frequency.setValueAtTime(freq, t);
      gain.gain.setValueAtTime(0.0001, t);
      gain.gain.linearRampToValueAtTime(volume * amp, t + 0.004);
      gain.gain.exponentialRampToValueAtTime(0.0001, t + 0.22);
      osc.connect(gain).connect(ctx.destination);
      osc.start(t);
      osc.stop(t + 0.24);
    }
  }
}
