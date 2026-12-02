import Phaser from 'phaser';
import { W, COLOR, LEVELS, LEVEL_ORDER, hex } from '../config.js';
import { text, button, glassCard } from '../ui/UI.js';
import { drawCityBackdrop } from '../ui/Backdrop.js';
import { Storage } from '../systems/Storage.js';
import Student from '../characters/Student.js';

export default class VictoryScene extends Phaser.Scene {
  constructor() { super('VictoryScene'); }
  init(data) { this.r = data || { level: 'level1', score: 0, high: 0, isNew: false }; }

  create() {
    this.cameras.main.fadeIn(300, 7, 20, 47);
    const r = this.r;
    const cfg = LEVELS[r.level] || LEVELS.level1;
    const nextIdx = LEVEL_ORDER.indexOf(cfg.key) + 1;
    const nextKey = nextIdx < LEVEL_ORDER.length ? LEVEL_ORDER[nextIdx] : null;

    drawCityBackdrop(this);
    this.add.rectangle(640, 360, 1280, 720, 0x050e26, 0.52);

    if (!this.textures.exists('confetti')) {
      const c = this.make.graphics({ x: 0, y: 0, add: false });
      c.fillStyle(0xffffff).fillRect(0, 0, 12, 8);
      c.generateTexture('confetti', 12, 8);
      c.destroy();
    }
    this.add.particles(0, -20, 'confetti', {
      x: { min: 0, max: W }, lifespan: 4500, speedY: { min: 140, max: 320 }, speedX: { min: -60, max: 60 },
      rotate: { start: 0, end: 360 }, frequency: 35, tint: [COLOR.yellow, COLOR.sky, COLOR.white, COLOR.royal, COLOR.green],
    }).setDepth(5);

    text(this, 78, 84, nextKey ? 'ZONA MENYALA!' : 'KOTA AKSARA TERANG!', 70, hex(COLOR.yellow), {
      fontStyle: 'bold italic',
      stroke: '#07142f',
      strokeThickness: 10,
    }, [0, 0.5]).setAngle(-1.5);
    text(this, 82, 148, `Hebat, ${Storage.getPlayerName()}! ${cfg.title} (${cfg.label}) kini bersinar kembali.`, 23, hex(COLOR.sky), {}, [0, 0.5]);

    glassCard(this, 76, 198, 500, 240, { radius: 22, alpha: 0.84, border: COLOR.yellow, borderAlpha: 0.72 });

    text(this, 106, 224, `SKOR KEMENANGAN (${cfg.label} • ${cfg.title})`, 19, hex(COLOR.sky), {}, [0, 0]);
    text(this, 102, 260, String(r.score), 94, hex(COLOR.yellow), { stroke: '#07142f', strokeThickness: 6 }, [0, 0]);
    text(this, 106, 384, `High Score: ${r.high}${r.isNew ? '   🔥 REKOR BARU!' : ''}`, 23, r.isNew ? hex(COLOR.green) : '#ffffff', {}, [0, 0]);

    if (nextKey) {
      const nextCfg = LEVELS[nextKey];
      button(this, 326, 496, 500, 62, `▶   Lanjut ke ${nextCfg.label}: ${nextCfg.title}`, () => {
        this.scene.start('StoryScene', { level: nextKey, mode: 'intro' });
      }, { variant: 'primary', size: 21, radius: 18 });
      button(this, 200, 582, 242, 54, '🔄  Main Lagi', () => this.scene.start('GameScene', { level: cfg.key }), { variant: 'glass', size: 20, radius: 16 });
      button(this, 452, 582, 242, 54, '🏠  Menu Utama', () => this.scene.start('MenuScene'), { variant: 'glass', size: 20, radius: 16 });
    } else {
      button(this, 270, 504, 380, 64, '🔄   Main Lagi', () => this.scene.start('GameScene', { level: cfg.key }), { variant: 'primary', size: 24, radius: 18 });
      button(this, 270, 586, 380, 56, '🏠   Menu Utama', () => this.scene.start('MenuScene'), { variant: 'glass', size: 22, radius: 16 });
    }

    this.student = new Student(this, 980, 635, { facing: 'front' }).setScale(2.15);
    this.student.updateNameTag(true);
    this.tweens.add({ targets: this.student, y: 540, duration: 420, yoyo: true, repeat: -1, ease: 'Quad.easeOut' });
  }
  update(_, delta) { this.student.tick(delta / 1000, 1.4); }
}
