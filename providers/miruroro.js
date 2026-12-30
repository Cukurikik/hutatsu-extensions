// Provider: Miruro (miruro.ro)
// Stack: WordPress (dramastream, dramastream-child theme).
// Katalog: / (beranda), /?s=<query> (search -> /series/<slug>/), /<slug>-episode-<n>/ (episode).
// Player wrapper: /wp-content/themes/dramastream-child/player/?source=embed&url=<encoded>
//                 -> meresolve ke play.anihoshi.tv/embed/... (belum ada extractor publik bersih),
//                 sehingga getVideoSources() mengembalikan [] secara jujur.

var SOURCE_ID = 'miruroro';
var SITE = 'https://miruro.ro';

function getInfo() {
  return {
    name: 'Miruro (ro)',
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
  var re = /<article[^>]*>([\s\S]*?)<\/article>/gi;
  var m;
  while ((m = re.exec(html)) !== null) {
    var block = m[1];
    var hrefM = block.match(/href=["'](https?:\/\/miruro\.ro\/series\/([^"'/?#]+)\/?)["']/i);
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
    var epRe = /<a[^>]+href=["'](https?:\/\/miruro\.ro\/([^"'?#]*episode-(\d+(?:\.\d+)?)[^"'?#]*)\/?)["'][^>]*>/gi;
    var em;
    while ((em = epRe.exec(html)) !== null) {
      var epUrl = em[1];
      var epSlug = em[2].replace(/\/+$/, '');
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
  var fullUrl = /^https?:\/\//i.test(episodeUrl) ? episodeUrl : absUrl(SITE, episodeUrl);
  return fetchHtml(fullUrl, SITE + '/').then(function (html) {
    if (!html) return [];
    var re = /\/wp-content\/themes\/dramastream-child\/player\/\?[^"'<> ]+/gi;
    var m;
    var playerUrl = '';
    while ((m = re.exec(html)) !== null) {
      if (m[0].indexOf('${') !== -1) continue;
      playerUrl = SITE + m[0].replace(/&#038;|&amp;/gi, '&');
      break;
    }
    if (!playerUrl) return [];
    return fetchHtml(playerUrl, fullUrl).then(function (pHtml) {
      if (!pHtml) return [];
      var directM = pHtml.match(/https?:\/\/[^\s"'<>]+(?:\.m3u8|\.mp4)[^\s"'<>]*/i);
      if (directM) {
        var u = directM[0];
        return [{ url: u, quality: 'auto', server: 'Miruro', isHls: /\.m3u8/i.test(u), headers: { Referer: playerUrl } }];
      }
      var embedM = pHtml.match(/<iframe[^>]+src=["'](https?:\/\/play\.anihoshi\.tv\/[^"']+)["']/i);
      if (!embedM || typeof extractVideo !== 'function') return [];
      return extractVideo(embedM[1], { referer: playerUrl }).catch(function () { return []; });
    });
  });
}
