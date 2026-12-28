// Hutatsu provider: Internet Archive — film domain publik (Prelinger).
// Dipelajari live 2026-12-28: advancedsearch.php JSON (collection:prelinger,
// numFound 10605), metadata/<id> memuat daftar files, stream MP4 nyata di
// https://archive.org/download/<id>/<file>.mp4, cover di
// https://archive.org/services/img/<id>.

var SOURCE_ID = 'archive';
var SITE = 'https://archive.org';
var UA = 'Hutatsu/1.0 (extension archive)';

function getInfo() {
  return { name: 'Internet Archive', lang: 'en', baseUrl: SITE,
           logo: SITE + '/favicon.ico', type: 'movie', version: '1.0.0' };
}

function _get(url) {
  return fetch(url, { headers: { 'User-Agent': UA, 'Accept': 'application/json' } })
    .then(function (r) {
      if (!r.ok) throw new Error('Archive: HTTP ' + r.status);
      return JSON.parse(r.body || 'null');
    });
}

function _searchUrl(q, page) {
  var query = 'collection:prelinger AND mediatype:movies';
  if (q) query += ' AND title:(' + q + ')';
  return SITE + '/advancedsearch.php?q=' + encodeURIComponent(query) +
    '&fl[]=identifier&fl[]=title&fl[]=description&fl[]=year' +
    '&rows=24&page=' + (page || 1) + '&sort[]=downloads desc&output=json';
}

function _item(d) {
  return { id: d.identifier, title: d.title || d.identifier,
           url: SITE + '/details/' + d.identifier,
           cover: SITE + '/services/img/' + d.identifier,
           type: 'movie', sourceId: SOURCE_ID };
}

function _list(q, page) {
  return _get(_searchUrl(q, page)).then(function (j) {
    var docs = (j && j.response && j.response.docs) || [];
    return docs.map(_item);
  });
}

function getHome() {
  return _list('', 1).then(function (items) {
    return [{ id: 'popular', title: 'Film Domain Publik Populer', items: items }];
  });
}

function getHomePage(rowId, page, opts) { return _list('', page); }
function popular(opts) { return _list('', 1); }
function search(query, page, opts) { return _list(query, page); }

function _idFromUrl(url) {
  var m = String(url).match(/archive\.org\/(?:details|metadata|download)\/([^/?#]+)/);
  return m ? m[1] : String(url);
}

function getDetail(url, opts) {
  var id = _idFromUrl(url);
  return _get(SITE + '/metadata/' + id).then(function (j) {
    var md = (j && j.metadata) || {};
    return { id: id, title: md.title || id, url: SITE + '/details/' + id,
             cover: SITE + '/services/img/' + id,
             description: md.description || '',
             status: 'completed',
             genres: [].concat(md.subject || []),
             type: 'movie', sourceId: SOURCE_ID,
             episodes: [{ id: id, title: md.title || id,
                          url: SITE + '/details/' + id, number: 1 }] };
  });
}

function getEpisodes(seriesUrl, opts) {
  return getDetail(seriesUrl, opts).then(function (d) { return d.episodes; });
}

function getVideoSources(episodeUrl) {
  var id = _idFromUrl(episodeUrl);
  return _get(SITE + '/metadata/' + id).then(function (j) {
    var files = (j && j.files) || [];
    var mp4 = files.filter(function (f) {
      return /\.mp4$/i.test(f.name) && f.source !== 'metadata';
    });
    mp4.sort(function (a, b) {
      return (parseInt(b.size, 10) || 0) - (parseInt(a.size, 10) || 0);
    });
    return mp4.map(function (f) {
      return { url: SITE + '/download/' + id + '/' + encodeURIComponent(f.name),
               quality: f.height ? f.height + 'p' : 'MP4',
               container: 'mp4', headers: {}, kind: 'sub',
               audioLang: 'en', subtitles: [] };
    });
  });
}
