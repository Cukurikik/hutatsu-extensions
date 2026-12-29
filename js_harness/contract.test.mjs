import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { loadProvider, loadExtractor } from './host.mjs';

const manifest = JSON.parse(fs.readFileSync(new URL('../index.json', import.meta.url)));

test('manifest sinkron dengan getInfo tiap provider', () => {
  assert.ok(manifest.length >= 3);
  for (const entry of manifest) {
    const p = loadProvider(new URL('../' + entry.file, import.meta.url).pathname);
    const info = p.getInfo();
    assert.equal(entry.id, entry.file.split('/').pop().replace(/\.js$/, ''));
    assert.equal(info.version, entry.version, entry.id);
    assert.equal(info.type, entry.type, entry.id);
    for (const fn of ['getInfo', 'popular', 'search', 'getDetail', 'getVideoSources']) {
      assert.equal(typeof p[fn], 'function', `${entry.id}.${fn}`);
    }
  }
});

test('template provider/extractor memenuhi kontrak', async () => {
  const p = loadProvider(new URL('../providers/_template.js', import.meta.url).pathname);
  assert.ok(p.getInfo().name);
  assert.equal((await p.search('x', 1, {})).length, 0);
  const ex = loadExtractor(new URL('../extractors/_template.js', import.meta.url).pathname);
  assert.ok(ex.getInfo().hosts.length >= 1);
  assert.equal((await ex.extract('https://myhost.com/v/1', {})).length, 0);
});

test('negative: manifest entries have unique IDs and safe relative paths', () => {
  const seen = new Set();
  for (const entry of manifest) {
    assert.ok(!seen.has(entry.id), `duplicate id: ${entry.id}`);
    seen.add(entry.id);
    assert.ok(typeof entry.file === 'string' && !entry.file.startsWith('/') && !entry.file.includes('..'), `unsafe path: ${entry.file}`);
  }
});
