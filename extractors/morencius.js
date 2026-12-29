// Extractor Hutatsu: morencius — unpack Dean Edwards p,a,c,k,e,d -> HLS master.m3u8.
//
// Bukti live terverifikasi (2026-12-29):
//   - rebahinlk21.lol film -> <iframe src="https://morencius.com/embed/tmd99sai1nyq">
//   - GET https://morencius.com/embed/tmd99sai1nyq (200 HTML, Referer: https://rebahinlk21.lol/)
//     memuat script ter-pack eval(function(p,a,c,k,e,d){...})
//     yang setelah di-unpack murni ES5 (tanpa eval) menghasilkan:
//     var links={"hls2":"https://.../master.m3u8?t=...&s=...&e=..."}
//   - GET master.m3u8 -> HTTP 200 #EXTM3U (terverifikasi pada tmd99sai1nyq & 4i6rxjzjn6k3)

var VERSION = '1.0.0';
var HOSTS = ['morencius.com', 'www.morencius.com'];
var UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';
var BASE62 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ';

function getInfo() {
  return { id: 'morencius', name: 'Morencius HLS', version: VERSION, hosts: HOSTS };
}

function _origin(u) {
  var m = /^(https?:\/\/[^/]+)/i.exec(String(u || ''));
  return m ? m[1] : 'https://morencius.com';
}

function _encodeBase(n, base) {
  var num = parseInt(n, 10);
  var b = parseInt(base, 10);
  if (!b || b < 2 || b > BASE62.length) return String(num);
  if (!num) return '0';
  var out = '';
  while (num > 0) {
    out = BASE62.charAt(num % b) + out;
    num = Math.floor(num / b);
  }
  return out;
}

function _unescapeJs(s) {
  return String(s || '')
    .replace(/\\'/g, "'")
    .replace(/\\"/g, '"')
    .replace(/\\\//g, '/')
    .replace(/\\\\/g, '\\');
}

function _unpackPacked(html) {
  var s = String(html || '');
  var re = /eval\(function\(p,a,c,k,e,d\)\{[\s\S]*?\}\('((?:\\'|[^'])*)',\s*(\d+),\s*(\d+),\s*'((?:\\'|[^'])*)'\.split\('\|'\)/g;
  var out = [];
  var m;
  while ((m = re.exec(s)) !== null) {
    var payload = _unescapeJs(m[1]);
    var radix = parseInt(m[2], 10);
    var count = parseInt(m[3], 10);
    var dict = m[4].split('|');
    if (!radix || !count || count > 20000) continue;
    for (var c = count - 1; c >= 0; c--) {
      if (dict[c]) {
        var token = _encodeBase(c, radix);
        payload = payload.replace(new RegExp('\\b' + token + '\\b', 'g'), dict[c]);
      }
    }
    out.push(payload);
  }
  return out.join('\n');
}

function _extractM3u8(text) {
  var s = String(text || '').replace(/\\\//g, '/');
  var out = [];
  var seen = {};

  function add(u) {
    var clean = String(u || '').trim();
    if (!clean || !/^https?:\/\//i.test(clean)) return;
    if (seen[clean]) return;
    seen[clean] = 1;
    out.push(clean);
  }

  var lm = /var\s+links\s*=\s*\{([^}]+)\}/i.exec(s);
  if (lm) {
    var order = ['hls4', 'hls3', 'hls2', 'hls'];
    for (var i = 0; i < order.length; i++) {
      var re = new RegExp('["\']' + order[i] + '["\']\\s*:\\s*["\']([^"\']+\\.m3u8[^"\']*)["\']', 'i');
      var m = re.exec(lm[1]);
      if (m && m[1]) add(m[1]);
    }
  }

  var re2 = /https?:\/\/[^"'<>\s]+\.m3u8[^"'<>\s]*/gi;
  var m2;
  while ((m2 = re2.exec(s)) !== null) add(m2[0]);
  return out;
}

function extract(url, opts) {
  var target = String(url || '').trim();
  if (!/^https?:\/\//i.test(target)) return Promise.resolve([]);
  var origin = _origin(target);
  var reqHeaders = {
    'User-Agent': UA,
    'Referer': (opts && opts.headers && opts.headers.Referer) ? opts.headers.Referer : origin + '/'
  };
  var outHeaders = {
    'User-Agent': UA,
    'Referer': origin + '/',
    'Origin': origin
  };

  return fetch(target, { headers: reqHeaders })
    .then(function (r) {
      if (!r || !r.ok) return [];
      return r.text().then(function (html) {
        if (!html) return [];
        var direct = _extractM3u8(html);
        var unpacked = _unpackPacked(html);
        var urls = direct.concat(_extractM3u8(unpacked));
        var out = [];
        var seen = {};
        for (var i = 0; i < urls.length; i++) {
          var u = urls[i];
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
    })
    .catch(function () { return []; });
}
