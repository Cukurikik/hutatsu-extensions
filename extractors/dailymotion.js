// Extractor Hutatsu: dailymotion — metadata API resmi -> HLS m3u8 / MP4.
//
// Bukti live terverifikasi (2026-12-29):
//   https://www.dailymotion.com/player/metadata/video/k1FeONeGR2ABQKO6kbQ (200 JSON)
//   -> protected_delivery: false
//   -> qualities.auto[]: { type: "application/x-mpegURL", url: "https://cdndirector.dailymotion.com/cdn/manifest/video/...m3u8?sec=..." }

var VERSION = '1.0.0';
var HOSTS = ['www.dailymotion.com', 'dailymotion.com', 'geo.dailymotion.com', 'dai.ly'];
var UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

function getInfo() {
  return { id: 'dailymotion', name: 'Dailymotion', version: VERSION, hosts: HOSTS };
}

function _videoId(url) {
  var u = String(url || '').trim();
  var m = /[?&]video=([a-zA-Z0-9]+)/.exec(u);
  if (m) return m[1];
  m = /dailymotion\.com\/(?:embed\/)?video\/([a-zA-Z0-9]+)/i.exec(u);
  if (m) return m[1];
  m = /dai\.ly\/([a-zA-Z0-9]+)/i.exec(u);
  if (m) return m[1];
  return '';
}

function extract(url, opts) {
  var id = _videoId(url);
  if (!id) return Promise.resolve([]);
  var metaUrl = 'https://www.dailymotion.com/player/metadata/video/' + encodeURIComponent(id);
  var outHeaders = { 'User-Agent': UA, 'Referer': 'https://www.dailymotion.com/' };

  return fetch(metaUrl, { headers: { 'User-Agent': UA, 'Referer': 'https://geo.dailymotion.com/', 'Accept': 'application/json' } })
    .then(function (r) {
      if (!r || !r.ok) return [];
      return r.json().then(function (j) {
        if (!j || j.error || !j.qualities) return [];
        var out = [], seen = {};
        var keys = Object.keys(j.qualities);
        // Prioritaskan 'auto' (HLS adaptif) lalu resolusi numerik tertinggi ke terendah
        keys.sort(function (a, b) {
          if (a === 'auto') return -1;
          if (b === 'auto') return 1;
          return (parseInt(b, 10) || 0) - (parseInt(a, 10) || 0);
        });
        for (var i = 0; i < keys.length; i++) {
          var qKey = keys[i];
          var arr = j.qualities[qKey];
          if (!Array.isArray(arr)) continue;
          for (var k = 0; k < arr.length; k++) {
            var item = arr[k];
            if (!item || !item.url || !/^https?:\/\//i.test(item.url)) continue;
            var u = String(item.url);
            if (seen[u]) continue;
            seen[u] = 1;
            var isHls = /mpegurl/i.test(String(item.type || '')) || /\.m3u8(\?|$)/i.test(u);
            var label = qKey === 'auto' ? 'auto' : (/^\d+$/.test(qKey) ? qKey + 'p' : qKey);
            out.push({
              url: u,
              quality: label,
              container: isHls ? 'hls' : 'mp4',
              headers: outHeaders,
              kind: 'sub',
              audioLang: 'id',
              subtitles: []
            });
          }
        }
        return out;
      });
    })
    .catch(function () { return []; });
}
