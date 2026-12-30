// Provider: KickAssAnime (kaa.al)
// Stack: Nuxt SSR + JSON API publik:
//   - Search: POST /api/fsearch { query, page }
//   - Detail: GET /api/show/<slug>
//   - Episodes: GET /api/show/<slug>/episodes?ep=1&lang=ja-JP
// Player stream menggunakan server eksternal terobfuskasi sehingga getVideoSources() mengembalikan [].

var SOURCE_ID = 'kaaal';
var SITE = 'https://kaa.al';

function getInfo() {
  return {
    name: 'KickAssAnime (al)',
    lang: 'en',
    baseUrl: SITE,
    logo: SITE + '/favicon.ico',
    type: 'anime',
    version: '1.0.0'
  };
}

function headers(isJson) {
  var h = {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Referer': SITE + '/'
  };
  if (isJson) h['Content-Type'] = 'application/json';
  return h;
}

function parseSearchJson(text) {
  if (!text) return [];
  var data;
  try { data = JSON.parse(text); } catch (e) { return []; }
  var list = Array.isArray(data && data.result) ? data.result : [];
  return list.map(function (it) {
    var slug = String(it.slug || '');
    return {
      id: slug,
      title: it.title || it.title_en || slug.replace(/-/g, ' '),
      url: SITE + '/' + slug,
      cover: it.poster && it.poster.hq ? (SITE + '/image/poster/' + it.poster.hq + '.webp') : '',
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
  return search('naruto', page || 1, opts);
}

function popular(opts) {
  return search('naruto', 1, opts);
}

function search(query, page, opts) {
  var q = String(query || '').trim();
  if (!q) return Promise.resolve([]);
  var payload = JSON.stringify({ query: q, page: page || 1 });
  return fetch(SITE + '/api/fsearch', { method: 'POST', headers: headers(true), body: payload }).then(function (res) {
    if (!res || res.status < 200 || res.status >= 300) return [];
    return parseSearchJson(res.body || '');
  });
}

function getDetail(url, opts) {
  var slug = String(url || '').replace(/^https?:\/\/[^/]+\//i, '').replace(/\/+$/g, '');
  return fetch(SITE + '/api/show/' + encodeURIComponent(slug), { headers: headers(false) }).then(function (res) {
    if (!res || res.status < 200 || res.status >= 300) return null;
    var show;
    try { show = JSON.parse(res.body || '{}'); } catch (e) { return null; }
    var lang = (show.locales && show.locales[0]) || 'ja-JP';
    return fetch(SITE + '/api/show/' + encodeURIComponent(slug) + '/episodes?ep=1&lang=' + encodeURIComponent(lang), { headers: headers(false) }).then(function (epRes) {
      var episodes = [];
      if (epRes && epRes.status >= 200 && epRes.status < 300) {
        try {
          var epData = JSON.parse(epRes.body || '{}');
          var pages = Array.isArray(epData.pages) ? epData.pages : [];
          for (var i = 0; i < pages.length; i++) {
            var eps = Array.isArray(pages[i].eps) ? pages[i].eps : [];
            for (var j = 0; j < eps.length; j++) {
              var num = Number(eps[j]);
              episodes.push({
                id: slug + '-ep-' + num,
                number: num,
                title: 'Episode ' + num,
                url: SITE + '/' + slug + '/ep-' + num
              });
            }
          }
        } catch (e) {}
      }
      return {
        id: slug,
        title: show.title || show.title_en || slug.replace(/-/g, ' '),
        url: SITE + '/' + slug,
        cover: show.poster && show.poster.hq ? (SITE + '/image/poster/' + show.poster.hq + '.webp') : '',
        description: show.synopsis || '',
        episodes: episodes,
        sourceId: SOURCE_ID
      };
    });
  });
}

function getEpisodes(url, opts) {
  return getDetail(url, opts).then(function (d) { return d ? d.episodes : []; });
}

function getVideoSources(episodeUrl, opts) {
  return Promise.resolve([]);
}
