// Who can talk. `portrait` is the default portrait key (see portraits.js); a dialogue line
// can override it. `portraits: [...]` shows several side by side. `pitch` and `wave` shape the typewriter blip sound.

export const SPEAKERS = {
  diana: { name: 'Diana', color: '#ff9ccc', pitch: 620, wave: 'square', portrait: 'diana_normal' },
  stefan: { name: 'Stefan', color: '#7fd18b', pitch: 330, wave: 'square', portrait: 'stefan_normal' },
  snowy: { name: 'Snowy', color: '#c9ced8', pitch: 880, wave: 'triangle', portrait: 'snowy_chef' },
  magpie: { name: 'Magpie', color: '#8fb0ff', pitch: 440, wave: 'sawtooth', portrait: 'magpie_normal' },
  both: { name: 'Stefan & Diana', color: '#ffd27f', pitch: 500, wave: 'square', portraits: ['stefan_normal', 'diana_happy'] },
  trio: { name: 'Diana, Stefan & Snowy', color: '#ffd27f', pitch: 560, wave: 'square', portraits: ['diana_angry', 'stefan_normal', 'snowy_plain'] },
  unknown: { name: '???', color: '#cccccc', pitch: 400, wave: 'square', portrait: null },
  system: { name: null, color: '#ffffff', pitch: 240, wave: 'triangle', portrait: null },
};
