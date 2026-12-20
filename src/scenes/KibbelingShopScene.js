// Scene 3: the kibbeling shop. Diana comes in through the door at the bottom of a tall room,
// walks up to the counter and finds Snowy working there as the chef. After the conversation
// the catch-the-kibbeling minigame starts.

import { GameScene } from './GameScene.js';
import { Character } from '../objects/Character.js';
import { controls } from '../systems/controls.js';
import { makeStandTest, rectContains } from '../systems/walk.js';
import { kibbelingShopLayout } from '../data/layout.js';
import { addOccluder } from '../systems/occluder.js';
import { textStyle } from '../config.js';

const BG = 'bg_kibbeling_shop';
const WALK_SPEED = 100;

export class KibbelingShopScene extends GameScene {
  constructor() {
    super('KibbelingShop');
  }

  create(data) {
    this.initBase(data);
    const L = (this.L = kibbelingShopLayout());
    const ox = L.offsetX;
    this.talked = false;
    this.nudging = false;

    const cam = this.cameras.main;
    cam.setBackgroundColor('#171e24'); // the colour of the image's dark border
    cam.setBounds(0, 0, 640, L.height);

    this.add.image(ox, 0, BG).setOrigin(0).setDepth(-1000);
    addOccluder(this, BG, L.tree, { x: ox, y: 0 }); // walk behind the Christmas tree
    addOccluder(this, BG, L.counterCover, { x: ox, y: 0 }); // the counter hides Snowy's legs

    // Snowy behind the counter, with his chef's hat and moustache, breathing a little.
    this.snowy = this.add.image(L.snowy.x, L.snowy.y, 'snowy_chef', 'side_0').setOrigin(0.5, 1).setDepth(L.snowy.y);
    this.tweens.add({
      targets: this.snowy,
      y: L.snowy.y + 1,
      yoyo: true,
      repeat: -1,
      hold: 500,
      repeatDelay: 900,
      duration: 250,
    });

    const start = { x: data.startX ?? L.dianaStart.x, y: data.startY ?? L.dianaStart.y };
    this.diana = new Character(this, start.x, start.y, 'diana', { speed: WALK_SPEED });
    this.diana.face('up');
    this.faceSnowyToDiana();
    // The door only stops her once she has stepped off it (she starts on it).
    this.exitArmed = !rectContains(L.exit, start.x, start.y);

    this.canStand = makeStandTest({ rect: L.walk, blockers: L.obstacles, halfWidth: 6 });
    cam.startFollow(this.diana, true, 0.15, 0.15);

    this.talkHint = this.add
      .text(0, 0, 'ENTER: talk', textStyle(8, '#ffffff', { stroke: '#000000', strokeThickness: 3 }))
      .setOrigin(0.5, 1)
      .setDepth(9000)
      .setVisible(false);

    this.showHint('ARROWS: walk   Talk to the chef');
    this.runTestHooks();
  }

  faceSnowyToDiana() {
    const left = this.diana.x < this.snowy.x; // the side frame faces right
    this.snowy.setFlipX(left);
  }

  inTalkSpot() {
    return rectContains(this.L.talk, this.diana.x, this.diana.y);
  }

  startTalk() {
    this.talked = true;
    this.talkHint.setVisible(false);
    const spot = this.L.dianaTalk;
    const d = this.diana;
    const dist = Phaser.Math.Distance.Between(d.x, d.y, spot.x, spot.y);
    const talk = () => {
      d.face('up');
      this.faceSnowyToDiana();
      this.dialogue.play('kibbeling_snowy', () => this.goTo('CatchGame'));
    };
    if (dist < 2) return talk();
    // Step up to the counter first (the talk area is open floor, so a straight line is clear).
    this.walkingToCounter = true;
    d.dir = Math.abs(spot.x - d.x) > Math.abs(spot.y - d.y) ? 'side' : spot.y < d.y ? 'up' : 'down';
    if (d.dir === 'side') d.setFlipX(spot.x < d.x);
    d.setMoving(true);
    this.tweens.add({
      targets: d,
      x: spot.x,
      y: spot.y,
      duration: (dist / d.speed) * 1000,
      onUpdate: () => d.setDepth(d.y),
      onComplete: () => {
        this.walkingToCounter = false;
        d.setMoving(false);
        talk();
      },
    });
  }

  // Stepping onto the door: a line over her head and a small push back into the shop.
  refuseToLeave() {
    this.exitArmed = false;
    this.nudging = true;
    const d = this.diana;
    d.face('up');
    if (!this.refuseLine || !this.refuseLine.active) {
      // One line at a time, however often she bumps into the door.
      const line = (this.refuseLine = this.add
        .text(d.x, d.y - d.displayHeight - 4, "I'm too hungry to leave!", textStyle(8, '#ffffff', { stroke: '#000000', strokeThickness: 3 }))
        .setOrigin(0.5, 1)
        .setDepth(9000));
      this.tweens.add({ targets: line, y: line.y - 8, alpha: 0, delay: 1400, duration: 600, onComplete: () => line.destroy() });
    }
    this.tweens.add({
      targets: d,
      y: this.L.exit.y - 6,
      duration: 220,
      ease: 'Quad.easeOut',
      onUpdate: () => d.setDepth(d.y),
      onComplete: () => {
        this.nudging = false;
      },
    });
  }

  update(time, delta) {
    if (this.checkPause()) return;

    const canTalk = !this.talked && !this.busy && !this.nudging && this.inTalkSpot();
    this.talkHint.setVisible(canTalk).setPosition(this.snowy.x, this.L.snowy.y - this.snowy.displayHeight - 3);

    if (this.walkingToCounter || this.nudging) return;
    if (this.busy || this.talked) {
      this.diana.walk(0, 0, delta);
      return;
    }

    const a = controls.axis('diana');
    this.diana.walk(a.x, a.y, delta, this.canStand);
    this.faceSnowyToDiana();

    if (canTalk && controls.justPressed('confirm')) {
      controls.consume('confirm');
      this.startTalk();
      return;
    }

    const onDoor = rectContains(this.L.exit, this.diana.x, this.diana.y);
    if (!onDoor) this.exitArmed = true;
    else if (this.exitArmed) this.refuseToLeave();
  }
}
