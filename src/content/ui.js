// Builds the toggle button + expandable stats panel for a single match row.
// Everything renders inside Shadow DOM so it never inherits (or leaks into)
// FlashScore's own styles.
(function () {
  const FES = (window.__FES = window.__FES || {});

  const BAR_ICON = `<svg viewBox="0 0 20 20" width="12" height="12" aria-hidden="true">
    <rect x="1" y="10" width="4" height="8" rx="1" fill="currentColor"/>
    <rect x="8" y="5" width="4" height="13" rx="1" fill="currentColor"/>
    <rect x="15" y="1" width="4" height="17" rx="1" fill="currentColor"/>
  </svg>`;

  const TOGGLE_STYLE = `
    :host { all: initial; }
    .btn {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 4px;
      width: 22px;
      height: 22px;
      border-radius: 999px;
      border: 1px solid rgba(0,0,0,0.14);
      background: rgba(255,255,255,0.9);
      color: #4b5563;
      cursor: pointer;
      padding: 0;
      box-sizing: border-box;
      transition: background 120ms ease, color 120ms ease, transform 120ms ease, border-color 120ms ease;
    }
    .btn:hover { border-color: #15803d; color: #15803d; transform: translateY(-1px); }
    .btn[aria-expanded="true"] { background: #15803d; border-color: #15803d; color: #fff; }
  `;

  function createToggleHost() {
    const host = document.createElement('span');
    host.className = 'fes-toggle-host';
    host.style.cssText = 'position:absolute; top:50%; right:6px; transform:translateY(-50%); z-index:20;';
    const shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = TOGGLE_STYLE;
    const btn = document.createElement('button');
    btn.className = 'btn';
    btn.type = 'button';
    btn.setAttribute('aria-expanded', 'false');
    btn.title = 'Show extended stats';
    btn.innerHTML = BAR_ICON;
    shadow.append(style, btn);
    return { host, btn };
  }

  const PANEL_STYLE = `
    :host { all: initial; }
    .card {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      box-sizing: border-box;
      margin: 4px 8px 10px;
      padding: 14px 16px 12px;
      border-radius: 12px;
      background: #ffffff;
      border: 1px solid #e5e7eb;
      box-shadow: 0 4px 14px rgba(15, 23, 42, 0.08);
      color: #1f2937;
      font-size: 13px;
      line-height: 1.4;
    }
    .head {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin-bottom: 10px;
    }
    .teams {
      display: flex;
      align-items: center;
      gap: 8px;
      font-weight: 600;
      font-size: 13px;
      color: #111827;
    }
    .teams img { width: 16px; height: 16px; object-fit: contain; }
    .vs { color: #9ca3af; font-weight: 400; }
    .badge {
      font-size: 10px;
      letter-spacing: 0.04em;
      text-transform: uppercase;
      color: #15803d;
      background: #ecfdf3;
      border: 1px solid #bbf7d0;
      padding: 2px 8px;
      border-radius: 999px;
      font-weight: 600;
    }
    .section-title {
      font-size: 11px;
      text-transform: uppercase;
      letter-spacing: 0.04em;
      color: #6b7280;
      font-weight: 700;
      margin: 14px 0 6px;
    }
    .section-title:first-of-type { margin-top: 0; }
    .row { margin: 8px 0; }
    .row .vals {
      display: flex;
      align-items: center;
      justify-content: space-between;
      font-variant-numeric: tabular-nums;
      margin-bottom: 3px;
    }
    .row .home-val { font-weight: 700; color: #111827; min-width: 44px; }
    .row .away-val { font-weight: 700; color: #111827; min-width: 44px; text-align: right; }
    .row .label { color: #4b5563; font-size: 12px; text-align: center; flex: 1; }
    .bar {
      display: flex;
      height: 5px;
      border-radius: 999px;
      overflow: hidden;
      background: #f3f4f6;
    }
    .bar .home { background: #2563eb; }
    .bar .away { background: #f59e0b; }
    /* Same subtle "just updated" cue as the quick-stats strip: a soft ring
       + tiny scale pop on the row that actually changed, nothing else. */
    .row.changed { animation: fes-pulse 900ms ease-out; border-radius: 8px; }
    @keyframes fes-pulse {
      0% { box-shadow: 0 0 0 3px rgba(37,99,235,0.28); transform: scale(1.02); }
      100% { box-shadow: 0 0 0 0 rgba(37,99,235,0); transform: scale(1); }
    }
    .plain-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      margin: 6px 0;
      font-size: 12px;
      color: #374151;
    }
    .state {
      color: #6b7280;
      font-size: 12px;
      padding: 10px 2px;
      text-align: center;
    }
    .retry {
      display: block;
      margin: 8px auto 0;
      font-size: 12px;
      color: #15803d;
      background: #ecfdf3;
      border: 1px solid #bbf7d0;
      border-radius: 999px;
      padding: 4px 12px;
      cursor: pointer;
    }
    .spinner {
      width: 16px; height: 16px;
      margin: 6px auto;
      border-radius: 50%;
      border: 2px solid #e5e7eb;
      border-top-color: #15803d;
      animation: spin 0.7s linear infinite;
    }
    @keyframes spin { to { transform: rotate(360deg); } }
    .footer {
      margin-top: 10px;
      padding-top: 8px;
      border-top: 1px solid #f3f4f6;
      font-size: 10px;
      color: #9ca3af;
      text-align: right;
    }
  `;

  function teamInfoFromRow(row) {
    const home = row.querySelector('.event__homeParticipant');
    const away = row.querySelector('.event__awayParticipant');
    const read = (el) => {
      if (!el) return { name: '', logo: '' };
      const img = el.querySelector('img');
      // Prefer the logo's alt text: the participant container's own
      // textContent can pick up hidden SVG <title> text (e.g. the
      // "advancing to next round" icon), which pollutes the team name.
      const name = (img && img.alt) || el.textContent.trim();
      return { name, logo: img ? img.src : '' };
    };
    return { home: read(home), away: read(away) };
  }

  function renderStatRow(shadowDoc, row, changed) {
    const wrap = document.createElement('div');
    wrap.className = changed ? 'row changed' : 'row';

    const home = FES.extractNumber(row.home);
    const away = FES.extractNumber(row.away);

    const vals = document.createElement('div');
    vals.className = 'vals';
    const homeVal = document.createElement('span');
    homeVal.className = 'home-val';
    homeVal.textContent = row.home || '-';
    const label = document.createElement('span');
    label.className = 'label';
    label.textContent = row.label;
    const awayVal = document.createElement('span');
    awayVal.className = 'away-val';
    awayVal.textContent = row.away || '-';
    vals.append(homeVal, label, awayVal);
    wrap.append(vals);

    if (home !== null && away !== null && home + away > 0) {
      const bar = document.createElement('div');
      bar.className = 'bar';
      const homePct = (home / (home + away)) * 100;
      const homeBar = document.createElement('div');
      homeBar.className = 'home';
      homeBar.style.width = `${homePct}%`;
      const awayBar = document.createElement('div');
      awayBar.className = 'away';
      awayBar.style.width = `${100 - homePct}%`;
      bar.append(homeBar, awayBar);
      wrap.append(bar);
    }
    return wrap;
  }

  // Renders every section and returns a snapshot of every stat's value
  // (keyed by the feed's own stat id, stable across refreshes) so the next
  // call can diff against it and mark only genuinely changed rows.
  function renderSections(container, sections, previousValues) {
    container.innerHTML = '';
    const values = {};
    if (!sections.length) {
      const empty = document.createElement('div');
      empty.className = 'state';
      empty.textContent = 'No stats reported for this match yet.';
      container.append(empty);
      return values;
    }
    for (const section of sections) {
      const title = document.createElement('div');
      title.className = 'section-title';
      title.textContent = section.title;
      container.append(title);
      for (const row of section.rows) {
        const key = `${row.home}|${row.away}`;
        values[row.id] = key;
        const changed = !!previousValues && previousValues[row.id] !== undefined && previousValues[row.id] !== key;
        container.append(renderStatRow(container.ownerDocument, row, changed));
      }
    }
    return values;
  }

  function createPanel(row, matchId) {
    const host = document.createElement('div');
    host.className = 'fes-panel-host';
    const shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = PANEL_STYLE;

    const card = document.createElement('div');
    card.className = 'card';

    const head = document.createElement('div');
    head.className = 'head';
    const { home, away } = teamInfoFromRow(row);
    const teams = document.createElement('div');
    teams.className = 'teams';
    teams.innerHTML = `
      ${home.logo ? `<img src="${home.logo}" alt="">` : ''}
      <span>${home.name}</span>
      <span class="vs">vs</span>
      ${away.logo ? `<img src="${away.logo}" alt="">` : ''}
      <span>${away.name}</span>
    `;
    const badge = document.createElement('span');
    badge.className = 'badge';
    badge.textContent = 'Extended stats';
    head.append(teams, badge);

    const body = document.createElement('div');
    body.className = 'body';
    const spinner = document.createElement('div');
    spinner.className = 'spinner';
    body.append(spinner);

    const footer = document.createElement('div');
    footer.className = 'footer';
    footer.textContent = 'Data via FlashScore';

    card.append(head, body, footer);
    shadow.append(style, card);

    return { host, body, footer };
  }

  async function loadInto(panel, matchId, { force = false } = {}) {
    try {
      const sections = await FES.fetchMatchStats(matchId, { force });
      // panel.lastValues stays undefined for the very first render, so
      // nothing pulses just because it's the first time we have data --
      // only real changes on later (live) refreshes do.
      panel.lastValues = renderSections(panel.body, sections, panel.lastValues);
      panel.footer.textContent = `Data via FlashScore · updated ${new Date().toLocaleTimeString()}`;
    } catch (err) {
      panel.body.innerHTML = '';
      const state = document.createElement('div');
      state.className = 'state';
      state.textContent = "Couldn't load stats for this match.";
      const retry = document.createElement('button');
      retry.className = 'retry';
      retry.type = 'button';
      retry.textContent = 'Retry';
      retry.addEventListener('click', (e) => {
        e.stopPropagation();
        panel.body.innerHTML = '';
        const spinner = document.createElement('div');
        spinner.className = 'spinner';
        panel.body.append(spinner);
        loadInto(panel, matchId, { force: true });
      });
      panel.body.append(state, retry);
    }
  }

  const LIVE_REFRESH_MS = 15000;

  // Shared cleanup registry: both the toggle+panel (this file) and the
  // quick-stats strip (quickstats.js) attach independent teardown callbacks
  // to the same row, since FlashScore's SPA frequently replaces row elements
  // wholesale (live score updates, list re-renders). `data-fes-row` marks a
  // row as having *something* mounted so the shared observer in main.js
  // knows to check it on removal.
  function registerCleanup(row, fn) {
    row.dataset.fesRow = '1';
    row.__fesCleanups = row.__fesCleanups || [];
    row.__fesCleanups.push(fn);
  }

  FES.registerCleanup = registerCleanup;

  FES.cleanupRemovedRow = function cleanupRemovedRow(node) {
    if (node.nodeType !== 1) return;
    const rows = node.matches && node.matches('[data-fes-row]')
      ? [node]
      : node.querySelectorAll
        ? Array.from(node.querySelectorAll('[data-fes-row]'))
        : [];
    rows.forEach((row) => {
      (row.__fesCleanups || []).forEach((fn) => fn());
      row.__fesCleanups = [];
    });
  };

  function mountToggle(row, matchId) {
    if (row.dataset.fesMounted) return;
    row.dataset.fesMounted = '1';

    const { host: toggleHost, btn } = createToggleHost();
    row.style.position = row.style.position || 'relative';
    row.append(toggleHost);

    let panel = null;
    let panelHost = null;
    let refreshTimer = null;
    let expanded = false;

    const collapse = () => {
      expanded = false;
      btn.setAttribute('aria-expanded', 'false');
      if (panelHost) panelHost.remove();
      if (refreshTimer) {
        clearInterval(refreshTimer);
        refreshTimer = null;
      }
    };

    const expand = () => {
      expanded = true;
      btn.setAttribute('aria-expanded', 'true');
      if (!panel) {
        panel = createPanel(row, matchId);
      }
      panelHost = panel.host;
      // Keep DOM order: row -> quick-stats strip (if mounted) -> full panel.
      const anchor = row.__fesQuickHost || row;
      anchor.insertAdjacentElement('afterend', panelHost);
      loadInto(panel, matchId);

      if (FES.isLiveRow(row)) {
        refreshTimer = setInterval(() => loadInto(panel, matchId, { force: true }), LIVE_REFRESH_MS);
      }
    };

    btn.addEventListener('click', (e) => {
      e.preventDefault();
      e.stopPropagation();
      if (expanded) collapse();
      else expand();
    });

    registerCleanup(row, () => {
      collapse();
      if (panelHost) panelHost.remove();
    });
  }

  FES.mountToggle = mountToggle;
})();
