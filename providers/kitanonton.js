// Hutatsu provider: kitanonton - https://kitanonton2.living
// Struktur DOM terverifikasi 2026-12-29:
//   Theme: wp-content/themes/indoxxi
//   Search: GET /?s=<query>
//   Listing: div.ml-item / article

var SOURCE_ID = 'kitanonton';
var TYPE = 'movie';
var VERSION = '1.0.0';
var BASE = 'https://kitanonton2.living';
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
  var re = /<(?:div|article)[^>]*class="[^"]*(?:ml-item|item-movie)[^"]*"[^>]*>([\s\S]*?)<\/(?:div|article)>/gi;
  var m;
  while ((m = re.exec(html)) !== null) {
    var block = m[1];
    var hm = block.match(/<a[^>]*href="([^"]+)"/i);
    if (!hm) continue;
    var url = absUrl(BASE, hm[1]);
    if (seen[url]) continue;
    seen[url] = true;
    var tm = block.match(/title="([^"]+)"/i)
      || block.match(/<h[2-4][^>]*>([\s\S]*?)<\/h[2-4]>/i)
      || block.match(/alt="([^"]+)"/i);
    var title = tm ? htmlText(tm[1]) : '';
    if (!title) continue;
    var im = block.match(/<img[^>]+(?:data-original|data-src|src)="([^"]+)"/i);
    var cover = im ? absUrl(BASE, im[1]) : '';
    items.push({ id: url, title: title, url: url, cover: cover, type: TYPE, sourceId: SOURCE_ID });
  }
  return items;
}

function getInfo() {
  return {
    name: 'KitaNonton',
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
  var p = page && page > 1 ? '/page/' + page + '/' : '/';
  return _get(BASE + p + '?s=' + q).then(_parseCards);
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
      episodes: [{ id: url, title: title, url: url, number: 1 }],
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
        sources.push({ url: src, quality: 'auto', container: 'hls', headers: { Referer: episodeUrl }, kind: 'sub', audioLang: 'id', subtitles: [] });
      } else if (/\.mp4(\?|$)/i.test(src)) {
        sources.push({ url: src, quality: 'auto', container: 'mp4', headers: { Referer: episodeUrl }, kind: 'sub', audioLang: 'id', subtitles: [] });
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
