import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { loadProvider } from '../js_harness/host.mjs';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');
const indexPath = path.join(rootDir, 'index.json');

const SUPPORTED_TYPES = new Set(['anime', 'movie', 'drama', 'music']);

const raw = fs.readFileSync(indexPath, 'utf8');
const manifest = JSON.parse(raw);

if (!Array.isArray(manifest) || manifest.length === 0) {
  console.error('ERROR: index.json must be a non-empty JSON array');
  process.exit(1);
}

const errors = [];
const seenIds = new Set();

function safeResolveInsideRoot(relPath) {
  if (typeof relPath !== 'string' || !relPath.trim()) return null;
  const resolved = path.resolve(rootDir, relPath);
  const rootPrefix = rootDir.endsWith(path.sep) ? rootDir : rootDir + path.sep;
  if (!resolved.startsWith(rootPrefix)) return null;
  return resolved;
}

for (const entry of manifest) {
  const label = entry.id || entry.file || JSON.stringify(entry);
  for (const field of ['id', 'name', 'version', 'type', 'lang', 'file']) {
    if (!entry[field] || typeof entry[field] !== 'string') {
      errors.push(`${label}: missing or non-string field "${field}"`);
    }
  }
  if (seenIds.has(entry.id)) {
    errors.push(`${label}: duplicate id "${entry.id}"`);
  }
  seenIds.add(entry.id);

  if (!SUPPORTED_TYPES.has(entry.type)) {
    errors.push(`${label}: unsupported type "${entry.type}" (allowed: ${[...SUPPORTED_TYPES].join(', ')})`);
  }

  const filePath = safeResolveInsideRoot(entry.file);
  if (!filePath) {
    errors.push(`${label}: path escapes repository root: ${entry.file}`);
    continue;
  }
  if (!fs.existsSync(filePath)) {
    errors.push(`${label}: file does not exist: ${entry.file}`);
    continue;
  }

  try {
    const p = loadProvider(filePath);
    if (typeof p.getInfo !== 'function') {
      errors.push(`${label}: missing getInfo() function`);
      continue;
    }
    const info = p.getInfo();
    if (info.version !== entry.version) {
      errors.push(`${label}: version mismatch (index.json="${entry.version}", getInfo()="${info.version}")`);
    }
    if (info.type !== entry.type) {
      errors.push(`${label}: type mismatch (index.json="${entry.type}", getInfo()="${info.type}")`);
    }
    if (info.lang !== undefined && info.lang !== entry.lang) {
      errors.push(`${label}: lang mismatch (index.json="${entry.lang}", getInfo()="${info.lang}")`);
    }
    for (const fn of ['getInfo', 'popular', 'search', 'getDetail', 'getVideoSources']) {
      if (typeof p[fn] !== 'function') {
        errors.push(`${label}: missing required method "${fn}"`);
      }
    }
  } catch (err) {
    errors.push(`${label}: failed to load provider: ${err.message || err}`);
  }
}

let extractorCount = 0;
const extractorsPath = path.join(rootDir, 'extractors.json');
if (fs.existsSync(extractorsPath)) {
  let extManifest;
  try {
    extManifest = JSON.parse(fs.readFileSync(extractorsPath, 'utf8'));
  } catch (err) {
    errors.push(`extractors.json: invalid JSON (${err.message || err})`);
  }
  if (extManifest !== undefined) {
    if (!Array.isArray(extManifest)) {
      errors.push('extractors.json: must be a bare JSON array');
    } else {
      const seenExtIds = new Set();
      for (const entry of extManifest) {
        extractorCount += 1;
        const label = `extractor:${entry.id || entry.file || JSON.stringify(entry)}`;
        for (const field of ['id', 'name', 'version', 'file']) {
          if (!entry[field] || typeof entry[field] !== 'string') {
            errors.push(`${label}: missing or non-string field "${field}"`);
          }
        }
        if (seenExtIds.has(entry.id)) {
          errors.push(`${label}: duplicate id "${entry.id}"`);
        }
        seenExtIds.add(entry.id);
        if (!Array.isArray(entry.hosts) || entry.hosts.length === 0 || entry.hosts.some((h) => typeof h !== 'string' || !h.trim())) {
          errors.push(`${label}: "hosts" must be a non-empty array of strings`);
        }
        const filePath = safeResolveInsideRoot(entry.file);
        if (!filePath) {
          errors.push(`${label}: path escapes repository root: ${entry.file}`);
          continue;
        }
        if (!fs.existsSync(filePath)) {
          errors.push(`${label}: file does not exist: ${entry.file}`);
          continue;
        }
        try {
          const ex = loadProvider(filePath);
          if (typeof ex.getInfo !== 'function' || typeof ex.extract !== 'function') {
            errors.push(`${label}: missing getInfo() or extract() function`);
            continue;
          }
          const info = ex.getInfo();
          if (info.version !== entry.version) {
            errors.push(`${label}: version mismatch (extractors.json="${entry.version}", getInfo()="${info.version}")`);
          }
          const expectedHosts = [...entry.hosts].sort().join(',');
          const actualHosts = Array.isArray(info.hosts) ? [...info.hosts].sort().join(',') : '';
          if (expectedHosts !== actualHosts) {
            errors.push(`${label}: hosts mismatch (extractors.json=[${entry.hosts.join(',')}], getInfo()=[${(info.hosts || []).join(',')}])`);
          }
        } catch (err) {
          errors.push(`${label}: failed to load extractor: ${err.message || err}`);
        }
      }
    }
  }
}

if (errors.length > 0) {
  console.error(`Manifest check FAILED (${errors.length} error(s)):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

const extNote = fs.existsSync(extractorsPath) ? `, ${extractorCount} extractors verified` : ' (no extractors.json)';
console.log(`Manifest check OK: ${manifest.length} providers verified${extNote}.`);
