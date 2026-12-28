# Lyrics Overlay

A Windows desktop app that displays synced lyrics for the currently playing song in a transparent, click-through overlay.

## Layout

- `app/` — Electron + React + Vite desktop app
- `helper/` — C# console helper (`net10.0-windows10.0.19041.0`) reading Windows media sessions
- `web/` — Next.js landing page

## Prerequisites

- Node.js (current LTS / stable)
- .NET 10 SDK (for `helper/`)

See [SPEC.md](SPEC.md) for the full specification and build steps.
