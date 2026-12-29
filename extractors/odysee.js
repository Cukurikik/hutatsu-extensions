// Extractor Hutatsu: odysee — embed Odysee -> stream MP4/HLS player.odycdn.com.
//
// Bukti live terverifikasi (2026-12-29):
//   https://odysee.com/%24/embed/%40sgeafd%3A6%2FAX-renegade-ep-173-indo%3Ac?... (200, 15517 B)
//   -> https://player.odycdn.com/api/v3/streams/free/.../*.mp4

var VERSION = '1.0.0';
var HOSTS = ['odysee.com'];
var UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

function getInfo() {
  return { id: 'odysee', name: 'Odysee', version: VERSION, hosts: HOSTS };
}

function _decodeEntities(s) {
  return String(s || '')
    .replace(/&amp;/g, '&')
    .replace(/&#0?38;/g, '&')
    .replace(/\\u0026/g, '&')
    .replace(/\\\//g, '/');
}

function extract(url, opts) {
  var target = String(url || '').trim();
  if (!/^https?:\/\//i.test(target)) return Promise.resolve([]);
  var referer = (opts && opts.headers && opts.headers.Referer) ? opts.headers.Referer : 'https://odysee.com/';
  var outHeaders = { 'User-Agent': UA, 'Referer': 'https://odysee.com/' };

  return fetch(target, { headers: { 'User-Agent': UA, 'Referer': referer } }).then(function (r) {
    if (!r || !r.ok) return [];
    return r.text().then(function (html) {
      var s = _decodeEntities(html);
      var out = [], seen = {};
      function add(u) {
        if (!u || !/^https?:\/\//i.test(u)) return;
        var clean = u.replace(/["'<>\\]+$/, '');
        if (seen[clean]) return;
        seen[clean] = 1;
        out.push({
          url: clean,
          quality: 'auto',
          container: /\.m3u8(\?|$)/i.test(clean) ? 'hls' : 'mp4',
          headers: outHeaders,
          kind: 'sub',
          audioLang: 'id',
          subtitles: []
        });
      }
      var re = /https?:\/\/player\.odycdn\.com\/api\/[^"'<>\s]+?\.(?:m3u8|mp4)(?:\?[^"'<>\s]*)?/gi, m;
      while ((m = re.exec(s)) !== null) add(m[0]);
      if (!out.length) {
        var re2 = /<source[^>]+src=["']([^"']+\.(?:m3u8|mp4)[^"']*)["']/gi;
        while ((m = re2.exec(s)) !== null) add(m[1]);
      }
      return out;
    });
  }).catch(function () { return []; });
}
