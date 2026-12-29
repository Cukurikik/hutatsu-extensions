# Test Report (`hutatsu-extensions`)

**Date:** 2026-12-29  
**Commit:** `main` @ `78eb543`  
**Runtime:** Node.js (local VM, Linux)

## Executed Commands & Results

| Command | Exit Code | Passed | Failed | Skipped | Notes |
|---|---:|---:|---:|---:|---|
| `node scripts/check-manifest.mjs` | `0` | 14 providers, 7 extractors | 0 | 0 | All `version`, `type`, `lang`, and `hosts` match `getInfo()` |
| `node --test js_harness/contract.test.mjs` | `0` | 2 | 0 | 0 | Manifest sync & template contract |
| `node --test js_harness/fixtures.test.mjs` | `0` | 25 | 0 | 1 | `jikan` skipped (no offline JSON fixture; VM timeout) |

## Evidence Discrepancies Identified

1. **`docs/probe/smoke-latest.txt` is stale:**
   - Records `animestream` `1.3.1` (current: `1.3.5`), `tailwind` `1.0.3` (current: `1.0.6`), `toroflix` `1.0.2` (current: `1.0.5`).
   - Only covers 3 of the 14 providers.
   - Must not be cited as proof of the latest provider versions.
2. **Manifest logo mismatches (non-fatal to `check-manifest.mjs`):**
   - `animestream` `index.json` logo uses `https://anichin.my/favicon.ico` while `getInfo().baseUrl` is `https://anichin.co`.
   - `muvipro` `index.json` logo uses `https://klikxxi.stream/favicon.ico` while `getInfo().baseUrl` is `https://filmlayarkaca21.xyz`.
3. **Extractor host coverage gap:**
   - `idmuvi` in `extractors.json` lists 9 hosts, omitting `filmlayarkaca21.xyz` (which is `muvipro`'s `baseUrl`).
