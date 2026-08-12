// FlashScore's internal feed format uses '¬' to separate records and '÷' as the
// key/value separator inside a record. A record prefixed with '~' starts a new
// row. Known keys for the stats feed (df_st_*):
//   SF -> section title (e.g. "Top stats", "Shots", "Attack")
//   SD -> stat id (start of a new stat row)
//   SG -> stat label (e.g. "Corner kicks")
//   SH -> home team value
//   SI -> away team value
(function () {
  const FES = (window.__FES = window.__FES || {});

  function parseStatsFeed(text) {
    if (!text) return [];

    const sections = [];
    let currentSection = null;
    let currentRow = null;

    const flushRow = () => {
      if (currentRow && currentSection && currentRow.label) {
        currentSection.rows.push(currentRow);
      }
      currentRow = null;
    };

    const tokens = text
      .split('¬')
      .map((t) => t.replace(/^~/, ''))
      .filter(Boolean);

    for (const token of tokens) {
      const sepIndex = token.indexOf('÷');
      if (sepIndex === -1) continue;
      const key = token.slice(0, sepIndex);
      const value = token.slice(sepIndex + 1);

      switch (key) {
        case 'SF':
          flushRow();
          currentSection = { title: value, rows: [] };
          sections.push(currentSection);
          break;
        case 'SD':
          flushRow();
          currentRow = { id: value, label: '', home: '', away: '' };
          break;
        case 'SG':
          if (currentRow) currentRow.label = value;
          break;
        case 'SH':
          if (currentRow) currentRow.home = value;
          break;
        case 'SI':
          if (currentRow) currentRow.away = value;
          break;
        default:
          break;
      }
    }
    flushRow();

    return sections.filter((s) => s.rows.length > 0);
  }

  // A numeric value may look like "70%", "89% (890/1002)", "3.60", "10".
  // Extract the leading number so we can size comparison bars; returns null
  // when the value isn't quantitative (e.g. "-").
  function extractNumber(value) {
    if (typeof value !== 'string') return null;
    const match = value.match(/-?\d+(\.\d+)?/);
    return match ? parseFloat(match[0]) : null;
  }

  // Looks up a single stat row by its exact label (e.g. "Fouls", "Corner
  // kicks") across all sections. The feed repeats some stats in multiple
  // sections (e.g. "Corner kicks" in both "Top stats" and "Attack") with
  // identical values, so the first match is fine. Returns null when the
  // match doesn't report that stat (common for cards/fouls before the
  // first such event happens).
  function findStat(sections, label) {
    for (const section of sections) {
      for (const row of section.rows) {
        if (row.label === label) return row;
      }
    }
    return null;
  }

  FES.parseStatsFeed = parseStatsFeed;
  FES.extractNumber = extractNumber;
  FES.findStat = findStat;
})();
