/* ==========================================================================
   PrivatKu · Inti klien (gas-scale-turbo2 §4)
   API (POST text/plain, tanpa preflight) · Data (SWR 30 dtk, dedupe, epoch tulis,
   batch per tik, prefetch, simpan sesi) · Sesi · Router instan · kit UI
   Halaman TIDAK pernah memanggil fetch langsung: hanya Q() untuk baca, T() untuk tulis.
   ========================================================================== */
var CFG = window.CONFIG || {};
var MODE_DEMO = (function () {
  var u = String(CFG.GAS_API_URL || '');
  try { if (/[?&]demo=0/.test(location.search)) localStorage.removeItem('privatku_mode_demo'); if (/[?&]demo=1/.test(location.search)) localStorage.setItem('privatku_mode_demo', '1'); } catch (e) { }
  var paksa = false; try { paksa = localStorage.getItem('privatku_mode_demo') === '1'; } catch (e) { }
  return paksa || !(/^https:\/\/script\.google\.com\/macros\/s\/[\w-]+\/exec$/.test(u) || /^http:\/\/localhost:\d+\/.*\/exec$/.test(u));
})();

/* ---------- utilitas ---------- */
function $(s, r) { return (r || document).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); }
var esc = CC.esc, rp = CC.rupiah;
function tgl(s, jam) { return CC.tglIndo(s, jam); }
function debounce(fn, ms) { var t; return function () { var a = arguments, s = this; clearTimeout(t); t = setTimeout(function () { fn.apply(s, a); }, ms); }; }
function jeda(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }
function hashData(d) { var s = JSON.stringify(d), h = 5381; for (var i = 0; i < s.length; i++) h = ((h << 5) + h + s.charCodeAt(i)) | 0; return h; }
function inisial(n) { var p = String(n || '?').trim().split(/\s+/); return ((p[0] || '?').charAt(0) + (p.length > 1 ? p[p.length - 1].charAt(0) : '')).toUpperCase(); }
var WARNA_AV = [['#D8CCF0', '#2C1F4A'], ['#CFE8DF', '#1E4D3C'], ['#F9CFE0', '#5A1F3A'], ['#FBE5A8', '#4D3A00']];
function avatar(nama, kls) { var w = WARNA_AV[Math.abs(hashData(nama || '')) % 4]; return '<span class="avatar ' + (kls || '') + '" style="background:' + w[0] + ';color:' + w[1] + '" title="' + esc(nama) + '">' + esc(inisial(nama)) + '</span>'; }
function tumpuk(nama, maks) { maks = maks || 3; var x = (nama || []).slice(0, maks).map(function (n) { return avatar(n); }).join(''); if ((nama || []).length > maks) x += '<span class="avatar plus">+' + (nama.length - maks) + '</span>'; return '<div class="tumpuk">' + x + '</div>'; }
function durasiTeks(detik) { detik = Math.max(0, Math.round(detik)); var m = Math.floor(detik / 60), s = detik % 60; return CC.pad(m) + ':' + CC.pad(s); }
function jamDari(s) { return String(s || '').slice(11, 16); }
function hariIndo(s) { var ms = CC.parse(s); if (isNaN(ms)) return ''; var t = new Date(ms + CC.WIB); return CC.HARI[t.getUTCDay()]; }
function ukuranTeks(b) { b = +b || 0; return b > 1048576 ? (b / 1048576).toFixed(1).replace('.', ',') + ' MB' : Math.max(1, Math.round(b / 1024)) + ' KB'; }
function b64keBlob(b64, mime) { var bin = atob(b64), n = bin.length, a = new Uint8Array(n); for (var i = 0; i < n; i++) a[i] = bin.charCodeAt(i); return new Blob([a], { type: mime }); }
function unduhBlob(blob, nama) { var u = URL.createObjectURL(blob), a = document.createElement('a'); a.href = u; a.download = nama; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(u); }, 4000); }
function qs(o) { var p = []; Object.keys(o || {}).forEach(function (k) { if (o[k] !== '' && o[k] != null) p.push(encodeURIComponent(k) + '=' + encodeURIComponent(o[k])); }); return p.length ? '?' + p.join('&') : ''; }
function staf() { return Sesi.me && (Sesi.me.peran === 'admin' || Sesi.me.peran === 'operator'); }
function peran() { return Sesi.me ? Sesi.me.peran : ''; }

/* ---------- bilah muat ---------- */
var Muat = {
  n: 0, el: null,
  mulai: function () { this.n++; var e = this.el || (this.el = document.getElementById('muat')); if (!e) return; e.className = ''; void e.offsetWidth; e.className = 'jalan'; },
  selesai: function () { this.n = Math.max(0, this.n - 1); if (!this.n && this.el) this.el.className = 'selesai'; }
};

/* ---------- klien API ---------- */
var BACA = {};
function aksiBaca(daftar) { daftar.split(/\s+/).forEach(function (a) { if (a) BACA[a] = 1; }); }
aksiBaca('auth.boot dash.data kelas.struktur kelas.episode dok.list dok.ambil tes.list tes.soal soal.list hasil.detail hasil.foto hasil.list analitik.siswa analitik.kelas jadwal.list tagihan.saya tagihan.admin tagihan.calon potongan.list bayar.antrean bayar.bukti kwitansi.data kwitansi.pdf kwitansi.cek tagihan.rekap akun.list sistem.ringkasan pengaturan.ambil audit.list notif.daftar sistem.cadangan migrasi.pindai notif.kuras');
function ApiError(code, message, fields) { this.code = code || 'SERVER'; this.message = message || 'Terjadi kesalahan.'; this.fields = fields || null; }
ApiError.prototype = Object.create(Error.prototype);

var API = {
  token: '', putus: false, lastMs: 0, versiServer: '',
  panggil: function (action, payload, o) {
    o = o || {};
    var self = this, req = { action: action, token: this.token, payload: payload || {} };
    if (o.sesudah) req.payload._sesudah = o.sesudah;
    if (!o.diam) Muat.mulai();
    return this._kirim(req, o, 0).then(function (res) {
      if (!o.diam) Muat.selesai();
      if (res.tokenBaru && req.token && req.token === self.token) { self.token = res.tokenBaru; Sesi.simpanToken(res.tokenBaru); }
      if (res.ms != null) self.lastMs = res.ms;
      if (res.v) self.versiServer = res.v;
      if (res.nq > 0) kurasNotif();
      if (!res.ok) {
        var er = res.error || {};
        if (er.code === 'AUTH_REQUIRED' && action !== 'auth.login' && action !== 'auth.google') Sesi.berakhir(er.message);
        throw new ApiError(er.code, er.message, er.fields);
      }
      if (!BACA[action] && action !== 'batch') Data.setelahTulis(isiPlaceholder(o.sesudah, res.data), res.sesudah);
      return o.lengkap ? res : res.data;
    }, function (err) {
      if (!o.diam) Muat.selesai();
      throw err instanceof ApiError ? err : new ApiError('JARINGAN', (err && err.message) || 'Koneksi gagal.');
    });
  },
  _kirim: function (req, o, coba) {
    var self = this, ctrl = window.AbortController ? new AbortController() : null;
    var batas = setTimeout(function () { if (ctrl) ctrl.abort(); }, o.batasMs || 45000);
    var bolehUlang = BACA[req.action] || req.action === 'batch';
    return fetch(CFG.GAS_API_URL, {
      method: 'POST', headers: { 'Content-Type': 'text/plain;charset=utf-8' },
      body: JSON.stringify(req), redirect: 'follow', signal: ctrl ? ctrl.signal : undefined
    }).then(function (r) { clearTimeout(batas); if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
      .then(function (t) { try { return JSON.parse(t); } catch (e) { throw new Error('Respons server bukan JSON. Periksa URL /exec dan akses "Siapa saja".'); } })
      .then(function (res) {
        self.putus = false;
        if (!res.ok && res.error && res.error.code === 'SERVER_BUSY' && coba < 2) return jeda(700 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        return res;
      }, function (err) {
        clearTimeout(batas);
        if (bolehUlang && coba < 2) return jeda(600 * (coba + 1)).then(function () { return self._kirim(req, o, coba + 1); });
        self.putus = true;
        throw new ApiError('JARINGAN', err && err.name === 'AbortError' ? 'Server tidak merespons. Coba lagi.' : (navigator.onLine === false ? 'Anda sedang offline.' : 'Tidak dapat terhubung ke server.'));
      });
  },
  hangatkan: function (lingkup) {
    if (MODE_DEMO) return;
    try { var k = 'warm_' + lingkup, t = +sessionStorage.getItem(k) || 0; if (Date.now() - t < 240000) return; sessionStorage.setItem(k, Date.now()); fetch(CFG.GAS_API_URL + '?w=' + lingkup, { mode: 'no-cors' }).catch(function () { }); } catch (e) { }
  }
};
// '$data.id_hasil' di payload _sesudah diganti nilai dari respons tulis (server melakukan hal yang sama)
function isiPlaceholder(daftar, data) {
  if (!daftar) return daftar;
  return daftar.map(function (c) { var p = {}; Object.keys(c[1] || {}).forEach(function (k) { var v = c[1][k]; p[k] = typeof v === 'string' && v.indexOf('$data.') === 0 && data ? data[v.slice(6)] : v; }); return [c[0], p]; });
}
var kurasNotif = debounce(function () { API.panggil('notif.kuras', {}, { diam: true }).catch(function () { }); }, 600);

/* ---------- lapisan data ---------- */
var Data = {
  c: {}, inflight: {}, epoch: 0, dipakai: {}, antre: null, SEGAR: 30000,
  kunci: function (a, p) { return a + '|' + JSON.stringify(p || {}); },
  ambil: function (a, p, o) {
    o = o || {}; var k = this.kunci(a, p), e = this.c[k], segar = o.ttl == null ? this.SEGAR : o.ttl;
    this.dipakai[k] = 1;
    if (e && !o.paksa && !e.tulis) {
      if (e.basi || Date.now() - e.t > segar) this._jaringan(a, p, k, true);
      return Promise.resolve(e.d);
    }
    return this._jaringan(a, p, k, false, o.diam);
  },
  ada: function (a, p) { var e = this.c[this.kunci(a, p)]; return e && !e.tulis ? e.d : undefined; },
  _jaringan: function (a, p, k, latar, diam) {
    var self = this, ep = this.epoch;
    if (this.inflight[k]) return this.inflight[k];
    var pr = this._antre(a, p, latar || diam).then(function (d) {
      delete self.inflight[k];
      if (ep !== self.epoch && latar) return d;
      var lama = self.c[k], h = hashData(d);
      self.c[k] = { d: d, t: Date.now(), h: h };
      self.simpanSesi();
      if (latar && lama && lama.h !== h && self.dipakai[k]) Router.segarkanDiam();
      return d;
    }, function (er) { delete self.inflight[k]; if (latar) return null; throw er; });
    this.inflight[k] = pr; return pr;
  },
  _antre: function (a, p, diam) {
    var self = this;
    return new Promise(function (ok, gagal) {
      if (!self.antre) { self.antre = []; setTimeout(function () { self._kirimAntre(); }, 0); }
      self.antre.push({ a: a, p: p, ok: ok, gagal: gagal, diam: diam });
    });
  },
  _kirimAntre: function () {
    var q = this.antre; this.antre = null;
    while (q && q.length) {
      var paket = q.splice(0, 10);
      if (paket.length === 1) { var j = paket[0]; API.panggil(j.a, j.p, { diam: j.diam }).then(j.ok, j.gagal); continue; }
      (function (paket) {
        API.panggil('batch', { calls: paket.map(function (j) { return { action: j.a, payload: j.p }; }) }, { diam: paket.every(function (j) { return j.diam; }) })
          .then(function (hasil) {
            paket.forEach(function (j, i) {
              var r = hasil[i] || {};
              if (r.tokenBaru) { API.token = r.tokenBaru; Sesi.simpanToken(r.tokenBaru); }
              if (r.ok) j.ok(r.data);
              else { if (r.error && r.error.code === 'AUTH_REQUIRED') Sesi.berakhir(r.error.message); j.gagal(new ApiError((r.error || {}).code, (r.error || {}).message, (r.error || {}).fields)); }
            });
          }, function (er) { paket.forEach(function (j) { j.gagal(er); }); });
      })(paket);
    }
  },
  setelahTulis: function (minta, hasil) {
    this.epoch++; var c = this.c, self = this;
    Object.keys(c).forEach(function (k) { c[k].basi = true; c[k].tulis = true; });
    (hasil || []).forEach(function (r, i) { var q = minta && minta[i]; if (r && r.ok && q) self.c[self.kunci(q[0], q[1])] = { d: r.data, t: Date.now(), h: hashData(r.data) }; });
    this.simpanSesi();
  },
  hapusSemua: function () { this.c = {}; this.inflight = {}; this.epoch++; try { sessionStorage.removeItem('swr_' + Sesi.uid()); } catch (e) { } },
  prefetch: function (daftar, segera) {
    var self = this, f = function () { (daftar || []).forEach(function (x) { var k = self.kunci(x[0], x[1] || {}); if ((!self.c[k] || self.c[k].tulis) && !self.inflight[k]) self._jaringan(x[0], x[1] || {}, k, true); }); };
    if (segera) f(); else if (window.requestIdleCallback) requestIdleCallback(f, { timeout: 2500 }); else setTimeout(f, 900);
  },
  simpanSesi: debounce(function () { Data.simpanSesiSekarang(); }, 1200),
  simpanSesiSekarang: function () { try { var o = {}; Object.keys(Data.c).filter(function (k) { return !/^(dok\.ambil|bayar\.bukti|hasil\.foto|kwitansi\.pdf)\|/.test(k); }).sort(function (a, b) { return Data.c[b].t - Data.c[a].t; }).slice(0, 30).forEach(function (k) { o[k] = Data.c[k]; }); if (Sesi.me) sessionStorage.setItem('swr_' + Sesi.uid(), JSON.stringify(o)); } catch (e) { } },
  pulihkanSesi: function () { try { var o = JSON.parse(sessionStorage.getItem('swr_' + Sesi.uid()) || '{}'); Object.keys(o).forEach(function (k) { o[k].basi = true; Data.c[k] = o[k]; }); } catch (e) { } }
};
function Q(a, p, o) { return Data.ambil(a, p || {}, o); }
function T(a, p, o) { return API.panggil(a, p || {}, o); }
// Tulis lalu gambar ulang halaman aktif dari data baru (1 panggilan: _sesudah)
function simpan(a, p, o) {
  o = o || {};
  var def = Halaman[Router.kini.id], sesudah = o.sesudah || (def && def.muat ? def.muat(Router.kini.q, Router.kini.args) : []);
  return T(a, p, { sesudah: sesudah, diam: o.diam }).then(function (d) { if (!o.tanpaSegar) Router.segarkanDiam(true); return d; });
}

/* ---------- sesi ---------- */
var Sesi = {
  me: null, boot: null, anak: '',
  uid: function () { return Sesi.me ? Sesi.me.id : 'anon'; },
  simpanToken: function (t) { try { localStorage.setItem('privatku_token', t); } catch (e) { } },
  simpan: function (token, me) { API.token = token; this.me = me; try { localStorage.setItem('privatku_token', token); localStorage.setItem('privatku_me', JSON.stringify(me)); } catch (e) { } },
  muatLokal: function () {
    try { var t = localStorage.getItem('privatku_token'), m = JSON.parse(localStorage.getItem('privatku_me') || 'null'); if (t && m) { API.token = t; this.me = m; this.anak = sessionStorage.getItem('anak_' + m.id) || localStorage.getItem('anak_' + m.id) || ''; return true; } } catch (e) { }
    return false;
  },
  bootTersimpan: function () { try { return JSON.parse(sessionStorage.getItem('boot_' + this.uid()) || 'null'); } catch (e) { return null; } },
  terapkanBoot: function (b) {
    this.boot = b; if (b.me) { this.me = b.me; try { localStorage.setItem('privatku_me', JSON.stringify(b.me)); } catch (e) { } }
    if (this.anak && b.anak && !b.anak.some(function (a) { return a.id === Sesi.anak; })) this.anak = '';
    try { sessionStorage.setItem('boot_' + this.uid(), JSON.stringify(b)); } catch (e) { }
  },
  pilihAnak: function (id) { this.anak = id; try { localStorage.setItem('anak_' + this.uid(), id); sessionStorage.setItem('anak_' + this.uid(), id); } catch (e) { } },
  masuk: function (login, pin) { return this._masuk('auth.login', { login: login, pin: pin }); },
  masukGoogle: function (credential) { return this._masuk('auth.google', { credential: credential }); },
  // login → boot → data halaman tujuan dalam 1 panggilan (_sesudah)
  _masuk: function (aksi, payload) {
    var tujuan = Router.urai().id, def = Halaman[tujuan];
    if (!def || def.publik || tujuan === 'masuk') { tujuan = 'beranda'; def = Halaman.beranda; }
    Data.hapusSemua();
    var muatTujuan = def && def.muat && !def.publik ? def.muat({}, []) : [];
    return T(aksi, payload, { lengkap: true, sesudah: [['auth.boot', {}]].concat(muatTujuan).slice(0, 6) }).then(function (res) {
      Sesi.simpan(res.data.token, res.data.me);
      Sesi.anak = '';
      var boot = res.sesudah && res.sesudah[0];
      if (boot && boot.ok) { Sesi.terapkanBoot(boot.data); return boot.data; }
      return T('auth.boot', {}).then(function (b) { Sesi.terapkanBoot(b); return b; });
    });
  },
  keluar: function () {
    Data.hapusSemua();
    try { sessionStorage.removeItem('boot_' + this.uid()); localStorage.removeItem('privatku_token'); localStorage.removeItem('privatku_me'); } catch (e) { }
    API.token = ''; this.me = null; this.boot = null; Object.keys(HST).forEach(function (k) { delete HST[k]; });
    location.hash = '#/masuk'; Aplikasi.layarMasuk();
  },
  berakhir: function (pesan) {
    if (!this.me) return;
    this.keluar(); toast(pesan || 'Sesi berakhir. Silakan masuk lagi.', 'galat');
  }
};
// id_siswa untuk payload: orang tua → anak terpilih ('' = anak pertama); murid → tidak dikirim
function pSiswa(tambahan) { var o = Object.assign({}, tambahan || {}); if (peran() === 'orang_tua' && Sesi.anak) o.id_siswa = Sesi.anak; return o; }

/* ---------- router ---------- */
var Halaman = {}, HST = {};
var Router = {
  seq: 0, kini: { id: '', args: [], q: {} },
  daftar: function (id, def) { def.id = id; Halaman[id] = def; },
  urai: function (h) {
    h = (h == null ? location.hash : h).replace(/^#\/?/, '');
    var bag = h.split('?'), seg = bag[0].split('/').filter(Boolean).map(decodeURIComponent), q = {};
    (bag[1] || '').split('&').forEach(function (x) { if (!x) return; var kv = x.split('='); q[decodeURIComponent(kv[0])] = decodeURIComponent(kv[1] || ''); });
    return { id: seg[0] || 'beranda', args: seg.slice(1), q: q };
  },
  pergi: function (h) { if (location.hash === h) this.tampilkan(); else location.hash = h; },
  tampilkan: function (opsi) {
    opsi = opsi || {};
    var r = this.urai(), def = Halaman[r.id], self = this, s = ++this.seq;
    if (!def) { r = { id: 'beranda', args: [], q: {} }; def = Halaman.beranda; }
    if (def.mandiri) { this.kini = r; def.mandiri(r); return; }
    if (!def.publik && !Sesi.me) { Aplikasi.layarMasuk(); return; }
    if (def.peran && def.peran.indexOf(peran()) < 0) { toast('Halaman ini tidak tersedia untuk akun Anda.', 'galat'); location.hash = '#/beranda'; return; }
    if (!def.publik) Shell.pastikan();
    var ganti = r.id !== this.kini.id || JSON.stringify(r.args) !== JSON.stringify(this.kini.args);
    this.kini = r;
    var isi = $('#isi'); if (!isi) return;
    if (!opsi.diam) { Shell.aktifkan(def.grup || r.id); Shell.judul(typeof def.judul === 'function' ? def.judul(r) : def.judul, def.sub || ''); Cari.tutup(); }
    var el = document.createElement('div'); el.className = 'isi-hal';
    if (opsi.diam) el.style.animation = 'none';
    var selesai = false, ctx = this._ctx(r, el, s);
    var kerangka = setTimeout(function () { if (!selesai && s === self.seq && !opsi.diam) { isi.classList.remove('memuat-ulang'); isi.innerHTML = Kerangka[def.kerangka || 'umum'](); } }, 90);
    Promise.resolve().then(function () { return def.render(ctx); }).then(function () {
      selesai = true; clearTimeout(kerangka);
      if (s !== self.seq) return;
      var y = window.scrollY;
      isi.classList.remove('memuat-ulang'); isi.replaceChildren(el);
      if (opsi.diam) window.scrollTo(0, y); else if (ganti) window.scrollTo(0, 0);
      ctx._nanti.forEach(function (fn) { try { fn(); } catch (e) { console.error(e); } });
    }).catch(function (er) {
      selesai = true; clearTimeout(kerangka);
      if (s !== self.seq) return;
      if (er && er.code === 'AUTH_REQUIRED') return;
      isi.classList.remove('memuat-ulang');
      isi.innerHTML = '<div class="isi-hal"><div class="galat-hal">' + ikon('alert') + '<div class="tumbuh"><b>Gagal memuat</b><br><span>' + esc(er.message || er) + '</span></div><button class="tombol kecil" onclick="Router.tampilkan()">Coba lagi</button></div></div>';
      console.error(er);
    });
  },
  _ctx: function (r, el, s) {
    var self = this, nanti = [];
    var ctx = {
      id: r.id, args: r.args, q: r.q, el: el, _nanti: nanti, st: HST[r.id] = HST[r.id] || {},
      basi: function () { return s !== self.seq; },
      nanti: function (fn) { nanti.push(fn); },
      on: function (ev, sel, fn) { el.addEventListener(ev, function (e) { var t = e.target.closest(sel); if (t && el.contains(t)) fn(e, t); }); },
      aksi: function (nama, fn) { el.addEventListener('click', function (e) { var t = e.target.closest('[data-aksi="' + nama + '"]'); if (t && el.contains(t)) { e.preventDefault(); fn(t, e); } }); },
      judul: function (t, sub) { if (!opsiDiam()) Shell.judul(t, sub); }
    };
    function opsiDiam() { return false; }
    return ctx;
  },
  segarkanDiam: debounce(function () { Router.tampilkan({ diam: true }); }, 120),
  muatUlang: function () { var isi = $('#isi'); if (isi) isi.classList.add('memuat-ulang'); this.tampilkan({ diam: true }); }
};
window.addEventListener('hashchange', function () { Router.tampilkan(); });
window.addEventListener('pagehide', function () { Data.simpanSesiSekarang(); });
// muat data semua halaman dalam satu tik → otomatis 1 batch
function muatSemua(daftar) { return Promise.all(daftar.map(function (x) { return Q(x[0], x[1] || {}, x[2]); })); }

/* ---------- kerangka (skeleton) ---------- */
var Kerangka = {
  umum: function () { return '<div class="isi-hal"><div class="kerangka" style="height:44px;width:45%"></div><div class="grid-2"><div class="kerangka" style="height:160px"></div><div class="kerangka" style="height:160px"></div></div><div class="kerangka" style="height:220px"></div></div>'; },
  daftar: function () { return '<div class="isi-hal"><div class="kerangka" style="height:40px;width:60%"></div>' + [1, 2, 3, 4].map(function () { return '<div class="kerangka" style="height:76px"></div>'; }).join('') + '</div>'; },
  beranda: function () { return '<div class="isi-hal"><div class="dua-kolom"><div class="kol"><div class="grid-2"><div class="kerangka" style="height:168px"></div><div class="kerangka" style="height:168px"></div></div><div class="grid-3 tetap-3"><div class="kerangka" style="height:120px"></div><div class="kerangka" style="height:120px"></div><div class="kerangka" style="height:120px"></div></div><div class="kerangka" style="height:170px"></div></div><div class="kol"><div class="kerangka" style="height:320px"></div><div class="kerangka" style="height:64px"></div></div></div></div>'; }
};

/* ---------- kerangka aplikasi (sidebar, kepala, cari, menu) ---------- */
var MENU_DASAR = [{ id: 'beranda', label: 'Beranda', ikon: 'home' }, { id: 'kelas', label: 'Kelas', ikon: 'book' }, { id: 'jadwal', label: 'Jadwal', ikon: 'calendar' }, { id: 'tagihan', label: 'Tagihan', ikon: 'receipt' }, { id: 'pengaturan', label: 'Pengaturan', ikon: 'settings' }];
var Shell = {
  terpasang: false,
  pastikan: function () {
    if (this.terpasang && $('.shell')) return;
    var app = $('#app'), b = Sesi.boot || {}, set = b.set || {}, nama = set.NAMA_BIMBEL || 'PrivatKu';
    var logo = set.LOGO_URL ? '<img src="' + esc(set.LOGO_URL) + '" alt="">' : esc(nama.charAt(0).toUpperCase());
    app.innerHTML =
      '<div class="shell"><aside class="sidebar" aria-label="Navigasi utama"><a class="logo" href="#/beranda" title="' + esc(nama) + '">' + logo + '</a><nav class="nav" id="nav"></nav>' +
      '<a class="bantuan" href="#/pengaturan?tab=bantuan"><span class="bul">' + ikon('help', 'k') + '</span>Bantuan</a></aside>' +
      '<main class="utama"><header class="kepala"><div class="judul"><h1 id="judul"></h1><div class="sub" id="subjudul" hidden></div></div>' +
      '<div class="cari" id="cari">' + ikon('search', 'k') + '<input type="search" id="cari-in" placeholder="Cari materi, dokumen, tes…" autocomplete="off" aria-label="Cari"><div class="hasil-cari" id="cari-hasil" hidden></div></div>' +
      '<div style="position:relative"><button class="avatar" id="btn-avatar" aria-haspopup="menu" aria-label="Menu akun"></button><div class="menu-pop" id="menu-akun" hidden role="menu"></div></div></header>' +
      '<div class="isi" id="isi" aria-live="polite"></div></main></div><nav class="nav-bawah" id="nav-bawah" aria-label="Navigasi"></nav>';
    this.terpasang = true;
    this.gambarMenu();
    Cari.pasang();
    $('#btn-avatar').addEventListener('click', function (e) { e.stopPropagation(); var m = $('#menu-akun'); m.hidden = !m.hidden; });
    document.addEventListener('click', function (e) { var m = $('#menu-akun'); if (m && !m.hidden && !e.target.closest('#menu-akun')) m.hidden = true; });
  },
  gambarMenu: function () {
    var b = Sesi.boot || {}, menu = b.menu || MENU_DASAR, badge = b.badge || {}, me = Sesi.me || {};
    var hitung = { tagihan: badge.tagihan, jadwal: badge.reschedule, kelas: badge.nilai };
    var item = function (m, bawah) {
      var n = hitung[m.id] ? '<span class="titik">' + (hitung[m.id] > 9 ? '9+' : hitung[m.id]) + '</span>' : '';
      return bawah ? '<a href="#/' + m.id + '" data-grup="' + m.id + '" aria-label="' + esc(m.label) + '">' + ikon(m.ikon) + n + '</a>'
        : '<a href="#/' + m.id + '" data-grup="' + m.id + '"><span class="bul">' + ikon(m.ikon) + '</span>' + esc(m.label) + n + '</a>';
    };
    var nav = $('#nav'), navB = $('#nav-bawah'); if (!nav) return;
    nav.innerHTML = menu.map(function (m) { return item(m); }).join('');
    navB.innerHTML = menu.map(function (m) { return item(m, true); }).join('');
    var set = b.set || {}, lg = $('.sidebar .logo');
    if (lg) { lg.title = set.NAMA_BIMBEL || 'PrivatKu'; lg.innerHTML = set.LOGO_URL ? '<img src="' + esc(set.LOGO_URL) + '" alt="">' : esc((set.NAMA_BIMBEL || 'P').charAt(0).toUpperCase()); }
    var av = $('#btn-avatar'), w = WARNA_AV[Math.abs(hashData(me.nama || '')) % 4];
    av.textContent = inisial(me.nama); av.style.background = w[0]; av.style.color = w[1];
    $('#menu-akun').innerHTML = '<div class="kepala-menu"><b>' + esc(me.nama) + '</b><div class="muted" style="font-size:12.5px">' + esc(CC.LABEL_PERAN[me.peran] || '') + ' · ' + esc(me.id_login || '') + '</div></div>' +
      '<a href="#/pengaturan" role="menuitem">' + ikon('user', 'k') + 'Profil & PIN</a>' +
      (me.peran === 'operator' ? '<a href="#/operator" role="menuitem">' + ikon('shield', 'k') + 'Panel Operator</a>' : '') +
      (staf() ? '<a href="#/akun" role="menuitem">' + ikon('users', 'k') + 'Kelola akun</a>' : '') +
      '<button role="menuitem" onclick="Sesi.keluar()">' + ikon('logout', 'k') + 'Keluar</button>';
    this.aktifkan(this._grup);
  },
  _grup: '',
  aktifkan: function (grup) { this._grup = grup; $$('[data-grup]').forEach(function (a) { var on = a.getAttribute('data-grup') === grup; a.classList.toggle('aktif', on); if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current'); }); },
  judul: function (t, sub) { var j = $('#judul'), s = $('#subjudul'); if (j) j.textContent = t || ''; if (s) { s.textContent = sub || ''; s.hidden = !sub; } document.title = (t ? t.replace(/\s*👋/, '') + ' · ' : '') + ((Sesi.boot && Sesi.boot.set && Sesi.boot.set.NAMA_BIMBEL) || 'PrivatKu'); }
};

/* ---------- pencarian global (dari cache, instan) ---------- */
var Cari = {
  idx: 0,
  pasang: function () {
    var inp = $('#cari-in'), box = $('#cari-hasil'), self = this;
    inp.addEventListener('focus', function () { Data.prefetch(self.sumber(), true); });
    inp.addEventListener('input', debounce(function () { self.tampil(inp.value); }, 80));
    inp.addEventListener('keydown', function (e) {
      var a = $$('a', box); if (!a.length) return;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); self.idx = (self.idx + (e.key === 'ArrowDown' ? 1 : -1) + a.length) % a.length; a.forEach(function (x, i) { x.classList.toggle('fokus', i === self.idx); }); }
      if (e.key === 'Enter') { e.preventDefault(); a[self.idx].click(); }
      if (e.key === 'Escape') self.tutup();
    });
    document.addEventListener('click', function (e) { if (!e.target.closest('#cari')) self.tutup(); });
  },
  sumber: function () { var s = [['kelas.struktur', pSiswa()], ['dok.list', {}], ['tes.list', pSiswa()]]; if (staf()) s.push(['akun.list', {}]); return s; },
  tutup: function () { var b = $('#cari-hasil'); if (b) b.hidden = true; },
  tampil: function (q) {
    var box = $('#cari-hasil'); q = String(q || '').toLowerCase().trim(); this.idx = 0;
    if (q.length < 2) { box.hidden = true; return; }
    var hasil = [], cocok = function (t) { return String(t || '').toLowerCase().indexOf(q) >= 0; };
    var st = Data.ada('kelas.struktur', pSiswa());
    if (st) st.mapel.forEach(function (m) { m.bab.forEach(function (b) { b.episode.forEach(function (e) { if (cocok(e.judul) || cocok(b.bab)) hasil.push({ h: peran() === 'orang_tua' ? '#/kelas' : '#/episode/' + e.id, i: 'play', t: e.judul, s: m.nama + ' · ' + b.bab }); }); }); });
    var dk = Data.ada('dok.list', {}); if (dk) dk.dokumen.forEach(function (d) { if (cocok(d.nama_berkas) || cocok(d.tag)) hasil.push({ h: '#/dokumen?buka=' + d.id, i: 'file', t: d.nama_berkas, s: d.tag + (d.episode ? ' · ' + d.episode : '') }); });
    var ts = Data.ada('tes.list', pSiswa()); if (ts) ts.tes.forEach(function (t) { if (cocok(t.judul)) hasil.push({ h: '#/tes', i: 'check-c', t: t.judul, s: (t.mode === 'ujian' ? 'Ujian' : 'Latihan') + ' · ' + t.jumlah_soal + ' soal' }); });
    var ak = staf() && Data.ada('akun.list', {}); if (ak) ak.akun.forEach(function (a) { if (cocok(a.nama) || cocok(a.id_login) || cocok(a.no_hp)) hasil.push({ h: a.siswa ? '#/progres?siswa=' + a.siswa.id : '#/akun?cari=' + encodeURIComponent(a.nama), i: 'user', t: a.nama, s: (CC.LABEL_PERAN[a.peran] || '') + ' · ' + (a.id_login || '') }); });
    [['Tagihan', '#/tagihan', 'receipt'], ['Jadwal', '#/jadwal', 'calendar'], ['Dokumen', '#/dokumen', 'file'], ['Progres belajar', '#/progres', 'chart'], ['Pengaturan', '#/pengaturan', 'settings']].forEach(function (m) { if (cocok(m[0])) hasil.push({ h: m[1], i: m[2], t: m[0], s: 'Menu' }); });
    box.innerHTML = hasil.length ? hasil.slice(0, 12).map(function (x, i) { return '<a href="' + x.h + '" class="' + (i ? '' : 'fokus') + '">' + ikon(x.i, 'k') + '<span><b style="font-weight:500">' + esc(x.t) + '</b><small>' + esc(x.s) + '</small></span></a>'; }).join('') : '<div class="muted" style="padding:14px">Tidak ada hasil untuk “' + esc(q) + '”.</div>';
    box.hidden = false;
    $$('a', box).forEach(function (a) { a.addEventListener('click', function () { Cari.tutup(); $('#cari-in').value = ''; }); });
  }
};

/* ---------- kit UI ---------- */
function toast(pesan, jenis, aksi) {
  var w = $('#toast'); if (!w) return;
  var t = document.createElement('div'); t.className = 'toast ' + (jenis || 'ok'); t.setAttribute('role', jenis === 'galat' ? 'alert' : 'status');
  t.innerHTML = ikon(jenis === 'galat' ? 'alert' : 'check-c', 'k') + '<span>' + esc(pesan) + '</span>';
  if (aksi) { var b = document.createElement('button'); b.className = 'tautan'; b.textContent = aksi.label; b.onclick = function () { aksi.fn(); t.remove(); }; t.appendChild(b); }
  w.appendChild(t); setTimeout(function () { t.style.opacity = '0'; t.style.transition = 'opacity .3s'; setTimeout(function () { t.remove(); }, 320); }, jenis === 'galat' ? 5200 : 3000);
}
function galatToast(er) { toast(er && er.message ? er.message : 'Terjadi kesalahan.', 'galat'); }

var Modal = {
  buka: function (o) {
    var latar = document.createElement('div'); latar.className = 'modal-latar';
    latar.innerHTML = '<div class="modal ' + (o.lebar ? 'lebar' : '') + '" role="dialog" aria-modal="true" aria-labelledby="mj"><div class="modal-h"><h3 id="mj">' + esc(o.judul) + '</h3><button class="tutup" data-tutup aria-label="Tutup">' + ikon('x', 'k') + '</button></div>' +
      '<div class="modal-b">' + (o.isi || '') + '</div>' + (o.kaki === false ? '' : '<div class="modal-k">' + (o.kaki || '<button class="tombol sekunder" data-tutup>Batal</button><button class="tombol" data-ok>' + esc(o.ok || 'Simpan') + '</button>') + '</div>') + '</div>';
    var prevFocus = document.activeElement, m = latar.querySelector('.modal');
    var tutup = function () { latar.remove(); document.removeEventListener('keydown', esc_); if (prevFocus && prevFocus.focus) prevFocus.focus(); if (o.saatTutup) o.saatTutup(); };
    var esc_ = function (e) { if (e.key === 'Escape') tutup(); };
    latar.addEventListener('click', function (e) { if (e.target === latar || e.target.closest('[data-tutup]')) tutup(); });
    document.addEventListener('keydown', esc_);
    document.body.appendChild(latar);
    var api = { el: m, tutup: tutup, form: function () { return ambilForm(m); }, galat: function (er) { tampilGalat(m, er); } };
    var ok = m.querySelector('[data-ok]');
    if (ok && o.simpan) ok.addEventListener('click', function () {
      bersihGalat(m); ok.classList.add('memuat');
      Promise.resolve().then(function () { return o.simpan(api.form(), api); }).then(function (r) { ok.classList.remove('memuat'); if (r !== false) tutup(); }, function (er) { ok.classList.remove('memuat'); tampilGalat(m, er); });
    });
    $$('form', m).forEach(function (f) { f.addEventListener('submit', function (e) { e.preventDefault(); if (ok) ok.click(); }); });
    if (o.siap) o.siap(api);
    setTimeout(function () { var f = m.querySelector('input:not([type=hidden]):not([readonly]),select,textarea'); if (f && window.innerWidth > 767) f.focus(); else m.querySelector('.tutup').focus(); }, 30);
    return api;
  }
};
function konfirmasi(o) {
  return new Promise(function (ok) {
    var selesai = false;
    Modal.buka({
      judul: o.judul || 'Yakin?', isi: '<p class="muted" style="margin-bottom:' + (o.alasan ? '14px' : '0') + '">' + (o.pesan || '') + '</p>' + (o.alasan ? '<div class="form"><div class="medan" data-medan="alasan"><label>' + esc(o.alasanLabel || 'Alasan') + '</label><textarea name="alasan" required placeholder="' + esc(o.alasanContoh || '') + '"></textarea></div></div>' : ''),
      ok: o.ok || 'Ya, lanjutkan', kaki: '<button class="tombol sekunder" data-tutup>Batal</button><button class="tombol ' + (o.bahaya ? 'bahaya' : '') + '" data-ok>' + esc(o.ok || 'Ya, lanjutkan') + '</button>',
      simpan: function (f) { if (o.alasan && String(f.alasan || '').trim().length < 3) throw new ApiError('VALIDATION', 'Tulis alasan singkat.', { alasan: 'Wajib diisi' }); selesai = true; ok(o.alasan ? f.alasan : true); },
      saatTutup: function () { if (!selesai) ok(false); }
    });
  });
}
function ambilForm(root) {
  var o = {};
  $$('[name]', root).forEach(function (el) {
    var n = el.name; if (!n) return;
    if (el.type === 'checkbox') { if (el.hasAttribute('data-banyak')) { o[n] = o[n] || []; if (el.checked) o[n].push(el.value); } else o[n] = el.checked ? (el.value === 'on' ? true : el.value) : (el.getAttribute('data-off') || false); }
    else if (el.type === 'radio') { if (el.checked) o[n] = el.value; }
    else if (el.type !== 'file') o[n] = el.value.trim();
  });
  return o;
}
function bersihGalat(root) { $$('.medan.salah', root).forEach(function (m) { m.classList.remove('salah'); var g = m.querySelector('.galat'); if (g) g.remove(); }); var u = root.querySelector('.galat-umum'); if (u) u.remove(); }
function tampilGalat(root, er) {
  bersihGalat(root);
  var dipasang = false;
  if (er && er.fields) Object.keys(er.fields).forEach(function (k) {
    var m = root.querySelector('[data-medan="' + k + '"]') || (root.querySelector('[name="' + k + '"]') || {}).closest && root.querySelector('[name="' + k + '"]').closest('.medan');
    if (m) { m.classList.add('salah'); var g = document.createElement('div'); g.className = 'galat'; g.textContent = er.fields[k]; m.appendChild(g); dipasang = true; var f = m.querySelector('input,select,textarea'); if (f) f.focus(); }
  });
  if (!dipasang) { var b = root.querySelector('.modal-b') || root; var d = document.createElement('div'); d.className = 'galat-hal galat-umum'; d.style.marginTop = '12px'; d.innerHTML = ikon('alert', 'k') + '<span>' + esc(er && er.message ? er.message : String(er)) + '</span>'; b.appendChild(d); d.scrollIntoView({ block: 'nearest' }); }
}
function medan(nama, label, isi, opsi) {
  opsi = opsi || {};
  return '<div class="medan" data-medan="' + nama + '"' + (opsi.gaya ? ' style="' + opsi.gaya + '"' : '') + '><label for="f-' + nama + '">' + esc(label) + '</label>' + isi + (opsi.bantu ? '<small>' + opsi.bantu + '</small>' : '') + '</div>';
}
function inp(nama, label, nilai, opsi) {
  opsi = opsi || {};
  return medan(nama, label, '<input id="f-' + nama + '" name="' + nama + '" type="' + (opsi.type || 'text') + '" value="' + esc(nilai == null ? '' : nilai) + '"' + (opsi.ph ? ' placeholder="' + esc(opsi.ph) + '"' : '') + (opsi.attr || '') + '>', opsi);
}
function pilih(nama, label, nilai, daftar, opsi) {
  return medan(nama, label, '<select id="f-' + nama + '" name="' + nama + '">' + daftar.map(function (x) { var v = Array.isArray(x) ? x[0] : x, t = Array.isArray(x) ? x[1] : x; return '<option value="' + esc(v) + '"' + (String(v) === String(nilai == null ? '' : nilai) ? ' selected' : '') + '>' + esc(t) + '</option>'; }).join('') + '</select>', opsi);
}
function area(nama, label, nilai, opsi) { opsi = opsi || {}; return medan(nama, label, '<textarea id="f-' + nama + '" name="' + nama + '"' + (opsi.ph ? ' placeholder="' + esc(opsi.ph) + '"' : '') + (opsi.attr || '') + '>' + esc(nilai || '') + '</textarea>', opsi); }
function statusBadge(st) {
  var k = { 'Lunas': 'lunas', 'Menunggu Verifikasi': 'tunggu', 'Terlambat': 'telat', 'Belum Bayar': '', 'Batal': 'batal', 'Gratis': 'lunas', menunggu: 'tunggu', disetujui: 'lunas', ditolak: 'telat', terjadwal: '', selesai: 'lunas', batal: 'batal', diajukan: 'tunggu', dinilai: 'lunas', menunggu_nilai: 'tunggu', aktif: 'lunas', nonaktif: 'batal', terkirim: 'lunas', antri: 'tunggu', kirim: 'tunggu', gagal: 'telat' }[st];
  var label = { menunggu: 'Menunggu', disetujui: 'Disetujui', ditolak: 'Ditolak', terjadwal: 'Terjadwal', selesai: 'Selesai', batal: 'Batal', diajukan: 'Reschedule diajukan', dinilai: 'Dinilai', menunggu_nilai: 'Perlu dinilai', aktif: 'Aktif', nonaktif: 'Nonaktif', terkirim: 'Terkirim', antri: 'Antre', kirim: 'Dikirim', gagal: 'Gagal' }[st] || st;
  return '<span class="status ' + (k || '') + '">' + esc(label) + '</span>';
}
function bintang(n, maks) { var s = ''; for (var i = 1; i <= (maks || 5); i++) s += ikon('star', i <= n ? 'penuh' : ''); return '<span class="bintang-baris" aria-label="' + n + ' dari 5 bintang">' + s + '</span>'; }
function kosong(judul, teks, ikn, aksi) { return '<div class="kosong"><span class="bul">' + ikon(ikn || 'info') + '</span><b>' + esc(judul) + '</b>' + (teks ? '<span>' + teks + '</span>' : '') + (aksi || '') + '</div>'; }
function tabPil(daftar, aktif) { return '<div class="tab-pil" role="tablist">' + daftar.map(function (t) { return '<a href="' + t[0] + '" role="tab" class="' + (t[2] === aktif ? 'aktif' : '') + '" aria-selected="' + (t[2] === aktif) + '">' + esc(t[1]) + (t[3] ? '<span class="n">' + t[3] + '</span>' : '') + '</a>'; }).join('') + '</div>'; }
function tombolMuat(btn, janji) { btn.classList.add('memuat'); return Promise.resolve(janji).then(function (r) { btn.classList.remove('memuat'); return r; }, function (e) { btn.classList.remove('memuat'); throw e; }); }
function pratinjauGambar(src) {
  var d = document.createElement('div'); d.className = 'pratinjau-gbr'; d.innerHTML = '<button class="tutup" aria-label="Tutup">' + ikon('x', 'k') + '</button><img alt="Pratinjau">';
  d.querySelector('img').src = src; d.addEventListener('click', function (e) { if (e.target === d || e.target.closest('.tutup')) d.remove(); });
  document.body.appendChild(d);
}
// Pilih berkas → kompres gambar di peramban (maks 1600 px, JPEG 0,82) → { base64, mime, nama, ukuran }
function bacaBerkas(file, opsi) {
  opsi = opsi || {};
  return new Promise(function (ok, gagal) {
    if (!file) return gagal(new ApiError('VALIDATION', 'Belum ada berkas.'));
    var tipe = file.type;
    if (!CC.MIME_OK_UI[tipe]) return gagal(new ApiError('VALIDATION', 'Format harus JPG, PNG, atau PDF.', { berkas: 'Format harus JPG, PNG, atau PDF.' }));
    var r = new FileReader();
    r.onerror = function () { gagal(new ApiError('VALIDATION', 'Berkas tidak bisa dibaca.')); };
    if (tipe === 'application/pdf' || opsi.tanpaKompres) {
      if (file.size > 5 * 1024 * 1024) return gagal(new ApiError('VALIDATION', 'Ukuran berkas maksimal 5 MB.', { berkas: 'Ukuran maksimal 5 MB.' }));
      r.onload = function () { ok({ base64: String(r.result).split(',')[1], mime: tipe, nama: file.name, ukuran: file.size }); };
      return r.readAsDataURL(file);
    }
    r.onload = function () {
      var img = new Image();
      img.onload = function () {
        var maks = opsi.maks || 1600, s = Math.min(1, maks / Math.max(img.width, img.height)), c = document.createElement('canvas');
        c.width = Math.round(img.width * s); c.height = Math.round(img.height * s);
        var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(img, 0, 0, c.width, c.height);
        var url = c.toDataURL('image/jpeg', .82), b64 = url.split(',')[1];
        if (b64.length * .75 > 5 * 1024 * 1024) return gagal(new ApiError('VALIDATION', 'Ukuran gambar masih > 5 MB setelah dikompres.'));
        ok({ base64: b64, mime: 'image/jpeg', nama: file.name.replace(/\.\w+$/, '') + '.jpg', ukuran: Math.round(b64.length * .75), url: url });
      };
      img.onerror = function () { gagal(new ApiError('VALIDATION', 'Gambar tidak bisa dibuka.')); };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  });
}
CC.MIME_OK_UI = { 'application/pdf': 1, 'image/jpeg': 1, 'image/png': 1 };
// Komponen unggah: kotak seret/klik dengan pratinjau
function kotakUnggah(id, label, terima) { return '<label class="unggah" id="' + id + '" tabindex="0">' + ikon('upload') + '<b style="font-weight:500">' + esc(label) + '</b><small class="muted">JPG, PNG, atau PDF · maks 5 MB (foto dikompres otomatis)</small><input type="file" accept="' + (terima || 'image/jpeg,image/png,application/pdf') + '" hidden></label>'; }
function pasangUnggah(root, id, saatPilih, opsi) {
  var box = root.querySelector('#' + id), input = box.querySelector('input'), data = { berkas: null };
  var proses = function (f) {
    box.innerHTML = '<span class="muted">Memproses…</span>'; box.appendChild(input);
    bacaBerkas(f, opsi).then(function (b) {
      data.berkas = b;
      box.innerHTML = (b.mime === 'application/pdf' ? ikon('pdf') : '<img alt="Pratinjau" src="' + (b.url || 'data:' + b.mime + ';base64,' + b.base64) + '">') + '<b style="font-weight:500">' + esc(b.nama) + '</b><small class="muted">' + ukuranTeks(b.ukuran) + ' · ketuk untuk ganti</small>';
      box.appendChild(input); if (saatPilih) saatPilih(b);
    }, function (er) { box.innerHTML = ikon('alert') + '<b style="font-weight:500;color:var(--danger-teks)">' + esc(er.message) + '</b><small class="muted">Ketuk untuk memilih ulang</small>'; box.appendChild(input); });
  };
  input.addEventListener('change', function () { if (input.files[0]) proses(input.files[0]); });
  box.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); input.click(); } });
  ['dragover', 'dragenter'].forEach(function (ev) { box.addEventListener(ev, function (e) { e.preventDefault(); box.classList.add('seret'); }); });
  ['dragleave', 'drop'].forEach(function (ev) { box.addEventListener(ev, function () { box.classList.remove('seret'); }); });
  box.addEventListener('drop', function (e) { e.preventDefault(); if (e.dataTransfer.files[0]) proses(e.dataTransfer.files[0]); });
  return data;
}
// Kalender bulanan (Senin sebagai awal pekan)
function kalender(o) {
  var bulan = o.bulan, y = +bulan.slice(0, 4), m = +bulan.slice(5, 7), awal = new Date(Date.UTC(y, m - 1, 1)), hariPertama = (awal.getUTCDay() + 6) % 7;
  var jml = new Date(Date.UTC(y, m, 0)).getUTCDate(), jmlLalu = new Date(Date.UTC(y, m - 1, 0)).getUTCDate(), hariIni = CC.hariIni(), set = {};
  (o.sesi || []).forEach(function (d) { set[d] = 1; });
  var h = '<div class="kalender" data-bulan="' + bulan + '"><div class="kal-h"><b>' + CC.labelPeriode(bulan) + '</b>' + (o.nav === false ? '' : '<div class="kal-nav"><button data-aksi="kal-mundur" aria-label="Bulan sebelumnya">' + ikon('chev-l', 'kk') + '</button><button data-aksi="kal-maju" aria-label="Bulan berikutnya">' + ikon('chev-r', 'kk') + '</button></div>') + '</div><div class="kal-grid">';
  ['Sen', 'Sel', 'Rab', 'Kam', 'Jum', 'Sab', 'Min'].forEach(function (d) { h += '<div class="kal-hari">' + d + '</div>'; });
  for (var i = 0; i < hariPertama; i++) h += '<span class="tgl luar">' + (jmlLalu - hariPertama + 1 + i) + '</span>';
  for (var d = 1; d <= jml; d++) {
    var tg = bulan + '-' + CC.pad(d), kls = ['tgl'];
    if (set[d]) kls.push('sesi'); if (tg === hariIni) kls.push('hari-ini'); if (o.pilih === tg) kls.push('pilih');
    h += '<button class="' + kls.join(' ') + '" data-aksi="kal-tgl" data-tgl="' + tg + '" aria-label="' + d + ' ' + CC.labelPeriode(bulan) + (set[d] ? ', ada sesi' : '') + '">' + d + '</button>';
  }
  var sisa = (7 - (hariPertama + jml) % 7) % 7; for (var j = 1; j <= sisa; j++) h += '<span class="tgl luar">' + j + '</span>';
  h += '</div>' + (o.legenda ? '<div class="kal-legenda"><span><i style="background:#111"></i>Dipilih</span><span><i style="background:var(--card-mint)"></i>Ada sesi</span><span><i style="outline:1.5px dashed #111;outline-offset:-2px"></i>Hari ini</span></div>' : '') + '</div>';
  return h;
}
function tagihanIkon(st) { return st === 'Lunas' || st === 'Gratis' ? ['check-c', 'var(--success-bg)', 'var(--success-teks)'] : st === 'Menunggu Verifikasi' ? ['hourglass', 'var(--warning-bg)', '#7A5300'] : st === 'Terlambat' ? ['alert', 'var(--danger-bg)', 'var(--danger-teks)'] : ['receipt', 'var(--surface-2)', '#1E1E1E']; }
function chipAnak() {
  if (peran() !== 'orang_tua' || !Sesi.boot || (Sesi.boot.anak || []).length < 2) return '';
  var akt = Sesi.anak || Sesi.boot.anak[0].id;
  return '<div class="chip-anak tab-pil">' + Sesi.boot.anak.map(function (a) { return '<button data-aksi="pilih-anak" data-id="' + a.id + '" class="' + (a.id === akt ? 'aktif' : '') + '">' + esc(a.nama.split(' ')[0]) + '</button>'; }).join('') + '</div>';
}
document.addEventListener('click', function (e) {
  var b = e.target.closest('[data-aksi="pilih-anak"]'); if (!b) return;
  Sesi.pilihAnak(b.getAttribute('data-id')); Router.tampilkan();
});

/* ---------- aplikasi ---------- */
var Aplikasi = {
  mulai: function () {
    if (!CC.env && !MODE_DEMO) CC.env = { now: function () { return new Date(); }, uuid: function () { return (crypto.randomUUID ? crypto.randomUUID() : String(Math.random()).slice(2)); } };
    if (MODE_DEMO) document.body.insertAdjacentHTML('beforeend', '<div class="pita-demo-app" title="Data contoh tersimpan di browser ini saja">MODE DEMO</div>');
    var r = Router.urai(), def = Halaman[r.id];
    if (def && def.publik) { Router.tampilkan(); return; }
    if (!Sesi.muatLokal()) { this.layarMasuk(); return; }
    // F5 / buka ulang: gambar dari boot tersimpan, segarkan diam-diam
    var bootLama = Sesi.bootTersimpan();
    if (bootLama) Sesi.terapkanBoot(bootLama);
    Data.pulihkanSesi();
    Router.tampilkan();
    var tokenAwal = API.token;
    API.panggil('auth.boot', {}, { diam: !!bootLama }).then(function (b) {
      if (API.token !== tokenAwal || !Sesi.me) return;            // pengguna sudah keluar/ganti akun
      var beda = !bootLama || hashData(b) !== hashData(bootLama);
      Sesi.terapkanBoot(b); if (beda) { Shell.terpasang = !!$('.shell'); Shell.gambarMenu(); }
      Aplikasi.setelahMasuk();
    }).catch(function (er) { if (er.code !== 'AUTH_REQUIRED' && !bootLama) toast(er.message, 'galat'); });
  },
  setelahMasuk: function () {
    // ambil lebih dulu menu utama peran ini saat idle
    var pref = ['beranda', 'kelas', 'jadwal', 'tagihan'].reduce(function (a, id) { var d = Halaman[id]; return d && d.muat ? a.concat(d.muat({}, [])) : a; }, []);
    Data.prefetch(pref);
    Polling.mulai();
  },
  layarMasuk: function (pesan) {
    Shell.terpasang = false; Polling.berhenti();
    if (Halaman.masuk) { if (location.hash && !/^#\/?(masuk)?$/.test(location.hash) && !Halaman[Router.urai().id]) location.hash = '#/masuk'; Halaman.masuk.gambar(pesan); }
  }
};
// niat: kursor/jari mendekati menu → ambil data halaman itu lebih dulu
var niatTerakhir = {};
['mouseover', 'touchstart', 'focusin'].forEach(function (ev) {
  document.addEventListener(ev, function (e) {
    var a = e.target.closest && e.target.closest('a[href^="#/"]'); if (!a || !Sesi.me) return;
    var r = Router.urai(a.getAttribute('href')), d = Halaman[r.id];
    if (!d || !d.muat || Date.now() - (niatTerakhir[a.getAttribute('href')] || 0) < 30000) return;
    niatTerakhir[a.getAttribute('href')] = Date.now(); Data.prefetch(d.muat(r.q, r.args), true);
  }, { passive: true });
});
// polling adaptif: cek boot (badge) hanya bila tab terlihat; 60 dtk aktif, 180 dtk diam
var Polling = {
  t: null, aktifTerakhir: Date.now(),
  mulai: function () { var self = this; this.berhenti(); var jalan = function () { var jeda_ = Date.now() - self.aktifTerakhir > 120000 ? 180000 : 60000; self.t = setTimeout(function () { if (document.visibilityState === 'visible' && Sesi.me) API.panggil('auth.boot', {}, { diam: true }).then(function (b) { if (!Sesi.me || b.me.id !== Sesi.me.id) return; if (hashData(b.badge) !== hashData((Sesi.boot || {}).badge)) { Sesi.terapkanBoot(b); Shell.gambarMenu(); } else Sesi.terapkanBoot(b); }).catch(function () { }); jalan(); }, jeda_); }; jalan(); },
  berhenti: function () { clearTimeout(this.t); }
};
['click', 'keydown', 'touchstart'].forEach(function (ev) { document.addEventListener(ev, function () { Polling.aktifTerakhir = Date.now(); }, { passive: true }); });

/* ---------- PWA ---------- */
var pasangPWA = null;
window.addEventListener('beforeinstallprompt', function (e) { e.preventDefault(); pasangPWA = e; });
if ('serviceWorker' in navigator && location.protocol === 'https:') window.addEventListener('load', function () { navigator.serviceWorker.register('./sw.js').catch(function () { }); });
