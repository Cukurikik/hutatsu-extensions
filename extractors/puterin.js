// Extractor: Puterin (puterin.biz)
// Protokol:
// 1. Ambil HTML embed (/e/<code>) dan parse window.__PX = { n, d, v }.
// 2. Ambil kunci 32-byte hex dari /api/pk?n=<n>.
// 3. Dekripsi d (base64: iv[12] || ct || tag[16]) via host aesGcmDecrypt(keyHex, d).
// 4. Parse JSON player -> file (/api/hls?t=...) sebagai HLS.

function getInfo() {
  return {
    id: 'puterin',
    name: 'Puterin HLS',
    hosts: ['puterin.biz', 'www.puterin.biz'],
    version: '1.0.0'
  };
}

function getOrigin(url) {
  var m = String(url || '').match(/^(https?:\/\/[^/]+)/i);
  return m ? m[1] : 'https://puterin.biz';
}

function extract(embedUrl, opts) {
  var hdrs = (opts && opts.headers) || {};
  var reqHeaders = {
    'User-Agent': hdrs['User-Agent'] || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36',
    'Referer': hdrs['Referer'] || 'https://otakudesu.monster/'
  };
  var origin = getOrigin(embedUrl);

  return fetch(embedUrl, { headers: reqHeaders }).then(function (res) {
    if (!res || res.status < 200 || res.status >= 300) return [];
    var html = res.body || '';
    var pxM = html.match(/window\.__PX\s*=\s*(\{[\s\S]*?\});/);
    if (!pxM) return [];
    var px;
    try {
      px = JSON.parse(pxM[1]);
    } catch (e) {
      return [];
    }
    if (!px || !px.n || !px.d) return [];
    if (typeof aesGcmDecrypt !== 'function') return [];

    var pkUrl = origin + '/api/pk?n=' + encodeURIComponent(px.n);
    var pkHeaders = {
      'User-Agent': reqHeaders['User-Agent'],
      'Referer': embedUrl
    };
    return fetch(pkUrl, { headers: pkHeaders }).then(function (pkRes) {
      if (!pkRes || pkRes.status < 200 || pkRes.status >= 300) return [];
      var keyHex = String(pkRes.body || '').trim();
      if (keyHex.length < 64) return [];
      var decrypted;
      try {
        decrypted = aesGcmDecrypt(keyHex, px.d);
      } catch (e) {
        return [];
      }
      var player;
      try {
        player = JSON.parse(decrypted);
      } catch (e) {
        return [];
      }
      if (!player || !player.file) return [];
      var streamUrl = absUrl(origin, player.file);
      if (!streamUrl) return [];
      var isHls = player.type === 'hls' || /\.m3u8/i.test(streamUrl) || /\/api\/hls/i.test(streamUrl);
      return [{
        url: streamUrl,
        quality: 'auto',
        container: isHls ? 'hls' : 'mp4',
        headers: {
          'User-Agent': reqHeaders['User-Agent'],
          'Referer': embedUrl
        }
      }];
    });
  }).catch(function () { return []; });
}
