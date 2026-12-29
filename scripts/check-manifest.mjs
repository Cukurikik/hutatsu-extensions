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

  const filePath = path.join(rootDir, entry.file);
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

if (errors.length > 0) {
  console.error(`Manifest check FAILED (${errors.length} error(s)):`);
  for (const e of errors) console.error(`  - ${e}`);
  process.exit(1);
}

console.log(`Manifest check OK: ${manifest.length} providers verified.`);
