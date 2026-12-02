import Phaser from 'phaser';
import { COLOR, hex } from '../config.js';
import { text, button, glassCard } from '../ui/UI.js';
import { Sfx } from '../audio/Sfx.js';

export default class PauseScene extends Phaser.Scene {
  constructor() { super('PauseScene'); }
  init(data) { this.level = data.level || 'level1'; }

  create() {
    this.add.rectangle(640, 360, 1280, 720, 0x050e26, 0.76);
    glassCard(this, 430, 96, 420, 512, { radius: 26, alpha: 0.88, border: 0x7dd3fc, borderAlpha: 0.65 });

    text(this, 640, 158, 'GAME DIJEDA', 42, hex(COLOR.yellow), {
      fontStyle: 'bold italic',
      stroke: '#07142f',
      strokeThickness: 6,
    });
    text(this, 640, 208, 'Pak Tono sedang menunggu jawabanmu...', 16, hex(COLOR.sky));

    const b1 = button(this, 640, 292, 326, 58, '▶   Lanjutkan', () => this.resume(), { variant: 'primary', size: 23, radius: 16 });
    const b2 = button(this, 640, 374, 326, 56, '🔄   Ulangi Level', () => {
      Sfx.stopBgm();
      this.scene.stop('GameScene');
      this.scene.start('GameScene', { level: this.level });
    }, { variant: 'glass', size: 21, radius: 16 });
    const b3 = button(this, 640, 456, 326, 56, '🏠   Menu Utama', () => {
      Sfx.stopBgm();
      this.scene.stop('GameScene');
      this.scene.start('MenuScene');
    }, { variant: 'glass', size: 21, radius: 16 });

    [b1, b2, b3].forEach((b, i) => {
      b.setScale(0.9).setAlpha(0);
      this.tweens.add({ targets: b, scale: 1, alpha: 1, duration: 240, delay: i * 50, ease: 'Back.easeOut' });
    });

    this.input.keyboard.on('keydown-ESC', () => this.resume());
  }

  resume() {
    Sfx.startBgm();
    this.scene.stop();
    this.scene.resume('GameScene');
  }
}
