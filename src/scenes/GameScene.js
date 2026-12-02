import Phaser from 'phaser';
import { W, H, COLOR, LEVELS, QUIZ_TIME, MAX_LIVES, hex } from '../config.js';
import { text, button, glassCard } from '../ui/UI.js';
import { Sfx } from '../audio/Sfx.js';
import { Storage } from '../systems/Storage.js';
import { pickTonoComment } from '../data/story.js';
import QuizManager from '../systems/QuizManager.js';
import ChaseSystem from '../systems/ChaseSystem.js';
import RoadWorld, { CX, laneW, lineY, scaleAt, laneX } from '../systems/RoadWorld.js';
import Student from '../characters/Student.js';
import Teacher from '../characters/Teacher.js';

const MC_Q = 0.74; // posisi MC pada proyeksi jalan
const QUIZ_X = 888;
const QUIZ_W = 376;
const QUIZ_CX = QUIZ_X + QUIZ_W / 2;

const POWERUPS = [
  { key: 'fifty', shortcut: 'Q', label: '50/50', icon: '✂', color: 0x38bdf8 },
  { key: 'freeze', shortcut: 'E', label: 'Beku', icon: '❄️', color: 0x22d3ee },
  { key: 'skip', shortcut: 'R', label: 'Lewat', icon: '⏭', color: 0xa78bfa },
  { key: 'double', shortcut: 'T', label: '2x Skor', icon: '⚡', color: 0xfacc15 },
];

export default class GameScene extends Phaser.Scene {
  constructor() { super('GameScene'); }
  init(data) { this.levelKey = LEVELS[data.level] ? data.level : 'level1'; }

  create() {
    this.cfg = LEVELS[this.levelKey];
    this.quizTime = this.cfg.timeLimit || QUIZ_TIME;
    this.currentQuizMax = this.quizTime;
    this.quiz = new QuizManager(this.levelKey);
    this.chase = new ChaseSystem(this.cfg);
    this.score = 0; this.displayScore = 0; this.lives = MAX_LIVES; this.lane = 1; this.elapsed = 0;
    this.timeLeft = this.quizTime; this.state = 'idle'; this.current = null; this.laneOffset = 0;
    this.combo = 0;
    this.lastCommentQ = -99;
    this.lastCommentText = '';
    this.shownLowLifeComment = false;
    this.shownDangerComment = false;
    this.tonoTimer = null;

    // Power-up state
    this.powerups = { fifty: 1, freeze: 0, skip: 0, double: 0 };
    this.freezeLeft = 0;
    this.doubleActive = false;
    this.eliminatedOpts = new Set();
    this.usedFiftyThisQ = false;

    this.teacherSide = 0.72;
    this.world = new RoadWorld(this, this.cfg);

    // Speed Lines Effect
    this.speedLinesG = this.add.graphics().setDepth(15);
    this.speedLines = [];
    for (let i = 0; i < 18; i++) {
      this.speedLines.push({
        s: Math.random() > 0.5 ? 1 : -1,
        p: Math.random(),
        len: 40 + Math.random() * 60,
      });
    }

    // Partikel pecahan / percikan
    this.particles = [];
    this.partG = this.add.graphics().setDepth(28);

    // Karakter Guru Pak Tono & Siswa
    const initTq = Phaser.Math.Linear(0.86, 0.99, this.chase.dist / 100);
    this.teacher = new Teacher(this, CX + laneW(initTq) * this.teacherSide, lineY(initTq))
      .setDepth(11)
      .setScale(scaleAt(initTq) * 0.96);
    this.student = new Student(this, laneX(1, MC_Q), lineY(MC_Q), {
      name: Storage.getPlayerName(),
      gender: Storage.getGender(),
      facing: Storage.getFacing(),
    }).setDepth(10).setScale(scaleAt(MC_Q) * 0.92);

    this.buildHud();
    this.buildPowerupHud();
    this.buildQuizPanel();

    const kb = this.input.keyboard;
    this.keys = kb.addKeys({
      left: 'LEFT',
      right: 'RIGHT',
      up: 'UP',
      space: 'SPACE',
      w: 'W',
      f: 'F',
      q: 'Q',
      e: 'E',
      r: 'R',
      t: 'T',
    });
    kb.on('keydown-ESC', () => this.pauseGame());

    kb.on('keydown', (event) => {
      if (this.scene.isPaused() || this.state !== 'asking' || event.repeat) return;
      const k = event.key ? event.key.toUpperCase() : '';
      const code = event.code || '';
      let idx = -1;
      if (k === 'A' || k === '1' || code === 'KeyA' || code === 'Digit1' || code === 'Numpad1') idx = 0;
      else if (k === 'B' || k === '2' || code === 'KeyB' || code === 'Digit2' || code === 'Numpad2') idx = 1;
      else if (k === 'C' || k === '3' || code === 'KeyC' || code === 'Digit3' || code === 'Numpad3') idx = 2;
      else if (k === 'D' || k === '4' || code === 'KeyD' || code === 'Digit4' || code === 'Numpad4') idx = 3;

      if (idx !== -1) {
        if (this.current && this.current.kind === 'tf' && idx > 1) return;
        if (this.eliminatedOpts.has(idx)) return;
        this.answer(idx);
      }
    });

    this.events.once('shutdown', () => {
      if (this.tonoTimer) this.tonoTimer.remove();
      kb.off('keydown');
      kb.off('keydown-ESC');
    });

    // Mulai BGM
    Sfx.startBgm();

    this.nextQuestion();
  }

  // ---------- UI & HUD ----------
  buildHud() {
    glassCard(this, 18, 16, 438, 164, {
      radius: 20,
      fill: 0x0e1e40,
      alpha: 0.72,
      border: 0x7dd3fc,
      borderAlpha: 0.72,
      glow: true,
      glowColor: 0x38bdf8,
      sheenAlpha: 0.14,
    }).setDepth(20);

    this.scoreT = text(this, 36, 42, 'SKOR 0', 26, '#ffffff', {}, [0, 0.5]).setDepth(21);
    this.comboT = text(this, 198, 42, '', 18, hex(COLOR.yellow), {}, [0, 0.5]).setDepth(21);
    text(this, 436, 42, this.cfg.label, 18, '#fbbf24', {}, [1, 0.5]).setDepth(21);

    this.heartG = this.add.graphics().setDepth(21);
    this.distT = text(this, 36, 122, 'Jarak Pak Tono: 82 m', 16, '#93c5fd', {}, [0, 0.5]).setDepth(21);
    this.radarG = this.add.graphics().setDepth(21);

    this.flipBtn = button(this, 756, 48, 54, 54, '', () => this.toggleCharacterFacing(), {
      variant: 'glass',
      fill: 0x0e1f45,
      hover: 0x1d3b7a,
      border: 0x7dd3fc,
      borderAlpha: 0.75,
      alpha: 0.78,
      radius: 27,
    }).setDepth(21);
    const flipIcon = this.add.graphics();
    flipIcon.lineStyle(2.8, 0xffffff, 0.96);
    flipIcon.beginPath();
    flipIcon.arc(0, 1, 10, -Math.PI * 0.85, Math.PI * 0.45, false);
    flipIcon.strokePath();
    flipIcon.fillStyle(0xffffff, 0.96).fillTriangle(10, -4, 4, -12, 13, -10);
    this.flipBtn.add(flipIcon);

    this.pauseBtn = button(this, 828, 48, 54, 54, '', () => this.pauseGame(), {
      variant: 'glass',
      fill: 0x0e1f45,
      hover: 0x1d3b7a,
      border: 0x7dd3fc,
      borderAlpha: 0.75,
      alpha: 0.78,
      radius: 27,
    }).setDepth(21);
    const pauseIcon = this.add.graphics();
    pauseIcon.fillStyle(0xffffff, 0.96).fillRoundedRect(-7, -9, 5, 18, 2.5).fillRoundedRect(2, -9, 5, 18, 2.5);
    this.pauseBtn.add(pauseIcon);

    // Vignette bahaya merah
    this.vignette = this.add.graphics().setDepth(19).setAlpha(0);
    this.vignette.lineStyle(18, COLOR.red, 1).strokeRect(6, 6, 868, 708);
    this.buildTonoBubble();
    this.refreshHud();
  }

  drawPowerupIcon(g, key, x, y, col, active) {
    const a = active ? 0.98 : 0.6;
    if (key === 'fifty') {
      g.lineStyle(2, col, a).lineBetween(x - 6, y - 5, x + 6, y + 5).lineBetween(x - 6, y + 5, x + 6, y - 5);
      g.fillStyle(col, a).fillCircle(x - 6, y - 5, 2.5).fillCircle(x - 6, y + 5, 2.5);
    } else if (key === 'freeze') {
      g.lineStyle(1.8, col, a)
        .lineBetween(x - 6, y, x + 6, y)
        .lineBetween(x, y - 6, x, y + 6)
        .lineBetween(x - 4.5, y - 4.5, x + 4.5, y + 4.5)
        .lineBetween(x - 4.5, y + 4.5, x + 4.5, y - 4.5);
    } else if (key === 'skip') {
      g.fillStyle(col, a)
        .fillTriangle(x - 7, y - 5, x - 7, y + 5, x - 1, y)
        .fillTriangle(x, y - 5, x, y + 5, x + 6, y);
      g.fillRect(x + 6, y - 5, 2, 10);
    } else {
      g.fillStyle(col, a).fillTriangle(x + 1, y - 7, x - 5, y + 1, x, y + 1).fillTriangle(x - 1, y + 7, x + 5, y - 1, x, y - 1);
    }
  }

  buildPowerupHud() {
    this.puSlots = {};
    POWERUPS.forEach((p, idx) => {
      const cx = 57 + idx * 86;
      const cy = 220;
      const w = 78, h = 58;
      const c = this.add.container(cx, cy).setSize(w, h).setDepth(21);
      const bg = this.add.graphics();
      const keyT = text(this, -w / 2 + 8, -h / 2 + 7, p.shortcut, 12, hex(COLOR.yellow), {}, [0, 0]);
      const cntT = text(this, w / 2 - 8, -h / 2 + 7, 'x0', 12, '#ffffff', {}, [1, 0]);
      const lblT = text(this, 9, 12, p.label, 12, '#ffffff');
      c.add([bg, keyT, cntT, lblT]);
      c.setInteractive({ useHandCursor: true });
      c.on('pointerup', () => {
        if (!this.scene.isPaused()) this.usePowerup(p.key);
      });
      this.puSlots[p.key] = { c, bg, cntT, lblT, def: p, w, h };
    });
    this.powerStatusT = text(this, 20, 256, '', 13, hex(COLOR.yellow), { stroke: '#07142f', strokeThickness: 3 }, [0, 0]).setDepth(21);
    this.refreshPowerupHud();
  }

  refreshPowerupHud() {
    if (!this.puSlots) return;
    POWERUPS.forEach((p) => {
      const slot = this.puSlots[p.key];
      const count = this.powerups[p.key] || 0;
      const active = (p.key === 'freeze' && this.freezeLeft > 0) || (p.key === 'double' && this.doubleActive);
      const { bg, cntT, lblT, w, h } = slot;
      const lit = count > 0 || active;

      bg.clear();
      bg.fillStyle(0x020617, 0.32).fillRoundedRect(-w / 2 + 2, -h / 2 + 4, w, h, 14);
      bg.fillStyle(active ? p.color : 0x0c1b3a, lit ? 0.8 : 0.56)
        .fillRoundedRect(-w / 2, -h / 2, w, h, 14);
      if (lit) {
        bg.fillStyle(0xffffff, 0.12).fillRoundedRect(-w / 2 + 3, -h / 2 + 2, w - 6, 16, 10);
      }
      bg.lineStyle(1.6, active ? COLOR.yellow : lit ? p.color : 0x64748b, lit ? 0.88 : 0.45)
        .strokeRoundedRect(-w / 2, -h / 2, w, h, 14);

      this.drawPowerupIcon(bg, p.key, -21, 12, active ? 0xffffff : p.color, lit);
      cntT.setText(`x${count}`).setColor(count > 0 ? hex(COLOR.yellow) : '#94a3b8');
      lblT.setAlpha(lit ? 0.98 : 0.58);
    });

    const notes = [];
    if (this.freezeLeft > 0) notes.push(`❄️ BEKU ${this.freezeLeft.toFixed(1)}s`);
    if (this.doubleActive) notes.push('⚡ SKOR x2 SIAP');
    this.powerStatusT.setText(notes.join('   '));
  }

  grantRandomPowerup(sourceLabel) {
    const pick = POWERUPS[Math.floor(Math.random() * POWERUPS.length)];
    this.powerups[pick.key] = (this.powerups[pick.key] || 0) + 1;
    this.refreshPowerupHud();
    const msg = `${pick.icon} +1 ${pick.label} (${sourceLabel})`;
    this.floatText(this.student.x, this.student.y - 185, msg, hex(COLOR.sky));
  }

  usePowerup(type) {
    if (this.state !== 'asking' || this.scene.isPaused()) return;
    if ((this.powerups[type] || 0) <= 0) {
      Sfx.play('wrong');
      this.floatText(210, 290, 'Stok power-up kosong!', '#94a3b8');
      return;
    }

    if (type === 'fifty') {
      if (this.current.kind === 'tf') {
        this.floatText(QUIZ_CX, 290, '50/50 hanya untuk soal 4 pilihan!', hex(COLOR.sky));
        return;
      }
      if (this.usedFiftyThisQ) return;
      const wrongs = [0, 1, 2, 3].filter((k) => k !== this.current.answer).sort(() => Math.random() - 0.5).slice(0, 2);
      wrongs.forEach((k) => {
        this.eliminatedOpts.add(k);
        this.btns[k].lock();
        this.btns[k].paint(0x1e293b, '#64748b');
        this.btns[k].setAlpha(0.35);
      });
      this.usedFiftyThisQ = true;
      this.powerups.fifty--;
      Sfx.play('book');
      this.floatText(QUIZ_CX, 290, '✂ 50/50 Aktif!', hex(COLOR.sky));
    } else if (type === 'freeze') {
      if (this.freezeLeft > 0) return;
      this.freezeLeft = 5;
      this.powerups.freeze--;
      Sfx.play('book');
      this.floatText(QUIZ_CX, 95, '❄️ Timer Beku 5 Detik!', hex(COLOR.sky));
    } else if (type === 'skip') {
      this.powerups.skip--;
      this.state = 'feedback';
      this.freezeLeft = 0;
      this.btns.forEach((b) => b.lock());
      this.fbT.setText('⏭ Soal dilewati tanpa penalti!').setColor(hex(COLOR.sky));
      Sfx.play('whoosh');
      this.refreshPowerupHud();
      if (this.quiz.done) return this.finish('win', 1200);
      this.time.delayedCall(900, () => { if (this.state === 'feedback') this.nextQuestion(); });
      return;
    } else if (type === 'double') {
      if (this.doubleActive) return;
      this.doubleActive = true;
      this.powerups.double--;
      Sfx.play('combo');
      this.floatText(QUIZ_CX, 290, '⚡ Skor Soal Berikutnya x2!', hex(COLOR.yellow));
    }

    this.refreshPowerupHud();
  }

  buildTonoBubble() {
    this.tonoBubble = this.add.container(640, 146).setDepth(22).setAlpha(0);
    this.tonoBg = this.add.graphics();
    const who = this.cfg.number >= 5 ? '👨‍🏫 PAK TONO' : '📻 RADIO PAK TONO';
    this.tonoTagT = text(this, 0, -18, who, 12, hex(COLOR.yellow)).setOrigin(0.5);
    this.tonoMsgT = text(this, 0, 7, '', 15, '#ffffff', {
      wordWrap: { width: 336 },
      align: 'center',
      lineSpacing: 3,
    }).setOrigin(0.5);
    this.tonoBubble.add([this.tonoBg, this.tonoTagT, this.tonoMsgT]);
  }

  showTonoComment(category, force = false) {
    if (this.state === 'ending') return;
    const qNum = this.current ? this.current.number : 0;
    if (!force && qNum - this.lastCommentQ < 2) return;

    const msg = pickTonoComment(category, this.cfg.number, Storage.getPlayerName(), this.lastCommentText);
    if (!msg) return;

    this.lastCommentQ = qNum;
    this.lastCommentText = msg;

    const borderColors = {
      combo: COLOR.yellow,
      correct: COLOR.green,
      wrong: COLOR.sky,
      lowLives: COLOR.red,
    };
    const bCol = borderColors[category] || COLOR.sky;

    this.tonoMsgT.setText(`"${msg}"`);
    const bw = 368, bh = 74;
    this.tonoBg.clear();
    this.tonoBg.fillStyle(0x091636, 0.86).fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 16);
    this.tonoBg.lineStyle(2.2, bCol, 0.92).strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 16);
    this.tonoBg.fillStyle(0x091636, 0.86).fillTriangle(-10, bh / 2 - 1, 10, bh / 2 - 1, 0, bh / 2 + 10);
    this.tonoBg.lineStyle(2, bCol, 0.92).lineBetween(-10, bh / 2, 0, bh / 2 + 10).lineBetween(10, bh / 2, 0, bh / 2 + 10);

    this.tweens.killTweensOf(this.tonoBubble);
    this.tonoBubble.setScale(0.88).setAlpha(0);
    this.tweens.add({
      targets: this.tonoBubble,
      alpha: 1,
      scale: 1,
      duration: 240,
      ease: 'Back.easeOut',
    });

    if (this.tonoTimer) this.tonoTimer.remove();
    this.tonoTimer = this.time.delayedCall(3000, () => {
      if (!this.tonoBubble || !this.scene.isActive()) return;
      this.tweens.add({
        targets: this.tonoBubble,
        alpha: 0,
        duration: 320,
        ease: 'Quad.easeIn',
      });
    });
  }

  buildQuizPanel() {
    const x0 = QUIZ_X, pw = QUIZ_W;
    // Panel Kuis Mengambang Neon-Cyan Kaca Buram
    glassCard(this, x0, 16, pw, 688, {
      radius: 22,
      fill: 0x0a1736,
      alpha: 0.78,
      border: 0x38bdf8,
      borderAlpha: 0.92,
      strokeWidth: 2.2,
      glow: true,
      glowColor: 0x38bdf8,
      sheenAlpha: 0.08,
    }).setDepth(20);

    this.qNumT = text(this, x0 + 22, 42, '', 18, '#93c5fd', {}, [0, 0.5]).setDepth(21);
    this.timeT = text(this, x0 + pw - 22, 42, '15', 32, '#ef4444', {}, [1, 0.5]).setDepth(21);
    this.timeG = this.add.graphics().setDepth(21);

    // Kotak teks pertanyaan kaca buram bagian dalam
    glassCard(this, x0 + 20, 94, 336, 178, {
      radius: 18,
      fill: 0x071330,
      alpha: 0.74,
      border: 0x38bdf8,
      borderAlpha: 0.56,
      strokeWidth: 1.5,
      shadowAlpha: 0.25,
    }).setDepth(20);

    this.qT = text(this, x0 + 38, 114, '', 21, '#ffffff', { wordWrap: { width: 300 }, lineSpacing: 6 }, [0, 0]).setDepth(21);
    this.qHintT = text(this, QUIZ_CX, 290, '⌨ Tekan A, B, C, D atau 1 - 4 di keyboard', 13, '#93c5fd', {}, [0.5, 0.5]).setDepth(21);

    this.btns = [0, 1, 2, 3].map((i) => button(this, QUIZ_CX, 342 + i * 80, 336, 66, '', () => this.answer(i), {
      variant: 'glass',
      fill: 0x0d1f47,
      hover: 0x163470,
      border: 0x38bdf8,
      borderAlpha: 0.56,
      alpha: 0.84,
      size: 18,
      radius: 18,
    }).setDepth(21));
    this.fbT = text(this, QUIZ_CX, 656, '', 20, '#ffffff', { wordWrap: { width: 336 }, align: 'center' }).setDepth(21);
  }

  refreshHud() {
    if (this.combo >= 2) {
      this.comboT.setText(`🔥 COMBO x${this.combo}`);
      this.tweens.killTweensOf(this.comboT);
      this.comboT.setScale(1.22);
      this.tweens.add({ targets: this.comboT, scale: 1, duration: 220, ease: 'Back.easeOut' });
    } else {
      this.comboT.setText('');
    }

    const g = this.heartG;
    g.clear();
    for (let i = 0; i < MAX_LIVES; i++) {
      const x = 56 + i * 50, y = 82;
      const alive = i < this.lives;
      // Garis luar gelap & hati 3D mengkilap
      g.fillStyle(0x07142f, alive ? 0.85 : 0.4)
        .fillCircle(x - 9, y, 13.5).fillCircle(x + 9, y, 13.5)
        .fillTriangle(x - 21.5, y + 4, x + 21.5, y + 4, x, y + 26.5);
      g.fillStyle(alive ? 0xef4444 : 0x1e293b, alive ? 1 : 0.72)
        .fillCircle(x - 9, y, 11.5).fillCircle(x + 9, y, 11.5)
        .fillTriangle(x - 19.5, y + 4, x + 19.5, y + 4, x, y + 24);
      if (alive) {
        g.fillStyle(0xb91c1c, 0.35).fillTriangle(x - 14, y + 10, x + 14, y + 10, x, y + 23);
        g.fillStyle(0xfca5a5, 0.55).fillCircle(x - 10, y - 3, 5.5);
        g.fillStyle(0xffffff, 0.85).fillCircle(x - 11, y - 5, 2.6);
      }
    }
  }

  drawMiniStudent(g, x, y) {
    const isFemale = Storage.getGender() === 'female';
    g.fillStyle(0x07142f, 1).fillCircle(x, y, 15.5);
    g.fillStyle(0xf1c27d, 1).fillCircle(x, y + 1, 13);
    // Rambut
    g.fillStyle(0x1b1b2f, 1).fillEllipse(x, y - 7, 25, 13);
    if (isFemale) {
      g.fillStyle(0x1b1b2f, 1).fillCircle(x - 12, y - 1, 5).fillCircle(x + 12, y - 1, 5);
      g.fillStyle(0xf43f5e, 1).fillCircle(x + 9, y - 8, 3);
    }
    // Mata & senyum
    g.fillStyle(0x111827, 1).fillCircle(x - 4.5, y + 1, 1.8).fillCircle(x + 4.5, y + 1, 1.8);
    g.lineStyle(1.6, 0x991b1b, 0.9).lineBetween(x - 3, y + 6, x + 3, y + 6);
    g.fillStyle(isFemale ? 0xec4899 : 0x1d4ed8, 1).fillRoundedRect(x - 8, y + 11, 16, 5, 2);
  }

  drawMiniTeacher(g, x, y) {
    g.fillStyle(0x07142f, 1).fillCircle(x, y, 16.5);
    g.fillStyle(0x9ca3af, 1).fillCircle(x - 13, y, 4.5).fillCircle(x + 13, y, 4.5);
    g.fillStyle(0xf1c27d, 1).fillCircle(x, y, 13.5);
    // Kacamata & kumis Pak Tono
    g.fillStyle(0xffffff, 1).lineStyle(1.8, 0x111827, 1)
      .fillCircle(x - 5, y - 1, 4.5).strokeCircle(x - 5, y - 1, 4.5)
      .fillCircle(x + 5, y - 1, 4.5).strokeCircle(x + 5, y - 1, 4.5);
    g.fillStyle(0x111827, 1).fillCircle(x - 5, y - 1, 1.8).fillCircle(x + 5, y - 1, 1.8);
    g.fillStyle(0x9ca3af, 1).fillEllipse(x, y + 5.5, 11, 4);
    g.fillStyle(0xef4444, 1).fillRect(x - 2, y + 10, 4, 5);
  }

  drawBars() {
    const d = this.chase.dist;
    const col = d > 50 ? 0x22d3ee : d > 25 ? COLOR.yellow : COLOR.red;

    // Jalur Mini-map Pengejaran dengan Avatar Kepala Kartun
    const rG = this.radarG;
    rG.clear();
    const bx = 36, by = 142, bw = 398, bh = 18;
    rG.fillStyle(0x0a1530, 0.88).fillRoundedRect(bx, by, bw, bh, 9);

    const studentX = bx + 114;
    const teacherX = Math.max(studentX, studentX + ((bw - 140) * d) / 100);
    // Jarak progres belakang murid (ungu-biru) + rentang aman ke Pak Tono (cyan menyala)
    rG.fillStyle(0x4f46e5, 0.82).fillRoundedRect(bx + 2, by + 2, studentX - bx, bh - 4, 7);
    if (teacherX > studentX) {
      rG.fillStyle(col, 0.85).fillRoundedRect(studentX, by + 2, teacherX - studentX, bh - 4, 7);
      rG.fillStyle(0xffffff, 0.25).fillRoundedRect(studentX + 2, by + 3, Math.max(4, teacherX - studentX - 4), 4, 2);
    }
    rG.lineStyle(1.8, 0x38bdf8, 0.85).strokeRoundedRect(bx, by, bw, bh, 9);

    this.drawMiniStudent(rG, studentX, by + bh / 2);
    this.drawMiniTeacher(rG, teacherX, by + bh / 2);

    this.distT.setText(`Jarak Pak Tono: ${Math.ceil(d)} m`);

    // Progress Bar & Timer Kuis
    const t = Math.max(0, this.timeLeft);
    const frozen = this.freezeLeft > 0;
    const barCol = frozen ? 0x38bdf8 : t > 5 ? 0x38bdf8 : COLOR.red;
    const numCol = frozen ? 0x38bdf8 : t > 8 ? '#f8fafc' : t > 5 ? hex(COLOR.yellow) : hex(COLOR.red);
    const pulse = !frozen && t <= 5 ? Math.abs(Math.sin(this.time.now / 100)) * 3 : 0;

    this.timeG.clear();
    const tx = QUIZ_X + 20, ty = 68, tw = QUIZ_W - 40, th = 12;
    this.timeG.fillStyle(0x0f172a, 0.85).fillRoundedRect(tx, ty, tw, th, 6);
    const fillTw = Math.max(8, (tw * t) / this.currentQuizMax);
    this.timeG.fillStyle(barCol, 0.95).fillRoundedRect(tx, ty - pulse / 2, fillTw, th + pulse, 6);
    this.timeG.fillStyle(0xffffff, 0.25).fillRoundedRect(tx + 2, ty + 2 - pulse / 2, Math.max(4, fillTw - 4), 4, 2);
    this.timeT.setText(frozen ? `❄️${Math.ceil(t)}` : String(Math.ceil(t))).setColor(numCol);
  }

  createBurst(x, y, color, count = 12) {
    for (let i = 0; i < count; i++) {
      const angle = (Math.PI * 2 * i) / count + (Math.random() - 0.5);
      const spd = 60 + Math.random() * 120;
      this.particles.push({
        x, y,
        vx: Math.cos(angle) * spd,
        vy: Math.sin(angle) * spd - 30,
        r: 3 + Math.random() * 4,
        color,
        alpha: 1,
      });
    }
  }

  floatText(x, y, str, color) {
    const t = text(this, x, y, str, 28, color, { stroke: '#07142f', strokeThickness: 5 }).setDepth(30);
    this.tweens.add({ targets: t, y: y - 65, scale: 1.15, alpha: 0, duration: 950, ease: 'Quad.easeOut', onComplete: () => t.destroy() });
  }

  // ---------- Kuis ----------
  nextQuestion() {
    const q = this.quiz.next();
    this.current = q;
    this.state = 'asking';
    this.eliminatedOpts.clear();
    this.usedFiftyThisQ = false;

    if (q.kind === 'tf') {
      this.currentQuizMax = Math.min(this.quizTime, 8);
      this.qNumT.setText(`⚡ KILAT ${q.number}/${q.total}`).setColor(hex(COLOR.yellow));
      this.qHintT.setText('⌨ Tekan A (Benar) atau B (Salah) / 1 - 2');
      this.btns[0].setVisible(true).setAlpha(1);
      this.btns[0].setLabel('[A]  ✅ Benar');
      this.btns[0].unlock();
      this.btns[1].setVisible(true).setAlpha(1);
      this.btns[1].setLabel('[B]  ❌ Salah');
      this.btns[1].unlock();
      this.btns[2].setVisible(false).lock();
      this.btns[3].setVisible(false).lock();
    } else {
      this.currentQuizMax = this.quizTime;
      this.qNumT.setText(`Pertanyaan ${q.number}/${q.total}`).setColor(hex(COLOR.sky));
      this.qHintT.setText('⌨ Tekan A, B, C, D atau 1 - 4 di keyboard');
      this.btns.forEach((b, i) => {
        b.setVisible(true).setAlpha(1);
        b.setLabel(`[${'ABCD'[i]}]  ${q.options[i]}`);
        b.unlock();
      });
    }

    this.timeLeft = this.currentQuizMax;
    this.qT.setText(q.text).setAlpha(0);
    this.tweens.add({ targets: this.qT, alpha: 1, duration: 180 });
    this.fbT.setText('');
  }

  answer(i) {
    if (this.state !== 'asking') return;
    if (this.eliminatedOpts.has(i)) return;
    this.state = 'feedback';
    this.freezeLeft = 0;

    const q = this.current, ok = i === q.answer;
    this.btns.forEach((b, k) => {
      if (!b.visible) return;
      b.lock();
      if (k === q.answer) {
        b.setAlpha(1);
        b.paint(COLOR.green);
      } else if (k === i) {
        b.paint(COLOR.red);
      }
    });

    if (ok) {
      this.combo++;
      const bonus = this.combo >= 2 ? (this.combo - 1) * 30 : 0;
      const mult = this.doubleActive ? 2 : 1;
      const pts = (100 + bonus) * mult;
      const usedDouble = this.doubleActive;
      this.doubleActive = false;

      this.score += pts;
      this.chase.push(this.cfg.push);

      const doubleTag = usedDouble ? ' (⚡ x2!)' : '';
      if (this.combo >= 2) {
        Sfx.play('combo');
        this.floatText(QUIZ_CX, 290, `🔥 STREAK x${this.combo}! (+${pts})`, hex(COLOR.yellow));
        this.fbT.setText(`Sempurna! +${pts} poin${doubleTag} (Streak x${this.combo})`).setColor(hex(COLOR.green));
        this.student.updateNameTag(true);
      } else {
        Sfx.play('correct');
        this.fbT.setText(`Benar! +${pts} poin${doubleTag}`).setColor(hex(COLOR.green));
      }

      // Hadiah power-up tiap kelipatan combo 2
      if (this.combo >= 2 && this.combo % 2 === 0) {
        this.grantRandomPowerup(`Combo x${this.combo}`);
      }

      this.createBurst(QUIZ_CX, 342 + i * 80, COLOR.green, 16);
    } else {
      this.combo = 0;
      this.doubleActive = false;
      this.student.updateNameTag(false);
      this.lives = Math.max(0, this.lives - 1);
      this.chase.pull(this.cfg.pull);
      this.fbT.setText(`${i < 0 ? 'Waktu habis!' : 'Salah!'} Jawaban: ${q.options[q.answer]}`).setColor(hex(COLOR.red));
      Sfx.play('wrong');
      this.cameras.main.shake(200, 0.01);
      if (i >= 0) this.createBurst(QUIZ_CX, 342 + i * 80, COLOR.red, 16);
    }

    this.refreshHud();
    this.refreshPowerupHud();
    if (this.lives <= 0) return this.finish('lives');
    if (this.quiz.done) return this.finish('win', 1600);

    if (ok) {
      this.showTonoComment(this.combo >= 3 ? 'combo' : 'correct');
    } else if (this.lives === 1 && !this.shownLowLifeComment) {
      this.shownLowLifeComment = true;
      this.showTonoComment('lowLives', true);
    } else {
      this.showTonoComment('wrong');
    }

    this.time.delayedCall(1500, () => { if (this.state === 'feedback') this.nextQuestion(); });
  }

  // ---------- Alur Permainan ----------
  toggleCharacterFacing() {
    if (this.state === 'ending' || this.scene.isPaused()) return;
    const next = this.student.toggleFacing();
    Storage.setFacing(next);
    Sfx.play('click');
    this.floatText(this.student.x, this.student.y - 180, next === 'front' ? '👀 Hadap Depan' : '🏃 Hadap Jalan', hex(COLOR.sky));
  }

  pauseGame() {
    if (this.state === 'ending' || this.scene.isPaused()) return;
    Sfx.stopBgm();
    this.scene.launch('PauseScene', { level: this.levelKey });
    this.scene.pause();
  }

  finish(reason, delay = 1300) {
    if (this.state === 'ending') return;
    this.state = 'ending';
    if (this.tonoTimer) this.tonoTimer.remove();
    Sfx.stopBgm();
    this.chase.stop();
    this.btns.forEach((b) => b.lock());
    const isNew = Storage.setHigh(this.levelKey, this.score);
    if (reason === 'win') {
      Storage.markLevelCleared(this.levelKey, this.cfg.number);
    }
    Sfx.play(reason === 'win' ? 'win' : 'lose');
    const data = { level: this.levelKey, score: this.score, high: Storage.getHigh(this.levelKey), isNew, reason };
    this.time.delayedCall(delay, () => {
      if (reason === 'win') {
        this.scene.start('StoryScene', { level: this.levelKey, mode: 'outro', result: data });
      } else {
        this.scene.start('GameOverScene', data);
      }
    });
  }

  update(_, delta) {
    const dt = Math.min(delta / 1000, 0.05);
    if (this.state === 'ending') return;
    this.elapsed += dt;

    if (this.freezeLeft > 0) {
      this.freezeLeft = Math.max(0, this.freezeLeft - dt);
      this.refreshPowerupHud();
    } else {
      this.chase.update(dt);
    }

    // Kontrol jalur dengan efek kemiringan karakter & suara whoosh
    const J = Phaser.Input.Keyboard.JustDown;
    if (J(this.keys.left)) {
      if (this.lane > 0) {
        this.lane--;
        this.student.setTilt(-14);
        Sfx.play('whoosh');
      }
    }
    if (J(this.keys.right)) {
      if (this.lane < 2) {
        this.lane++;
        this.student.setTilt(14);
        Sfx.play('whoosh');
      }
    }

    // Lompat & Salto Akrobatik (Panah Atas / Spasi / W)
    if (J(this.keys.up) || J(this.keys.space) || J(this.keys.w)) {
      const act = this.student.jump();
      if (act === 'salto') {
        Sfx.play('salto');
        this.floatText(this.student.x, this.student.y - 170, '✨ SALTO!', hex(COLOR.yellow));
      } else if (act === 'jump') {
        Sfx.play('jump');
      }
    }

    // Putar arah hadap karakter (F) & Shortcut Power-Up (Q, E, R, T)
    if (J(this.keys.f)) this.toggleCharacterFacing();
    if (J(this.keys.q)) this.usePowerup('fifty');
    if (J(this.keys.e)) this.usePowerup('freeze');
    if (J(this.keys.r)) this.usePowerup('skip');
    if (J(this.keys.t)) this.usePowerup('double');

    const currentSpeed = Math.min(0.5 + this.elapsed * 0.003, 0.85);
    this.world.update(dt, currentSpeed);

    // Posisi siswa
    const target = laneX(this.lane, MC_Q);
    this.student.x += (target - this.student.x) * Math.min(1, dt * 14);
    const rate = 1 + Math.min(this.elapsed * 0.004, 0.55);

    // Keringat dingin jika bahaya atau nyawa tersisa 1
    this.student.sweating = this.chase.danger || this.lives <= 1;
    this.student.tick(dt, rate);

    // Pak Tono mengejar di sisi samping belakang MC agar tidak bertumpukan
    if (this.lane === 0) this.teacherSide = 0.7;
    else if (this.lane === 2) this.teacherSide = -0.7;
    const targetOffset = (this.student.x - CX) / laneW(MC_Q) + this.teacherSide;
    const tq = Phaser.Math.Linear(0.86, 0.99, this.chase.dist / 100);
    this.laneOffset += (targetOffset - this.laneOffset) * Math.min(1, dt * 3.5);
    this.teacher.setPosition(CX + this.laneOffset * laneW(tq), lineY(tq)).setScale(scaleAt(tq) * 0.96);

    // Pak Tono marah berapi-api jika jarak dekat (< 25m)
    this.teacher.setAngry(this.chase.danger);
    this.teacher.tick(dt, rate);

    // Cek tabrakan item rintangan / buku / orb power-up
    for (const type of this.world.check(this.lane)) {
      const hx = this.student.x, hy = this.student.y - 140 * this.student.scaleX;
      if (type === 'obs') {
        if (this.student.jumpY < -40) {
          if (this.student.isSalto) {
            this.score += 50;
            Sfx.play('combo');
            this.createBurst(hx, hy, COLOR.yellow, 16);
            this.floatText(hx, hy - 40, '🔥 SALTO LEWATI RINTANGAN! +50', hex(COLOR.yellow));
          } else {
            this.score += 25;
            Sfx.play('book');
            this.createBurst(hx, hy, COLOR.sky, 12);
            this.floatText(hx, hy - 40, 'Lompat Bersih! +25', hex(COLOR.sky));
          }
          this.refreshHud();
          continue;
        }

        this.chase.pull(this.cfg.hitPenalty);
        this.student.flash = 0.5;
        this.combo = 0;
        this.student.updateNameTag(false);
        this.cameras.main.shake(160, 0.008);
        Sfx.play('hit');
        this.createBurst(hx, hy, COLOR.red, 15);
        this.floatText(hx, hy, 'Tersandung!', hex(COLOR.red));
      } else if (type === 'powerup') {
        Sfx.play('combo');
        this.createBurst(hx, hy, 0x38bdf8, 16);
        this.grantRandomPowerup('Lintasan');
      } else {
        this.score += 10;
        Sfx.play('book');
        this.createBurst(hx, hy, COLOR.yellow, 12);
        this.floatText(hx, hy, '+10 Buku', hex(COLOR.yellow));
        this.refreshHud();
      }
    }

    // Update anime speed lines
    const slG = this.speedLinesG;
    slG.clear();
    const isFast = this.chase.danger || this.elapsed > 20;
    slG.lineStyle(2, 0xffffff, isFast ? 0.35 : 0.15);
    this.speedLines.forEach((l) => {
      l.p += dt * (isFast ? 2.8 : 1.8);
      if (l.p > 1.2) l.p = 0.1;
      const q = l.p * l.p;
      const lx = CX + l.s * (laneW(q) * 1.52 + 10);
      const ly = lineY(q);
      slG.lineBetween(lx, ly, lx, ly - l.len * scaleAt(q));
    });

    // Update partikel ledakan / percikan
    const pG = this.partG;
    pG.clear();
    this.particles.forEach((p) => {
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 220 * dt;
      p.alpha -= dt * 1.4;
      if (p.alpha > 0) {
        pG.fillStyle(p.color, p.alpha).fillCircle(p.x, p.y, p.r);
      }
    });
    this.particles = this.particles.filter((p) => p.alpha > 0);

    // Animasi angka skor naik halus
    if (this.displayScore < this.score) {
      this.displayScore = Math.min(this.score, this.displayScore + Math.max(1, Math.ceil((this.score - this.displayScore) * Math.min(1, dt * 12))));
      this.scoreT.setText(`SKOR ${this.displayScore}`);
    }

    // Timer kuis countdown (jeda saat Freeze aktif)
    if (this.state === 'asking' && this.freezeLeft <= 0) {
      this.timeLeft -= dt;
      if (this.timeLeft <= 0) { this.timeLeft = 0; this.answer(-1); }
    }

    this.drawBars();

    // Efek vignette deg-degan saat Pak Tono dekat
    this.vignette.setAlpha(this.chase.danger ? 0.35 + 0.3 * Math.abs(Math.sin(this.time.now / 120)) : 0);
    if (this.chase.danger && !this.shownDangerComment && this.state === 'asking') {
      this.shownDangerComment = true;
      this.showTonoComment('lowLives');
    } else if (this.chase.dist >= 45) {
      this.shownDangerComment = false;
    }

    if (this.chase.caught) this.finish('caught', 1100);
  }
}
