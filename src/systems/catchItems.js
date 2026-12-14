// Pixel art for the Scene 4 catch minigame, drawn in code (no image files):
// the falling items, Diana's paper kibbeling tray and Snowy's chef hat.
//
// Each picture is a list of text rows; every character is one pixel, looked up in the palette
// ('.' = transparent). A 1-pixel dark outline is added automatically around the shape, so the
// rows only describe the inside. Characters listed in `noOutline` (stink lines, eyes, holes)
// get no outline of their own.

const ITEM_ART = {
  // Good: a golden fried kibbeling chunk (battered cod).
  catch_fish: {
    outline: '#5a2a0c',
    palette: { L: '#ffe08a', Y: '#f2b33d', O: '#c7711f' },
    rows: [
      '..LLYYY....',
      '.LYYYOYYY..',
      'LYYOYYYYYY.',
      'YYYYYYOYYYY',
      'YOYYYYYYOYY',
      '.YYYOYYYYYO',
      '..OYYYYOOO.',
      '....OOOO...',
    ],
  },
  // Good: a little paper cup of white garlic sauce (red-striped cup, creamy dollop on top).
  catch_sauce: {
    outline: '#2b2230',
    palette: { C: '#fbf6e4', c: '#d9cfae', W: '#ffffff', R: '#d83a3a', r: '#a82626' },
    rows: [
      '...CCC....',
      '..CCCCc...',
      '.CCCCCCc..',
      'WWWWWWWWWW',
      '.RWRWRWRr.',
      '.RWRWRWRr.',
      '..RWRWRr..',
      '..RWRWRr..',
    ],
  },
  // Bad: a handful of dark brown cat kibbel pellets.
  catch_kibbel: {
    outline: '#1c0f06',
    palette: { h: '#a8683a', B: '#7a4521', b: '#4e2a12' },
    rows: [
      '.hB....hB.',
      'hBBb..hBBb',
      'BBbb..BBbb',
      '.bb....bb.',
      '..........',
      '...hBB....',
      '..hBBbb...',
      '..BBbbb...',
      '...bbb....',
    ],
  },
  // Bad: a fish skeleton (skull with an eye, spine, ribs, tail).
  catch_bone: {
    outline: '#2a2a33',
    noOutline: 'E',
    palette: { W: '#eeeadc', g: '#b9b4a2', E: '#2a2a33' },
    rows: [
      '.WW..W.W.W...W',
      'WWWW.W.W.W..WW',
      'WEWWWWWWWWWWWg',
      'WWWg.g.g.g..gg',
      '.gg..g.g.g...g',
    ],
  },
  // Bad: a smelly old sock with holes and green stink lines.
  catch_sock: {
    outline: '#2a261c',
    noOutline: 'GH',
    palette: { S: '#c9c2a3', s: '#9d9678', B: '#4a78c0', H: '#1a1612', G: '#9be05a' },
    rows: [
      'SSSS....G..G.',
      'BBBB...G..G..',
      'SSSS....G..G.',
      'BBBB...G..G..',
      'SSSS.........',
      'SHSS.........',
      'SSSS.........',
      'SSSsS........',
      'SSSSSSSS.....',
      'SSSSSHSSS....',
      'SsSSSSSSS....',
      '.sssssss.....',
    ],
  },
  // Diana's paper kibbeling tray (red and white checked paper boat).
  catch_tray: {
    outline: '#5b3a2a',
    palette: { W: '#fbf7ee', R: '#d83a3a' },
    rows: [
      'WWWWWWWWWWWWWWWWWWWW',
      '.RWRWRWRWRWRWRWRWRW.',
      '..WRWRWRWRWRWRWRWR..',
    ],
  },
  // Snowy's chef hat.
  catch_chef_hat: {
    outline: '#2a2a33',
    palette: { W: '#ffffff', w: '#d6d8e2' },
    rows: [
      '.WW.WW.',
      'WWWWWWw',
      'WWWWWWw',
      '.WWWWw.',
      '.wwwww.',
    ],
  },
};

// What each falling item is. `good` items are wanted; the rest are the bad stuff.
export const CATCH_ITEMS = {
  fish: { texture: 'catch_fish', good: true },
  sauce: { texture: 'catch_sauce', good: true },
  kibbel: { texture: 'catch_kibbel', good: false },
  bone: { texture: 'catch_bone', good: false },
  sock: { texture: 'catch_sock', good: false },
};
export const BAD_KINDS = ['kibbel', 'bone', 'sock'];

// Adds the 1-pixel outline: rows grow by one pixel on every side.
function withOutline(rows, noOutline = '') {
  const w = rows[0].length + 2;
  const h = rows.length + 2;
  const grid = [];
  for (let y = 0; y < h; y++) grid.push(new Array(w).fill('.'));
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) grid[y + 1][x + 1] = row[x];
  });
  const solid = (x, y) => x >= 0 && y >= 0 && x < w && y < h && grid[y][x] !== '.' && grid[y][x] !== '#' && !noOutline.includes(grid[y][x]);
  const out = grid.map((r) => r.slice());
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      if (grid[y][x] !== '.') continue;
      if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) out[y][x] = '#';
    }
  }
  return out.map((r) => r.join(''));
}

function makeTexture(scene, key, art) {
  if (scene.textures.exists(key)) return;
  const rows = withOutline(art.rows, art.noOutline || '');
  const palette = { ...art.palette, '#': art.outline };
  const tex = scene.textures.createCanvas(key, rows[0].length, rows.length);
  const ctx = tex.context;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length; x++) {
      const color = palette[row[x]];
      if (!color) continue;
      ctx.fillStyle = color;
      ctx.fillRect(x, y, 1, 1);
    }
  });
  tex.refresh();
}

export function makeCatchTextures(scene) {
  for (const [key, art] of Object.entries(ITEM_ART)) makeTexture(scene, key, art);
}
