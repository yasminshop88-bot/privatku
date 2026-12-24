/* PrivatKu · Tagihan & pembayaran (PRD 5.7): murid/orang tua bayar + unggah bukti; admin terbit, verifikasi, potongan, rekap */
Router.daftar('tagihan', {
  judul: 'Tagihan & pembayaran', grup: 'tagihan', kerangka: 'daftar',
  muat: function (q) {
    if (!staf()) return [['tagihan.saya', pSiswa()]];
    var tab = (q && q.tab) || 'tagihan';
    return tab === 'verifikasi' ? [['bayar.antrean', {}]] : tab === 'potongan' ? [['potongan.list', {}], ['akun.list', {}]] : tab === 'rekap' ? [['tagihan.rekap', { tahun: (q && q.tahun) || CC.hariIni().slice(0, 4) }]] : [['tagihan.admin', {}]];
  },
  render: function (ctx) {
    return muatSemua(this.muat(ctx.q)).then(function (h) {
      if (ctx.basi()) return;
      if (!staf()) return tagihanSaya(ctx, h[0]);
      var tab = ctx.q.tab || 'tagihan', b = (Sesi.boot || {}).badge || {};
      ctx.judul('Tagihan & pembayaran');
      var tabs = tabPil([['#/tagihan', 'Tagihan', 'tagihan'], ['#/tagihan?tab=verifikasi', 'Verifikasi', 'verifikasi', b.verifikasi || ''], ['#/tagihan?tab=potongan', 'Potongan & beasiswa', 'potongan'], ['#/tagihan?tab=rekap', 'Rekap pemasukan', 'rekap']], tab);
      if (tab === 'verifikasi') return verifikasi(ctx, h[0], tabs);
      if (tab === 'potongan') return potongan(ctx, h[0], h[1], tabs);
      if (tab === 'rekap') return rekap(ctx, h[0], tabs);
      return tagihanAdmin(ctx, h[0], tabs);
    });
  }
});

function barisTagihan(t, opsi) {
  opsi = opsi || {};
  var ik = tagihanIkon(t.status), info = t.status === 'Lunas' ? 'Lunas ' + tgl(t.lunas_pada) : 'Jatuh tempo ' + tgl(t.jatuh_tempo);
  return '<div class="baris-item"><span class="bul" style="background:' + ik[1] + ';color:' + ik[2] + '">' + ikon(ik[0], 'k') + '</span><span class="t"><b>' + (opsi.siswa ? esc(t.siswa) + ' · ' : '') + esc(t.label) + '</b><small>' + esc(info) + (t.potongan ? ' · potongan ' + esc(rp(t.potongan)) + (t.alasan_potongan ? ' (' + esc(t.alasan_potongan) + ')' : '') : '') + (t.kelebihan ? ' · lebih bayar ' + esc(rp(t.kelebihan)) : '') + '</small></span>' +
    '<span class="baris kanan-hp" style="gap:12px"><span class="nominal">' + esc(rp(t.nominal)) + '</span>' + statusBadge(t.status) +
    (t.status === 'Lunas' && t.id_pembayaran ? '<a class="tombol kecil lembut" href="#/kwitansi/' + t.id_pembayaran + '">' + ikon('download', 'kk') + 'Kwitansi</a>' : '') + (opsi.aksi ? opsi.aksi(t) : '') + '</span></div>';
}

function tagihanSaya(ctx, d) {
  var r = d.ringkas, bisa = d.tagihan.filter(function (t) { return t.status === 'Belum Bayar' || t.status === 'Terlambat'; });
  ctx.judul('Tagihan & pembayaran', d.siswa);
  ctx.el.innerHTML = chipAnak() + '<div class="grid-3">' +
    '<div class="kartu pink statistik"><div class="baris antara"><span class="label" style="color:#3B3B3B">Tertunggak</span><span class="pil-putih"><span style="width:7px;height:7px;border-radius:50%;background:var(--danger)"></span>' + r.n_tertunggak + ' tagihan</span></div><span class="angka">' + esc(rp(r.tertunggak)) + '</span><small class="muted">' + (r.n_telat ? 'Termasuk ' + r.n_telat + ' terlambat' : 'Tidak ada yang terlambat') + '</small></div>' +
    '<div class="kartu kuning statistik"><div class="baris antara"><span class="label" style="color:#3B3B3B">Menunggu verifikasi</span><span class="pil-putih"><span style="width:7px;height:7px;border-radius:50%;background:var(--warning)"></span>' + r.n_menunggu + ' bukti</span></div><span class="angka">' + esc(rp(r.menunggu)) + '</span><small class="muted">Admin akan memeriksa bukti transfer</small></div>' +
    '<div class="kartu mint statistik"><div class="baris antara"><span class="label" style="color:#3B3B3B">Lunas tahun ' + esc(d.tahun) + '</span><span class="pil-putih" style="color:var(--success-teks)">' + ikon('check-c', 'kk') + r.n_lunas + ' lunas</span></div><span class="angka">' + esc(rp(r.lunas)) + '</span><small class="muted">Kwitansi tersedia untuk diunduh</small></div></div>' +
    '<div class="bagian"><div class="bagian-h"><h2>Tagihan bulanan</h2><button class="tombol utama-hp" data-aksi="bayar"' + (bisa.length ? '' : ' disabled') + '>' + ikon('upload', 'k') + 'Unggah bukti transfer</button></div>' +
    (d.tagihan.length ? '<div class="daftar">' + d.tagihan.map(function (t) { return barisTagihan(t); }).join('') + '</div>' : kosong('Belum ada tagihan', 'Tagihan terbit otomatis setiap tanggal 1.', 'receipt')) + '</div>' +
    '<div class="grid-2"><div class="kartu lilac"><div class="baris" style="margin-bottom:8px">' + ikon('wallet', 'k') + '<b style="font-weight:500">Rekening tujuan transfer</b></div><p style="white-space:pre-line">' + esc(d.rekening) + '</p><small class="muted">Satu bukti transfer boleh untuk beberapa bulan sekaligus.</small></div>' +
    '<div class="kartu"><h3 style="margin-bottom:8px">Riwayat bukti transfer</h3>' + (d.pembayaran.length ? d.pembayaran.slice(0, 6).map(function (p) { return '<div class="baris antara" style="padding:8px 0;border-top:1px solid var(--garis)"><span><b style="font-weight:500">' + esc(rp(p.nominal)) + '</b><br><small class="muted">' + esc(tgl(p.dibuat_pada, true)) + (p.catatan && p.status === 'ditolak' ? ' · ' + esc(p.catatan) : '') + '</small></span><span class="baris rapat">' + statusBadge(p.status) + (p.status === 'disetujui' ? '<a class="tombol kecil lembut" href="#/kwitansi/' + p.id + '">Kwitansi</a>' : '') + '</span></div>'; }).join('') : '<p class="muted">Belum ada bukti yang dikirim.</p>') + '</div></div>';
  ctx.aksi('bayar', function () { formBayar(d, bisa); });
}
function formBayar(d, bisa) {
  var bukti;
  Modal.buka({
    judul: 'Unggah bukti transfer',
    isi: '<form class="form"><div class="medan" data-medan="id_tagihan"><span class="lbl">Tagihan yang dibayar</span><div class="daftar" style="gap:6px">' + bisa.map(function (t, i) { return '<label class="cek" style="background:var(--surface-2);padding:12px 14px;border-radius:14px;justify-content:space-between"><span class="baris"><input type="checkbox" name="id_tagihan" data-banyak value="' + t.id + '" data-n="' + t.nominal + '"' + (i === 0 || t.status === 'Terlambat' ? ' checked' : '') + '>' + esc(t.label) + (t.status === 'Terlambat' ? ' <span class="status telat">Terlambat</span>' : '') + '</span><b class="mono" style="font-weight:500">' + esc(rp(t.nominal)) + '</b></label>'; }).join('') + '</div></div>' +
      '<div class="info mint">' + ikon('wallet', 'k') + '<span>Total dipilih: <b id="total-pilih">Rp 0</b><br><small style="white-space:pre-line">' + esc(d.rekening) + '</small></span></div>' +
      '<div class="grid-2">' + inp('nominal', 'Nominal ditransfer (Rp)', '', { type: 'number', attr: ' min="1" inputmode="numeric"' }) + inp('tanggal_bayar', 'Tanggal transfer', CC.hariIni(), { type: 'date', attr: ' max="' + CC.hariIni() + '"' }) + '</div>' +
      medan('bukti', 'Foto / PDF bukti transfer', kotakUnggah('up-bukti', 'Pilih atau seret bukti transfer')) + area('catatan', 'Catatan (opsional)', '', { ph: 'mis. Transfer dari rekening atas nama ibu' }) + '</form>',
    ok: 'Kirim bukti',
    siap: function (m) {
      bukti = pasangUnggah(m.el, 'up-bukti', null, { maks: 1600 });
      var hitung = function () { var t = 0; $$('[name=id_tagihan]', m.el).forEach(function (c) { if (c.checked) t += +c.getAttribute('data-n'); }); m.el.querySelector('#total-pilih').textContent = rp(t); var n = m.el.querySelector('[name=nominal]'); if (!n.dataset.ubah) n.value = t || ''; };
      m.el.querySelector('[name=nominal]').addEventListener('input', function () { this.dataset.ubah = '1'; });
      $$('[name=id_tagihan]', m.el).forEach(function (c) { c.addEventListener('change', hitung); }); hitung();
    },
    simpan: function (f) {
      if (!f.id_tagihan.length) throw new ApiError('VALIDATION', 'Pilih tagihan.', { id_tagihan: 'Pilih minimal satu tagihan.' });
      if (!bukti.berkas) throw new ApiError('VALIDATION', 'Unggah bukti.', { bukti: 'Pilih foto atau PDF bukti transfer.' });
      return simpan('bayar.kirim', pSiswa({ id_tagihan: f.id_tagihan, nominal: f.nominal, tanggal_bayar: f.tanggal_bayar, catatan: f.catatan, bukti: { base64: bukti.berkas.base64, mime: bukti.berkas.mime, nama: bukti.berkas.nama } })).then(function () { toast('Bukti terkirim. Status: menunggu verifikasi.'); });
    }
  });
}

/* ---------- admin ---------- */
function tagihanAdmin(ctx, d, tabs) {
  var r = d.ringkas, per = ctx.q.periode || '', stt = ctx.q.status || '';
  var list = d.tagihan.filter(function (t) { return (!per || t.periode === per) && (!stt || t.status === stt); });
  var aksi = function (t) {
    if (t.status === 'Belum Bayar' || t.status === 'Terlambat') return '<button class="tombol bulat kecil lembut" data-aksi="ingat" data-id="' + t.id + '" title="Ingatkan lewat WhatsApp" aria-label="Ingatkan WA">' + ikon('wa', 'kk') + '</button><button class="tombol bulat kecil lembut" data-aksi="ingat-email" data-id="' + t.id + '" title="Ingatkan lewat email" aria-label="Ingatkan email">' + ikon('mail', 'kk') + '</button><button class="tombol bulat kecil lembut" data-aksi="ubah" data-id="' + t.id + '" title="Ubah nominal/potongan" aria-label="Ubah">' + ikon('edit', 'kk') + '</button><button class="tombol bulat kecil bahaya" data-aksi="batal" data-id="' + t.id + '" title="Batalkan tagihan" aria-label="Batalkan">' + ikon('x', 'kk') + '</button>';
    return '';
  };
  ctx.el.innerHTML = '<div class="baris antara">' + tabs + '<button class="tombol" data-aksi="terbit">' + ikon('plus', 'k') + 'Terbitkan tagihan</button></div>' +
    '<div class="grid-3"><a class="kartu pink statistik klik" href="#/tagihan?status=Terlambat"><span class="label" style="color:#3B3B3B">Tertunggak</span><span class="angka">' + esc(rp(r.tertunggak)) + '</span><small class="muted">' + r.n_tertunggak + ' tagihan · ' + r.n_telat + ' terlambat</small><span class="panah">' + ikon('arrow', 'k') + '</span></a>' +
    '<a class="kartu kuning statistik klik" href="#/tagihan?tab=verifikasi"><span class="label" style="color:#3B3B3B">Menunggu verifikasi</span><span class="angka">' + esc(rp(r.menunggu)) + '</span><small class="muted">' + d.antrean + ' bukti transfer</small><span class="panah">' + ikon('arrow', 'k') + '</span></a>' +
    '<a class="kartu mint statistik klik" href="#/tagihan?tab=rekap"><span class="label" style="color:#3B3B3B">Lunas bulan ini</span><span class="angka">' + esc(rp(r.lunas_bulan)) + '</span><small class="muted">' + r.n_lunas_bulan + ' tagihan</small><span class="panah">' + ikon('arrow', 'k') + '</span></a></div>' +
    '<div class="baris"><select class="input" style="width:auto;min-height:38px;border-radius:999px" data-filter="periode"><option value="">Semua periode</option>' + d.periode.map(function (p) { return '<option value="' + p + '"' + (p === per ? ' selected' : '') + '>' + esc(CC.labelPeriode(p)) + '</option>'; }).join('') + '</select>' +
    tabPil([['#/tagihan' + qs({ periode: per }), 'Semua', ''], ['#/tagihan' + qs({ periode: per, status: 'Belum Bayar' }), 'Belum bayar', 'Belum Bayar'], ['#/tagihan' + qs({ periode: per, status: 'Terlambat' }), 'Terlambat', 'Terlambat'], ['#/tagihan' + qs({ periode: per, status: 'Menunggu Verifikasi' }), 'Menunggu', 'Menunggu Verifikasi'], ['#/tagihan' + qs({ periode: per, status: 'Lunas' }), 'Lunas', 'Lunas']], stt) + '</div>' +
    (list.length ? '<div class="daftar">' + list.map(function (t) { return barisTagihan(t, { siswa: true, aksi: aksi }); }).join('') + '</div>' : kosong('Tidak ada tagihan', 'Ubah filter atau terbitkan tagihan bulan ini.', 'receipt'));
  ctx.on('change', '[data-filter="periode"]', function (e, s) { location.hash = '#/tagihan' + qs({ periode: s.value, status: stt }); });
  var cari = function (id) { return d.tagihan.filter(function (t) { return t.id === id; })[0]; };
  ctx.aksi('terbit', function () { formTerbit(); });
  ctx.aksi('ingat', function (b) { tombolMuat(b, T('tagihan.ingatkan', { id: b.getAttribute('data-id'), kanal: 'wa' })).then(function (x) { toast(x.antre + ' pesan WhatsApp masuk antrean.'); }, galatToast); });
  ctx.aksi('ingat-email', function (b) { tombolMuat(b, T('tagihan.ingatkan', { id: b.getAttribute('data-id'), kanal: 'email' })).then(function (x) { toast(x.antre + ' email masuk antrean.'); }, galatToast); });
  ctx.aksi('batal', function (b) { var t = cari(b.getAttribute('data-id')); konfirmasi({ judul: 'Batalkan tagihan?', pesan: esc(t.siswa) + ' · ' + esc(t.label) + ' · ' + esc(rp(t.nominal)), ok: 'Batalkan tagihan', bahaya: true, alasan: true, alasanLabel: 'Alasan pembatalan (wajib, dicatat di log audit)', alasanContoh: 'mis. Salah terbit, siswa cuti' }).then(function (a) { if (a) simpan('tagihan.batal', { id: t.id, alasan: a }).then(function () { toast('Tagihan dibatalkan.'); }, galatToast); }); });
  ctx.aksi('ubah', function (b) {
    var t = cari(b.getAttribute('data-id'));
    Modal.buka({
      judul: 'Ubah tagihan', isi: '<form class="form"><div class="info">' + ikon('receipt', 'k') + '<span>' + esc(t.siswa) + ' · ' + esc(t.label) + '<br><small>Nominal paket ' + esc(rp(t.nominal_asal)) + '</small></span></div><div class="grid-2">' + inp('potongan', 'Potongan (Rp)', t.potongan, { type: 'number', attr: ' min="0" max="' + t.nominal_asal + '"' }) + inp('jatuh_tempo', 'Jatuh tempo', t.jatuh_tempo, { type: 'date' }) + '</div>' + area('alasan', 'Alasan perubahan (wajib)', '', { ph: 'mis. Beasiswa bulan ini' }) + '</form>',
      simpan: function (f) { f.id = t.id; return simpan('tagihan.ubah', f).then(function (x) { toast('Tagihan diubah menjadi ' + rp(x.nominal) + '.'); }); }
    });
  });
}
function formTerbit() {
  var bln = []; for (var i = -1; i < 6; i++) bln.push(CC.tambahBulan(CC.periodeIni(), i));
  Q('akun.list', {}).then(function (a) {
    var siswa = a.akun.filter(function (x) { return x.siswa && x.status === 'aktif'; });
    Modal.buka({
      judul: 'Terbitkan tagihan bulanan', lebar: true,
      isi: '<form class="form">' + medan('periode', 'Bulan (boleh beberapa sekaligus — tetap jadi tagihan terpisah per bulan)', '<div class="pilih-grid">' + bln.map(function (b) { return '<label><input type="checkbox" name="periode" data-banyak value="' + b + '"' + (b === CC.periodeIni() ? ' checked' : '') + '>' + esc(CC.labelPeriode(b)) + '</label>'; }).join('') + '</div>') +
        medan('id_siswa', 'Siswa', '<label class="cek" style="margin-bottom:8px"><input type="checkbox" id="semua-siswa" checked>Semua siswa aktif (' + siswa.length + ')</label><div class="pilih-grid" id="pilih-siswa" hidden>' + siswa.map(function (s) { return '<label><input type="checkbox" name="id_siswa" data-banyak value="' + s.siswa.id + '">' + esc(s.nama) + '</label>'; }).join('') + '</div>') +
        '<div id="pratinjau-terbit"></div></form>',
      ok: 'Terbitkan',
      siap: function (m) {
        var pr = m.el.querySelector('#pratinjau-terbit'), semua = m.el.querySelector('#semua-siswa');
        var muat = debounce(function () {
          var f = ambilForm(m.el); if (!f.periode.length) { pr.innerHTML = ''; return; }
          pr.innerHTML = '<div class="kerangka" style="height:80px"></div>';
          Q('tagihan.calon', { periode: f.periode, id_siswa: semua.checked ? [] : f.id_siswa }, { ttl: 5000 }).then(function (c) {
            var jadi = c.calon.filter(function (x) { return !x.lewati; }), lewat = c.calon.filter(function (x) { return x.lewati; });
            pr.innerHTML = '<div class="info mint">' + ikon('receipt', 'k') + '<span><b>' + jadi.length + ' tagihan</b> akan terbit · total ' + esc(rp(jadi.reduce(function (s, x) { return s + x.nominal; }, 0))) + (lewat.length ? '<br><small>' + lewat.length + ' dilewati: ' + esc(lewat.slice(0, 4).map(function (x) { return x.siswa + ' ' + CC.labelPeriode(x.periode).split(' ')[0] + ' (' + x.lewati.toLowerCase() + ')'; }).join('; ')) + (lewat.length > 4 ? '…' : '') + '</small>' : '') + '</span></div>' +
              (jadi.length ? '<div class="tabel-wrap" style="max-height:220px;overflow:auto;margin-top:10px"><table class="tabel"><tbody>' + jadi.map(function (x) { return '<tr><td>' + esc(x.siswa) + '</td><td>' + esc(CC.labelPeriode(x.periode)) + '</td><td class="mono" style="text-align:right">' + (x.potongan ? '<small class="muted"><s>' + esc(rp(x.nominal_asal)) + '</s></small> ' : '') + esc(rp(x.nominal)) + '</td></tr>'; }).join('') + '</tbody></table></div>' : '');
          }, function (er) { pr.innerHTML = '<div class="galat-hal">' + esc(er.message) + '</div>'; });
        }, 250);
        semua.addEventListener('change', function () { m.el.querySelector('#pilih-siswa').hidden = semua.checked; muat(); });
        m.el.addEventListener('change', function (e) { if (e.target.name === 'periode' || e.target.name === 'id_siswa') muat(); });
        muat();
      },
      simpan: function (f) {
        if (!f.periode.length) throw new ApiError('VALIDATION', 'Pilih bulan.', { periode: 'Pilih minimal satu bulan.' });
        var semua = document.querySelector('#semua-siswa').checked;
        if (!semua && !f.id_siswa.length) throw new ApiError('VALIDATION', 'Pilih siswa.', { id_siswa: 'Pilih siswa atau centang semua.' });
        return simpan('tagihan.terbit', { periode: f.periode, id_siswa: semua ? 'semua' : f.id_siswa }).then(function (h) { toast(h.dibuat + ' tagihan terbit' + (h.dilewati ? ', ' + h.dilewati + ' dilewati' : '') + '.'); });
      }
    });
  }, galatToast);
}

function verifikasi(ctx, d, tabs) {
  ctx.el.innerHTML = tabs + '<div class="bagian"><div class="bagian-h"><h2>Antrean verifikasi <span class="soft">(' + d.antrean.length + ' bukti)</span></h2><span class="muted">Disetujui = semua tagihan di bukti itu lunas sekaligus</span></div>' +
    (d.antrean.length ? '<div class="grid-2">' + d.antrean.map(function (b) {
      var cocok = b.nominal >= b.total;
      return '<div class="kartu ' + (cocok ? 'kuning' : 'pink') + '" style="display:flex;flex-direction:column;gap:12px"><div class="baris antara"><span class="baris">' + avatar(b.siswa) + '<span><b style="font-weight:500">' + esc(b.siswa) + '</b><br><small class="muted">dikirim ' + esc(b.dikirim_oleh) + ' · ' + esc(tgl(b.dibuat_pada, true)) + '</small></span></span><span class="pil-putih">' + ikon('hourglass', 'kk') + 'Menunggu</span></div>' +
        '<div class="kartu" style="padding:12px 14px;display:grid;gap:6px">' + b.tagihan.map(function (t) { return '<div class="baris antara"><span>' + esc(t.label) + '</span><span class="mono">' + esc(rp(t.nominal)) + '</span></div>'; }).join('') + '<div class="pemisah"></div><div class="baris antara"><b style="font-weight:500">Total tagihan</b><b class="mono">' + esc(rp(b.total)) + '</b></div><div class="baris antara"><span>Ditransfer ' + esc(tgl(b.tanggal_bayar)) + '</span><b class="mono" style="color:' + (cocok ? 'var(--success-teks)' : 'var(--danger-teks)') + '">' + esc(rp(b.nominal)) + '</b></div>' + (b.nominal > b.total ? '<small class="muted">Kelebihan ' + esc(rp(b.nominal - b.total)) + ' akan dicatat.</small>' : '') + '</div>' +
        (b.catatan ? '<small>“' + esc(b.catatan) + '”</small>' : '') +
        '<div class="baris"><button class="tombol kecil sekunder" data-aksi="bukti" data-id="' + b.id + '">' + ikon('eye', 'kk') + 'Lihat bukti</button><span class="tumbuh"></span><button class="tombol kecil sekunder" data-aksi="tolak" data-id="' + b.id + '">Tolak</button><button class="tombol kecil hijau" data-aksi="setuju" data-id="' + b.id + '">' + ikon('check', 'kk') + 'Setujui</button></div></div>';
    }).join('') + '</div>' : kosong('Tidak ada bukti yang menunggu', 'Bukti transfer dari murid/orang tua akan muncul di sini.', 'check-c')) + '</div>' +
    '<div class="bagian"><div class="bagian-h"><h2>Riwayat verifikasi</h2></div>' + (d.riwayat.length ? '<div class="daftar">' + d.riwayat.map(function (b) { return '<div class="baris-item"><span class="bul">' + ikon(b.status === 'disetujui' ? 'check-c' : 'x', 'k') + '</span><span class="t"><b>' + esc(b.siswa) + ' · ' + esc(rp(b.nominal)) + '</b><small>' + esc(tgl(b.waktu_verifikasi, true)) + ' oleh ' + esc(b.diverifikasi_oleh) + (b.no_kwitansi ? ' · ' + esc(b.no_kwitansi) : '') + (b.status === 'ditolak' && b.catatan ? ' · ' + esc(b.catatan) : '') + '</small></span><span class="baris rapat kanan-hp">' + statusBadge(b.status) + (b.status === 'disetujui' ? '<a class="tombol kecil lembut" href="#/kwitansi/' + b.id + '">Kwitansi</a>' : '') + '</span></div>'; }).join('') + '</div>' : '<p class="muted">Belum ada.</p>') + '</div>';
  ctx.aksi('bukti', function (b) { tombolMuat(b, Q('bayar.bukti', { id: b.getAttribute('data-id') }, { ttl: 600000 })).then(function (f) { if (f.mime === 'application/pdf') { var u = URL.createObjectURL(b64keBlob(f.base64, f.mime)); window.open(u, '_blank'); } else pratinjauGambar('data:' + f.mime + ';base64,' + f.base64); }, galatToast); });
  ctx.aksi('setuju', function (b) {
    var x = d.antrean.filter(function (y) { return y.id === b.getAttribute('data-id'); })[0];
    konfirmasi({ judul: 'Setujui pembayaran?', pesan: esc(x.siswa) + ' · ' + x.tagihan.length + ' tagihan · ' + esc(rp(x.nominal)) + '. Kwitansi bernomor dibuat dan dikirim ke email orang tua (bila ada).', ok: 'Setujui' }).then(function (y) {
      if (y) tombolMuat(b, simpan('bayar.verifikasi', { id: x.id, setuju: true })).then(function (r) { toast('Lunas · kwitansi ' + r.no_kwitansi, 'ok', { label: 'Lihat', fn: function () { location.hash = '#/kwitansi/' + x.id; } }); }, galatToast);
    });
  });
  ctx.aksi('tolak', function (b) { konfirmasi({ judul: 'Tolak bukti transfer?', pesan: 'Semua tagihan di bukti ini kembali menjadi Belum Bayar.', ok: 'Tolak bukti', bahaya: true, alasan: true, alasanLabel: 'Alasan (dikirim ke orang tua)', alasanContoh: 'mis. Nominal di bukti tidak terbaca' }).then(function (a) { if (a) simpan('bayar.verifikasi', { id: b.getAttribute('data-id'), setuju: false, catatan: a }).then(function () { toast('Bukti ditolak.'); }, galatToast); }); });
}

function potongan(ctx, d, akun, tabs) {
  var siswa = akun.akun.filter(function (a) { return a.siswa; });
  ctx.el.innerHTML = '<div class="baris antara">' + tabs + '<button class="tombol" data-aksi="baru">' + ikon('plus', 'k') + 'Potongan</button></div><div class="info">' + ikon('info', 'k') + '<span>Potongan diterapkan saat tagihan <b>diterbitkan</b>. Untuk tagihan yang sudah terbit, pakai tombol ubah di daftar tagihan.</span></div>' +
    (d.potongan.length ? '<div class="daftar">' + d.potongan.map(function (p) { return '<div class="baris-item"><span class="bul" style="background:var(--card-lilac)">' + ikon('star', 'k') + '</span><span class="t"><b>' + esc(p.siswa) + ' · ' + (p.tipe === 'persen' ? p.nilai + '%' : p.tipe === 'gratis' ? 'Gratis' : esc(rp(p.nilai))) + '</b><small>' + esc(p.alasan) + ' · ' + (p.mulai || p.sampai ? esc((p.mulai ? CC.labelPeriode(p.mulai) : 'awal') + ' – ' + (p.sampai ? CC.labelPeriode(p.sampai) : 'seterusnya')) : 'semua periode') + '</small></span><span class="baris rapat kanan-hp">' + statusBadge(p.aktif === 'tidak' ? 'nonaktif' : 'aktif') + '<button class="tombol kecil sekunder" data-aksi="ubah" data-id="' + p.id + '">Ubah</button></span></div>'; }).join('') + '</div>' : kosong('Belum ada potongan', 'Tambahkan beasiswa, diskon saudara, atau gratis.', 'star'));
  var form = function (p) {
    p = p || {};
    Modal.buka({
      judul: p.id ? 'Ubah potongan' : 'Potongan / beasiswa', isi: '<form class="form">' + pilih('id_siswa', 'Siswa', p.id_siswa, siswa.map(function (s) { return [s.siswa.id, s.nama]; })) + '<div class="grid-2">' + pilih('tipe', 'Tipe', p.tipe || 'persen', [['persen', 'Persen (%)'], ['nominal', 'Nominal (Rp)'], ['gratis', 'Gratis']]) + inp('nilai', 'Nilai', p.nilai || '', { type: 'number', attr: ' min="0"' }) + '</div>' +
        '<div class="grid-2">' + inp('mulai', 'Mulai periode (opsional)', p.mulai, { type: 'month' }) + inp('sampai', 'Sampai periode (opsional)', p.sampai, { type: 'month' }) + '</div>' + inp('alasan', 'Alasan', p.alasan, { ph: 'mis. Beasiswa prestasi' }) + pilih('aktif', 'Status', p.aktif || 'ya', [['ya', 'Aktif'], ['tidak', 'Nonaktif']]) + '</form>',
      simpan: function (f) { f.id = p.id; return simpan('potongan.simpan', f).then(function () { toast('Potongan disimpan.'); }); }
    });
  };
  ctx.aksi('baru', function () { form(); });
  ctx.aksi('ubah', function (b) { form(d.potongan.filter(function (p) { return p.id === b.getAttribute('data-id'); })[0]); });
}

function rekap(ctx, d, tabs) {
  var th = +d.tahun, bln = CC.periodeIni();
  ctx.el.innerHTML = '<div class="baris antara">' + tabs + '<div class="baris rapat"><a class="tombol bulat kecil sekunder" href="#/tagihan?tab=rekap&tahun=' + (th - 1) + '" aria-label="Tahun sebelumnya">' + ikon('chev-l', 'kk') + '</a><b class="mono">' + th + '</b><a class="tombol bulat kecil sekunder" href="#/tagihan?tab=rekap&tahun=' + (th + 1) + '" aria-label="Tahun berikutnya">' + ikon('chev-r', 'kk') + '</a><button class="tombol kecil sekunder" data-aksi="excel">' + ikon('sheet', 'kk') + 'Excel</button></div></div>' +
    '<div class="kartu"><div class="baris antara"><div><h3>Pemasukan ' + th + '</h3><small class="muted">Dari pembayaran yang disetujui, per bulan verifikasi</small></div><b style="font-size:24px" class="mono">' + esc(rp(d.total)) + '</b></div>' + Grafik.kolom(d.bulan.map(function (b) { return { label: b.label, nilai: b.pemasukan, sorot: b.periode === bln }; }), { format: rp, aria: 'Pemasukan per bulan' }) + '</div>' +
    '<div class="kartu"><div class="tabel-wrap"><table class="tabel"><thead><tr><th>Periode</th><th style="text-align:right">Terbit</th><th style="text-align:right">Lunas</th><th style="text-align:right">Tunggakan</th><th style="text-align:right">Pemasukan</th></tr></thead><tbody>' + d.bulan.map(function (b) { return '<tr><td>' + esc(b.label) + '</td><td class="mono" style="text-align:right">' + esc(rp(b.terbit)) + '</td><td class="mono" style="text-align:right">' + esc(rp(b.lunas)) + '</td><td class="mono" style="text-align:right;color:' + (b.tunggakan ? 'var(--danger-teks)' : 'inherit') + '">' + esc(rp(b.tunggakan)) + '</td><td class="mono" style="text-align:right"><b style="font-weight:500">' + esc(rp(b.pemasukan)) + '</b></td></tr>'; }).join('') + '</tbody></table></div></div>' +
    '<div class="bagian"><div class="bagian-h"><h2>Daftar tunggakan <span class="soft">(' + d.tunggakan.length + ')</span></h2></div>' + (d.tunggakan.length ? '<div class="daftar">' + d.tunggakan.map(function (t) { return barisTagihan(t, { siswa: true }); }).join('') + '</div>' : kosong('Tidak ada tunggakan', '', 'check-c')) + '</div>';
  ctx.aksi('excel', function () {
    XLSX.unduh('Rekap-Pemasukan-' + th + '.xlsx', [
      { nama: 'Rekap ' + th, baris: [['Periode', 'Terbit (Rp)', 'Lunas (Rp)', 'Tunggakan (Rp)', 'Pemasukan (Rp)']].concat(d.bulan.map(function (b) { return [b.label + ' ' + th, b.terbit, b.lunas, b.tunggakan, b.pemasukan]; })) },
      { nama: 'Tunggakan', baris: [['Siswa', 'Periode', 'Nominal (Rp)', 'Status', 'Jatuh tempo']].concat(d.tunggakan.map(function (t) { return [t.siswa, t.label, t.nominal, t.status, t.jatuh_tempo]; })) }
    ]);
  });
}

/* ---------- kwitansi (cetak / unduh PDF) ---------- */
Router.daftar('kwitansi', {
  judul: 'Kwitansi', grup: 'tagihan',
  muat: function (q, args) { return [['kwitansi.data', { id: args[0] }]]; },
  render: function (ctx) {
    return muatSemua(this.muat(ctx.q, ctx.args)).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0];
      ctx.judul('Kwitansi ' + d.no, d.siswa);
      ctx.el.innerHTML = '<div class="baris no-print"><a class="tombol kecil sekunder" href="#/tagihan">' + ikon('arrow-l', 'kk') + 'Tagihan</a><span class="tumbuh"></span><button class="tombol kecil sekunder" data-aksi="cetak">' + ikon('printer', 'kk') + 'Cetak / simpan PDF</button>' + (d.ada_pdf ? '<button class="tombol kecil" data-aksi="pdf">' + ikon('download', 'kk') + 'Unduh PDF</button>' : '') + '</div>' +
        '<div class="kertas">' + CC.kwitansiHTML(d, { qr: 'svg' }) + '</div>' + (d.ada_pdf ? '' : '<p class="muted no-print" style="font-size:12.5px">PDF resmi sedang disiapkan server dan dikirim lewat email. Sementara itu pakai tombol Cetak → Simpan sebagai PDF.</p>');
      ctx.aksi('cetak', function () { window.print(); });
      ctx.aksi('pdf', function (b) { tombolMuat(b, Q('kwitansi.pdf', { id: d.id }, { ttl: 600000 })).then(function (f) { if (f.belum) return toast('PDF belum siap. Pakai Cetak → Simpan sebagai PDF.', 'galat'); unduhBlob(b64keBlob(f.base64, f.mime || 'application/pdf'), f.nama || d.no + '.pdf'); }, galatToast); });
    });
  }
});
