# Reconnaissance Report — Additional Target Websites (2026-12-29)

All probes used bounded read-only HTTP requests (`User-Agent: Mozilla/5.0`, timeout 8–12s). No anti-bot bypass, DRM bypass, or fake extractor stubs were created.

## 1. `anichi` Cluster (Best SSR Candidate)
- **Domains:**
  - `https://anichi.cz/` — Primary (`200`, `20,690 B`, Laravel/SSR)
  - `https://anichi.bz/` — Backup mirror (`200`, `20,690 B`, matches `anichi.cz`)
  - `https://anichi.moe/` — Backup mirror (`200`, `20,730 B`, matches `anichi.cz`)
  - `https://anichi.to/` — Redirect confirmed to `https://anichi.cz/`
  - `https://anichi.me/` — Index page only (`200`, `9,477 B`, `Anichi — Official domains`)
- **Verified Endpoints (`anichi.cz`):**
  - Search: `/filter?keyword=<query>` → HTTP `200` (`91,146 B`), card links `/anime/<slug>`
  - Detail: `/anime/road-of-naruto-ggjw8` → HTTP `200` (`57,973 B`), `<h1>Road of Naruto</h1>`, watch link `/watch/road-of-naruto-ggjw8/ep-1`
  - Watch: `/watch/road-of-naruto-ggjw8/ep-1` → HTTP `200` (`48,039 B`), **no static `<iframe>` or `/api/`/`/ajax/` literal in HTML**; player loads dynamically via JS (`data-id="7174"`).
- **Extractor Verdict:** Metadata/catalog provider (`search`, `detail`, `episodes`) is feasible in QuickJS; direct media extractor requires inspecting the site's JS player bundle (not yet implemented).

## 2. `arnime.my.id` (Second SSR Candidate — Indonesian)
- Homepage: `200`, `119,993 B` (Next.js)
- Search: `/search?q=naruto` → HTTP `200`, `119,793 B`, `<title>Cari "naruto" — Anime Sub Indo | ARNIME</title>`
- **Extractor Verdict:** Search/detail probe pending; no stub created.

## 3. Other Targets
| URL | HTTP | Size | Tech | Search `/search?q=naruto` | Verdict |
|---|---:|---:|---|---|---|
| `https://anidream.to/` | `200` | `119,988 B` | Custom SSR | `404 Not Found` | Needs real search endpoint discovery |
| `https://aniflix.uno/` | `200` | `119,909 B` | Next.js | `404 Not Found` | Needs real search endpoint discovery |
| `https://mikonime.stream/` | `200` | `3,050 B` | SPA (ID) | — | Needs JS API discovery / WebView |
| `https://gotaku.to/` | `200` | `3,612 B` | SPA | — | Needs JS API discovery / WebView |
| `https://animeyubi.com/` | `200` | `6,084 B` | SPA | — | Needs JS API discovery / WebView |
| `https://anizone.to/` | `403` | — | — | — | `BLOCKED` |
| `https://gogoanimeapk.co/` | `403` | — | — | — | `BLOCKED` |
