// Scene 1: Christmas shopping. Diana walks around the gift shop, talks to Stefan, the
// Magpie crashes in through the window and steals him, then Diana leaves through the door.

import { GameScene } from './GameScene.js';
import { Character } from '../objects/Character.js';
import { controls } from '../systems/controls.js';
import { makeStandTest, rectContains } from '../systems/walk.js';
import { giftShopLayout } from '../data/layout.js';
import { textStyle } from '../config.js';

const TALK_DISTANCE = 30;

export class GiftShopScene extends GameScene {
  constructor() {
    super('GiftShop');
  }

  create(data) {
    this.initBase(data);
    const L = (this.L = giftShopLayout());
    this.kidnapped = false;

    this.add.image(0, 0, 'bg_gift_shop').setOrigin(0).setDepth(-1000);

    this.diana = new Character(this, data.startX ?? L.dianaStart.x, data.startY ?? L.dianaStart.y, 'diana', { speed: 80 });
    this.stefan = new Character(this, L.stefan.x, L.stefan.y, 'stefan');
    this.stefan.face('side', true);

    const stefanBlock = { x: L.stefan.x - 7, y: L.stefan.y - 6, w: 14, h: 8 };
    this.blockersWithStefan = [...L.obstacles, stefanBlock];
    this.canStand = makeStandTest({ rect: L.walk, blockers: this.blockersWithStefan });
    this.canStandAfter = makeStandTest({ rect: L.walk, blockers: L.obstacles });

    this.talkHint = this.add
      .text(0, 0, 'ENTER: talk', textStyle(8, '#ffffff', { stroke: '#000000', strokeThickness: 3 }))
      .setOrigin(0.5, 1)
      .setDepth(9000)
      .setVisible(false);

    this.showHint('ARROWS: walk   Talk to Stefan');
    this.runTestHooks();
  }

  nearStefan() {
    return Phaser.Math.Distance.Between(this.diana.x, this.diana.y, this.stefan.x, this.stefan.y) < TALK_DISTANCE;
  }

  onDialogueEvent(name) {
    if (name === 'magpie_crashes_in') this.magpieCrashesIn();
    if (name === 'magpie_takes_stefan') this.magpieTakesStefan();
  }

  magpieCrashesIn() {
    const W = this.L.window;
    this.cameras.main.shake(300, 0.01);
    this.cameras.main.flash(250, 255, 255, 255);
    this.magpie = this.add.image(W.x, W.y, 'magpie').setScale(2).setOrigin(0.5, 1).setDepth(500);
    // Swoops down from the window and hovers above Stefan, flapping.
    this.tweens.add({
      targets: this.magpie,
      x: this.stefan.x - 16,
      y: this.stefan.y - 40,
      duration: 700,
      ease: 'Quad.easeIn',
      onComplete: () => {
        this.tweens.add({ targets: this.magpie, y: this.magpie.y - 4, yoyo: true, repeat: -1, duration: 350, ease: 'Sine.easeInOut' });
      },
    });
    this.tweens.add({ targets: this.magpie, scaleY: 1.8, yoyo: true, repeat: -1, duration: 180, delay: 700 });
    this.diana.face('side', false);
  }

  magpieTakesStefan() {
    const W = this.L.window;
    this.kidnapped = true;
    this.tweens.killTweensOf(this.magpie);
    this.magpie.setScale(2);
    this.tweens.add({ targets: this.magpie, scaleY: 1.8, yoyo: true, repeat: -1, duration: 150 });
    this.tweens.add({
      targets: this.magpie,
      x: this.stefan.x,
      y: this.stefan.y - 22,
      duration: 400,
      onComplete: () => {
        this.magpie.setDepth(1000);
        this.stefan.setDepth(999);
        this.tweens.add({ targets: [this.magpie], x: W.x, y: -20, duration: 1200, ease: 'Quad.easeIn' });
        this.tweens.add({
          targets: [this.stefan],
          x: W.x,
          y: 2,
          angle: 30,
          duration: 1200,
          ease: 'Quad.easeIn',
          onComplete: () => {
            this.stefan.setVisible(false);
            this.showHint('Chase the Magpie! Leave through the door.', 5000);
          },
        });
      },
    });
  }

  update(time, delta) {
    if (this.checkPause()) return;

    const canTalk = !this.kidnapped && !this.busy && this.nearStefan();
    this.talkHint.setVisible(canTalk).setPosition(this.stefan.x, this.stefan.y - 32);

    if (this.busy) {
      this.diana.walk(0, 0, delta);
      return;
    }

    const a = controls.axis('diana');
    this.diana.walk(a.x, a.y, delta, this.kidnapped ? this.canStandAfter : this.canStand);

    if (canTalk && controls.justPressed('confirm')) {
      controls.consume('confirm');
      this.diana.face('side', this.diana.x > this.stefan.x);
      this.dialogue.play('gift_shop_opening', () => this.dialogue.play('magpie_kidnapping'));
      return;
    }

    if (this.kidnapped && rectContains(this.L.exit, this.diana.x, this.diana.y)) this.goTo('BikeStreet');
  }
}
