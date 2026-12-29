// Hutatsu provider: animestream - family WordPress/AnimeList, banyak mirror.
//
// Bukti DOM (docs/probe/raw/):
//   anichin_my.html      form action="https://anichin.my/" method="get", input name="s"
//                        -> search memakai ?s=<query>
//   anichin_co.html      kartu <article class="bs"> - satu artikel = satu judul
//   d_animekhor_org.html article.hentry itemtype CreativeWorkSeries
//   d_samehadaku_li.html article.bs itemtype CreativeWork, itemprop url/headline
//   sh_series_as.html    halaman seri /donghua/renegade-immortal/ 200 200265B: berisi
//                        link episode same-host + link download acefile.co (host lain)
//   d_co_ep.html         episode 200 -> <iframe src="https://ok.ru/videoembed/17083591297714">
//   probe-embed-evidence.txt:
//     animexin.dev  episode 200 -> <iframe src="https://geo.dailymotion...">
//     samehadaku.li episode 200 -> <iframe src="https://www.blogger.com/video.g?token=...">
//     anoboy.be     episode 200 -> <iframe src="about:blank" data-litespeed-src="...">
//   probe-search-relevant.txt  anichin.my 403 (rate-limit) -> mirror dipakai bergiliran
//
// v1.3.1: _cards mengambil kartu dari SEMUA <article>, bukan berhenti setelah artikel
// pertama (penyebab search cuma 1 hasil). Sumber video hanya embed/media nyata:
// chatbox cbox.ws, file JSON/cache, href "/document", dan URL ter-escape dibuang.

var SOURCE_ID = 'animestream';
var TYPE = 'anime';
var VERSION = '1.3.5';

var MIRRORS = ['https://anichin.co', 'https://animexin.dev', 'https://animekhor.org',
               'https://samehadaku.li', 'https://anoboy.be', 'https://donghuaria.com',
               'https://lmanime.com', 'https://misterdonghua.com', 'https://nontondonghua.com',
               'https://otakudesu.me.uk', 'https://anichin.my', 'https://myanimeku.com'];
var BASE = MIRRORS[0];

var SKIP = ['/category/', '/tag/', '/genre', '/author/', '/wp-content/', '/wp-json/',
            '/comment', '/feed', '/about', '/contact', '/privacy', '/terms',
            '/wp-admin', '/login', '/register', '/random', '/bookmark', '/schedule'];

// Embed yang bukan pemutar video (bukti smoke: sumber sampah sebelumnya).
var EMBED_JUNK = ['cbox.ws', '/comments/', 'disqus', 'facebook.com/plugins',
  'twitter', '/ads/', 'doubleclick', 'googlesyndication'];

var NAV_TITLES = ['home', 'beranda', 'about', 'tentang', 'contact', 'kontak', 'faq',
  'login', 'register', 'search', 'cari', 'anime', 'animelist', 'anime list', 'donghua',
  'genre', 'genres', 'menu', 'episode', 'episodes', 'series', 'ongoing', 'completed',
  'movie', 'movies', 'schedule', 'bookmark', 'bookmarks', 'surprise me', 'random',
  'next', 'prev', 'previous', 'semua', 'all', 'terbaru', 'populer', 'popular'];

function getInfo() {
  return { name: 'AnimeStream', lang: 'id', baseUrl: BASE, mirrors: MIRRORS,
           logo: BASE + '/favicon.ico', type: TYPE, version: VERSION };
}

function _origin(u) {
  var m = /^(https?:\/\/[^/]+)/i.exec(String(u || ''));
  return m ? m[1] : '';
}

// Absolut: http(s), protocol-relative //host/path, atau path relatif.
// Buang about:, data:, javascript:, mailto:, tel:, anchor murni (#).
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

// Kunci dedupe: urutan parameter query berbeda dianggap URL sama.
function _key(url) {
  var s = String(url || '');
  var qi = s.indexOf('?');
  if (qi < 0) return s.toLowerCase().replace(/\/+$/, '');
  var head = s.substring(0, qi).toLowerCase().replace(/\/+$/, '');
  var pairs = s.substring(qi + 1).split('&').filter(function (p) { return !!p; });
  pairs.sort();
  return head + '?' + pairs.join('&');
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
    if (!r || !r.ok) throw new Error('animestream: HTTP ' + (r ? r.status : 0) + ' ' + url);
    return r.body || '';
  });
}

// Potongan isi elemen <tag ...>isi</tag>, difilter class bila classNeedle diisi.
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
  while ((m = re.exec(String(chunk || ''))) !== null) {
    out.push({ attrs: m[1], inner: m[2] });
  }
  return out;
}

function _isJunk(u) {
  var p = String(u).toLowerCase();
  for (var i = 0; i < SKIP.length; i++) if (p.indexOf(SKIP[i]) >= 0) return true;
  return false;
}

function _isEpisode(u) {
  return /episode|\/eps\/|\/ep\d|-ep\d|ep-\d/i.test(String(u));
}

function _titleOf(attrs, inner) {
  var t = _txt(_first(inner, /itemprop="(?:headline|name)"[^>]*>([^<]{2,140})</i));
  if (t && t.length > 1) return t;
  t = _txt(_first(inner, /<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/i));
  if (t && t.length > 1) return t;
  t = _txt(_attr(attrs, 'title'));
  if (t && t.length > 1) return t;
  t = _txt(_first(inner, /<img\b[^>]*alt="([^"]{2,140})"/i));
  return t || _txt(inner);
}

function _coverOf(chunk) {
  var names = ['data-src', 'data-lazy-src', 'data-litespeed-src', 'data-original', 'src'];
  for (var i = 0; i < names.length; i++) {
    var v = _attr(chunk, names[i]);
    if (v && !/^about:/i.test(v)) return v;
  }
  return _first(chunk, /<img\b[^>]*\bsrc="([^"]+)"/i) ||
         _first(chunk, /<img\b[^>]*\bsrcset="([^" ]+)/i);
}

// Kartu sah: judul nyata, URL ke halaman (bukan root/logo), bukan judul navigasi.
function _cardFrom(attrs, inner, base) {
  var url = _abs(_attr(attrs, 'href'), base);
  if (!url || !/^https?:\/\//i.test(url)) return null;
  var path = url.replace(/^https?:\/\/[^/]+/i, '').replace(/[?#].*$/, '');
  if (!path || path === '/') return null;              // root = homepage/logo -> buang
  var slug = path.replace(/\/+$/, '').split('/').pop();
  if (!slug || slug.length < 2) return null;
  if (_isJunk(url)) return null;
  var title = _titleOf(attrs, inner);
  if (!title || title.length < 2) return null;
  if (NAV_TITLES.indexOf(title.toLowerCase()) >= 0) return null;
  return { id: _key(url), title: title, url: url,
           cover: _abs(_coverOf(inner), base), type: TYPE, sourceId: SOURCE_ID };
}

// v1.3.1: semua <article> diproses (sebelumnya berhenti setelah yang pertama, jadi
// search hanya mengembalikan satu judul).
function _cards(html, base) {
  var out = [], seen = {};
  var s = String(html || '');
  var chunks = _chunks(s, 'article', '');
  if (!chunks.length) chunks = _chunks(s, 'div', 'bs');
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
      if (out.length >= 40) return out;
    }
  }
  if (!out.length) {
    // fallback: anchor ber-gambar (kartu tanpa <article>); link nav biasanya tanpa img.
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

function _num(t) {
  var m = /(?:episode|ep\.?\s*|eps\s*)(\d{1,4})/i.exec(String(t || ''));
  if (m) return parseInt(m[1], 10);
  var n = /(\d{1,4})/.exec(String(t || ''));
  return n ? parseInt(n[1], 10) : 0;
}

// Episode sah: hanya URL di host situs sendiri (link download acefile.co dkk dibuang).
function _episodes(html, base) {
  var out = [], seen = {};
  var host = (_origin(base) || BASE).toLowerCase();
  var s = String(html || '');
  var list = [];
  var chunks = _chunks(s, 'article', '');
  var i, j;
  for (i = 0; i < chunks.length; i++) {
    var links = _links(chunks[i]);
    for (j = 0; j < links.length; j++) list.push(links[j]);
  }
  if (!list.length) {
    var re = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi, m;
    while ((m = re.exec(s)) !== null) list.push({ attrs: m[1], inner: m[2] });
  }
  for (i = 0; i < list.length; i++) {
    var url = _abs(_attr(list[i].attrs, 'href'), base);
    if (!url || !/^https?:\/\//i.test(url)) continue;
    if (_origin(url).toLowerCase() !== host) continue;  // host lain -> buang
    if (!_isEpisode(url)) continue;
    if (_isJunk(url)) continue;
    var k = _key(url);
    if (seen[k]) continue;
    seen[k] = 1;
    var t = _titleOf(list[i].attrs, list[i].inner);
    out.push({ id: k, title: t || url, url: url,
               number: _num(t) || out.length + 1, type: TYPE, sourceId: SOURCE_ID });
  }
  return out;
}

function _genres(html, base) {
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

function _listing(base, slug, page) {
  var n = (page && page > 1) ? page : 1;
  return base + '/' + slug + (n > 1 ? '/page/' + n + '/' : '/') +
         '?status=&type=&order=update';
}

function _searchUrl(base, q, page) {
  var n = (page && page > 1) ? page : 1;
  return base + (n > 1 ? '/page/' + n + '/' : '/') + '?s=' + encodeURIComponent(q);
}

// Coba mirror berurutan sampai yang pertama memberi hasil (anichin.my bisa 403).
function _try(urls) {
  var last = null;
  var go = function (i) {
    if (i >= urls.length) { if (last) throw last; return []; }
    return _fetch(urls[i]).then(function (html) {
      var items = _cards(html, _origin(urls[i]) || BASE).filter(function (it) {
        return !_isEpisode(it.url);
      });
      return items.length ? items : go(i + 1);
    }).catch(function (e) { last = e; return go(i + 1); });
  };
  return Promise.resolve(go(0));
}

function getHome() {
  return popular({}).then(function (items) {
    return [{ id: 'popular', title: 'Anime Terbaru', items: items }];
  });
}

function getHomePage(rowId, page, opts) {
  var slug = (rowId === 'series') ? 'series' : 'anime';
  var n = page || 1;
  var urls = [];
  for (var i = 0; i < MIRRORS.length; i++) urls.push(_listing(MIRRORS[i], slug, n));
  return _try(urls);
}

function popular(opts) {
  var p = (opts && opts.page) || 1;
  var urls = [];
  for (var i = 0; i < MIRRORS.length; i++) urls.push(_listing(MIRRORS[i], 'anime', p));
  for (var j = 0; j < MIRRORS.length; j++) urls.push(_listing(MIRRORS[j], 'series', p));
  return _try(urls);
}

// search() memakai ?s=<query> (bukti form anichin_my.html) dan tidak jatuh ke
// daftar populer: kalau tidak ada hasil, dikembalikan kosong.
function search(query, page, opts) {
  var q = String(query || '').trim();
  if (!q) return Promise.resolve([]);
  var n = (page && page > 1) ? page : 1;
  var urls = [_searchUrl(BASE, q, n)];
  for (var i = 0; i < MIRRORS.length; i++) {
    if (_origin(MIRRORS[i]) !== _origin(BASE)) urls.push(_searchUrl(MIRRORS[i], q, n));
  }
  return _try(urls).then(function (items) {
    return items.filter(function (it) { return !_isEpisode(it.url); });
  });
}

// Halaman tanpa daftar episode (movie) tetap dapat satu episode implisit dari embed
// halaman itu, supaya getVideoSources punya target nyata.
function _implicitEpisode(html, url, base) {
  if (_videoSources(html, base).length === 0) return [];
  var t = _txt(_first(html, /<meta property="og:title" content="([^"]+)"/i)) ||
          _txt(_first(html, /<h1\b[^>]*>([\s\S]*?)<\/h1>/i)) || url;
  return [{ id: _key(url), title: t || url, url: url, number: 1,
            type: TYPE, sourceId: SOURCE_ID }];
}

function getDetail(url, opts) {
  var target = url || BASE;
  var base = _origin(target) || BASE;
  return _fetch(target).then(function (html) {
    var title = _txt(_first(html, /<meta property="og:title" content="([^"]+)"/i)) ||
                _txt(_first(html, /<h1\b[^>]*>([\s\S]*?)<\/h1>/i)) ||
                _txt(_first(html, /itemprop="headline"[^>]*>([^<]{2,})</i));
    var cover = _first(html, /<meta property="og:image" content="([^"]+)"/i) ||
                _first(html, /itemprop="image"[^>]*src="([^"]+)"/i) ||
                _first(html, /itemprop="image"[^>]*content="([^"]+)"/i);
    var desc = _txt(_first(html, /<meta property="og:description" content="([^"]+)"/i)) ||
               _txt(_first(html, /itemprop="description"[^>]*>([\s\S]*?)<\/span>/i));
    var status = _txt(_first(html, /class="[^"]*status[^"]*"[^>]*>([^<]{2,40})</i));
    var eps = _episodes(html, base);
    if (!eps.length) eps = _implicitEpisode(html, target, base);
    return { id: _key(target), title: title || target, url: target,
             cover: _abs(cover, base), description: desc, status: status,
             genres: _genres(html, base), type: TYPE, sourceId: SOURCE_ID,
             episodes: eps };
  });
}

function getEpisodes(seriesUrl, opts) {
  return getDetail(seriesUrl, opts).then(function (d) {
    return (d && d.episodes) ? d.episodes : [];
  });
}

function _quality(u) {
  var m = /[^0-9](240|360|480|720|1080|1440|2160)p/i.exec(String(u));
  if (m) return m[1] + "p";
  return "auto";
}

// Prioritas atribut embed, dari bukti anoboy.be: data-litespeed-src sebelum src
// (src-nya about:blank).
function _embedSrc(tag) {
  var names = ['data-litespeed-src', 'data-lazy-src', 'data-src', 'data-video', 'src'];
  for (var i = 0; i < names.length; i++) {
    var v = _attr(tag, names[i]);
    if (v && !/^about:/i.test(v)) return v;
  }
  return '';
}

// Sumber video hanya dari tag media + URL ber-ekstensi video.
function _videoSources(html, base) {
  var root = _origin(base) || BASE;
  var headers = { 'Referer': root + '/', 'Origin': root };
  var out = [], seen = {};
  function accept(u) {
    if (!u || !/^https?:\/\//i.test(u)) return false;
    var p = u.toLowerCase();
    for (var i = 0; i < EMBED_JUNK.length; i++) if (p.indexOf(EMBED_JUNK[i]) >= 0) return false;
    if (u.indexOf('\\/\\/') >= 0) return false;                       // URL ter-escape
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

function _dedupeSources(list) {
  var out = [], seen = {};
  for (var i = 0; i < list.length; i++) {
    var s2 = list[i];
    if (!s2 || !s2.url) continue;
    var k = _key(s2.url);
    if (seen[k]) continue;
    seen[k] = 1;
    out.push(s2);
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
  var base = _origin(target) || BASE;
  var headers = { 'Referer': base + '/' };
  var fallback = function () {
    return (typeof extractVideo === 'function')
      ? Promise.resolve(extractVideo(target, { headers: headers }))
          .catch(function () { return []; })
      : Promise.resolve([]);
  };
  return _fetch(target).then(function (html) {
    var found = _videoSources(html, base);
    return _resolveEmbeds(found, headers).then(function (resolved) {
      return fallback().then(function (ex) {
        // [] berarti player JS-rendered -> dicatat apa adanya, tidak dipalsukan.
        return _dedupeSources(resolved.concat(ex && ex.length ? ex : []));
      });
    });
  }).catch(function () { return fallback(); });
}
