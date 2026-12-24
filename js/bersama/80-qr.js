/* ==========================================================================
   PrivatKu · Pembuat QR Code murni (mode byte, koreksi M, versi 1–15) (BERSAMA)
   Dipakai kwitansi di peramban (SVG) dan PDF server (tabel HTML). Tanpa pustaka luar.
   ========================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {};                                   // aman walau urutan berkas di editor GAS berbeda
CC.daftar = CC.daftar || function (nama, def) { def.nama = nama; CC.A[nama] = def; };
CC.STAF = CC.STAF || ['operator', 'admin'];
CC.SEMUA = CC.SEMUA || ['operator', 'admin', 'murid', 'orang_tua'];
CC.QR = (function () {
  var EC_PER_BLOK = [0, 10, 16, 26, 18, 24, 16, 18, 22, 22, 26, 30, 22, 22, 24, 24];
  var JML_BLOK = [0, 1, 1, 1, 2, 2, 4, 4, 4, 5, 5, 5, 8, 9, 9, 10];

  function modulMentah(v) {
    var r = (16 * v + 128) * v + 64;
    if (v >= 2) { var na = Math.floor(v / 7) + 2; r -= (25 * na - 10) * na - 55; if (v >= 7) r -= 36; }
    return r;
  }
  function kapasitasData(v) { return Math.floor(modulMentah(v) / 8) - EC_PER_BLOK[v] * JML_BLOK[v]; }
  function posisiAlign(v) {
    if (v === 1) return [];
    var n = Math.floor(v / 7) + 2, ukuran = v * 4 + 17, step = Math.ceil((v * 4 + 4) / (n * 2 - 2)) * 2, out = [6];
    for (var pos = ukuran - 7; out.length < n; pos -= step) out.splice(1, 0, pos);
    return out;
  }
  function gfKali(x, y) { var z = 0; for (var i = 7; i >= 0; i--) { z = (z << 1) ^ ((z >>> 7) * 0x11D); z ^= ((y >>> i) & 1) * x; } return z & 0xFF; }
  function pembagiRS(deg) {
    var r = []; for (var i = 0; i < deg - 1; i++) r.push(0); r.push(1);
    var root = 1;
    for (var i2 = 0; i2 < deg; i2++) {
      for (var j = 0; j < r.length; j++) { r[j] = gfKali(r[j], root); if (j + 1 < r.length) r[j] ^= r[j + 1]; }
      root = gfKali(root, 0x02);
    }
    return r;
  }
  function sisaRS(data, div) {
    var r = div.map(function () { return 0; });
    data.forEach(function (b) { var f = b ^ r.shift(); r.push(0); div.forEach(function (c, i) { r[i] ^= gfKali(c, f); }); });
    return r;
  }
  function bitKe(x, i) { return ((x >>> i) & 1) !== 0; }

  function buat(teks) {
    var bytes = [], s = unescape(encodeURIComponent(String(teks)));
    for (var i = 0; i < s.length; i++) bytes.push(s.charCodeAt(i));
    var v = 1;
    for (; v <= 15; v++) { var cb = v < 10 ? 8 : 16; if (4 + cb + bytes.length * 8 <= kapasitasData(v) * 8) break; }
    if (v > 15) throw new Error('Teks terlalu panjang untuk QR.');
    // --- aliran bit
    var bb = [], tambah = function (val, len) { for (var k = len - 1; k >= 0; k--) bb.push((val >>> k) & 1); };
    tambah(4, 4); tambah(bytes.length, v < 10 ? 8 : 16); bytes.forEach(function (b) { tambah(b, 8); });
    var kap = kapasitasData(v) * 8;
    tambah(0, Math.min(4, kap - bb.length)); tambah(0, (8 - bb.length % 8) % 8);
    for (var pad = 0xEC; bb.length < kap; pad ^= 0xEC ^ 0x11) tambah(pad, 8);
    var data = []; for (var q = 0; q < bb.length; q += 8) { var x = 0; for (var t = 0; t < 8; t++) x = (x << 1) | bb[q + t]; data.push(x); }
    // --- blok + koreksi kesalahan + interleave
    var nb = JML_BLOK[v], ecl = EC_PER_BLOK[v], raw = Math.floor(modulMentah(v) / 8), nPendek = nb - raw % nb, pjPendek = Math.floor(raw / nb);
    var blok = [], div = pembagiRS(ecl), k0 = 0;
    for (var bi = 0; bi < nb; bi++) {
      var dat = data.slice(k0, k0 + pjPendek - ecl + (bi < nPendek ? 0 : 1)); k0 += dat.length;
      var ec = sisaRS(dat, div); if (bi < nPendek) dat.push(0);
      blok.push(dat.concat(ec));
    }
    var akhir = [];
    for (var ii = 0; ii < blok[0].length; ii++) blok.forEach(function (b, j) { if (ii !== pjPendek - ecl || j >= nPendek) akhir.push(b[ii]); });
    // --- matriks
    var n = v * 4 + 17, M = [], F = [];
    for (var y = 0; y < n; y++) { M.push(new Array(n).fill(false)); F.push(new Array(n).fill(false)); }
    var set = function (x, y, d) { M[y][x] = d; F[y][x] = true; };
    for (var a = 0; a < n; a++) { set(6, a, a % 2 === 0); set(a, 6, a % 2 === 0); }
    var finder = function (cx, cy) {
      for (var dy = -4; dy <= 4; dy++) for (var dx = -4; dx <= 4; dx++) {
        var d = Math.max(Math.abs(dx), Math.abs(dy)), xx = cx + dx, yy = cy + dy;
        if (xx >= 0 && xx < n && yy >= 0 && yy < n) set(xx, yy, d !== 2 && d !== 4);
      }
    };
    finder(3, 3); finder(n - 4, 3); finder(3, n - 4);
    var al = posisiAlign(v), na = al.length;
    for (var i1 = 0; i1 < na; i1++) for (var j1 = 0; j1 < na; j1++) {
      if ((i1 === 0 && j1 === 0) || (i1 === 0 && j1 === na - 1) || (i1 === na - 1 && j1 === 0)) continue;
      for (var dy2 = -2; dy2 <= 2; dy2++) for (var dx2 = -2; dx2 <= 2; dx2++) set(al[i1] + dx2, al[j1] + dy2, Math.max(Math.abs(dx2), Math.abs(dy2)) !== 1);
    }
    var format = function (mask) {
      var d = (0 << 3) | mask, r = d;                                  // level M = 00
      for (var i = 0; i < 10; i++) r = (r << 1) ^ ((r >>> 9) * 0x537);
      var bits = ((d << 10) | r) ^ 0x5412;
      for (var i2 = 0; i2 <= 5; i2++) set(8, i2, bitKe(bits, i2));
      set(8, 7, bitKe(bits, 6)); set(8, 8, bitKe(bits, 7)); set(7, 8, bitKe(bits, 8));
      for (var i3 = 9; i3 < 15; i3++) set(14 - i3, 8, bitKe(bits, i3));
      for (var i4 = 0; i4 < 8; i4++) set(n - 1 - i4, 8, bitKe(bits, i4));
      for (var i5 = 8; i5 < 15; i5++) set(8, n - 15 + i5, bitKe(bits, i5));
      set(8, n - 8, true);
    };
    format(0);
    if (v >= 7) {
      var rv = v; for (var iv = 0; iv < 12; iv++) rv = (rv << 1) ^ ((rv >>> 11) * 0x1F25);
      var vb = (v << 12) | rv;
      for (var iv2 = 0; iv2 < 18; iv2++) { var bt = bitKe(vb, iv2), aa = n - 11 + iv2 % 3, bbb = Math.floor(iv2 / 3); set(aa, bbb, bt); set(bbb, aa, bt); }
    }
    var idx = 0;
    for (var kanan = n - 1; kanan >= 1; kanan -= 2) {
      if (kanan === 6) kanan = 5;
      for (var vert = 0; vert < n; vert++) for (var jj = 0; jj < 2; jj++) {
        var xx = kanan - jj, naik = ((kanan + 1) & 2) === 0, yy = naik ? n - 1 - vert : vert;
        if (!F[yy][xx]) { M[yy][xx] = idx < akhir.length * 8 ? bitKe(akhir[idx >>> 3], 7 - (idx & 7)) : false; idx++; }
      }
    }
    // --- pilih mask dengan penalti terkecil
    var fungsiMask = [
      function (x, y) { return (x + y) % 2 === 0; }, function (x, y) { return y % 2 === 0; }, function (x) { return x % 3 === 0; },
      function (x, y) { return (x + y) % 3 === 0; }, function (x, y) { return (Math.floor(x / 3) + Math.floor(y / 2)) % 2 === 0; },
      function (x, y) { return x * y % 2 + x * y % 3 === 0; }, function (x, y) { return (x * y % 2 + x * y % 3) % 2 === 0; },
      function (x, y) { return ((x + y) % 2 + x * y % 3) % 2 === 0; }
    ];
    var terapkan = function (m) { for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) if (!F[y][x] && fungsiMask[m](x, y)) M[y][x] = !M[y][x]; };
    var penalti = function () {
      var p = 0, gelap = 0, pola = [[1, 0, 1, 1, 1, 0, 1, 0, 0, 0, 0], [0, 0, 0, 0, 1, 0, 1, 1, 1, 0, 1]];
      for (var arah = 0; arah < 2; arah++) for (var i = 0; i < n; i++) {
        var run = 1, garis = [];
        for (var j = 0; j < n; j++) {
          var c = arah ? M[j][i] : M[i][j]; garis.push(c ? 1 : 0);
          if (j > 0) { var prev = arah ? M[j - 1][i] : M[i][j - 1]; if (c === prev) { run++; if (run === 5) p += 3; else if (run > 5) p++; } else run = 1; }
        }
        for (var s = 0; s + 11 <= n; s++) pola.forEach(function (pt) { for (var k = 0; k < 11; k++) if (garis[s + k] !== pt[k]) return; p += 40; });
      }
      for (var y = 0; y < n; y++) for (var x = 0; x < n; x++) {
        if (M[y][x]) gelap++;
        if (y < n - 1 && x < n - 1 && M[y][x] === M[y][x + 1] && M[y][x] === M[y + 1][x] && M[y][x] === M[y + 1][x + 1]) p += 3;
      }
      return p + Math.floor(Math.abs(gelap * 20 - n * n * 10) / (n * n)) * 10;
    };
    var terbaik = 0, minP = Infinity;
    for (var m = 0; m < 8; m++) { terapkan(m); format(m); var pp = penalti(); if (pp < minP) { minP = pp; terbaik = m; } terapkan(m); }
    terapkan(terbaik); format(terbaik);
    return { n: n, versi: v, m: M };
  }

  function svg(teks, px, tepi) {
    var q = buat(teks), t = tepi == null ? 4 : tepi, total = q.n + t * 2, d = '';
    for (var y = 0; y < q.n; y++) for (var x = 0; x < q.n; x++) if (q.m[y][x]) d += 'M' + (x + t) + ' ' + (y + t) + 'h1v1h-1z';
    return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ' + total + ' ' + total + '" width="' + (px || 160) + '" height="' + (px || 160) + '" shape-rendering="crispEdges" role="img" aria-label="QR verifikasi"><rect width="100%" height="100%" fill="#fff"/><path d="' + d + '" fill="#111"/></svg>';
  }
  function tabel(teks, sel) {
    var q = buat(teks), s = sel || 3, h = '<table cellpadding="0" cellspacing="0" style="border-collapse:collapse;border:' + (s * 4) + 'px solid #fff">';
    for (var y = 0; y < q.n; y++) {
      h += '<tr>';
      for (var x = 0; x < q.n; x++) { var c = q.m[y][x] ? '#111111' : '#ffffff'; h += '<td bgcolor="' + c + '" style="width:' + s + 'px;height:' + s + 'px;padding:0;background:' + c + '"></td>'; }
      h += '</tr>';
    }
    return h + '</table>';
  }
  return { buat: buat, svg: svg, tabel: tabel };
})();
