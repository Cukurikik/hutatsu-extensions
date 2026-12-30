// Provider: AniWorld (aniworld.to)
// Stack: Custom SSR (DE).
// Katalog: / (beranda), /anime/<slug> (detail), /anime/<slug>/staffel-1/episode-<n> (episode).
// Player iframe memakai token terenkripsi /r?t=... sehingga getVideoSources() mengembalikan [] secara jujur.

var SOURCE_ID = 'aniworldto';
var SITE = 'https://aniworld.to';

function getInfo() {
  return {
    name: 'AniWorld (to)',
    lang: 'de',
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
  var re = /<a[^>]+href=["'](\/anime\/([a-z0-9-]+))["'][^>]*>([\s\S]*?)<\/a>/gi;
  var m;
  while ((m = re.exec(html)) !== null) {
    var rel = m[1];
    var slug = m[2];
    if (seen[slug]) continue;
    seen[slug] = true;
    var block = m[3];
    var imgM = block.match(/<img[^>]+(?:data-src|src)=["']([^"']+)["']/i);
    var cover = imgM ? absUrl(SITE, imgM[1]) : '';
    var titleM = block.match(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/i);
    var title = titleM ? htmlText(titleM[1]) : htmlText(block).trim() || slug.replace(/-/g, ' ');
    out.push({
      id: slug,
      title: title,
      url: SITE + rel,
      cover: cover,
      type: 'anime',
      sourceId: SOURCE_ID
    });
  }
  return out;
}

function getHome() {
  return popular({}).then(function (items) {
    return items.length ? [{ id: 'popular', title: 'Beliebt', items: items }] : [];
  });
}

function getHomePage(rowId, page, opts) {
  return popular(opts);
}

function popular(opts) {
  return fetchHtml(SITE + '/').then(parseList);
}

function search(query, page, opts) {
  var q = String(query || '').trim().toLowerCase();
  if (!q) return Promise.resolve([]);
  return fetchHtml(SITE + '/').then(function (html) {
    var items = parseList(html);
    return items.filter(function (it) {
      return it.title.toLowerCase().indexOf(q) !== -1 || it.id.toLowerCase().indexOf(q) !== -1;
    });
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
    var epRe = /href=["'](\/anime\/([^"'?#]+)\/staffel-(\d+)\/episode-(\d+))["']/gi;
    var em;
    while ((em = epRe.exec(html)) !== null) {
      var epPath = em[1];
      if (seen[epPath]) continue;
      seen[epPath] = true;
      var sNum = parseInt(em[3], 10);
      var eNum = parseInt(em[4], 10);
      episodes.push({
        id: epPath.replace(/^\/anime\//i, ''),
        number: eNum,
        title: 'Staffel ' + sNum + ' Episode ' + eNum,
        url: SITE + epPath
      });
    }
    episodes.sort(function (a, b) { return a.number - b.number; });

    return {
      id: fullUrl.replace(/^https?:\/\/[^/]+\/anime\//i, '').replace(/\/+$/g, ''),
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
  // Player iframe memakai token terenkripsi /r?t=... (Laravel encrypt/MAC).
  return Promise.resolve([]);
}
