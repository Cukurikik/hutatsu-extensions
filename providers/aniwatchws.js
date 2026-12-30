// Provider: AniWatch (aniwatch.ws)
// Stack: Custom HTML theme.
// Katalog: /home, /movie, /tv, /search?keyword=<query>.
// Player stream belum memiliki extractor publik bersih sehingga getVideoSources() mengembalikan [].

var SOURCE_ID = 'aniwatchws';
var SITE = 'https://aniwatch.ws';

function getInfo() {
  return {
    name: 'AniWatch (ws)',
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

function fetchHtml(url) {
  return fetch(url, { headers: headers() }).then(function (res) {
    if (!res || res.status < 200 || res.status >= 300) return '';
    return res.body || '';
  });
}

function parseList(html) {
  if (!html) return [];
  var out = [];
  var seen = {};
  var re = /<a[^>]+href=["'](https?:\/\/aniwatch\.ws\/watch\/([^"'?#]+))["'][^>]*>([\s\S]*?)<\/a>/gi;
  var m;
  while ((m = re.exec(html)) !== null) {
    var url = m[1];
    var slug = m[2].replace(/\/+$/, '');
    if (seen[slug]) continue;
    seen[slug] = true;
    var block = m[3];
    var imgM = block.match(/<img[^>]+(?:data-src|src)=["']([^"']+)["']/i);
    var cover = imgM ? absUrl(SITE, imgM[1]) : '';
    var title = htmlText(block).trim() || slug.replace(/-\d+$/, '').replace(/-/g, ' ');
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
  return popular(opts);
}

function popular(opts) {
  return fetchHtml(SITE + '/browse?sort=popularity').then(parseList);
}

function search(query, page, opts) {
  var q = String(query || '').trim();
  if (!q) return Promise.resolve([]);
  return fetchHtml(SITE + '/search?keyword=' + encodeURIComponent(q)).then(parseList);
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
    var slug = fullUrl.replace(/^https?:\/\/[^/]+\/watch\//i, '').replace(/\/+$/g, '');
    return {
      id: slug,
      title: title || slug.replace(/-\d+$/, '').replace(/-/g, ' '),
      url: fullUrl,
      cover: cover,
      description: desc,
      episodes: [{ id: slug + '-ep-1', number: 1, title: 'Episode 1', url: fullUrl }],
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
