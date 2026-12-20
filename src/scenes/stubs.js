// Placeholder version of the ending (see StubScene.js), until it is built.

import { StubScene } from './StubScene.js';
import { Character } from '../objects/Character.js';
import { arenaLayout } from '../data/layout.js';
import { addOccluder } from '../systems/occluder.js';
import { clearCheckpoint } from '../systems/save.js';
import { Snowfall } from '../systems/snow.js';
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
// Background: art/processed/ending.png (640x360). Move the text with END_CARD if it covers
// something in the picture.
const END_CARD = {
  line1: 'Multumesc pentru inca un an frumos',
  line2: 'Craciun fericit!',
  y: 120, // centre of the text block
  band: 0.45, // darkness of the band behind the text (0 = none)
};

function showEndCard(scene) {
  const D = 9600;
  const fix = (o, d) => o.setScrollFactor(0).setDepth(D + d);
  const bg = fix(scene.add.image(0, 0, 'bg_ending').setOrigin(0), 0);
  bg.setDisplaySize(640, 360).setAlpha(0);
  scene.tweens.add({ targets: bg, alpha: 1, duration: 1500 });
  new Snowfall(scene, { count: 140, depth: D + 5 });

  const y = END_CARD.y;
  const band = fix(scene.add.rectangle(320, y, 640, 92, 0x0a0614, END_CARD.band), 2).setAlpha(0);
  const style = (size, color) => textStyle(size, color, { stroke: '#2a1630', strokeThickness: 6 });
  const l1 = fix(scene.add.text(320, y - 18, END_CARD.line1, style(16, '#ffffff')).setOrigin(0.5), 10);
  const l2 = fix(scene.add.text(320, y + 22, END_CARD.line2, style(24, '#ffd27f')).setOrigin(0.5), 10);
  // The "<3": a pixel heart after the first line, a beating one under the card.
  const h1 = fix(scene.add.image(l1.x + l1.width / 2 + 16, y - 18, 'heart').setScale(2), 10);
  const big = fix(scene.add.image(320, y + 66, 'heart').setScale(5), 10);
  const parts = [band, l1, h1, l2, big];
  parts.forEach((o) => o.setAlpha(0));

  // Fade in line by line.
  scene.tweens.add({ targets: band, alpha: 1, duration: 800, delay: 1200 });
  scene.tweens.add({ targets: [l1, h1], alpha: 1, duration: 900, delay: 1700 });
  scene.tweens.add({
    targets: l2,
    alpha: 1,
    scale: { from: 0.6, to: 1 },
    duration: 900,
    delay: 3000,
    ease: 'Back.easeOut',
  });
  scene.tweens.add({ targets: big, alpha: 1, duration: 700, delay: 4000 });
  scene.tweens.add({ targets: big, scale: 5.8, duration: 500, yoyo: true, repeat: -1, delay: 4700, ease: 'Sine.easeInOut' });
  scene.tweens.add({ targets: l2, angle: { from: -2, to: 2 }, duration: 1400, yoyo: true, repeat: -1, delay: 3900, ease: 'Sine.easeInOut' });

  // Little hearts floating up from the bottom.
  scene.time.addEvent({
    delay: 450,
    startAt: -3500,
    loop: true,
    callback: () => {
      const h = fix(scene.add.image(Phaser.Math.Between(30, 610), 372, 'heart'), 4);
      h.setScale(Phaser.Math.Between(1, 3)).setAlpha(0.85);
      scene.tweens.add({
        targets: h,
        y: Phaser.Math.Between(-20, 160),
        x: h.x + Phaser.Math.Between(-40, 40),
        alpha: 0,
        duration: Phaser.Math.Between(4000, 7000),
        onComplete: () => h.destroy(),
      });
    },
  });

  scene.time.delayedCall(6500, () => {
    scene.ready = true;
    scene.setPrompt('Press ENTER').setDepth(D + 20).setVisible(true);
  });
}
