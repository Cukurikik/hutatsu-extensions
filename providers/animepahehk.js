// Provider: AnimePahe (animepahe.hk)
// Stack: WordPress (animepahe-wordpress-v1.0).
// Katalog: / (beranda), /?s=<query> (search -> /anime/<slug>/).
// Episode: /anime/<slug>/episode-<n>/ (berada di dalam /anime/<slug>/).
// Stream: iframe awal pada halaman episode adalah about:blank (dimuat via JS),
//         sehingga getVideoSources() mengembalikan [] secara jujur.

var SOURCE_ID = 'animepahehk';
var SITE = 'https://animepahe.hk';

function getInfo() {
  return {
    name: 'AnimePahe (hk)',
    lang: 'en',
    baseUrl: SITE,
    logo: SITE + '/favicon.ico',
    type: 'anime',
    version: '1.0.0'
  };
}

function headers() {
  return {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Referer': SITE + '/'
  };
}

function fetchHtml(url, ref) {
  var h = headers();
  if (ref) h.Referer = ref;
  return fetch(url, { headers: h }).then(function (res) {
    if (!res || res.status < 200 || res.status >= 300) return '';
    return res.body || '';
  });
}

function parseList(html) {
  if (!html) return [];
  var out = [];
  var seen = {};
  var re = /<a[^>]+href=["'](https?:\/\/animepahe\.hk\/anime\/([^"'/?#]+)\/?)["'][^>]*>([\s\S]*?)<\/a>/gi;
  var m;
  while ((m = re.exec(html)) !== null) {
    var url = m[1];
    var slug = m[2].replace(/\/+$/, '');
    if (seen[slug]) continue;
    var inner = m[3];
    var imgM = inner.match(/<img[^>]+src=["']([^"']+)["']/i);
    var cover = imgM ? absUrl(SITE, imgM[1]) : '';
    var title = htmlText(inner) || slug.replace(/-/g, ' ');
    if (!title || title.length < 2) continue;
    seen[slug] = true;
    out.push({
      id: slug,
      title: title,
      url: url,
      cover: cover,
      type: 'anime',
      sourceId: SOURCE_ID
    });
  }
  return out;
}

function getHome() {
  return popular({}).then(function (items) {
    return items.length ? [{ id: 'popular', title: 'Popular', items: items }] : [];
  });
}

function getHomePage(rowId, page, opts) {
  var p = page && page > 1 ? '/page/' + page + '/' : '/';
  return fetchHtml(SITE + p).then(parseList);
}

function popular(opts) {
  return fetchHtml(SITE + '/').then(parseList);
}

function search(query, page, opts) {
  var q = String(query || '').trim();
  if (!q) return Promise.resolve([]);
  var p = page && page > 1 ? '/page/' + page + '/' : '/';
  return fetchHtml(SITE + p + '?s=' + encodeURIComponent(q)).then(parseList);
}

function getDetail(url, opts) {
  var fullUrl = /^https?:\/\//i.test(url) ? url : absUrl(SITE, url);
  return fetchHtml(fullUrl).then(function (html) {
    if (!html) return null;
    var titleM = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    var title = titleM ? htmlText(titleM[1]) : '';
    var imgM = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
    var cover = imgM ? absUrl(SITE, imgM[1]) : '';
    var descM = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
    var desc = descM ? htmlText(descM[1]) : '';

    var episodes = [];
    var seen = {};
    var epRe = /<a[^>]+href=["'](https?:\/\/animepahe\.hk\/anime\/[^"'/?#]+\/(episode-(\d+(?:\.\d+)?))\/?)["'][^>]*>/gi;
    var em;
    while ((em = epRe.exec(html)) !== null) {
      var epUrl = em[1];
      var epSlug = em[2];
      if (seen[epUrl]) continue;
      seen[epUrl] = true;
      var num = parseFloat(em[3]);
      episodes.push({
        id: epSlug,
        number: num,
        title: 'Episode ' + num,
        url: epUrl
      });
    }
    episodes.sort(function (a, b) { return a.number - b.number; });

    return {
      id: fullUrl.replace(/^https?:\/\/[^/]+\//i, '').replace(/^\/+|\/+$/g, ''),
      title: title,
      url: fullUrl,
      cover: cover,
      description: desc,
      episodes: episodes,
      sourceId: SOURCE_ID
    };
  });
}

function getEpisodes(url, opts) {
  return getDetail(url, opts).then(function (d) { return d ? d.episodes : []; });
}

function getVideoSources(episodeUrl, opts) {
  return Promise.resolve([]);
}
