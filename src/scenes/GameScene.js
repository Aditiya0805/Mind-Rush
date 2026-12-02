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

const MC_Q = 0.8; // posisi MC pada proyeksi jalan

const POWERUPS = [
  { key: 'fifty', shortcut: 'Q', label: '50/50', icon: '✂', color: 0x3b82f6 },
  { key: 'freeze', shortcut: 'E', label: 'Beku', icon: '❄️', color: 0x06b6d4 },
  { key: 'skip', shortcut: 'R', label: 'Lewat', icon: '⏭', color: 0x8b5cf6 },
  { key: 'double', shortcut: 'T', label: '2x Skor', icon: '⚡', color: 0xeab308 },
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
    this.teacher = new Teacher(this, CX + laneW(1.1) * 0.72, lineY(1.1)).setDepth(11);
    this.student = new Student(this, laneX(1, MC_Q), lineY(MC_Q), {
      name: Storage.getPlayerName(),
      gender: Storage.getGender(),
      facing: Storage.getFacing(),
    }).setDepth(10).setScale(scaleAt(MC_Q) * 1.1);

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
    glassCard(this, 16, 12, 440, 185, { radius: 20, alpha: 0.84, border: 0x7dd3fc, borderAlpha: 0.65 }).setDepth(20);
    const bar = this.add.graphics().setDepth(20);
    bar.fillStyle(0x0ea5e9, 0.16).fillRoundedRect(24, 18, 424, 46, 13);

    this.scoreT = text(this, 36, 41, 'SKOR 0', 29, '#ffffff', {}, [0, 0.5]).setDepth(21);
    this.comboT = text(this, 224, 41, '', 19, hex(COLOR.yellow), {}, [0, 0.5]).setDepth(21);
    text(this, 434, 41, this.cfg.label, 19, hex(COLOR.yellow), {}, [1, 0.5]).setDepth(21);

    this.heartG = this.add.graphics().setDepth(21);
    this.distT = text(this, 36, 118, 'Jarak Pak Tono: 80 m', 17, hex(COLOR.sky), {}, [0, 0]).setDepth(21);
    this.radarG = this.add.graphics().setDepth(21);

    this.flipBtn = button(this, 768, 44, 54, 54, '🔄', () => this.toggleCharacterFacing(), {
      variant: 'glass',
      size: 20,
      radius: 18,
    }).setDepth(21);
    this.pauseBtn = button(this, 836, 44, 54, 54, 'II', () => this.pauseGame(), {
      variant: 'glass',
      size: 22,
      radius: 18,
    }).setDepth(21);

    // Vignette bahaya merah
    this.vignette = this.add.graphics().setDepth(19).setAlpha(0);
    this.vignette.lineStyle(18, COLOR.red, 1).strokeRect(6, 6, 868, 708);
    this.buildTonoBubble();
    this.refreshHud();
  }

  buildPowerupHud() {
    this.puSlots = {};
    POWERUPS.forEach((p, idx) => {
      const cx = 56 + idx * 86;
      const cy = 236;
      const w = 80, h = 58;
      const c = this.add.container(cx, cy).setSize(w, h).setDepth(21);
      const bg = this.add.graphics();
      const keyT = text(this, -w / 2 + 7, -h / 2 + 5, p.shortcut, 12, hex(COLOR.yellow), {}, [0, 0]);
      const cntT = text(this, w / 2 - 7, -h / 2 + 5, 'x0', 12, '#ffffff', {}, [1, 0]);
      const lblT = text(this, 0, 10, `${p.icon} ${p.label}`, 13, '#ffffff');
      c.add([bg, keyT, cntT, lblT]);
      c.setInteractive({ useHandCursor: true });
      c.on('pointerup', () => {
        if (!this.scene.isPaused()) this.usePowerup(p.key);
      });
      this.puSlots[p.key] = { c, bg, cntT, lblT, def: p, w, h };
    });
    this.powerStatusT = text(this, 18, 274, '', 14, hex(COLOR.yellow), { stroke: '#07142f', strokeThickness: 3 }, [0, 0]).setDepth(21);
    this.refreshPowerupHud();
  }

  refreshPowerupHud() {
    if (!this.puSlots) return;
    POWERUPS.forEach((p) => {
      const slot = this.puSlots[p.key];
      const count = this.powerups[p.key] || 0;
      const active = (p.key === 'freeze' && this.freezeLeft > 0) || (p.key === 'double' && this.doubleActive);
      const { bg, cntT, lblT, w, h } = slot;

      bg.clear();
      bg.fillStyle(0x020617, 0.35).fillRoundedRect(-w / 2 + 2, -h / 2 + 4, w, h, 14);
      bg.fillStyle(active ? p.color : 0x102046, count > 0 || active ? 0.86 : 0.52)
        .fillRoundedRect(-w / 2, -h / 2, w, h, 14);
      if (count > 0 || active) {
        bg.fillStyle(0xffffff, 0.13).fillRoundedRect(-w / 2 + 3, -h / 2 + 2, w - 6, 18, 10);
      }
      bg.lineStyle(1.8, active ? COLOR.yellow : count > 0 ? p.color : 0x475569, count > 0 || active ? 0.92 : 0.45)
        .strokeRoundedRect(-w / 2, -h / 2, w, h, 14);

      cntT.setText(`x${count}`).setColor(count > 0 ? hex(COLOR.yellow) : '#64748b');
      lblT.setAlpha(count > 0 || active ? 1 : 0.45);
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
        this.floatText(1080, 290, '50/50 hanya untuk soal 4 pilihan!', hex(COLOR.sky));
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
      this.floatText(1080, 290, '✂ 50/50 Aktif!', hex(COLOR.sky));
    } else if (type === 'freeze') {
      if (this.freezeLeft > 0) return;
      this.freezeLeft = 5;
      this.powerups.freeze--;
      Sfx.play('book');
      this.floatText(1080, 75, '❄️ Timer Beku 5 Detik!', hex(COLOR.sky));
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
      this.floatText(1080, 290, '⚡ Skor Soal Berikutnya x2!', hex(COLOR.yellow));
    }

    this.refreshPowerupHud();
  }

  buildTonoBubble() {
    this.tonoBubble = this.add.container(668, 134).setDepth(22).setAlpha(0);
    this.tonoBg = this.add.graphics();
    const who = this.cfg.number >= 5 ? '👨‍🏫 PAK TONO' : '📻 RADIO PAK TONO';
    this.tonoTagT = text(this, 0, -18, who, 13, hex(COLOR.yellow)).setOrigin(0.5);
    this.tonoMsgT = text(this, 0, 8, '', 16, '#ffffff', {
      wordWrap: { width: 356 },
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
    const bw = 392, bh = 78;
    this.tonoBg.clear();
    this.tonoBg.fillStyle(COLOR.navy, 0.94).fillRoundedRect(-bw / 2, -bh / 2, bw, bh, 14);
    this.tonoBg.lineStyle(2.5, bCol, 0.95).strokeRoundedRect(-bw / 2, -bh / 2, bw, bh, 14);
    this.tonoBg.fillStyle(COLOR.navy, 0.94).fillTriangle(-12, bh / 2 - 1, 12, bh / 2 - 1, 0, bh / 2 + 10);
    this.tonoBg.lineStyle(2, bCol, 0.95).lineBetween(-12, bh / 2, 0, bh / 2 + 10).lineBetween(12, bh / 2, 0, bh / 2 + 10);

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
    const x0 = 880;
    // Panel Kuis Kaca Modern
    const pG = this.add.graphics().setDepth(20);
    pG.fillStyle(0x081638, 0.96).fillRect(x0, 0, 400, H);
    pG.fillStyle(COLOR.ink, 0.62).fillRect(x0, 0, 400, 95);
    pG.lineStyle(3, 0x38bdf8, 0.85).lineBetween(x0 + 2, 0, x0 + 2, H);

    this.qNumT = text(this, x0 + 30, 24, '', 20, hex(COLOR.sky), {}, [0, 0]).setDepth(21);
    this.timeT = text(this, x0 + 374, 20, '15', 34, '#ffffff', {}, [1, 0]).setDepth(21);
    this.timeG = this.add.graphics().setDepth(21);

    // Kotak teks pertanyaan kaca buram
    glassCard(this, x0 + 20, 96, 360, 160, {
      radius: 18,
      fill: 0x0f2759,
      alpha: 0.78,
      border: 0x7dd3fc,
      borderAlpha: 0.6,
    }).setDepth(20);

    this.qT = text(this, x0 + 36, 112, '', 22, '#ffffff', { wordWrap: { width: 328 }, lineSpacing: 5 }, [0, 0]).setDepth(21);
    this.qHintT = text(this, x0 + 200, 276, '⌨ Tekan A, B, C, D atau 1 - 4 di keyboard', 14, hex(COLOR.sky), {}, [0.5, 0.5]).setDepth(21);

    this.btns = [0, 1, 2, 3].map((i) => button(this, x0 + 200, 336 + i * 88, 356, 74, '', () => this.answer(i), {
      variant: 'glass',
      size: 19,
      radius: 18,
    }).setDepth(21));
    this.fbT = text(this, x0 + 200, H - 34, '', 21, '#ffffff', { wordWrap: { width: 360 }, align: 'center' }).setDepth(21);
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
      const x = 56 + i * 46, y = 84;
      g.fillStyle(i < this.lives ? COLOR.red : 0x24355a, i < this.lives ? 1 : 0.6);
      g.fillCircle(x - 8, y, 10).fillCircle(x + 8, y, 10).fillTriangle(x - 17, y + 4, x + 17, y + 4, x, y + 26);
      if (i < this.lives) {
        g.fillStyle(0xffffff, 0.6).fillCircle(x - 9, y - 3, 3);
      }
    }
  }

  drawBars() {
    const d = this.chase.dist;
    const col = d > 50 ? COLOR.sky : d > 25 ? COLOR.yellow : COLOR.red;

    // Mini-map Radar Pengejaran
    const rG = this.radarG;
    rG.clear();
    const bx = 36, by = 146, bw = 390, bh = 22;
    rG.fillStyle(0x0f172a, 0.95).fillRoundedRect(bx, by, bw, bh, 11);
    rG.lineStyle(2, col, 0.85).strokeRoundedRect(bx, by, bw, bh, 11);

    const fillW = Math.max(8, (bw * d) / 100);
    rG.fillStyle(col, 0.35).fillRoundedRect(bx, by, fillW, bh, 11);

    const teacherX = bx + bw - (bw * d) / 100;
    const studentX = bx + bw - 14;
    rG.fillStyle(COLOR.sky, 1).fillCircle(studentX, by + bh / 2, 8);
    rG.fillStyle(COLOR.red, 1).fillCircle(Math.max(bx + 12, teacherX), by + bh / 2, 8);

    this.distT.setText(`Jarak Pak Tono: ${Math.ceil(d)} m`);

    // Timer Kuis
    const t = Math.max(0, this.timeLeft);
    const frozen = this.freezeLeft > 0;
    const tc = frozen ? 0x38bdf8 : t > 5 ? COLOR.sky : COLOR.red;
    const pulse = !frozen && t <= 5 ? Math.abs(Math.sin(this.time.now / 100)) * 4 : 0;

    this.timeG.clear();
    this.timeG.fillStyle(0x1e293b).fillRoundedRect(900, 62, 360, 14, 7);
    this.timeG.fillStyle(tc, 0.95).fillRoundedRect(900, 62 - pulse / 2, Math.max(6, (360 * t) / this.currentQuizMax), 14 + pulse, 7);
    this.timeT.setText(frozen ? `❄️${Math.ceil(t)}` : String(Math.ceil(t))).setColor(hex(tc));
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
        this.floatText(1080, 290, `🔥 STREAK x${this.combo}! (+${pts})`, hex(COLOR.yellow));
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

      this.createBurst(1080, 336 + i * 88, COLOR.green, 16);
    } else {
      this.combo = 0;
      this.doubleActive = false;
      this.student.updateNameTag(false);
      this.lives = Math.max(0, this.lives - 1);
      this.chase.pull(this.cfg.pull);
      this.fbT.setText(`${i < 0 ? 'Waktu habis!' : 'Salah!'} Jawaban: ${q.options[q.answer]}`).setColor(hex(COLOR.red));
      Sfx.play('wrong');
      this.cameras.main.shake(200, 0.01);
      if (i >= 0) this.createBurst(1080, 336 + i * 88, COLOR.red, 16);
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
    if (this.lane === 0) this.teacherSide = 0.72;
    else if (this.lane === 2) this.teacherSide = -0.72;
    const targetOffset = (this.student.x - CX) / laneW(MC_Q) + this.teacherSide;
    const tq = Phaser.Math.Linear(0.88, 1.18, this.chase.dist / 100);
    this.laneOffset += (targetOffset - this.laneOffset) * Math.min(1, dt * 3.5);
    this.teacher.setPosition(CX + this.laneOffset * laneW(tq), lineY(tq)).setScale(scaleAt(tq) * 1.15);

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
