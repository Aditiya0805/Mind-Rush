import { W, H, COLOR } from '../config.js';

// Latar siluet kota malam yang atmosferik dengan ilustrasi Kota Aksara & bintang berkedip.
export function drawCityBackdrop(scene) {
  let seed = 42;
  const rnd = () => ((seed = (seed * 9301 + 49297) % 233280) / 233280);
  const twinkleStars = [];
  for (let i = 0; i < 75; i++) {
    const sx = rnd() * W, sy = rnd() * 270;
    const r = rnd() > 0.82 ? 2.1 : 1.1;
    if (i % 5 === 0) {
      twinkleStars.push({ x: sx, y: sy, r: r + 0.4, phase: rnd() * Math.PI * 2 });
    }
  }

  let g;
  if (scene.textures && scene.textures.exists('bg-city-night')) {
    g = scene.add.image(W / 2, H / 2, 'bg-city-night').setDisplaySize(W, H).setDepth(-10);
  } else {
    g = scene.add.graphics().setDepth(-10);

    // 1. Langit malam gradasi mendalam
    const skyTones = [0x050e26, 0x09193e, 0x0f275c, 0x163578, 0x224694];
    const sh = 460 / skyTones.length;
    skyTones.forEach((col, idx) => {
      g.fillStyle(col, 1).fillRect(0, idx * sh, W, sh + 2);
    });

    // 2. Cahaya senja lembut (ungu-jingga-biru) di balik cakrawala kota
    g.fillStyle(0x6d28d9, 0.22).fillEllipse(W * 0.48, 430, 1100, 260);
    g.fillStyle(0xd97706, 0.18).fillEllipse(W * 0.44, 465, 860, 170);
    g.fillStyle(0x38bdf8, 0.14).fillEllipse(W * 0.62, 420, 720, 220);

    let s2 = 42;
    const r2 = () => ((s2 = (s2 * 9301 + 49297) % 233280) / 233280);
    for (let i = 0; i < 75; i++) {
      const sx = r2() * W, sy = r2() * 270;
      const r = r2() > 0.82 ? 2.1 : 1.1;
      if (i % 5 !== 0) g.fillStyle(0xffffff, 0.3 + r2() * 0.55).fillCircle(sx, sy, r);
    }

    // Bulan sabit dengan halo pendar lembut
    g.fillStyle(0xfef08a, 0.12).fillCircle(1090, 165, 92);
    g.fillStyle(0xfef08a, 0.25).fillCircle(1090, 165, 58);
    g.fillStyle(0xfef08a, 0.92).fillCircle(1090, 165, 36);
    g.fillStyle(0x0c1e4a, 1).fillCircle(1104, 157, 32);

    // 3. Siluet Gedung Jauh (Kabut Biru Lembut)
    const farTones = [0x1c3570, 0x234188, 0x2c4e9e];
    for (let x = -20; x < W; ) {
      const w = 65 + rnd() * 85, h = 190 + rnd() * 260;
      g.fillStyle(farTones[Math.floor(rnd() * farTones.length)], 0.68).fillRect(x, 625 - h, w, h);
      x += w + 4;
    }

    // Kabut cahaya di dasar cakrawala kota
    g.fillStyle(0x60a5fa, 0.16).fillRect(0, 480, W, 145);

    // 4. Siluet Gedung Dekat dengan Jendela Menyala Hangat
    const nearTones = [0x09183a, 0x0d214e, 0x112a61];
    for (let x = -10; x < W; ) {
      const w = 80 + rnd() * 96, h = 135 + rnd() * 245;
      g.fillStyle(nearTones[Math.floor(rnd() * nearTones.length)], 0.96).fillRect(x, 625 - h, w, h);
      g.lineStyle(1, 0x38bdf8, 0.15).strokeRect(x, 625 - h, w, h);

      for (let wy = 625 - h + 18; wy < 608; wy += 26) {
        for (let wx = x + 12; wx < x + w - 16; wx += 22) {
          if (rnd() > 0.62) {
            const isWarm = rnd() > 0.35;
            g.fillStyle(isWarm ? COLOR.yellow : COLOR.sky, 0.85).fillRect(wx, wy, 10, 13);
          }
        }
      }

      if (rnd() > 0.42) {
        g.lineStyle(2, 0x64748b, 0.7).lineBetween(x + w / 2, 625 - h, x + w / 2, 625 - h - 24);
        g.fillStyle(COLOR.red, 0.9).fillCircle(x + w / 2, 625 - h - 24, 2.8);
      }

      x += w + 8;
    }

    // 5. Trotoar & Jalan Raya Halus di Bawah
    g.fillStyle(0x334155).fillRect(0, 620, W, 14);
    g.fillStyle(0x64748b, 0.45).fillRect(0, 620, W, 3);
    g.fillStyle(0x0b152b).fillRect(0, 634, W, 86);

    g.fillStyle(COLOR.yellow, 0.92);
    for (let x = 28; x < W; x += 110) {
      g.fillRoundedRect(x, 676, 58, 7, 3);
    }
  }

  // Bintang berkedip lembut otomatis di setiap scene
  if (scene.time && scene.add) {
    const starG = scene.add.graphics().setDepth(-9);
    scene.time.addEvent({
      delay: 120,
      loop: true,
      callback: () => {
        if (!starG.scene) return;
        const now = scene.time.now / 500;
        starG.clear();
        twinkleStars.forEach((s) => {
          const alpha = 0.25 + 0.65 * Math.abs(Math.sin(now + s.phase));
          starG.fillStyle(0xffffff, alpha).fillCircle(s.x, s.y, s.r);
        });
      },
    });
  }

  return g;
}
