// Provider: AnimeSalt (animesalt.pw)
// Stack: WordPress (torofilm theme).
// Katalog: / (beranda), /?s=<query> (search), /series/<slug>/ (detail + episode /episode/<slug>-1x1/).
// Stream: Episode page memuat iframe megaplay.buzz (memakai JS client obfuscated),
//         sehingga getVideoSources() mengembalikan [] secara jujur tanpa klaim extractor.

var SOURCE_ID = 'animesalt';
var SITE = 'https://animesalt.pw';

function getInfo() {
  return {
    name: 'AnimeSalt',
    lang: 'hi',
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

function fetchHtml(url) {
  return fetch(url, { headers: headers() }).then(function (res) {
    if (!res || res.status < 200 || res.status >= 300) return '';
    return res.body || '';
  });
}

function parseSeriesLinks(html) {
  if (!html) return [];
  var out = [];
  var seen = {};
  var re = /<article[^>]*>([\s\S]*?)<\/article>/gi;
  var m;
  while ((m = re.exec(html)) !== null) {
    var block = m[1];
    var hrefM = block.match(/href=["'](https?:\/\/animesalt\.pw\/series\/([^"'/?#]+)\/?)["']/i);
    if (!hrefM) continue;
    var url = hrefM[1];
    var slug = hrefM[2].replace(/\/+$/, '');
    if (seen[slug]) continue;
    seen[slug] = true;
    var imgM = block.match(/<img[^>]+src=["']([^"']+)["']/i);
    var cover = imgM ? absUrl(SITE, imgM[1]) : '';
    var titleM = block.match(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/i);
    var title = titleM ? htmlText(titleM[1]) : slug.replace(/-/g, ' ');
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
  return fetchHtml(SITE + p).then(parseSeriesLinks);
}

function popular(opts) {
  return fetchHtml(SITE + '/').then(parseSeriesLinks);
}

function search(query, page, opts) {
  var q = String(query || '').trim();
  if (!q) return Promise.resolve([]);
  var p = page && page > 1 ? '/page/' + page + '/' : '/';
  return fetchHtml(SITE + p + '?s=' + encodeURIComponent(q)).then(parseSeriesLinks);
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
    var epRe = /<a[^>]+href=["'](https?:\/\/animesalt\.pw\/episode\/([^"'?#]+)\/?)["'][^>]*>/gi;
    var em;
    while ((em = epRe.exec(html)) !== null) {
      var epUrl = em[1];
      var epSlug = em[2].replace(/\/+$/, '');
      if (seen[epUrl]) continue;
      seen[epUrl] = true;
      var numM = epSlug.match(/(\d+)x(\d+(?:\.\d+)?)/i);
      var num = numM ? parseFloat(numM[2]) : episodes.length + 1;
      episodes.push({
        id: epSlug,
        number: num,
        title: numM ? ('S' + numM[1] + 'E' + numM[2]) : ('Episode ' + num),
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
      status: '',
      genres: [],
      type: 'anime',
      sourceId: SOURCE_ID,
      episodes: episodes
    };
  });
}

function getEpisodes(seriesUrl, opts) {
  return getDetail(seriesUrl, opts).then(function (det) {
    return det ? det.episodes : [];
  });
}

function getVideoSources(episodeUrl) {
  // megaplay.buzz uses obfuscated client JS; do not fake or bypass.
  return Promise.resolve([]);
}
