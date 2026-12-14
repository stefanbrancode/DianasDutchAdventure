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
};
