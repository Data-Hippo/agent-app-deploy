#!/usr/bin/env node
import { spawnSync } from 'node:child_process';
import { existsSync, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { buildSite } from '../src/build.mjs';
import { startPreviewServer } from '../src/serve.mjs';

const __dirname = dirname(fileURLToPath(import.meta.url));
const pkgRoot = resolve(__dirname, '..');

const args = process.argv.slice(2);
const cmd = args[0];

function flag(name, fallback = null) {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] && !args[i + 1].startsWith('--') ? args[i + 1] : fallback;
}
function hasFlag(name) {
  return args.includes(name);
}

function usage() {
  console.log(`agent-app-deploy - Zero-dependency OSS site factory for Cloudflare Pages

Commands:
  init <dir> [--slug my-project] [--name "My Project"] [--domain my-project.example.com]
      Scaffold a new project site.config.json ready for build and deploy.

  build --config <site.config.json> --out <dist> [--origin https://custom.dev] [--mcp-out server.json]
      Build lean HTML, Markdown mirrors, .well-known/* manifests, and Cloudflare Pages _worker.js.

  serve --dir <dist> [--port 4310] [--host 127.0.0.1]
      Run the built site and _worker.js locally with full /mcp, /ask, and text/markdown parity.

  deploy --dir <dist> --project <cf-pages-project> [--branch main] [--dry-run]
      Deploy the built output to Cloudflare Pages via Wrangler.

  doctor --dir <dist>
      Verify built HTML size, zero em dashes, _worker.js, and .well-known/* presence.
`);
}

if (!cmd || cmd === '-h' || cmd === '--help') {
  usage();
  process.exit(0);
}

if (cmd === 'init') {
  const target = args[1] && !args[1].startsWith('--') ? resolve(args[1]) : resolve('.');
  const slug = flag('--slug', 'my-oss-project');
  const name = flag('--name', 'My OSS Project');
  const domain = flag('--domain', `${slug}.example.com`);
  mkdirSync(target, { recursive: true });
  const example = JSON.parse(readFileSync(join(pkgRoot, 'templates/site.config.example.json'), 'utf8'));
  example.slug = slug;
  example.name = name;
  example.domain = domain;
  example.origin = `https://${domain}`;
  example.title = `${name} | Open-Source Tooling`;
  example.cloudflare.projectName = `${slug}-site`;
  const outConfig = join(target, 'site.config.json');
  writeFileSync(outConfig, JSON.stringify(example, null, 2) + '\n', 'utf8');
  console.log(`Created ${outConfig}`);
  console.log(`Next: agent-app-deploy build --config ${outConfig} --out ${join(target, 'dist')}`);
  process.exit(0);
}

if (cmd === 'build') {
  const configPath = flag('--config', 'site.config.json');
  const outDir = flag('--out', 'dist');
  const origin = flag('--origin');
  const domain = flag('--domain');
  const mcpOutPath = flag('--mcp-out');
  const res = buildSite({ configPath, outDir, origin, domain, mcpOutPath });
  console.log(`Built ${res.origin} -> ${res.outDir}`);
  console.log(`  Pages: ${res.pageCount} | Home HTML: ${(res.homeBytes / 1024).toFixed(1)} KB | CSS: ${res.cssPath}`);
  process.exit(0);
}

if (cmd === 'serve') {
  const dir = flag('--dir', 'dist');
  const port = Number(flag('--port', '4310'));
  const host = flag('--host', '127.0.0.1');
  const srv = await startPreviewServer({ dir, port, host });
  console.log(`Preview live at ${srv.url} (serving ${resolve(dir)} via _worker.js)`);
  process.on('SIGINT', async () => {
    await srv.close();
    process.exit(0);
  });
} else if (cmd === 'deploy') {
  const dir = resolve(flag('--dir', 'dist'));
  const project = flag('--project');
  const branch = flag('--branch', 'main');
  const dryRun = hasFlag('--dry-run');
  if (!project) {
    console.error('Missing required --project <cloudflare-pages-project-name>');
    process.exit(2);
  }
  if (!existsSync(join(dir, '_worker.js'))) {
    console.error(`Missing _worker.js in ${dir}. Run build first.`);
    process.exit(2);
  }
  const wranglerArgs = ['wrangler', 'pages', 'deploy', dir, '--project-name', project, '--branch', branch];
  if (dryRun) {
    console.log(`[dry-run] npx ${wranglerArgs.join(' ')}`);
    process.exit(0);
  }
  const proc = spawnSync('npx', wranglerArgs, { stdio: 'inherit' });
  process.exit(proc.status ?? 1);
} else if (cmd === 'doctor') {
  const dir = resolve(flag('--dir', 'dist'));
  const required = [
    'index.html',
    'docs/index.html',
    'pricing/index.html',
    'contact/index.html',
    'privacy/index.html',
    'terms/index.html',
    '_worker.js',
    '_headers',
    'robots.txt',
    'sitemap-index.xml',
    'sitemap-0.xml',
    'feed.xml',
    'llms.txt',
    'llms-full.txt',
    'site.md',
    'AGENTS.md',
    'openapi.json',
    '.well-known/security.txt',
    '.well-known/api-catalog',
    '.well-known/ard.json',
    '.well-known/ai-catalog.json',
    '.well-known/mcp/server-card.json',
    '.well-known/mcp.json',
    '.well-known/agent-card.json',
    '.well-known/agent.json',
    '.well-known/agent-skills/index.json',
  ];
  let failures = 0;
  for (const rel of required) {
    if (!existsSync(join(dir, rel))) {
      console.error(`[FAIL] missing ${rel}`);
      failures++;
    }
  }
  const home = existsSync(join(dir, 'index.html')) ? readFileSync(join(dir, 'index.html'), 'utf8') : '';
  const kb = Buffer.byteLength(home, 'utf8') / 1024;
  if (kb > 250) {
    console.error(`[FAIL] index.html too large (${kb.toFixed(1)} KB > 250 KB)`);
    failures++;
  }
  if (home.includes('\u2014')) {
    console.error('[FAIL] index.html contains em dash (U+2014)');
    failures++;
  }
  if (failures === 0) {
    console.log(`[PASS] ${dir} passed all ${required.length} artifact checks (index.html ${kb.toFixed(1)} KB)`);
    process.exit(0);
  }
  process.exit(1);
} else {
  console.error(`Unknown command: ${cmd}`);
  usage();
  process.exit(2);
}
