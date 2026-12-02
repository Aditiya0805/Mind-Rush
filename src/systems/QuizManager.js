import { QUESTIONS } from '../data/questions.js';
import { LEVELS } from '../config.js';

const shuffle = (arr) => {
  const r = [...arr];
  for (let i = r.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [r[i], r[j]] = [r[j], r[i]];
  }
  return r;
};

// Satu sesi = satu antrian soal acak tanpa pengulangan (termasuk soal Benar/Salah kilat di level 2+).
export default class QuizManager {
  constructor(levelKey) {
    const d = LEVELS[levelKey] || LEVELS.level1;
    const eligible = QUESTIONS.filter((q) => d.levels.includes(q.lv));
    let mcPool = shuffle(eligible.filter((q) => q.kind !== 'tf'));
    const tfPool = d.number >= 2 ? shuffle(eligible.filter((q) => q.kind === 'tf')) : [];

    // Sisipkan 2-3 soal Benar/Salah kilat pada level 2 ke atas
    const tfTarget = d.number >= 2 ? Math.min(tfPool.length, d.number >= 4 ? 3 : 2) : 0;
    const pickedTf = tfPool.slice(0, tfTarget);
    let pickedMc = mcPool.slice(0, Math.max(0, d.questions - pickedTf.length));

    let combined = shuffle([...pickedMc, ...pickedTf]);
    if (combined.length < d.questions) {
      const usedTexts = new Set(combined.map((q) => q.text));
      const extra = shuffle(QUESTIONS.filter((q) => !usedTexts.has(q.text)));
      combined = combined.concat(extra).slice(0, d.questions);
    }

    this.queue = combined;
    this.total = this.queue.length;
    this.index = 0;
  }
  get done() { return this.index >= this.total; }
  next() {
    const q = this.queue[this.index++];
    if (q.kind === 'tf') {
      return {
        kind: 'tf',
        text: q.text,
        options: [...q.options],
        answer: q.answer,
        number: this.index,
        total: this.total,
      };
    }
    const opts = shuffle(q.options.map((t, i) => ({ t, ok: i === q.answer })));
    return {
      kind: 'mc',
      text: q.text,
      options: opts.map((o) => o.t),
      answer: opts.findIndex((o) => o.ok),
      number: this.index,
      total: this.total,
    };
  }
}
