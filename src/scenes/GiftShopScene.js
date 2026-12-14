// Scene 1: Christmas shopping. Diana walks around the gift shop, talks to Stefan, the
// Magpie crashes in through the window and steals him, then Diana leaves through the door.

import { GameScene } from './GameScene.js';
import { Character } from '../objects/Character.js';
import { controls } from '../systems/controls.js';
import { makeStandTest, rectContains } from '../systems/walk.js';
import { giftShopLayout } from '../data/layout.js';
import { addOccluder } from '../systems/occluder.js';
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
    this.talked = false; // the conversation (and so the kidnapping) can only start once
    this.magpie = null;

    this.add.image(0, 0, 'bg_gift_shop').setOrigin(0).setDepth(-1000);
    addOccluder(this, 'bg_gift_shop', L.tree); // walk behind the Christmas tree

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

  // Both cutscene steps run at most once per visit, whatever order or speed the dialogue
  // events arrive in, and every tween callback works on its own Magpie (never this.magpie,
  // which could point at another one by the time the callback runs).
  magpieCrashesIn() {
    if (this.magpie) return;
    const W = this.L.window;
    this.cameras.main.shake(300, 0.01);
    this.cameras.main.flash(250, 255, 255, 255);
    const m = (this.magpie = this.add.image(W.x, W.y, 'magpie').setScale(2).setOrigin(0.5, 1).setDepth(500));
    // Swoops down from the window and hovers above Stefan, flapping.
    this.tweens.add({
      targets: m,
      x: this.stefan.x - 16,
      y: this.stefan.y - 40,
      duration: 700,
      ease: 'Quad.easeIn',
      onComplete: () => {
        if (this.kidnapped) return;
        this.tweens.add({ targets: m, y: m.y - 4, yoyo: true, repeat: -1, duration: 350, ease: 'Sine.easeInOut' });
      },
    });
    this.tweens.add({ targets: m, scaleY: 1.8, yoyo: true, repeat: -1, duration: 180, delay: 700 });
    this.diana.face('side', false);
  }

  magpieTakesStefan() {
    if (this.kidnapped) return;
    if (!this.magpie) this.magpieCrashesIn();
    const W = this.L.window;
    const m = this.magpie;
    const stefan = this.stefan;
    this.kidnapped = true;
    this.tweens.killTweensOf(m);
    this.tweens.killTweensOf(stefan);
    m.setScale(2);
    this.tweens.add({ targets: m, scaleY: 1.8, yoyo: true, repeat: -1, duration: 150 });
    this.tweens.add({
      targets: m,
      x: stefan.x,
      y: stefan.y - 22,
      duration: 400,
      onComplete: () => {
        m.setDepth(1000);
        stefan.setDepth(999);
        this.tweens.add({
          targets: m,
          x: W.x,
          y: -20,
          duration: 1200,
          ease: 'Quad.easeIn',
          // Gone through the window: remove it (next tick, not from inside its own tween).
          onComplete: () => this.time.delayedCall(0, () => {
            this.tweens.killTweensOf(m);
            m.destroy();
          }),
        });
        this.tweens.add({
          targets: stefan,
          x: W.x,
          y: 2,
          angle: 30,
          duration: 1200,
          ease: 'Quad.easeIn',
          onComplete: () => {
            stefan.setVisible(false);
            this.showHint('Chase the Magpie! Leave through the door.', 5000);
          },
        });
      },
    });
  }

  update(time, delta) {
    if (this.checkPause()) return;

    const canTalk = !this.talked && !this.kidnapped && !this.busy && this.nearStefan();
    this.talkHint.setVisible(canTalk).setPosition(this.stefan.x, this.stefan.y - 32);

    if (this.busy) {
      this.diana.walk(0, 0, delta);
      return;
    }

    const a = controls.axis('diana');
    this.diana.walk(a.x, a.y, delta, this.kidnapped ? this.canStandAfter : this.canStand);

    if (canTalk && controls.justPressed('confirm')) {
      controls.consume('confirm');
      this.talked = true;
      this.talkHint.setVisible(false);
      this.diana.face('side', this.diana.x > this.stefan.x);
      this.dialogue.play('gift_shop_opening', () => this.dialogue.play('magpie_kidnapping'));
      return;
    }

    if (this.kidnapped && rectContains(this.L.exit, this.diana.x, this.diana.y)) this.goTo('BikeStreet');
  }
}
