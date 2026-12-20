// Scene 2 traffic, drawn in code as small pixel art (same chunky placeholder style as sprites.js):
// cyclists in four colour variants, a bakfiets (cargo bike) with a Christmas tree in the box,
// cars with snow on the roof, and scooters. Everything is drawn facing RIGHT; flip for left.
//
// Every vehicle texture has frames f0 and f1 (wheels / pedalling), animation `<texture>_ride`.
// Origin is at the bottom centre (where the wheels touch the street), like the characters.
//
// The art below is designed on a small grid and stored at SCALE x (with the Scale2x / EPX
// smoothing, so diagonals stay clean), so a cyclist is about as tall as Diana (56 px).

const K = '#2b1d2a'; // outline
const TYRE = '#1f1d24';
const HUB = '#9aa0a8';
const SPOKE = '#c9ced8';

// ---------------------------------------------------------------- a tiny pixel canvas

class Px {
  constructor(w, h) {
    this.w = w;
    this.h = h;
    this.p = new Array(w * h).fill(null);
  }
  set(x, y, c) {
    x = Math.round(x);
    y = Math.round(y);
    if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.p[y * this.w + x] = c;
  }
  get(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
    return this.p[y * this.w + x];
  }
  rect(x, y, w, h, c) {
    for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.set(x + i, y + j, c);
  }
  // spans: { row: [x0, x1], ... } filled with one colour
  spans(spans, c) {
    for (const [row, [x0, x1]] of Object.entries(spans)) this.rect(x0, Number(row), x1 - x0 + 1, 1, c);
  }
  line(x0, y0, x1, y1, c, thick = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / n);
      const y = Math.round(y0 + ((y1 - y0) * i) / n);
      this.rect(x, y, thick, thick, c);
    }
  }
  // Draws text rows (one letter per pixel, '.' = transparent) with a palette.
  rows(x, y, rows, pal) {
    rows.forEach((r, j) => {
      for (let i = 0; i < r.length; i++) if (pal[r[i]]) this.set(x + i, y + j, pal[r[i]]);
    });
  }
  // Returns a copy with a 1 px outline around every filled pixel (4 neighbours).
  outlined(color = K) {
    const out = new Px(this.w, this.h);
    out.p = [...this.p];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.get(x, y)) continue;
        if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1)) out.set(x, y, color);
      }
    }
    return out;
  }
  // Draws another layer on top of this one.
  over(top) {
    for (let i = 0; i < this.p.length; i++) if (top.p[i]) this.p[i] = top.p[i];
    return this;
  }
}

// ---------------------------------------------------------------- wheels

const WHEEL_9 = ['..TTTTT..', '.T.....T.', 'T.......T', 'T.......T', 'T...H...T', 'T.......T', 'T.......T', '.T.....T.', '..TTTTT..'];
const WHEEL_9_FULL = ['..TTTTT..', '.TTTTTTT.', 'TTTTTTTTT', 'TTTHHHTTT', 'TTTHSHTTT', 'TTTHHHTTT', 'TTTTTTTTT', '.TTTTTTT.', '..TTTTT..'];
const WHEEL_7 = ['..TTT..', '.TTTTT.', 'TTTHTTT', 'TTHSHTT', 'TTTHTTT', '.TTTTT.', '..TTT..'];
const WHEEL_PAL = { T: TYRE, H: HUB, S: SPOKE };

// Spoked bike wheel centred on (cx, cy); the two frames turn the spokes.
function bikeWheel(px, cx, cy, frame) {
  px.rows(cx - 4, cy - 4, WHEEL_9, WHEEL_PAL);
  if (frame === 0) {
    px.set(cx, cy - 2, SPOKE);
    px.set(cx, cy + 2, SPOKE);
  } else {
    px.set(cx - 2, cy, SPOKE);
    px.set(cx + 2, cy, SPOKE);
  }
}

// ---------------------------------------------------------------- cyclist (26 x 30)

export const CYCLIST_VARIANTS = [
  // yellow raincoat, green beanie, white bike
  { coat: '#f2c14e', coatDark: '#c99a2e', hat: '#3f8f4f', hatLight: '#5bbf73', scarf: '#d24a4a', frame: '#f4f4f4', pants: '#3e5f9a', hair: '#6e4330', skin: '#f5cfae' },
  // blue jacket, pink beanie, yellow bike
  { coat: '#4a90d9', coatDark: '#356aa6', hat: '#f29bb0', hatLight: '#ffc2d4', scarf: '#ffffff', frame: '#f2c14e', pants: '#2f2f3a', hair: '#e0c070', skin: '#f5cfae' },
  // green coat, red Christmas beanie, light blue bike
  { coat: '#5bbf73', coatDark: '#3f8f55', hat: '#d24a4a', hatLight: '#ffffff', scarf: '#f2c14e', frame: '#9ad0ff', pants: '#5a4a3a', hair: '#2a2026', skin: '#c68a5c' },
  // purple coat, yellow beanie, pink bike
  { coat: '#8a5bd0', coatDark: '#6a40a8', hat: '#f2c14e', hatLight: '#ffe08a', scarf: '#7fd18b', frame: '#ff9ccc', pants: '#3b3b4f', hair: '#c0602a', skin: '#f5cfae' },
];

// The rider on a bike, seat at (sx, sy). Returns an outlined layer.
function rider(w, h, v, frame, sx, sy) {
  const r = new Px(w, h);
  const leg = (hip, knee, foot, color) => {
    r.line(hip[0], hip[1], knee[0], knee[1], color, 2);
    r.line(knee[0], knee[1], foot[0], foot[1], color, 2);
    r.rect(foot[0], foot[1] + 1, 3, 1, K); // shoe
  };
  const o = (dx, dy) => [sx + dx, sy + dy];
  // legs: the far leg (darker) first, then the near leg; the two frames swap them (pedalling)
  const legA = [o(1, -1), o(5, 1), o(4, 7)];
  const legB = [o(1, -1), o(4, 3), o(2, 8)];
  const [far, near] = frame === 0 ? [legB, legA] : [legA, legB];
  leg(...far, v.pants);
  leg(...near, v.pants);
  // torso, leaning forward
  r.spans({ [sy - 8]: [sx + 3, sx + 5], [sy - 7]: [sx + 2, sx + 6], [sy - 6]: [sx + 2, sx + 6], [sy - 5]: [sx + 1, sx + 6], [sy - 4]: [sx + 1, sx + 5], [sy - 3]: [sx, sx + 5], [sy - 2]: [sx, sx + 4], [sy - 1]: [sx, sx + 3] }, v.coat);
  r.spans({ [sy - 3]: [sx, sx + 1], [sy - 2]: [sx, sx + 1], [sy - 1]: [sx, sx + 1] }, v.coatDark);
  // arm to the handlebar
  r.line(sx + 5, sy - 6, sx + 9, sy - 2, v.coatDark, 2);
  r.set(sx + 10, sy - 1, v.skin);
  // scarf, with the end blowing back
  r.rect(sx + 3, sy - 9, 4, 1, v.scarf);
  r.set(sx + 2, sy - 8, v.scarf);
  r.set(sx + 1, sy - 7, v.scarf);
  // head: hair at the back, face looking forward
  r.spans({ [sy - 14]: [sx + 3, sx + 8], [sy - 13]: [sx + 3, sx + 8], [sy - 12]: [sx + 3, sx + 8], [sy - 11]: [sx + 4, sx + 8], [sy - 10]: [sx + 5, sx + 7] }, v.skin);
  r.set(sx + 9, sy - 12, v.skin); // nose
  r.rect(sx + 3, sy - 14, 2, 3, v.hair);
  r.set(sx + 7, sy - 13, K); // eye
  // beanie with a bobble
  r.spans({ [sy - 17]: [sx + 4, sx + 7], [sy - 16]: [sx + 3, sx + 8] }, v.hat);
  r.rect(sx + 3, sy - 15, 6, 1, v.hatLight);
  r.rect(sx + 5, sy - 18, 2, 1, v.hatLight);
  return r.outlined();
}

function cyclistFrame(v, frame) {
  const W = 26;
  const H = 30;
  const px = new Px(W, H);
  const F = v.frame;
  bikeWheel(px, 5, 25, frame);
  bikeWheel(px, 20, 25, frame);
  // frame tubes
  px.line(5, 25, 11, 25, F); // chain stay
  px.line(5, 25, 9, 19, F); // seat stay
  px.line(11, 25, 9, 18, F); // seat tube
  px.line(9, 19, 17, 19, F); // top tube
  px.line(11, 25, 17, 20, F); // down tube
  px.line(17, 19, 20, 25, F); // fork
  px.line(17, 19, 18, 16, F); // stem
  px.rect(18, 16, 2, 1, '#4a4a55'); // handlebar
  px.set(17, 16, '#f2c14e'); // the bell!
  px.rect(1, 21, 6, 1, F); // rear mudguard
  px.rect(8, 17, 3, 1, K); // saddle
  // pedals
  if (frame === 0) {
    px.set(14, 27, '#4a4a55');
    px.set(8, 23, '#4a4a55');
  } else {
    px.set(11, 28, '#4a4a55');
    px.set(11, 22, '#4a4a55');
  }
  return px.over(rider(W, H, v, frame, 8, 17));
}

// ---------------------------------------------------------------- bakfiets (38 x 30)

function bakfietsFrame(v, frame) {
  const W = 38;
  const H = 30;
  const px = new Px(W, H);
  const F = v.frame;
  // the cargo box in front, with a small Christmas tree in it
  const box = new Px(W, H);
  box.rows(21, 6, ['....g....', '...ggg...', '...gYg...', '..ggggg..', '..gRgYg..', '.ggggggg.', '.gYgggRg.', '....t....'], {
    g: '#2e7d3c', Y: '#f2c14e', R: '#ff2d55', t: '#6e4330',
  });
  box.rect(19, 14, 14, 8, '#8a5a32');
  box.rect(19, 14, 14, 1, '#b07a48');
  box.rect(19, 17, 14, 1, '#6e4330');
  box.rect(19, 20, 14, 1, '#6e4330');
  px.over(box.outlined());
  bikeWheel(px, 5, 25, frame);
  px.rows(23, 23, WHEEL_7, WHEEL_PAL); // small front wheel under the box
  px.rows(30, 23, WHEEL_7, WHEEL_PAL);
  px.line(5, 25, 11, 25, F);
  px.line(5, 25, 9, 19, F);
  px.line(11, 25, 9, 18, F);
  px.line(9, 19, 17, 19, F);
  px.line(11, 25, 19, 23, F);
  px.line(17, 19, 18, 16, F);
  px.rect(18, 16, 2, 1, '#4a4a55');
  px.set(17, 16, '#f2c14e');
  px.rect(8, 17, 3, 1, K);
  px.set(frame === 0 ? 14 : 11, frame === 0 ? 27 : 28, '#4a4a55');
  return px.over(rider(W, H, v, frame, 8, 17));
}

// ---------------------------------------------------------------- car (46 x 28)

export const CAR_VARIANTS = [
  { body: '#4a7fd0', dark: '#355e9e' },
  { body: '#f2c14e', dark: '#c99a2e' },
  { body: '#3f8f4f', dark: '#2e6b3b' },
  { body: '#e8e8e8', dark: '#b8bcc6' },
];

function carFrame(v, frame) {
  const W = 46;
  const H = 28;
  const body = new Px(W, H);
  // cabin
  body.spans({ 4: [14, 30], 5: [13, 31], 6: [12, 32], 7: [11, 33], 8: [10, 34], 9: [10, 34], 10: [10, 35], 11: [10, 36] }, v.body);
  // windows
  const glass = '#a8d8f0';
  body.spans({ 6: [14, 21], 7: [13, 21], 8: [12, 21], 9: [12, 21] }, glass);
  body.spans({ 6: [23, 30], 7: [23, 31], 8: [23, 32], 9: [23, 33] }, glass);
  body.set(14, 7, '#e8f6ff');
  body.set(24, 7, '#e8f6ff');
  // lower body
  body.spans({ 12: [4, 41], 13: [2, 43], 14: [1, 44], 15: [1, 44], 16: [1, 44], 17: [1, 44], 18: [1, 44], 19: [1, 44], 20: [1, 44], 21: [2, 43], 22: [3, 42] }, v.body);
  body.spans({ 19: [1, 44], 20: [1, 44], 21: [2, 43], 22: [3, 42] }, v.dark);
  body.rect(22, 12, 1, 7, v.dark); // door line
  body.rect(25, 14, 2, 1, '#f4f4f4'); // door handle
  body.rect(43, 14, 2, 2, '#ffe08a'); // headlight
  body.rect(1, 14, 2, 2, '#ff2d55'); // tail light
  body.rect(1, 20, 3, 1, '#9aa0a8'); // bumpers
  body.rect(42, 20, 3, 1, '#9aa0a8');
  // snow on the roof
  body.spans({ 2: [17, 26], 3: [14, 30] }, '#ffffff');
  body.set(29, 2, '#ffffff');
  const px = body.outlined();
  px.rows(6, 19, WHEEL_9_FULL, WHEEL_PAL);
  px.rows(31, 19, WHEEL_9_FULL, WHEEL_PAL);
  // the hubcap mark turns between the two frames
  const m = frame === 0 ? [0, -1] : [1, 0];
  px.set(10 + m[0], 23 + m[1], SPOKE);
  px.set(35 + m[0], 23 + m[1], SPOKE);
  return px;
}

// ---------------------------------------------------------------- scooter (28 x 28)

export const SCOOTER_VARIANTS = [
  { body: '#7fd1c0', dark: '#4fa08f', helmet: '#f4f4f4', coat: '#3e5f9a', box: null },
  { body: '#f08a3a', dark: '#c0652a', helmet: '#2f2f3a', coat: '#d24a4a', box: '#f2c14e' }, // delivery scooter
];

function scooterFrame(v, frame) {
  const W = 28;
  const H = 28;
  const b = new Px(W, H);
  // body: rear bulge, floor, front shield, mudguard
  b.spans({ 15: [5, 10], 16: [3, 11], 17: [2, 11], 18: [2, 11], 19: [2, 12], 20: [2, 18], 21: [3, 18], 22: [4, 17] }, v.body);
  b.spans({ 20: [2, 11], 21: [3, 11], 22: [4, 10] }, v.dark);
  b.spans({ 10: [18, 19], 11: [17, 20], 12: [17, 20], 13: [17, 20], 14: [17, 20], 15: [17, 20], 16: [17, 20], 17: [17, 20], 18: [17, 21], 19: [17, 22], 20: [17, 23], 21: [19, 23] }, v.body);
  b.set(21, 13, '#ffe08a'); // headlight
  b.line(19, 10, 19, 7, '#4a4a55'); // steering column
  b.rect(17, 7, 4, 1, '#4a4a55'); // handlebar
  b.rect(3, 14, 8, 1, K); // seat
  b.set(1, 18, '#ff2d55'); // rear light
  if (v.box) {
    b.rect(0, 8, 5, 6, v.box);
    b.rect(0, 10, 5, 1, '#c99a2e');
  }
  // rider: legs, torso, arm, helmet with visor
  b.line(7, 13, 13, 13, v.coat === '#d24a4a' ? '#2f2f3a' : '#2f2f3a', 2); // thigh
  b.line(13, 14, 14, 18, '#2f2f3a', 2); // shin
  b.rect(13, 19, 4, 1, K); // shoe
  b.spans({ 6: [6, 10], 7: [5, 10], 8: [5, 11], 9: [5, 11], 10: [5, 11], 11: [5, 10], 12: [5, 10], 13: [5, 9] }, v.coat);
  b.line(10, 8, 16, 8, v.coat, 2); // arm
  b.set(17, 8, '#f5cfae'); // hand
  b.spans({ 0: [6, 10], 1: [5, 11], 2: [5, 12], 3: [5, 12], 4: [5, 12], 5: [6, 11] }, v.helmet);
  b.rect(10, 2, 3, 2, '#2a3550'); // visor
  b.rect(10, 4, 2, 1, '#f5cfae'); // chin
  const px = b.outlined();
  px.rows(3, 21, WHEEL_7, WHEEL_PAL);
  px.rows(18, 21, WHEEL_7, WHEEL_PAL);
  // a puff of exhaust that comes and goes
  if (frame === 1) px.set(0, 23, '#c9ced8');
  return px;
}

// ---------------------------------------------------------------- textures

const SCALE = 2;

// hw: half the width of the solid part, in screen pixels (for collisions).
export const VEHICLES = {
  bike: { textures: CYCLIST_VARIANTS.map((_, i) => `veh_bike_${i}`), hw: 11 * SCALE, frameRate: 8 },
  bakfiets: { textures: ['veh_bakfiets'], hw: 17 * SCALE, frameRate: 7 },
  car: { textures: CAR_VARIANTS.map((_, i) => `veh_car_${i}`), hw: 21 * SCALE, frameRate: 6 },
  scooter: { textures: SCOOTER_VARIANTS.map((_, i) => `veh_scooter_${i}`), hw: 11 * SCALE, frameRate: 5 },
};

// Scale2x (EPX): doubles the art, rounding off staircase corners instead of making 2x2 blocks.
function scale2x(src) {
  const out = new Px(src.w * 2, src.h * 2);
  for (let y = 0; y < src.h; y++) {
    for (let x = 0; x < src.w; x++) {
      const P = src.get(x, y);
      const A = src.get(x, y - 1);
      const B = src.get(x + 1, y);
      const C = src.get(x - 1, y);
      const D = src.get(x, y + 1);
      let e0 = P, e1 = P, e2 = P, e3 = P;
      if (C === A && C !== D && A !== B) e0 = A;
      if (A === B && A !== C && B !== D) e1 = B;
      if (D === C && D !== B && C !== A) e2 = C;
      if (B === D && B !== A && D !== C) e3 = D;
      out.set(2 * x, 2 * y, e0);
      out.set(2 * x + 1, 2 * y, e1);
      out.set(2 * x, 2 * y + 1, e2);
      out.set(2 * x + 1, 2 * y + 1, e3);
    }
  }
  return out;
}

function makeTexture(scene, key, small) {
  if (scene.textures.exists(key)) return;
  const frames = SCALE === 2 ? small.map(scale2x) : small;
  const { w, h } = frames[0];
  const tex = scene.textures.createCanvas(key, w * frames.length, h);
  const ctx = tex.context;
  frames.forEach((px, i) => {
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const c = px.get(x, y);
        if (!c) continue;
        ctx.fillStyle = c;
        ctx.fillRect(i * w + x, y, 1, 1);
      }
    }
    tex.add(`f${i}`, 0, i * w, 0, w, h);
  });
  tex.refresh();
}

// Creates every vehicle texture and its `<key>_ride` animation (once per game).
export function ensureVehicleTextures(scene) {
  const both = (fn, v) => [fn(v, 0), fn(v, 1)];
  CYCLIST_VARIANTS.forEach((v, i) => makeTexture(scene, `veh_bike_${i}`, both(cyclistFrame, v)));
  makeTexture(scene, 'veh_bakfiets', both(bakfietsFrame, CYCLIST_VARIANTS[2]));
  CAR_VARIANTS.forEach((v, i) => makeTexture(scene, `veh_car_${i}`, both(carFrame, v)));
  SCOOTER_VARIANTS.forEach((v, i) => makeTexture(scene, `veh_scooter_${i}`, both(scooterFrame, v)));
  for (const kind of Object.values(VEHICLES)) {
    for (const key of kind.textures) {
      if (scene.anims.exists(`${key}_ride`)) continue;
      scene.anims.create({
        key: `${key}_ride`,
        frames: [{ key, frame: 'f0' }, { key, frame: 'f1' }],
        frameRate: kind.frameRate,
        repeat: -1,
      });
    }
  }
}
