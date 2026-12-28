import React, { useEffect, useMemo, useState } from 'react';
import { parseLrc, getActiveLineIndex } from './lyrics/lrc.js';

export default function App() {
  const [media, setMedia] = useState({ status: 'idle' });
  const [lyrics, setLyrics] = useState({ status: 'idle' });
  const [positionMs, setPositionMs] = useState(0);

  useEffect(() => {
    if (!window.lyricsAPI) return undefined;
    const offMedia = window.lyricsAPI.onMediaState((state) => {
      setMedia(state);
      if (state && typeof state.positionMs === 'number') {
        setPositionMs(state.positionMs);
      }
    });
    const offLyrics = window.lyricsAPI.onLyricsState((state) => {
      setLyrics(state);
    });
    return () => {
      offMedia();
      offLyrics();
    };
  }, []);

  useEffect(() => {
    if (!media || media.status === 'idle' || !media.isPlaying) return undefined;

    const basePos = media.positionMs ?? 0;
    const baseTime = media.updatedAt ?? Date.now();

    const timer = setInterval(() => {
      setPositionMs(basePos + (Date.now() - baseTime));
    }, 100);

    return () => clearInterval(timer);
  }, [media]);

  const parsedLines = useMemo(() => {
    if (lyrics.status !== 'synced') return [];
    return parseLrc(lyrics.syncedLyrics);
  }, [lyrics]);

  if (!media || media.status === 'idle' || !media.title) {
    return null;
  }

  if (lyrics.status === 'synced' && parsedLines.length > 0) {
    const activeIndex = getActiveLineIndex(parsedLines, positionMs);
    const prevLine = activeIndex > 0 ? parsedLines[activeIndex - 1].text : '';
    const currentLine = activeIndex >= 0 ? parsedLines[activeIndex].text : media.title;
    const nextLine =
      activeIndex + 1 < parsedLines.length ? parsedLines[activeIndex + 1].text : '';

    return (
      <div className="overlay">
        <div className="lyric-line prev">{prevLine || '\u00A0'}</div>
        <div className="lyric-line current">{currentLine}</div>
        <div className="lyric-line next">{nextLine || '\u00A0'}</div>
      </div>
    );
  }

  let statusText = media.artist || '';
  if (lyrics.status === 'instrumental') statusText = 'Instrumental';
  else if (lyrics.status === 'unsynced') statusText = 'Unsynced lyrics available';
  else if (lyrics.status === 'not_found') statusText = 'No lyrics found';
  else if (lyrics.status === 'offline') statusText = 'Offline — lyrics unavailable';

  return (
    <div className="overlay">
      <div className="track-title">{media.title}</div>
      {statusText && <div className="track-artist">{statusText}</div>}
    </div>
  );
}
