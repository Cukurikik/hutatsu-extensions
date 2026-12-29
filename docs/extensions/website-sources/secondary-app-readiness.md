# Readiness Report: Additional Anime Sources & Extractors

**Date:** 2026-12-29  
**Scope:** Live probe of all requested domains before promoting to secondary Extension APKs.

## Domain Status Matrix

| Domain | Role | HTTP | Size | Type / Notes | Status |
|---|---|---:|---:|---|---|
| `https://anichi.me/` | Index | 200 | 9,112 B | Official domain index for Anichi (`cz`/`bz`/`moe`/`to`) | `MIRROR_ONLY` (covered by `providers/anichi.js`) |
| `https://anichi.cz/` | Primary | 200 | — | SSR anime site (`providers/anichi.js`) | `IMPLEMENTED` & `TESTED` |
| `https://anichi.bz/` | Backup | — | — | Mirror of `anichi.cz` | `MIRROR_ONLY` |
| `https://anichi.moe/` | Backup | — | — | Mirror of `anichi.cz` | `MIRROR_ONLY` |
| `https://anichi.to/` | Redirect | — | — | Redirect to `anichi.cz` | `MIRROR_ONLY` |
| `https://arnime.my.id/` | Primary | 200 | 159 KB | Next.js App Router SSR (`providers/arnime.js`) | `IMPLEMENTED` & `TESTED` |
| `https://anidream.to/` | Primary | 200 | 443 KB | SSR + SPA (`/browse?q=`, `/browse?search=`, `/anime/<id>`, `/watch`) | `MAPPED` |
| `https://aniflix.uno/` | Primary | 200 | 382 KB | Next.js App Router (`/anime/catalog?search=`, `/anime/info`, `/anime/watch`) | `MAPPED` |
| `https://mikonime.stream/` | Primary | 200 | 3,050 B | Thin SPA; bundle `/assets/index-DlcAmSul.js` (3.86 MB), no static `/api/` literal found | `NEEDS_DYNAMIC_AUDIT` |
| `https://gotaku.to/` | Primary | 200 | 3,245 B | Thin SPA; bundle `/build/f98e5fad/assets/main-my19bqf0xqAXFOSb.js` (1.51 MB), no static `/api/` literal found | `NEEDS_DYNAMIC_AUDIT` |
| `https://animeyubi.com/` | Primary | 200 | 5,717 B | Thin SPA; bundle `/assets/index-DGX-pynl.js` (553 KB) exposes `/api/v4/` (`collections/`, `library/`, `queue/`, `clips/`, `users/`, `me/`) | `API_DISCOVERED` |
| `https://anizone.to/` | Primary | 403 | 5,658 B | `Attention Required! \| Cloudflare` | `BLOCKED` (do not bypass) |
| `https://gogoanimeapk.co/` | Primary | 403 | 4,824 B | Cloudflare `Just a moment...` | `BLOCKED` (do not bypass) |

## Verified Route & Bundle Probes (2026-12-29)
- `GET https://anidream.to/browse?q=naruto` → `HTTP 200` (64,296 B)
- `GET https://anidream.to/browse?search=naruto` → `HTTP 200` (269,398 B)
- `GET https://aniflix.uno/anime/catalog?search=naruto` → `HTTP 200` (149,416 B)
- `GET https://aniflix.uno/anime/catalog?q=naruto` → `HTTP 200` (149,416 B)
- `animeyubi.com` bundle `/assets/index-DGX-pynl.js` references `https://animeyubi.com/api/v4/collections/`, `library/`, `queue/`, `clips/`, `/api/v4/users/`, `/api/v4/me/`.

## Extractor Findings
- Existing extractors verified in `extractors/`: `dailymotion.js`, `idmuvi.js`, `morencius.js`, `mp4upload.js`, `odysee.js`, `okru.js`, `xtwap.js` (**7 extractors**).
- `anichi.cz/kuanime/js/mapper.js?v=1.03` references `https://mapper.nekostream.site/api/mal/`. Direct probe `GET https://mapper.nekostream.site/api/mal/20` returned `HTTP 404 {"error":true,"message":"Route not found."}` — **no extractor stub created**.

## Readiness Conclusion
- **Ready as catalog/metadata providers (no fake streams):** `anichi.js` (`anichi.cz` + mirrors/index/redirect), `arnime.js` (`arnime.my.id`).
- **Next candidates for SSR/API mapping before secondary APK packaging:** `anidream.to` and `aniflix.uno` (SSR HTML available), followed by JS bundle inspection for `mikonime.stream`, `gotaku.to`, and `animeyubi.com`.
- **Excluded:** `anizone.to` and `gogoanimeapk.co` (Cloudflare 403).
