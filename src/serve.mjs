import { existsSync, readFileSync, statSync } from 'node:fs';
import { createServer } from 'node:http';
import { extname, join, normalize, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.mjs': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.md': 'text/markdown; charset=utf-8',
  '.svg': 'image/svg+xml',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.webp': 'image/webp',
  '.ico': 'image/x-icon',
};

function createLocalAssetsEnv(rootDir) {
  const absRoot = resolve(rootDir);

  function resolveFile(pathname) {
    const decoded = decodeURIComponent(pathname);
    const safe = normalize(decoded).replace(/^(\.\.(\/|\\|$))+/, '');
    const direct = join(absRoot, safe);
    if (!direct.startsWith(absRoot)) return null;

    if (existsSync(direct) && statSync(direct).isFile()) return direct;
    const indexCandidate = join(direct, 'index.html');
    if (existsSync(indexCandidate) && statSync(indexCandidate).isFile()) return indexCandidate;
    if (!extname(direct)) {
      const htmlCandidate = `${direct}.html`;
      if (existsSync(htmlCandidate) && statSync(htmlCandidate).isFile()) return htmlCandidate;
    }
    return null;
  }

  return {
    ASSETS: {
      async fetch(input) {
        const req = input instanceof Request ? input : new Request(input);
        const url = new URL(req.url);
        const filePath = resolveFile(url.pathname);
        if (!filePath) {
          const notFoundPath = join(absRoot, '404.html');
          const body = existsSync(notFoundPath) ? readFileSync(notFoundPath) : 'Not Found';
          return new Response(body, {
            status: 404,
            headers: { 'Content-Type': 'text/html; charset=utf-8' },
          });
        }
        const ext = extname(filePath).toLowerCase();
        const contentType = filePath.endsWith('api-catalog')
          ? 'application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"'
          : MIME_TYPES[ext] || 'application/octet-stream';
        const data = readFileSync(filePath);
        return new Response(req.method === 'HEAD' ? null : data, {
          status: 200,
          headers: { 'Content-Type': contentType },
        });
      },
    },
  };
}

/**
 * Starts a local HTTP server that executes the exact built `_worker.js` bundle
 * with a Cloudflare Pages `env.ASSETS` adapter. Gives 100% parity for local
 * browser preview and `agent-web-ranker` technical audits.
 */
export async function startPreviewServer({ dir, port = 4310, host = '127.0.0.1' }) {
  const absDir = resolve(dir);
  const workerFile = join(absDir, '_worker.js');
  if (!existsSync(workerFile)) {
    throw new Error(`Missing _worker.js in ${absDir}. Run "agent-app-deploy build" first.`);
  }
  const workerUrl = `${pathToFileURL(workerFile).href}?t=${Date.now()}`;
  const workerMod = await import(workerUrl);
  const worker = workerMod.default;
  const env = createLocalAssetsEnv(absDir);

  const server = createServer(async (req, res) => {
    try {
      const origin = `http://${req.headers.host || `${host}:${port}`}`;
      const fullUrl = new URL(req.url || '/', origin);
      const chunks = [];
      if (!['GET', 'HEAD'].includes(req.method || 'GET')) {
        for await (const chunk of req) chunks.push(chunk);
      }
      const body = chunks.length ? Buffer.concat(chunks) : undefined;
      const webReq = new Request(fullUrl.href, {
        method: req.method,
        headers: req.headers,
        body,
      });
      const webRes = await worker.fetch(webReq, env);
      const headerObj = {};
      webRes.headers.forEach((v, k) => {
        headerObj[k] = v;
      });
      res.writeHead(webRes.status, headerObj);
      if (req.method === 'HEAD' || !webRes.body) {
        res.end();
      } else {
        const buf = Buffer.from(await webRes.arrayBuffer());
        res.end(buf);
      }
    } catch (err) {
      res.writeHead(500, { 'Content-Type': 'text/plain; charset=utf-8' });
      res.end(`Server error: ${err.message}`);
    }
  });

  await new Promise((resolveListen, rejectListen) => {
    server.once('error', rejectListen);
    server.listen(port, host, resolveListen);
  });

  const addr = server.address();
  const actualPort = typeof addr === 'object' && addr ? addr.port : port;
  return {
    server,
    port: actualPort,
    url: `http://${host}:${actualPort}`,
    close: () => new Promise((r) => server.close(() => r())),
  };
}
