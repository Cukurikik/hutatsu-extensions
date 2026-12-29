// Extractor Hutatsu: mp4upload — embed MP4Upload -> direct <video src=".../video.mp4">.
//
// Bukti live terverifikasi (2026-12-29):
//   https://www.mp4upload.com/embed-n12auwjpe0st.html (200, 28738 B)
//   -> <video src="https://a2.mp4upload.com:183/d/.../video.mp4" ...>

var VERSION = '1.0.0';
var HOSTS = ['www.mp4upload.com', 'mp4upload.com'];
var UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

function getInfo() {
  return { id: 'mp4upload', name: 'MP4Upload', version: VERSION, hosts: HOSTS };
}

function _embedUrl(url) {
  var u = String(url || '').trim();
  if (/\/embed-[a-z0-9]+\.html/i.test(u)) return u;
  var m = /mp4upload\.com\/([a-z0-9]+)(?:\.html)?/i.exec(u);
  if (m) return 'https://www.mp4upload.com/embed-' + m[1] + '.html';
  return u;
}

function extract(url, opts) {
  var target = _embedUrl(url);
  if (!/^https?:\/\//i.test(target)) return Promise.resolve([]);
  var referer = (opts && opts.headers && opts.headers.Referer) ? opts.headers.Referer : 'https://www.mp4upload.com/';
  var outHeaders = { 'User-Agent': UA, 'Referer': 'https://www.mp4upload.com/' };

  return fetch(target, { headers: { 'User-Agent': UA, 'Referer': referer } }).then(function (r) {
    if (!r || !r.ok) return [];
    return r.text().then(function (html) {
      var s = String(html || '');
      var out = [], seen = {};
      function add(u) {
        if (!u || !/^https?:\/\//i.test(u)) return;
        if (seen[u]) return;
        seen[u] = 1;
        out.push({
          url: u,
          quality: 'auto',
          container: 'mp4',
          headers: outHeaders,
          kind: 'sub',
          audioLang: 'id',
          subtitles: []
        });
      }
      var m = /<video[^>]+src=["'](https?:\/\/[^"']+\.mp4[^"']*)["']/i.exec(s);
      if (m && m[1]) add(m[1]);
      if (!out.length) {
        var m2 = /https?:\/\/[a-z0-9.-]*mp4upload\.com(?::\d+)?\/d\/[^"'<>\s]+\.mp4/i.exec(s);
        if (m2 && m2[0]) add(m2[0]);
      }
      return out;
    });
  }).catch(function () { return []; });
}
