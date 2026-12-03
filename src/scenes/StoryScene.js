import Phaser from 'phaser';
import { W, H, COLOR, LEVELS, hex } from '../config.js';
import { text, button, glassCard } from '../ui/UI.js';
import { drawCityBackdrop } from '../ui/Backdrop.js';
import { STORIES } from '../data/story.js';
import { Storage } from '../systems/Storage.js';
import { Sfx } from '../audio/Sfx.js';
import Student from '../characters/Student.js';
import Teacher from '../characters/Teacher.js';

export default class StoryScene extends Phaser.Scene {
  constructor() { super('StoryScene'); }

  init(data) {
    this.levelKey = data.level || 'level1';
    this.mode = data.mode === 'outro' ? 'outro' : 'intro';
    this.result = data.result || null;
  }

  create() {
    this.finished = false;
    this.story = STORIES[this.levelKey] || STORIES.level1;
    this.levelCfg = LEVELS[this.levelKey] || LEVELS.level1;
    this.beats = this.story[this.mode] || this.story.intro;
    this.beatIdx = 0;
    this.fullText = '';
    this.shownChars = 0;
    this.typing = false;
    this.typeTimer = null;

    this.cameras.main.fadeIn(350, 7, 20, 47);

    // 1. Latar Zona Kota Aksara (aset PNG khusus zona jika dimuat, atau fallback vektor)
    const mood = this.story.mood;
    const isLit = this.mode === 'outro';
    const zoneKey = `bg-zone${this.levelCfg.number}`;
    this.hasZoneArt = this.textures.exists(zoneKey);

    if (this.hasZoneArt) {
      this.add.image(W / 2, H / 2, zoneKey).setDisplaySize(W, H).setDepth(-10);
      this.add.rectangle(W / 2, H / 2, W, H, mood.tint, isLit ? 0.06 : 0.34).setDepth(-5);
    } else {
      drawCityBackdrop(this);
      this.add.rectangle(W / 2, H / 2, W, H, mood.tint, isLit ? mood.tintAlpha * 0.48 : mood.tintAlpha * 0.85).setDepth(-5);
    }

    // Latar tengah panggung (gerbang sekolah / pasar / menara / balai kota + teras jalan)
    this.stageG = this.add.graphics().setDepth(-2);
    this.glowG = this.add.graphics().setDepth(-1);
    this.beamG = this.add.graphics().setDepth(7);
    this.moteG = this.add.graphics().setDepth(4);

    this.motes = Array.from({ length: 28 }, () => ({
      x: Math.random() * W,
      y: Math.random() * 440,
      vx: (Math.random() - 0.5) * 14,
      vy: -10 - Math.random() * 18,
      r: 1.5 + Math.random() * 2.5,
      a: 0.25 + Math.random() * 0.6,
    }));

    // 2. Header Zona & Target SDG 4 (Kapsul Kaca Atas)
    glassCard(this, W / 2 - 295, 20, 590, 62, {
      radius: 20,
      alpha: 0.78,
      border: mood.glow,
      borderAlpha: 0.65,
    }).setDepth(10);
    const modeTag = isLit ? '💡 ZONA MENYALA' : this.levelCfg.label;
    text(this, W / 2, 39, `${modeTag}  •  ${this.story.zone}`, 21, hex(COLOR.yellow)).setDepth(11);
    text(this, W / 2, 64, this.story.sdgTarget, 14, hex(COLOR.sky)).setDepth(11);

    // Tombol Skip di kanan atas
    this.skipBtn = button(this, 1170, 51, 156, 44, 'Lewati ⏭', () => this.finishStory(), {
      variant: 'glass',
      size: 17,
      radius: 22,
    }).setDepth(15);

    // 3. Karakter Pembicara di atas teras panggung
    const stuBaseY = this.hasZoneArt ? 446 : 434;
    const teaBaseY = this.hasZoneArt ? 450 : 440;
    this.student = new Student(this, 245, stuBaseY, {
      name: Storage.getPlayerName(),
      gender: Storage.getGender(),
      facing: 'front',
    }).setScale(1.26).setDepth(6);

    this.teacher = new Teacher(this, 1020, teaBaseY).setScale(1.26).setDepth(6);

    // 4. Kotak Dialog Kaca Buram dengan Neon Cyan Glow
    const boxX = 76, boxY = 460, boxW = 1128, boxH = 232;
    const dGlow = this.add.graphics().setDepth(9);
    dGlow.fillStyle(0x38bdf8, 0.1).fillRoundedRect(boxX - 4, boxY - 4, boxW + 8, boxH + 8, 26);
    glassCard(this, boxX, boxY, boxW, boxH, {
      radius: 24,
      fill: 0x07142f,
      alpha: 0.74,
      border: 0x38bdf8,
      borderAlpha: 0.9,
      strokeWidth: 2.2,
    }).setDepth(10);

    // Area klik kotak dialog untuk mempercepat ketikan / lanjut
    this.clickZone = this.add.rectangle(W / 2, boxY + boxH / 2, boxW, boxH, 0x000000, 0)
      .setDepth(11)
      .setInteractive({ useHandCursor: true })
      .on('pointerup', () => this.advance());

    // Badge Pembicara mengambang di garis atas kotak dialog
    this.speakerBg = this.add.graphics().setDepth(12);
    this.speakerT = text(this, 130, 460, '', 17, '#ffffff', {}, [0, 0.5]).setDepth(13);

    this.pageT = text(this, 1172, 486, '', 16, hex(COLOR.sky), {}, [1, 0.5]).setDepth(12);
    this.bodyT = text(this, 114, 504, '', 23, '#ffffff', {
      wordWrap: { width: 1045 },
      lineSpacing: 8,
    }, [0, 0]).setDepth(12);

    text(this, 114, 650, 'Klik kotak dialog atau tekan Spasi / Enter', 14, '#94a3b8', {}, [0, 0.5]).setDepth(12);
    this.nextBtn = button(this, 1076, 646, 214, 48, 'Lanjut ▶', () => this.advance(), {
      variant: 'primary',
      size: 19,
      radius: 24,
    }).setDepth(14);

    // Input Keyboard
    const kb = this.input.keyboard;
    kb.on('keydown-SPACE', () => this.advance());
    kb.on('keydown-ENTER', () => this.advance());
    kb.on('keydown-ESC', () => this.finishStory());
    this.events.once('shutdown', () => {
      if (this.typeTimer) this.typeTimer.remove();
      kb.off('keydown-SPACE');
      kb.off('keydown-ENTER');
      kb.off('keydown-ESC');
    });

    this.drawStageScenery(0);
    this.showBeat(0);
  }

  // Menggambar pagar, gerbang, menara, pasar, atau balai kota (atau bayangan pijakan pada ilustrasi zona).
  drawStageScenery(time) {
    const g = this.stageG;
    g.clear();
    const isLit = this.mode === 'outro';
    const num = this.levelCfg.number;

    if (this.hasZoneArt) {
      // Bayangan karakter menyatu di teras batu ilustrasi
      g.fillStyle(0x020617, 0.42).fillEllipse(245, 452, 82, 18);
      g.fillStyle(0x020617, 0.42).fillEllipse(1020, 456, 94, 20);
      if (isLit) {
        g.fillStyle(COLOR.yellow, 0.08).fillEllipse(W / 2, 260, 760, 240);
      }
      return;
    }

    // Lantai trotoar / teras kota di bawah kaki karakter (mode fallback vektor)
    g.fillStyle(0x0f1c3a, 0.88).fillRect(0, 428, W, 292);
    g.fillStyle(0x334155, 0.9).fillRect(0, 426, W, 6);
    g.fillStyle(0x1e293b, 0.6).fillRect(0, 432, W, 38);

    // Bayangan refleksi halus karakter di aspal
    g.fillStyle(0x020617, 0.35).fillEllipse(245, 444, 72, 16);
    g.fillStyle(0x020617, 0.35).fillEllipse(1020, 450, 86, 18);

    const fenceCol = 0x060f24;
    const pillarCol = 0x101e3d;
    const lampCol = isLit ? COLOR.yellow : 0x1e293b;

    if (num === 1) {
      // LEVEL 1: Pagar besi & Pilar Gerbang Sekolah
      g.fillStyle(fenceCol).fillRect(0, 408, W, 18);
      for (let x = 16; x < W; x += 26) {
        g.fillRect(x, 308, 6, 118);
        g.fillTriangle(x - 2, 308, x + 8, 308, x + 3, 296);
      }
      g.fillRect(0, 326, W, 5);
      // Pilar gerbang kanan & kiri
      [420, 820].forEach((px) => {
        g.fillStyle(pillarCol).fillRect(px, 260, 44, 166);
        g.fillStyle(0x1e3a8a, 0.7).fillRect(px - 5, 252, 54, 12);
        // Lentera pilar gerbang
        g.fillStyle(lampCol, isLit ? 0.98 : 0.7).fillRoundedRect(px + 10, 224, 24, 28, 6);
        if (isLit) {
          g.fillStyle(COLOR.yellow, 0.22).fillCircle(px + 22, 238, 48);
        }
      });
    } else if (num === 2) {
      // LEVEL 2: Jalan Para Guru (bangunan kelas & tiang lampu)
      g.fillStyle(fenceCol).fillRect(0, 412, W, 14);
      [340, 640, 920].forEach((tx) => {
        g.fillStyle(pillarCol).fillRect(tx - 4, 230, 8, 196);
        g.fillStyle(0x1e293b).fillRoundedRect(tx - 18, 220, 36, 14, 4);
        g.fillStyle(lampCol, isLit ? 0.98 : 0.6).fillCircle(tx, 234, 8);
        if (isLit) {
          g.fillStyle(COLOR.yellow, 0.14).fillTriangle(tx, 234, tx - 60, 428, tx + 60, 428);
        }
      });
      // Jendela kelas menyala di outro
      g.fillStyle(pillarCol).fillRect(460, 290, 340, 136);
      for (let c = 0; c < 4; c++) {
        g.fillStyle(isLit ? COLOR.yellow : 0x0a1329, isLit ? 0.9 : 0.8).fillRect(490 + c * 74, 320, 46, 54);
      }
    } else if (num === 3) {
      // LEVEL 3: Pasar Kesetaraan (kios pasar & untaian lampion)
      [360, 640, 900].forEach((sx) => {
        g.fillStyle(pillarCol).fillRect(sx - 60, 340, 120, 86);
        g.fillStyle(isLit ? 0x1d4ed8 : 0x0f172a).fillTriangle(sx - 72, 340, sx + 72, 340, sx, 296);
      });
      g.lineStyle(2, 0x475569).lineBetween(180, 240, 1100, 240);
      for (let lx = 240; lx <= 1040; lx += 80) {
        const dy = Math.sin((lx - 180) / 920 * Math.PI) * 32;
        const lCol = isLit ? (lx % 160 === 0 ? COLOR.yellow : 0x38bdf8) : 0x1e293b;
        g.fillStyle(lCol, isLit ? 0.95 : 0.7).fillCircle(lx, 240 + dy + 10, 9);
        if (isLit) g.fillStyle(lCol, 0.18).fillCircle(lx, 240 + dy + 10, 26);
      }
    } else if (num === 4) {
      // LEVEL 4: Menara Digital di tengah cakrawala
      g.lineStyle(4, pillarCol).lineBetween(600, 426, 636, 170).lineBetween(680, 426, 644, 170);
      g.lineStyle(3, 0x334155).lineBetween(612, 340, 668, 340).lineBetween(622, 260, 658, 260);
      const sigCol = isLit ? 0x38bdf8 : 0xa855f7;
      const blink = Math.floor(time / 350) % 2 === 0;
      g.fillStyle(sigCol, isLit || blink ? 0.95 : 0.35).fillCircle(640, 165, 9);
      if (isLit || blink) {
        g.lineStyle(2, sigCol, isLit ? 0.6 : 0.35).strokeCircle(640, 165, 28).strokeCircle(640, 165, 50);
      }
    } else {
      // LEVEL 5: Balai Kota Cahaya dengan Kubah & Pilar Megah
      g.fillStyle(pillarCol).fillRect(460, 270, 360, 156);
      g.fillStyle(0x1e293b).fillCircle(640, 270, 68);
      g.fillStyle(pillarCol).fillRect(570, 270, 140, 156);
      for (let cx = 486; cx <= 794; cx += 44) {
        g.fillStyle(isLit ? COLOR.yellow : 0x334155, isLit ? 0.85 : 0.7).fillRect(cx - 5, 290, 10, 136);
      }
      if (isLit) {
        g.fillStyle(COLOR.yellow, 0.25).fillCircle(640, 240, 160);
      }
    }
  }

  showBeat(idx) {
    this.beatIdx = idx;
    const beat = this.beats[idx];
    const pName = Storage.getPlayerName();
    const speakerName = beat.name.replace(/\{player\}/g, pName);
    this.fullText = beat.text.replace(/\{player\}/g, pName);

    // Update badge pembicara kaca buram
    const label = `${beat.badge}  •  ${speakerName}`;
    this.speakerT.setText(label);
    const bw = Math.max(220, this.speakerT.width + 42);
    const badgeCol = beat.speaker === 'teacher' ? 0x7f1d1d : beat.speaker === 'student' ? COLOR.royal : 0x0b1736;
    const borderCol = beat.speaker === 'teacher' ? COLOR.yellow : 0x38bdf8;
    this.speakerBg.clear();
    this.speakerBg.fillStyle(0x020617, 0.5).fillRoundedRect(108, 441, bw, 38, 19);
    this.speakerBg.fillStyle(badgeCol, 0.94).fillRoundedRect(106, 440, bw, 38, 19);
    this.speakerBg.lineStyle(2, borderCol, 0.95).strokeRoundedRect(106, 440, bw, 38, 19);

    // Highlight potret pembicara secara halus
    const stuY = this.hasZoneArt ? 446 : 434;
    const teaY = this.hasZoneArt ? 450 : 440;
    this.tweens.killTweensOf(this.student);
    this.tweens.killTweensOf(this.teacher);
    if (beat.speaker === 'student') {
      this.tweens.add({ targets: this.student, alpha: 1, scale: 1.32, y: stuY - 6, duration: 240, ease: 'Back.easeOut' });
      this.tweens.add({ targets: this.teacher, alpha: 0.48, scale: 1.2, y: teaY, duration: 240 });
      this.student.updateNameTag(true);
    } else if (beat.speaker === 'teacher') {
      this.tweens.add({ targets: this.teacher, alpha: 1, scale: 1.32, y: teaY - 6, duration: 240, ease: 'Back.easeOut' });
      this.tweens.add({ targets: this.student, alpha: 0.52, scale: 1.2, y: stuY, duration: 240 });
      this.student.updateNameTag(false);
    } else {
      this.tweens.add({ targets: this.student, alpha: 0.85, scale: 1.24, y: stuY, duration: 240 });
      this.tweens.add({ targets: this.teacher, alpha: 0.85, scale: 1.24, y: teaY, duration: 240 });
      this.student.updateNameTag(false);
    }

    const isLast = idx >= this.beats.length - 1;
    if (isLast) {
      this.nextBtn.setLabel(this.mode === 'intro' ? 'Mulai Lari! ▶' : 'Lihat Hasil 🏆');
    } else {
      this.nextBtn.setLabel('Lanjut ▶');
    }
    this.pageT.setText(`${idx + 1} / ${this.beats.length}`);

    // Efek mengetik
    if (this.typeTimer) this.typeTimer.remove();
    this.shownChars = 0;
    this.typing = true;
    this.bodyT.setText('');

    this.typeTimer = this.time.addEvent({
      delay: 20,
      loop: true,
      callback: () => {
        this.shownChars++;
        this.bodyT.setText(this.fullText.slice(0, this.shownChars));
        if (this.shownChars >= this.fullText.length) {
          this.typing = false;
          this.typeTimer.remove();
        }
      },
    });
  }

  advance() {
    if (this.finished) return;
    if (this.typing) {
      if (this.typeTimer) this.typeTimer.remove();
      this.typing = false;
      this.shownChars = this.fullText.length;
      this.bodyT.setText(this.fullText);
      return;
    }

    Sfx.play('click');
    if (this.beatIdx + 1 < this.beats.length) {
      this.showBeat(this.beatIdx + 1);
    } else {
      this.finishStory();
    }
  }

  finishStory() {
    if (this.finished) return;
    this.finished = true;
    if (this.typeTimer) this.typeTimer.remove();
    this.cameras.main.fadeOut(300, 7, 20, 47);
    this.cameras.main.once('camerafadeoutcomplete', () => {
      if (this.mode === 'intro') {
        this.scene.start('GameScene', { level: this.levelKey });
      } else {
        this.scene.start('VictoryScene', this.result || { level: this.levelKey, score: 0, high: 0, isNew: false, reason: 'win' });
      }
    });
  }

  update(time, delta) {
    const dt = Math.min(delta / 1000, 0.05);
    this.student.tick(dt, 0.65);
    this.teacher.tick(dt, 0.65);

    this.drawStageScenery(time);

    // Sorotan Senter Pak Tono di malam gelap (mode intro) / Cahaya Kota (mode outro)
    const bG = this.beamG;
    bG.clear();
    const isLit = this.mode === 'outro';
    if (!isLit) {
      const swayY = Math.sin(time / 700) * 26;
      const sx = 948, sy = this.hasZoneArt ? 348 : 338;
      // Gagang senter kecil di tangan kiri Pak Tono
      bG.fillStyle(0x334155).fillRoundedRect(sx - 10, sy - 6, 22, 12, 4);
      bG.fillStyle(0xfef08a).fillCircle(sx - 10, sy, 6);
      // Berkas cahaya senter menyapu ke arah jalan
      bG.fillStyle(0xfef08a, 0.16).fillTriangle(sx - 12, sy, 310, 220 + swayY, 310, 430 + swayY);
      bG.fillStyle(0xffffff, 0.07).fillTriangle(sx - 12, sy, 420, 270 + swayY, 420, 405 + swayY);
    }

    // Cahaya zona menyala
    const g = this.glowG;
    g.clear();
    const pulse = 1 + Math.sin(time / 420) * 0.08;
    g.fillStyle(this.story.mood.glow, isLit ? 0.24 : 0.09).fillCircle(W / 2, 260, 220 * pulse);
    if (isLit) {
      g.fillStyle(COLOR.yellow, 0.14).fillCircle(W / 2, 260, 320 * pulse);
    }

    // Partikel kunang-kunang lembut
    const mG = this.moteG;
    mG.clear();
    this.motes.forEach((m) => {
      m.x += m.vx * dt;
      m.y += m.vy * dt;
      if (m.y < -10) { m.y = 430; m.x = Math.random() * W; }
      if (m.x < 0) m.x = W;
      if (m.x > W) m.x = 0;
      mG.fillStyle(isLit ? COLOR.yellow : this.story.mood.glow, m.a).fillCircle(m.x, m.y, m.r);
    });
  }
}
