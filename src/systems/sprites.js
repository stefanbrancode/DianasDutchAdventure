// Placeholder pixel art drawn in code, until the real sprites exist.
// Each sprite is a list of text rows; every letter is one pixel, looked up in a palette.
// '.' is transparent. Rows are padded on the right / top automatically.
//
// To replace a character with real art later: load a spritesheet with the same texture key
// ('diana', 'stefan', 'snowy', ...) and the same frame names (down_0, down_1, up_0, up_1,
// side_0, side_1), and remove it from generateTextures().

import { PORTRAITS, PORTRAIT_SIZE, portraitTextureKey } from '../data/portraits.js';
import { FONT } from '../config.js';

// ---------------------------------------------------------------- palettes

const DIANA = {
  K: '#2b1d2a', H: '#6e4330', h: '#c08a55', S: '#f5cfae', c: '#f29bb0', E: '#2b1d2a',
  M: '#c2506a', P: '#f48fbd', p: '#d0679a', R: '#4a3f78', r: '#372e5c', L: '#3b2b40', B: '#6a2f3f',
};

const STEFAN = {
  K: '#1f1d24', H: '#3d2a20', h: '#6b4a35', S: '#f2c9a5', E: '#1f1d24', M: '#b5505e',
  G: '#3f8f4f', g: '#2e6b3b', W: '#e8e8e8', J: '#3e5f9a', j: '#2f4877', L: '#3e5f9a', B: '#d9d9d9',
};

const SNOWY = { K: '#2a2a33', G: '#9ea3ad', g: '#7d818b', E: '#f2c14e', p: '#f29bb0', W: '#ffffff' };

const MAGPIE = { K: '#0b0b10', B: '#1c1c26', W: '#f4f4f4', U: '#2c4a8a', D: '#45454f' };

const PLUSHIE = { K: '#6a2a44', P: '#ff9ccc', E: '#2a1d24', d: '#c2506a', c: '#ff6fa5' };

const HEART = { R: '#ff2d55' };

// ---------------------------------------------------------------- humans (16 x 28)

const LEGS_STAND = [
  '....KLLKKLLK....',
  '....KLLKKLLK....',
  '....KLLKKLLK....',
  '....KBBKKBBK....',
  '....KKKKKKKK....',
];
const LEGS_STEP = [
  '....KLLKKLLK....',
  '...KLLK..KLLK...',
  '...KLLK..KLLK...',
  '...KBBK..KBBK...',
  '...KKKK..KKKK...',
];
const SIDE_LEGS_STAND = [
  '.....KLLLK......',
  '.....KLLLK......',
  '.....KLLLK......',
  '.....KBBBBK.....',
  '.....KKKKKK.....',
];
const SIDE_LEGS_STEP = [
  '....KLLKLLK.....',
  '...KLLK.KLLK....',
  '...KLLK.KLLK....',
  '..KBBBK.KBBBK...',
  '..KKKKK.KKKKK...',
];

const DIANA_DOWN = [
  '.....KKKKKK.....',
  '....KHHHHHHK....',
  '...KHHhHHHhHK...',
  '..KHHHHHHHHHHK..',
  '..KHHSSSSSSHHK..',
  '..KHSSSSSSSSHK..',
  '..KHSEESSEESHK..',
  '..KHSSSSSSSSHK..',
  '..KHScSSSScSHK..',
  '..KHHSSMMSSHHK..',
  '..KHHKSSSSKHHK..',
  '..KHHKPPPPKHHK..',
  '.KHHPPPPPPPPHHK.',
  '.KHPPPpPPpPPPHK.',
  '.KPPKPPPPPPKPPK.',
  '.KPPKPPPPPPKPPK.',
  '.KSSKPPPPPPKSSK.',
  '..KKKPPPPPPKKK..',
  '....KRRRRRRK....',
  '...KRRRRRRRRK...',
  '...KRrRRRRrRK...',
  '...KKKKKKKKKK...',
];

const DIANA_UP = [
  '.....KKKKKK.....',
  '....KHHHHHHK....',
  '...KHHhHHHhHK...',
  '..KHHHHHHHHHHK..',
  '..KHHHhHHhHHHK..',
  '..KHHHHHHHHHHK..',
  '..KHHhHHHHhHHK..',
  '..KHHHHHHHHHHK..',
  '..KHHHHhhHHHHK..',
  '..KHHHHHHHHHHK..',
  '..KHHHHHHHHHHK..',
  '..KHHHPPPPHHHK..',
  '.KHHPPPPPPPPHHK.',
  '.KHPPPPPPPPPPHK.',
  '.KPPKPPPPPPKPPK.',
  '.KPPKPPPPPPKPPK.',
  '.KSSKPPPPPPKSSK.',
  '..KKKPPPPPPKKK..',
  '....KRRRRRRK....',
  '...KRRRRRRRRK...',
  '...KRrRRRRrRK...',
  '...KKKKKKKKKK...',
];

const DIANA_SIDE = [
  '.....KKKKKK.....',
  '....KHHHHHHK....',
  '...KHHhHHHHHK...',
  '..KHHHHHHHHHHK..',
  '..KHHHHHSSSSSK..',
  '..KHHHHSSSSSSK..',
  '..KHHHHSSSESSK..',
  '..KHHHHSSSSSSK..',
  '..KHHHHSSSScSK..',
  '..KHHHHHSSSMK...',
  '..KHHHHKSSSSK...',
  '..KHHHKPPPPK....',
  '..KHHPPPPPPPK...',
  '..KHPPPPPPPPK...',
  '...KPPPPpPPPK...',
  '...KPPPPSSKK....',
  '...KPPPPSSK.....',
  '...KKPPPPPK.....',
  '....KRRRRRK.....',
  '...KRRRRRRRK....',
  '...KRrRRRRRK....',
  '...KKKKKKKKK....',
];

const STEFAN_DOWN = [
  '....KKKKKKKK....',
  '...KHHHHHHHHK...',
  '..KHHhHHHHhHHK..',
  '..KHHHHHHHHHHK..',
  '..KHSSSSSSSSHK..',
  '..KSSSSSSSSSSK..',
  '..KSSEESSEESSK..',
  '..KSSSSSSSSSSK..',
  '..KSSSSMMSSSSK..',
  '...KSSSSSSSSK...',
  '....KKSSSSKK....',
  '...KGGWGGWGGK...',
  '.KGGGGWGGWGGGGK.',
  '.KGGGKGGGGKGGGK.',
  '.KGGKGGGGGGKGGK.',
  '.KGGKGGGGGGKGGK.',
  '.KSSKGggggGKSSK.',
  '..KKKGGGGGGKKK..',
  '....KJJJJJJK....',
  '....KJJJjJJK....',
];

const STEFAN_UP = [
  '....KKKKKKKK....',
  '...KHHHHHHHHK...',
  '..KHHhHHHHhHHK..',
  '..KHHHHHHHHHHK..',
  '..KHHHHhHHHHHK..',
  '..KHHHHHHHHHHK..',
  '..KHHhHHHHHHHK..',
  '..KHHHHHHHHHHK..',
  '...KHHHHHHHHK...',
  '...KSHHHHHHSK...',
  '....KKSSSSKK....',
  '...KGGGGGGGGK...',
  '.KGGGGGGGGGGGGK.',
  '.KGGGKGGGGKGGGK.',
  '.KGGKGGGGGGKGGK.',
  '.KGGKGGGGGGKGGK.',
  '.KSSKGGGGGGKSSK.',
  '..KKKGGGGGGKKK..',
  '....KJJJJJJK....',
  '....KJJJjJJK....',
];

const STEFAN_SIDE = [
  '....KKKKKKKK....',
  '...KHHHHHHHHK...',
  '..KHHhHHHHHHHK..',
  '..KHHHHHHHHHHK..',
  '..KHHHHHSSSSSK..',
  '..KHHHHSSSSSSK..',
  '..KHHHSSSSESSK..',
  '..KHHHSSSSSSSK..',
  '..KHHSSSSSSMSK..',
  '...KHSSSSSSSK...',
  '....KKSSSSKK....',
  '...KGGGGGGGK....',
  '..KGGGGGGGGGK...',
  '..KGGGGGGGGGK...',
  '..KGGGGGGGGGK...',
  '...KGGGGSSK.....',
  '...KGGGGGGK.....',
  '...KKGGGGGK.....',
  '....KJJJJJK.....',
  '....KJJJjJK.....',
];

// ---------------------------------------------------------------- animals and items

const SNOWY_BODY = [
  '...........KKK..',
  '..........KGGGK.',
  '..K......KGGGGGK',
  '.KGK.....KGEGEGK',
  '.KGK.....KGGpGGK',
  '..KGK....KGGGGK.',
  '...KGKKKKKGGGGK.',
  '...KGGGGGGGGGGK.',
  '...KGGgGGGGgGGK.',
  '...KGGGGGGGGGGK.',
  '....KKKKKKKKKK..',
];
const SNOWY_LEGS_STAND = ['....KGGK..KGGK..', '....KWWK..KWWK..', '....KKKK..KKKK..'];
const SNOWY_LEGS_STEP = ['...KGGK....KGGK.', '...KWWK....KWWK.', '...KKKK....KKKK.'];

const MAGPIE_ROWS = [
  '..............KKKK',
  '.............KBBBBK',
  '............KBBBBBBK',
  '............KBWBBBBKDD',
  '............KBBBBBBKDDD',
  '............KBBBBBBK',
  '...........KBBBBBBK',
  '......KKKKKBBWWWWBK',
  '....KKUUUUUBWWWWWWK',
  '..KKUUUUUUUBWWWWWWK',
  'KKUUUUUUUUBBWWWWWK',
  'KUUUUUUUUBBBWWWWK',
  '.KKKKKKKKBBBBBBK',
  '.........KBKKBK',
  '.........KDK.KDK',
  '........KDDKKDDK',
];

const PLUSHIE_ROWS = [
  '.K.......K..',
  'KPK.....KPK.',
  'KPPKKKKKPPK.',
  'KPPPPPPPPPK.',
  'KPEPPPPPEPK.',
  'KPPPPdPPPPK.',
  'KPPccPPccPK.',
  '.KPPPPPPPK..',
  'KPPPPPPPPPK.',
  'KPPKPPPKPPK.',
  '.KK.KKK.KK..',
];

const HEART_ROWS = ['.RR.RR.', 'RRRRRRR', 'RRRRRRR', '.RRRRR.', '..RRR..', '...R...'];

// ---------------------------------------------------------------- drawing helpers

function padRows(rows, w, h) {
  const out = rows.map((r) => r.padEnd(w, '.').slice(0, w));
  while (out.length < h) out.unshift('.'.repeat(w));
  return out.slice(out.length - h);
}

function drawRows(ctx, rows, palette, ox, oy) {
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = palette[row[x]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(ox + x, oy + y, 1, 1);
    }
  });
}

// frames: [{ name, rows }]. Creates one canvas texture with named frames side by side.
function makeSheet(scene, key, frames, w, h, palette) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w * frames.length, h);
  const ctx = tex.context;
  frames.forEach((f, i) => {
    drawRows(ctx, padRows(f.rows, w, h), palette, i * w, 0);
    tex.add(f.name, 0, i * w, 0, w, h);
  });
  tex.refresh();
}

function humanFrames(down, up, side) {
  return [
    { name: 'down_0', rows: [...down, ...LEGS_STAND] },
    { name: 'down_1', rows: [...down, ...LEGS_STEP] },
    { name: 'up_0', rows: [...up, ...LEGS_STAND] },
    { name: 'up_1', rows: [...up, ...LEGS_STEP] },
    { name: 'side_0', rows: [...side, ...SIDE_LEGS_STAND] },
    { name: 'side_1', rows: [...side, ...SIDE_LEGS_STEP] },
  ];
}

function makePortraitPlaceholder(scene, key, p) {
  const texKey = portraitTextureKey(key);
  if (scene.textures.exists(texKey)) return;
  const s = PORTRAIT_SIZE;
  const tex = scene.textures.createCanvas(texKey, s, s);
  const ctx = tex.context;
  ctx.imageSmoothingEnabled = false;
  ctx.fillStyle = p.color;
  ctx.fillRect(0, 0, s, s);
  ctx.fillStyle = 'rgba(0,0,0,0.25)';
  ctx.fillRect(4, 4, s - 8, s - 8);
  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.font = `${p.initial.length > 1 ? 16 : 24}px ${FONT}`;
  ctx.fillText(p.initial, s / 2, s / 2 - 6);
  ctx.font = `8px ${FONT}`;
  ctx.fillText(p.label.toUpperCase(), s / 2, s - 12);
  tex.refresh();
}

// ---------------------------------------------------------------- public

export function generateTextures(scene) {
  makeSheet(scene, 'diana', humanFrames(DIANA_DOWN, DIANA_UP, DIANA_SIDE), 16, 28, DIANA);
  makeSheet(scene, 'stefan', humanFrames(STEFAN_DOWN, STEFAN_UP, STEFAN_SIDE), 16, 28, STEFAN);
  makeSheet(
    scene,
    'snowy',
    [
      { name: 'side_0', rows: [...SNOWY_BODY, ...SNOWY_LEGS_STAND] },
      { name: 'side_1', rows: [...SNOWY_BODY, ...SNOWY_LEGS_STEP] },
    ],
    16,
    14,
    SNOWY,
  );
  makeSheet(scene, 'magpie', [{ name: 'idle_0', rows: MAGPIE_ROWS }], 24, 16, MAGPIE);
  makeSheet(scene, 'plushie', [{ name: 'idle_0', rows: PLUSHIE_ROWS }], 12, 11, PLUSHIE);
  makeSheet(scene, 'heart', [{ name: 'idle_0', rows: HEART_ROWS }], 7, 6, HEART);

  for (const [key, p] of Object.entries(PORTRAITS)) {
    if (!p.file) makePortraitPlaceholder(scene, key, p);
  }
}

export function createAnimations(scene) {
  const add = (key, sheet, frames, rate = 6) => {
    if (scene.anims.exists(key)) return;
    scene.anims.create({ key, frames: frames.map((frame) => ({ key: sheet, frame })), frameRate: rate, repeat: -1 });
  };
  for (const who of ['diana', 'stefan']) {
    for (const dir of ['down', 'up', 'side']) add(`${who}_walk_${dir}`, who, [`${dir}_1`, `${dir}_0`]);
  }
  add('snowy_walk_side', 'snowy', ['side_1', 'side_0'], 8);
}
