# SPEC.md

Windows desktop app that shows synced lyrics for the song currently playing, in a transparent overlay.

## Stack

- Electron + React + Vite (JavaScript) in `app/`
- C# console helper in `helper/`, targeting `net10.0-windows10.0.19041.0`
- Next.js landing page in `web/`
- Current stable versions of dependencies

## Specification

### Helper (`helper/`)
- Use `GlobalSystemMediaTransportControlsSessionManager`.
- Print one JSON object per line to stdout (UTF-8):
  `{title, artist, album, durationMs, positionMs, updatedAt, isPlaying}`
- Emit on session, track, playback and timeline changes.
- Print `{"status":"idle"}` when nothing is playing.

### App (`app/`)
- Main process starts the helper, restarts it if it crashes, kills it on quit.
- `contextIsolation` on, `nodeIntegration` off, narrow preload bridge.
- Overlay: frameless, transparent, always on top, hidden from taskbar, click-through, bottom-centre by default.
- Tray menu: Show/Hide, Settings, Quit.

### Lyrics
- `GET https://lrclib.net/api/get` with `track_name`, `artist_name`, `album_name`, `duration` (seconds), with a `User-Agent` naming this app.
- If not found, use `/api/search` and pick the closest duration.
- Parse `syncedLyrics` (LRC) and estimate position between helper updates.
- Cache on disk. Ignore late responses for a previous song.
- Handle no lyrics, unsynced only, instrumental and offline.

### UI
- Previous, current and next line, with the current one highlighted smoothly.
- Three original styles. Settings for style, font size, colour, display and timing offset (0.1 s steps), saved between launches.

### Not Included
- Mac, payments, license keys, accounts, word-by-word timing, audio-reactive effects.
- Do not copy any existing app's name or design.

## Steps

0. Create `AGENTS.md`, `SPEC.md`, `.gitignore` and `README.md`.
1. Helper that prints song details.
2. Overlay showing title and artist, with the tray menu.
3. Synced lyrics, with unit tests for the LRC parser and line selection.
4. Styles and settings.
5. Windows installer (`electron-builder`) with a self-contained helper.
6. Landing page: demo video placeholder, features, FAQ, privacy note and download button.
