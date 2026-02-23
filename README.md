# Jam Sesh

A React + TypeScript + Vite app to view guitar chords for full albums in track order. Search for an artist, pick an album, and play along with auto-scrolling chord charts. Chord data is pulled from Ultimate Guitar via a small backend proxy.

## Setup

1. **Install frontend dependencies**
   ```bash
   npm install
   ```

2. **Install server dependencies** (required for chord search and content)
   ```bash
   cd server
   npm install
   cd ..
   ```

3. **Run the app** (starts both the Vite dev server and the API)
   ```bash
   npm run dev
   ```
   Frontend: http://localhost:5173 — Backend API: http://localhost:3001

4. **Optional**: To use a different API URL, set `VITE_API_URL` in a `.env` file (e.g. `VITE_API_URL=http://localhost:3001`).

## Features

- Search artists via MusicBrainz, then choose an album
- Track list in album order; each track shows chord versions from Ultimate Guitar
- Version switcher per track; selection is remembered (localStorage)
- Auto-scroll in the chord viewer for play-along
- Tracks with no chord charts appear disabled with “No chords”

## Tech

- **Frontend**: Vite, React 18, TypeScript, React Router, Zustand, DOMPurify
- **Album/track data**: MusicBrainz API
- **Chord/tab data**: Ultimate Guitar (via `ultimate-guitar` npm in the backend)
