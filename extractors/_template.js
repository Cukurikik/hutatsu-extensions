// Template extractor Hutatsu. Salin ke <host>.js.
// Host mendaftarkan extractor ke setiap domain di `hosts`, lalu
// extractVideo(url) merutekan otomatis berdasarkan host URL.

function getInfo() {
  return { id: 'myhost', name: 'MyHost', version: '1.0.0',
           hosts: ['myhost.com'] };
}

function extract(url, opts) {
  // return [{ url, quality, container: 'hls'|'mp4', headers,
  //           kind: 'sub'|'dub', audioLang, subtitles: [] }]
  return [];
}
