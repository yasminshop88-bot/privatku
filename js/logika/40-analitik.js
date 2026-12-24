/* ==========================================================================
   PrivatKu · Analisa perkembangan (peta kekuatan, tren nilai, rapor sesi) (BERSAMA)
   ========================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {};                                   // aman walau urutan berkas di editor GAS berbeda
CC.daftar = CC.daftar || function (nama, def) { def.nama = nama; CC.A[nama] = def; };
CC.STAF = CC.STAF || ['operator', 'admin'];
CC.SEMUA = CC.SEMUA || ['operator', 'admin', 'murid', 'orang_tua'];

CC.analisaSiswa = function (idSiswa) {
  var T = CC.peta('Tes'), ambang = CC.num(CC.set('AMBANG_LEMAH')) || 60;
  var hasil = CC.urut((CC.kelompok('Hasil_Tes', 'id_siswa')[idSiswa] || []).filter(function (h) { return h.status === 'dinilai'; }), function (h) { return h.waktu; });
  var tag = {};
  hasil.forEach(function (h) {
    var pt = CC.json(h.skor_per_tag, {});
    Object.keys(pt).forEach(function (k) { tag[k] = tag[k] || { benar: 0, total: 0, tes: 0 }; tag[k].benar += CC.num(pt[k].benar); tag[k].total += CC.num(pt[k].total); tag[k].tes++; });
  });
  var tags = Object.keys(tag).map(function (k) { var x = tag[k]; return { tag: k, persen: x.total ? Math.round(x.benar / x.total * 100) : 0, benar: x.benar, total: x.total, tes: x.tes }; });
  tags = CC.urut(tags, function (x) { return -x.persen; });
  var lemah = tags.filter(function (x) { return x.persen < ambang; });
  var tren = hasil.map(function (h) { return { id: h.id, tanggal: String(h.waktu).slice(0, 10), judul: (T[h.id_tes] || {}).judul || 'Tes', skor: CC.num(h.skor) }; });
  var rata = tren.length ? Math.round(tren.reduce(function (a, x) { return a + x.skor; }, 0) / tren.length) : null;
  var bln = CC.periodeIni(), blnLalu = CC.tambahBulan(bln, -1);
  var rataBulan = function (pr) { var xs = tren.filter(function (x) { return x.tanggal.slice(0, 7) === pr; }); return xs.length ? xs.reduce(function (a, x) { return a + x.skor; }, 0) / xs.length : null; };
  var a = rataBulan(bln), b = rataBulan(blnLalu);
  return {
    ambang: ambang, tags: tags, lemah: lemah, rekomendasi: lemah.length ? lemah[lemah.length - 1].tag : '',
    tren: tren, rata: rata, jumlah_tes: tren.length, perubahan: a !== null && b !== null ? Math.round(a - b) : null,
    terakhir: tren.length ? tren[tren.length - 1] : null, sebelum: tren.length > 1 ? tren[tren.length - 2] : null
  };
};

CC.daftar('analitik.siswa', {
  roles: CC.SEMUA,
  fn: function (ctx, p) {
    var s = CC.siswaDiizinkan(ctx, p.id_siswa, true), a = CC.analisaSiswa(s.id);
    a.siswa = { id: s.id, nama: s.nama, kelas: s.kelas };
    a.sesi = CC.urut(CC.kelompok('Catatan_Sesi', 'id_siswa')[s.id] || [], function (c) { return c.tanggal; }, true).map(function (c) {
      return { id: c.id, tanggal: c.tanggal, topik: c.topik, catatan_guru: c.catatan_guru, bintang: CC.num(c.bintang_pemahaman), id_jadwal: c.id_jadwal };
    });
    var prog = CC.struktur(s.id); a.belajar = prog.map(function (m) { return { mapel: m.nama, selesai: m.selesai, total: m.total }; });
    return a;
  }
});

// Ringkasan semua siswa untuk staf: siapa perlu perhatian
CC.daftar('analitik.kelas', {
  roles: CC.STAF,
  fn: function () {
    var P = CC.peta('Paket_Les');
    return {
      siswa: CC.env.db.all('Siswa').filter(function (s) { return s.status_aktif !== 'nonaktif'; }).map(function (s) {
        var a = CC.analisaSiswa(s.id);
        return { id: s.id, nama: s.nama, kelas: s.kelas, paket: (P[s.id_paket] || {}).nama || '', rata: a.rata, jumlah_tes: a.jumlah_tes, lemah: a.lemah.map(function (x) { return x.tag; }), terakhir: a.terakhir ? a.terakhir.skor : null, sebelum: a.sebelum ? a.sebelum.skor : null };
      }), ambang: CC.num(CC.set('AMBANG_LEMAH')) || 60
    };
  }
});

/* ---------- rapor sesi: 2–3 kalimat + bintang 1–5 (staf) ---------- */
CC.daftar('sesi.catatan.simpan', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    var s = CC.peta('Siswa')[p.id_siswa]; CC.wajib(s, 'Pilih siswa.', 'id_siswa');
    var b = Math.round(CC.num(p.bintang));
    CC.wajib(b >= 1 && b <= 5, 'Pilih 1–5 bintang pemahaman.', 'bintang');
    CC.wajib(CC.teks(p.catatan_guru).length >= 5, 'Tulis catatan singkat (2–3 kalimat).', 'catatan_guru');
    CC.wajib(!isNaN(CC.parse(p.tanggal)), 'Tanggal tidak valid.', 'tanggal');
    var d = { id_siswa: s.id, id_jadwal: p.id_jadwal || '', tanggal: String(p.tanggal).slice(0, 10), topik: CC.teks(p.topik, 100), catatan_guru: CC.teks(p.catatan_guru, 600), bintang_pemahaman: b, dibuat_oleh: ctx.u.nama };
    if (p.id) { CC.wajib(CC.peta('Catatan_Sesi')[p.id], 'Catatan tidak ditemukan.'); CC.env.db.update('Catatan_Sesi', p.id, d); d.id = p.id; }
    else { d.id = CC.idBaru('RAP'); d.dibuat_pada = CC.sekarang(); CC.env.db.insert('Catatan_Sesi', [d]); }
    if (p.id_jadwal && p.tandai_selesai) {
      var j = CC.peta('Jadwal')[p.id_jadwal];
      if (j && j.status === 'terjadwal') CC.env.db.update('Jadwal', j.id, { status: 'selesai' });
    }
    CC.audit(ctx, 'rapor.simpan', d.id, { siswa: s.nama, bintang: b });
    return d;
  }
});
CC.daftar('sesi.catatan.hapus', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    CC.wajib(CC.peta('Catatan_Sesi')[p.id], 'Catatan tidak ditemukan.');
    CC.env.db.hapus('Catatan_Sesi', p.id); CC.audit(ctx, 'rapor.hapus', p.id, null, p.alasan);
    return { hapus: p.id };
  }
});
