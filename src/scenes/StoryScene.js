import Phaser from 'phaser';
import { W, H, COLOR, LEVELS, hex } from '../config.js';
import { text, button } from '../ui/UI.js';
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

    this.cameras.main.fadeIn(320, 7, 20, 47);

    // 1. Latar Kota Aksara sesuai suasana zona
    drawCityBackdrop(this);
    const mood = this.story.mood;
    this.add.rectangle(W / 2, H / 2, W, H, mood.tint, this.mode === 'outro' ? mood.tintAlpha * 0.65 : mood.tintAlpha).setDepth(-5);

    // Cahaya zona di langit (lebih terang saat outro karena zona berhasil dinyalakan)
    this.glowG = this.add.graphics().setDepth(-3);
    this.moteG = this.add.graphics().setDepth(2);
    this.motes = Array.from({ length: 24 }, () => ({
      x: Math.random() * W,
      y: Math.random() * 440,
      vy: -12 - Math.random() * 18,
      r: 1.5 + Math.random() * 2.5,
      a: 0.3 + Math.random() * 0.55,
    }));

    // 2. Header Zona & Target SDG 4
    const hG = this.add.graphics().setDepth(10);
    hG.fillStyle(COLOR.navy, 0.92).fillRoundedRect(W / 2 - 290, 18, 580, 62, 16);
    hG.lineStyle(2, mood.glow, 0.9).strokeRoundedRect(W / 2 - 290, 18, 580, 62, 16);
    const modeTag = this.mode === 'outro' ? '💡 ZONA MENYALA' : this.levelCfg.label;
    text(this, W / 2, 37, `${modeTag}  •  ${this.story.zone}`, 21, hex(COLOR.yellow)).setDepth(11);
    text(this, W / 2, 62, this.story.sdgTarget, 14, hex(COLOR.sky)).setDepth(11);

    // Tombol Skip di kanan atas
    this.skipBtn = button(this, 1170, 49, 156, 46, 'Lewati ⏭', () => this.finishStory(), { size: 18, fill: COLOR.navy }).setDepth(15);

    // 3. Karakter Pembicara di Panggung (Student & Pak Tono)
    this.student = new Student(this, 250, 434, {
      name: Storage.getPlayerName(),
      gender: Storage.getGender(),
      facing: 'front',
    }).setScale(1.28).setDepth(6);

    this.teacher = new Teacher(this, 1030, 440).setScale(1.28).setDepth(6);

    // 4. Kotak Dialog Cerita (bawah)
    const boxX = 80, boxY = 450, boxW = 1120, boxH = 240;
    const dG = this.add.graphics().setDepth(10);
    dG.fillStyle(COLOR.navy, 0.95).fillRoundedRect(boxX, boxY, boxW, boxH, 20);
    dG.lineStyle(3, mood.glow, 0.95).strokeRoundedRect(boxX, boxY, boxW, boxH, 20);

    // Area klik kotak dialog untuk mempercepat ketikan / lanjut
    this.clickZone = this.add.rectangle(W / 2, boxY + boxH / 2, boxW, boxH, 0x000000, 0)
      .setDepth(11)
      .setInteractive({ useHandCursor: true })
      .on('pointerup', () => this.advance());

    // Badge Pembicara
    this.speakerBg = this.add.graphics().setDepth(12);
    this.speakerT = text(this, 130, 450, '', 18, '#ffffff', {}, [0, 0.5]).setDepth(13);

    this.pageT = text(this, 1168, 474, '', 16, hex(COLOR.sky), {}, [1, 0.5]).setDepth(12);
    this.bodyT = text(this, 120, 492, '', 24, '#ffffff', {
      wordWrap: { width: 1030 },
      lineSpacing: 8,
    }, [0, 0]).setDepth(12);

    text(this, 120, 646, 'Klik kotak dialog atau tekan Spasi / Enter', 15, '#94a3b8', {}, [0, 0.5]).setDepth(12);
    this.nextBtn = button(this, 1074, 644, 210, 48, 'Lanjut ▶', () => this.advance(), { size: 20, fill: COLOR.royal }).setDepth(14);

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

    this.showBeat(0);
  }

  showBeat(idx) {
    this.beatIdx = idx;
    const beat = this.beats[idx];
    const pName = Storage.getPlayerName();
    const speakerName = beat.name.replace(/\{player\}/g, pName);
    this.fullText = beat.text.replace(/\{player\}/g, pName);

    // Update badge pembicara
    const label = `${beat.badge}  •  ${speakerName}`;
    this.speakerT.setText(label);
    const bw = Math.max(220, this.speakerT.width + 40);
    const badgeCol = beat.speaker === 'teacher' ? 0x7f1d1d : beat.speaker === 'student' ? COLOR.royal : COLOR.ink;
    const borderCol = beat.speaker === 'teacher' ? COLOR.yellow : this.story.mood.glow;
    this.speakerBg.clear();
    this.speakerBg.fillStyle(badgeCol, 0.98).fillRoundedRect(110, 431, bw, 38, 12);
    this.speakerBg.lineStyle(2.5, borderCol, 0.95).strokeRoundedRect(110, 431, bw, 38, 12);

    // Highlight potret karakter pembicara
    if (beat.speaker === 'student') {
      this.student.setAlpha(1).setScale(1.36);
      this.student.updateNameTag(true);
      this.teacher.setAlpha(0.38).setScale(1.2);
    } else if (beat.speaker === 'teacher') {
      this.teacher.setAlpha(1).setScale(1.36);
      this.student.setAlpha(0.42).setScale(1.2);
      this.student.updateNameTag(false);
    } else {
      this.student.setAlpha(0.7).setScale(1.26);
      this.student.updateNameTag(false);
      this.teacher.setAlpha(0.7).setScale(1.26);
    }

    // Label tombol Lanjut di kalimat terakhir
    const isLast = idx >= this.beats.length - 1;
    if (isLast) {
      this.nextBtn.setLabel(this.mode === 'intro' ? 'Mulai Lari! ▶' : 'Lihat Hasil 🏆');
    } else {
      this.nextBtn.setLabel('Lanjut ▶');
    }
    this.pageT.setText(`${idx + 1} / ${this.beats.length}`);

    // Mulai efek mengetik (typewriter)
    if (this.typeTimer) this.typeTimer.remove();
    this.shownChars = 0;
    this.typing = true;
    this.bodyT.setText('');

    this.typeTimer = this.time.addEvent({
      delay: 22,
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
      // Langsung tampilkan seluruh kalimat bila masih mengetik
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
    this.student.tick(dt, 0.8);
    this.teacher.tick(dt, 0.8);

    // Cahaya zona menyala
    const g = this.glowG;
    g.clear();
    const pulse = 1 + Math.sin(time / 420) * 0.08;
    const isLit = this.mode === 'outro';
    const glowAlpha = isLit ? 0.28 : 0.12;
    g.fillStyle(this.story.mood.glow, glowAlpha).fillCircle(W / 2, 250, 220 * pulse);
    if (isLit) {
      g.fillStyle(COLOR.yellow, 0.14).fillCircle(W / 2, 250, 320 * pulse);
    }

    // Partikel cahaya lembut
    const mG = this.moteG;
    mG.clear();
    this.motes.forEach((m) => {
      m.y += m.vy * dt;
      if (m.y < -10) { m.y = 450; m.x = Math.random() * W; }
      mG.fillStyle(isLit ? COLOR.yellow : this.story.mood.glow, m.a).fillCircle(m.x, m.y, m.r);
    });
  }
}
