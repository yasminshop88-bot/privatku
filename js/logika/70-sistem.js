/* ==========================================================================
   PrivatKu · Beranda per peran, panel Operator, pengaturan, audit, antrean (BERSAMA)
   ========================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {};                                   // aman walau urutan berkas di editor GAS berbeda
CC.daftar = CC.daftar || function (nama, def) { def.nama = nama; CC.A[nama] = def; };
CC.STAF = CC.STAF || ['operator', 'admin'];
CC.SEMUA = CC.SEMUA || ['operator', 'admin', 'murid', 'orang_tua'];

CC.materiTerbaru = function (n) {
  return CC.urut(CC.env.db.all('Dokumen'), function (d) { return d.dibuat_pada; }, true).slice(0, n).map(CC.dokPublik);
};
CC.hariSesi = function (rows, bulan) { var o = {}; rows.forEach(function (j) { if (String(j.waktu).slice(0, 7) === bulan && j.status !== 'batal') o[+String(j.waktu).slice(8, 10)] = 1; }); return Object.keys(o).map(Number); };

CC.berandaSiswa = function (s) {
  var hari = CC.hariIni(), bulan = CC.periodeIni(), now = CC.sekarang().slice(0, 16);
  var mapel = CC.struktur(s.id), total = 0, selesai = 0, lanjut = null, babAktif = [];
  var prog = CC.urut(CC.kelompok('Progres_Episode', 'id_siswa')[s.id] || [], function (r) { return r.waktu_selesai; }, true);
  var babTerakhir = prog.length ? (CC.peta('Episode')[prog[0].id_episode] || {}).id_bab : '';
  mapel.forEach(function (m) {
    total += m.total; selesai += m.selesai;
    m.bab.forEach(function (b) {
      if (b.total) babAktif.push({ id: b.id, mapel: m.nama, bab: b.bab, total: b.total, selesai: b.selesai, terakhir: b.id === babTerakhir });
      var cand = b.episode.filter(function (e) { return !e.selesai && !e.terkunci; })[0];
      if (cand && (!lanjut || b.id === babTerakhir)) { if (!lanjut || !lanjut._utama) lanjut = { id: cand.id, judul: cand.judul, durasi: cand.durasi, bab: b.bab, mapel: m.nama, urutan: cand.urutan, total: b.total, selesai: b.selesai, _utama: b.id === babTerakhir }; }
    });
  });
  babAktif = CC.urut(babAktif, function (b) { return (b.terakhir ? '0' : '1') + (b.selesai < b.total ? '0' : '1') + CC.pad(1000 - b.selesai, 4); }).slice(0, 3);
  var jadwal = CC.kelompok('Jadwal', 'id_siswa')[s.id] || [];
  var berikut = CC.urut(jadwal.filter(function (j) { return j.status === 'terjadwal' && j.waktu >= now; }), function (j) { return j.waktu; })[0];
  var hariIni = jadwal.filter(function (j) { return j.status === 'terjadwal' && String(j.waktu).slice(0, 10) === hari; });
  var a = CC.analisaSiswa(s.id);
  var tesBaru = CC.env.db.all('Tes').filter(function (t) { return CC.tesUntukSiswa(t, s) && !(CC.kelompok('Hasil_Tes', 'id_tes')[t.id] || []).some(function (h) { return h.id_siswa === s.id; }); });
  var tg = (CC.kelompok('Tagihan', 'id_siswa')[s.id] || []).filter(function (t) { return t.status !== CC.ST.BATAL; });
  var tgIni = tg.filter(function (t) { return t.periode === bulan; })[0] || CC.urut(tg.filter(CC.bisaDibayar), function (t) { return t.periode; })[0];
  var k = CC.kuotaSiswa(s, bulan);
  return {
    siswa: { id: s.id, nama: s.nama, kelas: s.kelas },
    aktivitas: hariIni.map(function (j) { return { jenis: 'sesi', id: j.id, judul: j.mapel, sub: String(j.waktu).slice(11, 16) + ' WIB · ' + (CC.num(j.durasi_menit) || 90) + ' menit' }; })
      .concat(tesBaru.slice(0, 4).map(function (t) { return { jenis: 'tes', id: t.id, judul: t.judul, sub: (t.mode === 'ujian' ? 'Ujian · ' + CC.num(t.durasi_menit) + ' menit' : 'Latihan') + ' · ' + CC.soalTes(t).length + ' soal' }; })),
    statistik: { selesai: selesai, total: total, nilai: a.rata, aktif: tesBaru.length + k.terjadwal },
    lanjut: lanjut, bab: babAktif, berikut: berikut ? CC.jadwalPublik(berikut) : null, kuota: k,
    tes_terakhir: a.terakhir, perubahan: a.perubahan, lemah: a.lemah.slice(0, 3),
    tagihan: tgIni ? CC.tagihanPublik(tgIni) : null,
    kalender: { bulan: bulan, hari: CC.hariSesi(jadwal, bulan) }, materi: CC.materiTerbaru(3)
  };
};

CC.berandaStaf = function () {
  var hari = CC.hariIni(), bulan = CC.periodeIni(), db = CC.env.db;
  var sesiHariIni = CC.urut(db.all('Jadwal').filter(function (j) { return j.status === 'terjadwal' && String(j.waktu).slice(0, 10) === hari; }), function (j) { return j.waktu; });
  var tesMasuk = db.all('Hasil_Tes').filter(function (h) { return h.status !== 'berjalan' && String(h.waktu).slice(0, 10) === hari; });
  var menungguNilai = db.all('Hasil_Tes').filter(function (h) { return h.status === 'menunggu_nilai'; });
  var bukti = db.all('Pembayaran').filter(function (b) { return b.status === 'menunggu'; });
  var resch = db.all('Jadwal').filter(function (j) { return j.status_reschedule === 'diajukan'; });
  var siswa = db.all('Siswa').filter(function (s) { return s.status_aktif !== 'nonaktif'; }), ambang = CC.num(CC.set('AMBANG_LEMAH')) || 60;
  var perhatian = [], semuaSkor = [];
  var telat = {}; db.all('Tagihan').forEach(function (t) { if (CC.statusTagihan(t) === CC.ST.TELAT) telat[t.id_siswa] = (telat[t.id_siswa] || 0) + 1; });
  var Hs = CC.kelompok('Hasil_Tes', 'id_siswa');
  siswa.forEach(function (s) {
    var a = CC.analisaSiswa(s.id), alasan = [];
    if (a.rata !== null) semuaSkor.push(a.rata);
    if (a.terakhir && a.sebelum && a.terakhir.skor < a.sebelum.skor - 5) alasan.push({ jenis: 'turun', teks: 'Nilai turun ' + Math.round(a.sebelum.skor - a.terakhir.skor) + ' poin' });
    else if (a.rata !== null && a.rata < ambang) alasan.push({ jenis: 'turun', teks: 'Rata-rata ' + a.rata + ' (di bawah ' + ambang + ')' });
    var belum = db.all('Tes').filter(function (t) { return CC.tesUntukSiswa(t, s) && CC.parse(t.dibuat_pada) < CC.nowMs() - 3 * 864e5 && !(Hs[s.id] || []).some(function (h) { return h.id_tes === t.id; }); });
    if (belum.length) alasan.push({ jenis: 'tugas', teks: belum.length + ' tes belum dikerjakan' });
    if (telat[s.id]) alasan.push({ jenis: 'tagihan', teks: telat[s.id] + ' tagihan terlambat' });
    if (alasan.length) perhatian.push({ id: s.id, nama: s.nama, kelas: s.kelas, alasan: alasan, lemah: a.lemah.slice(0, 2).map(function (x) { return x.tag + ' ' + x.persen + '%'; }) });
  });
  var mapelKartu = CC.struktur(null).map(function (m) {
    var peserta = {}, skor = [];
    m.bab.forEach(function (b) { b.episode.forEach(function (e) { (CC.kelompok('Progres_Episode', 'id_episode')[e.id] || []).forEach(function (r) { if (r.status === 'selesai') peserta[r.id_siswa] = 1; }); }); });
    db.all('Tes').forEach(function (t) { var b = CC.peta('Mapel_Bab')[t.id_bab]; if (b && b.mapel === m.nama) (CC.kelompok('Hasil_Tes', 'id_tes')[t.id] || []).forEach(function (h) { if (h.status === 'dinilai') skor.push(CC.num(h.skor)); }); });
    return { nama: m.nama, bab: m.bab.length, episode: m.total, peserta: Object.keys(peserta).map(CC.namaSiswa), rata: skor.length ? Math.round(skor.reduce(function (a, x) { return a + x; }, 0) / skor.length * 10) / 10 : null };
  });
  var jadwal = db.all('Jadwal');
  return {
    aktivitas: sesiHariIni.map(function (j) { return { jenis: 'sesi', id: j.id, judul: CC.namaSiswa(j.id_siswa), sub: j.mapel + ' · ' + String(j.waktu).slice(11, 16) + ' WIB' }; })
      .concat(bukti.length ? [{ jenis: 'bukti', judul: bukti.length + ' bukti transfer', sub: 'Menunggu verifikasi' }] : [])
      .concat(menungguNilai.length ? [{ jenis: 'nilai', judul: menungguNilai.length + ' jawaban esai', sub: 'Perlu dinilai' }] : [])
      .concat(tesMasuk.length ? [{ jenis: 'tes', judul: tesMasuk.length + ' tes masuk', sub: 'Hari ini' }] : [])
      .concat(resch.length ? [{ jenis: 'reschedule', judul: resch.length + ' pengajuan reschedule', sub: 'Perlu keputusan' }] : []),
    statistik: { selesai: jadwal.filter(function (j) { return j.status === 'selesai' && String(j.waktu).slice(0, 7) === bulan; }).length, nilai: semuaSkor.length ? Math.round(semuaSkor.reduce(function (a, x) { return a + x; }, 0) / semuaSkor.length) : null, aktif: siswa.length },
    perhatian: perhatian.slice(0, 12), mapel: mapelKartu,
    kalender: { bulan: bulan, hari: CC.hariSesi(jadwal, bulan) }, materi: CC.materiTerbaru(3),
    hitung: { bukti: bukti.length, nilai: menungguNilai.length, reschedule: resch.length }
  };
};

CC.ringkasanSistem = function () {
  var db = CC.env.db, akun = { operator: 0, admin: 0, murid: 0, orang_tua: 0 }, aktif = 0;
  db.all('Pengguna').forEach(function (u) { akun[u.peran] = (akun[u.peran] || 0) + 1; if (u.status === 'aktif') aktif++; });
  var notif = db.all('Notifikasi_Log'), gagal = notif.filter(function (n) { return n.status_kirim === 'gagal'; }), antri = notif.filter(function (n) { return n.status_kirim === 'antri' || n.status_kirim === 'kirim'; });
  return {
    akun: akun, total_akun: db.all('Pengguna').length, akun_aktif: aktif,
    pemicu: { terbit_terakhir: CC.env.prop('PEMICU_TERBIT_TERAKHIR'), terbit_hasil: CC.env.prop('PEMICU_TERBIT_HASIL'), harian_terakhir: CC.env.prop('PEMICU_HARIAN_TERAKHIR'), harian_hasil: CC.env.prop('PEMICU_HARIAN_HASIL'), menit_terakhir: CC.env.prop('PEMICU_MENIT_TERAKHIR'), terpasang: CC.env.prop('PEMICU_TERPASANG') },
    notif: { gagal: gagal.length, antri: antri.length, terkirim: notif.filter(function (n) { return n.status_kirim === 'terkirim'; }).length },
    audit: CC.urut(db.all('Audit_Log'), function (a) { return a.waktu; }, true).slice(0, 8),
    wa_aktif: CC.set('NOTIF_WA_AKTIF') === 'on', fonnte: !!CC.env.prop('FONNTE_TOKEN'), cadangan_terakhir: CC.env.prop('CADANGAN_TERAKHIR')
  };
};

CC.daftar('dash.data', {
  roles: CC.SEMUA,
  fn: function (ctx, p) {
    if (CC.STAF.indexOf(ctx.u.peran) >= 0) {
      var o = CC.berandaStaf(); if (ctx.u.peran === 'operator') o.sistem = CC.ringkasanSistem(); return o;
    }
    return CC.berandaSiswa(CC.siswaDiizinkan(ctx, p.id_siswa, true));
  }
});

/* ---------- Operator: pengaturan, rahasia, audit, antrean ---------- */
CC.daftar('sistem.ringkasan', { roles: ['operator'], fn: function () { return CC.ringkasanSistem(); } });

CC.RAHASIA_BOLEH = { FONNTE_TOKEN: 'Token API Fonnte (WhatsApp)' };
CC.samarkan = function (v) { v = String(v || ''); return !v ? '' : v.length <= 8 ? '••••••' : v.slice(0, 4) + '••••••' + v.slice(-3); };

CC.daftar('pengaturan.ambil', {
  roles: ['operator'],
  fn: function () {
    return {
      pengaturan: Object.keys(CC.DEFAULT_SET).map(function (k) { return { kunci: k, nilai: CC.set(k), bawaan: CC.DEFAULT_SET[k][0], keterangan: CC.DEFAULT_SET[k][1] }; }),
      rahasia: Object.keys(CC.RAHASIA_BOLEH).map(function (k) { var v = CC.env.prop(k); return { kunci: k, label: CC.RAHASIA_BOLEH[k], ada: !!v, samaran: CC.samarkan(v) }; }),
      google: { client_id: CC.env.prop('GOOGLE_CLIENT_ID') || '', akun_beremail: CC.env.db.all('Pengguna').filter(function (r) { return r.status === 'aktif' && CC.emailValid(r.email); }).length }
    };
  }
});
CC.daftar('pengaturan.simpan', {
  roles: ['operator'], tulis: true,
  fn: function (ctx, p) {
    var nilai = p.nilai || {}, db = CC.env.db, ubah = {};
    Object.keys(nilai).forEach(function (k) {
      CC.wajib(CC.DEFAULT_SET[k], 'Kunci pengaturan tidak dikenal: ' + k);
      var v = CC.teks(nilai[k], 2000);
      if (k === 'JATUH_TEMPO_HARI') CC.wajib(CC.num(v) >= 1 && CC.num(v) <= 28, 'Tanggal jatuh tempo 1–28.', k);
      if (k === 'AMBANG_LEMAH') CC.wajib(CC.num(v) >= 1 && CC.num(v) <= 100, 'Ambang 1–100.', k);
      if (k === 'NO_WA_ADMIN' && v) { CC.wajib(CC.hpValid(v), 'Nomor WA admin harus format Indonesia.', k); v = CC.hp08(v); }
      if (/^(NOTIF_|WA_|EMAIL_)/.test(k)) CC.wajib(v === 'on' || v === 'off', 'Isi on atau off.', k);
      if (k === 'KUNCI_EPISODE') CC.wajib(v === 'ya' || v === 'tidak', 'Isi ya atau tidak.', k);
      if (k === 'APP_URL' && v) CC.wajib(/^https:\/\//.test(v), 'Alamat situs harus diawali https://', k);
      if (CC.set(k) === v) return;
      var ada = CC.peta('Pengaturan', 'kunci')[k];
      if (ada) db.update('Pengaturan', k, { nilai: v }); else db.insert('Pengaturan', [{ kunci: k, nilai: v, keterangan: CC.DEFAULT_SET[k][1] }]);
      ubah[k] = /^TPL_/.test(k) ? '(template diubah)' : v;
    });
    CC.wajib(CC.teks(p.alasan).length >= 3 || !Object.keys(ubah).length, 'Tulis alasan perubahan (dicatat di log audit).', 'alasan');
    if (Object.keys(ubah).length) CC.audit(ctx, 'pengaturan.ubah', Object.keys(ubah).join(','), ubah, p.alasan);
    return { diubah: Object.keys(ubah) };
  }
});
CC.daftar('rahasia.simpan', {
  roles: ['operator'], tulis: true,
  fn: function (ctx, p) {
    var k = p.kunci; CC.wajib(CC.RAHASIA_BOLEH[k], 'Kunci rahasia tidak diizinkan.');
    var v = CC.teks(p.nilai, 500);
    if (!v) return { kunci: k, berubah: false };                     // kosong = tidak berubah
    if (v === '__HAPUS__') CC.env.setProp(k, ''); else CC.env.setProp(k, v);
    CC.audit(ctx, 'rahasia.' + (v === '__HAPUS__' ? 'hapus' : 'ubah'), k, null, p.alasan);
    return { kunci: k, berubah: true, samaran: CC.samarkan(v === '__HAPUS__' ? '' : v) };
  }
});
// Client ID Google bukan rahasia (memang tampil di halaman masuk), tetapi tetap disimpan di Script Properties
CC.daftar('google.atur', {
  roles: ['operator'], tulis: true,
  fn: function (ctx, p) {
    var v = CC.teks(p.client_id, 200);
    CC.wajib(!v || CC.POLA_CLIENT_ID.test(v), 'Client ID harus berakhiran .apps.googleusercontent.com (salin dari Google Cloud → Clients).', 'client_id');
    if (v === (CC.env.prop('GOOGLE_CLIENT_ID') || '')) return { client_id: v, berubah: false };
    CC.env.setProp('GOOGLE_CLIENT_ID', v);
    CC.audit(ctx, v ? 'google.aktif' : 'google.nonaktif', 'GOOGLE_CLIENT_ID', v ? { client_id: v } : null, p.alasan);
    return { client_id: v, berubah: true };
  }
});
CC.daftar('audit.list', {
  roles: ['operator'],
  fn: function (ctx, p) {
    var q = CC.teks(p.cari).toLowerCase(), rows = CC.urut(CC.env.db.all('Audit_Log'), function (a) { return a.waktu; }, true);
    if (q) rows = rows.filter(function (a) { return (a.nama + ' ' + a.aksi + ' ' + a.target + ' ' + a.detail + ' ' + a.alasan).toLowerCase().indexOf(q) >= 0; });
    var hal = Math.max(1, CC.num(p.halaman) || 1), per = Math.min(2000, CC.num(p.per) || 50);
    return { total: rows.length, halaman: hal, per: per, audit: rows.slice((hal - 1) * per, hal * per) };
  }
});
CC.daftar('notif.daftar', {
  roles: ['operator'],
  fn: function (ctx, p) {
    var rows = CC.env.db.all('Notifikasi_Log').filter(function (n) { return !p.status || n.status_kirim === p.status; });
    return { notif: CC.urut(rows, function (n) { return n.dibuat_pada; }, true).slice(0, 150).map(function (n) { var o = Object.assign({}, n); o.siswa = n.id_siswa ? CC.namaSiswa(n.id_siswa) : ''; return o; }) };
  }
});
CC.daftar('notif.ulang', {
  roles: ['operator'], tulis: true,
  fn: function (ctx, p) {
    var ids = CC.daftarId(p.id), n = 0, N = CC.peta('Notifikasi_Log');
    ids.forEach(function (id) { var r = N[id]; if (r && (r.status_kirim === 'gagal' || r.status_kirim === 'batal')) { CC.env.db.update('Notifikasi_Log', id, { status_kirim: 'antri', percobaan: 0, respon: '' }); n++; } });
    if (n) { CC.env.antre(); CC.audit(ctx, 'notif.ulang', ids.join(','), { jumlah: n }); }
    return { diulang: n };
  }
});
CC.daftar('notif.uji', {
  roles: ['operator'], tulis: true,
  fn: function (ctx, p) {
    CC.wajib(CC.hpValid(p.no_hp), 'Nomor HP harus format Indonesia (08… atau 62…).', 'no_hp');
    CC.antreNotif({ kanal: 'WA', tujuan: CC.hp08(p.no_hp), jenis: 'UJI', pesan: 'Pesan uji dari ' + CC.set('NAMA_BIMBEL') + '. Jika pesan ini masuk, notifikasi WhatsApp sudah berjalan. ✅' });
    CC.audit(ctx, 'notif.uji', CC.hp08(p.no_hp));
    return { antre: 1 };
  }
});
