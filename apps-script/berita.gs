/**
 * Berita terkini untuk Studio (v7.0).
 * Dipanggil studio lewat:  <URL web app>?aksi=berita
 * Membalas JSON: {ok:true, items:[{judul, ringkas, sumber}]}
 *
 * CARA PASANG
 * 1. Tempel seluruh isi file ini di proyek Apps Script yang sama dengan webhook,
 *    sebagai file baru (misalnya "berita").
 * 2. Kalau proyekmu SUDAH punya fungsi doGet(e): tambahkan dua baris ini di paling atas isinya:
 *      if (e && e.parameter && e.parameter.aksi === 'berita') return ambilBerita_();
 *    Kalau BELUM punya doGet: hapus tanda komentar pada fungsi doGet di bagian bawah file ini.
 * 3. Deploy > Kelola deployment > Edit (ikon pensil) > Versi: Versi baru > Deploy.
 *    (URL web app tetap sama.)
 */

var SUMBER_BERITA = [
  { nama: 'Antara', url: 'https://www.antaranews.com/rss/terkini.xml' },
  { nama: 'CNBC Indonesia', url: 'https://www.cnbcindonesia.com/news/rss' },
  { nama: 'Google News', url: 'https://news.google.com/rss?hl=id&gl=ID&ceid=ID:id' }
];
var MAKS_PER_SUMBER = 5;

function ambilBerita_() {
  var items = [];
  SUMBER_BERITA.forEach(function (s) {
    try {
      var res = UrlFetchApp.fetch(s.url, { muteHttpExceptions: true, followRedirects: true });
      if (res.getResponseCode() !== 200) return;
      var doc = XmlService.parse(res.getContentText());
      var channel = doc.getRootElement().getChild('channel');
      if (!channel) return;
      channel.getChildren('item').slice(0, MAKS_PER_SUMBER).forEach(function (it) {
        var judul = bersih_(it.getChildText('title'));
        if (!judul) return;
        var sumber = s.nama;
        if (s.nama === 'Google News') {          // judul Google News berakhiran " - Nama Media"
          var m = judul.match(/^(.*) - ([^-]+)$/);
          if (m) { judul = m[1]; sumber = m[2].trim(); }
        }
        var ringkas = bersih_(it.getChildText('description'));
        if (ringkas.indexOf(judul) === 0 || ringkas.length < 20) ringkas = '';
        items.push({ judul: judul, ringkas: ringkas.slice(0, 400), sumber: sumber });
      });
    } catch (err) { /* sumber ini dilewati */ }
  });
  var out = items.length
    ? { ok: true, items: items.slice(0, 12) }
    : { ok: false, pesan: 'semua sumber berita gagal dibaca' };
  return ContentService.createTextOutput(JSON.stringify(out)).setMimeType(ContentService.MimeType.JSON);
}

function bersih_(t) {
  return String(t || '').replace(/<[^>]*>/g, ' ').replace(/&nbsp;/g, ' ').replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/\s+/g, ' ').trim();
}

// Hapus tanda komentar bila proyek belum punya doGet:
// function doGet(e) {
//   if (e && e.parameter && e.parameter.aksi === 'berita') return ambilBerita_();
//   return ContentService.createTextOutput('ok');
// }
