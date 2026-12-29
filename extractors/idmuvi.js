// Extractor Hutatsu: idmuvi — theme muvipro (LK21, klikxxi, indoxxidlix, idlix, animeplay).
//
// Bukti live terverifikasi (2026-12-29):
//   - lk21layarkaca21film.live/eps/renegade-nell-season-1-episode-1/ (data-id="64408", tab p1, p2)
//     POST /wp-admin/admin-ajax.php
//     Content-Type: application/x-www-form-urlencoded; charset=UTF-8
//     body: action=muvipro_player_content&tab=p1&post_id=64408
//     -> 200 <div class="gmr-embed-responsive clearfix"><iframe src="https://playerekusu.stream/v/2VcG0paaJtBU/" ...>
//     tab=p2 -> 200 <IFRAME SRC="https://vidhidevip.com/embed/etjg3c9u7zt5" ...>
//   - klikxxi.media/eps/avatar-seven-havens-season-1-episode-13/ (redirect dari klikxxi.stream,
//     data-id="112856", tab p1..p4) -> 200 <iframe src="https://player.abyssplayer.com/EiSmR30kv" ...>
//   - Sumber JS asli: litespeed bundle di lk21layarkaca21film.live:
//     xhttp.send('action=muvipro_player_content&tab='+tab_name+'&post_id='+post_id)

var VERSION = '1.2.0';
var HOSTS = [
  'lk21layarkaca21film.live',
  'lk21layarkacafilm.net',
  'klikxxi.stream',
  'klikxxi.media',
  'klikxxi.app',
  'indoxxidlix.global',
  'indoxxidlix.tech',
  'idlix.casa',
  'animeplay.org'
];

var JUNK_EMBED = [
  'cbox.ws', '/comments/', 'disqus', 'facebook.com/plugins',
  'twitter', '/ads/', 'doubleclick', 'googlesyndication'
];

function getInfo() {
  return { id: 'idmuvi', name: 'idmuvi player', version: VERSION, hosts: HOSTS };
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
  var root = _origin(base);
  if (!root) return '';
  if (h.charAt(0) === '/') return root + '/' + h.replace(/^\/+/, '');
  return root + '/' + h.replace(/^\.?\//, '');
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

function _decodeEntities(u) {
  return String(u || '')
    .replace(/&amp;/g, '&')
    .replace(/&#0?38;/g, '&')
    .replace(/&#0?39;/g, "'")
    .replace(/&quot;/g, '"');
}

function _acceptEmbed(u) {
  if (!u || !/^https?:\/\//i.test(u)) return false;
  var p = u.toLowerCase();
  for (var i = 0; i < JUNK_EMBED.length; i++) {
    if (p.indexOf(JUNK_EMBED[i]) >= 0) return false;
  }
  if (/\.(json|js|css|png|jpe?g|webp|gif|svg|woff2?|ttf)(\?|$)/i.test(u)) return false;
  return true;
}

function _parseSources(html, base) {
  var s = String(html || '');
  var root = _origin(base);
  var headers = root ? { 'Referer': root + '/', 'Origin': root } : {};
  var out = [], seen = {};
  var names = ['data-litespeed-src', 'data-lazy-src', 'data-src', 'src'];

  function add(raw) {
    var u = _abs(_decodeEntities(raw), base);
    if (!_acceptEmbed(u)) return;
    var k = u.toLowerCase().replace(/\/+$/, '');
    if (seen[k]) return;
    seen[k] = 1;
    out.push({
      url: u,
      quality: 'auto',
      container: /\.m3u8(\?|$)/i.test(u) ? 'hls' : 'mp4',
      headers: headers,
      kind: 'sub',
      audioLang: 'id',
      subtitles: []
    });
  }

  var re = /<(?:iframe|video|source|embed)\b[^>]*>/gi, m;
  while ((m = re.exec(s)) !== null) {
    for (var i = 0; i < names.length; i++) {
      var v = _attr(m[0], names[i]);
      if (v && !/^about:/i.test(v)) { add(v); break; }
    }
  }
  var re2 = /https?:\/\/[^"'<>\s]+\.(?:m3u8|mp4|webm)[^"'<>\s]*/gi;
  while ((m = re2.exec(s)) !== null) add(m[0]);
  return out;
}

function _findPostId(html) {
  var s = String(html || '');
  var m = /<[^>]*id=["']muvipro_player_content_id["'][^>]*>/i.exec(s);
  if (!m) return '';
  return _attr(m[0], 'data-id');
}

function _findAjaxUrl(html, origin) {
  var m = /var\s+mvpp\s*=\s*\{[^}]*["']ajax_url["']\s*:\s*["']([^"']+)["']/i.exec(String(html || ''));
  if (m && m[1]) return m[1].replace(/\\\//g, '/');
  return origin ? origin + '/wp-admin/admin-ajax.php' : '';
}

function _findTabs(html) {
  var s = String(html || '');
  var tabs = [], seen = {};
  var re = /href=["']#(p\d+)["']/gi, m;
  while ((m = re.exec(s)) !== null) {
    var t = m[1].toLowerCase();
    if (!seen[t]) { seen[t] = 1; tabs.push(t); }
  }
  if (!tabs.length) {
    var re2 = /id=["'](p\d+)["'][^>]*tab-content-ajax|tab-content-ajax[^>]*id=["'](p\d+)["']/gi;
    while ((m = re2.exec(s)) !== null) {
      var t2 = (m[1] || m[2] || '').toLowerCase();
      if (t2 && !seen[t2]) { seen[t2] = 1; tabs.push(t2); }
    }
  }
  return tabs.length ? tabs : ['p1', 'p2'];
}

function _fetchTab(ajaxUrl, tab, postId, referer) {
  var body = 'action=muvipro_player_content&tab=' + encodeURIComponent(tab) +
             '&post_id=' + encodeURIComponent(postId);
  return fetch(ajaxUrl, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8',
      'Referer': referer
    },
    body: body
  }).then(function (r) {
    if (!r || !r.ok) return [];
    return r.text().then(function (html) {
      return _parseSources(html, referer);
    });
  }).catch(function () { return []; });
}

function _isOwnHost(u) {
  var m = /^https?:\/\/([^/]+)/i.exec(String(u || ''));
  if (!m) return false;
  var h = m[1].toLowerCase();
  for (var i = 0; i < HOSTS.length; i++) {
    if (h === HOSTS[i].toLowerCase()) return true;
  }
  return false;
}

function _dedupeSources(list) {
  var out = [], seen = {};
  for (var i = 0; i < list.length; i++) {
    var s = list[i];
    if (!s || !s.url) continue;
    var key = s.url.toLowerCase().replace(/\/+$/, '');
    if (seen[key]) continue;
    seen[key] = 1;
    out.push(s);
  }
  return out;
}

function _resolveEmbeds(sources, referer) {
  if (typeof extractVideo !== 'function' || !sources.length) return Promise.resolve(sources);
  var limit = Math.min(sources.length, 6);
  var jobs = [];
  for (var i = 0; i < limit; i++) {
    (function (src) {
      if (/\.(m3u8|mp4|webm)(\?|$)/i.test(src.url) || _isOwnHost(src.url)) {
        jobs.push(Promise.resolve([src]));
        return;
      }
      jobs.push(
        Promise.resolve(extractVideo(src.url, { headers: { 'Referer': referer } }))
          .then(function (res) { return (res && res.length) ? res : [src]; })
          .catch(function () { return [src]; })
      );
    })(sources[i]);
  }
  return Promise.all(jobs).then(function (lists) {
    var merged = [];
    for (var j = 0; j < lists.length; j++) merged = merged.concat(lists[j] || []);
    for (var k = limit; k < sources.length; k++) merged.push(sources[k]);
    return _dedupeSources(merged);
  });
}

function extract(url, opts) {
  var target = String(url || '');
  var origin = _origin(target);
  if (!origin) return Promise.resolve([]);
  var headers = (opts && opts.headers) ? opts.headers : { 'Referer': origin + '/' };

  return fetch(target, { headers: headers }).then(function (r) {
    if (!r || !r.ok) return [];
    return r.text();
  }).then(function (html) {
    if (!html) return [];
    var postId = _findPostId(html);
    if (!postId) return [];
    var ajaxUrl = _findAjaxUrl(html, origin);
    if (!ajaxUrl) return [];
    var tabs = _findTabs(html);
    var jobs = [];
    for (var i = 0; i < tabs.length && i < 6; i++) {
      jobs.push(_fetchTab(ajaxUrl, tabs[i], postId, target));
    }
    return Promise.all(jobs).then(function (lists) {
      var merged = [];
      for (var j = 0; j < lists.length; j++) {
        merged = merged.concat(lists[j] || []);
      }
      return _resolveEmbeds(_dedupeSources(merged), target);
    });
  }).catch(function () { return []; });
}
