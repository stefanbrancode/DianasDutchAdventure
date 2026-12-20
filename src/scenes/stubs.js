// Placeholder version of the ending (see StubScene.js), until it is built.

import { StubScene } from './StubScene.js';
import { Character } from '../objects/Character.js';
import { arenaLayout } from '../data/layout.js';
import { addOccluder } from '../systems/occluder.js';
import { clearCheckpoint } from '../systems/save.js';
import { textStyle } from '../config.js';
import { makeMagpieTextures } from '../systems/boss/magpieArt.js';

export const EndingStub = new StubScene({
  key: 'Ending',
  title: 'SCENE 7: ENDING',
  note: 'Placeholder ending',
  bg: 'bg_arena',
  snow: true,
  dialogues: ['ending'],
  setup(scene, run) {
    const A = arenaLayout();
    scene.plushieFell = false;
    scene.plushie = scene.add.image(A.plushie.x, A.plushie.y, 'plushie').setDepth(-500);
    addOccluder(scene, 'bg_arena', A.tree);
    const diana = new Character(scene, 478, 250, 'diana');
    diana.face('side', false);
    new Character(scene, 440, 256, 'stefan').face('side', false);
    scene.add.image(398, 262, 'snowy', 'side_0').setOrigin(0.5, 1).setDepth(262);
    // The defeated Magpie: on its back, dazed, covered in bitterballen.
    makeMagpieTextures(scene);
    const m = scene.add.image(250, 236, 'magpie_big', 'crash_0_c').setOrigin(0.5, 1).setDepth(236);
    scene.tweens.add({ targets: m, angle: { from: -2, to: 2 }, yoyo: true, repeat: -1, duration: 700, ease: 'Sine.easeInOut' });
    scene.time.delayedCall(600, run);
  },
  onEvent(scene, name) {
    if (name !== 'plushie_falls' || !scene.plushie || scene.plushieFell) return;
    scene.plushieFell = true; // falls once, however fast the dialogue is clicked through
    scene.tweens.killTweensOf(scene.plushie);
    scene.plushie.setDepth(300);
    const land = arenaLayout().plushieLanding;
    scene.tweens.add({ targets: scene.plushie, x: land.x, y: land.y, angle: 360, duration: 1400, ease: 'Bounce.easeOut' });
  },
  onFinish(scene) {
    clearCheckpoint();
    const overlay = scene.add.rectangle(0, 0, 640, 360, 0x000000, 1).setOrigin(0).setScrollFactor(0).setDepth(9500).setAlpha(0);
    scene.tweens.add({ targets: overlay, alpha: 1, duration: 1200, onComplete: () => showEndCard(scene) });
  },
  next: 'Title',
});

// ---------------------------------------------------------------- Final card
// Background: three frames art/processed/ending_1..3.png (made by tools/process_ending.py from
// the user's art/raw/Final_new_1..3.png), played 1-2-3-2 so the characters bob. The text sits in a
// dark band at the bottom, below the characters.
const END_CARD = {
  line1: 'Multumesc pentru inca un an frumos',
  line2: 'Craciun fericit!',
  y: 324, // centre of the band
  band: 0.6, // darkness of the band behind the text (0 = none)
  bobMs: [320, 180, 320, 180], // frame times for 1, 2, 3, 2
};

function showEndCard(scene) {
  const D = 9600;
  const fix = (o, d) => o.setScrollFactor(0).setDepth(D + d);
  if (!scene.anims.exists('ending_bob')) {
    const keys = ['ending_1', 'ending_2', 'ending_3', 'ending_2'];
    scene.anims.create({
      key: 'ending_bob',
      frames: keys.map((key, i) => ({ key, duration: END_CARD.bobMs[i] })),
      frameRate: 1000, // per-frame durations above do the timing
      repeat: -1,
    });
  }
  const bg = fix(scene.add.sprite(0, 0, 'ending_1').setOrigin(0), 0);
  bg.setAlpha(0).play('ending_bob');
  scene.tweens.add({ targets: bg, alpha: 1, duration: 1500 });

  const y = END_CARD.y;
  const band = fix(scene.add.rectangle(320, y, 640, 72, 0x0a0614, END_CARD.band), 2);
  const style = (size, color) => textStyle(size, color, { stroke: '#2a1630', strokeThickness: 6 });
  const l1 = fix(scene.add.text(320, y - 16, END_CARD.line1, style(16, '#ffffff')).setOrigin(0.5), 10);
  const l2 = fix(scene.add.text(320, y + 14, END_CARD.line2, style(24, '#ffd27f')).setOrigin(0.5), 10);
  // The "<3": a pixel heart after the first line, and one each side of "Craciun fericit!".
  const h1 = fix(scene.add.image(l1.x + l1.width / 2 + 14, y - 16, 'heart').setScale(2), 10);
  const hl = fix(scene.add.image(l2.x - l2.width / 2 - 20, y + 14, 'heart').setScale(3), 10);
  const hr = fix(scene.add.image(l2.x + l2.width / 2 + 20, y + 14, 'heart').setScale(3), 10);
  [band, l1, h1, l2, hl, hr].forEach((o) => o.setAlpha(0));

  // Fade in line by line.
  scene.tweens.add({ targets: band, alpha: 1, duration: 800, delay: 1500 });
  scene.tweens.add({ targets: [l1, h1], alpha: 1, duration: 900, delay: 2000 });
  scene.tweens.add({ targets: l2, alpha: 1, scale: { from: 0.6, to: 1 }, duration: 900, delay: 3300, ease: 'Back.easeOut' });
  scene.tweens.add({ targets: [hl, hr], alpha: 1, duration: 600, delay: 4100 });
  scene.tweens.add({ targets: [hl, hr], scale: 3.6, duration: 450, yoyo: true, repeat: -1, delay: 4700, ease: 'Sine.easeInOut' });

  // Little hearts floating up at the sides, clear of the characters.
  scene.time.addEvent({
    delay: 500,
    startAt: -3000,
    loop: true,
    callback: () => {
      const x = Phaser.Math.RND.pick([Phaser.Math.Between(20, 160), Phaser.Math.Between(480, 620)]);
      const h = fix(scene.add.image(x, 290, 'heart'), 4);
      h.setScale(Phaser.Math.Between(1, 2)).setAlpha(0.9);
      scene.tweens.add({
        targets: h,
        y: Phaser.Math.Between(40, 140),
        x: x + Phaser.Math.Between(-25, 25),
        alpha: 0,
        duration: Phaser.Math.Between(3500, 6000),
        onComplete: () => h.destroy(),
      });
    },
  });

  scene.time.delayedCall(6500, () => {
    scene.ready = true;
    const p = scene.setPrompt('Press ENTER').setDepth(D + 20).setVisible(true);
    p.setPosition(640 - p.width - 8, 6); // top-right corner, clear of the text band
  });
}
