// Always-visible "quick stats" strip: a compact row of icon+value chips
// (score, shots on target, corners, fouls, cards, possession) inserted
// directly under a started/finished match row, no click required. This is
// separate from the full multi-section panel in ui.js, which stays
// click-to-expand for the deep breakdown (xG, passes, tackles, etc.).
(function () {
  const FES = (window.__FES = window.__FES || {});

  const ICONS = {
    ball: `<svg viewBox="0 0 24 24" width="14" height="14" aria-hidden="true">
      <circle cx="12" cy="12" r="9.5" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <path d="M12 7.2 15.6 9.8 14.3 14 9.7 14 8.4 9.8Z" fill="currentColor"/>
      <path d="M12 7.2V4.2M15.6 9.8l2.7-1.9M14.3 14l1 2.9M9.7 14l-1 2.9M8.4 9.8l-2.7-1.9" stroke="currentColor" stroke-width="1.3" stroke-linecap="round"/>
    </svg>`,
    target: `<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <circle cx="12" cy="12" r="5" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <circle cx="12" cy="12" r="1.4" fill="currentColor"/>
    </svg>`,
    corner: `<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">
      <path d="M5 3v18" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
      <path d="M5 4 A8 8 0 0 1 13 12" fill="none" stroke="currentColor" stroke-width="1.6"/>
      <path d="M5 12 L11 9.5 L9 14Z" fill="currentColor"/>
    </svg>`,
    whistle: `<svg viewBox="0 0 24 24" width="13" height="13" aria-hidden="true">
      <path d="M3 9h9a4.5 4.5 0 1 1 0 9H9" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"/>
      <circle cx="3.6" cy="9" r="2" fill="none" stroke="currentColor" stroke-width="1.4"/>
      <circle cx="15.5" cy="13.5" r="1.1" fill="currentColor"/>
      <path d="M9 9v3" stroke="currentColor" stroke-width="1.4"/>
    </svg>`,
    yellowCard: `<svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true">
      <rect x="3" y="1.5" width="14" height="20" rx="2.5" fill="#facc15" stroke="#a16207" stroke-width="1"/>
    </svg>`,
    redCard: `<svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true">
      <rect x="3" y="1.5" width="14" height="20" rx="2.5" fill="#ef4444" stroke="#991b1b" stroke-width="1"/>
    </svg>`,
  };

  const STAT_DEFS = [
    { label: 'Shots on target', icon: ICONS.target, title: 'Shots on target' },
    { label: 'Corner kicks', icon: ICONS.corner, title: 'Corners' },
    { label: 'Fouls', icon: ICONS.whistle, title: 'Fouls' },
    { label: 'Yellow cards', icon: ICONS.yellowCard, title: 'Yellow cards' },
    { label: 'Red cards', icon: ICONS.redCard, title: 'Red cards' },
  ];

  const QUICK_STYLE = `
    :host { all: initial; }
    .strip {
      all: initial;
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Arial, sans-serif;
      box-sizing: border-box;
      display: flex;
      align-items: stretch;
      flex-wrap: wrap;
      gap: 6px;
      margin: 2px 8px 6px;
      padding: 6px 8px;
      border-radius: 10px;
      background: #f9fafb;
      border: 1px solid #eef0f2;
    }
    .chip {
      display: flex;
      align-items: center;
      gap: 5px;
      padding: 3px 8px;
      border-radius: 999px;
      background: #ffffff;
      border: 1px solid #e5e7eb;
      font-size: 11.5px;
      color: #374151;
      white-space: nowrap;
    }
    .chip.score {
      background: #ecfdf3;
      border-color: #bbf7d0;
      font-weight: 700;
      color: #14532d;
    }
    .chip .ico { display: flex; align-items: center; color: #6b7280; }
    .chip.score .ico { color: #15803d; }
    .val { font-variant-numeric: tabular-nums; }
    .val .h { color: #2563eb; font-weight: 700; }
    .val .a { color: #f59e0b; font-weight: 700; }
    .val .sep { color: #9ca3af; margin: 0 2px; }
    .poss {
      display: flex;
      align-items: center;
      gap: 6px;
      padding: 3px 8px;
      border-radius: 999px;
      background: #ffffff;
      border: 1px solid #e5e7eb;
      font-size: 11.5px;
      color: #374151;
    }
    .poss .label { color: #6b7280; font-size: 10.5px; text-transform: uppercase; letter-spacing: .03em; }
    .poss .bar {
      width: 46px;
      height: 6px;
      border-radius: 999px;
      overflow: hidden;
      display: flex;
      background: #f3f4f6;
    }
    .poss .bar .h { background: #2563eb; }
    .poss .bar .a { background: #f59e0b; }
    .skeleton {
      height: 22px;
      flex: 1;
      min-width: 120px;
      border-radius: 999px;
      background: linear-gradient(90deg, #f3f4f6 25%, #eceef1 37%, #f3f4f6 63%);
      background-size: 400% 100%;
      animation: shimmer 1.4s ease infinite;
    }
    @keyframes shimmer { 0% { background-position: 100% 0; } 100% { background-position: 0 0; } }
    /* Brief, subtle "this just updated" cue -- a soft ring + tiny scale pop,
       not a color change (keeps it legible against both .chip and .poss,
       which have different base backgrounds) and short enough not to nag. */
    .chip.changed, .poss.changed { animation: fes-pulse 900ms ease-out; }
    @keyframes fes-pulse {
      0% { box-shadow: 0 0 0 3px rgba(37,99,235,0.35); transform: scale(1.06); }
      100% { box-shadow: 0 0 0 0 rgba(37,99,235,0); transform: scale(1); }
    }
  `;

  function scoreFromRow(row) {
    const home = row.querySelector('.event__score--home');
    const away = row.querySelector('.event__score--away');
    return {
      home: home ? home.textContent.trim() : '-',
      away: away ? away.textContent.trim() : '-',
    };
  }

  function statPair(sections, label) {
    const row = FES.findStat(sections, label);
    if (!row) return { home: '0', away: '0' };
    return { home: row.home || '0', away: row.away || '0' };
  }

  function buildChip({ icon, title, home, away, changed }) {
    const chip = document.createElement('span');
    chip.className = changed ? 'chip changed' : 'chip';
    chip.title = title;
    chip.innerHTML = `<span class="ico">${icon}</span><span class="val"><span class="h">${home}</span><span class="sep">–</span><span class="a">${away}</span></span>`;
    return chip;
  }

  function buildScoreChip(row, changed) {
    const { home, away } = scoreFromRow(row);
    const chip = document.createElement('span');
    chip.className = changed ? 'chip score changed' : 'chip score';
    chip.title = 'Score';
    chip.innerHTML = `<span class="ico">${ICONS.ball}</span><span class="val"><span class="h">${home}</span><span class="sep">–</span><span class="a">${away}</span></span>`;
    return chip;
  }

  function buildPossessionChip(sections, changed) {
    const stat = FES.findStat(sections, 'Ball possession');
    const homePct = stat ? FES.extractNumber(stat.home) : null;
    const awayPct = stat ? FES.extractNumber(stat.away) : null;
    const chip = document.createElement('span');
    chip.className = changed ? 'poss changed' : 'poss';
    chip.title = 'Ball possession';
    const homeText = stat ? stat.home : '-';
    const awayText = stat ? stat.away : '-';
    const hasBar = homePct !== null && awayPct !== null && homePct + awayPct > 0;
    chip.innerHTML = `
      <span class="label">Poss</span>
      <span class="val"><span class="h">${homeText}</span></span>
      ${hasBar ? `<span class="bar"><span class="h" style="width:${homePct}%"></span><span class="a" style="width:${awayPct}%"></span></span>` : ''}
      <span class="val"><span class="a">${awayText}</span></span>
    `;
    return chip;
  }

  function pairKey(home, away) {
    return `${home}|${away}`;
  }

  // Renders the strip and returns a snapshot of every value shown, keyed by
  // stat label, so the caller can diff it against the previous render and
  // tell us which chips actually changed next time.
  function renderStrip(strip, row, sections, previousValues) {
    strip.innerHTML = '';
    const values = {};
    const changedOf = (key, newKey) => !!previousValues && previousValues[key] !== undefined && previousValues[key] !== newKey;

    const score = scoreFromRow(row);
    values.score = pairKey(score.home, score.away);
    strip.append(buildScoreChip(row, changedOf('score', values.score)));

    const poss = FES.findStat(sections, 'Ball possession');
    values.poss = pairKey(poss ? poss.home : '-', poss ? poss.away : '-');
    strip.append(buildPossessionChip(sections, changedOf('poss', values.poss)));

    for (const def of STAT_DEFS) {
      const { home, away } = statPair(sections, def.label);
      const key = pairKey(home, away);
      values[def.label] = key;
      strip.append(buildChip({ icon: def.icon, title: def.title, home, away, changed: changedOf(def.label, key) }));
    }

    return values;
  }

  function createQuickHost(row) {
    const host = document.createElement('div');
    host.className = 'fes-quick-host';
    const shadow = host.attachShadow({ mode: 'open' });
    const style = document.createElement('style');
    style.textContent = QUICK_STYLE;
    const strip = document.createElement('div');
    strip.className = 'strip';
    const skeleton = document.createElement('div');
    skeleton.className = 'skeleton';
    strip.append(buildScoreChip(row, false), skeleton);
    shadow.append(style, strip);
    return { host, strip };
  }

  const LIVE_REFRESH_MS = 20000;

  // A single shared IntersectionObserver drives lazy-loading for every
  // mounted row instead of one observer per row (would be hundreds on a
  // busy scoreboard page).
  const pending = new WeakMap(); // rowEl -> { load, startLive, stopLive }
  const sharedObserver = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        const handlers = pending.get(entry.target);
        if (!handlers) continue;
        if (entry.isIntersecting) {
          handlers.load();
          handlers.startLive();
        } else {
          handlers.stopLive();
        }
      }
    },
    { rootMargin: '200px 0px' }
  );

  function mountQuickStats(row, matchId) {
    if (row.dataset.fesQuickMounted) return;
    row.dataset.fesQuickMounted = '1';

    const { host, strip } = createQuickHost(row);
    row.insertAdjacentElement('afterend', host);
    row.__fesQuickHost = host;

    let loaded = false;
    let refreshTimer = null;
    // null until the first successful render, so that render never marks
    // everything as "changed" just because it's the first time we have data.
    let lastValues = null;

    const load = (force = false) => {
      if (loaded && !force) return;
      FES.fetchMatchStats(matchId, { force })
        .then((sections) => {
          loaded = true;
          lastValues = renderStrip(strip, row, sections, lastValues);
        })
        .catch(() => {
          // Leave the score chip + skeleton in place; a later live refresh
          // (or the user opening the full panel) may succeed instead.
        });
    };

    const startLive = () => {
      if (refreshTimer || !FES.isLiveRow(row)) return;
      refreshTimer = setInterval(() => load(true), LIVE_REFRESH_MS);
    };

    const stopLive = () => {
      if (refreshTimer) {
        clearInterval(refreshTimer);
        refreshTimer = null;
      }
    };

    pending.set(row, { load, startLive, stopLive });
    sharedObserver.observe(row);

    FES.registerCleanup(row, () => {
      stopLive();
      sharedObserver.unobserve(row);
      pending.delete(row);
      host.remove();
    });
  }

  FES.mountQuickStats = mountQuickStats;
})();
