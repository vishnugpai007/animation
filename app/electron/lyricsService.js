const fs = require('fs');
const path = require('path');
const crypto = require('crypto');

const USER_AGENT = 'LyricsOverlay/0.1.0 (https://github.com/vishnugpai007/animation)';
const API_BASE = 'https://lrclib.net/api';

function getCacheFile(cacheDir, key) {
  const hash = crypto.createHash('sha1').update(key).digest('hex');
  return path.join(cacheDir, `${hash}.json`);
}

function readCache(cacheDir, key) {
  try {
    const file = getCacheFile(cacheDir, key);
    if (!fs.existsSync(file)) return null;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return null;
  }
}

function writeCache(cacheDir, key, value) {
  try {
    fs.mkdirSync(cacheDir, { recursive: true });
    fs.writeFileSync(getCacheFile(cacheDir, key), JSON.stringify(value), 'utf8');
  } catch {
    // Non-fatal: cache write failure shouldn't break playback.
  }
}

function buildResult(record) {
  if (!record) return { status: 'not_found' };
  if (record.instrumental) return { status: 'instrumental' };
  if (record.syncedLyrics) {
    return { status: 'synced', syncedLyrics: record.syncedLyrics };
  }
  if (record.plainLyrics) {
    return { status: 'unsynced', plainLyrics: record.plainLyrics };
  }
  return { status: 'not_found' };
}

function pickClosestDuration(results, targetSec) {
  if (!Array.isArray(results) || results.length === 0) return null;
  const withLyrics = results.filter((r) => r.syncedLyrics || r.plainLyrics || r.instrumental);
  const pool = withLyrics.length > 0 ? withLyrics : results;

  if (!targetSec) return pool[0];

  return pool.reduce((best, current) => {
    const bestDiff = Math.abs((best.duration ?? 0) - targetSec);
    const currDiff = Math.abs((current.duration ?? 0) - targetSec);
    return currDiff < bestDiff ? current : best;
  });
}

async function fetchLyrics(cacheDir, track) {
  const title = (track.title || '').trim();
  const artist = (track.artist || '').trim();
  const album = (track.album || '').trim();
  const durationSec = track.durationMs ? Math.round(track.durationMs / 1000) : 0;

  if (!title) return { status: 'idle' };

  const cacheKey = `${artist.toLowerCase()}|${title.toLowerCase()}|${album.toLowerCase()}|${durationSec}`;
  const cached = readCache(cacheDir, cacheKey);
  if (cached) return cached;

  const headers = { 'User-Agent': USER_AGENT };

  try {
    const params = new URLSearchParams({
      track_name: title,
      artist_name: artist
    });
    if (album) params.set('album_name', album);
    if (durationSec > 0) params.set('duration', String(durationSec));

    const getRes = await fetch(`${API_BASE}/get?${params.toString()}`, { headers });
    if (getRes.ok) {
      const result = buildResult(await getRes.json());
      writeCache(cacheDir, cacheKey, result);
      return result;
    }

    if (getRes.status === 404) {
      const searchParams = new URLSearchParams({
        track_name: title,
        artist_name: artist
      });
      const searchRes = await fetch(`${API_BASE}/search?${searchParams.toString()}`, { headers });
      if (searchRes.ok) {
        const items = await searchRes.json();
        const best = pickClosestDuration(items, durationSec);
        const result = buildResult(best);
        writeCache(cacheDir, cacheKey, result);
        return result;
      }
    }

    return { status: 'not_found' };
  } catch {
    return { status: 'offline' };
  }
}

module.exports = { fetchLyrics };
