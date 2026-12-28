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
