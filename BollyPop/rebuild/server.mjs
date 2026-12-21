import { createReadStream } from 'node:fs';
import { realpath, stat } from 'node:fs/promises';
import { createServer } from 'node:http';
import { extname, isAbsolute, relative, resolve, sep } from 'node:path';
import { pipeline } from 'node:stream/promises';
import { fileURLToPath, pathToFileURL } from 'node:url';
import { isJson, jsonResponse, MAX_REQUEST_BYTES, recordResult } from './server/results.mjs';
import { openArena } from './server/arena.mjs';
import { openHttpResultsStore } from './server/sqlite.mjs';

const defaultPublic = fileURLToPath(new URL('./public/', import.meta.url));
const defaultDatabase = fileURLToPath(new URL('./data/results.sqlite', import.meta.url));
const contentType = new Map([
  ['.avif', 'image/avif'],
  ['.css', 'text/css; charset=utf-8'],
  ['.gif', 'image/gif'],
  ['.html', 'text/html; charset=utf-8'],
  ['.ico', 'image/x-icon'],
  ['.jpeg', 'image/jpeg'],
  ['.jpg', 'image/jpeg'],
  ['.js', 'text/javascript; charset=utf-8'],
  ['.json', 'application/json; charset=utf-8'],
  ['.mjs', 'text/javascript; charset=utf-8'],
  ['.png', 'image/png'],
  ['.svg', 'image/svg+xml'],
  ['.webmanifest', 'application/manifest+json; charset=utf-8'],
  ['.webp', 'image/webp'],
  ['.woff2', 'font/woff2'],
]);

export function createGameServer({
  databasePath = process.env.RESULTS_DB_PATH || defaultDatabase,
  publicDirectory = defaultPublic,
  staticOnly = false,
} = {}) {
  const store = staticOnly ? null : openHttpResultsStore(databasePath);
  const arena = staticOnly ? null : openArena(databasePath === ':memory:' ? databasePath : databasePath + '.arena.sqlite');
  const server = createServer({ headersTimeout: 10_000, requestTimeout: 15_000 }, (request, response) => {
    route(request, response, publicDirectory, store, arena).catch((error) => {
      if (response.destroyed && ['ERR_STREAM_PREMATURE_CLOSE', 'ECONNRESET'].includes(error.code)) return;
      console.error('Request failed', error);
      if (response.headersSent) response.destroy();
      else send(response, jsonResponse(500, { error: 'The request could not be completed.' }));
    });
  });
  server.once('close', () => { arena?.close(); store?.close(); });
  return server;
}

async function route(request, response, publicDirectory, store, arena) {
  let pathname;
  try {
    pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
  } catch {
    send(response, jsonResponse(400, { error: 'Invalid request path.' }));
    return;
  }

  if (pathname === '/health') {
    if (request.method === 'GET' || request.method === 'HEAD') {
      send(response, jsonResponse(200, { ok: true }));
    } else {
      send(response, methodNotAllowed('GET, HEAD'));
    }
  } else if (pathname === '/api/results' || pathname === '/api/arena') {
    if (!store || !arena) {
      send(response, jsonResponse(404, { error: 'Offline game.' }));
    } else if (request.method !== 'POST') {
      send(response, methodNotAllowed('POST'));
    } else if (!isJson(request.headers['content-type'])) {
      send(response, jsonResponse(415, { error: 'Expected application/json.' }));
    } else {
      const body = await readBody(request);
      const result = body === null
        ? jsonResponse(413, { error: 'Request body is too large.' }, { connection: 'close' })
        : pathname === '/api/arena'
          ? arena.handle(body, request.headers, !!request.socket.encrypted || request.headers['x-forwarded-proto'] === 'https')
          : await recordResult(body, store);
      send(response, result);
    }
  } else if (request.method === 'GET' || request.method === 'HEAD') {
    await serveFile(pathname, request, response, publicDirectory);
  } else {
    send(response, methodNotAllowed('GET, HEAD'));
  }
}

function methodNotAllowed(allow) {
  return jsonResponse(405, { error: 'Method not allowed.' }, { allow });
}

function send(response, result) {
  response.writeHead(result.status, result.headers);
  response.end(result.body);
}

async function readBody(request) {
  if (Number(request.headers['content-length']) > MAX_REQUEST_BYTES) return null;

  const chunks = [];
  let length = 0;
  for await (const chunk of request.iterator({ destroyOnReturn: false })) {
    length += chunk.length;
    if (length > MAX_REQUEST_BYTES) return null;
    chunks.push(chunk);
  }
  return Buffer.concat(chunks, length).toString('utf8');
}

async function serveFile(pathname, request, response, publicDirectory) {
  const name = pathname === '/' ? 'index.html' : pathname.slice(1);
  if (!name || name.includes('\\') || name.includes('\0') || name.split('/').some((part) => part.startsWith('.'))) {
    send(response, jsonResponse(404, { error: 'File not found.' }));
    return;
  }

  let file;
  let info;
  try {
    const root = await realpath(publicDirectory);
    file = await realpath(resolve(root, name));
    const location = relative(root, file);
    if (location && location !== '..' && !location.startsWith(`..${sep}`) && !isAbsolute(location)) {
      info = await stat(file);
    }
  } catch (error) {
    if (!['ENOENT', 'ENOTDIR', 'EACCES'].includes(error.code)) throw error;
  }

  // The page may have gone away during asynchronous path resolution.
  if (request.destroyed || response.destroyed) return;
  if (!info?.isFile()) {
    send(response, jsonResponse(404, { error: 'File not found.' }));
    return;
  }

  const immutable = /[.-][0-9a-f]{16,}\.[^./]+$/i.test(name);
  response.writeHead(200, {
    'content-type': contentType.get(extname(file).toLowerCase()) ?? 'application/octet-stream',
    'content-length': info.size,
    'cache-control': immutable ? 'public, max-age=31536000, immutable' : 'no-cache',
    'x-content-type-options': 'nosniff',
  });
  if (request.method === 'HEAD') response.end();
  else await pipeline(createReadStream(file), response);
}

if (process.argv[1] && import.meta.url === pathToFileURL(resolve(process.argv[1])).href) {
  const port = Number(process.env.PORT ?? 3000);
  const host = process.env.HOST ?? '0.0.0.0';
  const server = createGameServer({staticOnly:true});
  server.listen(port, host, () => console.log(`BollyPop listening on http://${host}:${server.address().port}`));
}
