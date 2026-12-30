# Changelog

Catatan perubahan repo `hutatsu-extensions`.

> **Catatan:** Sandbox tempat pengerjaan hardening ini tidak memiliki direktori `.git` maupun riwayat commit sebelumnya, sehingga riwayat versi lama sebelum sesi perbaikan & hardening ini **tidak dicatat atau dikarang**. Semua entri di bawah hanya mencerminkan kondisi versi saat ini dan perubahan yang benar-benar dikerjakan/diverifikasi.

## Belum Dirilis (Hardening Repo)

- Menambahkan 5 extractor anime terbuka terverifikasi live di `extractors.json` (total 6 extractor): `okru@1.0.0`, `dailymotion@1.0.0`, `odysee@1.0.0`, `mp4upload@1.0.0`, dan `xtwap@1.0.0`, lengkap dengan 5 fixture offline minimal di `js_harness/fixtures/`.
- Memperbaiki label `quality` kosong (`""` → `qualityOf()`/`'auto'`) di `tailwind.js` & `toroflix.js`, menambahkan unwrap `?trembed=` di `toroflix.js`, serta meresolve embed via `extractVideo()` (dengan fallback aman mempertahankan URL embed asli jika gagal/tidak terdaftar) di `animestream.js`, `tailwind.js`, `toroflix.js`, dan `animeindo.js`.
- Memperluas `.github/workflows/health.yml` dengan tabel status **per mirror** untuk provider multi-mirror (`animestream`, `toroflix`, `muvipro`).
- Menambahkan `js_harness/fixtures/` (29 fixture nyata terpotong/minimal) untuk `archive`, `radio-browser`, `rebahinlk21`, 6 extractor, dan 10 provider HTML (hanya `jikan` yang masih `skip` karena timeout).
- Menyelaraskan `extractVideo()` di `js_harness/host.mjs` agar menolak dengan `'No extractor for host: <host>'` sesuai kontrak aplikasi, serta menambahkan `clearExtractors()` dan `loadExtractor(path, opts)`.
- Menambahkan `.catch(function () { return []; })` pada fallback `extractVideo()` di seluruh 10 provider HTML agar penolakan host tanpa extractor tidak menggagalkan sumber yang sudah berhasil di-scrape.
- Mengimplementasikan `extractors/idmuvi.js` (`1.1.0`) berbasis AJAX live terverifikasi (`POST /wp-admin/admin-ajax.php`, `action=muvipro_player_content&tab=<pN>&post_id=<data-id>`) dan mendaftarkannya di `extractors.json` (bare JSON array).
- Menyelaraskan mock `fetch` di `js_harness/host.mjs` dengan kontrak host aplikasi (`ok`, `status`, `statusText`, `headers`, `url`, `body` string, `text()` Promise, `json()` Promise yang menolak dengan `'Invalid JSON: ...'`).
- Memperluas `scripts/check-manifest.mjs` agar memvalidasi `extractors.json` opsional bila berkas tersebut hadir.
- Menambahkan langkah uji fixture offline di `.github/workflows/ci.yml`.
- Menambahkan `.gitignore`, `CONTRIBUTING.md`, `CHANGELOG.md`, `docs/AUDIT-DOCS.md`, `docs/LICENSE-NOTES.md`, dan memperbarui `README.md`.

- Menambahkan extractor `morencius@1.0.0` (unpack Dean Edwards `p,a,c,k,e,d` murni ES5 tanpa `eval()` → HLS `master.m3u8` terverifikasi HTTP 200 `#EXTM3U`) di `extractors.json` (total 7 extractor) beserta fixture `morencius_embed.html`.
- Memperbarui `idmuvi@1.2.0` agar meresolve iframe embed non-`idmuvi` secara rekursif lewat `extractVideo()` (dengan guard anti-rekursi & fallback aman mempertahankan URL iframe untuk WebView).
- Memperbarui `rebahinlk21@1.0.2` dan `kebioskop@1.0.4` dengan atribut iframe lazy (`data-litespeed-src`/`data-lazy-src`), dekode entitas HTML, serta resolusi embed otomatis via `extractVideo()`.
- Memperbarui `donghuazone@1.0.8` agar mem-parse tombol `changeServer(this, '...')` (terverifikasi 5/5 episode live mengembalikan `geo.dailymotion.com`), menambah header `Referer`/`Accept-Language`, dan meresolve embed via `extractVideo()`, beserta fixture `donghuazone_ep.html`.
- Memperbarui `muvipro@1.0.7` dan `animestream@1.3.5` dengan failover lintas `MIRRORS` pada `popular()`/`getHomePage()`, mengurutkan ulang mirror redirect/403 (`anichin.my` dipindah ke akhir `MIRRORS`), serta resolusi embed statis di `muvipro.js`.
- Menambahkan provider `aniwave@1.0.0` (`aniwave.si`, WordPress `dramastream`, mendukung `getHome`/`popular`/`search`/`getDetail`/`getEpisodes` dan `getVideoSources()` via `extractVideo()` → `blogger.com` MP4) dan `animesalt@1.0.0` (`animesalt.pw`, WordPress `torofilm`, `getVideoSources()` mengembalikan `[]` secara jujur untuk embed `megaplay.buzz` yang obfuscated) di `index.json` (PR #15).
- Menambahkan 5 fixture offline & 2 unit test di `js_harness/fixtures/` dan `js_harness/fixtures.test.mjs` untuk `aniwave` (`aniwave_home.html`, `aniwave_detail.html`, `aniwave_ep.html`) dan `animesalt` (`animesalt_search.html`, `animesalt_detail.html`) (PR #16).
- Melengkapi cakupan uji `animechina` dengan fixture `animechina_detail.html` dan unit test `getDetail()`/`getEpisodes()` di `js_harness/fixtures.test.mjs` (total 39/39 fixture test pass) (PR #17).
- Menambahkan 4 provider WordPress baru di `index.json` (PR #19): `gogoanimes@1.0.0` (`gogoanimes.dk`), `aniwaveby@1.0.0` (`aniwave.by`), `miruroro@1.0.0` (`miruro.ro`), dan `animepahehk@1.0.0` (`animepahe.hk`). Semua mengembalikan `[]` secara jujur di `getVideoSources()` untuk player obfuscated (`megaplay.buzz`) / belum didukung (`play.anihoshi.tv`) / JS-loaded (`about:blank`).
- Menambahkan 8 fixture offline & 4 unit test di `js_harness/fixtures/` dan `js_harness/fixtures.test.mjs` untuk `gogoanimes`, `aniwaveby`, `miruroro`, dan `animepahehk` (total 43/43 fixture test pass).

## Perbaikan Provider & Extractor (Versi Sinkron dengan `index.json` / `extractors.json`)

| Komponen | Versi | Ringkasan Perubahan Terverifikasi |
|---|---|---|
| `idmuvi` (extractor) | `1.2.0` | Implementasi AJAX `muvipro_player_content` + resolusi rekursif ke extractor downstream (guard anti-rekursi & fallback aman). |
| `morencius` (extractor) | `1.0.0` | Unpack Dean Edwards `p,a,c,k,e,d` murni ES5 (tanpa `eval()`) → HLS `master.m3u8` terverifikasi HTTP 200 `#EXTM3U`. |
| `okru` (extractor) | `1.0.0` | Ekstraksi HLS + MP4 multi-kualitas (144p–1080p) dari `data-options`. |
| `dailymotion` (extractor) | `1.0.0` | Ekstraksi HLS dari `/player/metadata/video/<id>`. |
| `odysee` (extractor) | `1.0.0` | Ekstraksi MP4 langsung dari `player.odycdn.com`. |
| `mp4upload` (extractor) | `1.0.0` | Normalisasi ke `/embed-<id>.html` + ekstraksi `<video src=".../video.mp4">`. |
| `xtwap` (extractor) | `1.0.0` | Ekstraksi HLS `index.m3u8` dari `play.xtwap.top`. |
| `archive` | `1.0.0` | Ditambahkan fixture JSON nyata (`archive_search.json`). |
| `radio-browser` | `1.0.0` | Ditambahkan fixture JSON nyata (`radio_browser_search.json`). |
| `jikan` | `1.0.0` | Tetap `skip` (timeout dari cloud VM). |
| `animestream` | `1.3.5` | Failover lintas `MIRRORS` di `popular()`/`getHomePage()`, `anichin.my` (403 CF) dipindah ke akhir `MIRRORS`, serta resolusi embed otomatis. |
| `toroflix` | `1.0.5` | Perbaikan pemisah `/` pada URL relatif, guard `.catch()`, label `quality`, unwrap `?trembed=`, dan resolusi embed otomatis (`ok.ru` → HLS + 6 MP4). |
| `tailwind` | `1.0.6` | Perbaikan pemisah `/` pada URL relatif, guard `.catch()`, label `quality`, dan resolusi embed otomatis (18 sumber live termasuk HLS Dailymotion/OK.ru & MP4 Odysee). |
| `muvipro` | `1.0.7` | Failover lintas `MIRRORS` di `popular()`/`getHomePage()`, mirror kanonik di depan alias redirect, dan `_resolveEmbeds()` untuk iframe statis. |
| `drakor` | `1.0.7` | Perbaikan pemisah `/` pada URL relatif, komentar `?ep=N`, tambah `.catch()` pada fallback `extractVideo()`. |
| `kebioskop` | `1.0.4` | Atribut iframe lazy, dekode entitas HTML, dan `_resolveEmbeds()` dengan fallback aman (`putarin.biz` tetap butuh token anti-bot). |
| `donghuazone` | `1.0.8` | Parsing `changeServer()` (live `geo.dailymotion.com`), header `Referer`/`Accept-Language`, dan `_resolveEmbeds()` ke HLS. |
| `kotakanime` | `1.0.3` | Perbaikan pemisah `/` pada URL relatif; tambah `.catch()` pada fallback `extractVideo()`. |
| `animeindo` | `1.0.8` | Perbaikan `_sameHost()`, `data-video`, `/search.php?q=` strict `otable`, filter `Prev`/`Next`/`Semua Episode`, guard `.catch()`, dan resolusi embed (`xtwap` HLS + `mp4upload` MP4). |
| `animechina` | `1.0.3` | Perbaikan `/cari/?q=`, dekode entitas HTML pada URL video, tambah `.catch()` pada fallback `extractVideo()`. |
| `rebahinlk21` | `1.0.2` | Atribut iframe lazy, dekode entitas HTML, dan `_resolveEmbeds()` (`morencius.com` → HLS `master.m3u8`). |
