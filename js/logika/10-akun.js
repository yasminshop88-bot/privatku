/* ==========================================================================
   PrivatKu · Login, boot, akun, siswa, paket (BERSAMA)
   ========================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {};                                   // aman walau urutan berkas di editor GAS berbeda
CC.daftar = CC.daftar || function (nama, def) { def.nama = nama; CC.A[nama] = def; };
CC.STAF = CC.STAF || ['operator', 'admin'];
CC.SEMUA = CC.SEMUA || ['operator', 'admin', 'murid', 'orang_tua'];

CC.publikPengguna = function (u) {
  return { id: u.id, nama: u.nama, peran: u.peran, no_hp: u.no_hp, id_login: u.id_login, email: u.email, status: u.status, login_terakhir: u.login_terakhir, dibuat_pada: u.dibuat_pada };
};
CC.MENU = [
  { id: 'beranda', label: 'Beranda', ikon: 'home' },
  { id: 'kelas', label: 'Kelas', ikon: 'book' },
  { id: 'jadwal', label: 'Jadwal', ikon: 'calendar' },
  { id: 'tagihan', label: 'Tagihan', ikon: 'receipt' },
  { id: 'pengaturan', label: 'Pengaturan', ikon: 'settings' }
];

/* ---------- login: Nomor HP / ID + PIN (PRD 3.3) ---------- */
CC.daftar('auth.login', {
  publik: true, tulis: true,
  fn: function (ctx, p) {
    var login = CC.teks(p.login, 40), pin = CC.teks(p.pin, 12), db = CC.env.db;
    CC.wajib(login && pin, 'Isi nomor HP/ID dan PIN.');
    var idl = login.toLowerCase(), hp = /^[\d+\s-]+$/.test(login) ? CC.hp08(login) : '';
    var u = db.all('Pengguna').filter(function (r) {
      return String(r.id_login).toLowerCase() === idl || (hp && r.no_hp && CC.hp08(r.no_hp) === hp);
    })[0];
    var SALAH = 'Nomor/ID atau PIN salah.', now = CC.nowMs();
    if (!u) return CC.gagalSimpan('AUTH_FAILED', SALAH);
    if (CC.num(u.kunci_sampai) > now) return CC.gagalSimpan('LOCKED', 'Terlalu banyak percobaan salah. Coba lagi dalam ' + Math.ceil((CC.num(u.kunci_sampai) - now) / 60000) + ' menit.');
    if (!CC.samaAman(CC.env.hashPin(pin, u.salt), u.pin_hash)) {
      var g = CC.num(u.gagal_login) + 1;
      db.update('Pengguna', u.id, g >= 5 ? { gagal_login: 0, kunci_sampai: now + 15 * 60000 } : { gagal_login: g });
      return CC.gagalSimpan('AUTH_FAILED', g >= 5 ? 'PIN salah 5 kali. Akun dikunci 15 menit.' : SALAH);
    }
    if (u.status !== 'aktif') return CC.gagalSimpan('AUTH_FAILED', 'Akun tidak aktif. Hubungi admin bimbel.');
    db.update('Pengguna', u.id, { gagal_login: 0, kunci_sampai: '', login_terakhir: CC.sekarang() });
    if (u.peran === 'operator' || u.peran === 'admin') CC.audit({ u: u }, 'login', u.id, null, '');
    return { token: CC.buatToken(u), me: CC.publikPengguna(u) };
  }
});

/* ---------- Masuk dengan Google ----------
   Frontend (Google Identity Services) mengirim ID token. Server memeriksanya ke Google
   (di luar lock), lalu mencocokkan email dengan kolom email akun. PIN tetap berlaku. */
CC.POLA_CLIENT_ID = /^\d{6,}-[a-z0-9]+\.apps\.googleusercontent\.com$/;
CC.normEmail = function (v) { return String(v || '').trim().toLowerCase(); };
CC.daftar('auth.google', {
  publik: true, tulis: true,
  pra: function (ctx, p) {                                                  // panggilan ke Google: di luar lock
    var cid = CC.env.prop('GOOGLE_CLIENT_ID');
    if (!cid) throw CC.galat('VALIDATION', 'Masuk dengan Google belum diaktifkan. Gunakan nomor HP/ID dan PIN.');
    var t = CC.teks(p.credential, 4096);
    CC.wajib(t.split('.').length === 3, 'Token Google tidak valid. Coba lagi.');
    var c = CC.env.verifikasiGoogle(t);                                     // klaim token, atau null bila Google menolak
    if (!c) throw CC.galat('AUTH_FAILED', 'Login Google gagal diverifikasi. Coba lagi.');
    if (c.aud !== cid) throw CC.galat('AUTH_FAILED', 'Token Google ini bukan untuk aplikasi PrivatKu.');
    if (['accounts.google.com', 'https://accounts.google.com'].indexOf(c.iss) < 0) throw CC.galat('AUTH_FAILED', 'Penerbit token tidak dikenal.');
    if (!(c.email_verified === true || c.email_verified === 'true')) throw CC.galat('AUTH_FAILED', 'Email akun Google ini belum terverifikasi.');
    if (CC.num(c.exp) * 1000 < CC.nowMs()) throw CC.galat('AUTH_FAILED', 'Login Google kedaluwarsa. Coba lagi.');
    var email = CC.normEmail(c.email);
    CC.wajib(CC.emailValid(email), 'Akun Google tidak memberikan email.');
    return { email: email };
  },
  fn: function (ctx, p) {
    var email = p._pra.email, db = CC.env.db;
    var cocok = db.all('Pengguna').filter(function (r) { return CC.normEmail(r.email) === email; });
    var aktif = cocok.filter(function (r) { return r.status === 'aktif'; });
    if (!cocok.length) throw CC.galat('AUTH_FAILED', 'Email ' + email + ' belum terdaftar di akun mana pun. Minta admin bimbel menambahkan email ini ke akun Anda, atau masuk dengan nomor HP/ID dan PIN.');
    if (!aktif.length) throw CC.galat('AUTH_FAILED', 'Akun tidak aktif. Hubungi admin bimbel.');
    if (aktif.length > 1) throw CC.galat('AUTH_FAILED', 'Email ini terpasang di lebih dari satu akun. Minta admin memperbaikinya, atau masuk dengan nomor HP/ID dan PIN.');
    var u = aktif[0];
    db.update('Pengguna', u.id, { login_terakhir: CC.sekarang() });
    if (u.peran === 'operator' || u.peran === 'admin') CC.audit({ u: u }, 'login.google', u.id, null, '');
    return { token: CC.buatToken(u), me: CC.publikPengguna(u) };
  }
});

// Info publik untuk layar masuk (nama, logo, WA admin, Client ID Google) — tanpa data pribadi
CC.daftar('publik.info', {
  publik: true,
  fn: function () { return { NAMA_BIMBEL: CC.set('NAMA_BIMBEL'), LOGO_URL: CC.set('LOGO_URL'), NO_WA_ADMIN: CC.set('NO_WA_ADMIN'), GOOGLE_CLIENT_ID: CC.env.prop('GOOGLE_CLIENT_ID') || '', versi: CC.VERSI }; }
});

/* ---------- boot: semua yang dibutuhkan kerangka dalam 1 panggilan ---------- */
CC.daftar('auth.boot', {
  roles: CC.SEMUA,
  fn: function (ctx) {
    var u = CC.peta('Pengguna')[ctx.u.id];
    if (!u || u.status !== 'aktif') throw CC.galat('AUTH_REQUIRED', 'Akun tidak aktif.');
    var siswa = CC.siswaUntuk(u), staf = CC.STAF.indexOf(u.peran) >= 0, badge = {};
    if (staf) {
      badge.verifikasi = CC.env.db.all('Pembayaran').filter(function (b) { return b.status === 'menunggu'; }).length;
      badge.reschedule = CC.env.db.all('Jadwal').filter(function (j) { return j.status_reschedule === 'diajukan'; }).length;
      badge.nilai = CC.env.db.all('Hasil_Tes').filter(function (h) { return h.status === 'menunggu_nilai'; }).length;
      badge.tagihan = badge.verifikasi;
    } else {
      var ids = siswa.map(function (s) { return s.id; });
      badge.tagihan = CC.env.db.all('Tagihan').filter(function (t) { return ids.indexOf(t.id_siswa) >= 0 && ['Belum Bayar', 'Terlambat'].indexOf(CC.statusTagihan(t)) >= 0; }).length;
    }
    var P = CC.peta('Paket_Les');
    return {
      me: CC.publikPengguna(u), menu: CC.MENU, set: CC.setPublik(), badge: badge, versi: CC.VERSI,
      anak: staf ? [] : siswa.filter(function (s) { return s.status_aktif !== 'nonaktif'; }).map(function (s) {
        var pk = P[s.id_paket] || {}; return { id: s.id, nama: s.nama, kelas: s.kelas, paket: pk.nama || '', kuota: CC.num(pk.jumlah_pertemuan_per_bulan) };
      })
    };
  }
});

CC.daftar('auth.gantiPin', {
  roles: CC.SEMUA, tulis: true,
  fn: function (ctx, p) {
    var u = CC.peta('Pengguna')[ctx.u.id], n = CC.panjangPin(u.peran);
    CC.wajib(CC.samaAman(CC.env.hashPin(String(p.lama || ''), u.salt), u.pin_hash), 'PIN lama salah.', 'lama');
    CC.wajib(new RegExp('^\\d{' + n + '}$').test(String(p.baru || '')), 'PIN baru harus ' + n + ' digit angka.', 'baru');
    CC.wajib(!/^(\d)\1+$/.test(p.baru) && '0123456789'.indexOf(p.baru) < 0 && '9876543210'.indexOf(p.baru) < 0, 'PIN terlalu mudah ditebak.', 'baru');
    var salt = CC.saltBaru();
    CC.env.db.update('Pengguna', u.id, { salt: salt, pin_hash: CC.env.hashPin(p.baru, salt), diubah_pada: CC.sekarang() });
    CC.cabutSesi(u.id);
    CC.audit(ctx, 'ganti_pin', u.id, null, '');
    return { token: CC.buatToken(u) };
  }
});

/* ---------- akun ---------- */
CC.bolehKelola = function (ctx, peranTarget) {
  if (ctx.u.peran === 'operator') return true;
  return ctx.u.peran === 'admin' && (peranTarget === 'murid' || peranTarget === 'orang_tua');
};
CC.idLoginBaru = function (peran) {
  var pre = { murid: 'PK-', orang_tua: 'OT-', admin: 'AD-', operator: 'OP-' }[peran], w = peran === 'murid' || peran === 'orang_tua' ? 4 : 2;
  var ada = CC.peta('Pengguna', 'id_login'), id;
  do { id = pre + CC.pad(CC.env.seq('LOGIN_' + peran), w); } while (ada[id]);
  return id;
};
CC.cekHpUnik = function (hp, kecuali) {
  if (!hp) return;
  var bentrok = CC.env.db.all('Pengguna').filter(function (r) { return r.id !== kecuali && r.no_hp && CC.hp08(r.no_hp) === hp; })[0];
  CC.wajib(!bentrok, 'Nomor HP sudah dipakai akun ' + (bentrok ? bentrok.nama : '') + '.', 'no_hp');
};
// Email unik per akun: email dipakai untuk Masuk dengan Google, jadi tidak boleh ganda
CC.cekEmailUnik = function (email, kecuali) {
  var e = CC.normEmail(email); if (!e) return;
  var bentrok = CC.env.db.all('Pengguna').filter(function (r) { return r.id !== kecuali && CC.normEmail(r.email) === e; })[0];
  CC.wajib(!bentrok, 'Email sudah dipakai akun ' + (bentrok ? bentrok.nama : '') + '.', 'email');
};
CC.buatPengguna = function (ctx, d) {
  var hp = d.no_hp ? CC.hp08(d.no_hp) : '';
  CC.wajib(CC.teks(d.nama).length >= 2, 'Nama minimal 2 huruf.', 'nama');
  CC.wajib(!hp || CC.hpValid(hp), 'Nomor HP harus format Indonesia (08… atau 62…).', 'no_hp');
  CC.wajib(!d.email || CC.emailValid(d.email), 'Format email tidak valid.', 'email');
  CC.wajib(d.peran !== 'admin' || hp, 'Akun admin wajib punya nomor HP.', 'no_hp');
  CC.cekHpUnik(hp, null);
  CC.cekEmailUnik(d.email, null);
  if (d.peran === 'operator') CC.wajib(CC.env.db.all('Pengguna').filter(function (r) { return r.peran === 'operator' && r.status === 'aktif'; }).length < 2, 'Operator maksimal 2 orang.');
  var pin = CC.pinAcak(CC.panjangPin(d.peran)), salt = CC.saltBaru();
  var row = {
    id: CC.idBaru('USR'), nama: CC.teks(d.nama, 80), peran: d.peran, no_hp: hp, id_login: CC.idLoginBaru(d.peran), email: CC.normEmail(CC.teks(d.email, 120)),
    pin_hash: CC.env.hashPin(pin, salt), salt: salt, status: 'aktif', gagal_login: 0, kunci_sampai: '', login_terakhir: '', dibuat_pada: CC.sekarang(), diubah_pada: ''
  };
  CC.env.db.insert('Pengguna', [row]);
  return { row: row, pin: pin };
};

CC.daftar('akun.list', {
  roles: CC.STAF,
  fn: function (ctx) {
    var S = CC.kelompok('Siswa', 'id_pengguna'), P = CC.peta('Paket_Les'), U = CC.peta('Pengguna');
    var anakOrtu = {};
    CC.env.db.all('Siswa').forEach(function (s) { CC.daftarId(s.id_orang_tua).forEach(function (o) { (anakOrtu[o] = anakOrtu[o] || []).push(s.nama); }); });
    var akun = CC.env.db.all('Pengguna').filter(function (r) { return ctx.u.peran === 'operator' || r.peran === 'murid' || r.peran === 'orang_tua'; })
      .map(function (r) {
        var o = CC.publikPengguna(r), s = (S[r.id] || [])[0];
        if (s) {
          o.siswa = { id: s.id, kelas: s.kelas, sekolah: s.sekolah, id_paket: s.id_paket, paket: (P[s.id_paket] || {}).nama || '', id_orang_tua: s.id_orang_tua, status_aktif: s.status_aktif, tanggal_mulai: s.tanggal_mulai, catatan: s.catatan };
          o.siswa.ortu = CC.daftarId(s.id_orang_tua).map(function (id) { return (U[id] || {}).nama; }).filter(Boolean);
        }
        if (r.peran === 'orang_tua') o.anak = anakOrtu[r.id] || [];
        return o;
      });
    return { akun: CC.urut(akun, function (a) { return ({ operator: 0, admin: 1, murid: 2, orang_tua: 3 }[a.peran]) + a.nama.toLowerCase(); }), paket: CC.env.db.all('Paket_Les') };
  }
});

CC.daftar('akun.simpan', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    var db = CC.env.db, hasil = { pin: [] };
    var peran = p.peran;
    CC.wajib(CC.SEMUA.indexOf(peran) >= 0, 'Peran tidak valid.');
    CC.wajib(CC.bolehKelola(ctx, peran), 'Admin hanya boleh mengelola akun murid dan orang tua.');
    if (p.id) {                                                            // ubah
      var u = CC.peta('Pengguna')[p.id]; CC.wajib(u, 'Akun tidak ditemukan.');
      CC.wajib(CC.bolehKelola(ctx, u.peran), 'Anda tidak boleh mengubah akun ini.');
      CC.wajib(u.peran === peran || ctx.u.peran === 'operator', 'Peran tidak boleh diubah.');
      var hp = p.no_hp ? CC.hp08(p.no_hp) : '';
      CC.wajib(CC.teks(p.nama).length >= 2, 'Nama minimal 2 huruf.', 'nama');
      CC.wajib(!hp || CC.hpValid(hp), 'Nomor HP harus format Indonesia (08… atau 62…).', 'no_hp');
      CC.wajib(!p.email || CC.emailValid(p.email), 'Format email tidak valid.', 'email');
      CC.cekHpUnik(hp, u.id);
      CC.cekEmailUnik(p.email, u.id);
      if (u.peran === 'operator' && peran !== 'operator') CC.wajib(db.all('Pengguna').filter(function (r) { return r.peran === 'operator' && r.status === 'aktif' && r.id !== u.id; }).length >= 1, 'Harus selalu ada minimal satu Operator aktif.');
      db.update('Pengguna', u.id, { nama: CC.teks(p.nama, 80), no_hp: hp, email: CC.normEmail(CC.teks(p.email, 120)), peran: peran, diubah_pada: CC.sekarang() });
      if (u.peran !== peran) CC.cabutSesi(u.id);
      hasil.id = u.id;
      CC.audit(ctx, 'akun.ubah', u.id, { nama: p.nama, peran: peran, no_hp: hp, email: CC.normEmail(p.email) }, p.alasan);
    } else {                                                               // buat
      var b = CC.buatPengguna(ctx, p);
      hasil.id = b.row.id; hasil.pin.push({ nama: b.row.nama, id_login: b.row.id_login, no_hp: b.row.no_hp, pin: b.pin });
      CC.audit(ctx, 'akun.buat', b.row.id, { nama: b.row.nama, peran: peran }, p.alasan);
    }
    if (peran === 'murid') {                                               // profil siswa
      var s = p.siswa || {}, ortu = CC.daftarId(s.id_orang_tua);
      if (s.ortu_baru && CC.teks(s.ortu_baru.nama)) {
        var bo = CC.buatPengguna(ctx, { nama: s.ortu_baru.nama, no_hp: s.ortu_baru.no_hp, email: s.ortu_baru.email, peran: 'orang_tua' });
        ortu.push(bo.row.id); hasil.pin.push({ nama: bo.row.nama, id_login: bo.row.id_login, no_hp: bo.row.no_hp, pin: bo.pin });
        CC.audit(ctx, 'akun.buat', bo.row.id, { nama: bo.row.nama, peran: 'orang_tua' }, 'dibuat bersama murid');
      }
      ortu.forEach(function (id) { var o = CC.peta('Pengguna')[id]; CC.wajib(o && o.peran === 'orang_tua', 'Akun orang tua tidak valid.'); });
      if (s.id_paket) CC.wajib(CC.peta('Paket_Les')[s.id_paket], 'Paket les tidak ditemukan.');
      var ada = (CC.kelompok('Siswa', 'id_pengguna')[hasil.id] || [])[0];
      var data = { nama: CC.teks(p.nama, 80), kelas: CC.teks(s.kelas, 40), sekolah: CC.teks(s.sekolah, 80), id_orang_tua: ortu.join(','), id_paket: s.id_paket || '', status_aktif: s.status_aktif || 'aktif', tanggal_mulai: s.tanggal_mulai || CC.hariIni(), catatan: CC.teks(s.catatan, 300) };
      if (ada) db.update('Siswa', ada.id, data);
      else { data.id = CC.idBaru('SIS'); data.id_pengguna = hasil.id; data.dibuat_pada = CC.sekarang(); db.insert('Siswa', [data]); }
    }
    return hasil;
  }
});

CC.daftar('akun.status', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    var db = CC.env.db, u = CC.peta('Pengguna')[p.id];
    CC.wajib(u, 'Akun tidak ditemukan.');
    CC.wajib(CC.bolehKelola(ctx, u.peran), 'Akun Operator/Admin hanya bisa diubah oleh Operator.');
    CC.wajib(p.status === 'aktif' || p.status === 'nonaktif', 'Status tidak valid.');
    CC.wajib(u.id !== ctx.u.id || p.status === 'aktif', 'Anda tidak bisa menonaktifkan akun sendiri.');
    if (u.peran === 'operator' && p.status === 'nonaktif') CC.wajib(db.all('Pengguna').filter(function (r) { return r.peran === 'operator' && r.status === 'aktif' && r.id !== u.id; }).length >= 1, 'Harus selalu ada minimal satu Operator aktif.');
    db.update('Pengguna', u.id, { status: p.status, diubah_pada: CC.sekarang(), gagal_login: 0, kunci_sampai: '' });
    if (p.status === 'nonaktif') CC.cabutSesi(u.id);
    var s = (CC.kelompok('Siswa', 'id_pengguna')[u.id] || [])[0];
    if (s) db.update('Siswa', s.id, { status_aktif: p.status });
    CC.audit(ctx, 'akun.' + p.status, u.id, { nama: u.nama }, p.alasan);
    return { id: u.id, status: p.status };
  }
});

CC.daftar('akun.resetPin', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    var u = CC.peta('Pengguna')[p.id];
    CC.wajib(u, 'Akun tidak ditemukan.');
    CC.wajib(CC.bolehKelola(ctx, u.peran), 'PIN akun ini hanya bisa direset oleh Operator.');
    var pin = CC.pinAcak(CC.panjangPin(u.peran)), salt = CC.saltBaru();
    CC.env.db.update('Pengguna', u.id, { salt: salt, pin_hash: CC.env.hashPin(pin, salt), gagal_login: 0, kunci_sampai: '', diubah_pada: CC.sekarang() });
    CC.cabutSesi(u.id);
    CC.audit(ctx, 'akun.reset_pin', u.id, { nama: u.nama }, p.alasan);
    return { nama: u.nama, id_login: u.id_login, no_hp: u.no_hp, pin: pin };
  }
});

/* ---------- paket les (hanya paket bulanan, PRD 4.1) ---------- */
CC.daftar('paket.simpan', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    CC.wajib(CC.teks(p.nama).length >= 2, 'Nama paket wajib diisi.', 'nama');
    CC.wajib(CC.num(p.jumlah_pertemuan_per_bulan) > 0, 'Jumlah pertemuan harus angka positif.', 'jumlah_pertemuan_per_bulan');
    CC.wajib(CC.num(p.harga_bulanan) > 0, 'Harga bulanan harus angka positif.', 'harga_bulanan');
    var d = { nama: CC.teks(p.nama, 60), jumlah_pertemuan_per_bulan: CC.num(p.jumlah_pertemuan_per_bulan), harga_bulanan: Math.round(CC.num(p.harga_bulanan)), aktif: p.aktif === 'tidak' ? 'tidak' : 'ya', keterangan: CC.teks(p.keterangan, 200) };
    if (p.id) { CC.wajib(CC.peta('Paket_Les')[p.id], 'Paket tidak ditemukan.'); CC.env.db.update('Paket_Les', p.id, d); d.id = p.id; }
    else { d.id = CC.idBaru('PKT'); CC.env.db.insert('Paket_Les', [d]); }
    CC.audit(ctx, 'paket.simpan', d.id, d, p.alasan);
    return d;
  }
});
