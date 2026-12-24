/* ==========================================================================
   PrivatKu · Mode demo (dimuat HANYA bila config.js belum berisi URL /exec)
   Menjalankan logika bersama (js/logika/*.js) di peramban dengan adaptor CC.env:
   tabel di memori + localStorage, latensi buatan 80–140 ms. Logika identik dengan server.
   ========================================================================== */
var Demo = (function () {
  /* ---------- SHA-256 & HMAC murni (sinkron) ---------- */
  var K = [0x428a2f98, 0x71374491, 0xb5c0fbcf, 0xe9b5dba5, 0x3956c25b, 0x59f111f1, 0x923f82a4, 0xab1c5ed5, 0xd807aa98, 0x12835b01, 0x243185be, 0x550c7dc3, 0x72be5d74, 0x80deb1fe, 0x9bdc06a7, 0xc19bf174, 0xe49b69c1, 0xefbe4786, 0x0fc19dc6, 0x240ca1cc, 0x2de92c6f, 0x4a7484aa, 0x5cb0a9dc, 0x76f988da, 0x983e5152, 0xa831c66d, 0xb00327c8, 0xbf597fc7, 0xc6e00bf3, 0xd5a79147, 0x06ca6351, 0x14292967, 0x27b70a85, 0x2e1b2138, 0x4d2c6dfc, 0x53380d13, 0x650a7354, 0x766a0abb, 0x81c2c92e, 0x92722c85, 0xa2bfe8a1, 0xa81a664b, 0xc24b8b70, 0xc76c51a3, 0xd192e819, 0xd6990624, 0xf40e3585, 0x106aa070, 0x19a4c116, 0x1e376c08, 0x2748774c, 0x34b0bcb5, 0x391c0cb3, 0x4ed8aa4a, 0x5b9cca4f, 0x682e6ff3, 0x748f82ee, 0x78a5636f, 0x84c87814, 0x8cc70208, 0x90befffa, 0xa4506ceb, 0xbef9a3f7, 0xc67178f2];
  function utf8(s) { return Array.prototype.map.call(unescape(encodeURIComponent(s)), function (c) { return c.charCodeAt(0); }); }
  function sha256(bytes) {
    var H = [0x6a09e667, 0xbb67ae85, 0x3c6ef372, 0xa54ff53a, 0x510e527f, 0x9b05688c, 0x1f83d9ab, 0x5be0cd19], l = bytes.length, m = bytes.slice();
    m.push(0x80); while (m.length % 64 !== 56) m.push(0);
    var bl = l * 8; for (var i = 7; i >= 0; i--) m.push(i > 3 ? 0 : (bl >>> (i * 8)) & 255);
    var W = new Array(64);
    for (var o = 0; o < m.length; o += 64) {
      for (var t = 0; t < 16; t++) W[t] = (m[o + t * 4] << 24) | (m[o + t * 4 + 1] << 16) | (m[o + t * 4 + 2] << 8) | m[o + t * 4 + 3];
      for (t = 16; t < 64; t++) { var a0 = W[t - 15], a1 = W[t - 2], s0 = ((a0 >>> 7) | (a0 << 25)) ^ ((a0 >>> 18) | (a0 << 14)) ^ (a0 >>> 3), s1 = ((a1 >>> 17) | (a1 << 15)) ^ ((a1 >>> 19) | (a1 << 13)) ^ (a1 >>> 10); W[t] = (W[t - 16] + s0 + W[t - 7] + s1) | 0; }
      var a = H[0], b = H[1], c = H[2], d = H[3], e = H[4], f = H[5], g = H[6], h = H[7];
      for (t = 0; t < 64; t++) {
        var S1 = ((e >>> 6) | (e << 26)) ^ ((e >>> 11) | (e << 21)) ^ ((e >>> 25) | (e << 7)), ch = (e & f) ^ (~e & g), t1 = (h + S1 + ch + K[t] + W[t]) | 0;
        var S0 = ((a >>> 2) | (a << 30)) ^ ((a >>> 13) | (a << 19)) ^ ((a >>> 22) | (a << 10)), mj = (a & b) ^ (a & c) ^ (b & c), t2 = (S0 + mj) | 0;
        h = g; g = f; f = e; e = (d + t1) | 0; d = c; c = b; b = a; a = (t1 + t2) | 0;
      }
      H = [H[0] + a, H[1] + b, H[2] + c, H[3] + d, H[4] + e, H[5] + f, H[6] + g, H[7] + h].map(function (x) { return x | 0; });
    }
    var out = []; H.forEach(function (x) { out.push((x >>> 24) & 255, (x >>> 16) & 255, (x >>> 8) & 255, x & 255); }); return out;
  }
  function hmac(key, data) {
    var k = key.length > 64 ? sha256(key) : key.slice(); while (k.length < 64) k.push(0);
    return sha256(k.map(function (x) { return x ^ 0x5c; }).concat(sha256(k.map(function (x) { return x ^ 0x36; }).concat(data))));
  }
  function b64(bytes) { var s = ''; bytes.forEach(function (b) { s += String.fromCharCode(b); }); return btoa(s); }
  function b64url(bytes) { return b64(bytes).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); }

  /* ---------- penyimpanan ---------- */
  var KUNCI = 'privatku_demo_v2', T = {}, props = {}, berkas = {}, nq = 0;
  function uuid() { return crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, function (c) { var r = Math.random() * 16 | 0; return (c === 'x' ? r : (r & 3 | 8)).toString(16); }); }
  function tabel(t) { if (!T[t]) T[t] = { rows: [], ver: uuid().slice(0, 6), ubah: 0, idx: null }; return T[t]; }
  function pk(t) { return CC.SKEMA[t][0]; }
  function idx(t) { var d = tabel(t); if (!d.idx || d.idxV !== d.ubah) { d.idx = {}; d.rows.forEach(function (r, i) { d.idx[r[pk(t)]] = i; }); d.idxV = d.ubah; } return d.idx; }
  var db = {
    all: function (t) { return tabel(t).rows; },
    get: function (t, id) { var i = idx(t)[id]; return i === undefined ? null : tabel(t).rows[i]; },
    versi: function (t) { var d = tabel(t); return d.ver + ':' + d.ubah; },
    insert: function (t, rows) { var d = tabel(t); rows.forEach(function (r) { d.rows.push(r); }); d.ubah++; kotor(); },
    update: function (t, id, patch) { var r = db.get(t, id); if (!r) throw new Error('Baris ' + id + ' tidak ada di ' + t + '.'); Object.keys(patch).forEach(function (k) { r[k] = patch[k]; }); tabel(t).ubah++; kotor(); },
    hapus: function (t, id) { var d = tabel(t), i = idx(t)[id]; if (i === undefined) return; d.rows.splice(i, 1); d.ubah++; kotor(); }
  };
  var simpanT = null;
  function kotor() { clearTimeout(simpanT); simpanT = setTimeout(simpanLokal, 400); }
  function simpanLokal() { try { var o = {}; Object.keys(T).forEach(function (t) { o[t] = T[t].rows; }); localStorage.setItem(KUNCI, JSON.stringify({ t: o, p: props })); } catch (e) { console.warn('Demo: penyimpanan penuh', e); } }
  function muatLokal() { try { var o = JSON.parse(localStorage.getItem(KUNCI) || 'null'); if (!o) return false; Object.keys(o.t).forEach(function (t) { tabel(t).rows = o.t[t]; }); props = o.p || {}; return true; } catch (e) { return false; } }
  function simpanBerkasLokal(id, d) { berkas[id] = d; try { localStorage.setItem('privatku_demo_f_' + id, JSON.stringify(d)); } catch (e) { } }
  function ambilBerkasLokal(id) { if (berkas[id]) return berkas[id]; try { var d = JSON.parse(localStorage.getItem('privatku_demo_f_' + id) || 'null'); if (d) berkas[id] = d; return d; } catch (e) { return null; } }

  /* ---------- berkas contoh: PDF kecil & gambar bukti transfer ---------- */
  function pdfSederhana(judul, baris) {
    var e = function (s) { return String(s).replace(/[^\x20-\x7E]/g, '-').replace(/([()\\])/g, '\\$1'); };
    var isi = 'BT /F2 20 Tf 56 770 Td (' + e(judul) + ') Tj ET\nBT /F1 12 Tf 56 730 Td 22 TL\n' + baris.map(function (b) { return '(' + e(b) + ') Tj T*'; }).join('\n') + '\nET\nBT /F1 9 Tf 56 60 Td (Contoh dokumen PrivatKu - mode demo) Tj ET';
    var obj = ['<< /Type /Catalog /Pages 2 0 R >>', '<< /Type /Pages /Kids [3 0 R] /Count 1 >>', '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Contents 4 0 R /Resources << /Font << /F1 5 0 R /F2 6 0 R >> >> >>', '<< /Length ' + isi.length + ' >>\nstream\n' + isi + '\nendstream', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica >>', '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica-Bold >>'];
    var s = '%PDF-1.4\n', off = [];
    obj.forEach(function (o, i) { off.push(s.length); s += (i + 1) + ' 0 obj\n' + o + '\nendobj\n'; });
    var x = s.length; s += 'xref\n0 ' + (obj.length + 1) + '\n0000000000 65535 f \n' + off.map(function (o) { return CC.pad(o, 10) + ' 00000 n \n'; }).join('') + 'trailer\n<< /Size ' + (obj.length + 1) + ' /Root 1 0 R >>\nstartxref\n' + x + '\n%%EOF';
    return btoa(s);
  }
  function gambarBukti() {
    var c = document.createElement('canvas'); c.width = 600; c.height = 820; var g = c.getContext('2d');
    g.fillStyle = '#F5FAF8'; g.fillRect(0, 0, 600, 820); g.fillStyle = '#fff'; g.fillRect(40, 40, 520, 740);
    g.fillStyle = '#1E4D3C'; g.font = 'bold 30px Poppins, Arial'; g.fillText('Transfer Berhasil', 80, 120);
    g.fillStyle = '#2E9E6B'; g.beginPath(); g.arc(470, 108, 30, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 6; g.beginPath(); g.moveTo(455, 108); g.lineTo(467, 120); g.lineTo(488, 96); g.stroke();
    g.fillStyle = '#5F5F5F'; g.font = '20px Poppins, Arial';
    [['Tujuan', 'BCA 1234567890'], ['Atas nama', 'PrivatKu'], ['Nominal', 'Rp 202.500'], ['Tanggal', CC.tglIndo(CC.hariIni())], ['Catatan', 'Les Salsa'], ['Ref', 'DEMO' + Date.now().toString(36).toUpperCase()]].forEach(function (r, i) { g.fillStyle = '#5F5F5F'; g.fillText(r[0], 80, 220 + i * 70); g.fillStyle = '#1E1E1E'; g.font = '600 22px Poppins, Arial'; g.fillText(r[1], 260, 220 + i * 70); g.font = '20px Poppins, Arial'; });
    g.fillStyle = '#8A8A8A'; g.font = '16px Poppins, Arial'; g.fillText('Gambar contoh untuk mode demo', 80, 740);
    return c.toDataURL('image/png').split(',')[1];
  }

  /* ---------- adaptor CC.env ---------- */
  function rahasia(k) { if (!props[k]) { props[k] = b64url(sha256(utf8(uuid() + Math.random() + Date.now()))); kotor(); } return props[k]; }
  CC.env = {
    db: db, now: function () { return new Date(); }, uuid: uuid, log: function (s) { console.log('[demo]', s); },
    lock: function (fn) { return fn(); },
    prop: function (k) { return props[k] || ''; }, setProp: function (k, v) { props[k] = String(v); kotor(); },
    seq: function (n) { var k = 'SEQ_' + n, v = (+props[k] || 0) + 1; props[k] = String(v); kotor(); return v; },
    antre: function () { nq++; },
    b64enc: function (s) { return b64url(utf8(s)); },
    b64dec: function (s) { s = s.replace(/-/g, '+').replace(/_/g, '/'); while (s.length % 4) s += '='; return decodeURIComponent(escape(atob(s))); },
    hmac: function (data, kunci) { if (kunci === 'sesi_lama') return null; return b64url(hmac(utf8(rahasia(kunci === 'qr' ? 'QR_SECRET' : 'SESSION_SECRET')), utf8(data))); },
    hashPin: function (pin, salt) { var h = String(pin), k = utf8(String(salt)); for (var i = 0; i < 200; i++) h = b64(hmac(k, utf8(h + salt))); return h; },
    simpanBerkas: function (o) { var id = 'demo-' + uuid().slice(0, 8); simpanBerkasLokal(id, { nama: o.nama, mime: o.mime, base64: o.base64 }); return id; },
    ambilBerkas: function (id) {
      if (id === 'demo:bukti') return { nama: 'bukti-demo.png', mime: 'image/png', base64: gambarBukti() };
      var f = ambilBerkasLokal(id); if (!f) throw CC.galat('VALIDATION', 'Berkas demo tidak ditemukan (mungkin terhapus dari penyimpanan browser).'); return f;
    },
    hapusBerkas: function (id) { delete berkas[id]; try { localStorage.removeItem('privatku_demo_f_' + id); } catch (e) { } },
    // Simulasi: di server asli token diperiksa ke Google (tokeninfo). Di demo, isi token simulasi dibaca langsung.
    verifikasiGoogle: function (t) { var b = String(t).split('.'); if (b[0] !== 'demo') return null; try { return JSON.parse(CC.env.b64dec(b[1])); } catch (e) { return null; } },
    berkasContoh: function (nama, judul, baris) { var b = pdfSederhana(judul, baris), id = 'demo-' + uuid().slice(0, 8); simpanBerkasLokal(id, { nama: nama, mime: 'application/pdf', base64: b }); return { id: id, ukuran: Math.floor(b.length * 3 / 4) }; }
  };

  /* ---------- aksi khusus server (versi demo) ---------- */
  CC.daftar('notif.kuras', {
    roles: CC.SEMUA, fn: function () {
      var n = 0; db.all('Notifikasi_Log').forEach(function (r) { if (r.status_kirim === 'antri') { db.update('Notifikasi_Log', r.id, { status_kirim: 'terkirim', respon: 'Simulasi mode demo (tidak benar-benar dikirim)', dikirim_pada: CC.sekarang(), percobaan: 1 }); n++; } });
      return { dikirim: n };
    }
  });
  var hanyaServer = function () { throw CC.galat('VALIDATION', 'Fitur ini hanya tersedia setelah backend Google Apps Script terpasang.'); };
  CC.daftar('sistem.cadangan', { roles: ['operator'], fn: function () { return { cadangan: [], aktif: 'demo', url_aktif: '' }; } });
  CC.daftar('sistem.cadangkan', { roles: ['operator'], fn: hanyaServer });
  CC.daftar('sistem.pulihkan', { roles: ['operator'], fn: hanyaServer });
  CC.daftar('migrasi.pindai', { roles: ['operator'], fn: hanyaServer });
  CC.daftar('migrasi.jalankan', { roles: ['operator'], fn: hanyaServer });
  CC.daftar('sistem.pemicu', {
    roles: ['operator'], tulis: true, fn: function (ctx, p) {
      if (p.terbit) { var h = CC.terbitkanTagihan({ u: null }, [p.terbit], null); CC.env.setProp('PEMICU_TERBIT_TERAKHIR', CC.sekarang()); CC.env.setProp('PEMICU_TERBIT_HASIL', JSON.stringify({ periode: p.terbit, dibuat: h.dibuat, siswa: db.all('Siswa').length })); }
      if (p.harian) { var a = CC.prosesHarianTagihan(); a.pengingat_sesi = CC.pengingatJadwalHariIni(); CC.env.setProp('PEMICU_HARIAN_TERAKHIR', CC.sekarang()); CC.env.setProp('PEMICU_HARIAN_HASIL', JSON.stringify(a)); }
      if (p.pasang) CC.env.setProp('PEMICU_TERPASANG', CC.sekarang());
      return { pemicu: ['pemicuMenit', 'pemicuHarian', 'pemicuTerbitBulanan'], ringkas: CC.ringkasanSistem().pemicu };
    }
  });

  /* ---------- "server" demo: batch, _sesudah, nq, latensi ---------- */
  function jalankan(req) {
    nq = 0;
    var res;
    if (req.action === 'batch') {
      res = { ok: true, data: ((req.payload && req.payload.calls) || []).slice(0, 10).map(function (c) { var a = CC.A[c.action]; if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: 'Batch hanya untuk aksi baca.' } }; return CC.handle({ action: c.action, token: req.token, payload: c.payload || {} }); }) };
    } else {
      var sesudah = req.payload && req.payload._sesudah; if (sesudah) delete req.payload._sesudah;
      res = CC.handle(req);
      if (res.ok && sesudah) { var tk = res.tokenBaru || (res.data && res.data.token) || req.token; res.sesudah = sesudah.slice(0, 6).map(function (c) { var a = CC.A[c[0]]; if (!a || a.tulis) return { ok: false, error: { code: 'VALIDATION', message: '_sesudah hanya untuk aksi baca.' } }; var pp = {}; Object.keys(c[1] || {}).forEach(function (k) { var v = c[1][k]; pp[k] = typeof v === 'string' && v.indexOf('$data.') === 0 && res.data ? res.data[v.slice(6)] : v; }); return CC.handle({ action: c[0], token: tk, payload: pp }); }); }
    }
    if (nq) res.nq = nq;
    res.v = CC.VERSI + '-demo';
    return JSON.parse(JSON.stringify(res));
  }
  API._kirim = function (req) {
    var t0 = performance.now();
    return jeda(80 + Math.random() * 60).then(function () { var r = jalankan(JSON.parse(JSON.stringify(req))); r.ms = Math.round(performance.now() - t0); return r; });
  };
  API.hangatkan = function () { };

  /* ---------- mulai ---------- */
  if (!muatLokal() || !db.all('Pengguna').length) { T = {}; props = {}; CC.isiContoh({ akunDemo: true }); simpanLokal(); }
  return {
    tokenGoogle: function (email) { return 'demo.' + b64url(utf8(JSON.stringify({ iss: 'https://accounts.google.com', aud: props.GOOGLE_CLIENT_ID || '', email: email, email_verified: 'true', exp: String(Math.floor(Date.now() / 1000) + 600) }))) + '.simulasi'; },
    aturUlang: function () { Object.keys(localStorage).forEach(function (k) { if (k.indexOf('privatku_demo') === 0 || k.indexOf('tes_') === 0) localStorage.removeItem(k); }); T = {}; props = {}; berkas = {}; CC._memo = {}; CC.isiContoh({ akunDemo: true }); simpanLokal(); },
    db: db
  };
})();
