/* PrivatKu · Analisa perkembangan (fitur unggulan, PRD 5.5): peta kekuatan, penguasaan sub-bab, tren nilai, rapor sesi, ekspor */
Router.daftar('progres', {
  judul: 'Progres belajar', grup: 'kelas',
  muat: function (q) {
    if (staf()) return q && q.siswa ? [['analitik.siswa', { id_siswa: q.siswa }]] : [['analitik.kelas', {}]];
    return [['analitik.siswa', pSiswa()]];
  },
  render: function (ctx) {
    return muatSemua(this.muat(ctx.q)).then(function (h) {
      if (ctx.basi()) return;
      if (staf() && !ctx.q.siswa) return analisaKelas(ctx, h[0]);
      return analisaSiswa(ctx, h[0]);
    });
  }
});

function analisaKelas(ctx, d) {
  ctx.judul('Analisa siswa', d.siswa.length + ' siswa aktif · ambang lemah ' + d.ambang + '%');
  var rows = CC.urut(d.siswa, function (s) { return s.rata == null ? 999 : s.rata; });
  ctx.el.innerHTML = tabKelas('progres') + (rows.length ? '<div class="kartu"><div class="tabel-wrap"><table class="tabel kartu-hp"><thead><tr><th>Siswa</th><th>Rata-rata</th><th>Tren</th><th>Bab lemah</th><th></th></tr></thead><tbody>' + rows.map(function (s) {
    var tren = s.terakhir != null && s.sebelum != null ? s.terakhir - s.sebelum : null;
    return '<tr class="klik" data-aksi="buka" data-id="' + s.id + '"><td><span class="baris">' + avatar(s.nama, 'kecil') + '<span><b style="font-weight:500">' + esc(s.nama) + '</b><br><small class="muted">' + esc(s.kelas || '') + (s.paket ? ' · ' + esc(s.paket) : '') + '</small></span></span></td>' +
      '<td class="mono"><b style="font-size:16px;color:' + (s.rata != null && s.rata < d.ambang ? 'var(--danger-teks)' : 'inherit') + '">' + (s.rata == null ? '–' : s.rata) + '</b> <small class="muted">' + s.jumlah_tes + ' tes</small></td>' +
      '<td>' + (tren == null ? '<span class="muted">–</span>' : '<span class="status ' + (tren >= 0 ? 'ok' : 'telat') + '">' + (tren >= 0 ? '▲ +' : '▼ ') + Math.round(tren) + '</span>') + '</td>' +
      '<td>' + (s.lemah.length ? s.lemah.map(function (t) { return '<span class="status pink" style="margin:2px">' + esc(t) + '</span>'; }).join('') : '<span class="muted">—</span>') + '</td><td class="aksi"><span class="tombol kecil lembut">Detail</span></td></tr>';
  }).join('') + '</tbody></table></div></div>' : kosong('Belum ada siswa aktif', '', 'users'));
  ctx.aksi('buka', function (b) { location.hash = '#/progres?siswa=' + b.getAttribute('data-id'); });
}

function analisaSiswa(ctx, d) {
  var st = staf(), ambang = d.ambang, siswa = d.siswa;
  ctx.judul(st ? 'Progres ' + siswa.nama : 'Progres belajar', 'Penguasaan per sub-bab, tren nilai, dan catatan tutor');
  var radar = d.tags.length ? (d.tags.length >= 3 ? Grafik.radar(d.tags, { ambang: ambang }) : Grafik.batang(d.tags, { ambang: ambang })) : kosong('Belum ada data', 'Kerjakan tes untuk melihat peta kekuatan.', 'chart');
  var mastery = d.tags.length ? Grafik.batang(CC.urut(d.tags, function (t) { return -t.persen; }), { ambang: ambang }) : '<p class="muted">Belum ada tes yang dinilai.</p>';
  var tren = d.tren.length ? Grafik.garis(d.tren, { ambang: ambang, label: function (x, i) { return 'T' + (i + 1); } }) : kosong('Belum ada riwayat nilai', '', 'trend');
  var rapor = d.sesi.length ? d.sesi.map(function (r) {
    return '<div class="kartu pink" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap"><div class="tumbuh" style="min-width:220px"><div class="baris rapat"><b style="font-weight:500">' + esc(tgl(r.tanggal)) + '</b>' + (r.topik ? '<small class="muted">• ' + esc(r.topik) + '</small>' : '') + '</div><p style="margin-top:6px">' + esc(r.catatan_guru) + '</p></div>' + bintang(r.bintang) +
      (st ? '<button class="tombol bulat kecil sekunder" data-aksi="ubah-rapor" data-id="' + r.id + '" aria-label="Ubah rapor">' + ikon('edit', 'kk') + '</button>' : '') + '</div>';
  }).join('') : kosong('Belum ada rapor sesi', st ? 'Isi 2–3 kalimat dan bintang pemahaman setelah sesi.' : 'Catatan tutor setelah sesi akan muncul di sini.', 'note');
  var belajar = (d.belajar || []).map(function (m) { var p = m.total ? Math.round(m.selesai / m.total * 100) : 0; return '<div class="b"><div class="baris antara"><b style="font-weight:500">' + esc(m.mapel) + '</b><span class="mono muted">' + m.selesai + '/' + m.total + ' episode</span></div><div class="progres abu"><i style="width:' + p + '%"></i></div></div>'; }).join('');
  ctx.el.innerHTML = (st ? '<div class="baris"><a class="tombol kecil sekunder" href="#/progres">' + ikon('arrow-l', 'kk') + 'Semua siswa</a></div>' : tabKelas('progres') + chipAnak()) +
    '<div class="grid-3 tetap-3">' + kartuStat('Rata-rata nilai', d.rata == null ? '–' : d.rata, 'kuning', '#/tes', d.jumlah_tes + ' tes dinilai') + kartuStat('Perubahan', d.perubahan == null ? '–' : (d.perubahan >= 0 ? '+' : '') + d.perubahan, d.perubahan != null && d.perubahan < 0 ? 'pink' : 'mint', '#/progres' + (st ? '?siswa=' + siswa.id : ''), 'vs bulan lalu') + kartuStat('Bab lemah', d.lemah.length, 'lilac', '#/progres' + (st ? '?siswa=' + siswa.id : ''), '< ' + ambang + '%') + '</div>' +
    '<div class="grid-2"><div class="kartu"><div class="baris antara"><div><h3>Peta kekuatan</h3><small class="muted">Persentase benar per sub-bab</small></div><span class="status mint">' + esc(siswa.kelas || siswa.nama) + '</span></div>' + radar + '</div>' +
    '<div class="kartu" style="display:flex;flex-direction:column;gap:16px"><div class="baris antara"><div><h3>Penguasaan sub-bab</h3><small class="muted">Ambang minimum ' + ambang + '%</small></div><span class="baris rapat" style="font-size:12px"><span class="status ok">≥' + ambang + '%</span><span class="status telat">&lt;' + ambang + '%</span></span></div>' + mastery +
    (d.rekomendasi ? '<div class="info pink" style="margin-top:auto">' + ikon('zap', 'k') + '<span>Fokus berikutnya: <b>' + esc(d.rekomendasi) + '</b></span></div>' : '') + '</div></div>' +
    '<div class="kartu"><div class="baris antara"><div><h3>Tren nilai</h3><small class="muted">Nilai dari tes ke tes</small></div>' + (d.perubahan != null ? '<span class="status ' + (d.perubahan >= 0 ? 'mint' : 'pink') + '">' + ikon(d.perubahan >= 0 ? 'trend' : 'trend-d', 'kk') + (d.perubahan >= 0 ? '+' : '') + d.perubahan + ' vs bulan lalu</span>' : '') + '</div>' + tren + '</div>' +
    (belajar ? '<div class="kartu"><h3 style="margin-bottom:12px">Progres video series</h3><div class="bar-tag">' + belajar + '</div></div>' : '') +
    '<div class="bagian"><div class="bagian-h"><div><h2>Rapor sesi</h2><small class="muted">Catatan tutor dan bintang pemahaman per sesi</small></div><div class="baris no-print">' + (st ? '<button class="tombol kecil" data-aksi="rapor-baru">' + ikon('plus', 'kk') + 'Rapor sesi</button>' : '') +
    '<button class="tombol kecil sekunder" data-aksi="excel">' + ikon('sheet', 'kk') + 'Unduh Excel</button><button class="tombol kecil sekunder" data-aksi="pdf">' + ikon('printer', 'kk') + 'Unduh PDF</button></div></div>' + rapor + '</div>';
  ctx.aksi('excel', function () {
    var nm = siswa.nama.replace(/\s+/g, '-');
    XLSX.unduh('Nilai-' + nm + '.xlsx', [
      { nama: 'Nilai tes', baris: [['Tanggal', 'Tes', 'Nilai']].concat(d.tren.map(function (t) { return [t.tanggal, t.judul, t.skor]; })) },
      { nama: 'Per sub-bab', baris: [['Sub-bab', 'Persen benar', 'Status', 'Jumlah tes']].concat(d.tags.map(function (t) { return [t.tag, t.persen, t.persen < ambang ? 'Lemah' : 'Dikuasai', t.tes]; })) },
      { nama: 'Rapor sesi', baris: [['Tanggal', 'Topik', 'Catatan tutor', 'Bintang']].concat(d.sesi.map(function (r) { return [r.tanggal, r.topik, r.catatan_guru, r.bintang]; })) }
    ]);
  });
  ctx.aksi('pdf', function () { toast('Pilih "Simpan sebagai PDF" di jendela cetak.'); setTimeout(function () { window.print(); }, 300); });
  ctx.aksi('rapor-baru', function () { formRapor({ id_siswa: siswa.id }); });
  ctx.aksi('ubah-rapor', function (b) { var r = d.sesi.filter(function (x) { return x.id === b.getAttribute('data-id'); })[0]; formRapor({ id: r.id, id_siswa: siswa.id, tanggal: r.tanggal, topik: r.topik, catatan_guru: r.catatan_guru, bintang: r.bintang, id_jadwal: r.id_jadwal }); });
}
function formRapor(r, jadwal) {
  r = r || {}; var b = r.bintang || 0;
  Modal.buka({
    judul: r.id ? 'Ubah rapor sesi' : 'Rapor sesi', isi: '<form class="form"><div class="grid-2">' + inp('tanggal', 'Tanggal sesi', r.tanggal || CC.hariIni(), { type: 'date' }) + inp('topik', 'Topik', r.topik, { ph: 'mis. Integral substitusi' }) + '</div>' +
      area('catatan_guru', 'Catatan tutor (2–3 kalimat)', r.catatan_guru, { ph: 'Apa yang sudah dikuasai, apa yang perlu dilatih…' }) +
      medan('bintang', 'Bintang pemahaman', '<div class="bintang-pilih" role="radiogroup">' + [1, 2, 3, 4, 5].map(function (i) { return '<button type="button" data-b="' + i + '" role="radio" aria-label="' + i + ' bintang">' + ikon('star', 'k') + '</button>'; }).join('') + '</div><input type="hidden" name="bintang" value="' + b + '">') +
      (jadwal ? '<label class="cek"><input type="checkbox" name="tandai_selesai" checked>Tandai sesi ini selesai (kuota berkurang)</label>' : '') + '<p class="muted" style="font-size:12.5px">Rapor langsung tampil di laporan orang tua.</p></form>',
    kaki: (r.id ? '<button class="tombol bahaya" data-aksi-hapus style="margin-right:auto">' + ikon('trash', 'kk') + 'Hapus</button>' : '') + '<button class="tombol sekunder" data-tutup>Batal</button><button class="tombol" data-ok>Simpan</button>',
    siap: function (m) {
      var set = function (n) { m.el.querySelector('[name=bintang]').value = n; $$('[data-b]', m.el).forEach(function (x) { var on = +x.getAttribute('data-b') <= n; x.classList.toggle('penuh', on); x.setAttribute('aria-checked', +x.getAttribute('data-b') === n); }); };
      $$('[data-b]', m.el).forEach(function (x) { x.onclick = function () { set(+x.getAttribute('data-b')); }; }); set(b);
      var h = m.el.querySelector('[data-aksi-hapus]'); if (h) h.onclick = function () { konfirmasi({ judul: 'Hapus rapor?', ok: 'Hapus', bahaya: true }).then(function (y) { if (y) simpan('sesi.catatan.hapus', { id: r.id }).then(function () { m.tutup(); toast('Rapor dihapus.'); }, galatToast); }); };
    },
    simpan: function (f) { f.id = r.id; f.id_siswa = r.id_siswa; f.id_jadwal = r.id_jadwal || (jadwal && jadwal.id) || ''; return simpan('sesi.catatan.simpan', f).then(function () { toast('Rapor sesi disimpan.'); }); }
  });
}
