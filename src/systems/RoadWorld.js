import { W } from '../config.js';

// Proyeksi jalan 3 jalur dengan titik hilang. p = progres 0 (jauh) -> 1 (dekat), q = p*p memberi efek perspektif.
export const CX = 432, HY = 246, BY = 720;
const lerp = (a, b, t) => a + (b - a) * t;
export const laneW = (q) => lerp(28, 206, q);
export const lineY = (q) => lerp(HY, BY, q);
export const scaleAt = (q) => lerp(0.06, 1, q);
export const laneX = (lane, q) => CX + (lane - 1) * laneW(q);

const SKY_BANDS = [
  0x061029, 0x081638, 0x0b1d47, 0x0f2454,
  0x132c62, 0x19356e, 0x203e78, 0x284780,
  0x334d7d, 0x415278, 0x525874, 0x676172,
];

const SKYLINE_FAR = [
  [0, 68, 74], [64, 58, 96], [118, 84, 62], [198, 56, 88],
  [250, 74, 58], [320, 64, 92], [380, 56, 72], [434, 86, 54],
  [516, 66, 86], [578, 72, 66], [646, 62, 102], [704, 88, 78],
  [788, 74, 90], [858, 92, 64], [946, 74, 88], [1016, 84, 68],
  [1096, 72, 94], [1164, 118, 72],
];

const SKYLINE_NEAR = [
  [14, 48, 56], [94, 66, 46], [176, 44, 68], [268, 58, 48],
  [352, 46, 62], [476, 58, 42], [568, 52, 58], [662, 46, 76],
  [750, 68, 54], [838, 54, 64], [928, 62, 52], [1034, 54, 70],
  [1128, 66, 58], [1206, 64, 66],
];

const poly = (g, c, pts, a = 1) => {
  g.fillStyle(c, a);
  g.fillPoints(pts.map(([x, y]) => ({ x, y })), true);
};

export default class RoadWorld {
  constructor(scene, diff) {
    this.d = diff;
    this.hasBg = Boolean(scene.textures && scene.textures.exists('bg-game-sky'));
    if (this.hasBg) {
      const tex = scene.textures.get('bg-game-sky');
      if (!tex.has('sky')) tex.add('sky', 0, 0, 76, W, 375);
      if (!tex.has('grass')) tex.add('grass', 0, 0, 453, W, 267);
      this.skyImg = scene.add.image(0, 0, 'bg-game-sky', 'sky').setOrigin(0, 0).setDisplaySize(W, HY).setDepth(-9);
      this.grassImg = scene.add.image(0, HY, 'bg-game-sky', 'grass').setOrigin(0, 0).setDisplaySize(W, BY - HY).setDepth(-8);
    }

    this.g = scene.add.graphics().setDepth(0);
    this.off = 0;
    this.time = 0;
    this.sideDist = 0;
    this.itemTimer = 1.6;
    this.side = [];
    this.items = [];
    this.sideStep = 0.16;
    this.sideCount = 0;

    // Bintang berkilau di langit malam seluruh lebar kanvas
    this.stars = Array.from({ length: 68 }, (_, i) => ({
      x: ((i * 197 + 41) % (W - 24)) + 12,
      y: ((i * 89 + 19) % (HY - 54)) + 10,
      r: i % 5 === 0 ? 2 : 1.2,
      phase: i * 0.7,
    }));

    // Awan malam bergaya lukis dengan kilau tepi senja
    this.clouds = [
      { x: 110, y: 88, w: 230, h: 42, s: 6 },
      { x: 465, y: 66, w: 270, h: 48, s: 8 },
      { x: 860, y: 76, w: 240, h: 44, s: 7 },
      { x: 1130, y: 102, w: 195, h: 38, s: 5 },
    ];

    for (let p = 0.04; p < 1.15; p += this.sideStep) this.spawnSide(p);
  }

  spawnSide(p) {
    const idx = this.sideCount++;
    for (const s of [-1, 1]) {
      // Lampu jalan selalu hadir teratur di tepi aspal agar lorong cahaya terasa nyata
      if (idx % 2 === 0) {
        this.side.push({ s, p, kind: 3, seed: idx + (s > 0 ? 3 : 0) });
      }
      const r = Math.random();
      let kind;
      if (idx % 2 === 1) {
        kind = r < 0.34 ? 4 : r < 0.78 ? 0 : 2; // 4 = rumah/sekolah putih, 0 = gedung biru, 2 = papan info
      } else {
        kind = 1; // 1 = pohon rindang
      }
      this.side.push({
        s,
        p,
        kind,
        h: kind === 0 ? 112 + Math.random() * 44 : 110,
        ci: (idx + (s > 0 ? 1 : 0)) % 3,
        seed: Math.floor(Math.random() * 9),
      });
    }
  }

  spawnItem() {
    const lanes = [0, 1, 2].sort(() => Math.random() - 0.5);
    const mk = (lane, type) => ({ lane, type, p: 0, alive: true, spin: 0 });
    if (Math.random() < this.d.double) {
      this.items.push(mk(lanes[0], 'obs'), mk(lanes[1], 'obs'));
    } else {
      const r = Math.random();
      const type = r < 0.54 ? 'obs' : r < 0.84 ? 'book' : 'powerup';
      this.items.push(mk(lanes[0], type));
    }
  }

  check(lane) {
    const hit = [];
    for (const o of this.items) {
      if (o.alive && o.lane === lane && o.p > 0.84 && o.p < 0.96) {
        o.alive = false;
        hit.push(o.type);
      }
    }
    return hit;
  }

  update(dt, speed) {
    this.time += dt;
    this.off = (this.off + speed * dt) % 0.1;

    this.clouds.forEach((c) => {
      c.x += c.s * dt;
      if (c.x - 40 > W) c.x = -c.w - 40;
    });

    this.sideDist += speed * dt;
    if (this.sideDist >= this.sideStep) {
      this.sideDist -= this.sideStep;
      this.spawnSide(0);
    }
    this.side.forEach((o) => { o.p += speed * dt; });
    this.side = this.side.filter((o) => o.p < 1.24);

    this.itemTimer -= dt;
    if (this.itemTimer <= 0) {
      this.itemTimer = this.d.spawn * (0.8 + Math.random() * 0.5);
      this.spawnItem();
    }
    this.items.forEach((o) => { o.p += speed * dt; o.spin += dt * 5; });
    this.items = this.items.filter((o) => o.alive && o.p < 1.15);

    this.draw();
  }

  draw() {
    const g = this.g;
    g.clear();

    if (this.hasBg) {
      // Kilauan bintang & bulan sabit halus di atas ilustrasi langit bg-game-sky
      for (const st of this.stars) {
        const a = 0.25 + 0.6 * Math.abs(Math.sin(this.time * 1.8 + st.phase));
        g.fillStyle(0xffffff, a).fillCircle(st.x, st.y, st.r);
      }
      const mx = 590, my = 68;
      g.fillStyle(0xfef08a, 0.1).fillCircle(mx, my, 36);
      g.fillStyle(0xfef9c3, 0.92).fillCircle(mx, my, 14);
      g.fillStyle(0x0b1f4d, 0.95).fillCircle(mx + 5, my - 3, 12);
    } else {
      // 1. Langit malam senja seluruh lebar kanvas (mode fallback vektor)
      const sh = HY / SKY_BANDS.length;
      SKY_BANDS.forEach((col, idx) => {
        g.fillStyle(col, 1).fillRect(0, idx * sh, W, sh + 2);
      });

      // Bintang berkilau
      for (const st of this.stars) {
        const a = 0.32 + 0.6 * Math.abs(Math.sin(this.time * 1.8 + st.phase));
        g.fillStyle(0xffffff, a).fillCircle(st.x, st.y, st.r);
      }

      // Bulan sabit halus di tengah-kanan langit terbuka
      const mx = 590, my = 72;
      g.fillStyle(0xfef08a, 0.08).fillCircle(mx, my, 42);
      g.fillStyle(0xfef08a, 0.16).fillCircle(mx, my, 27);
      g.fillStyle(0xfef9c3, 0.94).fillCircle(mx, my, 16);
      g.fillStyle(0x132c62, 1).fillCircle(mx + 6, my - 4, 14);

      // Awan malam dengan rim kilau tipis
      this.clouds.forEach((c) => {
        g.fillStyle(0xfde68a, 0.12)
          .fillRoundedRect(c.x - 2, c.y + 3, c.w + 4, c.h, c.h / 2)
          .fillCircle(c.x + c.w * 0.34, c.y - c.h * 0.16, c.h * 0.58)
          .fillCircle(c.x + c.w * 0.65, c.y - c.h * 0.06, c.h * 0.46);
        g.fillStyle(0x172b58, 0.88)
          .fillRoundedRect(c.x, c.y, c.w, c.h, c.h / 2)
          .fillCircle(c.x + c.w * 0.34, c.y - c.h * 0.12, c.h * 0.54)
          .fillCircle(c.x + c.w * 0.65, c.y - c.h * 0.02, c.h * 0.42);
      });

      // 2. Siluet Kota Aksara di cakrawala
      g.fillStyle(0x0b1c40, 0.88);
      SKYLINE_FAR.forEach(([x, w, h]) => {
        g.fillRect(x, HY - h, w, h);
        g.fillStyle(0x1e3a8a, 0.6).fillRect(x, HY - h, w, 3);
        g.fillStyle(0x0b1c40, 0.88);
      });

      const cityColors = [0x142b5b, 0x18346e, 0x122652];
      SKYLINE_NEAR.forEach(([x, w, h], i) => {
        const col = cityColors[i % cityColors.length];
        g.fillStyle(col, 0.96).fillRect(x, HY - h, w, h);
        g.fillStyle(0x38bdf8, 0.35).fillRect(x, HY - h, w, 2);
        for (let wy = HY - h + 8; wy < HY - 6; wy += 12) {
          for (let wx = x + 6; wx < x + w - 7; wx += 10) {
            const hash = (wx * 3 + wy * 5 + i) % 5;
            if (hash === 0 || hash === 2) {
              g.fillStyle(hash === 0 ? 0xfacc15 : 0x38bdf8, 0.86).fillRect(wx, wy, 4, 6);
            }
          }
        }
      });

      // 3. Padang Rumput Hijau Malam (membentang penuh 0..W)
      const grassBands = [0x1b4527, 0x22562d, 0x2a6632, 0x317436, 0x38813a, 0x3e8d3d];
      const gh = (BY - HY) / grassBands.length;
      grassBands.forEach((col, idx) => {
        g.fillStyle(col, 1).fillRect(0, HY + idx * gh, W, gh + 2);
      });
    }

    // Jalur tepi trotoar abu-abu ramping
    const e = (m, q) => laneW(q) * m;
    for (const s of [-1, 1]) {
      poly(g, 0x64748b, [[CX + s * e(1.66, 0), HY], [CX + s * e(1.5, 0), HY], [CX + s * e(1.5, 1), BY], [CX + s * e(1.66, 1), BY]]);
      poly(g, 0x94a3b8, [[CX + s * e(1.54, 0), HY], [CX + s * e(1.5, 0), HY], [CX + s * e(1.5, 1), BY], [CX + s * e(1.54, 1), BY]]);
    }

    // 4. Aspal Jalan Raya 3 Jalur
    poly(g, 0x1b2333, [[CX - e(1.5, 0), HY], [CX + e(1.5, 0), HY], [CX + e(1.5, 1), BY], [CX - e(1.5, 1), BY]]);
    poly(g, 0x242e42, [[CX - e(0.95, 0), HY], [CX + e(0.95, 0), HY], [CX + e(0.95, 1), BY], [CX - e(0.95, 1), BY]], 0.38);

    // Garis tepi jalan putih solid
    g.lineStyle(4, 0xf1f5f9, 0.92);
    for (const s of [-1, 1]) g.lineBetween(CX + s * e(1.46, 0), HY, CX + s * e(1.46, 1), BY);

    // Garis putus-putus marka jalur tengah
    for (let k = -1; k < 11; k++) {
      const p0 = k * 0.1 + this.off, p1 = p0 + 0.048;
      if (p1 <= 0.02) continue;
      const q0 = Math.max(0, p0) ** 2, q1 = p1 ** 2;
      for (const b of [-0.5, 0.5]) {
        const w0 = laneW(q0) * 0.05, w1 = laneW(q1) * 0.05;
        const x0 = CX + b * laneW(q0), x1 = CX + b * laneW(q1);
        poly(g, 0xf8fafc, [[x0 - w0, lineY(q0)], [x0 + w0, lineY(q0)], [x1 + w1, lineY(q1)], [x1 - w1, lineY(q1)]], 0.95);
      }
    }

    // 5. Gambar properti tepi jalan (diurutkan dari jauh ke dekat) & item permainan
    [...this.side].sort((a, b) => a.p - b.p).forEach((o) => this.drawSide(g, o));
    [...this.items].sort((a, b) => a.p - b.p).forEach((o) => this.drawItem(g, o));
  }

  drawSide(g, o) {
    const q = o.p * o.p, y = lineY(q), s = scaleAt(q), lw = laneW(q);

    if (o.kind === 0) { // Gedung tepi jalan berjendela terang
      const w = 128 * s, h = o.h * s;
      const x0 = o.s === 1 ? CX + 2.38 * lw : CX - 2.38 * lw - w;
      const wallCol = [0x1e3a8a, 0x254b9e, 0x16316d][o.ci || 0];

      g.fillStyle(0x000000, 0.28).fillEllipse(x0 + w / 2, y + 2 * s, w * 1.08, 12 * s);
      g.fillStyle(wallCol).fillRoundedRect(x0, y - h, w, h, 4 * s);
      g.lineStyle(2 * s, 0x07142f, 0.7).strokeRoundedRect(x0, y - h, w, h, 4 * s);
      g.fillStyle(0x0b1f4d).fillRect(x0 - 3 * s, y - h - 6 * s, w + 6 * s, 7 * s);

      const rows = 3, rh = h / (rows + 0.5);
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < 3; c++) {
          const lit = (r * 5 + c * 3 + o.seed) % 3 !== 0;
          g.fillStyle(lit ? 0xfacc15 : 0x38bdf8, lit ? 0.92 : 0.45)
            .fillRect(x0 + w * (0.14 + c * 0.28), y - h + (r + 0.35) * rh, w * 0.16, rh * 0.42);
        }
      }
    } else if (o.kind === 4) { // Rumah / Sekolah kecil beratap biru
      const w = 112 * s, h = 64 * s;
      const x0 = o.s === 1 ? CX + 2.35 * lw : CX - 2.35 * lw - w;

      g.fillStyle(0x000000, 0.25).fillEllipse(x0 + w / 2, y + 2 * s, w * 1.1, 12 * s);
      g.fillStyle(0xf8fafc).fillRect(x0, y - h, w, h);
      g.lineStyle(2 * s, 0x07142f, 0.65).strokeRect(x0, y - h, w, h);
      poly(g, 0x1e3a8a, [[x0 - 8 * s, y - h], [x0 + w + 8 * s, y - h], [x0 + w / 2, y - h - 34 * s]]);
      g.fillStyle(0x78350f).fillRect(x0 + w * 0.42, y - 34 * s, w * 0.16, 34 * s);
      g.fillStyle(0x38bdf8, 0.9).fillRect(x0 + w * 0.14, y - h + 22 * s, w * 0.18, 18 * s);
      g.fillStyle(0xfacc15, 0.9).fillRect(x0 + w * 0.68, y - h + 22 * s, w * 0.18, 18 * s);
    } else if (o.kind === 1) { // Pohon rindang di atas rumput
      const x = o.s === 1 ? CX + 2.02 * lw : CX - 2.02 * lw;
      g.fillStyle(0x000000, 0.28).fillEllipse(x, y + 2 * s, 56 * s, 12 * s);
      g.fillStyle(0x78350f).fillRect(x - 6 * s, y - 62 * s, 12 * s, 62 * s);
      g.fillStyle(0x166534).fillCircle(x, y - 88 * s, 40 * s)
        .fillCircle(x - 24 * s, y - 74 * s, 26 * s)
        .fillCircle(x + 24 * s, y - 74 * s, 26 * s);
      g.fillStyle(0x22c55e).fillCircle(x - 6 * s, y - 100 * s, 25 * s);
      g.fillStyle(0x86efac, 0.45).fillCircle(x - 10 * s, y - 106 * s, 12 * s);
    } else if (o.kind === 2) { // Papan Info SDG 4
      const x = o.s === 1 ? CX + 1.98 * lw : CX - 1.98 * lw;
      g.fillStyle(0x64748b).fillRect(x - 3 * s, y - 88 * s, 6 * s, 88 * s);
      g.fillStyle(0x1d4ed8).fillRoundedRect(x - 36 * s, y - 122 * s, 72 * s, 46 * s, 5 * s);
      g.lineStyle(2 * s, 0xfacc15).strokeRoundedRect(x - 36 * s, y - 122 * s, 72 * s, 46 * s, 5 * s);
      g.fillStyle(0xfacc15).fillRect(x - 28 * s, y - 114 * s, 56 * s, 7 * s);
      g.fillStyle(0xffffff).fillRect(x - 28 * s, y - 100 * s, 48 * s, 5 * s);
    } else { // Lampu jalan melengkung dengan sorotan cahaya hangat
      const baseX = o.s === 1 ? CX + 1.66 * lw : CX - 1.66 * lw;
      const headX = baseX - o.s * 16 * s;
      const topY = y - 158 * s;

      g.fillStyle(0x000000, 0.25).fillEllipse(baseX, y + 2 * s, 16 * s, 6 * s);
      // Tiang & lengan lampu
      g.fillStyle(0x475569).fillRect(baseX - 3.5 * s, topY, 7 * s, 158 * s);
      g.lineStyle(5 * s, 0x475569, 1).lineBetween(baseX, topY + 2 * s, headX, topY + 6 * s);
      g.fillStyle(0x1e293b).fillRoundedRect(headX - 11 * s, topY + 2 * s, 22 * s, 9 * s, 4 * s);
      // Sorotan cahaya hangat ke tepi jalan
      g.fillStyle(0xfef08a, 0.14).fillTriangle(headX, topY + 10 * s, headX - 46 * s, y, headX + 46 * s, y);
      g.fillStyle(0xd9f99d, 0.12).fillCircle(headX, topY + 12 * s, 22 * s);
      // Bohlam
      g.fillStyle(0xfef08a, 0.96).fillCircle(headX, topY + 11 * s, 6 * s);
    }
  }

  drawItem(g, o) {
    const q = o.p * o.p, y = lineY(q), s = scaleAt(q), x = laneX(o.lane, q);

    if (o.type === 'obs') {
      const w = 90 * s, h = 62 * s;
      g.fillStyle(0x000000, 0.35).fillEllipse(x, y + 2, w * 1.1, 16 * s);
      g.fillStyle(0x475569)
        .fillRect(x - w * 0.44, y - 14 * s, 10 * s, 14 * s)
        .fillRect(x + w * 0.34, y - 14 * s, 10 * s, 14 * s);

      g.fillStyle(0xef4444).fillRoundedRect(x - w / 2, y - h, w, h - 8 * s, 6 * s);
      g.lineStyle(2.5 * s, 0xffffff, 0.9).strokeRoundedRect(x - w / 2, y - h, w, h - 8 * s, 6 * s);

      for (let i = -2; i <= 2; i++) {
        const sx = x + i * 18 * s;
        poly(g, 0xffffff, [
          [sx - 7 * s, y - h],
          [sx + 4 * s, y - h],
          [sx - 1 * s, y - 8 * s],
          [sx - 12 * s, y - 8 * s],
        ], 0.95);
      }

      const blink = Math.floor(this.time * 6 + o.lane) % 2 === 0;
      g.fillStyle(0x1e293b).fillRect(x - 8 * s, y - h - 10 * s, 16 * s, 10 * s);
      g.fillStyle(blink ? 0xfacc15 : 0xb45309, 0.95).fillCircle(x, y - h - 14 * s, 7 * s);
      if (blink) g.fillStyle(0xfacc15, 0.3).fillCircle(x, y - h - 14 * s, 18 * s);
    } else if (o.type === 'powerup') {
      const floatY = y - (38 + 10 * Math.sin(this.time * 7 + o.lane)) * s;
      const r = 24 * s;
      g.fillStyle(0x000000, 0.25).fillEllipse(x, y, 60 * s, 12 * s);
      g.fillStyle(0x38bdf8, 0.28 + 0.16 * Math.sin(this.time * 9)).fillCircle(x, floatY, r * 1.65);
      g.fillStyle(0x0ea5e9, 0.95).fillCircle(x, floatY, r);
      g.lineStyle(3 * s, 0xfacc15, 0.95).strokeCircle(x, floatY, r);
      poly(g, 0xfacc15, [
        [x + 4 * s, floatY - r * 0.65],
        [x - 7 * s, floatY + 2 * s],
        [x + 1 * s, floatY + 2 * s],
        [x - 4 * s, floatY + r * 0.65],
        [x + 8 * s, floatY - 2 * s],
        [x - 1 * s, floatY - 2 * s],
      ], 1);
    } else {
      const floatY = y - (34 + 9 * Math.sin(this.time * 6 + o.lane * 2)) * s;
      const w = 68 * s, h = 48 * s;
      g.fillStyle(0x000000, 0.25).fillEllipse(x, y, 65 * s, 12 * s);
      g.fillStyle(0xfacc15, 0.35 + 0.15 * Math.sin(this.time * 8)).fillCircle(x, floatY - h * 0.5, 38 * s);
      g.fillStyle(0x1d4ed8).fillRoundedRect(x - w / 2, floatY - h, w, h, 6 * s);
      g.lineStyle(2.5 * s, 0xfacc15, 0.95).strokeRoundedRect(x - w / 2, floatY - h, w, h, 6 * s);
      g.fillStyle(0xffffff).fillRect(x - w / 2 + 6 * s, floatY - h + 6 * s, w - 12 * s, h - 14 * s);
      g.fillStyle(0xfacc15).fillRect(x + w * 0.15, floatY - h, 7 * s, h * 0.7);
      const sp = Math.sin(this.time * 10);
      g.fillStyle(0xfacc15, 0.9).fillCircle(x - w * 0.45, floatY - h - 4 * s + sp * 4, 3 * s);
      g.fillStyle(0xffffff, 0.9).fillCircle(x + w * 0.45, floatY - 4 * s - sp * 4, 2.5 * s);
    }
  }
}
