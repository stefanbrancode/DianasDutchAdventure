// Positions and walkable areas per scene, in game pixels (640x360 screens).
// Values come from art/processed/meta.json (measured by the art pipeline) when present,
// with fallbacks so the game still runs without it.

let meta = null;

export function setArtMeta(m) {
  meta = m || null;
}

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

export function arenaLayout() {
  const a = (meta && meta.arena) || {};
  const blockers = [
    rect(a.tree_canopy_block, { x: 505, y: 185, w: 92, h: 42 }),
    rect(a.tree_trunk, { x: 538, y: 205, w: 20, h: 24 }),
  ];
  if (a.lamp_posts && a.lamp_posts[0]) blockers.push(rect(a.lamp_posts[0]));
  else blockers.push({ x: 37, y: 258, w: 11, h: 14 });
  for (const o of a.other_obstacles || []) if (o.name === 'barrel') blockers.push(rect(o));

  const nest = a.nest || { cx: 548, cy: 61 };
  return {
    polygon: a.walkable_polygon || [[5, 200], [128, 200], [140, 166], [635, 166], [635, 276], [140, 280], [90, 252], [5, 252]],
    blockers,
    plushie: { x: nest.cx, y: nest.cy - 5 },
    dianaStart: { x: 40, y: 230 },
    magpie: { x: 400, y: 212 },
    stefan: { x: 612, y: 268 },
  };
}

export function giftShopLayout() {
  const g = (meta && meta.gift_shop) || {};
  const walk = rect(g.walkable_rect, { x: 22, y: 130, w: 600, h: 186 });
  const obstacles = (g.obstacles || []).filter((o) => o.name !== 'back_shelves').map((o) => rect(o));
  const door = (g.door && g.door.exit_trigger) || { x: 294, y: 300, w: 50, h: 20 };
  return {
    walk,
    obstacles,
    exit: rect(door),
    window: g.window ? { x: g.window.cx, y: g.window.cy } : { x: 320, y: 60 },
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
