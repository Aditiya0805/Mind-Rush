import Phaser from 'phaser';
import { COLOR, hex } from '../config.js';
import { text, button, glassCard } from '../ui/UI.js';
import { drawCityBackdrop } from '../ui/Backdrop.js';

const BODY = [
  'MIND RUSH adalah game edukasi aksi bertema SDG 4: Pendidikan Berkualitas.',
  'Kota Aksara sedang padam! Kamu berlari melintasi 5 zona kota ditemani Pak Tono untuk menyalakan kembali Cahaya Ilmu.',
  'Jawab soal secepat mungkin agar Pak Tono tertinggal jauh. Hindari barikade merah, ambil buku & orb power-up di jalan!',
];

const CONTROLS = [
  '⬅  ➡  Panah Kiri & Kanan   : Berpindah jalur lari',
  '⬆ / Spasi / W              : Lompat (Tekan 2x di udara untuk SALTO!)',
  '🔄  F                      : Putar hadap karakter (Depan / Belakang)',
  '⌨  A / B / C / D atau 1 - 4 : Jawab kuis instan (A/B untuk Kilat)',
  '⚡  Q / E / R / T          : Power-Up (50/50, Beku, Lewat, 2x Skor)',
  '⏸  ESC                      : Jeda permainan',
];

export default class AboutScene extends Phaser.Scene {
  constructor() { super('AboutScene'); }

  create() {
    this.cameras.main.fadeIn(260, 7, 20, 47);
    drawCityBackdrop(this);
    this.add.rectangle(640, 360, 1280, 720, 0x050e26, 0.65);

    glassCard(this, 140, 34, 1000, 582, { radius: 24, alpha: 0.84, border: 0x93c5fd, borderAlpha: 0.55 });

    text(this, 640, 72, 'TENTANG MIND RUSH', 38, hex(COLOR.yellow), {
      fontStyle: 'bold italic',
      stroke: '#07142f',
      strokeThickness: 6,
    });
    text(this, 640, 112, 'SDG 4: Quality Education — Belajar Cepat & Tepat', 17, hex(COLOR.sky));

    text(this, 640, 214, BODY.join('\n\n'), 19, '#e2e8f0', { align: 'center', wordWrap: { width: 920 }, lineSpacing: 4 });

    const kG = this.add.graphics();
    kG.fillStyle(COLOR.ink, 0.72).fillRoundedRect(190, 336, 900, 250, 18);
    kG.lineStyle(1.8, COLOR.yellow, 0.65).strokeRoundedRect(190, 336, 900, 250, 18);

    text(this, 640, 364, '🎮 PANDUAN KONTROL KEYBOARD', 20, hex(COLOR.yellow));
    text(this, 640, 474, CONTROLS.join('\n'), 18, hex(COLOR.sky), { align: 'left', lineSpacing: 9 });

    button(this, 640, 656, 250, 52, '⬅  Kembali', () => this.scene.start('MenuScene'), { variant: 'glass', size: 21, radius: 26 });
    this.input.keyboard.on('keydown-ESC', () => this.scene.start('MenuScene'));
  }
}
