// Talks to the same feed CDN FlashScore's own web client uses to populate the
// "STATS" tab on a match page (https://<n>.flashscore.ninja/2/x/feed/df_st_1_<matchId>).
// The numbered subdomain (1-7 seen in the wild) is just a set of interchangeable
// CDN edges -- any of them serves any match -- so a single fixed host is fine.
(function () {
  const FES = (window.__FES = window.__FES || {});

  const NINJA_HOST = '2.flashscore.ninja';

  // Static header FlashScore's own front-end sends on every /x/feed/ request.
  // Without it the feed CDN responds 401. It is a fixed, publicly known value
  // (not a per-user secret) -- widely used in open-source FlashScore clients.
  const FSIGN = 'SW9D1eZo';

  const MIN_REFETCH_INTERVAL_MS = 10 * 1000;
  const cache = new Map(); // matchId -> { sections, fetchedAt, promise }

  function statsFeedUrl(matchId) {
    return `https://${NINJA_HOST}/2/x/feed/df_st_1_${matchId}`;
  }

  // The quick-stats strip fetches eagerly for every match row that scrolls
  // into view (not just on click), so a long list of live matches can
  // trigger many requests at once. Cap how many are in flight simultaneously
  // rather than firing them all at once.
  const MAX_CONCURRENT_FETCHES = 4;
  let activeFetches = 0;
  const waitQueue = [];

  function acquireSlot() {
    if (activeFetches < MAX_CONCURRENT_FETCHES) {
      activeFetches++;
      return Promise.resolve();
    }
    return new Promise((resolve) => waitQueue.push(resolve));
  }

  function releaseSlot() {
    activeFetches--;
    const next = waitQueue.shift();
    if (next) {
      activeFetches++;
      next();
    }
  }

  async function doFetch(matchId) {
    await acquireSlot();
    try {
      const res = await fetch(statsFeedUrl(matchId), {
        headers: { 'x-fsign': FSIGN },
        credentials: 'omit',
      });
      if (!res.ok) throw new Error(`FlashScore feed responded ${res.status}`);
      const text = await res.text();
      const sections = FES.parseStatsFeed(text);
      cache.set(matchId, { sections, fetchedAt: Date.now(), promise: null });
      return sections;
    } finally {
      releaseSlot();
    }
  }

  async function fetchMatchStats(matchId, { force = false } = {}) {
    const cached = cache.get(matchId);
    const now = Date.now();

    if (!force && cached && cached.sections && now - cached.fetchedAt < MIN_REFETCH_INTERVAL_MS) {
      return cached.sections;
    }
    if (!force && cached && cached.promise) {
      return cached.promise;
    }

    const promise = doFetch(matchId).catch((err) => {
      cache.delete(matchId);
      throw err;
    });

    cache.set(matchId, { sections: cached && cached.sections, fetchedAt: now, promise });
    return promise;
  }

  FES.fetchMatchStats = fetchMatchStats;
})();
