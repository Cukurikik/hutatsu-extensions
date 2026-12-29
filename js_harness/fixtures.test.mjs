import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { createMockFetch, loadProvider } from './host.mjs';

const rawPath = (name) => new URL(`../docs/probe/raw/${name}`, import.meta.url).pathname;
const readRaw = (name) => fs.readFileSync(rawPath(name), 'utf8');
const providerPath = (id) => new URL(`../providers/${id}.js`, import.meta.url).pathname;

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

// --- Provider tanpa fixture di docs/probe/raw/ (skip jujur) ---

test('archive: perilaku offline', { skip: 'Tidak ada fixture JSON archive.org di docs/probe/raw/' }, () => {});
test('radio-browser: perilaku offline', { skip: 'Tidak ada fixture JSON radio-browser di docs/probe/raw/' }, () => {});
test('jikan: perilaku offline', { skip: 'Tidak ada fixture JSON api.jikan.moe di docs/probe/raw/ (timeout saat probe)' }, () => {});
test('rebahinlk21: perilaku offline', { skip: 'Tidak ada fixture HTML/JSON rebahinlk21.lol di docs/probe/raw/' }, () => {});

// --- Provider dengan fixture nyata di docs/probe/raw/ ---

test('animestream: popular/search/getDetail dari fixture anichin_co & sh_series_as', async () => {
  const listHtml = readRaw('anichin_co.html');
  const detailHtml = readRaw('sh_series_as.html');
  const p = loadWithFixture('animestream', (url) => (url.includes('/donghua/') ? detailHtml : listHtml));

  assertValidItems(await p.popular({}), 'animestream.popular');
  assertValidItems(await p.search('renegade', 1, {}), 'animestream.search');
  const detail = await p.getDetail('https://anichin.co/donghua/renegade-immortal/', {});
  assertValidDetail(detail, 'animestream');
  assert.ok(detail.episodes.length > 0, 'animestream episodes > 0');
});

test('toroflix: popular/search/getDetail dari fixture anichin_co_uk & d_anichin_co_uk', async () => {
  const listHtml = readRaw('anichin_co_uk.html');
  const detailHtml = readRaw('d_anichin_co_uk.html');
  const p = loadWithFixture('toroflix', (url) => (url.includes('/series/') ? detailHtml : listHtml));

  assertValidItems(await p.popular({}), 'toroflix.popular');
  assertValidItems(await p.search('naruto', 1, {}), 'toroflix.search');
  const detail = await p.getDetail('https://anichin.co.uk/series/renegade-immortal/', {});
  assertValidDetail(detail, 'toroflix');
  assert.ok(detail.episodes.length > 0, 'toroflix episodes > 0');
});

test('tailwind: popular/search/getDetail dari fixture f_help_q & d_help_ri', async () => {
  const listHtml = readRaw('f_help_q.html');
  const detailHtml = readRaw('d_help_ri.html');
  const p = loadWithFixture('tailwind', (url) => (url.includes('renegade-immortal') ? detailHtml : listHtml));

  assertValidItems(await p.popular({}), 'tailwind.popular');
  assertValidItems(await p.search('renegade', 1, {}), 'tailwind.search');
  const detail = await p.getDetail('https://anichin.help/renegade-immortal', {});
  assertValidDetail(detail, 'tailwind');
  assert.ok(detail.episodes.length > 0, 'tailwind episodes > 0');
});

test('muvipro: popular/search/getDetail dari fixture klikxxi_cc & pl_lk21', async () => {
  const listHtml = readRaw('klikxxi_cc.html');
  const detailHtml = readRaw('pl_lk21.html');
  const p = loadWithFixture('muvipro', (url) => (url.includes('/eps/') ? detailHtml : listHtml));

  assertValidItems(await p.popular({}), 'muvipro.popular');
  assertValidItems(await p.search('renegade', 1, {}), 'muvipro.search');
  const detail = await p.getDetail('https://lk21layarkaca21film.live/eps/renegade-nell-season-1-episode-1/', {});
  assertValidDetail(detail, 'muvipro');
  assert.ok(detail.episodes.length > 0, 'muvipro episodes > 0');
});

test('drakor: popular/search/getDetail dari fixture s_drakorid_cari & dr_ep', async () => {
  const listHtml = readRaw('s_drakorid_cari.html');
  const detailHtml = readRaw('dr_ep.html');
  const p = loadWithFixture('drakor', (url) => (url.includes('/nonton/') ? detailHtml : listHtml));

  assertValidItems(await p.popular({}), 'drakor.popular');
  assertValidItems(await p.search('renegade', 1, {}), 'drakor.search');
  const detail = await p.getDetail('https://drakorid.to/nonton/sample/', {});
  assertValidDetail(detail, 'drakor');
  assert.ok(detail.episodes.length > 0, 'drakor episodes > 0');
});

test('kebioskop: popular/search/getDetail dari fixture kj_biosk2 & kb_det', async () => {
  const listHtml = readRaw('kj_biosk2.html');
  const detailHtml = readRaw('kb_det.html');
  const p = loadWithFixture('kebioskop', (url) => (url.includes('renegade-nell') ? detailHtml : listHtml));

  assertValidItems(await p.popular({}), 'kebioskop.popular');
  assertValidItems(await p.search('renegade', 1, {}), 'kebioskop.search');
  const detail = await p.getDetail('https://bioskopkeren.top/renegade-nell/', {});
  assertValidDetail(detail, 'kebioskop');
  assert.ok(detail.episodes.length > 0, 'kebioskop episodes > 0');
});

test('donghuazone: popular/search/getDetail dari fixture dz_cari & pl_dz', async () => {
  const listHtml = readRaw('dz_cari.html');
  const detailHtml = readRaw('pl_dz.html');
  const p = loadWithFixture('donghuazone', (url) => (url.includes('/2026/') ? detailHtml : listHtml));

  assertValidItems(await p.popular({}), 'donghuazone.popular');
  assertValidItems(await p.search('renegade', 1, {}), 'donghuazone.search');
  const detail = await p.getDetail('https://www.donghuazone.com/2026/12/sample.html', {});
  assertValidDetail(detail, 'donghuazone');
  assert.ok(detail.episodes.length > 0, 'donghuazone episodes > 0');
});

test('kotakanime: popular/search/getDetail dari fixture ot_list & d_otakudesu_monster', async () => {
  const listHtml = readRaw('ot_list.html');
  const detailHtml = readRaw('d_otakudesu_monster.html');
  const p = loadWithFixture('kotakanime', (url) => (url.includes('/anime/') && !url.includes('?s=') ? detailHtml : listHtml));

  assertValidItems(await p.popular({}), 'kotakanime.popular');
  assertValidItems(await p.search('renegade', 1, {}), 'kotakanime.search');
  const detail = await p.getDetail('https://otakudesu.monster/anime/sample/', {});
  assertValidDetail(detail, 'kotakanime');
  assert.ok(detail.episodes.length > 0, 'kotakanime episodes > 0');
});

test('animeindo: popular/getDetail/getVideoSources dari fixture lol_s2 & lol_ep (search strict otable)', async () => {
  const listHtml = readRaw('lol_s2.html');
  const epHtml = readRaw('lol_ep.html');
  const p = loadWithFixture('animeindo', (url) => {
    if (url.includes('episode')) return epHtml;
    if (url.includes('search.php')) return '<div class="menu"></div>';
    return listHtml;
  });

  assertValidItems(await p.popular({}), 'animeindo.popular');
  // Fixture lol_s2.html bukan halaman search.php?q= berformat otable -> mode strict harus mengembalikan []
  assertValidItems(await p.search('renegade', 1, {}), 'animeindo.search', { allowEmpty: true });
  const detail = await p.getDetail('https://anime-indo.lol/black-clover-2nd-season-episode-13/', {});
  assertValidDetail(detail, 'animeindo');
  const srcs = await p.getVideoSources('https://anime-indo.lol/black-clover-2nd-season-episode-13/');
  assert.ok(Array.isArray(srcs) && srcs.length >= 2, 'animeindo sources >= 2');
});

test('animechina: popular/search dari fixture ac_list & ac_cari', async () => {
  const listHtml = readRaw('ac_list.html');
  const cariHtml = readRaw('ac_cari.html');
  const p = loadWithFixture('animechina', (url) => (url.includes('/cari/') ? cariHtml : listHtml));

  assertValidItems(await p.popular({}), 'animechina.popular');
  assertValidItems(await p.search('renegade', 1, {}), 'animechina.search', { allowEmpty: true });
});
