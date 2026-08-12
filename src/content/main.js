// Scans FlashScore match-list pages for rows and wires up the extended-stats
// toggle on each one. Handles the site's SPA behaviour (rows are added,
// replaced and removed continuously as live scores update) via a single
// shared MutationObserver.
(function () {
  const FES = (window.__FES = window.__FES || {});

  const ROW_SELECTOR = '.event__match[id^="g_1_"]';
  let enabled = true;

  function hasStarted(row) {
    const home = row.querySelector('.event__score--home');
    const away = row.querySelector('.event__score--away');
    return !!(home && away && home.textContent.trim() !== '' && away.textContent.trim() !== '');
  }

  function matchIdFromRow(row) {
    const m = row.id.match(/^g_1_(.+)$/);
    return m ? m[1] : null;
  }

  // Shared by ui.js (full panel) and quickstats.js (always-visible strip)
  // to decide whether to keep auto-refreshing while a match is in play.
  FES.isLiveRow = function isLiveRow(row) {
    return row.classList.contains('event__match--live') || !!row.querySelector('[data-live="true"]');
  };

  function scan(root) {
    if (!enabled) return;
    const rows = root.querySelectorAll ? root.querySelectorAll(ROW_SELECTOR) : [];
    rows.forEach((row) => {
      if (!hasStarted(row)) return;
      const matchId = matchIdFromRow(row);
      if (!matchId) return;
      FES.mountToggle(row, matchId);
      FES.mountQuickStats(row, matchId);
    });
  }

  let scanScheduled = false;
  function scheduleScan() {
    if (scanScheduled) return;
    scanScheduled = true;
    requestAnimationFrame(() => {
      scanScheduled = false;
      scan(document);
    });
  }

  function handleRemovals(nodes) {
    nodes.forEach((node) => {
      if (FES.cleanupRemovedRow) FES.cleanupRemovedRow(node);
    });
  }

  function observe() {
    const observer = new MutationObserver((mutations) => {
      let added = false;
      for (const m of mutations) {
        if (m.addedNodes.length) added = true;
        if (m.removedNodes.length) handleRemovals(Array.from(m.removedNodes));
      }
      if (added) scheduleScan();
    });
    observer.observe(document.body, { childList: true, subtree: true });
  }

  function loadSettings() {
    return new Promise((resolve) => {
      if (!(window.chrome && chrome.storage && chrome.storage.sync)) {
        resolve({ enabled: true });
        return;
      }
      chrome.storage.sync.get({ enabled: true }, (items) => resolve(items));
    });
  }

  loadSettings().then((settings) => {
    enabled = settings.enabled !== false;
    if (!enabled) return;
    scan(document);
    observe();
  });
})();
