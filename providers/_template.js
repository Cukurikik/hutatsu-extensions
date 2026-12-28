// Template provider Hutatsu. Salin ke <id>.js lalu isi fungsinya.
// Host memberi: fetch(url,opts)->{status,body,headers,json,text},
// extractVideo(embedUrl,opts)->[VideoSource], htmlText(), absUrl(), console.

var SOURCE_ID = 'mysource';
var SITE = 'https://example.com';

function getInfo() {
  return { name: 'My Source', lang: 'id', baseUrl: SITE,
           logo: SITE + '/favicon.ico', type: 'anime', version: '1.0.0' };
}

// Opsional: baris Home bernama. Beri `id` pada baris agar bisa paging
// lewat getHomePage; baris tanpa id tetap daftar tetap.
function getHome() {
  // return [{ id: 'popular', title: 'Populer', items: popular({}) }]
  return [];
}

function getHomePage(rowId, page, opts) {
  // return [{ id, title, url, cover, type: 'anime', sourceId: SOURCE_ID }]
  return [];
}

function popular(opts) {
  return [];
}

function search(query, page, opts) {
  // return [{ id, title, url, cover, type: 'anime', sourceId: SOURCE_ID }]
  return [];
}

function getDetail(url, opts) {
  // return { id, title, url, cover, description, status, genres: [],
  //          type: 'anime', sourceId: SOURCE_ID, episodes: [Episode] }
  return null;
}

function getEpisodes(seriesUrl, opts) {
  // Opsional bila getDetail sudah memuat episodes. return [Episode]
  return [];
}

function getVideoSources(episodeUrl) {
  // return [VideoSource], atau selesaikan embed lewat extractVideo():
  //   return extractVideo('https://embed.host/v/ID',
  //                       { headers: { Referer: SITE + '/' } });
  return [];
}
