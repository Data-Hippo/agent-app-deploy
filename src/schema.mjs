import { readFileSync } from 'node:fs';
import { dirname, resolve } from 'node:path';

/**
 * Load, validate, and normalize a site.config.json file.
 * Supports overriding origin/domain at build time via options.origin or SITE_ORIGIN,
 * making migration from a subdomain (project.brand.ai) to a standalone domain
 * (project.dev) a single config or flag change.
 */
export function loadSiteConfig(configPath, options = {}) {
  const absPath = resolve(configPath);
  const baseDir = dirname(absPath);
  const raw = JSON.parse(readFileSync(absPath, 'utf8'));

  const originInput = options.origin || process.env.SITE_ORIGIN || raw.origin;
  if (!originInput) {
    throw new Error(`Missing "origin" in ${absPath}`);
  }
  const parsedOrigin = new URL(originInput);
  const origin = parsedOrigin.origin;
  const domain = options.domain || parsedOrigin.hostname;

  const requiredStrings = ['slug', 'name', 'title', 'tagline', 'description'];
  for (const field of requiredStrings) {
    if (!raw[field] || typeof raw[field] !== 'string') {
      throw new Error(`Missing required string field "${field}" in ${absPath}`);
    }
  }

  const today = new Date().toISOString().slice(0, 10);
  const org = {
    name: raw.organization?.name || raw.name,
    legalName: raw.organization?.legalName || raw.organization?.name || raw.name,
    url: raw.organization?.url || origin,
    email: raw.organization?.email || raw.contactEmail || `contact@${domain}`,
    securityEmail: raw.organization?.securityEmail || raw.securityEmail || raw.organization?.email || `security@${domain}`,
    locality: raw.organization?.locality || '',
    region: raw.organization?.region || '',
    country: raw.organization?.country || '',
    areaServed: raw.organization?.areaServed || 'Worldwide',
    sameAs: Array.isArray(raw.organization?.sameAs) ? raw.organization.sameAs : [],
  };

  const repo = {
    url: raw.repo?.url || '',
    owner: raw.repo?.owner || '',
    name: raw.repo?.name || raw.slug,
    license: raw.repo?.license || 'Apache-2.0',
    version: raw.repo?.version || '0.1.0',
    releaseUrl: raw.repo?.releaseUrl || (raw.repo?.url ? `${raw.repo.url.replace(/\/+$/, '')}/releases` : ''),
    issuesUrl: raw.repo?.issuesUrl || (raw.repo?.url ? `${raw.repo.url.replace(/\/+$/, '')}/issues` : ''),
    discussionsUrl: raw.repo?.discussionsUrl || (raw.repo?.url ? `${raw.repo.url.replace(/\/+$/, '')}/discussions` : ''),
    status: raw.repo?.status || 'open-source',
  };

  const reverseDomain = domain.split('.').reverse().join('.');
  const mcpRegistryName = raw.mcpRegistryName || `${reverseDomain}/public-site`;

  const pricing = {
    headline: raw.pricing?.headline || 'Free and open source under Apache 2.0',
    summary: raw.pricing?.summary || `${raw.name} is free to use, modify, and self-host under the ${repo.license} license.`,
    tiers: Array.isArray(raw.pricing?.tiers) && raw.pricing.tiers.length > 0
      ? raw.pricing.tiers
      : [
          {
            name: 'Open Source',
            price: 0,
            priceCurrency: 'USD',
            period: 'forever',
            badge: repo.license,
            description: 'Full source code, CLI, documentation, and commercial use with zero seat fees.',
            features: [
              'Complete open-source codebase',
              'Commercial and internal team use included',
              'No telemetry lock-in or paywalled core features',
              'Community issues and pull requests on GitHub',
            ],
            ctaLabel: repo.url ? 'View on GitHub' : 'Read the docs',
            ctaHref: repo.url || '/docs/',
            featured: true,
          },
        ],
    infraNotes: Array.isArray(raw.pricing?.infraNotes) ? raw.pricing.infraNotes : [],
    supportNote: raw.pricing?.supportNote || null,
  };

  const skills = Array.isArray(raw.skills) && raw.skills.length > 0
    ? raw.skills
    : [
        {
          name: `evaluate-${raw.slug}`,
          description: `Research ${raw.name} architecture, installation, benchmarks, and docs via Markdown mirrors, /ask, or /mcp.`,
          file: `.well-known/agent-skills/evaluate-${raw.slug}/SKILL.md`,
        },
        {
          name: `install-${raw.slug}`,
          description: `Get copyable install commands, prerequisites, and quickstart verification steps for ${raw.name}.`,
          file: `.well-known/agent-skills/install-${raw.slug}/SKILL.md`,
        },
      ];

  const brand = {
    logoSrc: raw.brand?.logoSrc || null,
    logoAlt: raw.brand?.logoAlt || org.name,
    logoWordmark: raw.brand?.logoWordmark || raw.name,
    homeHref: raw.brand?.homeHref || '/',
    productTag: raw.brand?.productTag || raw.parentBrand?.label || null,
    productTagHref: raw.brand?.productTagHref || null,
    backLink: raw.brand?.backLink || null,
    themeStorageKey: raw.brand?.themeStorageKey || 'aad_theme',
    footerTagline: raw.brand?.footerTagline || raw.tagline,
    footerColumns: Array.isArray(raw.brand?.footerColumns) ? raw.brand.footerColumns : null,
    footerWordmarkSrc: raw.brand?.footerWordmarkSrc || null,
    footerWordmarkAlt: raw.brand?.footerWordmarkAlt || org.name,
    preloadFonts: Array.isArray(raw.brand?.preloadFonts) ? raw.brand.preloadFonts : [],
  };

  const normalized = {
    ...raw,
    baseDir,
    configPath: absPath,
    origin,
    domain,
    alternateDomains: Array.isArray(raw.alternateDomains) ? raw.alternateDomains : [],
    theme: raw.theme || 'minimal',
    customCssPath: raw.customCssPath ? resolve(baseDir, raw.customCssPath) : null,
    sharedAssetsDir: raw.sharedAssetsDir ? resolve(baseDir, raw.sharedAssetsDir) : null,
    assetsDir: raw.assetsDir ? resolve(baseDir, raw.assetsDir) : null,
    brandMark: raw.brandMark || raw.name.split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase(),
    parentBrand: raw.parentBrand || null,
    brand,
    category: raw.category || 'DeveloperApplication',
    operatingSystem: raw.operatingSystem || 'Linux, macOS, Windows',
    datePublished: raw.datePublished || today,
    dateModified: raw.dateModified || today,
    contentSignal: raw.contentSignal || 'search=yes, ai-input=yes, ai-train=yes',
    mcpRegistryName,
    mcpVersion: raw.mcpVersion || repo.version || '1.0.0',
    organization: org,
    repo,
    pricing,
    skills,
    hero: {
      eyebrow: raw.hero?.eyebrow || `${repo.license} Open Source`,
      heading: raw.hero?.heading || '',
      subhead: raw.hero?.subhead || '',
      installCommand: raw.hero?.installCommand || '',
      installLabel: raw.hero?.installLabel || 'Quickstart',
      installUnderPreview: Boolean(raw.hero?.installUnderPreview),
      primaryCta: raw.hero?.primaryCta || { label: 'Get Started', href: '/docs/' },
      secondaryCta: raw.hero?.secondaryCta || (repo.url ? { label: 'View on GitHub', href: repo.url, external: true } : null),
      highlights: Array.isArray(raw.hero?.highlights) ? raw.hero.highlights : [],
      screenshot: raw.hero?.screenshot || null,
      codePreview: raw.hero?.codePreview || null,
      proofCard: Array.isArray(raw.hero?.proofCard) ? raw.hero.proofCard : null,
    },
    catalog: Array.isArray(raw.catalog) ? raw.catalog : [],
    stats: Array.isArray(raw.stats) ? raw.stats : [],
    features: Array.isArray(raw.features) ? raw.features : [],
    quickstart: Array.isArray(raw.quickstart) ? raw.quickstart : [],
    architecture: raw.architecture || null,
    comparison: raw.comparison || null,
    comparisons: Array.isArray(raw.comparisons) ? raw.comparisons : [],
    closingCta: raw.closingCta || null,
    docsSections: Array.isArray(raw.docsSections) ? raw.docsSections : [],
    faq: Array.isArray(raw.faq) ? raw.faq : [],
    releases: Array.isArray(raw.releases) && raw.releases.length > 0
      ? raw.releases
      : [
          {
            version: repo.version,
            date: raw.dateModified || today,
            title: `${raw.name} v${repo.version}`,
            summary: raw.description,
            url: repo.releaseUrl || `${origin}/`,
          },
        ],
    navLinks: Array.isArray(raw.navLinks)
      ? raw.navLinks
      : [
          { label: 'Overview', href: '/' },
          { label: 'Docs', href: '/docs/' },
          { label: 'Pricing', href: '/pricing/' },
          { label: 'Contact', href: '/contact/' },
        ],
    cloudflare: {
      projectName: raw.cloudflare?.projectName || `${raw.slug}-site`,
      productionBranch: raw.cloudflare?.productionBranch || 'main',
      customDomains: Array.isArray(raw.cloudflare?.customDomains) ? raw.cloudflare.customDomains : [domain],
    },
  };

  const emDashCheck = JSON.stringify(raw);
  if (emDashCheck.includes('\u2014')) {
    throw new Error(`Found em dash (U+2014) in ${absPath}. Replace em dashes with colons, commas, or parentheses.`);
  }

  return normalized;
}
