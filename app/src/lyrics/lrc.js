const TIMESTAMP_RE = /\[(\d{1,2}):(\d{2})(?:\.(\d{1,3}))?\]/g;

/**
 * Parse LRC-formatted synced lyrics into sorted `{ timeMs, text }` entries.
 */
export function parseLrc(lrcText) {
  if (!lrcText || typeof lrcText !== 'string') return [];

  const entries = [];
  const lines = lrcText.split(/\r?\n/);

  for (const rawLine of lines) {
    TIMESTAMP_RE.lastIndex = 0;
    const timestamps = [];
    let match;
    let lastIndex = 0;

    while ((match = TIMESTAMP_RE.exec(rawLine)) !== null) {
      const minutes = Number(match[1]);
      const seconds = Number(match[2]);
      const fracRaw = match[3] ?? '0';
      const millis = Number(fracRaw.padEnd(3, '0').slice(0, 3));
      timestamps.push(minutes * 60_000 + seconds * 1_000 + millis);
      lastIndex = TIMESTAMP_RE.lastIndex;
    }

    if (timestamps.length === 0) continue;

    const text = rawLine.slice(lastIndex).trim();
    if (!text) continue;

    for (const timeMs of timestamps) {
      entries.push({ timeMs, text });
    }
  }

  entries.sort((a, b) => a.timeMs - b.timeMs);
  return entries;
}

/**
 * Return the index of the active lyric line for `positionMs`,
 * or -1 if playback is before the first line or `lines` is empty.
 */
export function getActiveLineIndex(lines, positionMs) {
  if (!Array.isArray(lines) || lines.length === 0) return -1;
  if (typeof positionMs !== 'number' || Number.isNaN(positionMs)) return -1;

  let low = 0;
  let high = lines.length - 1;
  let result = -1;

  while (low <= high) {
    const mid = (low + high) >> 1;
    if (lines[mid].timeMs <= positionMs) {
      result = mid;
      low = mid + 1;
    } else {
      high = mid - 1;
    }
  }

  return result;
}
