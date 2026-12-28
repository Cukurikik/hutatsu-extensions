// Smoke live Hutatsu: bukti mentah search -> detail -> episodes -> sources.
// Pakai: node js_harness/smoke.mjs [providerId ...]
// Query:  QUERY=renegade node js_harness/smoke.mjs animestream
// Item uji dipilih dari hasil search yang punya episode (agar episode/sources benar-benar diuji).
import { loadProvider } from './host.mjs';

const ids = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const list = ids.length ? ids : ['animestream', 'toroflix', 'tailwind'];
const query = process.env.QUERY || 'renegade';

for (const id of list) {
  const p = loadProvider(new URL(`../providers/${id}.js`, import.meta.url).pathname);
  console.log(`\n===== ${id} =====`);
  console.log('getInfo:', JSON.stringify(p.getInfo()));

  const found = await p.search(query, 1, {});
  console.log(`search("${query}", 1): ${found.length} item`);
  for (const it of found.slice(0, 8)) {
    console.log(' -', JSON.stringify({ title: it.title, url: it.url, cover: it.cover }));
  }
  if (!found.length) { console.log('KOSONG: search tidak mengembalikan item'); continue; }

  let item = found[0];
  let detail = null;
  let eps = [];
  for (const cand of found.slice(0, 5)) {
    const d = await p.getDetail(cand.url, {});
    const e = (d.episodes && d.episodes.length) ? d.episodes : await p.getEpisodes(cand.url, {});
    console.log(`coba item: ${JSON.stringify({ title: cand.title, episodes: e.length })}`);
    if (e.length) { item = cand; detail = d; eps = e; break; }
    if (!detail && cand === found[0]) { detail = d; eps = e; }
  }

  if (!detail) detail = await p.getDetail(item.url, {});
  if (!eps.length && detail && detail.episodes) eps = detail.episodes;
  console.log('item uji:', JSON.stringify({ id: item.id, title: item.title, url: item.url }));
  console.log('getDetail:', JSON.stringify({
    id: detail.id, title: detail.title, cover: detail.cover,
    description: (detail.description || '').slice(0, 140),
    genres: (detail.genres || []).slice(0, 8), episodes: (detail.episodes || []).length
  }));
  console.log(`getEpisodes: ${eps.length} item`);
  for (const e of eps.slice(0, 6)) {
    console.log(' -', JSON.stringify({ number: e.number, title: e.title, url: e.url }));
  }

  const target = eps.length ? eps[0].url : item.url;
  const src = await p.getVideoSources(target, {});
  console.log(`getVideoSources(${target}): ${src.length} source`);
  for (const s of src.slice(0, 8)) {
    console.log(' -', JSON.stringify({ url: s.url, container: s.container, quality: s.quality }));
  }
}
