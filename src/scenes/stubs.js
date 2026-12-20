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
    // Final card: "Merry Christmas Diana <3"
    clearCheckpoint();
    const overlay = scene.add.rectangle(0, 0, 640, 360, 0x000000, 1).setOrigin(0).setScrollFactor(0).setDepth(9500).setAlpha(0);
    scene.tweens.add({
      targets: overlay,
      alpha: 1,
      duration: 900,
      onComplete: () => {
        const bg = scene.add.image(0, 0, 'bg_title').setOrigin(0).setDepth(9600).setScrollFactor(0);
        scene.add.rectangle(0, 0, 640, 360, 0x0a0614, 0.35).setOrigin(0).setDepth(9601).setScrollFactor(0);
        new Snowfall(scene, { count: 140, depth: 9700 });
        const msg = scene.add
          .text(320, 150, 'Merry Christmas Diana', textStyle(16, '#ffffff', { stroke: '#2a1630', strokeThickness: 6 }))
          .setOrigin(0.5)
          .setDepth(9800)
          .setScrollFactor(0);
        scene.add.image(320, 182, 'heart').setScale(4).setDepth(9800).setScrollFactor(0);
        scene.add.image(msg.x - msg.width / 2 - 16, 150, 'heart').setScale(2).setDepth(9800).setScrollFactor(0);
        scene.add.image(msg.x + msg.width / 2 + 16, 150, 'heart').setScale(2).setDepth(9800).setScrollFactor(0);
        bg.setAlpha(0);
        scene.tweens.add({ targets: bg, alpha: 1, duration: 600 });
        scene.time.delayedCall(2500, () => {
          scene.ready = true;
          scene.setPrompt('Press ENTER').setDepth(9900).setVisible(true);
        });
      },
    });
  },
  next: 'Title',
});
