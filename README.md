# FlashScore Extended Stats

A Chrome extension (Manifest V3) that enhances match rows on
[flashscore.com](https://www.flashscore.com) in two layers:

1. **Always-visible quick-stats strip** — as soon as a match has started, a
   compact strip of icon chips appears automatically right under its row:
   score (⚽), possession, shots on target (🎯), corners, fouls (🛎), yellow
   cards, red cards. No click required.
2. **Full stats panel** — click the bar-chart toggle on a row to expand a
   detailed breakdown (xG, passes, tackles, goalkeeping, and everything else
   FlashScore reports) in a card under the strip.

## How it works

- A content script scans the match list for row elements
  (`.event__match[id^="g_1_"]`, where the id suffix is FlashScore's own match
  id) and, for every row that already has a score, mounts both the
  quick-stats strip and the full-panel toggle button.
- Both pull from the same stats feed FlashScore's own site uses to populate
  its "Stats" tab (`https://2.flashscore.ninja/2/x/feed/df_st_1_<matchId>`),
  parsed once and shared via a small in-memory cache.
- The quick-strip fetches lazily via a shared `IntersectionObserver` — only
  rows actually scrolled into view trigger a request, and fetches are
  capped at 4 concurrent to avoid bursting the feed on a long list of live
  matches.
- For live matches, the quick-strip refreshes every 20s (while in view) and
  the full panel refreshes every 15s (while open). FlashScore itself doesn't
  push updates over a WebSocket — it polls a lightweight endpoint that
  returns per-section content hashes and only re-fetches the heavier feed
  when a hash changes. We don't depend on that; our own refresh interval is
  what drives updates here.
- Each refresh diffs the new values against what was last shown and briefly
  pulses (a soft ring + tiny scale, ~900ms) only the specific chip or row
  that actually changed — corners ticking up, a card being shown, the score
  changing, etc. Nothing pulses on the very first load, and unrelated stats
  stay still.
- A `MutationObserver` keeps this working as FlashScore's SPA adds, replaces
  and removes rows (live score updates, infinite scroll, tab switches); a
  shared cleanup registry tears down timers/observers for rows that get
  removed.
- Everything renders inside Shadow DOM, so none of it inherits — or leaks
  into — FlashScore's own styles.

No servers, accounts, or API keys involved — everything runs client-side in
your own browser session.

## Install (load unpacked)

1. Open `chrome://extensions`.
2. Enable **Developer mode** (top right).
3. Click **Load unpacked** and select this project folder.
4. Open [flashscore.com](https://www.flashscore.com) — any live or finished
   match row should immediately show the quick-stats strip underneath it;
   click the bar-chart icon on the row for the full breakdown.

If you already had it loaded, click the reload icon on the extension's card
in `chrome://extensions` and refresh the FlashScore tab to pick up changes.

## Project structure

```
manifest.json
src/content/
  parse.js       – parses FlashScore's pipe-delimited feed format
  api.js         – fetches the stats feed for a given match id (with a
                   concurrency-limited queue + short-lived cache)
  quickstats.js  – always-visible icon-chip strip (score, possession, shots
                   on target, corners, fouls, cards), lazy-loaded on scroll
  ui.js          – click-to-expand full stats panel (Shadow DOM)
  main.js        – scans the page, wires rows up, observes DOM changes
popup/           – toolbar popup (on/off setting)
icons/           – extension icons
scripts/make_icons.py – regenerates icons/*.png
```

## Notes & limitations

- This relies on FlashScore's **internal, undocumented** feed API, reverse
  engineered by inspecting network requests the site's own front-end makes.
  It isn't a public/official API — FlashScore can change the endpoint, auth
  header, or response format at any time without notice, which would break
  this extension until it's updated.
- Intended for personal, non-commercial use viewing publicly-displayed match
  data in your own browser session — the same data FlashScore's own page
  already fetches for you. Review FlashScore's Terms of Service if you plan
  to redistribute this or use it beyond personal use.
- Currently targets `flashscore.com` (English/global) only. Other country
  TLDs (e.g. `flashscore.co.uk`) aren't covered by the manifest's `matches`
  yet — add them to `manifest.json` if you need them (the underlying feed
  logic is unaffected).
- When the row list is fully re-rendered by the site (which it does often to
  reflect live scores), an open panel currently collapses and needs to be
  re-opened. Preserving expand state across re-renders is a reasonable
  follow-up if this becomes annoying in practice.
- FlashScore's feed omits some stat rows entirely until the first relevant
  event happens (e.g. no "Yellow cards" entry at all until the first card is
  shown). The quick-stats strip treats a missing stat as `0`.
