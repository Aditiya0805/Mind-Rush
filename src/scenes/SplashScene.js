import Phaser from 'phaser';
import { W, H, COLOR, hex } from '../config.js';
import { text } from '../ui/UI.js';
import { drawCityBackdrop } from '../ui/Backdrop.js';
import { Storage } from '../systems/Storage.js';
import { Sfx } from '../audio/Sfx.js';
import Student from '../characters/Student.js';
import Teacher from '../characters/Teacher.js';

const STATUS_MSGS = [
  [0.0, 'Memuat bank soal wawasan & SDG 4...'],
  [0.34, 'Menyiapkan lintasan lari kota...'],
  [0.68, 'Membangunkan Pak Tono...'],
  [0.98, 'Siap berlari! ⚡'],
];

const TIPS = [
  '💡 Tips: Tekan A / B / C / D atau 1 - 4 di keyboard untuk menjawab kilat!',
  '💡 Tips: Tekan Spasi / Panah Atas 2x di udara untuk SALTO akrobatik!',
  '💡 Tips: Jawab benar berturut-turut untuk bonus COMBO STREAK!',
  '💡 Tips: Tekan tombol F saat bermain untuk putar hadap karakter!',
];

const ASSET_MANIFEST = [
  ['bg-city-night', 'assets/bg-city-night.png'],
  ['bg-game-sky', 'assets/bg-game-sky.png'],
  ['bg-zone1', 'assets/bg-zone1-gerbang-sekolah.png'],
  ['bg-zone2', 'assets/bg-zone2-jalan-guru.png'],
  ['bg-zone3', 'assets/bg-zone3-pasar-kesetaraan.png'],
  ['bg-zone4', 'assets/bg-zone4-menara-digital.png'],
  ['bg-zone5', 'assets/bg-zone5-balai-kota.png'],
  ['icon-mind-rush', 'assets/icon-mind-rush.png'],
  ['logo-mind-rush', 'assets/logo-mind-rush.png'],
];

export default class SplashScene extends Phaser.Scene {
  constructor() { super('SplashScene'); }

  preload() {
    // Tampilkan bilah muat ringan selama aset gambar diunduh ke memori Phaser
    const missing = ASSET_MANIFEST.filter(([key]) => !this.textures.exists(key));
    if (missing.length === 0) return;

    this._preBg = this.add.graphics().setDepth(50);
    this._preT = text(this, W / 2, H / 2 - 22, 'Menyiapkan aset Kota Aksara...', 18, hex(COLOR.sky)).setDepth(51);

    const drawPre = (v) => {
      if (!this._preBg) return;
      this._preBg.clear();
      this._preBg.fillStyle(0x07142f, 1).fillRect(0, 0, W, H);
      this._preBg.fillStyle(0x0f172a, 0.95).fillRoundedRect(W / 2 - 200, H / 2 + 4, 400, 16, 8);
      this._preBg.fillStyle(0x38bdf8, 0.95).fillRoundedRect(W / 2 - 197, H / 2 + 7, Math.max(10, 394 * v), 10, 5);
    };
    drawPre(0);

    const cleanup = () => {
      this.load.off('progress', drawPre);
      if (this._preBg) { this._preBg.destroy(); this._preBg = null; }
      if (this._preT) { this._preT.destroy(); this._preT = null; }
    };
    this.load.on('progress', drawPre);
    this.load.once('complete', cleanup);
    this.events.once('create', cleanup);

    missing.forEach(([key, path]) => this.load.image(key, path));
  }

  create() {
    this.done = false;
    this.progress = 0;
    this.sparks = [];
    this.bursts = [];
    this.cameras.main.fadeIn(350, 7, 20, 47);

    // Latar kota malam berbintang
    drawCityBackdrop(this);
    this.add.rectangle(W / 2, H / 2, W, H, COLOR.ink, 0.48).setDepth(-5);

    // Layer grafis efek (cahaya radial, partikel kunang-kunang, ledakan intro)
    this.auraG = this.add.graphics().setDepth(1);
    this.sparkG = this.add.graphics().setDepth(2);

    for (let i = 0; i < 36; i++) {
      this.sparks.push({
        x: Math.random() * W,
        y: Math.random() * H,
        vx: (Math.random() - 0.5) * 20,
        vy: -14 - Math.random() * 24,
        r: 1.5 + Math.random() * 2.5,
        alpha: 0.25 + Math.random() * 0.65,
        col: i % 3 === 0 ? COLOR.sky : COLOR.yellow,
      });
    }

    // 1. Badge SDG 4 di atas
    this.badge = this.add.container(W / 2, 42).setDepth(10).setAlpha(0);
    const badgeBg = this.add.graphics();
    const hasIcon = this.textures.exists('icon-mind-rush');
    const bw = hasIcon ? 386 : 350;
    badgeBg.fillStyle(COLOR.navy, 0.9).fillRoundedRect(-bw / 2, -18, bw, 36, 18);
    badgeBg.lineStyle(2, COLOR.sky, 0.9).strokeRoundedRect(-bw / 2, -18, bw, 36, 18);
    if (hasIcon) {
      const iconImg = this.add.image(-bw / 2 + 24, 0, 'icon-mind-rush').setDisplaySize(26, 26);
      const badgeT = text(this, 14, 0, 'GAME EDUKASI • SDG 4', 17, hex(COLOR.sky));
      this.badge.add([badgeBg, iconImg, badgeT]);
    } else {
      const badgeT = text(this, 0, 0, '🎓 GAME EDUKASI • SDG 4', 17, hex(COLOR.sky));
      this.badge.add([badgeBg, badgeT]);
    }

    this.tweens.add({
      targets: this.badge,
      alpha: 1,
      y: 66,
      duration: 500,
      ease: 'Quad.easeOut',
    });

    // 2. Judul MIND RUSH (aset logo PNG atau fallback teks arcade)
    if (this.textures.exists('logo-mind-rush')) {
      this.heroLogo = this.add.image(W / 2, 212, 'logo-mind-rush').setDepth(10).setScale(0.18).setAlpha(0);
      this.tweens.add({
        targets: this.heroLogo,
        alpha: 1,
        scale: 0.54,
        duration: 680,
        ease: 'Back.easeOut',
        onComplete: () => {
          if (this.done) return;
          this.spawnBurst(W / 2, 212, 26);
          this.cameras.main.shake(120, 0.004);
        },
      });
    } else {
      const sh1 = { shadow: { offsetX: 0, offsetY: 4, color: hex(COLOR.royal), blur: 22, fill: true } };
      const sh2 = { shadow: { offsetX: 0, offsetY: 4, color: hex(COLOR.yellow), blur: 24, fill: true } };

      this.tMind = text(this, -260, 152, 'MIND', 112, '#e0f2fe', {
        fontStyle: 'bold italic',
        stroke: '#07142f',
        strokeThickness: 12,
        ...sh1,
      }).setDepth(10).setAngle(-2);
      this.tRush = text(this, W + 260, 256, 'RUSH', 112, hex(COLOR.yellow), {
        fontStyle: 'bold italic',
        stroke: '#07142f',
        strokeThickness: 12,
        ...sh2,
      }).setDepth(10).setAngle(-2);

      this.tweens.add({
        targets: this.tMind,
        x: W / 2,
        duration: 650,
        ease: 'Back.easeOut',
      });

      this.tweens.add({
        targets: this.tRush,
        x: W / 2,
        duration: 650,
        delay: 140,
        ease: 'Back.easeOut',
        onComplete: () => {
          if (this.done) return;
          this.spawnBurst(W / 2, 210, 26);
          this.cameras.main.shake(120, 0.004);
        },
      });
    }

    // Tagline
    this.tagline = text(this, W / 2, 352, '⚡ THINK FAST. ANSWER SMART. ⚡', 22, hex(COLOR.sky), {
      stroke: '#07142f',
      strokeThickness: 4,
    }).setDepth(10).setAlpha(0).setScale(0.85);

    this.tweens.add({
      targets: this.tagline,
      alpha: 1,
      scale: 1,
      duration: 450,
      delay: 650,
      ease: 'Back.easeOut',
    });

    // 3. Kartu Tips Interaktif
    const chosenTip = TIPS[Math.floor(Math.random() * TIPS.length)];
    this.tipBox = this.add.container(W / 2, 430).setDepth(10).setAlpha(0);
    const tipBg = this.add.graphics();
    tipBg.fillStyle(COLOR.navy, 0.85).fillRoundedRect(-275, -22, 550, 44, 12);
    tipBg.lineStyle(1.5, COLOR.yellow, 0.75).strokeRoundedRect(-275, -22, 550, 44, 12);
    const tipT = text(this, 0, 0, chosenTip, 15, '#f8fafc');
    this.tipBox.add([tipBg, tipT]);

    this.tweens.add({
      targets: this.tipBox,
      alpha: 1,
      duration: 500,
      delay: 750,
    });

    // 4. Karakter Siswa & Pak Tono berlari masuk ke panggung
    this.student = new Student(this, -120, 565, {
      name: Storage.getPlayerName(),
      gender: Storage.getGender(),
      facing: 'front',
    }).setScale(1.5).setDepth(8);

    this.teacher = new Teacher(this, W + 140, 595).setScale(1.55).setDepth(8);

    this.tweens.add({
      targets: this.student,
      x: 210,
      duration: 850,
      ease: 'Quad.easeOut',
      onComplete: () => {
        if (this.done) return;
        // Lompat & Salto kecil saat tiba di panggung!
        this.student.jump();
        this.time.delayedCall(260, () => {
          if (!this.done && this.scene.isActive()) this.student.jump();
        });
      },
    });

    this.tweens.add({
      targets: this.teacher,
      x: 1070,
      duration: 900,
      delay: 120,
      ease: 'Quad.easeOut',
      onComplete: () => {
        this.teacher.setAngry(true);
        this.time.delayedCall(1200, () => {
          if (this.teacher && !this.done) this.teacher.setAngry(false);
        });
      },
    });

    // 5. Loading Progress Bar Neon
    this.statusT = text(this, W / 2, 486, STATUS_MSGS[0][1], 17, hex(COLOR.sky)).setDepth(10);
    this.barG = this.add.graphics().setDepth(10);
    this.pctT = text(this, W / 2, 544, '0%', 16, hex(COLOR.yellow)).setDepth(10);

    // 6. Prompt Lewati / Lanjut
    this.skipT = text(this, W / 2, 600, 'Klik layar atau tekan Spasi / Enter untuk masuk', 16, '#cbd5e1')
      .setDepth(10)
      .setAlpha(0);

    this.tweens.add({
      targets: this.skipT,
      alpha: { from: 0.35, to: 0.95 },
      duration: 750,
      delay: 700,
      yoyo: true,
      repeat: -1,
    });

    // Footer versi
    text(this, W / 2, 682, 'MIND RUSH v1.0  •  Belajar Cepat, Raih Masa Depan', 15, '#94a3b8').setDepth(10);

    // Progress animasi smooth 0 -> 1 dalam ~3 detik
    this.tweens.add({
      targets: this,
      progress: 1,
      duration: 3000,
      ease: 'Cubic.easeInOut',
      onComplete: () => {
        this.time.delayedCall(380, () => this.goMenu());
      },
    });

    // Izinkan user skip kapan saja setelah 450ms
    this.time.delayedCall(450, () => {
      if (this.done) return;
      this.input.once('pointerdown', () => {
        Sfx.play('click');
        this.goMenu();
      });
      this.input.keyboard.once('keydown-SPACE', () => {
        Sfx.play('click');
        this.goMenu();
      });
      this.input.keyboard.once('keydown-ENTER', () => {
        Sfx.play('click');
        this.goMenu();
      });
      this.input.keyboard.once('keydown-ESC', () => this.goMenu());
    });
  }

  spawnBurst(x, y, count = 20) {
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + (Math.random() - 0.5) * 0.3;
      const spd = 80 + Math.random() * 190;
      this.bursts.push({
        x,
        y,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd,
        r: 3 + Math.random() * 4,
        alpha: 1,
        col: i % 2 === 0 ? COLOR.yellow : COLOR.sky,
      });
    }
  }

  goMenu() {
    if (this.done) return;
    this.done = true;
    this.cameras.main.fadeOut(350, 7, 20, 47);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      this.scene.start('MenuScene');
    });
  }

  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.05);
    this.student.tick(dt, 1.3);
    this.teacher.tick(dt, 1.3);

    // 1. Efek aura bercahaya di belakang logo MIND RUSH
    const aG = this.auraG;
    aG.clear();
    const pulse = 1 + Math.sin(time / 320) * 0.06;
    aG.fillStyle(COLOR.royal, 0.16).fillCircle(W / 2, 210, 185 * pulse);
    aG.fillStyle(COLOR.sky, 0.08).fillCircle(W / 2, 210, 235 * pulse);
    aG.lineStyle(2, COLOR.sky, 0.22).strokeCircle(W / 2, 210, 175 * pulse);
    aG.lineStyle(1.5, COLOR.yellow, 0.18).strokeCircle(W / 2, 210, 215 * (2 - pulse));

    // 2. Partikel kunang-kunang & burst intro
    const sG = this.sparkG;
    sG.clear();
    this.sparks.forEach((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      if (p.y < -10) { p.y = H + 10; p.x = Math.random() * W; }
      if (p.x < 0) p.x = W;
      if (p.x > W) p.x = 0;
      sG.fillStyle(p.col, p.alpha).fillCircle(p.x, p.y, p.r);
    });

    this.bursts.forEach((b) => {
      b.x += b.vx * dt;
      b.y += b.vy * dt;
      b.vx *= 0.96;
      b.vy *= 0.96;
      b.alpha -= dt * 1.4;
      if (b.alpha > 0) sG.fillStyle(b.col, b.alpha).fillCircle(b.x, b.y, b.r);
    });
    this.bursts = this.bursts.filter((b) => b.alpha > 0);

    // 3. Gambar Loading Bar Neon
    const bw = 480, bh = 22, bx = W / 2 - bw / 2, by = 504;
    const bG = this.barG;
    bG.clear();
    bG.fillStyle(COLOR.ink, 0.95).fillRoundedRect(bx, by, bw, bh, 11);
    bG.lineStyle(2, COLOR.sky, 0.85).strokeRoundedRect(bx, by, bw, bh, 11);

    const fw = Math.max(12, (bw - 6) * this.progress);
    const barCol = this.progress > 0.96 ? COLOR.green : this.progress > 0.5 ? COLOR.yellow : COLOR.sky;
    bG.fillStyle(barCol, 0.95).fillRoundedRect(bx + 3, by + 3, fw, bh - 6, 8);
    // Kilau putih di bagian atas progress bar
    bG.fillStyle(0xffffff, 0.35).fillRoundedRect(bx + 5, by + 5, Math.max(4, fw - 4), 5, 3);

    this.pctT.setText(`${Math.floor(this.progress * 100)}%`);

    let msg = STATUS_MSGS[0][1];
    for (const [threshold, label] of STATUS_MSGS) {
      if (this.progress >= threshold) msg = label;
    }
    this.statusT.setText(msg);
  }
}
