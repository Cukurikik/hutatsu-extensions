# Hutatsu Extensions

Repo extension resmi Hutatsu. Satu sumber = satu file `.js` kecil yang
dijalankan aplikasi di runtime JavaScript tertanam (QuickJS). Aplikasi
hanya tahu kontraknya; logika sumber tidak bocor ke kode inti.

## Struktur

| Lokasi | Isi |
|---|---|
| `providers/` | Provider sumber (`_template.js` untuk mulai) |
| `extractors/` | Resolver link embed → stream (`_template.js`, per-host) |
| `js_harness/` | Test Node (`*.test.mjs`) + `host.mjs` meniru host aplikasi |
| `index.json` | Manifest repo — daftar provider yang bisa dipasang |
| `docs/` | Catatan probe per sumber (bukti data nyata + tanggal) |

## Kontrak provider

Fungsi global: `getInfo()`, `getHome()` (opsional), `getHomePage(rowId, page, opts)`,
`popular(opts)`, `search(query, page, opts)`, `getDetail(url, opts)`,
`getEpisodes(seriesUrl, opts)` (opsional), `getVideoSources(episodeUrl)`.

Helper dari host: `fetch(url, opts)` → `{status, body, headers, json, text}`,
`extractVideo(embedUrl, opts)`, `htmlText()`, `absUrl()`, `console`.
JS tidak punya akses file/jaringan langsung — semua I/O lewat bridge host.

`VideoSource`: `{url, quality, container: 'hls'|'mp4', headers,
kind: 'sub'|'dub', audioLang, subtitles: [{url, lang, label, format, default}]}`

## Kontrak extractor

`getInfo()` → `{id, name, version, hosts: [...]}` dan
`extract(url, opts)` → `[VideoSource]`. Host merutekan `extractVideo(url)`
otomatis berdasarkan host URL.

## Provider saat ini

- **archive** — film domain publik Internet Archive (Prelinger Archives),
  stream MP4 nyata dari `archive.org/download`.
- **radio-browser** — radio internet dunia, stream langsung stasiun.
- **jikan** — metadata anime (MyAnimeList via Jikan), tanpa stream.

## Test

```bash
node --test "js_harness/*.test.mjs"
```

Test live memanggil API sumber sungguhan; hasil probe dicatat di `docs/`.

## Aturan

- Probe situs/API dulu, buktikan data nyata, baru tulis provider.
- Satu file per sumber; `version` di `getInfo` dan `index.json` selalu sinkron.
- Provider macet tidak boleh membekukan aplikasi — host memberi timeout.
