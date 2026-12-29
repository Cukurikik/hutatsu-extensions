// Provider Hutatsu: Anichi (Laravel/SSR)
// Primary: https://anichi.cz
// Mirrors: https://anichi.bz, https://anichi.moe
// Redirect: https://anichi.to -> https://anichi.cz
// Note: Watch page loads player dynamically via JS; getVideoSources() returns []
// until a verified non-antibot stream endpoint is confirmed.

var VERSION = '1.0.0';
var BASE = 'https://anichi.cz';
var MIRRORS = [
  'https://anichi.cz',
  'https://anichi.bz',
  'https://anichi.moe'
];

function getInfo() {
  return {
    id: 'anichi',
    name: 'Anichi',
    lang: 'en',
    baseUrl: BASE,
    mirrors: MIRRORS,
    logo: BASE + '/favicon.ico',
    type: 'anime',
    version: VERSION
  };
}

function _decode(s) {
  return String(s || '')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#039;/g, "'")
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&nbsp;/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function _stripTags(s) {
  return _decode(String(s || '').replace(/<[^>]*>/g, ' '));
}

function _origin(u) {
  var m = /^(https?:\/\/[^/]+)/i.exec(String(u || ''));
  return m ? m[1] : BASE;
}

function _abs(href, base) {
  var h = String(href || '').trim();
  if (!h) return '';
  if (/^https?:\/\//i.test(h)) return h;
  if (h.indexOf('//') === 0) return 'https:' + h;
  var root = _origin(base);
  if (h.charAt(0) === '/') return root + h;
  return root + '/' + h;
}

function _fetchWithMirrors(path) {
  var i = 0;
  function tryNext(lastErr) {
    if (i >= MIRRORS.length) {
      return Promise.reject(lastErr || new Error('All Anichi mirrors failed'));
    }
    var base = MIRRORS[i++];
    var url = base + path;
    return fetch(url, { headers: { 'User-Agent': 'Mozilla/5.0' } }).then(function (res) {
      if (!res || !res.ok) {
        return tryNext(new Error('HTTP ' + (res ? res.status : 0) + ' ' + url));
      }
      return res.text().then(function (html) {
        return { base: base, url: url, html: html };
      });
    }, function (err) {
      return tryNext(err);
    });
  }
  return tryNext(null);
}

function _parseCards(html, base) {
  var items = [];
  var seen = {};
  var re = /<a\s+[^>]*href=["']([^"']*\/anime\/[^"'?#]+)["'][^>]*>([\s\S]*?)<\/a>/gi;
  var m;
  while ((m = re.exec(html)) !== null) {
    var url = _abs(m[1], base);
    if (!url || seen[url]) continue;
    var inner = m[2];
    var imgM = /<img[^>]+src=["']([^"']+)["'][^>]*>/i.exec(inner);
    var altM = /<img[^>]+alt=["']([^"']+)["']/i.exec(inner);
    if (!imgM || !altM) continue;
    var title = _decode(altM[1]);
    var cover = _abs(imgM[1], base);
    if (!title) continue;
    seen[url] = true;
    items.push({
      id: url,
      title: title,
      url: url,
      cover: cover
    });
  }
  return items;
}

function popular(page) {
  var p = parseInt(page, 10) || 1;
  var path = '/filter?sort=most_viewed&page=' + p;
  return _fetchWithMirrors(path).then(function (r) {
    var items = _parseCards(r.html, r.base);
    return { items: items, hasNextPage: items.length >= 12 };
  });
}

function getHome() {
  return popular(1).then(function (r) { return r.items; });
}

function getHomePage(page) {
  return popular(page);
}

function search(query, page) {
  var q = encodeURIComponent(String(query || '').trim());
  var p = parseInt(page, 10) || 1;
  var path = '/filter?keyword=' + q + (p > 1 ? '&page=' + p : '');
  return _fetchWithMirrors(path).then(function (r) {
    var items = _parseCards(r.html, r.base);
    return { items: items, hasNextPage: items.length >= 12 };
  });
}

function _parseEpisodes(html, base) {
  var eps = [];
  var seen = {};
  var re = /href=["']([^"']*\/watch\/[^"'?#]+\/ep-([0-9]+(?:\.[0-9]+)?))["']/gi;
  var m;
  while ((m = re.exec(html)) !== null) {
    var url = _abs(m[1], base);
    if (!url || seen[url]) continue;
    seen[url] = true;
    var num = parseFloat(m[2]);
    eps.push({
      number: isNaN(num) ? eps.length + 1 : num,
      title: 'Episode ' + m[2],
      url: url
    });
  }
  return eps;
}

function getDetail(url) {
  var target = _abs(url, BASE);
  return fetch(target, { headers: { 'User-Agent': 'Mozilla/5.0' } }).then(function (res) {
    if (!res || !res.ok) throw new Error('HTTP ' + (res ? res.status : 0) + ' ' + target);
    return res.text();
  }).then(function (html) {
    var h1M = /<h1[^>]*>([\s\S]*?)<\/h1>/i.exec(html);
    var descM = /<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i.exec(html);
    var ogM = /<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']*)["']/i.exec(html);
    var episodes = _parseEpisodes(html, _origin(target));
    return {
      id: target,
      title: h1M ? _stripTags(h1M[1]) : '',
      url: target,
      cover: ogM ? _abs(ogM[1], target) : '',
      description: descM ? _decode(descM[1]) : '',
      genres: [],
      episodes: episodes
    };
  });
}

function getEpisodes(url) {
  return getDetail(url).then(function (d) { return d.episodes || []; });
}

function _ajaxJson(url, referer) {
  return fetch(url, {
    headers: {
      'User-Agent': 'Mozilla/5.0',
      'X-Requested-With': 'XMLHttpRequest',
      'Referer': referer
    }
  }).then(function (res) {
    if (!res || !res.ok) return null;
    return res.json();
  }).catch(function () {
    return null;
  });
}

function getVideoSources(episodeUrl) {
  var target = _abs(episodeUrl, BASE);
  if (!target) return Promise.resolve([]);
  var origin = _origin(target);
  var epNumM = /\/ep-([0-9]+(?:\.[0-9]+)?)/i.exec(target);
  var epNum = epNumM ? epNumM[1] : '1';

  return fetch(target, { headers: { 'User-Agent': 'Mozilla/5.0', 'Referer': origin + '/' } })
    .then(function (res) {
      if (!res || !res.ok) return '';
      return res.text();
    })
    .then(function (html) {
      var idM = /data-manga-id=["']([0-9]+)["']/i.exec(html);
      if (!idM) return [];
      var mangaId = idM[1];
      return _ajaxJson(origin + '/ajax/episode/list/' + mangaId, target).then(function (epJson) {
        if (!epJson || !epJson.result) return [];
        var epHtml = String(epJson.result);
        var idsRe = new RegExp('data-num=["\']' + epNum.replace('.', '\\.') + '["\'][^>]*data-ids=["\']([^"\']+)["\']', 'i');
        var idsM = idsRe.exec(epHtml) || /data-ids=["']([^"']+)["']/i.exec(epHtml);
        if (!idsM) return [];
        var serversToken = idsM[1];
        return _ajaxJson(origin + '/ajax/server/list?servers=' + encodeURIComponent(serversToken), target)
          .then(function (srvJson) {
            if (!srvJson || !srvJson.result) return [];
            var srvHtml = String(srvJson.result);
            var linkIds = [];
            var seen = {};
            var linkRe = /data-link-id=["']([^"']+)["']/gi;
            var lm;
            while ((lm = linkRe.exec(srvHtml)) !== null && linkIds.length < 4) {
              if (!seen[lm[1]]) {
                seen[lm[1]] = true;
                linkIds.push(lm[1]);
              }
            }
            if (!linkIds.length) return [];
            return Promise.all(linkIds.map(function (linkId, idx) {
              return _ajaxJson(origin + '/ajax/server?get=' + encodeURIComponent(linkId), target)
                .then(function (data) {
                  var u = data && data.result && data.result.url ? String(data.result.url) : '';
                  if (!u) return null;
                  return {
                    url: u,
                    quality: 'auto',
                    label: 'Anichi Server ' + (idx + 1),
                    type: /\.m3u8(\?|$)/i.test(u) ? 'hls' : (/\.mp4(\?|$)/i.test(u) ? 'mp4' : 'embed'),
                    headers: { 'Referer': origin + '/', 'User-Agent': 'Mozilla/5.0' }
                  };
                });
            })).then(function (results) {
              return results.filter(Boolean);
            });
          });
      });
    })
    .catch(function () {
      return [];
    });
}
