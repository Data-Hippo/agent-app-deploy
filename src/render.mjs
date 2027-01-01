function esc(value) {
  return String(value ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function cleanId(origin, fragment) {
  return `${origin.split('#')[0].replace(/\/+$/, '')}/#${fragment.replace(/^#/, '')}`;
}

function formatPrice(tier) {
  if (typeof tier.price === 'number') {
    const symbol = tier.priceCurrency === 'EUR' ? '€' : tier.priceCurrency === 'GBP' ? '£' : '$';
    return `${symbol}${tier.price}`;
  }
  return esc(tier.priceLabel || 'Custom');
}

function formatLocation(org) {
  return [org.locality, org.region, org.country].filter(Boolean).join(', ');
}

function buildJsonLd(config, page) {
  const origin = config.origin;
  const orgId = cleanId(origin, 'organization');
  const siteId = cleanId(origin, 'website');
  const softwareId = cleanId(origin, 'software');
  const pageUrl = `${origin}${page.path}`;
  const hasAddress = Boolean(config.organization.locality || config.organization.region || config.organization.country);

  const org = {
    '@context': 'https://schema.org',
    '@type': 'Organization',
    '@id': orgId,
    name: config.organization.name,
    legalName: config.organization.legalName,
    ...(config.alternateDomains.length ? { alternateName: config.alternateDomains } : {}),
    url: config.organization.url,
    email: config.organization.email,
    ...(hasAddress
      ? {
          address: {
            '@type': 'PostalAddress',
            ...(config.organization.locality ? { addressLocality: config.organization.locality } : {}),
            ...(config.organization.region ? { addressRegion: config.organization.region } : {}),
            ...(config.organization.country ? { addressCountry: config.organization.country } : {}),
          },
        }
      : {}),
    areaServed: config.organization.areaServed,
    ...(config.organization.sameAs.length ? { sameAs: config.organization.sameAs } : {}),
    contactPoint: {
      '@type': 'ContactPoint',
      contactType: 'technical support',
      email: config.organization.email,
      url: `${origin}/contact/`,
      availableLanguage: ['English'],
    },
    potentialAction: {
      '@type': 'ViewAction',
      name: `Explore ${config.name} documentation`,
      target: `${origin}/docs/`,
    },
    logo: {
      '@type': 'ImageObject',
      url: `${origin}/assets/favicon.svg`,
      width: 192,
      height: 192,
    },
    description: config.description,
  };

  const graph = [
    {
      '@type': 'WebPage',
      '@id': cleanId(origin, `webpage-${page.id}`),
      url: pageUrl,
      name: page.title,
      description: page.description,
      inLanguage: 'en',
      datePublished: config.datePublished,
      dateModified: config.dateModified,
      isPartOf: { '@id': siteId },
      about: { '@id': softwareId },
    },
    {
      '@type': 'WebSite',
      '@id': siteId,
      name: config.name,
      url: `${origin}/`,
      publisher: { '@id': orgId },
    },
    {
      '@type': 'SoftwareApplication',
      '@id': softwareId,
      name: config.name,
      applicationCategory: config.category,
      operatingSystem: config.operatingSystem,
      softwareVersion: config.repo.version,
      license: `https://opensource.org/licenses/${config.repo.license}`,
      url: `${origin}/`,
      ...(config.repo.url ? { codeRepository: config.repo.url } : {}),
      provider: { '@id': orgId },
    },
  ];

  if (page.id === 'home' && config.faq.length > 0) {
    graph.push({
      '@type': 'FAQPage',
      '@id': cleanId(origin, 'faq'),
      mainEntity: config.faq.map((item) => ({
        '@type': 'Question',
        name: item.q,
        acceptedAnswer: {
          '@type': 'Answer',
          text: item.a,
        },
      })),
    });
  }

  const scripts = [
    `<script type="application/ld+json">${JSON.stringify(org)}</script>`,
    `<script type="application/ld+json">${JSON.stringify({ '@context': 'https://schema.org', '@graph': graph })}</script>`,
  ];

  if (page.id === 'home' || page.id === 'pricing') {
    const pricedOffers = config.pricing.tiers
      .filter((t) => typeof t.price === 'number' && t.priceCurrency)
      .map((t) => ({
        '@type': 'Offer',
        name: t.name,
        url: `${origin}/pricing/`,
        priceCurrency: t.priceCurrency,
        price: t.price,
        availability: 'https://schema.org/InStock',
      }));

    if (pricedOffers.length > 0) {
      scripts.push(
        `<script type="application/ld+json">${JSON.stringify({
          '@context': 'https://schema.org',
          '@type': 'SoftwareApplication',
          '@id': cleanId(origin, 'offers'),
          name: config.name,
          applicationCategory: config.category,
          operatingSystem: config.operatingSystem,
          url: `${origin}/pricing/`,
          offers: pricedOffers,
        })}</script>`,
      );
    }
  }

  return scripts.join('\n  ');
}

function renderOpenInAi(config, page) {
  const mdUrl = `${config.origin}${page.mdPath}`;
  const prompt = `Read ${mdUrl} and help me evaluate and get started with ${config.name}.`;
  const q = encodeURIComponent(prompt);
  return `<div class="open-ai-wrap" data-open-ai-wrap>
          <button type="button" class="btn btn-ghost btn-sm" data-open-ai-toggle aria-haspopup="menu" aria-expanded="false" aria-controls="open-ai-menu-${page.id}">Open in AI &#8599;</button>
          <div id="open-ai-menu-${page.id}" class="open-ai-menu" role="menu" aria-label="Open this page in an AI assistant" hidden data-open-ai-menu data-open-ai-prompt="${esc(prompt)}">
            <a role="menuitem" target="_blank" rel="noopener noreferrer" href="https://chatgpt.com/?hints=search&amp;q=${q}"><span>ChatGPT</span><span>&#8599;</span></a>
            <a role="menuitem" target="_blank" rel="noopener noreferrer" href="https://claude.ai/new?q=${q}"><span>Claude</span><span>&#8599;</span></a>
            <a role="menuitem" target="_blank" rel="noopener noreferrer" data-copy-prompt="1" href="https://gemini.google.com/app"><span>Gemini (copies prompt)</span><span>&#8599;</span></a>
            <a role="menuitem" target="_blank" rel="noopener noreferrer" href="https://grok.com/?q=${q}"><span>Grok</span><span>&#8599;</span></a>
            <a role="menuitem" target="_blank" rel="noopener noreferrer" href="https://www.perplexity.ai/search?q=${q}"><span>Perplexity</span><span>&#8599;</span></a>
            <div class="open-ai-divider" role="separator"></div>
            <a role="menuitem" href="${esc(page.mdPath)}"><span>View Markdown</span><span>.md</span></a>
          </div>
        </div>`;
}

function renderHeaderBrand(config) {
  const b = config.brand;
  const mark = b.logoSrc
    ? `<img class="brand-logo-img" src="${esc(b.logoSrc)}" alt="${esc(b.logoAlt)}" width="28" height="28" decoding="async" />`
    : `<span class="brand-mark" aria-hidden="true">${esc(config.brandMark)}</span>`;

  const mainHomeAttrs = b.homeHref.startsWith('http') ? ' rel="noopener noreferrer"' : '';
  const productTagHtml = b.productTag
    ? b.productTagHref
      ? `<span class="brand-sep" aria-hidden="true"></span><a class="brand-product-tag" href="${esc(b.productTagHref)}">${esc(b.productTag)}</a>`
      : `<span class="brand-sep" aria-hidden="true"></span><span class="brand-product-tag">${esc(b.productTag)}</span>`
    : '';

  return `<div class="brand-wrap">
        <a class="brand" href="${esc(b.homeHref)}"${mainHomeAttrs}>
          ${mark}
          <span class="brand-wordmark">${esc(b.logoWordmark)}</span>
        </a>
        ${productTagHtml}
      </div>`;
}

function renderFooter(config) {
  const b = config.brand;
  const loc = formatLocation(config.organization);
  const year = new Date().getFullYear();

  if (b.footerColumns && b.footerColumns.length > 0) {
    const colsHtml = b.footerColumns
      .map(
        (col) => `<div class="ft-col">
          <h2>${esc(col.heading)}</h2>
          ${col.links
            .map((l) => {
              const ext = l.external ? ' target="_blank" rel="noopener noreferrer"' : '';
              return `<a href="${esc(l.href)}"${ext}>${esc(l.label)}</a>`;
            })
            .join('')}
        </div>`,
      )
      .join('');

    const wordmarkHtml = b.footerWordmarkSrc
      ? `<div class="ft-wordmark-wrap"><img class="ft-wordmark-img" src="${esc(b.footerWordmarkSrc)}" alt="${esc(b.footerWordmarkAlt)}" width="1140" height="168" loading="lazy" decoding="async" /></div>`
      : '';

    return `<footer class="site-footer site-footer-rich">
    <div class="container">
      <div class="ft-top">
        <div class="ft-brand">
          <a class="brand" href="${esc(b.homeHref)}">
            ${b.logoSrc ? `<img class="brand-logo-img" src="${esc(b.logoSrc)}" alt="${esc(b.logoAlt)}" width="26" height="26" loading="lazy" decoding="async" />` : `<span class="brand-mark" aria-hidden="true">${esc(config.brandMark)}</span>`}
            <span class="brand-wordmark">${esc(config.organization.name)}</span>
          </a>
          <p class="ft-tagline">${esc(b.footerTagline)}</p>
          <p class="footer-meta">&copy; ${year} ${esc(config.organization.legalName)}${loc ? ` &middot; ${esc(loc)}` : ''} &middot; ${esc(config.repo.license)}</p>
        </div>
        ${colsHtml}
      </div>
      ${wordmarkHtml}
    </div>
  </footer>`;
  }

  return `<footer class="site-footer">
    <div class="container">
      <div class="footer-grid">
        <div>
          <strong>${esc(config.name)}</strong> by <a href="${esc(config.organization.url)}">${esc(config.organization.name)}</a>
          <div class="footer-meta">
            ${esc(config.organization.legalName)}${loc ? ` &middot; ${esc(loc)}` : ''} &middot; ${esc(config.repo.license)} License
          </div>
        </div>
        <div class="footer-links" aria-label="Footer">
          <a href="/docs/">Docs</a>
          <a href="/pricing/">Pricing</a>
          <a href="/contact/">Contact</a>
          <a href="/privacy/">Privacy</a>
          <a href="/terms/">Terms</a>
          <a href="/llms.txt">llms.txt</a>
          <a href="/AGENTS.md">AGENTS.md</a>
          <a href="/feed.xml">RSS</a>
          <a href="/.well-known/mcp/server-card.json">MCP</a>
        </div>
      </div>
    </div>
  </footer>`;
}

function renderLayout(config, page, bodyHtml, assets) {
  const canonical = `${config.origin}${page.path}`;
  const mdAlternate = `${config.origin}${page.mdPath}`;
  const storageKey = config.brand.themeStorageKey || 'aad_theme';
  const navHtml = config.navLinks
    .map((link) => {
      const current = link.href === page.path ? ' aria-current="page"' : '';
      const ext = link.external ? ' target="_blank" rel="noopener noreferrer"' : '';
      return `<a href="${esc(link.href)}"${current}${ext}>${esc(link.label)}</a>`;
    })
    .join('');

  const ghRepoSlug = config.repo?.owner && config.repo?.name ? `${config.repo.owner}/${config.repo.name}` : '';
  const repoAction = config.repo.url
    ? `<a class="btn btn-sm" href="${esc(config.repo.url)}" target="_blank" rel="noopener noreferrer"><span>GitHub</span>${ghRepoSlug ? `<span class="gh-stars" data-github-stars="${esc(ghRepoSlug)}" hidden><svg width="12" height="12" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z"/></svg><span data-star-val></span></span>` : ''}<span>&#8599;</span></a>`
    : '';

  const preloadLinks = (config.brand.preloadFonts || [])
    .map((href) => `<link rel="preload" href="${esc(href)}" as="font" type="font/woff2" crossorigin />`)
    .join('\n  ');

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>${esc(page.title)}</title>
  <meta name="description" content="${esc(page.description)}" />
  <meta name="robots" content="index, follow" />
  <meta property="og:type" content="website" />
  <meta property="og:title" content="${esc(page.title)}" />
  <meta property="og:description" content="${esc(page.description)}" />
  <meta property="og:url" content="${esc(canonical)}" />
  <meta property="og:site_name" content="${esc(config.name)}" />
  <meta name="twitter:card" content="summary_large_image" />
  <meta name="twitter:title" content="${esc(page.title)}" />
  <meta name="twitter:description" content="${esc(page.description)}" />
  <link rel="icon" href="/assets/favicon.svg" type="image/svg+xml" />
  ${preloadLinks}
  <link rel="canonical" href="${esc(canonical)}" />
  <link rel="describedby" href="/AGENTS.md" type="text/markdown" title="Public agent instructions" />
  <link rel="describedby" href="/llms.txt" type="text/plain" title="Public site directory for agents" />
  <link rel="describedby" href="/.well-known/mcp/server-card.json" type="application/json" title="MCP server card" />
  <link rel="describedby" href="/.well-known/agent-card.json" type="application/json" title="A2A Agent Card" />
  <link rel="describedby" href="/.well-known/agent-skills/index.json" type="application/json" title="Agent Skills index" />
  <link rel="service-desc" href="/openapi.json" type="application/json" title="OpenAPI specification" />
  <link rel="api-catalog" href="/.well-known/api-catalog" type="application/linkset+json" />
  <link rel="ard" href="/.well-known/ard.json" type="application/json" title="Agentic Resource Discovery catalog" />
  <link rel="alternate" type="application/rss+xml" href="${esc(config.origin)}/feed.xml" title="${esc(config.name)} Releases" />
  <link rel="alternate" type="text/markdown" href="${esc(mdAlternate)}" title="Markdown" />
  <script>(function(){try{var s=localStorage.getItem(${JSON.stringify(storageKey)});var d=s?s==='dark':window.matchMedia('(prefers-color-scheme: dark)').matches;document.documentElement.dataset.theme=d?'dark':'light';}catch(e){}})();</script>
  <link rel="stylesheet" href="${esc(assets.cssPath)}" />
  ${buildJsonLd(config, page)}
</head>
<body>
  <a class="skip-link" href="#main-content">Skip to main content</a>
  <header class="site-header">
    <div class="container header-inner">
      ${renderHeaderBrand(config)}
      <nav class="site-nav" aria-label="Primary">
        ${navHtml}
      </nav>
      <div class="header-actions">
        ${renderOpenInAi(config, page)}
        ${repoAction}
        <button class="btn btn-ghost icon-btn" type="button" data-theme-toggle title="Toggle light and dark theme" aria-label="Toggle light and dark theme">
          <svg class="icon-moon" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"/></svg>
          <svg class="icon-sun" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32 1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>
        </button>
      </div>
    </div>
  </header>

  <main id="main-content">
    ${bodyHtml}
  </main>

  ${renderFooter(config)}
  <script src="${esc(assets.jsPath)}" defer></script>
</body>
</html>
`;
}

function renderPricingCards(config) {
  return `<div class="pricing-grid">
    ${config.pricing.tiers
      .map((tier) => {
        const cls = tier.featured ? 'price-card featured' : 'price-card';
        const periodHtml = tier.period ? ` <span class="price-period">/ ${esc(tier.period)}</span>` : '';
        const badgeHtml = tier.badge ? `<span class="card-tag">${esc(tier.badge)}</span>` : '';
        const ctaAttrs = tier.ctaHref?.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : '';
        const btnCls = tier.featured ? 'btn btn-primary' : 'btn';
        return `<article class="${cls}">
          ${badgeHtml}
          <h3>${esc(tier.name)}</h3>
          <div class="price-amount">${formatPrice(tier)}${periodHtml}</div>
          <p>${esc(tier.description)}</p>
          <ul class="check-list">
            ${(tier.features || []).map((f) => `<li>${esc(f)}</li>`).join('')}
          </ul>
          <div style="margin-top:auto;padding-top:8px;">
            <a class="${btnCls}" href="${esc(tier.ctaHref || '/docs/')}"${ctaAttrs}>${esc(tier.ctaLabel || 'Get started')}</a>
          </div>
        </article>`;
      })
      .join('\n    ')}
  </div>`;
}

function renderCodeBlock(title, code, lang = 'bash') {
  return `<div class="code-card">
    <div class="code-head">
      <span>${esc(title)}</span>
      <button type="button" class="btn btn-sm" data-copy-text="${esc(code)}">Copy</button>
    </div>
    <pre><code class="language-${esc(lang)}">${esc(code)}</code></pre>
  </div>`;
}

function renderCatalog(config) {
  if (!config.catalog || config.catalog.length === 0) return '';
  const filterButtons = [
    `<button type="button" class="filter-pill" data-catalog-filter="all" aria-pressed="true">All (${config.catalog.reduce((acc, g) => acc + (g.items?.length || 0), 0)})</button>`,
    ...config.catalog.map(
      (g) =>
        `<button type="button" class="filter-pill" data-catalog-filter="${esc(g.id)}" aria-pressed="false">${esc(g.tabLabel || g.title)} (${g.items?.length || 0})</button>`,
    ),
  ].join('');

  const groupsHtml = config.catalog
    .map((group) => {
      const cardsHtml = (group.items || [])
        .map((item) => {
          const pills = [item.status, item.language, item.license]
            .filter(Boolean)
            .map((p) => `<span class="card-tag">${esc(p)}</span>`)
            .join('');
          const links = [];
          if (item.siteUrl) {
            const ext = item.siteExternal ? ' target="_blank" rel="noopener noreferrer"' : '';
            links.push(`<a class="btn btn-primary btn-sm" href="${esc(item.siteUrl)}"${ext}>${esc(item.siteLabel || 'Project Site')} &#8594;</a>`);
          }
          if (item.repoUrl) {
            links.push(`<a class="btn btn-sm" href="${esc(item.repoUrl)}" target="_blank" rel="noopener noreferrer">${esc(item.repoLabel || 'GitHub')} &#8599;</a>`);
          }
          return `<article class="card catalog-card">
            <div class="catalog-card-top">
              <div class="catalog-pills">${pills}</div>
              ${item.metric ? `<span class="catalog-metric">${esc(item.metric)}</span>` : ''}
            </div>
            <h3>${esc(item.name)}</h3>
            <p>${esc(item.description)}</p>
            ${item.role ? `<p class="catalog-role"><strong>Role:</strong> ${esc(item.role)}</p>` : ''}
            ${links.length ? `<div class="catalog-actions">${links.join('')}</div>` : ''}
          </article>`;
        })
        .join('');

      const noteHtml = group.note
        ? `<div class="prose-card" style="margin-top:16px;"><p>${esc(group.note)}</p></div>`
        : '';

      return `<div class="catalog-group" id="${esc(group.id)}" data-catalog-group="${esc(group.id)}">
        <div class="section-head">
          <div class="section-kicker">${esc(group.kicker || group.title)}</div>
          <h2>${esc(group.title)}</h2>
          ${group.summary ? `<p class="section-sub">${esc(group.summary)}</p>` : ''}
        </div>
        <div class="card-grid catalog-grid">${cardsHtml}</div>
        ${noteHtml}
      </div>`;
    })
    .join('');

  return `<section class="section" id="projects" data-catalog-scope>
    <div class="container">
      <div class="catalog-toolbar" role="group" aria-label="Filter open-source projects">
        ${filterButtons}
      </div>
      ${groupsHtml}
    </div>
  </section>`;
}

function renderTableCell(rawCell) {
  const text = String(rawCell ?? '');
  const prefixes = [
    ['[PASS] ', 'status-pill status-pass'],
    ['[FAIL] ', 'status-pill status-fail'],
    ['[WARN] ', 'status-pill status-warn'],
    ['[INFO] ', 'status-pill status-info'],
  ];
  for (const [prefix, cls] of prefixes) {
    if (text.startsWith(prefix)) {
      return `<span class="${cls}">${esc(text.slice(prefix.length))}</span>`;
    }
  }
  return esc(text);
}

function stripStatusPrefix(rawCell) {
  return String(rawCell ?? '').replace(/^\[(PASS|FAIL|WARN|INFO)\]\s+/, '');
}

function renderBarChart(barChart, sectionId, tableFallbackHtml = '') {
  if (!barChart || !Array.isArray(barChart.series) || barChart.series.length === 0) return '';
  const hasTableTab = Boolean(barChart.includeTableTab && tableFallbackHtml);
  const tabs = [
    ...barChart.series.map(
      (s, i) =>
        `<button type="button" class="tab-btn btn-sm" role="tab" aria-selected="${i === 0 ? 'true' : 'false'}" data-tab-target="${esc(sectionId)}-bar-${i}">${esc(s.label)}</button>`,
    ),
    ...(hasTableTab
      ? [
          `<button type="button" class="tab-btn btn-sm" role="tab" aria-selected="false" data-tab-target="${esc(sectionId)}-bar-table">Table</button>`,
        ]
      : []),
  ];
  const tabsHtml =
    tabs.length > 1
      ? `<div class="bench-tabs" role="tablist" aria-label="Benchmark workload">${tabs.join('')}</div>`
      : '';

  const panelsHtml = barChart.series
    .map((s, i) => {
      const items = s.items || [];
      const maxVal = Math.max(...items.map((x) => Number(x.value) || 0), 1);
      const useLog = barChart.scale === 'log';
      const minLog = Math.log10(0.1);
      const maxLog = Math.log10(Math.max(maxVal, 1));
      const rowsHtml = items
        .map((item) => {
          const val = Number(item.value) || 0;
          const pct = useLog
            ? Math.max(1.5, Math.min(100, ((Math.log10(Math.max(val, 0.1)) - minLog) / (maxLog - minLog)) * 100))
            : Math.max(0.8, Math.min(100, (val / maxVal) * 100));
          const tone = item.tone || 'peer';
          return `<div class="bench-row bench-tone-${esc(tone)}">
            <div class="bench-row-head">
              <span class="bench-name">${esc(item.name)}${item.tag ? ` <span class="bench-tag">${esc(item.tag)}</span>` : ''}</span>
              <span class="bench-val">${esc(item.display || `${val.toLocaleString('en-US')} ${barChart.unit || 'MiB/s'}`)}${item.meta ? ` <span class="bench-meta">${esc(item.meta)}</span>` : ''}</span>
            </div>
            <div class="bench-track"><div class="bench-fill" style="width:${pct.toFixed(2)}%"></div></div>
          </div>`;
        })
        .join('');
      return `<div class="bench-list" data-tab-panel="${esc(sectionId)}-bar-${i}"${i === 0 ? '' : ' hidden'}>${rowsHtml}</div>`;
    })
    .join('');

  const tablePanelHtml = hasTableTab
    ? `<div class="bench-table-panel" data-tab-panel="${esc(sectionId)}-bar-table" hidden>${tableFallbackHtml}</div>`
    : '';

  return `<div class="bench-card" data-tabs>
    <div class="bench-card-head">
      <div>
        <div class="bench-card-title">${esc(barChart.title || 'Throughput')}</div>
        ${barChart.subtitle ? `<div class="bench-card-sub">${esc(barChart.subtitle)}</div>` : ''}
      </div>
      ${tabsHtml}
    </div>
    ${panelsHtml}
    ${tablePanelHtml}
  </div>`;
}

function renderMatrix(matrix, sectionId, tableFallbackHtml = '') {
  if (!matrix || !Array.isArray(matrix.columns) || !Array.isArray(matrix.rows)) return '';
  const hasTableTab = Boolean(matrix.includeTableTab && tableFallbackHtml);
  const renderCell = (cell) => {
    const obj = typeof cell === 'string' ? { state: cell } : cell || {};
    const st = obj.state || 'no';
    const tip = obj.tip ? ` title="${esc(obj.tip)}"` : '';
    const glyph = st === 'ok' ? '&#10003;' : st === 'pt' ? '~' : '&#10007;';
    const label = st === 'ok' ? 'Safe' : st === 'pt' ? 'Partial' : 'Vulnerable or missing';
    return `<span class="mx-badge mx-${esc(st)}"${tip} aria-label="${esc(obj.tip || label)}">${glyph}</span>`;
  };
  const toggleHtml = hasTableTab
    ? `<div class="bench-tabs" role="tablist" aria-label="View mode">
        <button type="button" class="tab-btn btn-sm" role="tab" aria-selected="true" data-tab-target="${esc(sectionId)}-mx-grid">${esc(matrix.gridTabLabel || 'Matrix')}</button>
        <button type="button" class="tab-btn btn-sm" role="tab" aria-selected="false" data-tab-target="${esc(sectionId)}-mx-table">${esc(matrix.tableTabLabel || 'Details')}</button>
      </div>`
    : '';
  const tablePanelHtml = hasTableTab
    ? `<div class="matrix-details-panel" data-tab-panel="${esc(sectionId)}-mx-table" hidden>${tableFallbackHtml}</div>`
    : '';
  return `<div class="matrix-card"${hasTableTab ? ' data-tabs' : ''}>
    <div class="matrix-legend">
      <div class="matrix-head-left">
        <span class="matrix-legend-title">${esc(matrix.title || 'Safety & Bug Matrix')}</span>
        <div class="matrix-legend-items">
          <span><span class="mx-badge mx-ok" aria-hidden="true">&#10003;</span> Safe</span>
          <span><span class="mx-badge mx-pt" aria-hidden="true">~</span> Partial</span>
          <span><span class="mx-badge mx-no" aria-hidden="true">&#10007;</span> Bug / Missing</span>
        </div>
      </div>
      ${toggleHtml}
    </div>
    <div class="matrix-scroll"${hasTableTab ? ` data-tab-panel="${esc(sectionId)}-mx-grid"` : ''}>
      <table class="matrix-table">
        <thead>
          <tr>
            <th class="mx-sticky">${esc(matrix.rowHeader || 'Check')}</th>
            ${matrix.columns
              .map((c, idx) => `<th${idx === 0 ? ' class="mx-hl"' : ''}>${esc(c)}</th>`)
              .join('')}
          </tr>
        </thead>
        <tbody>
          ${matrix.rows
            .map(
              (r) => `<tr>
            <th scope="row" class="mx-sticky">
              <div class="mx-row-label">${esc(r.label)}</div>
              ${r.sub ? `<div class="mx-row-sub">${esc(r.sub)}</div>` : ''}
            </th>
            ${(r.cells || [])
              .map((c, idx) => `<td${idx === 0 ? ' class="mx-hl"' : ''}>${renderCell(c)}</td>`)
              .join('')}
          </tr>`,
            )
            .join('')}
        </tbody>
      </table>
    </div>
    ${tablePanelHtml}
  </div>`;
}

function renderComparisonSection(comp, fallbackId, domain) {
  if (!comp) return '';
  const id = comp.id || fallbackId;
  const wrapCls = comp.scrollableTable ? 'table-wrap table-scroll' : 'table-wrap';
  const rawTableInner = comp.columns?.length
    ? `<table>
          <thead>
            <tr>${comp.columns.map((c) => `<th>${esc(c)}</th>`).join('')}</tr>
          </thead>
          <tbody>
            ${(comp.rows || [])
              .map(
                (row) =>
                  `<tr${row.highlight ? ' class="row-highlight"' : ''}>${row.cells.map((cell) => `<td>${renderTableCell(cell)}</td>`).join('')}</tr>`,
              )
              .join('')}
          </tbody>
        </table>`
    : '';

  const tableInCardTab = Boolean((comp.barChart?.includeTableTab || comp.matrix?.includeTableTab) && rawTableInner);
  let chartHtml = '';
  if (comp.barChart) {
    chartHtml = renderBarChart(comp.barChart, id, rawTableInner);
  } else if (comp.matrix) {
    chartHtml = renderMatrix(comp.matrix, id, rawTableInner);
  } else if (comp.chart) {
    const s = comp.chart;
    const darkImg = s.darkSrc
      ? `<img class="showcase-img-dark" src="${esc(s.darkSrc)}" alt="${esc(s.darkAlt || s.alt)}" width="${s.width || 1200}" height="${s.height || 660}" loading="lazy" decoding="async" />`
      : '';
    const lightClass = s.darkSrc ? 'showcase-img-light' : '';
    chartHtml = `<div class="showcase-card comparison-chart">
      <div class="showcase-bar">
        <span class="showcase-dots" aria-hidden="true"><span></span><span></span><span></span></span>
        <span>${esc(s.caption || domain)}</span>
      </div>
      <img${lightClass ? ` class="${lightClass}"` : ''} src="${esc(s.lightSrc)}" alt="${esc(s.alt)}" width="${s.width || 1200}" height="${s.height || 660}" loading="lazy" decoding="async" />
      ${darkImg}
    </div>`;
  }
  const tableHtml = !tableInCardTab && rawTableInner ? `<div class="${wrapCls}">${rawTableInner}</div>` : '';
  const footnoteHtml = comp.footnote
    ? `<p class="table-footnote">${esc(comp.footnote)}</p>`
    : '';
  return `<section class="section" id="${esc(id)}">
        <div class="container">
          <div class="section-head">
            <div class="section-kicker">${esc(comp.kicker || 'Benchmarks & Comparison')}</div>
            <h2>${esc(comp.title)}</h2>
            ${comp.subtitle ? `<p class="section-sub">${esc(comp.subtitle)}</p>` : ''}
          </div>
          ${chartHtml}
          ${tableHtml}
          ${footnoteHtml}
        </div>
      </section>`;
}

function renderHome(config) {
  const { hero } = config;
  const backLinkHtml = config.brand.backLink
    ? `<a class="back-pill" href="${esc(config.brand.backLink.href)}">&#8592; ${esc(config.brand.backLink.label)}</a>`
    : '';
  const secondaryCta = hero.secondaryCta
    ? `<a class="btn btn-lg" href="${esc(hero.secondaryCta.href)}"${hero.secondaryCta.external ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(hero.secondaryCta.label)}</a>`
    : '';

  const installUnderRight = Boolean(hero.installUnderPreview && hero.codePreview && hero.installCommand);
  const installBar = hero.installCommand
    ? `<div class="install-bar"${installUnderRight ? ' style="margin-top:12px;"' : ''}>
        <code>${esc(hero.installCommand)}</code>
        <button type="button" class="btn btn-sm" data-copy-text="${esc(hero.installCommand)}">Copy</button>
      </div>`
    : '';

  const highlightsHtml = hero.highlights.length
    ? `<ul class="hero-highlights">${hero.highlights.map((h) => `<li>${esc(h)}</li>`).join('')}</ul>`
    : '';

  let rightPanel = '';
  if (hero.proofCard && hero.proofCard.length > 0) {
    rightPanel = `<aside class="proof-card" aria-label="Key highlights">
      <dl class="proof-metrics">
        ${hero.proofCard
          .map(
            (m) => `<div class="proof-metric">
          <dt>${esc(m.value)}</dt>
          <dd>${esc(m.label)}</dd>
        </div>`,
          )
          .join('')}
      </dl>
    </aside>`;
  } else if (hero.codePreview) {
    rightPanel =
      renderCodeBlock(hero.codePreview.title || 'Quickstart', hero.codePreview.code, hero.codePreview.lang || 'bash') +
      (installUnderRight ? installBar : '');
  }

  const heroCopy = `<div>
    ${backLinkHtml}
    <div class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>${esc(hero.eyebrow)}</div>
    <h1>${esc(hero.heading || config.name)}</h1>
    <p class="hero-lead">${esc(hero.subhead || config.tagline)}</p>
    <div class="hero-cta">
      <a class="btn btn-primary btn-lg" href="${esc(hero.primaryCta.href)}">${esc(hero.primaryCta.label)}</a>
      ${secondaryCta}
    </div>
    ${installUnderRight ? '' : installBar}
    ${highlightsHtml}
  </div>`;

  const heroInner = rightPanel
    ? `<div class="hero-grid">${heroCopy}<div>${rightPanel}</div></div>`
    : `<div class="hero-single">${heroCopy}</div>`;

  let showcaseHtml = '';
  if (hero.screenshot) {
    const s = hero.screenshot;
    const darkImg = s.darkSrc
      ? `<img class="showcase-img-dark" src="${esc(s.darkSrc)}" alt="${esc(s.darkAlt || s.alt)}" width="${s.width || 1280}" height="${s.height || 520}" loading="eager" decoding="async" />`
      : '';
    const lightClass = s.darkSrc ? 'showcase-img-light' : '';
    showcaseHtml = `<div class="showcase-card">
      <div class="showcase-bar">
        <span class="showcase-dots" aria-hidden="true"><span></span><span></span><span></span></span>
        <span>${esc(s.caption || config.domain)}</span>
      </div>
      <img${lightClass ? ` class="${lightClass}"` : ''} src="${esc(s.lightSrc)}" alt="${esc(s.alt)}" width="${s.width || 1280}" height="${s.height || 520}" loading="eager" decoding="async" />
      ${darkImg}
    </div>`;
  }

  const statsHtml = config.stats.length
    ? `<div class="stats-grid">
        ${config.stats
          .map(
            (st) => `<div class="stat-card">
          <div class="stat-value">${esc(st.value)}</div>
          <div class="stat-label">${esc(st.label)}</div>
          ${st.detail ? `<div class="stat-detail">${esc(st.detail)}</div>` : ''}
        </div>`,
          )
          .join('')}
      </div>`
    : '';

  const catalogHtml = renderCatalog(config);

  const featuresHtml = config.features.length
    ? `<section class="section" id="features">
        <div class="container">
          <div class="section-head">
            <div class="section-kicker">${esc(config.featuresKicker || 'Capabilities')}</div>
            <h2>${esc(config.featuresHeading || 'Built for production teams and coding agents')}</h2>
            ${config.featuresSubtitle !== false ? `<p class="section-sub">${esc(config.featuresSubtitle || config.description)}</p>` : ''}
          </div>
          <div class="card-grid">
            ${config.features
              .map(
                (f) => `<article class="card">
              ${f.tag ? `<span class="card-tag">${esc(f.tag)}</span>` : ''}
              <h3>${esc(f.title)}</h3>
              <p>${esc(f.description)}</p>
            </article>`,
              )
              .join('')}
          </div>
        </div>
      </section>`
    : '';

  let quickstartHtml = '';
  if (config.quickstart.length > 0) {
    const tabs = config.quickstart
      .map(
        (q, i) =>
          `<button type="button" class="tab-btn" role="tab" aria-selected="${i === 0 ? 'true' : 'false'}" data-tab-target="qs-${i}">${esc(q.label)}</button>`,
      )
      .join('');
    const panels = config.quickstart
      .map(
        (q, i) => `<div class="tab-panel" data-tab-panel="qs-${i}"${i === 0 ? '' : ' hidden'}>
          ${q.note ? `<p class="section-sub" style="margin-bottom:12px;">${esc(q.note)}</p>` : ''}
          ${renderCodeBlock(q.title || q.label, q.code, q.lang || 'bash')}
        </div>`,
      )
      .join('');
    quickstartHtml = `<section class="section" id="quickstart">
      <div class="container" data-tabs>
        <div class="section-head">
          <div class="section-kicker">Quickstart</div>
          <h2>Up and running in minutes</h2>
          <p class="section-sub">Copy-paste commands with zero hidden setup steps.</p>
        </div>
        <div class="tabs" role="tablist" aria-label="Quickstart options">${tabs}</div>
        ${panels}
      </div>
    </section>`;
  }

  const comparisonHtml = [
    renderComparisonSection(config.comparison, 'benchmarks', config.domain),
    ...(config.comparisons || []).map((c, idx) =>
      renderComparisonSection(c, `comparison-${idx + 2}`, config.domain),
    ),
  ].join('\n');

  const architectureHtml = config.architecture
    ? `<section class="section" id="architecture">
        <div class="container">
          <div class="section-head">
            <div class="section-kicker">Architecture</div>
            <h2>${esc(config.architecture.title || 'How it fits together')}</h2>
            ${config.architecture.summary ? `<p class="section-sub">${esc(config.architecture.summary)}</p>` : ''}
          </div>
          ${renderCodeBlock(config.architecture.caption || 'System diagram', config.architecture.diagram, 'text')}
        </div>
      </section>`
    : '';

  const pricingHtml = `<section class="section" id="pricing">
      <div class="container">
        <div class="section-head">
          <div class="section-kicker">License &amp; Cost</div>
          <h2>${esc(config.pricing.headline)}</h2>
          <p class="section-sub">${esc(config.pricing.summary)}</p>
        </div>
        ${renderPricingCards(config)}
      </div>
    </section>`;

  const faqHtml = config.faq.length
    ? `<section class="section" id="faq">
        <div class="container">
          <div class="section-head">
            <div class="section-kicker">Questions</div>
            <h2>Frequently asked questions</h2>
          </div>
          <div class="faq-list">
            ${config.faq
              .map(
                (item, idx) => `<details class="faq-item"${idx === 0 ? ' open' : ''}>
              <summary>${esc(item.q)}</summary>
              <p>${esc(item.a)}</p>
            </details>`,
              )
              .join('')}
          </div>
        </div>
      </section>`
    : '';

  const closingHtml = config.closingCta
    ? `<section class="section">
        <div class="container">
          <aside class="closing-cta">
            <div>
              ${config.closingCta.kicker ? `<div class="section-kicker">${esc(config.closingCta.kicker)}</div>` : ''}
              <h2>${esc(config.closingCta.title)}</h2>
              <p>${esc(config.closingCta.body)}</p>
            </div>
            <div class="closing-cta-actions">
              <a class="btn btn-surface btn-lg" href="${esc(config.closingCta.primaryHref)}"${config.closingCta.primaryExternal ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(config.closingCta.primaryLabel)} &#8594;</a>
              ${config.closingCta.secondaryHref ? `<a class="closing-cta-link" href="${esc(config.closingCta.secondaryHref)}"${config.closingCta.secondaryExternal ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(config.closingCta.secondaryLabel)} &#8594;</a>` : ''}
            </div>
          </aside>
        </div>
      </section>`
    : '';

  return `<section class="hero">
      <div class="container">
        ${heroInner}
        ${showcaseHtml}
        ${statsHtml}
      </div>
    </section>
    ${catalogHtml}
    ${featuresHtml}
    ${quickstartHtml}
    ${comparisonHtml}
    ${architectureHtml}
    ${pricingHtml}
    ${faqHtml}
    ${closingHtml}`;
}

function renderDocs(config) {
  const mcpUrl = `${config.origin}/mcp`;
  const mcpCommands = `# Connect any MCP client to ${config.name} public documentation\nnpx -y mcp-remote ${mcpUrl}\n\n# Inspect live tools and resources\nnpx @modelcontextprotocol/inspector ${mcpUrl}`;

  const sectionsHtml = config.docsSections
    .map(
      (sec) => `<article class="prose-card" id="${esc(sec.id || sec.title.toLowerCase().replace(/[^a-z0-9]+/g, '-'))}">
        <h2>${esc(sec.title)}</h2>
        ${(sec.paragraphs || []).map((p) => `<p>${esc(p)}</p>`).join('')}
        ${sec.bullets?.length ? `<ul>${sec.bullets.map((b) => `<li>${esc(b)}</li>`).join('')}</ul>` : ''}
        ${sec.code ? renderCodeBlock(sec.codeTitle || sec.title, sec.code, sec.lang || 'bash') : ''}
      </article>`,
    )
    .join('\n');

  return `<section class="hero" style="padding-bottom:24px;">
      <div class="container hero-single">
        <div class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>Documentation</div>
        <h1>${esc(config.name)} Documentation</h1>
        <p class="hero-lead">${esc(config.tagline)} Read the quickstart, architecture, CLI reference, or query this site programmatically over MCP and HTTP.</p>
      </div>
    </section>
    <section class="section" style="padding-top:28px;">
      <div class="container">
        ${sectionsHtml}
        <article class="prose-card" id="agent-interfaces">
          <h2>Agent &amp; MCP Access</h2>
          <p>Coding agents and AI assistants can read every page as clean Markdown via <span class="inline-code">Accept: text/markdown</span>, browse <a href="/llms.txt">/llms.txt</a> and <a href="/AGENTS.md">/AGENTS.md</a>, query grounded answers at <span class="inline-code">GET ${esc(config.origin)}/ask?query=...</span>, or connect directly to the public Streamable-HTTP MCP server at <span class="inline-code">POST ${esc(mcpUrl)}</span>.</p>
          ${renderCodeBlock('Connect via MCP', mcpCommands, 'bash')}
        </article>
      </div>
    </section>`;
}

function renderPricing(config) {
  const infraHtml = config.pricing.infraNotes.length
    ? `<div class="prose-card" style="margin-top:24px;">
        <h2>Typical Self-Hosting Infrastructure Costs</h2>
        <ul>${config.pricing.infraNotes.map((n) => `<li>${esc(n)}</li>`).join('')}</ul>
      </div>`
    : '';

  const supportHtml = config.pricing.supportNote
    ? `<div class="prose-card" style="margin-top:16px;">
        <h2>Enterprise Support &amp; Custom Integrations</h2>
        <p>${esc(config.pricing.supportNote)}</p>
        <p><a class="btn" href="/contact/">Contact ${esc(config.organization.name)}</a></p>
      </div>`
    : '';

  return `<section class="hero" style="padding-bottom:24px;">
      <div class="container hero-single">
        <div class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>${esc(config.repo.license)} License</div>
        <h1>${esc(config.name)} Pricing &amp; Licensing</h1>
        <p class="hero-lead">${esc(config.pricing.summary)}</p>
      </div>
    </section>
    <section class="section" style="padding-top:28px;">
      <div class="container">
        ${renderPricingCards(config)}
        ${infraHtml}
        ${supportHtml}
      </div>
    </section>`;
}

function renderContact(config) {
  const loc = formatLocation(config.organization);
  return `<section class="hero" style="padding-bottom:24px;">
      <div class="container hero-single">
        <div class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>Maintainers &amp; Community</div>
        <h1>Contact ${esc(config.name)} Maintainers</h1>
        <p class="hero-lead">Maintained by ${esc(config.organization.legalName)}${loc ? ` in ${esc(loc)}` : ''}.</p>
      </div>
    </section>
    <section class="section" style="padding-top:28px;">
      <div class="container">
        <div class="card-grid">
          ${config.repo.issuesUrl ? `<article class="card">
            <span class="card-tag">GitHub</span>
            <h3>Bug Reports &amp; Feature Requests</h3>
            <p>Open a public issue or pull request on GitHub so other users can track fixes and releases.</p>
            <p style="margin-top:auto;"><a class="btn btn-primary" href="${esc(config.repo.issuesUrl)}" target="_blank" rel="noopener noreferrer">Open GitHub Issues &#8599;</a></p>
          </article>` : ''}
          <article class="card">
            <span class="card-tag">Email</span>
            <h3>Direct Engineering Contact</h3>
            <p>For enterprise architecture questions, open-source sponsorships, or deployment help, reach the engineering team directly.</p>
            <p style="margin-top:auto;"><a class="btn" href="mailto:${esc(config.organization.email)}">${esc(config.organization.email)}</a></p>
          </article>
          <article class="card">
            <span class="card-tag">Security</span>
            <h3>Responsible Disclosure</h3>
            <p>Report security vulnerabilities privately via email. Machine-readable policy is published at <a href="/.well-known/security.txt">/.well-known/security.txt</a>.</p>
            <p style="margin-top:auto;"><a class="btn" href="mailto:${esc(config.organization.securityEmail)}">${esc(config.organization.securityEmail)}</a></p>
          </article>
        </div>
      </div>
    </section>`;
}

function renderPrivacy(config) {
  const loc = formatLocation(config.organization);
  return `<section class="hero" style="padding-bottom:24px;">
      <div class="container hero-single">
        <div class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>Legal</div>
        <h1>Privacy Policy</h1>
        <p class="hero-lead">Last updated ${esc(config.dateModified)} for ${esc(config.origin)}.</p>
      </div>
    </section>
    <section class="section" style="padding-top:28px;">
      <div class="container">
        <article class="prose-card">
          <h2>Static Documentation Site</h2>
          <p>${esc(config.name)} (${esc(config.origin)}) is a public documentation website operated by ${esc(config.organization.legalName)}${loc ? ` (${esc(loc)})` : ''}.</p>
          <p>This website sets no advertising cookies, runs no third-party ad trackers, and requires no account login to read documentation or query the public read-only <span class="inline-code">/ask</span> and <span class="inline-code">/mcp</span> endpoints.</p>
          <h2>Local Browser Preference</h2>
          <p>If you toggle Light or Dark mode, your browser stores a single theme preference key in local storage. This value never leaves your browser.</p>
          <h2>Infrastructure Logs</h2>
          <p>Standard edge HTTP security and rate-limit logs may transiently process client IP addresses to protect public endpoints from abuse. Contact <a href="mailto:${esc(config.organization.email)}">${esc(config.organization.email)}</a> with any privacy questions.</p>
        </article>
      </div>
    </section>`;
}

function renderTerms(config) {
  return `<section class="hero" style="padding-bottom:24px;">
      <div class="container hero-single">
        <div class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>Legal</div>
        <h1>Terms of Use</h1>
        <p class="hero-lead">Last updated ${esc(config.dateModified)} for ${esc(config.origin)}.</p>
      </div>
    </section>
    <section class="section" style="padding-top:28px;">
      <div class="container">
        <article class="prose-card">
          <h2>Open-Source Software License</h2>
          <p>The ${esc(config.name)} software repository is licensed under the ${esc(config.repo.license)} License. Source code usage, modification, and redistribution are governed by the license file in the project repository.</p>
          <h2>Public Documentation &amp; Read-Only Endpoints</h2>
          <p>Public documentation, Markdown mirrors, <span class="inline-code">/ask</span>, and <span class="inline-code">/mcp</span> endpoints are provided as-is without warranty of any kind. Automated clients must respect rate limits and avoid abusive request volumes.</p>
          <h2>Contact</h2>
          <p>Questions about these terms may be sent to <a href="mailto:${esc(config.organization.email)}">${esc(config.organization.email)}</a>.</p>
        </article>
      </div>
    </section>`;
}

function renderNotFound(config) {
  return `<section class="hero">
      <div class="container hero-single">
        <div class="eyebrow"><span class="eyebrow-dot" aria-hidden="true"></span>404</div>
        <h1>Page not found</h1>
        <p class="hero-lead">The requested URL does not exist on ${esc(config.domain)}. Browse the main pages below or inspect <a href="/llms.txt">/llms.txt</a>.</p>
        <div class="hero-cta">
          <a class="btn btn-primary" href="/">Go to Overview</a>
          <a class="btn" href="/docs/">Read Docs</a>
        </div>
      </div>
    </section>`;
}

export function buildPages(config, assets) {
  const pageDefs = [
    {
      id: 'home',
      path: '/',
      file: 'index.html',
      mdPath: '/index.md',
      mdFile: 'index.md',
      title: config.title,
      description: config.description,
      body: renderHome(config),
    },
    {
      id: 'docs',
      path: '/docs/',
      file: 'docs/index.html',
      mdPath: '/docs/index.md',
      mdFile: 'docs/index.md',
      title: `${config.name} Docs: Quickstart, CLI, and MCP`,
      description: `Installation commands, architecture, CLI reference, and MCP access for ${config.name}.`,
      body: renderDocs(config),
    },
    {
      id: 'pricing',
      path: '/pricing/',
      file: 'pricing/index.html',
      mdPath: '/pricing/index.md',
      mdFile: 'pricing/index.md',
      title: `${config.name} Pricing & ${config.repo.license} License`,
      description: config.pricing.summary,
      body: renderPricing(config),
    },
    {
      id: 'contact',
      path: '/contact/',
      file: 'contact/index.html',
      mdPath: '/contact/index.md',
      mdFile: 'contact/index.md',
      title: `Contact ${config.name} Maintainers`,
      description: `GitHub issues, engineering email, and security contact for ${config.name}.`,
      body: renderContact(config),
    },
    {
      id: 'privacy',
      path: '/privacy/',
      file: 'privacy/index.html',
      mdPath: '/privacy/index.md',
      mdFile: 'privacy/index.md',
      title: `${config.name} Privacy Policy`,
      description: `Privacy policy for ${config.origin}.`,
      body: renderPrivacy(config),
    },
    {
      id: 'terms',
      path: '/terms/',
      file: 'terms/index.html',
      mdPath: '/terms/index.md',
      mdFile: 'terms/index.md',
      title: `${config.name} Terms of Use`,
      description: `Terms of use and ${config.repo.license} licensing for ${config.name}.`,
      body: renderTerms(config),
    },
  ];

  const htmlFiles = pageDefs.map((p) => ({
    ...p,
    html: renderLayout(config, p, p.body, assets),
    markdown: renderPageMarkdown(config, p),
  }));

  const notFoundHtml = renderLayout(
    config,
    {
      id: 'not-found',
      path: '/404.html',
      mdPath: '/index.md',
      title: `Page Not Found | ${config.name}`,
      description: `404 page for ${config.name}.`,
    },
    renderNotFound(config),
    assets,
  );

  return { pages: htmlFiles, notFoundHtml };
}

function renderPageMarkdown(config, page) {
  const origin = config.origin;
  const loc = formatLocation(config.organization);
  const nav = [
    '## Navigation',
    `- [Overview](${origin}/index.md)`,
    `- [Docs](${origin}/docs/index.md)`,
    `- [Pricing & License](${origin}/pricing/index.md)`,
    `- [Contact](${origin}/contact/index.md)`,
    `- [llms.txt](${origin}/llms.txt)`,
    `- [MCP Endpoint](${origin}/mcp)`,
  ].join('\n');

  if (page.id === 'home') {
    const parts = [
      `# ${config.hero.heading || config.name}`,
      '',
      `> ${config.tagline}`,
      '',
      config.description,
      '',
      config.repo.url ? `- Repository: ${config.repo.url}` : '',
      `- License: ${config.repo.license}`,
      `- Version: ${config.repo.version}`,
      config.hero.installCommand ? `\n## Quickstart\n\n\`\`\`bash\n${config.hero.installCommand}\n\`\`\`` : '',
    ].filter(Boolean);

    if (config.catalog?.length) {
      for (const group of config.catalog) {
        parts.push('', `## ${group.title}`);
        if (group.summary) parts.push('', group.summary);
        for (const item of group.items || []) {
          const link = item.siteUrl || item.repoUrl || '';
          parts.push(`- **${item.name}**${item.status ? ` (${item.status})` : ''}: ${item.description}${link ? ` (${link})` : ''}`);
        }
      }
    }
    if (config.stats.length) {
      parts.push('', '## Key Metrics');
      for (const s of config.stats) {
        parts.push(`- **${s.value}** ${s.label}${s.detail ? `: ${s.detail}` : ''}`);
      }
    }
    if (config.features.length) {
      parts.push('', '## Capabilities');
      for (const f of config.features) {
        parts.push(`- **${f.title}**: ${f.description}`);
      }
    }
    const allTables = [config.comparison, ...(config.comparisons || [])].filter(Boolean);
    for (const tbl of allTables) {
      parts.push('', `## ${tbl.title}`);
      if (tbl.subtitle) parts.push('', tbl.subtitle);
      if (tbl.columns?.length && tbl.rows?.length) {
        parts.push(
          '',
          `| ${tbl.columns.join(' | ')} |`,
          `| ${tbl.columns.map(() => '---').join(' | ')} |`,
          ...tbl.rows.map((r) => `| ${r.cells.map((c) => stripStatusPrefix(c).replace(/\|/g, '\\|')).join(' | ')} |`),
        );
      }
      if (tbl.footnote) parts.push('', tbl.footnote);
    }
    if (config.faq.length) {
      parts.push('', '## FAQ');
      for (const q of config.faq) {
        parts.push(`### ${q.q}`, '', q.a, '');
      }
    }
    parts.push('', nav, '');
    return parts.join('\n');
  }

  if (page.id === 'docs') {
    const parts = [
      `# ${config.name} Documentation`,
      '',
      `Canonical URL: ${origin}/docs/`,
      '',
    ];
    for (const sec of config.docsSections) {
      parts.push(`## ${sec.title}`, '');
      for (const p of sec.paragraphs || []) parts.push(p, '');
      for (const b of sec.bullets || []) parts.push(`- ${b}`);
      if (sec.bullets?.length) parts.push('');
      if (sec.code) {
        parts.push(`\`\`\`${sec.lang || 'bash'}`, sec.code, '```', '');
      }
    }
    parts.push(
      '## MCP & Agent Access',
      '',
      '```bash',
      `npx -y mcp-remote ${origin}/mcp`,
      `npx @modelcontextprotocol/inspector ${origin}/mcp`,
      '```',
      '',
      nav,
      '',
    );
    return parts.join('\n');
  }

  if (page.id === 'pricing') {
    const parts = [
      `# ${config.name} Pricing & Licensing`,
      '',
      config.pricing.summary,
      '',
    ];
    for (const tier of config.pricing.tiers) {
      parts.push(`## ${tier.name} (${formatPrice(tier)}${tier.period ? ` / ${tier.period}` : ''})`, '', tier.description, '');
      for (const f of tier.features || []) parts.push(`- ${f}`);
      parts.push('');
    }
    if (config.pricing.infraNotes.length) {
      parts.push('## Self-Hosting Costs', '');
      for (const n of config.pricing.infraNotes) parts.push(`- ${n}`);
      parts.push('');
    }
    parts.push(nav, '');
    return parts.join('\n');
  }

  if (page.id === 'contact') {
    return [
      `# Contact ${config.name} Maintainers`,
      '',
      `Maintained by ${config.organization.legalName}${loc ? ` (${loc})` : ''}.`,
      '',
      config.repo.issuesUrl ? `- GitHub Issues: ${config.repo.issuesUrl}` : '',
      `- Engineering Email: ${config.organization.email}`,
      `- Security Contact: ${config.organization.securityEmail}`,
      `- Security Policy: ${origin}/.well-known/security.txt`,
      '',
      nav,
      '',
    ].filter(Boolean).join('\n');
  }

  return [
    `# ${page.title}`,
    '',
    page.description,
    '',
    `Canonical URL: ${origin}${page.path}`,
    `Operator: ${config.organization.legalName}${loc ? ` (${loc})` : ''}`,
    `Contact: ${config.organization.email}`,
    '',
    nav,
    '',
  ].join('\n');
}
