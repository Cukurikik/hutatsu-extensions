# Extractor Validation Report (`hutatsu-extensions`)

**Audit Date:** 2026-12-29  
**Repository:** `Cukurikik/hutatsu-extensions`

## Registered Extractors (`extractors.json`)

| ID | Version | Matches `getInfo()`? | Hosts Count | Hosts | Offline Fixture Test |
|---|---|---|---:|---|---|
| `idmuvi` | `1.2.0` | Yes | 9 | `lk21layarkaca21film.live`, `lk21layarkacafilm.net`, `klikxxi.stream`, `klikxxi.media`, `klikxxi.app`, `indoxxidlix.global`, `indoxxidlix.tech`, `idlix.casa`, `animeplay.org` | PASS (`fixtures.test.mjs` #3, #10) |
| `okru` | `1.0.0` | Yes | 3 | `ok.ru`, `m.ok.ru`, `odnoklassniki.ru` | PASS (`fixtures.test.mjs` #4) |
| `dailymotion` | `1.0.0` | Yes | 4 | `www.dailymotion.com`, `dailymotion.com`, `geo.dailymotion.com`, `dai.ly` | PASS (`fixtures.test.mjs` #5) |
| `odysee` | `1.0.0` | Yes | 1 | `odysee.com` | PASS (`fixtures.test.mjs` #6) |
| `mp4upload` | `1.0.0` | Yes | 2 | `www.mp4upload.com`, `mp4upload.com` | PASS (`fixtures.test.mjs` #7) |
| `xtwap` | `1.0.0` | Yes | 1 | `play.xtwap.top` | PASS (`fixtures.test.mjs` #8) |
| `morencius` | `1.0.0` | Yes | 2 | `morencius.com`, `www.morencius.com` | PASS (`fixtures.test.mjs` #9) |

## Verification Summary
- All 7 extractors expose `getInfo()` and `extract()`.
- `node scripts/check-manifest.mjs` verifies exact version and `hosts[]` parity against `extractors.json` (exit 0).
- `filmlayarkaca21.xyz` is intentionally excluded from `idmuvi` because its probed detail page uses a static iframe rather than the `muvipro_player_content` AJAX player.
