# Audit Ukuran & Isi `docs/`

Dokumen ini adalah **usulan saja** (tidak ada berkas di `docs/probe/` yang dihapus atau dipindahkan). Keputusan akhir menunggu persetujuan owner repository.

## Ringkasan Ukuran

Total saat audit: **169 berkas**, **21.126.287 byte (±20,15 MB)**.

| Kelompok | Jumlah Berkas | Ukuran (Byte) | Ukuran (MB) | Persentase |
|---|---:|---:|---:|---:|
| `docs/probe/raw/*.{html,json}` | 119 | 20.944.352 | 19,97 MB | 99,1% |
| `docs/probe/raw/*.txt` | 27 | 111.105 | 0,11 MB | 0,5% |
| `docs/probe/smoke-*.txt` | 10 | 45.534 | 0,04 MB | 0,2% |
| `docs/probe/*.py` | 8 | 15.484 | 0,01 MB | 0,1% |
| `docs/probe/*.sh` | 4 | 5.080 | 0,00 MB | <0,1% |
| `docs/PROBE.md` | 1 | 4.732 | 0,00 MB | <0,1% |
| **Total** | **169** | **21.126.287** | **20,15 MB** | **100%** |

## Status Fixture Uji Offline (Sudah Dipisah)

`js_harness/fixtures.test.mjs` **tidak lagi membaca `docs/probe/raw/`**. Seluruh uji offline kini memakai **24 fixture minimal nyata (442.613 byte / ±432,2 KB)** di `js_harness/fixtures/` (turun ±89% dibanding 20 dump penuh sebelumnya sebesar 3.932.141 byte / ±3,75 MB), mencakup:
- 10 provider HTML (snippet kartu/detail/episode terpotong dari `docs/probe/raw/`)
- `archive_search.json`, `radio_browser_search.json`, `rebahinlk21_search.json` (respons nyata ringkas)
- `idmuvi_ajax_p1.html` (respons AJAX nyata `muvipro_player_content`)

Akibatnya, **seluruh 168 berkas di `docs/probe/` (146 berkas di `docs/probe/raw/` + 10 `smoke-*.txt` + 8 `*.py` + 4 `*.sh`) tidak dipakai oleh runtime maupun CI**, dan tetap dipertahankan sementara hingga owner memberi persetujuan arsip/penghapusan.

## Usulan Penanganan

| Kategori | Cakupan | Estimasi | Usulan & Alasan |
|---|---|---|---|
| **(a) Simpan di repo** | `docs/PROBE.md`, `docs/audit/`, `docs/LICENSE-NOTES.md`, `docs/AUDIT-DOCS.md`, dan `js_harness/fixtures/` (24 berkas) | ±432 KB (fixture) + dokumen markdown | Dibutuhkan sebagai dokumentasi keputusan probe dan input uji regresi offline CI (`fixtures.test.mjs`). |
| **(b) Pindah ke repo/branch `probe-archive`** | Seluruh `docs/probe/raw/*` (119 `.html`/`.json` + 27 `.txt`, ±20,08 MB) dan `docs/probe/smoke-*.txt` (10 berkas, ±0,04 MB) | ±20,12 MB | Bukti historis masih berguna saat menyelidiki perubahan DOM/selector situs target, tetapi sudah tidak dibutuhkan oleh CI dan tidak perlu membebani `git clone`. |
| **(c) Hapus (setelah persetujuan owner)** | Skrip sekali pakai `docs/probe/patch*.py` (8 berkas, 15.484 B) dan `docs/probe/*.sh` (4 berkas, 5.080 B) — serta dump mentah yang sudah dibackup ke arsip | ±20 KB skrip (+ bagian dump mentah setelah backup) | Skrip patch historis dan dump mentah halaman penuh tidak dipakai oleh runtime aplikasi maupun CI. |

## Risiko Salinan HTML Pihak Ketiga

Berkas `docs/probe/raw/*.html` menyimpan salinan mentah halaman penuh situs pihak ketiga (termasuk markup, teks halaman, tautan iklan/tracker, dan aset/token sementara seperti `_wpnonce`). Hal ini menimbulkan:
1. **Ukuran clone & riwayat git membengkak** (±99% ukuran `docs/` berasal dari dump HTML/JSON mentah).
2. **Risiko hak cipta/ketentuan layanan & konten iklan pihak ketiga** (beberapa halaman memuat banner iklan atau tautan eksternal yang tidak relevan dengan proyek).
3. **Mitigasi yang sudah selesai:** `fixtures.test.mjs` sudah beralih ke cuplikan HTML/JSON minimal di `js_harness/fixtures/` (±432 KB). Langkah tersisa hanya persetujuan owner untuk memindahkan/menghapus `docs/probe/` dari branch `main`.
4. **Catatan riwayat git:** Menghapus berkas di commit baru tidak mengecilkan ukuran objek historis `.git`; bila ingin mengecilkan clone historis, owner dapat memilih repositori arsip terpisah atau penulisan ulang riwayat terencana.
