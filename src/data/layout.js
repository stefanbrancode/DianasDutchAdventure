// Positions and walkable areas per scene, in game pixels (640x360 screens).
// Values come from art/processed/meta.json (measured by the art pipeline) when present,
// with fallbacks so the game still runs without it.

let meta = null;

export function setArtMeta(m) {
  meta = m || null;
}

// Christmas trees baked into the backgrounds, cut out at runtime so characters can walk behind
// them (see systems/occluder.js). polygon: rough outline of canopy + presents/trunk, in the
// background image's pixels. baseY: feet above this line are drawn behind the tree, below it in
// front. Keep the polygon on or just inside the tree's edge: anything inside it covers a
// character standing behind the tree.
export const TREES = {
  arena: {
    // Background: art/processed/arena_wide.png. Traced just inside meta.json's
    // arena_wide.tree_outline_polygon: that outline is a loose hull which also takes in pavement,
    // wall and sky next to the tree (5-8 px each side), and those pixels would cover a character
    // standing beside the tree. arenaLayout() also cuts it off below the nest, so the plushie
    // in the nest is never covered.
    polygon: [
      [526, 94], [567, 94], [572, 110], [576, 122], [579, 132], [585, 142], [590, 152], [593, 165],
      [596, 180], [600, 192], [605, 206], [598, 214], [580, 218], [558, 220], [557, 227], [540, 227],
      [539, 220], [515, 218], [495, 214], [491, 206], [496, 192], [498, 180], [500, 165], [504, 152],
      [509, 142], [515, 132], [518, 122], [521, 110],
    ],
    baseY: 224, // where the trunk meets the snow
  },
  giftShop: {
    polygon: [
      [63, 50], [69, 50], [75, 58], [80, 68], [86, 82], [91, 98], [97, 112], [102, 124], [106, 132],
      [106, 152], [90, 161], [66, 161], [44, 158], [30, 155], [30, 134], [34, 122], [40, 106],
      [46, 90], [52, 72], [58, 58],
    ],
    baseY: 161, // bottom of the presents
    // Collision for the trunk and presents (replaces meta.json's bigger box, which reached up to
    // the back wall). Leaves a strip of floor behind the tree (feet y 130-138) to hide in.
    block: { x: 28, y: 138, w: 82, h: 23 },
  },
  kibbelingShop: {
    polygon: [
      [46, 140], [54, 140], [62, 150], [70, 168], [77, 186], [81, 198], [82, 206], [82, 220],
      [70, 226], [40, 226], [24, 222], [22, 206], [23, 196], [28, 184], [32, 168], [38, 150],
    ],
    baseY: 226, // bottom of the presents
  },
};

function rect(r, fallback) {
  return r && typeof r.x === 'number' ? { x: r.x, y: r.y, w: r.w, h: r.h } : fallback;
}

export function canalLayout() {
  const c = (meta && meta.canal) || {};
  return {
    width: 1280,
    feetY: c.recommended_walk_feet_y || 235,
    minX: 30,
    maxX: 1250,
    startX: 40,
    endX: 1240, // reaching this x fades to the boss arena
    snowyGap: 34,
    triggers: [
      { x: 320, id: 'canal_banter_1' },
      { x: 640, id: 'canal_banter_2' },
      { x: 960, id: 'canal_banter_3' },
    ],
  };
}

// Keeps the part of a polygon at or below y (one Sutherland-Hodgman clip step).
function clipBelow(polygon, y) {
  const out = [];
  for (let i = 0; i < polygon.length; i++) {
    const a = polygon[i];
    const b = polygon[(i + 1) % polygon.length];
    if (a[1] >= y) out.push(a);
    if (a[1] >= y !== b[1] >= y) {
      const t = (y - a[1]) / (b[1] - a[1]);
      out.push([Math.round(a[0] + t * (b[0] - a[0])), y]);
    }
  }
  return out;
}

// Boss arena (and the ending), background art/processed/arena_wide.png: a steeper view with a
// deeper floor. (art/processed/arena.png is the older, flatter version, no longer used.)
export function arenaLayout() {
  const a = (meta && meta.arena_wide) || {};
  const blockers = [
    rect(a.tree_base_block, { x: 520, y: 198, w: 56, h: 30 }),
    rect(a.tree_trunk, { x: 538, y: 208, w: 20, h: 22 }),
  ];
  // Lamp posts, low walls, planters and bollards. Most stand outside the walkable polygon;
  // the foreground lamp (bottom left) and the one right of the tree are inside it.
  const lamps = a.lamp_posts || [
    { x: 37, y: 258, w: 11, h: 14 },
    { x: 604, y: 139, w: 10, h: 12 },
  ];
  for (const o of [...lamps, ...(a.other_obstacles || [])]) blockers.push(rect(o));

  const nest = a.nest || { cx: 549, cy: 80, h: 26 };
  const nestBottom = Math.ceil(nest.cy + (nest.h || 26) / 2) + 1;
  return {
    polygon: a.walkable_polygon || [
      [5, 178], [40, 142], [100, 136], [225, 140], [232, 112], [432, 112], [440, 140], [635, 140],
      [635, 278], [140, 282], [88, 254], [5, 254],
    ],
    blockers,
    plushie: { x: nest.cx, y: nest.cy - 5 }, // sits in the nest
    plushieLanding: { x: nest.cx, y: 250 }, // ending: falls onto the snow in front of the tree
    tree: { ...TREES.arena, polygon: clipBelow(TREES.arena.polygon, nestBottom) },
    dianaStart: { x: 66, y: 214 }, // comes in from the canal street on the left, clear of the lamp post
    magpie: { x: 380, y: 196 },
    stefan: { x: 612, y: 266 },
  };
}

export function giftShopLayout() {
  const g = (meta && meta.gift_shop) || {};
  const walk = rect(g.walkable_rect, { x: 22, y: 130, w: 600, h: 186 });
  const tree = TREES.giftShop;
  const obstacles = (g.obstacles || [])
    .filter((o) => o.name !== 'back_shelves' && o.name !== 'christmas_tree_and_presents')
    .map((o) => rect(o));
  obstacles.push(tree.block);
  const door = (g.door && g.door.exit_trigger) || { x: 294, y: 300, w: 50, h: 20 };
  return {
    walk,
    obstacles,
    exit: rect(door),
    window: g.window ? { x: g.window.cx, y: g.window.cy } : { x: 320, y: 60 },
    tree,
    dianaStart: { x: 210, y: 175 },
    stefan: { x: 500, y: 232 },
  };
}

// Scene 2: rows of the street from the bottom (gift shop) to the top (kibbeling shop).
// type: sidewalk_start / sidewalk_goal / island (safe), bike / road (traffic), curb (just street).
const BIKE_STREET_ROWS = [
  ['sidewalk_start', 1000, 1060], ['bike', 935, 1000], ['curb', 925, 935], ['road', 862, 925],
  ['road', 805, 862], ['island', 778, 805], ['bike', 712, 778], ['curb', 700, 712], ['road', 646, 700],
  ['road', 592, 646], ['island', 555, 592], ['road', 508, 555], ['curb', 500, 508], ['bike', 442, 500],
  ['island', 400, 442], ['road', 338, 400], ['curb', 330, 338], ['bike', 262, 330],
  ['sidewalk_goal', 200, 262],
].map(([type, y0, y1]) => ({ type, y: [y0, y1] }));

// The street is twice as long as the art: tools/make_long_street.py stacks the traffic part
// (y 262-1000 of bike_street.png) twice, with a copy of the island at y 555-592 between them.
// Everything from y 1000 down moves by `shift`; the top half keeps its coordinates.
// long = false (dev setting) gives the original 10-lane street (bike_street.png).
const STREET_LONG = { traffic: [262, 1000], island: [555, 592] };

export function bikeStreetLayout(long = true) {
  const b = (meta && meta.bike_street) || {};
  const safeTypes = ['sidewalk_start', 'sidewalk_goal', 'island'];
  const base = (b.rows_bottom_to_top || BIKE_STREET_ROWS).map((r) => ({ type: r.type, y0: r.y[0], y1: r.y[1] }));
  const [t0, t1] = STREET_LONG.traffic;
  const islandH = STREET_LONG.island[1] - STREET_LONG.island[0];
  const shift = long ? islandH + (t1 - t0) : 0;
  const move = (r, d) => ({ ...r, y0: r.y0 + d, y1: r.y1 + d });
  const traffic = base.filter((r) => r.y0 >= t0 && r.y1 <= t1);
  const longRows = () => [
    ...base.filter((r) => r.y0 >= t1).map((r) => move(r, shift)), // start sidewalk
    ...traffic.map((r) => move(r, t1 + islandH - t0)), // second (lower) copy of the traffic
    { type: 'island', y0: t1, y1: t1 + islandH }, // resting spot between the two halves
    ...traffic, // first (upper) copy, as in the art
    ...base.filter((r) => r.y1 <= t0), // goal sidewalk
  ];
  const rows = (long ? longRows() : base).map((r) => ({ ...r, safe: safeTypes.includes(r.type) }));
  const trigger = (b.goal_door && b.goal_door.trigger) || { x: 300, y: 215, w: 48, h: 30 };
  const start = b.start_feet ? { x: b.start_feet.x, y: b.start_feet.y } : { x: 322, y: 1048 };
  return {
    width: 640,
    height: ((b.size && b.size[1]) || 1138) + shift,
    start: { x: start.x, y: start.y + shift },
    rows, // bottom to top
    goal: rect(trigger),
    door: b.goal_door ? { x: b.goal_door.x + b.goal_door.w / 2, y: b.goal_door.y } : { x: 324, y: 175 },
  };
}

// Scene 3. The shop image (268x536) is drawn at x = offsetX and the camera scrolls vertically.
// meta.json and the numbers below are in the image's pixels; everything returned is moved by
// offsetX into world pixels, except `tree` and `counterCover`, which addOccluder() gets in
// image pixels together with the offset.
export function kibbelingShopLayout() {
  const k = (meta && meta.kibbeling_shop) || {};
  const ox = 186; // the 268 px wide shop image is centred on the 640 px screen
  const move = (r) => ({ ...r, x: r.x + ox });
  const floor = rect(k.walkable_floor, { x: 21, y: 188, w: 227, h: 309 });
  const door = rect(k.door && k.door.exit_trigger, { x: 112, y: 482, w: 46, h: 15 });
  // Furniture, measured on the art: each box covers the whole drawn object (top of the table
  // or stool down to its feet), so Diana is never drawn over something she stands behind.
  // Replaces meta.json's obstacles, which miss the front stools and block the floor behind the tree.
  const obstacles = [
    { x: 21, y: 203, w: 63, h: 25 }, // presents under the tree (leaves a strip behind the tree to hide in)
    { x: 21, y: 292, w: 45, h: 57 }, // upper left table + chair
    { x: 66, y: 317, w: 23, h: 37 }, // its right stool
    { x: 31, y: 331, w: 24, h: 38 }, // its front stool
    { x: 21, y: 386, w: 45, h: 54 }, // lower left table + chair
    { x: 66, y: 412, w: 23, h: 38 }, // its right stool
    { x: 31, y: 426, w: 24, h: 38 }, // its front stool
    { x: 221, y: 248, w: 27, h: 161 }, // bar table on the right wall + the bin below it
    { x: 198, y: 271, w: 24, h: 78 }, // the two bar stools
    { x: 182, y: 462, w: 27, h: 35 }, // umbrella stand
    { x: 208, y: 435, w: 40, h: 62 }, // coat rack
  ].map(move);
  // Snowy stands behind the counter in the free spot right of the cash register (meta.json's
  // spot between the display case and the register is too narrow for his sprite). His feet
  // ('snowy_chef', 28 x 34) are 6 px below the counter's back edge (y 144), so the counter
  // hides his legs and only his hat, head and shoulders show.
  const snowy = { x: 192 + ox, y: 150 };
  return {
    offsetX: ox,
    height: 536,
    walk: move(floor),
    obstacles,
    exit: move(door),
    talk: { x: snowy.x - 48, y: 186, w: 96, h: 26 }, // the floor in front of the counter near Snowy
    dianaTalk: { x: snowy.x - 14, y: 198 }, // where Diana steps to for the conversation
    snowy,
    dianaStart: { x: 134 + ox, y: 490 }, // just inside the door
    tree: TREES.kibbelingShop,
    // The strip of counter in front of Snowy, redrawn over him (depth just under the floor).
    counterCover: { polygon: [[174, 144], [212, 144], [212, 187], [174, 187]], baseY: 187 },
  };
}
