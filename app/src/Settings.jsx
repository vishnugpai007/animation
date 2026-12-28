import React, { useEffect, useState } from 'react';

export default function Settings() {
  const [settings, setSettings] = useState({
    style: 'minimal',
    fontSize: 26,
    color: '#ffffff',
    displayId: null,
    offsetSec: 0
  });
  const [displays, setDisplays] = useState([]);

  useEffect(() => {
    if (!window.lyricsAPI) return;
    window.lyricsAPI.getSettings().then((data) => {
      if (data) setSettings(data);
    });
    window.lyricsAPI.getDisplays().then((list) => {
      if (Array.isArray(list)) setDisplays(list);
    });
  }, []);

  async function update(partial) {
    const next = { ...settings, ...partial };
    setSettings(next);
    if (window.lyricsAPI) {
      await window.lyricsAPI.saveSettings(partial);
    }
  }

  return (
    <div className="settings-page">
      <h1>Overlay Settings</h1>

      <label className="field">
        <span>Style</span>
        <select
          value={settings.style}
          onChange={(e) => update({ style: e.target.value })}
        >
          <option value="minimal">Minimal</option>
          <option value="pill">Pill</option>
          <option value="glow">Glow</option>
        </select>
      </label>

      <label className="field">
        <span>Font size ({settings.fontSize}px)</span>
        <input
          type="range"
          min="16"
          max="44"
          step="1"
          value={settings.fontSize}
          onChange={(e) => update({ fontSize: Number(e.target.value) })}
        />
      </label>

      <label className="field">
        <span>Colour</span>
        <input
          type="color"
          value={settings.color}
          onChange={(e) => update({ color: e.target.value })}
        />
      </label>

      <label className="field">
        <span>Display</span>
        <select
          value={settings.displayId ?? ''}
          onChange={(e) =>
            update({ displayId: e.target.value ? Number(e.target.value) : null })
          }
        >
          <option value="">Primary display</option>
          {displays.map((d) => (
            <option key={d.id} value={d.id}>
              {d.label}
            </option>
          ))}
        </select>
      </label>

      <label className="field">
        <span>Timing offset ({settings.offsetSec.toFixed(1)} s)</span>
        <input
          type="number"
          min="-10"
          max="10"
          step="0.1"
          value={settings.offsetSec}
          onChange={(e) => update({ offsetSec: Number(e.target.value) || 0 })}
        />
      </label>
    </div>
  );
}
