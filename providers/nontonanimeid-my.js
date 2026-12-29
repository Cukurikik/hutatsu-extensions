// Hutatsu provider: nontonanimeid-my - https://www.nontonanimeid.my.id
// Struktur DOM terverifikasi 2026-12-29:
//   Kartu: <article class="anime-card"> ... <a href="..."> ... <img src="...">
//   Search: GET /search?q=<query>

var SOURCE_ID = 'nontonanimeid-my';
var TYPE = 'anime';
var VERSION = '1.0.0';
var BASE = 'https://www.nontonanimeid.my.id';
var UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';

function _get(url) {
  return fetch(url, { headers: { 'User-Agent': UA, Referer: BASE + '/' } }).then(function (r) {
    if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + url);
    return r.text();
  });
}

function _parseCards(html) {
  var items = [];
  var seen = {};
  var clean = String(html || '').replace(/<script[\s\S]*?<\/script>/gi, '');
  var re = /<article[^>]*class="[^"]*anime-card[^"]*"[^>]*>([\s\S]*?)<\/article>/gi;
  var m;
  while ((m = re.exec(clean)) !== null) {
    var block = m[1];
    var hm = block.match(/<a[^>]*href="([^"]+)"/i);
    if (!hm) continue;
    var url = absUrl(BASE, hm[1]);
    if (seen[url]) continue;
    seen[url] = true;
    var tm = block.match(/<(?:h[1-6]|div)[^>]*class="[^"]*(?:title|name)[^"]*"[^>]*>([\s\S]*?)<\/(?:h[1-6]|div)>/i)
      || block.match(/title="([^"]+)"/i)
      || block.match(/alt="([^"]+)"/i);
    var title = tm ? htmlText(tm[1]) : '';
    if (!title) continue;
    var im = block.match(/<img[^>]+(?:data-src|src)="([^"]+)"/i);
    var cover = im ? absUrl(BASE, im[1]) : '';
    items.push({ id: url, title: title, url: url, cover: cover, type: TYPE, sourceId: SOURCE_ID });
  }
  return items;
}

function _parseEpisodes(html, baseUrl) {
  var eps = [];
  var seen = {};
  var re = /<a[^>]*href="([^"]*(?:episode|ep-|watch)[^"]*)"[^>]*>([\s\S]*?)<\/a>/gi;
  var m;
  while ((m = re.exec(html)) !== null) {
    var url = absUrl(baseUrl, m[1]);
    if (seen[url]) continue;
    seen[url] = true;
    var title = htmlText(m[2]) || 'Episode';
    eps.push({ id: url, title: title, url: url, number: eps.length + 1 });
  }
  return eps;
}

function getInfo() {
  return {
    name: 'NontonAnimeID (my.id)',
    lang: 'id',
    baseUrl: BASE,
    mirrors: [BASE],
    logo: BASE + '/favicon.ico',
    type: TYPE,
    version: VERSION,
  };
}

function popular() {
  return _get(BASE + '/').then(_parseCards);
}

function search(query, page) {
  var q = encodeURIComponent(String(query || '').trim());
  var p = page && page > 1 ? '&page=' + page : '';
  return _get(BASE + '/search?q=' + q + p).then(_parseCards);
}

function getDetail(url) {
  return _get(url).then(function (html) {
    var tm = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i) || html.match(/<title>([\s\S]*?)<\/title>/i);
    var title = tm ? htmlText(tm[1]) : 'Unknown';
    var im = html.match(/<meta[^>]+property="og:image"[^>]+content="([^"]+)"/i);
    var cover = im ? absUrl(BASE, im[1]) : '';
    var dm = html.match(/<meta[^>]+name="description"[^>]+content="([^"]+)"/i);
    var desc = dm ? htmlText(dm[1]) : '';
    return {
      id: url,
      title: title,
      url: url,
      cover: cover,
      description: desc,
      status: '',
      genres: [],
      type: TYPE,
      sourceId: SOURCE_ID,
      episodes: _parseEpisodes(html, url),
    };
  });
}

function getVideoSources(episodeUrl) {
  return _get(episodeUrl).then(function (html) {
    var sources = [];
    var seen = {};
    var re = /<iframe[^>]+src="([^"]+)"/gi;
    var m;
    var jobs = [];
    while ((m = re.exec(html)) !== null) {
      var src = absUrl(episodeUrl, m[1]);
      if (seen[src] || src.indexOf('about:blank') === 0) continue;
      seen[src] = true;
      if (/\.m3u8(\?|$)/i.test(src)) {
        sources.push({ url: src, quality: 'auto', container: 'hls', headers: { Referer: episodeUrl }, kind: 'sub', audioLang: 'jp', subtitles: [] });
      } else if (/\.mp4(\?|$)/i.test(src)) {
        sources.push({ url: src, quality: 'auto', container: 'mp4', headers: { Referer: episodeUrl }, kind: 'sub', audioLang: 'jp', subtitles: [] });
      } else if (typeof extractVideo === 'function') {
        jobs.push(extractVideo(src, { referer: episodeUrl }).then(function (list) {
          if (Array.isArray(list)) {
            for (var i = 0; i < list.length; i++) sources.push(list[i]);
          }
        }).catch(function () {}));
      }
    }
    return Promise.all(jobs).then(function () { return sources; });
  });
}
