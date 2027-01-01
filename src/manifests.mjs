import { createHash } from 'node:crypto';

function xmlEsc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

export function buildManifestFiles(config, pages) {
  const files = new Map();
  const origin = config.origin;
  const mcpUrl = `${origin}/mcp`;
  const askUrl = `${origin}/ask`;
  const openapiUrl = `${origin}/openapi.json`;
  const feedUrl = `${origin}/feed.xml`;
  const logoUrl = `${origin}/assets/favicon.svg`;
  const registryName = config.mcpRegistryName;
  const slug = config.domain.replace(/[^a-z0-9]+/gi, '-').toLowerCase();

  // 1. robots.txt (explicit AI crawlers + Content-Signal + both sitemap-index.xml & sitemap-0.xml)
  const crawlers = [
    'Googlebot', 'Bingbot', 'OAI-SearchBot', 'ChatGPT-User', 'GPTBot',
    'Claude-SearchBot', 'Claude-User', 'ClaudeBot',
    'PerplexityBot', 'Perplexity-User', 'Google-Extended', 'Applebot-Extended', 'CCBot',
  ];
  files.set(
    'robots.txt',
    [
      `# Public crawler policy for ${origin}`,
      `# Agent directory: ${origin}/llms.txt`,
      `# Agent instructions: ${origin}/AGENTS.md`,
      '',
      'User-agent: *',
      'Allow: /',
      `Content-Signal: ${config.contentSignal}`,
      '',
      ...crawlers.flatMap((ua) => [`User-agent: ${ua}`, 'Allow: /', '']),
      `Sitemap: ${origin}/sitemap-index.xml`,
      `Sitemap: ${origin}/sitemap-0.xml`,
      '',
    ].join('\n'),
  );

  // 2. sitemap-0.xml & sitemap-index.xml
  const urlEntries = pages
    .map(
      (p) => `  <url>\n    <loc>${xmlEsc(`${origin}${p.path}`)}</loc>\n    <lastmod>${xmlEsc(config.dateModified)}</lastmod>\n  </url>`,
    )
    .join('\n');

  files.set(
    'sitemap-0.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urlEntries}\n</urlset>\n`,
  );
  files.set(
    'sitemap-index.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<sitemapindex xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <sitemap>\n    <loc>${xmlEsc(`${origin}/sitemap-0.xml`)}</loc>\n    <lastmod>${xmlEsc(config.dateModified)}</lastmod>\n  </sitemap>\n</sitemapindex>\n`,
  );

  // 3. feed.xml (RSS 2.0)
  const rssItems = config.releases
    .map((rel) => {
      const pubDate = new Date(`${rel.date}T12:00:00Z`).toUTCString();
      return `    <item>\n      <title>${xmlEsc(rel.title)}</title>\n      <link>${xmlEsc(rel.url || `${origin}/`)}</link>\n      <guid isPermaLink="false">${xmlEsc(`${origin}#release-${rel.version}`)}</guid>\n      <pubDate>${xmlEsc(pubDate)}</pubDate>\n      <description>${xmlEsc(rel.summary)}</description>\n    </item>`;
    })
    .join('\n');
  files.set(
    'feed.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom">\n  <channel>\n    <title>${xmlEsc(config.name)} Releases</title>\n    <link>${xmlEsc(`${origin}/`)}</link>\n    <description>${xmlEsc(config.description)}</description>\n    <language>en-us</language>\n    <atom:link href="${xmlEsc(feedUrl)}" rel="self" type="application/rss+xml" />\n${rssItems}\n  </channel>\n</rss>\n`,
  );

  // 4. .well-known/security.txt (RFC 9116)
  const expires = new Date(Date.now() + 365 * 86400_000).toISOString().replace(/\.\d{3}Z$/, 'Z');
  files.set(
    '.well-known/security.txt',
    [
      `Contact: mailto:${config.organization.securityEmail}`,
      `Expires: ${expires}`,
      'Preferred-Languages: en',
      `Canonical: ${origin}/.well-known/security.txt`,
      '',
    ].join('\n'),
  );

  // 5. Agent Skills v0.2.0 with build-verified SHA-256 digests
  const skillIndexEntries = config.skills.map((skill) => {
    const content = [
      '---',
      `name: ${skill.name}`,
      `description: ${skill.description}`,
      '---',
      '',
      `# ${skill.name}`,
      '',
      `Canonical site: ${origin}`,
      config.repo.url ? `Repository: ${config.repo.url}` : '',
      '',
      skill.description,
      '',
      '## Recommended endpoints',
      `- Site directory: \`${origin}/llms.txt\``,
      `- Full Markdown bundle: \`${origin}/site.md\``,
      `- Grounded Q&A: \`GET ${askUrl}?query=...\``,
      `- Streamable HTTP MCP: \`POST ${mcpUrl}\``,
      '',
    ]
      .filter((line) => line !== '')
      .join('\n') + '\n';

    const relPath = skill.file.replace(/^\/+/, '');
    files.set(relPath, content);
    const digest = `sha256:${createHash('sha256').update(content, 'utf8').digest('hex')}`;
    return {
      name: skill.name,
      type: 'skill-md',
      description: skill.description,
      url: `${origin}/${relPath}`,
      digest,
    };
  });

  files.set(
    '.well-known/agent-skills/index.json',
    JSON.stringify(
      {
        $schema: 'https://schemas.agentskills.io/discovery/0.2.0/schema.json',
        version: '0.2.0',
        site: origin,
        skills: skillIndexEntries,
      },
      null,
      2,
    ) + '\n',
  );

  // 6. MCP Server Card v1.0 (.well-known/mcp/server-card.json & .well-known/mcp.json)
  const toolsSummary = [
    {
      name: 'ask_docs',
      description: `Answer technical questions about ${config.name} strictly from published documentation.`,
      readOnly: true,
    },
    {
      name: 'list_pages',
      description: `List all canonical HTML and Markdown pages on ${config.domain}.`,
      readOnly: true,
    },
    {
      name: 'get_install_commands',
      description: `Return copyable installation and quickstart commands for ${config.name}.`,
      readOnly: true,
    },
  ];

  const serverCard = {
    $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
    schemaVersion: '1.0',
    name: registryName,
    title: `${config.name} Public Documentation MCP Server`,
    description: config.description,
    version: config.mcpVersion,
    serverInfo: {
      name: registryName,
      title: `${config.name} Public Documentation MCP Server`,
      version: config.mcpVersion,
      websiteUrl: origin,
    },
    protocolVersion: '2025-06-18',
    protocolVersions: ['2025-06-18', '2025-03-26'],
    site: `${origin}/`,
    url: mcpUrl,
    endpoint: mcpUrl,
    transport: 'streamable-http',
    remotes: [{ type: 'streamable-http', url: mcpUrl }],
    auth: { type: 'none', required: false },
    authentication: { required: false, type: 'none' },
    registry: {
      name: registryName,
      url: `https://registry.modelcontextprotocol.io/v0/servers?search=${encodeURIComponent(registryName.split('/')[0])}`,
    },
    docs: `${origin}/docs/`,
    documentation: `${origin}/AGENTS.md`,
    documentationUrl: `${origin}/AGENTS.md`,
    iconUrl: logoUrl,
    capabilities: { tools: true, resources: true, prompts: false },
    tools: toolsSummary,
    resources: [`${origin}/llms.txt`, `${origin}/AGENTS.md`, `${origin}/site.md`],
  };
  files.set('.well-known/mcp/server-card.json', JSON.stringify(serverCard, null, 2) + '\n');

  const mcpJson = {
    $schema: 'https://static.modelcontextprotocol.io/schemas/v1/server-card.schema.json',
    schemaVersion: '1.0',
    name: registryName,
    title: serverCard.title,
    version: config.mcpVersion,
    serverInfo: serverCard.serverInfo,
    protocolVersion: '2025-06-18',
    protocolVersions: ['2025-06-18', '2025-03-26'],
    mcp_endpoint: mcpUrl,
    endpoint: mcpUrl,
    transport: 'streamable-http',
    remotes: [{ type: 'streamable-http', url: mcpUrl }],
    server_card: `${origin}/.well-known/mcp/server-card.json`,
    auth: { type: 'none', required: false },
    authRequired: false,
    documentation: `${origin}/AGENTS.md`,
    documentationUrl: `${origin}/AGENTS.md`,
  };
  files.set('.well-known/mcp.json', JSON.stringify(mcpJson, null, 2) + '\n');

  // 7. A2A Agent Card (.well-known/agent-card.json & .well-known/agent.json)
  const agentCard = {
    name: `${config.name} Documentation Assistant`,
    description: config.description,
    url: mcpUrl,
    version: config.mcpVersion,
    provider: { organization: config.organization.legalName, url: config.organization.url },
    documentationUrl: `${origin}/AGENTS.md`,
    capabilities: { streaming: false, pushNotifications: false, stateTransitionHistory: false },
    defaultInputModes: ['text/plain', 'application/json'],
    defaultOutputModes: ['text/plain', 'application/json', 'text/markdown'],
    skills: skillIndexEntries.map((s) => ({
      id: s.name,
      name: s.name,
      description: s.description,
      tags: ['open-source', 'documentation'],
    })),
  };
  files.set('.well-known/agent-card.json', JSON.stringify(agentCard, null, 2) + '\n');
  files.set('.well-known/agent.json', JSON.stringify(agentCard, null, 2) + '\n');

  // 8. RFC 9727 .well-known/api-catalog
  const apiCatalog = {
    linkset: [
      {
        anchor: `${origin}/`,
        'service-desc': [{ href: openapiUrl, type: 'application/openapi+json' }],
        'service-doc': [{ href: `${origin}/docs/`, type: 'text/html' }],
        describedby: [
          { href: `${origin}/.well-known/mcp/server-card.json`, type: 'application/json' },
          { href: `${origin}/llms.txt`, type: 'text/plain' },
        ],
      },
    ],
  };
  files.set('.well-known/api-catalog', JSON.stringify(apiCatalog, null, 2) + '\n');

  // 9. OpenAPI 3.1.0 (/openapi.json)
  const openapi = {
    openapi: '3.1.0',
    info: {
      title: `${config.name} Public Documentation API`,
      version: config.mcpVersion,
      description: `Read-only public documentation Q&A and MCP endpoints for ${config.name}.`,
      license: { name: config.repo.license },
      contact: { email: config.organization.email, url: `${origin}/contact/` },
    },
    servers: [{ url: origin }],
    paths: {
      '/ask': {
        get: {
          operationId: 'askDocs',
          summary: `Query grounded documentation facts for ${config.name}`,
          parameters: [
            {
              name: 'query',
              in: 'query',
              required: true,
              schema: { type: 'string', minLength: 1, maxLength: 300 },
              description: 'Question about installation, architecture, features, benchmarks, or licensing.',
            },
          ],
          responses: {
            '200': {
              description: 'Grounded response with source URLs',
              content: {
                'application/json': {
                  schema: {
                    type: 'object',
                    properties: {
                      answered: { type: 'boolean' },
                      query: { type: 'string' },
                      answer: { type: 'string' },
                      passages: {
                        type: 'array',
                        items: {
                          type: 'object',
                          properties: {
                            title: { type: 'string' },
                            text: { type: 'string' },
                            url: { type: 'string' },
                          },
                        },
                      },
                    },
                    required: ['answered', 'query', 'passages'],
                  },
                },
              },
            },
          },
        },
      },
      '/mcp': {
        post: {
          operationId: 'mcpJsonRpc',
          summary: 'Streamable-HTTP Model Context Protocol endpoint (JSON-RPC 2.0)',
          requestBody: {
            required: true,
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    jsonrpc: { type: 'string', enum: ['2.0'] },
                    id: { type: ['string', 'number', 'null'] },
                    method: { type: 'string' },
                    params: { type: 'object' },
                  },
                  required: ['jsonrpc', 'method'],
                },
              },
            },
          },
          responses: {
            '200': { description: 'JSON-RPC 2.0 response' },
          },
        },
      },
    },
  };
  files.set('openapi.json', JSON.stringify(openapi, null, 2) + '\n');

  // 10. .well-known/ard.json & .well-known/ai-catalog.json
  const entries = [
    {
      '@context': 'https://agenticresourcediscovery.org/context/v1',
      id: `${slug}-mcp-server`,
      identifier: `urn:air:${config.domain}:public-site:mcp-server`,
      name: `${config.name} Public MCP Server`,
      displayName: `${config.name} Public MCP Server`,
      mediaType: 'application/mcp-server-card+json',
      type: 'application/mcp-server-card+json',
      url: `${origin}/.well-known/mcp/server-card.json`,
      description: `Streamable HTTP MCP server (${registryName}) at ${mcpUrl}.`,
    },
    {
      '@context': 'https://agenticresourcediscovery.org/context/v1',
      id: `${slug}-openapi`,
      identifier: `urn:air:${config.domain}:public-site:openapi`,
      name: `${config.name} OpenAPI 3.1`,
      displayName: `${config.name} OpenAPI 3.1`,
      mediaType: 'application/openapi+json',
      type: 'application/openapi+json',
      url: openapiUrl,
      description: 'OpenAPI 3.1.0 specification for public documentation endpoints.',
    },
    {
      '@context': 'https://agenticresourcediscovery.org/context/v1',
      id: `${slug}-api-catalog`,
      identifier: `urn:air:${config.domain}:public-site:api-catalog`,
      name: 'API Catalog (RFC 9727)',
      displayName: 'API Catalog (RFC 9727)',
      mediaType: 'application/linkset+json',
      type: 'application/linkset+json',
      url: `${origin}/.well-known/api-catalog`,
      description: 'RFC 9727 linkset catalog for public APIs.',
    },
    {
      '@context': 'https://agenticresourcediscovery.org/context/v1',
      id: `${slug}-ask`,
      identifier: `urn:air:${config.domain}:public-site:ask`,
      name: 'Grounded Public Q&A Endpoint',
      displayName: 'Grounded Public Q&A Endpoint',
      mediaType: 'application/json',
      type: 'application/json',
      url: askUrl,
      description: 'HTTP GET endpoint (?query=...) returning grounded project answers.',
    },
    {
      '@context': 'https://agenticresourcediscovery.org/context/v1',
      id: `${slug}-agent-card`,
      identifier: `urn:air:${config.domain}:public-site:agent-card`,
      name: 'A2A Agent Card',
      displayName: 'A2A Agent Card',
      mediaType: 'application/json',
      type: 'application/json',
      url: `${origin}/.well-known/agent-card.json`,
      description: 'Agent-to-Agent discovery card.',
    },
    {
      '@context': 'https://agenticresourcediscovery.org/context/v1',
      id: `${slug}-agent-skills`,
      identifier: `urn:air:${config.domain}:public-site:agent-skills`,
      name: 'Agent Skills Index',
      displayName: 'Agent Skills Index',
      mediaType: 'application/json',
      type: 'application/json',
      url: `${origin}/.well-known/agent-skills/index.json`,
      description: 'Agent Skills Discovery v0.2.0 index with SHA-256 digests.',
    },
    {
      '@context': 'https://agenticresourcediscovery.org/context/v1',
      id: `${slug}-llms-txt`,
      identifier: `urn:air:${config.domain}:public-site:llms-txt`,
      name: 'Site Directory (llms.txt)',
      displayName: 'Site Directory (llms.txt)',
      mediaType: 'text/plain',
      type: 'text/plain',
      url: `${origin}/llms.txt`,
      description: 'Structured directory of public pages and Markdown mirrors.',
    },
    {
      '@context': 'https://agenticresourcediscovery.org/context/v1',
      id: `${slug}-agents-md`,
      identifier: `urn:air:${config.domain}:public-site:agents-md`,
      name: 'Public Agent Instructions (AGENTS.md)',
      displayName: 'Public Agent Instructions (AGENTS.md)',
      mediaType: 'text/markdown',
      type: 'text/markdown',
      url: `${origin}/AGENTS.md`,
      description: 'Operating instructions for automated agents.',
    },
    {
      '@context': 'https://agenticresourcediscovery.org/context/v1',
      id: `${slug}-rss`,
      identifier: `urn:air:${config.domain}:public-site:rss`,
      name: 'Releases RSS Feed',
      displayName: 'Releases RSS Feed',
      mediaType: 'application/rss+xml',
      type: 'application/rss+xml',
      url: feedUrl,
      description: 'RSS 2.0 feed of project releases.',
    },
  ];

  const ardDoc = {
    specVersion: '1.0',
    version: '1.0',
    site: origin,
    name: config.name,
    description: config.description,
    contact: `mailto:${config.organization.email}`,
    security: `${origin}/.well-known/security.txt`,
    host: {
      displayName: config.name,
      documentationUrl: `${origin}/llms.txt`,
      logoUrl,
    },
    entries,
  };
  files.set('.well-known/ard.json', JSON.stringify(ardDoc, null, 2) + '\n');
  files.set(
    '.well-known/ai-catalog.json',
    JSON.stringify(
      {
        ...ardDoc,
        registryName,
        entries: entries.map(({ id, name, mediaType, url, description }) => ({ id, name, mediaType, url, description })),
      },
      null,
      2,
    ) + '\n',
  );

  // 11. llms.txt, AGENTS.md, site.md, llms-full.txt
  const llmsTxt = [
    `# ${config.name}`,
    '',
    `> ${config.tagline}`,
    '',
    `${config.description}`,
    '',
    config.repo.url ? `Source repository: ${config.repo.url} (${config.repo.license})` : '',
    `Maintainer: ${config.organization.legalName} (${config.organization.locality}, ${config.organization.region}, ${config.organization.country})`,
    '',
    '## Key pages',
    ...pages.map((p) => `- [${p.title}](${origin}${p.path}) ([Markdown](${origin}${p.mdPath}))`),
    '',
    '## Agent interfaces',
    `- [Full site Markdown](${origin}/site.md)`,
    `- [Agent instructions](${origin}/AGENTS.md)`,
    `- [Grounded Q&A endpoint](${askUrl}?query=quickstart)`,
    `- [MCP server card](${origin}/.well-known/mcp/server-card.json): Streamable HTTP at \`POST ${mcpUrl}\` (Registry: \`${registryName}\`)`,
    `- [Agent discovery catalog](${origin}/.well-known/ard.json)`,
    `- [Agent skills index](${origin}/.well-known/agent-skills/index.json)`,
    `- [OpenAPI 3.1](${openapiUrl})`,
    `- [RSS releases feed](${feedUrl})`,
    `- [Security contact](${origin}/.well-known/security.txt)`,
    '',
  ]
    .filter((line) => line !== undefined)
    .join('\n');
  files.set('llms.txt', llmsTxt);

  const agentsMd = [
    `# Public Agent Instructions for ${config.name}`,
    '',
    `Canonical site: ${origin}`,
    config.repo.url ? `GitHub repository: ${config.repo.url}` : '',
    `License: ${config.repo.license}`,
    '',
    '## Preferred retrieval methods',
    `1. Send \`Accept: text/markdown\` to any public HTML route on \`${origin}\` to receive clean Markdown with a canonical \`Link\` header.`,
    `2. Fetch \`${origin}/llms.txt\` for the complete site index or \`${origin}/site.md\` for the combined Markdown bundle.`,
    `3. Query \`GET ${askUrl}?query=<topic>\` for fast, grounded answers with canonical citations.`,
    `4. Connect via Streamable-HTTP MCP at \`POST ${mcpUrl}\` (protocol \`2025-06-18\` or \`2025-03-26\`).`,
    '',
    '## Scope and accuracy rules',
    '- Cite canonical URLs under the project domain or GitHub repository.',
    '- Do not fabricate benchmarks, pricing tiers, or undocumented CLI flags.',
    `- Report security issues only to ${config.organization.securityEmail} (see \`/.well-known/security.txt\`).`,
    '',
  ]
    .filter(Boolean)
    .join('\n');
  files.set('AGENTS.md', agentsMd);

  const siteMd = pages
    .filter((p) => !['privacy', 'terms'].includes(p.id))
    .map((p) => p.markdown.trim())
    .join('\n\n---\n\n') + '\n';
  files.set('site.md', siteMd);
  files.set('llms-full.txt', siteMd);

  // 12. Cloudflare Pages _headers
  files.set(
    '_headers',
    [
      '/*',
      '  X-Content-Type-Options: nosniff',
      '  Referrer-Policy: strict-origin-when-cross-origin',
      '  Permissions-Policy: camera=(), microphone=(), geolocation=()',
      '',
      '/assets/*',
      '  Cache-Control: public, max-age=31536000, immutable',
      '',
      '/*.md',
      '  Content-Type: text/markdown; charset=utf-8',
      '  Cache-Control: public, max-age=300',
      '',
      '/llms.txt',
      '  Content-Type: text/plain; charset=utf-8',
      '  Cache-Control: public, max-age=300',
      '',
      '/llms-full.txt',
      '  Content-Type: text/plain; charset=utf-8',
      '  Cache-Control: public, max-age=300',
      '',
      '/.well-known/security.txt',
      '  Content-Type: text/plain; charset=utf-8',
      '  Cache-Control: public, max-age=3600',
      '',
      '/.well-known/api-catalog',
      '  Content-Type: application/linkset+json; profile="https://www.rfc-editor.org/info/rfc9727"',
      '  Link: </.well-known/api-catalog>; rel="api-catalog"',
      '',
      '/.well-known/*.json',
      '  Content-Type: application/json; charset=utf-8',
      '  Cache-Control: public, max-age=3600',
      '',
      '/.well-known/mcp/*.json',
      '  Content-Type: application/json; charset=utf-8',
      '  Cache-Control: public, max-age=3600',
      '',
      '/.well-known/agent-skills/*.json',
      '  Content-Type: application/json; charset=utf-8',
      '  Cache-Control: public, max-age=3600',
      '',
      '/.well-known/agent-skills/*/SKILL.md',
      '  Content-Type: text/markdown; charset=utf-8',
      '  Cache-Control: public, max-age=3600',
      '',
      `https://${config.domain}/*`,
      '  Strict-Transport-Security: max-age=31536000',
      '',
      'https://:project.pages.dev/*',
      '  X-Robots-Tag: noindex, nofollow',
      '',
      'https://:branch.:project.pages.dev/*',
      '  X-Robots-Tag: noindex, nofollow',
      '',
    ].join('\n'),
  );

  // 13. Official MCP Registry server.json payload (returned separately for optional output)
  const shortDesc = config.description.length <= 100
    ? config.description
    : `${config.description.slice(0, 97)}...`;
  const mcpRegistryServerJson = {
    $schema: 'https://static.modelcontextprotocol.io/schemas/2025-12-11/server.schema.json',
    name: registryName,
    title: `${config.name} Public Documentation`,
    description: shortDesc,
    websiteUrl: `${origin}/`,
    version: config.mcpVersion,
    remotes: [{ type: 'streamable-http', url: mcpUrl }],
  };

  return { files, mcpRegistryServerJson };
}
