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

## Fixture yang Dipakai `js_harness/fixtures.test.mjs`

Total **20 berkas**, **3.932.141 byte (±3,75 MB)** dari `docs/probe/raw/`:

| Provider | Berkas | Ukuran (Byte) |
|---|---|---:|
| `animestream` | `anichin_co.html` | 147.698 |
| `animestream` | `sh_series_as.html` | 200.265 |
| `toroflix` | `anichin_co_uk.html` | 412.387 |
| `toroflix` | `d_anichin_co_uk.html` | 246.106 |
| `tailwind` | `f_help_q.html` | 45.175 |
| `tailwind` | `d_help_ri.html` | 109.859 |
| `muvipro` | `klikxxi_cc.html` | 354.840 |
| `muvipro` | `pl_lk21.html` | 94.143 |
| `drakor` | `s_drakorid_cari.html` | 85.638 |
| `drakor` | `dr_ep.html` | 172.921 |
| `kebioskop` | `kj_biosk2.html` | 30.444 |
| `kebioskop` | `kb_det.html` | 56.441 |
| `donghuazone` | `dz_cari.html` | 854.723 |
| `donghuazone` | `pl_dz.html` | 822.452 |
| `kotakanime` | `ot_list.html` | 43.792 |
| `kotakanime` | `d_otakudesu_monster.html` | 42.355 |
| `animeindo` | `lol_s2.html` | 22.624 |
| `animeindo` | `lol_ep.html` | 19.166 |
| `animechina` | `ac_list.html` | 143.320 |
| `animechina` | `ac_cari.html` | 27.792 |

Fixture tambahan yang relevan untuk arsip/uji lanjutan: `mv_rest.json` (2.222 B), `dr_det2.html` (173.927 B), `d_co_ep.html` (231.987 B), `toroflix3.html` (356.977 B).

## Usulan Penanganan

| Kategori | Cakupan | Estimasi | Usulan & Alasan |
|---|---|---|---|
| **(a) Simpan di repo** | `docs/PROBE.md`, `docs/audit/`, `docs/LICENSE-NOTES.md`, `docs/AUDIT-DOCS.md`, serta 20 fixture di atas (idealnya dirampingkan menjadi snippet HTML minimal sintetis/terpotong) | ~3,75 MB (bisa <200 KB jika dipangkas) | Dibutuhkan sebagai dokumentasi keputusan probe dan input uji regresi offline CI (`fixtures.test.mjs`). |
| **(b) Pindah ke repo/branch `probe-archive`** | `docs/probe/raw/*.{html,json}` non-fixture (99 berkas, ±16,22 MB), `docs/probe/raw/*.txt` (27 berkas, 0,11 MB), `docs/probe/smoke-*.txt` (10 berkas, 0,04 MB), dan fixture bukti tambahan (`mv_rest.json`, `dr_det2.html`, `d_co_ep.html`, `toroflix3.html`) | ~16,37 MB | Bukti historis masih berguna saat menyelidiki perubahan DOM/selector situs target, tetapi tidak perlu membebani setiap `git clone` repo ekstensi. |
| **(c) Hapus (setelah persetujuan owner)** | Skrip sekali pakai `docs/probe/patch*.py` (8 berkas, 15.484 B) dan `docs/probe/*.sh` (4 berkas, 5.080 B) — serta salinan HTML mentah yang sudah diarsipkan ke luar repo utama | ~20 KB skrip (+ bagian dump mentah setelah backup) | Skrip patch historis dan dump mentah halaman penuh tidak dipakai oleh runtime aplikasi maupun CI. |

## Risiko Salinan HTML Pihak Ketiga

Berkas `docs/probe/raw/*.html` menyimpan salinan mentah halaman penuh situs pihak ketiga (termasuk markup, teks halaman, tautan iklan/tracker, dan aset/token sementara seperti `_wpnonce`). Hal ini menimbulkan:
1. **Ukuran clone & riwayat git membengkak** (±99% ukuran `docs/` berasal dari dump HTML/JSON mentah).
2. **Risiko hak cipta/ketentuan layanan & konten iklan pihak ketiga** (beberapa halaman memuat banner iklan atau tautan eksternal yang tidak relevan dengan proyek).
3. **Saran mitigasi:** Setelah disetujui owner, ganti 20 fixture pengujian dengan cuplikan HTML minimal yang hanya menyimpan struktur kartu/detail/episode yang dibutuhkan selector (atau HTML sintetis serupa) dan keluarkan dump penuh dari branch `main`.
4. **Catatan riwayat git:** Menghapus berkas di commit baru tidak mengecilkan ukuran objek historis `.git`; bila ingin mengecilkan clone historis, owner dapat memilih repositori arsip terpisah atau penulisan ulang riwayat terencana.
