# Hutatsu Extensions

Repo extension resmi untuk **Hutatsu**. Berbeda dengan Mihon/Aniyomi yang memakai APK terpisah per ekstensi, setiap sumber di sini berupa satu file `.js` kecil yang dijalankan langsung oleh aplikasi Hutatsu di runtime JavaScript tertanam (**QuickJS**). Aplikasi cukup membaca manifest `index.json` — **tidak perlu install aplikasi sekunder**.

## Cara Memasang di Aplikasi Hutatsu

1. Buka aplikasi **Hutatsu**.
2. Masuk ke menu **Extensions / Ekstensi** → **Tambah Repository**.
3. Masukkan URL manifest raw GitHub berikut:

```text
https://raw.githubusercontent.com/Cukurikik/hutatsu-extensions/main/index.json
```

4. Simpan lalu **Refresh** daftar ekstensi.
5. Pilih dan pasang provider yang diinginkan langsung dari daftar.

> **Catatan:** Setiap kali ada pembaruan di repo ini (provider baru atau versi naik), cukup lakukan **Refresh / Update** di dalam aplikasi Hutatsu.

## Daftar Provider Saat Ini

| ID | Nama | Tipe | Bahasa | Versi | File |
|---|---|---|---|---|---|
| `archive` | Internet Archive | `movie` | `en` | `1.0.0` | `providers/archive.js` |
| `radio-browser` | Radio Browser | `music` | `id` | `1.0.0` | `providers/radio-browser.js` |
| `jikan` | Jikan (metadata) | `anime` | `en` | `1.0.0` | `providers/jikan.js` |
| `animestream` | AnimeStream | `anime` | `id` | `1.3.1` | `providers/animestream.js` |
| `toroflix` | Anichin (ToroFlix) | `anime` | `id` | `1.0.2` | `providers/toroflix.js` |
| `tailwind` | Anichin (Tailwind) | `anime` | `id` | `1.0.3` | `providers/tailwind.js` |
| `muvipro` | Muvipro Film | `movie` | `id` | `1.0.3` | `providers/muvipro.js` |
| `drakor` | Drakor ID | `drama` | `id` | `1.0.5` | `providers/drakor.js` |
| `kebioskop` | BioskopKeren | `movie` | `id` | `1.0.1` | `providers/kebioskop.js` |
| `donghuazone` | Donghua Zone | `anime` | `id` | `1.0.5` | `providers/donghuazone.js` |
| `kotakanime` | OtakuDesu | `anime` | `id` | `1.0.1` | `providers/kotakanime.js` |
| `animeindo` | AnimeIndo | `anime` | `id` | `1.0.4` | `providers/animeindo.js` |
| `animechina` | AnimeChina | `anime` | `id` | `1.0.0` | `providers/animechina.js` |
| `rebahinlk21` | Rebahin LK21 | `movie` | `id` | `1.0.0` | `providers/rebahinlk21.js` |

Daftar lengkap dan terbaru selalu mengacu ke [`index.json`](index.json).

## Struktur Repository

| Lokasi | Isi |
|---|---|
| `providers/` | Provider sumber (`_template.js` untuk mulai) |
| `extractors/` | Resolver link embed → stream (`_template.js`, `idmuvi.js`) |
| `js_harness/` | Harness Node.js untuk pengujian (`host.mjs`, `contract.test.mjs`, `smoke.mjs`, `live.test.mjs`) |
| `index.json` | Manifest repo — daftar provider yang bisa dipasang |
| `docs/` | Catatan probe per sumber (`PROBE.md` + bukti di `docs/probe/`) |

## Kontrak Provider

Fungsi global yang disediakan provider:
- `getInfo()` → `{ name, lang, baseUrl, mirrors, logo, type, version }`
- `getHome()` *(opsional)* → daftar baris beranda
- `getHomePage(rowId, page, opts)`
- `popular(opts)`
- `search(query, page, opts)`
- `getDetail(url, opts)`
- `getEpisodes(seriesUrl, opts)` *(opsional)*
- `getVideoSources(episodeUrl)`

Helper yang disediakan oleh host:
- `fetch(url, opts)` → `{ status, ok, body, headers, json, text }`
- `extractVideo(embedUrl, opts)` → `[VideoSource]`
- `htmlText(html)`, `absUrl(href, base)`, `console`

JS tidak punya akses file/jaringan langsung — semua I/O lewat bridge host.

Format `VideoSource`:
```js
{
  url,
  quality,
  container: 'hls' | 'mp4',
  headers,
  kind: 'sub' | 'dub',
  audioLang,
  subtitles: [{ url, lang, label, format, default }]
}
```

## Kontrak Extractor

- `getInfo()` → `{ id, name, version, hosts: [...] }`
- `extract(url, opts)` → `[VideoSource]`

Host merutekan `extractVideo(url)` otomatis berdasarkan host URL.

## Cara Menjalankan Test

1. **Contract test** (memastikan `index.json` sinkron dengan `getInfo()` tiap provider & template memenuhi kontrak):
   ```bash
   node --test js_harness/contract.test.mjs
   ```
2. **Smoke test** per provider:
   ```bash
   node js_harness/smoke.mjs muvipro
   node js_harness/smoke.mjs rebahinlk21
   ```
3. **Semua test** (termasuk live test):
   ```bash
   node --test "js_harness/*.test.mjs"
   ```

## Aturan Kontribusi

- Probe situs/API dulu, buktikan data nyata, baru tulis provider (jangan membuat stub palsu).
- Satu file per sumber; `version` di `getInfo()` dan `index.json` harus selalu sinkron.
- Catat temuan probe (termasuk situs yang gagal/403/DRM) di [`docs/PROBE.md`](docs/PROBE.md).
- Provider macet tidak boleh membekukan aplikasi — host memberi timeout.

## Lisensi

Lihat file [`LICENSE`](LICENSE) (GPL-3.0).
