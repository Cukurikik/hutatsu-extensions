// Provider: TutturuNime (tutturunime.my.id)
// Stack: Next.js dengan __NEXT_DATA__ (pageProps.data / pageProps.detail).
// Stream: halaman episode dimuat dari Next.js; getVideoSources() mencoba
// mengekstrak iframe via host extractVideo() dan mengembalikan [] bila tidak
// ada extractor yang cocok atau player murni client-side.

var SOURCE_ID = 'tutturunime';
var SITE = 'https://tutturunime.my.id';

function getInfo() {
  return {
    name: 'TutturuNime',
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

function parseNextData(html) {
  if (!html) return null;
  var m = html.match(/<script[^>]+id="__NEXT_DATA__"[^>]*>([\s\S]*?)<\/script>/i);
  if (!m) return null;
  try {
    return JSON.parse(m[1]);
  } catch (e) {
    return null;
  }
}

function slugToAnimeUrl(slug) {
  if (!slug) return '';
  var s = String(slug).replace(/^\/+|\/+$/g, '');
  if (/^https?:\/\//i.test(s)) return s;
  if (s.indexOf('anime/') === 0) return SITE + '/' + s;
  return SITE + '/anime/' + s;
}

function normalizeItem(raw) {
  if (!raw || !raw.title) return null;
  var slug = raw.slug || raw.href || raw.url || '';
  if (!slug) return null;
  var url = slugToAnimeUrl(slug);
  var id = String(slug).replace(/^https?:\/\/[^/]+\//i, '').replace(/^\/+|\/+$/g, '');
  return {
    id: id,
    title: htmlText(String(raw.title)),
    url: url,
    cover: raw.thumb || raw.thumbnail || raw.poster || raw.image || '',
    type: 'anime',
    sourceId: SOURCE_ID
  };
}

function getHome() {
  return popular({}).then(function (items) {
    return items.length ? [{ id: 'ongoing', title: 'Ongoing', items: items }] : [];
  });
}

function getHomePage(rowId, page, opts) {
  var p = page && page > 1 ? '/page/' + page : '';
  return fetchHtml(SITE + p).then(function (html) {
    var nd = parseNextData(html);
    var data = (nd && nd.props && nd.props.pageProps && nd.props.pageProps.data) || {};
    var list = (rowId === 'rekomen' ? data.rekomen : data.ongoing) || [];
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var item = normalizeItem(list[i]);
      if (item) out.push(item);
    }
    return out;
  });
}

function popular(opts) {
  return fetchHtml(SITE + '/').then(function (html) {
    var nd = parseNextData(html);
    var data = (nd && nd.props && nd.props.pageProps && nd.props.pageProps.data) || {};
    var list = (data.ongoing || []).concat(data.rekomen || []);
    var seen = {};
    var out = [];
    for (var i = 0; i < list.length; i++) {
      var item = normalizeItem(list[i]);
      if (item && !seen[item.id]) {
        seen[item.id] = true;
        out.push(item);
      }
    }
    return out;
  });
}

function search(query, page, opts) {
  var q = encodeURIComponent(String(query || '').trim());
  if (!q) return Promise.resolve([]);
  return fetchHtml(SITE + '/search/' + q).then(function (html) {
    var nd = parseNextData(html);
    var pp = (nd && nd.props && nd.props.pageProps) || {};
    var list = pp.data || pp.results || pp.search || [];
    if (list && !Array.isArray(list)) {
      list = list.anime || list.results || list.ongoing || [];
    }
    var out = [];
    if (Array.isArray(list)) {
      for (var i = 0; i < list.length; i++) {
        var item = normalizeItem(list[i]);
        if (item) out.push(item);
      }
    }
    return out;
  });
}

function getDetail(url, opts) {
  var fullUrl = /^https?:\/\//i.test(url) ? url : slugToAnimeUrl(url);
  return fetchHtml(fullUrl).then(function (html) {
    var nd = parseNextData(html);
    var pp = (nd && nd.props && nd.props.pageProps) || {};
    var det = pp.detail || pp.data || null;
    if (!det || typeof det !== 'object') return null;

    var info = det.info || {};
    var title = htmlText(String(det.originalTitle || det.title || info.Title || ''));
    var cover = det.thumb || det.thumbnail || '';
    var desc = htmlText(String(det.sinopsis || det.synopsis || det.description || ''));
    var status = String(info.Status || info.status || '').trim();
    var genres = [];
    if (Array.isArray(det.genre)) {
      for (var g = 0; g < det.genre.length; g++) {
        var gv = det.genre[g];
        if (typeof gv === 'string') genres.push(gv);
        else if (gv && (gv.name || gv.title)) genres.push(String(gv.name || gv.title));
      }
    }

    var rawEps = det.linkEpisode || det.episodes || [];
    var episodes = [];
    for (var i = 0; i < rawEps.length; i++) {
      var ep = rawEps[i];
      if (!ep) continue;
      var epSlug = ep.slug || ep.href || ep.url || '';
      var epUrl = epSlug ? (/^https?:\/\//i.test(epSlug) ? epSlug : SITE + '/watch/' + String(epSlug).replace(/^\/+|\/+$/g, '')) : '';
      var epTitle = htmlText(String(ep.episode || ep.title || ('Episode ' + (i + 1))));
      var numMatch = epTitle.match(/(\d+(?:\.\d+)?)/);
      episodes.push({
        id: String(epSlug || (i + 1)).replace(/^\/+|\/+$/g, ''),
        number: numMatch ? parseFloat(numMatch[1]) : (i + 1),
        title: epTitle,
        url: epUrl
      });
    }

    return {
      id: fullUrl.replace(/^https?:\/\/[^/]+\//i, '').replace(/^\/+|\/+$/g, ''),
      title: title,
      url: fullUrl,
      cover: cover,
      description: desc,
      status: status,
      genres: genres,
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

function getVideoSources(episodeUrl) {
  if (!episodeUrl) return Promise.resolve([]);
  var fullUrl = /^https?:\/\//i.test(episodeUrl) ? episodeUrl : absUrl(SITE, episodeUrl);
  return fetchHtml(fullUrl).then(function (html) {
    if (!html) return [];
    var sources = [];
    var seen = {};
    var re = /<iframe[^>]+src=["']([^"']+)["']/gi;
    var m;
    var tasks = [];
    while ((m = re.exec(html)) !== null) {
      var embedUrl = absUrl(SITE, m[1]);
      if (!embedUrl || seen[embedUrl]) continue;
      seen[embedUrl] = true;
      tasks.push(
        Promise.resolve().then(function () {
          return extractVideo(embedUrl, { headers: headers() });
        }).then(function (res) {
          if (Array.isArray(res) && res.length) {
            for (var i = 0; i < res.length; i++) sources.push(res[i]);
          }
        }).catch(function () {})
      );
    }
    return Promise.all(tasks).then(function () { return sources; });
  });
}
