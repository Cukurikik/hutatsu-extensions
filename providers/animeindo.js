// Hutatsu provider: animeindo - anime-indo.lol (non-WordPress).
//
// Bukti DOM (docs/probe/raw/):
//   lol_s2.html       /?q=renegade 200 22624B -> 16x class="list-anime", 7x zvithumb
//                     <a href="/<slug>-episode-<n>/">
//                       <div class="list-anime">
//                         <img class="lazy" data-original="https://anime-indo.lol/img/Psyren.jpg"
//                              src="/loading.gif" alt="Psyren"/>
//                         <p>Psyren</p><span class="eps">10</span>
//                       </div>
//                     </a>
//   anime_indo_lol.html nav /anime-list/, /movie/, /jadwal/, /list-genre/; form search
//   lol_ep.html        episode 200 -> <iframe id="tontonin"
//                      src="https://play.xtwap.top/btube3.php?url=...">; class="server cur"
//
// Catatan desain: href kartu ada di TAG PEMBUKA <a>, sedangkan isi div.list-anime hanya
// img/p/span. Karena itu kartu dibaca dengan satu regex yang memasangkan keduanya, bukan
// dengan _chunks yang hanya mengembalikan isi elemen.
// v1.0.4: search /?q=; cover dari data-original (src adalah placeholder loading.gif).

var SOURCE_ID = 'animeindo';
var TYPE = 'anime';
var VERSION = '1.0.8';
var SITE = 'https://anime-indo.lol';
var HOST = 'anime-indo.lol';
var UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

var SKIP = ['/wp-content/', '/wp-json/', '/about', '/contact', '/privacy', '/terms',
            '/login', '/register', '/dcma.php', '/privacy-police.php', '/search.php',
            '/list-genre/', '/jadwal/'];

var NAV_TITLES = ['home', 'beranda', 'about', 'tentang', 'contact', 'kontak', 'faq',
  'login', 'register', 'search', 'cari', 'anime', 'genre', 'genres', 'list', 'anime list',
  'jadwal', 'movie', 'movies', 'film', 'menu', 'next', 'prev', 'previous', 'semua', 'all',
  'dcma', 'disclaimer', 'privacy police'];

function getInfo() {
  return { name: 'AnimeIndo', lang: 'id', baseUrl: SITE,
           logo: SITE + '/favicon.png', type: TYPE, version: VERSION };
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

function _sameHost(u) {
  var m = /^https?:\/\/([^/]+)/i.exec(String(u || ''));
  return m ? m[1].toLowerCase() === HOST : false;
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
    if (!r || !r.ok) throw new Error('animeindo: HTTP ' + (r ? r.status : 0) + ' ' + url);
    return r.body || '';
  });
}

function _isJunk(u) {
  var p = String(u).toLowerCase();
  for (var i = 0; i < SKIP.length; i++) if (p.indexOf(SKIP[i]) >= 0) return true;
  return false;
}

function _isEpisode(u) {
  return /episode|\/ep\d|-ep\d|ep-\d|#ep-/i.test(String(u));
}

// Cover: data-original dulu, karena src pada markup kartu adalah placeholder /loading.gif.
function _coverOf(inner) {
  var m = String(inner).match(/<img\b[^>]*>/i);
  if (!m) return '';
  var names = ['data-original', 'data-src', 'data-lazy-src', 'src'];
  for (var i = 0; i < names.length; i++) {
    var v = _attr(m[0], names[i]);
    if (!v || /^about:/i.test(v)) continue;
    if (v.indexOf('http') === 0) return v;
    if (v.charAt(0) === '/' && v.indexOf('loading.gif') < 0) return _abs(v);
  }
  return '';
}

// Judul kartu: alt <img> (bukti alt="Psyren"), lalu <p>Psyren</p>, lalu h1-h6, lalu title.
function _titleOf(attrs, inner) {
  var t = _txt(_first(inner, /<img\b[^>]*alt="([^"]{2,140})"/i));
  if (t && t.length > 1) return t;
  t = _txt(_first(inner, /<p\b[^>]*>([^<]{2,140})</i));
  if (t && t.length > 1) return t;
  t = _txt(_first(inner, /<h[1-6]\b[^>]*>([\s\S]*?)<\/h[1-6]>/i));
  if (t && t.length > 1) return t;
  t = _txt(_attr(attrs, 'title'));
  return t || _txt(inner);
}

// Kartu sah: href same-host ke halaman konten, judul nyata, bukan judul navigasi.
function _cardFrom(attrs, inner) {
  var url = _abs(_attr(attrs, 'href'));
  if (!url || !_sameHost(url)) return null;
  var path = url.replace(/^https?:\/\/[^/]+/i, '').replace(/[?#].*$/, '');
  if (!path || path === '/') return null;
  var slug = path.replace(/\/+$/, '').split('/').pop();
  if (!slug || slug.length < 2) return null;
  if (_isJunk(url)) return null;
  var title = _titleOf(attrs, inner);
  if (!title || title.length < 2) return null;
  if (NAV_TITLES.indexOf(title.toLowerCase()) >= 0) return null;
  return { id: _key(url), title: title, url: url, cover: _coverOf(inner),
           type: TYPE, sourceId: SOURCE_ID };
}

// Hasil search.php: <table class="otable"> berisi td.vithumb (img) + td.videsc (a title).
function _otableCards(html) {
  var out = [], seen = {};
  var re = /<table\b[^>]*class="[^"]*otable[^"]*"[^>]*>([\s\S]*?)<\/table>/gi, m;
  var s = String(html || '');
  while ((m = re.exec(s)) !== null) {
    var block = m[1];
    var descLink = block.match(/<td\b[^>]*class="[^"]*videsc[^"]*"[^>]*>[\s\S]*?<a\b([^>]*)>([\s\S]*?)<\/a>/i);
    if (!descLink) descLink = block.match(/<a\b([^>]*)>([\s\S]*?)<\/a>/i);
    if (!descLink) continue;
    var url = _abs(_attr(descLink[1], 'href'));
    if (!url || !_sameHost(url) || _isJunk(url)) continue;
    var title = _txt(descLink[2]) || _txt(_attr(descLink[1], 'title'));
    if (!title || title.length < 2 || NAV_TITLES.indexOf(title.toLowerCase()) >= 0) continue;
    var k = _key(url);
    if (seen[k]) continue;
    seen[k] = 1;
    out.push({ id: k, title: title, url: url, cover: _coverOf(block),
               type: TYPE, sourceId: SOURCE_ID });
    if (out.length >= 40) break;
  }
  return out;
}

// Kartu grid beranda: <a href="..."> <div class="list-anime"> ... </div> </a>
function _listAnimeCards(html) {
  var out = [], seen = {};
  var s = String(html || '');
  var re1 = /<a\b([^>]*)>\s*<div\b[^>]*class="[^"]*list-anime[^"]*"[^>]*>([\s\S]*?)<\/div>/gi, m;
  while ((m = re1.exec(s)) !== null) {
    var c = _cardFrom(m[1], m[2]);
    if (!c) continue;
    var k = _key(c.url);
    if (seen[k]) continue;
    seen[k] = 1;
    out.push(c);
    if (out.length >= 40) return out;
  }
  return out;
}

// Tier 1a: <table class="otable"> (bukti /search.php?q=naruto).
// Tier 1b: <a href="..."> <div class="list-anime"> (bukti beranda).
// Tier 2 fallback: anchor same-host untuk halaman daftar (/anime-list/ dsb).
function _cards(html, strict) {
  var ot = _otableCards(html);
  if (ot.length) return ot;
  var la = _listAnimeCards(html);
  if (la.length) return la;
  if (strict) return [];

  var out = [], seen = {};
  var s = String(html || '');
  var re2 = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi, m;
  while ((m = re2.exec(s)) !== null) {
    var c2 = _cardFrom(m[1], m[2]);
    if (!c2) continue;
    var k2 = _key(c2.url);
    if (seen[k2]) continue;
    seen[k2] = 1;
    out.push(c2);
    if (out.length >= 40) break;
  }
  return out;
}

function _isNavEpisodeLabel(label) {
  var clean = String(label || '')
    .replace(/&laquo;|&raquo;|&lt;|&gt;|«|»/gi, '')
    .trim().toLowerCase();
  return /^(prev|previous|next|sebelumnya|berikutnya|semua episode)$/.test(clean);
}

// Episode: utamakan <div class="ep"> (bukti /anime/psyren/) dan buang tautan navigasi Prev/Next.
function _episodes(html) {
  var s = String(html || '');
  var epBox = _first(s, /<div\b[^>]*class="[^"]*\bep\b[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
  var scope = epBox || s;
  var out = [], seen = {};
  var re = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi, m;
  while ((m = re.exec(scope)) !== null) {
    var url = _abs(_attr(m[1], 'href'));
    if (!url || !_sameHost(url) || !_isEpisode(url)) continue;
    var t = _txt(_attr(m[1], 'title')) || _txt(_first(m[2], /<p\b[^>]*>([^<]{2,140})</i)) ||
            _txt(_first(m[2], /<img\b[^>]*alt="([^"]{2,140})"/i)) || _txt(m[2]) || url;
    if (_isNavEpisodeLabel(t)) continue;
    var k = _key(url);
    if (seen[k]) continue;
    seen[k] = 1;
    var n = t.match(/episode\s*(\d{1,4})/i) || url.match(/episode[-_]?([0-9]{1,4})/i);
    var label = /^\d+$/.test(t.trim()) ? ('Episode ' + t.trim()) : (t || url);
    out.push({ id: k, title: label, url: url, number: n ? n[1] : out.length + 1,
               type: TYPE, sourceId: SOURCE_ID });
  }
  return out;
}

function getHome() {
  return popular({}).then(function (items) {
    return [{ id: 'popular', title: 'Anime Terbaru', items: items }];
  });
}

function getHomePage(rowId, page, opts) {
  var n = (page && page > 1) ? page : 1;
  var path = (rowId === 'movie') ? '/movie/' : '/anime-list/';
  return _fetch(SITE + path + (n > 1 ? n + '/' : '')).then(function (html) { return _cards(html, false); });
}

function popular(opts) {
  return _fetch(SITE + '/').then(function (html) { return _cards(html, false); });
}

// search: /search.php?q=<kata> terbukti mengembalikan hasil nyata di <table class="otable">
// dan halaman kosong untuk query tanpa hasil (berbeda dari /?q= yang menampilkan Update Terbaru).
function search(query, page, opts) {
  var q = String(query || '').trim();
  if (!q) return Promise.resolve([]);
  var n = (page && page > 1) ? page : 1;
  var url = SITE + '/search.php?q=' + encodeURIComponent(q) + (n > 1 ? '&page=' + n : '');
  return _fetch(url).then(function (html) { return _cards(html, true); });
}

function getDetail(url, opts) {
  var target = String(url || SITE).replace(/#.*$/, '');
  return _fetch(target).then(function (html) {
    var title = _txt(_first(html, /<meta property="og:title" content="([^"]+)"/i)) ||
                _txt(_first(html, /<h1\b[^>]*>([\s\S]*?)<\/h1>/i)) ||
                _txt(_first(html, /class="title"[^>]*>([^<]{2,140})</i));
    var cover = _first(html, /<meta property="og:image" content="([^"]+)"/i) ||
                _first(html, /<img\b[^>]*data-original="([^"]+)"/i) ||
                _first(html, /<img\b[^>]*\bsrc="([^"]+)"/i);
    var desc = _txt(_first(html, /<meta property="og:description" content="([^"]+)"/i)) ||
               _txt(_first(html, /<meta name="description" content="([^"]+)"/i));
    var eps = _episodes(html);
    if (!eps.length) {
      eps = [{ id: _key(target), title: title || target, url: target, number: 1,
               type: TYPE, sourceId: SOURCE_ID }];
    }
    return { id: _key(target), title: title || target, url: target,
             cover: _abs(cover), description: desc, status: '', genres: [],
             type: TYPE, sourceId: SOURCE_ID, episodes: eps };
  });
}

function getEpisodes(seriesUrl, opts) {
  return getDetail(seriesUrl, opts).then(function (d) { return (d && d.episodes) || []; });
}

function _quality(u) {
  var m = /[^0-9](240|360|480|720|1080|1440|2160)p/i.exec(String(u));
  return m ? m[1] + 'p' : 'auto';
}

// Sumber: iframe id=tontonin (bukti lol_ep.html play.xtwap.top) + tag media + data-embed.
function _videoSources(html) {
  var headers = { 'User-Agent': UA, 'Referer': SITE + '/' };
  var out = [], seen = {};
  function add(src) {
    var u = _abs(src);
    if (!u || !/^https?:\/\//i.test(u)) return;
    var p = u.toLowerCase();
    if (p.indexOf('/ads/') >= 0 || p.indexOf('facebook') >= 0) return;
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
  while ((m = re.exec(s)) !== null) {
    var v = _attr(m[0], 'data-litespeed-src') || _attr(m[0], 'data-src') ||
            _attr(m[0], 'src') || _attr(m[0], 'data-video');
    if (v && !/^about:/i.test(v)) add(v);
  }
  var re2 = /data-(?:embed|video)\s*=\s*"([^"]{6,400})"/gi;
  while ((m = re2.exec(s)) !== null) add(m[1]);
  var re3 = /https?:\/\/[^"'<>\s]+\.m3u8[^"'<>\s]*/gi;
  while ((m = re3.exec(s)) !== null) add(m[0]);
  var re4 = /https?:\/\/[^"'<>\s]+\.(?:mp4|webm)[^"'<>\s]*/gi;
  while ((m = re4.exec(s)) !== null) add(m[0]);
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
  var target = String(episodeUrl || '').replace(/#.*$/, '');
  var headers = { 'User-Agent': UA, 'Referer': SITE + '/' };
  var fallback = function () {
    return (typeof extractVideo === 'function')
      ? Promise.resolve(extractVideo(target, { headers: headers }))
          .catch(function () { return []; })
      : Promise.resolve([]);
  };
  return _fetch(target).then(function (html) {
    var found = _videoSources(html);
    return _resolveEmbeds(found, headers).then(function (resolved) {
      return fallback().then(function (ex) {
        return _dedupeSources(resolved.concat(ex && ex.length ? ex : []));
      });
    });
  }).catch(function () { return fallback(); });
}
