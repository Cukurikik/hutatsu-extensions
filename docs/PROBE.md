# Catatan Probe Sumber

Probe live dari VM pusat, 28 Desember 2026 pagi JST, sebelum provider ditulis.

## archive — Internet Archive (Prelinger Archives)
- `GET archive.org/advancedsearch.php?q=collection:prelinger AND mediatype:movies`
  → `numFound: 10605`, contoh `AboutBan1935` "About Bananas",
  `Doctorin1946`, `HealthYo1953`.
- `GET archive.org/metadata/AboutBan1935` → daftar `files` nyata
  (avi/mp4/dll + ukuran). Stream: `archive.org/download/<id>/<file>.mp4`.
- Koleksi `feature_films` sengaja tidak dipakai: hasil teratasnya unggahan
  film bajakan, bukan domain publik bersih.

## radio-browser — Radio Browser
- `GET de1.api.radio-browser.info/json/stations/search?name=lofi&hidebroken=true`
  (User-Agent app) → stasiun nyata, mis. `[laut.fm] lofi`,
  `url_resolved https://stream.laut.fm/lofi`, MP3 128 kbps,
  `lastcheckok: 1`, cek terakhir 2026-12-27.

## jikan — Jikan API v4
- `GET api.jikan.moe/v4/top/anime` dari VM pusat: timeout / HTTP 000
  (dua percobaan). Provider ditulis mengikuti kontrak API v4 dari panduan,
  **belum terverifikasi live** — verifikasi ulang dari jaringan lain
  sebelum dinyatakan PASS.

## AniList GraphQL
- `POST graphql.anilist.co` dari VM pusat: "Your request was blocked."
  Tidak dipakai.
