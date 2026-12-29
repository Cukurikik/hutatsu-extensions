# Hutatsu Extensions — Bukti Probe

Probe dari VM pusat, sebelum provider ditulis (lihat `docs/probe/raw/`,
skrip `docs/probe/scan-dom.sh`, `scan-embed.sh`, `scan-det3.sh`, `scan-det4.sh`).

## Provider yang sudah PASS (bukti smoke live)

| Provider | Sumber | Search | Episodes | Sources |
| --- | --- | --- | --- | --- |
| animestream | 11 mirror (anichin.co dst.) | `?s=` | 173 | ok.ru/videoembed |
| toroflix | anichin.co.uk + v1.anichin.space | `?s=` | 43 | `?trembed=` |
| tailwind | anichin.help | `/search?q=` | 173 | 12 (dailymotion, ok.ru, odysee…) |
| muvipro | 8 mirror (lk21, klikxxi, idlix, animeplay) | `?s=` | 8 | see below |
| kebioskop | bioskopkeren.top | `?s=` | 1 | `data-embed` putarin.biz |
| donghuazone | donghuazone.com (Blogger) | `/search?q=` | 1 | `data-embed` |
| drakor | drakorid.to | `/cari.html?q=` | 22 | youtube.com/embed |

## Catatan per family

- **animestream** — `anichin.my` balas 403 (rate-limit) saat probe, jadi mirror dipakai
  bergiliran. Halaman movie tidak punya daftar episode → satu episode implisit.
- **toroflix** — `/anime/page/2/` balas 404, paging memakai `?paged=`. Item "Mao" pada
  `?s=one piece` adalah hasil asli situs.
- **tailwind** — kartu `a.card-netflix` + `h3`; episode `-episode-N` dengan `data-n`.
- **muvipro** — player idmuvi: `div#muvipro_player_content_id[data-id=64408]` berisi
  `#p1`/`#p2` berkelas `tab-content-ajax` **kosong**; REST `wp-json/wp/v2/episode/64408`
  (200) hanya memuat tautan, tanpa URL embed; host `sarang-film21.net` tidak terjangkau
  (`000 ERR`). Embed diisi AJAX → sumber video masih butuh extractor host idmuvi.
- **donghuazone** — `data-embed="ID_YOUTUBE"` adalah **placeholder**; id YouTube asli
  disuntik `embed.js` (`.ignielYTlazy`). Tidak ada iframe statis di HTML.
- **drakor** — episode berupa `<button data-episode="N" data-ep-label="Episode N">`
  (tanpa href); `?ep=2` terbukti 200 dengan iframe sama, jadi URL memakai `?ep=N`.
  Cover asli `assets.d-cdn.me`; `api.drakor.la` (iklan) dibuang.
- **animeindo.cloud** — `403 "Just a moment…"` (Cloudflare) → provider belum dibuat,
  bukan stub. Perlu strategi probe lain (endpoint API/mirror).

## Aturan yang dipakai

- Probe dulu, buktikan data nyata, baru tulis provider.
- Satu family satu provider, banyak mirror; `version` di `getInfo()` = `index.json`.
- Sumber yang gagal probe dicatat apa adanya, jangan diisi stub palsu.

## Gelombang 2: provider film + drama

| Provider | Sumber | Bukti selector | Sumber video |
| --- | --- | --- | --- |
| kebioskop 1.0.1 | bioskopkeren.top | article.bk-kartu + a.bk-kartu-tautan title | data-embed putarin.biz (terbukti 1) |
| muvipro 1.0.2 | 8 mirror (lk21, klikxxi, idlix, animeplay) | article.item-infinite + schema.org/Movie | player idmuvi AJAX (data-id) |
| drakor 1.0.5 | drakorid.to | article.movie-list-card + /cari.html?q= | iframe youtube (terbukti 1) |
| donghuazone 1.0.5 | donghuazone.com (Blogger) | article.post-outer-container + a.gbox itemprop=url | data-embed (placeholder ID_YOUTUBE ditangani) |

### Yang kutandai apa adanya

- **muvipro**: player idmuvi diisi AJAX. Bukti: div#muvipro_player_content_id[data-id]
  berisi #p1/#p2 kelas tab-content-ajax kosong; REST wp-json/wp/v2/episode/64408 (200)
  tidak memuat URL embed; host sarang-film21.net 000 ERR. Extractor idmuvi.js didaftarkan.
- **donghuazone**: data-embed="ID_YOUTUBE" adalah placeholder; id asli disuntik embed.js
  (.ignielYTlazy), tidak ada iframe statis di HTML.
- **animeindo.cloud**: 403 Cloudflare, provider belum dibuat (bukan stub).

## Gelombang 3: probe 4 URL tambahan

| URL | Status | Temuan | Keputusan |
| --- | --- | --- | --- |
| `https://indoxxidlix.global/` | 200 (336 KB) | Family `muvipro` (`idmuvi-core`, `schema.org/Movie`). Search `?s=avatar` → 200. | Sudah ada di `MIRRORS` `providers/muvipro.js`. |
| `https://filmlayarkaca21.xyz/` | 200 (176 KB) | Family `muvipro` (`idmuvi-core`, `schema.org/Movie`). Search `?s=avatar` → 200; halaman detail memuat `<IFRAME SRC="https://minochinos.com/embed/lmr003rl0cl4">` statis. | Ditambahkan ke `MIRRORS` `providers/muvipro.js` (v1.0.3). |
| `https://rebahinlk21.lol/` | 200 (49 KB) | Landing page portal di `/`, WordPress REST API `/wp-json/wp/v2/posts?search=...&_embed=1` → 200 JSON; detail memuat `<iframe src="https://bysezoxexe.com/e/...">`. | **Dibuat provider [rebahinlk21.js](providers/rebahinlk21.js) v1.0.0** (PASS: search `avatar` 5 item, detail 1 ep, 1 embed source). |
| `https://www.cubmu.com/` | 200 (58 KB) | Next.js SPA (`__NEXT_DATA__`, `pageProps` kosong). Endpoint `api.cubmu.com/gw1-cdnmgrv1-.../cdn-manager/resolve?include_geo=1` → **HTTP 403**. | Layanan resmi berlangganan/DRM; tidak dibuat provider (bukan stub). |

## Gelombang 4: probe host embed (hasil `idmuvi`, `muvipro`, `rebahinlk21`, 2026-12-29)

Seluruh host berikut diuji lewat HTTP biasa (tanpa browser/WebView/WebCrypto/Service Worker) untuk menilai apakah layak dibuat extractor ES5 HLS/MP4 langsung di QuickJS:

| Host Embed | URL Uji | Status & Redirect | Temuan Nyata | Keputusan |
|---|---|---|---|---|
| `playerekusu.stream` | `/v/2VcG0paaJtBU/` | 200 → `/` | `<title>Player Tidak Tersedia</title>` (1.696 B) | Tidak dibuat extractor (link mati/dihapus). |
| `vidhidevip.com` | `/embed/etjg3c9u7zt5` | **404** | `nginx/1.28.3` 404 Not Found (555 B) | Tidak dibuat extractor (berkas tidak ada). |
| `voe.sx` | `/e/micxccal9vkj` | **403** | DDoS-Guard JS challenge (`/.well-known/ddos-guard/js-challenge/`) | Tidak dibuat extractor (butuh solver browser). |
| `player.abyssplayer.com` | `/EiSmR30kv` | 200 (5.815 B) | Payload `datas` biner terenkripsi base64 + `iamcdn.net/player-v5/abyssplayer*.js` + service worker `/sw.import.v5.js` | Tidak dibuat extractor (terenkripsi & butuh SW). |
| `morencius.com` | `/embed/zdrl7c820vq1` | 200 → `filesunny-play.com/pu7q` | SPA Vite (`/assets/index-CV-3d-U5.js`, 250 KB); memuat API `/api/stream` dengan flag kripto/challenge | Tidak dibuat extractor (SPA + kripto/challenge). |
| `hgcloud.to` | `/e/6b8jbk7z2b9v` | 200 (819 B) | Loader JS `/main.js?v=1.1.9` terobfuskasi (`_0x53868c`) | Tidak dibuat extractor (loader terobfuskasi). |
| `minochinos.com` | `/embed/lmr003rl0cl4` | 200 → `callistanise.com/embed/lmr003rl0cl4` | `File is no longer available as it expired or has been deleted.` (419 B) | Tidak dibuat extractor (berkas kedaluwarsa). |
| `bysezoxexe.com` | `/e/m3wnqr9ed8fk/...` | 200 (3.946 B) | SPA Vite (`/assets/index-BSUdlIBR.js`, 307 KB + legacy 777 KB) dengan flag kripto/challenge | Tidak dibuat extractor (SPA + kripto/challenge). |

**Kesimpulan teknis:** Tidak ada satu pun dari 8 host embed film di atas yang menyediakan URL `.m3u8`/`.mp4` statis yang bisa diambil murni lewat HTTP di QuickJS tanpa solver browser/WebCrypto/Service Worker. Sesuai aturan repo, **tidak dibuat stub extractor baru** dan `extractors.json` tetap hanya memuat `idmuvi@1.1.0` (yang terbukti mengembalikan URL iframe embed).

## Gelombang 5: probe host embed anime terbuka (2026-12-29)

| Host Embed | Status | Temuan Nyata | Keputusan |
|---|---|---|---|
| `ok.ru` (`m.ok.ru`, `odnoklassniki.ru`) | 200 | `data-options` JSON → `flashvars.metadata.hlsManifestUrl` + `videos[]` (`full`–`mobile`) | Dibuat `extractors/okru.js` v1.0.0 |
| `dailymotion.com` (`geo.dailymotion.com`, `dai.ly`) | 200 JSON | `/player/metadata/video/<id>` (`protected_delivery: false`) → `qualities.auto[].url` (`.m3u8`) | Dibuat `extractors/dailymotion.js` v1.0.0 |
| `odysee.com` | 200 | Direct `https://player.odycdn.com/api/v3/streams/free/.../*.mp4` | Dibuat `extractors/odysee.js` v1.0.0 |
| `mp4upload.com` | 200 | `<video src="https://a2.mp4upload.com:183/d/.../video.mp4">` | Dibuat `extractors/mp4upload.js` v1.0.0 |
| `play.xtwap.top` | 200 | Direct `https://hls.xtwap.top/video/data/.../index.m3u8` | Dibuat `extractors/xtwap.js` v1.0.0 |
| `anichin.co.uk/?trembed=...` | 200 | Wrapper `<iframe src="https://ok.ru/videoembed/...">` | Di-unwrap otomatis di `providers/toroflix.js` v1.0.5 |
| `putarin.biz` | 200 | Token anti-bot `/api/pk?n=` + `/assets/px.js?v=34` | Tidak dibuat extractor (butuh token JS anti-bot) |

## Gelombang 6: verifikasi ulang film, donghua, dan mirror (2026-12-29)

| Target | Status | Temuan Nyata | Keputusan |
|---|---|---|---|
| `morencius.com/embed/*` (dipakai `rebahinlk21.lol`) | 200 HTML | **Bukan lagi SPA Vite** — kini memuat script VidHide ter-pack `eval(function(p,a,c,k,e,d){...})`. Setelah di-unpack murni ES5 (tanpa `eval()`), menghasilkan `var links={"hls2":"https://.../master.m3u8?..."}` (`HTTP 200 #EXTM3U` terverifikasi pada `tmd99sai1nyq` & `4i6rxjzjn6k3`). | **Dibuat `extractors/morencius.js` v1.0.0** & didaftarkan di `extractors.json`; `rebahinlk21.js` v1.0.2 kini memanggil `extractVideo()`. |
| `donghuazone.com` episode live (5/5) | 200 HTML | Memakai tombol `<button class="serverBtn" onclick="changeServer(this,'https://geo.dailymotion.com/player/xbj0x.html?video=...')">` tanpa `<iframe>` statis. Metadata Dailymotion `k5TnTXYakI1znTOaRgC` mengembalikan `protected_delivery: false` dan HLS `.m3u8`. | **`donghuazone.js` v1.0.8** mem-parse `changeServer()` + meresolve embed via `extractVideo()`. |
| `idmuvi` (`muvipro.js` + `idmuvi.js`) | 200 HTML | Mirror `lk21layarkacafilm.net`, `klikxxi.stream`, `indoxxidlix.tech` redirect ke host kanonik `.live`, `.media`, `.global`. `popular()`/`getHomePage()` sebelumnya tidak failover antar mirror. | **`idmuvi.js` v1.2.0** meresolve embed non-idmuvi secara rekursif via `extractVideo()` (dengan guard anti-rekursi & fallback aman); **`muvipro.js` v1.0.7** menambah failover mirror penuh + `_resolveEmbeds()`. |
| `animestream.js` mirrors (11 mirror) | 10× 200, 1× 403 | `anichin.my` masih HTTP 403 Cloudflare (`Just a moment...`); 10 mirror lain HTTP 200. | **`animestream.js` v1.3.5** memindahkan `anichin.my` ke akhir `MIRRORS` & menambah failover mirror penuh pada `popular()`/`getHomePage()`. |
| `animeindo.cloud` vs `anime-indo.lol` | 403 / 200 | `animeindo.cloud` masih Cloudflare 403; `anime-indo.lol` (dipakai `animeindo.js`) HTTP 200 normal. | Tetap gunakan `anime-indo.lol`. |
| `dl.berkasdrive.com` (dari `animeplay.org`) | 200 (404 page) | Halaman error `404 Not Found` (`mitedrive.com` tidak terjangkau). | Tidak dibuat extractor. |
| `ewa.playerp2p.live` (dari `idlix.casa`) | 200 / API 404 | Endpoint `/api/public/resolve?file1=...&host=...` mengembalikan `404 {"ok":false,"error":"not found"}` pada sampel live. | Tidak dibuat extractor (sampel tidak valid). |
| `voe.sx` / `hgcloud.to` / `putarin.biz` / `player.abyssplayer.com` | 403 / 200 JS | Tetap terblokir DDoS-Guard (`voe.sx`), loader terobfuskasi (`hgcloud.to`), token anti-bot `/api/pk` + `px.js` (`putarin.biz`), dan payload biner terenkripsi (`abyssplayer`). | Tidak dibuat extractor (tetap butuh solver browser/WebView). |
