// Provider: Wibustream (wibustream.com)
// Stack: WordPress dengan tema animestream.
// Katalog SSR (/?s=<query>, /anime/<slug>/), halaman episode memuat iframe
// dan mirror option base64 yang dicoba di-resolve lewat extractVideo().

var SOURCE_ID = 'wibustream';
var SITE = 'https://wibustream.com';

function getInfo() {
  return {
    name: 'Wibustream',
    lang: 'id',
    baseUrl: SITE,
    logo: SITE + '/favicon.ico',
    type: 'anime',
    version: '1.0.0'
  };
}

function headers() {
  return {
    'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Referer': SITE + '/'
  };
}

function fetchHtml(url) {
  return fetch(url, { headers: headers() }).then(function (res) {
    if (!res || res.status < 200 || res.status >= 300) return '';
    return res.body || '';
  });
}

function parseCards(html) {
  if (!html) return [];
  var out = [];
  var seen = {};
  var re = /<article[^>]*>([\s\S]*?)<\/article>/gi;
  var m;
  while ((m = re.exec(html)) !== null) {
    var block = m[1];
    var hrefM = block.match(/<a[^>]+href=["']([^"']+)["']/i);
    if (!hrefM) continue;
    var url = absUrl(SITE, hrefM[1]);
    if (!url || seen[url]) continue;
    var titleM = block.match(/title=["']([^"']+)["']/i) || block.match(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/i);
    var title = titleM ? htmlText(titleM[1]) : '';
    if (!title) continue;
    var imgM = block.match(/<img[^>]+(?:data-src|src)=["']([^"']+)["']/i);
    var cover = imgM ? absUrl(SITE, imgM[1]) : '';
    seen[url] = true;
    out.push({
      id: url.replace(/^https?:\/\/[^/]+\//i, '').replace(/^\/+|\/+$/g, ''),
      title: title,
      url: url,
      cover: cover,
      type: 'anime',
      sourceId: SOURCE_ID
    });
  }
  return out;
}

function getHome() {
  return popular({}).then(function (items) {
    return items.length ? [{ id: 'latest', title: 'Terbaru', items: items }] : [];
  });
}

function getHomePage(rowId, page, opts) {
  var p = page && page > 1 ? 'page/' + page + '/' : '';
  return fetchHtml(SITE + '/' + p).then(parseCards);
}

function popular(opts) {
  return fetchHtml(SITE + '/').then(parseCards);
}

function search(query, page, opts) {
  var q = encodeURIComponent(String(query || '').trim());
  if (!q) return Promise.resolve([]);
  var p = page && page > 1 ? '/page/' + page : '';
  return fetchHtml(SITE + p + '/?s=' + q).then(parseCards);
}

function getDetail(url, opts) {
  var fullUrl = /^https?:\/\//i.test(url) ? url : absUrl(SITE, url);
  return fetchHtml(fullUrl).then(function (html) {
    if (!html) return null;

    var titleM = html.match(/<h1[^>]*class="[^"]*entry-title[^"]*"[^>]*>([\s\S]*?)<\/h1>/i) ||
                 html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    var title = titleM ? htmlText(titleM[1]) : '';
    var imgM = html.match(/<div[^>]*class="[^"]*thumb[^"]*"[^>]*>[\s\S]*?<img[^>]+src=["']([^"']+)["']/i);
    var cover = imgM ? absUrl(SITE, imgM[1]) : '';
    var descM = html.match(/<div[^>]*class="[^"]*entry-content[^"]*"[^>]*>([\s\S]*?)<\/div>/i);
    var desc = descM ? htmlText(descM[1]) : '';

    var episodes = [];
    var seen = {};
    var epRe = /<li[^>]*>\s*<a[^>]+href=["']([^"']+)["'][^>]*>([\s\S]*?)<\/a>/gi;
    var em;
    while ((em = epRe.exec(html)) !== null) {
      var epUrl = absUrl(SITE, em[1]);
      var epText = htmlText(em[2]);
      if (!epUrl || seen[epUrl] || !/episode|ep\b/i.test(epText + epUrl)) continue;
      seen[epUrl] = true;
      var numM = epText.match(/(\d+(?:\.\d+)?)/);
      episodes.push({
        id: epUrl.replace(/^https?:\/\/[^/]+\//i, '').replace(/^\/+|\/+$/g, ''),
        number: numM ? parseFloat(numM[1]) : (episodes.length + 1),
        title: epText || ('Episode ' + (episodes.length + 1)),
        url: epUrl
      });
    }

    return {
      id: fullUrl.replace(/^https?:\/\/[^/]+\//i, '').replace(/^\/+|\/+$/g, ''),
      title: title,
      url: fullUrl,
      cover: cover,
      description: desc,
      status: '',
      genres: [],
      type: 'anime',
      sourceId: SOURCE_ID,
      episodes: episodes
    };
  });
}

function getEpisodes(seriesUrl, opts) {
  return getDetail(seriesUrl, opts).then(function (det) {
    return det ? det.episodes : [];
  });
}

function b64Decode(input) {
  if (!input) return '';
  var str = String(input).replace(/[\s\r\n]+/g, '');
  if (!/^[A-Za-z0-9+/=]+$/.test(str) || str.length < 16) return '';
  if (typeof atob === 'function') {
    try { return atob(str); } catch (e) {}
  }
  var chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/=';
  var out = '';
  for (var i = 0; i < str.length; i += 4) {
    var a = chars.indexOf(str.charAt(i));
    var b = chars.indexOf(str.charAt(i + 1));
    var c = chars.indexOf(str.charAt(i + 2));
    var d = chars.indexOf(str.charAt(i + 3));
    if (a < 0 || b < 0 || c < 0 || d < 0) return '';
    out += String.fromCharCode((a << 2) | (b >> 4));
    if (c !== 64) out += String.fromCharCode(((b & 15) << 4) | (c >> 2));
    if (d !== 64) out += String.fromCharCode(((c & 3) << 6) | d);
  }
  return out;
}

function collectEmbedUrls(html) {
  var urls = [];
  var seen = {};
  function add(u) {
    var abs = absUrl(SITE, u);
    if (!abs || seen[abs]) return;
    seen[abs] = true;
    urls.push(abs);
  }
  var re = /<iframe[^>]+src=["']([^"']+)["']/gi;
  var m;
  while ((m = re.exec(html)) !== null) add(m[1]);
  var optRe = /<option[^>]+value=["']([^"']{20,})["']/gi;
  var om;
  while ((om = optRe.exec(html)) !== null) {
    var val = om[1];
    if (/^https?:\/\//i.test(val)) continue;
    var decoded = b64Decode(val);
    if (!decoded) continue;
    var dm = decoded.match(/<iframe[^>]+src=["']([^"']+)["']/i);
    if (dm) add(dm[1]);
  }
  return urls;
}

function getVideoSources(episodeUrl) {
  if (!episodeUrl) return Promise.resolve([]);
  var fullUrl = /^https?:\/\//i.test(episodeUrl) ? episodeUrl : absUrl(SITE, episodeUrl);
  return fetchHtml(fullUrl).then(function (html) {
    if (!html) return [];
    var sources = [];
    var embedUrls = collectEmbedUrls(html);
    var tasks = [];
    for (var idx = 0; idx < embedUrls.length; idx++) {
      (function (embedUrl) {
        tasks.push(
          Promise.resolve().then(function () {
            return extractVideo(embedUrl, { headers: headers() });
          }).then(function (res) {
            if (Array.isArray(res) && res.length) {
              for (var i = 0; i < res.length; i++) sources.push(res[i]);
            }
          }).catch(function () {})
        );
      })(embedUrls[idx]);
    }
    return Promise.all(tasks).then(function () { return sources; });
  });
}
