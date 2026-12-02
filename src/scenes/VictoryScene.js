import Phaser from 'phaser';
import { W, COLOR, LEVELS, LEVEL_ORDER, hex } from '../config.js';
import { text, button } from '../ui/UI.js';
import { drawCityBackdrop } from '../ui/Backdrop.js';
import { Storage } from '../systems/Storage.js';
import Student from '../characters/Student.js';

export default class VictoryScene extends Phaser.Scene {
  constructor() { super('VictoryScene'); }
  init(data) { this.r = data || { level: 'level1', score: 0, high: 0, isNew: false }; }
  create() {
    const r = this.r;
    const cfg = LEVELS[r.level] || LEVELS.level1;
    const nextIdx = LEVEL_ORDER.indexOf(cfg.key) + 1;
    const nextKey = nextIdx < LEVEL_ORDER.length ? LEVEL_ORDER[nextIdx] : null;

    drawCityBackdrop(this);
    this.add.rectangle(640, 360, 1280, 720, COLOR.navy, 0.65);

    // Efek partikel konfeti pesta kemenangan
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

    text(this, 80, 56, nextKey ? 'ZONA MENYALA!' : 'KOTA AKSARA TERANG!', 74, hex(COLOR.yellow), { stroke: hex(COLOR.royal), strokeThickness: 8 }, [0, 0]);
    text(this, 84, 150, `Hebat, ${Storage.getPlayerName()}! ${cfg.title} (${cfg.label}) kini bersinar kembali.`, 24, hex(COLOR.sky), {}, [0, 0]);

    // Card Statistik Skor
    const card = this.add.graphics();
    card.fillStyle(COLOR.navy, 0.85).fillRoundedRect(76, 208, 490, 232, 18);
    card.lineStyle(2, COLOR.yellow, 0.85).strokeRoundedRect(76, 208, 490, 232, 18);

    text(this, 100, 230, `SKOR KEMENANGAN (${cfg.label} • ${cfg.title})`, 20, hex(COLOR.sky), {}, [0, 0]);
    text(this, 96, 265, String(r.score), 98, hex(COLOR.yellow), { stroke: '#07142f', strokeThickness: 5 }, [0, 0]);
    text(this, 100, 386, `High Score: ${r.high}${r.isNew ? '  🔥 REKOR BARU!' : ''}`, 24, r.isNew ? hex(COLOR.green) : '#ffffff', {}, [0, 0]);

    if (nextKey) {
      const nextCfg = LEVELS[nextKey];
      button(this, 320, 496, 488, 62, `▶  Lanjut ke ${nextCfg.label}: ${nextCfg.title}`, () => {
        this.scene.start('StoryScene', { level: nextKey, mode: 'intro' });
      }, { size: 22, fill: COLOR.green });
      button(this, 196, 582, 238, 58, '🔄  Main Lagi', () => this.scene.start('GameScene', { level: cfg.key }), { size: 22, fill: COLOR.royal });
      button(this, 446, 582, 238, 58, '🏠  Menu Utama', () => this.scene.start('MenuScene'), { size: 22, fill: COLOR.navy });
    } else {
      button(this, 260, 510, 360, 64, '🔄  Main Lagi', () => this.scene.start('GameScene', { level: cfg.key }), { size: 26, fill: COLOR.royal });
      button(this, 260, 594, 360, 64, '🏠  Menu Utama', () => this.scene.start('MenuScene'), { fill: COLOR.navy });
    }

    this.student = new Student(this, 980, 640, { facing: 'front' }).setScale(2.3);
    this.student.updateNameTag(true);
    this.tweens.add({ targets: this.student, y: 535, duration: 420, yoyo: true, repeat: -1, ease: 'Quad.easeOut' });
  }
  update(_, delta) { this.student.tick(delta / 1000, 1.4); }
}
