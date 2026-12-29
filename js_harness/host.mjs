// Harness Node: meniru host aplikasi Hutatsu untuk provider/extractor .js.
// fetch(url,opts) -> Promise<{ok,status,headers,body,text,json}>,
// extractVideo dirutekan ke extractor berdasarkan host URL.
import fs from 'node:fs';
import vm from 'node:vm';

const extractors = new Map(); // host -> sandbox

export function loadExtractor(path) {
  const sandbox = makeSandbox();
  vm.runInContext(fs.readFileSync(path, 'utf8'), sandbox, { filename: path });
  const info = sandbox.getInfo();
  for (const host of info.hosts || []) extractors.set(host, sandbox);
  return sandbox;
}

async function hostFetch(url, opts = {}) {
  const r = await fetch(url, {
    method: opts.method || 'GET',
    headers: opts.headers || {},
    body: opts.body,
    redirect: opts.followRedirects === false ? 'manual' : 'follow',
  });
  const body = await r.text();
  return {
    ok: r.ok, status: r.status,
    headers: Object.fromEntries(r.headers.entries()),
    body, text: () => Promise.resolve(body),
    json: () => JSON.parse(body),
  };
}

function extractVideo(url, opts) {
  const host = new URL(url).hostname;
  const ex = extractors.get(host);
  if (!ex) return Promise.resolve([]);
  return Promise.resolve(ex.extract(url, opts));
}

function makeSandbox() {
  const sandbox = {
    console,
    fetch: hostFetch,
    extractVideo,
    htmlText: (html) => String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(),
    absUrl: (base, href) => new URL(href, base).href,
    encodeURIComponent, decodeURIComponent, JSON, Math, Promise, String,
    Number, Array, Object, Boolean, RegExp, Error, parseInt, parseFloat,
  };
  sandbox.globalThis = sandbox;
  return vm.createContext(sandbox);
}

export function loadProvider(path) {
  const sandbox = makeSandbox();
  vm.runInContext(fs.readFileSync(path, 'utf8'), sandbox, { filename: path });
  return sandbox;
}
