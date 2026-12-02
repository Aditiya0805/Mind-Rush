const KEY = 'mindrush.v1';
const baseHigh = () => ({ level1: 0, level2: 0, level3: 0, level4: 0, level5: 0 });
const base = () => ({
  high: baseHigh(),
  sound: true,
  playerName: 'Budi',
  gender: 'male',
  facing: 'back',
  unlockedLevel: 1,
  cleared: {},
});

function read() {
  try {
    const d = JSON.parse(localStorage.getItem(KEY) || '{}');
    const b = base();
    return {
      sound: d.sound ?? b.sound,
      high: { ...b.high, ...(d.high || {}) },
      playerName: (typeof d.playerName === 'string' && d.playerName.trim()) ? d.playerName.trim().slice(0, 14) : b.playerName,
      gender: d.gender === 'female' ? 'female' : 'male',
      facing: d.facing === 'front' ? 'front' : 'back',
      unlockedLevel: Math.min(5, Math.max(1, Number(d.unlockedLevel) || 1)),
      cleared: (d.cleared && typeof d.cleared === 'object') ? d.cleared : {},
    };
  } catch { return base(); }
}
function write(d) { try { localStorage.setItem(KEY, JSON.stringify(d)); } catch { /* storage penuh / diblokir */ } }

export const Storage = {
  getHigh: (level) => read().high[level] || 0,
  setHigh(level, score) {
    const d = read();
    if (score > (d.high[level] || 0)) { d.high[level] = score; write(d); return true; }
    return false;
  },
  isSoundOn: () => read().sound,
  setSound(v) { const d = read(); d.sound = !!v; write(d); },
  resetHigh() {
    const d = read();
    d.high = baseHigh();
    write(d);
  },
  getPlayerName: () => read().playerName || 'Budi',
  setPlayerName(name) {
    const d = read();
    const clean = (name || '').trim().slice(0, 14);
    d.playerName = clean || 'Budi';
    write(d);
    return d.playerName;
  },
  getGender: () => read().gender || 'male',
  setGender(gender) {
    const d = read();
    d.gender = gender === 'female' ? 'female' : 'male';
    write(d);
    return d.gender;
  },
  getFacing: () => read().facing || 'back',
  setFacing(facing) {
    const d = read();
    d.facing = facing === 'front' ? 'front' : 'back';
    write(d);
    return d.facing;
  },
  getUnlockedLevel: () => read().unlockedLevel || 1,
  isLevelCleared: (levelKey) => !!read().cleared[levelKey],
  getClearedCount: () => Object.values(read().cleared).filter(Boolean).length,
  markLevelCleared(levelKey, levelNum) {
    const d = read();
    d.cleared[levelKey] = true;
    if (levelNum >= d.unlockedLevel && levelNum < 5) {
      d.unlockedLevel = levelNum + 1;
    }
    write(d);
  },
};
