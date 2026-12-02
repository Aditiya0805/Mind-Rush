import Phaser from 'phaser';
import { COLOR, LEVELS, LEVEL_ORDER, hex } from '../config.js';
import { text, button, glassCard } from '../ui/UI.js';
import { drawCityBackdrop } from '../ui/Backdrop.js';
import { Storage } from '../systems/Storage.js';
import { showNameModal } from '../ui/NameModal.js';
import { Sfx } from '../audio/Sfx.js';

export default class SettingsScene extends Phaser.Scene {
  constructor() { super('SettingsScene'); }

  create() {
    this.isModalOpen = false;
    this.cameras.main.fadeIn(260, 7, 20, 47);
    drawCityBackdrop(this);
    this.add.rectangle(640, 360, 1280, 720, 0x050e26, 0.62);

    glassCard(this, 370, 34, 540, 586, { radius: 24, alpha: 0.84, border: 0x93c5fd, borderAlpha: 0.55 });

    text(this, 640, 72, 'PENGATURAN', 38, hex(COLOR.yellow), {
      fontStyle: 'bold italic',
      stroke: '#07142f',
      strokeThickness: 6,
    });

    this.soundBtn = button(this, 640, 140, 440, 50, '', () => {
      Sfx.toggleSound();
      this.refresh();
    }, { variant: 'primary', size: 20, radius: 16 });

    this.nameBtn = button(this, 640, 202, 440, 50, '', () => showNameModal(this, () => this.refresh()), {
      variant: 'glass',
      size: 19,
      radius: 16,
    });

    this.genderBtn = button(this, 640, 264, 440, 50, '', () => {
      Storage.setGender(Storage.getGender() === 'male' ? 'female' : 'male');
      this.refresh();
    }, { variant: 'glass', size: 19, radius: 16 });

    this.facingBtn = button(this, 640, 326, 440, 50, '', () => {
      Storage.setFacing(Storage.getFacing() === 'front' ? 'back' : 'front');
      this.refresh();
    }, { variant: 'glass', size: 18, radius: 16 });

    // Rekor Box
    const sBox = this.add.graphics();
    sBox.fillStyle(COLOR.ink, 0.75).fillRoundedRect(420, 372, 440, 110, 16);
    sBox.lineStyle(1.5, 0x38bdf8, 0.55).strokeRoundedRect(420, 372, 440, 110, 16);

    text(this, 640, 396, '🏆 CATATAN REKOR TERTINGGI', 18, hex(COLOR.yellow));
    this.scoreT = text(this, 640, 444, '', 16, '#e2e8f0', { align: 'center', lineSpacing: 6 });

    button(this, 640, 526, 440, 50, '🗑  Reset Rekor Skor', () => {
      Storage.resetHigh();
      this.refresh();
      this.msg.setText('Semua rekor berhasil direset.');
    }, { fill: COLOR.red, hover: 0xfca5a5, size: 19, radius: 16 });

    this.msg = text(this, 640, 578, '', 17, hex(COLOR.yellow));
    button(this, 640, 658, 250, 52, '⬅  Kembali', () => this.scene.start('MenuScene'), { variant: 'glass', size: 21, radius: 26 });

    this.input.keyboard.on('keydown-ESC', () => {
      if (!this.isModalOpen) this.scene.start('MenuScene');
    });
    this.refresh();
  }

  refresh() {
    this.soundBtn.setLabel(Storage.isSoundOn() ? '🔊  Suara & Musik: ON' : '🔇  Suara & Musik: OFF');
    this.nameBtn.setLabel(`👤  Nama: ${Storage.getPlayerName()} (Ubah)`);
    this.genderBtn.setLabel(Storage.getGender() === 'female' ? '👧  Karakter: Siswi (Wanita)' : '👦  Karakter: Siswa (Pria)');
    this.facingBtn.setLabel(Storage.getFacing() === 'front' ? '👀  Arah di Game: Menghadap Depan' : '🏃  Arah di Game: Menghadap Jalan');
    const scores = LEVEL_ORDER.map((k) => `${LEVELS[k].label}: ${Storage.getHigh(k)}`);
    this.scoreT.setText(`${scores.slice(0, 3).join('  |  ')}\n${scores.slice(3).join('  |  ')}`);
  }
}
