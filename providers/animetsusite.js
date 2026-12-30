// Provider: Animetsu (animetsu.site)
// Stack: React SPA + JSON API publik di https://api.animetsu.site/v2/api/anime/:
//   - Home/Popular: GET /v2/api/anime/home -> { trending: [...] }
//   - Search: GET /v2/api/anime/search?query=<q>&page=<p> -> { results: [...] }
// Stream playback belum terverifikasi bersih -> getVideoSources() mengembalikan [] secara jujur.

var SOURCE_ID = 'animetsusite';
var SITE = 'https://animetsu.site';
var API = 'https://api.animetsu.site/v2/api/anime';

function getInfo() {
  return {
    name: 'Animetsu (site)',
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

function mapItem(it) {
  var id = String((it && (it.anilist_id || it.id)) || '');
  if (!id) return null;
  var t = it.title || {};
  var title = t.english || t.romaji || t.native || (typeof it.title === 'string' ? it.title : id);
  var img = it.cover_image || {};
  var cover = img.extraLarge || img.large || img.medium || '';
  return {
    id: id,
    title: title,
    url: SITE + '/anime/' + id,
    cover: cover,
    type: 'anime',
    sourceId: SOURCE_ID
  };
}

function parseList(text, key) {
  if (!text) return [];
  var data;
  try { data = JSON.parse(text); } catch (e) { return []; }
  var arr = Array.isArray(data && data[key]) ? data[key] : [];
  return arr.map(mapItem).filter(Boolean);
}

function getHome() {
  return popular({}).then(function (items) {
    return items.length ? [{ id: 'trending', title: 'Trending', items: items }] : [];
  });
}

function getHomePage(rowId, page, opts) {
  return popular(opts);
}

function popular(opts) {
  return fetch(API + '/home', { headers: headers() }).then(function (res) {
    if (!res || res.status < 200 || res.status >= 300) return [];
    return parseList(res.body || '', 'trending');
  });
}

function search(query, page, opts) {
  var q = String(query || '').trim();
  if (!q) return Promise.resolve([]);
  var p = page && page > 1 ? page : 1;
  return fetch(API + '/search?query=' + encodeURIComponent(q) + '&page=' + p, { headers: headers() }).then(function (res) {
    if (!res || res.status < 200 || res.status >= 300) return [];
    return parseList(res.body || '', 'results');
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
