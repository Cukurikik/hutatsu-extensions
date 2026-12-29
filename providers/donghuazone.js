// Hutatsu provider: donghuazone - www.donghuazone.com (Blogger, 4K donghua).
//
// Bukti DOM (docs/probe/raw/):
//   dz_cari.html    search 200 -> <article class='post-outer-container' itemscope
//                   itemtype='https://schema.org/CreativeWork'><div class='thumbnail'>
//                   <a class='gbox' href='https://www.donghuazone.com/2026/12/
//                   ...-episode-256-4k-indo-sub.html' itemprop='url'><img alt='...'>
//   pl_dz.html      detail 200 822452B -> data-embed="ID_YOUTUBE" + embed.js
//                   (player Blogger dirender JS dari data-embed)
//
// v1.0.1: sumber video membaca atribut data-embed dan tag media; bila player murni JS
// (data-embed="ID_YOUTUBE" tanpa URL), itu dicatat apa adanya, bukan dipalsukan.

var SOURCE_ID = 'donghuazone';
var TYPE = 'anime';
var VERSION = '1.0.8';
var SITE = 'https://www.donghuazone.com';
var UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

var SKIP = ['/search', '/label/', '/p/', '/about', '/contact', '/privacy', '/disclaimer'];
var NAV_TITLES = ['home', 'beranda', 'about', 'contact', 'privacy', 'dmca', 'disclaimer',
  'search', 'cari', 'label', 'genre', 'menu', 'next', 'prev', 'previous', 'semua', 'all'];

function getInfo() {
  return { name: 'Donghua Zone', lang: 'id', baseUrl: SITE,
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
  return fetch(url, {
    headers: {
      'User-Agent': UA,
      'Accept': 'text/html',
      'Accept-Language': 'id-ID,id;q=0.9,en;q=0.8',
      'Referer': SITE + '/'
    }
  }).then(function (r) {
    if (!r || !r.ok) throw new Error('donghuazone: HTTP ' + (r ? r.status : 0) + ' ' + url);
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

function _isJunk(u) {
  var p = String(u).toLowerCase();
  for (var i = 0; i < SKIP.length; i++) if (p.indexOf(SKIP[i]) >= 0) return true;
  return false;
}

function _isEpisode(u) { return /episode|\/ep\d|-ep\d/i.test(String(u)); }

// Kartu hanya dari article.post-outer-container; judul dari itemprop name / alt img / h1-h3.
function _cards(html) {
  var out = [], seen = {};
  var list = _chunks(html, 'article', 'post-outer-container');
  for (var i = 0; i < list.length; i++) {
    var a = String(list[i]).match(/<a\b([^>]*)>([\s\S]*?)<\/a>/i);
    if (!a) continue;
    var url = _abs(_attr(a[1], 'href'));
    if (!url || !/^https?:\/\//i.test(url)) continue;
    if (_isJunk(url)) continue;
    var title = _txt(_first(list[i], /itemprop="(?:name|headline)"[^>]*>([^<]{2,160})</i)) ||
                _txt(_first(list[i], /<img\b[^>]*alt="([^"]{2,160})"/i)) ||
                _txt(_first(list[i], /<h[1-3]\b[^>]*>([\s\S]*?)<\/h[1-3]>/i));
    if (!title || title.length < 2) continue;
    if (NAV_TITLES.indexOf(title.toLowerCase()) >= 0) continue;
    var k = _key(url);
    if (seen[k]) continue;
    seen[k] = 1;
    var cover = _attr(a[1], 'data-src') || _first(a[2], /<img\b[^>]*\bsrc="([^"]+)"/i);
    out.push({ id: k, title: title, url: url, cover: _abs(cover),
               type: TYPE, sourceId: SOURCE_ID });
    if (out.length >= 40) break;
  }
  return out;
}

function _genres(html) {
  var out = [], seen = {};
  var re = /<a\b[^>]*href="([^"]*\/label\/[^"]*)"[^>]*>([\s\S]*?)<\/a>/gi, m;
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
    return [{ id: 'popular', title: 'Donghua Terbaru', items: items }];
  });
}

function getHomePage(rowId, page, opts) {
  var n = (page && page > 1) ? page : 1;
  return _fetch(SITE + (n > 1 ? '/search?max-results=24&start=' + ((n - 1) * 24) : '/')).then(_cards);
}

function popular(opts) { return _fetch(SITE + '/').then(_cards); }

// Blogger: /search?q= dicoba dulu, lalu ?q=. Tidak jatuh ke daftar populer.
function search(query, page, opts) {
  var q = String(query || '').trim();
  if (!q) return Promise.resolve([]);
  var enc = encodeURIComponent(q);
  var n = (page && page > 1) ? page : 1;
  var extra = n > 1 ? '&max-results=24&start=' + ((n - 1) * 24) : '';
  return _fetch(SITE + '/search?q=' + enc + extra).then(function (html) {
    var items = _cards(html);
    if (items.length) return items;
    return _fetch(SITE + '/?q=' + enc + extra).then(_cards);
  });
}

function getDetail(url, opts) {
  var target = url || SITE;
  return _fetch(target).then(function (html) {
    var title = _txt(_first(html, /<meta property="og:title" content="([^"]+)"/i)) ||
                _txt(_first(html, /<h1\b[^>]*>([\s\S]*?)<\/h1>/i));
    var cover = _first(html, /<meta property="og:image" content="([^"]+)"/i) ||
                _first(html, /<img\b[^>]*\bsrc="([^"]+)"/i);
    var desc = _txt(_first(html, /<meta property="og:description" content="([^"]+)"/i)) ||
               _txt(_first(html, /<meta name="description" content="([^"]+)"/i));
    var eps = [];
    var seen = {};
    var re = /<a\b([^>]*)>([\s\S]*?)<\/a>/gi, m;
    var s = String(html || '');
    while ((m = re.exec(s)) !== null) {
      var u = _abs(_attr(m[1], 'href'));
      if (!u || u.indexOf('donghuazone.com') < 0 || !_isEpisode(u)) continue;
      var k = _key(u);
      if (seen[k]) continue;
      seen[k] = 1;
      var t = _txt(_first(m[2], /<[^>]+>([^<]{3,})</)) || _txt(m[2]) || u;
      var n = t.match(/episode\s*(\d{1,4})/i) || u.match(/episode[-_]?([0-9]{1,4})/i);
      eps.push({ id: k, title: t, url: u, number: n ? n[1] : eps.length + 1,
                 type: TYPE, sourceId: SOURCE_ID });
    }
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

var PLACEHOLDER_EMBED = ['ID_YOUTUBE', 'ID_VIDEO', 'YOUTUBE_ID'];
var JUNK = ['cbox.ws', 'disqus', 'facebook.com/plugins', '/ads/', 'doubleclick', 'whatsapp.com'];

function _decodeEntities(u) {
  return String(u || '')
    .replace(/&amp;/g, '&')
    .replace(/&#0?38;/g, '&')
    .replace(/&#0?39;/g, "'")
    .replace(/&quot;/g, '"');
}

// Sumber video: tag media, tombol changeServer(btn, 'url'), atribut data-embed/data-video, URL media langsung.
function _videoSources(html) {
  var headers = { 'User-Agent': UA, 'Referer': SITE + '/' };
  var out = [], seen = {};
  function accept(u) {
    if (!u || !/^https?:\/\//i.test(u)) return false;
    var p = u.toLowerCase();
    for (var i = 0; i < JUNK.length; i++) if (p.indexOf(JUNK[i]) >= 0) return false;
    if (u.indexOf('\\/\\/') >= 0) return false;
    if (/\.(json|js|css|png|jpe?g|webp|gif|svg|woff2?|ttf)(\?|$)/i.test(u)) return false;
    return true;
  }
  function add(src) {
    var u = _abs(_decodeEntities(src));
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
  while ((m = re.exec(s)) !== null) {
    var v = _attr(m[0], 'data-litespeed-src') || _attr(m[0], 'data-lazy-src') || _attr(m[0], 'data-src') || _attr(m[0], 'src');
    if (v && !/^about:/i.test(v)) add(v);
  }
  var reCs = /changeServer\s*\([^,)]*,\s*['"]([^'"]{6,300})['"]\s*\)/gi;
  while ((m = reCs.exec(s)) !== null) add(m[1]);
  var re2 = /data-embed\s*=\s*"([^"]{6,200})"/gi;
  while ((m = re2.exec(s)) !== null) {
    var dv = String(m[1]).toUpperCase();
    var isPh = false;
    for (var ph = 0; ph < PLACEHOLDER_EMBED.length; ph++) {
      if (dv === PLACEHOLDER_EMBED[ph]) isPh = true;
    }
    if (!isPh) add(m[1]);
  }
  var re3 = /data-(?:video|src|url|player)\s*=\s*"(https?:[^"]{6,200})"/gi;
  while ((m = re3.exec(s)) !== null) add(m[1]);
  var re4 = /https?:\/\/[^"'<>\s]+\.m3u8[^"'<>\s]*/gi;
  while ((m = re4.exec(s)) !== null) add(m[0]);
  var re5 = /https?:\/\/[^"'<>\s]+\.(?:mp4|webm)[^"'<>\s]*/gi;
  while ((m = re5.exec(s)) !== null) add(m[0]);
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
  var headers = { 'User-Agent': UA, 'Referer': SITE + '/' };
  var fallback = function () {
    return (typeof extractVideo === 'function')
      ? Promise.resolve(extractVideo(target, { headers: headers }))
          .catch(function () { return []; })
      : Promise.resolve([]);
  };
  return _fetch(target).then(function (html) {
    var found = _videoSources(html);
    if (!found.length) return fallback();
    return _resolveEmbeds(found, headers);
  }).catch(function () { return fallback(); });
}
