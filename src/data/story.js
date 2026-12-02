import { COLOR } from '../config.js';

// Data cerita Kota Aksara per level (mudah diedit dan diperluas).
export const STORIES = {
  level1: {
    zone: 'GERBANG SEKOLAH',
    sdgTarget: 'Target SDG 4: Akses Pendidikan Dasar untuk Semua',
    mood: {
      tint: 0x07142f,
      tintAlpha: 0.62,
      glow: COLOR.sky,
      litRatio: 0.15,
    },
    intro: [
      {
        speaker: 'narrator',
        name: 'KOTA AKSARA',
        badge: '📖 PROLOG',
        text: 'Kota Aksara sedang padam. Lampu-lampunya mati satu per satu karena orang-orang berhenti belajar dan menutup buku mereka.',
      },
      {
        speaker: 'teacher',
        name: 'Pak Tono',
        badge: '👨‍🏫 DI SEBERANG JALAN',
        text: 'Malam hari. Lampu gerbang sekolah mati. Pak Tono menatap dari seberang jalan. "Kalau kamu bisa sampai ke gerbang itu, kita mulai dari yang paling dasar: semua anak berhak belajar."',
      },
      {
        speaker: 'student',
        name: '{player}',
        badge: '🎓 TEKAD PELAJAR',
        text: '"Baik, Pak Tono! Lewat radio kecil ini, aku akan berlari dan menyalakan kembali Cahaya Ilmu di Kota Aksara!"',
      },
    ],
    outro: [
      {
        speaker: 'narrator',
        name: 'GERBANG SEKOLAH',
        badge: '💡 CAHAYA PERTAMA',
        text: 'Gerbang sekolah menyala terang! Satu lampu kota kembali hidup, meski wilayah lain di Kota Aksara masih diselimuti gelap.',
      },
      {
        speaker: 'teacher',
        name: 'Pak Tono',
        badge: '📻 RADIO PAK TONO',
        text: '"Bagus, {player}. Tapi ini baru permulaan," kata Pak Tono lewat radio kecilnya sambil terkekeh. "Jangan kendor larinya!"',
      },
    ],
  },

  level2: {
    zone: 'JALAN PARA GURU',
    sdgTarget: 'Target SDG 4: Guru Berkualitas & Terlatih',
    mood: {
      tint: 0x0b2545,
      tintAlpha: 0.56,
      glow: COLOR.sky,
      litRatio: 0.35,
    },
    intro: [
      {
        speaker: 'narrator',
        name: 'JALAN PARA GURU',
        badge: '🏫 ZONA 2',
        text: 'Di jalan ini, papan nama sekolah berdebu dan banyak ruang kelas kekurangan guru.',
      },
      {
        speaker: 'teacher',
        name: 'Pak Tono',
        badge: '📻 RADIO PAK TONO',
        text: '"Dulu Bapak berjalan kaki berjam-jam melewati jalan ini demi mengajar di kelas," cerita Pak Tono hangat. "Ayo nyalakan kembali semangat mengajar dan belajar di sini!"',
      },
    ],
    outro: [
      {
        speaker: 'narrator',
        name: 'JALAN PARA GURU',
        badge: '💡 RUANG KELAS MENYALA',
        text: 'Sebuah ruang kelas di ujung jalan menyala hangat, memantulkan cahaya ke papan nama sekolah yang kembali bersih.',
      },
      {
        speaker: 'teacher',
        name: 'Pak Tono',
        badge: '📻 RADIO PAK TONO',
        text: 'Pak Tono tersenyum di seberang sinyal: "Guru yang baik tidak pernah berhenti belajar juga, {player}."',
      },
    ],
  },

  level3: {
    zone: 'PASAR KESETARAAN',
    sdgTarget: 'Target SDG 4: Pendidikan Inklusif & Setara untuk Semua',
    mood: {
      tint: 0x1e1b4b,
      tintAlpha: 0.52,
      glow: COLOR.yellow,
      litRatio: 0.55,
    },
    intro: [
      {
        speaker: 'narrator',
        name: 'PASAR KESETARAAN',
        badge: '🏮 ZONA 3',
        text: 'Pasar malam ramai oleh lampu gerobak, tetapi banyak anak di sudut hanya duduk menonton orang lain membaca buku.',
      },
      {
        speaker: 'teacher',
        name: 'Pak Tono',
        badge: '📻 RADIO PAK TONO',
        text: '"Tidak ada satu anak pun yang boleh tertinggal," bisik Pak Tono tegas. "Laki-laki, perempuan, siapa pun berhak meraih ilmu yang sama!"',
      },
    ],
    outro: [
      {
        speaker: 'narrator',
        name: 'PASAR KESETARAAN',
        badge: '💡 LAMPU PASAR MENYALA',
        text: 'Lampu-lampu pasar malam menyala serentak! Anak-anak di sudut itu tersenyum dan mengangkat tangan, ingin ikut menjawab kuis bersamamu.',
      },
      {
        speaker: 'student',
        name: '{player}',
        badge: '🎓 SEMANGAT BARU',
        text: '"Semua anak di sini sekarang bisa membaca bersama, Pak! Tinggal menara kota dan balai kota yang harus kita nyalakan!"',
      },
    ],
  },

  level4: {
    zone: 'MENARA DIGITAL',
    sdgTarget: 'Target SDG 4: Literasi Digital, Informasi, & Teknologi',
    mood: {
      tint: 0x2e1065,
      tintAlpha: 0.54,
      glow: 0xc084fc,
      litRatio: 0.78,
    },
    intro: [
      {
        speaker: 'narrator',
        name: 'MENARA DIGITAL',
        badge: '📡 ZONA 4',
        text: 'Menara sinyal berkedip lemah di atas kota. Informasi mengalir sangat cepat di udara, tetapi mana yang fakta dan mana yang kabar palsu?',
      },
      {
        speaker: 'teacher',
        name: 'Pak Tono',
        badge: '📻 RADIO PAK TONO',
        text: 'Radio Pak Tono mulai bergemuruh. "Di sini kamu harus berpikir lebih tajam daripada kecepatan larimu, {player}!"',
      },
    ],
    outro: [
      {
        speaker: 'narrator',
        name: 'MENARA DIGITAL',
        badge: '💡 MENARA BERSINAR',
        text: 'Menara sinyal menyala terang benderang! Aliran informasi yang jernih kini menerangi seluruh jaringan belajar Kota Aksara.',
      },
      {
        speaker: 'teacher',
        name: 'Pak Tono',
        badge: '📻 RADIO PAK TONO',
        text: '"Ingat selalu pesan Bapak: teknologi itu hanya alat. Yang menentukan arah kebaikannya tetap manusianya."',
      },
    ],
  },

  level5: {
    zone: 'BALAI KOTA CAHAYA',
    sdgTarget: 'Target SDG 4: Belajar Sepanjang Hayat (Misi Final)',
    mood: {
      tint: 0x0f172a,
      tintAlpha: 0.45,
      glow: COLOR.yellow,
      litRatio: 0.92,
    },
    intro: [
      {
        speaker: 'narrator',
        name: 'BALAI KOTA CAHAYA',
        badge: '🏛️ MISI FINAL',
        text: 'Balai kota di puncak jalan, satu-satunya bangunan megah yang masih gelap gulita di tengah kota yang mulai bersinar.',
      },
      {
        speaker: 'teacher',
        name: 'Pak Tono',
        badge: '👨‍🏫 DI GARIS DEPAN',
        text: 'Pak Tono akhirnya muncul langsung di depanmu, bukan lagi lewat radio. "Aku tidak pernah mengujimu untuk menang. Aku mengujimu supaya kamu terbiasa mau terus belajar."',
      },
      {
        speaker: 'student',
        name: '{player}',
        badge: '🎓 BABAK PENENTUAN',
        text: '"Ayo, Pak Tono! Mari kita nyalakan cahaya terakhir untuk seluruh warga Kota Aksara!"',
      },
    ],
    outro: [
      {
        speaker: 'narrator',
        name: 'KOTA AKSARA',
        badge: '🌟 SELURUH KOTA MENYALA',
        text: 'CAHAYA ILMU MENYALA PENUH! Dari gerbang sekolah hingga balai kota, seluruh penjuru Kota Aksara bermandikan cahaya keemasan yang hangat.',
      },
      {
        speaker: 'teacher',
        name: 'Pak Tono',
        badge: '👨‍🏫 KISAH PAK TONO',
        text: 'Pak Tono menatap langit kota yang terang. "Tahukah kamu, {player}? Dulu Bapak juga seorang murid yang berlari di malam gelap itu. Kini cahaya itu terus hidup di tanganmu."',
      },
      {
        speaker: 'narrator',
        name: 'TERIMA KASIH',
        badge: '🏆 EPILOG MIND RUSH',
        text: 'Terima kasih sudah menemani perjalanan ini! Belajar bukan hanya untuk hari ini atau selembar nilai, melainkan lentera sepanjang hayat. Teruslah bertanya, membaca, dan menyalakan cahaya bagi sesama.',
      },
    ],
  },
};

// Bank komentar singkat Pak Tono di dalam game (nada makin hangat seiring level naik).
export const TONO_COMMENTS = {
  correct: {
    early: ['Bagus, Nak!', 'Tepat sekali.', 'Pertahankan!'],
    mid: ['Bagus, Nak! Langkahmu makin mantap.', 'Tepat sekali, {player}!', 'Pertahankan semangat belajarmu!'],
    late: ['Luar biasa, {player}! Cahaya kota makin dekat!', 'Tepat sekali, Nak! Bapak bangga padamu.', 'Pertahankan! Kamu benar-benar siap menyalakan kota!'],
  },
  combo: {
    early: ['Kamu makin cepat!', 'Hebat, jangan putus!'],
    mid: ['Kamu makin cepat, {player}!', 'Hebat, jangan putus ritmemu!'],
    late: ['Kamu makin cepat! Seperti Bapak waktu muda dulu!', 'Hebat, jangan putus, Nak! Terus bersinar!'],
  },
  wrong: {
    early: ['Tidak apa-apa, coba lagi.', 'Pelajari lagi bagian itu ya.'],
    mid: ['Tidak apa-apa, {player}, coba lagi pelan-pelan.', 'Pelajari lagi bagian itu ya, Nak.'],
    late: ['Tidak apa-apa, Nak. Bapak dulu juga sering keliru saat belajar.', 'Pelajari lagi bagian itu ya—kita terus melangkah bersama!'],
  },
  lowLives: {
    early: ['Tarik napas, fokus.', 'Tenang dulu, fokus pada soalnya!'],
    mid: ['Tarik napas, fokus, {player}. Kamu masih bisa!', 'Jangan panik, Nak. Fokus satu soal demi satu soal.'],
    late: ['Tarik napas, fokus, {player}. Bapak percaya penuh padamu!', 'Tenangkan hatimu, Nak. Fokus—cahaya terakhir tinggal selangkah lagi!'],
  },
};

export function pickTonoComment(category, levelNum = 1, playerName = 'Nak', lastText = '') {
  const bank = TONO_COMMENTS[category];
  if (!bank) return '';
  const tier = levelNum >= 5 ? 'late' : levelNum >= 3 ? 'mid' : 'early';
  const list = bank[tier] || bank.early;
  const formatted = list.map((s) => s.replace(/\{player\}/g, playerName));
  const candidates = formatted.filter((s) => s !== lastText);
  const pool = candidates.length > 0 ? candidates : formatted;
  return pool[Math.floor(Math.random() * pool.length)];
}

