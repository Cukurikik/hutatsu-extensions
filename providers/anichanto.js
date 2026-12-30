// Provider: AniChan (anichan.to)
// Stack: Next.js App Router dengan endpoint JSON publik GET /api/search?q=<query>.
// Detail/episode stream belum memiliki API publik bersih sehingga getVideoSources() mengembalikan [].

var SOURCE_ID = 'anichanto';
var SITE = 'https://anichan.to';

function getInfo() {
  return {
    name: 'AniChan (to)',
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

function parseSearchJson(text) {
  if (!text) return [];
  var data;
  try { data = JSON.parse(text); } catch (e) { return []; }
  var list = Array.isArray(data && data.results) ? data.results : [];
  return list.map(function (it) {
    var id = String(it.id || '');
    return {
      id: id,
      title: it.title || it.titleRomaji || it.titleNative || id,
      url: SITE + '/anime/' + id,
      cover: it.poster || '',
      type: 'anime',
      sourceId: SOURCE_ID
    };
  }).filter(function (it) { return !!it.id; });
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
  return search('one piece', 1, opts);
}

function search(query, page, opts) {
  var q = String(query || '').trim();
  if (!q) return Promise.resolve([]);
  return fetch(SITE + '/api/search?q=' + encodeURIComponent(q), { headers: headers() }).then(function (res) {
    if (!res || res.status < 200 || res.status >= 300) return [];
    return parseSearchJson(res.body || '');
  });
}

function getDetail(url, opts) {
  var id = String(url || '').replace(/^https?:\/\/[^/]+\/anime\//i, '').replace(/\/+$/g, '');
  return Promise.resolve({
    id: id,
    title: 'Anime ' + id,
    url: SITE + '/anime/' + id,
    cover: '',
    description: '',
    episodes: [],
    sourceId: SOURCE_ID
  });
}

function getEpisodes(url, opts) {
  return Promise.resolve([]);
}

function getVideoSources(episodeUrl, opts) {
  return Promise.resolve([]);
}
