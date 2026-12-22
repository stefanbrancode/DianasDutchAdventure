// Scene 1: Christmas shopping. Diana walks around the gift shop, talks to Stefan, the
// Magpie crashes in through the window and steals him, then Diana leaves through the door.

import { GameScene } from './GameScene.js';
import { Character } from '../objects/Character.js';
import { controls } from '../systems/controls.js';
import { makeStandTest, rectContains } from '../systems/walk.js';
import { giftShopLayout } from '../data/layout.js';
import { addOccluder } from '../systems/occluder.js';
import { textStyle } from '../config.js';
import { makeMagpieTextures } from '../systems/boss/magpieArt.js';
import { music } from '../systems/music.js';

const TALK_DISTANCE = 42;
const WALK_SPEED = 100;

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

    this.bg = this.add.image(0, 0, 'bg_gift_shop').setOrigin(0).setDepth(-1000);
    this.treeOccluder = addOccluder(this, 'bg_gift_shop', L.tree); // walk behind the Christmas tree

    this.diana = new Character(this, data.startX ?? L.dianaStart.x, data.startY ?? L.dianaStart.y, 'diana', { speed: WALK_SPEED });
    this.stefan = new Character(this, L.stefan.x, L.stefan.y, 'stefan');
    this.stefan.face('side', true);

    const stefanBlock = { x: L.stefan.x - 10, y: L.stefan.y - 7, w: 20, h: 10 };
    this.blockersWithStefan = [...L.obstacles, stefanBlock];
    this.canStand = makeStandTest({ rect: L.walk, blockers: this.blockersWithStefan, halfWidth: 6 });
    this.canStandAfter = makeStandTest({ rect: L.walk, blockers: L.obstacles, halfWidth: 6 });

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
    music.cue('chase'); // the cozy music gives way to the chase
    // Under the flash: the window is now smashed, with glass on the floor.
    if (this.textures.exists('bg_gift_shop_shattered')) {
      this.bg.setTexture('bg_gift_shop_shattered');
      if (this.treeOccluder) this.treeOccluder.destroy();
      this.treeOccluder = addOccluder(this, 'bg_gift_shop_shattered', this.L.tree);
    }
    makeMagpieTextures(this); // the same big Magpie as in the boss fight
    const m = (this.magpie = this.add.image(W.x, W.y, 'magpie_big', 'fly_0').setOrigin(0.5, 1).setDepth(500));
    this.flap(m, 'fly');
    // Swoops down from the window and hovers above Stefan, flapping.
    this.tweens.add({
      targets: m,
      x: this.stefan.x - 20,
      y: this.stefan.y - 40,
      duration: 700,
      ease: 'Quad.easeIn',
      onComplete: () => {
        if (this.kidnapped) return;
        this.tweens.add({ targets: m, y: m.y - 4, yoyo: true, repeat: -1, duration: 350, ease: 'Sine.easeInOut' });
      },
    });
    this.diana.face('side', false);
  }

  // Wing flaps: alternates the frames prefix_0 / prefix_1 until the Magpie is destroyed.
  flap(m, prefix, ms = 150) {
    if (m.flapEvent) m.flapEvent.remove();
    let up = true;
    m.flapEvent = this.time.addEvent({
      delay: ms,
      loop: true,
      callback: () => {
        if (!m.active) return m.flapEvent.remove();
        up = !up;
        m.setFrame(`${prefix}_${up ? 0 : 1}`);
      },
    });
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
    this.flap(m, 'fly', 110);
    this.tweens.add({
      targets: m,
      x: stefan.x,
      y: stefan.y + 4,
      duration: 400,
      onComplete: () => {
        // Grab: Stefan now dangles from the claws (drawn in the carry frames).
        stefan.setVisible(false);
        m.setDepth(1000).setFlipX(W.x < m.x);
        this.flap(m, 'carry', 110);
        this.tweens.add({
          targets: m,
          x: W.x,
          y: -10,
          duration: 1200,
          ease: 'Quad.easeIn',
          // Gone through the window: remove it (next tick, not from inside its own tween).
          onComplete: () => this.time.delayedCall(0, () => {
            this.tweens.killTweensOf(m);
            if (m.flapEvent) m.flapEvent.remove();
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
          },
        });
      },
    });
  }

  update(time, delta) {
    if (this.checkPause()) return;

    const canTalk = !this.talked && !this.kidnapped && !this.busy && this.nearStefan();
    this.talkHint.setVisible(canTalk).setPosition(this.stefan.x, this.stefan.y - this.stefan.displayHeight - 4);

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
