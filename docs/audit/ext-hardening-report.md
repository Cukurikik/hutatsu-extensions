# Laporan Hardening `hutatsu-extensions` (Diperbarui)

## 1. Ringkasan (5 Baris)

1. Hardening tahap awal (E1–E6) dan tindak lanjut prioritas (fixture minimal `js_harness/fixtures/`, implementasi AJAX `extractors/idmuvi.js` v1.1.0 + `extractors.json`, penyelarasan penolakan `extractVideo`, serta `.catch()` pada 10 provider HTML) telah selesai.
2. Fixture offline dirampingkan dari ±3,75 MB dump mentah menjadi **24 berkas / 432,2 KB** (`js_harness/fixtures/`, turun ~89%) dan kini mencakup **13/14 provider + extractor `idmuvi`** (hanya `jikan` yang di-`skip` karena timeout dari cloud VM).
3. Tidak ada berkas di `docs/probe/` yang dihapus (tetap 168 berkas total / 146 berkas di `docs/probe/raw/`) menunggu persetujuan eksplisit owner untuk arsip/penghapusan.
4. `extractors/idmuvi.js` v1.1.0 terverifikasi live (`lk21layarkaca21film.live` → 2 embed; `klikxxi.media` → 4 embed) dan terdaftar di `extractors.json` (bare JSON array).
5. Sandbox tidak memiliki `.git`, sehingga branch `chore/ext-hardening`, commit per topik, PR, dan eksekusi GitHub Actions `workflow_dispatch` berstatus **TIDAK TERVERIFIKASI**.

## 2. Daftar Temuan & Perbaikan

| ID | Prioritas | Path:Baris | Bukti | Perbaikan | Commit |
|---|---|---|---|---|---|
| E1 | Tinggi | `js_harness/fixtures.test.mjs`, `js_harness/fixtures/`, `js_harness/host.mjs`, `.github/workflows/ci.yml:48-49` | Awalnya hanya 2 tes bentuk. | Menambahkan mock `fetch` sesuai kontrak APP, 24 fixture minimal nyata (432,2 KB), tes `archive`/`radio-browser`/`rebahinlk21`/`idmuvi` + 10 provider HTML, serta langkah di `ci.yml`. | TIDAK TERVERIFIKASI (non-git) |
| E2 | Sedang | `docs/AUDIT-DOCS.md` (`docs/probe/raw/` tetap 146 berkas) | Total `docs/` sebelumnya 169 berkas / ±20,15 MB. | Menyusun audit & usulan; fixture uji sudah dipindah ke versi terpotong di `js_harness/fixtures/` tanpa menghapus `docs/probe/*`. | TIDAK TERVERIFIKASI (non-git) |
| E3 | Sedang | `extractors/idmuvi.js`, `extractors.json`, `scripts/check-manifest.mjs:71-126` | Bundle JS LiteSpeed di `lk21layarkaca21film.live` membuktikan `POST /wp-admin/admin-ajax.php` `action=muvipro_player_content&tab=<pN>&post_id=<data-id>`. | Mengimplementasikan `idmuvi.js` v1.1.0 (ES5), mendaftarkannya di `extractors.json`, dan memverifikasi live di `lk21layarkaca21film.live` (2 embed) & `klikxxi.media` (4 embed). | TIDAK TERVERIFIKASI (non-git) |
| D1 | Tinggi | `js_harness/host.mjs:72-82`, 10 `providers/*.js` | Di APP, `extractVideo()` menolak `'No extractor for host: <host>'` sehingga fallback tanpa `.catch()` bisa menggagalkan hasil HTML valid. | Menyelaraskan `host.mjs` agar menolak pesan error yang sama dan menambahkan `.catch(function () { return []; })` + bump patch version di 10 provider HTML & `index.json`. | TIDAK TERVERIFIKASI (non-git) |
| E4 | Sedang | `.github/workflows/health.yml` | Belum ada monitoring berkala. | Menambahkan workflow mingguan non-blocking + summary + artifact; klasifikasi `429` → `SITUS MATI` & `clearTimeout`. Live check: `donghuazone` HTTP 429 redirect ke `google.com/sorry/index`; `jikan` timeout. | TIDAK TERVERIFIKASI (non-git) |
| E5 | Rendah | `.gitignore`, `CHANGELOG.md`, `CONTRIBUTING.md`, `README.md` | Dokumen kontribusi/perubahan belum lengkap. | Membuat seluruh berkas dan menyinkronkan versi + kontrak `fetch`/`extractVideo`/`extractors.json`. | TIDAK TERVERIFIKASI (non-git) |
| E6 | Rendah | `docs/LICENSE-NOTES.md` | EXT GPL-3.0 vs catatan APP Apache-2.0/MPL-2.0/`NOTICE.md`. | Dokumentasi faktual & pertanyaan terbuka untuk owner/ahli hukum. | TIDAK TERVERIFIKASI (non-git) |

## 3. Bukti Verifikasi Terbaru

```text
SYNTAX_OK: 17 files
ES6_CODE_HITS: 0
FIXTURES_TOTAL: 24 files, 442613 B (432.2 KB)
DOCS_PROBE_RAW_COUNT: 146 raw files (tidak ada penghapusan)
INDEX_ARRAY: true (14 providers) | EXTRACTORS_ARRAY: true (1 extractor)
Manifest check OK: 14 providers verified, 1 extractors verified.
node --test js_harness/contract.test.mjs js_harness/fixtures.test.mjs:
  tests 19 | pass 18 | fail 0 | skipped 1 (jikan: timeout VM) | duration_ms 419.67
```

Verifikasi live `idmuvi` (2026-12-29):

```text
IDMUVI_LIVE_LK21: 2 ['https://playerekusu.stream/v/2VcG0paaJtBU/', 'https://vidhidevip.com/embed/etjg3c9u7zt5']
IDMUVI_LIVE_KLIKXXI: 4 ['https://player.abyssplayer.com/EiSmR30kv', 'https://voe.sx/e/micxccal9vkj', 'https://morencius.com/embed/zdrl7c820vq1', 'https://hgcloud.to/e/6b8jbk7z2b9v']
MUVIPRO_WITH_IDMUVI: 2 ['https://playerekusu.stream/v/2VcG0paaJtBU/', 'https://vidhidevip.com/embed/etjg3c9u7zt5']
```

Status situs bermasalah saat probe live:
- `donghuazone`: HTTP `429` redirect ke `https://www.google.com/sorry/index?...` (proteksi bot / rate-limit IP cloud VM, bukan bug kontrak provider).
- `jikan`: timeout 8s (`api.jikan.moe` tidak terjangkau dari VM pusat).

Status probe 8 host embed film (Gelombang 4 di `docs/PROBE.md`):
- Seluruh 6 host hasil `idmuvi` (`playerekusu.stream`, `vidhidevip.com`, `voe.sx`, `player.abyssplayer.com`, `morencius.com` → `filesunny-play.com`, `hgcloud.to`) serta `minochinos.com` (`callistanise.com`) dan `bysezoxexe.com` tidak menghasilkan stream HLS/MP4 langsung di QuickJS (link mati/404, DDoS-Guard 403, enkripsi/SW, SPA kripto/challenge, atau loader terobfuskasi). `idmuvi@1.1.0` dipertahankan mengembalikan URL iframe embed untuk resolver WebView aplikasi.

Hasil gelombang 5 (extractor anime terbuka + kualitas sumber + monitoring per mirror):
- Ditambahkan 5 extractor baru ke `extractors.json` (total 6 extractor): `okru@1.0.0`, `dailymotion@1.0.0`, `odysee@1.0.0`, `mp4upload@1.0.0`, `xtwap@1.0.0`. `putarin.biz` dilewati jujur (memakai `/api/pk?n=` + `px.js`).
- `tailwind@1.0.6`, `toroflix@1.0.5` (unwrap `?trembed=`), `animestream@1.3.4`, dan `animeindo@1.0.8` kini meresolve embed terbuka via `extractVideo()` dengan fallback aman dan label `quality` terisi (`auto` / `144p`–`1080p`).
- Uji integrasi live end-to-end: `tailwind` → 18 sumber (HLS Dailymotion/OK.ru + MP4 Odysee/OK.ru 1080p–240p), `toroflix` → 7 sumber (HLS + MP4 1080p–144p dari OK.ru), `animeindo` → 2 sumber (HLS `xtwap` + MP4 `mp4upload`).
- `.github/workflows/health.yml` diperluas dengan tabel status per mirror untuk provider multi-mirror (`animestream`, `toroflix`, `muvipro`).
- Verifikasi terbaru: `SYNTAX_OK: 22 files`, `ES6_CODE_HITS: 0`, `Manifest check OK: 14 providers verified, 6 extractors verified.`, `node --test js_harness/contract.test.mjs js_harness/fixtures.test.mjs` → **24 tests | 23 pass | 0 fail | 1 skip (`jikan`)**.

## 4. Keputusan & Aksi Tersisa untuk Owner

1. **Git Branch, PR & GitHub Actions (non-git sandbox):** Buat branch `chore/ext-hardening`, commit perubahan per topik, buka PR ke `main`, lalu jalankan manual `workflow_dispatch` pada `Provider Health Check`.
2. **Persetujuan Penghapusan/Arsip `docs/probe/`:** Karena fixture uji sudah dipindah ke `js_harness/fixtures/` (432,2 KB), konfirmasi secara eksplisit jika dump mentah di `docs/probe/` ingin dipindahkan ke `probe-archive` atau dihapus.
3. **Tinjauan Hukum Lisensi (`docs/LICENSE-NOTES.md`):** Tentukan bersama penasihat hukum apakah distribusi terpisah GPL-3.0 vs aplikasi Apache-2.0/MPL-2.0 sudah sesuai harapan.
