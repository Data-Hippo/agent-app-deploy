# Agent App Deploy

A zero-dependency open-source landing page factory built for 95-100 technical SEO, AI search, and AI-agent readiness scores on Cloudflare Pages.

Write one `site.config.json` file. Get a fast, lean static site plus a self-contained Cloudflare Pages `_worker.js` with every open standard from [agent-web-ranker](https://github.com/Data-Hippo/agent-web-ranker) wired in on Day 0.

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/overview-dark.svg">
  <source media="(prefers-color-scheme: light)" srcset="docs/overview-light.svg">
  <img alt="Agent App Deploy zero-dependency OSS landing page factory pipeline" src="docs/overview-light.svg" width="100%">
</picture>

## What every generated site ships with

- **Lean, fast HTML:** Under 35 KB homepage, `<h1>` within the first 4 KB of `<body>`, external content-hashed CSS and JS (`Cache-Control: public, max-age=31536000, immutable`), zero empty `alt=""` decorative `<img>` tags, Light and Dark mode toggle, and hover `fetch()` pre-warming for Safari and Chrome.
- **Full search and AI crawler readiness:** Explicit AI crawler groups and `Content-Signal` in `robots.txt`, both `sitemap-index.xml` and direct child `sitemap-0.xml`, `/feed.xml` RSS 2.0, top-level `Organization` JSON-LD plus `@graph` (`WebPage`, `WebSite`, `SoftwareApplication`, `FAQPage`), and valid priced `Offer` schema.
- **Markdown and agent discovery:** `/llms.txt`, `/llms-full.txt`, `/site.md`, `/AGENTS.md`, lowercase `/agents.md`, per-page `.md` mirrors, HTTP `Accept: text/markdown` content negotiation with canonical `Link` headers, and an "Open in AI" menu (ChatGPT, Claude, Gemini, Grok, Perplexity).
- **Live edge MCP and grounded Q&A:** Self-contained Cloudflare Pages `_worker.js` serving Streamable-HTTP `POST /mcp` (`2025-06-18` and `2025-03-26`, `outputSchema` on every tool, 8 KB body cap, rate limiting), `GET /ask?query=...`, RFC 9727 `/.well-known/api-catalog`, `/openapi.json`, `/.well-known/ard.json`, `/.well-known/mcp/server-card.json`, `/.well-known/agent-card.json`, and Agent Skills v0.2.0 with build-verified SHA-256 digests.
- **Preview safety and domain portability:** Automatic `X-Robots-Tag: noindex, nofollow` on `*.pages.dev` preview hosts. Start on a project subdomain (`project.yourbrand.ai`) and graduate to a standalone domain (`project.dev`) by changing one field (`origin`) and rebuilding.

## Quickstart (Zero Dependencies, Node 20+)

```bash
# 1. Scaffold a new project site config
node bin/agent-app-deploy.mjs init ./my-site --slug my-tool --name "My Tool" --domain my-tool.example.com

# 2. Build static HTML, Markdown mirrors, .well-known/* manifests, and _worker.js
node bin/agent-app-deploy.mjs build --config ./my-site/site.config.json --out ./my-site/dist

# 3. Verify all built artifacts
node bin/agent-app-deploy.mjs doctor --dir ./my-site/dist

# 4. Preview locally with full _worker.js (/mcp, /ask, text/markdown) parity
node bin/agent-app-deploy.mjs serve --dir ./my-site/dist --port 4310
```

## Deploy to Cloudflare Pages

```bash
node bin/agent-app-deploy.mjs deploy --dir ./my-site/dist --project my-tool-site
```

Because `dist/_worker.js` is self-contained, `wrangler pages deploy` works from any working directory with no extra `functions/` folder wiring.

## Switching from a subdomain to a dedicated domain

1. Update `"origin": "https://mytool.dev"` in `site.config.json` (or pass `--origin https://mytool.dev` at build time).
2. Optional: list the old subdomain in `"alternateDomains": ["my-tool.yourbrand.ai"]` so JSON-LD `Organization.alternateName` preserves brand continuity.
3. Rebuild and deploy, then attach the custom domain in Cloudflare Pages.

## Themes

Set `"theme"` in `site.config.json`:

- `"minimal"` (default): neutral light and dark open-source theme.
- `"datahippo"`: paper-grid light mode (`#f9f9fc` canvas, `#2437b2` cobalt lead) and Dusk dark mode (`#1a1d33`).
- `"customCssPath"`: optional path to your own CSS token overrides.

## Running tests

```bash
npm test
```

## License

Apache License 2.0. See [LICENSE](LICENSE).
