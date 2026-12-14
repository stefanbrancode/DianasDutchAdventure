// The story scenes in play order. Used by "Start", the hidden scene select and checkpoints.

export const STORY = [
  { key: 'GiftShop', title: '1. Christmas shopping' },
  { key: 'BikeStreet', title: '2. Bike crossing' },
  { key: 'KibbelingShop', title: '3. Kibbeling shop' },
  { key: 'CatchGame', title: '4. Catch the kibbeling' },
  { key: 'Canal', title: '5. The canal' },
  { key: 'BossArena', title: '6. Boss fight' },
  { key: 'Ending', title: '7. Ending' },
];

export const FIRST_SCENE = STORY[0].key;

export function nextAfter(key) {
  const i = STORY.findIndex((s) => s.key === key);
  return i >= 0 && i < STORY.length - 1 ? STORY[i + 1].key : 'Title';
}

export function isStoryScene(key) {
  return STORY.some((s) => s.key === key);
}
