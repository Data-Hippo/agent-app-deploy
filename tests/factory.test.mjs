import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { mkdtempSync, rmSync } from 'node:fs';
import { request as httpRequest } from 'node:http';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';
import test from 'node:test';
import { buildSite } from '../src/build.mjs';
import { startPreviewServer } from '../src/serve.mjs';

const exampleConfig = resolve('templates/site.config.example.json');

test('buildSite + local _worker.js serve pass full agent-readiness checks', async () => {
  const tmp = mkdtempSync(join(tmpdir(), 'aad-test-'));
  const outDir = join(tmp, 'dist');
  const mcpOut = join(tmp, 'server.json');

  try {
    const result = buildSite({
      configPath: exampleConfig,
      outDir,
      origin: 'https://custom-oss.example.dev',
      mcpOutPath: mcpOut,
    });
    assert.equal(result.origin, 'https://custom-oss.example.dev');
    assert.ok(result.homeBytes < 250_000, 'Homepage HTML must be under 250 KB');

    const srv = await startPreviewServer({ dir: outDir, port: 0 });
    try {
      // 1. Homepage HTML + headers
      const home = await fetch(`${srv.url}/`);
      assert.equal(home.status, 200);
      assert.match(home.headers.get('cache-control') || '', /max-age=60/);
      assert.match(home.headers.get('vary') || '', /Accept/i);
      const html = await home.text();
      assert.ok(!html.includes('\u2014'), 'No em dashes in HTML');
      assert.equal((html.match(/<h1\b/gi) || []).length, 1);

      // 2. Accept: text/markdown negotiation with canonical Link header
      const mdRes = await fetch(`${srv.url}/`, { headers: { Accept: 'text/markdown' } });
      assert.equal(mdRes.status, 200);
      assert.match(mdRes.headers.get('content-type') || '', /text\/markdown/);
      assert.match(mdRes.headers.get('link') || '', /rel="canonical"/);

      // 3. Lowercase /agents.md & /AGENTS.md
      const upper = await fetch(`${srv.url}/AGENTS.md`);
      const lower = await fetch(`${srv.url}/agents.md`);
      assert.equal(upper.status, 200);
      assert.equal(lower.status, 200);
      assert.equal(await upper.text(), await lower.text());

      // 4. SHA-256 Agent Skills verification
      const skillsIdx = await (await fetch(`${srv.url}/.well-known/agent-skills/index.json`)).json();
      assert.ok(skillsIdx.skills.length >= 2);
      for (const s of skillsIdx.skills) {
        const rel = new URL(s.url).pathname;
        const text = await (await fetch(`${srv.url}${rel}`)).text();
        const digest = `sha256:${createHash('sha256').update(text, 'utf8').digest('hex')}`;
        assert.equal(digest, s.digest);
      }

      // 5. Streamable-HTTP POST /mcp + outputSchema check
      const initRes = await fetch(`${srv.url}/mcp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 1, method: 'initialize', params: { protocolVersion: '2025-06-18' } }),
      });
      const initJson = await initRes.json();
      assert.equal(initJson.result.protocolVersion, '2025-06-18');
      assert.equal(initJson.result.serverInfo.name, 'dev.example.custom-oss/public-site');

      const toolsRes = await fetch(`${srv.url}/mcp`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ jsonrpc: '2.0', id: 2, method: 'tools/list' }),
      });
      const tools = (await toolsRes.json()).result.tools;
      assert.ok(tools.length >= 3);
      for (const t of tools) {
        assert.equal(t.outputSchema?.type, 'object', `Tool ${t.name} must declare outputSchema`);
      }

      // 6. Grounded GET /ask
      const askHit = await (await fetch(`${srv.url}/ask?query=install`)).json();
      assert.equal(askHit.answered, true);
      assert.ok(askHit.passages.length > 0);

      const askMiss = await (await fetch(`${srv.url}/ask?query=zzzzunknown999`)).json();
      assert.equal(askMiss.answered, false);
      assert.deepEqual(askMiss.passages, []);

      // 7. *.pages.dev noindex guard (use http.request so Host header is sent verbatim)
      const pagesDevHeaders = await new Promise((resolveHeaders, rejectHeaders) => {
        const req = httpRequest(
          { hostname: '127.0.0.1', port: srv.port, path: '/', method: 'GET', headers: { Host: 'preview.example-oss-site.pages.dev' } },
          (res) => {
            res.resume();
            resolveHeaders(res.headers);
          },
        );
        req.on('error', rejectHeaders);
        req.end();
      });
      assert.match(String(pagesDevHeaders['x-robots-tag'] || '').toLowerCase(), /noindex/);
    } finally {
      await srv.close();
    }
  } finally {
    rmSync(tmp, { recursive: true, force: true });
  }
});
