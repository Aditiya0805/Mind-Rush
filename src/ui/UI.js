import { COLOR, FONT } from '../config.js';
import { Sfx } from '../audio/Sfx.js';

export function text(scene, x, y, str, size = 24, color = '#ffffff', style = {}, origin = [0.5, 0.5]) {
  return scene.add.text(x, y, str, {
    fontFamily: FONT,
    fontSize: size + 'px',
    fontStyle: 'bold',
    color,
    resolution: 2,
    ...style,
  }).setOrigin(origin[0], origin[1]);
}

// Panel kaca buram (glassmorphism) agar seluruh UI tampil modern dan lembut.
export function glassCard(scene, x, y, w, h, o = {}) {
  const r = o.radius ?? 22;
  const fill = o.fill ?? COLOR.navy;
  const alpha = o.alpha ?? 0.78;
  const border = o.border ?? 0x93c5fd;
  const borderAlpha = o.borderAlpha ?? 0.42;
  const g = scene.add.graphics();

  // Bayangan lembut di belakang kartu
  g.fillStyle(0x020617, o.shadowAlpha ?? 0.42).fillRoundedRect(x + 4, y + 8, w, h, r);
  // Pendaran tepi opsional (mis. neon cyan)
  if (o.glow) {
    const gc = o.glowColor ?? border;
    g.lineStyle(10, gc, 0.08).strokeRoundedRect(x - 3, y - 3, w + 6, h + 6, r + 3);
    g.lineStyle(5, gc, 0.16).strokeRoundedRect(x - 1, y - 1, w + 2, h + 2, r + 1);
  }
  // Lapisan kaca utama
  g.fillStyle(fill, alpha).fillRoundedRect(x, y, w, h, r);
  // Kilau tipis di tepi atas kartu
  g.fillStyle(0xffffff, o.sheenAlpha ?? 0.08).fillRoundedRect(x + 4, y + 3, w - 8, Math.min(28, h * 0.25), { tl: r - 2, tr: r - 2, bl: 4, br: 4 });
  // Garis tepi kaca
  g.lineStyle(o.strokeWidth ?? 1.8, border, borderAlpha).strokeRoundedRect(x, y, w, h, r);
  return g;
}

// Tombol kapsul/kaca interaktif dengan animasi pegas saat hover & tekan.
export function button(scene, x, y, w, h, label, onClick, o = {}) {
  const isGlass = o.variant === 'glass' || o.glass === true;
  const isPrimary = o.variant === 'primary';
  const fill = o.fill ?? (isPrimary ? 0x0ea5e9 : isGlass ? 0x162447 : COLOR.royal);
  const hoverFill = o.hover ?? (isPrimary ? 0x38bdf8 : isGlass ? 0x23386b : COLOR.sky);
  const borderColor = o.border ?? (isPrimary ? 0x7dd3fc : isGlass ? 0x94a3b8 : COLOR.white);
  const borderAlpha = o.borderAlpha ?? (isPrimary ? 0.95 : isGlass ? 0.45 : 0.85);
  const radius = o.radius ?? Math.min(Math.round(h / 2), 18);

  const c = scene.add.container(x, y).setSize(w, h);
  const g = scene.add.graphics();
  const t = text(scene, 0, 0, label, o.size ?? 24, o.textColor ?? '#ffffff', {
    wordWrap: { width: w - 26 },
    align: 'center',
    stroke: '#07142f',
    strokeThickness: isPrimary ? 2 : 0,
  });

  const defaultAlpha = isGlass ? (o.alpha ?? 0.78) : (o.alpha ?? 0.96);
  let cur = fill;
  let curAlpha = defaultAlpha;
  let locked = false;

  const draw = (f, off = 0, hovered = false) => {
    g.clear();
    // Bayangan lembut
    g.fillStyle(0x020617, hovered ? 0.55 : 0.38).fillRoundedRect(-w / 2, -h / 2 + 5, w, h, radius);
    // Glow halus untuk tombol utama atau saat hover
    if (isPrimary || hovered) {
      g.fillStyle(hovered ? hoverFill : fill, 0.22).fillRoundedRect(-w / 2 - 3, -h / 2 - 3 + off, w + 6, h + 6, radius + 3);
    }
    // Isi tombol
    g.fillStyle(f, curAlpha).fillRoundedRect(-w / 2, -h / 2 + off, w, h, radius);
    // Kilau glossy bagian atas
    g.fillStyle(0xffffff, hovered ? 0.24 : 0.14).fillRoundedRect(-w / 2 + 4, -h / 2 + 2 + off, w - 8, h * 0.42, radius * 0.7);
    // Border
    g.lineStyle(isPrimary || hovered ? 2.2 : 1.6, hovered ? COLOR.white : borderColor, hovered ? 0.95 : borderAlpha)
      .strokeRoundedRect(-w / 2, -h / 2 + off, w, h, radius);
    t.y = off;
  };

  draw(fill);
  c.add([g, t]);
  c.setInteractive({ useHandCursor: true });

  const springTo = (scale, dur = 120) => {
    if (!scene || !scene.tweens) return;
    scene.tweens.killTweensOf(c);
    scene.tweens.add({ targets: c, scaleX: scale, scaleY: scale, duration: dur, ease: 'Back.easeOut' });
  };

  c.on('pointerover', () => {
    if (locked) return;
    draw(hoverFill, 0, true);
    if (!isGlass && !isPrimary && o.hoverText !== false) t.setColor(o.hoverTextColor ?? '#0b1f4d');
    springTo(1.035, 140);
  });

  c.on('pointerout', () => {
    if (locked) return;
    draw(cur, 0, false);
    t.setColor(o.textColor ?? '#ffffff');
    springTo(1, 140);
  });

  c.on('pointerdown', () => {
    if (locked) return;
    draw(hoverFill, 2, true);
    springTo(0.95, 80);
  });

  c.on('pointerup', () => {
    if (locked) return;
    draw(hoverFill, 0, true);
    springTo(1.035, 120);
    Sfx.play('click');
    onClick();
  });

  c.paint = (f, tc = '#ffffff', alpha) => {
    cur = f;
    curAlpha = alpha ?? (f === fill ? defaultAlpha : 0.95);
    draw(f);
    t.setColor(tc);
  };
  c.setLabel = (s) => t.setText(s);
  c.lock = () => {
    locked = true;
    c.disableInteractive();
    c.setScale(1);
  };
  c.unlock = () => {
    locked = false;
    c.setInteractive({ useHandCursor: true });
    c.paint(fill, o.textColor ?? '#ffffff', defaultAlpha);
  };
  return c;
}
