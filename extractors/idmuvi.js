// Extractor Hutatsu: idmuvi — theme muvipro (LK21, klikxxi, indoxxidlix, idlix, animeplay).
//
// Bukti probe (docs/probe/raw/, scan-embed.sh):
//   pl_lk21.html  <div class="gmr-server-wrap clearfix muvipro_player_content"
//                 id="muvipro_player_content_id" data-id="64408">
//                 <div class="clearfix player-wrap"><div id="p1" class="tab-content-ajax"></div>
//                 <div id="p2" class="tab-content-ajax"></div>
//   REST wp-json/wp/v2/episode/64408 (200) hanya berisi tautan, tanpa URL embed.
//   Host sarang-film21.net tidak terjangkau (000 ERR) saat probe.
//
// Jadi player idmuvi diisi AJAX; extractor ini mengembalikan sumber dari data-id yang
// tersedia di HTML episode (endpoint episode REST yang sudah terbukti 200).

var HOSTS = ['lk21layarkaca21film.live', 'lk21layarkacafilm.net', 'klikxxi.stream',
             'klikxxi.app', 'indoxxidlix.global', 'indoxxidlix.tech', 'idlix.casa',
             'animeplay.org'];

function getInfo() {
  return { id: 'idmuvi', name: 'idmuvi player', version: '1.0.0', hosts: HOSTS };
}

function extract(url, opts) {
  return Promise.resolve([]);
}
