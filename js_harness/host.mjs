// Harness Node: meniru host aplikasi Hutatsu untuk provider/extractor .js.
// fetch(url,opts) -> Promise<{ok,status,headers,body,text,json}>,
// extractVideo dirutekan ke extractor berdasarkan host URL.
import crypto from 'node:crypto';
import fs from 'node:fs';
import vm from 'node:vm';

const extractors = new Map(); // host -> sandbox

export function clearExtractors() {
  extractors.clear();
}

export function loadExtractor(path, opts = {}) {
  const sandbox = makeSandbox(opts.fetchImpl);
  vm.runInContext(fs.readFileSync(path, 'utf8'), sandbox, { filename: path });
  const info = sandbox.getInfo();
  for (const host of info.hosts || []) extractors.set(host, sandbox);
  return sandbox;
}

function makeResponse(url, status, statusText, headers, body) {
  var textBody = String(body == null ? '' : body);
  return {
    ok: status >= 200 && status < 300,
    status: status,
    statusText: statusText || '',
    headers: headers || {},
    url: url,
    body: textBody,
    text: () => Promise.resolve(textBody),
    json: () => {
      try {
        return Promise.resolve(JSON.parse(textBody));
      } catch (err) {
        return Promise.reject(new Error('Invalid JSON: ' + (err && err.message ? err.message : err)));
      }
    },
  };
}

async function hostFetch(url, opts = {}) {
  const r = await fetch(url, {
    method: opts.method || 'GET',
    headers: opts.headers || {},
    body: opts.body,
    redirect: opts.followRedirects === false ? 'manual' : 'follow',
  });
  const body = await r.text();
  return makeResponse(
    r.url || String(url),
    r.status,
    r.statusText || '',
    Object.fromEntries(r.headers.entries()),
    body,
  );
}

export function createMockFetch(handler) {
  return async function mockFetch(url, opts = {}) {
    const res = await handler(String(url), opts);
    if (typeof res === 'string') {
      return makeResponse(String(url), 200, 'OK', { 'content-type': 'text/html; charset=utf-8' }, res);
    }
    const status = res && typeof res.status === 'number' ? res.status : 200;
    const statusText = (res && res.statusText) || (status >= 200 && status < 300 ? 'OK' : 'Error');
    const headers = (res && res.headers) || {};
    const body = res && res.body != null ? res.body : '';
    return makeResponse((res && res.url) || String(url), status, statusText, headers, body);
  };
}

function extractVideo(url, opts) {
  let host = '';
  try {
    host = new URL(url).hostname;
  } catch (err) {
    return Promise.reject(new Error('No extractor for host: '));
  }
  const ex = extractors.get(host);
  if (!ex) return Promise.reject(new Error('No extractor for host: ' + host));
  return Promise.resolve(ex.extract(url, opts));
}

function aesGcmDecrypt(keyHex, dataB64) {
  const key = Buffer.from(String(keyHex || '').trim(), 'hex');
  const raw = Buffer.from(String(dataB64 || '').trim(), 'base64');
  const iv = raw.subarray(0, 12);
  const tag = raw.subarray(raw.length - 16);
  const ct = raw.subarray(12, raw.length - 16);
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(tag);
  return Buffer.concat([decipher.update(ct), decipher.final()]).toString('utf8');
}

function makeSandbox(fetchImpl) {
  const sandbox = {
    console,
    fetch: fetchImpl || hostFetch,
    extractVideo,
    aesGcmDecrypt,
    htmlText: (html) => String(html).replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim(),
    absUrl: (base, href) => new URL(href, base).href,
    encodeURIComponent, decodeURIComponent, JSON, Math, Promise, String,
    Number, Array, Object, Boolean, RegExp, Error, parseInt, parseFloat,
  };
  sandbox.globalThis = sandbox;
  return vm.createContext(sandbox);
}

export function loadProvider(path, opts = {}) {
  const sandbox = makeSandbox(opts.fetchImpl);
  vm.runInContext(fs.readFileSync(path, 'utf8'), sandbox, { filename: path });
  return sandbox;
}
