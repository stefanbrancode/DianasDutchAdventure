// Everything stored in the browser (localStorage). Wrapped in try/catch so a
// blocked storage never crashes the game.

const CHECKPOINT_KEY = 'dcr.checkpoint.v1';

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
}
