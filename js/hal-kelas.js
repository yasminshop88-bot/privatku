/* PrivatKu · Kelas & Video Series (Mapel → Bab → Episode), halaman episode, dokumen (PRD 5.2, 5.3) */
function tabKelas(aktif) {
  var b = (Sesi.boot || {}).badge || {}, p = peran();
  var t = p === 'orang_tua' ? [['#/kelas', 'Materi', 'kelas'], ['#/dokumen', 'Dokumen', 'dokumen'], ['#/tes', 'Hasil tes', 'tes'], ['#/progres', 'Progres', 'progres']]
    : staf() ? [['#/kelas', 'Video series', 'kelas'], ['#/dokumen', 'Dokumen', 'dokumen'], ['#/tes', 'Bank soal & tes', 'tes', b.nilai || ''], ['#/progres', 'Analisa', 'progres']]
      : [['#/kelas', 'Video series', 'kelas'], ['#/dokumen', 'Dokumen', 'dokumen'], ['#/tes', 'Tes', 'tes'], ['#/progres', 'Progres', 'progres']];
  return tabPil(t, aktif);
}

Router.daftar('kelas', {
  judul: 'Kelas', grup: 'kelas', kerangka: 'daftar',
  muat: function () { return [['kelas.struktur', pSiswa()]]; },
  render: function (ctx) {
    return muatSemua(this.muat()).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], ortu = peran() === 'orang_tua', st = staf(), pr = d.total ? Math.round(d.selesai / d.total * 100) : 0;
      ctx.judul(st ? 'Kelas & video series' : 'Kelas saya', st ? d.jumlah_siswa + ' siswa aktif · ' + d.total + ' episode' : d.selesai + ' dari ' + d.total + ' episode selesai');
      var warna = ['kuning', 'pink', 'mint', 'lilac'], n = 0;
      var isi = d.mapel.map(function (m) {
        return '<div class="bagian"><div class="bagian-h"><h2>' + esc(m.nama) + ' <span class="soft">· ' + m.bab.length + ' bab</span></h2>' + (st ? '<button class="tombol kecil sekunder" data-aksi="bab-baru" data-mapel="' + esc(m.nama) + '">' + ikon('plus', 'kk') + 'Bab</button>' : '<span class="muted">' + m.selesai + '/' + m.total + ' episode</span>') + '</div><div class="grid-2">' +
          m.bab.map(function (b) {
            var w = warna[n++ % 4], p = b.total ? Math.round(b.selesai / b.total * 100) : 0, rata = st && d.rata_bab ? d.rata_bab[b.id] : null;
            var lanjut = b.episode.filter(function (e) { return !e.selesai && !e.terkunci; })[0] || b.episode[0];
            return '<div class="kartu ' + w + ' kartu-mapel"><div class="kategori"><span class="bul">' + ikon(b.kunci_urutan === 'ya' ? 'lock' : 'book', 'kk') + '</span><span class="tumbuh">' + esc(b.bab) + '</span>' +
              (st ? '<button class="tombol bulat kecil sekunder" data-aksi="bab-ubah" data-id="' + b.id + '" aria-label="Ubah bab">' + ikon('edit', 'kk') + '</button>' : '') + '</div>' +
              '<div class="pelajaran">' + ikon('video', 'kk') + (st ? b.total + ' episode · rata-rata penyelesaian ' + (rata || 0) + '%' : b.selesai + '/' + b.total + ' episode') + (b.kunci_urutan === 'ya' ? ' · berurutan' : '') + '</div>' +
              '<div class="progres" style="margin:12px 0 14px"><i style="width:' + (st ? rata || 0 : p) + '%"></i></div>' +
              '<div class="daftar-ep" style="gap:6px">' + b.episode.map(function (e) {
                var ik = e.selesai ? 'check' : e.terkunci ? 'lock' : 'play', isiEp = '<span class="bul ' + (e.selesai ? 'selesai' : '') + '" style="width:32px;height:32px">' + ikon(ik, 'kk') + '</span><span class="t"><b>' + esc(e.judul) + '</b><small>' + esc(e.durasi || '') + (e.dok ? ' · ' + e.dok + ' dokumen' : '') + (e.ada_video ? '' : ' · video belum dipasang') + '</small></span>';
                var gaya = 'background:rgba(255,255,255,.55);min-height:52px;padding:8px 12px';
                if (ortu || e.terkunci) return '<div class="ep' + (e.terkunci ? ' kunci' : '') + '" style="' + gaya + '" title="' + (e.terkunci ? 'Selesaikan episode sebelumnya dulu' : '') + '">' + isiEp + '</div>';
                return '<a class="ep" style="' + gaya + '" href="#/episode/' + e.id + '">' + isiEp + (st ? '<button class="tombol bulat kecil lembut" data-aksi="ep-ubah" data-id="' + e.id + '" data-bab="' + b.id + '" aria-label="Ubah episode">' + ikon('edit', 'kk') + '</button>' : '') + '</a>';
              }).join('') + (st ? '<button class="tombol kecil lembut" data-aksi="ep-baru" data-bab="' + b.id + '" style="margin-top:4px">' + ikon('plus', 'kk') + 'Episode</button>' : '') + '</div>' +
              (!st && !ortu && lanjut ? '<a class="tombol kecil" href="#/episode/' + lanjut.id + '" style="margin-top:14px">' + ikon('play', 'kk') + (b.selesai ? 'Lanjutkan' : 'Mulai') + '</a>' : '') + '</div>';
          }).join('') + '</div></div>';
      }).join('');
      ctx.el.innerHTML = tabKelas('kelas') + chipAnak() +
        (!st ? '<div class="kartu mint" style="display:flex;align-items:center;gap:18px;flex-wrap:wrap"><div class="tumbuh"><div class="label">Progres seri</div><div style="font-size:26px;font-weight:600">' + d.selesai + '/' + d.total + ' episode</div></div><div style="flex:2;min-width:200px"><div class="progres"><i style="width:' + pr + '%"></i></div><small class="muted">' + pr + '% selesai' + (ortu ? ' · orang tua dapat memantau, video hanya untuk murid' : '') + '</small></div></div>' : '<div class="baris"><button class="tombol" data-aksi="bab-baru">' + ikon('plus', 'k') + 'Bab baru</button><span class="muted">Video disimpan di YouTube (unlisted); tempel tautannya di episode.</span></div>') +
        (isi || kosong('Belum ada materi', st ? 'Mulai dengan membuat bab, lalu tambahkan episode video.' : 'Guru belum menambahkan materi.', 'book'));
      ctx.aksi('bab-baru', function (b) { formBab({ mapel: b.getAttribute('data-mapel') || '' }, d); });
      ctx.aksi('bab-ubah', function (b) { var x = null; d.mapel.forEach(function (m) { m.bab.forEach(function (y) { if (y.id === b.getAttribute('data-id')) { x = Object.assign({ mapel: m.nama }, y); } }); }); formBab(x, d); });
      ctx.aksi('ep-baru', function (b) { formEpisode({ id_bab: b.getAttribute('data-bab') }, d); });
      ctx.aksi('ep-ubah', function (b, e) { e.stopPropagation(); Q('kelas.episode', { id: b.getAttribute('data-id') }).then(function (x) { formEpisode(Object.assign({ id_bab: x.bab.id }, x.episode), d); }, galatToast); });
    });
  }
});

function formBab(b, d) {
  b = b || {}; var mapel = d.mapel.map(function (m) { return m.nama; });
  Modal.buka({
    judul: b.id ? 'Ubah bab' : 'Bab baru',
    isi: '<form class="form">' + inp('mapel', 'Mata pelajaran', b.mapel, { ph: 'mis. Matematika Wajib', attr: ' list="dl-mapel"' }) + '<datalist id="dl-mapel">' + mapel.map(function (m) { return '<option value="' + esc(m) + '">'; }).join('') + '</datalist>' +
      inp('bab', 'Nama bab', b.bab, { ph: 'mis. Bab 3: Integral' }) + '<div class="grid-2">' + inp('urutan', 'Urutan', b.urutan || 1, { type: 'number', attr: ' min="1"' }) +
      pilih('kunci_urutan', 'Kunci episode berurutan', b.kunci_urutan || 'tidak', [['tidak', 'Tidak (bebas ditonton)'], ['ya', 'Ya (harus urut)']]) + '</div>' + area('deskripsi', 'Deskripsi (opsional)', b.deskripsi) + '</form>',
    kaki: (b.id ? '<button class="tombol bahaya" data-aksi-hapus style="margin-right:auto">' + ikon('trash', 'kk') + 'Hapus</button>' : '') + '<button class="tombol sekunder" data-tutup>Batal</button><button class="tombol" data-ok>Simpan</button>',
    simpan: function (f) { f.id = b.id; return simpan('kelas.bab.simpan', f).then(function () { toast('Bab disimpan.'); }); },
    siap: function (m) { var h = m.el.querySelector('[data-aksi-hapus]'); if (h) h.onclick = function () { konfirmasi({ judul: 'Hapus bab?', pesan: 'Bab "' + esc(b.bab) + '" akan dihapus. Bab harus kosong dari episode.', ok: 'Hapus', bahaya: true }).then(function (y) { if (y) simpan('kelas.bab.hapus', { id: b.id }).then(function () { m.tutup(); toast('Bab dihapus.'); }, galatToast); }); }; }
  });
}
function formEpisode(e, d) {
  e = e || {}; var bab = []; d.mapel.forEach(function (m) { m.bab.forEach(function (b) { bab.push([b.id, m.nama + ' · ' + b.bab]); }); });
  Modal.buka({
    judul: e.id ? 'Ubah episode' : 'Episode baru',
    isi: '<form class="form">' + pilih('id_bab', 'Bab', e.id_bab, bab) + inp('judul', 'Judul episode', e.judul, { ph: 'mis. Ep 4: Integral Substitusi' }) +
      inp('link_video', 'Link YouTube (unlisted)', e.link_video, { ph: 'https://youtu.be/xxxxxxxxxxx', bantu: 'Unggah video sebagai <b>Tidak publik (Unlisted)</b> di YouTube, lalu tempel tautannya.' }) +
      '<div class="grid-2">' + inp('durasi', 'Durasi (mm:dd)', e.durasi, { ph: '14:20' }) + inp('urutan', 'Urutan', e.urutan || '', { type: 'number', ph: 'otomatis' }) + '</div>' + area('deskripsi', 'Deskripsi (opsional)', e.deskripsi) + '</form>',
    kaki: (e.id ? '<button class="tombol bahaya" data-aksi-hapus style="margin-right:auto">' + ikon('trash', 'kk') + 'Hapus</button>' : '') + '<button class="tombol sekunder" data-tutup>Batal</button><button class="tombol" data-ok>Simpan</button>',
    simpan: function (f) { f.id = e.id; return simpan('kelas.episode.simpan', f).then(function () { toast('Episode disimpan.'); }); },
    siap: function (m) { var h = m.el.querySelector('[data-aksi-hapus]'); if (h) h.onclick = function () { konfirmasi({ judul: 'Hapus episode?', pesan: 'Progres dan catatan murid untuk episode ini tidak lagi ditampilkan.', ok: 'Hapus', bahaya: true }).then(function (y) { if (y) simpan('kelas.episode.hapus', { id: e.id }, { sesudah: [['kelas.struktur', {}]] }).then(function () { m.tutup(); toast('Episode dihapus.'); if (Router.kini.id === 'episode') location.hash = '#/kelas'; }, galatToast); }); }; }
  });
}

/* ---------- halaman episode (pemutar + catatan timestamp) ---------- */
var YT_SIAP = null;
function muatYouTube() {
  if (YT_SIAP) return YT_SIAP;
  YT_SIAP = new Promise(function (ok, gagal) {
    if (window.YT && window.YT.Player) return ok(window.YT);
    var t = setTimeout(function () { gagal(new Error('YouTube API tidak termuat')); }, 8000);
    window.onYouTubeIframeAPIReady = function () { clearTimeout(t); ok(window.YT); };
    var s = document.createElement('script'); s.src = 'https://www.youtube.com/iframe_api'; s.async = true; s.onerror = function () { clearTimeout(t); gagal(new Error('YouTube API gagal')); }; document.head.appendChild(s);
  });
  YT_SIAP.catch(function () { YT_SIAP = null; });
  return YT_SIAP;
}
var Pemutar = { yt: null, waktu: function () { try { return this.yt && this.yt.getCurrentTime ? this.yt.getCurrentTime() : 0; } catch (e) { return 0; } }, ke: function (s) { try { if (this.yt && this.yt.seekTo) { this.yt.seekTo(s, true); this.yt.playVideo(); } } catch (e) { } } };

Router.daftar('episode', {
  judul: 'Episode', grup: 'kelas', peran: ['operator', 'admin', 'murid'],
  muat: function (q, args) { return [['kelas.episode', { id: args[0] }]]; },
  render: function (ctx) {
    var id = ctx.args[0];
    return muatSemua(this.muat(ctx.q, ctx.args)).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], e = d.episode, st = staf(), daftar = d.daftar, selesai = daftar.filter(function (x) { return x.selesai; }).length;
      ctx.judul(d.bab.mapel + ' — ' + d.bab.bab);
      var video = e.youtube ? '<div class="video" id="video"><div id="yt-' + e.id + '"></div></div>' : '<div class="video"><div class="kosong-video"><div><div class="bul">' + ikon('video') + '</div><b>Video belum dipasang</b><p style="opacity:.8;font-size:13px;margin-top:4px">' + (st ? 'Tambahkan link YouTube unlisted lewat tombol Ubah.' : 'Guru akan segera menambahkan video untuk episode ini.') + '</p></div></div></div>';
      var catatan = '<div class="kartu"><div class="baris antara" style="margin-bottom:6px"><h3>Catatan saya</h3><span class="muted" style="font-size:12.5px" id="jml-cat">' + d.catatan.length + ' catatan</span></div><div id="daftar-cat">' +
        (d.catatan.length ? d.catatan.map(itemCatatan).join('') : '<p class="muted" id="cat-kosong" style="padding:8px 0">Belum ada catatan. Tulis poin penting sambil menonton.</p>') + '</div>' +
        (peran() === 'murid' ? '<form class="baris" id="f-cat" style="margin-top:12px"><input class="input tumbuh" name="catatan" id="in-cat" placeholder="Tambah catatan di 00:00…" maxlength="500" style="border-radius:999px;background:var(--surface-2);border-color:transparent;min-width:0"><button class="tombol" type="submit">' + ikon('plus', 'kk') + 'Tambah</button></form>' : '') + '</div>';
      var dok = d.dokumen.length ? '<div class="bagian"><div class="bagian-h"><h2 style="font-size:18px">Dokumen episode ini</h2></div><div class="daftar">' + d.dokumen.map(function (x) { return '<a class="pill-item" href="#/dokumen?buka=' + x.id + '"><span class="bul">' + ikon('pdf', 'k') + '</span><span class="t"><b>' + esc(x.nama_berkas) + '</b><small>' + esc(x.tag) + ' · ' + ukuranTeks(x.ukuran) + (x.boleh_unduh ? '' : ' · pratinjau saja') + '</small></span></a>'; }).join('') + '</div></div>' : '';
      var tombolSelesai = peran() === 'murid' ? '<button class="tombol ' + (e.selesai ? 'hijau' : '') + '" data-aksi="tandai" aria-pressed="' + e.selesai + '">' + ikon('check', 'k') + (e.selesai ? 'Sudah selesai' : 'Tandai selesai') + '</button>' : st ? '<button class="tombol sekunder" data-aksi="ubah">' + ikon('edit', 'k') + 'Ubah episode</button>' : '';
      ctx.el.innerHTML = '<div class="dua-kolom"><div class="kol">' + video +
        '<div class="baris antara"><div class="tumbuh"><h2 style="font-size:20px;font-weight:500">' + esc(e.judul) + '</h2><span class="muted">' + esc(e.durasi || '') + (e.deskripsi ? ' · ' + esc(e.deskripsi) : '') + '</span></div>' + tombolSelesai + '</div>' +
        (d.berikut && e.selesai ? '<a class="pill-item kuning" href="#/episode/' + d.berikut + '"><span class="bul">' + ikon('arrow-r', 'k') + '</span><span class="t"><b>Lanjut ke episode berikutnya</b><small>' + esc((daftar.filter(function (x) { return x.id === d.berikut; })[0] || {}).judul || '') + '</small></span></a>' : '') +
        catatan + dok + '</div><div class="kol">' +
        '<div class="kartu"><div class="baris antara"><b style="font-weight:500;font-size:16px">Progres seri</b><span class="mono">' + selesai + '/' + daftar.length + ' episode</span></div><div class="progres abu" style="margin-top:12px"><i style="width:' + (daftar.length ? selesai / daftar.length * 100 : 0) + '%"></i></div></div>' +
        '<div class="daftar-ep">' + daftar.map(function (x) {
          var main = x.id === e.id, ik = main ? 'play' : x.selesai ? 'check' : x.terkunci ? 'lock' : 'play';
          var isi = '<span class="bul ' + (x.selesai && !main ? 'selesai' : '') + '">' + ikon(ik, 'k') + '</span><span class="t"><b>' + esc(x.judul) + '</b><small>' + esc(x.durasi || '') + (main ? ' · Sedang diputar' : '') + '</small></span>';
          return x.terkunci && !st ? '<div class="ep kunci" title="Selesaikan episode sebelumnya dulu">' + isi + '</div>' : '<a class="ep ' + (main ? 'main' : '') + '" href="#/episode/' + x.id + '"' + (main ? ' aria-current="true"' : '') + '>' + isi + '</a>';
        }).join('') + '</div></div></div>';
      // pemutar YouTube tertanam (API IFrame untuk waktu catatan)
      if (e.youtube) ctx.nanti(function () {
        Pemutar.yt = null;
        muatYouTube().then(function (YT) {
          if (ctx.basi() || !document.getElementById('yt-' + e.id)) return;
          Pemutar.yt = new YT.Player('yt-' + e.id, { videoId: e.youtube, host: 'https://www.youtube-nocookie.com', playerVars: { rel: 0, modestbranding: 1, playsinline: 1 } });
        }).catch(function () {
          var v = document.getElementById('video'); if (v) v.innerHTML = '<iframe src="https://www.youtube-nocookie.com/embed/' + encodeURIComponent(e.youtube) + '?rel=0&playsinline=1" allow="accelerometer; autoplay; encrypted-media; picture-in-picture; fullscreen" allowfullscreen title="' + esc(e.judul) + '"></iframe>';
        });
      });
      var inCat = ctx.el.querySelector('#in-cat'), detikCat = 0;
      if (inCat) inCat.addEventListener('focus', function () { detikCat = Pemutar.waktu(); inCat.placeholder = 'Tambah catatan di ' + durasiTeks(detikCat) + '…'; });
      ctx.on('submit', '#f-cat', function (ev) {
        ev.preventDefault(); var teks = inCat.value.trim(); if (!teks) return;
        var sementara = { id: 'sementara-' + Date.now(), waktu_video: Math.round(detikCat || Pemutar.waktu()), catatan: teks };
        var box = ctx.el.querySelector('#daftar-cat'), k = ctx.el.querySelector('#cat-kosong'); if (k) k.remove();
        box.insertAdjacentHTML('beforeend', itemCatatan(sementara)); inCat.value = '';
        T('kelas.catatan', { id_episode: id, waktu_video: sementara.waktu_video, catatan: teks }, { sesudah: [['kelas.episode', { id: id }]] }).then(function () { Router.segarkanDiam(); }, function (er) { var x = box.querySelector('[data-id="' + sementara.id + '"]'); if (x) x.remove(); inCat.value = teks; galatToast(er); });
      });
      ctx.aksi('lompat', function (b) { Pemutar.ke(+b.getAttribute('data-detik')); });
      ctx.aksi('hapus-cat', function (b) {
        var row = b.closest('.catatan-item'); row.style.opacity = '.4';
        T('kelas.catatan', { hapus: b.getAttribute('data-id') }, { sesudah: [['kelas.episode', { id: id }]] }).then(function () { Router.segarkanDiam(); }, function (er) { row.style.opacity = ''; galatToast(er); });
      });
      ctx.aksi('tandai', function (b) {
        var jadi = !e.selesai; e.selesai = jadi;                                    // optimistis
        b.classList.toggle('hijau', jadi); b.innerHTML = ikon('check', 'k') + (jadi ? 'Sudah selesai' : 'Tandai selesai'); b.setAttribute('aria-pressed', jadi);
        T('kelas.tandai', { id_episode: id, selesai: jadi }, { sesudah: [['kelas.episode', { id: id }], ['kelas.struktur', {}]] }).then(function () {
          if (jadi) toast(d.berikut ? 'Episode selesai! Episode berikutnya terbuka.' : 'Episode selesai! 🎉', 'ok', d.berikut ? { label: 'Lanjut', fn: function () { location.hash = '#/episode/' + d.berikut; } } : null);
          Router.segarkanDiam();
        }, function (er) { e.selesai = !jadi; Router.segarkanDiam(); galatToast(er); });
      });
      ctx.aksi('ubah', function () { Q('kelas.struktur', {}).then(function (s) { formEpisode(Object.assign({ id_bab: d.bab.id }, e), s); }); });
    });
  }
});
function itemCatatan(c) {
  return '<div class="catatan-item" data-id="' + esc(c.id) + '"><button class="stempel" data-aksi="lompat" data-detik="' + c.waktu_video + '" title="Putar dari menit ini">' + durasiTeks(c.waktu_video) + '</button><span class="tumbuh" style="white-space:pre-wrap">' + esc(c.catatan) + '</span>' +
    (/^sementara/.test(c.id) ? '<span class="muted" style="font-size:12px">menyimpan…</span>' : '<button class="tombol bulat kecil lembut" data-aksi="hapus-cat" data-id="' + esc(c.id) + '" aria-label="Hapus catatan">' + ikon('x', 'kk') + '</button>') + '</div>';
}

/* ---------- dokumen ---------- */
var WARNA_TAG = {};
function warnaTag(t) { if (!WARNA_TAG[t]) WARNA_TAG[t] = ['mint', 'pink', 'kuning', 'lilac'][Object.keys(WARNA_TAG).length % 4]; return WARNA_TAG[t]; }
var CacheBlob = {};
function ambilDokumenBlob(id) {
  if (CacheBlob[id]) return Promise.resolve(CacheBlob[id]);
  return Q('dok.ambil', { id: id }, { ttl: 600000 }).then(function (f) { var b = b64keBlob(f.base64, f.mime); CacheBlob[id] = { url: URL.createObjectURL(b), blob: b, nama: f.nama, mime: f.mime, boleh: f.boleh_unduh }; return CacheBlob[id]; });
}
Router.daftar('dokumen', {
  judul: 'Dokumen', grup: 'kelas', kerangka: 'daftar',
  muat: function () { return [['dok.list', {}]]; },
  render: function (ctx) {
    return muatSemua(this.muat()).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], tag = ctx.q.tag || '', st = staf(), buka = ctx.q.buka || ctx.st.buka || '';
      var list = d.dokumen.filter(function (x) { return !tag || x.tag === tag; });
      ctx.judul('Dokumen', d.dokumen.length + ' berkas belajar');
      var kartu = list.map(function (x) {
        return '<div class="kartu ' + warnaTag(x.tag) + ' klik" data-aksi="buka" data-id="' + x.id + '" tabindex="0" role="button" style="min-height:190px;display:flex;flex-direction:column;gap:10px' + (x.id === buka ? ';box-shadow:0 0 0 2px #111 inset' : '') + '">' +
          '<div class="baris antara"><span class="bul" style="width:44px;height:44px;border-radius:50%;background:#fff;display:grid;place-items:center">' + ikon(x.mime === 'application/pdf' ? 'pdf' : 'image', 'k') + '</span><span class="pil-putih">' + esc(x.tag) + '</span></div>' +
          '<b style="font-weight:500;font-size:15px;overflow-wrap:anywhere">' + esc(x.nama_berkas) + '</b><small class="muted">' + (x.episode ? esc(x.episode.replace(/^Ep\s*(\d+):?/, 'Ep. $1 ·')) : esc(x.bab || 'Umum')) + '</small>' +
          '<div class="baris antara" style="margin-top:auto"><small class="muted">' + ukuranTeks(x.ukuran) + (x.boleh_unduh ? '' : ' · pratinjau saja') + '</small>' +
          (st ? '<button class="tombol bulat kecil sekunder" data-aksi="dok-ubah" data-id="' + x.id + '" aria-label="Ubah dokumen">' + ikon('edit', 'kk') + '</button>' : (x.boleh_unduh ? '<button class="panah" style="position:static" data-aksi="unduh" data-id="' + x.id + '" aria-label="Unduh">' + ikon('download', 'k') + '</button>' : '')) + '</div></div>';
      }).join('');
      ctx.el.innerHTML = tabKelas('dokumen') + '<div class="baris antara">' + tabPil([['#/dokumen', 'Semua', '']].concat(d.tag.map(function (t) { return ['#/dokumen?tag=' + encodeURIComponent(t), t, t]; })), tag) +
        (st ? '<button class="tombol" data-aksi="unggah">' + ikon('upload', 'k') + 'Unggah dokumen</button>' : '') + '</div>' +
        (list.length ? '<div class="dua-kolom tetap"><div class="grid-2" style="align-content:start">' + kartu + '</div><div class="kartu sembunyi-hp" id="pratinjau" style="position:sticky;top:16px;min-height:420px;display:flex;flex-direction:column;gap:14px">' + panelKosong() + '</div></div>'
          : kosong('Belum ada dokumen', st ? 'Unggah PDF modul, rangkuman, atau LKS.' : 'Dokumen dari guru akan muncul di sini.', 'file'));
      function panelKosong() { return '<div class="kosong" style="background:var(--surface-2);flex:1">' + '<span class="bul">' + ikon('eye') + '</span><b>Pratinjau dokumen</b><span>Pilih dokumen di kiri untuk melihat isinya.</span></div>'; }
      function tampilkan(idDok) {
        var x = d.dokumen.filter(function (y) { return y.id === idDok; })[0]; if (!x) return;
        ctx.st.buka = idDok;
        var hp = window.innerWidth < 768, panel = ctx.el.querySelector('#pratinjau') || document.querySelector('#pratinjau');
        var kepala = '<div class="baris antara"><div class="tumbuh"><small class="muted">Pratinjau ' + (x.mime === 'application/pdf' ? 'PDF' : 'gambar') + '</small><b style="display:block;font-weight:500">' + esc(x.nama_berkas) + '</b></div>' + (x.boleh_unduh || st ? '<button class="tombol kecil" data-aksi="unduh" data-id="' + x.id + '">' + ikon('download', 'kk') + 'Unduh</button>' : '<span class="status">Pratinjau saja</span>') + '</div>';
        if (hp) {
          var m = Modal.buka({ judul: x.nama_berkas, lebar: true, kaki: false, isi: '<div id="prv-hp" class="kerangka" style="height:60vh"></div>' });
          ambilDokumenBlob(idDok).then(function (b) {
            var box = m.el.querySelector('#prv-hp'); if (!box) return; box.className = '';
            box.innerHTML = b.mime === 'application/pdf' ? '<div class="kosong" style="background:var(--surface-2)"><span class="bul">' + ikon('pdf') + '</span><b>' + esc(x.nama_berkas) + '</b><span>' + ukuranTeks(x.ukuran) + '</span><a class="tombol" href="' + b.url + '" target="_blank" rel="noopener">' + ikon('eye', 'k') + 'Buka PDF</a></div>' : '<img src="' + b.url + '" alt="" style="width:100%;border-radius:14px">';
          }, function (er) { var box = m.el.querySelector('#prv-hp'); if (box) { box.className = 'galat-hal'; box.textContent = er.message; } });
          return;
        }
        if (!panel) return;
        panel.innerHTML = kepala + '<div class="kerangka" style="flex:1;min-height:420px"></div>';
        ambilDokumenBlob(idDok).then(function (b) {
          if (ctx.st.buka !== idDok) return;
          var p = document.querySelector('#pratinjau'); if (!p) return;
          p.innerHTML = kepala + (b.mime === 'application/pdf' ? '<iframe src="' + b.url + (x.boleh_unduh || st ? '' : '#toolbar=0') + '" title="' + esc(x.nama_berkas) + '" style="flex:1;min-height:520px;border:0;border-radius:16px;background:var(--surface-2)"></iframe>' : '<img src="' + b.url + '" alt="" style="max-width:100%;border-radius:16px">');
        }, function (er) { var p = document.querySelector('#pratinjau'); if (p) p.innerHTML = kepala + '<div class="galat-hal">' + esc(er.message) + '</div>'; });
      }
      ctx.aksi('buka', function (b) { $$('[data-aksi="buka"]', ctx.el).forEach(function (k) { k.style.boxShadow = ''; }); b.style.boxShadow = '0 0 0 2px #111 inset'; tampilkan(b.getAttribute('data-id')); });
      ctx.on('keydown', '[data-aksi="buka"]', function (e, b) { if (e.key === 'Enter') tampilkan(b.getAttribute('data-id')); });
      ctx.aksi('unduh', function (b, e) { e.stopPropagation(); var idDok = b.getAttribute('data-id'); tombolMuat(b, ambilDokumenBlob(idDok)).then(function (x) { if (!x.boleh) return toast('Dokumen ini hanya untuk pratinjau.', 'galat'); unduhBlob(x.blob, x.nama); }, galatToast); });
      ctx.aksi('unggah', function () { formDokumen({}); });
      ctx.aksi('dok-ubah', function (b, e) { e.stopPropagation(); formDokumen(d.dokumen.filter(function (y) { return y.id === b.getAttribute('data-id'); })[0]); });
      if (buka && list.some(function (x) { return x.id === buka; })) ctx.nanti(function () { if (window.innerWidth >= 768 || ctx.q.buka) tampilkan(buka); });
    });
  }
});
function formDokumen(x) {
  x = x || {};
  Q('kelas.struktur', {}).then(function (s) {
    var ep = [['', '— Tidak menempel di episode —']]; s.mapel.forEach(function (m) { m.bab.forEach(function (b) { b.episode.forEach(function (e) { ep.push([e.id, m.nama + ' · ' + e.judul]); }); }); });
    var berkas;
    Modal.buka({
      judul: x.id ? 'Ubah dokumen' : 'Unggah dokumen',
      isi: '<form class="form">' + medan('berkas', x.id ? 'Ganti berkas (opsional)' : 'Berkas', kotakUnggah('up-dok', 'Pilih atau seret PDF/gambar', 'application/pdf,image/jpeg,image/png')) +
        inp('nama_berkas', 'Nama dokumen', x.nama_berkas, { ph: 'mis. Modul Integral Tak Tentu.pdf' }) +
        '<div class="grid-2">' + inp('tag', 'Tag', x.tag || 'Rangkuman', { attr: ' list="dl-tag"', bantu: 'mis. Rangkuman, Rumus Cepat, Soal Latihan' }) + pilih('boleh_unduh', 'Tombol unduh', x.boleh_unduh === false ? 'tidak' : 'ya', [['ya', 'Boleh diunduh'], ['tidak', 'Pratinjau saja']]) + '</div>' +
        '<datalist id="dl-tag"><option value="Rangkuman"><option value="Rumus Cepat"><option value="Soal Latihan"><option value="LKS"></datalist>' +
        pilih('id_episode', 'Tempel di episode', x.id_episode || '', ep) + '</form>',
      kaki: (x.id ? '<button class="tombol bahaya" data-aksi-hapus style="margin-right:auto">' + ikon('trash', 'kk') + 'Hapus</button>' : '') + '<button class="tombol sekunder" data-tutup>Batal</button><button class="tombol" data-ok>Simpan</button>',
      siap: function (m) {
        berkas = pasangUnggah(m.el, 'up-dok', function (b) { var n = m.el.querySelector('[name=nama_berkas]'); if (!n.value) n.value = b.nama; }, { tanpaKompres: false });
        var h = m.el.querySelector('[data-aksi-hapus]'); if (h) h.onclick = function () { konfirmasi({ judul: 'Hapus dokumen?', pesan: 'Berkas di Drive ikut dipindah ke sampah.', ok: 'Hapus', bahaya: true }).then(function (y) { if (y) simpan('dok.hapus', { id: x.id }).then(function () { m.tutup(); toast('Dokumen dihapus.'); }, galatToast); }); };
      },
      simpan: function (f) {
        if (!x.id && !berkas.berkas) throw new ApiError('VALIDATION', 'Pilih berkas.', { berkas: 'Pilih berkas untuk diunggah.' });
        f.id = x.id; if (berkas.berkas) f.berkas = { base64: berkas.berkas.base64, mime: berkas.berkas.mime, nama: berkas.berkas.nama };
        return simpan('dok.simpan', f).then(function () { toast('Dokumen disimpan.'); });
      }
    });
  }, galatToast);
}
