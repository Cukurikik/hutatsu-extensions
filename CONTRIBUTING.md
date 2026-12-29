# Panduan Kontribusi

Terima kasih telah berkontribusi pada `hutatsu-extensions`.

## 1. Prinsip Utama: Probe Dulu

- Buktikan endpoint, selector HTML, atau respons JSON situs target terlebih dahulu sebelum menulis kode.
- Catat hasil probe (termasuk situs yang mati, 403, atau DRM) di [`docs/PROBE.md`](docs/PROBE.md).
- Jangan membuat stub palsu, endpoint tebakan, atau data contoh fiktif.

## 2. Membuat / Mengubah Provider

1. Salin `providers/_template.js` ke `providers/<id>.js`.
2. **Jaga kompatibilitas QuickJS (ES5-style):**
   - Gunakan `var` dan `function () {}`.
   - **Dilarang** memakai arrow function (`=>`), `async`/`await`, atau template literal (`` `...` ``).
3. Pastikan metode yang disediakan memenuhi kontrak host: `getInfo`, `getHome`, `getHomePage`, `popular`, `search`, `getDetail`, `getEpisodes`, `getVideoSources`.
4. **Kontrak `fetch(url, opts)` di aplikasi:** mengembalikan `{ ok, status, statusText, headers, url, body, text, json }` dengan `body` berupa **string**, `text()` berupa fungsi `Promise<string>`, dan `json()` berupa fungsi `Promise<any>` (menolak `'Invalid JSON: ...'` bila gagal parse). Gunakan `res.text()` atau `res.body`, jangan menganggap `res.text` adalah string.
5. **Sinkronkan versi:** naikkan `version` di `getInfo()` **dan** entri yang sesuai di `index.json` (tetap format **bare JSON array**).
6. Bila menambahkan/memperbarui extractor, pastikan `extractors.json` (opsional, bare JSON array) sinkron dengan `getInfo()` extractor (`id`, `name`, `version`, `file`, `hosts` non-kosong).

## 3. Pengujian Wajib Sebelum PR

Jalankan semua perintah berikut dari root repo:

```bash
node --check providers/*.js extractors/*.js
node scripts/check-manifest.mjs
node --test js_harness/contract.test.mjs
node --test js_harness/fixtures.test.mjs
```

Untuk pengujian langsung ke situs target (opsional, bisa gagal bila situs sedang mati/blokir):

```bash
node js_harness/smoke.mjs <provider-id>
node --test js_harness/live.test.mjs
```

## 4. Alur Perubahan

- Satu masalah = satu perubahan kecil dan terfokus.
- Jangan melakukan rename massal atau menulis ulang provider yang tidak terkait.
- Hindari menambahkan dump HTML mentah berukuran besar ke repo; jika perlu fixture regresi offline, gunakan cuplikan HTML minimal yang dibutuhkan selector saja.
- Perbarui `CHANGELOG.md` dan tabel versi di `README.md` jika mengubah versi provider.
