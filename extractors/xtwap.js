// Extractor Hutatsu: xtwap — play.xtwap.top (dipakai animeindo) -> direct HLS index.m3u8.
//
// Bukti live terverifikasi (2026-12-29):
//   https://play.xtwap.top/hls.php?link=... (200, 2385 B)
//   -> https://hls.xtwap.top/video/data/.../index.m3u8

var VERSION = '1.0.0';
var HOSTS = ['play.xtwap.top'];
var UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

function getInfo() {
  return { id: 'xtwap', name: 'Xtwap HLS', version: VERSION, hosts: HOSTS };
}

function extract(url, opts) {
  var target = String(url || '').trim();
  if (!/^https?:\/\//i.test(target)) return Promise.resolve([]);
  var referer = (opts && opts.headers && opts.headers.Referer) ? opts.headers.Referer : 'https://anime-indo.lol/';
  var outHeaders = { 'User-Agent': UA, 'Referer': 'https://play.xtwap.top/' };

  return fetch(target, { headers: { 'User-Agent': UA, 'Referer': referer } }).then(function (r) {
    if (!r || !r.ok) return [];
    return r.text().then(function (html) {
      var s = String(html || '').replace(/\\\//g, '/').replace(/&amp;/g, '&');
      var out = [], seen = {};
      var re = /https?:\/\/[^"'<>\s\\]+\.m3u8[^"'<>\s\\]*/gi, m;
      while ((m = re.exec(s)) !== null) {
        var u = m[0];
        if (seen[u]) continue;
        seen[u] = 1;
        out.push({
          url: u,
          quality: 'auto',
          container: 'hls',
          headers: outHeaders,
          kind: 'sub',
          audioLang: 'id',
          subtitles: []
        });
      }
      return out;
    });
  }).catch(function () { return []; });
}
