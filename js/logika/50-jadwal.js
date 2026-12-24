/* ==========================================================================
   PrivatKu · Jadwal les, kuota pertemuan, reschedule (BERSAMA)
   ========================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {};                                   // aman walau urutan berkas di editor GAS berbeda
CC.daftar = CC.daftar || function (nama, def) { def.nama = nama; CC.A[nama] = def; };
CC.STAF = CC.STAF || ['operator', 'admin'];
CC.SEMUA = CC.SEMUA || ['operator', 'admin', 'murid', 'orang_tua'];

CC.kuotaSiswa = function (s, periode) {
  var pk = CC.peta('Paket_Les')[s.id_paket] || {}, total = CC.num(pk.jumlah_pertemuan_per_bulan);
  var semua = (CC.kelompok('Jadwal', 'id_siswa')[s.id] || []).filter(function (j) { return String(j.waktu).slice(0, 7) === periode; });
  var terpakai = semua.filter(function (j) { return j.status === 'selesai'; }).length;
  var terjadwal = semua.filter(function (j) { return j.status === 'terjadwal'; }).length;
  return { total: total, terpakai: terpakai, terjadwal: terjadwal, sisa: Math.max(0, total - terpakai), paket: pk.nama || '' };
};
CC.jadwalPublik = function (j) {
  return { id: j.id, id_siswa: j.id_siswa, siswa: CC.namaSiswa(j.id_siswa), waktu: j.waktu, durasi_menit: CC.num(j.durasi_menit) || 90, mapel: j.mapel, status: j.status, catatan: j.catatan, usul_waktu: j.usul_waktu, alasan_reschedule: j.alasan_reschedule, status_reschedule: j.status_reschedule, diajukan_oleh: j.diajukan_oleh };
};

CC.daftar('jadwal.list', {
  roles: CC.SEMUA,
  fn: function (ctx, p) {
    var s = CC.siswaDiizinkan(ctx, p.id_siswa, false), bulan = CC.periodeValid(p.bulan) ? p.bulan : CC.periodeIni(), now = CC.sekarang();
    var semua = s ? (CC.kelompok('Jadwal', 'id_siswa')[s.id] || []) : CC.env.db.all('Jadwal');
    var R = CC.peta('Catatan_Sesi', 'id_jadwal');
    var out = {
      bulan: bulan, id_siswa: s ? s.id : '',
      sesi: CC.urut(semua.filter(function (j) { return String(j.waktu).slice(0, 7) === bulan && j.status !== 'batal'; }), function (j) { return j.waktu; }).map(function (j) { var o = CC.jadwalPublik(j); o.ada_rapor = !!R[j.id]; return o; }),
      mendatang: CC.urut(semua.filter(function (j) { return j.status === 'terjadwal' && j.waktu >= now.slice(0, 10); }), function (j) { return j.waktu; }).slice(0, 12).map(CC.jadwalPublik),
      riwayat: CC.urut(semua.filter(function (j) { return j.status === 'selesai'; }), function (j) { return j.waktu; }, true).slice(0, 20).map(function (j) { var o = CC.jadwalPublik(j); var r = R[j.id]; if (r) o.rapor = { bintang: CC.num(r.bintang_pemahaman), catatan: r.catatan_guru, topik: r.topik }; return o; })
    };
    if (s) out.kuota = CC.kuotaSiswa(s, bulan);
    else {
      out.permintaan = CC.urut(CC.env.db.all('Jadwal').filter(function (j) { return j.status_reschedule === 'diajukan'; }), function (j) { return j.waktu; }).map(CC.jadwalPublik);
      out.kuota_siswa = CC.env.db.all('Siswa').filter(function (x) { return x.status_aktif !== 'nonaktif'; }).map(function (x) { var k = CC.kuotaSiswa(x, bulan); k.id = x.id; k.nama = x.nama; return k; });
    }
    return out;
  }
});

CC.daftar('jadwal.simpan', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    var s = CC.peta('Siswa')[p.id_siswa]; CC.wajib(s, 'Pilih siswa.', 'id_siswa');
    CC.wajib(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(String(p.waktu)), 'Isi tanggal dan jam sesi.', 'waktu');
    CC.wajib(CC.teks(p.mapel), 'Isi mapel sesi.', 'mapel');
    var d = { id_siswa: s.id, waktu: p.waktu, durasi_menit: CC.num(p.durasi_menit) || 90, mapel: CC.teks(p.mapel, 60), catatan: CC.teks(p.catatan, 300) };
    if (p.id) {
      var j = CC.peta('Jadwal')[p.id]; CC.wajib(j, 'Sesi tidak ditemukan.');
      CC.env.db.update('Jadwal', j.id, d); CC.audit(ctx, 'jadwal.ubah', j.id, d);
      return { id: j.id, dibuat: 0 };
    }
    var ulang = Math.min(12, Math.max(1, Math.round(CC.num(p.ulang_mingguan) || 1))), rows = [], t0 = CC.parse(p.waktu);
    for (var i = 0; i < ulang; i++) rows.push(Object.assign({}, d, { id: CC.idBaru('JDW'), waktu: CC.fmt(t0 + i * 7 * 864e5, 'yyyy-MM-dd HH:mm'), status: 'terjadwal', usul_waktu: '', alasan_reschedule: '', diajukan_oleh: '', status_reschedule: '', dibuat_pada: CC.sekarang() }));
    CC.env.db.insert('Jadwal', rows);
    CC.audit(ctx, 'jadwal.buat', s.id, { mapel: d.mapel, waktu: d.waktu, ulang: ulang });
    return { id: rows[0].id, dibuat: rows.length };
  }
});

CC.daftar('jadwal.status', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    var j = CC.peta('Jadwal')[p.id]; CC.wajib(j, 'Sesi tidak ditemukan.');
    CC.wajib(['terjadwal', 'selesai', 'batal'].indexOf(p.status) >= 0, 'Status tidak valid.');
    CC.env.db.update('Jadwal', j.id, { status: p.status });
    CC.audit(ctx, 'jadwal.' + p.status, j.id, { siswa: CC.namaSiswa(j.id_siswa), waktu: j.waktu }, p.alasan);
    return { id: j.id, status: p.status };
  }
});

CC.daftar('jadwal.reschedule', {
  roles: CC.SEMUA, tulis: true,
  fn: function (ctx, p) {
    var j = CC.peta('Jadwal')[p.id]; CC.wajib(j, 'Sesi tidak ditemukan.');
    CC.siswaDiizinkan(ctx, j.id_siswa, true);
    CC.wajib(j.status === 'terjadwal', 'Hanya sesi yang masih terjadwal yang bisa diajukan ulang.');
    CC.wajib(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}$/.test(String(p.usul_waktu)), 'Pilih tanggal dan jam pengganti.', 'usul_waktu');
    CC.wajib(CC.parse(p.usul_waktu) > CC.nowMs(), 'Waktu pengganti harus di masa depan.', 'usul_waktu');
    CC.wajib(CC.teks(p.alasan).length >= 3, 'Tuliskan alasan singkat.', 'alasan');
    CC.env.db.update('Jadwal', j.id, { usul_waktu: p.usul_waktu, alasan_reschedule: CC.teks(p.alasan, 300), diajukan_oleh: ctx.u.nama, status_reschedule: 'diajukan' });
    return { id: j.id, status_reschedule: 'diajukan' };
  }
});

CC.daftar('jadwal.reschedule.putus', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    var j = CC.peta('Jadwal')[p.id]; CC.wajib(j && j.status_reschedule === 'diajukan', 'Tidak ada pengajuan untuk sesi ini.');
    var d = p.setuju ? { waktu: j.usul_waktu, status_reschedule: 'disetujui' } : { status_reschedule: 'ditolak' };
    if (p.catatan) d.catatan = CC.teks(p.catatan, 300);
    CC.env.db.update('Jadwal', j.id, d);
    CC.audit(ctx, 'reschedule.' + (p.setuju ? 'setuju' : 'tolak'), j.id, { siswa: CC.namaSiswa(j.id_siswa), dari: j.waktu, ke: j.usul_waktu }, p.catatan);
    return { id: j.id, status_reschedule: d.status_reschedule };
  }
});

CC.daftar('jadwal.hapus', {
  roles: CC.STAF, tulis: true,
  fn: function (ctx, p) {
    var j = CC.peta('Jadwal')[p.id]; CC.wajib(j, 'Sesi tidak ditemukan.');
    CC.wajib(j.status !== 'selesai', 'Sesi yang sudah selesai tidak bisa dihapus (dipakai menghitung kuota).');
    CC.env.db.hapus('Jadwal', j.id); CC.audit(ctx, 'jadwal.hapus', j.id, { waktu: j.waktu }, p.alasan);
    return { hapus: j.id };
  }
});

// Dipanggil pemicu harian: pengingat WA di hari sesi (opsional)
CC.pengingatJadwalHariIni = function () {
  var hari = CC.hariIni(), S = CC.peta('Siswa'), n = 0;
  CC.env.db.all('Jadwal').forEach(function (j) {
    if (j.status !== 'terjadwal' || String(j.waktu).slice(0, 10) !== hari) return;
    var s = S[j.id_siswa]; if (!s) return;
    n += CC.waKejadian('WA_JADWAL', 'TPL_JADWAL', s, { mapel: j.mapel, jam: String(j.waktu).slice(11, 16) }, 'JADWAL|' + j.id + '|' + hari);
  });
  return n;
};
