// Base class for every story scene: dialogue box, pause menu (Esc), checkpoint saving,
// fade transitions and the ?dialogue= / ?pause test hooks.
//
// In a subclass:  create(data) { this.initBase(data); ... }
//                 update(time, delta) { if (this.checkPause()) return; ... }

import { DialogueBox } from '../systems/dialogue.js';
import { controls } from '../systems/controls.js';
import { saveCheckpoint } from '../systems/save.js';
import { textStyle } from '../config.js';

export class GameScene extends Phaser.Scene {
  initBase(data = {}) {
    this.sceneData = data || {};
    this.transitioning = false;
    this.dialogue = new DialogueBox(this);
    saveCheckpoint(this.scene.key);
    this.cameras.main.fadeIn(350, 0, 0, 0);
    // scene.events lives as long as the game, not the scene: it is NOT cleared when the scene
    // stops and starts again. Listeners added in create() must be removed on shutdown, or the
    // second visit to a scene runs every dialogue event twice (that duplicated the Magpie).
    this.events.off('dialogue-event', this.handleDialogueEvent, this);
    this.events.on('dialogue-event', this.handleDialogueEvent, this);
    this.events.once('shutdown', () => this.events.off('dialogue-event', this.handleDialogueEvent, this));
  }

  handleDialogueEvent(name, line) {
    this.onDialogueEvent(name, line);
  }

  // Override in a subclass to react to { event: 'name' } dialogue lines.
  onDialogueEvent(name, line) {}

  get busy() {
    return this.dialogue.active || this.transitioning;
  }

  checkPause() {
    if (this.transitioning) return false;
    if (controls.justPressed('pause')) {
      controls.consume('pause');
      this.openPause();
      return true;
    }
    return false;
  }

  openPause() {
    this.scene.launch('Pause', { from: this.scene.key });
    this.scene.pause();
  }

  goTo(key, data = {}) {
    if (this.transitioning) return;
    this.transitioning = true;
    this.cameras.main.fadeOut(400, 0, 0, 0);
    this.cameras.main.once('camerafadeoutcomplete', () => this.scene.start(key, data));
  }

  // Small hint text at the top of the screen that fades away.
  showHint(text, ms = 4000) {
    const t = this.add
      .text(320, 12, text, textStyle(8, '#ffffff', { stroke: '#000000', strokeThickness: 3 }))
      .setOrigin(0.5, 0)
      .setScrollFactor(0)
      .setDepth(9000);
    this.tweens.add({ targets: t, alpha: 0, delay: ms, duration: 800, onComplete: () => t.destroy() });
    return t;
  }

  // Dark banner at the top, used by placeholder scenes.
  showBanner(title, note) {
    const g = this.add.graphics().setScrollFactor(0).setDepth(9000);
    g.fillStyle(0x000000, 0.65);
    g.fillRect(0, 0, 640, note ? 34 : 22);
    this.add.text(320, 7, title, textStyle(8, '#ffd27f')).setOrigin(0.5, 0).setScrollFactor(0).setDepth(9001);
    if (note) this.add.text(320, 21, note, textStyle(8, '#c9ced8')).setOrigin(0.5, 0).setScrollFactor(0).setDepth(9001);
  }

  runTestHooks() {
    const d = this.sceneData;
    if (d.testDialogue) this.dialogue.play(d.testDialogue);
    if (d.testPause) this.time.delayedCall(100, () => this.openPause());
  }
}
