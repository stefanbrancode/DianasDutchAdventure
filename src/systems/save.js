// Everything stored in the browser (localStorage). Wrapped in try/catch so a
// blocked storage never crashes the game.

const CHECKPOINT_KEY = 'dcr.checkpoint.v1';
const BOSS_PHASE_KEY = 'dcr.bossPhase.v1'; // boss fight phase (1-3) to resume at

export function loadJSON(key, fallback) {
  try {
    const raw = localStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch (e) {
    return fallback;
  }
}

export function saveJSON(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (e) {
    // ignore
  }
}

export function saveCheckpoint(sceneKey) {
  saveJSON(CHECKPOINT_KEY, sceneKey);
  if (sceneKey !== 'BossArena') clearBossPhase(); // reaching any other scene starts the fight fresh
}

export function saveBossPhase(n) {
  saveJSON(BOSS_PHASE_KEY, n);
}

export function loadBossPhase() {
  return loadJSON(BOSS_PHASE_KEY, null);
}

export function clearBossPhase() {
  try {
    localStorage.removeItem(BOSS_PHASE_KEY);
  } catch (e) {
    // ignore
  }
}

export function loadCheckpoint() {
  return loadJSON(CHECKPOINT_KEY, null);
}

export function clearCheckpoint() {
  try {
    localStorage.removeItem(CHECKPOINT_KEY);
  } catch (e) {
    // ignore
  }
  clearBossPhase();
}
