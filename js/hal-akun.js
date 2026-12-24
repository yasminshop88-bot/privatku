/* PrivatKu · Akun (admin/operator), pengaturan pengguna, Panel Operator (PRD 3.2.1, 5.8) */
var WARNA_PERAN = { operator: 'hitam', admin: 'lilac', murid: 'mint', orang_tua: 'pink' };
function pilPeran(p) { return '<span class="status ' + WARNA_PERAN[p] + '">' + esc(CC.LABEL_PERAN[p] || p) + '</span>'; }
function tampilPin(daftar, judul) {
  var app = (Sesi.boot && Sesi.boot.set && Sesi.boot.set.APP_URL) || location.href.split('#')[0];
  Modal.buka({
    judul: judul || 'Akun siap', kaki: '<button class="tombol" data-tutup>Selesai</button>',
    isi: '<div class="info kuning" style="margin-bottom:14px">' + ikon('lock', 'k') + '<span>PIN hanya tampil <b>sekali</b>. Kirim lewat jalur pribadi (WhatsApp/langsung), lalu minta pengguna menggantinya di Pengaturan.</span></div><div class="daftar">' +
      daftar.map(function (a) {
        var pesan = 'Halo ' + a.nama + ', akun ' + ((Sesi.boot && Sesi.boot.set && Sesi.boot.set.NAMA_BIMBEL) || 'PrivatKu') + ' Anda sudah siap.\nMasuk di: ' + app + '\nID: ' + a.id_login + (a.no_hp ? ' (atau nomor HP ' + a.no_hp + ')' : '') + '\nPIN: ' + a.pin + '\nSegera ganti PIN setelah masuk.';
        return '<div class="kartu mint" style="display:grid;gap:8px"><b style="font-weight:500">' + esc(a.nama) + '</b><div class="baris antara"><span class="muted">ID login</span><b class="mono">' + esc(a.id_login) + '</b></div>' + (a.no_hp ? '<div class="baris antara"><span class="muted">Nomor HP</span><b class="mono">' + esc(a.no_hp) + '</b></div>' : '') +
          '<div class="baris antara"><span class="muted">PIN</span><b class="mono" style="font-size:22px;letter-spacing:.12em">' + esc(a.pin) + '</b></div><div class="baris rapat"><button class="tombol kecil sekunder" data-salin="' + esc(pesan) + '">' + ikon('note', 'kk') + 'Salin pesan</button>' +
          (a.no_hp ? '<a class="tombol kecil" target="_blank" rel="noopener" href="https://wa.me/' + esc(CC.hp62(a.no_hp)) + '?text=' + encodeURIComponent(pesan) + '">' + ikon('wa', 'kk') + 'Kirim via WhatsApp</a>' : '') + '</div></div>';
      }).join('') + '</div>',
    siap: function (m) { $$('[data-salin]', m.el).forEach(function (b) { b.onclick = function () { (navigator.clipboard ? navigator.clipboard.writeText(b.getAttribute('data-salin')) : Promise.reject()).then(function () { toast('Pesan disalin.'); }, function () { toast('Salin manual dari kartu di atas.', 'galat'); }); }; }); }
  });
}

Router.daftar('akun', {
  judul: 'Kelola akun', grup: 'pengaturan', peran: ['operator', 'admin'], kerangka: 'daftar',
  muat: function () { return [['akun.list', {}]]; },
  render: function (ctx) {
    return muatSemua(this.muat()).then(function (h) {
      if (ctx.basi()) return;
      var tab = ctx.q.tab || 'siswa';
      ctx.judul('Kelola akun', 'Murid, orang tua, dan paket les');
      var tabs = tabPil([['#/akun', 'Murid & orang tua', 'siswa'], ['#/akun?tab=paket', 'Paket les', 'paket']].concat(peran() === 'operator' ? [['#/operator?tab=akun', 'Admin & operator →', 'x']] : []), tab);
      if (tab === 'paket') return halPaket(ctx, h[0], tabs);
      renderAkun(ctx, h[0], { tabs: tabs, peran: ['murid', 'orang_tua'] });
    });
  }
});
function renderAkun(ctx, d, o) {
  var cari = (ctx.q.cari || ctx.st.cari || '').toLowerCase(), filter = ctx.q.peran || '';
  var list = d.akun.filter(function (a) { return o.peran.indexOf(a.peran) >= 0 && (!filter || a.peran === filter) && (!cari || (a.nama + ' ' + a.id_login + ' ' + a.no_hp + ' ' + (a.anak || []).join(' ')).toLowerCase().indexOf(cari) >= 0); });
  ctx.el.innerHTML = '<div class="baris antara">' + o.tabs + '<button class="tombol" data-aksi="baru">' + ikon('plus', 'k') + 'Akun baru</button></div>' +
    '<div class="baris"><div class="cari" style="width:min(360px,100%)">' + ikon('search', 'k') + '<input type="search" id="cari-akun" placeholder="Cari nama, ID, nomor HP…" value="' + esc(cari) + '"></div>' +
    tabPil([[location.hash.split('?')[0] + qs({ tab: ctx.q.tab }), 'Semua', '']].concat(o.peran.map(function (p) { return [location.hash.split('?')[0] + qs({ tab: ctx.q.tab, peran: p }), CC.LABEL_PERAN[p], p]; })), filter) + '</div>' +
    '<div class="kartu"><div class="tabel-wrap"><table class="tabel kartu-hp"><thead><tr><th>Nama</th><th>Peran</th><th>ID / nomor HP</th><th>Status</th><th class="aksi">Aksi</th></tr></thead><tbody id="tb-akun">' +
    (list.map(function (a) {
      var info = a.siswa ? (a.siswa.kelas || '') + (a.siswa.paket ? ' · ' + a.siswa.paket : '') + (a.siswa.ortu.length ? ' · ortu: ' + a.siswa.ortu.join(', ') : ' · belum ditautkan ke orang tua') : a.anak && a.anak.length ? 'anak: ' + a.anak.join(', ') : '';
      var bisa = peran() === 'operator' || a.peran === 'murid' || a.peran === 'orang_tua';
      return '<tr><td><span class="baris">' + avatar(a.nama, 'kecil') + '<span><b style="font-weight:500">' + esc(a.nama) + '</b><br><small class="muted">' + esc(info) + '</small></span></span></td><td>' + pilPeran(a.peran) + '</td><td class="mono">' + esc(a.id_login) + '<br><small class="muted">' + esc(a.no_hp || '—') + '</small></td><td>' + statusBadge(a.status) + '</td>' +
        '<td class="aksi">' + (bisa ? '<button class="tombol kecil lembut" data-aksi="ubah" data-id="' + a.id + '">Ubah</button><button class="tombol kecil lembut" data-aksi="reset" data-id="' + a.id + '">Reset PIN</button>' + (a.id === Sesi.me.id ? '' : a.status === 'aktif' ? '<button class="tombol kecil bahaya" data-aksi="status" data-id="' + a.id + '" data-ke="nonaktif">Nonaktifkan</button>' : '<button class="tombol kecil" data-aksi="status" data-id="' + a.id + '" data-ke="aktif">Aktifkan</button>') : '<span class="muted" style="font-size:12px">Hanya Operator</span>') + '</td></tr>';
    }).join('') || '<tr><td colspan="5" class="muted" style="text-align:center;padding:24px">Tidak ada akun yang cocok.</td></tr>') + '</tbody></table></div></div>';
  var inC = ctx.el.querySelector('#cari-akun');
  inC.addEventListener('input', debounce(function () { ctx.st.cari = inC.value; var pos = inC.selectionStart; Router.tampilkan({ diam: true }); setTimeout(function () { var x = $('#cari-akun'); if (x) { x.focus(); x.setSelectionRange(pos, pos); } }, 140); }, 200));
  var cariA = function (id) { return d.akun.filter(function (a) { return a.id === id; })[0]; };
  ctx.aksi('baru', function () { formAkun({ peran: o.peran[0] }, d, o.peran); });
  ctx.aksi('ubah', function (b) { formAkun(cariA(b.getAttribute('data-id')), d, o.peran); });
  ctx.aksi('reset', function (b) { var a = cariA(b.getAttribute('data-id')); konfirmasi({ judul: 'Reset PIN ' + esc(a.nama) + '?', pesan: 'PIN lama tidak berlaku dan semua sesi login akun ini berakhir.', ok: 'Reset PIN', alasan: peran() === 'operator', alasanContoh: 'mis. Lupa PIN' }).then(function (al) { if (al) tombolMuat(b, simpan('akun.resetPin', { id: a.id, alasan: al === true ? '' : al })).then(function (r) { tampilPin([r], 'PIN baru'); }, galatToast); }); });
  ctx.aksi('status', function (b) { var a = cariA(b.getAttribute('data-id')), ke = b.getAttribute('data-ke'); konfirmasi({ judul: (ke === 'aktif' ? 'Aktifkan ' : 'Nonaktifkan ') + esc(a.nama) + '?', pesan: ke === 'aktif' ? 'Akun bisa masuk lagi.' : 'Akun tidak bisa masuk dan sesi yang sedang berjalan berakhir.' + (a.peran === 'murid' ? ' Siswa tidak ikut penerbitan tagihan otomatis.' : ''), ok: ke === 'aktif' ? 'Aktifkan' : 'Nonaktifkan', bahaya: ke !== 'aktif', alasan: true, alasanContoh: ke === 'aktif' ? 'mis. Lanjut les' : 'mis. Berhenti les' }).then(function (al) { if (al) simpan('akun.status', { id: a.id, status: ke, alasan: al }).then(function () { toast('Status akun diperbarui.'); }, galatToast); }); });
}
function formAkun(a, d, bolehPeran) {
  a = a || {}; var s = a.siswa || {}, ortu = d.akun.filter(function (x) { return x.peran === 'orang_tua'; }), op = peran() === 'operator';
  var ortuDipilih = CC.daftarId(s.id_orang_tua);
  Modal.buka({
    judul: a.id ? 'Ubah akun' : 'Akun baru', lebar: true,
    isi: '<form class="form"><div class="grid-2">' + pilih('peran', 'Peran', a.peran, bolehPeran.map(function (p) { return [p, CC.LABEL_PERAN[p]]; }), a.id && !op ? { gaya: 'pointer-events:none;opacity:.7' } : null) + inp('nama', 'Nama lengkap', a.nama) + '</div>' +
      '<div class="grid-2">' + inp('no_hp', 'Nomor HP (WhatsApp)', a.no_hp, { type: 'tel', ph: '08xxxxxxxxxx', bantu: 'Opsional untuk murid; dipakai untuk login & pengingat WA.' }) + inp('email', 'Email (opsional)', a.email, { type: 'email', ph: 'nama@email.com', bantu: 'Untuk kwitansi PDF dan Masuk dengan Google. Satu email untuk satu akun.' }) + '</div>' +
      '<div id="blok-murid" class="form"><div class="pemisah"></div><b style="font-weight:500">Profil siswa</b><div class="grid-3">' + inp('kelas', 'Kelas', s.kelas, { ph: 'mis. XI IPA' }) + inp('sekolah', 'Sekolah', s.sekolah) + pilih('id_paket', 'Paket les', s.id_paket || '', [['', '— Pilih paket —']].concat(d.paket.filter(function (p) { return p.aktif !== 'tidak' || p.id === s.id_paket; }).map(function (p) { return [p.id, p.nama + ' · ' + rp(p.harga_bulanan)]; }))) + '</div>' +
      '<div class="grid-2">' + inp('tanggal_mulai', 'Mulai les', s.tanggal_mulai || CC.hariIni(), { type: 'date' }) + pilih('status_aktif', 'Status siswa', s.status_aktif || 'aktif', [['aktif', 'Aktif'], ['nonaktif', 'Nonaktif (berhenti/cuti)']]) + '</div>' +
      medan('id_orang_tua', 'Orang tua / wali', '<div class="pilih-grid">' + ortu.map(function (o) { return '<label><input type="checkbox" name="id_orang_tua" data-banyak value="' + o.id + '"' + (ortuDipilih.indexOf(o.id) >= 0 ? ' checked' : '') + '>' + esc(o.nama) + '</label>'; }).join('') + '<label><input type="checkbox" id="ortu-baru-cek">+ Buat akun orang tua baru</label></div>') +
      '<div id="blok-ortu-baru" class="grid-3" hidden>' + inp('ob_nama', 'Nama orang tua', '') + inp('ob_hp', 'HP orang tua', '', { type: 'tel', ph: '08…' }) + inp('ob_email', 'Email orang tua', '', { type: 'email' }) + '</div>' + area('catatan', 'Catatan (opsional)', s.catatan) + '</div></form>',
    siap: function (m) {
      var atur = function () { m.el.querySelector('#blok-murid').hidden = m.el.querySelector('[name=peran]').value !== 'murid'; };
      m.el.querySelector('[name=peran]').addEventListener('change', atur); atur();
      m.el.querySelector('#ortu-baru-cek').addEventListener('change', function () { m.el.querySelector('#blok-ortu-baru').hidden = !this.checked; });
    },
    simpan: function (f) {
      var o = { id: a.id, peran: f.peran, nama: f.nama, no_hp: f.no_hp, email: f.email };
      if (f.peran === 'murid') {
        o.siswa = { kelas: f.kelas, sekolah: f.sekolah, id_paket: f.id_paket, tanggal_mulai: f.tanggal_mulai, status_aktif: f.status_aktif, id_orang_tua: f.id_orang_tua || [], catatan: f.catatan };
        if (document.querySelector('#ortu-baru-cek').checked) o.siswa.ortu_baru = { nama: f.ob_nama, no_hp: f.ob_hp, email: f.ob_email };
      }
      return simpan('akun.simpan', o).then(function (r) { if (r.pin && r.pin.length) tampilPin(r.pin); else toast('Akun disimpan.'); });
    }
  });
}
function halPaket(ctx, d, tabs) {
  ctx.el.innerHTML = '<div class="baris antara">' + tabs + '<button class="tombol" data-aksi="baru">' + ikon('plus', 'k') + 'Paket</button></div><div class="info">' + ikon('info', 'k') + '<span>Hanya paket bulanan. Perubahan harga berlaku untuk tagihan yang terbit berikutnya.</span></div><div class="grid-auto">' +
    d.paket.map(function (p, i) { return '<div class="kartu ' + ['mint', 'kuning', 'lilac', 'pink'][i % 4] + '" style="display:grid;gap:6px"><div class="baris antara"><b style="font-weight:500;font-size:17px">' + esc(p.nama) + '</b>' + (p.aktif === 'tidak' ? '<span class="status batal">Nonaktif</span>' : '') + '</div><span style="font-size:26px;font-weight:600">' + esc(rp(p.harga_bulanan)) + '<small class="muted" style="font-size:13px;font-weight:400"> /bulan</small></span><small class="muted">' + p.jumlah_pertemuan_per_bulan + ' pertemuan per bulan' + (p.keterangan ? ' · ' + esc(p.keterangan) : '') + '</small><button class="tombol kecil sekunder" style="justify-self:start;margin-top:6px" data-aksi="ubah" data-id="' + p.id + '">Ubah</button></div>'; }).join('') + '</div>';
  var form = function (p) {
    p = p || {};
    Modal.buka({
      judul: p.id ? 'Ubah paket' : 'Paket baru', isi: '<form class="form">' + inp('nama', 'Nama paket', p.nama, { ph: 'mis. Reguler 8x' }) + '<div class="grid-2">' + inp('jumlah_pertemuan_per_bulan', 'Pertemuan per bulan', p.jumlah_pertemuan_per_bulan || 8, { type: 'number', attr: ' min="1"' }) + inp('harga_bulanan', 'Harga bulanan (Rp)', p.harga_bulanan || '', { type: 'number', attr: ' min="1"' }) + '</div>' + inp('keterangan', 'Keterangan', p.keterangan, { ph: 'mis. 2x seminggu · 90 menit' }) + pilih('aktif', 'Status', p.aktif || 'ya', [['ya', 'Aktif'], ['tidak', 'Nonaktif']]) + '</form>',
      simpan: function (f) { f.id = p.id; return simpan('paket.simpan', f).then(function () { toast('Paket disimpan.'); }); }
    });
  };
  ctx.aksi('baru', function () { form(); });
  ctx.aksi('ubah', function (b) { form(d.paket.filter(function (p) { return p.id === b.getAttribute('data-id'); })[0]); });
}

/* ---------- pengaturan pengguna ---------- */
Router.daftar('pengaturan', {
  judul: 'Pengaturan', grup: 'pengaturan',
  render: function (ctx) {
    var me = Sesi.me, b = Sesi.boot || {}, set = b.set || {}, tab = ctx.q.tab || 'akun';
    ctx.judul('Pengaturan', me.nama + ' · ' + CC.LABEL_PERAN[me.peran]);
    var tabs = tabPil([['#/pengaturan', 'Akun saya', 'akun'], ['#/pengaturan?tab=bantuan', 'Bantuan', 'bantuan']], tab);
    if (tab === 'bantuan') {
      var faq = [
        ['Bagaimana cara membayar tagihan?', 'Transfer ke rekening bimbel, lalu buka menu Tagihan → Unggah bukti transfer. Satu bukti boleh untuk beberapa bulan sekaligus. Status berubah menjadi Lunas setelah admin memverifikasi, dan kwitansi bisa diunduh.'],
        ['Kapan tagihan terbit?', 'Setiap tanggal 1 pukul 06.00 WIB untuk siswa aktif. Pengingat WhatsApp dikirim di hari jatuh tempo (tanggal ' + esc(set.JATUH_TEMPO_HARI || '10') + ').'],
        ['Bagaimana mengajukan pindah jadwal?', 'Buka Jadwal, pilih sesi yang masih terjadwal, lalu tekan Ajukan reschedule. Admin akan menyetujui atau menolak.'],
        ['Mengapa episode terkunci?', 'Beberapa bab mewajibkan menonton berurutan. Selesaikan episode sebelumnya lalu tekan Tandai selesai.'],
        ['Apa arti warna merah di grafik progres?', 'Sub-bab dengan persentase benar di bawah ambang (' + esc(set.AMBANG_LEMAH || '60') + '%) ditandai merah sebagai bab yang perlu diperkuat.'],
        ['Lupa PIN?', 'Hubungi admin bimbel' + (set.NO_WA_ADMIN ? ' (WA ' + esc(set.NO_WA_ADMIN) + ')' : '') + ' untuk reset PIN.']
      ];
      ctx.el.innerHTML = tabs + '<div class="daftar">' + faq.map(function (f) { return '<details class="kartu"><summary style="cursor:pointer;font-weight:500">' + f[0] + '</summary><p class="muted" style="margin-top:10px">' + f[1] + '</p></details>'; }).join('') + '</div>' +
        (set.NO_WA_ADMIN ? '<a class="tombol" target="_blank" rel="noopener" href="https://wa.me/' + esc(CC.hp62(set.NO_WA_ADMIN)) + '">' + ikon('wa', 'k') + 'Chat admin bimbel</a>' : '');
      return;
    }
    var n = CC.panjangPin(me.peran);
    ctx.el.innerHTML = tabs + '<div class="dua-kolom"><div class="kol">' +
      '<div class="kartu lilac" style="display:flex;gap:16px;align-items:center;flex-wrap:wrap">' + avatar(me.nama) + '<div class="tumbuh"><b style="font-size:18px;font-weight:500">' + esc(me.nama) + '</b><div class="muted">' + esc(CC.LABEL_PERAN[me.peran]) + ' · ID ' + esc(me.id_login) + (me.no_hp ? ' · ' + esc(me.no_hp) : '') + '</div>' + (me.email ? '<small class="muted">' + esc(me.email) + '</small>' : '') + '</div>' + pilPeran(me.peran) + '</div>' +
      (b.anak && b.anak.length ? '<div class="kartu"><h3 style="margin-bottom:10px">' + (me.peran === 'orang_tua' ? 'Anak terhubung' : 'Profil les') + '</h3><div class="daftar">' + b.anak.map(function (a) { return '<div class="baris-item" style="background:var(--surface-2)">' + avatar(a.nama) + '<span class="t"><b>' + esc(a.nama) + '</b><small>' + esc(a.kelas || '') + (a.paket ? ' · ' + esc(a.paket) + ' (' + a.kuota + 'x/bulan)' : '') + '</small></span></div>'; }).join('') + '</div></div>' : '') +
      '<div class="kartu"><h3>Ganti PIN</h3><p class="muted" style="margin:4px 0 14px">PIN ' + n + ' digit angka. Hindari tanggal lahir atau angka berurutan.</p><form class="form" id="f-pin"><div class="grid-3">' + inp('lama', 'PIN lama', '', { type: 'password', attr: ' inputmode="numeric" maxlength="' + n + '" autocomplete="current-password"' }) + inp('baru', 'PIN baru', '', { type: 'password', attr: ' inputmode="numeric" maxlength="' + n + '" autocomplete="new-password"' }) + inp('ulang', 'Ulangi PIN baru', '', { type: 'password', attr: ' inputmode="numeric" maxlength="' + n + '" autocomplete="new-password"' }) + '</div><button class="tombol" style="justify-self:start" type="submit">' + ikon('key', 'k') + 'Simpan PIN</button></form></div>' +
      '</div><div class="kol">' +
      (staf() ? '<div class="daftar"><a class="pill-item" href="#/akun"><span class="bul">' + ikon('users', 'k') + '</span><span class="t"><b>Kelola akun</b><small>Murid, orang tua, reset PIN</small></span></a><a class="pill-item kuning" href="#/akun?tab=paket"><span class="bul">' + ikon('wallet', 'k') + '</span><span class="t"><b>Paket les</b><small>Harga & kuota pertemuan</small></span></a>' +
        (me.peran === 'operator' ? '<a class="pill-item lilac" href="#/operator"><span class="bul">' + ikon('shield', 'k') + '</span><span class="t"><b>Panel Operator</b><small>Akun admin, pengaturan, log audit, sistem</small></span></a>' : '') + '</div>' : '') +
      '<div class="kartu"><h3>Pasang aplikasi</h3><p class="muted" style="margin:4px 0 12px">Buka PrivatKu seperti aplikasi dari layar utama HP atau laptop.</p><button class="tombol sekunder" data-aksi="pasang">' + ikon('phone', 'k') + 'Pasang di perangkat ini</button><p class="muted" style="font-size:12.5px;margin-top:10px">iPhone: buka di Safari → Bagikan → Tambahkan ke Layar Utama.</p></div>' +
      '<div class="kartu"><div class="baris antara"><span class="muted">Versi aplikasi</span><b class="mono">' + esc(CC.VERSI) + (API.versiServer ? ' · server ' + esc(API.versiServer) : '') + '</b></div>' + (API.lastMs ? '<div class="baris antara" style="margin-top:6px"><span class="muted">Waktu respons terakhir</span><b class="mono">' + API.lastMs + ' ms</b></div>' : '') + (MODE_DEMO ? '<div class="pemisah" style="margin:12px 0"></div><button class="tombol kecil bahaya" data-aksi="reset-demo">' + ikon('refresh', 'kk') + 'Atur ulang data demo</button>' : '') + '</div>' +
      '<button class="tombol bahaya penuh" onclick="Sesi.keluar()">' + ikon('logout', 'k') + 'Keluar</button></div></div>';
    ctx.on('submit', '#f-pin', function (e, f) {
      e.preventDefault(); var v = ambilForm(f), btn = f.querySelector('[type=submit]'); bersihGalat(f);
      if (v.baru !== v.ulang) return tampilGalat(f, { fields: { ulang: 'PIN baru tidak sama.' } });
      tombolMuat(btn, T('auth.gantiPin', { lama: v.lama, baru: v.baru })).then(function (r) { Sesi.simpan(r.token, Sesi.me); f.reset(); toast('PIN berhasil diganti.'); }, function (er) { tampilGalat(f, er); });
    });
    ctx.aksi('pasang', function () { if (pasangPWA) { pasangPWA.prompt(); pasangPWA.userChoice.then(function () { pasangPWA = null; }); } else toast(window.matchMedia('(display-mode: standalone)').matches ? 'Aplikasi sudah terpasang.' : 'Pakai menu browser → Instal aplikasi / Tambahkan ke layar utama.'); });
    ctx.aksi('reset-demo', function () { konfirmasi({ judul: 'Atur ulang data demo?', pesan: 'Semua perubahan di mode demo dihapus dan data contoh dibuat ulang.', ok: 'Atur ulang', bahaya: true }).then(function (y) { if (y && window.Demo) { Demo.aturUlang(); Sesi.keluar(); toast('Data demo diatur ulang.'); } }); });
  }
});

/* ---------- Panel Operator ---------- */
Router.daftar('operator', {
  judul: 'Panel Operator', grup: 'pengaturan', peran: ['operator'], kerangka: 'daftar',
  muat: function (q) {
    var tab = (q && q.tab) || 'akun';
    return tab === 'pengaturan' ? [['pengaturan.ambil', {}]] : tab === 'audit' ? [['audit.list', { cari: (q && q.cari) || '', halaman: +((q && q.hal) || 1) }]] : tab === 'sistem' ? [['sistem.ringkasan', {}], ['notif.daftar', { status: (q && q.notif) || '' }]] : [['akun.list', {}], ['sistem.ringkasan', {}]];
  },
  render: function (ctx) {
    return muatSemua(this.muat(ctx.q)).then(function (h) {
      if (ctx.basi()) return;
      var tab = ctx.q.tab || 'akun';
      ctx.judul('Panel Admin & Operator');
      var tabs = tabPil([['#/operator', 'Akun', 'akun'], ['#/operator?tab=pengaturan', 'Pengaturan', 'pengaturan'], ['#/operator?tab=audit', 'Log audit', 'audit'], ['#/operator?tab=sistem', 'Sistem', 'sistem']], tab);
      if (tab === 'pengaturan') return opPengaturan(ctx, h[0], tabs);
      if (tab === 'audit') return opAudit(ctx, h[0], tabs);
      if (tab === 'sistem') return opSistem(ctx, h[0], h[1], tabs);
      var r = h[1];
      renderAkun(ctx, h[0], { tabs: tabs, peran: ['operator', 'admin', 'murid', 'orang_tua'] });
      ctx.el.insertAdjacentHTML('afterbegin', '<div class="grid-3"><div class="kartu mint statistik"><span class="label">Total akun</span><span class="angka">' + r.total_akun + '</span><small class="muted">' + r.akun.operator + ' operator · ' + r.akun.admin + ' admin · ' + r.akun.murid + ' murid · ' + r.akun.orang_tua + ' orang tua</small><span class="panah">' + ikon('users', 'k') + '</span></div>' +
        '<a class="kartu kuning statistik klik" href="#/operator?tab=sistem"><span class="label">Terbit tagihan terakhir</span><span class="angka" style="font-size:26px">' + (r.pemicu.terbit_terakhir ? 'Berhasil' : 'Belum ada') + '</span><small class="muted">' + (r.pemicu.terbit_terakhir ? esc(tgl(r.pemicu.terbit_terakhir, true)) : 'otomatis tgl 1, 06.00 WIB') + '</small><span class="panah">' + ikon('check-c', 'k') + '</span></a>' +
        '<a class="kartu lilac statistik klik" href="#/operator?tab=sistem&notif=gagal"><span class="label">Antrean WhatsApp</span><span class="angka">' + r.notif.gagal + ' gagal</span><small class="muted">' + r.notif.antri + ' antre · ' + (r.wa_aktif ? 'WA aktif' : 'WA nonaktif') + '</small><span class="panah">' + ikon('message', 'k') + '</span></a></div>');
    });
  }
});
function opPengaturan(ctx, d, tabs) {
  var grup = [['Identitas bimbel', ['NAMA_BIMBEL', 'ALAMAT', 'NO_WA_ADMIN', 'REKENING', 'LOGO_URL', 'APP_URL']], ['Tagihan & analisa', ['JATUH_TEMPO_HARI', 'AMBANG_LEMAH', 'KUNCI_EPISODE']], ['Saklar notifikasi', ['NOTIF_WA_AKTIF', 'NOTIF_EMAIL_AKTIF', 'WA_TAGIHAN_H0', 'WA_JADWAL', 'WA_HASIL_TES', 'WA_BAYAR', 'EMAIL_KWITANSI']], ['Template pesan WhatsApp', ['TPL_TAGIHAN_H0', 'TPL_TAGIHAN_MANUAL', 'TPL_JADWAL', 'TPL_HASIL_TES', 'TPL_BAYAR_OK', 'TPL_BAYAR_TOLAK']]];
  var P = {}; d.pengaturan.forEach(function (p) { P[p.kunci] = p; });
  var medanSet = function (k) {
    var p = P[k]; if (!p) return '';
    if (/^(NOTIF_|WA_|EMAIL_)/.test(k)) return '<label class="cek" style="background:var(--surface-2);padding:12px 14px;border-radius:14px;justify-content:space-between" data-medan="' + k + '"><span>' + esc(p.keterangan) + '</span><input type="checkbox" name="' + k + '" value="on" data-off="off"' + (p.nilai === 'on' ? ' checked' : '') + '></label>';
    if (k === 'KUNCI_EPISODE') return pilih(k, p.keterangan, p.nilai, [['tidak', 'Tidak'], ['ya', 'Ya']]);
    if (/^TPL_|REKENING/.test(k)) return area(k, p.keterangan, p.nilai, { bantu: /^TPL_/.test(k) ? 'Isian: {nama} {periode} {nominal} {jatuh_tempo} {rekening} {link} {bimbel} {mapel} {jam} {judul} {skor} {no} {catatan}' : '' });
    return inp(k, p.keterangan, p.nilai, { type: /HARI|AMBANG/.test(k) ? 'number' : 'text' });
  };
  var rahasia = d.rahasia.map(function (r) { return '<div class="kartu lilac" style="display:grid;gap:10px"><div class="baris antara"><b style="font-weight:500">' + ikon('key', 'kk') + ' ' + esc(r.label) + '</b>' + (r.ada ? '<span class="status ok mono">' + esc(r.samaran) + '</span>' : '<span class="status telat">Belum diisi</span>') + '</div><div class="baris" data-sub="' + r.kunci + '"><input class="input tumbuh" data-nilai type="password" autocomplete="off" placeholder="Tempel token baru (kosong = tidak berubah)"><button class="tombol kecil" type="button">Simpan</button>' + (r.ada ? '<button class="tombol kecil bahaya" type="button" data-hapus-rahasia="' + r.kunci + '">Hapus</button>' : '') + '</div><small class="muted">Disimpan di Script Properties, tidak pernah di Sheets atau di browser.</small></div>'; }).join('');
  ctx.el.innerHTML = tabs + '<form class="form" id="f-set">' + grup.map(function (g, i) { return '<div class="kartu" style="display:grid;gap:14px"><h3>' + g[0] + '</h3>' + (i === 2 ? '<div class="daftar" style="gap:8px">' : '<div class="grid-2">') + g[1].map(medanSet).join('') + '</div>' + (i === 2 ? rahasia + '<div class="baris" data-sub="uji"><input class="input tumbuh" data-nohp placeholder="08… nomor untuk uji WhatsApp" type="tel"><button class="tombol kecil sekunder" type="button">' + ikon('send', 'kk') + 'Kirim pesan uji</button></div>' : '') + '</div>'; }).join('') +
    kartuGoogle(d.google || {}) +
    '<div class="kartu kuning" style="display:grid;gap:12px;position:sticky;bottom:calc(var(--nav-bawah) + 8px)">' + area('alasan', 'Alasan perubahan (dicatat di log audit)', '', { ph: 'mis. Ganti nomor rekening' }) + '<button class="tombol" type="submit" style="justify-self:end">' + ikon('check', 'k') + 'Simpan pengaturan</button></div></form>';
  ctx.on('submit', '#f-set', function (e, f) {
    e.preventDefault(); var v = ambilForm(f), nilai = {}; bersihGalat(f);
    Object.keys(v).forEach(function (k) { if (P[k]) nilai[k] = v[k] === true ? 'on' : v[k] === false ? 'off' : v[k]; });
    tombolMuat(f.querySelector('[type=submit]'), simpan('pengaturan.simpan', { nilai: nilai, alasan: v.alasan })).then(function (r) { toast(r.diubah.length ? r.diubah.length + ' pengaturan disimpan.' : 'Tidak ada yang berubah.'); }, function (er) { tampilGalat(f, er); });
  });
  ctx.on('click', '[data-salin-asal]', function (e, b) { e.preventDefault(); (navigator.clipboard ? navigator.clipboard.writeText(b.getAttribute('data-salin-asal')) : Promise.reject()).then(function () { toast('Alamat disalin.'); }, function () { toast('Salin manual: ' + b.getAttribute('data-salin-asal'), 'galat'); }); });
  ctx.on('click', '[data-sub] button', function (e, b) {
    e.preventDefault(); var box = b.closest('[data-sub]'), sub = box.getAttribute('data-sub');
    if (sub === 'uji') return tombolMuat(b, T('notif.uji', { no_hp: box.querySelector('[data-nohp]').value })).then(function () { toast('Pesan uji masuk antrean. Cek WhatsApp dalam ±1 menit.'); }, galatToast);
    if (sub === 'google') {
      var mati = b.hasAttribute('data-nonaktif-google'), cid = mati ? '' : box.querySelector('[data-nilai]').value.trim();
      if (!mati && !cid) return toast('Tempel Client ID dari Google Cloud dulu.');
      return (mati ? konfirmasi({ judul: 'Nonaktifkan Masuk dengan Google?', pesan: 'Tombol Google hilang dari layar masuk. Semua pengguna tetap bisa masuk dengan nomor HP/ID dan PIN.', ok: 'Nonaktifkan', bahaya: true }) : Promise.resolve(true)).then(function (y) {
        if (y) tombolMuat(b, simpan('google.atur', { client_id: cid })).then(function (r) { toast(!r.berubah ? 'Tidak ada yang berubah.' : cid ? 'Masuk dengan Google aktif. Tombolnya muncul di layar masuk.' : 'Masuk dengan Google dinonaktifkan.'); }, galatToast);
      });
    }
    var hapus = b.hasAttribute('data-hapus-rahasia'), nilai = hapus ? '__HAPUS__' : box.querySelector('[data-nilai]').value;
    if (!nilai) return toast('Kolom token kosong — tidak ada yang berubah.');
    if (!hapus && !String(nilai).trim()) return;
    (hapus ? konfirmasi({ judul: 'Hapus token?', pesan: 'WhatsApp berhenti terkirim.', ok: 'Hapus', bahaya: true }) : Promise.resolve(true)).then(function (y) { if (y) tombolMuat(b, simpan('rahasia.simpan', { kunci: sub, nilai: nilai })).then(function () { toast(hapus ? 'Token dihapus.' : 'Token disimpan.'); }, galatToast); });
  });
}
// Kartu "Masuk dengan Google" di Panel Operator → Pengaturan
function kartuGoogle(g) {
  var asal = location.origin;
  return '<div class="kartu" style="display:grid;gap:12px"><div class="baris antara"><h3>' + LOGO_G + ' Masuk dengan Google</h3>' + (g.client_id ? '<span class="status ok">Aktif</span>' : '<span class="status telat">Nonaktif</span>') + '</div>' +
    '<p class="muted" style="margin:0">Pengguna yang emailnya tercatat di akunnya bisa masuk dengan akun Google, tanpa PIN. PIN tetap berlaku untuk semua orang. Saat ini <b>' + CC.num(g.akun_beremail) + '</b> akun aktif sudah punya email.</p>' +
    '<div data-sub="google" style="display:grid;gap:8px"><input class="input mono" data-nilai value="' + esc(g.client_id || '') + '" placeholder="1234567890-xxxx.apps.googleusercontent.com" autocomplete="off" spellcheck="false" aria-label="Google Client ID" style="width:100%;font-size:13px"><div class="baris rapat"><button class="tombol kecil" type="button">Simpan Client ID</button>' + (g.client_id ? '<button class="tombol kecil bahaya" type="button" data-nonaktif-google>Nonaktifkan</button>' : '') + '</div></div>' +
    '<small class="muted">Di Google Cloud, daftarkan alamat ini pada <b>Authorized JavaScript origins</b>: <b class="mono">' + esc(asal) + '</b> <button class="tautan" type="button" data-salin-asal="' + esc(asal) + '" style="font-size:12.5px">Salin</button>' + (MODE_DEMO ? '<br>Mode demo: tombol Google disimulasikan, tidak terhubung ke Google.' : '') + '</small></div>';
}
function opAudit(ctx, d, tabs) {
  var cari = ctx.q.cari || '', hal = d.halaman, maks = Math.max(1, Math.ceil(d.total / d.per));
  ctx.el.innerHTML = tabs + '<div class="baris antara"><form class="cari" id="f-audit" style="width:min(380px,100%)">' + ikon('search', 'k') + '<input type="search" name="cari" placeholder="Cari aksi, nama, target…" value="' + esc(cari) + '"></form><button class="tombol kecil sekunder" data-aksi="ekspor">' + ikon('sheet', 'kk') + 'Ekspor Excel</button></div>' +
    '<div class="kartu"><div class="tabel-wrap"><table class="tabel kartu-hp"><thead><tr><th>Waktu</th><th>Pengguna</th><th>Aksi</th><th>Detail</th><th>Alasan</th></tr></thead><tbody>' + (d.audit.map(function (a) {
      return '<tr><td class="mono" style="white-space:nowrap">' + esc(tgl(a.waktu, true)) + '</td><td>' + esc(a.nama) + '<br><small class="muted">' + esc(CC.LABEL_PERAN[a.peran] || a.peran) + '</small></td><td><span class="status mint">' + esc(a.aksi) + '</span><br><small class="muted mono">' + esc(a.target) + '</small></td><td><small class="muted" style="word-break:break-word">' + esc(String(a.detail).slice(0, 160)) + '</small></td><td>' + esc(a.alasan || '—') + '</td></tr>';
    }).join('') || '<tr><td colspan="5" class="muted" style="text-align:center;padding:24px">Tidak ada catatan.</td></tr>') + '</tbody></table></div>' +
    '<div class="baris antara" style="margin-top:12px"><small class="muted">' + d.total + ' catatan · halaman ' + hal + ' dari ' + maks + '</small><div class="baris rapat">' + (hal > 1 ? '<a class="tombol kecil sekunder" href="#/operator' + qs({ tab: 'audit', cari: cari, hal: hal - 1 }) + '">' + ikon('chev-l', 'kk') + '</a>' : '') + (hal < maks ? '<a class="tombol kecil sekunder" href="#/operator' + qs({ tab: 'audit', cari: cari, hal: hal + 1 }) + '">' + ikon('chev-r', 'kk') + '</a>' : '') + '</div></div></div>';
  ctx.on('submit', '#f-audit', function (e, f) { e.preventDefault(); location.hash = '#/operator' + qs({ tab: 'audit', cari: f.cari.value }); });
  ctx.aksi('ekspor', function (b) { tombolMuat(b, Q('audit.list', { cari: cari, halaman: 1, per: 2000 })).then(function (x) { XLSX.unduh('Log-Audit-' + CC.hariIni() + '.xlsx', [{ nama: 'Log audit', baris: [['Waktu', 'Nama', 'Peran', 'Aksi', 'Target', 'Detail', 'Alasan']].concat(x.audit.map(function (a) { return [a.waktu, a.nama, a.peran, a.aksi, a.target, a.detail, a.alasan]; })) }]); }, galatToast); });
}
function opSistem(ctx, r, n, tabs) {
  var p = r.pemicu, hh = CC.json(p.harian_hasil, null), th = CC.json(p.terbit_hasil, null), f = ctx.q.notif || '';
  ctx.el.innerHTML = tabs + '<div class="grid-3">' +
    '<div class="kartu mint" style="display:grid;gap:8px"><b style="font-weight:500">' + ikon('clock', 'kk') + ' Pemicu waktu</b><small class="muted">Terpasang: ' + esc(p.terpasang ? tgl(p.terpasang, true) : 'belum') + '</small><small>Terbit bulanan: <b>' + esc(p.terbit_terakhir ? tgl(p.terbit_terakhir, true) : '—') + '</b>' + (th ? ' (' + th.dibuat + ' tagihan, ' + esc(CC.labelPeriode(th.periode)) + ')' : '') + '</small><small>Harian (H-0): <b>' + esc(p.harian_terakhir ? tgl(p.harian_terakhir, true) : '—') + '</b>' + (hh ? ' (' + hh.pengingat_h0 + ' pengingat, ' + hh.terlambat + ' ditandai terlambat)' : '') + '</small><small>Antrean tiap menit: <b>' + esc(p.menit_terakhir ? tgl(p.menit_terakhir, true) : '—') + '</b></small>' +
    '<div class="baris rapat" style="margin-top:6px"><button class="tombol kecil" data-aksi="pasang">Pasang ulang</button><button class="tombol kecil sekunder" data-aksi="terbit">Terbitkan sekarang</button><button class="tombol kecil sekunder" data-aksi="harian">Jalankan H-0</button></div></div>' +
    '<div class="kartu kuning" style="display:grid;gap:8px"><b style="font-weight:500">' + ikon('database', 'kk') + ' Cadangan data</b><small class="muted">Terakhir: ' + esc(r.cadangan_terakhir ? tgl(r.cadangan_terakhir, true) : 'belum pernah') + ' · otomatis tiap Minggu</small><div class="baris rapat" style="margin-top:auto"><button class="tombol kecil" data-aksi="cadangkan">Cadangkan sekarang</button><button class="tombol kecil sekunder" data-aksi="daftar-cadangan">Pulihkan…</button></div></div>' +
    '<div class="kartu lilac" style="display:grid;gap:8px"><b style="font-weight:500">' + ikon('refresh', 'kk') + ' Migrasi dari versi lama</b><small class="muted">Salin data dari spreadsheet PrivatKu lama tanpa mengubahnya. Pindai dulu, baru impor.</small><button class="tombol kecil" style="justify-self:start;margin-top:auto" data-aksi="migrasi">Buka migrasi</button></div></div>' +
    '<div class="bagian"><div class="bagian-h"><h2>Antrean notifikasi</h2>' + tabPil([['#/operator?tab=sistem', 'Semua', ''], ['#/operator?tab=sistem&notif=antri', 'Antre', 'antri'], ['#/operator?tab=sistem&notif=gagal', 'Gagal', 'gagal'], ['#/operator?tab=sistem&notif=terkirim', 'Terkirim', 'terkirim']], f) + '</div>' +
    '<div class="kartu"><div class="tabel-wrap"><table class="tabel kartu-hp"><thead><tr><th>Waktu</th><th>Kanal</th><th>Tujuan</th><th>Jenis</th><th>Status</th><th></th></tr></thead><tbody>' + (n.notif.map(function (x) {
      return '<tr><td class="mono">' + esc(tgl(x.dibuat_pada, true)) + '</td><td>' + esc(x.kanal) + '</td><td>' + esc(x.tujuan || '—') + (x.siswa ? '<br><small class="muted">' + esc(x.siswa) + '</small>' : '') + '</td><td>' + esc(x.jenis_pesan) + '<br><small class="muted">' + esc(String(x.respon || '').slice(0, 80)) + '</small></td><td>' + statusBadge(x.status_kirim) + '</td><td class="aksi">' + (x.status_kirim === 'gagal' ? '<button class="tombol kecil lembut" data-aksi="ulang" data-id="' + x.id + '">Ulangi</button>' : '') + '</td></tr>';
    }).join('') || '<tr><td colspan="6" class="muted" style="text-align:center;padding:24px">Antrean kosong.</td></tr>') + '</tbody></table></div></div></div>';
  ctx.aksi('pasang', function (b) { tombolMuat(b, simpan('sistem.pemicu', { pasang: true })).then(function () { toast('Pemicu dipasang ulang.'); }, galatToast); });
  ctx.aksi('harian', function (b) { tombolMuat(b, simpan('sistem.pemicu', { harian: true })).then(function () { toast('Proses harian selesai.'); }, galatToast); });
  ctx.aksi('terbit', function (b) { konfirmasi({ judul: 'Terbitkan tagihan ' + esc(CC.labelPeriode(CC.periodeIni())) + '?', pesan: 'Sama seperti pemicu tanggal 1. Siswa yang sudah punya tagihan bulan ini dilewati.', ok: 'Terbitkan' }).then(function (y) { if (y) tombolMuat(b, simpan('sistem.pemicu', { terbit: CC.periodeIni() })).then(function () { toast('Penerbitan selesai.'); }, galatToast); }); });
  ctx.aksi('ulang', function (b) { tombolMuat(b, simpan('notif.ulang', { id: b.getAttribute('data-id') })).then(function () { toast('Dimasukkan ulang ke antrean.'); }, galatToast); });
  ctx.aksi('cadangkan', function (b) { tombolMuat(b, T('sistem.cadangkan', { catatan: 'manual' })).then(function (x) { toast('Cadangan dibuat: ' + x.nama); Router.segarkanDiam(); }, galatToast); });
  ctx.aksi('daftar-cadangan', function (b) {
    tombolMuat(b, T('sistem.cadangan', {})).then(function (c) {
      var m = Modal.buka({
        judul: 'Pulihkan dari cadangan', lebar: true, kaki: false,
        isi: '<div class="info kuning">' + ikon('alert', 'k') + '<span>Pemulihan membuat salinan cadangan sebagai database aktif. Database sekarang tidak dihapus dan otomatis dicadangkan dulu.</span></div><div class="daftar" style="margin-top:12px">' + (c.cadangan.map(function (x) { return '<div class="baris-item" style="background:var(--surface-2)"><span class="bul">' + ikon('database', 'k') + '</span><span class="t"><b>' + esc(x.nama) + '</b><small>' + esc(tgl(x.dibuat, true)) + '</small></span><button class="tombol kecil sekunder" data-pulih="' + x.id + '">Pulihkan</button></div>'; }).join('') || '<p class="muted">Belum ada cadangan.</p>') + '</div>'
      });
      $$('[data-pulih]', m.el).forEach(function (btn) {
        btn.onclick = function () {
          Modal.buka({
            judul: 'Konfirmasi pemulihan', isi: '<form class="form">' + area('alasan', 'Alasan (dicatat di log audit)', '') + inp('konfirmasi', 'Ketik PULIHKAN', '', { ph: 'PULIHKAN' }) + '</form>', ok: 'Pulihkan',
            simpan: function (f) { return T('sistem.pulihkan', { id: btn.getAttribute('data-pulih'), alasan: f.alasan, konfirmasi: f.konfirmasi }).then(function (x) { m.tutup(); Data.hapusSemua(); toast('Dipulihkan dari ' + x.dari); Router.tampilkan(); }); }
          });
        };
      });
    }, galatToast);
  });
  ctx.aksi('migrasi', function () {
    var lap = function (x) { return '<div class="tabel-wrap"><table class="tabel"><thead><tr><th>Tabel</th><th>Di sumber</th><th>Ditambah</th><th>Dilewati</th></tr></thead><tbody>' + Object.keys(x.tabel).map(function (k) { var t = x.tabel[k]; return typeof t === 'string' ? '<tr><td>' + esc(k) + '</td><td colspan="3" class="muted">' + esc(t) + '</td></tr>' : '<tr><td>' + esc(k) + '</td><td class="mono">' + t.sumber + '</td><td class="mono">' + t.ditambah + '</td><td class="mono">' + t.dilewati + '</td></tr>'; }).join('') + '</tbody></table></div>'; };
    var m = Modal.buka({
      judul: 'Migrasi dari spreadsheet lama', lebar: true,
      isi: '<form class="form">' + inp('sumber', 'ID atau URL spreadsheet PrivatKu lama', '', { ph: 'https://docs.google.com/spreadsheets/d/…', bantu: 'Harus milik akun Google yang sama. Data yang sudah ada di database sekarang tidak ditimpa.' }) + '<div id="hasil-migrasi"></div>' + inp('konfirmasi', 'Ketik IMPOR untuk menjalankan', '', { ph: 'IMPOR' }) + '</form>',
      kaki: '<button class="tombol sekunder" data-tutup>Tutup</button><button class="tombol sekunder" data-pindai>' + ikon('search', 'kk') + 'Pindai (tanpa menulis)</button><button class="tombol" data-ok>Impor sekarang</button>',
      siap: function (mm) { mm.el.querySelector('[data-pindai]').onclick = function () { var bt = this, f = mm.form(); tombolMuat(bt, T('migrasi.pindai', { sumber: f.sumber })).then(function (x) { mm.el.querySelector('#hasil-migrasi').innerHTML = '<div class="info mint">' + ikon('info', 'k') + '<span>Hasil pindai — belum ada yang ditulis.</span></div>' + lap(x); }, function (er) { mm.galat(er); }); }; },
      simpan: function (f) { return T('migrasi.jalankan', { sumber: f.sumber, konfirmasi: f.konfirmasi }).then(function (x) { Data.hapusSemua(); m.el.querySelector('#hasil-migrasi').innerHTML = '<div class="info mint">' + ikon('check-c', 'k') + '<span>Impor selesai.</span></div>' + lap(x); toast('Migrasi selesai.'); return false; }); }
    });
  });
}
