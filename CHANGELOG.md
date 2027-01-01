# Changelog

All notable changes to `agent-app-deploy` are documented in this file.

The format follows [Keep a Changelog](https://keepachangelog.com/en/1.1.0/) and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [0.2.1] - 2027-01-01

### Added
- Clean npm package `files` allowlist, `publishConfig`, automated `.github/workflows/publish-npm.yml` (provenance/OIDC), and 1280x640 `docs/social-preview.png`.

## [0.2.0] - 2027-01-01

### Added
- Scrollable tabbed `barChart`, sticky-column comparison `matrix` with Matrix/Details view toggle, and `scrollableTable` components.
- `hero.installUnderPreview` layout option and responsive non-breaking hero highlight chips.
- Standardized full Apache License 2.0 text (`LICENSE`), `NOTICE` attribution, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`, GitHub issue forms, pull request template, and complete `package.json` metadata.

## [0.1.0] - 2027-01-01

### Added
- Zero-dependency Node.js 20+ ESM landing page factory compiling one `site.config.json` into lean HTML (`< 30 KB`), content-hashed CSS/JS, Markdown mirrors (`Accept: text/markdown`), `llms.txt`, `llms-full.txt`, `AGENTS.md`, `robots.txt` with `Content-Signal`, RFC 9727 `api-catalog`, OpenAPI, Agent Skills v0.2.0 with build-time SHA-256 digests, and a self-contained Cloudflare Pages `_worker.js`.
- Built-in live Streamable-HTTP MCP server (`POST /mcp` with `outputSchema`), `/ask`, `/api/stars`, and automatic `*.pages.dev` `X-Robots-Tag: noindex, nofollow`.
- Exact local preview server parity (`agent-app-deploy serve`), 1-line subdomain-to-standalone-domain graduation, coding-agent skill bundle, and reusable CI/version-guard/auto-release templates.
