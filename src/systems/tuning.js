// Dev settings: difficulty knobs changed on the F9 > "Dev settings" screen (DevSettingsScene).
// Changes are saved in this browser (localStorage), so they survive a refresh but are NOT part of
// the game files: to make a change permanent, put the new value in `def` below.
//
// Each setting: id, label, def (default = the current balance), min, max, step, and
//   fmt: 'int' | 'ms' | 'px' | 'x' (multiplier) | 'pct' | 'bool' (on/off, min/max/step unused).
// The scenes read them with devSettings(group) when they start.

const KEY = 'dianas_adventure_dev_settings_v1';

export const DEV_SETTINGS = {
  bike: {
    title: 'Bike crossing',
    scene: 'BikeStreet',
    items: [
      { id: 'hopCooldown', label: 'Hop cooldown', def: 150, min: 0, max: 600, step: 10, fmt: 'ms' },
      { id: 'hopMs', label: 'Hop duration', def: 140, min: 60, max: 400, step: 10, fmt: 'ms' },
      { id: 'speed', label: 'Traffic speed', def: 1, min: 0.3, max: 2.5, step: 0.05, fmt: 'x' },
      { id: 'gaps', label: 'Gaps between vehicles', def: 1, min: 0.5, max: 2.5, step: 0.05, fmt: 'x' },
      { id: 'forgive', label: 'Hitbox forgiveness', def: 8, min: 0, max: 24, step: 1, fmt: 'px' },
      { id: 'long', label: 'Long street (20 lanes)', def: true, fmt: 'bool' },
    ],
  },
  catch: {
    title: 'Catch the kibbeling',
    scene: 'CatchGame',
    items: [
      { id: 'goalFish', label: 'Fish to catch', def: 15, min: 1, max: 50, step: 1, fmt: 'int' },
      { id: 'goalSauce', label: 'Sauces to catch', def: 2, min: 1, max: 8, step: 1, fmt: 'int' },
      { id: 'maxBad', label: 'Bad items = lose', def: 2, min: 1, max: 10, step: 1, fmt: 'int' },
      { id: 'maxMissed', label: 'Missed fish allowed', def: 3, min: 0, max: 20, step: 1, fmt: 'int' },
      { id: 'throwRate', label: 'Throw rate', def: 1, min: 0.3, max: 3, step: 0.05, fmt: 'x' },
      { id: 'badPct', label: 'Bad items chance', def: 48, min: 0, max: 85, step: 2, fmt: 'pct' },
      { id: 'saucePct', label: 'Sauce chance', def: 12, min: 2, max: 40, step: 1, fmt: 'pct' },
      { id: 'fall', label: 'Fall speed', def: 1, min: 0.3, max: 3, step: 0.05, fmt: 'x' },
      { id: 'drift', label: 'Sideways drift', def: 1, min: 0, max: 3, step: 0.1, fmt: 'x' },
      { id: 'warning', label: 'Warning before a throw', def: 1, min: 0.2, max: 3, step: 0.1, fmt: 'x' },
      { id: 'ramp', label: 'Time to full speed', def: 60, min: 5, max: 180, step: 5, fmt: 's' },
      { id: 'dianaSpeed', label: 'Diana speed', def: 180, min: 60, max: 400, step: 10, fmt: 'int' },
      { id: 'tray', label: 'Tray reach (each side)', def: 20, min: 6, max: 50, step: 1, fmt: 'px' },
      { id: 'mercy', label: 'Easier after each loss', def: false, fmt: 'bool' },
    ],
  },
  boss: {
    title: 'Boss fight',
    scene: 'BossArena',
    items: [
      { id: 'phase1Sec', label: 'Phase 1 length', def: 35, min: 10, max: 120, step: 5, fmt: 's' },
      { id: 'dianaHearts', label: 'Diana hearts (phase 1-2)', def: 5, min: 1, max: 20, step: 1, fmt: 'int' },
      { id: 'sharedHearts', label: 'Shared hearts (phase 3)', def: 10, min: 1, max: 30, step: 1, fmt: 'int' },
      { id: 'invulnMs', label: 'Safe time after a hit', def: 1200, min: 200, max: 4000, step: 100, fmt: 'ms' },
      { id: 'playerSpeed', label: 'Walking speed', def: 110, min: 50, max: 250, step: 5, fmt: 'int' },
      { id: 'fireMs', label: 'Time between throws', def: 260, min: 80, max: 800, step: 20, fmt: 'ms' },
      { id: 'bossHealth', label: 'Magpie health', def: 1, min: 0.2, max: 3, step: 0.05, fmt: 'x' },
      { id: 'attackRate', label: 'Magpie attack rate', def: 1, min: 0.3, max: 2.5, step: 0.05, fmt: 'x' },
    ],
  },
};

let saved = load();

function load() {
  try {
    return JSON.parse(localStorage.getItem(KEY)) || {};
  } catch {
    return {};
  }
}

function store() {
  try {
    localStorage.setItem(KEY, JSON.stringify(saved));
  } catch {
    // storage blocked: settings just last until the page is closed
  }
}

// { id: value } for a group: saved values over the defaults.
export function devSettings(group) {
  const out = {};
  for (const s of DEV_SETTINGS[group].items) {
    const v = saved[group] && saved[group][s.id];
    out[s.id] = v === undefined ? s.def : v;
  }
  return out;
}

export function setDevSetting(group, id, value) {
  saved[group] = { ...(saved[group] || {}), [id]: value };
  store();
}

export function resetDevSettings(group) {
  delete saved[group];
  store();
}

export function formatDevValue(s, v) {
  switch (s.fmt) {
    case 'bool':
      return v ? 'ON' : 'OFF';
    case 'x':
      return 'x' + v.toFixed(2);
    case 'ms':
      return `${v} ms`;
    case 'px':
      return `${v} px`;
    case 's':
      return `${v} s`;
    case 'pct':
      return `${v}%`;
    default:
      return String(v);
  }
}
