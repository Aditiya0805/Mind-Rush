import Phaser from 'phaser';
import { COLOR, LEVEL_ORDER, hex } from '../config.js';
import { text, button, glassCard } from '../ui/UI.js';
import { drawCityBackdrop } from '../ui/Backdrop.js';
import { Storage } from '../systems/Storage.js';
import { showNameModal } from '../ui/NameModal.js';
import { Sfx } from '../audio/Sfx.js';
import Student from '../characters/Student.js';
import Teacher from '../characters/Teacher.js';

export default class MenuScene extends Phaser.Scene {
  constructor() { super('MenuScene'); }

  create() {
    this.isModalOpen = false;
    this.cameras.main.fadeIn(300, 7, 20, 47);
    drawCityBackdrop(this);

    // Partikel kunang-kunang hangat melayang di udara kota
    this.particles = [];
    this.sparkG = this.add.graphics().setDepth(5);
    for (let i = 0; i < 32; i++) {
      this.particles.push({
        x: Math.random() * 1280,
        y: Math.random() * 580,
        vx: (Math.random() - 0.5) * 20,
        vy: -12 - Math.random() * 18,
        r: 1.5 + Math.random() * 2.4,
        alpha: 0.2 + Math.random() * 0.65,
        col: i % 3 === 0 ? COLOR.sky : COLOR.yellow,
      });
    }

    // Judul MIND RUSH (aset ilustrasi logo PNG jika sudah dimuat, atau fallback teks arcade)
    let logoTargets;
    if (this.textures.exists('logo-mind-rush')) {
      const logoImg = this.add.image(276, 152, 'logo-mind-rush').setScale(0.49).setDepth(6);
      logoTargets = [logoImg];
    } else {
      const sh1 = { shadow: { offsetX: 0, offsetY: 4, color: hex(COLOR.royal), blur: 20, fill: true } };
      const sh2 = { shadow: { offsetX: 0, offsetY: 4, color: hex(COLOR.yellow), blur: 22, fill: true } };
      const tMind = text(this, 76, 114, 'MIND', 108, '#e0f2fe', {
        fontStyle: 'bold italic',
        stroke: '#07142f',
        strokeThickness: 12,
        ...sh1,
      }, [0, 0.5]).setAngle(-2);

      const tRush = text(this, 108, 214, 'RUSH', 108, hex(COLOR.yellow), {
        fontStyle: 'bold italic',
        stroke: '#07142f',
        strokeThickness: 12,
        ...sh2,
      }, [0, 0.5]).setAngle(-2);
      logoTargets = [tMind, tRush];
    }

    // Efek mengambang hidup agar judul tidak kaku
    this.tweens.add({
      targets: logoTargets,
      y: '+=7',
      duration: 1900,
      yoyo: true,
      repeat: -1,
      ease: 'Sine.easeInOut',
    });

    // Panel Kaca Frosted Glassmorphism di sisi kiri
    glassCard(this, 68, 298, 416, 366, {
      radius: 22,
      fill: COLOR.navy,
      alpha: 0.72,
      border: 0x93c5fd,
      borderAlpha: 0.45,
    });

    // Tagline Pill
    const tagG = this.add.graphics();
    tagG.fillStyle(0x0ea5e9, 0.34).fillRoundedRect(87, 316, 378, 42, 12);
    tagG.lineStyle(1.5, 0x38bdf8, 0.85).strokeRoundedRect(87, 316, 378, 42, 12);
    text(this, 276, 337, '⚡  THINK FAST. ANSWER SMART.', 19, '#e0f2fe');

    // Rekor Tertinggi Pill
    const bestScore = Math.max(...LEVEL_ORDER.map((k) => Storage.getHigh(k)));
    const recG = this.add.graphics();
    recG.fillStyle(0xb45309, 0.32).fillRoundedRect(87, 370, 378, 36, 11);
    recG.lineStyle(1.5, COLOR.yellow, 0.65).strokeRoundedRect(87, 370, 378, 36, 11);
    text(
      this,
      276,
      388,
      bestScore > 0 ? `🏆  Rekor Tertinggi: ${bestScore} Poin` : '🏆  Ayo Cetak Rekor Pertamamu!',
      16,
      hex(COLOR.yellow),
    );

    // Tombol Menu Kapsul Kaca (Primary Cyan + Secondary Dark Glass)
    this.startBtn = button(this, 276, 456, 378, 66, '▶   Start Game', () => this.scene.start('LevelScene'), {
      variant: 'primary',
      size: 27,
      radius: 16,
    });
    const setBtn = button(this, 276, 536, 378, 54, '⚙   Settings', () => this.scene.start('SettingsScene'), {
      variant: 'glass',
      size: 22,
      radius: 15,
    });
    const aboutBtn = button(this, 276, 604, 378, 54, 'ℹ   About Game', () => this.scene.start('AboutScene'), {
      variant: 'glass',
      size: 22,
      radius: 15,
    });

    // Animasi masuk bertahap (staggered pop-in) pada tombol menu
    [this.startBtn, setBtn, aboutBtn].forEach((b, idx) => {
      b.setScale(0.92).setAlpha(0);
      this.tweens.add({
        targets: b,
        scale: 1,
        alpha: 1,
        duration: 380,
        delay: 80 + idx * 75,
        ease: 'Back.easeOut',
      });
    });

    // Tombol Cepat Mute / Unmute Suara di Pojok Kanan Atas
    this.soundBtn = button(this, 1220, 44, 56, 56, Storage.isSoundOn() ? '🔊' : '🔇', () => {
      const state = Sfx.toggleSound();
      this.soundBtn.setLabel(state ? '🔊' : '🔇');
    }, { variant: 'glass', size: 22, radius: 18 });

    // Karakter Siswa (menghadap depan!) & Pak Tono
    this.student = new Student(this, 888, 515, { facing: 'front' }).setScale(1.48);
    this.teacher = new Teacher(this, 1118, 615).setScale(1.56);

    // Kontrol Kustomisasi Kapsul Kaca di bawah karakter siswa
    this.maleBtn = button(this, 822, 590, 124, 40, '👦 Pria', () => this.selectGender('male'), {
      variant: 'glass',
      size: 16,
      radius: 20,
    });
    this.femaleBtn = button(this, 956, 590, 124, 40, '👧 Wanita', () => this.selectGender('female'), {
      variant: 'glass',
      size: 16,
      radius: 20,
    });
    this.refreshGenderButtons();

    this.nameBtn = button(this, 858, 642, 196, 42, `✏️  ${Storage.getPlayerName()}`, () => this.openNameDialog(), {
      variant: 'glass',
      size: 16,
      radius: 21,
    });
    this.flipBtn = button(this, 990, 642, 56, 42, '🔄', () => {
      const f = this.student.toggleFacing();
      const tip = text(this, 888, 305, f === 'front' ? '👀 Hadap Depan' : '🏃 Hadap Belakang', 17, hex(COLOR.sky), {
        stroke: '#07142f',
        strokeThickness: 4,
      }).setDepth(50);
      this.tweens.add({ targets: tip, y: 275, alpha: 0, duration: 850, onComplete: () => tip.destroy() });
    }, { variant: 'glass', size: 19, radius: 21 });

    // Interaksi Siswa di Menu: Klik atau Spasi/Up untuk Lompat & Salto!
    this.student.setInteractive(new Phaser.Geom.Rectangle(-40, -180, 80, 180), Phaser.Geom.Rectangle.Contains).on('pointerup', () => {
      if (!this.isModalOpen) this.doStudentStunt();
    });

    this.input.keyboard.on('keydown-SPACE', () => {
      if (!this.isModalOpen) this.doStudentStunt();
    });
    this.input.keyboard.on('keydown-UP', () => {
      if (!this.isModalOpen) this.doStudentStunt();
    });

    // Interaksi klik Pak Tono yang lucu
    this.teacher.setInteractive(new Phaser.Geom.Rectangle(-45, -220, 90, 220), Phaser.Geom.Rectangle.Contains).on('pointerup', () => {
      if (this.isModalOpen) return;
      Sfx.play('click');
      this.teacher.setAngry(true);
      const bubble = text(this, 1070, 350, 'Pak Tono: "Ayo belajar, jangan lari!"', 19, hex(COLOR.yellow), {
        stroke: '#07142f',
        strokeThickness: 4,
      }).setDepth(50);
      this.tweens.add({
        targets: bubble,
        y: 320,
        alpha: 0,
        duration: 1500,
        ease: 'Quad.easeOut',
        onComplete: () => {
          bubble.destroy();
          this.teacher.setAngry(false);
        },
      });
    });
  }

  selectGender(g) {
    if (this.isModalOpen) return;
    Storage.setGender(g);
    this.student.setGender(g);
    this.refreshGenderButtons();
  }

  refreshGenderButtons() {
    const g = Storage.getGender();
    this.maleBtn.paint(g === 'male' ? COLOR.royal : 0x162447);
    this.femaleBtn.paint(g === 'female' ? 0xec4899 : 0x162447);
  }

  doStudentStunt() {
    const act = this.student.jump();
    if (act === 'salto') {
      Sfx.play('salto');
      const t = text(this, 888, 295, '✨ SALTO!', 24, hex(COLOR.yellow), { stroke: '#07142f', strokeThickness: 4 }).setDepth(50);
      this.tweens.add({ targets: t, y: 255, alpha: 0, duration: 1000, onComplete: () => t.destroy() });
    } else if (act === 'jump') {
      Sfx.play('jump');
    }
  }

  openNameDialog() {
    if (this.isModalOpen) return;
    showNameModal(this, (newName, newGender) => {
      this.student.setName(newName);
      this.student.setGender(newGender);
      this.nameBtn.setLabel(`✏️  ${newName}`);
      this.refreshGenderButtons();
    });
  }

  update(_, delta) {
    const dt = delta / 1000;
    this.student.tick(dt, 1.05);
    this.teacher.tick(dt, 1.05);

    const sG = this.sparkG;
    sG.clear();
    this.particles.forEach((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < 0) { p.y = 610; p.x = Math.random() * 1280; }
      if (p.x < 0) p.x = 1280;
      if (p.x > 1280) p.x = 0;
      sG.fillStyle(p.col, p.alpha).fillCircle(p.x, p.y, p.r);
    });
  }
}
