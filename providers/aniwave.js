// Provider: Aniwave (aniwave.si)
// Stack: WordPress (dramastream theme).
// Katalog: / (beranda), /?s=<query> (search), /series/<slug>/ (detail + episode).
// Stream: Episode page memuat iframe & <option value="<base64>"> menuju blogger.com,
//         di-resolve lewat extractVideo() (extractor blogger sudah terdaftar).

var SOURCE_ID = 'aniwave';
var SITE = 'https://aniwave.si';

function getInfo() {
  return {
    name: 'Aniwave',
    lang: 'en',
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

function parseSeriesLinks(html) {
  if (!html) return [];
  var out = [];
  var seen = {};
  var re = /<a[^>]+href=["'](https?:\/\/aniwave\.si\/series\/([^"'/?#]+)\/?)["'][^>]*>([\s\S]*?)<\/a>/gi;
  var m;
  while ((m = re.exec(html)) !== null) {
    var url = m[1];
    var slug = m[2].replace(/\/+$/, '');
    if (!url || seen[slug]) continue;
    var inner = m[3];
    var imgM = inner.match(/<img[^>]+src=["']([^"']+)["']/i);
    var cover = imgM ? absUrl(SITE, imgM[1]) : '';
    var titleM = inner.match(/(?:title|alt)=["']([^"']+)["']/i);
    var title = titleM ? htmlText(titleM[1]) : htmlText(inner);
    if (!title) title = slug.replace(/-/g, ' ');
    seen[slug] = true;
    out.push({
      id: slug,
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
    return items.length ? [{ id: 'popular', title: 'Latest & Popular', items: items }] : [];
  });
}

function getHomePage(rowId, page, opts) {
  var p = page && page > 1 ? '/page/' + page + '/' : '/';
  return fetchHtml(SITE + p).then(parseSeriesLinks);
}

function popular(opts) {
  return fetchHtml(SITE + '/').then(parseSeriesLinks);
}

function search(query, page, opts) {
  var q = String(query || '').trim();
  if (!q) return Promise.resolve([]);
  var p = page && page > 1 ? '/page/' + page + '/' : '/';
  return fetchHtml(SITE + p + '?s=' + encodeURIComponent(q)).then(parseSeriesLinks);
}

function getDetail(url, opts) {
  var fullUrl = /^https?:\/\//i.test(url) ? url : absUrl(SITE, url);
  return fetchHtml(fullUrl).then(function (html) {
    if (!html) return null;

    var titleM = html.match(/<h1[^>]*>([\s\S]*?)<\/h1>/i);
    var title = titleM ? htmlText(titleM[1]) : '';
    var imgM = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i);
    var cover = imgM ? absUrl(SITE, imgM[1]) : '';
    var descM = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']+)["']/i);
    var desc = descM ? htmlText(descM[1]) : '';

    var episodes = [];
    var seen = {};
    var epRe = /<a[^>]+href=["'](https?:\/\/aniwave\.si\/[^"'?#]*episode[^"'?#]*\/?)["'][^>]*>/gi;
    var em;
    while ((em = epRe.exec(html)) !== null) {
      var epUrl = em[1];
      if (epUrl.indexOf('/series/') !== -1 || seen[epUrl]) continue;
      seen[epUrl] = true;
      var numM = epUrl.match(/episode-(\d+(?:\.\d+)?)/i);
      var num = numM ? parseFloat(numM[1]) : episodes.length + 1;
      episodes.push({
        id: epUrl.replace(/^https?:\/\/[^/]+\//i, '').replace(/\/+$/, ''),
        number: num,
        title: 'Episode ' + (numM ? numM[1] : num),
        url: epUrl
      });
    }
    episodes.sort(function (a, b) { return a.number - b.number; });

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

function extractEmbedUrls(html) {
  var urls = [];
  var seen = {};
  function add(u) {
    if (!u || seen[u]) return;
    seen[u] = true;
    urls.push(u);
  }
  var ifRe = /<iframe[^>]+src=["']([^"']+)["']/gi;
  var m;
  while ((m = ifRe.exec(html)) !== null) {
    if (/^https?:\/\//i.test(m[1])) add(m[1]);
  }
  var optRe = /<option[^>]+value=["']([^"']+)["']/gi;
  while ((m = optRe.exec(html)) !== null) {
    var val = m[1];
    if (/^https?:\/\//i.test(val)) {
      add(val);
    } else if (val && val.length > 16 && typeof atob === 'function') {
      try {
        var dec = atob(val);
        var srcM = dec.match(/src=["'](https?:\/\/[^"']+)["']/i);
        if (srcM) add(srcM[1]);
      } catch (e) {}
    }
  }
  return urls;
}

function getVideoSources(episodeUrl) {
  var fullUrl = /^https?:\/\//i.test(episodeUrl) ? episodeUrl : absUrl(SITE, episodeUrl);
  return fetchHtml(fullUrl).then(function (html) {
    if (!html) return [];
    var embeds = extractEmbedUrls(html);
    if (!embeds.length || typeof extractVideo !== 'function') return [];
    var chain = Promise.resolve([]);
    for (var i = 0; i < embeds.length; i++) {
      (function (u) {
        chain = chain.then(function (acc) {
          return Promise.resolve(extractVideo(u)).then(function (res) {
            if (Array.isArray(res)) {
              for (var j = 0; j < res.length; j++) acc.push(res[j]);
            }
            return acc;
          }).catch(function () { return acc; });
        });
      })(embeds[i]);
    }
    return chain;
  });
}
