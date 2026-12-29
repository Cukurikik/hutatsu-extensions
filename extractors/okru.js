// Extractor Hutatsu: okru — OK.ru (odnoklassniki) embed -> HLS + MP4 multi-kualitas.
//
// Bukti live terverifikasi (2026-12-29):
//   https://ok.ru/videoembed/17000490863156?nochat=1 (200, 42181 B)
//   -> atribut data-options JSON -> flashvars.metadata (object atau string JSON)
//   -> metadata.hlsManifestUrl (vd660.okcdn.ru/video.m3u8?cmd=videoPlayerCdn...)
//   -> metadata.videos[]: mobile, lowest, low, sd, hd, full

var VERSION = '1.0.0';
var HOSTS = ['ok.ru', 'm.ok.ru', 'odnoklassniki.ru'];
var UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36';

var QUALITY_MAP = {
  'full': '1080p',
  'hd': '720p',
  'sd': '480p',
  'low': '360p',
  'lowest': '240p',
  'mobile': '144p'
};

var QUALITY_ORDER = ['full', 'hd', 'sd', 'low', 'lowest', 'mobile'];

function getInfo() {
  return { id: 'okru', name: 'OK.ru', version: VERSION, hosts: HOSTS };
}

function _decodeEntities(s) {
  return String(s || '')
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, '&')
    .replace(/&#0?38;/g, '&')
    .replace(/&#0?39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function _embedUrl(url) {
  var u = String(url || '').trim();
  var m = /\/(?:videoembed|video)\/(\d+)/i.exec(u);
  if (m) return 'https://ok.ru/videoembed/' + m[1];
  return u;
}

function _parseMetadata(html) {
  var m = /data-options=["']([^"']+)["']/i.exec(String(html || ''));
  if (!m || !m[1]) return null;
  var opts;
  try {
    opts = JSON.parse(_decodeEntities(m[1]));
  } catch (e) {
    return null;
  }
  if (!opts || !opts.flashvars || !opts.flashvars.metadata) return null;
  var meta = opts.flashvars.metadata;
  if (typeof meta === 'string') {
    try {
      meta = JSON.parse(meta);
    } catch (e2) {
      return null;
    }
  }
  return meta;
}

function extract(url, opts) {
  var target = _embedUrl(url);
  if (!/^https?:\/\//i.test(target)) return Promise.resolve([]);
  var referer = (opts && opts.headers && opts.headers.Referer) ? opts.headers.Referer : 'https://ok.ru/';
  var headers = { 'User-Agent': UA, 'Referer': referer };
  var outHeaders = { 'User-Agent': UA, 'Referer': 'https://ok.ru/' };

  return fetch(target, { headers: headers }).then(function (r) {
    if (!r || !r.ok) return [];
    return r.text().then(function (html) {
      var meta = _parseMetadata(html);
      if (!meta) return [];
      var out = [], seen = {};
      function push(u, quality, container) {
        if (!u || !/^https?:\/\//i.test(u)) return;
        var k = u.toLowerCase();
        if (seen[k]) return;
        seen[k] = 1;
        out.push({
          url: u,
          quality: quality || 'auto',
          container: container,
          headers: outHeaders,
          kind: 'sub',
          audioLang: 'id',
          subtitles: []
        });
      }
      if (meta.hlsManifestUrl) {
        push(String(meta.hlsManifestUrl), 'auto', 'hls');
      }
      var vids = Array.isArray(meta.videos) ? meta.videos : [];
      var byName = {};
      for (var i = 0; i < vids.length; i++) {
        var v = vids[i];
        if (v && v.name && v.url && !v.disallowed) byName[String(v.name).toLowerCase()] = String(v.url);
      }
      for (var j = 0; j < QUALITY_ORDER.length; j++) {
        var key = QUALITY_ORDER[j];
        if (byName[key]) push(byName[key], QUALITY_MAP[key] || key, 'mp4');
      }
      return out;
    });
  }).catch(function () { return []; });
}
