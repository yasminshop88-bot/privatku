/* ==========================================================================
   PrivatKu · Data contoh (BERSAMA)
   Dipakai mode demo peramban (dengan akun demo) dan fungsi isiDataContoh() di
   server (TANPA akun demo, hanya materi, paket, bank soal, tes).
   ========================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {};                                   // aman walau urutan berkas di editor GAS berbeda
CC.daftar = CC.daftar || function (nama, def) { def.nama = nama; CC.A[nama] = def; };
CC.STAF = CC.STAF || ['operator', 'admin'];
CC.SEMUA = CC.SEMUA || ['operator', 'admin', 'murid', 'orang_tua'];
CC.isiContoh = function (opsi) {
  opsi = opsi || {};
  var db = CC.env.db, now = CC.sekarang(), hari = CC.hariIni(), t0 = CC.nowMs();
  var ins = function (t, rows) { db.insert(t, rows); return rows; };
  var tgl = function (selisihHari, jam) { return CC.fmt(t0 + selisihHari * 864e5, 'yyyy-MM-dd') + (jam ? ' ' + jam : ''); };

  if (!db.all('Paket_Les').length) ins('Paket_Les', [
    { id: 'PKT-REG8', nama: 'Reguler 8x', jumlah_pertemuan_per_bulan: 8, harga_bulanan: 425000, aktif: 'ya', keterangan: '2x seminggu · 90 menit' },
    { id: 'PKT-INT12', nama: 'Intensif 12x', jumlah_pertemuan_per_bulan: 12, harga_bulanan: 600000, aktif: 'ya', keterangan: '3x seminggu · persiapan ujian' },
    { id: 'PKT-HMT4', nama: 'Hemat 4x', jumlah_pertemuan_per_bulan: 4, harga_bulanan: 225000, aktif: 'ya', keterangan: '1x seminggu' }
  ]);

  var B = [
    ['BAB-ALJ', 'Matematika Wajib', 'Bab 1: Persamaan Linear', 1, 'tidak', 'Sistem persamaan linear dua dan tiga variabel'],
    ['BAB-INT', 'Matematika Wajib', 'Bab 3: Integral', 3, 'ya', 'Integral tak tentu, substitusi, parsial, dan integral tentu'],
    ['BAB-TRG', 'Matematika Wajib', 'Bab 4: Trigonometri Dasar', 4, 'tidak', 'Perbandingan sudut istimewa dan identitas'],
    ['BAB-NWT', 'Fisika Dasar', 'Bab 2: Hukum Newton', 2, 'tidak', 'Gaya, massa, dan percepatan']
  ];
  ins('Mapel_Bab', B.map(function (b) { return { id: b[0], mapel: b[1], bab: b[2], urutan: b[3], kunci_urutan: b[4], deskripsi: b[5] }; }));
  var E = [
    ['EP-A1', 'BAB-ALJ', 'Ep 1: Mengenal Persamaan Linear', '11:05'], ['EP-A2', 'BAB-ALJ', 'Ep 2: Metode Substitusi', '13:40'], ['EP-A3', 'BAB-ALJ', 'Ep 3: Metode Eliminasi', '12:15'], ['EP-A4', 'BAB-ALJ', 'Ep 4: Soal Cerita SPLDV', '16:30'],
    ['EP-I1', 'BAB-INT', 'Ep 1: Konsep Anti-Turunan', '14:20'], ['EP-I2', 'BAB-INT', 'Ep 2: Rumus Dasar Integral Tak Tentu', '16:05'], ['EP-I3', 'BAB-INT', 'Ep 3: Sifat-Sifat Linearitas Integral', '12:40'],
    ['EP-I4', 'BAB-INT', 'Ep 4: Integral Substitusi & Teknik Dasar', '19:45'], ['EP-I5', 'BAB-INT', 'Ep 5: Integral Parsial', '21:10'], ['EP-I6', 'BAB-INT', 'Ep 6: Integral Tentu & Teorema Dasar', '18:30'],
    ['EP-T1', 'BAB-TRG', 'Ep 1: Perbandingan Trigonometri', '10:50'], ['EP-T2', 'BAB-TRG', 'Ep 2: Sudut Istimewa', '09:35'], ['EP-T3', 'BAB-TRG', 'Ep 3: Identitas Trigonometri', '15:10'],
    ['EP-N1', 'BAB-NWT', 'Ep 1: Hukum I Newton', '08:45'], ['EP-N2', 'BAB-NWT', 'Ep 2: Hukum II Newton', '12:20'], ['EP-N3', 'BAB-NWT', 'Ep 3: Hukum III & Gaya Gesek', '14:05']
  ];
  var urut = {};
  ins('Episode', E.map(function (e) { urut[e[1]] = (urut[e[1]] || 0) + 1; return { id: e[0], id_bab: e[1], judul: e[2], link_video: '', durasi: e[3], urutan: urut[e[1]], deskripsi: 'Tonton sampai selesai lalu kerjakan latihan di bawah.', dibuat_pada: tgl(-40 + urut[e[1]]) }; }));

  if (CC.env.berkasContoh) {
    var D = [
      ['DOK-1', 'EP-I2', 'Modul Integral Tak Tentu.pdf', 'Rangkuman', 'Integral Tak Tentu Fungsi Aljabar', ['Integral tak tentu adalah kebalikan (invers) dari turunan.', 'Rumus: integral x^n dx = x^(n+1)/(n+1) + C, n tidak sama dengan -1.', 'Contoh: integral (3x^2 + 4x - 5) dx = x^3 + 2x^2 - 5x + C.']],
      ['DOK-2', 'EP-T2', 'Rumus Cepat Trigonometri.pdf', 'Rumus Cepat', 'Sudut Istimewa', ['sin 30 = 1/2, sin 45 = 1/2 akar 2, sin 60 = 1/2 akar 3', 'cos 30 = 1/2 akar 3, cos 45 = 1/2 akar 2, cos 60 = 1/2', 'tan 45 = 1, tan 60 = akar 3']],
      ['DOK-3', 'EP-A4', 'Latihan Soal SPLDV.pdf', 'Soal Latihan', 'Latihan Soal Cerita SPLDV', ['1. Harga 2 buku dan 3 pensil Rp 14.000 ...', '2. Umur ayah 3 kali umur anak ...', '3. Keliling persegi panjang 40 cm ...']],
      ['DOK-4', 'EP-N2', 'Rangkuman Hukum Newton.pdf', 'Rangkuman', 'Hukum II Newton', ['F = m . a', 'Satuan gaya: Newton (kg m/s^2)', 'Arah percepatan searah dengan resultan gaya.']]
    ];
    ins('Dokumen', D.map(function (d, i) {
      var f = CC.env.berkasContoh(d[2], d[4], d[5]);
      return { id: d[0], id_episode: d[1], id_bab: (CC.peta('Episode')[d[1]] || {}).id_bab, nama_berkas: d[2], tag: d[3], id_drive: f.id, boleh_unduh: i === 2 ? 'tidak' : 'ya', ukuran: f.ukuran, mime: 'application/pdf', dibuat_pada: tgl(-12 + i * 3, '10:00:00') };
    }));
  }

  var S = [
    ['SOL-01', 'PG', 'Diketahui 2x + 3y = 12 dan x − y = 1. Berapakah nilai 4x + y?', ['10', '14', '16', '18'], 'B', 'Dari x − y = 1 maka x = y + 1. Substitusi: 2(y + 1) + 3y = 12 → 5y = 10 → y = 2, x = 3. Jadi 4(3) + 2 = 14.', 'Aljabar', 'BAB-ALJ'],
    ['SOL-02', 'PG', 'Himpunan penyelesaian x + y = 7 dan x − y = 3 adalah…', ['(5, 2)', '(4, 3)', '(2, 5)', '(3, 4)'], 'A', 'Jumlahkan kedua persamaan: 2x = 10 → x = 5, y = 2.', 'Aljabar', 'BAB-ALJ'],
    ['SOL-03', 'isian', 'Jika 3a − 6 = 9, nilai a adalah…', [], '5', '3a = 15 sehingga a = 5.', 'Aljabar', 'BAB-ALJ'],
    ['SOL-04', 'PG', 'Harga 2 buku dan 1 pensil Rp 9.000, harga 1 buku dan 2 pensil Rp 6.000. Harga 1 buku adalah…', ['Rp 2.000', 'Rp 3.000', 'Rp 4.000', 'Rp 5.000'], 'C', '2b + p = 9000 dan b + 2p = 6000. Kalikan persamaan pertama dengan 2: 4b + 2p = 18000. Kurangi: 3b = 12000 → b = 4000.', 'Aljabar', 'BAB-ALJ'],
    ['SOL-05', 'PG', 'Luas segitiga dengan alas 12 cm dan tinggi 8 cm adalah…', ['96 cm²', '48 cm²', '40 cm²', '20 cm²'], 'B', 'L = ½ × alas × tinggi = ½ × 12 × 8 = 48 cm².', 'Geometri', 'BAB-ALJ'],
    ['SOL-06', 'PG', 'Sisi miring segitiga siku-siku dengan sisi tegak 6 cm dan 8 cm adalah…', ['9 cm', '10 cm', '12 cm', '14 cm'], 'B', 'Teorema Pythagoras: √(6² + 8²) = √100 = 10 cm.', 'Geometri', 'BAB-ALJ'],
    ['SOL-07', 'isian', 'Keliling persegi dengan sisi 9 cm adalah … cm', [], '36', 'K = 4 × sisi = 36 cm.', 'Geometri', 'BAB-ALJ'],
    ['SOL-08', 'PG', 'Nilai sin 30° adalah…', ['½', '½√2', '½√3', '1'], 'A', 'Sudut istimewa: sin 30° = ½.', 'Trigonometri', 'BAB-TRG'],
    ['SOL-09', 'PG', 'Nilai cos 60° + sin 60° × tan 45° adalah…', ['½', '½(1 + √3)', '√3', '1'], 'B', 'cos 60° = ½, sin 60° = ½√3, tan 45° = 1 → ½ + ½√3 = ½(1 + √3).', 'Trigonometri', 'BAB-TRG'],
    ['SOL-10', 'PG', 'Identitas yang benar adalah…', ['sin²x + cos²x = 1', 'sin x + cos x = 1', 'tan x = cos x / sin x', 'sin²x − cos²x = 1'], 'A', 'Identitas Pythagoras trigonometri: sin²x + cos²x = 1.', 'Trigonometri', 'BAB-TRG'],
    ['SOL-11', 'PG', 'Rata-rata dari data 4, 6, 7, 8, 10 adalah…', ['6', '7', '7,5', '8'], 'B', '(4 + 6 + 7 + 8 + 10) / 5 = 35 / 5 = 7.', 'Statistika', 'BAB-ALJ'],
    ['SOL-12', 'isian', 'Median dari data 3, 9, 5, 7, 1 adalah…', [], '5', 'Urutkan: 1, 3, 5, 7, 9. Nilai tengahnya 5.', 'Statistika', 'BAB-ALJ'],
    ['SOL-13', 'PG', '∫ 6x² dx = …', ['3x³ + C', '2x³ + C', '12x + C', '6x³ + C'], 'B', '∫ xⁿ dx = xⁿ⁺¹/(n+1) + C → 6 · x³/3 = 2x³ + C.', 'Integral', 'BAB-INT'],
    ['SOL-14', 'PG', '∫ (4x + 3) dx = …', ['2x² + 3x + C', '4x² + 3x + C', '2x² + C', 'x² + 3x + C'], 'A', '∫ 4x dx = 2x², ∫ 3 dx = 3x → 2x² + 3x + C.', 'Integral', 'BAB-INT'],
    ['SOL-15', 'PG', '∫₀² 3x² dx = …', ['4', '6', '8', '12'], 'C', '[x³]₀² = 8 − 0 = 8.', 'Integral', 'BAB-INT'],
    ['SOL-16', 'esai', 'Selesaikan ∫ 2x(x² + 1)³ dx dengan metode substitusi. Tuliskan langkah-langkahnya (boleh foto tulisan tangan).', [], '', 'Misal u = x² + 1, du = 2x dx → ∫ u³ du = u⁴/4 + C = (x² + 1)⁴/4 + C.', 'Integral', 'BAB-INT']
  ];
  ins('Soal', S.map(function (s, i) { return { id: s[0], tipe: s[1], teks: s[2], pilihan: JSON.stringify(s[3]), kunci: s[4], pembahasan: s[5], tag_sub_bab: s[6], id_bab: s[7], mode: '', batas_waktu: '', bobot: 1, dibuat_pada: tgl(-60 + i) }; }));
  ins('Tes', [
    { id: 'TES-TRY', judul: 'Tryout Matematika — Aljabar & Geometri', daftar_id_soal: 'SOL-01,SOL-02,SOL-03,SOL-04,SOL-05,SOL-06,SOL-07,SOL-11,SOL-12', mode: 'latihan', durasi_menit: 0, id_bab: 'BAB-ALJ', status: 'terbit', sasaran: 'semua', dibuat_pada: tgl(-50) },
    { id: 'TES-TRG', judul: 'Kuis Trigonometri Dasar', daftar_id_soal: 'SOL-08,SOL-09,SOL-10', mode: 'latihan', durasi_menit: 0, id_bab: 'BAB-TRG', status: 'terbit', sasaran: 'semua', dibuat_pada: tgl(-30) },
    { id: 'TES-INT', judul: 'Ujian Bab Integral', daftar_id_soal: 'SOL-13,SOL-14,SOL-15,SOL-16', mode: 'ujian', durasi_menit: 20, id_bab: 'BAB-INT', status: 'terbit', sasaran: 'semua', dibuat_pada: tgl(-2) }
  ]);
  if (!opsi.akunDemo) return { contoh: 'materi' };

  /* ---------- akun demo (HANYA mode demo peramban) ---------- */
  var akun = function (id, nama, peran, hp, idl, pin, email) {
    var salt = CC.saltBaru(); return { id: id, nama: nama, peran: peran, no_hp: hp, id_login: idl, email: email || '', pin_hash: CC.env.hashPin(pin, salt), salt: salt, status: 'aktif', gagal_login: 0, kunci_sampai: '', login_terakhir: '', dibuat_pada: tgl(-90), diubah_pada: '' };
  };
  CC.env.setProp('GOOGLE_CLIENT_ID', '000000000000-demo.apps.googleusercontent.com');   // mode demo: tombol Google disimulasikan
  ins('Pengguna', [
    akun('USR-OP', 'Budi Santoso', 'operator', '081100000001', 'OP-01', '12345678', 'budi@contoh.id'),
    akun('USR-AD', 'Kak Rina', 'admin', '081100000002', 'AD-01', '123456', 'rina@contoh.id'),
    akun('USR-M1', 'Rizky Pratama', 'murid', '', 'PK-0001', '123456', 'rizky@contoh.id'),
    akun('USR-M2', 'Salsa Putri', 'murid', '', 'PK-0002', '123456'),
    akun('USR-M3', 'Andi Wijaya', 'murid', '085611223344', 'PK-0003', '123456'),
    akun('USR-O1', 'Dewi Lestari', 'orang_tua', '081855443322', 'OT-0001', '123456', 'dewi@contoh.id'),
    akun('USR-O2', 'Hendra Wijaya', 'orang_tua', '081277665544', 'OT-0002', '123456')
  ]);
  ins('Siswa', [
    { id: 'SIS-1', id_pengguna: 'USR-M1', nama: 'Rizky Pratama', kelas: 'XI IPA', sekolah: 'SMAN 3 Bandung', id_orang_tua: 'USR-O1', id_paket: 'PKT-REG8', status_aktif: 'aktif', tanggal_mulai: tgl(-120), catatan: '', dibuat_pada: tgl(-120) },
    { id: 'SIS-2', id_pengguna: 'USR-M2', nama: 'Salsa Putri', kelas: 'IX SMP', sekolah: 'SMPN 5 Bandung', id_orang_tua: 'USR-O1', id_paket: 'PKT-HMT4', status_aktif: 'aktif', tanggal_mulai: tgl(-80), catatan: 'Adik Rizky', dibuat_pada: tgl(-80) },
    { id: 'SIS-3', id_pengguna: 'USR-M3', nama: 'Andi Wijaya', kelas: 'XII IPA', sekolah: 'SMA Taruna', id_orang_tua: 'USR-O2', id_paket: 'PKT-INT12', status_aktif: 'aktif', tanggal_mulai: tgl(-60), catatan: '', dibuat_pada: tgl(-60) }
  ]);
  ins('Potongan', [{ id: 'POT-1', id_siswa: 'SIS-2', tipe: 'persen', nilai: 10, mulai: '', sampai: '', alasan: 'Diskon saudara kandung', aktif: 'ya', dibuat_oleh: 'Kak Rina', dibuat_pada: tgl(-80) }]);

  var prog = ['EP-A1', 'EP-A2', 'EP-A3', 'EP-A4', 'EP-I1', 'EP-I2', 'EP-I3', 'EP-T1', 'EP-T2'];
  ins('Progres_Episode', prog.map(function (e, i) { return { id: 'SIS-1|' + e, id_siswa: 'SIS-1', id_episode: e, status: 'selesai', waktu_selesai: tgl(-30 + i * 3, '19:30:00') }; })
    .concat(['EP-A1', 'EP-A2', 'EP-N1'].map(function (e, i) { return { id: 'SIS-3|' + e, id_siswa: 'SIS-3', id_episode: e, status: 'selesai', waktu_selesai: tgl(-20 + i * 4, '20:00:00') }; })));
  ins('Catatan_Video', [
    { id: 'CTV-1', id_siswa: 'SIS-1', id_episode: 'EP-I2', waktu_video: 272, catatan: 'Pilih u = g(x) yang turunannya ada di dalam integral agar substitusi lebih sederhana.', dibuat_pada: tgl(-8) },
    { id: 'CTV-2', id_siswa: 'SIS-1', id_episode: 'EP-I2', waktu_video: 675, catatan: 'Jangan lupa + C pada integral tak tentu.', dibuat_pada: tgl(-8) }
  ]);

  // riwayat nilai: jawaban benar dipilih agar tren naik
  var SM = CC.peta('Soal'), riwayat = [
    ['SIS-1', 'TES-TRY', -56, [0, 1, 4, 10]], ['SIS-1', 'TES-TRG', -42, [0]], ['SIS-1', 'TES-TRY', -35, [0, 1, 2, 4, 5, 10]],
    ['SIS-1', 'TES-TRG', -21, [0, 2]], ['SIS-1', 'TES-TRY', -14, [0, 1, 2, 3, 4, 5, 6, 10]], ['SIS-1', 'TES-TRG', -6, [0, 1]],
    ['SIS-3', 'TES-TRY', -20, [0, 1, 2, 3, 4, 5, 6, 7, 8]], ['SIS-3', 'TES-TRG', -5, [2]], ['SIS-2', 'TES-TRY', -10, [1, 4, 5]]
  ];
  ins('Hasil_Tes', riwayat.map(function (r, i) {
    var t = CC.peta('Tes')[r[1]], soal = CC.daftarId(t.daftar_id_soal).map(function (id) { return SM[id]; }), j = {};
    soal.forEach(function (s, k) { var benar = r[3].indexOf(k) >= 0; j[s.id] = s.tipe === 'PG' ? (benar ? s.kunci : (s.kunci === 'A' ? 'B' : 'A')) : (benar ? String(s.kunci).split('|')[0] : '0'); });
    var n = CC.nilaiTes(soal, j, {}), w = tgl(r[2], '16:20:00');
    return { id: 'HSL-D' + i, id_siswa: r[0], id_tes: r[1], skor: n.skor, skor_per_tag: JSON.stringify(n.per_tag), jawaban: JSON.stringify(j), jawaban_foto_id: '{}', nilai_manual: '', status: 'dinilai', mulai: tgl(r[2], '16:00:00'), waktu: w, durasi_detik: 1200 };
  }));

  // jadwal bulan ini: Selasa & Kamis 16:00 (Rizky), Sabtu 10:00 (Salsa), Senin/Rabu/Jumat 19:00 (Andi)
  var bulan = CC.periodeIni(), jdw = [], awal = CC.parse(bulan + '-01'), jml = 0;
  for (var d = 0; d < 31; d++) {
    var ms = awal + d * 864e5, tg = CC.fmt(ms, 'yyyy-MM-dd'); if (tg.slice(0, 7) !== bulan) break;
    var hw = new Date(ms + CC.WIB).getUTCDay(), lalu = tg < hari;
    var push = function (sis, jam, mapel) { jml++; jdw.push({ id: 'JDW-D' + jml, id_siswa: sis, waktu: tg + ' ' + jam, durasi_menit: 90, mapel: mapel, status: lalu ? 'selesai' : 'terjadwal', catatan: '', usul_waktu: '', alasan_reschedule: '', diajukan_oleh: '', status_reschedule: '', dibuat_pada: tgl(-40) }); };
    if (hw === 2) push('SIS-1', '16:00', 'Matematika Wajib');
    if (hw === 4) push('SIS-1', '16:00', jml % 2 ? 'Fisika Dasar' : 'Matematika Wajib');
    if (hw === 6) push('SIS-2', '10:00', 'Matematika');
    if (hw === 1 || hw === 3 || hw === 5) push('SIS-3', '19:00', 'Matematika Wajib');
  }
  var adaHariIni = jdw.some(function (j) { return j.waktu.slice(0, 10) === hari && j.id_siswa === 'SIS-1'; });
  if (!adaHariIni) jdw.push({ id: 'JDW-HARI', id_siswa: 'SIS-1', waktu: hari + ' 16:00', durasi_menit: 90, mapel: 'Matematika Wajib', status: 'terjadwal', catatan: 'Lanjut integral substitusi', usul_waktu: '', alasan_reschedule: '', diajukan_oleh: '', status_reschedule: '', dibuat_pada: tgl(-3) });
  var depan = jdw.filter(function (j) { return j.status === 'terjadwal' && j.id_siswa === 'SIS-3'; })[1];
  if (depan) { depan.usul_waktu = CC.fmt(CC.parse(depan.waktu) + 864e5, 'yyyy-MM-dd') + ' 19:00'; depan.alasan_reschedule = 'Ada kegiatan sekolah'; depan.diajukan_oleh = 'Hendra Wijaya'; depan.status_reschedule = 'diajukan'; }
  ins('Jadwal', jdw);
  var selesai = jdw.filter(function (j) { return j.status === 'selesai' && j.id_siswa === 'SIS-1'; }).slice(-3);
  var rapor = [[5, 'Aljabar Linear', 'Mampu menyelesaikan sistem persamaan tiga variabel dengan cepat dan teliti. Mulai berlatih soal cerita aplikatif.'], [4, 'Geometri Bidang', 'Konsep kesebangunan segitiga sudah baik. Perlu lebih teliti saat mengonversi satuan luas.'], [3, 'Trigonometri Dasar', 'Masih tertukar antara sinus dan kosinus sudut istimewa. Sudah diberi lembar hafalan untuk latihan di rumah.']];
  ins('Catatan_Sesi', selesai.map(function (j, i) { var r = rapor[selesai.length - 1 - i] || rapor[0]; return { id: 'RAP-D' + i, id_siswa: 'SIS-1', id_jadwal: j.id, tanggal: j.waktu.slice(0, 10), topik: r[1], catatan_guru: r[2], bintang_pemahaman: r[0], dibuat_oleh: 'Kak Rina', dibuat_pada: j.waktu + ':00' }; }));

  // tagihan: 3 bulan terakhir
  var p0 = CC.periodeIni(), p1 = CC.tambahBulan(p0, -1), p2 = CC.tambahBulan(p0, -2), tgh = [], byr = [], kw = 0;
  var buatTg = function (id, sis, pr, asal, pot, status, extra) {
    var r = { id: id, id_siswa: sis, periode: pr, nama_tagihan: 'Les privat ' + CC.labelPeriode(pr), nominal_asal: asal, potongan: pot, nominal: asal - pot, alasan_potongan: pot ? 'Diskon saudara kandung' : '', status: status, jatuh_tempo: CC.jatuhTempo(pr), no_kwitansi: '', id_pembayaran: '', terbit_pada: pr + '-01 06:00:00', lunas_pada: '', alasan_batal: '', kelebihan: 0, diterbitkan_oleh: 'Sistem (otomatis)' };
    tgh.push(Object.assign(r, extra || {})); return r;
  };
  var lunasi = function (tagihanList, tglBayar) {
    kw++; var th = tglBayar.slice(0, 4), no = 'KW-' + th + '-' + CC.pad(CC.env.seq('KWITANSI_' + th), 6), id = 'PBY-D' + kw;
    tagihanList.forEach(function (t) { t.status = CC.ST.LUNAS; t.lunas_pada = tglBayar + ' 09:15:00'; t.no_kwitansi = no; t.id_pembayaran = id; });
    byr.push({ id: id, id_tagihan: tagihanList.map(function (t) { return t.id; }).join(','), id_siswa: tagihanList[0].id_siswa, tanggal_bayar: tglBayar, nominal: tagihanList.reduce(function (a, t) { return a + t.nominal; }, 0), id_bukti_drive: 'demo:bukti', status: 'disetujui', catatan: '', diverifikasi_oleh: 'Kak Rina', waktu_verifikasi: tglBayar + ' 09:15:00', no_kwitansi: no, id_kwitansi_drive: '', dikirim_oleh: 'Dewi Lestari', dibuat_pada: tglBayar + ' 07:40:00' });
  };
  lunasi([buatTg('TGH-D1', 'SIS-1', p2, 425000, 0, CC.ST.BELUM)], p2 + '-08');
  lunasi([buatTg('TGH-D2', 'SIS-1', p1, 425000, 0, CC.ST.BELUM)], p1 + '-09');
  buatTg('TGH-D3', 'SIS-1', p0, 425000, 0, CC.ST.BELUM);
  lunasi([buatTg('TGH-D4', 'SIS-2', p2, 225000, 22500, CC.ST.BELUM), buatTg('TGH-D5', 'SIS-2', p1, 225000, 22500, CC.ST.BELUM)], p1 + '-02');
  var s2 = buatTg('TGH-D6', 'SIS-2', p0, 225000, 22500, CC.ST.TUNGGU, { id_pembayaran: 'PBY-DW' });
  byr.push({ id: 'PBY-DW', id_tagihan: s2.id, id_siswa: 'SIS-2', tanggal_bayar: tgl(-1), nominal: 202500, id_bukti_drive: 'demo:bukti', status: 'menunggu', catatan: 'Transfer dari rekening ibu', diverifikasi_oleh: '', waktu_verifikasi: '', no_kwitansi: '', id_kwitansi_drive: '', dikirim_oleh: 'Dewi Lestari', dibuat_pada: tgl(-1, '20:10:00') });
  lunasi([buatTg('TGH-D7', 'SIS-3', p1, 600000, 0, CC.ST.BELUM)], p1 + '-12');
  buatTg('TGH-D8', 'SIS-3', p0, 600000, 0, CC.ST.BELUM);
  ins('Tagihan', tgh); ins('Pembayaran', byr);
  ins('Audit_Log', [{ id: 'AUD-D1', waktu: now, id_pengguna: 'USR-OP', nama: 'Budi Santoso', peran: 'operator', aksi: 'setup', target: 'demo', detail: '{"catatan":"Data contoh dibuat"}', alasan: 'Mode demo' }]);
  return { contoh: 'lengkap' };
};
