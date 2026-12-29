// Provider: HayAnime (hayanime.com)
// Stack: Prerendered HTML + Vite SPA (/assets/index-*.js).
// Katalog: / (beranda), /daftar-anime?q=<query>, /anime/<slug> (detail + daftar episode /watch/<slug>/<ep>).
// Stream: player dimuat client-side; getVideoSources() mengembalikan [] secara jujur
// apabila tidak ada iframe yang bisa di-resolve oleh extractVideo().

var SOURCE_ID = 'hayanime';
var SITE = 'https://hayanime.com';

function getInfo() {
  return {
    name: 'HayAnime',
    lang: 'id',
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

function parseAnimeLinks(html) {
  if (!html) return [];
  var out = [];
  var seen = {};
  var re = /<a[^>]+href=["'](\/anime\/([^"'?#]+))["'][^>]*>([\s\S]*?)<\/a>/gi;
  var m;
  while ((m = re.exec(html)) !== null) {
    var relUrl = m[1];
    var slug = m[2].replace(/\/+$/, '');
    var url = absUrl(SITE, relUrl);
    if (!url || seen[slug]) continue;
    var inner = m[3];
    var imgM = inner.match(/<img[^>]+src=["']([^"']+)["']/i);
    var cover = imgM ? absUrl(SITE, imgM[1]) : '';
    var titleM = inner.match(/alt=["']([^"']+)["']/i);
    var title = titleM ? htmlText(titleM[1]) : htmlText(inner);
    if (!title) title = slug.replace(/-/g, ' ');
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
    return items.length ? [{ id: 'popular', title: 'Populer', items: items }] : [];
  });
}

function getHomePage(rowId, page, opts) {
  return fetchHtml(SITE + '/').then(parseAnimeLinks);
}

function popular(opts) {
  return fetchHtml(SITE + '/').then(parseAnimeLinks);
}

function search(query, page, opts) {
  var q = String(query || '').trim().toLowerCase();
  if (!q) return Promise.resolve([]);
  return fetchHtml(SITE + '/daftar-anime?q=' + encodeURIComponent(q)).then(function (html) {
    var items = parseAnimeLinks(html);
    var filtered = [];
    for (var i = 0; i < items.length; i++) {
      if (items[i].title.toLowerCase().indexOf(q) !== -1 || items[i].id.toLowerCase().indexOf(q) !== -1) {
        filtered.push(items[i]);
      }
    }
    return filtered.length ? filtered : items;
  });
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
    var epRe = /<a[^>]+href=["'](\/watch\/[^"'?#]+\/(\d+(?:\.\d+)?))["'][^>]*>/gi;
    var em;
    while ((em = epRe.exec(html)) !== null) {
      var epUrl = absUrl(SITE, em[1]);
      var num = parseFloat(em[2]);
      if (seen[epUrl]) continue;
      seen[epUrl] = true;
      episodes.push({
        id: em[1].replace(/^\/+/, ''),
        number: num,
        title: 'Episode ' + em[2],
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
  return Promise.resolve([]);
}
