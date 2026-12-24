/* PrivatKu · titik mulai. Mode demo memuat logika bersama + adaptor peramban lebih dulu. */
(function () {
  var V = '1.0.0';
  function muatBerurutan(daftar) {
    return new Promise(function (ok, gagal) {
      var sisa = daftar.length;
      daftar.forEach(function (src) {
        var s = document.createElement('script'); s.src = src + '?v=' + V; s.async = false;   // unduh paralel, jalan berurutan
        s.onload = function () { if (--sisa === 0) ok(); };
        s.onerror = function () { gagal(new Error('Gagal memuat ' + src)); };
        document.body.appendChild(s);
      });
    });
  }
  if (MODE_DEMO) {
    muatBerurutan(['01-skema', '10-akun', '20-belajar', '30-tes', '40-analitik', '50-jadwal', '60-tagihan', '70-sistem', '90-contoh'].map(function (f) { return './js/logika/' + f + '.js'; }).concat(['./js/demo.js']))
      .then(function () { Aplikasi.mulai(); }, function (e) { document.getElementById('app').innerHTML = '<div class="layar-masuk"><div class="kartu-masuk"><div class="galat-hal">' + e.message + '</div></div></div>'; });
  } else Aplikasi.mulai();
})();
