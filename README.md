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
| `animestream` | AnimeStream | `anime` | `id` | `1.3.5` | `providers/animestream.js` |
| `toroflix` | Anichin (ToroFlix) | `anime` | `id` | `1.0.5` | `providers/toroflix.js` |
| `tailwind` | Anichin (Tailwind) | `anime` | `id` | `1.0.6` | `providers/tailwind.js` |
| `muvipro` | Muvipro Film | `movie` | `id` | `1.0.7` | `providers/muvipro.js` |
| `drakor` | Drakor ID | `drama` | `id` | `1.0.7` | `providers/drakor.js` |
| `kebioskop` | BioskopKeren | `movie` | `id` | `1.0.4` | `providers/kebioskop.js` |
| `donghuazone` | Donghua Zone | `anime` | `id` | `1.0.8` | `providers/donghuazone.js` |
| `kotakanime` | OtakuDesu | `anime` | `id` | `1.0.3` | `providers/kotakanime.js` |
| `animeindo` | AnimeIndo | `anime` | `id` | `1.0.8` | `providers/animeindo.js` |
| `animechina` | AnimeChina | `anime` | `id` | `1.0.3` | `providers/animechina.js` |
| `rebahinlk21` | Rebahin LK21 | `movie` | `id` | `1.0.2` | `providers/rebahinlk21.js` |

Daftar lengkap dan terbaru selalu mengacu ke [`index.json`](index.json).

## Struktur Repository

| Lokasi | Isi |
|---|---|
| `providers/` | Provider sumber (`_template.js` untuk mulai) |
| `extractors/` | Resolver link embed → stream (`_template.js`, `idmuvi.js`, `okru.js`, `dailymotion.js`, `odysee.js`, `mp4upload.js`, `xtwap.js`, `morencius.js`) |
| `js_harness/` | Harness Node.js untuk pengujian (`host.mjs`, `contract.test.mjs`, `fixtures.test.mjs`, `smoke.mjs`, `live.test.mjs`, `fixtures/`) |
| `scripts/` | Skrip validasi manifest (`check-manifest.mjs`) |
| `index.json` | Manifest repo — daftar provider yang bisa dipasang (bare JSON array) |
| `extractors.json` | Manifest extractor opsional (7 extractor terverifikasi, bare JSON array) |
| `docs/` | Catatan probe ([`PROBE.md`](docs/PROBE.md)), audit dokumen ([`AUDIT-DOCS.md`](docs/AUDIT-DOCS.md)), catatan lisensi ([`LICENSE-NOTES.md`](docs/LICENSE-NOTES.md)), dan bukti di `docs/probe/` |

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
- `fetch(url, opts)` → `{ ok, status, statusText, headers, url, body, text, json }`
  - `body` adalah **string**.
  - `text` adalah **fungsi** yang mengembalikan `Promise<string>` (panggil `res.text()`, jangan perlakukan `res.text` sebagai string).
  - `json` adalah **fungsi** yang mengembalikan `Promise<any>` dan menolak dengan `'Invalid JSON: ...'` bila gagal parse.
- `extractVideo(embedUrl, opts)` → `[VideoSource]` (di aplikasi menolak dengan `'No extractor for host: <host>'` bila tidak ada extractor yang mendaftarkan host embed tersebut)
- `htmlText(html)`, `absUrl(base, href)`, `console`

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

Host merutekan `extractVideo(url)` otomatis berdasarkan host URL yang terdaftar di `getInfo().hosts`.

Aplikasi mendukung file opsional **`extractors.json`** di sebelah `index.json` (bare JSON array berisi `{ id, name, version, file, hosts }` dengan `hosts` non-kosong; HTTP 404 dianggap tidak ada extractor).

> **Extractor terdaftar di [`extractors.json`](extractors.json):** `idmuvi@1.2.0` (AJAX `muvipro_player_content` + resolusi rekursif ke extractor downstream dengan fallback iframe WebView), `okru@1.0.0` (HLS + MP4 144p–1080p), `dailymotion@1.0.0` (HLS API resmi), `odysee@1.0.0` (MP4 langsung), `mp4upload@1.0.0` (MP4 langsung), `xtwap@1.0.0` (HLS `index.m3u8`), dan `morencius@1.0.0` (unpack `p,a,c,k,e,d` murni ES5 → HLS `master.m3u8`).

## Cara Menjalankan Test

1. **Validasi manifest** (`index.json` dan `extractors.json` opsional):
   ```bash
   node scripts/check-manifest.mjs
   ```
2. **Contract test** (memastikan `index.json` sinkron dengan `getInfo()` tiap provider & template memenuhi kontrak):
   ```bash
   node --test js_harness/contract.test.mjs
   ```
3. **Offline fixture behavior test** (menjalankan 13 provider + extractor `idmuvi` terhadap fixture minimal di `js_harness/fixtures/` memakai mock `fetch` & penolakan `extractVideo` sesuai kontrak aplikasi; hanya `jikan` yang di-`skip` karena timeout):
   ```bash
   node --test js_harness/fixtures.test.mjs
   ```
4. **Smoke test** per provider (jaringan live):
   ```bash
   node js_harness/smoke.mjs muvipro
   node js_harness/smoke.mjs rebahinlk21
   ```
5. **Semua test** (termasuk live test jaringan):
   ```bash
   node --test "js_harness/*.test.mjs"
   ```

## Aturan Kontribusi

Lihat panduan lengkap di [`CONTRIBUTING.md`](CONTRIBUTING.md) dan catatan perubahan di [`CHANGELOG.md`](CHANGELOG.md).

- Probe situs/API dulu, buktikan data nyata, baru tulis provider (jangan membuat stub palsu).
- Satu file per sumber; `version` di `getInfo()` dan `index.json` harus selalu sinkron.
- Catat temuan probe (termasuk situs yang gagal/403/DRM) di [`docs/PROBE.md`](docs/PROBE.md).
- Provider macet tidak boleh membekukan aplikasi — host memberi timeout.

## Lisensi

Lihat file [`LICENSE`](LICENSE) (GPL-3.0) dan catatan fakta terbuka di [`docs/LICENSE-NOTES.md`](docs/LICENSE-NOTES.md).
