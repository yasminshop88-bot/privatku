/* ==========================================================================
   PrivatKu · Bank Soal & Tes (CBT mini): PG, isian singkat, esai + foto (BERSAMA)
   ========================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {};                                   // aman walau urutan berkas di editor GAS berbeda
CC.daftar = CC.daftar || function (nama, def) { def.nama = nama; CC.A[nama] = def; };
CC.STAF = CC.STAF || ['operator', 'admin'];
CC.SEMUA = CC.SEMUA || ['operator', 'admin', 'murid', 'orang_tua'];

CC.soalPublik = function (s, denganKunci) {
  var o = { id: s.id, tipe: s.tipe, teks: s.teks, pilihan: CC.json(s.pilihan, []), tag_sub_bab: s.tag_sub_bab, id_bab: s.id_bab, bobot: CC.num(s.bobot) || 1 };
  if (denganKunci) { o.kunci = s.kunci; o.pembahasan = s.pembahasan; }
  return o;
};
// Hitung skor (0–100) dan skor per tag sub-bab. nilaiManual: { id_soal: 0..100 } untuk esai.
CC.nilaiTes = function (daftarSoal, jawaban, nilaiManual) {
  jawaban = jawaban || {}; nilaiManual = nilaiManual || {};
  var total = 0, dapat = 0, tag = {}, menunggu = false, detail = [];
  daftarSoal.forEach(function (s) {
    var bobot = CC.num(s.bobot) || 1, benar = CC.cekJawaban(s, jawaban[s.id]), poin;
    if (benar === null) {
      if (nilaiManual[s.id] === undefined || nilaiManual[s.id] === '') { menunggu = true; poin = null; }
      else poin = Math.max(0, Math.min(100, CC.num(nilaiManual[s.id]))) / 100 * bobot;
    } else poin = benar ? bobot : 0;
    var t = s.tag_sub_bab || 'Umum'; tag[t] = tag[t] || { benar: 0, total: 0 };
    if (poin !== null) { total += bobot; dapat += poin; tag[t].total += bobot; tag[t].benar += poin; }
    detail.push({ id_soal: s.id, benar: benar, poin: poin, bobot: bobot });
  });
  Object.keys(tag).forEach(function (k) { tag[k].benar = Math.round(tag[k].benar * 100) / 100; });
  return { skor: total ? Math.round(dapat / total * 1000) / 10 : 0, per_tag: tag, menunggu: menunggu, detail: detail };
};
CC.soalTes = function (t) { var S = CC.peta('Soal'); return CC.daftarId(CC.json(t.daftar_id_soal, null) || t.daftar_id_soal).map(function (id) { return S[id]; }).filter(Boolean); };
CC.tesUntukSiswa = function (t, s) { var sas = CC.daftarId(t.sasaran); return t.status === 'terbit' && (!sas.length || sas.indexOf('semua') >= 0 || sas.indexOf(s.id) >= 0); };

/* ---------- bank soal (staf) ---------- */
CC.daftar('soal.list', {
  roles: CC.STAF,
  fn: function () {
    var B = CC.peta('Mapel_Bab'), tag = {}, soal = CC.urut(CC.env.db.all('Soal'), function (s) { return s.dibuat_pada; }, true).map(function (s) {
      var o = CC.soalPublik(s, true), b = B[s.id_bab] || {}; o.bab = b.bab || ''; o.mapel = b.mapel || ''; tag[s.tag_sub_bab] = 1; return o;
    });
    return { soal: soal, tag: Object.keys(tag).filter(Boolean).sort() };
  }
});
CC.daftar('soal.simpan', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    CC.wajib(['PG', 'isian', 'esai'].indexOf(p.tipe) >= 0, 'Tipe soal tidak valid.', 'tipe');
    CC.wajib(CC.teks(p.teks).length >= 3, 'Teks soal wajib diisi.', 'teks');
    CC.wajib(CC.teks(p.tag_sub_bab), 'Tag sub-bab wajib diisi (dasar analisa otomatis).', 'tag_sub_bab');
    var pilihan = [];
    if (p.tipe === 'PG') {
      pilihan = (p.pilihan || []).map(function (x) { return CC.teks(x, 300); }).filter(Boolean);
      CC.wajib(pilihan.length >= 2 && pilihan.length <= 5, 'Soal pilihan ganda butuh 2–5 pilihan.', 'pilihan');
      CC.wajib(CC.HURUF.indexOf(String(p.kunci).toUpperCase()) >= 0 && CC.HURUF.indexOf(String(p.kunci).toUpperCase()) < pilihan.length, 'Pilih kunci jawaban.', 'kunci');
    } else if (p.tipe === 'isian') CC.wajib(CC.teks(p.kunci), 'Isi kunci jawaban (pisahkan dengan | bila lebih dari satu).', 'kunci');
    var d = { tipe: p.tipe, teks: CC.teks(p.teks, 2000), pilihan: JSON.stringify(pilihan), kunci: p.tipe === 'PG' ? String(p.kunci).toUpperCase() : CC.teks(p.kunci, 300), pembahasan: CC.teks(p.pembahasan, 2000), tag_sub_bab: CC.teks(p.tag_sub_bab, 40), id_bab: p.id_bab || '', mode: '', batas_waktu: '', bobot: CC.num(p.bobot) || 1 };
    if (p.id) { CC.wajib(CC.peta('Soal')[p.id], 'Soal tidak ditemukan.'); CC.env.db.update('Soal', p.id, d); d.id = p.id; }
    else { d.id = CC.idBaru('SOL'); d.dibuat_pada = CC.sekarang(); CC.env.db.insert('Soal', [d]); }
    CC.audit(ctx, 'soal.simpan', d.id, { tipe: d.tipe, tag: d.tag_sub_bab });
    return CC.soalPublik(d, true);
  }
});
CC.daftar('soal.hapus', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    CC.wajib(CC.peta('Soal')[p.id], 'Soal tidak ditemukan.');
    var dipakai = CC.env.db.all('Tes').filter(function (t) { return CC.daftarId(CC.json(t.daftar_id_soal, null) || t.daftar_id_soal).indexOf(p.id) >= 0; });
    CC.wajib(!dipakai.length, 'Soal masih dipakai di tes: ' + dipakai.map(function (t) { return t.judul; }).join(', '));
    CC.env.db.hapus('Soal', p.id); CC.audit(ctx, 'soal.hapus', p.id);
    return { hapus: p.id };
  }
});

/* ---------- tes ---------- */
CC.daftar('tes.list', {
  roles: CC.SEMUA,
  fn: function (ctx, p) {
    var s = CC.siswaDiizinkan(ctx, p.id_siswa, false), H = CC.kelompok('Hasil_Tes', 'id_tes'), B = CC.peta('Mapel_Bab');
    var tes = CC.urut(CC.env.db.all('Tes'), function (t) { return t.dibuat_pada; }, true);
    if (s) tes = tes.filter(function (t) { return CC.tesUntukSiswa(t, s) || (H[t.id] || []).some(function (h) { return h.id_siswa === s.id; }); });
    return {
      tes: tes.map(function (t) {
        var hs = (H[t.id] || []).filter(function (h) { return h.status !== 'berjalan'; }), b = B[t.id_bab] || {};
        var o = { id: t.id, judul: t.judul, mode: t.mode, durasi_menit: CC.num(t.durasi_menit), jumlah_soal: CC.soalTes(t).length, status: t.status, mapel: b.mapel || '', bab: b.bab || '', id_bab: t.id_bab, sasaran: t.sasaran, daftar_id_soal: CC.daftarId(CC.json(t.daftar_id_soal, null) || t.daftar_id_soal), dibuat_pada: t.dibuat_pada };
        if (s) {
          var milik = CC.urut(hs.filter(function (h) { return h.id_siswa === s.id; }), function (h) { return h.waktu; }, true);
          o.hasil = milik.map(function (h) { return { id: h.id, skor: CC.num(h.skor), status: h.status, waktu: h.waktu }; });
        } else {
          var dinilai = hs.filter(function (h) { return h.status === 'dinilai'; });
          o.peserta = hs.length; o.menunggu_nilai = hs.length - dinilai.length;
          o.rata = dinilai.length ? Math.round(dinilai.reduce(function (a, h) { return a + CC.num(h.skor); }, 0) / dinilai.length) : null;
        }
        return o;
      }), id_siswa: s ? s.id : ''
    };
  }
});
CC.daftar('tes.simpan', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    CC.wajib(CC.teks(p.judul), 'Judul tes wajib diisi.', 'judul');
    var ids = CC.daftarId(p.daftar_id_soal), S = CC.peta('Soal');
    CC.wajib(ids.length > 0, 'Pilih minimal satu soal.', 'daftar_id_soal');
    ids.forEach(function (id) { CC.wajib(S[id], 'Ada soal yang sudah dihapus. Muat ulang daftar soal.'); });
    CC.wajib(p.mode === 'latihan' || p.mode === 'ujian', 'Pilih mode latihan atau ujian.', 'mode');
    CC.wajib(p.mode !== 'ujian' || CC.num(p.durasi_menit) > 0, 'Mode ujian butuh durasi (menit).', 'durasi_menit');
    var d = { judul: CC.teks(p.judul, 120), daftar_id_soal: ids.join(','), mode: p.mode, durasi_menit: CC.num(p.durasi_menit), id_bab: p.id_bab || '', status: p.status === 'terbit' ? 'terbit' : 'draf', sasaran: CC.daftarId(p.sasaran).join(',') || 'semua' };
    if (p.id) { CC.wajib(CC.peta('Tes')[p.id], 'Tes tidak ditemukan.'); CC.env.db.update('Tes', p.id, d); d.id = p.id; }
    else { d.id = CC.idBaru('TES'); d.dibuat_pada = CC.sekarang(); CC.env.db.insert('Tes', [d]); }
    CC.audit(ctx, 'tes.simpan', d.id, { judul: d.judul, status: d.status });
    return d;
  }
});
CC.daftar('tes.hapus', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    CC.wajib(CC.peta('Tes')[p.id], 'Tes tidak ditemukan.');
    CC.wajib(!(CC.kelompok('Hasil_Tes', 'id_tes')[p.id] || []).length, 'Tes sudah punya hasil. Ubah status menjadi Draf untuk menyembunyikannya.');
    CC.env.db.hapus('Tes', p.id); CC.audit(ctx, 'tes.hapus', p.id, null, p.alasan);
    return { hapus: p.id };
  }
});

CC.daftar('tes.soal', {
  roles: ['operator', 'admin', 'murid'],
  fn: function (ctx, p) {
    var t = CC.peta('Tes')[p.id]; CC.wajib(t, 'Tes tidak ditemukan.');
    var staf = CC.STAF.indexOf(ctx.u.peran) >= 0, berjalan = null;
    if (!staf) {
      var s = CC.siswaDiizinkan(ctx, null, true);
      CC.wajib(CC.tesUntukSiswa(t, s), 'Tes ini tidak tersedia untuk Anda.');
      var milik = (CC.kelompok('Hasil_Tes', 'id_tes')[t.id] || []).filter(function (h) { return h.id_siswa === s.id; });
      if (t.mode === 'ujian') {
        var selesai = milik.filter(function (h) { return h.status !== 'berjalan'; })[0];
        if (selesai) throw CC.galat('SUDAH', 'Ujian ini sudah Anda kerjakan.', { id_hasil: selesai.id });
        berjalan = milik.filter(function (h) { return h.status === 'berjalan'; })[0] || null;
      }
    }
    var latihan = t.mode === 'latihan';
    return {
      tes: { id: t.id, judul: t.judul, mode: t.mode, durasi_menit: CC.num(t.durasi_menit) },
      soal: CC.soalTes(t).map(function (x) { return CC.soalPublik(x, latihan || staf); }),
      berjalan: berjalan ? { id: berjalan.id, mulai: berjalan.mulai } : null, uji_coba: staf
    };
  }
});
// Ujian: catat waktu mulai di server (timer tidak bisa diakali dengan muat ulang)
CC.daftar('tes.mulai', {
  roles: ['murid'], tulis: true,
  fn: function (ctx, p) {
    var t = CC.peta('Tes')[p.id], s = CC.siswaDiizinkan(ctx, null, true);
    CC.wajib(t && CC.tesUntukSiswa(t, s), 'Tes tidak tersedia.');
    if (t.mode !== 'ujian') return { mulai: CC.sekarang() };
    var milik = (CC.kelompok('Hasil_Tes', 'id_tes')[t.id] || []).filter(function (h) { return h.id_siswa === s.id; });
    CC.wajib(!milik.some(function (h) { return h.status !== 'berjalan'; }), 'Ujian ini sudah Anda kerjakan.');
    var ada = milik[0];
    if (ada) return { id_hasil: ada.id, mulai: ada.mulai };
    var row = { id: CC.idBaru('HSL'), id_siswa: s.id, id_tes: t.id, skor: '', skor_per_tag: '', jawaban: '', jawaban_foto_id: '', nilai_manual: '', status: 'berjalan', mulai: CC.sekarang(), waktu: '', durasi_detik: '' };
    CC.env.db.insert('Hasil_Tes', [row]);
    return { id_hasil: row.id, mulai: row.mulai };
  }
});
CC.daftar('tes.kirim', {
  roles: ['operator', 'admin', 'murid'], tulis: true,
  pra: function (ctx, p) {
    var foto = p.foto || {}, ids = {}, semua = [];
    if (CC.STAF.indexOf(ctx.u.peran) >= 0) return null;                 // uji coba admin: tanpa unggah
    Object.keys(foto).slice(0, 10).forEach(function (k) {
      CC.cekBerkas(foto[k], 'Foto jawaban');
      var id = CC.env.simpanBerkas({ folder: 'JAWABAN', nama: 'jawaban-' + k + '-' + CC.nowMs() + '.jpg', mime: foto[k].mime, base64: foto[k].base64 });
      ids[k] = id; semua.push(id);
    });
    return { foto: ids, berkas: semua };
  },
  fn: function (ctx, p) {
    var t = CC.peta('Tes')[p.id_tes]; CC.wajib(t, 'Tes tidak ditemukan.');
    var soal = CC.soalTes(t), jawaban = {}, staf = CC.STAF.indexOf(ctx.u.peran) >= 0;
    soal.forEach(function (s) { var v = (p.jawaban || {})[s.id]; if (v !== undefined && v !== null && v !== '') jawaban[s.id] = CC.teks(v, 3000); });
    var n = CC.nilaiTes(soal, jawaban, {}), now = CC.sekarang();
    var review = soal.map(function (s, i) { var o = CC.soalPublik(s, true); o.jawaban = jawaban[s.id] || ''; o.benar = n.detail[i].benar; return o; });
    if (staf) return { uji_coba: true, skor: n.skor, per_tag: n.per_tag, menunggu: n.menunggu, review: review };
    var s = CC.siswaDiizinkan(ctx, null, true);
    CC.wajib(CC.tesUntukSiswa(t, s), 'Tes ini tidak tersedia untuk Anda.');
    var milik = (CC.kelompok('Hasil_Tes', 'id_tes')[t.id] || []).filter(function (h) { return h.id_siswa === s.id; });
    var berjalan = milik.filter(function (h) { return h.status === 'berjalan'; })[0];
    if (t.mode === 'ujian') CC.wajib(!milik.some(function (h) { return h.status !== 'berjalan'; }), 'Ujian ini sudah Anda kerjakan.');
    var mulai = berjalan ? berjalan.mulai : (p.mulai && !isNaN(CC.parse(p.mulai)) ? p.mulai : now);
    var durasi = Math.max(0, Math.round((CC.nowMs() - CC.parse(mulai)) / 1000));
    var row = {
      skor: n.skor, skor_per_tag: JSON.stringify(n.per_tag), jawaban: JSON.stringify(jawaban), jawaban_foto_id: JSON.stringify(p._pra ? p._pra.foto : {}),
      nilai_manual: '', status: n.menunggu ? 'menunggu_nilai' : 'dinilai', mulai: mulai, waktu: now, durasi_detik: durasi
    };
    var id;
    if (berjalan) { CC.env.db.update('Hasil_Tes', berjalan.id, row); id = berjalan.id; }
    else { id = CC.idBaru('HSL'); CC.env.db.insert('Hasil_Tes', [Object.assign({ id: id, id_siswa: s.id, id_tes: t.id }, row)]); }
    if (!n.menunggu) CC.waKejadian('WA_HASIL_TES', 'TPL_HASIL_TES', s, { judul: t.judul, skor: n.skor }, 'HASIL|' + id);
    return { id_hasil: id, skor: n.skor, per_tag: n.per_tag, menunggu: n.menunggu, review: t.mode === 'latihan' || !n.menunggu ? review : [] };
  }
});

/* ---------- hasil & penilaian ---------- */
CC.hasilDiizinkan = function (ctx, id) {
  var h = CC.peta('Hasil_Tes')[id]; CC.wajib(h, 'Hasil tidak ditemukan.');
  CC.siswaDiizinkan(ctx, h.id_siswa, true);
  return h;
};
CC.daftar('hasil.detail', {
  roles: CC.SEMUA,
  fn: function (ctx, p) {
    var h = CC.hasilDiizinkan(ctx, p.id), t = CC.peta('Tes')[h.id_tes] || {}, j = CC.json(h.jawaban, {}), foto = CC.json(h.jawaban_foto_id, {}), nm = CC.json(h.nilai_manual, {});
    var soal = CC.soalTes(t), n = CC.nilaiTes(soal, j, nm);
    return {
      hasil: { id: h.id, skor: CC.num(h.skor), status: h.status, waktu: h.waktu, durasi_detik: CC.num(h.durasi_detik), per_tag: CC.json(h.skor_per_tag, {}), siswa: CC.namaSiswa(h.id_siswa), id_siswa: h.id_siswa },
      tes: { id: t.id, judul: t.judul, mode: t.mode },
      review: soal.map(function (s, i) { var o = CC.soalPublik(s, true); o.jawaban = j[s.id] || ''; o.benar = n.detail[i].benar; o.ada_foto = !!foto[s.id]; o.nilai_manual = nm[s.id] === undefined ? '' : nm[s.id]; return o; })
    };
  }
});
CC.daftar('hasil.foto', {
  roles: CC.SEMUA,
  fn: function (ctx, p) {
    var h = CC.hasilDiizinkan(ctx, p.id), id = CC.json(h.jawaban_foto_id, {})[p.id_soal];
    CC.wajib(id, 'Foto jawaban tidak ada.');
    return CC.env.ambilBerkas(id);
  }
});
CC.daftar('hasil.list', {
  roles: CC.STAF,
  fn: function (ctx, p) {
    var T = CC.peta('Tes');
    var rows = CC.env.db.all('Hasil_Tes').filter(function (h) { return h.status !== 'berjalan' && (!p.status || h.status === p.status); });
    return { hasil: CC.urut(rows, function (h) { return h.waktu; }, true).slice(0, 300).map(function (h) { return { id: h.id, siswa: CC.namaSiswa(h.id_siswa), id_siswa: h.id_siswa, tes: (T[h.id_tes] || {}).judul || '', skor: CC.num(h.skor), status: h.status, waktu: h.waktu }; }) };
  }
});
CC.daftar('hasil.nilai', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    var h = CC.peta('Hasil_Tes')[p.id]; CC.wajib(h, 'Hasil tidak ditemukan.');
    var t = CC.peta('Tes')[h.id_tes], soal = CC.soalTes(t), nm = CC.json(h.nilai_manual, {});
    Object.keys(p.nilai || {}).forEach(function (k) { var v = p.nilai[k]; if (v !== '' && v != null) { CC.wajib(CC.num(v) >= 0 && CC.num(v) <= 100, 'Nilai esai 0–100.'); nm[k] = CC.num(v); } });
    var n = CC.nilaiTes(soal, CC.json(h.jawaban, {}), nm);
    CC.env.db.update('Hasil_Tes', h.id, { nilai_manual: JSON.stringify(nm), skor: n.skor, skor_per_tag: JSON.stringify(n.per_tag), status: n.menunggu ? 'menunggu_nilai' : 'dinilai' });
    CC.audit(ctx, 'hasil.nilai', h.id, { skor: n.skor });
    if (!n.menunggu) { var s = CC.peta('Siswa')[h.id_siswa]; if (s) CC.waKejadian('WA_HASIL_TES', 'TPL_HASIL_TES', s, { judul: t.judul, skor: n.skor }, 'HASIL|' + h.id); }
    return { id: h.id, skor: n.skor, status: n.menunggu ? 'menunggu_nilai' : 'dinilai' };
  }
});
CC.daftar('hasil.hapus', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    var h = CC.peta('Hasil_Tes')[p.id]; CC.wajib(h, 'Hasil tidak ditemukan.');
    CC.env.db.hapus('Hasil_Tes', h.id); CC.audit(ctx, 'hasil.hapus', h.id, { siswa: CC.namaSiswa(h.id_siswa) }, p.alasan);
    return { hapus: h.id };
  }
});
