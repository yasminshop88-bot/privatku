/* PrivatKu · Jadwal les, kuota pertemuan, reschedule (PRD 5.6) */
Router.daftar('jadwal', {
  judul: 'Jadwal & kuota', grup: 'jadwal',
  muat: function (q) { return [['jadwal.list', pSiswa({ bulan: (q && q.bulan) || CC.periodeIni() })]]; },
  render: function (ctx) {
    return muatSemua(this.muat(ctx.q)).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], st = staf(), bulan = d.bulan, pilihTgl = ctx.q.tgl || ctx.st.tgl || (bulan === CC.periodeIni() ? CC.hariIni() : bulan + '-01');
      if (pilihTgl.slice(0, 7) !== bulan) pilihTgl = bulan + '-01';
      ctx.judul('Jadwal & kuota', st ? d.sesi.length + ' sesi bulan ini' : (d.kuota.paket ? 'Paket ' + d.kuota.paket : ''));
      var hariSesi = {}; d.sesi.forEach(function (j) { hariSesi[+j.waktu.slice(8, 10)] = 1; });
      var sesiHari = d.sesi.filter(function (j) { return j.waktu.slice(0, 10) === pilihTgl; });
      var kartuSesi = function (j, warna) {
        var rs = j.status_reschedule === 'diajukan', pill = rs ? '<span class="status tunggu">Reschedule diajukan</span>' : j.status === 'selesai' ? '<span class="status ok">Selesai</span>' : '<span class="pil-putih">Terjadwal</span>';
        var aksi = '';
        if (st && j.status === 'terjadwal') aksi = '<div class="baris rapat" style="margin-top:10px"><button class="tombol kecil" data-aksi="selesai" data-id="' + j.id + '">' + ikon('check', 'kk') + 'Selesai + rapor</button><button class="tombol kecil sekunder" data-aksi="ubah" data-id="' + j.id + '">Ubah</button><button class="tombol kecil bahaya" data-aksi="batal" data-id="' + j.id + '">Batalkan</button></div>';
        else if (st && j.status === 'selesai' && !j.ada_rapor) aksi = '<div class="baris rapat" style="margin-top:10px"><button class="tombol kecil sekunder" data-aksi="rapor" data-id="' + j.id + '">' + ikon('note', 'kk') + 'Isi rapor sesi</button></div>';
        else if (!st && j.status === 'terjadwal' && !rs) aksi = '<div class="baris rapat" style="margin-top:10px"><button class="tombol kecil sekunder" data-aksi="resched" data-id="' + j.id + '">' + ikon('refresh', 'kk') + 'Ajukan reschedule</button></div>';
        return '<div class="kartu ' + (warna || 'mint') + '" style="padding:16px 18px"><div class="baris antara" style="align-items:flex-start"><div class="tumbuh"><small class="muted">' + esc(hariIndo(j.waktu)) + ', ' + esc(tgl(j.waktu)) + ' • ' + esc(jamDari(j.waktu)) + ' – ' + esc(CC.fmt(CC.parse(j.waktu) + j.durasi_menit * 60000, 'HH:mm')) + '</small><b style="display:block;font-weight:500;font-size:16px;margin-top:2px">' + esc(st ? j.siswa : j.mapel) + '</b><small class="muted">' + esc(st ? j.mapel : (j.catatan || '')) + '</small>' +
          (rs ? '<div class="info kuning" style="margin-top:8px;padding:10px 12px">' + ikon('refresh', 'k') + '<span>Usul pindah ke <b>' + esc(hariIndo(j.usul_waktu)) + ', ' + esc(tgl(j.usul_waktu)) + ' ' + esc(jamDari(j.usul_waktu)) + '</b> — ' + esc(j.alasan_reschedule) + ' <small>(' + esc(j.diajukan_oleh) + ')</small></span></div>' : '') + '</div>' + pill + '</div>' + aksi + '</div>';
      };
      var kiri = kalender({ bulan: bulan, sesi: Object.keys(hariSesi).map(Number), pilih: pilihTgl, legenda: true });
      if (!st) {
        var k = d.kuota, pk = k.total ? Math.min(100, k.terpakai / k.total * 100) : 0;
        kiri += '<div class="kartu kuning" style="display:flex;align-items:center;gap:18px;flex-wrap:wrap"><div class="tumbuh" style="min-width:200px"><div class="baris antara"><b style="font-weight:500">Pertemuan terpakai</b><b class="mono" style="font-size:18px">' + k.terpakai + ' / ' + (k.total || '–') + '</b></div><div class="progres" style="margin-top:10px"><i style="width:' + pk + '%"></i></div><small class="muted">Sisa ' + k.sisa + ' pertemuan · ' + k.terjadwal + ' sesi terjadwal bulan ini</small></div></div>';
      } else {
        kiri += '<div class="kartu"><h3 style="margin-bottom:10px">Kuota per siswa · ' + esc(CC.labelPeriode(bulan)) + '</h3><div class="bar-tag">' + d.kuota_siswa.map(function (k) { var p = k.total ? Math.min(100, k.terpakai / k.total * 100) : 0; return '<div class="b"><div class="baris antara"><b style="font-weight:500">' + esc(k.nama) + '</b><span class="mono muted">' + k.terpakai + '/' + (k.total || '–') + ' · ' + k.terjadwal + ' terjadwal</span></div><div class="progres abu"><i style="width:' + p + '%"></i></div></div>'; }).join('') + '</div></div>';
      }
      var kanan = '<div class="bagian"><div class="bagian-h"><h2>' + esc(hariIndo(pilihTgl)) + ', ' + esc(tgl(pilihTgl)) + '</h2><span class="muted">' + sesiHari.length + ' sesi</span></div>' + (sesiHari.length ? '<div class="daftar">' + sesiHari.map(function (j) { return kartuSesi(j, 'putih'); }).join('') + '</div>' : '<div class="kosong" style="padding:20px">Tidak ada sesi di tanggal ini.</div>') + '</div>';
      if (st && d.permintaan.length) kanan = '<div class="bagian"><div class="bagian-h"><h2>Pengajuan reschedule <span class="soft">(' + d.permintaan.length + ')</span></h2></div><div class="daftar">' + d.permintaan.map(function (j) { return '<div class="kartu kuning" style="padding:16px 18px"><b style="font-weight:500">' + esc(j.siswa) + ' · ' + esc(j.mapel) + '</b><p class="muted" style="font-size:13px;margin-top:4px">' + esc(hariIndo(j.waktu)) + ' ' + esc(tgl(j.waktu)) + ' ' + esc(jamDari(j.waktu)) + ' → <b style="color:#1E1E1E">' + esc(hariIndo(j.usul_waktu)) + ' ' + esc(tgl(j.usul_waktu)) + ' ' + esc(jamDari(j.usul_waktu)) + '</b></p><p style="font-size:13px;margin-top:4px">“' + esc(j.alasan_reschedule) + '” — ' + esc(j.diajukan_oleh) + '</p><div class="baris rapat" style="margin-top:10px"><button class="tombol kecil hijau" data-aksi="setuju" data-id="' + j.id + '">' + ikon('check', 'kk') + 'Setujui</button><button class="tombol kecil sekunder" data-aksi="tolak" data-id="' + j.id + '">Tolak</button></div></div>'; }).join('') + '</div></div>' + kanan;
      kanan += '<div class="bagian"><div class="bagian-h"><h2>Sesi mendatang</h2><span class="muted">' + d.mendatang.length + ' sesi</span></div>' + (d.mendatang.length ? '<div class="daftar">' + d.mendatang.slice(0, st ? 8 : 6).map(function (j) { return kartuSesi(j); }).join('') + '</div>' : kosong('Belum ada sesi terjadwal', '', 'calendar')) + '</div>';
      if (!st && d.riwayat.length) kanan += '<div class="bagian"><div class="bagian-h"><h2>Riwayat pertemuan</h2></div><div class="daftar">' + d.riwayat.slice(0, 6).map(function (j) { return '<div class="baris-item"><span class="bul" style="background:var(--success-bg);color:var(--success-teks)">' + ikon('check', 'k') + '</span><span class="t"><b>' + esc(j.mapel) + '</b><small>' + esc(tgl(j.waktu)) + ' · ' + esc(jamDari(j.waktu)) + (j.rapor ? ' · ' + esc(j.rapor.topik || '') : '') + '</small></span>' + (j.rapor ? '<span class="kanan-hp">' + bintang(j.rapor.bintang) + '</span>' : '') + '</div>'; }).join('') + '</div></div>';
      ctx.el.innerHTML = chipAnak() + (st ? '<div class="baris"><button class="tombol" data-aksi="baru">' + ikon('plus', 'k') + 'Jadwalkan sesi</button><span class="muted">Kuota berkurang otomatis saat sesi ditandai selesai.</span></div>' : '') +
        '<div class="dua-kolom"><div class="kol">' + kiri + '</div><div class="kol">' + kanan + '</div></div>';
      var keBulan = function (n) { var b = CC.tambahBulan(bulan, n); ctx.st.tgl = ''; location.hash = '#/jadwal' + qs({ bulan: b }); };
      ctx.aksi('kal-mundur', function () { keBulan(-1); });
      ctx.aksi('kal-maju', function () { keBulan(1); });
      ctx.aksi('kal-tgl', function (b) { ctx.st.tgl = b.getAttribute('data-tgl'); Router.segarkanDiam(); });
      var cari = function (id) { return d.sesi.concat(d.mendatang, d.permintaan || []).filter(function (j) { return j.id === id; })[0]; };
      ctx.aksi('baru', function () { formJadwal({ waktu: pilihTgl + ' 16:00' }); });
      ctx.aksi('ubah', function (b) { formJadwal(cari(b.getAttribute('data-id'))); });
      ctx.aksi('selesai', function (b) { var j = cari(b.getAttribute('data-id')); formRapor({ id_siswa: j.id_siswa, tanggal: j.waktu.slice(0, 10), topik: j.mapel, id_jadwal: j.id }, j); });
      ctx.aksi('rapor', function (b) { var j = cari(b.getAttribute('data-id')); formRapor({ id_siswa: j.id_siswa, tanggal: j.waktu.slice(0, 10), topik: j.mapel, id_jadwal: j.id }); });
      ctx.aksi('batal', function (b) { konfirmasi({ judul: 'Batalkan sesi?', pesan: 'Sesi tidak dihitung ke kuota.', ok: 'Batalkan sesi', bahaya: true, alasan: true, alasanContoh: 'mis. Tutor berhalangan' }).then(function (a) { if (a) simpan('jadwal.status', { id: b.getAttribute('data-id'), status: 'batal', alasan: a }).then(function () { toast('Sesi dibatalkan.'); }, galatToast); }); });
      ctx.aksi('setuju', function (b) { tombolMuat(b, simpan('jadwal.reschedule.putus', { id: b.getAttribute('data-id'), setuju: true })).then(function () { toast('Reschedule disetujui. Jadwal dipindah.'); }, galatToast); });
      ctx.aksi('tolak', function (b) { konfirmasi({ judul: 'Tolak pengajuan?', ok: 'Tolak', alasan: true, alasanLabel: 'Catatan untuk murid/orang tua', alasanContoh: 'mis. Jadwal tutor penuh di jam itu' }).then(function (a) { if (a) simpan('jadwal.reschedule.putus', { id: b.getAttribute('data-id'), setuju: false, catatan: a }).then(function () { toast('Pengajuan ditolak.'); }, galatToast); }); });
      ctx.aksi('resched', function (b) {
        var j = cari(b.getAttribute('data-id'));
        Modal.buka({
          judul: 'Ajukan reschedule', isi: '<form class="form"><div class="info">' + ikon('calendar', 'k') + '<span>' + esc(j.mapel) + ' · ' + esc(hariIndo(j.waktu)) + ', ' + esc(tgl(j.waktu)) + ' ' + esc(jamDari(j.waktu)) + '</span></div><div class="grid-2">' + inp('tgl', 'Tanggal pengganti', CC.fmt(CC.parse(j.waktu) + 864e5, 'yyyy-MM-dd'), { type: 'date', attr: ' min="' + CC.hariIni() + '"' }) + inp('jam', 'Jam', jamDari(j.waktu), { type: 'time' }) + '</div>' + area('alasan', 'Alasan', '', { ph: 'mis. Ada kegiatan sekolah' }) + '<p class="muted" style="font-size:12.5px">Admin akan menyetujui atau menolak pengajuan ini.</p></form>', ok: 'Kirim pengajuan',
          simpan: function (f) { return simpan('jadwal.reschedule', { id: j.id, usul_waktu: f.tgl + ' ' + f.jam, alasan: f.alasan }).then(function () { toast('Pengajuan reschedule terkirim.'); }); }
        });
      });
    });
  }
});
function formJadwal(j) {
  j = j || {};
  Q('akun.list', {}).then(function (a) {
    var siswa = a.akun.filter(function (x) { return x.siswa && x.status === 'aktif'; }).map(function (x) { return [x.siswa.id, x.nama + (x.siswa.kelas ? ' · ' + x.siswa.kelas : '')]; });
    Modal.buka({
      judul: j.id ? 'Ubah sesi' : 'Jadwalkan sesi',
      isi: '<form class="form">' + pilih('id_siswa', 'Siswa', j.id_siswa, siswa) + '<div class="grid-2">' + inp('tgl', 'Tanggal', String(j.waktu || '').slice(0, 10) || CC.hariIni(), { type: 'date' }) + inp('jam', 'Jam mulai', jamDari(j.waktu) || '16:00', { type: 'time' }) + '</div>' +
        '<div class="grid-2">' + inp('mapel', 'Mapel', j.mapel, { ph: 'mis. Matematika Wajib' }) + inp('durasi_menit', 'Durasi (menit)', j.durasi_menit || 90, { type: 'number', attr: ' min="15" step="15"' }) + '</div>' +
        (j.id ? '' : pilih('ulang_mingguan', 'Ulangi tiap minggu', 1, [[1, 'Sekali saja'], [2, '2 minggu'], [4, '4 minggu'], [8, '8 minggu'], [12, '12 minggu']])) + area('catatan', 'Catatan (opsional)', j.catatan) + '</form>',
      kaki: (j.id ? '<button class="tombol bahaya" data-aksi-hapus style="margin-right:auto">' + ikon('trash', 'kk') + 'Hapus</button>' : '') + '<button class="tombol sekunder" data-tutup>Batal</button><button class="tombol" data-ok>Simpan</button>',
      siap: function (m) { var h = m.el.querySelector('[data-aksi-hapus]'); if (h) h.onclick = function () { konfirmasi({ judul: 'Hapus sesi?', ok: 'Hapus', bahaya: true }).then(function (y) { if (y) simpan('jadwal.hapus', { id: j.id }).then(function () { m.tutup(); toast('Sesi dihapus.'); }, galatToast); }); }; },
      simpan: function (f) { return simpan('jadwal.simpan', { id: j.id, id_siswa: f.id_siswa, waktu: f.tgl + ' ' + f.jam, mapel: f.mapel, durasi_menit: f.durasi_menit, ulang_mingguan: f.ulang_mingguan, catatan: f.catatan }).then(function (r) { toast(r.dibuat > 1 ? r.dibuat + ' sesi dijadwalkan.' : 'Sesi disimpan.'); }); }
    });
  }, galatToast);
}
