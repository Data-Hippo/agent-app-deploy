/**
 * Tiny zero-dependency client runtime served as a content-hashed immutable JS asset.
 * Includes:
 * - Light/Dark theme switcher
 * - Copy-to-clipboard controls
 * - Safari-safe "Open in AI" popover (ChatGPT, Claude, Gemini, Grok, Perplexity)
 * - Quickstart tab switcher & catalog category filter
 * - fetch() hover pre-warmer for instant Safari + Chrome navigation
 * - Progressive browser WebMCP registration (navigator.modelContext)
 */
export function buildClientScript(config) {
  const siteName = JSON.stringify(config.name);
  const storageKey = JSON.stringify(config.brand?.themeStorageKey || 'aad_theme');
  return `(() => {
  const STORAGE_KEY = ${storageKey};

  document.addEventListener('click', (event) => {
    // Theme toggle
    const toggle = event.target?.closest?.('[data-theme-toggle]');
    if (toggle) {
      const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem(STORAGE_KEY, next); } catch {}
      return;
    }

    // Copy buttons
    const copyBtn = event.target?.closest?.('[data-copy-text]');
    if (copyBtn) {
      const text = copyBtn.getAttribute('data-copy-text') || '';
      if (navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(text).then(() => {
          const prev = copyBtn.textContent;
          copyBtn.textContent = 'Copied';
          setTimeout(() => { copyBtn.textContent = prev; }, 1400);
        }).catch(() => {});
      }
      return;
    }

    // Quickstart tabs
    const tab = event.target?.closest?.('[data-tab-target]');
    if (tab) {
      const group = tab.closest('[data-tabs]');
      const targetId = tab.getAttribute('data-tab-target');
      if (group && targetId) {
        group.querySelectorAll('[data-tab-target]').forEach((b) => {
          b.setAttribute('aria-selected', String(b === tab));
        });
        group.querySelectorAll('[data-tab-panel]').forEach((p) => {
          p.hidden = p.getAttribute('data-tab-panel') !== targetId;
        });
      }
      return;
    }

    // Catalog filter pills
    const filterBtn = event.target?.closest?.('[data-catalog-filter]');
    if (filterBtn) {
      const value = filterBtn.getAttribute('data-catalog-filter');
      const scope = filterBtn.closest('[data-catalog-scope]');
      if (scope && value) {
        scope.querySelectorAll('[data-catalog-filter]').forEach((b) => {
          b.setAttribute('aria-pressed', String(b === filterBtn));
        });
        scope.querySelectorAll('[data-catalog-group]').forEach((g) => {
          const cat = g.getAttribute('data-catalog-group');
          g.hidden = value !== 'all' && cat !== value;
        });
      }
      return;
    }

    // Open in AI popover
    const aiToggle = event.target?.closest?.('[data-open-ai-toggle]');
    if (aiToggle) {
      const menu = aiToggle.closest('[data-open-ai-wrap]')?.querySelector('[data-open-ai-menu]');
      if (!menu) return;
      const open = menu.hidden;
      menu.hidden = !open;
      aiToggle.setAttribute('aria-expanded', String(open));
      return;
    }

    const aiCopy = event.target?.closest?.('[data-copy-prompt="1"]');
    if (aiCopy) {
      const prompt = aiCopy.closest('[data-open-ai-menu]')?.dataset.openAiPrompt;
      if (prompt && navigator.clipboard?.writeText) {
        navigator.clipboard.writeText(prompt).catch(() => {});
      }
    }

    if (!event.target?.closest?.('[data-open-ai-wrap]') || event.target?.closest?.('[role="menuitem"]')) {
      document.querySelectorAll('[data-open-ai-menu]').forEach((m) => { m.hidden = true; });
      document.querySelectorAll('[data-open-ai-toggle]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key !== 'Escape') return;
    document.querySelectorAll('[data-open-ai-menu]').forEach((m) => { m.hidden = true; });
    document.querySelectorAll('[data-open-ai-toggle]').forEach((b) => b.setAttribute('aria-expanded', 'false'));
  });

  // Safari-safe focusout guard (never closes before link clicks fire)
  document.addEventListener('focusout', (event) => {
    const wrap = event.target?.closest?.('[data-open-ai-wrap]');
    if (!wrap) return;
    const related = event.relatedTarget;
    if (!related || wrap.contains(related)) return;
    const menu = wrap.querySelector('[data-open-ai-menu]');
    const btn = wrap.querySelector('[data-open-ai-toggle]');
    if (menu) menu.hidden = true;
    if (btn) btn.setAttribute('aria-expanded', 'false');
  });

  // Lightweight fetch() hover pre-warmer for instant Safari and Chrome navigation
  const warmed = new Set();
  function warmLink(anchor) {
    if (!anchor || anchor.target === '_blank' || anchor.hasAttribute('download')) return;
    let url;
    try { url = new URL(anchor.href, location.origin); } catch { return; }
    if (url.origin !== location.origin || url.pathname === location.pathname || url.hash) return;
    if (warmed.has(url.pathname)) return;
    warmed.add(url.pathname);
    fetch(url.pathname, { credentials: 'same-origin' }).catch(() => {});
  }
  document.addEventListener('pointerover', (e) => warmLink(e.target?.closest?.('a[href]')), { passive: true });
  document.addEventListener('focusin', (e) => warmLink(e.target?.closest?.('a[href]')), { passive: true });

  // Live GitHub star count hydration via edge-cached /api/stars
  const starEls = document.querySelectorAll('[data-github-stars]');
  if (starEls.length) {
    const fmt = (n) => (n >= 1000 ? (n / 1000).toFixed(n >= 10000 ? 0 : 1) + 'k' : String(n));
    fetch('/api/stars', { headers: { Accept: 'application/json' } })
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d || typeof d.stars !== 'number') return;
        starEls.forEach((el) => {
          const v = el.querySelector('[data-star-val]');
          if (v) v.textContent = fmt(d.stars);
          el.hidden = false;
        });
      })
      .catch(() => {});
  }

  // Progressive WebMCP browser tool registration
  if (typeof navigator !== 'undefined' && navigator.modelContext?.registerTool) {
    try {
      navigator.modelContext.registerTool({
        name: 'ask_project_docs',
        description: 'Query grounded public documentation for ' + ${siteName} + '.',
        inputSchema: {
          type: 'object',
          properties: { query: { type: 'string', description: 'Question about installation, architecture, or usage.' } },
          required: ['query'],
        },
        async execute({ query }) {
          const res = await fetch('/ask?query=' + encodeURIComponent(String(query || '')));
          return await res.json();
        },
      });
    } catch {}
  }
})();
`;
}
