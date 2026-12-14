// Placeholder for scenes that are not built yet: shows the background (if it exists),
// a banner, plays the scene's dialogue in order, then waits for ENTER to continue.
// Lets you play the whole story from start to end while the real scenes are being made.
//
// cfg: { key, title, note, bg, snow, dialogues: [ids], setup(scene, run), onEvent(scene, name), onFinish(scene) }

import { GameScene } from './GameScene.js';
import { controls } from '../systems/controls.js';
import { Snowfall } from '../systems/snow.js';
import { nextAfter } from '../data/flow.js';
import { textStyle } from '../config.js';

export class StubScene extends GameScene {
  constructor(cfg) {
    super(cfg.key);
    this.cfg = cfg;
  }

  create(data) {
    this.initBase(data);
    const c = this.cfg;
    this.ready = false;

    if (c.bg && this.textures.exists(c.bg)) this.add.image(0, 0, c.bg).setOrigin(0).setDepth(-1000);
    else this.add.rectangle(0, 0, 640, 360, 0x15121f).setOrigin(0).setScrollFactor(0).setDepth(-1000);
    if (c.snow) new Snowfall(this);
    this.showBanner(c.title, c.note);

    this.prompt = this.add
      .text(0, 294, '', textStyle(8, '#ffffff', { stroke: '#000000', strokeThickness: 3 }))
      .setScrollFactor(0)
      .setDepth(9000)
      .setVisible(false);
    this.setPrompt('Press ENTER to continue');

    const run = () => this.playSequence([...(c.dialogues || [])], () => this.finish());
    if (c.setup) c.setup(this, run);
    else this.time.delayedCall(400, run);
    this.runTestHooks();
  }

  // Centred on whole pixels (a half-pixel offset makes the pixel font lose rows).
  setPrompt(text) {
    this.prompt.setText(text);
    this.prompt.setX(Math.round(320 - this.prompt.width / 2));
    return this.prompt;
  }

  playSequence(ids, done) {
    if (!ids.length) {
      done();
      return;
    }
    this.dialogue.play(ids.shift(), () => this.playSequence(ids, done));
  }

  onDialogueEvent(name, line) {
    if (this.cfg.onEvent) this.cfg.onEvent(this, name, line);
  }

  finish() {
    if (this.cfg.onFinish) {
      this.cfg.onFinish(this);
      return;
    }
    this.ready = true;
    this.prompt.setVisible(true);
    this.tweens.add({ targets: this.prompt, alpha: 0.3, yoyo: true, repeat: -1, duration: 600 });
  }

  update() {
    if (this.checkPause()) return;
    if (this.ready && !this.busy && controls.menuConfirm()) {
      controls.consumeAll();
      this.goTo(this.cfg.next || nextAfter(this.cfg.key));
    }
  }
}
