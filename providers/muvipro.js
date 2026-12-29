// Hutatsu provider: muvipro - family WordPress film (plugin idmuvi-core / theme muvipro).
//
// Bukti DOM (docs/probe/raw/):
//   klikxxi_app.html    theme muvipro + plugins idmuvi-core-1-1-7 / idmuvi-core
//   klikxxi_cc.html     article class="item-infinite col-md-20 item has-post-thumbnail"
//                       itemscope itemtype="https://schema.org/Movie",
//                       <a href="..." itemprop="url" title="Judul">
//   s_idlix_s.html      article class="item-infinite col-md-2 item has-post-thumbnail"
//   lk21 / indoxxidlix  div class="gmr-box-content gmr-box-archive text-center"
//   probe-family-lain.txt  search ?s=renegade 200 di klikxxi.stream, lk21, idlix.casa
//
// v1.0.0: kartu dari <article> schema.org/Movie, judul dari itemprop="url" title atau
// itemprop name/headline; URL absolut menormalkan protocol-relative; dedupe kanonik.

var SOURCE_ID = 'muvipro';
var TYPE = 'movie';
var VERSION = '1.0.7';

var MIRRORS = ["https://filmlayarkaca21.xyz", "https://lk21layarkaca21film.live", "https://indoxxidlix.global", "https://idlix.casa", "https://klikxxi.media", "https://klikxxi.app", "https://animeplay.org", "https://klikxxi.stream", "https://lk21layarkacafilm.net", "https://indoxxidlix.tech"];
var BASE = MIRRORS[0];

var SKIP = ['/quality/', '/country/', '/year/', '/director/', '/cast/', '/abjad/', '/movies/', '/category/', '/tag/', '/genre', '/author/', '/wp-content/', '/wp-json/',
            '/comment', '/feed', '/about', '/contact', '/privacy', '/terms',
            '/wp-admin', '/login', '/register', '/cart', '/account'];

var NAV_TITLES = ['home', 'beranda', 'about', 'tentang', 'contact', 'kontak', 'faq',
  'login', 'register', 'search', 'cari', 'movie', 'movies', 'film', 'tv', 'series',
  'genre', 'genres', 'menu', 'next', 'prev', 'previous', 'semua', 'all', 'terbaru',
  'populer', 'popular', 'trending', 'quality', 'country', 'release-year', 'director'];

function getInfo() {
  return { name: 'Muvipro Film', lang: 'id', baseUrl: BASE, mirrors: MIRRORS,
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
    if (!r || !r.ok) throw new Error('muvipro: HTTP ' + (r ? r.status : 0) + ' ' + url);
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

// Judul kartu MUVIPRO: itemprop="url" title (bukti klikxxi_cc) lalu itemprop name/headline,
// title attr, h1-h6, alt img.
function _titleOf(attrs, inner) {
  var t = _txt(_attr(attrs, 'title')) || ''; t = t.replace(/^Permalink to:? ?/i, '');
  if (t && t.length > 1) return t;
  t = _txt(_first(inner, /itemprop="(?:name|headline)"[^>]*>([^<]{2,140})</i));
  if (t && t.length > 1) return t;
  t = _txt(_first(inner, /<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/i));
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

// Kartu sah: ada judul nyata, URL ke halaman (bukan root), bukan judul navigasi.
function _cardFrom(attrs, inner, base) {
  var url = _abs(_attr(attrs, 'href'), base);
  if (!url || !/^https?:\/\//i.test(url)) return null;
  var path = url.replace(/^https?:\/\/[^/]+/i, '').replace(/[?#].*$/, '');
  if (!path || path === '/') return null;              // root = homepage/logo -> buang
  var slug = path.replace(/\/+$/, '').split('/').pop();
  if (!slug || slug.length < 2) return null;
  if (_isJunk(url)) return null;
  var title = _titleOf(attrs, inner);
  if (!title || title.length < 1) return null;
  if (NAV_TITLES.indexOf(title.toLowerCase()) >= 0) return null;
  if (/^trailer for/i.test(title)) return null;             // link YouTube -> buang
  if (url.indexOf('youtube.com') >= 0) return null;
  return { id: _key(url), title: title, url: url,
           cover: _abs(_coverOf(inner), base), type: TYPE, sourceId: SOURCE_ID };
}

function _cards(html, base) {
  var out = [], seen = {};
  var s = String(html || '');
  var chunks = _chunks(s, 'article', '');
  if (!chunks.length) chunks = _chunks(s, 'div', 'gmr-box-archive');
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

// Genre heuristik: anchor ke /genre/ atau /category/ (belum ada itemprop genre terbukti).
function _genres(html, base) {
  var out = [], seen = {};
  var re = /<a\b[^>]*href="([^"]*\/(?:genres?|category)\/[^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, m;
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

// Episode sah: hanya URL di host situs yang sama (link download luar dibuang).
function _episodes(html, base) {
  var out = [], seen = {};
  var host = (_origin(base) || BASE).toLowerCase();
  var s = String(html || '');
  var re = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi, m;
  while ((m = re.exec(s)) !== null) {
    var url = _abs(_attr(m[1], 'href'), base);
    if (!url || !/^https?:\/\//i.test(url)) continue;
    if (_origin(url).toLowerCase() !== host) continue;
    if (!_isEpisode(url)) continue;
    if (_isJunk(url)) continue;
    var k = _key(url);
    if (seen[k]) continue;
    seen[k] = 1;
    var t = _titleOf(m[1], m[2]);
    var n = t.match(/(?:episode|ep\.?\s*)(\d{1,4})/i) || url.match(/episode[-_]?([0-9]{1,4})/i);
    out.push({ id: k, title: t || url, url: url, number: n ? n[1] : out.length + 1,
               type: TYPE, sourceId: SOURCE_ID });
  }
  return out;
}

function _searchUrl(base, q, page) {
  var n = (page && page > 1) ? page : 1;
  return base + (n > 1 ? '/page/' + n + '/' : '/') + '?s=' + encodeURIComponent(q);
}

// Coba mirror berurutan sampai yang pertama memberi hasil.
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
    return [{ id: 'popular', title: 'Film Terbaru', items: items }];
  });
}

function _mirrorUrls(path) {
  var urls = [];
  for (var i = 0; i < MIRRORS.length; i++) {
    urls.push(MIRRORS[i] + path);
  }
  return urls;
}

function getHomePage(rowId, page, opts) {
  var path = (page && page > 1) ? '/page/' + page + '/' : '/';
  return _try(_mirrorUrls(path));
}

function popular(opts) {
  return _try(_mirrorUrls('/'));
}

// search() memakai ?s=<query> (terbukti probe-family-lain.txt) dan tidak jatuh ke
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

function getDetail(url, opts) {
  var target = url || BASE;
  var base = _origin(target) || BASE;
  return _fetch(target).then(function (html) {
    var title = _txt(_first(html, /<meta property="og:title" content="([^"]+)"/i)) ||
                _txt(_first(html, /<h1\b[^>]*>([\s\S]*?)<\/h1>/i)) ||
                _txt(_first(html, /itemprop="(?:name|headline)"[^>]*>([^<]{2,})</i));
    var cover = _first(html, /<meta property="og:image" content="([^"]+)"/i) ||
                _first(html, /itemprop="image"[^>]*src="([^"]+)"/i) ||
                _first(html, /itemprop="image"[^>]*content="([^"]+)"/i);
    var desc = _txt(_first(html, /<meta property="og:description" content="([^"]+)"/i)) ||
               _txt(_first(html, /itemprop="description"[^>]*>([\s\S]*?)<\/span>/i));
    var status = _txt(_first(html, /itemprop="contentLocation"[^>]*>([^<]{2,60})</i)) ||
                 _txt(_first(html, /class="[^"]*status[^"]*"[^>]*>([^<]{2,40})</i));
    var year = _first(html, /itemprop="(?:dateCreated|copyrightYear)"[^>]*>([^<]{2,20})</i) ||
               _first(html, /<meta property="og:video:release_date" content="([^"]+)"/i);
    var eps = _episodes(html, base);
    // Film tanpa daftar episode -> satu episode (preseden archive.js).
    if (!eps.length) {
      eps = [{ id: _key(target), title: title || target, url: target, number: 1,
               type: TYPE, sourceId: SOURCE_ID }];
    }
    return { id: _key(target), title: title || target, url: target,
             cover: _abs(cover, base), description: desc, status: status,
             year: year, genres: _genres(html, base), type: TYPE,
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
  if (m) return m[1] + 'p';
  return 'auto';
}

function _embedSrc(tag) {
  var names = ['data-litespeed-src', 'data-lazy-src', 'data-src', 'data-video', 'src'];
  for (var i = 0; i < names.length; i++) {
    var v = _attr(tag, names[i]);
    if (v && !/^about:/i.test(v)) return v;
  }
  return '';
}

// Sumber video hanya dari tag media + URL ber-ekstensi video (chatbox/iklan/File dibuang).
var JUNK_EMBED = ['cbox.ws', '/comments/', 'disqus', 'facebook.com/plugins', 'twitter',
                  '/ads/', 'doubleclick', 'googlesyndication'];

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
  // Player idmuvi (#muvipro_player_content_id[data-id]) diisi AJAX; REST wp-json/wp/v2/episode/<id>
  // terbukti hanya berisi metadata JSON (bukan stream), jadi tidak ditambahkan sebagai VideoSource.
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

function getVideoSources(filmUrl) {
  var target = String(filmUrl || '');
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
