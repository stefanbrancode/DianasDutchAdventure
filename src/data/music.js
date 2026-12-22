// Music.
//
// TO ADD MUSIC: put the files (mp3 or ogg) in assets/music/ and write each file name in the
// `file` of its track below, e.g. file: 'cozy.mp3'. A track without a file (null) plays its
// FALLBACK instead, so three files (cozy, chase, boss) are enough to have music everywhere.
// `volume` (0-1) evens out tracks that are louder or quieter than the others.

export const MUSIC_DIR = 'assets/music/';

export const MUSIC_TRACKS = {
  cozy: { file: null, volume: 1 }, // title screen, gift shop: cozy, Christmassy
  chase: { file: null, volume: 1 }, // the Magpie crashes in, bike street: upbeat chase
  sneaky: { file: null, volume: 1 }, // kibbeling shop (Snowy in disguise): sneaky, comic
  silly: { file: null, volume: 1 }, // catch game: silly, fast
  winter: { file: null, volume: 1 }, // canal walk: wintry, a little worried
  boss: { file: null, volume: 1 }, // boss fight: epic
  ending: { file: null, volume: 1 }, // ending: warm, emotional
};

// Played when a track has no file (followed until a track with a file is found).
export const FALLBACK = {
  sneaky: 'cozy',
  silly: 'chase',
  winter: 'cozy',
  ending: 'cozy',
  boss: 'chase',
  chase: 'cozy',
};

// Which track plays in which scene. Scenes not listed (menus, controls, pause) keep the music
// that is already playing. GiftShopScene switches to 'chase' when the Magpie crashes in.
export const SCENE_MUSIC = {
  Title: 'cozy',
  GiftShop: 'cozy',
  BikeStreet: 'chase',
  KibbelingShop: 'sneaky',
  CatchGame: 'silly',
  Canal: 'winter',
  BossArena: 'boss',
  Ending: 'ending',
};

export const FADE_MS = 900; // cross-fade between two tracks
export const DEFAULT_VOLUME = 0.6; // music volume until the player changes it in the pause menu
