# Changelog

Catatan perubahan repo `hutatsu-extensions`.

> **Catatan:** Sandbox tempat pengerjaan hardening ini tidak memiliki direktori `.git` maupun riwayat commit sebelumnya, sehingga riwayat versi lama sebelum sesi perbaikan & hardening ini **tidak dicatat atau dikarang**. Semua entri di bawah hanya mencerminkan kondisi versi saat ini dan perubahan yang benar-benar dikerjakan/diverifikasi.

## Belum Dirilis (Hardening Repo)

- Menambahkan `js_harness/fixtures.test.mjs` untuk pengujian perilaku offline 10 provider terhadap fixture nyata di `docs/probe/raw/` (4 provider tanpa fixture ditandai `skip` secara jujur).
- Menyelaraskan mock `fetch` di `js_harness/host.mjs` dengan kontrak host aplikasi (`ok`, `status`, `statusText`, `headers`, `url`, `body` string, `text()` Promise, `json()` Promise yang menolak dengan `'Invalid JSON: ...'`).
- Memperluas `scripts/check-manifest.mjs` agar memvalidasi `extractors.json` opsional bila berkas tersebut hadir.
- Menambahkan langkah uji fixture offline di `.github/workflows/ci.yml`.
- Menambahkan `.github/workflows/health.yml` (jadwal mingguan + `workflow_dispatch`, non-blocking) untuk pemantauan kesehatan situs target.
- Menambahkan `.gitignore`, `CONTRIBUTING.md`, `CHANGELOG.md`, `docs/AUDIT-DOCS.md`, `docs/LICENSE-NOTES.md`, dan memperbarui `README.md`.

## Perbaikan Provider (Versi Sinkron dengan `index.json`)

| Provider | Versi | Ringkasan Perubahan Terverifikasi |
|---|---|---|
| `archive` | `1.0.0` | Tidak berubah pada sesi ini. |
| `radio-browser` | `1.0.0` | Tidak berubah pada sesi ini. |
| `jikan` | `1.0.0` | Tidak berubah pada sesi ini. |
| `animestream` | `1.3.2` | Perbaikan pemisah `/` pada resolusi URL relatif (`_abs()`/`absolute()`). |
| `toroflix` | `1.0.3` | Perbaikan pemisah `/` pada resolusi URL relatif; tetap memakai `res.text()`. |
| `tailwind` | `1.0.4` | Perbaikan pemisah `/` pada resolusi URL relatif; tetap memakai `res.text()`. |
| `muvipro` | `1.0.4` | Perbaikan pemisah `/` pada URL relatif dan penghapusan sumber hardcoded `/wp-json/wp/v2/episode/<id>` & `?p=<id>` yang tidak mengembalikan stream. |
| `drakor` | `1.0.6` | Perbaikan pemisah `/` pada URL relatif dan penyesuaian komentar `?ep=N`. |
| `kebioskop` | `1.0.2` | Perbaikan pemisah `/` pada URL relatif. |
| `donghuazone` | `1.0.6` | Perbaikan pemisah `/` pada URL relatif. |
| `kotakanime` | `1.0.2` | Perbaikan pemisah `/` pada URL relatif. |
| `animeindo` | `1.0.6` | Perbaikan pemisah `/` pada URL relatif, regex `_sameHost()`, ekstraksi `data-video`, endpoint pencarian `/search.php?q=` mode strict `otable`, dan penyaringan `Prev`/`Next`/`Semua Episode`. |
| `animechina` | `1.0.2` | Perbaikan pemisah `/` pada URL relatif, endpoint pencarian `/cari/?q=`, dan dekode entitas HTML (`&amp;`, `&#0?38;`, `&#0?39;`, `&quot;`) pada URL video. |
| `rebahinlk21` | `1.0.1` | Penghapusan sumber `/wp-json/wp/v2/posts/<id>` yang tidak valid serta melengkapi field `Episode` dan `VideoSource`. |
