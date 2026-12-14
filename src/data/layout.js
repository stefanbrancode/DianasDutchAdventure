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
    snowyGap: 24,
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

export function bikeStreetLayout() {
  const b = (meta && meta.bike_street) || {};
  return {
    height: 1138,
    start: b.start_feet ? { x: b.start_feet.x, y: b.start_feet.y } : { x: 322, y: 1048 },
  };
}

export function kibbelingShopLayout() {
  return {
    offsetX: 186, // the 268 px wide shop image is centred on the 640 px screen
    tree: TREES.kibbelingShop,
  };
}
