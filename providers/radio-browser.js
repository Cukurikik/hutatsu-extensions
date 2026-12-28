// Hutatsu provider: Radio Browser — radio internet dunia.
// Dipelajari live 2026-12-28: de1.api.radio-browser.info JSON,
// stations/search + stations/topvote, url_resolved = stream langsung
// (MP3/HLS), lastcheckok=1 menandai stasiun hidup. Wajib User-Agent app.

var SOURCE_ID = 'radio-browser';
var API = 'https://de1.api.radio-browser.info/json';
var SITE = 'https://www.radio-browser.info';
var UA = 'Hutatsu/1.0 (extension radio-browser)';

function getInfo() {
  return { name: 'Radio Browser', lang: 'id', baseUrl: SITE,
           logo: SITE + '/favicon.ico', type: 'music', version: '1.0.0' };
}

function _get(path) {
  return fetch(API + path, { headers: { 'User-Agent': UA, 'Accept': 'application/json' } })
    .then(function (r) {
      if (!r.ok) throw new Error('Radio Browser: HTTP ' + r.status);
      return JSON.parse(r.body || '[]');
    });
}

function _item(s) {
  return { id: s.stationuuid, title: s.name,
           url: API + '/stations/byuuid/' + s.stationuuid,
           cover: s.favicon || '', type: 'music', sourceId: SOURCE_ID };
}

function _list(path) {
  return _get(path).then(function (rows) {
    return (rows || []).filter(function (s) {
      return s.lastcheckok === 1 && s.url_resolved;
    }).map(_item);
  });
}

function getHome() {
  return _list('/stations/topvote/24?hidebroken=true').then(function (items) {
    return [{ id: 'popular', title: 'Radio Terpopuler', items: items }];
  });
}

function getHomePage(rowId, page, opts) {
  var offset = ((page || 1) - 1) * 24;
  return _list('/stations/search?order=votes&reverse=true&hidebroken=true' +
               '&limit=24&offset=' + offset);
}

function popular(opts) { return _list('/stations/topvote/24?hidebroken=true'); }

function search(query, page, opts) {
  var offset = ((page || 1) - 1) * 24;
  return _list('/stations/search?name=' + encodeURIComponent(query) +
               '&order=votes&reverse=true&hidebroken=true&limit=24&offset=' + offset);
}

function getDetail(url, opts) {
  return _get(url.replace(API, '')).then(function (rows) {
    var s = (rows || [])[0];
    if (!s) return null;
    return { id: s.stationuuid, title: s.name, url: url,
             cover: s.favicon || '',
             description: [s.country, s.codec,
                           s.bitrate ? s.bitrate + ' kbps' : '']
                           .filter(Boolean).join(' · '),
             status: 'ongoing',
             genres: String(s.tags || '').split(',').filter(Boolean),
             type: 'music', sourceId: SOURCE_ID,
             episodes: [{ id: s.stationuuid, title: s.name, url: url, number: 1 }] };
  });
}

function getEpisodes(seriesUrl, opts) {
  return getDetail(seriesUrl, opts).then(function (d) {
    return d ? d.episodes : [];
  });
}

function getVideoSources(episodeUrl) {
  return _get(episodeUrl.replace(API, '')).then(function (rows) {
    var s = (rows || [])[0];
    if (!s || !s.url_resolved) return [];
    return [{ url: s.url_resolved,
              quality: s.bitrate ? s.bitrate + ' kbps' : (s.codec || 'audio'),
              container: s.hls === 1 ? 'hls' : 'mp4',
              headers: {}, kind: 'sub', audioLang: '', subtitles: [] }];
  });
}
