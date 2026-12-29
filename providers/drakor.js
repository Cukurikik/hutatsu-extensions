// Hutatsu provider: drakor - drama Korea (drakorid.to), non-WordPress.
//
// Bukti DOM (docs/probe/raw/):
//   s_drakorid_cari.html  article class="movie-list-card" + a.movie-list-card__media + img
//   dr_ep.html            <button class="episode-pick-item episode-pick-num"
//                         data-episode="1" data-ep-label="Episode 1">
//                         (episode dipilih di halaman yang sama, tanpa href)
//   dr_det2.html          <iframe src='https://www.youtube.com/embed/pBKCq3m-f8s'>
//                         poster asli: https://assets.d-cdn.me/img/2026/11/…jpg
//   probe-search-lain.txt /cari.html?q= 200
//
// v1.0.3: daftar episode dibangun dari tombol data-episode/data-ep-label (bukan anchor),
// URL = halaman + '#ep-N' sebagai penanda episode yang unik; cover memprioritaskan
// poster asli dan membuang logo.png / logo-putih.png / loader.gif.

var SOURCE_ID = 'drakor';
var TYPE = 'drama';
var VERSION = '1.0.7';
var BASE = 'https://drakorid.to';

var SKIP = ['api.drakor.la', '/assets/', '/category/', '/tag/', '/author/', '/wp-content/',
            '/wp-json/', '/comment', '/about', '/contact', '/privacy', '/terms', '/login',
            '/register', '/kategori/'];

var NAV_TITLES = ['home', 'beranda', 'about', 'tentang', 'contact', 'kontak', 'faq',
  'login', 'register', 'search', 'cari', 'drama', 'series', 'genre', 'genres', 'menu',
  'next', 'prev', 'previous', 'semua', 'all', 'terbaru', 'populer', 'popular',
  'ongoing', 'completed', 'kategori', 'category', 'iklan'];

var BAD_IMG = ['logo.png', 'logo-putih.png', 'loader.gif', 'placeholder',
               'analytics', 'segment.com', 'google-analytics', 'gravatar']

function getInfo() {
  return { name: 'Drakor ID', lang: 'id', baseUrl: BASE,
           logo: BASE + '/favicon.ico', type: TYPE, version: VERSION };
}

function _origin(u) {
  var m = /^(https?:\/\/[^/]+)/i.exec(String(u || ''));
  return m ? m[1] : '';
}

function _abs(href, base) {
  var h = String(href || '').trim();
  if (!h || h.charAt(0) === '#') return '';
  if (/^(javascript|mailto|data|about|tel):/i.test(h)) return '';
  if (/^https?:\/\//i.test(h)) return h;
  if (h.indexOf('//') === 0) return 'https:' + h;
  var root = _origin(base) || BASE;
  if (h.charAt(0) === '/') return root + '/' + h.replace(/^\/+/, '');
  return root + '/' + h.replace(/^\.?\//, '');
}

// Kunci dedupe: urutan query berbeda dianggap sama. Fragment '#ep-N' dipertahankan
// agar tiap episode punya id unik walau halamannya sama.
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
  return fetch(url, { headers: { 'Accept': 'text/html' } }).then(function (r) {
    if (!r || !r.ok) throw new Error('drakor: HTTP ' + (r ? r.status : 0) + ' ' + url);
    return r.body || '';
  });
}

function _chunks(html, tag, classNeedle) {
  var out = [];
  var open = new RegExp('<' + tag + '(\\s[^>]*)?>', 'gi');
  var needle = String(classNeedle || '').toLowerCase();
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

function _titleOf(attrs, inner) {
  var t = _txt(_attr(attrs, 'title'));
  if (t && t.length > 1) return t;
  t = _txt(_first(inner, /<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/i));
  if (t && t.length > 1) return t;
  t = _txt(_first(inner, /<img\b[^>]*alt="([^"]{2,140})"/i));
  return t || _txt(inner);
}

function _isImage(u) {
  var p = String(u || '').toLowerCase();
  if (!/^https?:/.test(p)) return false;
  if (p.indexOf('.js') > 0 || p.indexOf('.css') > 0) return false;
  for (var i = 0; i < BAD_IMG.length; i++) if (p.indexOf(BAD_IMG[i]) >= 0) return false;
  return /\.(jpg|jpeg|png|webp|avif|gif)(\?|$)/.test(p);
}

function _coverOf(chunk) {
  var m = String(chunk).match(/<img\b[^>]*>/gi) || [];
  for (var i = 0; i < m.length; i++) {
    var names = ['data-src', 'data-lazy-src', 'src'];
    for (var j = 0; j < names.length; j++) {
      var v = _attr(m[i], names[j]);
      if (v && _isImage(v)) return v;
    }
    var ss = _attr(m[i], 'srcset');
    if (ss) {
      var first = ss.split(',')[0].split(' ')[0];
      if (_isImage(first)) return first;
    }
  }
  for (var k = 0; k < m.length; k++) {
    var csv = _first(m[k], /, (\S+)/);
    if (csv && _isImage(csv)) return csv;
  }
  return '';
}

// Kartu sah: judul nyata, URL ke halaman (bukan root), bukan judul navigasi.
function _cardFrom(attrs, inner, base) {
  var url = _abs(_attr(attrs, 'href'), base);
  if (!url || !/^https?:\/\//i.test(url)) return null;
  var path = url.replace(/^https?:\/\/[^/]+/i, '').replace(/[?#].*$/, '');
  if (!path || path === '/') return null;
  var slug = path.replace(/\/+$/, '').split('/').pop();
  if (!slug || slug.length < 2) return null;
  if (_isJunk(url)) return null;
  if (url.indexOf('youtube.com') >= 0) return null;
  var title = _titleOf(attrs, inner);
  if (!title || title.length < 2) return null;
  if (NAV_TITLES.indexOf(title.toLowerCase()) >= 0) return null;
  return { id: _key(url), title: title, url: url,
           cover: _abs(_coverOf(inner), base), type: TYPE, sourceId: SOURCE_ID };
}

// Tier 1: <article class="movie-list-card"> (bukti s_drakorid_cari.html).
// Tier 2: anchor ber-gambar.
function _cards(html, base) {
  var out = [], seen = {};
  var s = String(html || '');
  var chunks = _chunks(s, 'article', 'card');
  if (!chunks.length) chunks = _chunks(s, 'article', '');
  var i, j;
  for (i = 0; i < chunks.length; i++) {
    var links = _links(chunks[i]);
    for (j = 0; j < links.length; j++) {
      var c = _cardFrom(links[j].attrs, links[j].inner, base);
      if (!c) continue;
      var k = _key(c.url);
      if (seen[k]) continue;
      seen[k] = 1;
      out.push(c);
    }
    if (out.length >= 40) return out.slice(0, 40);
  }
  if (!out.length) {
    var re = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi, m;
    while ((m = re.exec(s)) !== null) {
      if (m[2].toLowerCase().indexOf('<img') < 0) continue;
      var c3 = _cardFrom(m[1], m[2], base);
      if (!c3) continue;
      var k3 = _key(c3.url);
      if (seen[k3]) continue;
      seen[k3] = 1;
      out.push(c3);
      if (out.length >= 40) break;
    }
  }
  return out.slice(0, 40);
}

// Episode: tombol <button ... data-episode="N" data-ep-label="Episode N"> (bukti
// dr_ep.html). URL memakai halaman + '?ep=N' (terbukti 200 di PROBE.md).
function _episodes(html, pageUrl) {
  var out = [], seen = {};
  var base = String(pageUrl || '').replace(/[?#].*$/, '');
  var re = /<button\b([^>]*)>/gi, m;
  var s = String(html || '');
  while ((m = re.exec(s)) !== null) {
    var n = _attr(m[1], 'data-episode');
    if (!n || !/^[0-9]{1,4}$/.test(n)) continue;
    var label = _txt(_attr(m[1], 'data-ep-label')) || ('Episode ' + n);
    var url = base + '?ep=' + encodeURIComponent(n);
    var k = _key(url);
    if (seen[k]) continue;
    seen[k] = 1;
    out.push({ id: k, title: label, url: url, number: n,
               type: TYPE, sourceId: SOURCE_ID });
  }
  return out;
}

function _genres(html, base) {
  var out = [], seen = {};
  var re = /<a\b[^>]*href="([^"]*(?:kategori|category|genre)[^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, m;
  while ((m = re.exec(String(html || ''))) !== null) {
    var t = _txt(m[2]);
    if (!t || t.length > 30) continue;
    if (/^(kategori|category)$/i.test(t)) continue;
    var k = t.toLowerCase();
    if (seen[k]) continue;
    seen[k] = 1;
    out.push(t);
  }
  return out.slice(0, 12);
}

function _try(urls) {
  var last = null;
  var go = function (i) {
    if (i >= urls.length) { if (last) throw last; return []; }
    return _fetch(urls[i]).then(function (html) {
      var items = _cards(html, BASE).filter(function (it) {
        return !_isEpisode(it.url);
      });
      return items.length ? items : go(i + 1);
    }).catch(function (e) { last = e; return go(i + 1); });
  };
  return Promise.resolve(go(0));
}

function getHome() {
  return popular({}).then(function (items) {
    return [{ id: 'popular', title: 'Drama Korea Terbaru', items: items }];
  });
}

function getHomePage(rowId, page, opts) {
  var slug = (rowId === 'popular') ? 'drama-populer' : 'drama-ongoing';
  var n = (page && page > 1) ? page : 1;
  return _try([BASE + '/' + slug + '/' + (n > 1 ? n : '')]);
}

function popular(opts) {
  return _try([BASE + '/drama-populer/', BASE + '/']);
}

// search() memakai /cari.html?q= (terbukti probe-search-lain.txt); tidak jatuh ke
// daftar populer: kalau tidak ada hasil, dikembalikan kosong.
function search(query, page, opts) {
  var q = String(query || '').trim();
  if (!q) return Promise.resolve([]);
  var n = (page && page > 1) ? page : 1;
  return _try([BASE + '/cari.html?q=' + encodeURIComponent(q) + (n > 1 ? '&page=' + n : '')])
    .then(function (items) {
      return items.filter(function (it) { return !_isEpisode(it.url); });
    });
}

function getDetail(url, opts) {
  var target = String(url || BASE).replace(/#.*$/, '');
  var base = _origin(target) || BASE;
  return _fetch(target).then(function (html) {
    var title = _txt(_first(html, /<meta property="og:title" content="([^"]+)"/i)) ||
                _txt(_first(html, /<h1\b[^>]*>([\s\S]*?)<\/h1>/i));
    var og = _first(html, /<meta property="og:image" content="([^"]+)"/i);
    var cover = _isImage(og) ? og : _coverOf(html);
    if (!cover) {
      var imgs = String(html).match(/<img\b[^>]*>/gi) || [];
      for (var q = 0; q < imgs.length; q++) {
        var cand = _attr(imgs[q], "data-src") || _attr(imgs[q], "src");
        if (cand && _isImage(cand)) { cover = cand; break; }
      }
    }
    var desc = _txt(_first(html, /<meta property="og:description" content="([^"]+)"/i)) ||
               _txt(_first(html, /<meta name="description" content="([^"]+)"/i));
    var eps = _episodes(html, target);
    if (!eps.length) {
      eps = [{ id: _key(target), title: title || target, url: target, number: 1,
               type: TYPE, sourceId: SOURCE_ID }];
    }
    return { id: _key(target), title: title || target, url: target,
             cover: _abs(cover, base), description: desc,
             status: '', genres: _genres(html, base), type: TYPE,
             sourceId: SOURCE_ID, episodes: eps };
  });
}

function getEpisodes(seriesUrl, opts) {
  return getDetail(seriesUrl, opts).then(function (d) {
    return (d && d.episodes) ? d.episodes : [];
  });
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

var JUNK_EMBED = ['cbox.ws', '/comments/', 'disqus', 'facebook.com/plugins', 'twitter',
                  'google-analytics', '/ads/', 'doubleclick', 'googlesyndication'];

function _videoSources(html, base) {
  var root = _origin(base) || BASE;
  var headers = { 'Referer': root + '/', 'Origin': root };
  var out = [], seen = {};
  function accept(u) {
    if (!u || !/^https?:\/\//i.test(u)) return false;
    var p = u.toLowerCase();
    for (var i = 0; i < JUNK_EMBED.length; i++) if (p.indexOf(JUNK_EMBED[i]) >= 0) return false;
    if (u.indexOf('\\/\\/') >= 0) return false;
    if (/\.(json|js|css|png|jpe?g|webp|gif|svg|woff2?|ttf)(\?|$)/i.test(u)) return false;
    if (/\/document$/.test(p)) return false;
    return true;
  }
  function add(src) {
    var u = _abs(src, base);
    if (!accept(u)) return;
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
  var re2 = /https?:\/\/[^"'<>\s]+\.m3u8[^"'<>\s]*/gi;
  while ((m = re2.exec(s)) !== null) add(m[0]);
  var re3 = /https?:\/\/[^"'<>\s]+\.(?:mp4|webm)[^"'<>\s]*/gi;
  while ((m = re3.exec(s)) !== null) add(m[0]);
  return out;
}

function getVideoSources(episodeUrl) {
  var target = String(episodeUrl || '').replace(/#.*$/, '');
  var base = _origin(target) || BASE;
  var fallback = function () {
    return (typeof extractVideo === 'function')
      ? Promise.resolve(extractVideo(target, { headers: { 'Referer': base + '/' } }))
          .catch(function () { return []; })
      : Promise.resolve([]);
  };
  return _fetch(target).then(function (html) {
    var found = _videoSources(html, base);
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
      return out;
    });
  }).catch(function () { return fallback(); });
}
