import Phaser from 'phaser';
import { COLOR, FONT, hex } from '../config.js';

// Guru: Pak Tono, ekspresi tegas komikal, memegang penggaris kuning & spanduk nama emas.
export default class Teacher extends Phaser.GameObjects.Container {
  constructor(scene, x, y, name = 'Pak Tono') {
    super(scene, x, y);
    this.teacherName = name;
    this.g = scene.add.graphics();
    this.auraG = scene.add.graphics();
    this.dustG = scene.add.graphics();
    this.mark = scene.add.text(52, -266, '!', {
      fontFamily: FONT,
      fontSize: '42px',
      fontStyle: 'bold',
      color: hex(COLOR.red),
      stroke: '#07142f',
      strokeThickness: 4,
      resolution: 2,
    }).setOrigin(0.5);

    // Name tag badge emas Pak Tono (gaya banner kuning tegas)
    this.tag = scene.add.container(0, -222);
    this.tagBg = scene.add.graphics();
    this.tagT = scene.add.text(0, 0, `👨‍🏫 ${this.teacherName}`, {
      fontFamily: FONT,
      fontSize: '15px',
      fontStyle: 'bold',
      color: '#07142f',
      resolution: 2,
    }).setOrigin(0.5);
    this.tag.add([this.tagBg, this.tagT]);

    this.add([this.dustG, this.auraG, this.g, this.mark, this.tag]);
    this.t = 0;
    this.isAngry = false;
    this.blinkTimer = 1.8 + Math.random() * 2;
    this.isBlinking = false;
    this.dusts = [];

    scene.add.existing(this);
    this.updateNameTag();
    this.draw();
  }

  setAngry(val) {
    this.isAngry = val;
  }

  updateNameTag() {
    this.tagT.setText(`👨‍🏫 ${this.teacherName}`);
    const tw = Math.max(96, this.tagT.width + 28);
    this.tagBg.clear();
    this.tagBg.fillStyle(0x020617, 0.35).fillRoundedRect(-tw / 2 + 2, -12, tw, 30, 12);
    this.tagBg.fillStyle(COLOR.yellow, 0.98).fillRoundedRect(-tw / 2, -15, tw, 30, 12);
    this.tagBg.lineStyle(2.2, 0x07142f, 0.9).strokeRoundedRect(-tw / 2, -15, tw, 30, 12);
    // Segitiga ekor gelembung bicara di bawah badge Pak Tono
    this.tagBg.fillStyle(COLOR.yellow, 0.98).fillTriangle(-7, 14, 7, 14, 0, 23);
    this.tagBg.lineStyle(2, 0x07142f, 0.9).lineBetween(-7, 15, 0, 23).lineBetween(7, 15, 0, 23);
  }

  tick(dt, rate = 1) {
    const angerMult = this.isAngry ? 1.4 : 1.0;
    this.t += dt * rate * angerMult;

    this.blinkTimer -= dt;
    if (this.blinkTimer <= 0) {
      this.isBlinking = !this.isBlinking;
      this.blinkTimer = this.isBlinking ? 0.11 : 2.5 + Math.random() * 2.5;
    }

    const a = Math.sin(this.t * 9), oy = -Math.abs(a) * 6;
    this.mark.y = -266 + oy + Math.sin(this.t * 12) * 6;
    this.tag.y = -222 + oy;

    // Dust particles
    if (Math.random() < dt * 18 * rate) {
      this.dusts.push({
        x: (Math.random() - 0.5) * 44,
        y: 4,
        vx: (Math.random() - 0.5) * 24,
        vy: -9 - Math.random() * 14,
        r: 5 + Math.random() * 5,
        alpha: 0.65,
      });
    }

    this.dusts.forEach((d) => {
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.r += dt * 7;
      d.alpha -= dt * 1.5;
    });
    this.dusts = this.dusts.filter((d) => d.alpha > 0);

    this.draw();
  }

  draw() {
    const g = this.g;
    const a = Math.sin(this.t * 9), b = -a, oy = -Math.abs(a) * 6;
    const suit = 0x475569, skin = 0xf1c27d, ink = 0x111827, outline = 0x07142f;

    this.dustG.clear();
    for (const d of this.dusts) {
      this.dustG.fillStyle(0xe2e8f0, d.alpha * 0.72).fillCircle(d.x, d.y, d.r);
      this.dustG.lineStyle(2, 0xffffff, d.alpha * 0.45).strokeCircle(d.x + d.r * 0.4, d.y - 2, d.r * 0.7);
    }

    this.auraG.clear();
    if (this.isAngry) {
      const flW = 75 + Math.sin(this.t * 22) * 12;
      const flH = 160 + Math.cos(this.t * 20) * 15;
      this.auraG.fillStyle(COLOR.red, 0.28).fillEllipse(0, -90 + oy, flW, flH);
      this.auraG.fillStyle(COLOR.yellow, 0.18).fillEllipse(0, -85 + oy, flW * 0.75, flH * 0.75);

      this.auraG.lineStyle(4, COLOR.red, 0.95);
      const vx = -42, vy = -195 + oy;
      this.auraG.lineBetween(vx - 8, vy - 8, vx + 8, vy + 8);
      this.auraG.lineBetween(vx + 8, vy - 8, vx - 8, vy + 8);
      this.auraG.lineBetween(vx - 10, vy, vx + 10, vy);
      this.auraG.lineBetween(vx, vy - 10, vx, vy + 10);
    }

    g.clear();
    g.fillStyle(0x000000, 0.36).fillEllipse(0, 3, 92, 16);

    // Kaki & Celana Formal dengan outline tegas
    [[-14, a], [14, b]].forEach(([x, s]) => {
      const l = Math.max(0, s) * 18;
      g.fillStyle(0x1e293b).fillRoundedRect(x - 9, -72, 18, 62 - l, 6);
      g.lineStyle(2, outline, 0.9).strokeRoundedRect(x - 9, -72, 18, 62 - l, 6);
      g.fillStyle(0x0f172a).fillRoundedRect(x - 11, -12 - l, 24, 12, 5);
      g.fillStyle(0x334155).fillRect(x - 9, -6 - l, 20, 2);
      g.lineStyle(2, outline, 0.9).strokeRoundedRect(x - 11, -12 - l, 24, 12, 5);
    });

    // Lengan Kiri
    g.lineStyle(17, outline).lineBetween(-32, -126 + oy, -46, -86 + oy + a * 8);
    g.lineStyle(12, suit).lineBetween(-32, -126 + oy, -46, -86 + oy + a * 8);
    g.fillStyle(skin).fillCircle(-46, -82 + oy + a * 8, 8);
    g.lineStyle(2, outline).strokeCircle(-46, -82 + oy + a * 8, 8);

    // Jas Guru & Kemeja
    g.fillStyle(suit).fillRoundedRect(-34, -138 + oy, 68, 80, 14);
    g.lineStyle(2.4, outline, 0.9).strokeRoundedRect(-34, -138 + oy, 68, 80, 14);
    g.fillStyle(COLOR.white).fillTriangle(-11, -138 + oy, 11, -138 + oy, 0, -104 + oy);
    g.fillStyle(COLOR.red).fillRect(-4, -130 + oy, 8, 38);

    // Lengan Kanan Memegang Penggaris
    g.lineStyle(17, outline).lineBetween(32, -126 + oy, 54, -168 + oy);
    g.lineStyle(12, suit).lineBetween(32, -126 + oy, 54, -168 + oy);
    g.fillStyle(skin).fillCircle(54, -170 + oy, 8);
    g.lineStyle(2, outline).strokeCircle(54, -170 + oy, 8);

    // Penggaris Kuning
    const tipX = 68 + Math.sin(this.t * 14) * 10;
    g.lineStyle(10, outline).lineBetween(54, -170 + oy, tipX, -230 + oy);
    g.lineStyle(6, COLOR.yellow).lineBetween(54, -170 + oy, tipX, -230 + oy);

    // Kepala, Rambut Beruban & Kacamata
    g.fillStyle(0x9ca3af).fillCircle(-25, -166 + oy, 9).fillCircle(25, -166 + oy, 9);
    g.lineStyle(2, outline).strokeCircle(-25, -166 + oy, 9).strokeCircle(25, -166 + oy, 9);
    g.fillStyle(skin).fillCircle(0, -162 + oy, 27);
    g.lineStyle(2.4, outline).strokeCircle(0, -162 + oy, 27);

    // Kacamata & Mata
    g.fillStyle(COLOR.white).lineStyle(3, ink)
      .fillCircle(-11, -164 + oy, 9).strokeCircle(-11, -164 + oy, 9)
      .fillCircle(11, -164 + oy, 9).strokeCircle(11, -164 + oy, 9)
      .lineBetween(-2, -164 + oy, 2, -164 + oy);

    if (this.isBlinking && !this.isAngry) {
      g.lineStyle(2.5, ink).lineBetween(-15, -163 + oy, -7, -163 + oy).lineBetween(7, -163 + oy, 15, -163 + oy);
    } else {
      g.fillStyle(this.isAngry ? COLOR.red : ink).fillCircle(-11, -163 + oy, 3.8).fillCircle(11, -163 + oy, 3.8);
    }

    // Alis marah tebal
    g.lineStyle(5, ink).lineBetween(-22, -179 + oy, -5, -172 + oy).lineBetween(22, -179 + oy, 5, -172 + oy);

    // Mulut
    g.fillStyle(0x7f1d1d).fillEllipse(0, -143 + oy, 18, 13 + Math.abs(a) * 4);
    g.fillStyle(COLOR.white).fillRect(-6, -149 + oy, 12, 4);

    // Kumis
    g.fillStyle(0x4b5563).fillEllipse(0, -153 + oy, 26, 7);
  }
}
