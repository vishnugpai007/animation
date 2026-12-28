import React, { useEffect, useMemo, useState } from 'react';
import { parseLrc, getActiveLineIndex } from './lyrics/lrc.js';
import Settings from './Settings.jsx';

const DEFAULT_SETTINGS = {
  style: 'minimal',
  fontSize: 26,
  color: '#ffffff',
  displayId: null,
  offsetSec: 0
};

export default function App() {
  const isSettings = window.location.hash === '#settings';
  const [media, setMedia] = useState({ status: 'idle' });
  const [lyrics, setLyrics] = useState({ status: 'idle' });
  const [settings, setSettings] = useState(DEFAULT_SETTINGS);
  const [positionMs, setPositionMs] = useState(0);

  useEffect(() => {
    if (isSettings || !window.lyricsAPI) return undefined;

    window.lyricsAPI.getSettings().then((data) => {
      if (data) setSettings(data);
    });

    const offMedia = window.lyricsAPI.onMediaState((state) => {
      setMedia(state);
      if (state && typeof state.positionMs === 'number') {
        setPositionMs(state.positionMs);
      }
    });
    const offLyrics = window.lyricsAPI.onLyricsState((state) => {
      setLyrics(state);
    });
    const offSettings = window.lyricsAPI.onSettingsChanged((next) => {
      if (next) setSettings(next);
    });

    return () => {
      offMedia();
      offLyrics();
      offSettings();
    };
  }, [isSettings]);

  useEffect(() => {
    if (isSettings || !media || media.status === 'idle' || !media.isPlaying) {
      return undefined;
    }

    const basePos = media.positionMs ?? 0;
    const baseTime = media.updatedAt ?? Date.now();

    const timer = setInterval(() => {
      setPositionMs(basePos + (Date.now() - baseTime));
    }, 100);

    return () => clearInterval(timer);
  }, [isSettings, media]);

  const parsedLines = useMemo(() => {
    if (lyrics.status !== 'synced') return [];
    return parseLrc(lyrics.syncedLyrics);
  }, [lyrics]);

  if (isSettings) {
    return <Settings />;
  }

  if (!media || media.status === 'idle' || !media.title) {
    return null;
  }

  const adjustedPos = positionMs + (settings.offsetSec || 0) * 1000;
  const overlayStyle = {
    '--lyric-color': settings.color || '#ffffff',
    '--lyric-size': `${settings.fontSize || 26}px`
  };
  const className = `overlay style-${settings.style || 'minimal'}`;

  if (lyrics.status === 'synced' && parsedLines.length > 0) {
    const activeIndex = getActiveLineIndex(parsedLines, adjustedPos);
    const prevLine = activeIndex > 0 ? parsedLines[activeIndex - 1].text : '';
    const currentLine = activeIndex >= 0 ? parsedLines[activeIndex].text : media.title;
    const nextLine =
      activeIndex + 1 < parsedLines.length ? parsedLines[activeIndex + 1].text : '';

    return (
      <div className={className} style={overlayStyle}>
        <div className="lyric-inner">
          <div className="lyric-line prev">{prevLine || '\u00A0'}</div>
          <div className="lyric-line current">{currentLine}</div>
          <div className="lyric-line next">{nextLine || '\u00A0'}</div>
        </div>
      </div>
    );
  }

  let statusText = media.artist || '';
  if (lyrics.status === 'instrumental') statusText = 'Instrumental';
  else if (lyrics.status === 'unsynced') statusText = 'Unsynced lyrics available';
  else if (lyrics.status === 'not_found') statusText = 'No lyrics found';
  else if (lyrics.status === 'offline') statusText = 'Offline — lyrics unavailable';

  return (
    <div className={className} style={overlayStyle}>
      <div className="lyric-inner">
        <div className="track-title">{media.title}</div>
        {statusText && <div className="track-artist">{statusText}</div>}
      </div>
    </div>
  );
}
