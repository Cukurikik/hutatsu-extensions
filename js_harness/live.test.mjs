import { test } from 'node:test';
import assert from 'node:assert/strict';
import { loadProvider } from './host.mjs';

const load = (name) =>
  loadProvider(new URL(`../providers/${name}.js`, import.meta.url).pathname);

test('archive: popular/search/detail/stream nyata', { timeout: 60000 }, async () => {
  const p = load('archive');
  const pop = await p.popular({});
  assert.ok(pop.length > 0, 'popular kosong');
  assert.ok(pop[0].title && pop[0].cover.includes('archive.org'));
  const found = await p.search('bananas', 1, {});
  assert.ok(found.length > 0, 'search kosong');
  const detail = await p.getDetail(pop[0].url, {});
  assert.equal(detail.id, pop[0].id);
  assert.ok(detail.episodes.length === 1);
  const sources = await p.getVideoSources(detail.episodes[0].url);
  assert.ok(sources.length > 0, 'stream kosong');
  assert.match(sources[0].url, /^https:\/\/archive\.org\/download\/.+\.mp4$/);
  const head = await fetch(sources[0].url, { method: 'HEAD' });
  assert.ok(head.ok, 'stream HEAD ' + head.status);
});

test('radio-browser: popular/search/detail/stream nyata', { timeout: 60000 }, async () => {
  const p = load('radio-browser');
  const pop = await p.popular({});
  assert.ok(pop.length > 0, 'popular kosong');
  const found = await p.search('lofi', 1, {});
  assert.ok(found.length > 0, 'search kosong');
  const detail = await p.getDetail(found[0].url, {});
  assert.ok(detail && detail.title);
  const sources = await p.getVideoSources(detail.episodes[0].url);
  assert.ok(sources.length === 1 && sources[0].url.startsWith('http'));
});
