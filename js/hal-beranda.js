/* PrivatKu · Beranda per peran (PRD 5.1, tata letak mengikuti referensi dashboard) */
var WARNA_KARTU = ['mint', 'pink', 'kuning', 'lilac'];
function kartuStat(label, angka, warna, href, sub) {
  return '<a class="kartu ' + warna + ' statistik klik" href="' + href + '"><span class="label">' + esc(label) + '</span><span class="angka">' + esc(angka) + '</span>' + (sub ? '<small class="muted" style="margin-top:-6px">' + esc(sub) + '</small>' : '') + '<span class="panah" aria-hidden="true">' + ikon('arrow', 'k') + '</span></a>';
}
function kolomKanan(d, opsi) {
  opsi = opsi || {};
  var h = '<div class="bagian"><div class="bagian-h"><h2>Jadwal les</h2><a class="tautan" href="#/jadwal" style="font-size:13px">Lihat semua</a></div>' + kalender({ bulan: d.kalender.bulan, sesi: d.kalender.hari, nav: false, pilih: CC.hariIni() }) + '</div>';
  var item = [];
  if (opsi.berikut) item.push(opsi.berikut);
  if (d.tagihan) {
    var t = d.tagihan, ik = tagihanIkon(t.status);
    item.push('<a class="pill-item" href="#/tagihan"><span class="bul" style="color:' + ik[2] + '">' + ikon(ik[0], 'k') + '</span><span class="t"><b>Tagihan ' + esc(t.label) + '</b><small style="color:' + ik[2] + ';font-weight:500">' + esc(t.status) + '</small><small> · ' + esc(rp(t.nominal)) + '</small></span></a>');
  }
  (d.materi || []).forEach(function (m) { item.push('<a class="pill-item" href="#/dokumen?buka=' + m.id + '"><span class="bul">' + ikon('file', 'k') + '</span><span class="t"><b>' + esc(m.nama_berkas.replace(/\.pdf$/i, '')) + '</b><small>Materi terbaru · ' + esc(m.tag) + ' · ' + ukuranTeks(m.ukuran) + '</small></span></a>'); });
  return h + '<div class="daftar">' + item.join('') + '</div>';
}

Router.daftar('beranda', {
  judul: 'Beranda', grup: 'beranda', kerangka: 'beranda',
  muat: function () { return [['dash.data', pSiswa()]]; },
  render: function (ctx) {
    return muatSemua(this.muat()).then(function (h) {
      if (ctx.basi()) return;
      var d = h[0], kata = (Sesi.me.nama || '').split(' '), nama = /^(kak|bu|pak|ibu|bapak|mas|mbak|bang|cik)$/i.test(kata[0]) && kata[1] ? kata[0] + ' ' + kata[1] : kata[0];
      ctx.judul('Selamat datang, ' + nama + ' 👋');
      if (staf()) return berandaStaf(ctx, d);
      return berandaSiswa(ctx, d);
    });
  }
});

function berandaSiswa(ctx, d) {
  var ortu = peran() === 'orang_tua', s = d.statistik, akt = d.aktivitas.slice();
  var kartuAkt = akt.slice(0, 4).map(function (a, i) {
    var href = a.jenis === 'tes' ? (ortu ? '#/tes' : '#/kerjakan/' + a.id) : '#/jadwal';
    return '<a class="kartu ' + WARNA_KARTU[i % 2] + ' kartu-aktivitas klik" href="' + href + '"><div><div class="waktu">' + esc(a.sub) + '</div><div class="nama">' + esc(a.judul) + '</div></div>' +
      '<div class="baris"><span class="pil-putih">' + ikon(a.jenis === 'tes' ? 'check-c' : 'calendar', 'kk') + (a.jenis === 'tes' ? (ortu ? 'Tes untuk anak' : 'Kerjakan tes') : 'Sesi les hari ini') + '</span></div><span class="panah">' + ikon('arrow', 'k') + '</span></a>';
  });
  if (!kartuAkt.length) kartuAkt.push('<div class="kartu mint kartu-aktivitas"><div><div class="waktu">Hari ini</div><div class="nama">Tidak ada sesi atau tes baru 🎉</div></div><span class="muted">' + (d.berikut ? 'Sesi berikutnya ' + esc(hariIndo(d.berikut.waktu)) + ', ' + esc(tgl(d.berikut.waktu)) + ' pukul ' + esc(jamDari(d.berikut.waktu)) : 'Belum ada sesi terjadwal') + '</span></div>');
  var lanjut = d.lanjut, bab = d.bab || [], kartuBelajar = '';
  if (lanjut && !ortu) {
    var pr = lanjut.total ? Math.round(lanjut.selesai / lanjut.total * 100) : 0;
    kartuBelajar += '<a class="kartu kuning kartu-mapel klik" href="#/episode/' + lanjut.id + '"><div class="kategori"><span class="bul">' + ikon('play', 'kk') + '</span>Lanjutkan menonton · ' + esc(lanjut.mapel) + '</div>' +
      '<div class="pelajaran">' + ikon('book', 'kk') + lanjut.selesai + '/' + lanjut.total + ' episode · ' + esc(lanjut.bab) + '</div><h3>' + esc(lanjut.judul) + '</h3>' +
      '<div class="progres" role="progressbar" aria-valuenow="' + pr + '" aria-valuemin="0" aria-valuemax="100" aria-label="Progres bab"><i style="width:' + pr + '%"></i></div><span class="panah atas">' + ikon('arrow', 'k') + '</span></a>';
  }
  bab.filter(function (b) { return !lanjut || ortu || b.bab !== lanjut.bab; }).slice(0, ortu ? 3 : 2).forEach(function (b, i) {
    var pr = b.total ? Math.round(b.selesai / b.total * 100) : 0;
    kartuBelajar += '<a class="kartu ' + (ortu && !i ? 'kuning' : 'pink') + ' klik" href="#/kelas" style="display:flex;align-items:center;gap:14px"><span class="bul" style="width:36px;height:36px;border-radius:50%;background:#111;color:#fff;display:grid;place-items:center;flex:none">' + ikon('calc', 'kk') + '</span><span class="tumbuh"><small class="muted">' + b.selesai + '/' + b.total + ' episode · ' + esc(b.mapel) + '</small><b style="display:block;font-weight:500;font-size:16px">' + esc(b.bab) + '</b><div class="progres" style="margin-top:8px;margin-right:52px"><i style="width:' + pr + '%"></i></div></span><span class="panah">' + ikon('arrow', 'k') + '</span></a>';
  });
  var tes = d.tes_terakhir ? '<a class="pill-item lilac" href="#/progres' + (ortu && Sesi.anak ? '?siswa=' + Sesi.anak : '') + '"><span class="bul">' + ikon('chart', 'k') + '</span><span class="t"><b>Tes terakhir: ' + esc(d.tes_terakhir.judul) + '</b><small>Nilai ' + d.tes_terakhir.skor + (d.perubahan != null ? ' · ' + (d.perubahan >= 0 ? '▲ +' : '▼ ') + d.perubahan + ' vs bulan lalu' : '') + '</small></span></a>' : '';
  var berikut = d.berikut ? '<a class="pill-item putih" href="#/jadwal"><span class="bul" style="background:var(--card-mint)">' + ikon('clock', 'k') + '</span><span class="t"><b>' + esc(d.berikut.mapel) + '</b><small>Sesi berikutnya · ' + esc(hariIndo(d.berikut.waktu)) + ', ' + esc(tgl(d.berikut.waktu)) + ' · ' + esc(jamDari(d.berikut.waktu)) + ' WIB</small></span></a>' : '';
  var lemah = d.lemah && d.lemah.length ? '<div class="info pink">' + ikon('alert', 'k') + '<span>Bab yang perlu diperkuat: <b>' + d.lemah.map(function (x) { return esc(x.tag) + ' (' + x.persen + '%)'; }).join(', ') + '</b></span></div>' : '';
  ctx.el.innerHTML = chipAnak() + '<div class="dua-kolom"><div class="kol">' +
    '<div class="bagian"><div class="bagian-h"><h2>Aktivitas hari ini <span class="soft">(' + akt.length + ')</span></h2></div><div class="grid-2">' + kartuAkt.slice(0, 2).join('') + '</div>' + (kartuAkt.length > 2 ? '<div class="grid-2">' + kartuAkt.slice(2).join('') + '</div>' : '') + '</div>' +
    '<div class="bagian"><div class="bagian-h"><h2>Progres belajar</h2></div><div class="grid-3 tetap-3">' +
    kartuStat('Selesai', s.selesai, 'mint', '#/kelas', s.total ? 'dari ' + s.total + ' episode' : '') + kartuStat('Nilai', s.nilai == null ? '–' : s.nilai, 'kuning', '#/progres', 'rata-rata tes') + kartuStat('Aktif', s.aktif, 'lilac', '#/tes', 'tes & sesi') + '</div>' + kartuBelajar + lemah + '</div>' +
    '</div><div class="kol">' + kolomKanan(d, { berikut: berikut + tes }) + '</div></div>';
  ctx.aksi('kal-tgl', function (b) { location.hash = '#/jadwal?tgl=' + b.getAttribute('data-tgl'); });
}

function berandaStaf(ctx, d) {
  var s = d.statistik, akt = d.aktivitas, op = d.sistem;
  var hrefAkt = { sesi: '#/jadwal', bukti: '#/tagihan?tab=verifikasi', nilai: '#/tes?tab=nilai', tes: '#/tes?tab=nilai', reschedule: '#/jadwal' };
  var kartuAkt = akt.slice(0, 6).map(function (a, i) {
    return '<a class="kartu ' + WARNA_KARTU[i % 4 === 3 ? 0 : i % 2] + ' kartu-aktivitas klik" href="' + hrefAkt[a.jenis] + '"><div><div class="waktu">' + esc(a.sub) + '</div><div class="nama">' + esc(a.judul) + '</div></div>' +
      '<div class="baris"><span class="pil-putih">' + ikon({ sesi: 'calendar', bukti: 'receipt', nilai: 'edit', tes: 'check-c', reschedule: 'refresh' }[a.jenis], 'kk') + { sesi: 'Sesi les', bukti: 'Verifikasi', nilai: 'Penilaian', tes: 'Hasil tes', reschedule: 'Reschedule' }[a.jenis] + '</span></div><span class="panah">' + ikon('arrow', 'k') + '</span></a>';
  });
  if (!kartuAkt.length) kartuAkt.push('<div class="kartu mint kartu-aktivitas"><div><div class="waktu">Hari ini</div><div class="nama">Belum ada aktivitas</div></div><span class="muted">Tidak ada sesi, bukti transfer, atau jawaban yang menunggu.</span></div>');
  var mapel = (d.mapel || []).map(function (m, i) {
    return '<a class="kartu ' + (i % 2 ? 'pink' : 'kuning') + ' kartu-mapel klik" href="#/kelas">' + (m.rata != null ? '<span class="lencana">' + ikon('star', 'kk bintang') + m.rata + '</span>' : '') +
      '<div class="kategori"><span class="bul">' + ikon(i % 2 ? 'calc' : 'flask', 'kk') + '</span>' + esc(m.nama) + '</div><div class="pelajaran">' + ikon('book', 'kk') + m.bab + ' bab · ' + m.episode + ' episode</div>' +
      '<div class="baris antara" style="margin-top:12px">' + (m.peserta.length ? tumpuk(m.peserta, 4) : '<span class="muted">Belum ada siswa yang menonton</span>') + '</div><span class="panah">' + ikon('arrow', 'k') + '</span></a>';
  }).join('');
  var perhatian = d.perhatian.length ? '<div class="daftar">' + d.perhatian.map(function (p) {
    return '<a class="baris-item klik" href="#/progres?siswa=' + p.id + '">' + avatar(p.nama) + '<span class="t"><b>' + esc(p.nama) + '</b><small>' + esc(p.kelas || '') + (p.lemah.length ? ' · lemah: ' + esc(p.lemah.join(', ')) : '') + '</small></span><span class="baris rapat kanan-hp">' +
      p.alasan.map(function (a) { return '<span class="status ' + (a.jenis === 'tagihan' ? 'telat' : a.jenis === 'tugas' ? 'tunggu' : 'pink') + '">' + esc(a.teks) + '</span>'; }).join('') + '</span></a>';
  }).join('') + '</div>' : kosong('Semua siswa aman', 'Tidak ada nilai turun, tugas tertunda, atau tagihan terlambat.', 'check-c');
  var sistem = '';
  if (op) {
    var ph = CC.json(op.pemicu.terbit_hasil, null);
    sistem = '<div class="bagian"><div class="bagian-h"><h2>Ringkasan sistem</h2><a class="tautan" href="#/operator" style="font-size:13px">Panel Operator</a></div><div class="grid-3">' +
      '<a class="kartu mint statistik klik" href="#/operator?tab=akun"><span class="label">Total akun</span><span class="angka">' + op.total_akun + '</span><small class="muted">' + op.akun.admin + ' admin · ' + op.akun.murid + ' murid · ' + op.akun.orang_tua + ' orang tua</small><span class="panah">' + ikon('users', 'k') + '</span></a>' +
      '<a class="kartu kuning statistik klik" href="#/operator?tab=sistem"><span class="label">Terbit tagihan terakhir</span><span class="angka" style="font-size:24px">' + (op.pemicu.terbit_terakhir ? (ph ? ph.dibuat + ' tagihan' : 'Berhasil') : 'Belum') + '</span><small class="muted">' + (op.pemicu.terbit_terakhir ? esc(tgl(op.pemicu.terbit_terakhir, true)) : 'otomatis tiap tgl 1 pukul 06.00') + '</small><span class="panah">' + ikon('check-c', 'k') + '</span></a>' +
      '<a class="kartu lilac statistik klik" href="#/operator?tab=sistem"><span class="label">Antrean WhatsApp</span><span class="angka">' + op.notif.gagal + ' gagal</span><small class="muted">' + op.notif.antri + ' antre · ' + op.notif.terkirim + ' terkirim' + (op.wa_aktif ? '' : ' · WA nonaktif') + '</small><span class="panah">' + ikon('message', 'k') + '</span></a></div></div>';
  }
  ctx.el.innerHTML = sistem + '<div class="dua-kolom"><div class="kol">' +
    '<div class="bagian"><div class="bagian-h"><h2>Aktivitas hari ini <span class="soft">(' + akt.length + ')</span></h2></div><div class="grid-2">' + kartuAkt.join('') + '</div></div>' +
    '<div class="bagian"><div class="bagian-h"><h2>Ringkasan bulan ini</h2></div><div class="grid-3 tetap-3">' + kartuStat('Sesi selesai', s.selesai, 'mint', '#/jadwal') + kartuStat('Rata nilai', s.nilai == null ? '–' : s.nilai, 'kuning', '#/progres') + kartuStat('Siswa aktif', s.aktif, 'lilac', '#/akun') + '</div>' + mapel + '</div>' +
    '<div class="bagian"><div class="bagian-h"><h2>Perlu perhatian <span class="soft">(' + d.perhatian.length + ')</span></h2></div>' + perhatian + '</div>' +
    '</div><div class="kol">' + kolomKanan(d, {
      berikut: (d.hitung.bukti ? '<a class="pill-item kuning" href="#/tagihan?tab=verifikasi"><span class="bul">' + ikon('hourglass', 'k') + '</span><span class="t"><b>' + d.hitung.bukti + ' bukti transfer</b><small>Menunggu verifikasi</small></span></a>' : '') +
        (d.hitung.nilai ? '<a class="pill-item lilac" href="#/tes?tab=nilai"><span class="bul">' + ikon('edit', 'k') + '</span><span class="t"><b>' + d.hitung.nilai + ' jawaban esai</b><small>Perlu dinilai</small></span></a>' : '') +
        (d.hitung.reschedule ? '<a class="pill-item pink" href="#/jadwal"><span class="bul">' + ikon('refresh', 'k') + '</span><span class="t"><b>' + d.hitung.reschedule + ' pengajuan reschedule</b><small>Setujui atau tolak</small></span></a>' : '')
    }) + '</div></div>';
  ctx.aksi('kal-tgl', function (b) { location.hash = '#/jadwal?tgl=' + b.getAttribute('data-tgl'); });
}
