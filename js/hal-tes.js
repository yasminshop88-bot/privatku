/* PrivatKu · Bank soal & tes (CBT mini): daftar, kerjakan (latihan/ujian), hasil, penilaian esai (PRD 5.4) */
Router.daftar('tes', {
  judul: 'Tes', grup: 'kelas', kerangka: 'daftar',
  muat: function (q) {
    if (!staf()) return [['tes.list', pSiswa()]];
    var tab = (q && q.tab) || 'tes';
    return tab === 'soal' ? [['soal.list', {}], ['kelas.struktur', {}]] : tab === 'nilai' ? [['hasil.list', {}]] : [['tes.list', {}], ['soal.list', {}]];
  },
  render: function (ctx) {
    var self = this;
    return muatSemua(this.muat(ctx.q)).then(function (h) {
      if (ctx.basi()) return;
      if (!staf()) return tesSiswa(ctx, h[0]);
      var tab = ctx.q.tab || 'tes', b = (Sesi.boot || {}).badge || {};
      ctx.judul('Bank soal & tes');
      var tabs = tabPil([['#/tes', 'Paket tes', 'tes'], ['#/tes?tab=soal', 'Bank soal', 'soal'], ['#/tes?tab=nilai', 'Hasil & penilaian', 'nilai', b.nilai || '']], tab);
      if (tab === 'soal') return bankSoal(ctx, h[0], h[1], tabs);
      if (tab === 'nilai') return penilaian(ctx, h[0], tabs);
      return paketTes(ctx, h[0], h[1], tabs);
    });
  }
});

function tesSiswa(ctx, d) {
  var ortu = peran() === 'orang_tua';
  ctx.judul(ortu ? 'Hasil tes anak' : 'Tes & latihan');
  var belum = d.tes.filter(function (t) { return !t.hasil.length; }), sudah = d.tes.filter(function (t) { return t.hasil.length; });
  var kartu = function (t, i) {
    var akhir = t.hasil[0], warna = ['mint', 'pink', 'kuning', 'lilac'][i % 4];
    return '<div class="kartu ' + warna + '" style="display:flex;flex-direction:column;gap:12px;min-height:170px">' + (akhir ? '<span class="lencana">' + ikon('star', 'kk bintang') + (akhir.status === 'menunggu_nilai' ? 'dinilai' : akhir.skor) + '</span>' : '') +
      '<div class="kategori" style="display:flex;gap:8px;align-items:center;font-size:13px"><span class="pil-putih">' + (t.mode === 'ujian' ? ikon('clock', 'kk') + 'Ujian · ' + t.durasi_menit + ' mnt' : ikon('zap', 'kk') + 'Latihan') + '</span></div>' +
      '<b style="font-weight:500;font-size:18px;padding-right:60px">' + esc(t.judul) + '</b><small class="muted">' + t.jumlah_soal + ' soal' + (t.mapel ? ' · ' + esc(t.mapel) : '') + (akhir ? ' · terakhir ' + esc(tgl(akhir.waktu)) : '') + '</small>' +
      '<div class="baris" style="margin-top:auto">' + (akhir ? '<a class="tombol kecil sekunder" href="#/hasil/' + akhir.id + '">' + (akhir.status === 'menunggu_nilai' ? 'Menunggu nilai' : 'Lihat hasil') + '</a>' : '') +
      (!ortu && (!akhir || t.mode === 'latihan') ? '<a class="tombol kecil" href="#/kerjakan/' + t.id + '">' + ikon('play', 'kk') + (akhir ? 'Kerjakan lagi' : 'Mulai') + '</a>' : '') + (ortu && !akhir ? '<span class="status tunggu">Belum dikerjakan</span>' : '') + '</div></div>';
  };
  ctx.el.innerHTML = tabKelas('tes') + chipAnak() +
    '<div class="bagian"><div class="bagian-h"><h2>' + (ortu ? 'Belum dikerjakan' : 'Tes untuk kamu') + ' <span class="soft">(' + belum.length + ')</span></h2></div>' + (belum.length ? '<div class="grid-auto">' + belum.map(kartu).join('') + '</div>' : kosong('Semua tes sudah dikerjakan', 'Tes baru dari guru akan muncul di sini.', 'check-c')) + '</div>' +
    (sudah.length ? '<div class="bagian"><div class="bagian-h"><h2>Riwayat <span class="soft">(' + sudah.length + ')</span></h2></div><div class="grid-auto">' + sudah.map(function (t, i) { return kartu(t, i + 1); }).join('') + '</div></div>' : '');
}

function paketTes(ctx, d, soal, tabs) {
  var baris = d.tes.map(function (t) {
    return '<tr><td><b style="font-weight:500">' + esc(t.judul) + '</b><br><small class="muted">' + (t.mode === 'ujian' ? 'Ujian · ' + t.durasi_menit + ' menit' : 'Latihan') + ' · ' + t.jumlah_soal + ' soal' + (t.mapel ? ' · ' + esc(t.mapel) : '') + '</small></td>' +
      '<td>' + (t.status === 'terbit' ? '<span class="status ok">Terbit</span>' : '<span class="status">Draf</span>') + '</td><td class="mono">' + t.peserta + ' peserta' + (t.menunggu_nilai ? ' · <span class="status tunggu">' + t.menunggu_nilai + ' dinilai</span>' : '') + '</td><td class="mono">' + (t.rata == null ? '–' : '★ ' + t.rata) + '</td>' +
      '<td class="aksi"><a class="tombol kecil lembut" href="#/kerjakan/' + t.id + '">Uji coba</a><button class="tombol kecil sekunder" data-aksi="ubah-tes" data-id="' + t.id + '">Ubah</button></td></tr>';
  }).join('');
  ctx.el.innerHTML = tabKelas('tes') + '<div class="baris antara">' + tabs + '<button class="tombol" data-aksi="tes-baru">' + ikon('plus', 'k') + 'Paket tes</button></div>' +
    (d.tes.length ? '<div class="kartu"><div class="tabel-wrap"><table class="tabel kartu-hp"><thead><tr><th>Tes</th><th>Status</th><th>Peserta</th><th>Rata</th><th></th></tr></thead><tbody>' + baris + '</tbody></table></div></div>' : kosong('Belum ada tes', 'Buat soal di Bank soal, lalu susun menjadi paket tes.', 'check-c'));
  ctx.aksi('tes-baru', function () { formTes({}, soal); });
  ctx.aksi('ubah-tes', function (b) { formTes(d.tes.filter(function (t) { return t.id === b.getAttribute('data-id'); })[0], soal); });
}
function formTes(t, soal) {
  t = t || {}; var dipilih = t.daftar_id_soal || [];
  Promise.all([Q('akun.list', {}), Q('kelas.struktur', {})]).then(function (h) {
    var siswa = h[0].akun.filter(function (a) { return a.siswa; }), bab = [['', '— Umum —']], sas = CC.daftarId(t.sasaran || 'semua');
    h[1].mapel.forEach(function (m) { m.bab.forEach(function (b) { bab.push([b.id, m.nama + ' · ' + b.bab]); }); });
    Modal.buka({
      judul: t.id ? 'Ubah paket tes' : 'Paket tes baru', lebar: true,
      isi: '<form class="form">' + inp('judul', 'Judul tes', t.judul, { ph: 'mis. Tryout Matematika — Aljabar' }) +
        '<div class="grid-3">' + pilih('mode', 'Mode', t.mode || 'latihan', [['latihan', 'Latihan (pembahasan langsung)'], ['ujian', 'Ujian (pakai timer)']]) + inp('durasi_menit', 'Durasi ujian (menit)', t.durasi_menit || 30, { type: 'number', attr: ' min="1"' }) + pilih('status', 'Status', t.status || 'draf', [['draf', 'Draf (tersembunyi)'], ['terbit', 'Terbit']]) + '</div>' +
        pilih('id_bab', 'Bab terkait', t.id_bab || '', bab) +
        medan('sasaran', 'Untuk siswa', '<div class="pilih-grid"><label><input type="checkbox" name="sasaran" data-banyak value="semua"' + (sas.indexOf('semua') >= 0 ? ' checked' : '') + '>Semua siswa</label>' + siswa.map(function (s) { return '<label><input type="checkbox" name="sasaran" data-banyak value="' + s.siswa.id + '"' + (sas.indexOf(s.siswa.id) >= 0 ? ' checked' : '') + '>' + esc(s.nama) + '</label>'; }).join('') + '</div>') +
        medan('daftar_id_soal', 'Pilih soal (' + soal.soal.length + ' di bank soal)', '<div style="max-height:300px;overflow:auto;display:grid;gap:6px">' + soal.soal.map(function (s) { return '<label class="cek" style="background:var(--surface-2);padding:10px 12px;border-radius:12px;align-items:flex-start"><input type="checkbox" name="daftar_id_soal" data-banyak value="' + s.id + '"' + (dipilih.indexOf(s.id) >= 0 ? ' checked' : '') + '><span><span class="status mint" style="margin-right:6px">' + esc(s.tag_sub_bab) + '</span><small class="muted">' + esc(s.tipe) + '</small><br>' + esc(s.teks.slice(0, 140)) + '</span></label>'; }).join('') + '</div>') + '</form>',
      kaki: (t.id ? '<button class="tombol bahaya" data-aksi-hapus style="margin-right:auto">' + ikon('trash', 'kk') + 'Hapus</button>' : '') + '<button class="tombol sekunder" data-tutup>Batal</button><button class="tombol" data-ok>Simpan</button>',
      siap: function (m) { var hp = m.el.querySelector('[data-aksi-hapus]'); if (hp) hp.onclick = function () { konfirmasi({ judul: 'Hapus tes?', pesan: 'Tes yang sudah punya hasil tidak bisa dihapus (ubah ke Draf).', ok: 'Hapus', bahaya: true }).then(function (y) { if (y) simpan('tes.hapus', { id: t.id }).then(function () { m.tutup(); toast('Tes dihapus.'); }, galatToast); }); }; },
      simpan: function (f) { f.id = t.id; return simpan('tes.simpan', f).then(function () { toast('Paket tes disimpan.'); }); }
    });
  }, galatToast);
}

function bankSoal(ctx, d, struktur, tabs) {
  var tag = ctx.q.tag || '';
  var list = d.soal.filter(function (s) { return !tag || s.tag_sub_bab === tag; });
  ctx.el.innerHTML = tabKelas('tes') + '<div class="baris antara">' + tabs + '<button class="tombol" data-aksi="soal-baru">' + ikon('plus', 'k') + 'Soal</button></div>' +
    tabPil([['#/tes?tab=soal', 'Semua tag', '']].concat(d.tag.map(function (t) { return ['#/tes?tab=soal&tag=' + encodeURIComponent(t), t, t]; })), tag) +
    (list.length ? '<div class="daftar">' + list.map(function (s, i) {
      return '<div class="baris-item" style="align-items:flex-start"><span class="bul">' + (i + 1) + '</span><span class="t"><span class="baris rapat"><span class="status mint">' + esc(s.tag_sub_bab) + '</span><span class="status">' + esc({ PG: 'Pilihan ganda', isian: 'Isian singkat', esai: 'Esai + foto' }[s.tipe]) + '</span>' + (s.bab ? '<small class="muted">' + esc(s.bab) + '</small>' : '') + '</span>' +
        '<span style="display:block;margin-top:6px;white-space:pre-wrap">' + esc(s.teks) + '</span>' + (s.tipe === 'PG' ? '<small class="muted">Kunci: ' + esc(s.kunci) + '. ' + esc(s.pilihan[CC.HURUF.indexOf(s.kunci)] || '') + '</small>' : s.tipe === 'isian' ? '<small class="muted">Kunci: ' + esc(s.kunci) + '</small>' : '') + '</span>' +
        '<button class="tombol bulat kecil sekunder" data-aksi="soal-ubah" data-id="' + s.id + '" aria-label="Ubah soal">' + ikon('edit', 'kk') + '</button></div>';
    }).join('') + '</div>' : kosong('Belum ada soal', 'Setiap soal wajib punya tag sub-bab (dasar analisa otomatis).', 'list'));
  ctx.aksi('soal-baru', function () { formSoal({ tag_sub_bab: tag }, d, struktur); });
  ctx.aksi('soal-ubah', function (b) { formSoal(d.soal.filter(function (s) { return s.id === b.getAttribute('data-id'); })[0], d, struktur); });
}
function formSoal(s, d, struktur) {
  s = s || {}; var bab = [['', '— Umum —']]; struktur.mapel.forEach(function (m) { m.bab.forEach(function (b) { bab.push([b.id, m.nama + ' · ' + b.bab]); }); });
  var p = s.pilihan || ['', '', '', ''];
  var blokPG = function () { return '<div id="blok-pg" class="form" style="gap:8px">' + CC.HURUF.slice(0, 5).map(function (h, i) { return '<div class="baris" style="flex-wrap:nowrap"><label class="cek" title="Jadikan kunci"><input type="radio" name="kunci" value="' + h + '"' + (s.kunci === h ? ' checked' : '') + '><b style="width:16px">' + h + '</b></label><input class="input tumbuh" name="pil_' + i + '" value="' + esc(p[i] || '') + '" placeholder="Pilihan ' + h + (i > 1 ? ' (opsional)' : '') + '"></div>'; }).join('') + '<small class="muted">Pilih bulatan di kiri untuk menandai kunci jawaban.</small></div>'; };
  Modal.buka({
    judul: s.id ? 'Ubah soal' : 'Soal baru', lebar: true,
    isi: '<form class="form"><div class="grid-3">' + pilih('tipe', 'Tipe', s.tipe || 'PG', [['PG', 'Pilihan ganda'], ['isian', 'Isian singkat'], ['esai', 'Esai (foto jawaban)']]) +
      inp('tag_sub_bab', 'Tag sub-bab', s.tag_sub_bab, { ph: 'mis. Aljabar', attr: ' list="dl-tagsoal"' }) + inp('bobot', 'Bobot', s.bobot || 1, { type: 'number', attr: ' min="1" max="10"' }) + '</div>' +
      '<datalist id="dl-tagsoal">' + d.tag.map(function (t) { return '<option value="' + esc(t) + '">'; }).join('') + '</datalist>' +
      pilih('id_bab', 'Bab', s.id_bab || '', bab) + area('teks', 'Teks soal', s.teks, { ph: 'Tulis pertanyaan…' }) +
      '<div id="kunci-pg">' + medan('kunci', 'Pilihan & kunci jawaban', blokPG()) + '</div>' +
      '<div id="kunci-isian">' + inp('kunci_isian', 'Kunci jawaban', s.tipe === 'isian' ? s.kunci : '', { ph: 'mis. 5|lima', bantu: 'Pisahkan beberapa jawaban benar dengan tanda |' }) + '</div>' +
      area('pembahasan', 'Pembahasan', s.pembahasan, { ph: 'Ditampilkan setelah murid menjawab (latihan) atau setelah tes selesai (ujian).' }) + '</form>',
    kaki: (s.id ? '<button class="tombol bahaya" data-aksi-hapus style="margin-right:auto">' + ikon('trash', 'kk') + 'Hapus</button>' : '') + '<button class="tombol sekunder" data-tutup>Batal</button><button class="tombol" data-ok>Simpan</button>',
    siap: function (m) {
      var atur = function () { var t = m.el.querySelector('[name=tipe]').value; m.el.querySelector('#kunci-pg').hidden = t !== 'PG'; m.el.querySelector('#kunci-isian').hidden = t !== 'isian'; };
      m.el.querySelector('[name=tipe]').addEventListener('change', atur); atur();
      var hp = m.el.querySelector('[data-aksi-hapus]'); if (hp) hp.onclick = function () { konfirmasi({ judul: 'Hapus soal?', pesan: 'Soal yang masih dipakai di paket tes tidak bisa dihapus.', ok: 'Hapus', bahaya: true }).then(function (y) { if (y) simpan('soal.hapus', { id: s.id }).then(function () { m.tutup(); toast('Soal dihapus.'); }, galatToast); }); };
    },
    simpan: function (f) {
      var o = { id: s.id, tipe: f.tipe, teks: f.teks, tag_sub_bab: f.tag_sub_bab, id_bab: f.id_bab, bobot: f.bobot, pembahasan: f.pembahasan };
      if (f.tipe === 'PG') { o.pilihan = [0, 1, 2, 3, 4].map(function (i) { return f['pil_' + i]; }); while (o.pilihan.length && !o.pilihan[o.pilihan.length - 1]) o.pilihan.pop(); o.kunci = f.kunci; }
      else if (f.tipe === 'isian') o.kunci = f.kunci_isian;
      return simpan('soal.simpan', o).then(function () { toast('Soal disimpan.'); });
    }
  });
}

function penilaian(ctx, d, tabs) {
  var tunggu = d.hasil.filter(function (h) { return h.status === 'menunggu_nilai'; }), lain = d.hasil.filter(function (h) { return h.status !== 'menunggu_nilai'; });
  var baris = function (h) { return '<a class="baris-item klik" href="#/hasil/' + h.id + '">' + avatar(h.siswa) + '<span class="t"><b>' + esc(h.siswa) + '</b><small>' + esc(h.tes) + ' · ' + esc(tgl(h.waktu, true)) + '</small></span><span class="baris rapat kanan-hp">' + (h.status === 'menunggu_nilai' ? statusBadge('menunggu_nilai') : '<b class="mono" style="font-size:18px">' + h.skor + '</b>') + '</span></a>'; };
  ctx.el.innerHTML = tabKelas('tes') + tabs +
    '<div class="bagian"><div class="bagian-h"><h2>Perlu dinilai <span class="soft">(' + tunggu.length + ')</span></h2></div>' + (tunggu.length ? '<div class="daftar">' + tunggu.map(baris).join('') + '</div>' : kosong('Tidak ada jawaban esai yang menunggu', '', 'check-c')) + '</div>' +
    '<div class="bagian"><div class="bagian-h"><h2>Hasil terbaru</h2></div><div class="daftar">' + lain.slice(0, 60).map(baris).join('') + '</div></div>';
}

/* ---------- kerjakan tes ---------- */
var TesAktif = null;
Router.daftar('kerjakan', {
  judul: 'Tes', grup: 'kelas', peran: ['operator', 'admin', 'murid'],
  muat: function (q, args) { return [['tes.soal', { id: args[0] }]]; },
  render: function (ctx) {
    var idTes = ctx.args[0];
    return Q('tes.soal', { id: idTes }).then(function (d) {
      if (ctx.basi()) return;
      var kunciSimpan = 'tes_' + Sesi.uid() + '_' + idTes, simpanan = {};
      try { simpanan = JSON.parse(localStorage.getItem(kunciSimpan) || '{}'); } catch (e) { }
      if (!TesAktif || TesAktif.id !== idTes) TesAktif = { id: idTes, i: 0, jawab: simpanan.jawab || {}, foto: {}, cek: {}, mulai: simpanan.mulai || CC.sekarang(), selesai: false };
      var S = TesAktif, ujian = d.tes.mode === 'ujian', soal = d.soal, uji = d.uji_coba;
      ctx.judul(d.tes.judul, (ujian ? 'Ujian · ' + d.tes.durasi_menit + ' menit' : 'Latihan') + (uji ? ' · uji coba admin (tidak disimpan)' : ''));
      if (ujian && !uji && !d.berjalan && !S.diMulai) {
        ctx.el.innerHTML = '<div class="cbt"><div class="kartu" style="display:grid;gap:16px;text-align:center;justify-items:center"><span class="bul" style="width:64px;height:64px;border-radius:50%;background:var(--card-yellow);display:grid;place-items:center">' + ikon('clock') + '</span><h2>' + esc(d.tes.judul) + '</h2><p class="muted">' + soal.length + ' soal · waktu ' + d.tes.durasi_menit + ' menit. Timer berjalan di server sejak kamu menekan Mulai, jadi memuat ulang halaman tidak menghentikan waktu. Nilai dan pembahasan muncul setelah selesai.</p><button class="tombol" data-aksi="mulai-ujian">' + ikon('play', 'k') + 'Mulai ujian</button></div></div>';
        ctx.aksi('mulai-ujian', function (b) { tombolMuat(b, T('tes.mulai', { id: idTes }, { diam: true })).then(function (r) { S.diMulai = true; S.mulai = r.mulai; Router.segarkanDiam(); }, galatToast); });
        return;
      }
      if (d.berjalan) S.mulai = d.berjalan.mulai;
      var batasMs = ujian ? CC.parse(S.mulai) + d.tes.durasi_menit * 60000 : 0;
      var simpanLokal = function () { try { localStorage.setItem(kunciSimpan, JSON.stringify({ jawab: S.jawab, mulai: S.mulai })); } catch (e) { } };
      var gambar = function () {
        var s = soal[S.i], j = S.jawab[s.id], dicek = !ujian && S.cek[s.id], terjawab = Object.keys(S.jawab).length;
        var opsi = '';
        if (s.tipe === 'PG') opsi = s.pilihan.map(function (p, i) {
          var h = CC.HURUF[i], kls = j === h ? 'dipilih' : '';
          if (dicek) { if (h === s.kunci) kls = 'benar'; else if (j === h) kls = 'salah'; }
          return '<button class="opsi ' + kls + '" data-aksi="jawab" data-v="' + h + '"' + (dicek ? ' disabled' : '') + ' aria-pressed="' + (j === h) + '"><span class="radio"></span><span class="huruf">' + h + '.</span><span>' + esc(p) + '</span></button>';
        }).join('');
        else if (s.tipe === 'isian') opsi = '<div class="medan"><input class="input" id="in-isian" value="' + esc(j || '') + '" placeholder="Tulis jawabanmu…"' + (dicek ? ' disabled' : '') + ' autocomplete="off"></div>';
        else opsi = '<div class="form"><div class="medan"><textarea id="in-esai" placeholder="Tulis langkah penyelesaian…">' + esc(j || '') + '</textarea></div>' + (uji ? '' : medan('foto', 'Foto jawaban tulisan tangan (opsional)', kotakUnggah('up-foto', S.foto[s.id] ? 'Foto terpilih: ' + S.foto[s.id].nama : 'Ambil/pilih foto jawaban', 'image/jpeg,image/png'))) + '</div>';
        var bahas = dicek && s.tipe !== 'esai' ? (CC.cekJawaban(s, j) ? '<div class="pembahasan">' + ikon('check-c', '') + '<div><b style="color:var(--success-teks)">Benar!</b>' + esc(s.pembahasan || '') + '</div></div>' : '<div class="pembahasan salah">' + ikon('alert', '') + '<div><b style="color:var(--danger-teks)">Belum tepat. Jawaban: ' + esc(s.tipe === 'PG' ? s.kunci + '. ' + (s.pilihan[CC.HURUF.indexOf(s.kunci)] || '') : String(s.kunci).split('|')[0]) + '</b>' + esc(s.pembahasan || '') + '</div></div>') : '';
        var isi = '<div class="cbt"><div class="kartu" style="display:grid;gap:18px"><div class="baris antara"><span class="baris rapat"><b class="mono">' + (S.i + 1) + ' / ' + soal.length + '</b><span class="status ' + (ujian ? 'tunggu' : 'ok') + '">' + (ujian ? 'Mode ujian' : 'Mode latihan') + '</span><span class="status mint">' + esc(s.tag_sub_bab) + '</span></span>' + (ujian ? '<span class="timer" id="timer">' + ikon('clock', 'kk') + '<span>--:--</span></span>' : '') + '</div>' +
          '<div class="progres abu"><i style="width:' + ((S.i + 1) / soal.length * 100) + '%"></i></div><div class="teks-soal">' + esc(s.teks) + '</div><div>' + opsi + '</div>' + bahas +
          '<div class="baris antara"><button class="tombol sekunder" data-aksi="prev"' + (S.i ? '' : ' disabled') + '>' + ikon('arrow-l', 'kk') + 'Sebelumnya</button>' +
          (!ujian && !dicek && s.tipe !== 'esai' ? '<button class="tombol" data-aksi="cek"' + (j ? '' : ' disabled') + '>Periksa jawaban</button>' : S.i < soal.length - 1 ? '<button class="tombol" data-aksi="next">Berikutnya' + ikon('arrow-r', 'kk') + '</button>' : '<button class="tombol hijau" data-aksi="kirim">' + ikon('send', 'kk') + 'Selesai & kirim</button>') + '</div>' +
          '<div class="pemisah"></div><div class="baris antara"><div class="nomor-soal">' + soal.map(function (x, i) { return '<button data-aksi="ke" data-i="' + i + '" class="' + (i === S.i ? 'kini' : S.jawab[x.id] ? 'terjawab' : '') + '" aria-label="Soal ' + (i + 1) + '">' + (i + 1) + '</button>'; }).join('') + '</div><small class="muted">' + terjawab + ' dari ' + soal.length + ' terjawab</small></div></div></div>';
        ctx.el.innerHTML = isi;
        var ii = ctx.el.querySelector('#in-isian'), ie = ctx.el.querySelector('#in-esai');
        [ii, ie].forEach(function (x) { if (x) x.addEventListener('input', function () { if (x.value.trim()) S.jawab[s.id] = x.value; else delete S.jawab[s.id]; simpanLokal(); var c = ctx.el.querySelector('[data-aksi="cek"]'); if (c) c.disabled = !x.value.trim(); }); });
        if (ctx.el.querySelector('#up-foto')) pasangUnggah(ctx.el, 'up-foto', function (b) { S.foto[s.id] = b; }, { maks: 1400 });
        if (ujian) detak();
      };
      var detakT = null;
      var detak = function () {
        clearInterval(detakT);
        var f = function () {
          var el = document.querySelector('#timer span'); if (!el || ctx.basi()) return clearInterval(detakT);
          var sisa = (batasMs - Date.now()) / 1000; el.textContent = durasiTeks(Math.max(0, sisa));
          document.querySelector('#timer').classList.toggle('genting', sisa < 120);
          if (sisa <= 0 && !S.selesai) { clearInterval(detakT); toast('Waktu habis. Jawaban dikirim otomatis.'); kirim(); }
        };
        f(); detakT = setInterval(f, 1000);
      };
      var kirim = function (btn) {
        if (S.selesai) return; S.selesai = true;
        var foto = {}; Object.keys(S.foto).forEach(function (k) { foto[k] = { base64: S.foto[k].base64, mime: S.foto[k].mime }; });
        var p = T('tes.kirim', { id_tes: idTes, jawaban: S.jawab, foto: foto, mulai: S.mulai }, { sesudah: uji ? [] : [['hasil.detail', { id: '$data.id_hasil' }], ['tes.list', {}], ['dash.data', {}]] });
        (btn ? tombolMuat(btn, p) : p).then(function (r) {
          try { localStorage.removeItem(kunciSimpan); } catch (e) { }
          TesAktif = null;
          if (r.uji_coba) { tampilHasilUji(ctx, r); return; }
          toast(r.menunggu ? 'Jawaban terkirim. Esai akan dinilai guru.' : 'Selesai! Nilai kamu ' + r.skor + '.');
          location.hash = '#/hasil/' + r.id_hasil;
        }, function (er) { S.selesai = false; galatToast(er); });
      };
      gambar();
      ctx.aksi('jawab', function (b) { S.jawab[soal[S.i].id] = b.getAttribute('data-v'); simpanLokal(); gambar(); });
      ctx.aksi('cek', function () { S.cek[soal[S.i].id] = true; gambar(); });
      ctx.aksi('prev', function () { if (S.i) { S.i--; gambar(); } });
      ctx.aksi('next', function () { if (S.i < soal.length - 1) { S.i++; gambar(); } });
      ctx.aksi('ke', function (b) { S.i = +b.getAttribute('data-i'); gambar(); });
      ctx.aksi('kirim', function (b) {
        var kosongN = soal.filter(function (x) { return !S.jawab[x.id] && !S.foto[x.id]; }).length;
        if (!kosongN) return kirim(b);
        konfirmasi({ judul: 'Kirim jawaban?', pesan: kosongN + ' soal belum dijawab. Jawaban tidak bisa diubah setelah dikirim.', ok: 'Kirim sekarang' }).then(function (y) { if (y) kirim(b); });
      });
    }, function (er) {
      if (er.code === 'SUDAH' && er.fields && er.fields.id_hasil) { location.replace('#/hasil/' + er.fields.id_hasil); toast(er.message); return; }
      throw er;
    });
  }
});
function tampilHasilUji(ctx, r) {
  ctx.el.innerHTML = '<div class="cbt"><div class="kartu" style="display:grid;gap:14px"><span class="status tunggu" style="justify-self:start">Uji coba admin · tidak disimpan</span><h2>Nilai: ' + r.skor + (r.menunggu ? ' (esai belum dinilai)' : '') + '</h2>' + Grafik.batang(Object.keys(r.per_tag).map(function (k) { var x = r.per_tag[k]; return { tag: k, persen: x.total ? Math.round(x.benar / x.total * 100) : 0 }; })) + '<a class="tombol sekunder" href="#/tes">Kembali ke daftar tes</a></div></div>';
  var isi = $('#isi'); if (isi && !isi.contains(ctx.el)) isi.replaceChildren(ctx.el);
}

/* ---------- hasil tes ---------- */
Router.daftar('hasil', {
  judul: 'Hasil tes', grup: 'kelas',
  muat: function (q, args) { return [['hasil.detail', { id: args[0] }]]; },
  render: function (ctx) {
    return muatSemua(this.muat(ctx.q, ctx.args)).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], x = d.hasil, st = staf(), tags = Object.keys(x.per_tag || {}).map(function (k) { var t = x.per_tag[k]; return { tag: k, persen: t.total ? Math.round(t.benar / t.total * 100) : 0 }; });
      var ambang = CC.num(((Sesi.boot || {}).set || {}).AMBANG_LEMAH) || 60, menunggu = x.status === 'menunggu_nilai', sembunyi = menunggu && d.tes.mode === 'ujian' && !st;
      ctx.judul(d.tes.judul, x.siswa + ' · ' + tgl(x.waktu, true) + ' · ' + Math.max(1, Math.round(x.durasi_detik / 60)) + ' menit');
      var review = sembunyi ? '<div class="info kuning">' + ikon('hourglass', 'k') + '<span>Ada soal esai yang sedang dinilai guru. Pembahasan lengkap muncul setelah dinilai.</span></div>' : d.review.map(function (s, i) {
        var hasil = s.benar === true ? '<span class="status ok">Benar</span>' : s.benar === false ? '<span class="status telat">Salah</span>' : s.nilai_manual !== '' ? '<span class="status mint">Nilai ' + s.nilai_manual + '</span>' : statusBadge('menunggu_nilai');
        var jaw = s.tipe === 'PG' ? (s.jawaban ? s.jawaban + '. ' + (s.pilihan[CC.HURUF.indexOf(s.jawaban)] || '') : '(kosong)') : (s.jawaban || '(kosong)');
        return '<div class="kartu" style="display:grid;gap:10px"><div class="baris antara"><span class="baris rapat"><b>Soal ' + (i + 1) + '</b><span class="status mint">' + esc(s.tag_sub_bab) + '</span></span>' + hasil + '</div><div class="teks-soal" style="font-size:15px">' + esc(s.teks) + '</div>' +
          '<div class="info"><span><b style="font-weight:500">Jawaban:</b> ' + esc(jaw) + '</span></div>' + (s.ada_foto ? '<button class="tombol kecil sekunder" style="justify-self:start" data-aksi="foto" data-soal="' + s.id + '">' + ikon('image', 'kk') + 'Lihat foto jawaban</button>' : '') +
          (s.tipe !== 'esai' && s.benar === false ? '<div class="info mint"><span><b style="font-weight:500">Kunci:</b> ' + esc(s.tipe === 'PG' ? s.kunci + '. ' + (s.pilihan[CC.HURUF.indexOf(s.kunci)] || '') : String(s.kunci).split('|')[0]) + '</span></div>' : '') +
          (s.pembahasan ? '<div class="pembahasan" style="background:var(--surface-2)">' + ikon('info', 'k') + '<div><b>Pembahasan</b>' + esc(s.pembahasan) + '</div></div>' : '') +
          (st && s.tipe === 'esai' ? '<div class="baris"><label class="muted" for="n-' + s.id + '">Nilai esai (0–100)</label><input class="input" style="width:110px" type="number" min="0" max="100" id="n-' + s.id + '" data-nilai="' + s.id + '" value="' + esc(s.nilai_manual) + '"></div>' : '') + '</div>';
      }).join('');
      ctx.el.innerHTML = '<div class="baris"><a class="tombol kecil sekunder" href="#/tes">' + ikon('arrow-l', 'kk') + 'Daftar tes</a>' + (st ? '<a class="tombol kecil lembut" href="#/progres?siswa=' + x.id_siswa + '">Analisa ' + esc(x.siswa.split(' ')[0]) + '</a>' : '') + '</div>' +
        '<div class="dua-kolom"><div class="kol">' + review + (st && d.review.some(function (s) { return s.tipe === 'esai'; }) ? '<div class="baris kanan"><button class="tombol" data-aksi="simpan-nilai">' + ikon('check', 'k') + 'Simpan nilai esai</button></div>' : '') + '</div>' +
        '<div class="kol"><div class="kartu ' + (menunggu ? 'kuning' : x.skor >= ambang ? 'mint' : 'pink') + ' statistik"><span class="label">' + (menunggu ? 'Nilai sementara' : 'Nilai akhir') + '</span><span class="angka" style="font-size:48px;line-height:56px">' + x.skor + '</span><small class="muted">' + (menunggu ? 'menunggu penilaian esai' : x.skor >= ambang ? 'di atas ambang ' + ambang : 'di bawah ambang ' + ambang) + '</small></div>' +
        (tags.length ? '<div class="kartu"><h3 style="margin-bottom:12px">Per sub-bab</h3>' + Grafik.batang(tags, { ambang: ambang }) + '</div>' : '') + '</div></div>';
      ctx.aksi('foto', function (b) { tombolMuat(b, Q('hasil.foto', { id: x.id, id_soal: b.getAttribute('data-soal') }, { ttl: 600000 })).then(function (f) { pratinjauGambar('data:' + f.mime + ';base64,' + f.base64); }, galatToast); });
      ctx.aksi('simpan-nilai', function (b) { var n = {}; $$('[data-nilai]', ctx.el).forEach(function (i) { n[i.getAttribute('data-nilai')] = i.value; }); tombolMuat(b, simpan('hasil.nilai', { id: x.id, nilai: n })).then(function (r) { toast('Nilai disimpan. Nilai akhir ' + r.skor + '.'); }, galatToast); });
    });
  }
});
