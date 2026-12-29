// Hutatsu provider: kotakanime - otakudesu.monster (theme kotakanime, WordPress).
//
// Bukti DOM (docs/probe/raw/):
//   ot_list.html      /anime-list/ 200 43792B ->
//                     <article class="kk-card animeseries">
//                     <a class="kk-card-a" href="https://otakudesu.monster/<slug>/"
//                        title="Judul">
//                     <span class="kk-thumb"><img src="https://static.anipop.xyz/poster/...">
//                     nav: /ongoing/, /completed/, /anime-list/, /movie-list/, /genre/<slug>/
//   kk_otaku.html     /?s=renegade hanya mengembalikan kerangka (kk-chip, kk-brand),
//                     TIDAK berisi kartu -> search memakai /anime-list/?s=<q>
//   d_otakudesu_monster.html  episode /nonton/<slug>-episode-<n>/
//
// v1.0.1: kartu dari <article class="kk-card"> + a.kk-card-a (judul dari title attr);
// search memakai /anime-list/?s=; episode same-host berpola episode; sumber dari
// iframe/media + atribut data-embed.

var SOURCE_ID = 'kotakanime';
var TYPE = 'anime';
var VERSION = '1.0.3';
var SITE = 'https://otakudesu.monster';
var UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

var SKIP = ['/category/', '/tag/', '/genre', '/author/', '/wp-content/', '/wp-json/',
            '/comment', '/feed', '/about', '/contact', '/privacy', '/terms', '/wp-admin',
            '/fonts.', '/gmpg.org'];

var NAV_TITLES = ['home', 'beranda', 'film', 'movie', 'movies', 'series', 'genre', 'genres',
  'ongoing', 'completed', 'anime list', 'animelist', 'movie list', 'movielist', 'list',
  'search', 'cari', 'menu', 'next', 'prev', 'previous', 'semua', 'all', 'terbaru',
  'populer', 'popular', 'otakudesu'];

function getInfo() {
  return { name: 'OtakuDesu', lang: 'id', baseUrl: SITE,
           logo: SITE + '/favicon.ico', type: TYPE, version: VERSION };
}

function _abs(href) {
  var h = String(href || '').trim();
  if (!h || h.charAt(0) === '#') return '';
  if (/^(javascript|mailto|data|about|tel):/i.test(h)) return '';
  if (/^https?:\/\//i.test(h)) return h;
  if (h.indexOf('//') === 0) return 'https:' + h;
  if (h.charAt(0) === '/') return SITE + '/' + h.replace(/^\/+/, '');
  return SITE + '/' + h.replace(/^\.?\//, '');
}

function _key(url) {
  var s = String(url || '');
  var hi = s.indexOf('#');
  var frag = '';
  if (hi >= 0) { frag = s.substring(hi); s = s.substring(0, hi); }
  var qi = s.indexOf('?');
  var head = s, pairs = [];
  if (qi >= 0) {
    head = s.substring(0, qi);
    pairs = s.substring(qi + 1).split('&').filter(function (p) { return !!p; });
    pairs.sort();
  }
  head = head.toLowerCase().replace(/\/+$/, '');
  return head + (pairs.length ? '?' + pairs.join('&') : '') + frag.toLowerCase();
}

function _txt(html) {
  return String(htmlText(html))
    .replace(/&amp;/g, '&').replace(/&#0?38;/g, '&').replace(/&nbsp;/g, ' ')
    .replace(/&#8217;|&#8216;/g, "'").replace(/&#8220;|&#8221;/g, '"')
    .replace(/&#(\d+);/g, function (m, d) {
      var c = parseInt(d, 10);
      return (c > 31 && c < 65536) ? String.fromCharCode(c) : ' ';
    });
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

function _first(html, re) {
  var m = String(html || '').match(re);
  return (m && m[1]) ? m[1] : '';
}

function _fetch(url) {
  return fetch(url, { headers: { 'User-Agent': UA, 'Accept': 'text/html' } }).then(function (r) {
    if (!r || !r.ok) throw new Error('kotakanime: HTTP ' + (r ? r.status : 0) + ' ' + url);
    return r.body || '';
  });
}

function _chunks(html, tag, cls) {
  var out = [];
  var open = new RegExp('<' + tag + '(\\s[^>]*)?>', 'gi');
  var needle = String(cls || '').toLowerCase();
  var s = String(html || '');
  var low = s.toLowerCase();
  var m;
  while ((m = open.exec(s)) !== null) {
    if (needle && m[0].toLowerCase().indexOf(needle) < 0) continue;
    var from = m.index + m[0].length;
    var end = low.indexOf('</' + tag, from);
    if (end < 0) continue;
    out.push(s.substring(from, end));
  }
  return out;
}

function _links(chunk) {
  var out = [];
  var re = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi, m;
  while ((m = re.exec(String(chunk || ''))) !== null) out.push({ attrs: m[1], inner: m[2] });
  return out;
}

function _isJunk(u) {
  var p = String(u).toLowerCase();
  for (var i = 0; i < SKIP.length; i++) if (p.indexOf(SKIP[i]) >= 0) return true;
  return false;
}

function _isEpisode(u) { return /episode|\/eps\/|\/ep\d|-ep\d|#ep-/i.test(String(u)); }

function _coverOf(chunk) {
  var names = ['data-src', 'data-lazy-src', 'src'];
  for (var i = 0; i < names.length; i++) {
    var v = _attr(chunk, names[i]);
    if (v && !/^about:/i.test(v) && v.indexOf('http') === 0) return v;
  }
  return _first(chunk, /<img\b[^>]*\bsrc="([^"]+)"/i);
}

// Kartu kotakanime: <article class="kk-card animeseries"> + <a class="kk-card-a"
// title="Judul"> (bukti ot_list.html), poster di span.kk-thumb.
function _cardFrom(attrs, inner) {
  var url = _abs(_attr(attrs, 'href'));
  if (!url || !/^https?:\/\//i.test(url)) return null;
  var path = url.replace(/^https?:\/\/[^/]+/i, '').replace(/[?#].*$/, '');
  if (!path || path === '/') return null;
  var slug = path.replace(/\/+$/, '').split('/').pop();
  if (!slug || slug.length < 2) return null;
  if (_isJunk(url)) return null;
  var title = _txt(_attr(attrs, 'title')) ||
              _txt(_first(inner, /<img\b[^>]*alt="([^"]{2,140})"/i)) ||
              _txt(_first(inner, /<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/i)) ||
              _txt(inner);
  if (!title || title.length < 2) return null;
  if (NAV_TITLES.indexOf(title.toLowerCase()) >= 0) return null;
  return { id: _key(url), title: title, url: url, cover: _abs(_coverOf(inner)),
           type: TYPE, sourceId: SOURCE_ID };
}

function _cards(html) {
  var out = [], seen = {};
  var chunks = _chunks(html, 'article', 'kk-card');
  if (!chunks.length) chunks = _chunks(html, 'div', 'kk-card');
  if (!chunks.length) chunks = _chunks(html, 'a', 'kk-card');
  var i, j;
  for (i = 0; i < chunks.length; i++) {
    var links = _links(chunks[i]);
    for (j = 0; j < links.length; j++) {
      var c = _cardFrom(links[j].attrs, links[j].inner);
      if (!c) continue;
      var k = _key(c.url);
      if (seen[k]) continue;
      seen[k] = 1;
      out.push(c);
    }
    if (out.length >= 40) return out.slice(0, 40);
  }
  return out;
}

// Episode: anchor same-host berpola episode (bukti /nonton/<slug>-episode-<n>/).
function _episodes(html) {
  var out = [], seen = {};
  var re = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi, m;
  var s = String(html || '');
  while ((m = re.exec(s)) !== null) {
    var url = _abs(_attr(m[1], 'href'));
    if (!url || !_isEpisode(url)) continue;
    var k = _key(url);
    if (seen[k]) continue;
    seen[k] = 1;
    var t = _txt(_attr(m[1], 'title')) || _txt(m[2]) || url;
    var n = t.match(/episode\s*(\d{1,4})/i) || url.match(/episode[-_]?([0-9]{1,4})/i);
    out.push({ id: k, title: t || url, url: url, number: n ? n[1] : out.length + 1,
               type: TYPE, sourceId: SOURCE_ID });
  }
  return out;
}

function _genres(html) {
  var out = [], seen = {};
  var re = /<a\b[^>]*href="([^"]*\/genres?\/[^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, m;
  while ((m = re.exec(String(html || ''))) !== null) {
    var t = _txt(m[2]);
    if (!t || t.length > 30) continue;
    var k = t.toLowerCase();
    if (seen[k]) continue;
    seen[k] = 1;
    out.push(t);
  }
  return out.slice(0, 12);
}

function getHome() {
  return popular({}).then(function (items) {
    return [{ id: 'popular', title: 'Anime Terbaru', items: items },
            { id: 'ongoing', title: 'Ongoing', items: [] }];
  });
}

function getHomePage(rowId, page, opts) {
  var n = (page && page > 1) ? page : 1;
  var map = { ongoing: '/ongoing/', completed: '/completed/', movie: '/movie-list/',
              anime: '/anime-list/' };
  var path = map[rowId] || '/anime-list/';
  var sep = path.charAt(path.length - 1) === '/' ? '' : '/';
  return _fetch(SITE + path + sep + (n > 1 ? 'page/' + n + '/' : '')).then(_cards);
}

function popular(opts) {
  return _fetch(SITE + '/anime-list/').then(_cards);
}

// search: bukti kk_otaku.html menunjukkan /?s= hanya mengembalikan kerangka, jadi
// dipakai /anime-list/?s= (halaman daftar yang kartunya terbukti).
function search(query, page, opts) {
  var q = String(query || '').trim();
  if (!q) return Promise.resolve([]);
  var n = (page && page > 1) ? page : 1;
  var url = SITE + '/anime-list/?s=' + encodeURIComponent(q) + (n > 1 ? '&paged=' + n : '');
  return _fetch(url).then(function (html) {
    var items = _cards(html).filter(function (it) { return !_isEpisode(it.url); });
    if (items.length) return items;
    return _fetch(SITE + '/anime/?s=' + encodeURIComponent(q)).then(function (h2) {
      return _cards(h2).filter(function (it) { return !_isEpisode(it.url); });
    });
  });
}

function getDetail(url, opts) {
  var target = String(url || SITE).replace(/#.*$/, '');
  return _fetch(target).then(function (html) {
    var title = _txt(_first(html, /<meta property="og:title" content="([^"]+)"/i)) ||
                _txt(_first(html, /<h1\b[^>]*>([\s\S]*?)<\/h1>/i));
    var cover = _first(html, /<meta property="og:image" content="([^"]+)"/i) ||
                _first(html, /<img\b[^>]*\bsrc="([^"]+)"/i);
    var desc = _txt(_first(html, /<meta property="og:description" content="([^"]+)"/i)) ||
               _txt(_first(html, /<meta name="description" content="([^"]+)"/i));
    var eps = _episodes(html);
    if (!eps.length) {
      eps = [{ id: _key(target), title: title || target, url: target, number: 1,
               type: TYPE, sourceId: SOURCE_ID }];
    }
    return { id: _key(target), title: title || target, url: target,
             cover: _abs(cover), description: desc, status: '',
             genres: _genres(html), type: TYPE, sourceId: SOURCE_ID, episodes: eps };
  });
}

function getEpisodes(seriesUrl, opts) {
  return getDetail(seriesUrl, opts).then(function (d) { return (d && d.episodes) || []; });
}

function _quality(u) {
  var m = /[^0-9](240|360|480|720|1080|1440|2160)p/i.exec(String(u));
  return m ? m[1] + 'p' : 'auto';
}

function _embedSrc(tag) {
  var names = ['data-litespeed-src', 'data-lazy-src', 'data-src', 'data-video', 'src'];
  for (var i = 0; i < names.length; i++) {
    var v = _attr(tag, names[i]);
    if (v && !/^about:/i.test(v)) return v;
  }
  return '';
}

var JUNK = ['cbox.ws', 'disqus', 'facebook.com/plugins', '/ads/', 'doubleclick',
            'google-analytics'];

function _videoSources(html) {
  var headers = { 'User-Agent': UA, 'Referer': SITE + '/' };
  var out = [], seen = {};
  function add(src) {
    var u = _abs(src);
    if (!u || !/^https?:\/\//i.test(u)) return;
    var p = u.toLowerCase();
    for (var i = 0; i < JUNK.length; i++) if (p.indexOf(JUNK[i]) >= 0) return;
    if (u.indexOf('\\/\\/') >= 0) return;
    if (/\.(json|js|css|png|jpe?g|webp|gif|svg|woff2?|ttf)(\?|$)/i.test(u)) return;
    var k = _key(u);
    if (seen[k]) return;
    seen[k] = 1;
    out.push({ url: u, quality: _quality(u),
               container: /\.m3u8(\?|$)/i.test(u) ? 'hls' : 'mp4',
               headers: headers, kind: 'sub', audioLang: 'id', subtitles: [] });
  }
  var s = String(html || '');
  var re = /<(?:iframe|video|source|embed)\b[^>]*>/gi, m;
  while ((m = re.exec(s)) !== null) add(_embedSrc(m[0]));
  var re2 = /data-embed\s*=\s*"([^"]{6,200})"/gi;
  while ((m = re2.exec(s)) !== null) add(m[1]);
  var re3 = /https?:\/\/[^"'<>\s]+\.m3u8[^"'<>\s]*/gi;
  while ((m = re3.exec(s)) !== null) add(m[0]);
  var re4 = /https?:\/\/[^"'<>\s]+\.(?:mp4|webm)[^"'<>\s]*/gi;
  while ((m = re4.exec(s)) !== null) add(m[0]);
  return out;
}

function getVideoSources(episodeUrl) {
  var target = String(episodeUrl || '').replace(/#.*$/, '');
  var fallback = function () {
    return (typeof extractVideo === 'function')
      ? Promise.resolve(extractVideo(target, { headers: { 'Referer': SITE + '/' } }))
          .catch(function () { return []; })
      : Promise.resolve([]);
  };
  return _fetch(target).then(function (html) {
    var found = _videoSources(html);
    return fallback().then(function (ex) {
      var all = found.concat(ex && ex.length ? ex : []);
      var out = [], seen = {};
      for (var i = 0; i < all.length; i++) {
        var s2 = all[i];
        if (!s2 || !s2.url) continue;
        var k = _key(s2.url);
        if (seen[k]) continue;
        seen[k] = 1;
        out.push(s2);
      }
      return out;   // [] berarti player JS-rendered -> dicatat apa adanya
    });
  }).catch(function () { return fallback(); });
}
