# JavaScript Runtime & Manifest Validator Audit (`hutatsu-extensions`)

**Audit Date:** 2026-12-29  
**Repository:** `Cukurikik/hutatsu-extensions`

## 1. Fetch Response Contract (`js_harness/host.mjs`)
- `makeResponse()` returns `{ ok, status, statusText, headers, url, body, text: () => Promise<string>, json: () => Promise<any> }`.
- `body` is exposed as a string; `text()` and `json()` return Promises matching the Hutatsu host contract.
- `json()` rejects with `Error('Invalid JSON: ...')` on malformed bodies.

## 2. Manifest Validator Defect Fixed (`scripts/check-manifest.mjs`)
- **Finding `JS-001` (Medium — Fixed):** `check-manifest.mjs` previously joined `entry.file` with `path.join(rootDir, entry.file)` without verifying that the resolved path stayed inside `rootDir` (lines 39 & 100).
- **Correction:** Added `safeResolveInsideRoot(relPath)` using `path.resolve()` + prefix check and applied it to both `index.json` and `extractors.json` entries.

## 3. Sandbox Note
- `js_harness/host.mjs` uses Node.js `node:vm`, which is **not** QuickJS. Passing tests in Node.js do not guarantee identical behavior in the Android QuickJS engine (e.g., ES5 syntax, regex edge cases, or missing Web APIs).
