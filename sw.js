/* PrivatKu · service worker: aset statis cache-dulu + segarkan di latar; navigasi jaringan-dulu dengan cadangan offline.
   API Google Apps Script TIDAK PERNAH di-cache. Naikkan VERSI setiap rilis. */
var VERSI = 'privatku-1.0.0';
var ASET = ['./', './index.html', './manifest.json', './css/app.css?v=1.0.0', './fonts/poppins-400.woff', './fonts/poppins-500.woff', './fonts/poppins-700.woff', './icons/icon-192.png', './icons/favicon.png',
  './js/config.js?v=1.0.0', './js/ikon.js?v=1.0.0', './js/bersama/00-inti.js?v=1.0.0', './js/bersama/80-qr.js?v=1.0.0', './js/bersama/85-kwitansi.js?v=1.0.0', './js/inti.js?v=1.0.0', './js/grafik.js?v=1.0.0', './js/xlsx.js?v=1.0.0',
  './js/hal-masuk.js?v=1.0.0', './js/hal-beranda.js?v=1.0.0', './js/hal-kelas.js?v=1.0.0', './js/hal-tes.js?v=1.0.0', './js/hal-progres.js?v=1.0.0', './js/hal-jadwal.js?v=1.0.0', './js/hal-tagihan.js?v=1.0.0', './js/hal-akun.js?v=1.0.0', './js/mulai.js?v=1.0.0'];
self.addEventListener('install', function (e) { e.waitUntil(caches.open(VERSI).then(function (c) { return c.addAll(ASET); }).catch(function () { })); self.skipWaiting(); });
self.addEventListener('activate', function (e) { e.waitUntil(caches.keys().then(function (k) { return Promise.all(k.filter(function (x) { return x !== VERSI; }).map(function (x) { return caches.delete(x); })); })); self.clients.claim(); });
self.addEventListener('fetch', function (e) {
  var u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin) return;           // GAS, YouTube, dll. langsung ke jaringan
  if (e.request.mode === 'navigate') {
    e.respondWith(fetch(e.request).then(function (r) { var c = r.clone(); caches.open(VERSI).then(function (x) { x.put('./index.html', c); }); return r; }).catch(function () { return caches.match('./index.html'); }));
    return;
  }
  e.respondWith(caches.match(e.request).then(function (hit) {
    var jaringan = fetch(e.request).then(function (r) { if (r.ok) { var c = r.clone(); caches.open(VERSI).then(function (x) { x.put(e.request, c); }); } return r; }).catch(function () { return hit; });
    return hit || jaringan;
  }));
});
