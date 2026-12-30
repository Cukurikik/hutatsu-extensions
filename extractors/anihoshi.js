// Extractor: AniHoshi Player Embed (play.anihoshi.tv/embed/...)
// Mengambil URL stream MP4/HLS langsung dari payload inline `const cfg = { audios: ... }`
// tanpa melewati DRM atau anti-bot.

function getInfo() {
  return {
    id: 'anihoshi',
    name: 'AniHoshi Player',
    version: '1.0.0',
    hosts: ['play.anihoshi.tv']
  };
}

function unescapeJsonUrl(s) {
  return String(s || '')
    .replace(/\\u0026/gi, '&')
    .replace(/\\\//g, '/');
}

function extract(url, opts) {
  var hdrs = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Referer': (opts && opts.referer) || 'https://miruro.ro/'
  };
  return fetch(url, { headers: hdrs }).then(function (res) {
    if (!res || res.status < 200 || res.status >= 300) return [];
    var body = unescapeJsonUrl(res.body || '');
    var out = [];
    var seen = {};
    var re = /"?url"?\s*:\s*"(https?:\/\/(?:cdn|stream|gd)\.anihoshi\.tv\/[^"]+)"/gi;
    var m;
    while ((m = re.exec(body)) !== null) {
      var streamUrl = m[1];
      if (!streamUrl || seen[streamUrl]) continue;
      seen[streamUrl] = true;
      var isHls = /\.m3u8/i.test(streamUrl);
      out.push({
        url: streamUrl,
        quality: 'auto',
        container: isHls ? 'hls' : 'mp4',
        headers: { 'Referer': 'https://play.anihoshi.tv/' }
      });
    }
    return out;
  });
}
