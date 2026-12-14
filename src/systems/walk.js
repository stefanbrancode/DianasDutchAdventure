// Collision helpers for walking around a background image.
// The test checks a character's feet: a short horizontal line of `halfWidth` px each side.

export function rectContains(r, x, y) {
  return x >= r.x && x <= r.x + r.w && y >= r.y && y <= r.y + r.h;
}

// area: { polygon: [[x,y],...] } and/or { rect: {x,y,w,h} }; blockers: list of rects.
export function makeStandTest({ polygon = null, rect = null, blockers = [], halfWidth = 5 }) {
  const poly = polygon ? new Phaser.Geom.Polygon(polygon.flat()) : null;
  return (x, y) => {
    for (const px of [x - halfWidth, x + halfWidth]) {
      if (poly && !Phaser.Geom.Polygon.Contains(poly, px, y)) return false;
      if (rect && !rectContains(rect, px, y)) return false;
    }
    for (const b of blockers) {
      if (x + halfWidth > b.x && x - halfWidth < b.x + b.w && y > b.y && y < b.y + b.h) return false;
    }
    return true;
  };
}
