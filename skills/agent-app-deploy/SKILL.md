---
name: agent-app-deploy
description: >-
  Generate, preview, audit, and deploy 95-100 ranked open-source project landing pages
  with built-in agent-web-ranker standards (robots.txt, direct child sitemaps, llms.txt,
  AGENTS.md, Accept: text/markdown, .well-known/* manifests with SHA-256 skill digests,
  Streamable-HTTP POST /mcp, and GET /ask) on Cloudflare Pages.
---

# Agent App Deploy

Use this skill to ship a clean, fast, AI-agent-ready landing page for any open-source project from a single `site.config.json` file.

## Workflow

1. **Create or update `site.config.json`:**
   - Start from `templates/site.config.example.json` or run `agent-app-deploy init <dir> --slug <slug> --name "<Name>" --domain <domain>`.
   - Keep `<title>` under 75 characters, avoid em dashes, and use real benchmarks, real install commands, and honest `$0` open-source licensing.
   - Start on a subdomain (for example `my-project.yourbrand.ai`) and switch to a standalone domain later by changing one line (`origin`) and rebuilding.
2. **Build locally:**
   ```bash
   node bin/agent-app-deploy.mjs build --config site.config.json --out dist
   node bin/agent-app-deploy.mjs doctor --dir dist
   ```
3. **Preview and verify locally with full edge parity:**
   ```bash
   node bin/agent-app-deploy.mjs serve --dir dist --port 4310
   ```
   Then run `agent-web-ranker`'s `audit-site.mjs` against `http://127.0.0.1:4310` and confirm `0 FAIL, 0 WARN`.
4. **Deploy to Cloudflare Pages (only after user approval):**
   ```bash
   node bin/agent-app-deploy.mjs deploy --dir dist --project <cf-pages-project>
   ```
5. **Post-deploy verification:**
   - Run `agent-web-ranker` `report.mjs` against the live production URL.
   - Submit sitemap URLs via IndexNow (`ping-indexnow.mjs`) and register the public MCP endpoint in the Official MCP Registry (`publish-mcp-registry.sh`).
