// Scene 6: the boss arena. Milestone 1: confrontation dialogue, then Diana can walk
// around the square. The boss fight itself comes in milestone 2.

import { GameScene } from './GameScene.js';
import { Character } from '../objects/Character.js';
import { controls } from '../systems/controls.js';
import { Snowfall } from '../systems/snow.js';
import { makeStandTest } from '../systems/walk.js';
import { arenaLayout } from '../data/layout.js';
import { addOccluder } from '../systems/occluder.js';
import { textStyle } from '../config.js';

export class BossArenaScene extends GameScene {
  constructor() {
    super('BossArena');
  }

  create(data) {
    this.initBase(data);
    const A = (this.A = arenaLayout());

    this.add.image(0, 0, 'bg_arena').setOrigin(0).setDepth(-1000);
    addOccluder(this, 'bg_arena', A.tree); // walk behind the Christmas tree

    // The pink plushie sits in the nest at the top of the tree (falls out in the ending).
    this.plushie = this.add.image(A.plushie.x, A.plushie.y, 'plushie').setDepth(-500);
    this.tweens.add({ targets: this.plushie, angle: { from: -6, to: 6 }, yoyo: true, repeat: -1, duration: 900, ease: 'Sine.easeInOut' });

    this.diana = new Character(this, data.startX ?? A.dianaStart.x, data.startY ?? A.dianaStart.y, 'diana', { speed: 80 });
    this.diana.face('side', false);

    this.stefan = new Character(this, A.stefan.x, A.stefan.y, 'stefan');
    this.stefan.face('down');

    this.magpie = this.add.image(A.magpie.x, A.magpie.y, 'magpie').setOrigin(0.5, 1).setScale(2).setFlipX(true).setDepth(A.magpie.y);
    this.tweens.add({ targets: this.magpie, y: A.magpie.y - 3, yoyo: true, repeat: -1, duration: 500, ease: 'Sine.easeInOut' });

    this.canStand = makeStandTest({ polygon: A.polygon, blockers: A.blockers });

    new Snowfall(this, { count: 80 });
    this.showBanner('BOSS FIGHT: COMING IN MILESTONE 2');

    // Until the fight exists: after the confrontation, ENTER skips to the ending.
    this.canSkip = false;
    this.skipAfter = 0;
    this.skipText = this.add
      .text(320, 40, 'Walk around to test, ENTER: skip to the ending', textStyle(8, '#ffffff', { stroke: '#000000', strokeThickness: 3 }))
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(9000)
      .setVisible(false);
    const allowSkip = () => {
      this.canSkip = true;
      this.skipAfter = this.time.now + 1500; // extra dialogue presses must not skip right away
      this.skipText.setVisible(true);
    };

    if (!data.testDialogue) this.time.delayedCall(500, () => this.dialogue.play('canal_tree_confrontation', allowSkip));
    else allowSkip();
    this.runTestHooks();
  }

  update(time, delta) {
    if (this.checkPause()) return;
    if (this.busy) {
      this.diana.walk(0, 0, delta);
      return;
    }
    const a = controls.axis('diana');
    this.diana.walk(a.x, a.y, delta, this.canStand);
    if (this.canSkip && time > this.skipAfter && controls.justPressed('confirm')) {
      controls.consumeAll();
      this.goTo('Ending');
    }
  }
}
