// Provider: Aniwave (aniwave.cx)
// Stack: Next.js dengan endpoint JSON publik /api/search?q=<query>.
// Katalog: /home (SSR popular), /api/search?q=<query> (search JSON dinamis).
// Detail/Episode: /watch/<slug>-<id>/ep-1 (link episode dinamis dari SSR HTML).
// Stream: player dimuat via JS (/api/p) tanpa URL .m3u8/.mp4 publik di HTML,
//         sehingga getVideoSources() mengembalikan [] secara jujur.

var SOURCE_ID = 'aniwavecx';
var SITE = 'https://aniwave.cx';

function getInfo() {
  return {
    name: 'Aniwave (cx)',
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

function fetchText(url) {
  return fetch(url, { headers: headers() }).then(function (res) {
    if (!res || res.status < 200 || res.status >= 300) return '';
    return res.body || '';
  });
}

function slugify(s) {
  return String(s || '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '') || 'anime';
}

function parseHome(html) {
  if (!html) return [];
  var out = [];
  var seen = {};
  var re = /href=["'](\/watch\/([^"'/?#]+)\/ep-\d+)["']/gi;
  var m;
  while ((m = re.exec(html)) !== null) {
    var rel = m[1];
    var fullSlug = m[2];
    if (seen[fullSlug]) continue;
    seen[fullSlug] = true;
    var title = fullSlug.replace(/-\d+$/, '').replace(/-/g, ' ');
    out.push({
      id: fullSlug,
      title: title,
      url: SITE + rel,
      cover: '',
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
  return fetchText(SITE + '/home').then(parseHome);
}

function search(query, page, opts) {
  var q = String(query || '').trim();
  if (!q) return Promise.resolve([]);
  return fetchText(SITE + '/api/search?q=' + encodeURIComponent(q)).then(function (body) {
    if (!body) return [];
    var data;
    try { data = JSON.parse(body); } catch (e) { return []; }
    var list = (data && Array.isArray(data.results)) ? data.results : [];
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var item = list[i];
      if (!item || !item.id) continue;
      var title = (item.title && (item.title.english || item.title.romaji)) || ('Anime ' + item.id);
      var slug = slugify(title) + '-' + item.id;
      var cover = (item.coverImage && item.coverImage.large) ? absUrl(SITE, item.coverImage.large) : '';
      out.push({
        id: String(item.id),
        title: title,
        url: SITE + '/watch/' + slug + '/ep-1',
        cover: cover,
        type: 'anime',
        sourceId: SOURCE_ID
      });
    }
    return out;
  });
}

function getDetail(url, opts) {
  var fullUrl = /^https?:\/\//i.test(url) ? url : absUrl(SITE, url);
  return fetchText(fullUrl).then(function (html) {
    if (!html) return null;
    var titleM = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    var title = titleM ? htmlText(titleM[1]) : '';
    var imgM = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
    var cover = imgM ? absUrl(SITE, imgM[1]) : '';
    var descM = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
    var desc = descM ? htmlText(descM[1]) : '';

    var episodes = [];
    var seen = {};
    var epRe = /href=["'](\/watch\/[^"'/?#]+\/ep-(\d+))["']/gi;
    var em;
    while ((em = epRe.exec(html)) !== null) {
      var epUrl = SITE + em[1];
      if (seen[epUrl]) continue;
      seen[epUrl] = true;
      var num = parseInt(em[2], 10);
      episodes.push({
        id: 'ep-' + num,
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
