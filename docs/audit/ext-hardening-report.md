# Laporan Hardening `hutatsu-extensions`

## 1. Ringkasan (5 Baris)

1. Hardening difokuskan pada pengujian perilaku offline (E1), audit ukuran `docs/` (E2), validasi opsional `extractors.json` & status `idmuvi` (E3), workflow health check mingguan (E4), dokumentasi repo (E5), dan catatan lisensi faktual (E6).
2. `js_harness/host.mjs` diselaraskan dengan kontrak `fetch` aplikasi (`body` string, `text()`/`json()` Promise dengan error `'Invalid JSON: ...'`), dan 17/17 test (`contract` + `fixtures`) berakhir 0 fail (13 pass, 4 skip jujur).
3. Tidak ada berkas di `docs/probe/` yang dihapus (tetap 168 berkas); seluruh 17 file `providers/*.js` & `extractors/*.js` lolos `node --check` tanpa sintaks ES6 terlarang, dan `index.json` tetap bare JSON array (14 provider).
4. `extractors.json` sengaja belum dibuat karena bukti `docs/probe/` tidak memuat nama `action=` AJAX, payload, maupun respons body `admin-ajax.php` untuk `idmuvi`.
5. Lingkungan sandbox tidak memiliki `.git`, sehingga branch `chore/ext-hardening`, commit per isu, PR, dan eksekusi GitHub Actions `workflow_dispatch` berstatus **TIDAK TERVERIFIKASI**.

## 2. Daftar Temuan & Perbaikan

| ID | Prioritas | Path:Baris | Bukti | Perbaikan | Commit |
|---|---|---|---|---|---|
| E1 | Tinggi | `js_harness/fixtures.test.mjs:1-187`, `js_harness/host.mjs:17-66`, `.github/workflows/ci.yml:48-49` | Sebelumnya hanya ada 2 tes bentuk (`contract.test.mjs`); belum ada pengujian perilaku terhadap HTML contoh maupun mock `fetch` sesuai kontrak APP. | Menambahkan `makeResponse()` + `createMockFetch()` di `host.mjs`, membuat `fixtures.test.mjs` (10 provider aktif, 4 skip jujur), dan memasukkannya ke `ci.yml`. | TIDAK TERVERIFIKASI (non-git) |
| E2 | Sedang | `docs/AUDIT-DOCS.md` (`docs/probe/raw/` 119 berkas, 20.944.352 B) | Total `docs/` 169 berkas / 21.126.287 B (±20,15 MB); 99,1% berupa dump HTML/JSON mentah pihak ketiga. | Menyusun laporan ukuran & usulan keep / `probe-archive` / hapus tanpa menghapus berkas apa pun di `docs/probe/`. | TIDAK TERVERIFIKASI (non-git) |
| E3 | Sedang | `scripts/check-manifest.mjs:71-126`, `extractors/idmuvi.js:18-24`, `docs/probe/raw/pl_lk21.html:41`, `docs/probe/raw/probe-embed-3.txt:3` | `idmuvi.js` masih stub `[]`; `pl_lk21.html:41` hanya memuat `var mvpp={"ajax_url":"..."}` dan div kosong `#p1/#p2.tab-content-ajax`, tanpa nama `action=`/payload/respons AJAX. | Memperluas `check-manifest.mjs` untuk memvalidasi `extractors.json` opsional bila ada; tidak membuat `extractors.json` dan mendokumentasikan keterbatasan `idmuvi` di `README.md`. | TIDAK TERVERIFIKASI (non-git) |
| E4 | Sedang | `.github/workflows/health.yml:1-107` | `ci.yml` belum memiliki pemeriksaan kesehatan berkala terhadap situs target yang sering mati/pindah domain. | Menambahkan `health.yml` (cron mingguan + `workflow_dispatch`, non-blocking, job summary + artifact). Uji lokal menemukan `donghuazone` HTTP 429 sehingga regex `SITUS MATI` diperluas mencakup `429` dan timer dibersihkan lewat `clearTimeout`. | TIDAK TERVERIFIKASI (non-git) |
| E5 | Rendah | `.gitignore`, `CHANGELOG.md`, `CONTRIBUTING.md`, `README.md` | Sebelumnya belum ada `.gitignore`, `CHANGELOG.md`, maupun `CONTRIBUTING.md`; kontrak `res.text()`/`res.body` dan `extractors.json` belum tertulis jelas di `README.md`. | Membuat ketiga berkas baru (tanpa mengarang riwayat git lama) dan memperbarui `README.md`. | TIDAK TERVERIFIKASI (non-git) |
| E6 | Rendah | `docs/LICENSE-NOTES.md`, `LICENSE:1-2` | `LICENSE` EXT adalah GPL-3.0, sedangkan konteks APP menyebut `LICENSE-Apache-2.0.txt`, `LICENSE-MPL-2.0.txt`, `NOTICE.md`. | Menulis catatan fakta & pertanyaan terbuka untuk owner/ahli hukum tanpa membuat kesimpulan hukum. | TIDAK TERVERIFIKASI (non-git) |
| D1 | Catatan | `js_harness/host.mjs:68-73`, `providers/*.js` (10 file memanggil `extractVideo`) | Di APP, `extractVideo()` menolak dengan `'No extractor for host: <host>'` jika host tidak terdaftar; di `host.mjs:71` masih `return Promise.resolve([])`. Selain itu, pemanggilan di provider tidak memakai `.catch()`. | Didokumentasikan saja (tidak mengubah perilaku `host.mjs` atau provider di luar tugas). Perlu ditindaklanjuti bersama keputusan `idmuvi`. | — |

## 3. Daftar Berkas yang Diubah / Dibuat

| Path | Status | Alasan |
|---|---|---|
| `js_harness/host.mjs` | Diubah | Menyelaraskan `fetch` harness (`makeResponse`, `createMockFetch`, opsi `fetchImpl`) dengan kontrak APP. |
| `js_harness/fixtures.test.mjs` | Baru | Uji perilaku offline 10 provider HTML + validasi kontrak mock `fetch` + 4 skip jujur. |
| `scripts/check-manifest.mjs` | Diubah | Validasi opsional `extractors.json` (bare array, field wajib, `id` unik, file ada, `hosts` non-kosong & sinkron, `version` sinkron). |
| `.github/workflows/ci.yml` | Diubah | Menjalankan `node --test js_harness/fixtures.test.mjs` di CI. |
| `.github/workflows/health.yml` | Baru | Workflow health check mingguan non-blocking + job summary + artifact (status `OK` / `GAGAL (kontrak)` / `SITUS MATI`). |
| `docs/AUDIT-DOCS.md` | Baru | Inventaris ukuran `docs/`, daftar 20 fixture, usulan arsip/penghapusan, dan risiko HTML pihak ketiga. |
| `docs/LICENSE-NOTES.md` | Baru | Perbandingan faktual lisensi EXT vs APP & pertanyaan terbuka untuk owner/ahli hukum. |
| `.gitignore` | Baru | Mengabaikan `node_modules/`, `*.log`, `.DS_Store`, `health-report.md`, `.env`, `*.tmp`. |
| `CHANGELOG.md` | Baru | Versi terkini seluruh 14 provider & perubahan terverifikasi tanpa mengarang riwayat lama. |
| `CONTRIBUTING.md` | Baru | Panduan probe-first, aturan ES5 QuickJS, sinkronisasi versi, dan perintah pengujian. |
| `README.md` | Diubah | Menyelaraskan kontrak `fetch`/`extractVideo`, `extractors.json` opsional, status `idmuvi`, perintah uji baru, dan tautan dokumen. |
| `docs/audit/ext-hardening-report.md` | Baru | Laporan akhir hardening ini. |

## 4. Bukti Verifikasi (Ringkas)

### Pemeriksaan Statis & Manifest

```text
SYNTAX_OK: 17 files
ES6_CODE_HITS: 0
INDEX_JSON_IS_ARRAY: true LEN: 14
DOCS_PROBE_FILE_COUNT: 168
Manifest check OK: 14 providers verified (no extractors.json).
```

### Hasil `node --test js_harness/contract.test.mjs js_harness/fixtures.test.mjs`

Ringkasan: `tests 17 | pass 13 | fail 0 | skipped 4 | duration_ms 419.88`

- `contract.test.mjs`: 2 pass (`manifest sinkron dengan getInfo tiap provider`, `template provider/extractor memenuhi kontrak`).
- `fixtures.test.mjs` — uji mock `fetch`: 1 pass (`body` string, `text()` Promise, `json()` reject `/Invalid JSON:/`).

| Provider | Fixture | Status Offline | Keterangan |
|---|---|---|---|
| `archive` | — | SKIP | Tidak ada fixture JSON `archive.org` di `docs/probe/raw/` |
| `radio-browser` | — | SKIP | Tidak ada fixture JSON `radio-browser` di `docs/probe/raw/` |
| `jikan` | — | SKIP | Tidak ada fixture JSON `api.jikan.moe` di `docs/probe/raw/` (timeout saat probe) |
| `rebahinlk21` | — | SKIP | Tidak ada fixture HTML/JSON `rebahinlk21.lol` di `docs/probe/raw/` |
| `animestream` | `anichin_co.html`, `sh_series_as.html` | PASS | `popular`, `search`, `getDetail` (`episodes > 0`) |
| `toroflix` | `anichin_co_uk.html`, `d_anichin_co_uk.html` | PASS | `popular`, `search`, `getDetail` (`episodes > 0`). Catatan: `toroflix1.html` menghasilkan 0 kartu. |
| `tailwind` | `f_help_q.html`, `d_help_ri.html` | PASS | `popular`, `search`, `getDetail` (`episodes > 0`) |
| `muvipro` | `klikxxi_cc.html`, `pl_lk21.html` | PASS | `popular`, `search`, `getDetail` (`episodes > 0`) |
| `drakor` | `s_drakorid_cari.html`, `dr_ep.html` | PASS | `popular`, `search`, `getDetail` (`episodes > 0`) |
| `kebioskop` | `kj_biosk2.html`, `kb_det.html` | PASS | `popular`, `search`, `getDetail` (`episodes > 0`) |
| `donghuazone` | `dz_cari.html`, `pl_dz.html` | PASS | `popular`, `search`, `getDetail` (`episodes > 0`) |
| `kotakanime` | `ot_list.html`, `d_otakudesu_monster.html` | PASS | `popular`, `search`, `getDetail` (`episodes > 0`) |
| `animeindo` | `lol_s2.html`, `lol_ep.html` | PASS | `popular`, `getDetail`, `getVideoSources` (`>= 2`); `search` strict mode diuji dengan `<div class="menu"></div>` -> `[]` |
| `animechina` | `ac_list.html`, `ac_cari.html` | PASS | `popular`, `search` (`allowEmpty: true`) |

### Uji Skrip `health.yml` secara Lokal (Live, timeout 6s per provider)

Eksekusi langsung GitHub Actions `workflow_dispatch`: **TIDAK TERVERIFIKASI** (sandbox tidak memiliki remote git/Actions). Logika script di dalamnya diuji sekali secara lokal:

| Provider | Versi | Status (Pra-fix 429) | Detail |
|---|---|---|---|
| `archive` | `1.0.0` | OK | `search("bananas") -> 2 item` |
| `radio-browser` | `1.0.0` | OK | `search("lofi") -> 24 item` |
| `jikan` | `1.0.0` | SITUS MATI | `timeout 6000ms` |
| `animestream` | `1.3.2` | OK | `search("renegade") -> 3 item` |
| `toroflix` | `1.0.3` | OK | `search("renegade") -> 1 item` |
| `tailwind` | `1.0.4` | OK | `search("renegade") -> 3 item` |
| `muvipro` | `1.0.4` | OK | `search("avatar") -> 3 item` |
| `drakor` | `1.0.6` | OK | `search("renegade") -> 5 item` |
| `kebioskop` | `1.0.2` | OK | `search("renegade") -> 5 item` |
| `donghuazone` | `1.0.6` | GAGAL (kontrak) → kini `SITUS MATI` setelah fix regex `429` | `donghuazone: HTTP 429 https://www.donghuazone.com/search?q=renegade` |
| `kotakanime` | `1.0.2` | OK | `search("renegade") -> 10 item` |
| `animeindo` | `1.0.6` | OK | `search("naruto") -> 20 item` |
| `animechina` | `1.0.2` | OK | `search("xian") -> 13 item` |
| `rebahinlk21` | `1.0.1` | OK | `search("avatar") -> 5 item` |

## 5. Keputusan Owner yang Diperlukan

1. **Arsip `docs/probe/` (E2):** Setujui apakah 119 dump mentah non-fixture / skrip `patch*.py` & `*.sh` dipindahkan ke repo/branch `probe-archive` atau dihapus, dan apakah 20 fixture tes akan dirampingkan menjadi snippet HTML minimal (lihat `docs/AUDIT-DOCS.md`).
2. **Lisensi EXT vs APP (E6):** Tinjau pertanyaan terbuka di `docs/LICENSE-NOTES.md` bersama penasihat hukum bila diperlukan (tetap GPL-3.0 terpisah, pengecualian runtime, atau penyesuaian lain).
3. **Nasib `extractors/idmuvi.js` (E3):** Tentukan apakah akan dilakukan probe AJAX langsung (menangkap nama `action=`, payload, dan respons `admin-ajax.php`) untuk mengimplementasikan `idmuvi` + `extractors.json`, atau menghapus/mengarsipkan stub tersebut.
4. **Git & GitHub Actions:** Karena sandbox ini bukan repositori `.git`, buat branch `chore/ext-hardening`, commit perubahan per topik, buka PR, dan jalankan `workflow_dispatch` pada `Provider Health Check` langsung dari repo GitHub asli.
5. **Penyelarasan `extractVideo` (D1):** Pertimbangkan menyelaraskan `js_harness/host.mjs` agar menolak `'No extractor for host: <host>'` seperti kontrak APP serta menambahkan `.catch()` pada pemanggilan `extractVideo()` di provider.
