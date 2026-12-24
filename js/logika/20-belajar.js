/* ==========================================================================
   PrivatKu · Kelas & Video Series (Mapel → Bab → Episode) + Dokumen (BERSAMA)
   ========================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {};                                   // aman walau urutan berkas di editor GAS berbeda
CC.daftar = CC.daftar || function (nama, def) { def.nama = nama; CC.A[nama] = def; };
CC.STAF = CC.STAF || ['operator', 'admin'];
CC.SEMUA = CC.SEMUA || ['operator', 'admin', 'murid', 'orang_tua'];

CC.idYoutube = function (link) {
  var s = String(link || '').trim(), m = s.match(/(?:youtu\.be\/|v=|embed\/|shorts\/|live\/)([\w-]{11})/);
  if (m) return m[1];
  return /^[\w-]{11}$/.test(s) ? s : '';
};
CC.progresSiswa = function (idSiswa) {
  var m = {}; if (!idSiswa) return m;
  (CC.kelompok('Progres_Episode', 'id_siswa')[idSiswa] || []).forEach(function (r) { if (r.status === 'selesai') m[r.id_episode] = r.waktu_selesai || 1; });
  return m;
};
// Struktur kurikulum lengkap + progres + status kunci episode
CC.struktur = function (idSiswa) {
  var bab = CC.urut(CC.env.db.all('Mapel_Bab'), function (b) { return CC.pad(CC.num(b.urutan), 4) + b.bab; });
  var E = CC.kelompok('Episode', 'id_bab'), D = CC.kelompok('Dokumen', 'id_episode'), prog = CC.progresSiswa(idSiswa);
  var kunciGlobal = CC.set('KUNCI_EPISODE') === 'ya', mapel = {}, urutMapel = [];
  bab.forEach(function (b) {
    var eps = CC.urut(E[b.id] || [], function (e) { return CC.num(e.urutan); }), sebelumSelesai = true, selesai = 0;
    var kunci = kunciGlobal || b.kunci_urutan === 'ya';
    var list = eps.map(function (e) {
      var s = !!prog[e.id], terkunci = !!(idSiswa && kunci && !sebelumSelesai);
      if (s) selesai++;
      sebelumSelesai = s;
      return { id: e.id, judul: e.judul, durasi: e.durasi, urutan: CC.num(e.urutan), selesai: s, terkunci: terkunci, ada_video: !!CC.idYoutube(e.link_video), dok: (D[e.id] || []).length };
    });
    if (!mapel[b.mapel]) { mapel[b.mapel] = { nama: b.mapel, bab: [], total: 0, selesai: 0 }; urutMapel.push(b.mapel); }
    mapel[b.mapel].bab.push({ id: b.id, bab: b.bab, urutan: CC.num(b.urutan), kunci_urutan: kunci ? 'ya' : 'tidak', deskripsi: b.deskripsi, episode: list, total: list.length, selesai: selesai });
    mapel[b.mapel].total += list.length; mapel[b.mapel].selesai += selesai;
  });
  return urutMapel.map(function (k) { return mapel[k]; });
};

CC.daftar('kelas.struktur', {
  roles: CC.SEMUA,
  fn: function (ctx, p) {
    var s = CC.siswaDiizinkan(ctx, p.id_siswa, false), mapel = CC.struktur(s ? s.id : null);
    var total = 0, selesai = 0; mapel.forEach(function (m) { total += m.total; selesai += m.selesai; });
    var out = { mapel: mapel, total: total, selesai: selesai, id_siswa: s ? s.id : '' };
    if (!s) {                                                   // staf: berapa siswa menyelesaikan tiap bab
      var aktif = CC.env.db.all('Siswa').filter(function (x) { return x.status_aktif !== 'nonaktif'; });
      var pe = CC.kelompok('Progres_Episode', 'id_episode'), bab = {};
      mapel.forEach(function (m) { m.bab.forEach(function (b) { var n = 0; b.episode.forEach(function (e) { n += (pe[e.id] || []).filter(function (r) { return r.status === 'selesai'; }).length; }); bab[b.id] = aktif.length && b.total ? Math.round(n / (aktif.length * b.total) * 100) : 0; }); });
      out.rata_bab = bab; out.jumlah_siswa = aktif.length;
    }
    return out;
  }
});

CC.daftar('kelas.episode', {
  roles: ['operator', 'admin', 'murid'],
  fn: function (ctx, p) {
    var e = CC.peta('Episode')[p.id]; CC.wajib(e, 'Episode tidak ditemukan.');
    var b = CC.peta('Mapel_Bab')[e.id_bab] || {}, s = ctx.u.peran === 'murid' ? CC.siswaDiizinkan(ctx, null, true) : null;
    var mapel = CC.struktur(s ? s.id : null), daftar = [];
    mapel.forEach(function (m) { m.bab.forEach(function (x) { if (x.id === e.id_bab) daftar = x.episode; }); });
    var info = daftar.filter(function (x) { return x.id === e.id; })[0] || {};
    if (info.terkunci) throw CC.galat('FORBIDDEN', 'Selesaikan episode sebelumnya untuk membuka episode ini.');
    var idx = daftar.indexOf(info);
    return {
      episode: { id: e.id, judul: e.judul, durasi: e.durasi, urutan: CC.num(e.urutan), deskripsi: e.deskripsi, youtube: CC.idYoutube(e.link_video), link_video: CC.STAF.indexOf(ctx.u.peran) >= 0 ? e.link_video : '', selesai: !!info.selesai },
      bab: { id: b.id, bab: b.bab, mapel: b.mapel }, daftar: daftar,
      sebelum: idx > 0 ? daftar[idx - 1].id : '', berikut: idx >= 0 && idx < daftar.length - 1 && !daftar[idx + 1].terkunci ? daftar[idx + 1].id : '',
      dokumen: (CC.kelompok('Dokumen', 'id_episode')[e.id] || []).map(CC.dokPublik),
      catatan: s ? CC.urut((CC.kelompok('Catatan_Video', 'id_siswa')[s.id] || []).filter(function (c) { return c.id_episode === e.id; }), function (c) { return CC.num(c.waktu_video); }).map(function (c) { return { id: c.id, waktu_video: CC.num(c.waktu_video), catatan: c.catatan }; }) : []
    };
  }
});

CC.daftar('kelas.tandai', {
  roles: ['murid'], tulis: true,
  fn: function (ctx, p) {
    var s = CC.siswaDiizinkan(ctx, null, true), e = CC.peta('Episode')[p.id_episode];
    CC.wajib(e, 'Episode tidak ditemukan.');
    var id = s.id + '|' + e.id, ada = CC.peta('Progres_Episode')[id], status = p.selesai === false ? 'belum' : 'selesai';
    var d = { status: status, waktu_selesai: status === 'selesai' ? CC.sekarang() : '' };
    if (ada) CC.env.db.update('Progres_Episode', id, d);
    else CC.env.db.insert('Progres_Episode', [Object.assign({ id: id, id_siswa: s.id, id_episode: e.id }, d)]);
    return { id_episode: e.id, selesai: status === 'selesai' };
  }
});

CC.daftar('kelas.catatan', {
  roles: ['murid'], tulis: true,
  fn: function (ctx, p) {
    var s = CC.siswaDiizinkan(ctx, null, true), db = CC.env.db;
    if (p.hapus) {
      var c = CC.peta('Catatan_Video')[p.hapus]; CC.wajib(c && c.id_siswa === s.id, 'Catatan tidak ditemukan.');
      db.hapus('Catatan_Video', c.id); return { hapus: c.id };
    }
    CC.wajib(CC.peta('Episode')[p.id_episode], 'Episode tidak ditemukan.');
    CC.wajib(CC.teks(p.catatan).length > 0, 'Catatan masih kosong.', 'catatan');
    var row = { id: CC.idBaru('CTV'), id_siswa: s.id, id_episode: p.id_episode, waktu_video: Math.max(0, Math.round(CC.num(p.waktu_video))), catatan: CC.teks(p.catatan, 500), dibuat_pada: CC.sekarang() };
    db.insert('Catatan_Video', [row]);
    return { id: row.id, waktu_video: row.waktu_video, catatan: row.catatan };
  }
});

/* ---------- kelola kurikulum (staf) ---------- */
CC.daftar('kelas.bab.simpan', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    CC.wajib(CC.teks(p.mapel), 'Nama mapel wajib diisi.', 'mapel');
    CC.wajib(CC.teks(p.bab), 'Nama bab wajib diisi.', 'bab');
    var d = { mapel: CC.teks(p.mapel, 60), bab: CC.teks(p.bab, 100), urutan: CC.num(p.urutan) || 1, kunci_urutan: p.kunci_urutan === 'ya' ? 'ya' : 'tidak', deskripsi: CC.teks(p.deskripsi, 300) };
    if (p.id) { CC.wajib(CC.peta('Mapel_Bab')[p.id], 'Bab tidak ditemukan.'); CC.env.db.update('Mapel_Bab', p.id, d); d.id = p.id; }
    else { d.id = CC.idBaru('BAB'); CC.env.db.insert('Mapel_Bab', [d]); }
    CC.audit(ctx, 'bab.simpan', d.id, d);
    return d;
  }
});
CC.daftar('kelas.bab.hapus', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    CC.wajib(CC.peta('Mapel_Bab')[p.id], 'Bab tidak ditemukan.');
    CC.wajib(!(CC.kelompok('Episode', 'id_bab')[p.id] || []).length, 'Hapus atau pindahkan dulu semua episode di bab ini.');
    CC.env.db.hapus('Mapel_Bab', p.id); CC.audit(ctx, 'bab.hapus', p.id, null, p.alasan);
    return { hapus: p.id };
  }
});
CC.daftar('kelas.episode.simpan', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    CC.wajib(CC.peta('Mapel_Bab')[p.id_bab], 'Pilih bab.', 'id_bab');
    CC.wajib(CC.teks(p.judul), 'Judul episode wajib diisi.', 'judul');
    CC.wajib(!p.link_video || CC.idYoutube(p.link_video), 'Link YouTube tidak dikenali. Tempel link seperti https://youtu.be/xxxxxxxxxxx', 'link_video');
    CC.wajib(!p.durasi || /^\d{1,3}:\d{2}$/.test(p.durasi), 'Durasi ditulis mm:dd, mis. 14:20', 'durasi');
    var urut = CC.num(p.urutan) || ((CC.kelompok('Episode', 'id_bab')[p.id_bab] || []).length + 1);
    var d = { id_bab: p.id_bab, judul: CC.teks(p.judul, 120), link_video: CC.teks(p.link_video, 200), durasi: CC.teks(p.durasi, 8), urutan: urut, deskripsi: CC.teks(p.deskripsi, 500) };
    if (p.id) { CC.wajib(CC.peta('Episode')[p.id], 'Episode tidak ditemukan.'); CC.env.db.update('Episode', p.id, d); d.id = p.id; }
    else { d.id = CC.idBaru('EPS'); d.dibuat_pada = CC.sekarang(); CC.env.db.insert('Episode', [d]); }
    CC.audit(ctx, 'episode.simpan', d.id, { judul: d.judul });
    return d;
  }
});
CC.daftar('kelas.episode.hapus', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    CC.wajib(CC.peta('Episode')[p.id], 'Episode tidak ditemukan.');
    CC.wajib(!(CC.kelompok('Dokumen', 'id_episode')[p.id] || []).length, 'Episode masih punya dokumen. Pindahkan atau hapus dokumennya dulu.');
    CC.env.db.hapus('Episode', p.id); CC.audit(ctx, 'episode.hapus', p.id, null, p.alasan);
    return { hapus: p.id };
  }
});

/* ---------- dokumen (PDF/JPG/PNG ≤ 5 MB di Drive, dibuka hanya lewat GAS) ---------- */
CC.MIME_OK = { 'application/pdf': 'pdf', 'image/jpeg': 'jpg', 'image/png': 'png' };
CC.MAKS_BERKAS = 5 * 1024 * 1024;
CC.cekBerkas = function (b, label) {
  CC.wajib(b && b.base64, (label || 'Berkas') + ' belum dipilih.', 'berkas');
  CC.wajib(CC.MIME_OK[b.mime], 'Format harus JPG, PNG, atau PDF.', 'berkas');
  CC.wajib(Math.floor(String(b.base64).length * 3 / 4) <= CC.MAKS_BERKAS, 'Ukuran berkas maksimal 5 MB.', 'berkas');
};
CC.dokPublik = function (d) {
  var E = CC.peta('Episode'), B = CC.peta('Mapel_Bab'), e = E[d.id_episode] || {}, b = B[d.id_bab || e.id_bab] || {};
  return { id: d.id, nama_berkas: d.nama_berkas, tag: d.tag, id_episode: d.id_episode, episode: e.judul || '', urutan_episode: CC.num(e.urutan), id_bab: b.id || '', bab: b.bab || '', mapel: b.mapel || '', boleh_unduh: d.boleh_unduh === 'ya', ukuran: CC.num(d.ukuran), mime: d.mime, dibuat_pada: d.dibuat_pada };
};
CC.daftar('dok.list', {
  roles: CC.SEMUA,
  fn: function () {
    var dok = CC.urut(CC.env.db.all('Dokumen'), function (d) { return d.dibuat_pada; }, true).map(CC.dokPublik), tag = {};
    dok.forEach(function (d) { if (d.tag) tag[d.tag] = 1; });
    return { dokumen: dok, tag: Object.keys(tag).sort() };
  }
});
CC.daftar('dok.ambil', {
  roles: CC.SEMUA,
  fn: function (ctx, p) {
    var d = CC.peta('Dokumen')[p.id]; CC.wajib(d, 'Dokumen tidak ditemukan.');
    var f = CC.env.ambilBerkas(d.id_drive);
    return { id: d.id, nama: d.nama_berkas, mime: f.mime || d.mime, base64: f.base64, boleh_unduh: d.boleh_unduh === 'ya' || CC.STAF.indexOf(ctx.u.peran) >= 0 };
  }
});
CC.daftar('dok.simpan', {
  roles: CC.STAF, tulis: true,
  pra: function (ctx, p) {
    if (!p.berkas) { CC.wajib(p.id, 'Pilih berkas untuk diunggah.', 'berkas'); return null; }
    CC.cekBerkas(p.berkas, 'Dokumen');
    var id = CC.env.simpanBerkas({ folder: 'DOKUMEN', nama: CC.teks(p.nama_berkas || p.berkas.nama, 120), mime: p.berkas.mime, base64: p.berkas.base64 });
    return { id_drive: id, berkas: [id], ukuran: Math.floor(String(p.berkas.base64).length * 3 / 4), mime: p.berkas.mime };
  },
  fn: function (ctx, p) {
    CC.wajib(CC.teks(p.nama_berkas), 'Nama dokumen wajib diisi.', 'nama_berkas');
    CC.wajib(!p.id_episode || CC.peta('Episode')[p.id_episode], 'Episode tidak ditemukan.', 'id_episode');
    var e = CC.peta('Episode')[p.id_episode] || {};
    var d = { nama_berkas: CC.teks(p.nama_berkas, 120), tag: CC.teks(p.tag, 40) || 'Lainnya', id_episode: p.id_episode || '', id_bab: e.id_bab || p.id_bab || '', boleh_unduh: p.boleh_unduh === 'tidak' ? 'tidak' : 'ya' };
    if (p._pra) { d.id_drive = p._pra.id_drive; d.ukuran = p._pra.ukuran; d.mime = p._pra.mime; }
    if (p.id) {
      var lama = CC.peta('Dokumen')[p.id]; CC.wajib(lama, 'Dokumen tidak ditemukan.');
      if (p._pra && lama.id_drive) CC.env.hapusBerkas(lama.id_drive);
      CC.env.db.update('Dokumen', p.id, d); d.id = p.id;
    } else { d.id = CC.idBaru('DOK'); d.dibuat_pada = CC.sekarang(); CC.env.db.insert('Dokumen', [d]); }
    CC.audit(ctx, 'dokumen.simpan', d.id, { nama: d.nama_berkas, tag: d.tag, boleh_unduh: d.boleh_unduh });
    return CC.dokPublik(CC.peta('Dokumen')[d.id]);
  }
});
CC.daftar('dok.hapus', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    var d = CC.peta('Dokumen')[p.id]; CC.wajib(d, 'Dokumen tidak ditemukan.');
    CC.env.db.hapus('Dokumen', d.id);
    try { if (d.id_drive) CC.env.hapusBerkas(d.id_drive); } catch (e) { }
    CC.audit(ctx, 'dokumen.hapus', d.id, { nama: d.nama_berkas }, p.alasan);
    return { hapus: d.id };
  }
});
