/* ==========================================================================
   PrivatKu · Tagihan bulanan & pembayaran (pola gas-tagihan-pembayaran) (BERSAMA)
   1 baris = 1 siswa × 1 periode · terbit banyak bulan sekali klik · 1 bukti → banyak tagihan
   verifikasi semua-atau-tidak · kwitansi bernomor + QR HMAC · pengingat WA H-0
   ========================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {};                                   // aman walau urutan berkas di editor GAS berbeda
CC.daftar = CC.daftar || function (nama, def) { def.nama = nama; CC.A[nama] = def; };
CC.STAF = CC.STAF || ['operator', 'admin'];
CC.SEMUA = CC.SEMUA || ['operator', 'admin', 'murid', 'orang_tua'];
CC.ST = { BELUM: 'Belum Bayar', TUNGGU: 'Menunggu Verifikasi', LUNAS: 'Lunas', TELAT: 'Terlambat', BATAL: 'Batal', GRATIS: 'Gratis' };

CC.statusTagihan = function (t) {
  if (t.status === CC.ST.BELUM && t.jatuh_tempo && t.jatuh_tempo < CC.hariIni()) return CC.ST.TELAT;
  return t.status;
};
CC.bisaDibayar = function (t) { var s = CC.statusTagihan(t); return s === CC.ST.BELUM || s === CC.ST.TELAT; };
CC.tagihanPublik = function (t) {
  return { id: t.id, id_siswa: t.id_siswa, siswa: CC.namaSiswa(t.id_siswa), periode: t.periode, label: CC.labelPeriode(t.periode), nama_tagihan: t.nama_tagihan, nominal_asal: CC.num(t.nominal_asal), potongan: CC.num(t.potongan), nominal: CC.num(t.nominal), alasan_potongan: t.alasan_potongan, status: CC.statusTagihan(t), jatuh_tempo: t.jatuh_tempo, no_kwitansi: t.no_kwitansi, id_pembayaran: t.id_pembayaran, lunas_pada: t.lunas_pada, kelebihan: CC.num(t.kelebihan), alasan_batal: t.alasan_batal };
};
CC.pembayaranPublik = function (b) {
  return { id: b.id, id_tagihan: CC.daftarId(b.id_tagihan), id_siswa: b.id_siswa, siswa: CC.namaSiswa(b.id_siswa), tanggal_bayar: b.tanggal_bayar, nominal: CC.num(b.nominal), status: b.status, catatan: b.catatan, no_kwitansi: b.no_kwitansi, ada_pdf: !!b.id_kwitansi_drive, dikirim_oleh: b.dikirim_oleh, dibuat_pada: b.dibuat_pada, waktu_verifikasi: b.waktu_verifikasi, diverifikasi_oleh: b.diverifikasi_oleh };
};
CC.jatuhTempo = function (periode) { var h = Math.min(28, Math.max(1, CC.num(CC.set('JATUH_TEMPO_HARI')) || 10)); return periode + '-' + CC.pad(h); };

/* ---------- potongan / beasiswa (diterapkan saat terbit, riwayat tersimpan) ---------- */
CC.potonganUntuk = function (s, periode, nominal) {
  var total = 0, alasan = [];
  (CC.kelompok('Potongan', 'id_siswa')[s.id] || []).forEach(function (p) {
    if (p.aktif === 'tidak') return;
    if (p.mulai && periode < p.mulai) return;
    if (p.sampai && periode > p.sampai) return;
    var v = p.tipe === 'gratis' ? nominal : p.tipe === 'persen' ? Math.round(nominal * CC.num(p.nilai) / 100) : CC.num(p.nilai);
    total += v; alasan.push(p.alasan || p.tipe);
  });
  return { potongan: Math.min(nominal, total), alasan: alasan.join('; ') };
};
CC.calonTagihan = function (periode, idSiswa) {
  var sudah = {}, P = CC.peta('Paket_Les');
  CC.env.db.all('Tagihan').forEach(function (t) { if (t.status !== CC.ST.BATAL) sudah[t.id_siswa + '|' + t.periode] = t.id; });
  var siswa = CC.env.db.all('Siswa').filter(function (s) { return s.status_aktif !== 'nonaktif' && (!idSiswa || idSiswa.indexOf(s.id) >= 0); });
  var out = [];
  siswa.forEach(function (s) {
    var pk = P[s.id_paket];
    var row = { id_siswa: s.id, siswa: s.nama, periode: periode, paket: pk ? pk.nama : '', nominal_asal: pk ? CC.num(pk.harga_bulanan) : 0 };
    if (sudah[s.id + '|' + periode]) { row.lewati = 'Sudah ada tagihan'; out.push(row); return; }
    if (!pk || !CC.num(pk.harga_bulanan)) { row.lewati = 'Belum punya paket les'; out.push(row); return; }
    if (s.tanggal_mulai && String(s.tanggal_mulai).slice(0, 7) > periode) { row.lewati = 'Mulai les setelah periode ini'; out.push(row); return; }
    var pt = CC.potonganUntuk(s, periode, row.nominal_asal);
    row.potongan = pt.potongan; row.alasan_potongan = pt.alasan; row.nominal = row.nominal_asal - pt.potongan;
    out.push(row);
  });
  return out;
};
// Dipakai aksi admin & pemicu bulanan. Kembalikan { dibuat, dilewati }.
CC.terbitkanTagihan = function (ctx, periodeList, idSiswa) {
  var rows = [], lewat = 0, now = CC.sekarang();
  periodeList.forEach(function (pr) {
    CC.calonTagihan(pr, idSiswa).forEach(function (c) {
      if (c.lewati) { lewat++; return; }
      rows.push({
        id: CC.idBaru('TGH'), id_siswa: c.id_siswa, periode: pr, nama_tagihan: 'Les privat ' + CC.labelPeriode(pr) + (c.paket ? ' · ' + c.paket : ''),
        nominal_asal: c.nominal_asal, potongan: c.potongan, nominal: c.nominal, alasan_potongan: c.alasan_potongan,
        status: c.nominal > 0 ? CC.ST.BELUM : CC.ST.GRATIS, jatuh_tempo: CC.jatuhTempo(pr), no_kwitansi: '', id_pembayaran: '',
        terbit_pada: now, lunas_pada: '', alasan_batal: '', kelebihan: 0, diterbitkan_oleh: (ctx.u && ctx.u.nama) || 'Sistem (otomatis)'
      });
    });
  });
  if (rows.length) CC.env.db.insert('Tagihan', rows);
  return { dibuat: rows.length, dilewati: lewat, nominal: rows.reduce(function (a, r) { return a + r.nominal; }, 0) };
};

/* ---------- murid / orang tua ---------- */
CC.daftar('tagihan.saya', {
  roles: CC.SEMUA,
  fn: function (ctx, p) {
    var s = CC.siswaDiizinkan(ctx, p.id_siswa, true), tahun = CC.hariIni().slice(0, 4);
    var tg = CC.urut((CC.kelompok('Tagihan', 'id_siswa')[s.id] || []).filter(function (t) { return t.status !== CC.ST.BATAL; }), function (t) { return t.periode; }, true).map(CC.tagihanPublik);
    var r = { tertunggak: 0, n_tertunggak: 0, n_telat: 0, menunggu: 0, n_menunggu: 0, lunas: 0, n_lunas: 0 };
    tg.forEach(function (t) {
      if (t.status === CC.ST.BELUM || t.status === CC.ST.TELAT) { r.tertunggak += t.nominal; r.n_tertunggak++; if (t.status === CC.ST.TELAT) r.n_telat++; }
      if (t.status === CC.ST.TUNGGU) { r.menunggu += t.nominal; r.n_menunggu++; }
      if (t.status === CC.ST.LUNAS && String(t.lunas_pada).slice(0, 4) === tahun) { r.lunas += t.nominal; r.n_lunas++; }
    });
    var bayar = CC.urut((CC.kelompok('Pembayaran', 'id_siswa')[s.id] || []), function (b) { return b.dibuat_pada; }, true).slice(0, 30).map(CC.pembayaranPublik);
    return { id_siswa: s.id, siswa: s.nama, tagihan: tg, ringkas: r, pembayaran: bayar, rekening: CC.set('REKENING'), tahun: tahun };
  }
});

CC.daftar('bayar.kirim', {
  roles: CC.SEMUA, tulis: true,
  pra: function (ctx, p) {
    CC.cekBerkas(p.bukti, 'Bukti transfer');
    var id = CC.env.simpanBerkas({ folder: 'BUKTI', nama: 'bukti-' + CC.fmt(CC.nowMs(), 'yyyyMMdd-HHmmss') + '.' + CC.MIME_OK[p.bukti.mime], mime: p.bukti.mime, base64: p.bukti.base64 });
    return { id_bukti: id, berkas: [id] };
  },
  fn: function (ctx, p) {
    var ids = CC.daftarId(p.id_tagihan), T = CC.peta('Tagihan');
    CC.wajib(ids.length > 0, 'Pilih minimal satu tagihan.', 'id_tagihan');
    var tg = ids.map(function (id) { var t = T[id]; CC.wajib(t, 'Tagihan tidak ditemukan.'); return t; });
    var idSiswa = tg[0].id_siswa;
    CC.wajib(tg.every(function (t) { return t.id_siswa === idSiswa; }), 'Satu bukti hanya untuk tagihan satu siswa.');
    CC.siswaDiizinkan(ctx, idSiswa, true);
    tg.forEach(function (t) { CC.wajib(CC.bisaDibayar(t), 'Tagihan ' + CC.labelPeriode(t.periode) + ' berstatus ' + CC.statusTagihan(t) + '.'); });
    var total = tg.reduce(function (a, t) { return a + CC.num(t.nominal); }, 0), nominal = Math.round(CC.num(p.nominal));
    CC.wajib(nominal > 0, 'Nominal transfer harus angka positif.', 'nominal');
    CC.wajib(nominal >= total, 'Nominal transfer (' + CC.rupiah(nominal) + ') kurang dari total tagihan terpilih (' + CC.rupiah(total) + ').', 'nominal');
    CC.wajib(!isNaN(CC.parse(p.tanggal_bayar)) && String(p.tanggal_bayar).slice(0, 10) <= CC.hariIni(), 'Tanggal transfer tidak valid.', 'tanggal_bayar');
    var row = { id: CC.idBaru('PBY'), id_tagihan: ids.join(','), id_siswa: idSiswa, tanggal_bayar: String(p.tanggal_bayar).slice(0, 10), nominal: nominal, id_bukti_drive: p._pra.id_bukti, status: 'menunggu', catatan: CC.teks(p.catatan, 300), diverifikasi_oleh: '', waktu_verifikasi: '', no_kwitansi: '', id_kwitansi_drive: '', dikirim_oleh: ctx.u.nama, dibuat_pada: CC.sekarang() };
    CC.env.db.insert('Pembayaran', [row]);
    tg.forEach(function (t) { CC.env.db.update('Tagihan', t.id, { status: CC.ST.TUNGGU, id_pembayaran: row.id }); });
    if (CC.STAF.indexOf(ctx.u.peran) >= 0) CC.audit(ctx, 'bayar.kirim', row.id, { siswa: CC.namaSiswa(idSiswa), nominal: nominal, tagihan: ids });
    return { id: row.id, total: total, nominal: nominal };
  }
});

CC.daftar('bayar.bukti', {
  roles: CC.SEMUA,
  fn: function (ctx, p) {
    var b = CC.peta('Pembayaran')[p.id]; CC.wajib(b, 'Pembayaran tidak ditemukan.');
    CC.siswaDiizinkan(ctx, b.id_siswa, true);
    return CC.env.ambilBerkas(b.id_bukti_drive);
  }
});

/* ---------- staf ---------- */
CC.daftar('tagihan.admin', {
  roles: CC.STAF,
  fn: function (ctx, p) {
    var tg = CC.env.db.all('Tagihan').filter(function (t) { return t.status !== CC.ST.BATAL || p.status === CC.ST.BATAL; }).map(CC.tagihanPublik);
    if (p.periode) tg = tg.filter(function (t) { return t.periode === p.periode; });
    if (p.status) tg = tg.filter(function (t) { return t.status === p.status; });
    var r = { tertunggak: 0, n_tertunggak: 0, n_telat: 0, menunggu: 0, n_menunggu: 0, lunas_bulan: 0, n_lunas_bulan: 0 }, bln = CC.periodeIni();
    CC.env.db.all('Tagihan').forEach(function (t0) {
      var t = CC.tagihanPublik(t0);
      if (t.status === CC.ST.BELUM || t.status === CC.ST.TELAT) { r.tertunggak += t.nominal; r.n_tertunggak++; if (t.status === CC.ST.TELAT) r.n_telat++; }
      if (t.status === CC.ST.TUNGGU) { r.menunggu += t.nominal; r.n_menunggu++; }
      if (t.status === CC.ST.LUNAS && String(t.lunas_pada).slice(0, 7) === bln) { r.lunas_bulan += t.nominal; r.n_lunas_bulan++; }
    });
    var periode = {}; CC.env.db.all('Tagihan').forEach(function (t) { periode[t.periode] = 1; });
    return { tagihan: CC.urut(tg, function (t) { return t.periode + '|' + t.siswa; }, true).slice(0, 600), ringkas: r, periode: Object.keys(periode).sort().reverse(), antrean: CC.env.db.all('Pembayaran').filter(function (b) { return b.status === 'menunggu'; }).length };
  }
});
CC.daftar('tagihan.calon', {
  roles: CC.STAF,
  fn: function (ctx, p) {
    var pr = CC.daftarId(p.periode).filter(CC.periodeValid);
    CC.wajib(pr.length > 0 && pr.length <= 12, 'Pilih 1–12 bulan.', 'periode');
    var out = []; pr.forEach(function (x) { out = out.concat(CC.calonTagihan(x, p.id_siswa && p.id_siswa.length ? CC.daftarId(p.id_siswa) : null)); });
    return { calon: out };
  }
});
CC.daftar('tagihan.terbit', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    var pr = CC.daftarId(p.periode).filter(CC.periodeValid);
    CC.wajib(pr.length > 0 && pr.length <= 12, 'Pilih 1–12 bulan.', 'periode');
    var ids = p.id_siswa && p.id_siswa !== 'semua' && CC.daftarId(p.id_siswa).length ? CC.daftarId(p.id_siswa) : null;
    var h = CC.terbitkanTagihan(ctx, pr, ids);
    CC.audit(ctx, 'tagihan.terbit', pr.join(','), { siswa: ids ? ids.length : 'semua', dibuat: h.dibuat, dilewati: h.dilewati }, p.alasan);
    return h;
  }
});
CC.daftar('tagihan.batal', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    var t = CC.peta('Tagihan')[p.id]; CC.wajib(t, 'Tagihan tidak ditemukan.');
    CC.wajib(CC.teks(p.alasan).length >= 5, 'Alasan pembatalan wajib diisi.', 'alasan');
    var st = CC.statusTagihan(t);
    CC.wajib(st === CC.ST.BELUM || st === CC.ST.TELAT || st === CC.ST.GRATIS, 'Hanya tagihan yang belum dibayar yang bisa dibatalkan (status sekarang: ' + st + ').');
    CC.env.db.update('Tagihan', t.id, { status: CC.ST.BATAL, alasan_batal: CC.teks(p.alasan, 300) });
    CC.audit(ctx, 'tagihan.batal', t.id, { siswa: CC.namaSiswa(t.id_siswa), periode: t.periode, nominal: t.nominal }, p.alasan);
    return { id: t.id, status: CC.ST.BATAL };
  }
});
CC.daftar('tagihan.ubah', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    var t = CC.peta('Tagihan')[p.id]; CC.wajib(t, 'Tagihan tidak ditemukan.');
    CC.wajib(CC.bisaDibayar(t) || t.status === CC.ST.GRATIS, 'Hanya tagihan yang belum dibayar yang bisa diubah.');
    CC.wajib(CC.teks(p.alasan).length >= 5, 'Alasan perubahan wajib diisi.', 'alasan');
    var pot = Math.round(CC.num(p.potongan)), asal = CC.num(t.nominal_asal);
    CC.wajib(pot >= 0 && pot <= asal, 'Potongan antara 0 dan ' + CC.rupiah(asal) + '.', 'potongan');
    var nominal = asal - pot, jt = p.jatuh_tempo && !isNaN(CC.parse(p.jatuh_tempo)) ? String(p.jatuh_tempo).slice(0, 10) : t.jatuh_tempo;
    CC.env.db.update('Tagihan', t.id, { potongan: pot, nominal: nominal, alasan_potongan: CC.teks(p.alasan, 200), status: nominal > 0 ? CC.ST.BELUM : CC.ST.GRATIS, jatuh_tempo: jt });
    CC.audit(ctx, 'tagihan.ubah', t.id, { siswa: CC.namaSiswa(t.id_siswa), periode: t.periode, dari: t.nominal, ke: nominal, jatuh_tempo: jt }, p.alasan);
    return { id: t.id, nominal: nominal };
  }
});

CC.daftar('potongan.list', {
  roles: CC.STAF,
  fn: function () { return { potongan: CC.env.db.all('Potongan').map(function (x) { var o = Object.assign({}, x); o.siswa = CC.namaSiswa(x.id_siswa); o.nilai = CC.num(x.nilai); return o; }) }; }
});
CC.daftar('potongan.simpan', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    CC.wajib(CC.peta('Siswa')[p.id_siswa], 'Pilih siswa.', 'id_siswa');
    CC.wajib(['persen', 'nominal', 'gratis'].indexOf(p.tipe) >= 0, 'Pilih tipe potongan.', 'tipe');
    CC.wajib(p.tipe === 'gratis' || CC.num(p.nilai) > 0, 'Nilai potongan harus angka positif.', 'nilai');
    CC.wajib(p.tipe !== 'persen' || CC.num(p.nilai) <= 100, 'Persen maksimal 100.', 'nilai');
    CC.wajib(!p.mulai || CC.periodeValid(p.mulai), 'Periode mulai yyyy-MM.', 'mulai');
    CC.wajib(!p.sampai || CC.periodeValid(p.sampai), 'Periode sampai yyyy-MM.', 'sampai');
    CC.wajib(CC.teks(p.alasan).length >= 3, 'Tulis alasan (mis. Beasiswa prestasi).', 'alasan');
    var d = { id_siswa: p.id_siswa, tipe: p.tipe, nilai: p.tipe === 'gratis' ? 0 : CC.num(p.nilai), mulai: p.mulai || '', sampai: p.sampai || '', alasan: CC.teks(p.alasan, 120), aktif: p.aktif === 'tidak' ? 'tidak' : 'ya' };
    if (p.id) { CC.wajib(CC.peta('Potongan')[p.id], 'Potongan tidak ditemukan.'); CC.env.db.update('Potongan', p.id, d); d.id = p.id; }
    else { d.id = CC.idBaru('POT'); d.dibuat_oleh = ctx.u.nama; d.dibuat_pada = CC.sekarang(); CC.env.db.insert('Potongan', [d]); }
    CC.audit(ctx, 'potongan.simpan', d.id, Object.assign({ siswa: CC.namaSiswa(d.id_siswa) }, d), d.alasan);
    return d;
  }
});

CC.daftar('bayar.antrean', {
  roles: CC.STAF,
  fn: function () {
    var T = CC.peta('Tagihan');
    return {
      antrean: CC.urut(CC.env.db.all('Pembayaran').filter(function (b) { return b.status === 'menunggu'; }), function (b) { return b.dibuat_pada; }).map(function (b) {
        var o = CC.pembayaranPublik(b); o.tagihan = o.id_tagihan.map(function (id) { return T[id] ? CC.tagihanPublik(T[id]) : null; }).filter(Boolean);
        o.total = o.tagihan.reduce(function (a, t) { return a + t.nominal; }, 0); return o;
      }),
      riwayat: CC.urut(CC.env.db.all('Pembayaran').filter(function (b) { return b.status !== 'menunggu'; }), function (b) { return b.waktu_verifikasi; }, true).slice(0, 40).map(CC.pembayaranPublik)
    };
  }
});

CC.nomorKwitansi = function () { var th = CC.hariIni().slice(0, 4); return 'KW-' + th + '-' + CC.pad(CC.env.seq('KWITANSI_' + th), 6); };
CC.tandaQR = function (no) { return CC.env.hmac(no, 'qr').slice(0, 12); };

CC.daftar('bayar.verifikasi', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    var b = CC.peta('Pembayaran')[p.id]; CC.wajib(b, 'Pembayaran tidak ditemukan.');
    CC.wajib(b.status === 'menunggu', 'Bukti ini sudah diproses (' + b.status + ').');
    var T = CC.peta('Tagihan'), tg = CC.daftarId(b.id_tagihan).map(function (id) { return T[id]; }).filter(Boolean), now = CC.sekarang();
    var s = CC.peta('Siswa')[b.id_siswa] || { id: b.id_siswa }, label = tg.map(function (t) { return CC.labelPeriode(t.periode); }).join(', ');
    if (!p.setuju) {                                                    // tolak: semua kembali Belum Bayar
      CC.wajib(CC.teks(p.catatan).length >= 3, 'Tulis alasan penolakan agar orang tua tahu yang harus diperbaiki.', 'catatan');
      CC.env.db.update('Pembayaran', b.id, { status: 'ditolak', catatan: CC.teks(p.catatan, 300), diverifikasi_oleh: ctx.u.nama, waktu_verifikasi: now });
      tg.forEach(function (t) { if (t.status === CC.ST.TUNGGU) CC.env.db.update('Tagihan', t.id, { status: CC.ST.BELUM, id_pembayaran: '' }); });
      CC.audit(ctx, 'bayar.tolak', b.id, { siswa: s.nama, nominal: b.nominal, tagihan: label }, p.catatan);
      CC.waKejadian('WA_BAYAR', 'TPL_BAYAR_TOLAK', s, { periode: label, catatan: CC.teks(p.catatan, 300) }, 'TOLAK|' + b.id);
      return { id: b.id, status: 'ditolak' };
    }
    tg.forEach(function (t) { CC.wajib(t.status === CC.ST.TUNGGU && t.id_pembayaran === b.id, 'Tagihan ' + CC.labelPeriode(t.periode) + ' tidak lagi menunggu verifikasi bukti ini.'); });
    var no = CC.nomorKwitansi(), total = tg.reduce(function (a, t) { return a + CC.num(t.nominal); }, 0), lebih = Math.max(0, CC.num(b.nominal) - total);
    var terakhir = CC.urut(tg, function (t) { return t.jatuh_tempo; }, true)[0];
    tg.forEach(function (t) { CC.env.db.update('Tagihan', t.id, { status: CC.ST.LUNAS, lunas_pada: now, no_kwitansi: no, kelebihan: t === terakhir ? lebih : 0 }); });
    CC.env.db.update('Pembayaran', b.id, { status: 'disetujui', catatan: CC.teks(p.catatan, 300), diverifikasi_oleh: ctx.u.nama, waktu_verifikasi: now, no_kwitansi: no });
    CC.audit(ctx, 'bayar.setuju', b.id, { siswa: s.nama, nominal: b.nominal, tagihan: label, kwitansi: no }, p.catatan);
    // kwitansi PDF + email diproses antrean (di luar lock & jalur respons)
    var email = CC.kontakSiswa(s).filter(function (k) { return CC.emailValid(k.email); }).map(function (k) { return k.email; })[0] || '';
    CC.antreNotif({ kanal: 'KWITANSI', tujuan: CC.set('EMAIL_KWITANSI') === 'on' && CC.set('NOTIF_EMAIL_AKTIF') === 'on' ? email : '', id_siswa: s.id, jenis: 'KWITANSI', kunci: 'KW|' + b.id, subjek: 'Kwitansi ' + no + ' · ' + CC.set('NAMA_BIMBEL'), pesan: 'Terlampir kwitansi pembayaran les ' + label + '.', lampiran: b.id });
    CC.waKejadian('WA_BAYAR', 'TPL_BAYAR_OK', s, { periode: label, nominal: CC.rupiah(total), no: no }, 'OK|' + b.id);
    return { id: b.id, status: 'disetujui', no_kwitansi: no, kelebihan: lebih };
  }
});

/* ---------- kwitansi ---------- */
CC.dataKwitansi = function (b) {
  var T = CC.peta('Tagihan'), s = CC.peta('Siswa')[b.id_siswa] || {}, tg = CC.daftarId(b.id_tagihan).map(function (id) { return T[id]; }).filter(Boolean);
  var total = tg.reduce(function (a, t) { return a + CC.num(t.nominal); }, 0), kode = b.no_kwitansi + '.' + CC.tandaQR(b.no_kwitansi);
  var url = (CC.set('APP_URL') || '').replace(/\/+$/, '');
  return {
    id: b.id, no: b.no_kwitansi, kode: kode, url_cek: (url ? url + '/' : '') + '#/cek/' + kode,
    tanggal: b.waktu_verifikasi, tanggal_bayar: b.tanggal_bayar, siswa: s.nama || '', kelas: s.kelas || '', id_siswa: s.id || '',
    item: tg.map(function (t) { return { nama: t.nama_tagihan, periode: CC.labelPeriode(t.periode), nominal_asal: CC.num(t.nominal_asal), potongan: CC.num(t.potongan), nominal: CC.num(t.nominal) }; }),
    total: total, dibayar: CC.num(b.nominal), kelebihan: Math.max(0, CC.num(b.nominal) - total), verifikator: b.diverifikasi_oleh,
    bimbel: CC.set('NAMA_BIMBEL'), alamat: CC.set('ALAMAT'), wa: CC.set('NO_WA_ADMIN'), logo: CC.set('LOGO_URL')
  };
};
CC.daftar('kwitansi.data', {
  roles: CC.SEMUA,
  fn: function (ctx, p) {
    var b = CC.peta('Pembayaran')[p.id]; CC.wajib(b && b.status === 'disetujui', 'Kwitansi belum tersedia.');
    CC.siswaDiizinkan(ctx, b.id_siswa, true);
    var d = CC.dataKwitansi(b); d.ada_pdf = !!b.id_kwitansi_drive; return d;
  }
});
CC.daftar('kwitansi.pdf', {
  roles: CC.SEMUA,
  fn: function (ctx, p) {
    var b = CC.peta('Pembayaran')[p.id]; CC.wajib(b && b.status === 'disetujui', 'Kwitansi belum tersedia.');
    CC.siswaDiizinkan(ctx, b.id_siswa, true);
    if (!b.id_kwitansi_drive) return { belum: true };
    var f = CC.env.ambilBerkas(b.id_kwitansi_drive); f.nama = b.no_kwitansi + '.pdf'; return f;
  }
});
CC.daftar('kwitansi.cek', {
  publik: true,
  fn: function (ctx, p) {
    var m = String(p.kode || '').trim().match(/^(KW-\d{4}-\d{6})\.([\w-]{12})$/);
    if (!m || !CC.samaAman(CC.tandaQR(m[1]), m[2])) return { valid: false, pesan: 'Kode kwitansi tidak dikenali atau telah diubah.' };
    var b = CC.env.db.all('Pembayaran').filter(function (x) { return x.no_kwitansi === m[1]; })[0];
    if (!b || b.status !== 'disetujui') return { valid: false, pesan: 'Kwitansi tidak ditemukan atau dibatalkan.' };
    var d = CC.dataKwitansi(b);
    return { valid: true, no: d.no, tanggal: d.tanggal, siswa: CC.samarkanNama(d.siswa), total: d.total, periode: d.item.map(function (i) { return i.periode; }), bimbel: d.bimbel };
  }
});

/* ---------- pengingat & rekap ---------- */
CC.daftar('tagihan.ingatkan', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    var t = CC.peta('Tagihan')[p.id]; CC.wajib(t, 'Tagihan tidak ditemukan.');
    CC.wajib(CC.bisaDibayar(t), 'Tagihan ini tidak perlu diingatkan (' + CC.statusTagihan(t) + ').');
    var s = CC.peta('Siswa')[t.id_siswa]; CC.wajib(s, 'Siswa tidak ditemukan.');
    var kontak = CC.kontakSiswa(s), n = 0, v = { periode: CC.labelPeriode(t.periode), nominal: CC.rupiah(t.nominal), jatuh_tempo: CC.tglIndo(t.jatuh_tempo), bimbel: CC.set('NAMA_BIMBEL'), rekening: CC.set('REKENING'), link: CC.set('APP_URL') };
    if (p.kanal === 'email') {
      kontak.filter(function (k) { return CC.emailValid(k.email); }).slice(0, 2).forEach(function (k) {
        if (CC.antreNotif({ kanal: 'EMAIL', tujuan: k.email, id_siswa: s.id, jenis: 'TAGIHAN_MANUAL', subjek: 'Pengingat tagihan ' + v.periode, pesan: CC.isiTemplate(CC.set('TPL_TAGIHAN_MANUAL'), Object.assign({ nama: k.nama }, v)).replace(/\*/g, '') })) n++;
      });
      CC.wajib(n > 0, 'Belum ada email orang tua/murid untuk siswa ini.');
    } else {
      CC.wajib(CC.set('NOTIF_WA_AKTIF') === 'on', 'WhatsApp masih nonaktif. Operator dapat menyalakannya di Panel Operator → Pengaturan.');
      var ortu = kontak.filter(function (k) { return CC.hpValid(k.hp); });
      ortu.slice(0, 2).forEach(function (k) { if (CC.antreNotif({ kanal: 'WA', tujuan: CC.hp08(k.hp), id_siswa: s.id, jenis: 'TAGIHAN_MANUAL', pesan: CC.isiTemplate(CC.set('TPL_TAGIHAN_MANUAL'), Object.assign({ nama: k.nama }, v)) })) n++; });
      CC.wajib(n > 0, 'Belum ada nomor WA valid untuk siswa ini.');
    }
    CC.audit(ctx, 'tagihan.ingatkan', t.id, { kanal: p.kanal || 'wa', siswa: s.nama, periode: t.periode });
    return { antre: n };
  }
});
CC.daftar('tagihan.rekap', {
  roles: CC.STAF,
  fn: function (ctx, p) {
    var th = /^\d{4}$/.test(String(p.tahun)) ? String(p.tahun) : CC.hariIni().slice(0, 4), bulan = [];
    for (var i = 1; i <= 12; i++) bulan.push({ periode: th + '-' + CC.pad(i), label: CC.BULAN[i - 1], terbit: 0, lunas: 0, pemasukan: 0, tunggakan: 0 });
    CC.env.db.all('Tagihan').forEach(function (t) {
      if (t.status === CC.ST.BATAL || String(t.periode).slice(0, 4) !== th) return;
      var b = bulan[+t.periode.slice(5, 7) - 1], st = CC.statusTagihan(t);
      b.terbit += CC.num(t.nominal); if (st === CC.ST.LUNAS || st === CC.ST.GRATIS) b.lunas += CC.num(t.nominal); else b.tunggakan += CC.num(t.nominal);
    });
    CC.env.db.all('Pembayaran').forEach(function (x) { if (x.status === 'disetujui' && String(x.waktu_verifikasi).slice(0, 4) === th) bulan[+x.waktu_verifikasi.slice(5, 7) - 1].pemasukan += CC.num(x.nominal); });
    var tunggak = CC.env.db.all('Tagihan').map(CC.tagihanPublik).filter(function (t) { return t.status === CC.ST.BELUM || t.status === CC.ST.TELAT || t.status === CC.ST.TUNGGU; });
    return { tahun: th, bulan: bulan, total: bulan.reduce(function (a, b) { return a + b.pemasukan; }, 0), tunggakan: CC.urut(tunggak, function (t) { return t.jatuh_tempo; }) };
  }
});

// Pemicu harian: tandai terlambat + pengingat WA H-0 (sekali per tagihan; kunci di Notifikasi_Log)
CC.prosesHarianTagihan = function () {
  var hari = CC.hariIni(), S = CC.peta('Siswa'), telat = 0, h0 = 0;
  CC.env.db.all('Tagihan').forEach(function (t) {
    if (t.status === CC.ST.BELUM && t.jatuh_tempo && t.jatuh_tempo < hari) { CC.env.db.update('Tagihan', t.id, { status: CC.ST.TELAT }); telat++; }
  });
  CC.env.db.all('Tagihan').forEach(function (t) {
    if (t.jatuh_tempo !== hari || !CC.bisaDibayar(t)) return;
    var s = S[t.id_siswa]; if (!s || s.status_aktif === 'nonaktif') return;
    h0 += CC.waKejadian('WA_TAGIHAN_H0', 'TPL_TAGIHAN_H0', s, { periode: CC.labelPeriode(t.periode), nominal: CC.rupiah(t.nominal), jatuh_tempo: CC.tglIndo(t.jatuh_tempo) }, 'H0|' + t.id);
  });
  return { terlambat: telat, pengingat_h0: h0 };
};
