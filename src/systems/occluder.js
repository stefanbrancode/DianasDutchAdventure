// Lets characters walk BEHIND something that is baked into a background image (the Christmas
// trees). The part of the background inside `polygon` is copied into its own texture and drawn
// again on top, at the same spot, with depth = baseY. Characters use depth = feet y, so feet
// above the base line are drawn behind the cut-out and feet below it in front.
// Collision is separate (blockers in layout.js); this only handles drawing order.
//
//   addOccluder(scene, 'bg_arena', A.tree);                          // tree: { polygon, baseY }
//   addOccluder(scene, 'bg_kibbeling_shop', K.tree, { x: 186, y: 0 }); // background drawn at an offset
//
// The polygon is in the background image's own pixels. Pixels whose centre is inside it are
// kept, the rest are transparent, so the edge stays pixel-sharp.

export function addOccluder(scene, bgKey, { polygon, baseY }, offset = { x: 0, y: 0 }) {
  if (!polygon || !scene.textures.exists(bgKey)) return null;
  const xs = polygon.map((p) => p[0]);
  const ys = polygon.map((p) => p[1]);
  const bx = Math.floor(Math.min(...xs));
  const by = Math.floor(Math.min(...ys));
  const w = Math.ceil(Math.max(...xs)) - bx;
  const h = Math.ceil(Math.max(...ys)) - by;

  // Textures are shared by the whole game: build each cut-out once.
  const key = `occluder_${bgKey}_${polygon.flat().join('_')}`;
  if (!scene.textures.exists(key)) {
    const src = scene.textures.get(bgKey).getSourceImage();
    const tex = scene.textures.createCanvas(key, w, h);
    const ctx = tex.getContext();
    ctx.drawImage(src, bx, by, w, h, 0, 0, w, h);
    const img = ctx.getImageData(0, 0, w, h);
    const shape = new Phaser.Geom.Polygon(polygon.flat());
    for (let y = 0; y < h; y++) {
      for (let x = 0; x < w; x++) {
        if (!Phaser.Geom.Polygon.Contains(shape, bx + x + 0.5, by + y + 0.5)) img.data[(y * w + x) * 4 + 3] = 0;
      }
    }
    ctx.putImageData(img, 0, 0);
    tex.refresh();
  }

  // -0.5: feet exactly on the base line count as in front.
  return scene.add
    .image(offset.x + bx, offset.y + by, key)
    .setOrigin(0)
    .setDepth(offset.y + baseY - 0.5);
}
