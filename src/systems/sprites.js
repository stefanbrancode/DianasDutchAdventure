// Pixel art characters drawn in code (no image files), at their native size: shown at scale 1.
//
// Each frame is built from layers (legs, body, arms, head ...). Every layer gets its own 1 px
// outline and is drawn over the ones behind it, so limbs stay readable where they overlap.
// Materials get a light rim on the left and a darker rim on the right (light from the top left).
//
// Textures and frames (all with the feet at the bottom centre, a soft shadow under the feet):
//   diana, stefan   32 x 56   down_0..2, up_0..2 (0 = standing, 1/2 = steps), side_0..4
//                              (0 = standing, 1-4 = walk cycle; side art faces right, flip for left)
//   stefan          also      tied_0 (sitting on the ground, tied up, tape over his mouth)
//   snowy           28 x 24   side_0..3 (grey Scottish Fold)
//   snowy_chef      28 x 34   side_0..3 (same cat with a chef's hat and a moustache)
//   magpie, plushie, heart    small placeholders
//
// To replace a character with real art later: load a spritesheet with the same texture key and
// frame names, remove it from generateTextures() and check the frame lists in createAnimations().

import { PORTRAITS, PORTRAIT_SIZE, portraitTextureKey } from '../data/portraits.js';
import { FONT } from '../config.js';

const FW = 32; // human frame size
const FH = 56;

// ---------------------------------------------------------------- a small pixel layer

class Px {
  constructor(w = FW, h = FH) {
    this.w = w;
    this.h = h;
    this.p = new Array(w * h).fill(null);
    this.soft = new Uint8Array(w * h); // outline pixels that become dark only on the silhouette
  }
  set(x, y, c) {
    x = Math.round(x);
    y = Math.round(y);
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return;
    this.p[y * this.w + x] = c;
    this.soft[y * this.w + x] = 0;
  }
  get(x, y) {
    if (x < 0 || y < 0 || x >= this.w || y >= this.h) return null;
    return this.p[y * this.w + x];
  }
  span(y, x0, x1, c) {
    for (let x = x0; x <= x1; x++) this.set(x, y, c);
  }
  // spans for consecutive rows starting at y0: [[x0, x1], ...] (null skips a row)
  rows(y0, list, c) {
    list.forEach((r, i) => r && this.span(y0 + i, r[0], r[1], c));
  }
  // the same, mirrored around the frame's centre line (front and back views)
  sym(y0, list, c) {
    list.forEach((r, i) => {
      if (!r) return;
      this.span(y0 + i, r[0], r[1], c);
      this.span(y0 + i, this.w - 1 - r[1], this.w - 1 - r[0], c);
    });
  }
  dots(list, c) {
    for (const [x, y] of list) this.set(x, y, c);
  }
  symDots(list, c) {
    for (const [x, y] of list) {
      this.set(x, y, c);
      this.set(this.w - 1 - x, y, c);
    }
  }
  rect(x, y, w, h, c) {
    for (let j = 0; j < h; j++) this.span(y + j, x, x + w - 1, c);
  }
  ellipse(cx, cy, rx, ry, c) {
    for (let y = Math.floor(cy - ry); y <= Math.ceil(cy + ry); y++) {
      for (let x = Math.floor(cx - rx); x <= Math.ceil(cx + rx); x++) {
        const dx = (x - cx) / rx;
        const dy = (y - cy) / ry;
        if (dx * dx + dy * dy <= 1.0) this.set(x, y, c);
      }
    }
  }
  // thick line: a `thick` x `thick` brush moved from (x0, y0) to (x1, y1)
  line(x0, y0, x1, y1, c, thick = 1) {
    const n = Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0), 1);
    const o = Math.floor((thick - 1) / 2);
    for (let i = 0; i <= n; i++) {
      const x = Math.round(x0 + ((x1 - x0) * i) / n);
      const y = Math.round(y0 + ((y1 - y0) * i) / n);
      this.rect(x - o, y - o, thick, thick, c);
    }
  }
  // Rim light / shadow on one material: `light` on its left edge, `dark` on its right edge
  // (darkW px wide) and along its bottom edge if `bottom`.
  shade(base, light, dark, { darkW = 1, bottom = false, lightW = 1 } = {}) {
    const src = [...this.p];
    const is = (x, y) => x >= 0 && y >= 0 && x < this.w && y < this.h && src[y * this.w + x] === base;
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (!is(x, y)) continue;
        let edgeR = false;
        for (let k = 1; k <= darkW; k++) if (!is(x + k, y)) edgeR = true;
        let edgeL = false;
        for (let k = 1; k <= lightW; k++) if (!is(x - k, y)) edgeL = true;
        if (edgeR || (bottom && !is(x, y + 1))) this.set(x, y, dark);
        else if (light && edgeL) this.set(x, y, light);
      }
    }
    return this;
  }
  // Copy with a 1 px outline around the filled pixels. soft: the outline is drawn in `color`
  // inside the figure, but turns into the main outline colour where it touches the outside.
  outlined(color, soft = false) {
    const out = new Px(this.w, this.h);
    out.p = [...this.p];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        if (this.get(x, y)) continue;
        if (this.get(x - 1, y) || this.get(x + 1, y) || this.get(x, y - 1) || this.get(x, y + 1)) {
          out.set(x, y, color);
          if (soft) out.soft[y * this.w + x] = 1;
        }
      }
    }
    return out;
  }
  // Draws another layer on top of this one, moved by (dx, dy).
  over(top, dx = 0, dy = 0) {
    for (let y = 0; y < top.h; y++) {
      for (let x = 0; x < top.w; x++) {
        const c = top.p[y * top.w + x];
        if (!c) continue;
        const tx = x + dx;
        const ty = y + dy;
        if (tx < 0 || ty < 0 || tx >= this.w || ty >= this.h) continue;
        this.p[ty * this.w + tx] = c;
        this.soft[ty * this.w + tx] = top.soft[y * top.w + x];
      }
    }
    return this;
  }
  // Soft outline pixels on the silhouette become the hard outline colour.
  finish(K) {
    const src = [...this.p];
    const empty = (x, y) => x < 0 || y < 0 || x >= this.w || y >= this.h || !src[y * this.w + x];
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        const i = y * this.w + x;
        if (!this.soft[i] || !src[i]) continue;
        if (empty(x - 1, y) || empty(x + 1, y) || empty(x, y - 1) || empty(x, y + 1)) this.p[i] = K;
      }
    }
    return this;
  }
  flipped() {
    const out = new Px(this.w, this.h);
    for (let y = 0; y < this.h; y++) {
      for (let x = 0; x < this.w; x++) {
        out.p[y * this.w + (this.w - 1 - x)] = this.p[y * this.w + x];
      }
    }
    return out;
  }
}

// Stacks layers back to front. Each entry: { px, outline, soft, dx, dy }.
function compose(w, h, K, layers) {
  const out = new Px(w, h);
  for (const l of layers) {
    if (!l || !l.px) continue;
    out.over(l.outline === null ? l.px : l.px.outlined(l.outline || K, !!l.soft), l.dx || 0, l.dy || 0);
  }
  return out.finish(K);
}

// ---------------------------------------------------------------- palettes

const DIANA = {
  K: '#2b1d2a',
  skin: '#f7d3b5', skinL: '#fde6d2', skinD: '#e2aa88', skinDD: '#c98a6c',
  hair: '#7a4a32', hairL: '#a06a42', hairD: '#56311f', hairHi: '#d9a865', hairBack: '#3f2418',
  top: '#f28cb6', topL: '#f9b8d3', topD: '#d0659a', topDD: '#a8487a', pattern: '#fff4f8', patternRed: '#d6336c',
  skirt: '#4f4386', skirtL: '#6c5eab', skirtD: '#372e63',
  tights: '#3e2d48', tightsL: '#58425f', tightsD: '#2c1f34',
  boot: '#8a5636', bootL: '#ad7148', bootD: '#5e3622', sole: '#3b2418',
  fur: '#f4ead8', furD: '#d4c3a6',
  eye: '#4a2c1e', eyeHi: '#ffffff', blush: '#f49aae', mouth: '#c2506a',
};

const STEFAN = {
  K: '#1f1d24',
  skin: '#f2c9a5', skinL: '#f9dcc0', skinD: '#dca582', skinDD: '#c18a68',
  hair: '#4a3122', hairL: '#6b4a35', hairD: '#2e1d14', hairHi: '#8a6448',
  top: '#3f8f4f', topL: '#5bb06a', topD: '#2e6b3b', topDD: '#215030', string: '#eeeeee',
  jeans: '#3e5f9a', jeansL: '#5a7cb8', jeansD: '#2f4877', jeansDD: '#243860',
  shoe: '#f0f0f0', shoeL: '#ffffff', shoeD: '#b8bcc6', sole: '#7a808c',
  eye: '#2a1d18', eyeHi: '#ffffff', mouth: '#a8505a', brow: '#2e1d14',
  rope: '#c49a5a', ropeD: '#8f6a36', ropeL: '#e2c08a', tape: '#c8ccd4', tapeD: '#9aa0ab', blush: '#f08a96',
};

const SNOWY = {
  K: '#2a2a33',
  fur: '#a4a9b4', furL: '#c4c8d1', furD: '#80858f', furDD: '#686d78',
  white: '#f4f4f6', whiteD: '#d6d8de',
  eye: '#e8b84a', pupil: '#1d1d24', nose: '#f29bb0',
  hat: '#ffffff', hatD: '#d5d9e0', hatDD: '#b4bac6', tache: '#3a3a44',
};

const MAGPIE = { K: '#0b0b10', B: '#1c1c26', W: '#f4f4f4', U: '#2c4a8a', D: '#45454f' };
const PLUSHIE = { K: '#6a2a44', P: '#ff9ccc', E: '#2a1d24', d: '#c2506a', c: '#ff6fa5' };
const HEART = { R: '#ff2d55' };

// ---------------------------------------------------------------- humans: shared parts

// Arm hanging down in the front / back view. x0: left column of the sleeve, top: shoulder row.
function frontArm(L, C, x0, top, len, handDy, hand = true) {
  L.rect(x0, top + 1, 3, len - 1 + handDy, C.top);
  L.span(top, x0 + 1, x0 + 2, C.top);
  L.span(top + len - 1 + handDy, x0, x0 + 2, C.topL); // cuff
  if (hand) {
    L.span(top + len + handDy, x0, x0 + 2, C.skin);
    L.span(top + len + 1 + handDy, x0, x0 + 2, C.skin);
    L.set(x0 + 2, top + len + 1 + handDy, C.skinD);
  }
}

// Arm in the side view, from the shoulder (sx, sy) to the hand (hx, hy).
function sideArm(C, sx, sy, hx, hy, dark = false) {
  const L = new Px();
  const sleeve = dark ? C.topD : C.top;
  L.line(sx, sy, hx, hy - 1, sleeve, 3);
  L.shade(sleeve, dark ? null : C.topL, dark ? C.topDD : C.topD);
  L.rect(hx - 1, hy - 1, 3, 1, dark ? C.topD : C.topL); // cuff
  L.rect(hx - 1, hy, 3, 2, dark ? C.skinD : C.skin);
  L.set(hx + 1, hy + 1, C.skinD);
  return L;
}

// A leg in the side view: a 4 px wide column from the hip to the ankle, bent at the knee when
// the foot is lifted. Returns the ankle position.
function sideLegColumn(L, color, hipX, hipY, footX, ankleY, bend) {
  for (let y = hipY; y <= ankleY; y++) {
    const t = (y - hipY) / Math.max(1, ankleY - hipY);
    const x = Math.round(hipX + (footX - hipX) * t + bend * Math.sin(Math.PI * t));
    L.span(y, x - 2, x + 1, color);
  }
}

// ---------------------------------------------------------------- Diana

// f: 0 standing, 1 left foot up, 2 right foot up (front / back view)
function dianaFrontLegs(C, f, back) {
  const L = new Px();
  for (const [x0, lifted] of [[11, f === 1], [17, f === 2]]) {
    const up = lifted ? 2 : 0;
    L.rect(x0, 42, 4, 6 - up, C.tights);
    const bx = x0 === 11 ? 10 : 17; // boots: 5 wide, toes slightly out
    L.rect(bx, 47 - up, 5, 2, C.fur);
    L.rect(bx, 49 - up, 5, 5, C.boot);
    L.span(54 - up, bx, bx + 4, C.sole);
    if (!back) L.set(bx + 1, 50 - up, C.bootL); // a shine on the toe cap
  }
  L.shade(C.tights, C.tightsL, C.tightsD);
  L.shade(C.fur, null, C.furD);
  L.shade(C.boot, C.bootL, C.bootD);
  return L;
}

function dianaFrontBody(C, back) {
  const L = new Px();
  // neck
  L.rect(14, 19, 4, 3, C.skinD);
  // sweater
  L.sym(21, [[12, 15], [10, 15], [9, 15], [9, 15], [9, 15], [9, 15], [9, 15], [9, 15], [9, 15], [9, 15], [9, 15], [9, 15], [10, 15], [10, 15]], C.top);
  L.shade(C.top, C.topL, C.topD, { darkW: 2 });
  L.sym(21, [[12, 15]], C.topL); // collar ribbing
  if (!back) L.sym(22, [[14, 15]], C.topD); // collar opening shadow
  // Christmas pattern: a dotted band and (front only) a little heart
  for (let x = 10; x <= 21; x++) {
    if (x % 2 === 0) L.set(x, 25, C.pattern);
    else L.set(x, 26, C.pattern);
  }
  if (!back) {
    L.dots([[13, 29], [14, 29], [17, 29], [18, 29]], C.patternRed);
    L.span(30, 13, 18, C.patternRed);
    L.span(31, 14, 17, C.patternRed);
    L.span(32, 15, 16, C.patternRed);
    L.set(14, 29, C.pattern); // shine
  }
  L.span(34, 10, 21, C.topD); // hem
  // skirt (pleated)
  L.sym(35, [[10, 15], [10, 15], [9, 15], [9, 15], [9, 15], [8, 15], [8, 15], [8, 15]], C.skirt);
  L.shade(C.skirt, C.skirtL, C.skirtD, { bottom: true });
  for (const x of [11, 14, 17, 20]) L.line(x, 38, x + (x < 16 ? -1 : 1), 41, C.skirtD);
  L.span(35, 10, 21, C.skirtD); // waistband
  return L;
}

function dianaFrontArms(C, f) {
  const L = new Px();
  frontArm(L, C, 6, 22, 12, f === 1 ? -1 : f === 2 ? 1 : 0);
  frontArm(L, C, 23, 22, 12, f === 2 ? -1 : f === 1 ? 1 : 0);
  L.shade(C.top, C.topL, C.topD);
  return L;
}

function dianaHeadFront(C) {
  const L = new Px();
  // hair behind the neck
  L.rect(10, 17, 12, 5, C.hairBack);
  // hair silhouette
  L.sym(3, [[12, 15], [10, 15], [9, 15], [8, 15]], C.hair);
  for (let y = 7; y <= 18; y++) L.sym(y, [[7, 15]], C.hair);
  // long hair falling over the shoulders
  L.sym(19, [[7, 10], [7, 10], [7, 9], [7, 9], [7, 9], [7, 9], [7, 9], [7, 9], [7, 9], [8, 9], [8, 9], [8, 9]], C.hair);
  L.shade(C.hair, C.hairL, C.hairD);
  // face
  L.sym(10, [[10, 15], [10, 15], [10, 15], [10, 15], [10, 15], [10, 15], [10, 15], [11, 15], [12, 15], [13, 15]], C.skin);
  L.dots([[10, 10], [10, 11]], C.skinD); // shadow under the fringe
  // side-swept fringe
  L.span(9, 9, 22, C.hair);
  L.dots([[11, 10], [12, 10], [13, 10], [14, 10], [18, 10], [19, 10], [20, 10], [21, 10]], C.hair);
  L.dots([[11, 11], [12, 11], [19, 11], [20, 11], [21, 11]], C.hair);
  L.dots([[11, 12], [21, 12]], C.hair);
  L.dots([[13, 11], [18, 11]], C.skinD);
  // shine on the hair (the "highlights")
  L.line(10, 6, 13, 4, C.hairHi);
  L.line(18, 4, 20, 6, C.hairHi);
  L.line(8, 11, 8, 14, C.hairHi);
  L.line(8, 21, 8, 24, C.hairHi);
  L.line(23, 15, 23, 17, C.hairL);
  L.line(23, 23, 23, 25, C.hairL);
  L.dots([[16, 9], [17, 9]], C.hairL);
  // eyes
  L.dots([[12, 13], [13, 13], [18, 13], [19, 13], [11, 12], [20, 12]], C.K); // lashes
  L.dots([[12, 14], [12, 15], [13, 15], [18, 14], [18, 15], [19, 15]], C.eye);
  L.dots([[13, 14], [19, 14]], C.eyeHi);
  // blush, nose, smile
  L.dots([[11, 16], [12, 16], [19, 16], [20, 16]], C.blush);
  L.set(15, 16, C.skinD);
  L.dots([[14, 17], [15, 18], [16, 18], [17, 17]], C.mouth);
  return L;
}

function dianaHeadBack(C) {
  const L = new Px();
  L.sym(3, [[12, 15], [10, 15], [9, 15], [8, 15]], C.hair);
  for (let y = 7; y <= 20; y++) L.sym(y, [[7, 15]], C.hair);
  // long hair down the back
  L.sym(21, [[8, 15], [8, 15], [8, 15], [8, 15], [9, 15], [9, 15], [9, 15], [9, 15], [10, 15], [10, 15], [11, 15], [12, 14]], C.hair);
  L.shade(C.hair, C.hairL, C.hairD);
  // strands and highlights
  for (const x of [12, 15, 19]) L.line(x, 12, x + (x < 15 ? -1 : x > 16 ? 1 : 0), 30, C.hairD);
  L.line(10, 6, 13, 4, C.hairHi);
  L.line(18, 4, 21, 6, C.hairHi);
  L.line(10, 13, 10, 16, C.hairHi);
  L.line(17, 17, 17, 20, C.hairHi);
  L.line(21, 22, 21, 25, C.hairL);
  L.line(13, 23, 13, 26, C.hairL);
  return L;
}

// Side view (facing right). f: 0 standing, 1 near leg forward, 2 passing (far foot up),
// 3 far leg forward, 4 passing (near foot up).
const SIDE_STEPS = [
  { near: [1, 0], far: [-1, 0], hand: [15, 34], bob: 0 },
  { near: [5, 0], far: [-5, 0], hand: [11, 32], bob: 1 },
  { near: [0, 0], far: [-2, 3], hand: [14, 34], bob: 0 },
  { near: [-5, 0], far: [5, 0], hand: [20, 32], bob: 1 },
  { near: [-1, 3], far: [0, 0], hand: [16, 34], bob: 0 },
];

function dianaSideLeg(C, dx, lift, far) {
  const L = new Px();
  const ankleY = 47 - lift;
  const footX = 15 + dx;
  sideLegColumn(L, far ? C.tightsD : C.tights, 15, 41, footX, ankleY, lift ? 2 : 0);
  // boot: fur cuff, shaft, toe pointing right
  L.rect(footX - 2, ankleY, 5, 2, far ? C.furD : C.fur);
  L.rect(footX - 2, ankleY + 2, 4, 5, far ? C.bootD : C.boot);
  L.rect(footX + 2, ankleY + 4, 2, 3, far ? C.bootD : C.boot);
  L.span(ankleY + 7, footX - 2, footX + 3, C.sole);
  if (!far) {
    L.shade(C.tights, C.tightsL, C.tightsD);
    L.shade(C.boot, C.bootL, C.bootD);
    L.set(footX + 2, ankleY + 4, C.bootL);
  }
  return L;
}

function dianaSideBody(C) {
  const L = new Px();
  L.rect(15, 19, 4, 3, C.skinD); // neck
  L.rows(21, [[13, 18], [12, 19], [11, 20], [11, 21], [11, 21], [11, 21], [11, 21], [11, 20], [11, 20], [11, 20], [11, 20], [11, 20], [12, 19], [12, 19]], C.top);
  L.shade(C.top, C.topL, C.topD, { darkW: 2 });
  L.span(21, 13, 18, C.topL);
  for (let x = 11; x <= 21; x++) {
    if (x % 2 === 0) L.set(x, 25, C.pattern);
    else L.set(x, 26, C.pattern);
  }
  L.span(34, 12, 19, C.topD);
  L.rows(35, [[11, 20], [11, 20], [10, 21], [10, 21], [10, 22], [9, 22], [9, 22], [9, 22]], C.skirt);
  L.shade(C.skirt, C.skirtL, C.skirtD, { bottom: true });
  for (const x of [12, 16, 20]) L.line(x, 38, x + (x < 16 ? -1 : x > 16 ? 1 : 0), 41, C.skirtD);
  L.span(35, 11, 20, C.skirtD);
  return L;
}

function dianaHeadSide(C) {
  const L = new Px();
  // hair: head and the long hair down the back
  L.rows(3, [[12, 18], [10, 20], [9, 21], [8, 22]], C.hair);
  for (let y = 7; y <= 17; y++) L.span(y, 8, 23, C.hair);
  L.rows(18, [[8, 15], [8, 14], [8, 14], [8, 14], [8, 14], [8, 14], [8, 13], [8, 13], [8, 13], [9, 13], [9, 13], [10, 12], [10, 12]], C.hair);
  L.shade(C.hair, C.hairL, C.hairD);
  // face
  L.rows(10, [[17, 23], [16, 23], [16, 23], [16, 23], [16, 23], [16, 23], [16, 23], [16, 22], [17, 22], [18, 21]], C.skin);
  L.set(23, 13, C.skinD); // nose, kept inside the profile (a pixel sticking out looked odd)
  L.dots([[16, 10], [16, 11], [17, 10]], C.skinD);
  // fringe over the forehead, hair over the ear
  L.span(9, 15, 23, C.hair);
  L.dots([[20, 10], [21, 10], [22, 10], [23, 10], [22, 11], [23, 11], [16, 12], [16, 13], [16, 14], [16, 15], [16, 16]], C.hair);
  L.dots([[15, 12], [15, 13], [15, 14], [15, 15], [15, 16], [15, 17]], C.hairD);
  // highlights
  L.line(11, 5, 13, 4, C.hairHi);
  L.line(16, 5, 18, 6, C.hairHi);
  L.line(10, 9, 10, 12, C.hairHi);
  L.line(12, 19, 12, 22, C.hairHi);
  L.line(9, 24, 9, 26, C.hairL);
  // eye, blush, mouth
  L.dots([[20, 13], [21, 13], [19, 12]], C.K);
  L.dots([[20, 14], [20, 15], [21, 15]], C.eye);
  L.set(21, 14, C.eyeHi);
  L.dots([[19, 16], [20, 16]], C.blush);
  L.dots([[21, 18], [22, 17]], C.mouth);
  L.set(21, 19, C.skinD);
  return L;
}

function dianaFrame(dir, f) {
  const C = DIANA;
  if (dir === 'down' || dir === 'up') {
    const back = dir === 'up';
    return compose(FW, FH, C.K, [
      { px: dianaFrontLegs(C, f, back) },
      { px: dianaFrontBody(C, back) },
      { px: dianaFrontArms(C, f), outline: C.topDD, soft: true },
      { px: back ? dianaHeadBack(C) : dianaHeadFront(C) },
    ]);
  }
  const s = SIDE_STEPS[f];
  return compose(FW, FH, C.K, [
    { px: sideArm(C, 15, 23, 30 - s.hand[0], s.hand[1], true), dy: s.bob },
    { px: dianaSideLeg(C, s.far[0], s.far[1], true) },
    { px: dianaSideLeg(C, s.near[0], s.near[1], false) },
    { px: dianaSideBody(C), dy: s.bob },
    { px: dianaHeadSide(C), dy: s.bob },
    { px: sideArm(C, 15, 23, s.hand[0], s.hand[1]), outline: C.topDD, soft: true, dy: s.bob },
  ]);
}

// ---------------------------------------------------------------- Stefan

function stefanFrontLegs(C, f, sitting = false) {
  const L = new Px();
  if (sitting) {
    // legs crossed in front of him, seen from the front: knees out, shoes in the middle
    L.rows(46, [[8, 23], [7, 24], [7, 24], [7, 24], [8, 23]], C.jeans);
    L.shade(C.jeans, C.jeansL, C.jeansD, { bottom: true });
    L.line(15, 47, 13, 50, C.jeansDD);
    L.rect(10, 50, 6, 3, C.shoe);
    L.rect(16, 50, 6, 3, C.shoe);
    L.span(53, 10, 21, C.sole);
    L.shade(C.shoe, C.shoeL, C.shoeD);
    return L;
  }
  for (const [x0, lifted] of [[10, f === 1], [17, f === 2]]) {
    const up = lifted ? 2 : 0;
    L.rect(x0, 38, 5, 12 - up, C.jeans);
    L.rect(x0 - (x0 < 16 ? 1 : 0), 50 - up, 6, 4, C.shoe);
    L.span(54 - up, x0 - (x0 < 16 ? 1 : 0), x0 + (x0 < 16 ? 4 : 5), C.sole);
  }
  L.rect(10, 38, 12, 2, C.jeans); // hips
  L.shade(C.jeans, C.jeansL, C.jeansD);
  L.line(15, 40, 15, 41, C.jeansDD);
  L.line(16, 40, 16, 41, C.jeansDD);
  L.shade(C.shoe, C.shoeL, C.shoeD);
  L.dots([[11, 51], [19, 51]], C.shoeD); // laces
  return L;
}

function stefanFrontBody(C, back, dy = 0) {
  const L = new Px();
  L.rect(13, 17 + dy, 6, 4, C.skinD); // neck
  // hoodie
  L.sym(20 + dy, [[9, 15], [8, 15], [8, 15], [8, 15], [8, 15], [8, 15], [8, 15], [8, 15], [8, 15], [8, 15], [8, 15], [8, 15], [8, 15], [8, 15], [8, 15], [8, 15], [9, 15], [9, 15]], C.top);
  L.shade(C.top, C.topL, C.topD, { darkW: 2 });
  L.span(36 + dy, 9, 22, C.topD); // ribbed hem
  L.span(37 + dy, 9, 22, C.topDD);
  if (!back) {
    // hood lying around the neck, drawstrings, kangaroo pocket
    L.sym(19 + dy, [[10, 13]], C.topD);
    L.sym(20 + dy, [[10, 12]], C.topD);
    L.dots([[12, 21 + dy], [12, 22 + dy], [12, 23 + dy], [12, 24 + dy], [19, 21 + dy], [19, 22 + dy], [19, 23 + dy], [19, 24 + dy]], C.string);
    L.dots([[12, 25 + dy], [19, 25 + dy]], C.shoeD);
    L.span(29 + dy, 11, 20, C.topD);
    L.line(10, 30 + dy, 10, 34 + dy, C.topD);
    L.line(21, 30 + dy, 21, 34 + dy, C.topD);
    L.span(30 + dy, 12, 19, C.topL);
  } else {
    // the hood hanging on his back
    L.sym(19 + dy, [[9, 15], [9, 15], [9, 15], [10, 15], [10, 15], [11, 15], [12, 15]], C.topD);
    L.sym(20 + dy, [[11, 15], [11, 15], [12, 15], [13, 15]], C.topDD);
  }
  return L;
}

function stefanFrontArms(C, f) {
  const L = new Px();
  frontArm(L, C, 5, 21, 15, f === 1 ? -1 : f === 2 ? 1 : 0);
  frontArm(L, C, 24, 21, 15, f === 2 ? -1 : f === 1 ? 1 : 0);
  L.shade(C.top, C.topL, C.topD);
  return L;
}

function stefanHeadFront(C, { dy = 0, taped = false } = {}) {
  const L = new Px();
  const Y = (y) => y + dy;
  // ears
  L.dots([[7, Y(10)], [7, Y(11)], [24, Y(10)], [24, Y(11)]], C.skinD);
  // face
  L.sym(Y(5), [[9, 15], [9, 15], [9, 15], [8, 15], [8, 15], [8, 15], [8, 15], [8, 15], [9, 15], [9, 15], [10, 15], [11, 15], [12, 15]], C.skin);
  L.shade(C.skin, null, C.skinD);
  // short hair with a messy fringe
  L.sym(Y(0), [[11, 15], [9, 15], [8, 15], [8, 15], [8, 15], [8, 15]], C.hair);
  L.sym(Y(6), [[8, 9], [8, 8], [8, 8]], C.hair);
  L.shade(C.hair, C.hairL, C.hairD);
  L.dots([[10, Y(6)], [11, Y(6)], [13, Y(6)], [14, Y(6)], [15, Y(6)], [18, Y(6)], [19, Y(6)], [20, Y(6)], [21, Y(6)], [22, Y(6)], [14, Y(7)], [19, Y(7)], [20, Y(7)], [21, Y(7)], [22, Y(7)]], C.hair);
  L.dots([[11, Y(1)], [12, Y(1)], [10, Y(2)], [11, Y(2)], [17, Y(2)], [18, Y(2)]], C.hairHi);
  L.dots([[10, Y(7)], [22, Y(8)], [16, Y(6)]], C.skinD);
  // brows and eyes
  L.dots([[10, Y(9)], [11, Y(9)], [12, Y(9)], [19, Y(9)], [20, Y(9)], [21, Y(9)]], C.brow);
  if (taped) {
    // worried brows
    L.dots([[12, Y(8)], [19, Y(8)]], C.brow);
    L.dots([[10, Y(9)], [21, Y(9)]], C.skin);
  }
  L.dots([[11, Y(11)], [11, Y(12)], [12, Y(12)], [20, Y(11)], [20, Y(12)], [21, Y(12)]], C.eye);
  L.dots([[12, Y(11)], [21, Y(11)]], C.eyeHi);
  L.set(15, Y(13), C.skinD); // nose
  if (taped) {
    L.dots([[9, Y(14)], [10, Y(14)], [21, Y(14)], [22, Y(14)], [10, Y(13)], [21, Y(13)]], C.blush);
    L.rect(12, Y(14), 8, 3, C.tape);
    L.span(Y(16), 12, 19, C.tapeD);
    L.dots([[12, Y(14)], [19, Y(16)]], C.tapeD);
  } else {
    L.dots([[14, Y(15)], [15, Y(15)], [16, Y(15)], [17, Y(15)]], C.mouth);
  }
  return L;
}

function stefanHeadBack(C) {
  const L = new Px();
  L.dots([[7, 10], [7, 11], [24, 10], [24, 11]], C.skinD);
  L.sym(0, [[11, 15], [9, 15], [8, 15], [8, 15], [8, 15], [8, 15], [8, 15], [8, 15], [8, 15], [8, 15], [8, 15], [8, 15], [8, 15], [9, 15], [9, 15]], C.hair);
  L.shade(C.hair, C.hairL, C.hairD);
  L.sym(15, [[10, 15], [11, 15]], C.skinD); // back of the neck
  L.line(10, 3, 13, 1, C.hairHi);
  L.line(18, 1, 20, 2, C.hairHi);
  L.line(11, 7, 11, 9, C.hairL);
  L.line(16, 4, 17, 6, C.hairL);
  return L;
}

function stefanSideLeg(C, dx, lift, far) {
  const L = new Px();
  const ankleY = 49 - lift;
  const footX = 15 + dx;
  sideLegColumn(L, far ? C.jeansD : C.jeans, 15, 37, footX, ankleY, lift ? 2 : 0);
  if (!far) L.shade(C.jeans, C.jeansL, C.jeansD);
  L.rect(footX - 2, ankleY + 1, 5, 2, far ? C.shoeD : C.shoe);
  L.rect(footX - 2, ankleY + 3, 7, 2, far ? C.shoeD : C.shoe);
  L.span(ankleY + 5, footX - 2, footX + 4, C.sole);
  if (!far) {
    L.shade(C.shoe, C.shoeL, C.shoeD);
    L.dots([[footX + 1, ankleY + 2]], C.shoeD);
  }
  return L;
}

function stefanSideBody(C) {
  const L = new Px();
  L.rect(14, 17, 5, 4, C.skinD);
  L.rows(19, [[10, 18], [10, 19], [10, 20], [10, 21], [10, 21], [10, 21], [10, 21], [10, 21], [10, 21], [10, 21], [10, 21], [10, 21], [10, 21], [10, 21], [10, 21], [10, 21], [11, 20], [11, 20], [11, 20]], C.top);
  L.shade(C.top, C.topL, C.topD, { darkW: 2 });
  L.rows(19, [[10, 13], [10, 12], [10, 11], [10, 11]], C.topD); // hood on his back
  L.span(36, 11, 20, C.topD);
  L.span(37, 11, 20, C.topDD);
  L.dots([[19, 21], [19, 22], [19, 23], [19, 24]], C.string);
  L.dots([[19, 25]], C.shoeD);
  L.line(20, 30, 20, 34, C.topD); // pocket
  return L;
}

function stefanHeadSide(C) {
  const L = new Px();
  L.rows(5, [[11, 22], [11, 22], [11, 23], [11, 23], [11, 23], [11, 24], [11, 23], [11, 23], [11, 22], [12, 22], [13, 21], [15, 20], [16, 19]], C.skin);
  L.shade(C.skin, null, C.skinD);
  L.set(24, 10, C.skinD);
  L.rows(0, [[11, 18], [9, 21], [8, 22], [8, 23], [8, 23], [8, 23], [8, 16], [8, 14], [8, 13], [8, 13], [8, 13], [8, 13], [9, 13], [10, 13]], C.hair);
  L.shade(C.hair, C.hairL, C.hairD);
  L.dots([[17, 6], [18, 6], [21, 6], [22, 6], [23, 6], [22, 7], [23, 7], [18, 7]], C.hair); // fringe
  L.dots([[11, 1], [12, 1], [13, 1], [10, 2], [11, 2], [17, 2], [18, 2]], C.hairHi);
  // ear
  L.dots([[14, 9], [15, 9], [14, 10], [15, 10], [14, 11]], C.skinD);
  L.set(15, 10, C.skinDD);
  // brow, eye, mouth
  L.dots([[20, 9], [21, 9], [22, 9]], C.brow);
  L.dots([[21, 11], [21, 12], [22, 12]], C.eye);
  L.set(22, 11, C.eyeHi);
  L.dots([[20, 14], [21, 14]], C.mouth);
  return L;
}

function stefanFrame(dir, f) {
  const C = STEFAN;
  if (dir === 'down' || dir === 'up') {
    const back = dir === 'up';
    return compose(FW, FH, C.K, [
      { px: stefanFrontLegs(C, f) },
      { px: stefanFrontBody(C, back) },
      { px: stefanFrontArms(C, f), outline: C.topDD, soft: true },
      { px: back ? stefanHeadBack(C) : stefanHeadFront(C) },
    ]);
  }
  const s = SIDE_STEPS[f];
  return compose(FW, FH, C.K, [
    { px: sideArm(C, 15, 22, 30 - s.hand[0], s.hand[1] + 2, true), dy: s.bob },
    { px: stefanSideLeg(C, s.far[0], s.far[1], true) },
    { px: stefanSideLeg(C, s.near[0], s.near[1], false) },
    { px: stefanSideBody(C), dy: s.bob },
    { px: stefanHeadSide(C), dy: s.bob },
    { px: sideArm(C, 15, 22, s.hand[0], s.hand[1] + 2), outline: C.topDD, soft: true, dy: s.bob },
  ]);
}

// Sitting on the ground, arms tied behind his back, rope around his middle, tape on his mouth.
function stefanTied() {
  const C = STEFAN;
  const D = 12; // everything above the legs sits this much lower than when standing
  const ropes = new Px();
  for (const y of [27 + D, 32 + D]) {
    ropes.rect(7, y, 18, 2, C.rope);
    ropes.span(y + 1, 7, 24, C.ropeD);
    for (let x = 8; x < 24; x += 3) ropes.set(x, y, C.ropeL);
  }
  ropes.line(14, 29 + D, 17, 32 + D, C.rope, 2); // knot
  ropes.dots([[15, 30 + D], [16, 31 + D]], C.ropeD);
  ropes.line(18, 34 + D, 20, 37 + D, C.rope); // loose end
  const arms = new Px();
  arms.rect(6, 21 + D, 3, 13, C.top); // arms behind the back: only the upper arms show
  arms.rect(23, 21 + D, 3, 13, C.top);
  arms.shade(C.top, C.topL, C.topD);
  return compose(FW, FH, C.K, [
    { px: arms },
    { px: stefanFrontBody(C, false, D) },
    { px: stefanFrontLegs(C, 0, true) },
    { px: ropes },
    { px: stefanHeadFront(C, { dy: D, taped: true }) },
  ]);
}

// ---------------------------------------------------------------- Snowy (grey Scottish Fold)

// Side view facing right, 28 x 24. f: 0 standing, 1-3 walk. oy: rows of extra space on top.
const CAT_STEPS = [
  { front: [0, 0], back: [0, 0] },
  { front: [2, -1], back: [-2, 1] },
  { front: [0, 1], back: [0, -1] },
  { front: [-2, 1], back: [2, -1] },
];

function snowyFrame(f, chef) {
  const C = SNOWY;
  const oy = chef ? 10 : 0;
  const W = 28;
  const H = 24 + oy;
  const s = CAT_STEPS[f];
  const leg = (x, y0, far) => {
    const L = new Px(W, H);
    L.rect(x, y0, 3, 22 + oy - y0, far ? C.furD : C.fur);
    L.span(22 + oy, x, x + 2, far ? C.whiteD : C.white);
    L.set(x, 21 + oy, far ? C.whiteD : C.white);
    L.set(x + 1, 21 + oy, far ? C.whiteD : C.white);
    return L;
  };
  // the far legs (darker) behind the body, the near legs in front
  const farLegs = new Px(W, H).over(leg(16 + s.front[1], 17 + oy, true)).over(leg(6 + s.back[1], 17 + oy, true));
  const nearLegs = new Px(W, H).over(leg(14 + s.front[0], 17 + oy, false)).over(leg(4 + s.back[0], 17 + oy, false));
  // tail curling up behind
  const tail = new Px(W, H);
  const sway = f === 1 || f === 2 ? 1 : 0;
  tail.line(4, 14 + oy, 2, 11 + oy, C.fur, 2);
  tail.line(2, 11 + oy, 1 + sway, 6 + oy, C.fur, 2);
  tail.set(1 + sway, 5 + oy, C.furDD);
  tail.set(2 + sway, 5 + oy, C.furDD);
  tail.shade(C.fur, C.furL, C.furD);
  // body: a round loaf
  const body = new Px(W, H);
  body.ellipse(12, 15 + oy, 9, 4.6, C.fur);
  body.shade(C.fur, C.furL, C.furD, { bottom: true });
  body.dots([[7, 11 + oy], [7, 12 + oy], [10, 11 + oy], [10, 12 + oy], [13, 11 + oy]], C.furD); // faint stripes
  body.span(18 + oy, 9, 15, C.furD);
  body.span(17 + oy, 15, 18, C.white); // white chest
  body.span(16 + oy, 17, 19, C.white);
  // head: big and round, ears folded flat
  const head = new Px(W, H);
  head.ellipse(20.5, 10 + oy, 6.2, 5.3, C.fur);
  head.shade(C.fur, C.furL, C.furD, { bottom: true });
  head.dots([[16, 5 + oy], [17, 5 + oy], [17, 4 + oy], [18, 4 + oy], [23, 4 + oy], [24, 4 + oy], [24, 5 + oy], [25, 5 + oy]], C.furDD); // folded ears
  head.dots([[19, 6 + oy], [20, 6 + oy], [21, 6 + oy], [20, 7 + oy]], C.furD); // forehead stripes
  // face: muzzle, eyes, nose, mouth
  head.span(12 + oy, 19, 24, C.white);
  head.span(13 + oy, 20, 23, C.white);
  head.span(14 + oy, 21, 22, C.whiteD);
  head.dots([[17, 9 + oy], [18, 9 + oy], [17, 10 + oy], [23, 9 + oy], [24, 9 + oy], [24, 10 + oy]], C.eye);
  head.dots([[18, 10 + oy], [23, 10 + oy]], C.pupil);
  head.dots([[17, 9 + oy], [23, 9 + oy]], '#fff6d8');
  head.dots([[21, 11 + oy], [22, 11 + oy]], C.nose);
  head.dots([[21, 12 + oy], [22, 12 + oy]], C.furDD);
  if (chef) {
    // moustache: curly, dark grey
    head.dots([[18, 13 + oy], [19, 12 + oy], [20, 12 + oy], [21, 12 + oy], [22, 12 + oy], [23, 12 + oy], [24, 12 + oy], [25, 13 + oy]], C.tache);
    head.dots([[17, 12 + oy], [26, 12 + oy]], C.tache);
  }
  const layers = [
    { px: farLegs },
    { px: tail },
    { px: body },
    { px: nearLegs },
    { px: head },
  ];
  if (chef) {
    // a tall white chef's hat sitting on the round head
    const hat = new Px(W, H);
    hat.ellipse(17.5, 6, 3.2, 3.2, C.hat);
    hat.ellipse(21, 4.5, 3.5, 3.6, C.hat);
    hat.ellipse(24.2, 6.2, 2.8, 3, C.hat);
    hat.rect(16, 7, 10, 6, C.hat);
    hat.shade(C.hat, null, C.hatD, { darkW: 2 });
    hat.span(12, 16, 25, C.hatD); // band
    hat.span(13, 16, 25, C.hatDD);
    hat.dots([[19, 9], [22, 9], [19, 10], [22, 10]], C.hatD); // pleats
    layers.push({ px: hat });
  }
  return compose(W, H, C.K, layers);
}

// ---------------------------------------------------------------- small placeholders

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

function rowsPx(rows, palette, w, h) {
  const L = new Px(w, h);
  const top = h - rows.length;
  rows.forEach((row, y) => {
    for (let x = 0; x < row.length && x < w; x++) if (palette[row[x]]) L.set(x, top + y, palette[row[x]]);
  });
  return L;
}

// ---------------------------------------------------------------- textures

// frames: [{ name, px }] side by side in one canvas texture. shadow: [rx, ry] of the soft
// ellipse drawn under the feet (bottom centre), or null.
function makeSheet(scene, key, frames, w, h, shadow = null) {
  if (scene.textures.exists(key)) return;
  const tex = scene.textures.createCanvas(key, w * frames.length, h);
  const ctx = tex.context;
  frames.forEach((f, i) => {
    const ox = i * w;
    if (shadow) {
      const [rx, ry] = shadow;
      ctx.fillStyle = 'rgba(20, 16, 40, 0.28)';
      for (let y = h - 2 * ry; y < h; y++) {
        for (let x = 0; x < w; x++) {
          const dx = (x + 0.5 - w / 2) / rx;
          const dy = (y + 0.5 - (h - ry)) / ry;
          if (dx * dx + dy * dy <= 1) ctx.fillRect(ox + x, y, 1, 1);
        }
      }
    }
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        const c = f.px.get(x, y);
        if (!c) continue;
        ctx.fillStyle = c;
        ctx.fillRect(ox + x, y, 1, 1);
      }
    }
    tex.add(f.name, 0, ox, 0, w, h);
  });
  tex.refresh();
}

function humanFrames(frameFn) {
  const out = [];
  for (const dir of ['down', 'up']) for (let f = 0; f <= 2; f++) out.push({ name: `${dir}_${f}`, px: frameFn(dir, f) });
  for (let f = 0; f <= 4; f++) out.push({ name: `side_${f}`, px: frameFn('side', f) });
  return out;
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
  makeSheet(scene, 'diana', humanFrames(dianaFrame), FW, FH, [9, 2]);
  makeSheet(scene, 'stefan', [...humanFrames(stefanFrame), { name: 'tied_0', px: stefanTied() }], FW, FH, [10, 2]);
  const cat = (chef) => [0, 1, 2, 3].map((f) => ({ name: `side_${f}`, px: snowyFrame(f, chef) }));
  makeSheet(scene, 'snowy', cat(false), 28, 24, [10, 2]);
  makeSheet(scene, 'snowy_chef', cat(true), 28, 34, [10, 2]);
  makeSheet(scene, 'magpie', [{ name: 'idle_0', px: rowsPx(MAGPIE_ROWS, MAGPIE, 24, 16) }], 24, 16);
  makeSheet(scene, 'plushie', [{ name: 'idle_0', px: rowsPx(PLUSHIE_ROWS, PLUSHIE, 12, 11) }], 12, 11);
  makeSheet(scene, 'heart', [{ name: 'idle_0', px: rowsPx(HEART_ROWS, HEART, 7, 6) }], 7, 6);

  for (const [key, p] of Object.entries(PORTRAITS)) {
    if (!p.file) makePortraitPlaceholder(scene, key, p);
  }
}

// Walk animations: <texture>_walk_<dir>. Character.js plays them and shows <dir>_0 when standing.
export function createAnimations(scene) {
  const add = (key, sheet, frames, rate) => {
    if (scene.anims.exists(key)) return;
    scene.anims.create({ key, frames: frames.map((frame) => ({ key: sheet, frame })), frameRate: rate, repeat: -1 });
  };
  for (const who of ['diana', 'stefan']) {
    add(`${who}_walk_down`, who, ['down_1', 'down_0', 'down_2', 'down_0'], 8);
    add(`${who}_walk_up`, who, ['up_1', 'up_0', 'up_2', 'up_0'], 8);
    add(`${who}_walk_side`, who, ['side_1', 'side_2', 'side_3', 'side_4'], 8);
  }
  add('snowy_walk_side', 'snowy', ['side_1', 'side_2', 'side_3', 'side_2'], 10);
  add('snowy_chef_walk_side', 'snowy_chef', ['side_1', 'side_2', 'side_3', 'side_2'], 10);
}
