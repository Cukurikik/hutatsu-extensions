// Hutatsu provider: Arnime (Next.js App Router SSR)
// Live-probed 2026-12-29:
// - Search: GET https://arnime.my.id/search?q=<query> -> HTTP 200 with <a href="/anime/<slug>"> cards.
// - Detail: GET https://arnime.my.id/anime/<slug> -> HTTP 200 with <h1>, og:image, meta description, and /watch/<slug>.
// - getVideoSources() returns [] because /watch/<slug> stream resolution is not yet wired to a verified non-antibot JSON endpoint.

var SOURCE_ID = 'arnime';
var SITE = 'https://arnime.my.id';
var UA = 'Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Mobile Safari/537.36';

function getInfo() {
  return {
    name: 'Arnime',
    lang: 'id',
    baseUrl: SITE,
    logo: SITE + '/favicon.ico',
    type: 'anime',
    version: '1.0.0'
  };
}

function _get(url) {
  return fetch(url, { headers: { 'User-Agent': UA, 'Referer': SITE + '/' } })
    .then(function (r) {
      if (!r.ok) throw new Error('Arnime: HTTP ' + r.status);
      return r.body || '';
    });
}

function _abs(u) {
  if (!u) return '';
  if (u.indexOf('http://') === 0 || u.indexOf('https://') === 0) return u;
  if (u.indexOf('//') === 0) return 'https:' + u;
  return SITE + (u.charAt(0) === '/' ? '' : '/') + u;
}

function _clean(s) {
  return String(s || '')
    .replace(/<[^>]+>/g, ' ')
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/\s+/g, ' ')
    .trim();
}

function _slug(url) {
  var m = String(url || '').match(/\/anime\/([^/?#]+)/);
  return m ? m[1] : String(url || '');
}

function _parseCards(html) {
  var out = [];
  var seen = {};
  var re = /<a\b[^>]*href="(\/anime\/[^"?#]+)"[^>]*>([\s\S]*?)<\/a>/gi;
  var m;
  while ((m = re.exec(html)) !== null) {
    var href = m[1];
    if (seen[href]) continue;
    var block = m[2];
    var img = block.match(/<img\b[^>]*alt="([^"]+)"[^>]*src="([^"]+)"/i) ||
              block.match(/<img\b[^>]*src="([^"]+)"[^>]*alt="([^"]+)"/i);
    var title = '';
    var cover = '';
    if (img) {
      if (/<img\b[^>]*alt="[^"]+"[^>]*src="/i.test(img[0])) {
        title = _clean(img[1]);
        cover = _abs(img[2]);
      } else {
        cover = _abs(img[1]);
        title = _clean(img[2]);
      }
    }
    if (!title) {
      title = _clean(href.replace('/anime/', '').replace(/-/g, ' '));
    }
    seen[href] = true;
    var url = _abs(href);
    out.push({
      id: _slug(url),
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
    return [{ id: 'popular', title: 'Anime Populer', items: items }];
  });
}

function getHomePage(rowId, page, opts) {
  return _get(SITE + '/search?q=' + encodeURIComponent('a') + '&page=' + (page || 1))
    .then(_parseCards);
}

function popular(opts) {
  return _get(SITE + '/').then(function (html) {
    var items = _parseCards(html);
    return items.length ? items : _get(SITE + '/search?q=naruto').then(_parseCards);
  });
}

function search(query, page, opts) {
  return _get(SITE + '/search?q=' + encodeURIComponent(query || '') + '&page=' + (page || 1))
    .then(_parseCards);
}

function getDetail(url, opts) {
  var fullUrl = _abs(url);
  return _get(fullUrl).then(function (html) {
    var h1 = html.match(/<h1\b[^>]*>([\s\S]*?)<\/h1>/i);
    var desc = html.match(/<meta\b[^>]*name="description"[^>]*content="([^"]+)"/i);
    var og = html.match(/<meta\b[^>]*property="og:image"[^>]*content="([^"]+)"/i);
    var slug = _slug(fullUrl);
    var episodes = [];
    var watchRe = /<a\b[^>]*href="(\/watch\/[^"#]+)"[^>]*>/gi;
    var wm;
    var seenWatch = {};
    while ((wm = watchRe.exec(html)) !== null) {
      if (seenWatch[wm[1]]) continue;
      seenWatch[wm[1]] = true;
      episodes.push({
        id: wm[1],
        title: 'Watch ' + slug,
        url: _abs(wm[1]),
        number: episodes.length + 1
      });
    }
    return {
      id: slug,
      title: h1 ? _clean(h1[1]) : slug,
      url: fullUrl,
      cover: og ? _abs(og[1]) : '',
      description: desc ? _clean(desc[1]) : '',
      status: '',
      genres: [],
      type: 'anime',
      sourceId: SOURCE_ID,
      episodes: episodes
    };
  });
}

function getEpisodes(seriesUrl, opts) {
  return getDetail(seriesUrl, opts).then(function (d) { return d.episodes || []; });
}

function getVideoSources(episodeUrl) {
  var fullUrl = _abs(episodeUrl);
  return _get(fullUrl).then(function (html) {
    var text = String(html || '')
      .replace(/\\"/g, '"')
      .replace(/\\u0026/gi, '&')
      .replace(/&amp;/g, '&');
    var out = [];
    var seen = {};
    var blockRe = /"([A-Za-z0-9 _-]+)","type":"direct_video","sources":\[([^\]]+)\]/g;
    var bm;
    while ((bm = blockRe.exec(text)) !== null) {
      var serverLabel = _clean(bm[1]);
      var srcBlock = bm[2];
      var srcRe = /"quality":"([^"]+)","url":"(https?:\/\/[^"]+)"/g;
      var sm;
      while ((sm = srcRe.exec(srcBlock)) !== null) {
        var quality = sm[1];
        var streamUrl = sm[2];
        if (!streamUrl || seen[streamUrl]) continue;
        seen[streamUrl] = true;
        out.push({
          url: streamUrl,
          quality: quality,
          label: serverLabel + ' ' + quality,
          type: 'mp4',
          headers: { 'Referer': SITE + '/', 'User-Agent': UA }
        });
      }
    }
    if (!out.length) {
      var fallbackRe = /(https?:\/\/cdn[^"'\s<>]+\/storage\/stream\/[^"'\s<>]+)/g;
      var fm;
      while ((fm = fallbackRe.exec(text)) !== null) {
        var u = fm[1];
        if (seen[u]) continue;
        seen[u] = true;
        var qm = u.match(/[?&]q=([^&]+)/);
        var q = qm ? qm[1] : 'auto';
        out.push({
          url: u,
          quality: q,
          label: 'ARNIME ' + q,
          type: 'mp4',
          headers: { 'Referer': SITE + '/', 'User-Agent': UA }
        });
      }
    }
    return out;
  });
}
