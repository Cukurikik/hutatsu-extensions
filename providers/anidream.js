// Hutatsu provider: AniDream
// Live-probed 2026-12-29:
// - Search: GET https://anidream.to/browse?search=<query> -> HTTP 200 with <a href="/anime/<id>"> cards.
// - Detail: GET https://anidream.to/anime/<id> -> HTTP 200 with <h1>, og:image, meta description.
// - getVideoSources() returns [] honestly until a non-antibot stream API is verified.

var SOURCE_ID = 'anidream';
var SITE = 'https://anidream.to';
var UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';

function getInfo() {
  return {
    name: 'AniDream',
    lang: 'en',
    baseUrl: SITE,
    logo: SITE + '/favicon.ico',
    type: 'anime',
    version: '1.0.0'
  };
}

function _get(url) {
  return fetch(url, { headers: { 'User-Agent': UA, 'Referer': SITE + '/' } })
    .then(function (r) {
      if (!r.ok) throw new Error('AniDream: HTTP ' + r.status);
      return r.body || '';
    });
}

function _abs(u) {
  if (!u) return '';
  if (u.indexOf('http://') === 0 || u.indexOf('https://') === 0) return u;
  if (u.indexOf('//') === 0) return 'https:' + u;
  return SITE + (u.charAt(0) === '/' ? '' : '/') + u;
}

function _clean(s) {
  return String(s || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function _id(url) {
  var m = String(url || '').match(/\/anime\/([^/?#]+)/);
  return m ? m[1] : String(url || '');
}

function _parseCards(html) {
  var out = [];
  var seen = {};
  var re = /<a\b[^>]*href="(\/anime\/[^"?#]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  var m;
  while ((m = re.exec(html)) !== null) {
    var href = m[1];
    if (seen[href]) continue;
    var block = m[2];
    var img = block.match(/<img\b[^>]*src="([^"]+)"/i);
    var alt = block.match(/<img\b[^>]*alt="([^"]+)"/i);
    var title = alt ? _clean(alt[1]) : _clean(block);
    if (!title) title = _id(href);
    seen[href] = true;
    var url = _abs(href);
    out.push({
      id: _id(url),
      title: title,
      url: url,
      cover: img ? _abs(img[1]) : '',
      type: 'anime',
      sourceId: SOURCE_ID
    });
  }
  return out;
}

function getHome() {
  return popular({}).then(function (items) {
    return [{ id: 'popular', title: 'Popular Anime', items: items }];
  });
}

function getHomePage(rowId, page, opts) {
  return _get(SITE + '/browse?page=' + (page || 1)).then(_parseCards);
}

function popular(opts) {
  return _get(SITE + '/').then(_parseCards);
}

function search(query, page, opts) {
  return _get(SITE + '/browse?search=' + encodeURIComponent(query || '') + '&page=' + (page || 1))
    .then(_parseCards);
}

function getDetail(url, opts) {
  var fullUrl = _abs(url);
  return _get(fullUrl).then(function (html) {
    var h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
    var desc = html.match(/<meta\b[^>]*name="description"[^>]*content="([^"]+)"/i);
    var og = html.match(/<meta\b[^>]*property="og:image"[^>]*content="([^"]+)"/i);
    var id = _id(fullUrl);
    var episodes = [];
    var watchRe = /<a\b[^>]*href="(\/watch(?:\?[^"#]+|\/[^"#]+)?)"[^>]*>/gi;
    var wm;
    var seenWatch = {};
    while ((wm = watchRe.exec(html)) !== null) {
      var rawHref = wm[1].replace(/&amp;/g, '&');
      if (seenWatch[rawHref]) continue;
      seenWatch[rawHref] = true;
      var numM = rawHref.match(/[?&](?:n|ep)=([0-9]+(?:\.[0-9]+)?)/i);
      var num = numM ? parseFloat(numM[1]) : (episodes.length + 1);
      episodes.push({
        id: rawHref,
        title: numM ? ('Episode ' + numM[1]) : ('Watch ' + id),
        url: _abs(rawHref),
        number: isNaN(num) ? (episodes.length + 1) : num
      });
    }
    return {
      id: id,
      title: h1 ? _clean(h1[1]) : id,
      url: fullUrl,
      cover: og ? _abs(og[1]) : '',
      description: desc ? _clean(desc[1]) : '',
      status: '',
      genres: [],
      type: 'anime',
      sourceId: SOURCE_ID,
      episodes: episodes
    };
  });
}

function getEpisodes(seriesUrl, opts) {
  return getDetail(seriesUrl, opts).then(function (d) { return d.episodes || []; });
}

function getVideoSources(episodeUrl) {
  return Promise.resolve([]);
}
