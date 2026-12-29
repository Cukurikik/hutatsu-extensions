// Extractor: Blogger Video Embed (www.blogger.com/video.g?token=...)
// Mengambil URL stream langsung googlevideo.com/videoplayback (itag 18/22/37 dll.)
// dari HTML embed Blogger tanpa melewati anti-bot atau DRM.

function getInfo() {
  return {
    id: 'blogger',
    name: 'Blogger Video',
    version: '1.0.0',
    hosts: ['www.blogger.com', 'blogger.com']
  };
}

function unescapeBlogger(s) {
  return String(s || '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/\\u003d/gi, '=')
    .replace(/\\u0026/gi, '&')
    .replace(/\\u003c/gi, '<')
    .replace(/\\u003e/gi, '>')
    .replace(/\\\//g, '/')
    .replace(/\\"/g, '"');
}

function qualityFromItag(itag) {
  var map = {
    18: '360p',
    22: '720p',
    37: '1080p',
    59: '480p',
    78: '480p'
  };
  return map[Number(itag)] || 'auto';
}

function extract(url, opts) {
  var hdrs = (opts && opts.headers) || {};
  return fetch(url, { headers: hdrs }).then(function (res) {
    if (!res || res.status < 200 || res.status >= 300) return [];
    var decoded = unescapeBlogger(res.body || '');
    var out = [];
    var seen = {};

    // Pola 1: {"itag":18,"url":"https://...googlevideo.com/videoplayback?..."}
    var reItag = /"itag"\s*:\s*(\d+)\s*,\s*"url"\s*:\s*"(https?:\/\/[^"]+googlevideo\.com\/videoplayback[^"]+)"/gi;
    var m;
    while ((m = reItag.exec(decoded)) !== null) {
      var u = m[2];
      if (!u || seen[u]) continue;
      seen[u] = true;
      out.push({
        url: u,
        quality: qualityFromItag(m[1]),
        container: 'mp4',
        headers: { 'Referer': 'https://www.blogger.com/' }
      });
    }

    // Pola 2 fallback: URL googlevideo langsung di array play_url
    if (!out.length) {
      var reUrl = /"(https?:\/\/[^"]+googlevideo\.com\/videoplayback[^"]+)"/gi;
      while ((m = reUrl.exec(decoded)) !== null) {
        var fu = m[1];
        if (!fu || seen[fu]) continue;
        seen[fu] = true;
        out.push({
          url: fu,
          quality: 'auto',
          container: 'mp4',
          headers: { 'Referer': 'https://www.blogger.com/' }
        });
      }
    }

    return out;
  });
}
