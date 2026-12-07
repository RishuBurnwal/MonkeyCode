#!/usr/bin/env node
/**
 *
 *
 *   OTA_PORT=4747 OTA_DIST=/abs/path/to/dist node ota-server/server.js
 *
 */
const http = require('http');
const fs = require('fs');
const path = require('path');
const crypto = require('crypto');
const { URL } = require('url');

const PORT = Number(process.env.OTA_PORT || 4747);
const DIST = path.resolve(process.env.OTA_DIST || path.join(__dirname, '..', 'dist'));
const ASSET_BASE = (process.env.OTA_ASSET_BASE_URL || '').replace(/\/$/, '');

const MIME = {
  '.js': 'application/javascript', '.hbc': 'application/javascript', '.bundle': 'application/javascript',
  '.json': 'application/json', '.png': 'image/png', '.jpg': 'image/jpeg', '.jpeg': 'image/jpeg',
  '.gif': 'image/gif', '.webp': 'image/webp', '.svg': 'image/svg+xml', '.bmp': 'image/bmp',
  '.ttf': 'font/ttf', '.otf': 'font/otf', '.woff': 'font/woff', '.woff2': 'font/woff2',
  '.mp4': 'video/mp4', '.mp3': 'audio/mpeg', '.wav': 'audio/wav', '.lottie': 'application/json',
};
const mimeFor = (ext) => MIME[ext.startsWith('.') ? ext : '.' + ext] || 'application/octet-stream';

const md5 = (buf) => crypto.createHash('md5').update(buf).digest('hex');
const sha256b64url = (buf) => crypto.createHash('sha256').update(buf).digest('base64url');

function uuidFrom(seed) {
  const h = crypto.createHash('sha256').update(seed).digest('hex');
  const b = h.slice(0, 32).split('');
  b[12] = '4';                                   // version 4
  b[16] = ((parseInt(b[16], 16) & 0x3) | 0x8).toString(16); // variant
  const s = b.join('');
  return `${s.slice(0, 8)}-${s.slice(8, 12)}-${s.slice(12, 16)}-${s.slice(16, 20)}-${s.slice(20, 32)}`;
}

function readMetadata() {
  const p = path.join(DIST, 'metadata.json');
  if (!fs.existsSync(p)) throw new Error(`${p} cannot be found, first run npx expo export in mobile-expo`);
  return JSON.parse(fs.readFileSync(p, 'utf8'));
}

function assetEntry(relPath, host, ext) {
  const abs = path.join(DIST, relPath);
  const buf = fs.readFileSync(abs);
  const url = ASSET_BASE
    ? `${ASSET_BASE}/${relPath.split(path.sep).join('/')}`
    : `http://${host}/assets?p=${encodeURIComponent(relPath)}${ext ? `&ext=${encodeURIComponent(ext)}` : ''}`;
  return { buf, abs, key: md5(buf), hash: sha256b64url(buf), url };
}

function readExpoClient() {
  try {
    const j = JSON.parse(fs.readFileSync(path.join(DIST, '..', 'app.json'), 'utf8'));
    return j.expo || {};
  } catch {
    return {};
  }
}

function buildManifest(platform, runtimeVersion, host) {
  const meta = readMetadata();
  const fm = meta.fileMetadata && meta.fileMetadata[platform];
  if (!fm) throw new Error(`There is no platform=${platform} in dist/metadata.json (exported: ${Object.keys(meta.fileMetadata || {}).join(', ') || 'None'})`);

  const bundle = assetEntry(fm.bundle, host);
  const assets = (fm.assets || []).map((a) => {
    const e = assetEntry(a.path, host, a.ext);
    return { hash: e.hash, key: e.key, contentType: mimeFor(a.ext), fileExtension: '.' + a.ext, url: e.url };
  });

  const extra = { expoClient: readExpoClient() };
  const createdAt = fs.statSync(bundle.abs).mtime.toISOString();
  const id = uuidFrom(platform + bundle.key + assets.map((a) => a.key).join('') + JSON.stringify(extra));

  return {
    id,
    createdAt,
    runtimeVersion,
    launchAsset: { hash: bundle.hash, key: bundle.key, contentType: 'application/javascript', url: bundle.url },
    assets,
    metadata: {},
    extra,
  };
}

function sendManifest(req, res, query) {
  const platform = req.headers['expo-platform'] || query.get('platform');
  const runtimeVersion = req.headers['expo-runtime-version'] || query.get('runtime-version');
  const protocolVersion = req.headers['expo-protocol-version'] || '1';
  const host = req.headers.host;

  if (!platform || !runtimeVersion) {
    res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('missing expo-platform / expo-runtime-version (or ?platform=&runtime-version=)');
    return;
  }
  if (req.headers['expo-expect-signature']) {
    res.writeHead(400, { 'content-type': 'text/plain; charset=utf-8' });
    res.end('The client requires code signing, but the service is not configured (please expo-updates codesigning first)');
    return;
  }

  let manifest;
  try {
    manifest = buildManifest(platform, runtimeVersion, host);
  } catch (e) {
    res.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    res.end(String(e.message || e));
    return;
  }

  const boundary = 'expo-ota-boundary';
  const body =
    `--${boundary}\r\n` +
    'Content-Type: application/json; charset=utf-8\r\n' +
    'Content-Disposition: form-data; name="manifest"\r\n\r\n' +
    `${JSON.stringify(manifest)}\r\n` +
    `--${boundary}--\r\n`;

  res.writeHead(200, {
    'expo-protocol-version': protocolVersion,
    'expo-sfv-version': '0',
    'cache-control': 'private, max-age=0',
    'content-type': `multipart/mixed; boundary=${boundary}`,
  });
  res.end(body);
  console.log(`[manifest] platform=${platform} rtv=${runtimeVersion} id=${manifest.id} assets=${manifest.assets.length}`);
}

function sendAppVersion(req, res, u) {
  const m = u.pathname.match(/\/app-version\/(ios|android)(?:\.json)?$/);
  const platform = (m && m[1]) || u.searchParams.get('platform') || '';
  let cfg = {};
  try { cfg = JSON.parse(fs.readFileSync(path.join(__dirname, 'native-release.json'), 'utf8')); } catch { /* none */ }
  const rel = cfg[platform] || {};
  res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache' });
  res.end(JSON.stringify({ version: rel.version || null, url: rel.url || null }));
  console.log(`[app-version] platform=${platform} -> ${rel.version || '(none)'}`);
}

function sendAsset(res, query) {
  const rel = query.get('p');
  if (!rel) { res.writeHead(400).end('Missing ?p='); return; }
  const abs = path.resolve(DIST, rel);
  if (!abs.startsWith(DIST + path.sep)) { res.writeHead(403).end('forbidden'); return; }
  if (!fs.existsSync(abs)) { res.writeHead(404).end('not found'); return; }
  const extHint = query.get('ext');
  const ext = extHint ? '.' + extHint : (path.extname(abs) || (rel.includes('/js/') ? '.hbc' : ''));
  res.writeHead(200, { 'content-type': mimeFor(ext), 'cache-control': 'public, max-age=31536000, immutable' });
  fs.createReadStream(abs).pipe(res);
  console.log(`[asset] ${rel}`);
}

const server = http.createServer((req, res) => {
  const u = new URL(req.url, `http://${req.headers.host}`);
  if (u.pathname === '/manifest') return sendManifest(req, res, u.searchParams);
  if (u.pathname.startsWith('/app-version')) return sendAppVersion(req, res, u);
  if (u.pathname === '/assets') return sendAsset(res, u.searchParams);
  if (u.pathname === '/') {
    let info = '(dist has not been exported yet)';
    try {
      const m = readMetadata();
      info = 'platforms: ' + Object.keys(m.fileMetadata || {}).join(', ');
    } catch { /* ignore */ }
    res.writeHead(200, { 'content-type': 'text/plain; charset=utf-8' });
    res.end(`MonkeyCode OTA server\nDIST=${DIST}\n${info}\n\nGET /manifest  (headers: expo-platform, expo-runtime-version)\nGET /assets?p=<relpath>`);
    return;
  }
  res.writeHead(404).end('not found');
});

server.listen(PORT, '0.0.0.0', () => {
  console.log(`OTA server listening on http://0.0.0.0:${PORT}  (DIST=${DIST})`);
});
