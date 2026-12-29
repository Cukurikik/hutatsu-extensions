# Architecture Audit (`hutatsu-extensions`)

**Audit Date:** 2026-12-29  
**Repository:** `Cukurikik/hutatsu-extensions` (`main` @ `78eb543` + `index.json` canonical logo fix)

## 1. Runtime & Provider Ecosystem
- **Format:** Hutatsu-native ES5 JavaScript providers (QuickJS embedded runtime in the Hutatsu host app).
- **Manifests:**
  - `index.json` — lists **14 independent providers** (`id`, `name`, `version`, `type`, `lang`, `logo`, `file`).
  - `extractors.json` — lists **7 extractors** (`id`, `name`, `version`, `hosts[]`, `file`).
- **Contract:** Every provider exposes global functions: `getInfo()`, `getHome()`, `getHomePage()`, `popular()`, `search()`, `getDetail()`, `getEpisodes()`, and `getVideoSources()`.
- **Host I/O:** Providers rely on host-provided `fetch()` and `extractVideo()` (mocked in `js_harness/host.mjs` for Node.js testing). No Node.js filesystem or browser APIs are used.

## 2. Separation from `Cukurikik/Extension`
- `hutatsu-extensions` (QuickJS JS providers) and `Cukurikik/Extension` (Kotlin/Gradle APK extensions) are **distinct ecosystems**.
- No APK installation is required for Hutatsu-native JS providers.
- Two domains (`drakorid.to` and `rebahinlk21.lol`) exist in both repos as separate implementations (`providers/drakor.js` vs `:src:id:drakor`, and `providers/rebahinlk21.js` vs `:src:id:rebahinlk21`).

## 3. Verification Status
- `node scripts/check-manifest.mjs` → **PASS** (14 providers, 7 extractors)
- `node --test js_harness/contract.test.mjs` → **PASS** (2/2)
- `node --test js_harness/fixtures.test.mjs` → **PASS** (25/26, 1 skip `jikan`)
