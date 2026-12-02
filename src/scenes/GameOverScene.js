import Phaser from 'phaser';
import { COLOR, LEVELS, hex } from '../config.js';
import { text, button, glassCard } from '../ui/UI.js';
import { drawCityBackdrop } from '../ui/Backdrop.js';
import { Storage } from '../systems/Storage.js';
import Teacher from '../characters/Teacher.js';

export default class GameOverScene extends Phaser.Scene {
  constructor() { super('GameOverScene'); }
  init(data) { this.r = data || { level: 'level1', score: 0, high: 0, isNew: false, reason: 'caught' }; }

  create() {
    this.cameras.main.fadeIn(260, 7, 20, 47);
    const r = this.r;
    const cfg = LEVELS[r.level] || LEVELS.level1;
    drawCityBackdrop(this);
    this.add.rectangle(640, 360, 1280, 720, 0x050e26, 0.64);

    text(this, 78, 92, r.reason === 'caught' ? 'TERTANGKAP!' : 'NYAWA HABIS!', 80, hex(COLOR.red), {
      fontStyle: 'bold italic',
      stroke: '#ffffff',
      strokeThickness: 8,
    }, [0, 0.5]).setAngle(-1.5);
    text(this, 84, 164, r.reason === 'caught' ? `Pak Tono berhasil menyusul ${Storage.getPlayerName()}!` : 'Ketiga nyawamu sudah terpakai.', 25, hex(COLOR.sky), {}, [0, 0.5]);

    glassCard(this, 76, 212, 488, 240, { radius: 22, alpha: 0.84, border: COLOR.red, borderAlpha: 0.65 });

    text(this, 106, 238, `SKOR AKHIR (${cfg.label} • ${cfg.title})`, 19, hex(COLOR.sky), {}, [0, 0]);
    text(this, 102, 272, String(r.score), 98, hex(COLOR.yellow), { stroke: '#07142f', strokeThickness: 6 }, [0, 0]);
    text(this, 106, 398, `High Score: ${r.high}${r.isNew ? '   🔥 REKOR BARU!' : ''}`, 23, r.isNew ? hex(COLOR.green) : '#ffffff', {}, [0, 0]);

    button(this, 270, 518, 380, 62, '🔄   Coba Lagi', () => this.scene.start('GameScene', { level: cfg.key }), { variant: 'primary', size: 25, radius: 18 });
    button(this, 270, 600, 380, 56, '🏠   Menu Utama', () => this.scene.start('MenuScene'), { variant: 'glass', size: 22, radius: 16 });

    this.teacher = new Teacher(this, 1010, 685).setScale(2.05);
    this.teacher.setAngry(true);
  }
  update(_, delta) { this.teacher.tick(delta / 1000, 1.4); }
}
