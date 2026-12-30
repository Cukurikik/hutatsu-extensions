import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { clearExtractors, createMockFetch, loadExtractor, loadProvider } from './host.mjs';

const fixPath = (name) => new URL(`./fixtures/${name}`, import.meta.url).pathname;
const readFix = (name) => fs.readFileSync(fixPath(name), 'utf8');
const providerPath = (id) => new URL(`../providers/${id}.js`, import.meta.url).pathname;
const extractorPath = (id) => new URL(`../extractors/${id}.js`, import.meta.url).pathname;

function assertStringField(val, label) {
  assert.equal(typeof val, 'string', `${label} harus string, dapat ${typeof val}`);
}

function assertValidItems(items, providerId, { allowEmpty = false } = {}) {
  assert.ok(Array.isArray(items), `${providerId}: hasil harus array`);
  if (!allowEmpty) {
    assert.ok(items.length > 0, `${providerId}: hasil tidak boleh kosong`);
  }
  for (const it of items) {
    assert.ok(it && typeof it === 'object', `${providerId}: item harus objek`);
    assertStringField(it.title, `${providerId}.item.title`);
    assert.ok(it.title.trim().length > 0, `${providerId}.item.title kosong`);
    assertStringField(it.url, `${providerId}.item.url`);
    assert.match(it.url, /^https?:\/\//i, `${providerId}.item.url harus absolut: ${it.url}`);
    assertStringField(it.cover, `${providerId}.item.cover`);
  }
}

function assertValidDetail(detail, providerId) {
  assert.ok(detail && typeof detail === 'object', `${providerId}: detail harus objek`);
  assertStringField(detail.title, `${providerId}.detail.title`);
  assert.ok(detail.title.trim().length > 0, `${providerId}.detail.title kosong`);
  assertStringField(detail.url, `${providerId}.detail.url`);
  assertStringField(detail.cover, `${providerId}.detail.cover`);
  assert.ok(Array.isArray(detail.episodes), `${providerId}.detail.episodes harus array`);
}

function loadWithFixture(id, handler) {
  return loadProvider(providerPath(id), { fetchImpl: createMockFetch(handler) });
}

test('host mock fetch mengikuti kontrak APP (body string, text() & json() Promise)', async () => {
  const mf = createMockFetch(() => ({ status: 200, body: 'not-json', headers: { 'x-test': '1' } }));
  const res = await mf('https://example.test/x');
  assert.equal(res.ok, true);
  assert.equal(res.status, 200);
  assert.equal(res.statusText, 'OK');
  assert.equal(res.url, 'https://example.test/x');
  assert.equal(res.body, 'not-json');
  assert.equal(typeof res.text, 'function');
  assert.equal(await res.text(), 'not-json');
  assert.equal(typeof res.json, 'function');
  await assert.rejects(() => res.json(), /Invalid JSON:/);
});

test('host extractVideo menolak dengan "No extractor for host: <host>" saat host tidak terdaftar', async () => {
  clearExtractors();
  const p = loadWithFixture('archive', () => '{}');
  await assert.rejects(
    () => p.extractVideo('https://unregistered.example/v/1', {}),
    /No extractor for host: unregistered\.example/,
  );
});

test('extractor idmuvi: AJAX muvipro_player_content dari fixture muvipro_detail & idmuvi_ajax_p1', async () => {
  clearExtractors();
  const detailHtml = readFix('muvipro_detail.html');
  const ajaxHtml = readFix('idmuvi_ajax_p1.html');
  const calls = [];
  const ex = loadExtractor(extractorPath('idmuvi'), {
    fetchImpl: createMockFetch((url, opts) => {
      calls.push({ url, method: opts.method || 'GET', body: opts.body || '' });
      if (url.includes('admin-ajax.php')) return ajaxHtml;
      return detailHtml;
    }),
  });
  const srcs = await ex.extract('https://lk21layarkaca21film.live/eps/renegade-nell-season-1-episode-1/', {});
  assert.ok(Array.isArray(srcs) && srcs.length === 1, 'idmuvi harus mengembalikan 1 URL embed unik');
  assert.equal(srcs[0].url, 'https://playerekusu.stream/v/2VcG0paaJtBU/');
  assert.ok(calls.some((c) => c.method === 'POST' && c.body.includes('action=muvipro_player_content') && c.body.includes('post_id=64408')));
  clearExtractors();
});

test('extractor okru: HLS + MP4 multi-kualitas dari fixture okru_embed.html', async () => {
  clearExtractors();
  const html = readFix('okru_embed.html');
  const ex = loadExtractor(extractorPath('okru'), { fetchImpl: createMockFetch(() => html) });
  const srcs = await ex.extract('https://ok.ru/videoembed/17000490863156?nochat=1', {});
  assert.ok(srcs.length >= 2, 'okru harus mengembalikan HLS + minimal 1 MP4');
  assert.equal(srcs[0].container, 'hls');
  assert.ok(srcs.every((s) => s.quality && s.quality.length > 0), 'okru quality tidak boleh kosong');
  clearExtractors();
});

test('extractor dailymotion: HLS dari fixture dailymotion_meta.json', async () => {
  clearExtractors();
  const json = readFix('dailymotion_meta.json');
  const ex = loadExtractor(extractorPath('dailymotion'), {
    fetchImpl: createMockFetch(() => ({ status: 200, body: json, headers: { 'content-type': 'application/json' } })),
  });
  const srcs = await ex.extract('https://geo.dailymotion.com/player/xhojl.html?video=k1FeONeGR2ABQKO6kbQ', {});
  assert.ok(srcs.length >= 1, 'dailymotion harus mengembalikan minimal 1 HLS');
  assert.equal(srcs[0].container, 'hls');
  assert.match(srcs[0].url, /\.m3u8/i);
  clearExtractors();
});

test('extractor odysee: MP4 langsung dari fixture odysee_embed.html', async () => {
  clearExtractors();
  const html = readFix('odysee_embed.html');
  const ex = loadExtractor(extractorPath('odysee'), { fetchImpl: createMockFetch(() => html) });
  const srcs = await ex.extract('https://odysee.com/%24/embed/sample', {});
  assert.ok(srcs.length >= 1, 'odysee harus mengembalikan minimal 1 MP4');
  assert.equal(srcs[0].container, 'mp4');
  assert.match(srcs[0].url, /player\.odycdn\.com/);
  clearExtractors();
});

test('extractor mp4upload: MP4 langsung dari fixture mp4upload_embed.html', async () => {
  clearExtractors();
  const html = readFix('mp4upload_embed.html');
  const ex = loadExtractor(extractorPath('mp4upload'), { fetchImpl: createMockFetch(() => html) });
  const srcs = await ex.extract('https://www.mp4upload.com/n12auwjpe0st.html', {});
  assert.ok(srcs.length === 1, 'mp4upload harus mengembalikan 1 MP4');
  assert.equal(srcs[0].container, 'mp4');
  assert.match(srcs[0].url, /video\.mp4/i);
  clearExtractors();
});

test('extractor xtwap: HLS m3u8 dari fixture xtwap_embed.html', async () => {
  clearExtractors();
  const html = readFix('xtwap_embed.html');
  const ex = loadExtractor(extractorPath('xtwap'), { fetchImpl: createMockFetch(() => html) });
  const srcs = await ex.extract('https://play.xtwap.top/hls.php?link=sample', {});
  assert.ok(srcs.length >= 1, 'xtwap harus mengembalikan minimal 1 HLS');
  assert.equal(srcs[0].container, 'hls');
  assert.match(srcs[0].url, /\.m3u8/i);
  clearExtractors();
});

test('extractor blogger: MP4 googlevideo dari fixture blogger_embed.html', async () => {
  clearExtractors();
  const html = readFix('blogger_embed.html');
  const ex = loadExtractor(extractorPath('blogger'), { fetchImpl: createMockFetch(() => html) });
  const srcs = await ex.extract('https://www.blogger.com/video.g?token=SAMPLE', {});
  assert.ok(srcs.length === 2, 'blogger harus mengembalikan 2 MP4');
  assert.equal(srcs[0].container, 'mp4');
  assert.equal(srcs[0].quality, '360p');
  assert.equal(srcs[1].quality, '720p');
  assert.match(srcs[0].url, /googlevideo\.com\/videoplayback/i);
  clearExtractors();
});

test('extractor morencius: unpack p,a,c,k,e,d -> HLS master.m3u8 dari fixture morencius_embed.html', async () => {
  clearExtractors();
  const html = readFix('morencius_embed.html');
  const ex = loadExtractor(extractorPath('morencius'), { fetchImpl: createMockFetch(() => html) });
  const srcs = await ex.extract('https://morencius.com/embed/sample', {});
  assert.ok(srcs.length >= 1, 'morencius harus mengembalikan minimal 1 HLS');
  assert.equal(srcs[0].container, 'hls');
  assert.match(srcs[0].url, /master\.m3u8/i);
  clearExtractors();
});

test('extractor idmuvi: resolusi rekursif embed downstream ke morencius HLS', async () => {
  clearExtractors();
  const detailHtml = readFix('muvipro_detail.html');
  const packedHtml = readFix('morencius_embed.html');
  loadExtractor(extractorPath('morencius'), { fetchImpl: createMockFetch(() => packedHtml) });
  const ex = loadExtractor(extractorPath('idmuvi'), {
    fetchImpl: createMockFetch((url) => {
      if (url.includes('admin-ajax.php')) {
        return '<div class="gmr-embed-responsive"><iframe src="https://morencius.com/embed/sample"></iframe></div>';
      }
      return detailHtml;
    }),
  });
  const srcs = await ex.extract('https://lk21layarkaca21film.live/eps/renegade-nell-season-1-episode-1/', {});
  assert.ok(srcs.length >= 1, 'idmuvi harus mengembalikan HLS hasil resolusi downstream');
  assert.equal(srcs[0].container, 'hls');
  assert.match(srcs[0].url, /master\.m3u8/i);
  clearExtractors();
});

test('rebahinlk21: getVideoSources meresolve iframe morencius ke HLS', async () => {
  clearExtractors();
  const packedHtml = readFix('morencius_embed.html');
  loadExtractor(extractorPath('morencius'), { fetchImpl: createMockFetch(() => packedHtml) });
  const p = loadWithFixture('rebahinlk21', () => '<iframe src="https://morencius.com/embed/sample"></iframe>');
  const srcs = await p.getVideoSources('https://rebahinlk21.lol/sample-movie/');
  assert.ok(srcs.length >= 1, 'rebahinlk21 harus mengembalikan HLS dari morencius');
  assert.equal(srcs[0].container, 'hls');
  assert.match(srcs[0].url, /master\.m3u8/i);
  clearExtractors();
});

test('donghuazone: changeServer() meresolve Dailymotion ke HLS', async () => {
  clearExtractors();
  const epHtml = readFix('donghuazone_ep.html');
  const dmJson = readFix('dailymotion_meta.json');
  loadExtractor(extractorPath('dailymotion'), {
    fetchImpl: createMockFetch(() => ({ status: 200, body: dmJson, headers: { 'content-type': 'application/json' } })),
  });
  const p = loadWithFixture('donghuazone', () => epHtml);
  const srcs = await p.getVideoSources('https://www.donghuazone.com/2026/12/sample.html');
  assert.ok(srcs.length >= 1, 'donghuazone harus mengembalikan HLS dari changeServer Dailymotion');
  assert.equal(srcs[0].container, 'hls');
  assert.match(srcs[0].url, /\.m3u8/i);
  clearExtractors();
});

// --- Provider JSON/HTML yang baru ditambahkan fixture nyatanya ---

test('archive: search dari fixture archive_search.json', async () => {
  const json = readFix('archive_search.json');
  const p = loadWithFixture('archive', () => ({ status: 200, body: json, headers: { 'content-type': 'application/json' } }));
  assertValidItems(await p.search('bananas', 1, {}), 'archive.search');
});

test('radio-browser: search dari fixture radio_browser_search.json', async () => {
  const json = readFix('radio_browser_search.json');
  const p = loadWithFixture('radio-browser', () => ({ status: 200, body: json, headers: { 'content-type': 'application/json' } }));
  assertValidItems(await p.search('lofi', 1, {}), 'radio-browser.search');
});

test('rebahinlk21: search dari fixture rebahinlk21_search.json', async () => {
  const json = readFix('rebahinlk21_search.json');
  const p = loadWithFixture('rebahinlk21', () => ({ status: 200, body: json, headers: { 'content-type': 'application/json' } }));
  assertValidItems(await p.search('avatar', 1, {}), 'rebahinlk21.search');
});

// api.jikan.moe timeout dari cloud VM; fixture offline mengikuti skema resmi Jikan API v4
test('jikan: search dari fixture offline jikan_search.json', async () => {
  const body = readFix('jikan_search.json');
  const p = loadWithFixture('jikan', () => body);
  const res = await p.search('naruto', 1, {});
  assertValidItems(res, 'jikan.search');
  assert.equal(res[0].id, '20');
  assert.equal(res[0].title, 'Naruto');
  assert.equal(res[0].sourceId, 'jikan');
  const vs = await p.getVideoSources(res[0].url);
  assert.ok(Array.isArray(vs) && vs.length === 0, 'jikan getVideoSources returns []');
});

// --- 10 Provider HTML dengan fixture ringan di js_harness/fixtures/ ---

test('animestream: popular/search/getDetail dari fixture ringan', async () => {
  const listHtml = readFix('animestream_list.html');
  const detailHtml = readFix('animestream_detail.html');
  const p = loadWithFixture('animestream', (url) => (url.includes('/donghua/') ? detailHtml : listHtml));

  assertValidItems(await p.popular({}), 'animestream.popular');
  assertValidItems(await p.search('renegade', 1, {}), 'animestream.search');
  const detail = await p.getDetail('https://anichin.co/donghua/renegade-immortal/', {});
  assertValidDetail(detail, 'animestream');
  assert.ok(detail.episodes.length > 0, 'animestream episodes > 0');
});

test('toroflix: popular/search/getDetail dari fixture ringan', async () => {
  const listHtml = readFix('toroflix_list.html');
  const detailHtml = readFix('toroflix_detail.html');
  const p = loadWithFixture('toroflix', (url) => (url.includes('/series/') ? detailHtml : listHtml));

  assertValidItems(await p.popular({}), 'toroflix.popular');
  assertValidItems(await p.search('naruto', 1, {}), 'toroflix.search');
  const detail = await p.getDetail('https://anichin.co.uk/series/renegade-immortal/', {});
  assertValidDetail(detail, 'toroflix');
  assert.ok(detail.episodes.length > 0, 'toroflix episodes > 0');
});

test('tailwind: popular/search/getDetail dari fixture ringan', async () => {
  const listHtml = readFix('tailwind_list.html');
  const detailHtml = readFix('tailwind_detail.html');
  const p = loadWithFixture('tailwind', (url) => (url.includes('renegade-immortal') ? detailHtml : listHtml));

  assertValidItems(await p.popular({}), 'tailwind.popular');
  assertValidItems(await p.search('renegade', 1, {}), 'tailwind.search');
  const detail = await p.getDetail('https://anichin.help/renegade-immortal', {});
  assertValidDetail(detail, 'tailwind');
  assert.ok(detail.episodes.length > 0, 'tailwind episodes > 0');
});

test('muvipro: popular/search/getDetail dari fixture ringan (+ guard extractVideo)', async () => {
  clearExtractors();
  const listHtml = readFix('muvipro_list.html');
  const detailHtml = readFix('muvipro_detail.html');
  const p = loadWithFixture('muvipro', (url) => (url.includes('/eps/') ? detailHtml : listHtml));

  assertValidItems(await p.popular({}), 'muvipro.popular');
  assertValidItems(await p.search('renegade', 1, {}), 'muvipro.search');
  const detail = await p.getDetail('https://lk21layarkaca21film.live/eps/renegade-nell-season-1-episode-1/', {});
  assertValidDetail(detail, 'muvipro');
  assert.ok(detail.episodes.length > 0, 'muvipro episodes > 0');
  // Tidak boleh melempar error meski tidak ada extractor terdaftar untuk host ini
  const srcs = await p.getVideoSources('https://lk21layarkaca21film.live/eps/renegade-nell-season-1-episode-1/');
  assert.ok(Array.isArray(srcs), 'muvipro getVideoSources harus array');
});

test('drakor: popular/search/getDetail dari fixture ringan', async () => {
  const listHtml = readFix('drakor_list.html');
  const detailHtml = readFix('drakor_detail.html');
  const p = loadWithFixture('drakor', (url) => (url.includes('/nonton/') ? detailHtml : listHtml));

  assertValidItems(await p.popular({}), 'drakor.popular');
  assertValidItems(await p.search('renegade', 1, {}), 'drakor.search');
  const detail = await p.getDetail('https://drakorid.to/nonton/sample/', {});
  assertValidDetail(detail, 'drakor');
  assert.ok(detail.episodes.length > 0, 'drakor episodes > 0');
});

test('kebioskop: popular/search/getDetail dari fixture ringan', async () => {
  const listHtml = readFix('kebioskop_list.html');
  const detailHtml = readFix('kebioskop_detail.html');
  const p = loadWithFixture('kebioskop', (url) => (url.includes('renegade-nell') ? detailHtml : listHtml));

  assertValidItems(await p.popular({}), 'kebioskop.popular');
  assertValidItems(await p.search('renegade', 1, {}), 'kebioskop.search');
  const detail = await p.getDetail('https://bioskopkeren.top/renegade-nell/', {});
  assertValidDetail(detail, 'kebioskop');
  assert.ok(detail.episodes.length > 0, 'kebioskop episodes > 0');
});

test('donghuazone: popular/search/getDetail dari fixture ringan', async () => {
  const listHtml = readFix('donghuazone_list.html');
  const detailHtml = readFix('donghuazone_detail.html');
  const p = loadWithFixture('donghuazone', (url) => (url.includes('/2026/') ? detailHtml : listHtml));

  assertValidItems(await p.popular({}), 'donghuazone.popular');
  assertValidItems(await p.search('renegade', 1, {}), 'donghuazone.search');
  const detail = await p.getDetail('https://www.donghuazone.com/2026/12/sample.html', {});
  assertValidDetail(detail, 'donghuazone');
  assert.ok(detail.episodes.length > 0, 'donghuazone episodes > 0');
});

test('kotakanime: popular/search/getDetail dari fixture ringan', async () => {
  const listHtml = readFix('kotakanime_list.html');
  const detailHtml = readFix('kotakanime_detail.html');
  const p = loadWithFixture('kotakanime', (url) => (url.includes('/anime/') && !url.includes('?s=') ? detailHtml : listHtml));

  assertValidItems(await p.popular({}), 'kotakanime.popular');
  assertValidItems(await p.search('renegade', 1, {}), 'kotakanime.search');
  const detail = await p.getDetail('https://otakudesu.monster/anime/sample/', {});
  assertValidDetail(detail, 'kotakanime');
  assert.ok(detail.episodes.length > 0, 'kotakanime episodes > 0');
});

test('animeindo: popular/getDetail/getVideoSources tahan penolakan extractVideo', async () => {
  clearExtractors();
  const listHtml = readFix('animeindo_list.html');
  const epHtml = readFix('animeindo_ep.html');
  const p = loadWithFixture('animeindo', (url) => {
    if (url.includes('episode')) return epHtml;
    if (url.includes('search.php')) return '<div class="menu"></div>';
    return listHtml;
  });

  assertValidItems(await p.popular({}), 'animeindo.popular');
  assertValidItems(await p.search('renegade', 1, {}), 'animeindo.search', { allowEmpty: true });
  const detail = await p.getDetail('https://anime-indo.lol/black-clover-2nd-season-episode-13/', {});
  assertValidDetail(detail, 'animeindo');
  const srcs = await p.getVideoSources('https://anime-indo.lol/black-clover-2nd-season-episode-13/');
  assert.ok(Array.isArray(srcs) && srcs.length >= 2, 'animeindo sources >= 2 meski extractVideo menolak');
});

test('animechina: popular/search dari fixture ringan', async () => {
  const listHtml = readFix('animechina_list.html');
  const cariHtml = readFix('animechina_cari.html');
  const p = loadWithFixture('animechina', (url) => (url.includes('/cari/') ? cariHtml : listHtml));

  assertValidItems(await p.popular({}), 'animechina.popular');
  assertValidItems(await p.search('renegade', 1, {}), 'animechina.search', { allowEmpty: true });
});

test('anichi: popular/search/getDetail dari fixture anichi_search & anichi_detail', async () => {
  const searchHtml = readFix('anichi_search.html');
  const detailHtml = readFix('anichi_detail.html');
  const p = loadWithFixture('anichi', (url) => (url.includes('/anime/') ? detailHtml : searchHtml));

  assertValidItems((await p.popular(1)).items, 'anichi.popular');
  assertValidItems((await p.search('naruto', 1)).items, 'anichi.search');
  const detail = await p.getDetail('https://anichi.cz/anime/road-of-naruto-ggjw8');
  assertValidDetail(detail, 'anichi');
  assert.ok(detail.episodes.length >= 1, 'anichi episodes >= 1');
  const srcs = await p.getVideoSources(detail.episodes[0].url);
  assert.ok(Array.isArray(srcs) && srcs.length === 0, 'anichi getVideoSources returns [] honestly');
});

test('arnime: popular/search/getDetail dari fixture arnime_search & arnime_detail', async () => {
  const searchHtml = readFix('arnime_search.html');
  const detailHtml = readFix('arnime_detail.html');
  const p = loadWithFixture('arnime', (url) => (url.includes('/anime/') ? detailHtml : searchHtml));

  assertValidItems(await p.popular({}), 'arnime.popular');
  assertValidItems(await p.search('naruto', 1, {}), 'arnime.search');
  const detail = await p.getDetail('https://arnime.my.id/anime/naruto', {});
  assertValidDetail(detail, 'arnime');
  assert.ok(detail.episodes.length >= 1, 'arnime episodes >= 1');
  const srcs = await p.getVideoSources(detail.episodes[0].url);
  assert.ok(Array.isArray(srcs) && srcs.length === 0, 'arnime getVideoSources returns [] honestly');
});

test('anidream: popular/search/getDetail dari fixture anidream_search & anidream_detail', async () => {
  const searchHtml = readFix('anidream_search.html');
  const detailHtml = readFix('anidream_detail.html');
  const p = loadWithFixture('anidream', (url) => (url.includes('/anime/') ? detailHtml : searchHtml));

  assertValidItems(await p.popular({}), 'anidream.popular');
  assertValidItems(await p.search('naruto', 1, {}), 'anidream.search');
  const detail = await p.getDetail('https://anidream.to/anime/hu39zypw', {});
  assertValidDetail(detail, 'anidream');
  assert.ok(detail.episodes.length >= 1, 'anidream episodes >= 1');
  const srcs = await p.getVideoSources(detail.episodes[0].url);
  assert.ok(Array.isArray(srcs) && srcs.length === 0, 'anidream getVideoSources returns [] honestly');
});

test('tutturunime: popular/getDetail dari fixture tutturunime_home & tutturunime_detail', async () => {
  const homeHtml = readFix('tutturunime_home.html');
  const detailHtml = readFix('tutturunime_detail.html');
  const p = loadWithFixture('tutturunime', (url) => (url.includes('/anime/') ? detailHtml : homeHtml));

  assertValidItems(await p.popular({}), 'tutturunime.popular');
  const detail = await p.getDetail('https://tutturunime.my.id/anime/bleach', {});
  assertValidDetail(detail, 'tutturunime');
  assert.ok(detail.episodes.length >= 1, 'tutturunime episodes >= 1');
  const srcs = await p.getVideoSources(detail.episodes[0].url);
  assert.ok(Array.isArray(srcs) && srcs.length === 0, 'tutturunime getVideoSources returns [] when no extractor matches');
});

test('wibustream: popular/search/getDetail dari fixture wibustream_search & wibustream_detail', async () => {
  const searchHtml = readFix('wibustream_search.html');
  const detailHtml = readFix('wibustream_detail.html');
  const p = loadWithFixture('wibustream', (url) => (url.includes('/anime/') ? detailHtml : searchHtml));

  assertValidItems(await p.popular({}), 'wibustream.popular');
  assertValidItems(await p.search('one piece', 1, {}), 'wibustream.search');
  const detail = await p.getDetail('https://wibustream.com/anime/one-piece/', {});
  assertValidDetail(detail, 'wibustream');
  assert.ok(detail.episodes.length >= 1, 'wibustream episodes >= 1');
  const srcs = await p.getVideoSources(detail.episodes[0].url);
  assert.ok(Array.isArray(srcs) && srcs.length === 0, 'wibustream getVideoSources returns [] when no extractor matches');
});

test('anoboytv: popular/search/getDetail dari fixture anoboytv_search & anoboytv_detail', async () => {
  const searchHtml = readFix('anoboytv_search.html');
  const detailHtml = readFix('anoboytv_detail.html');
  const p = loadWithFixture('anoboytv', (url) => (url.includes('/series/') ? detailHtml : searchHtml));

  assertValidItems(await p.popular({}), 'anoboytv.popular');
  assertValidItems(await p.search('one piece', 1, {}), 'anoboytv.search');
  const detail = await p.getDetail('https://anoboytv.id/series/one-piece/', {});
  assertValidDetail(detail, 'anoboytv');
  assert.ok(detail.episodes.length >= 1, 'anoboytv episodes >= 1');
  const srcs = await p.getVideoSources(detail.episodes[0].url);
  assert.ok(Array.isArray(srcs) && srcs.length === 0, 'anoboytv getVideoSources returns [] when no extractor matches');
});

test('hayanime: popular/search/getDetail dari fixture hayanime_home & hayanime_detail', async () => {
  const homeHtml = readFix('hayanime_home.html');
  const detailHtml = readFix('hayanime_detail.html');
  const p = loadWithFixture('hayanime', (url) => (url.includes('/anime/') ? detailHtml : homeHtml));

  assertValidItems(await p.popular({}), 'hayanime.popular');
  assertValidItems(await p.search('black', 1, {}), 'hayanime.search');
  const detail = await p.getDetail('https://hayanime.com/anime/black-clover', {});
  assertValidDetail(detail, 'hayanime');
  assert.ok(detail.episodes.length >= 2, 'hayanime episodes >= 2');
  const srcs = await p.getVideoSources(detail.episodes[0].url);
  assert.ok(Array.isArray(srcs) && srcs.length === 0, 'hayanime getVideoSources returns [] honestly');
});

test('wibustream: getVideoSources men-decode mirror base64 <option> ke blogger MP4', async () => {
  clearExtractors();
  const epHtml = readFix('wibustream_ep_mirror.html');
  const bloggerHtml = readFix('blogger_embed.html');
  loadExtractor(extractorPath('blogger'), { fetchImpl: createMockFetch(() => bloggerHtml) });
  const p = loadWithFixture('wibustream', () => epHtml);
  const srcs = await p.getVideoSources('https://wibustream.com/one-piece-episode-1/');
  assert.ok(Array.isArray(srcs) && srcs.length >= 1, 'wibustream base64 mirror returns >= 1 source');
  assert.ok(srcs.some((s) => s.url && s.url.includes('googlevideo.com')), 'wibustream mirror resolves to googlevideo MP4');
  clearExtractors();
});

test('anoboytv: getVideoSources men-decode mirror base64 <option> ke blogger MP4', async () => {
  clearExtractors();
  const epHtml = readFix('anoboytv_ep_mirror.html');
  const bloggerHtml = readFix('blogger_embed.html');
  loadExtractor(extractorPath('blogger'), { fetchImpl: createMockFetch(() => bloggerHtml) });
  const p = loadWithFixture('anoboytv', () => epHtml);
  const srcs = await p.getVideoSources('https://anoboytv.id/one-piece-episode-1/');
  assert.ok(Array.isArray(srcs) && srcs.length >= 1, 'anoboytv base64 mirror returns >= 1 source');
  assert.ok(srcs.some((s) => s.url && s.url.includes('googlevideo.com')), 'anoboytv mirror resolves to googlevideo MP4');
  clearExtractors();
});

test('extractor puterin: AES-256-GCM decrypt __PX + /api/pk -> HLS dari fixture puterin_embed.html', async () => {
  clearExtractors();
  const embedHtml = readFix('puterin_embed.html');
  const testKey = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  const ex = loadExtractor(extractorPath('puterin'), {
    fetchImpl: createMockFetch((url) => (url.includes('/api/pk') ? testKey : embedHtml)),
  });
  const srcs = await ex.extract('https://puterin.biz/e/TESTCODE', {});
  assert.ok(Array.isArray(srcs) && srcs.length === 1, 'puterin harus mengembalikan 1 HLS source');
  assert.equal(srcs[0].container, 'hls');
  assert.match(srcs[0].url, /^https:\/\/puterin\.biz\/api\/hls\?t=test_token_123$/);
  clearExtractors();
});



test('aniwave: popular/getDetail/getVideoSources dari fixture offline (+ blogger MP4)', async () => {
  clearExtractors();
  const homeHtml = readFix('aniwave_home.html');
  const detailHtml = readFix('aniwave_detail.html');
  const epHtml = readFix('aniwave_ep.html');
  const bloggerHtml = readFix('blogger_embed.html');
  loadExtractor(extractorPath('blogger'), { fetchImpl: createMockFetch(() => bloggerHtml) });
  const p = loadWithFixture('aniwave', (url) => {
    if (String(url).includes('episode-')) return epHtml;
    if (String(url).includes('/series/')) return detailHtml;
    return homeHtml;
  });
  const pop = await p.popular({});
  assert.ok(pop.length >= 2, 'aniwave popular >= 2');
  const detail = await p.getDetail(pop[0].url);
  assert.ok(detail && detail.episodes.length >= 2, 'aniwave episodes >= 2');
  const srcs = await p.getVideoSources(detail.episodes[0].url);
  assert.ok(Array.isArray(srcs) && srcs.length >= 1, 'aniwave getVideoSources >= 1');
  assert.ok(srcs.some((s) => s.url && s.url.includes('googlevideo.com')), 'aniwave resolves to googlevideo MP4');
  clearExtractors();
});

test('animesalt: search/getDetail/getVideoSources dari fixture offline (jujur [])', async () => {
  const searchHtml = readFix('animesalt_search.html');
  const detailHtml = readFix('animesalt_detail.html');
  const p = loadWithFixture('animesalt', (url) => {
    if (String(url).includes('/series/')) return detailHtml;
    return searchHtml;
  });
  const res = await p.search('naruto', 1);
  assert.ok(res.length >= 2, 'animesalt search >= 2');
  const detail = await p.getDetail(res[0].url);
  assert.ok(detail && detail.episodes.length >= 2, 'animesalt episodes >= 2');
  const srcs = await p.getVideoSources(detail.episodes[0].url);
  assert.ok(Array.isArray(srcs) && srcs.length === 0, 'animesalt getVideoSources returns [] honestly');
});

test('animechina: getDetail/getEpisodes dari fixture offline animechina_detail.html', async () => {
  const detailHtml = readFix('animechina_detail.html');
  const p = loadWithFixture('animechina', () => detailHtml);
  const detail = await p.getDetail('https://www.animechina.ws/anime/renegade-immortal/');
  assert.ok(detail && detail.title === 'Renegade Immortal', 'animechina detail title');
  assert.ok(Array.isArray(detail.episodes) && detail.episodes.length >= 1, 'animechina episodes >= 1');
  const eps = await p.getEpisodes('https://www.animechina.ws/anime/renegade-immortal/');
  assert.ok(Array.isArray(eps) && eps.length >= 1, 'animechina getEpisodes >= 1');
});

test('gogoanimes: search/getDetail/getVideoSources dari fixture offline (jujur [])', async () => {
  const searchHtml = readFix('gogoanimes_search.html');
  const detailHtml = readFix('gogoanimes_detail.html');
  const p = loadWithFixture('gogoanimes', (url) => {
    const u = String(url);
    if (u.includes('newplayer.php')) return '<iframe src="https://megaplay.buzz/stream/mal/1735/1/sub"></iframe>';
    if (u.includes('?s=')) return searchHtml;
    return detailHtml;
  });
  const res = await p.search('naruto', 1);
  assert.ok(res.length >= 2, 'gogoanimes search >= 2');
  const detail = await p.getDetail(res[0].url);
  assert.ok(detail && detail.episodes.length >= 2, 'gogoanimes episodes >= 2');
  const srcs = await p.getVideoSources(detail.episodes[0].url);
  assert.ok(Array.isArray(srcs) && srcs.length === 0, 'gogoanimes getVideoSources returns [] honestly');
});

test('aniwaveby: search/getDetail/getVideoSources dari fixture offline (filter ${src}, jujur [])', async () => {
  const searchHtml = readFix('aniwaveby_search.html');
  const detailHtml = readFix('aniwaveby_detail.html');
  const p = loadWithFixture('aniwaveby', (url) => {
    const u = String(url);
    if (u.includes('/player/')) return '<iframe src="https://megaplay.buzz/stream/s-2/123/sub"></iframe>';
    if (u.includes('?s=')) return searchHtml;
    return detailHtml;
  });
  const res = await p.search('spirit', 1);
  assert.ok(res.length >= 2, 'aniwaveby search >= 2');
  const detail = await p.getDetail(res[0].url);
  assert.ok(detail && detail.episodes.length >= 2, 'aniwaveby episodes >= 2');
  const srcs = await p.getVideoSources(detail.episodes[0].url);
  assert.ok(Array.isArray(srcs) && srcs.length === 0, 'aniwaveby getVideoSources returns [] honestly');
});

test('miruroro: search/getDetail/getVideoSources dari fixture offline (jujur [])', async () => {
  const searchHtml = readFix('miruroro_search.html');
  const detailHtml = readFix('miruroro_detail.html');
  const p = loadWithFixture('miruroro', (url) => {
    const u = String(url);
    if (u.includes('/player/')) return '<iframe src="https://play.anihoshi.tv/embed/hv/103/1/dub"></iframe>';
    if (u.includes('?s=')) return searchHtml;
    return detailHtml;
  });
  const res = await p.search('naruto', 1);
  assert.ok(res.length >= 2, 'miruroro search >= 2');
  const detail = await p.getDetail(res[0].url);
  assert.ok(detail && detail.episodes.length >= 2, 'miruroro episodes >= 2');
  const srcs = await p.getVideoSources(detail.episodes[0].url);
  assert.ok(Array.isArray(srcs) && srcs.length === 0, 'miruroro getVideoSources returns [] honestly');
});

test('animepahehk: search/getDetail/getVideoSources dari fixture offline (jujur [])', async () => {
  const searchHtml = readFix('animepahehk_search.html');
  const detailHtml = readFix('animepahehk_detail.html');
  const p = loadWithFixture('animepahehk', (url) => {
    if (String(url).includes('?s=')) return searchHtml;
    return detailHtml;
  });
  const res = await p.search('naruto', 1);
  assert.ok(res.length >= 2, 'animepahehk search >= 2');
  const detail = await p.getDetail(res[0].url);
  assert.ok(detail && detail.episodes.length >= 2, 'animepahehk episodes >= 2');
  const srcs = await p.getVideoSources(detail.episodes[0].url);
  assert.ok(Array.isArray(srcs) && srcs.length === 0, 'animepahehk getVideoSources returns [] honestly');
});

test("aniwavecx: search JSON /api/search, getDetail, getVideoSources (jujur [])", async () => {
  const searchJson = readFix("aniwavecx_search.json");
  const detailHtml = readFix("aniwavecx_detail.html");
  const p = loadWithFixture("aniwavecx", (url) => {
    if (String(url).includes("/api/search")) return searchJson;
    return detailHtml;
  });
  const res = await p.search("naruto", 1);
  assert.ok(res.length >= 2, "aniwavecx search >= 2");
  const detail = await p.getDetail(res[0].url);
  assert.ok(detail && detail.episodes.length >= 3, "aniwavecx episodes >= 3");
  const srcs = await p.getVideoSources(detail.episodes[0].url);
  assert.ok(Array.isArray(srcs) && srcs.length === 0, "aniwavecx getVideoSources returns [] honestly");
});

test('aniwatchtvby: search/getDetail/getVideoSources dari fixture offline (filter ${src}, jujur [])', async () => {
  const searchHtml = readFix('aniwatchtvby_search.html');
  const detailHtml = readFix('aniwatchtvby_detail.html');
  const p = loadWithFixture('aniwatchtvby', (url) => {
    if (String(url).includes('?s=')) return searchHtml;
    return detailHtml;
  });
  const res = await p.search('naruto', 1);
  assert.ok(res.length >= 2, 'aniwatchtvby search >= 2');
  const detail = await p.getDetail(res[0].url);
  assert.ok(detail && detail.episodes.length >= 2, 'aniwatchtvby episodes >= 2');
  const srcs = await p.getVideoSources(detail.episodes[0].url);
  assert.ok(Array.isArray(srcs) && srcs.length === 0, 'aniwatchtvby getVideoSources returns [] honestly');
});

test('aniworldto: search/getDetail/getVideoSources dari fixture offline (jujur [])', async () => {
  const homeHtml = readFix('aniworldto_home.html');
  const detailHtml = readFix('aniworldto_detail.html');
  const p = loadWithFixture('aniworldto', (url) => {
    if (String(url).endsWith('/')) return homeHtml;
    return detailHtml;
  });
  const res = await p.search('overgeared', 1);
  assert.ok(res.length >= 1, 'aniworldto search >= 1');
  const detail = await p.getDetail(res[0].url);
  assert.ok(detail && detail.episodes.length >= 2, 'aniworldto episodes >= 2');
  const srcs = await p.getVideoSources(detail.episodes[0].url);
  assert.ok(Array.isArray(srcs) && srcs.length === 0, 'aniworldto getVideoSources returns [] honestly');
});

test('anichanto: search JSON /api/search, getVideoSources (jujur [])', async () => {
  const searchJson = readFix('anichanto_search.json');
  const p = loadWithFixture('anichanto', () => searchJson);
  const res = await p.search('naruto', 1);
  assert.ok(res.length >= 2, 'anichanto search >= 2');
  const srcs = await p.getVideoSources(res[0].url);
  assert.ok(Array.isArray(srcs) && srcs.length === 0, 'anichanto getVideoSources returns [] honestly');
});

test('animedubhindi: search/getDetail/getVideoSources dari fixture offline (jujur [])', async () => {
  const searchHtml = readFix('animedubhindi_search.html');
  const p = loadWithFixture('animedubhindi', () => searchHtml);
  const res = await p.search('naruto', 1);
  assert.ok(res.length >= 2, 'animedubhindi search >= 2');
  const srcs = await p.getVideoSources(res[0].url);
  assert.ok(Array.isArray(srcs) && srcs.length === 0, 'animedubhindi getVideoSources returns [] honestly');
});

test('kaaal: search JSON /api/fsearch, getDetail/episodes JSON, getVideoSources (jujur [])', async () => {
  const searchJson = readFix('kaaal_search.json');
  const showJson = readFix('kaaal_show.json');
  const epsJson = readFix('kaaal_episodes.json');
  const p = loadWithFixture('kaaal', (url) => {
    const u = String(url);
    if (u.includes('/api/fsearch')) return searchJson;
    if (u.includes('/episodes')) return epsJson;
    return showJson;
  });
  const res = await p.search('naruto', 1);
  assert.ok(res.length >= 2, 'kaaal search >= 2');
  const detail = await p.getDetail(res[0].url);
  assert.ok(detail && detail.episodes.length >= 3, 'kaaal episodes >= 3');
  const srcs = await p.getVideoSources(detail.episodes[0].url);
  assert.ok(Array.isArray(srcs) && srcs.length === 0, 'kaaal getVideoSources returns [] honestly');
});

test('aniwatchws: search/getDetail/getVideoSources dari fixture offline (jujur [])', async () => {
  const searchHtml = readFix('aniwatchws_search.html');
  const p = loadWithFixture('aniwatchws', () => searchHtml);
  const res = await p.search('naruto', 1);
  assert.ok(res.length >= 2, 'aniwatchws search >= 2');
  const srcs = await p.getVideoSources(res[0].url);
  assert.ok(Array.isArray(srcs) && srcs.length === 0, 'aniwatchws getVideoSources returns [] honestly');
});

test('animetsusite: popular/search JSON api.animetsu.site, getVideoSources (jujur [])', async () => {
  const homeJson = readFix('animetsusite_home.json');
  const searchJson = readFix('animetsusite_search.json');
  const p = loadWithFixture('animetsusite', (url) => {
    if (String(url).includes('/search')) return searchJson;
    return homeJson;
  });
  const pop = await p.popular({});
  assert.ok(pop.length >= 1, 'animetsusite popular >= 1');
  const res = await p.search('naruto', 1);
  assert.ok(res.length >= 2, 'animetsusite search >= 2');
  const srcs = await p.getVideoSources(res[0].url);
  assert.ok(Array.isArray(srcs) && srcs.length === 0, 'animetsusite getVideoSources returns [] honestly');
});
