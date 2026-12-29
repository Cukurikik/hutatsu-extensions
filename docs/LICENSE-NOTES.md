# Catatan Lisensi (Fakta Terbuka)

Dokumen ini **hanya merangkum fakta teknis dan teks lisensi yang teramati** — bukan nasihat maupun kesimpulan hukum. Penilaian kompatibilitas lisensi diserahkan kepada owner proyek atau penasihat hukum.

## Fakta yang Teramati

1. **Repository `hutatsu-extensions` (EXT):**
   - Berkas [`LICENSE`](../LICENSE) baris 1–2 menyatakan:
     `GNU GENERAL PUBLIC LICENSE Version 3, 29 June 2007` (GPL-3.0).
   - [`README.md`](../README.md) baris 113–115 juga merujuk ke `LICENSE` (GPL-3.0).
2. **Aplikasi `Hutatsu` (APP) — berdasarkan ringkasan konteks proyek yang diberikan:**
   - Disebutkan memuat berkas lisensi `LICENSE-Apache-2.0.txt`, `LICENSE-MPL-2.0.txt`, dan `NOTICE.md`.
   - Repository APP tidak dibuka atau diaudit dalam tugas ini (di luar ruang lingkup).
3. **Mekanisme Integrasi Runtime:**
   - APP membaca manifest `index.json` (dan opsional `extractors.json`) secara dinamis melalui jaringan, mengunduh berkas `.js` ekstensi dari URL repository, lalu mengeksekusi script `.js` tersebut di dalam runtime JavaScript tertanam (**QuickJS**).
   - Berkas provider di EXT berinteraksi dengan APP melalui fungsi bridge global (`fetch`, `extractVideo`, `htmlText`, `absUrl`, `console`).

## Pertanyaan Terbuka untuk Owner / Ahli Hukum

- Apakah eksekusi skrip JS berlisensi GPL-3.0 di dalam QuickJS oleh aplikasi berlisensi Apache-2.0 / MPL-2.0 dianggap sebagai *combined/derivative work* atau *separate program* yang hanya berkomunikasi lewat antarmuka publik?
- Apakah Apache-2.0 yang tercantum di APP berasal dari lisensi kode APP sendiri atau komponen pihak ketiga, dan bagaimana kaitannya dengan GPL-3.0 (khususnya Apache-2.0 vs GPL-3.0)?
- Apakah EXT sebaiknya tetap GPL-3.0 dengan pengecualian linking/runtime tertentu, atau tetap terpisah secara tegas tanpa distribusi bersama (*bundling*) di APK APP?
- Bagaimana kewajiban pemberitahuan hak cipta dan atribusi (`NOTICE`/copyright header) bila file `.js` dari EXT didistribusikan ulang oleh pihak ketiga?
