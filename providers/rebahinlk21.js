// Hutatsu provider: rebahinlk21 - Rebahin LK21 (WordPress + idmuvi/muvipro).
//
// Bukti probe:
//   - `/` berupa landing page portal (42 kartu rbp-poster, tanpa form search).
//   - `/wp-json/wp/v2/posts?per_page=...&_embed=1` -> HTTP 200 JSON (judul, link, cover).
//   - `/wp-json/wp/v2/posts?search=avatar&_embed=1` -> HTTP 200 JSON.
//   - Halaman detail `/<slug>/` -> HTTP 200 (theme muvipro + plugin idmuvi).

var SOURCE_ID = 'rebahinlk21';
var TYPE = 'movie';
var VERSION = '1.0.1';
var BASE = 'https://rebahinlk21.lol';

function getInfo() {
  return {
    name: 'Rebahin LK21',
    lang: 'id',
    baseUrl: BASE,
    mirrors: [BASE],
    logo: BASE + '/favicon.ico',
    type: TYPE,
    version: VERSION
  };
}

function _txt(s) {
  return String(htmlText(s || ''))
    .replace(/&amp;/g, '&').replace(/&#0?38;/g, '&').replace(/&nbsp;/g, ' ')
    .replace(/&#8217;|&#8216;/g, "'").replace(/&#8220;|&#8221;/g, '"')
    .replace(/&#(\d+);/g, function (m, d) {
      var c = parseInt(d, 10);
      return (c > 31 && c < 65536) ? String.fromCharCode(c) : ' ';
    }).trim();
}

function _fetchJson(url) {
  return fetch(url, { headers: { 'Accept': 'application/json' } }).then(function (r) {
    if (!r || !r.ok) throw new Error('rebahinlk21: HTTP ' + (r ? r.status : 0) + ' ' + url);
    return JSON.parse(r.body || '[]');
  });
}

function _fetchHtml(url) {
  return fetch(url, { headers: { 'Accept': 'text/html' } }).then(function (r) {
    if (!r || !r.ok) throw new Error('rebahinlk21: HTTP ' + (r ? r.status : 0) + ' ' + url);
    return r.body || '';
  });
}

function _mapPost(p) {
  if (!p || !p.link) return null;
  var title = _txt(p.title && p.title.rendered ? p.title.rendered : '');
  if (!title) return null;
  var cover = '';
  try {
    var fm = p._embedded && p._embedded['wp:featuredmedia'];
    if (fm && fm[0] && fm[0].source_url) cover = fm[0].source_url;
  } catch (e) {}
  return {
    id: String(p.link).replace(/\/+$/, ''),
    title: title,
    url: p.link,
    cover: cover,
    type: TYPE,
    sourceId: SOURCE_ID
  };
}

function _listPosts(query, page) {
  var p = parseInt(page, 10);
  if (!p || p < 1) p = 1;
  var url = BASE + '/wp-json/wp/v2/posts?per_page=20&page=' + p + '&_embed=1';
  if (query) url += '&search=' + encodeURIComponent(String(query).trim());
  return _fetchJson(url).then(function (rows) {
    if (!Array.isArray(rows)) return [];
    var out = [];
    for (var i = 0; i < rows.length; i++) {
      var item = _mapPost(rows[i]);
      if (item) out.push(item);
    }
    return out;
  });
}

function getHome() {
  return _listPosts('', 1).then(function (items) {
    return [{ id: 'latest', title: 'Film Terbaru', items: items }];
  });
}

function getHomePage(rowId, page, opts) {
  return _listPosts('', page || 1);
}

function popular(opts) {
  return _listPosts('', 1);
}

function search(query, page, opts) {
  return _listPosts(query || '', page || 1);
}

function getDetail(url, opts) {
  return _fetchHtml(url).then(function (html) {
    var s = String(html || '');
    var titleM = s.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)
      || s.match(/<title[^>]*>([^<]+)<\/title>/i);
    var coverM = s.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
    var descM = s.match(/<meta[^>]+(?:name=["']description["']|property=["']og:description["'])[^>]+content=["']([^"']+)["']/i);
    var genres = [];
    var seenG = {};
    var gm = s.match(/rel=["']category tag["'][^>]*>([^<]+)<\/a>/gi) || [];
    for (var i = 0; i < gm.length; i++) {
      var g = gm[i].match(/>([^<]+)<\/a>/i);
      if (g && g[1]) {
        var gn = _txt(g[1]);
        var gk = gn.toLowerCase();
        if (gn && !seenG[gk]) { seenG[gk] = true; genres.push(gn); }
      }
    }
    var title = titleM ? _txt(titleM[1]) : url;
    var id = String(url).replace(/\/+$/, '');
    return {
      id: id,
      title: title,
      url: url,
      cover: coverM ? coverM[1] : '',
      description: descM ? _txt(descM[1]) : '',
      status: '',
      genres: genres,
      type: TYPE,
      sourceId: SOURCE_ID,
      episodes: [{ id: id, number: '1', title: title, url: url, type: TYPE, sourceId: SOURCE_ID }]
    };
  });
}

function getEpisodes(seriesUrl, opts) {
  return getDetail(seriesUrl, opts).then(function (d) {
    return d && d.episodes ? d.episodes : [];
  });
}

function getVideoSources(episodeUrl) {
  return _fetchHtml(episodeUrl).then(function (html) {
    var s = String(html || '');
    var out = [];
    var seen = {};
    var headers = { 'Referer': BASE + '/', 'Origin': BASE };
    var re = /<iframe[^>]+src=["']([^"']+)["']/gi;
    var m;
    while ((m = re.exec(s)) !== null) {
      var src = m[1];
      if (!src || /^about:/i.test(src) || /facebook|google|ads|disqus/i.test(src)) continue;
      if (src.indexOf('//') === 0) src = 'https:' + src;
      if (seen[src]) continue;
      seen[src] = true;
      out.push({
        url: src,
        quality: 'auto',
        container: /\.m3u8(\?|$)/i.test(src) ? 'hls' : 'mp4',
        headers: headers,
        kind: 'sub',
        audioLang: 'id',
        subtitles: []
      });
    }
    return out;
  });
}
