import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { buildClientScript } from './client-js.mjs';
import { buildWorkerBundle } from './edge/worker-bundle.mjs';
import { buildManifestFiles } from './manifests.mjs';
import { buildPages } from './render.mjs';
import { loadSiteConfig } from './schema.mjs';
import { buildStylesheet } from './styles.mjs';

function shortHash(content) {
  return createHash('sha256').update(content, 'utf8').digest('hex').slice(0, 10);
}

function writeRel(root, relPath, content) {
  const full = join(root, relPath);
  mkdirSync(dirname(full), { recursive: true });
  writeFileSync(full, content, 'utf8');
}

function buildFaviconSvg(config) {
  const bg = config.theme === 'datahippo' ? '#141626' : '#111827';
  const mark = String(config.brandMark || 'OS').slice(0, 2).toUpperCase();
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64" width="64" height="64">
  <rect width="64" height="64" rx="14" fill="${bg}"/>
  <text x="50%" y="53%" dominant-baseline="middle" text-anchor="middle" fill="#ffffff" font-family="system-ui, -apple-system, sans-serif" font-size="26" font-weight="700" letter-spacing="-1">${mark}</text>
</svg>
`;
}

export function buildSite({ configPath, outDir, origin, domain, mcpOutPath }) {
  const config = loadSiteConfig(configPath, { origin, domain });
  const root = resolve(outDir);

  rmSync(root, { recursive: true, force: true });
  mkdirSync(root, { recursive: true });

  // 1. Content-hashed external CSS & JS (immutable caching, lean HTML)
  const css = buildStylesheet(config);
  const js = buildClientScript(config);
  const cssPath = `/assets/site.${shortHash(css)}.css`;
  const jsPath = `/assets/site.${shortHash(js)}.js`;
  writeRel(root, cssPath.slice(1), css);
  writeRel(root, jsPath.slice(1), js);
  writeRel(root, 'assets/favicon.svg', buildFaviconSvg(config));

  // Copy shared portfolio assets first (e.g. self-hosted fonts, org logo SVGs)
  if (config.sharedAssetsDir && existsSync(config.sharedAssetsDir)) {
    cpSync(config.sharedAssetsDir, join(root, 'assets'), { recursive: true, force: true });
  }

  // Copy project-specific static assets (screenshots, custom diagrams) if configured
  if (config.assetsDir && existsSync(config.assetsDir)) {
    cpSync(config.assetsDir, join(root, 'assets'), { recursive: true, force: true });
  }

  // 2. Render all HTML pages & Markdown mirrors
  const { pages, notFoundHtml } = buildPages(config, { cssPath, jsPath });
  for (const p of pages) {
    writeRel(root, p.file, p.html);
    writeRel(root, p.mdFile, p.markdown);
  }
  writeRel(root, '404.html', notFoundHtml);

  // 3. Generate complete agent-web-ranker Wave 2 + Wave 3 manifests
  const { files: manifestFiles, mcpRegistryServerJson } = buildManifestFiles(config, pages);
  for (const [relPath, content] of manifestFiles.entries()) {
    writeRel(root, relPath, content);
  }

  // 4. Generate self-contained Cloudflare Pages Advanced Mode _worker.js
  const workerCode = buildWorkerBundle(config, pages);
  writeRel(root, '_worker.js', workerCode);

  // 5. Optional Official MCP Registry server.json (kept outside dist unless requested)
  if (mcpOutPath) {
    const absMcp = resolve(mcpOutPath);
    mkdirSync(dirname(absMcp), { recursive: true });
    writeFileSync(absMcp, JSON.stringify(mcpRegistryServerJson, null, 2) + '\n', 'utf8');
  }

  const homeBytes = Buffer.byteLength(pages[0].html, 'utf8');
  return {
    outDir: root,
    origin: config.origin,
    domain: config.domain,
    pageCount: pages.length,
    homeBytes,
    cssPath,
    jsPath,
    cloudflareProject: config.cloudflare.projectName,
  };
}
