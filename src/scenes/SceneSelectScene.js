// Hidden scene select for testing (title screen: F9, or type "debug").

import { Menu } from '../systems/menu.js';
import { STORY } from '../data/flow.js';
import { clearCheckpoint } from '../systems/save.js';
import { textStyle, COLORS } from '../config.js';

export class SceneSelectScene extends Phaser.Scene {
  constructor() {
    super('SceneSelect');
  }

  create() {
    this.add.rectangle(0, 0, 640, 360, 0x0d0b14, 1).setOrigin(0);
    this.add.text(320, 18, 'SCENE SELECT (testing)', textStyle(16, COLORS.highlight)).setOrigin(0.5, 0);

    const items = [
      ...STORY.flatMap((s) => {
        const item = { label: s.title, action: () => this.scene.start(s.key) };
        if (s.key !== 'BikeStreet') return [item];
        // The same street with tile-by-tile hopping instead of free walking.
        return [item, { label: '2b. Bike crossing (hop mode)', action: () => this.scene.start('BikeStreet', { mode: 'hop' }) }];
      }),
      { label: 'Controls', action: () => this.scene.start('Controls', { returnTo: 'Title' }) },
      { label: 'Key test', action: () => this.scene.start('KeyTest', { returnTo: 'Title' }) },
      {
        label: 'Clear saved checkpoint',
        action: (item) => {
          clearCheckpoint();
          this.note.setText('Checkpoint cleared.');
        },
      },
      { label: 'Back to title', action: () => this.scene.start('Title') },
    ];
    this.menu = new Menu(this, items, { x: 200, y: 60, spacing: 20, align: 'left', onBack: () => this.scene.start('Title') });
    this.note = this.add.text(320, 330, '', textStyle(8, COLORS.green)).setOrigin(0.5, 0);
  }

  update() {
    this.menu.update();
  }
}
