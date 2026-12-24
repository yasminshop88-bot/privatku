/* PrivatKu · Layar masuk (Nomor HP/ID + PIN, atau Masuk dengan Google) & cek keaslian kwitansi (publik) */
aksiBaca('publik.info');
Router.daftar('masuk', {
  publik: true, mandiri: function () { if (Sesi.me) { location.hash = '#/beranda'; return; } Halaman.masuk.gambar(); },
  gambar: function (pesan) {
    var info = {}; try { info = JSON.parse(localStorage.getItem('privatku_info') || '{}'); } catch (e) { }
    var nama = info.NAMA_BIMBEL || 'PrivatKu', st = { panjang: 6, peran: 'murid' };
    var app = $('#app');
    app.innerHTML = '<div class="layar-masuk"><form class="kartu-masuk" id="f-masuk" novalidate autocomplete="off">' +
      '<div class="kop"><span class="logo">' + (info.LOGO_URL ? '<img src="' + esc(info.LOGO_URL) + '" alt="">' : ikon('cap')) + '</span><h1>Selamat datang 👋</h1><p class="muted">Masuk ke <b style="font-weight:500;color:#1E1E1E">' + esc(nama) + '</b> dengan nomor HP atau ID siswa dan PIN</p></div>' +
      (pesan ? '<div class="galat-hal">' + ikon('alert', 'k') + '<span>' + esc(pesan) + '</span></div>' : '') +
      '<div class="medan" data-medan="login"><label for="in-login">Nomor HP / ID Siswa</label><div class="berikon">' + ikon('user', 'k') + '<input id="in-login" name="login" inputmode="text" autocapitalize="characters" placeholder="mis. 0812xxxxxxx atau PK-0001" required autocomplete="username"></div></div>' +
      '<div class="medan" data-medan="pin"><div class="baris antara"><span class="lbl" id="lbl-pin">PIN 6 digit</span><button type="button" class="tautan" id="lihat-pin" style="font-size:12.5px">Lihat</button></div><div class="pin-kotak" id="pin" role="group" aria-labelledby="lbl-pin"></div></div>' +
      '<button class="tombol penuh" id="btn-masuk" type="submit" style="height:50px">Masuk</button>' +
      '<div class="medan masuk-google" id="masuk-google" data-medan="google" hidden><div class="atau"><span>atau</span></div><div class="google-slot"></div></div>' +
      '<p class="muted" style="text-align:center;font-size:13px">Lupa PIN? ' + (info.NO_WA_ADMIN ? '<a href="https://wa.me/' + esc(CC.hp62(info.NO_WA_ADMIN)) + '" target="_blank" rel="noopener">Hubungi admin bimbel</a>' : 'Hubungi admin bimbel') + '</p>' +
      '<div class="peran-pil" role="radiogroup" aria-label="Masuk sebagai">' + [['murid', 'Murid'], ['orang_tua', 'Orang Tua'], ['admin', 'Admin'], ['operator', 'Operator']].map(function (p, i) { return '<button type="button" role="radio" aria-checked="' + !i + '" data-peran="' + p[0] + '" class="' + (i ? '' : 'aktif') + '">' + p[1] + '</button>'; }).join('') + '</div>' +
      (MODE_DEMO ? '<div class="demo-pita"><b>Mode demo</b><span>Data contoh tersimpan di browser ini saja. Coba masuk sebagai:</span><div class="baris rapat">' +
        [['PK-0001', '123456', 'Murid'], ['081855443322', '123456', 'Orang tua'], ['081100000002', '123456', 'Admin'], ['OP-01', '12345678', 'Operator']].map(function (d) { return '<button type="button" data-demo="' + d[0] + '|' + d[1] + '">' + d[2] + '</button>'; }).join('') + '</div></div>' : '') +
      '</form></div>';
    var pinBox = $('#pin'), inLogin = $('#in-login');
    var gambarPin = function () {
      pinBox.style.setProperty('--n', st.panjang); pinBox.innerHTML = '';
      for (var i = 0; i < st.panjang; i++) pinBox.insertAdjacentHTML('beforeend', '<input type="password" inputmode="numeric" pattern="[0-9]*" maxlength="1" aria-label="Digit PIN ' + (i + 1) + '" autocomplete="off">');
      $('#lbl-pin').textContent = 'PIN ' + st.panjang + ' digit';
    };
    var pin = function () { return $$('input', pinBox).map(function (x) { return x.value; }).join(''); };
    var setPeran = function (p) { st.peran = p; $$('.peran-pil button').forEach(function (b) { var on = b.getAttribute('data-peran') === p; b.classList.toggle('aktif', on); b.setAttribute('aria-checked', on); }); var n = p === 'operator' ? 8 : 6; if (n !== st.panjang) { st.panjang = n; gambarPin(); } };
    gambarPin();
    pinBox.addEventListener('input', function (e) {
      var t = e.target, v = t.value.replace(/\D/g, '');
      if (v.length > 1) { isiPin(v); return; }
      t.value = v; if (v && t.nextElementSibling) t.nextElementSibling.focus();
      if (pin().length === st.panjang && inLogin.value.trim()) $('#f-masuk').requestSubmit();
    });
    pinBox.addEventListener('keydown', function (e) { if (e.key === 'Backspace' && !e.target.value && e.target.previousElementSibling) { e.target.previousElementSibling.focus(); e.target.previousElementSibling.value = ''; } });
    pinBox.addEventListener('paste', function (e) { var v = (e.clipboardData.getData('text') || '').replace(/\D/g, ''); if (v) { e.preventDefault(); isiPin(v); } });
    function isiPin(v) { if (v.length === 8 && st.panjang !== 8) setPeran('operator'); var bx = $$('input', pinBox); bx.forEach(function (x, i) { x.value = v.charAt(i) || ''; }); (bx[Math.min(v.length, bx.length - 1)] || bx[0]).focus(); }
    inLogin.addEventListener('input', function () { var v = inLogin.value.trim().toUpperCase(); if (/^OP-/.test(v)) setPeran('operator'); else if (/^OT-/.test(v)) setPeran('orang_tua'); else if (/^AD-/.test(v)) setPeran('admin'); else if (/^PK-/.test(v)) setPeran('murid'); });
    inLogin.addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('input', pinBox).focus(); } });
    $$('.peran-pil button').forEach(function (b) { b.addEventListener('click', function () { setPeran(b.getAttribute('data-peran')); }); });
    $('#lihat-pin').addEventListener('click', function () { var on = pinBox.classList.toggle('lihat'); $$('input', pinBox).forEach(function (x) { x.type = on ? 'text' : 'password'; }); this.textContent = on ? 'Sembunyikan' : 'Lihat'; });
    $$('[data-demo]').forEach(function (b) { b.addEventListener('click', function () { var d = b.getAttribute('data-demo').split('|'); inLogin.value = d[0]; inLogin.dispatchEvent(new Event('input')); setPeran(d[1].length === 8 ? 'operator' : st.peran); isiPin(d[1]); $('#f-masuk').requestSubmit(); }); });
    var selesaiMasuk = function () {
      if (!location.hash || /^#\/?(masuk)?$/.test(location.hash)) location.hash = '#/beranda';
      Shell.terpasang = false; Router.tampilkan(); Aplikasi.setelahMasuk();
    };
    // Masuk dengan Google: ID token dari Google → auth.google (+ boot) dalam 1 panggilan
    var kirimGoogle = function (credential) {
      var f = $('#f-masuk'), box = $('#masuk-google'); if (!f || !box || box.classList.contains('memuat')) return;
      bersihGalat(f); box.classList.add('memuat');
      Sesi.masukGoogle(credential).then(function () { box.classList.remove('memuat'); selesaiMasuk(); }, function (er) {
        box.classList.remove('memuat'); tampilGalat(f, { fields: { google: er.message } });
      });
    };
    Halaman.masuk._kirimGoogle = kirimGoogle;
    pasangGoogle(info.GOOGLE_CLIENT_ID, kirimGoogle);
    $('#f-masuk').addEventListener('submit', function (e) {
      e.preventDefault(); var f = this, btn = $('#btn-masuk'); bersihGalat(f);
      if (!inLogin.value.trim()) return tampilGalat(f, { fields: { login: 'Isi nomor HP atau ID siswa.' } });
      if (pin().length !== st.panjang) return tampilGalat(f, { fields: { pin: 'Isi ' + st.panjang + ' digit PIN.' } });
      if (btn.classList.contains('memuat')) return;
      tombolMuat(btn, Sesi.masuk(inLogin.value.trim(), pin())).then(selesaiMasuk, function (er) {
        tampilGalat(f, er.code === 'AUTH_FAILED' || er.code === 'LOCKED' ? { fields: { pin: er.message } } : er);
        $$('input', pinBox).forEach(function (x) { x.value = ''; }); $('input', pinBox).focus();
      });
    });
    setTimeout(function () { (inLogin.value ? $('input', pinBox) : inLogin).focus(); }, 50);
    API.hangatkan('masuk');
    API.panggil('publik.info', {}, { diam: true }).then(function (i) {
      if (JSON.stringify(i) !== localStorage.getItem('privatku_info')) { try { localStorage.setItem('privatku_info', JSON.stringify(i)); } catch (e) { } }
      pasangGoogle(i.GOOGLE_CLIENT_ID, kirimGoogle);                       // tombol muncul/hilang mengikuti setelan Operator
    }).catch(function () { });
  }
});

/* ---------- tombol Google ----------
   Skrip Google Identity Services hanya dimuat bila Operator sudah mengisi Client ID.
   Mode demo tidak memuat skrip Google: tombolnya membuka pilihan email simulasi. */
var GSI = { janji: null };
function muatGIS() {
  if (window.google && google.accounts && google.accounts.id) return Promise.resolve();
  if (GSI.janji) return GSI.janji;
  GSI.janji = new Promise(function (ok, gagal) {
    var s = document.createElement('script'); s.src = 'https://accounts.google.com/gsi/client'; s.async = true;
    s.onload = function () { window.google && google.accounts && google.accounts.id ? ok() : gagal(new Error('gsi')); };
    s.onerror = function () { GSI.janji = null; s.remove(); gagal(new Error('gsi')); };
    document.head.appendChild(s);
  });
  return GSI.janji;
}
function pasangGoogle(cid, kirim) {
  var box = $('#masuk-google'); if (!box) return;
  cid = String(cid || '');
  if (box.getAttribute('data-cid') === cid) return;
  box.setAttribute('data-cid', cid);
  var slot = $('.google-slot', box);
  if (!cid) { box.hidden = true; slot.innerHTML = ''; return; }
  box.hidden = false;
  if (MODE_DEMO) {
    slot.innerHTML = '<button type="button" class="tombol-google" id="btn-google">' + LOGO_G + '<span>Masuk dengan Google</span></button>';
    $('#btn-google').addEventListener('click', function () { pilihGoogleDemo(kirim); });
    return;
  }
  slot.innerHTML = '<div class="tombol-google tunggu" aria-hidden="true">' + LOGO_G + '<span>Memuat tombol Google…</span></div>';
  muatGIS().then(function () {
    if (box.getAttribute('data-cid') !== cid || !document.body.contains(box)) return;
    google.accounts.id.initialize({ client_id: cid, callback: function (r) { if (r && r.credential) kirim(r.credential); }, ux_mode: 'popup', auto_select: false, cancel_on_tap_outside: true, context: 'signin', itp_support: true });
    slot.innerHTML = '';
    google.accounts.id.renderButton(slot, { type: 'standard', theme: 'outline', size: 'large', shape: 'pill', text: 'signin_with', logo_alignment: 'center', locale: 'id', width: Math.round(Math.min(400, Math.max(220, slot.clientWidth || 320))) });
  }, function () {
    if (box.getAttribute('data-cid') !== cid) return;
    box.removeAttribute('data-cid');                                         // boleh dicoba lagi saat layar digambar ulang
    slot.innerHTML = '<small class="muted" style="display:block;text-align:center">Tombol Google tidak bisa dimuat. Periksa koneksi internet, atau masuk dengan PIN.</small>';
  });
}
var LOGO_G = '<svg class="logo-g" viewBox="0 0 48 48" width="18" height="18" aria-hidden="true"><path fill="#EA4335" d="M24 9.5c3.5 0 6.7 1.2 9.2 3.6l6.9-6.9C35.9 2.4 30.4 0 24 0 14.6 0 6.6 5.4 2.7 13.2l8 6.2C12.6 13.6 17.8 9.5 24 9.5z"/><path fill="#4285F4" d="M46.5 24.5c0-1.6-.1-3.1-.4-4.5H24v9h12.7c-.5 2.9-2.2 5.4-4.7 7.1l7.6 5.9c4.4-4.1 6.9-10.1 6.9-17.5z"/><path fill="#FBBC05" d="M10.7 28.6c-.5-1.4-.8-3-.8-4.6s.3-3.2.8-4.6l-8-6.2C1 16.6 0 20.2 0 24s1 7.4 2.7 10.8l8-6.2z"/><path fill="#34A853" d="M24 48c6.5 0 11.9-2.1 15.9-5.8l-7.6-5.9c-2.1 1.4-4.9 2.3-8.3 2.3-6.2 0-11.4-4.2-13.3-9.9l-8 6.2C6.6 42.6 14.6 48 24 48z"/></svg>';
// Mode demo: tidak ada Google sungguhan. Pengguna memilih email, lalu logika server yang sama memeriksanya.
function pilihGoogleDemo(kirim) {
  var daftar = [['rizky@contoh.id', 'Rizky Pratama · murid'], ['dewi@contoh.id', 'Dewi Lestari · orang tua'], ['rina@contoh.id', 'Kak Rina · admin'], ['budi@contoh.id', 'Budi Santoso · operator'], ['tamu@contoh.id', 'Email yang belum terdaftar']];
  var m = Modal.buka({
    judul: 'Simulasi Masuk dengan Google', kaki: false,
    isi: '<p class="muted" style="margin-bottom:14px">Di aplikasi yang sudah terpasang, jendela akun Google akan terbuka di sini. Pada mode demo, pilih email yang ingin dicoba:</p>' +
      '<div class="daftar" style="gap:8px">' + daftar.map(function (d) { return '<button type="button" class="kartu klik pilih-email" data-email="' + esc(d[0]) + '" style="display:grid;gap:2px;text-align:left;padding:12px 16px"><b style="font-weight:500">' + esc(d[0]) + '</b><small class="muted">' + esc(d[1]) + '</small></button>'; }).join('') + '</div>' +
      '<form class="baris" style="margin-top:12px" id="f-email-demo"><input class="input tumbuh" name="email" type="email" placeholder="atau ketik email lain" autocomplete="off"><button class="tombol kecil" type="submit">Lanjut</button></form>'
  });
  var pilih = function (email) { email = String(email || '').trim(); if (!email) return; m.tutup(); kirim(Demo.tokenGoogle(email)); };
  $$('.pilih-email', m.el).forEach(function (b) { b.addEventListener('click', function () { pilih(b.getAttribute('data-email')); }); });
  $('#f-email-demo', m.el).addEventListener('submit', function (e) { e.preventDefault(); pilih(this.email.value); });
}

/* ---------- cek keaslian kwitansi (pindai QR) — publik, tanpa login ---------- */
Router.daftar('cek', {
  publik: true,
  mandiri: function (r) {
    var kode = r.args[0] || r.q.kode || '';
    $('#app').innerHTML = '<div class="layar-masuk"><div class="kartu-masuk" id="cek-isi"><div class="kop"><span class="logo">' + ikon('qr') + '</span><h1 style="font-size:24px">Cek keaslian kwitansi</h1><p class="muted">Memeriksa kode ' + esc(kode || '-') + '…</p></div></div></div>';
    if (!kode) { $('#cek-isi').innerHTML += '<p class="muted" style="text-align:center">Kode tidak ada. Pindai QR pada kwitansi.</p>'; return; }
    API.panggil('kwitansi.cek', { kode: kode }).then(function (d) {
      $('#cek-isi').innerHTML = d.valid ?
        '<div class="kop"><span class="logo" style="background:var(--success)">' + ikon('check') + '</span><h1 style="font-size:24px">Kwitansi asli ✓</h1><p class="muted">Diterbitkan oleh ' + esc(d.bimbel) + '</p></div>' +
        '<div class="kartu mint" style="display:grid;gap:8px"><div class="baris antara"><span class="muted">Nomor</span><b>' + esc(d.no) + '</b></div><div class="baris antara"><span class="muted">Tanggal</span><b>' + esc(tgl(d.tanggal, true)) + '</b></div><div class="baris antara"><span class="muted">Siswa</span><b>' + esc(d.siswa) + '</b></div><div class="baris antara"><span class="muted">Periode</span><b>' + esc(d.periode.join(', ')) + '</b></div><div class="baris antara"><span class="muted">Total</span><b>' + esc(rp(d.total)) + '</b></div></div><p class="muted" style="font-size:12px;text-align:center">Nama disamarkan untuk menjaga privasi.</p>'
        : '<div class="kop"><span class="logo" style="background:var(--danger)">' + ikon('x') + '</span><h1 style="font-size:24px">Tidak valid</h1><p class="muted">' + esc(d.pesan) + '</p></div>';
      $('#cek-isi').insertAdjacentHTML('beforeend', '<a class="tombol sekunder penuh" href="#/beranda">Buka aplikasi</a>');
    }, function (er) { $('#cek-isi').insertAdjacentHTML('beforeend', '<div class="galat-hal">' + esc(er.message) + '</div>'); });
  }
});
