import React, { useEffect, useState } from 'react';

export default function App() {
  const [media, setMedia] = useState({ status: 'idle' });

  useEffect(() => {
    if (!window.lyricsAPI) return undefined;
    return window.lyricsAPI.onMediaState((state) => {
      setMedia(state);
    });
  }, []);

  if (!media || media.status === 'idle' || !media.title) {
    return null;
  }

  return (
    <div className="overlay">
      <div className="track-title">{media.title}</div>
      {media.artist && <div className="track-artist">{media.artist}</div>}
    </div>
  );
}
