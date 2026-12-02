import Phaser from 'phaser';
import { COLOR, LEVELS, LEVEL_ORDER, hex } from '../config.js';
import { text, button, glassCard } from '../ui/UI.js';
import { drawCityBackdrop } from '../ui/Backdrop.js';
import { Storage } from '../systems/Storage.js';
import { showNameModal } from '../ui/NameModal.js';

const POSITIONS = [
  [225, 240],
  [640, 240],
  [1055, 240],
  [432, 465],
  [848, 465],
];

export default class LevelScene extends Phaser.Scene {
  constructor() { super('LevelScene'); }

  create() {
    this.isModalOpen = false;
    this.cameras.main.fadeIn(260, 7, 20, 47);
    drawCityBackdrop(this);
    this.add.rectangle(640, 360, 1280, 720, 0x050e26, 0.56);

    const clearedCount = Storage.getClearedCount();
    text(this, 640, 44, 'PILIH MISI KOTA AKSARA', 38, hex(COLOR.yellow), {
      fontStyle: 'bold italic',
      stroke: '#07142f',
      strokeThickness: 6,
    });
    text(this, 640, 84, `Nyalakan kembali Cahaya Ilmu di 5 zona kota (${clearedCount}/5 zona menyala)`, 17, '#e0f2fe');

    const unlocked = Storage.getUnlockedLevel();

    LEVEL_ORDER.forEach((key, i) => {
      const d = LEVELS[key];
      const [x, y] = POSITIONS[i];
      const w = 370, h = 200;
      const isUnlocked = d.number <= unlocked;
      const isCleared = Storage.isLevelCleared(key);
      const borderCol = !isUnlocked ? 0x64748b : isCleared ? COLOR.yellow : d.accent;

      const cardC = this.add.container(x, y);
      const cardG = glassCard(this, -w / 2, -h / 2, w, h, {
        radius: 20,
        alpha: isUnlocked ? 0.84 : 0.62,
        border: borderCol,
        borderAlpha: isUnlocked ? 0.72 : 0.35,
      });
      cardG.fillStyle(borderCol, isUnlocked ? 0.18 : 0.08).fillRoundedRect(-w / 2 + 5, -h / 2 + 5, w - 10, 44, 15);

      const lblT = text(this, -w / 2 + 20, -h / 2 + 25, d.label, 18, hex(isUnlocked ? COLOR.yellow : 0x94a3b8), {}, [0, 0.5]);
      const statusStr = isCleared ? '💡 MENYALA' : isUnlocked ? '⚡ SIAP' : '🔒 TERKUNCI';
      const statusCol = isCleared ? hex(COLOR.yellow) : isUnlocked ? hex(COLOR.green) : '#94a3b8';
      const stT = text(this, w / 2 - 20, -h / 2 + 25, statusStr, 14, statusCol, {}, [1, 0.5]);

      const titleT = text(this, 0, -28, d.title, 23, isUnlocked ? '#ffffff' : '#94a3b8');
      const sdgT = text(this, 0, 2, `${d.sdg}  •  ${d.questions} soal`, 15, isUnlocked ? hex(COLOR.sky) : '#64748b');

      const record = Storage.getHigh(key);
      const recT = text(
        this,
        0,
        28,
        isUnlocked ? `🏆 Rekor: ${record} Pts` : `Selesaikan Level ${d.number - 1} dulu`,
        15,
        isUnlocked ? hex(COLOR.yellow) : '#94a3b8',
      );

      const btn = button(
        this,
        0,
        66,
        245,
        42,
        isUnlocked ? 'Mulai Misi ▶' : '🔒 Terkunci',
        () => {
          if (isUnlocked) this.scene.start('StoryScene', { level: key, mode: 'intro' });
        },
        {
          variant: isUnlocked ? (isCleared ? undefined : 'primary') : 'glass',
          fill: isCleared ? COLOR.yellow : borderCol,
          textColor: isCleared ? '#07142f' : '#ffffff',
          size: 17,
          radius: 21,
        },
      );
      if (!isUnlocked) btn.lock();

      cardC.add([cardG, lblT, stT, titleT, sdgT, recT, btn]);
      cardC.setScale(0.9).setAlpha(0);
      this.tweens.add({
        targets: cardC,
        scale: 1,
        alpha: 1,
        duration: 320,
        delay: i * 65,
        ease: 'Back.easeOut',
      });
    });

    button(this, 160, 650, 230, 50, '⬅  Kembali', () => this.scene.start('MenuScene'), { variant: 'glass', size: 19, radius: 25 });

    const genderLabel = () => (Storage.getGender() === 'female' ? '👧 Siswi (Wanita)' : '👦 Siswa (Pria)');
    this.genderBtn = button(this, 760, 650, 245, 50, genderLabel(), () => {
      const next = Storage.getGender() === 'male' ? 'female' : 'male';
      Storage.setGender(next);
      this.genderBtn.setLabel(genderLabel());
    }, { variant: 'glass', size: 18, radius: 25 });

    this.nameBtn = button(this, 1100, 650, 275, 50, `👤 ${Storage.getPlayerName()} (Ganti)`, () => {
      showNameModal(this, (n) => {
        this.nameBtn.setLabel(`👤 ${n} (Ganti)`);
        this.genderBtn.setLabel(genderLabel());
      });
    }, { variant: 'glass', size: 18, radius: 25 });

    this.input.keyboard.on('keydown-ESC', () => {
      if (!this.isModalOpen) this.scene.start('MenuScene');
    });
  }
}
