/* ==========================================================================
   PrivatKu · Templat kwitansi (BERSAMA)
   Satu templat untuk PDF server (HTML → PDF di GAS, QR sebagai tabel) dan
   tampilan cetak di peramban (QR sebagai SVG). Tata letak memakai tabel agar
   konverter PDF Google merendernya sama.
   ========================================================================== */
var CC = (typeof CC !== 'undefined' && CC) || {};
CC.A = CC.A || {};                                   // aman walau urutan berkas di editor GAS berbeda
CC.daftar = CC.daftar || function (nama, def) { def.nama = nama; CC.A[nama] = def; };
CC.STAF = CC.STAF || ['operator', 'admin'];
CC.SEMUA = CC.SEMUA || ['operator', 'admin', 'murid', 'orang_tua'];
CC.kwitansiHTML = function (d, opsi) {
  opsi = opsi || {};
  var e = CC.esc, rp = CC.rupiah;
  var qr = opsi.qr === 'tabel' ? CC.QR.tabel(d.url_cek || d.kode, 2) : CC.QR.svg(d.url_cek || d.kode, 120, 2);
  var baris = d.item.map(function (i) {
    return '<tr><td style="padding:10px 12px;border-bottom:1px solid #E5EEEA;font-size:13px;color:#1E1E1E">' + e(i.nama) +
      (i.potongan ? '<br><span style="color:#2E9E6B;font-size:11px">Potongan ' + e(rp(i.potongan)) + ' dari ' + e(rp(i.nominal_asal)) + '</span>' : '') +
      '</td><td style="padding:10px 12px;border-bottom:1px solid #E5EEEA;font-size:13px;text-align:right;white-space:nowrap;color:#1E1E1E">' + e(rp(i.nominal)) + '</td></tr>';
  }).join('');
  var logo = d.logo ? '<img src="' + e(d.logo) + '" width="44" height="44" style="border-radius:12px;display:block" alt="">' :
    '<div style="width:44px;height:44px;border-radius:12px;background:#111111;color:#ffffff;font-size:22px;font-weight:700;line-height:44px;text-align:center">' + e(String(d.bimbel || 'P').charAt(0).toUpperCase()) + '</div>';
  return '<div style="font-family:Poppins,Arial,Helvetica,sans-serif;color:#1E1E1E;max-width:640px;margin:0 auto;background:#ffffff">' +
    '<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse"><tr>' +
    '<td style="padding:0 0 18px 0;vertical-align:middle;width:56px">' + logo + '</td>' +
    '<td style="padding:0 0 18px 12px;vertical-align:middle"><div style="font-size:18px;font-weight:700">' + e(d.bimbel) + '</div>' +
    '<div style="font-size:11px;color:#6B6B6B">' + e(d.alamat || '') + (d.wa ? ' · WA ' + e(d.wa) : '') + '</div></td>' +
    '<td style="padding:0 0 18px 0;vertical-align:middle;text-align:right"><div style="display:inline-block;background:#CFE8DF;border-radius:999px;padding:6px 14px;font-size:12px;font-weight:600;color:#1E4D3C">LUNAS ✓</div></td>' +
    '</tr></table>' +
    '<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;background:#FBE5A8;border-radius:18px"><tr>' +
    '<td style="padding:18px 20px"><div style="font-size:11px;color:#5A4A1A;letter-spacing:.08em;text-transform:uppercase">Kwitansi Pembayaran</div>' +
    '<div style="font-size:20px;font-weight:700;margin-top:2px">' + e(d.no) + '</div>' +
    '<div style="font-size:12px;color:#5A4A1A;margin-top:4px">Diverifikasi ' + e(CC.tglIndo(d.tanggal, true)) + ' · transfer ' + e(CC.tglIndo(d.tanggal_bayar)) + '</div></td>' +
    '<td style="padding:18px 20px;text-align:right;vertical-align:bottom"><div style="font-size:11px;color:#5A4A1A">Total</div><div style="font-size:24px;font-weight:700">' + e(rp(d.total)) + '</div></td>' +
    '</tr></table>' +
    '<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:18px"><tr>' +
    '<td style="font-size:12px;color:#6B6B6B;padding:0 0 4px 0">Diterima dari</td><td style="font-size:12px;color:#6B6B6B;text-align:right;padding:0 0 4px 0">Kelas</td></tr><tr>' +
    '<td style="font-size:15px;font-weight:600">' + e(d.siswa) + '</td><td style="font-size:15px;font-weight:600;text-align:right">' + e(d.kelas || '-') + '</td></tr></table>' +
    '<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:16px;border:1px solid #E5EEEA;border-radius:14px">' +
    '<tr><td style="padding:10px 12px;background:#F1F8F5;font-size:11px;color:#6B6B6B;text-transform:uppercase;letter-spacing:.06em">Rincian</td><td style="padding:10px 12px;background:#F1F8F5;font-size:11px;color:#6B6B6B;text-align:right;text-transform:uppercase;letter-spacing:.06em">Jumlah</td></tr>' +
    baris +
    '<tr><td style="padding:10px 12px;font-size:13px;font-weight:600">Total tagihan</td><td style="padding:10px 12px;font-size:13px;font-weight:600;text-align:right">' + e(rp(d.total)) + '</td></tr>' +
    '<tr><td style="padding:0 12px 10px;font-size:12px;color:#6B6B6B">Dibayar (transfer)</td><td style="padding:0 12px 10px;font-size:12px;color:#6B6B6B;text-align:right">' + e(rp(d.dibayar)) + '</td></tr>' +
    (d.kelebihan ? '<tr><td style="padding:0 12px 10px;font-size:12px;color:#6B6B6B">Kelebihan bayar (dicatat)</td><td style="padding:0 12px 10px;font-size:12px;color:#6B6B6B;text-align:right">' + e(rp(d.kelebihan)) + '</td></tr>' : '') +
    '</table>' +
    '<table width="100%" cellpadding="0" cellspacing="0" style="border-collapse:collapse;margin-top:18px"><tr>' +
    '<td style="vertical-align:middle;width:130px">' + qr + '</td>' +
    '<td style="vertical-align:middle;padding-left:14px;font-size:11px;color:#6B6B6B;line-height:1.5">Pindai QR untuk memeriksa keaslian kwitansi.<br>Kode verifikasi: <b style="color:#1E1E1E;font-family:monospace">' + e(d.kode) + '</b>' +
    '<br>Diverifikasi oleh: ' + e(d.verifikator || '-') + '<br>Dokumen ini dibuat otomatis oleh sistem dan sah tanpa tanda tangan.</td>' +
    '</tr></table></div>';
};
