import { readFileSync } from 'node:fs';

const BASE_CSS = `/* agent-app-deploy core design system */
:root {
  color-scheme: light;
  --font-sans: 'Inter Tight', 'Inter', ui-sans-serif, system-ui, -apple-system, 'Segoe UI', sans-serif;
  --font-mono: 'IBM Plex Mono', ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace;

  --canvas: #fafafa;
  --surface: #ffffff;
  --surface-bar: rgba(250, 250, 250, .88);
  --surface-soft: #f3f4f6;
  --surface-code: #f4f5f8;
  --ink: #111827;
  --body: #374151;
  --muted: #4b5563;
  --faint: #6b7280;
  --line: #e5e7eb;
  --line-strong: #d1d5db;
  --edge: #c7d2fe;
  --lead: #1d4ed8;
  --lead-hover: #1e40af;
  --btn-primary-bg: #111827;
  --btn-primary-hover: #1d4ed8;
  --btn-primary-ink: #ffffff;
  --good: #0f766e;
  --good-bg: rgba(15, 118, 110, .10);
  --shadow-card: 0 1px 2px rgba(17, 24, 39, .05), 0 6px 20px rgba(17, 24, 39, .05);
  --shadow-float: 0 12px 32px rgba(17, 24, 39, .14);
  --ring: 0 0 0 3px rgba(29, 78, 216, .22);
  --grid-minor: rgba(17, 24, 39, .018);
  --grid-major: rgba(17, 24, 39, .032);
  --radius-card: 14px;
  --radius-control: 8px;
  --ease: cubic-bezier(.2, .75, .25, 1);
}

html[data-theme="dark"] {
  color-scheme: dark;
  --canvas: #0f131f;
  --surface: #171d2e;
  --surface-bar: rgba(15, 19, 31, .86);
  --surface-soft: #1f273d;
  --surface-code: #111625;
  --ink: #f1f5f9;
  --body: #d6dde8;
  --muted: #9aa7bd;
  --faint: #7c89a1;
  --line: #27314c;
  --line-strong: #39466a;
  --edge: #4c5d8a;
  --lead: #93c5fd;
  --lead-hover: #bfdbfe;
  --btn-primary-bg: #93c5fd;
  --btn-primary-hover: #bfdbfe;
  --btn-primary-ink: #0c1220;
  --good: #5eead4;
  --good-bg: rgba(94, 234, 212, .12);
  --shadow-card: inset 0 1px 0 rgba(255, 255, 255, .04), 0 10px 26px rgba(0, 0, 0, .35);
  --shadow-float: inset 0 1px 0 rgba(255, 255, 255, .06), 0 16px 40px rgba(0, 0, 0, .55);
  --ring: 0 0 0 3px rgba(147, 197, 253, .30);
  --grid-minor: rgba(255, 255, 255, .014);
  --grid-major: rgba(255, 255, 255, .024);
}

*, *::before, *::after { box-sizing: border-box; }
body {
  margin: 0;
  font-family: var(--font-sans);
  background-color: var(--canvas);
  color: var(--ink);
  line-height: 1.6;
  -webkit-font-smoothing: antialiased;
}

a { color: var(--lead); text-decoration: none; }
a:hover { color: var(--lead-hover); text-decoration: underline; }
code, pre { font-family: var(--font-mono); }
img { max-width: 100%; height: auto; display: block; }

.container {
  width: min(1140px, 100% - 32px);
  margin: 0 auto;
}

/* Skip link */
.skip-link {
  position: absolute;
  left: -9999px;
  top: 8px;
  background: var(--btn-primary-bg);
  color: var(--btn-primary-ink);
  padding: 8px 14px;
  border-radius: var(--radius-control);
  font-weight: 600;
  z-index: 200;
}
.skip-link:focus { left: 16px; }

/* Header */
.site-header {
  position: sticky;
  top: 0;
  z-index: 50;
  background: var(--canvas);
  border-bottom: 1px solid var(--line);
}
.header-inner {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  min-height: 62px;
}
.brand-wrap {
  display: inline-flex;
  align-items: center;
  gap: 10px;
  min-width: 0;
}
.brand {
  display: inline-flex;
  align-items: center;
  gap: 9px;
  color: var(--ink);
  font-weight: 700;
  font-size: 15px;
  letter-spacing: -.015em;
  text-decoration: none;
}
.brand:hover { text-decoration: none; color: var(--ink); }
.brand-logo-img {
  width: 28px;
  height: 28px;
  flex: 0 0 auto;
  display: block;
}
.brand-sep {
  width: 1px;
  height: 18px;
  background: var(--line-strong);
  flex: 0 0 auto;
}
.brand-product-tag {
  color: var(--lead);
  font-size: 12.5px;
  font-weight: 600;
  letter-spacing: .04em;
  text-transform: uppercase;
  text-decoration: none;
}
.brand-product-tag:hover { text-decoration: none; color: var(--lead-hover); }
.back-pill {
  display: flex;
  width: fit-content;
  align-items: center;
  gap: 6px;
  margin-bottom: 12px;
  font-size: 12.5px;
  font-weight: 600;
  color: var(--muted);
  text-decoration: none;
}
.back-pill:hover { color: var(--lead); text-decoration: none; }
.brand-mark {
  width: 28px;
  height: 28px;
  border-radius: 7px;
  background: var(--btn-primary-bg);
  color: var(--btn-primary-ink);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  letter-spacing: -.02em;
  flex: 0 0 auto;
}
.brand-parent {
  color: var(--faint);
  font-weight: 500;
  font-size: 13px;
  padding-left: 10px;
  border-left: 1px solid var(--line-strong);
}

.site-nav {
  display: flex;
  align-items: center;
  gap: 6px;
}
.site-nav a {
  color: var(--muted);
  font-size: 13.5px;
  font-weight: 500;
  padding: 6px 10px;
  border-radius: var(--radius-control);
  transition: background 140ms var(--ease), color 140ms var(--ease);
}
.site-nav a:hover, .site-nav a[aria-current="page"] {
  color: var(--ink);
  background: var(--surface-soft);
  text-decoration: none;
}

.header-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

/* Buttons */
.btn {
  position: relative;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 6px;
  padding: 8px 14px;
  font-size: 13.5px;
  font-weight: 600;
  line-height: 1.2;
  border-radius: var(--radius-control);
  border: 1px solid var(--line-strong);
  background: var(--surface);
  color: var(--ink);
  cursor: pointer;
  white-space: nowrap;
  text-decoration: none;
  transition: background 140ms var(--ease), border-color 140ms var(--ease), color 140ms var(--ease), transform 120ms var(--ease);
}
.btn:hover {
  background: var(--surface-soft);
  border-color: var(--edge);
  color: var(--ink);
  text-decoration: none;
}
.btn:active { transform: scale(.985); }
.btn:focus-visible { outline: none; box-shadow: var(--ring); }

.btn-primary {
  background: var(--btn-primary-bg);
  border-color: var(--btn-primary-bg);
  color: var(--btn-primary-ink);
}
.btn-primary:hover {
  background: var(--btn-primary-hover);
  border-color: var(--btn-primary-hover);
  color: var(--btn-primary-ink);
}
.btn-ghost {
  background: transparent;
  border-color: var(--line);
  color: var(--muted);
}
.btn-ghost:hover {
  background: var(--surface-soft);
  border-color: var(--line-strong);
  color: var(--ink);
}
.btn-sm { padding: 6px 10px; font-size: 12.5px; }
.btn-lg { padding: 11px 18px; font-size: 14.5px; }

.icon-btn {
  width: 34px;
  height: 34px;
  padding: 0;
}
.gh-stars {
  display: inline-flex;
  align-items: center;
  gap: 3px;
  padding-left: 6px;
  border-left: 1px solid var(--line-strong);
  font-family: var(--font-mono);
  font-size: 12px;
  font-variant-numeric: tabular-nums;
  color: var(--lead);
}
.gh-stars[hidden] { display: none; }
.icon-sun { display: none; }
html[data-theme="dark"] .icon-sun { display: block; }
html[data-theme="dark"] .icon-moon { display: none; }

/* Open in AI popover */
.open-ai-wrap { position: relative; }
.open-ai-menu {
  position: absolute;
  right: 0;
  top: calc(100% + 8px);
  min-width: 230px;
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: 12px;
  box-shadow: var(--shadow-float);
  padding: 6px;
  z-index: 80;
}
.open-ai-menu[hidden] { display: none; }
.open-ai-menu a, .open-ai-menu button {
  display: flex;
  align-items: center;
  justify-content: space-between;
  width: 100%;
  padding: 8px 10px;
  border: 0;
  background: transparent;
  color: var(--ink);
  font: 500 13px/1.3 var(--font-sans);
  border-radius: 7px;
  text-align: left;
  cursor: pointer;
  text-decoration: none;
}
.open-ai-menu a:hover, .open-ai-menu button:hover {
  background: var(--surface-soft);
  color: var(--lead);
  text-decoration: none;
}
.open-ai-divider {
  height: 1px;
  background: var(--line);
  margin: 5px 4px;
}

/* Hero */
.hero {
  padding: 58px 0 36px;
}
.hero-grid {
  display: grid;
  grid-template-columns: minmax(0, 1.02fr) minmax(0, .98fr);
  gap: 28px;
  align-items: start;
}
.hero-grid .code-card pre {
  font-size: 11.8px;
  padding: 14px 15px;
}
.hero-single {
  max-width: 820px;
}
.eyebrow {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 4px 11px;
  border-radius: 999px;
  background: var(--surface);
  border: 1px solid var(--edge);
  color: var(--lead);
  font-size: 12px;
  font-weight: 600;
  letter-spacing: .01em;
  margin-bottom: 16px;
}
.eyebrow-dot {
  width: 7px;
  height: 7px;
  border-radius: 999px;
  background: var(--good);
}
h1 {
  margin: 0 0 16px;
  font-size: clamp(32px, 4.4vw, 50px);
  line-height: 1.08;
  letter-spacing: -.03em;
  font-weight: 800;
  color: var(--ink);
}
.hero-lead {
  margin: 0 0 24px;
  font-size: 17.5px;
  line-height: 1.55;
  color: var(--body);
  max-width: 64ch;
}
.hero-cta {
  display: flex;
  flex-wrap: wrap;
  gap: 10px;
  margin-bottom: 22px;
}
.install-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: 11px;
  padding: 10px 12px 10px 14px;
  box-shadow: var(--shadow-card);
  max-width: 720px;
}
.install-bar code {
  font-size: 13px;
  color: var(--ink);
  overflow-x: auto;
  white-space: nowrap;
}
.hero-highlights {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 18px;
  margin: 18px 0 0;
  padding: 0;
  list-style: none;
  color: var(--muted);
  font-size: 13px;
}
.hero-highlights li {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  white-space: nowrap;
}
.hero-highlights li::before {
  content: "";
  width: 6px;
  height: 6px;
  border-radius: 2px;
  background: var(--lead);
}

/* Showcase frame */
.showcase-card {
  margin-top: 32px;
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-card);
  overflow: hidden;
  box-shadow: var(--shadow-card);
}
.showcase-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 14px;
  border-bottom: 1px solid var(--line);
  background: var(--surface-soft);
  font-size: 12px;
  color: var(--muted);
  font-family: var(--font-mono);
}
.showcase-dots {
  display: inline-flex;
  gap: 6px;
}
.showcase-dots span {
  width: 9px;
  height: 9px;
  border-radius: 999px;
  background: var(--line-strong);
}
.showcase-img-dark { display: none; }
html[data-theme="dark"] .showcase-img-light { display: none; }
html[data-theme="dark"] .showcase-img-dark { display: block; }

/* Stats strip */
.stats-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(200px, 1fr));
  gap: 14px;
  margin: 24px 0 0;
}
.stat-card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  padding: 18px 20px;
  box-shadow: var(--shadow-card);
}
.stat-value {
  font-size: 26px;
  font-weight: 800;
  letter-spacing: -.025em;
  color: var(--ink);
  line-height: 1.15;
}
.stat-label {
  font-size: 13px;
  font-weight: 600;
  color: var(--lead);
  margin-top: 4px;
}
.stat-detail {
  font-size: 12.5px;
  color: var(--muted);
  margin-top: 4px;
}

/* Sections */
.section {
  padding: 44px 0;
  border-top: 1px solid var(--line);
  scroll-margin-top: 76px;
}
.catalog-group {
  scroll-margin-top: 84px;
}
.section-head {
  max-width: 68ch;
  margin-bottom: 24px;
}
.section-kicker {
  font-size: 11.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: .08em;
  color: var(--lead);
  margin-bottom: 6px;
}
h2 {
  margin: 0 0 8px;
  font-size: clamp(22px, 2.8vw, 30px);
  line-height: 1.18;
  letter-spacing: -.025em;
  color: var(--ink);
}
h3 {
  margin: 0 0 8px;
  font-size: 17px;
  line-height: 1.3;
  letter-spacing: -.015em;
  color: var(--ink);
}
.section-sub {
  margin: 0;
  color: var(--muted);
  font-size: 15.5px;
}

/* Card grids */
.card-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
  gap: 16px;
}
.card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  padding: 22px;
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.card p {
  margin: 0;
  color: var(--body);
  font-size: 14.5px;
}
.card-tag {
  display: inline-flex;
  align-self: flex-start;
  padding: 2px 8px;
  border-radius: 6px;
  font-size: 11.5px;
  font-weight: 600;
  font-family: var(--font-mono);
  background: var(--surface-soft);
  color: var(--lead);
  border: 1px solid var(--line);
}

/* Code blocks */
.code-card {
  background: var(--surface);
  border: 1px solid var(--line-strong);
  border-radius: var(--radius-card);
  overflow: hidden;
  box-shadow: var(--shadow-card);
}
.code-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
  padding: 10px 14px;
  background: var(--surface-soft);
  border-bottom: 1px solid var(--line);
  font-size: 12.5px;
  font-weight: 600;
  color: var(--muted);
}
pre {
  margin: 0;
  padding: 16px;
  overflow-x: auto;
  background: var(--surface-code);
  color: var(--ink);
  font-size: 12.8px;
  line-height: 1.55;
}
.inline-code {
  background: var(--surface-soft);
  border: 1px solid var(--line);
  border-radius: 5px;
  padding: 1px 6px;
  font-size: .9em;
}

/* Tabs */
.tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
  margin-bottom: 14px;
}
.tab-btn {
  padding: 7px 12px;
  border-radius: var(--radius-control);
  border: 1px solid var(--line-strong);
  background: var(--surface);
  color: var(--muted);
  font: 600 13px/1.2 var(--font-sans);
  cursor: pointer;
}
.tab-btn[aria-selected="true"] {
  background: var(--btn-primary-bg);
  border-color: var(--btn-primary-bg);
  color: var(--btn-primary-ink);
}
.tab-panel[hidden] { display: none; }

/* Tables */
.table-wrap {
  overflow-x: auto;
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  box-shadow: var(--shadow-card);
}
table {
  width: 100%;
  border-collapse: collapse;
  font-size: 13.5px;
}
th, td {
  padding: 11px 14px;
  text-align: left;
  border-bottom: 1px solid var(--line);
}
th {
  background: var(--surface-soft);
  font-weight: 700;
  font-size: 12px;
  text-transform: uppercase;
  letter-spacing: .04em;
  color: var(--muted);
}
tr:last-child td { border-bottom: 0; }
tr.row-highlight td {
  background: var(--good-bg);
  font-weight: 600;
}
.comparison-chart {
  margin-top: 0;
  margin-bottom: 22px;
}
.table-footnote {
  margin: 12px 0 0;
  font-size: 13px;
  color: var(--muted);
}
.table-scroll {
  max-height: 410px;
  overflow-y: auto;
}
.table-scroll thead th {
  position: sticky;
  top: 0;
  z-index: 2;
}

/* Scrollable benchmark bar chart */
.bench-card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  margin-bottom: 20px;
  overflow: hidden;
}
.bench-card-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 14px 18px;
  background: var(--surface-soft);
  border-bottom: 1px solid var(--line);
}
.bench-card-title {
  font-weight: 700;
  font-size: 14.5px;
  color: var(--ink);
}
.bench-card-sub {
  font-size: 12.5px;
  color: var(--muted);
  margin-top: 2px;
}
.bench-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.bench-list {
  max-height: 452px;
  overflow-y: auto;
  padding: 16px 18px 28px;
  display: grid;
  gap: 11px;
  -webkit-mask-image: linear-gradient(to bottom, #000 0%, #000 90%, transparent 100%);
  mask-image: linear-gradient(to bottom, #000 0%, #000 90%, transparent 100%);
}
.bench-list[hidden],
.bench-table-panel[hidden] { display: none; }
.bench-table-panel {
  max-height: 416px;
  overflow: auto;
}
.bench-table-panel thead th {
  position: sticky;
  top: 0;
  z-index: 2;
}
.bench-meta {
  font-weight: 500;
  font-size: 11.5px;
  color: var(--muted);
  margin-left: 6px;
}
.bench-row-head {
  display: flex;
  align-items: baseline;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 5px;
  font-size: 13.5px;
}
.bench-name {
  font-weight: 600;
  color: var(--ink);
}
.bench-tone-peer .bench-name {
  font-weight: 500;
  color: var(--body);
}
.bench-tag {
  display: inline-block;
  margin-left: 6px;
  padding: 1px 6px;
  border-radius: 4px;
  background: var(--surface-soft);
  border: 1px solid var(--line);
  font-size: 11px;
  font-weight: 600;
  color: var(--muted);
}
.bench-val {
  font-family: var(--font-mono);
  font-size: 13px;
  font-weight: 700;
  color: var(--ink);
  white-space: nowrap;
}
.bench-tone-primary .bench-val { color: var(--lead); }
.bench-tone-safe .bench-val { color: var(--good); }
.bench-track {
  height: 11px;
  border-radius: 4px;
  background: var(--surface-soft);
  overflow: hidden;
}
.bench-fill {
  height: 100%;
  border-radius: 4px;
  background: #8b90ad;
}
.bench-tone-primary .bench-fill { background: var(--lead); }
.bench-tone-safe .bench-fill { background: var(--good); }
.bench-tone-python .bench-fill { background: #5b6cd9; }

/* Scrollable safety & bug matrix */
.matrix-card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  margin-bottom: 20px;
  overflow: hidden;
}
.matrix-legend {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 10px 18px;
  padding: 12px 16px;
  background: var(--surface-soft);
  border-bottom: 1px solid var(--line);
  font-size: 12.5px;
  color: var(--muted);
}
.matrix-head-left {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px 18px;
}
.matrix-legend-title {
  font-weight: 700;
  font-size: 14px;
  color: var(--ink);
}
.matrix-legend-items {
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
}
.matrix-scroll {
  overflow-x: auto;
}
.matrix-scroll[hidden],
.matrix-details-panel[hidden] { display: none; }
.matrix-details-panel {
  overflow-x: auto;
}
.matrix-table {
  width: 100%;
  min-width: 960px;
  border-collapse: collapse;
  font-size: 12.5px;
}
.matrix-table th,
.matrix-table td {
  padding: 8px 8px;
  text-align: center;
  border-bottom: 1px solid var(--line);
  white-space: nowrap;
}
.matrix-table thead th {
  text-transform: none;
  letter-spacing: 0;
  font-family: var(--font-mono);
  font-size: 11.5px;
  font-weight: 600;
  color: var(--muted);
}
.matrix-table thead th.mx-sticky {
  font-family: var(--font-sans);
  font-size: 11.5px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: .04em;
  background: var(--surface-soft);
  z-index: 2;
}
.matrix-table th.mx-sticky {
  position: sticky;
  left: 0;
  z-index: 1;
  text-align: left;
  text-transform: none;
  letter-spacing: 0;
  background: var(--surface);
  border-right: 1px solid var(--line);
  min-width: 230px;
  white-space: normal;
}
.matrix-table .mx-hl {
  background: rgba(36, 55, 178, .055);
}
html[data-theme="dark"] .matrix-table .mx-hl {
  background: rgba(142, 155, 240, .10);
}
.matrix-table thead th.mx-hl {
  color: var(--lead);
  font-weight: 800;
}
.mx-row-label {
  font-weight: 600;
  color: var(--ink);
  font-size: 13px;
  line-height: 1.25;
}
.mx-row-sub {
  font-size: 11.5px;
  font-weight: 400;
  color: var(--muted);
  margin-top: 2px;
  font-family: var(--font-mono);
}
.mx-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 22px;
  border-radius: 5px;
  font-size: 12.5px;
  font-weight: 800;
  cursor: default;
}
.mx-ok { background: #e2f5ec; color: #0d6b4e; }
.mx-pt { background: #fef4dd; color: #9a5b13; }
.mx-no { background: #fdecec; color: #a61d24; }
html[data-theme="dark"] .mx-ok { background: rgba(94, 240, 168, .15); color: #5ef0a8; }
html[data-theme="dark"] .mx-pt { background: rgba(252, 211, 77, .16); color: #fcd34d; }
html[data-theme="dark"] .mx-no { background: rgba(252, 165, 165, .16); color: #fca5a5; }
.status-pill {
  display: inline-block;
  padding: 2px 8px;
  border-radius: 5px;
  font-size: 12px;
  font-weight: 600;
  line-height: 1.45;
}
.status-pass {
  background: var(--good-bg);
  color: var(--good);
}
.status-fail {
  background: #fdecec;
  color: #a61d24;
}
.status-warn {
  background: #fef6e4;
  color: #9a5b13;
}
.status-info {
  background: var(--surface-soft);
  color: var(--lead);
}
html[data-theme="dark"] .status-fail {
  background: rgba(248, 113, 113, .16);
  color: #fca5a5;
}
html[data-theme="dark"] .status-warn {
  background: rgba(251, 191, 36, .16);
  color: #fcd34d;
}

/* Pricing */
.pricing-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(290px, 1fr));
  gap: 18px;
}
.price-card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  padding: 26px;
  box-shadow: var(--shadow-card);
  display: flex;
  flex-direction: column;
  gap: 14px;
}
.price-card.featured {
  border-color: var(--lead);
  box-shadow: 0 0 0 1px var(--lead), var(--shadow-card);
}
.price-amount {
  font-size: 36px;
  font-weight: 800;
  letter-spacing: -.03em;
  color: var(--ink);
  line-height: 1.1;
}
.price-period {
  font-size: 14px;
  font-weight: 500;
  color: var(--muted);
}
.check-list {
  list-style: none;
  margin: 0;
  padding: 0;
  display: flex;
  flex-direction: column;
  gap: 8px;
  font-size: 14px;
  color: var(--body);
}
.check-list li {
  padding-left: 20px;
  position: relative;
}
.check-list li::before {
  content: "+";
  position: absolute;
  left: 0;
  color: var(--good);
  font-weight: 800;
}

/* FAQ */
.faq-list {
  display: grid;
  gap: 12px;
}
details.faq-item {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  padding: 16px 20px;
  box-shadow: var(--shadow-card);
}
details.faq-item summary {
  cursor: pointer;
  font-weight: 700;
  font-size: 15px;
  color: var(--ink);
  list-style: none;
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
}
details.faq-item summary::-webkit-details-marker { display: none; }
details.faq-item summary::after {
  content: "+";
  font-family: var(--font-mono);
  color: var(--lead);
  font-size: 18px;
}
details.faq-item[open] summary::after { content: "-"; }
details.faq-item p {
  margin: 12px 0 0;
  color: var(--body);
  font-size: 14.5px;
}

/* Docs layout */
.prose-card {
  background: var(--surface);
  border: 1px solid var(--line);
  border-radius: var(--radius-card);
  padding: 26px;
  box-shadow: var(--shadow-card);
}
.prose-card + .prose-card { margin-top: 16px; }
.prose-card p { margin: 0 0 12px; color: var(--body); }
.prose-card p:last-child { margin-bottom: 0; }
.prose-card ul { margin: 8px 0 12px; padding-left: 20px; color: var(--body); }
.prose-card li { margin-bottom: 6px; }

/* Footer */
.site-footer {
  border-top: 1px solid var(--line);
  padding: 36px 0 48px;
  margin-top: 32px;
  color: var(--muted);
  font-size: 13.5px;
}
.footer-grid {
  display: flex;
  flex-wrap: wrap;
  justify-content: space-between;
  gap: 24px;
  align-items: flex-start;
}
.footer-links {
  display: flex;
  flex-wrap: wrap;
  gap: 10px 18px;
}
.footer-links a { color: var(--muted); }
.footer-links a:hover { color: var(--ink); }
.footer-meta {
  margin-top: 14px;
  font-size: 12.5px;
  color: var(--faint);
}

/* Proof card (dark editorial panel) */
.proof-card {
  background: #1a1d33;
  border: 1px solid rgba(167, 180, 255, .18);
  border-radius: var(--radius-card);
  padding: 28px 26px;
  color: #eef0fa;
}
.proof-metrics {
  margin: 0;
  display: grid;
  gap: 18px;
}
.proof-metric {
  padding-bottom: 16px;
  border-bottom: 1px solid rgba(238, 240, 250, .12);
}
.proof-metric:last-child {
  padding-bottom: 0;
  border-bottom: 0;
}
.proof-metric dt {
  font-size: 28px;
  font-weight: 700;
  line-height: 1.1;
  color: #eef0fa;
  letter-spacing: -.02em;
}
.proof-metric dd {
  margin: 4px 0 0;
  font-size: 13.5px;
  color: #a9adc8;
}

/* Catalog / Portfolio groups */
.catalog-toolbar {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-bottom: 28px;
}
.filter-pill {
  padding: 7px 14px;
  border-radius: var(--radius-control);
  border: 1px solid var(--line-strong);
  background: var(--surface);
  color: var(--muted);
  font: 600 13px/1.2 var(--font-sans);
  cursor: pointer;
}
.filter-pill[aria-pressed="true"] {
  background: var(--btn-primary-bg);
  border-color: var(--btn-primary-bg);
  color: var(--btn-primary-ink);
}
.catalog-group + .catalog-group {
  margin-top: 48px;
  padding-top: 40px;
  border-top: 1px solid var(--line);
}
.catalog-group[hidden] { display: none; }
.catalog-grid {
  grid-template-columns: repeat(2, minmax(0, 1fr));
}
@media (max-width: 760px) {
  .catalog-grid { grid-template-columns: 1fr; }
}
.catalog-card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  flex-wrap: wrap;
}
.catalog-pills {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}
.catalog-metric {
  font-family: var(--font-mono);
  font-size: 12px;
  font-weight: 600;
  color: var(--good);
  background: var(--good-bg);
  padding: 2px 8px;
  border-radius: 6px;
}
.catalog-role {
  font-size: 13px !important;
  color: var(--muted) !important;
}
.catalog-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: auto;
  padding-top: 10px;
}

/* Closing dark editorial CTA */
.closing-cta {
  background: #1a1d33;
  border: 1px solid rgba(167, 180, 255, .18);
  border-radius: var(--radius-card);
  padding: 36px 34px;
  color: #eef0fa;
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 24px;
}
.closing-cta .section-kicker { color: #a9adc8; }
.closing-cta h2 { color: #eef0fa; margin-bottom: 8px; }
.closing-cta p { margin: 0; color: #c5c9e0; max-width: 56ch; font-size: 15px; }
.closing-cta-actions {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 16px;
}
.btn-surface {
  background: #eef0fa;
  border-color: #eef0fa;
  color: #141626;
}
.btn-surface:hover {
  background: #cfd3ee;
  border-color: #cfd3ee;
  color: #141626;
}
.closing-cta-link {
  color: #a9b3f5;
  font-weight: 600;
  font-size: 14px;
}
.closing-cta-link:hover { color: #eef0fa; }

/* Rich multi-column organization footer */
.ft-top {
  display: grid;
  grid-template-columns: 1.5fr repeat(3, minmax(120px, 1fr));
  gap: 28px;
}
.ft-brand .ft-tagline {
  margin: 12px 0 0;
  max-width: 36ch;
  color: var(--muted);
  font-size: 13.5px;
}
.ft-col {
  display: flex;
  flex-direction: column;
  gap: 8px;
}
.ft-col h2 {
  font-family: var(--font-sans) !important;
  font-size: 12px;
  font-weight: 700;
  text-transform: uppercase;
  letter-spacing: .08em;
  color: var(--ink);
  margin: 0 0 6px;
}
.ft-col a {
  color: var(--muted);
  font-size: 13.5px;
  text-decoration: none;
}
.ft-col a:hover { color: var(--lead); text-decoration: none; }
.ft-wordmark-wrap {
  margin-top: 36px;
  padding-top: 24px;
  border-top: 1px solid var(--line);
  opacity: .16;
}
html[data-theme="dark"] .ft-wordmark-wrap {
  filter: invert(1);
  opacity: .14;
}
.ft-wordmark-img {
  width: 100%;
  height: auto;
  display: block;
}

@media (max-width: 860px) {
  .ft-top { grid-template-columns: 1fr 1fr; }
}
@media (max-width: 560px) {
  .ft-top { grid-template-columns: 1fr; }
}

@media (max-width: 860px) {
  .hero-grid { grid-template-columns: 1fr; }
  .brand-parent { display: none; }
  .site-nav { display: none; }
  .hero { padding-top: 34px; }
}
`;

const DATAHIPPO_THEME_CSS = `
/* Data Hippo Color Book (Light #f9f9fc paper-grid + Dusk #1a1d33 dark) */
:root {
  --canvas: #f9f9fc;
  --surface: #ffffff;
  --surface-bar: rgba(249, 249, 252, .88);
  --surface-soft: #f2f3fa;
  --surface-code: #f4f5fb;
  --ink: #141626;
  --body: #353950;
  --muted: #4a4d63;
  --faint: #686b81;
  --line: #e3e5ef;
  --line-strong: #c8cbdb;
  --edge: #cfd3ee;
  --lead: #2437b2;
  --lead-hover: #1f2d89;
  --btn-primary-bg: #141626;
  --btn-primary-hover: #2437b2;
  --btn-primary-ink: #ffffff;
  --good: #116149;
  --good-bg: rgba(17, 97, 73, .09);
  --shadow-card: 0 2px 8px rgba(20, 22, 38, .06);
  --shadow-float: 0 12px 30px rgba(20, 22, 38, .14);
  --ring: 0 0 0 3px rgba(36, 55, 178, .22);
  --grid-minor: rgba(20, 22, 38, .016);
  --grid-major: rgba(20, 22, 38, .030);
}

html[data-theme="dark"] {
  --canvas: #1a1d33;
  --surface: #232744;
  --surface-bar: rgba(21, 24, 43, .86);
  --surface-soft: #2a2e52;
  --surface-code: #15182b;
  --ink: #eef0fa;
  --body: #dde0ee;
  --muted: #b6bad6;
  --faint: #9297b8;
  --line: #32365a;
  --line-strong: #464c7d;
  --edge: #464c7d;
  --lead: #a9b3f5;
  --lead-hover: #c0c8fb;
  --btn-primary-bg: #8e9bf0;
  --btn-primary-hover: #a9b3f5;
  --btn-primary-ink: #0e0f1c;
  --good: #5ef0a8;
  --good-bg: rgba(94, 240, 168, .12);
  --shadow-card: 0 4px 14px rgba(4, 5, 16, .28);
  --shadow-float: 0 14px 34px rgba(4, 5, 16, .48);
  --ring: 0 0 0 3px rgba(142, 155, 240, .30);
  --grid-minor: rgba(241, 242, 246, .012);
  --grid-major: rgba(241, 242, 246, .022);
}

/* Dex diagonal corner-bracket hover motion on primary CTAs */
.btn-primary {
  overflow: visible;
}
.btn-primary::before,
.btn-primary::after {
  content: "";
  position: absolute;
  width: 6px;
  height: 6px;
  color: var(--lead);
  pointer-events: none;
  opacity: 0;
  transition: opacity 120ms ease, transform 180ms var(--ease);
}
.btn-primary::before {
  top: -4px;
  left: -4px;
  border-top: 1.5px solid currentColor;
  border-left: 1.5px solid currentColor;
  transform: translate(4px, 4px);
}
.btn-primary::after {
  right: -4px;
  bottom: -4px;
  border-right: 1.5px solid currentColor;
  border-bottom: 1.5px solid currentColor;
  transform: translate(-4px, -4px);
}
.btn-primary:hover::before,
.btn-primary:hover::after,
.btn-primary:focus-visible::before,
.btn-primary:focus-visible::after {
  opacity: .85;
  transform: translate(0, 0);
}
@media (prefers-reduced-motion: reduce) {
  .btn-primary::before, .btn-primary::after { transition: none; }
}
`;

export function buildStylesheet(config) {
  const parts = [BASE_CSS];
  if (config.theme === 'datahippo') {
    parts.push(DATAHIPPO_THEME_CSS);
  }
  if (config.customCssPath) {
    parts.push('\n/* Custom site CSS */\n' + readFileSync(config.customCssPath, 'utf8'));
  }
  return parts.join('\n');
}
