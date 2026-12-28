// Hutatsu provider: Jikan — metadata anime (MyAnimeList), tanpa stream.
// Contoh provider legal dari panduan sistem ekstensi Hutatsu.
// Catatan probe 2026-12-28: api.jikan.moe tidak terjangkau dari VM pusat
// (timeout/HTTP 000); provider ditulis mengikuti kontrak API v4 dan
// ditandai belum terverifikasi live di docs/PROBE.md.

var SOURCE_ID = 'jikan';
var SITE = 'https://api.jikan.moe/v4';

function getInfo() {
  return { name: 'Jikan (metadata)', lang: 'en', baseUrl: SITE,
           logo: 'https://myanimelist.net/favicon.ico',
           type: 'anime', version: '1.0.0' };
}

function _get(path) {
  return fetch(SITE + path, { headers: { 'Accept': 'application/json' } })
    .then(function (r) {
      if (!r.ok) throw new Error('Jikan: HTTP ' + r.status);
      return JSON.parse(r.body || 'null');
    });
}

function _item(a) {
  return { id: String(a.mal_id), title: a.title,
           url: SITE + '/anime/' + a.mal_id,
           cover: a.images && a.images.jpg ? a.images.jpg.image_url : '',
           type: 'anime', sourceId: SOURCE_ID };
}

function getHome() {
  return popular({}).then(function (items) {
    return [{ id: 'popular', title: 'Anime Teratas', items: items }];
  });
}

function getHomePage(rowId, page, opts) {
  return _get('/top/anime?page=' + (page || 1) + '&limit=24')
    .then(function (j) { return (j.data || []).map(_item); });
}

function popular(opts) { return getHomePage('popular', 1, opts); }

function search(query, page, opts) {
  return _get('/anime?q=' + encodeURIComponent(query) +
              '&page=' + (page || 1) + '&limit=24')
    .then(function (j) { return (j.data || []).map(_item); });
}

function getDetail(url, opts) {
  return _get(url.replace(SITE, '')).then(function (j) {
    var a = j.data || {};
    return { id: String(a.mal_id), title: a.title, url: url,
             cover: a.images && a.images.jpg ? a.images.jpg.image_url : '',
             description: a.synopsis || '', status: a.status || '',
             genres: (a.genres || []).map(function (g) { return g.name; }),
             type: 'anime', sourceId: SOURCE_ID, episodes: [] };
  });
}

function getEpisodes(seriesUrl, opts) { return Promise.resolve([]); }

// Provider metadata tidak menyediakan stream.
function getVideoSources(episodeUrl) { return Promise.resolve([]); }
