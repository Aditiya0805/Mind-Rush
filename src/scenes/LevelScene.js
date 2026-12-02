import Phaser from 'phaser';
import { COLOR, LEVELS, LEVEL_ORDER, hex } from '../config.js';
import { text, button } from '../ui/UI.js';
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
    this.add.rectangle(640, 360, 1280, 720, COLOR.navy, 0.8);

    const clearedCount = Storage.getClearedCount();
    text(this, 640, 44, 'PILIH MISI KOTA AKSARA', 40, hex(COLOR.yellow), { stroke: '#07142f', strokeThickness: 5 });
    text(this, 640, 84, `Nyalakan kembali Cahaya Ilmu di 5 zona kota (${clearedCount}/5 zona menyala)`, 17, hex(COLOR.sky));

    const unlocked = Storage.getUnlockedLevel();

    LEVEL_ORDER.forEach((key, i) => {
      const d = LEVELS[key];
      const [x, y] = POSITIONS[i];
      const w = 370, h = 200;
      const isUnlocked = d.number <= unlocked;
      const isCleared = Storage.isLevelCleared(key);
      const borderCol = !isUnlocked ? 0x475569 : isCleared ? COLOR.yellow : d.accent;

      // Card frame
      const card = this.add.graphics();
      card.fillStyle(COLOR.navy, isUnlocked ? 0.95 : 0.72).fillRoundedRect(x - w / 2, y - h / 2, w, h, 18);
      card.fillStyle(borderCol, isUnlocked ? 0.22 : 0.1).fillRoundedRect(x - w / 2 + 4, y - h / 2 + 4, w - 8, 46, 14);
      card.lineStyle(2.5, borderCol, 0.95).strokeRoundedRect(x - w / 2, y - h / 2, w, h, 18);

      // Header kartu: LEVEL X & Status Lampu
      text(this, x - w / 2 + 20, y - h / 2 + 25, d.label, 19, hex(isUnlocked ? COLOR.yellow : 0x94a3b8), {}, [0, 0.5]);
      const statusStr = isCleared ? '💡 MENYALA' : isUnlocked ? '⚡ SIAP' : '🔒 TERKUNCI';
      const statusCol = isCleared ? hex(COLOR.yellow) : isUnlocked ? hex(COLOR.green) : '#94a3b8';
      text(this, x + w / 2 - 20, y - h / 2 + 25, statusStr, 15, statusCol, {}, [1, 0.5]);

      // Nama Zona & SDG
      text(this, x, y - 28, d.title, 24, isUnlocked ? '#ffffff' : '#94a3b8');
      text(this, x, y + 2, `${d.sdg}  •  ${d.questions} soal`, 15, isUnlocked ? hex(COLOR.sky) : '#64748b');

      // Rekor atau syarat buka
      const record = Storage.getHigh(key);
      text(
        this,
        x,
        y + 28,
        isUnlocked ? `🏆 Rekor: ${record} Pts` : `Selesaikan Level ${d.number - 1} terlebih dahulu`,
        15,
        isUnlocked ? hex(COLOR.yellow) : '#94a3b8',
      );

      // Tombol Mulai Misi -> StoryScene (intro)
      const btn = button(
        this,
        x,
        y + 66,
        245,
        44,
        isUnlocked ? 'Mulai Misi ▶' : '🔒 Terkunci',
        () => {
          if (isUnlocked) this.scene.start('StoryScene', { level: key, mode: 'intro' });
        },
        { size: 18, fill: isUnlocked ? borderCol : 0x334155 },
      );
      if (!isUnlocked) btn.lock();
    });

    button(this, 160, 650, 240, 54, '⬅  Kembali', () => this.scene.start('MenuScene'), { fill: COLOR.navy, size: 20 });

    const genderLabel = () => (Storage.getGender() === 'female' ? '👧 Siswi (Wanita)' : '👦 Siswa (Pria)');
    this.genderBtn = button(this, 760, 650, 250, 54, genderLabel(), () => {
      const next = Storage.getGender() === 'male' ? 'female' : 'male';
      Storage.setGender(next);
      this.genderBtn.setLabel(genderLabel());
    }, { fill: COLOR.navy, size: 19 });

    this.nameBtn = button(this, 1100, 650, 280, 54, `👤 ${Storage.getPlayerName()} (Ganti)`, () => {
      showNameModal(this, (n) => {
        this.nameBtn.setLabel(`👤 ${n} (Ganti)`);
        this.genderBtn.setLabel(genderLabel());
      });
    }, { fill: COLOR.navy, size: 20 });

    this.input.keyboard.on('keydown-ESC', () => {
      if (!this.isModalOpen) this.scene.start('MenuScene');
    });
  }
}
