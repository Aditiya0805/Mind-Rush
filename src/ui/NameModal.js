import { COLOR, hex } from '../config.js';
import { text, button } from './UI.js';
import { Storage } from '../systems/Storage.js';
import { Sfx } from '../audio/Sfx.js';

export function showNameModal(scene, onSave) {
  let name = Storage.getPlayerName();
  let gender = Storage.getGender();
  scene.isModalOpen = true;

  const c = scene.add.container(640, 360).setDepth(200);

  // Overlay latar belakang yang memblokir klik di belakang
  const bg = scene.add.rectangle(0, 0, 1280, 720, 0x050e26, 0.82).setInteractive();

  // Card dialog kaca buram
  const boxW = 560, boxH = 384;
  const card = scene.add.graphics();
  card.fillStyle(0x020617, 0.5).fillRoundedRect(-boxW / 2 + 5, -boxH / 2 + 8, boxW, boxH, 24);
  card.fillStyle(COLOR.navy, 0.92).fillRoundedRect(-boxW / 2, -boxH / 2, boxW, boxH, 24);
  card.fillStyle(0xffffff, 0.07).fillRoundedRect(-boxW / 2 + 6, -boxH / 2 + 4, boxW - 12, 34, 18);
  card.lineStyle(2.2, 0x93c5fd, 0.75).strokeRoundedRect(-boxW / 2, -boxH / 2, boxW, boxH, 24);

  const title = text(scene, 0, -142, 'KUSTOMISASI KARAKTER', 27, hex(COLOR.yellow));

  const maleBtn = button(scene, -95, -82, 176, 44, '👦 Pria', () => {
    gender = 'male';
    refreshGenderBtns();
  }, { variant: 'glass', size: 18, radius: 22 });

  const femaleBtn = button(scene, 95, -82, 176, 44, '👧 Wanita', () => {
    gender = 'female';
    refreshGenderBtns();
  }, { variant: 'glass', size: 18, radius: 22 });

  const refreshGenderBtns = () => {
    maleBtn.paint(gender === 'male' ? COLOR.royal : 0x162447);
    femaleBtn.paint(gender === 'female' ? 0xec4899 : 0x162447);
  };
  refreshGenderBtns();

  const desc = text(scene, 0, -30, 'Ketik nama karaktermu di keyboard (maks 12 huruf):', 16, '#cbd5e1');

  const inG = scene.add.graphics();
  const inW = 410, inH = 56;
  inG.fillStyle(COLOR.ink, 0.92).fillRoundedRect(-inW / 2, -8, inW, inH, 16);
  inG.lineStyle(2, 0x38bdf8, 0.85).strokeRoundedRect(-inW / 2, -8, inW, inH, 16);

  const displayT = text(scene, 0, 20, '', 26, '#ffffff');
  let cursorVisible = true;
  const cursorTimer = scene.time.addEvent({
    delay: 500,
    loop: true,
    callback: () => {
      cursorVisible = !cursorVisible;
      displayT.setText(name + (cursorVisible ? '|' : ' '));
    },
  });
  displayT.setText(name + '|');

  const close = (saved) => {
    scene.isModalOpen = false;
    cursorTimer.remove();
    scene.input.keyboard.off('keydown', keyHandler);
    c.destroy();
    if (saved && onSave) onSave(Storage.getPlayerName(), Storage.getGender());
  };

  const commitAndClose = () => {
    if (!name.trim()) return;
    Storage.setPlayerName(name);
    Storage.setGender(gender);
    close(true);
  };

  const keyHandler = (event) => {
    if (event.key === 'Backspace') {
      name = name.slice(0, -1);
      displayT.setText(name + (cursorVisible ? '|' : ' '));
    } else if (event.key === 'Enter') {
      if (name.trim()) {
        Sfx.play('click');
        commitAndClose();
      }
    } else if (event.key === 'Escape') {
      close(false);
    } else if (event.key.length === 1 && name.length < 12) {
      if (/[a-zA-Z0-9 _-]/.test(event.key)) {
        name += event.key;
        displayT.setText(name + (cursorVisible ? '|' : ' '));
      }
    }
  };

  scene.input.keyboard.on('keydown', keyHandler);

  const saveBtn = button(scene, 102, 120, 186, 52, 'Simpan', commitAndClose, { variant: 'primary', size: 20, radius: 26 });
  const cancelBtn = button(scene, -102, 120, 186, 52, 'Batal', () => close(false), { variant: 'glass', size: 20, radius: 26 });

  c.add([bg, card, title, maleBtn, femaleBtn, desc, inG, displayT, saveBtn, cancelBtn]);
  c.setScale(0.9).setAlpha(0);
  if (scene.tweens) {
    scene.tweens.add({ targets: c, scale: 1, alpha: 1, duration: 220, ease: 'Back.easeOut' });
  }
  return c;
}
