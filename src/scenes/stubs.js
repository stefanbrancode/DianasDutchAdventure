// Placeholder versions of scenes that are not built yet (see StubScene.js).
// Replace each one with a real scene class as the milestones get done.

import { StubScene } from './StubScene.js';
import { Character } from '../objects/Character.js';
import { bikeStreetLayout, arenaLayout, kibbelingShopLayout } from '../data/layout.js';
import { addOccluder } from '../systems/occluder.js';
import { controls } from '../systems/controls.js';
import { clearCheckpoint } from '../systems/save.js';
import { Snowfall } from '../systems/snow.js';
import { textStyle } from '../config.js';

export const BikeStreetStub = new StubScene({
  key: 'BikeStreet',
  title: 'SCENE 2: BIKE CROSSING',
  note: 'Minigame comes in a later milestone',
  bg: 'bg_bike_street',
  snow: true,
  dialogues: ['bike_street_end'],
  setup(scene, run) {
    const L = bikeStreetLayout();
    const cam = scene.cameras.main;
    cam.setBounds(0, 0, 640, L.height);
    cam.scrollY = L.height - 360;
    const diana = new Character(scene, L.start.x, L.start.y, 'diana');
    diana.face('up');
    // Preview the whole street: pan from the gift shop up to the kibbeling shop.
    scene.tweens.add({
      targets: cam,
      scrollY: 0,
      delay: 600,
      duration: 5000,
      ease: 'Sine.easeInOut',
      onComplete: () => {
        diana.setPosition(322, 250);
        run();
      },
    });
  },
});

export const KibbelingShopStub = new StubScene({
  key: 'KibbelingShop',
  title: 'SCENE 3: KIBBELING SHOP',
  note: 'Walking in comes in a later milestone',
  dialogues: ['kibbeling_snowy'],
  setup(scene, run) {
    // The shop image is a tall, narrow room (268x536) centred on the screen; the camera scrolls up.
    const K = kibbelingShopLayout();
    const ox = K.offsetX;
    const hasBg = scene.textures.exists('bg_kibbeling_shop');
    if (hasBg) {
      scene.add.image(ox, 0, 'bg_kibbeling_shop').setOrigin(0).setDepth(-900);
      addOccluder(scene, 'bg_kibbeling_shop', K.tree, { x: ox, y: 0 });
    }
    const cam = scene.cameras.main;
    cam.setBounds(0, 0, 640, hasBg ? 536 : 360);
    cam.scrollY = hasBg ? 536 - 360 : 0;
    scene.add.image(ox + 146, 142, 'snowy', 'side_0').setOrigin(0.5, 1).setFlipX(true).setDepth(142);
    const diana = new Character(scene, ox + 134, 490, 'diana');
    diana.face('up');
    scene.tweens.add({ targets: diana, y: 200, delay: 500, duration: 3000, onStart: () => diana.play('diana_walk_up') });
    scene.tweens.add({
      targets: cam,
      scrollY: 0,
      delay: 500,
      duration: 3000,
      onComplete: () => {
        diana.face('up');
        run();
      },
    });
  },
});

export const CatchGameStub = new StubScene({
  key: 'CatchGame',
  title: 'SCENE 4: CATCH THE KIBBELING',
  note: 'Minigame comes in a later milestone',
  dialogues: ['catch_win'],
  setup(scene, run) {
    scene.add.image(300, 150, 'snowy', 'side_0').setScale(3);
    scene.add.image(350, 150, 'diana', 'down_0').setScale(3);
    scene.time.delayedCall(400, run);
  },
});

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
    const diana = new Character(scene, 470, 250, 'diana');
    diana.face('side', false);
    new Character(scene, 440, 256, 'stefan').face('side', false);
    scene.add.image(410, 262, 'snowy', 'side_0').setOrigin(0.5, 1).setDepth(262);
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
