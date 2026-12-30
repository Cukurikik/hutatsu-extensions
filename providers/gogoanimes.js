// Provider: Gogoanimes (gogoanimes.dk)
// Stack: WordPress (animestream theme).
// Katalog: / (beranda), /?s=<query> (search), /<slug>-episode-<n>/ (episode).
// Stream: Episode memuat iframe & base64 <option> ke gogoanime.me.uk/newplayer.php?mal_id=<id>&ep=<n>&category=sub,
//         yang meresolve ke megaplay.buzz/stream/mal/<id>/<n>/sub (memakai JS client obfuscated),
//         sehingga getVideoSources() mengembalikan [] secara jujur.

var SOURCE_ID = 'gogoanimes';
var SITE = 'https://gogoanimes.dk';

function getInfo() {
  return {
    name: 'Gogoanimes',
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

function fetchHtml(url, ref) {
  var h = headers();
  if (ref) h.Referer = ref;
  return fetch(url, { headers: h }).then(function (res) {
    if (!res || res.status < 200 || res.status >= 300) return '';
    return res.body || '';
  });
}

function parseList(html) {
  if (!html) return [];
  var out = [];
  var seen = {};
  var re = /<article[^>]*>([\s\S]*?)<\/article>/gi;
  var m;
  while ((m = re.exec(html)) !== null) {
    var block = m[1];
    var hrefM = block.match(/href=["'](https?:\/\/gogoanimes\.dk\/([^"'?#]+)\/?)["']/i);
    if (!hrefM) continue;
    var url = hrefM[1];
    var slug = hrefM[2].replace(/\/+$/, '');
    if (seen[slug]) continue;
    seen[slug] = true;
    var imgM = block.match(/<img[^>]+src=["']([^"']+)["']/i);
    var cover = imgM ? absUrl(SITE, imgM[1]) : '';
    var titleM = block.match(/<h[23][^>]*>([\s\S]*?)<\/h[23]>/i);
    var title = titleM ? htmlText(titleM[1]) : slug.replace(/-/g, ' ');
    out.push({
      id: slug,
      title: title,
      url: url,
      cover: cover,
      type: 'anime',
      sourceId: SOURCE_ID
    });
  }
  if (!out.length) {
    var aRe = /<a[^>]+href=["'](https?:\/\/gogoanimes\.dk\/anime\/([^"'/?#]+)\/?)["'][^>]*>([\s\S]*?)<\/a>/gi;
    var am;
    while ((am = aRe.exec(html)) !== null) {
      var aUrl = am[1];
      var aSlug = am[2].replace(/\/+$/, '');
      if (seen[aSlug]) continue;
      var inner = am[3];
      var aImgM = inner.match(/<img[^>]+src=["']([^"']+)["']/i);
      var aCover = aImgM ? absUrl(SITE, aImgM[1]) : '';
      var aTitle = htmlText(inner).replace(/^[+\s]+/, '') || aSlug.replace(/-/g, ' ');
      if (!aTitle || aTitle.length < 2) continue;
      seen[aSlug] = true;
      out.push({
        id: aSlug,
        title: aTitle,
        url: aUrl,
        cover: aCover,
        type: 'anime',
        sourceId: SOURCE_ID
      });
    }
  }
  return out;
}

function getHome() {
  return popular({}).then(function (items) {
    return items.length ? [{ id: 'popular', title: 'Popular', items: items }] : [];
  });
}

function getHomePage(rowId, page, opts) {
  var p = page && page > 1 ? '/page/' + page + '/' : '/';
  return fetchHtml(SITE + p).then(parseList);
}

function popular(opts) {
  return fetchHtml(SITE + '/').then(parseList);
}

function search(query, page, opts) {
  var q = String(query || '').trim();
  if (!q) return Promise.resolve([]);
  var p = page && page > 1 ? '/page/' + page + '/' : '/';
  return fetchHtml(SITE + p + '?s=' + encodeURIComponent(q)).then(parseList);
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
    var epRe = /<a[^>]+href=["'](https?:\/\/gogoanimes\.dk\/([^"'?#]*episode-(\d+(?:\.\d+)?)[^"'?#]*)\/?)["'][^>]*>/gi;
    var em;
    while ((em = epRe.exec(html)) !== null) {
      var epUrl = em[1];
      var epSlug = em[2].replace(/\/+$/, '');
      if (seen[epUrl]) continue;
      seen[epUrl] = true;
      var num = parseFloat(em[3]);
      episodes.push({
        id: epSlug,
        number: num,
        title: 'Episode ' + num,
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
      episodes: episodes,
      sourceId: SOURCE_ID
    };
  });
}

function getEpisodes(url, opts) {
  return getDetail(url, opts).then(function (d) { return d ? d.episodes : []; });
}

function getVideoSources(episodeUrl, opts) {
  var fullUrl = /^https?:\/\//i.test(episodeUrl) ? episodeUrl : absUrl(SITE, episodeUrl);
  return fetchHtml(fullUrl, SITE + '/').then(function (html) {
    if (!html) return [];
    var iframeM = html.match(/<iframe[^>]+src=["'](https?:\/\/gogoanime\.me\.uk\/newplayer\.php\?[^"']+)["']/i);
    if (!iframeM) return [];
    var playerUrl = iframeM[1].replace(/&#038;|&amp;/gi, '&');
    return fetchHtml(playerUrl, fullUrl).then(function (pHtml) {
      // newplayer.php mengembalikan iframe ke megaplay.buzz (JS client obfuscated).
      // Tidak ada URL .m3u8/.mp4 langsung; kembalikan [] secara jujur.
      if (!pHtml) return [];
      var directM = pHtml.match(/https?:\/\/[^\s"'<>]+(?:\.m3u8|\.mp4)[^\s"'<>]*/i);
      if (directM) {
        var u = directM[0];
        return [{ url: u, quality: 'auto', server: 'Gogoanimes', isHls: /\.m3u8/i.test(u), headers: { Referer: playerUrl } }];
      }
      return [];
    });
  });
}
