/* ==========================================================================
   PrivatKu · Skema tabel, pengaturan bawaan, akses siswa, antrean notifikasi (BERSAMA)
   ========================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {};                                   // aman walau urutan berkas di editor GAS berbeda
CC.daftar = CC.daftar || function (nama, def) { def.nama = nama; CC.A[nama] = def; };
CC.STAF = CC.STAF || ['operator', 'admin'];
CC.SEMUA = CC.SEMUA || ['operator', 'admin', 'murid', 'orang_tua'];

// Kolom pertama = kunci utama. Kolom baru selalu ditambah di AKHIR (migrasi aman, lihat Setup.gs).
CC.SKEMA = {
  Pengguna: ['id', 'nama', 'peran', 'no_hp', 'id_login', 'email', 'pin_hash', 'salt', 'status', 'gagal_login', 'kunci_sampai', 'login_terakhir', 'dibuat_pada', 'diubah_pada'],
  Siswa: ['id', 'id_pengguna', 'nama', 'kelas', 'sekolah', 'id_orang_tua', 'id_paket', 'status_aktif', 'tanggal_mulai', 'catatan', 'dibuat_pada'],
  Paket_Les: ['id', 'nama', 'jumlah_pertemuan_per_bulan', 'harga_bulanan', 'aktif', 'keterangan'],
  Mapel_Bab: ['id', 'mapel', 'bab', 'urutan', 'kunci_urutan', 'deskripsi'],
  Episode: ['id', 'id_bab', 'judul', 'link_video', 'durasi', 'urutan', 'deskripsi', 'dibuat_pada'],
  Dokumen: ['id', 'id_episode', 'id_bab', 'nama_berkas', 'tag', 'id_drive', 'boleh_unduh', 'ukuran', 'mime', 'dibuat_pada'],
  Progres_Episode: ['id', 'id_siswa', 'id_episode', 'status', 'waktu_selesai'],
  Catatan_Video: ['id', 'id_siswa', 'id_episode', 'waktu_video', 'catatan', 'dibuat_pada'],
  Soal: ['id', 'tipe', 'teks', 'pilihan', 'kunci', 'pembahasan', 'tag_sub_bab', 'id_bab', 'mode', 'batas_waktu', 'bobot', 'dibuat_pada'],
  Tes: ['id', 'judul', 'daftar_id_soal', 'mode', 'durasi_menit', 'id_bab', 'status', 'sasaran', 'dibuat_pada'],
  Hasil_Tes: ['id', 'id_siswa', 'id_tes', 'skor', 'skor_per_tag', 'jawaban', 'jawaban_foto_id', 'nilai_manual', 'status', 'mulai', 'waktu', 'durasi_detik'],
  Jadwal: ['id', 'id_siswa', 'waktu', 'durasi_menit', 'mapel', 'status', 'catatan', 'usul_waktu', 'alasan_reschedule', 'diajukan_oleh', 'status_reschedule', 'dibuat_pada'],
  Catatan_Sesi: ['id', 'id_siswa', 'id_jadwal', 'tanggal', 'topik', 'catatan_guru', 'bintang_pemahaman', 'dibuat_oleh', 'dibuat_pada'],
  Tagihan: ['id', 'id_siswa', 'periode', 'nama_tagihan', 'nominal_asal', 'potongan', 'nominal', 'alasan_potongan', 'status', 'jatuh_tempo', 'no_kwitansi', 'id_pembayaran', 'terbit_pada', 'lunas_pada', 'alasan_batal', 'kelebihan', 'diterbitkan_oleh'],
  Pembayaran: ['id', 'id_tagihan', 'id_siswa', 'tanggal_bayar', 'nominal', 'id_bukti_drive', 'status', 'catatan', 'diverifikasi_oleh', 'waktu_verifikasi', 'no_kwitansi', 'id_kwitansi_drive', 'dikirim_oleh', 'dibuat_pada'],
  Potongan: ['id', 'id_siswa', 'tipe', 'nilai', 'mulai', 'sampai', 'alasan', 'aktif', 'dibuat_oleh', 'dibuat_pada'],
  Notifikasi_Log: ['id', 'tanggal', 'id_siswa', 'kanal', 'tujuan', 'jenis_pesan', 'kunci', 'subjek', 'pesan', 'lampiran', 'status_kirim', 'percobaan', 'respon', 'dibuat_pada', 'dikirim_pada'],
  Pengaturan: ['kunci', 'nilai', 'keterangan'],
  Audit_Log: ['id', 'waktu', 'id_pengguna', 'nama', 'peran', 'aksi', 'target', 'detail', 'alasan']
};

/* ---------- Pengaturan (Kelas C: aman di Sheets). Rahasia (token Fonnte, kunci HMAC) di Script Properties ---------- */
CC.DEFAULT_SET = {
  NAMA_BIMBEL: ['PrivatKu', 'Nama bimbel di aplikasi, kwitansi, dan pesan'],
  ALAMAT: ['', 'Alamat singkat untuk kwitansi'],
  NO_WA_ADMIN: ['', 'Nomor WA admin yang ditampilkan ke murid/orang tua'],
  REKENING: ['BCA 1234567890 a.n. PrivatKu', 'Rekening tujuan transfer (boleh beberapa baris)'],
  LOGO_URL: ['', 'Alamat gambar logo (kosongkan untuk logo huruf)'],
  APP_URL: ['', 'Alamat situs frontend, mis. https://nama.github.io/privatku (untuk QR kwitansi & tautan WA)'],
  JATUH_TEMPO_HARI: ['10', 'Tanggal jatuh tempo tagihan bulanan (1–28)'],
  AMBANG_LEMAH: ['60', 'Ambang persen bab dianggap lemah (merah)'],
  KUNCI_EPISODE: ['tidak', 'Kunci episode berurutan secara global (ya/tidak). Bisa juga per bab.'],
  NOTIF_WA_AKTIF: ['off', 'Saklar utama WhatsApp (on/off). Butuh token Fonnte.'],
  NOTIF_EMAIL_AKTIF: ['on', 'Saklar utama email (on/off)'],
  WA_TAGIHAN_H0: ['on', 'Kirim pengingat WA di hari jatuh tempo'],
  WA_JADWAL: ['off', 'Kirim pengingat WA di hari sesi les'],
  WA_HASIL_TES: ['off', 'Kirim hasil tes ke WA orang tua'],
  WA_BAYAR: ['on', 'Kirim WA saat pembayaran disetujui/ditolak'],
  EMAIL_KWITANSI: ['on', 'Kirim kwitansi PDF lewat email setelah verifikasi'],
  TPL_TAGIHAN_H0: ['Halo {nama}, tagihan les *{periode}* sebesar *{nominal}* jatuh tempo hari ini ({jatuh_tempo}).\nTransfer ke: {rekening}\nUnggah bukti di: {link}\n— {bimbel}', 'Template WA pengingat H-0'],
  TPL_TAGIHAN_MANUAL: ['Halo {nama}, mengingatkan tagihan les *{periode}* sebesar *{nominal}* (jatuh tempo {jatuh_tempo}).\nTransfer ke: {rekening}\n— {bimbel}', 'Template WA pengingat manual'],
  TPL_JADWAL: ['Halo {nama}, pengingat sesi les *{mapel}* hari ini pukul {jam} WIB.\n— {bimbel}', 'Template WA pengingat sesi'],
  TPL_HASIL_TES: ['Halo {nama}, hasil tes *{judul}*: nilai *{skor}*.\nLihat detail: {link}\n— {bimbel}', 'Template WA hasil tes'],
  TPL_BAYAR_OK: ['Terima kasih {nama}, pembayaran *{periode}* sebesar *{nominal}* sudah kami terima. No. kwitansi {no}.\n— {bimbel}', 'Template WA pembayaran disetujui'],
  TPL_BAYAR_TOLAK: ['Halo {nama}, bukti transfer untuk *{periode}* belum dapat kami terima: {catatan}\nSilakan unggah ulang di {link}\n— {bimbel}', 'Template WA pembayaran ditolak']
};
CC.SET_PUBLIK = ['NAMA_BIMBEL', 'ALAMAT', 'NO_WA_ADMIN', 'REKENING', 'LOGO_URL', 'APP_URL', 'JATUH_TEMPO_HARI', 'AMBANG_LEMAH'];
CC.set = function (k) {
  var m = CC.memo('pengaturan', 'Pengaturan', function (rows) { var o = {}; rows.forEach(function (r) { o[r.kunci] = r.nilai; }); return o; });
  var v = m[k];
  if (v !== undefined && v !== null && String(v) !== '') return String(v);
  return CC.DEFAULT_SET[k] ? CC.DEFAULT_SET[k][0] : '';
};
CC.setPublik = function () { var o = {}; CC.SET_PUBLIK.forEach(function (k) { o[k] = CC.set(k); }); return o; };
CC.isiTemplate = function (tpl, v) { return String(tpl || '').replace(/\{(\w+)\}/g, function (m, k) { return v[k] != null ? String(v[k]) : m; }); };

/* ---------- akses data siswa (RBAC baris) ---------- */
CC.siswaUntuk = function (u) {
  var semua = CC.env.db.all('Siswa');
  if (CC.STAF.indexOf(u.peran) >= 0) return semua;
  if (u.peran === 'murid') return semua.filter(function (s) { return s.id_pengguna === u.id; });
  if (u.peran === 'orang_tua') return semua.filter(function (s) { return CC.daftarId(s.id_orang_tua).indexOf(u.id) >= 0; });
  return [];
};
// Kembalikan siswa yang boleh diakses. wajibAda=false → staf boleh tanpa id_siswa (null).
CC.siswaDiizinkan = function (ctx, idSiswa, wajibAda) {
  var u = ctx.u, boleh = CC.siswaUntuk(u);
  if (!idSiswa) {
    if (CC.STAF.indexOf(u.peran) >= 0 && !wajibAda) return null;
    if (u.peran !== 'admin' && u.peran !== 'operator' && boleh.length) return boleh[0];
    throw CC.galat('VALIDATION', 'Pilih siswa terlebih dahulu.');
  }
  for (var i = 0; i < boleh.length; i++) if (boleh[i].id === idSiswa) return boleh[i];
  throw CC.galat('FORBIDDEN', 'Anda tidak punya akses ke data siswa ini.');
};
CC.namaSiswa = function (id) { var s = CC.peta('Siswa')[id]; return s ? s.nama : '(siswa dihapus)'; };
// Kontak WA/email: orang tua dulu, lalu murid
CC.kontakSiswa = function (s) {
  var P = CC.peta('Pengguna'), out = [];
  CC.daftarId(s.id_orang_tua).forEach(function (id) { var p = P[id]; if (p && p.status === 'aktif') out.push({ nama: p.nama, hp: p.no_hp, email: p.email, peran: 'orang_tua' }); });
  var m = P[s.id_pengguna]; if (m && m.status === 'aktif') out.push({ nama: m.nama, hp: m.no_hp, email: m.email, peran: 'murid' });
  return out;
};

/* ---------- antrean notifikasi (Notifikasi_Log) — tidak ada pengiriman di jalur respons ---------- */
CC.kunciNotifAda = function (kunci) {
  var m = CC.memo('kunciNotif', 'Notifikasi_Log', function (rows) { var o = {}; rows.forEach(function (r) { if (r.kunci && r.status_kirim !== 'batal') o[r.kunci] = 1; }); return o; });
  return !!m[kunci];
};
CC.antreNotif = function (o) {
  if (o.kunci && CC.kunciNotifAda(o.kunci)) return false;
  CC.env.db.insert('Notifikasi_Log', [{
    id: CC.idBaru('NTF'), tanggal: CC.hariIni(), id_siswa: o.id_siswa || '', kanal: o.kanal, tujuan: o.tujuan || '',
    jenis_pesan: o.jenis, kunci: o.kunci || '', subjek: CC.teks(o.subjek, 200), pesan: CC.teks(o.pesan, 4000), lampiran: o.lampiran || '',
    status_kirim: 'antri', percobaan: 0, respon: '', dibuat_pada: CC.sekarang(), dikirim_pada: ''
  }]);
  CC.env.antre();
  return true;
};
// Kirim WA kejadian ke kontak siswa (orang tua; murid bila tak ada orang tua). Hormati saklar.
CC.waKejadian = function (saklar, tplKey, siswa, vars, kunci) {
  if (CC.set('NOTIF_WA_AKTIF') !== 'on' || CC.set(saklar) !== 'on') return 0;
  var kontak = CC.kontakSiswa(siswa).filter(function (k) { return CC.hpValid(k.hp); });
  var ortu = kontak.filter(function (k) { return k.peran === 'orang_tua'; });
  var tujuan = ortu.length ? ortu : kontak.slice(0, 1), n = 0;
  tujuan.forEach(function (k, i) {
    var v = Object.assign({ nama: k.nama, bimbel: CC.set('NAMA_BIMBEL'), rekening: CC.set('REKENING'), link: CC.set('APP_URL') }, vars || {});
    if (CC.antreNotif({ kanal: 'WA', tujuan: CC.hp08(k.hp), id_siswa: siswa.id, jenis: tplKey.replace('TPL_', ''), kunci: kunci ? kunci + '|' + i : '', pesan: CC.isiTemplate(CC.set(tplKey), v) })) n++;
  });
  return n;
};
