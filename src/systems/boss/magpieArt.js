// Pixel art for the Magpie boss and everything it throws, drawn in code (no image files).
//
// makeMagpieTextures(scene) creates (once; safe to call again):
//   'magpie_big'  frames (MAGPIE_FRAME_W x MAGPIE_FRAME_H each, drawn facing RIGHT, flip for left).
//                 The anchor point (feet when standing, claws when flying) is at MAGPIE_ANCHOR of
//                 every frame: use sprite.setOrigin(0.5, MAGPIE_ORIGIN_Y).
//                 stand_0, stand_1 (cawing, beak open), hop_0 (crouch), hop_1 (in the air),
//                 fly_0 / fly_1 (wings up / down), fly_2 (wings up, cawing),
//                 carry_0 / carry_1 / carry_2 (same, with Stefan dangling from the claws),
//                 dive_0 (wings tucked), crash_0 (on its back, dazed).
//                 Every frame also exists with '_c' appended: covered in bitterballen.
//                 Size: ~100 px tall standing, ~160 px long / ~150 px from wing tip to claws flying.
//   'mb_coin', 'mb_key', 'mb_ring', 'mb_spoon'   stolen junk
//   'mb_egg', 'mb_splat', 'mb_feather', 'mb_shadow', 'mb_poof', 'mb_sparkle', 'mb_star'
//   'stefan_taped_mb'  Stefan's down_0 frame with tape on his mouth (falls out in crash())
//
// The bird is described with simple shapes (ellipses, polygons, lines) on a 112 x 140 design
// grid, rasterized at SCALE straight into pixels (so it stays crisp pixel art at its real size),
// then a 1-pixel dark outline is added around the whole silhouette.

const SCALE = 1.5;
export const MAGPIE_FRAME_W = Math.round(112 * SCALE); // 168
export const MAGPIE_FRAME_H = 194; // room below the claws for Stefan (~56 px) in the carry frames
export const MAGPIE_ANCHOR = { x: Math.round(56 * SCALE), y: Math.round(84 * SCALE) }; // (84, 126)
export const MAGPIE_ORIGIN_Y = MAGPIE_ANCHOR.y / MAGPIE_FRAME_H;

// Body box of each pose relative to the anchor (facing right), for hurtbox() / aimPoint().
const box = (x, y, w, h) => ({ x: Math.round(x * SCALE), y: Math.round(y * SCALE), w: Math.round(w * SCALE), h: Math.round(h * SCALE) });
export const MAGPIE_BODY = {
  stand: box(-18, -64, 42, 56),
  hop: box(-18, -64, 42, 56),
  fly: box(-24, -32, 52, 26),
  dive: box(-26, -26, 58, 20),
  crash: box(-24, -22, 50, 22),
};

const C = {
  K: '#08080d', // outline
  B: '#17171f', // black plumage
  D: '#34344a', // black highlight
  W: '#f4f4f0', // white plumage
  w: '#c4c8d4', // white in shade
  U: '#2f63b8', // blue wing sheen
  u: '#1f3f80',
  G: '#2c9488', // green tail sheen
  N: '#272732', // beak
  n: '#55556a',
  L: '#2b2b36', // legs
  R: '#b8364e', // mouth inside
  P: '#f07a96', // tongue
  E: '#ffffff', // eye white
  r: '#e05050', // red vein
};
const BODY_COLORS = new Set([C.B, C.D, C.W, C.w, C.U, C.u, C.G]);

// ------------------------------------------------------------------ pixel grid painter

class Grid {
  // s: design units -> pixels for every drawing call (put() works in raw pixels).
  constructor(w, h, s = 1) {
    this.w = w;
    this.h = h;
    this.s = s;
    this.c = new Array(w * h).fill(null);
  }
  get(x, y) {
    return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.c[y * this.w + x] : null;
  }
  put(x, y, col, mask = false) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    if (mask && this.c[y * this.w + x] === null) return;
    this.c[y * this.w + x] = col;
  }
  // one design pixel (a small block at SCALE)
  set(x, y, col, mask = false) {
    const n = Math.max(1, Math.round(this.s));
    const px = Math.round(x * this.s);
    const py = Math.round(y * this.s);
    for (let a = 0; a < n; a++) for (let b = 0; b < n; b++) this.put(px + a, py + b, col, mask);
  }
  ellipse(cx, cy, rx, ry, col, mask = false) {
    const s = this.s;
    [cx, cy, rx, ry] = [cx * s, cy * s, rx * s, ry * s];
    for (let y = Math.floor(cy - ry) - 1; y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx) - 1; x <= Math.ceil(cx + rx); x++) {
        const dx = (x + 0.5 - cx) / rx;
        const dy = (y + 0.5 - cy) / ry;
        if (dx * dx + dy * dy <= 1) this.put(x, y, col, mask);
      }
    }
  }
  // Fills a polygon; with `edge`, its border pixels get that colour (an inner outline).
  poly(pts, col, { mask = false, edge = null } = {}) {
    pts = pts.map(([x, y]) => [x * this.s, y * this.s]);
    const xs = pts.map((p) => p[0]);
    const ys = pts.map((p) => p[1]);
    const inPoly = (px, py) => {
      let c = false;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i];
        const [xj, yj] = pts[j];
        if (yi > py !== yj > py && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) c = !c;
      }
      return c;
    };
    const hit = (x, y) => inPoly(x + 0.5, y + 0.5);
    for (let y = Math.floor(Math.min(...ys)); y <= Math.ceil(Math.max(...ys)); y++) {
      for (let x = Math.floor(Math.min(...xs)); x <= Math.ceil(Math.max(...xs)); x++) {
        if (!hit(x, y)) continue;
        const border = edge && (!hit(x - 1, y) || !hit(x + 1, y) || !hit(x, y - 1) || !hit(x, y + 1));
        this.put(x, y, border ? edge : col, mask);
      }
    }
  }
  line(x0, y0, x1, y1, col, width = 1, mask = false) {
    const s = this.s;
    [x0, y0, x1, y1] = [x0 * s, y0 * s, x1 * s, y1 * s];
    const wpx = Math.max(1, Math.round(width * s));
    const steps = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    for (let i = 0; i <= steps; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / steps);
      const y = Math.round(y0 + ((y1 - y0) * i) / steps);
      for (let a = 0; a < wpx; a++) for (let b = 0; b < wpx; b++) this.put(x + a, y + b, col, mask);
    }
  }
  rows(rows, palette, ox = 0, oy = 0) {
    rows.forEach((row, y) => {
      for (let x = 0; x < row.length; x++) if (palette[row[x]]) this.put(ox + x, oy + y, palette[row[x]]);
    });
  }
  outline(col) {
    const out = this.c.slice();
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.c[y * this.w + x] !== null) continue;
        const solid = (a, b) => this.get(a, b) !== null;
        if (solid(x - 1, y) || solid(x + 1, y) || solid(x, y - 1) || solid(x, y + 1)) out[y * this.w + x] = col;
      }
    }
    this.c = out;
  }
  toCanvas() {
    const cv = document.createElement('canvas');
    cv.width = this.w;
    cv.height = this.h;
    const ctx = cv.getContext('2d');
    const img = ctx.createImageData(this.w, this.h);
    for (let i = 0; i < this.c.length; i++) {
      const col = this.c[i];
      if (!col) continue;
      const v = parseInt(col.slice(1), 16);
      img.data[i * 4] = (v >> 16) & 255;
      img.data[i * 4 + 1] = (v >> 8) & 255;
      img.data[i * 4 + 2] = v & 255;
      img.data[i * 4 + 3] = 255;
    }
    ctx.putImageData(img, 0, 0);
    return cv;
  }
}

const lerp = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

// A spread wing from `base` (on the body) to `tip`: broad arm, tapering hand, notched primaries
// on the trailing edge. The leading edge faces the head (+x). Black with blue sheen on the inner
// part and the magpie's white primaries towards the tip.
const LEAD = [[0, 0.5], [0.3, 0.68], [0.6, 0.52], [0.85, 0.26], [1, 0]];
const TRAIL = [[0, 0.5], [0.25, 0.56], [0.5, 0.62], [0.58, 0.44], [0.64, 0.58], [0.72, 0.4], [0.78, 0.5], [0.86, 0.3], [0.91, 0.36], [1, 0]];
function profile(pts, t) {
  for (let i = 1; i < pts.length; i++) {
    if (t <= pts[i][0]) {
      const [t0, v0] = pts[i - 1];
      const [t1, v1] = pts[i];
      return v0 + ((v1 - v0) * (t - t0)) / (t1 - t0 || 1);
    }
  }
  return pts[pts.length - 1][1];
}
function wing(g, base, tip, width, far = false) {
  const L = Math.hypot(tip[0] - base[0], tip[1] - base[1]);
  const u = [(tip[0] - base[0]) / L, (tip[1] - base[1]) / L];
  let n = [-u[1], u[0]];
  if (n[0] < 0 || (n[0] === 0 && n[1] > 0)) n = [-n[0], -n[1]];
  const at = (t, off) => [base[0] + u[0] * L * t + n[0] * off * width, base[1] + u[1] * L * t + n[1] * off * width];
  // outline polygon (exact trailing notches), and bands sampled between t0 and t1
  const shape = [...LEAD.map(([t, v]) => at(t, v)), ...TRAIL.slice().reverse().map(([t, v]) => at(t, -v))];
  const band = (t0, t1) => {
    const ts = [];
    for (let t = t0; t < t1; t += 0.02) ts.push(t);
    ts.push(t1);
    return [...ts.map((t) => at(t, profile(LEAD, t) - 0.04)), ...ts.reverse().map((t) => at(t, -profile(TRAIL, t) + 0.04))];
  };
  g.poly(shape, C.B, { edge: C.K });
  g.poly(band(0.12, 0.5), far ? C.u : C.U, { mask: true });
  g.poly(band(0.56, 0.97), far ? C.w : C.W, { mask: true });
  // a black leading edge over the colours, and feather lines
  for (let t = 0.1; t < 0.95; t += 0.02) {
    const p = at(t, profile(LEAD, t) - 0.12);
    g.set(p[0], p[1], C.B, true);
  }
  for (const t of [0.22, 0.32, 0.42]) g.line(...at(t, 0.1), ...at(t - 0.04, -profile(TRAIL, t) + 0.05), C.u, 0.7, true);
  for (const t of [0.66, 0.76, 0.86]) g.line(...at(t, 0), ...at(t - 0.03, -profile(TRAIL, t) + 0.05), far ? C.D : C.w, 0.7, true);
}

function eye(g, cx, cy, { look = 1, dazed = false } = {}) {
  g.ellipse(cx, cy, 4.6, 5, C.E);
  if (dazed) {
    g.line(cx - 2, cy - 2, cx + 2, cy + 2, C.K, 0.7);
    g.line(cx - 2, cy + 2, cx + 2, cy - 2, C.K, 0.7);
    return;
  }
  const px = cx + look;
  const py = cy - 1;
  g.ellipse(px + 0.5, py + 1, 1.8, 2.2, C.K);
  g.set(px + 0.7, py, C.E); // glint
  g.set(cx - 3, cy + 1, C.r); // bloodshot
  g.set(cx - 2, cy + 2.5, C.r);
  // angry brow cutting into the top of the eye
  g.line(cx - 5, cy - 5.5, cx + 4, cy - 2, C.K, 1);
}

function beak(g, x, y, open, len = 18) {
  if (open) {
    g.poly([[x, y - 1], [x + len - 4, y + 3], [x, y + 8]], C.R);
    g.line(x + 1, y + 5, x + 6, y + 6, C.P, 2);
    g.poly([[x - 1, y - 4], [x + len + 1, y - 4], [x + 1, y + 2]], C.N, { edge: C.K });
    g.line(x + 1, y - 3, x + len - 3, y - 3, C.n, 0.7);
    g.poly([[x - 1, y + 7], [x + len - 3, y + 13], [x, y + 10]], C.N, { edge: C.K });
  } else {
    g.poly([[x - 1, y - 2], [x + len, y + 2], [x - 1, y + 5]], C.N, { edge: C.K });
    g.line(x + 1, y - 1, x + len - 6, y + 1, C.n, 0.7);
    g.line(x, y + 2, x + len - 5, y + 2.5, C.K, 0.7);
  }
}

function tail(g, pts, sheen) {
  g.poly(pts, C.B, { edge: C.K });
  g.line(sheen[0][0], sheen[0][1], sheen[1][0], sheen[1][1], C.G, 2, true);
  g.line(sheen[1][0], sheen[1][1], sheen[2][0], sheen[2][1], C.U, 2, true);
}

// ------------------------------------------------------------------ poses (design units)

function drawStand(g, { open = false, crouch = false, air = false } = {}) {
  const d = crouch ? 4 : air ? -2 : 0;
  tail(g, [[44, 50 + d], [54, 60 + d], [14, 82 + d * 0.5], [4, 80 + d * 0.5], [6, 74 + d * 0.5]], [[48, 56 + d], [22, 74], [7, 78]]);
  if (air) {
    g.line(50, 66, 46, 76, C.L, 2);
    g.line(58, 66, 55, 77, C.L, 2);
    g.line(43, 77, 48, 77, C.L, 1);
    g.line(52, 78, 57, 78, C.L, 1);
  } else {
    g.line(49, 66 + d, 49, 82, C.L, 2);
    g.line(58, 66 + d, 59, 82, C.L, 2);
    g.line(45, 83, 52, 83, C.L, 1);
    g.line(56, 83, 64, 83, C.L, 1);
  }
  g.ellipse(54, 52 + d, 16, 18, C.B);
  g.ellipse(60, 60 + d, 10, 10, C.W, true);
  g.ellipse(56, 67 + d, 9, 4, C.w, true);
  g.ellipse(62, 38 + d, 10, 8, C.B);
  g.ellipse(68, 30 + d, 12, 12, C.B);
  g.ellipse(63, 23 + d, 5, 3, C.D, true);
  eye(g, 72, 25 + d, { look: 2 });
  beak(g, 78, 31 + d, open);
  const wy = d + (air ? -2 : 0);
  g.poly([[36, 42 + wy], [58, 39 + wy], [64, 50 + wy], [56, 66 + wy], [40, 64 + wy], [33, 54 + wy]], C.B, { edge: C.K });
  g.poly([[38, 43 + wy], [57, 40 + wy], [59, 46 + wy], [40, 49 + wy]], C.W, { mask: true });
  g.poly([[38, 55 + wy], [58, 53 + wy], [55, 64 + wy], [41, 63 + wy]], C.U, { mask: true });
  for (const x of [43, 48, 53]) g.line(x, 55 + wy, x - 1, 63 + wy, C.u, 0.7, true);
}

function drawFly(g, { up = true, open = false, carry = false } = {}) {
  if (up) wing(g, [54, 62], [36, 8], 17, true);
  else wing(g, [54, 70], [38, 100], 15, true);
  tail(g, [[40, 61], [40, 71], [14, 73], [2, 71], [2, 63], [14, 61]], [[38, 66], [16, 67], [3, 67]]);
  if (carry) {
    g.line(52, 74, 52, 83, C.L, 2);
    g.line(60, 74, 61, 83, C.L, 2);
    g.line(48, 84, 54, 84, C.L, 1);
    g.line(58, 84, 64, 84, C.L, 1);
    g.set(48, 85, C.L);
    g.set(64, 85, C.L);
  } else {
    g.line(50, 74, 44, 79, C.L, 2);
    g.line(41, 80, 45, 80, C.L, 1);
  }
  g.ellipse(56, 66, 22, 11, C.B);
  g.ellipse(54, 72, 15, 6, C.W, true);
  g.poly([[42, 57], [62, 55], [64, 60], [44, 62]], C.W, { mask: true });
  g.ellipse(79, 60, 11, 10, C.B);
  g.ellipse(76, 54, 5, 3, C.D, true);
  eye(g, 83, 57, { look: 2 });
  beak(g, 88, 61, open);
  if (up) wing(g, [60, 63], [50, 3], 22);
  else wing(g, [60, 69], [54, 106], 20);
}

function drawDive(g) {
  tail(g, [[36, 64], [36, 71], [12, 70], [0, 68], [0, 65], [12, 64]], [[34, 67], [14, 67], [1, 66]]);
  g.ellipse(58, 68, 26, 9, C.B);
  g.ellipse(58, 73, 18, 4, C.W, true);
  g.ellipse(84, 66, 10, 9, C.B);
  g.ellipse(81, 61, 5, 2, C.D, true);
  eye(g, 87, 64, { look: 2 });
  beak(g, 92, 67, false, 18);
  g.poly([[34, 62], [70, 58], [76, 64], [62, 70], [30, 68]], C.B, { edge: C.K });
  g.poly([[44, 60], [70, 58], [72, 62], [46, 64]], C.W, { mask: true });
  g.poly([[32, 64], [50, 64], [48, 68], [32, 68]], C.U, { mask: true });
  g.line(50, 77, 44, 79, C.L, 2);
}

function drawCrash(g) {
  wing(g, [46, 72], [18, 54], 13, true);
  tail(g, [[36, 75], [36, 83], [16, 83], [2, 82], [4, 77], [16, 75]], [[34, 79], [16, 79], [4, 80]]);
  g.line(48, 66, 45, 50, C.L, 2);
  g.line(58, 66, 61, 48, C.L, 2);
  g.line(42, 49, 48, 49, C.L, 1);
  g.line(45, 46, 45, 49, C.L, 1);
  g.line(58, 47, 64, 47, C.L, 1);
  g.line(61, 44, 61, 47, C.L, 1);
  g.ellipse(54, 75, 21, 9, C.B);
  g.ellipse(54, 70, 15, 5, C.W, true);
  g.ellipse(80, 75, 11, 9, C.B);
  eye(g, 81, 72, { dazed: true });
  g.poly([[88, 70], [104, 64], [90, 75]], C.N, { edge: C.K });
  g.poly([[89, 77], [104, 80], [89, 81]], C.N, { edge: C.K });
  g.poly([[89, 74], [98, 75], [89, 78]], C.R);
  g.line(95, 77, 98, 83, C.P, 2);
}

// Golden-brown bitterballen stuck all over the bird (spots picked from its body pixels).
function coverWithBitterballen(g, seed) {
  let s = seed;
  const rnd = () => (s = (s * 1103515245 + 12345) & 0x7fffffff) / 0x7fffffff;
  const spots = [];
  const r = 3.4 * g.s;
  for (let tries = 0; tries < 900 && spots.length < 10; tries++) {
    const x = Math.floor(rnd() * g.w);
    const y = Math.floor(rnd() * g.h);
    if (!BODY_COLORS.has(g.get(x, y))) continue;
    let ok = true;
    for (const [dx, dy] of [[-r, 0], [r, 0], [0, -r], [0, r]]) if (g.get(Math.round(x + dx), Math.round(y + dy)) === null) ok = false;
    for (const p of spots) if (Math.hypot(p[0] - x, p[1] - y) < r * 2.8) ok = false;
    if (ok) spots.push([x, y]);
  }
  const s0 = g.s;
  for (const [x, y] of spots) {
    const [cx, cy] = [x / s0, y / s0];
    g.ellipse(cx, cy, 3.4, 3.2, '#5e3412');
    g.ellipse(cx, cy, 2.6, 2.4, '#c47a2c');
    g.ellipse(cx + 0.6, cy + 0.8, 1.4, 1, '#94561c', true);
    g.ellipse(cx - 0.9, cy - 0.9, 0.9, 0.8, '#f6c070');
  }
}

const POSES = {
  stand_0: (g) => drawStand(g),
  stand_1: (g) => drawStand(g, { open: true }),
  hop_0: (g) => drawStand(g, { crouch: true }),
  hop_1: (g) => drawStand(g, { air: true }),
  fly_0: (g) => drawFly(g, { up: true }),
  fly_1: (g) => drawFly(g, { up: false }),
  fly_2: (g) => drawFly(g, { up: true, open: true }),
  carry_0: (g) => drawFly(g, { up: true, carry: true }),
  carry_1: (g) => drawFly(g, { up: false, carry: true }),
  carry_2: (g) => drawFly(g, { up: true, carry: true, open: true }),
  dive_0: (g) => drawDive(g),
  crash_0: (g) => drawCrash(g),
};

// Stefan hanging from the claws (his own walking sprite, his hair in the claws) + tape on his mouth.
function drawStefan(scene, ctx, ox, oy, swing) {
  if (!scene.textures.exists('stefan')) return;
  const tex = scene.textures.get('stefan');
  const f = tex.has('down_0') ? tex.get('down_0') : tex.get();
  const w = f.cutWidth;
  const h = f.cutHeight;
  const dx = ox + MAGPIE_ANCHOR.x - Math.round(w / 2) + swing;
  const dy = oy + MAGPIE_ANCHOR.y - 4;
  ctx.drawImage(f.source.image, f.cutX, f.cutY, w, h, dx, dy, w, h);
  drawTape(ctx, f, dx, dy);
}

// Finds the mouth (lowest row of the face with skin colour) and puts a strip of tape over it.
function drawTape(ctx, f, dx, dy) {
  const w = f.cutWidth;
  const h = f.cutHeight;
  let face = null;
  try {
    const cv = document.createElement('canvas');
    cv.width = w;
    cv.height = h;
    const c2 = cv.getContext('2d');
    c2.drawImage(f.source.image, f.cutX, f.cutY, w, h, 0, 0, w, h);
    const d = c2.getImageData(0, 0, w, h).data;
    // skin: light, warm (r > g > b), looked for in the top half
    let top = -1;
    let bottom = -1;
    let x0 = w;
    let x1 = 0;
    for (let y = 0; y < h * 0.55; y++) {
      let n = 0;
      for (let x = 0; x < w; x++) {
        const i = (y * w + x) * 4;
        const [r, g, b, a] = [d[i], d[i + 1], d[i + 2], d[i + 3]];
        if (a > 200 && r > 200 && g > 160 && b > 120 && r > g && g > b && r - b > 50) {
          n++;
          x0 = Math.min(x0, x);
          x1 = Math.max(x1, x);
        }
      }
      if (n >= 3) {
        if (top < 0) top = y;
        bottom = y;
      }
    }
    if (top >= 0) face = { top, bottom, x0, x1 };
  } catch (e) {
    face = null;
  }
  const fh = face ? face.bottom - face.top + 1 : h * 0.25;
  const th = Math.max(2, Math.round(fh * 0.22));
  const ty = face ? dy + face.bottom - Math.round(fh * 0.3) - Math.floor(th / 2) : dy + Math.round(h * 0.3);
  const tw = face ? Math.max(4, Math.round((face.x1 - face.x0 + 1) * 0.6)) : Math.round(w * 0.35);
  const tx = face ? dx + Math.round((face.x0 + face.x1 + 1) / 2 - tw / 2) : dx + Math.round((w - tw) / 2);
  ctx.fillStyle = '#5a5a62';
  ctx.fillRect(tx - 1, ty - 1, tw + 2, th + 2);
  ctx.fillStyle = '#e2ded0';
  ctx.fillRect(tx, ty, tw, th);
  ctx.fillStyle = '#bdb8a8';
  ctx.fillRect(tx, ty + th - 1, tw, 1);
}

// 'stefan_taped_mb': Stefan's down_0 frame with the tape, for the crash cutscene (he falls out).
function makeTapedStefan(scene) {
  if (scene.textures.exists('stefan_taped_mb') || !scene.textures.exists('stefan')) return;
  const tex = scene.textures.get('stefan');
  const f = tex.has('down_0') ? tex.get('down_0') : tex.get();
  const t = scene.textures.createCanvas('stefan_taped_mb', f.cutWidth, f.cutHeight);
  t.context.drawImage(f.source.image, f.cutX, f.cutY, f.cutWidth, f.cutHeight, 0, 0, f.cutWidth, f.cutHeight);
  drawTape(t.context, f, 0, 0);
  t.refresh();
}

function makeBird(scene) {
  makeTapedStefan(scene);
  if (scene.textures.exists('magpie_big')) return;
  const all = [];
  for (const n of Object.keys(POSES)) all.push([n, false], [n + '_c', true]);
  const perRow = 8;
  const W = MAGPIE_FRAME_W;
  const H = MAGPIE_FRAME_H;
  const tex = scene.textures.createCanvas('magpie_big', W * perRow, H * Math.ceil(all.length / perRow));
  const ctx = tex.context;
  all.forEach(([name, covered], i) => {
    const base = covered ? name.slice(0, -2) : name;
    const ox = (i % perRow) * W;
    const oy = Math.floor(i / perRow) * H;
    const g = new Grid(W, H, SCALE);
    POSES[base](g);
    if (covered) coverWithBitterballen(g, 7 + base.length * 31 + base.charCodeAt(base.length - 1));
    g.outline(C.K);
    if (base.startsWith('carry')) drawStefan(scene, ctx, ox, oy, base === 'carry_1' ? 1 : 0);
    ctx.drawImage(g.toCanvas(), ox, oy);
    tex.add(name, 0, ox, oy, W, H);
  });
  tex.refresh();
}

// ------------------------------------------------------------------ hazards and effects

const SMALL = {
  mb_coin: {
    outline: '#3a2408',
    palette: { Y: '#ffd24a', L: '#fff7c8', O: '#c98a1a' },
    rows: ['..YYYYY..', '.YLLYYYO.', 'YLYYOOYYO', 'YLYOYYYYO', 'YYYOYYYYO', 'YYYYOOYYO', 'YYYYYYYYO', '.YYYYYYO.', '..OOOOO..'],
  },
  mb_key: {
    outline: '#2e1d06',
    palette: { Y: '#e8b33c', L: '#fff0a8', O: '#a87418' },
    rows: ['.YYY..........', 'YLLYY.........', 'YL.OYYYYYYYYYY', 'YY.OYYYOOOOOOO', 'YYOOO.....Y.Y.', '.OOO......O.O.'],
  },
  mb_ring: {
    outline: '#2e1d06',
    palette: { Y: '#ffd24a', O: '#c98a1a', D: '#9ff4ff', E: '#ffffff' },
    rows: ['...DEDD...', '...DDDD...', '..YYYYYY..', '.YO....OY.', 'YO......OY', 'Y........O', 'YY......OO', '.YO....OO.', '..OOOOOO..'],
  },
  mb_spoon: {
    outline: '#1c1e28',
    palette: { S: '#d8dde8', L: '#ffffff', s: '#8f98ab' },
    rows: ['.SSS.', 'SLSSs', 'SLSSs', 'SSSSs', '.Sss.', '..S..', '..S..', '..S..', '..S..', '..S..', '.SSs.', '.Sss.'],
  },
  mb_egg: {
    outline: '#22302a',
    palette: { E: '#cfe9dc', L: '#f2fff8', e: '#9fc4b2', s: '#7a5a3a' },
    rows: ['..EEE..', '.ELEEE.', 'ELEsEEE', 'ELEEEsE', 'EEsEEEE', 'EEEEsEe', 'EsEEEEe', '.EEEee.', '..eee..'],
  },
  // tip up; rotated to its flight direction in code
  mb_feather: {
    outline: '#0a0a10',
    palette: { B: '#1c1c28', U: '#3a72d0', W: '#f4f4f0', D: '#8a8aa0' },
    rows: ['..U..', '.UUU.', '.UBU.', 'BBDBB', 'BBDBB', 'BBDBB', 'WWDWW', '.WDW.', '.WDW.', '..D..', '..D..'],
  },
  mb_star: {
    outline: '#5a3a00',
    palette: { Y: '#ffe14a', L: '#fffbd0' },
    rows: ['...Y...', '..YLY..', 'YYYLYYY', '.YYYYY.', '..YYY..', '.YY.YY.', '.Y...Y.'],
  },
};

function makeSmall(scene, key, art) {
  if (scene.textures.exists(key)) return;
  const w = Math.max(...art.rows.map((r) => r.length)) + 2;
  const g = new Grid(w, art.rows.length + 2);
  g.rows(art.rows, art.palette, 1, 1);
  g.outline(art.outline);
  scene.textures.addCanvas(key, g.toCanvas());
}

function makeShapes(scene) {
  if (!scene.textures.exists('mb_shadow')) {
    const g = new Grid(48, 14);
    g.ellipse(24, 7, 24, 7, '#000000');
    scene.textures.addCanvas('mb_shadow', g.toCanvas());
  }
  if (!scene.textures.exists('mb_splat')) {
    const g = new Grid(30, 16);
    g.ellipse(15, 8, 12, 6, '#f8f6ee');
    for (const [x, y] of [[3, 5], [26, 4], [5, 13], [25, 12], [15, 1.5]]) g.ellipse(x, y, 2.2, 1.7, '#f8f6ee');
    g.ellipse(14, 8, 5, 3.4, '#f2b31a');
    g.ellipse(13, 7, 1.8, 1.1, '#ffe27a');
    for (const [x, y] of [[5, 8], [23, 7], [19, 12]]) g.put(x, y, '#7fae98');
    g.outline('#8a7a52');
    scene.textures.addCanvas('mb_splat', g.toCanvas());
  }
  if (!scene.textures.exists('mb_poof')) {
    const g = new Grid(20, 18);
    for (const [x, y, r] of [[7, 10, 5.5], [13, 10, 5.5], [10, 6, 5.5], [10, 12, 4.5]]) g.ellipse(x, y, r, r, '#ffffff');
    g.ellipse(12, 13, 4.5, 2.2, '#d0d6e4', true);
    g.outline('#6a7088');
    scene.textures.addCanvas('mb_poof', g.toCanvas());
  }
  if (!scene.textures.exists('mb_sparkle')) {
    const g = new Grid(9, 9);
    g.line(4, 0, 4, 8, '#fff6b0');
    g.line(0, 4, 8, 4, '#fff6b0');
    g.line(3, 3, 5, 5, '#ffffff');
    g.line(3, 5, 5, 3, '#ffffff');
    scene.textures.addCanvas('mb_sparkle', g.toCanvas());
  }
}

export function makeMagpieTextures(scene) {
  makeBird(scene);
  for (const [key, art] of Object.entries(SMALL)) makeSmall(scene, key, art);
  makeShapes(scene);
}
