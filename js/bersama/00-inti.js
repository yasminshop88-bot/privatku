/* ==========================================================================
   PrivatKu · Logika Inti (BERSAMA)
   Berkas ini dipakai SAMA PERSIS oleh: server GAS (Logika_00_Inti.gs),
   mode demo di peramban (js/logika/00-inti.js), dan uji Node.
   Jangan mengedit salinannya. Edit shared/*.js lalu jalankan: node tools/build.js
   Semua akses data lewat CC.env (adaptor), bukan SpreadsheetApp langsung.
   ========================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {};                                   // aman walau urutan berkas di editor GAS berbeda
CC.daftar = CC.daftar || function (nama, def) { def.nama = nama; CC.A[nama] = def; };
CC.STAF = CC.STAF || ['operator', 'admin'];
CC.SEMUA = CC.SEMUA || ['operator', 'admin', 'murid', 'orang_tua'];
CC.VERSI = '1.1.0';
CC.SESI_MS = 30 * 24 * 3600 * 1000;          // sesi login berlaku 30 hari (PRD 3.3)
CC.LABEL_PERAN = { operator: 'Operator', admin: 'Admin', murid: 'Murid', orang_tua: 'Orang Tua' };

/* ---------- registry aksi ---------- */
// def: { roles:[...], tulis:bool, publik:bool, pra:fn(ctx,p) (di luar lock), fn:fn(ctx,p) }

CC.galat = function (code, message, fields) {
  var e = new Error(message); e.code = code; if (fields) e.fields = fields; return e;
};
CC.wajib = function (kondisi, pesan, field) {
  if (kondisi) return;
  var f = null; if (field) { f = {}; f[field] = pesan; }
  throw CC.galat('VALIDATION', pesan, f);
};
// Gagal tetapi perubahan tetap disimpan (mis. hitungan salah PIN). Dikembalikan, bukan dilempar.
CC.gagalSimpan = function (code, message) { return { __galat: { code: code, message: message } }; };

/* ---------- pintu eksekusi: token → RBAC → (pra) → logika ---------- */
CC.handle = function (req) {
  var a = CC.A[req.action];
  if (!a) return { ok: false, error: { code: 'VALIDATION', message: 'Aksi tidak dikenal: ' + req.action } };
  var ctx = { sesi: {}, u: null, aksi: req.action }, p = req.payload || {}, praHasil = null;
  try {
    if (!a.publik) {
      if (!a.roles || !a.roles.length) return { ok: false, error: { code: 'FORBIDDEN', message: 'Aksi tanpa daftar peran ditolak.' } };   // tolak bawaan
      var u = CC.verifikasiToken(req.token, ctx.sesi);
      if (!u) return { ok: false, error: { code: 'AUTH_REQUIRED', message: 'Sesi berakhir. Silakan masuk lagi.' } };
      if (a.roles.indexOf(u.peran) < 0) return { ok: false, error: { code: 'FORBIDDEN', message: 'Anda tidak punya akses untuk fitur ini.' } };
      ctx.u = u;
    }
    if (a.pra) { praHasil = a.pra(ctx, p); p._pra = praHasil; }      // unggah berkas dll. di luar lock
    var data = a.tulis ? CC.env.lock(function () { return a.fn(ctx, p); }) : a.fn(ctx, p);
    if (data && data.__galat) return { ok: false, error: data.__galat };
    var res = { ok: true, data: data };
    if (ctx.sesi.tokenBaru) res.tokenBaru = ctx.sesi.tokenBaru;
    return res;
  } catch (e) {
    if (praHasil && praHasil.berkas) praHasil.berkas.forEach(function (id) { try { CC.env.hapusBerkas(id); } catch (x) { } });
    var code = e.code || 'SERVER';
    if (code === 'SERVER') CC.env.log('GALAT ' + req.action + ': ' + (e.stack || e.message));
    return { ok: false, error: { code: code, message: e.message || 'Terjadi kesalahan.', fields: e.fields || null } };
  }
};

/* ---------- waktu (selalu WIB, tanpa bergantung zona waktu mesin) ---------- */
CC.WIB = 7 * 3600e3;
CC.BULAN = ['Januari', 'Februari', 'Maret', 'April', 'Mei', 'Juni', 'Juli', 'Agustus', 'September', 'Oktober', 'November', 'Desember'];
CC.HARI = ['Minggu', 'Senin', 'Selasa', 'Rabu', 'Kamis', 'Jumat', 'Sabtu'];
CC.pad = function (n, w) { n = String(n); while (n.length < (w || 2)) n = '0' + n; return n; };
CC.fmt = function (d, pola) {
  var t = new Date((d instanceof Date ? d.getTime() : Number(d)) + CC.WIB);
  return String(pola || 'yyyy-MM-dd HH:mm:ss')
    .replace('yyyy', t.getUTCFullYear()).replace('MM', CC.pad(t.getUTCMonth() + 1)).replace('dd', CC.pad(t.getUTCDate()))
    .replace('HH', CC.pad(t.getUTCHours())).replace('mm', CC.pad(t.getUTCMinutes())).replace('ss', CC.pad(t.getUTCSeconds()));
};
CC.nowMs = function () { return CC.env.now().getTime(); };
CC.sekarang = function () { return CC.fmt(CC.nowMs()); };
CC.hariIni = function () { return CC.fmt(CC.nowMs(), 'yyyy-MM-dd'); };
CC.periodeIni = function () { return CC.fmt(CC.nowMs(), 'yyyy-MM'); };
// 'yyyy-MM-dd[ HH:mm[:ss]]' (WIB) → milidetik epoch
CC.parse = function (s) {
  var m = String(s || '').match(/^(\d{4})-(\d{2})(?:-(\d{2}))?(?:[ T](\d{2}):(\d{2})(?::(\d{2}))?)?/);
  if (!m) return NaN;
  return Date.UTC(+m[1], +m[2] - 1, +(m[3] || 1), +(m[4] || 0), +(m[5] || 0), +(m[6] || 0)) - CC.WIB;
};
CC.tambahBulan = function (periode, n) {
  var y = +periode.slice(0, 4), m = +periode.slice(5, 7) - 1 + n;
  y += Math.floor(m / 12); m = ((m % 12) + 12) % 12;
  return y + '-' + CC.pad(m + 1);
};
CC.labelPeriode = function (periode) { var m = +String(periode).slice(5, 7); return m ? CC.BULAN[m - 1] + ' ' + String(periode).slice(0, 4) : String(periode); };
CC.tglIndo = function (s, denganJam) {
  var ms = CC.parse(s); if (isNaN(ms)) return s || '';
  var t = new Date(ms + CC.WIB), out = t.getUTCDate() + ' ' + CC.BULAN[t.getUTCMonth()].slice(0, 3) + ' ' + t.getUTCFullYear();
  return denganJam && String(s).length > 10 ? out + ', ' + CC.pad(t.getUTCHours()) + '.' + CC.pad(t.getUTCMinutes()) : out;
};
CC.periodeValid = function (p) { return /^\d{4}-(0[1-9]|1[0-2])$/.test(String(p)); };

/* ---------- angka, teks, nomor HP ---------- */
CC.num = function (v) { if (typeof v === 'number') return isFinite(v) ? v : 0; var n = Number(String(v == null ? '' : v).replace(/[^\d.\-]/g, '')); return isFinite(n) ? n : 0; };
CC.rupiah = function (n) { n = Math.round(CC.num(n)); var s = String(Math.abs(n)).replace(/\B(?=(\d{3})+(?!\d))/g, '.'); return (n < 0 ? '-Rp ' : 'Rp ') + s; };
CC.json = function (v, def) { if (v && typeof v === 'object') return v; try { return v ? JSON.parse(v) : def; } catch (e) { return def; } };
CC.daftarId = function (v) { if (Array.isArray(v)) return v.map(String).filter(Boolean); return String(v || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean); };
CC.teks = function (v, maks) { var s = String(v == null ? '' : v).trim(); return maks ? s.slice(0, maks) : s; };
CC.esc = function (s) { return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]; }); };
CC.hp08 = function (v) {
  var d = String(v == null ? '' : v).replace(/\D/g, '');
  if (!d) return '';
  if (d.indexOf('62') === 0) d = '0' + d.slice(2);
  else if (d.charAt(0) === '8') d = '0' + d;
  return d;
};
CC.hpValid = function (v) { return /^08\d{7,12}$/.test(CC.hp08(v)); };
CC.hp62 = function (v) { var d = CC.hp08(v); return d ? '62' + d.slice(1) : ''; };
CC.emailValid = function (v) { return /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(String(v || '').trim()); };
CC.samarkanNama = function (nama) {
  return String(nama || '').split(/\s+/).filter(Boolean).map(function (w) { return w.charAt(0) + '***'; }).join(' ');
};

/* ---------- penilaian jawaban (dipakai server & mode latihan di peramban) ---------- */
CC.HURUF = ['A', 'B', 'C', 'D', 'E'];
CC.normIsian = function (v) { return String(v == null ? '' : v).toLowerCase().replace(/\s+/g, ' ').replace(/[.,]$/, '').trim(); };
CC.cekJawaban = function (s, j) {
  if (s.tipe === 'PG') return String(j || '').toUpperCase() === String(s.kunci).toUpperCase();
  if (s.tipe === 'isian') { var v = CC.normIsian(j); return !!v && String(s.kunci).split('|').map(CC.normIsian).indexOf(v) >= 0; }
  return null;                                                          // esai: dinilai manual
};

/* ---------- ID ---------- */
CC.idBaru = function (prefix) {
  var r = String(CC.env.uuid()).replace(/-/g, '').slice(0, 6);
  return prefix + '-' + CC.nowMs().toString(36).slice(-5) + r;
};

/* ---------- kriptografi (implementasi di adaptor) ---------- */
CC.samaAman = function (a, b) {
  a = String(a); b = String(b); if (a.length !== b.length) return false;
  var r = 0; for (var i = 0; i < a.length; i++) r |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return r === 0;
};
CC.buatToken = function (u) {
  var now = CC.nowMs();
  var body = CC.env.b64enc(JSON.stringify({ u: u.id, r: u.peran, n: u.nama, i: now, x: now + CC.SESI_MS }));
  return body + '.' + CC.env.hmac(body, 'sesi');
};
CC.verifikasiToken = function (t, sesi) {
  try {
    var parts = String(t || '').split('.');
    if (parts.length !== 2 || !parts[0]) return null;
    if (!CC.samaAman(CC.env.hmac(parts[0], 'sesi'), parts[1])) {
      var lama = CC.env.hmac(parts[0], 'sesi_lama');               // masa transisi rotasi kunci 30 hari
      if (!lama || !CC.samaAman(lama, parts[1])) return null;
      if (sesi) sesi.perluBaru = true;
    }
    var p = JSON.parse(CC.env.b64dec(parts[0])), now = CC.nowMs();
    if (!p.x || p.x < now) return null;
    var rev = CC.num(CC.env.prop('REV_' + p.u));                   // dicabut: reset PIN / nonaktif
    if (rev && p.i < rev) return null;
    var u = { id: p.u, peran: p.r, nama: p.n };
    if (sesi && (sesi.perluBaru || now - p.i > CC.SESI_MS / 2)) sesi.tokenBaru = CC.buatToken(u);
    return u;
  } catch (e) { return null; }
};
CC.cabutSesi = function (idPengguna) { CC.env.setProp('REV_' + idPengguna, String(CC.nowMs())); };
CC.pinAcak = function (n) {
  var s = '', hex = String(CC.env.uuid()).replace(/-/g, '') + String(CC.env.uuid()).replace(/-/g, '');
  for (var i = 0; s.length < n; i += 2) { var b = parseInt(hex.substr(i % hex.length, 2), 16); if (b < 250) s += String(b % 10); }
  if (/^(\d)\1+$/.test(s)) return CC.pinAcak(n);
  return s;
};
CC.saltBaru = function () { return String(CC.env.uuid()).replace(/-/g, ''); };
CC.panjangPin = function (peran) { return peran === 'operator' ? 8 : 6; };

/* ---------- redaksi untuk log audit ---------- */
CC.POLA_RAHASIA = /(token|password|sandi|secret|rahasia|api[_-]?key|hash|salt|pin|base64|bukti|berkas|credential)/i;
CC.redaksi = function (o, d) {
  d = d || 0;
  if (o === null || typeof o !== 'object' || d > 3) return o;
  if (Array.isArray(o)) return o.slice(0, 30).map(function (x) { return CC.redaksi(x, d + 1); });
  var out = {};
  Object.keys(o).forEach(function (k) { if (k.charAt(0) !== '_') out[k] = CC.POLA_RAHASIA.test(k) ? '[DISAMARKAN]' : CC.redaksi(o[k], d + 1); });
  return out;
};
CC.audit = function (ctx, aksi, target, detail, alasan) {
  var u = ctx.u || {};
  CC.env.db.insert('Audit_Log', [{
    id: CC.idBaru('AUD'), waktu: CC.sekarang(), id_pengguna: u.id || 'sistem', nama: u.nama || 'Sistem', peran: u.peran || 'sistem',
    aksi: aksi, target: target || '', detail: detail ? JSON.stringify(CC.redaksi(detail)).slice(0, 1500) : '', alasan: CC.teks(alasan, 300)
  }]);
};

/* ---------- memo per tabel (aman: dihitung ulang bila isi tabel berubah) ---------- */
CC._memo = {};
CC.memo = function (kunci, tabel, buat) {
  var tanda = CC.env.db.versi(tabel), m = CC._memo[kunci];        // versi berubah setiap tabel dimuat ulang/diubah
  if (m && m.tanda === tanda) return m.nilai;
  var nilai = buat(CC.env.db.all(tabel));
  CC._memo[kunci] = { tanda: tanda, nilai: nilai };
  return nilai;
};
CC.peta = function (tabel, kolom) {
  return CC.memo('peta_' + tabel + '_' + (kolom || 'id'), tabel, function (rows) {
    var m = {}; rows.forEach(function (r) { m[r[kolom || 'id']] = r; }); return m;
  });
};
CC.kelompok = function (tabel, kolom) {
  return CC.memo('klp_' + tabel + '_' + kolom, tabel, function (rows) {
    var m = {}; rows.forEach(function (r) { var k = r[kolom]; (m[k] = m[k] || []).push(r); }); return m;
  });
};
CC.urut = function (arr, fn, turun) {
  return arr.slice().sort(function (a, b) { var x = fn(a), y = fn(b); return (x < y ? -1 : x > y ? 1 : 0) * (turun ? -1 : 1); });
};
