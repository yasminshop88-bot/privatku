/* PrivatKu · grafik SVG buatan sendiri (tanpa pustaka): radar, garis tren, batang horizontal.
   Hanya memakai palet kartu pastel + warna status (PRD 7.7). */
var Grafik = {
  radar: function (data, opsi) {
    opsi = opsi || {};
    var n = data.length; if (n < 3) return Grafik.batang(data, opsi);
    var W = 340, H = 300, cx = W / 2, cy = H / 2 + 6, R = 104, ambang = opsi.ambang || 60, s = '';
    var titik = function (i, v) { var a = -Math.PI / 2 + i * 2 * Math.PI / n, r = R * v / 100; return [cx + r * Math.cos(a), cy + r * Math.sin(a)]; };
    [25, 50, 75, 100].forEach(function (lv) { s += '<polygon points="' + data.map(function (d, i) { return titik(i, lv).join(','); }).join(' ') + '" fill="' + (lv === 100 ? '#F5FAF8' : 'none') + '" stroke="#DCE7E2" stroke-width="1"/>'; });
    s += '<polygon points="' + data.map(function (d, i) { return titik(i, ambang).join(','); }).join(' ') + '" fill="none" stroke="#D9534F" stroke-width="1" stroke-dasharray="3 3" opacity=".6"/>';
    data.forEach(function (d, i) { var p = titik(i, 100); s += '<line x1="' + cx + '" y1="' + cy + '" x2="' + p[0] + '" y2="' + p[1] + '" stroke="#DCE7E2"/>'; });
    s += '<polygon points="' + data.map(function (d, i) { return titik(i, d.persen).join(','); }).join(' ') + '" fill="#CFE8DF" fill-opacity=".55" stroke="#111" stroke-width="2" stroke-linejoin="round"/>';
    data.forEach(function (d, i) {
      var p = titik(i, d.persen), l = titik(i, 122), lemah = d.persen < ambang;
      s += '<circle cx="' + p[0] + '" cy="' + p[1] + '" r="4.5" fill="' + (lemah ? '#D9534F' : '#111') + '" stroke="#fff" stroke-width="1.5"/>';
      var anchor = Math.abs(l[0] - cx) < 8 ? 'middle' : l[0] > cx ? 'start' : 'end';
      s += '<text x="' + l[0] + '" y="' + (l[1] + 4) + '" text-anchor="' + anchor + '" style="font-size:11.5px;font-weight:500;fill:' + (lemah ? '#B3332F' : '#1E1E1E') + '">' + esc(d.tag) + ' (' + d.persen + '%)</text>';
    });
    return '<div class="grafik"><svg viewBox="-40 0 ' + (W + 80) + ' ' + H + '" role="img" aria-label="Peta kekuatan per sub-bab">' + s + '</svg></div>';
  },
  batang: function (data, opsi) {
    opsi = opsi || {}; var ambang = opsi.ambang || 60;
    return '<div class="bar-tag">' + data.map(function (d) {
      var lemah = d.persen < ambang;
      return '<div class="b"><div class="baris antara"><b>' + esc(d.tag) + '</b><span class="mono" style="color:' + (lemah ? 'var(--danger-teks)' : 'var(--success-teks)') + ';font-weight:500">' + (lemah ? '▼ ' : '▲ ') + d.persen + '%</span></div>' +
        '<div class="progres abu ' + (lemah ? 'merah' : 'hijau') + '" role="progressbar" aria-valuenow="' + d.persen + '" aria-valuemin="0" aria-valuemax="100" aria-label="' + esc(d.tag) + '"><i style="width:' + d.persen + '%"></i></div></div>';
    }).join('') + '</div>';
  },
  garis: function (data, opsi) {
    opsi = opsi || {};
    if (!data.length) return '';
    var W = 640, H = 220, pl = 34, pr = 14, pt = 14, pb = 30, w = W - pl - pr, h = H - pt - pb;
    var min = Math.max(0, Math.floor((Math.min.apply(null, data.map(function (d) { return d.skor; })) - 10) / 20) * 20), max = 100;
    var x = function (i) { return pl + (data.length === 1 ? w / 2 : i * w / (data.length - 1)); }, y = function (v) { return pt + h - (v - min) / (max - min) * h; };
    var s = '';
    for (var g = min; g <= max; g += 20) s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(g) + '" y2="' + y(g) + '" stroke="#E2ECE7"/><text x="' + (pl - 8) + '" y="' + (y(g) + 4) + '" text-anchor="end">' + g + '</text>';
    if (opsi.ambang) s += '<line x1="' + pl + '" x2="' + (W - pr) + '" y1="' + y(opsi.ambang) + '" y2="' + y(opsi.ambang) + '" stroke="#D9534F" stroke-dasharray="4 4" opacity=".55"/>';
    var jalur = data.map(function (d, i) { return (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(d.skor).toFixed(1); }).join(' ');
    s += '<path d="' + jalur + ' L' + x(data.length - 1) + ' ' + (pt + h) + ' L' + x(0) + ' ' + (pt + h) + 'Z" fill="#CFE8DF" fill-opacity=".4"/>';
    s += '<path d="' + jalur + '" fill="none" stroke="#111" stroke-width="2.2" stroke-linejoin="round" stroke-linecap="round"/>';
    var langkah = Math.ceil(data.length / 10);
    data.forEach(function (d, i) {
      s += '<circle cx="' + x(i) + '" cy="' + y(d.skor) + '" r="4.5" fill="#111" stroke="#fff" stroke-width="1.5"><title>' + esc(d.judul + ' · ' + CC.tglIndo(d.tanggal) + ' · ' + d.skor) + '</title></circle>';
      if (i % langkah === 0 || i === data.length - 1) s += '<text x="' + x(i) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(opsi.label ? opsi.label(d, i) : 'T' + (i + 1)) + '</text>';
    });
    return '<div class="grafik"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Tren nilai dari tes ke tes">' + s + '</svg></div>';
  },
  kolom: function (data, opsi) {               // batang vertikal sederhana (rekap pemasukan)
    opsi = opsi || {};
    var W = 640, H = 200, pl = 8, pb = 26, maks = Math.max.apply(null, data.map(function (d) { return d.nilai; }).concat([1])), bw = (W - pl * 2) / data.length;
    var s = data.map(function (d, i) {
      var h = (H - pb - 10) * d.nilai / maks, x = pl + i * bw + bw * .18;
      return '<rect x="' + x + '" y="' + (H - pb - h) + '" width="' + (bw * .64) + '" height="' + Math.max(h, d.nilai ? 2 : 0) + '" rx="8" fill="' + (d.sorot ? '#111' : '#CFE8DF') + '"><title>' + esc(d.label + ': ' + (opsi.format ? opsi.format(d.nilai) : d.nilai)) + '</title></rect>' +
        '<text x="' + (x + bw * .32) + '" y="' + (H - 8) + '" text-anchor="middle">' + esc(d.label.slice(0, 3)) + '</text>';
    }).join('');
    return '<div class="grafik"><svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="' + esc(opsi.aria || 'Grafik batang') + '">' + s + '</svg></div>';
  }
};
