// [tingkat 1-5, pertanyaan, [4 pilihan], indeks jawaban benar]
const RAW = [
  // Tingkat 1: Dasar SDG 4 & Wawasan Pendidikan Dasar
  [1, 'SDG 4 berfokus pada bidang apa?', ['Pendidikan berkualitas', 'Energi bersih', 'Air bersih', 'Kehidupan di laut'], 0],
  [1, 'SDGs adalah singkatan dari...', ['Sustainable Development Goals', 'Social Development Groups', 'Student Duty Guidelines', 'Smart Digital Games'], 0],
  [1, 'Berapa jumlah tujuan dalam SDGs?', ['10', '17', '25', '30'], 1],
  [1, 'Kemampuan membaca dan menulis disebut...', ['Literasi', 'Navigasi', 'Imitasi', 'Kreasi'], 0],
  [1, 'Hari Pendidikan Nasional diperingati setiap tanggal...', ['17 Agustus', '2 Mei', '21 April', '28 Oktober'], 1],
  [1, 'Siapakah Bapak Pendidikan Nasional Indonesia?', ['Ki Hajar Dewantara', 'Ir. Soekarno', 'Moh. Hatta', 'B.J. Habibie'], 0],
  [1, 'Tempat meminjam dan membaca buku disebut...', ['Kantin', 'Perpustakaan', 'Bengkel', 'Stasiun'], 1],
  [1, 'Belajar sepanjang hayat berarti...', ['Belajar hanya saat di sekolah', 'Belajar hanya saat ujian', 'Terus belajar selama hidup', 'Berhenti belajar setelah lulus'], 2],
  [1, 'Bahasa resmi negara Indonesia adalah...', ['Bahasa Jawa', 'Bahasa Inggris', 'Bahasa Melayu', 'Bahasa Indonesia'], 3],
  [1, 'Hasil dari 12 × 12 adalah...', ['124', '132', '144', '156'], 2],
  [1, 'Planet tempat kita tinggal bernama...', ['Mars', 'Bumi', 'Venus', 'Jupiter'], 1],
  [1, 'Salah satu manfaat pendidikan adalah...', ['Menambah pengetahuan dan keterampilan', 'Mengurangi teman', 'Membuat malas', 'Menghindari tanggung jawab'], 0],

  // Tingkat 2: Guru Berkualitas, Pendidikan Inklusif, & Wawasan Umum
  [2, 'SDG 4 menargetkan pendidikan dasar dan menengah yang...', ['Berbayar mahal', 'Gratis, adil, dan berkualitas', 'Hanya untuk kota besar', 'Khusus anak tertentu'], 1],
  [2, 'Hari Literasi Internasional diperingati pada tanggal...', ['8 September', '10 November', '1 Juni', '20 Mei'], 0],
  [2, 'UNESCO adalah badan PBB yang bergerak di bidang...', ['Pertanian dan pangan', 'Kesehatan dunia', 'Pendidikan, ilmu pengetahuan, dan budaya', 'Perdagangan dunia'], 2],
  [2, 'Program bantuan dana pendidikan bagi siswa kurang mampu di Indonesia adalah...', ['Program Indonesia Pintar', 'Kartu Prakerja', 'Dana Desa', 'Bantuan Pangan'], 0],
  [2, 'Pendidikan inklusif berarti...', ['Hanya untuk siswa berprestasi', 'Memberi kesempatan belajar bagi semua, termasuk penyandang disabilitas', 'Hanya untuk siswa kota', 'Hanya untuk orang dewasa'], 1],
  [2, 'Literasi digital adalah kemampuan...', ['Bermain game seharian', 'Mengunduh semua aplikasi', 'Memakai teknologi digital secara bijak dan kritis', 'Membeli gawai terbaru'], 2],
  [2, 'Semboyan "Tut Wuri Handayani" berarti...', ['Di depan memberi teladan', 'Di tengah membangun semangat', 'Dari belakang memberi dorongan', 'Di samping memberi hukuman'], 2],
  [2, 'Ibu kota negara Jepang adalah...', ['Osaka', 'Kyoto', 'Tokyo', 'Nagoya'], 2],
  [2, 'Gas yang diserap tumbuhan saat fotosintesis adalah...', ['Oksigen', 'Karbon dioksida', 'Nitrogen', 'Hidrogen'], 1],
  [2, 'R.A. Kartini dikenal memperjuangkan...', ['Pendidikan dan emansipasi perempuan', 'Perdagangan rempah', 'Pertahanan laut', 'Olahraga nasional'], 0],
  [2, 'Hambatan akses pendidikan di daerah 3T (terdepan, terluar, tertinggal) antara lain...', ['Terlalu banyak sekolah', 'Keterbatasan sarana, guru, dan infrastruktur', 'Libur terlalu panjang', 'Seragam terlalu mahal'], 1],
  [2, 'Padanan "belajar sepanjang hayat" dalam bahasa Inggris adalah...', ['Lifelong learning', 'Distance learning', 'Short course', 'Home alone'], 0],
  [2, 'Kesetaraan gender dalam pendidikan berarti...', ['Hanya laki-laki boleh sekolah', 'Hanya perempuan boleh sekolah', 'Laki-laki dan perempuan punya hak belajar yang sama', 'Sekolah dipisah total'], 2],
  [2, 'Langkah pertama saat menemukan berita yang mencurigakan adalah...', ['Langsung membagikan', 'Memeriksa sumber dan fakta', 'Mengabaikan semua berita', 'Menambah komentar'], 1],

  // Tingkat 3: Kesetaraan Pendidikan & Sejarah
  [3, 'Target pencapaian SDGs ditetapkan pada tahun...', ['2025', '2030', '2045', '2050'], 1],
  [3, 'SDGs diadopsi oleh PBB pada tahun...', ['2000', '2010', '2015', '2020'], 2],
  [3, 'Ki Hajar Dewantara lahir dengan nama...', ['Soewardi Soerjaningrat', 'Soekarno', 'Sutan Sjahrir', 'Tjokroaminoto'], 0],
  [3, 'Angka melek huruf adalah persentase penduduk yang...', ['Memiliki ijazah universitas', 'Mampu membaca dan menulis', 'Bersekolah di kota', 'Bekerja di bidang pendidikan'], 1],
  [3, 'Berpikir kritis berarti...', ['Menerima semua informasi apa adanya', 'Menganalisis informasi secara logis sebelum menyimpulkan', 'Mengkritik tanpa alasan', 'Menghafal tanpa memahami'], 1],
  [3, 'Penerima Nobel Perdamaian termuda yang memperjuangkan pendidikan anak perempuan adalah...', ['Greta Thunberg', 'Malala Yousafzai', 'Wangari Maathai', 'Aung San Suu Kyi'], 1],
  [3, 'Konferensi dunia "Education for All" tahun 1990 diadakan di...', ['Jomtien, Thailand', 'Paris, Prancis', 'Jenewa, Swiss', 'Tokyo, Jepang'], 0],
  [3, 'Kurikulum yang diluncurkan pada 2022 dengan pembelajaran lebih fleksibel adalah...', ['Kurikulum 2013', 'Kurikulum Merdeka', 'KTSP', 'Rentjana Pelajaran 1947'], 1],

  // Tingkat 4: Literasi Digital, Informasi, & Teknologi Pendidikan
  [4, 'Berita palsu atau rekayasa yang disebarkan untuk menyesatkan pembaca disebut...', ['Ensiklopedia', 'Hoaks', 'Editorial', 'Jurnal'], 1],
  [4, 'Cara aman melindungi akun belajar daring adalah menggunakan...', ['Kata sandi yang kuat dan otentikasi dua faktor', 'Tanggal lahir saja', 'Satu sandi yang dibagikan ke teman', 'Nama panggilan tanpa angka'], 0],
  [4, 'Jejak digital adalah...', ['Bekas tinta di buku tulis', 'Rekam jejak data aktivitas seseorang di internet', 'Garis sinyal Wi-Fi di peta', 'Kabel jaringan bawah laut'], 1],
  [4, 'Etika berkomunikasi yang baik dan sopan di ruang internet dikenal dengan istilah...', ['Netiket', 'Algoritma', 'Protokol', 'Bandwidth'], 0],
  [4, 'Mengutip sumber saat menyalin tulisan orang lain penting untuk menghindari...', ['Plagiarisme', 'Kreativitas', 'Literasi', 'Kolaborasi'], 0],
  [4, 'Sumber informasi yang paling tepercaya untuk tugas ilmiah adalah...', ['Komentar anonim media sosial', 'Jurnal penelitian dan buku ajar resmi', 'Pesan berantai tanpa sumber', 'Judul clickbait'], 1],
  [4, 'Arti "Ing Ngarso Sung Tulodo" dari Ki Hajar Dewantara adalah...', ['Di depan memberi teladan', 'Di tengah membangun kemauan', 'Di belakang memberi dorongan', 'Di samping menjaga aturan'], 0],
  [4, 'Hari Guru Nasional di Indonesia diperingati setiap tanggal...', ['2 Mei', '25 November', '10 November', '17 Agustus'], 1],
  [4, 'Organisasi pendidikan yang didirikan Ki Hajar Dewantara pada tahun 1922 adalah...', ['Budi Utomo', 'Taman Siswa', 'Sarekat Islam', 'Perhimpunan Indonesia'], 1],
  [4, 'Kemampuan memahami, mengevaluasi, dan menggunakan angka dalam kehidupan sehari-hari disebut...', ['Numerasi', 'Orasi', 'Migrasi', 'Deklarasi'], 0],

  // Tingkat 5: Belajar Sepanjang Hayat, Kewargaan Global, & Wawasan Mendalam
  [5, 'Target 4.7 SDG 4 menekankan pendidikan untuk pembangunan berkelanjutan dan...', ['Kewargaan global serta budaya damai', 'Ekspansi industri berat', 'Persaingan senjata', 'Monopoli perdagangan'], 0],
  [5, 'Dalam konsep UNESCO, empat pilar pendidikan terdiri dari learning to know, to do, to live together, dan...', ['Learning to be', 'Learning to win', 'Learning to buy', 'Learning to hide'], 0],
  [5, 'Pendidikan nonformal contohnya adalah...', ['Kursus keterampilan dan Pusat Kegiatan Belajar Masyarakat', 'Hanya ujian akhir sekolah', 'Bermain tanpa aturan', 'Menghafal kamus'], 0],
  [5, 'Program merdeka belajar memberi penekanan pada pengembangan karakter sesuai...', ['Profil Pelajar Pancasila', 'Jadwal hafalan tunggal', 'Ujian lisan semata', 'Seragam sekolah'], 0],
  [5, 'Salah satu indikator penting kualitas pendidikan menurut SDG 4 adalah...', ['Rasio dan pelatihan guru yang memadai', 'Jumlah gedung bertingkat di kota', 'Harga buku pelajaran yang mahal', 'Banyaknya tugas menyalin'], 0],
  [5, 'Istilah "kesenjangan digital" (digital divide) merujuk pada...', ['Perbedaan akses teknologi dan internet antarwilayah atau kelompok', 'Layar ponsel yang retak', 'Kecepatan mengetik di papan ketik', 'Banyaknya aplikasi hiburan'], 0],
  [5, 'Jika menemukan perbedaan data di dua sumber berita, sikap pelajar kritis adalah...', ['Memverifikasi lewat sumber primer atau lembaga resmi', 'Memilih yang judulnya paling heboh', 'Langsung percaya yang paling pendek', 'Menyebarkan keduanya tanpa cek'], 0],
  [5, 'Pendidikan vokasi/kejuruan dalam SDG 4 bertujuan menyiapkan peserta didik dengan...', ['Keterampilan kerja yang relevan dan layak', 'Hanya teori tanpa praktik', 'Ketergantungan pada bantuan', 'Hafalan definisi semata'], 0],
  [5, 'Mengapa fasilitas sanitasi dan air bersih di sekolah termasuk sasaran SDG 4?', ['Agar lingkungan belajar aman, sehat, dan inklusif bagi semua siswa', 'Untuk hiasan halaman sekolah', 'Agar sekolah terlihat mewah saja', 'Tidak ada hubungannya dengan sekolah'], 0],
  [5, 'Makna utama "Cahaya Ilmu" dalam pembangunan manusia adalah...', ['Pengetahuan membebaskan dari ketidaktahuan dan membuka peluang masa depan', 'Lampu kelas harus menyala siang malam', 'Belajar hanya perlu saat ada ujian', 'Ilmu disimpan untuk diri sendiri'], 0],

  // Soal Benar / Salah Kilat (tingkat 2-5, kind: 'tf')
  [2, 'BENAR atau SALAH: SDG 4 bertujuan menjamin pendidikan yang inklusif dan setara bagi semua.', ['Benar', 'Salah'], 0, 'tf'],
  [2, 'BENAR atau SALAH: Pendidikan berkualitas hanya dibutuhkan oleh anak-anak di kota besar.', ['Benar', 'Salah'], 1, 'tf'],
  [2, 'BENAR atau SALAH: Ki Hajar Dewantara adalah pencetus semboyan "Tut Wuri Handayani".', ['Benar', 'Salah'], 0, 'tf'],
  [3, 'BENAR atau SALAH: Target SDGs PBB direncanakan tercapai pada tahun 2030.', ['Benar', 'Salah'], 0, 'tf'],
  [3, 'BENAR atau SALAH: Anak perempuan dan laki-laki memiliki hak belajar yang sama dalam SDG 4.', ['Benar', 'Salah'], 0, 'tf'],
  [3, 'BENAR atau SALAH: UNESCO hanya mengurus bidang olahraga internasional.', ['Benar', 'Salah'], 1, 'tf'],
  [4, 'BENAR atau SALAH: Mengutip sumber tulisan orang lain adalah bentuk menghargai karya ilmiah.', ['Benar', 'Salah'], 0, 'tf'],
  [4, 'BENAR atau SALAH: Berita berantai tanpa sumber resmi aman langsung dipercaya sebagai fakta.', ['Benar', 'Salah'], 1, 'tf'],
  [5, 'BENAR atau SALAH: Belajar sepanjang hayat berarti terus belajar bahkan setelah lulus sekolah.', ['Benar', 'Salah'], 0, 'tf'],
  [5, 'BENAR atau SALAH: Kesenjangan digital dapat menghambat pemerataan akses pendidikan modern.', ['Benar', 'Salah'], 0, 'tf'],
];

export const QUESTIONS = RAW.map(([lv, text, options, answer, kind = 'mc']) => ({ lv, text, options, answer, kind }));
