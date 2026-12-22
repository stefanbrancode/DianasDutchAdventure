// Loads all images, draws the placeholder sprites, then starts the title screen
// (or the scene named in the URL, e.g. index.html?scene=Canal).

import { generateTextures, createAnimations } from '../systems/sprites.js';
import { PORTRAITS, portraitTextureKey } from '../data/portraits.js';
import { setArtMeta } from '../data/layout.js';
import { textStyle } from '../config.js';

const BACKGROUNDS = {
  bg_title: 'art/processed/title_bg.png',
  bg_canal: 'art/processed/canal.png',
  bg_arena: 'art/processed/arena_wide.png', // arena.png is the older, flatter version (unused)
  bg_gift_shop: 'art/processed/gift_shop.png',
  bg_gift_shop_shattered: 'art/processed/gift_shop_shattered.png', // after the Magpie crashes in
  bg_bike_street: 'art/processed/bike_street_long.png', // doubled by tools/make_long_street.py
  bg_bike_street_short: 'art/processed/bike_street.png', // 10 lanes (dev setting 'Long street' off)
  bg_kibbeling_shop: 'art/processed/kibbeling_shop.png',
  // Final card: three frames that bob (tools/process_ending.py)
  ending_1: 'art/processed/ending_1.png',
  ending_2: 'art/processed/ending_2.png',
  ending_3: 'art/processed/ending_3.png',
};

export class PreloadScene extends Phaser.Scene {
  constructor() {
    super('Preload');
  }

  preload() {
    const barW = 300;
    const x = 320 - barW / 2;
    this.add.text(320, 160, 'LOADING...', textStyle(8)).setOrigin(0.5);
    const frame = this.add.graphics();
    frame.lineStyle(2, 0xffffff, 1).strokeRect(x - 2, 178, barW + 4, 12);
    const bar = this.add.graphics();
    this.load.on('progress', (v) => {
      bar.clear().fillStyle(0xff9ccc, 1).fillRect(x, 180, barW * v, 8);
    });

    for (const [key, path] of Object.entries(BACKGROUNDS)) this.load.image(key, path);
    this.load.json('artMeta', 'art/processed/meta.json');
    for (const [key, p] of Object.entries(PORTRAITS)) {
      if (p.file) this.load.image(portraitTextureKey(key), p.file);
    }
  }

  create() {
    setArtMeta(this.cache.json.get('artMeta'));
    generateTextures(this);
    createAnimations(this);

    const params = new URLSearchParams(window.location.search);
    const target = params.get('scene');
    if (target && this.scene.manager.keys[target]) {
      this.scene.start(target, {
        testDialogue: params.get('dialogue'),
        testPause: params.has('pause'),
        startX: params.has('x') ? Number(params.get('x')) : undefined,
        startY: params.has('y') ? Number(params.get('y')) : undefined,
        returnTo: 'Title',
      });
    } else {
      this.scene.start('Title');
    }
  }
}
