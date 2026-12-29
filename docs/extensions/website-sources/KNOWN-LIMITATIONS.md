# Known Limitations (`hutatsu-extensions`)

**Audit Date:** 2026-12-29  
**Commit:** `main` @ `78eb543` (+ canonical logo fix in `index.json`)

## 1. Blocked / Restricted Domains (No Provider)
- **`animeindo.cloud`** (`BLOCKED`): HTTP 403 Cloudflare challenge (`Just a moment...`). Use `anime-indo.lol` via `providers/animeindo.js`.
- **`anichin.my`** (`BLOCKED`): HTTP 403 Cloudflare challenge; moved to the end of `MIRRORS` in `providers/animestream.js`.
- **`www.cubmu.com`** (`RESTRICTED`): Subscription/DRM service; `api.cubmu.com` returns HTTP 403.

## 2. Unsupported Embed Hosts (Require Browser/WebView or Anti-Bot Solver)
Not implemented as QuickJS extractors (cannot be resolved via plain HTTP in ES5 QuickJS):
- `putarin.biz` (used by `kebioskop` / `bioskopkeren.top`): requires anti-bot token `/api/pk?n=` + `/assets/px.js`.
- `voe.sx`: HTTP 403 DDoS-Guard JS challenge.
- `hgcloud.to`: obfuscated JS loader (`/main.js`).
- `player.abyssplayer.com`: encrypted binary payload + service worker.
- `playerekusu.stream`, `vidhidevip.com`, `minochinos.com`, `dl.berkasdrive.com`, `ewa.playerp2p.live`: dead/404/expired on live probes.

## 3. Extractor Host Note: `filmlayarkaca21.xyz`
- `filmlayarkaca21.xyz` is `muvipro`'s `baseUrl`, and is **intentionally omitted** from `extractors/idmuvi.js` `HOSTS[]` because its probed detail page contained a static `<IFRAME SRC="https://minochinos.com/...">` rather than the `idmuvi` AJAX player (`muvipro_player_content`).

## 4. Stale / Incomplete Test Artifacts
- `docs/probe/smoke-latest.txt` only covers 3 of 14 providers (`animestream` `1.3.1`, `tailwind` `1.0.3`, `toroflix` `1.0.2`) and predates current versions (`1.3.5`, `1.0.6`, `1.0.5`).
- `jikan` offline fixture test is skipped in `js_harness/fixtures.test.mjs` (no captured JSON fixture; `api.jikan.moe` times out from the central VM).
- 25 `mirrors[]` entries exist across 5 providers (`animestream`, `muvipro`, `toroflix`, `tailwind`, `rebahinlk21`). Only the primary provider has dedicated offline fixtures; mirror-only domains are not independently verified.
