// Hutatsu provider: rebahinlk21 - Rebahin LK21 (WordPress + idmuvi/muvipro).
//
// Bukti probe:
//   - `/` berupa landing page portal (42 kartu rbp-poster, tanpa form search).
//   - `/wp-json/wp/v2/posts?per_page=...&_embed=1` -> HTTP 200 JSON (judul, link, cover).
//   - `/wp-json/wp/v2/posts?search=avatar&_embed=1` -> HTTP 200 JSON.
//   - Halaman detail `/<slug>/` -> HTTP 200 (theme muvipro + plugin idmuvi).

var SOURCE_ID = 'rebahinlk21';
var TYPE = 'movie';
var VERSION = '1.0.2';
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

function _decodeEntities(u) {
  return String(u || '')
    .replace(/&amp;/g, '&')
    .replace(/&#0?38;/g, '&')
    .replace(/&#0?39;/g, "'")
    .replace(/&quot;/g, '"');
}

function _attr(tag, name) {
  var s = String(tag || '');
  var n = String(name).toLowerCase() + '=';
  var i = s.toLowerCase().indexOf(n);
  if (i < 0) return '';
  var t = s.substring(i + n.length);
  var q = t.charAt(0);
  if (q === '"' || q === "'") {
    var e = t.indexOf(q, 1);
    return e < 0 ? '' : t.substring(1, e);
  }
  var m = /[^ >]+/.exec(t);
  return m ? m[0] : '';
}

function _dedupeSources(list) {
  var out = [];
  var seen = {};
  for (var i = 0; i < list.length; i++) {
    var s = list[i];
    if (!s || !s.url) continue;
    var k = String(s.url).toLowerCase().replace(/\/+$/, '');
    if (seen[k]) continue;
    seen[k] = true;
    out.push(s);
  }
  return out;
}

function _resolveEmbeds(found, headers) {
  if (typeof extractVideo !== 'function' || !found.length) return Promise.resolve(found);
  var limit = Math.min(found.length, 6);
  var jobs = [];
  for (var i = 0; i < limit; i++) {
    (function (src) {
      if (/\.(m3u8|mp4|webm)(\?|$)/i.test(src.url)) {
        jobs.push(Promise.resolve([src]));
        return;
      }
      jobs.push(
        Promise.resolve(extractVideo(src.url, { headers: headers }))
          .then(function (res) { return (res && res.length) ? res : [src]; })
          .catch(function () { return [src]; })
      );
    })(found[i]);
  }
  return Promise.all(jobs).then(function (lists) {
    var merged = [];
    for (var j = 0; j < lists.length; j++) merged = merged.concat(lists[j] || []);
    for (var k = limit; k < found.length; k++) merged.push(found[k]);
    return _dedupeSources(merged);
  });
}

function getVideoSources(episodeUrl) {
  var target = String(episodeUrl || '');
  var headers = { 'Referer': BASE + '/', 'Origin': BASE };
  var fallback = function () {
    return (typeof extractVideo === 'function')
      ? Promise.resolve(extractVideo(target, { headers: headers }))
          .catch(function () { return []; })
      : Promise.resolve([]);
  };
  return _fetchHtml(target).then(function (html) {
    var s = String(html || '');
    var found = [];
    var seen = {};
    var names = ['data-litespeed-src', 'data-lazy-src', 'data-src', 'src'];
    var re = /<iframe\b[^>]*>/gi;
    var m;
    while ((m = re.exec(s)) !== null) {
      var src = '';
      for (var i = 0; i < names.length; i++) {
        var v = _attr(m[0], names[i]);
        if (v && !/^about:/i.test(v)) { src = v; break; }
      }
      src = _decodeEntities(src).trim();
      if (!src || /^about:/i.test(src) || /facebook|google|ads|disqus|cbox\.ws/i.test(src)) continue;
      if (src.indexOf('//') === 0) src = 'https:' + src;
      if (!/^https?:\/\//i.test(src)) continue;
      if (seen[src]) continue;
      seen[src] = true;
      found.push({
        url: src,
        quality: 'auto',
        container: /\.m3u8(\?|$)/i.test(src) ? 'hls' : 'mp4',
        headers: headers,
        kind: 'sub',
        audioLang: 'id',
        subtitles: []
      });
    }
    if (!found.length) return fallback();
    return _resolveEmbeds(found, headers);
  }).catch(function () { return fallback(); });
}
