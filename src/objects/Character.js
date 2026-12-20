// A walking character (Diana, Stefan, Snowy). Origin is at the feet, depth follows y so
// characters further down the screen are drawn in front.
//
// Texture frames: <dir>_0 is standing, the walk animations are `<texture>_walk_<dir>` (see
// createAnimations in systems/sprites.js). Side art faces right; left = flipped.
// `sideOnly` characters (Snowy, or Diana on the canal) only use the side frames.
// Humans are 32 x 56 px, Snowy 28 x 24, all drawn at scale 1.

export class Character extends Phaser.GameObjects.Sprite {
  constructor(scene, x, y, key, { speed = 100, sideOnly = false } = {}) {
    super(scene, x, y, key, sideOnly ? 'side_0' : 'down_0');
    scene.add.existing(this);
    this.setOrigin(0.5, 1);
    this.sheet = key;
    this.speed = speed;
    this.sideOnly = sideOnly;
    this.dir = sideOnly ? 'side' : 'down';
    this.moving = false;
    this.setDepth(y);
  }

  // vx, vy: direction (-1..1). canStand(x, y): optional collision test for the feet.
  walk(vx, vy, deltaMs, canStand = null) {
    const moving = vx !== 0 || vy !== 0;
    if (moving) {
      const len = Math.hypot(vx, vy);
      const step = (this.speed * deltaMs) / 1000;
      const dx = (vx / len) * step;
      const dy = (vy / len) * step;
      if (canStand) {
        if (canStand(this.x + dx, this.y)) this.x += dx;
        if (canStand(this.x, this.y + dy)) this.y += dy;
      } else {
        this.x += dx;
        this.y += dy;
      }
      if (this.sideOnly || Math.abs(vx) >= Math.abs(vy)) {
        this.dir = 'side';
        if (vx !== 0) this.setFlipX(vx < 0);
      } else {
        this.dir = vy < 0 ? 'up' : 'down';
      }
    }
    this.setMoving(moving);
    this.setDepth(this.y);
  }

  setMoving(moving) {
    const anim = `${this.sheet}_walk_${this.dir}`;
    if (moving) {
      const current = this.anims.currentAnim;
      if (!this.anims.isPlaying || !current || current.key !== anim) this.play(anim);
    } else if (this.moving || this.anims.isPlaying) {
      this.anims.stop();
      this.setFrame(`${this.dir}_0`);
    }
    this.moving = moving;
  }

  face(dir, flipX = this.flipX) {
    this.dir = this.sideOnly ? 'side' : dir;
    this.setFlipX(flipX);
    this.anims.stop();
    this.setFrame(`${this.dir}_0`);
  }
}
