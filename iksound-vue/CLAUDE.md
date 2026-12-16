# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project

IkSound is a static Vue 3 site for searching, playing and downloading Epidemic Sound's free low-quality preview files. It hosts no content and calls Epidemic's open endpoints from the browser. Keep it to the previews (`lqMp3Url`), which come without a license (see `../README.md`).

The git root is one level up. This folder is the current app; the sibling `../IkSound/` is a Blazor (.NET) implementation of the same idea.

## Commands

Run from this folder:

```sh
npm install
npm run dev       # Vite dev server, served under /IkSound/
npm run proxy     # local CORS proxy; set http://localhost:8787/ in the sidebar box
npm run build     # output in dist/
npm run preview   # serve the built output
# deploy: every push to main publishes to GitHub Pages (../.github/workflows/deploy.yml)
```

There is no test runner, linter or type checker, so `npm run build` and checking in the browser are the only verification.

The API base URL is `VITE_EPIDEMIC_URL` in `.env`.

## Architecture

Plain JavaScript with `<script setup>` components, Tailwind 3 and no store. Entry is `src/main.js`; routes are in `src/router.js`.

### Requests and the CORS proxy

The browser cannot call Epidemic directly, so requests go through a user-configurable proxy. `src/corsSetting.js` is a `localStorage`-backed ref shared by the sidebar input, the CORS info page, the API client and downloads.

- `src/api.js`: a request interceptor builds the full Epidemic URL with its query, URL-encodes it and appends it to the proxy URL. It drops falsy params. A network error with no response redirects to `/cors`.
- `src/utils.js` `download()`: prefixes the proxy to the MP3 URL **without** encoding it, so a proxy has to accept both forms.
- Audio playback and waveform JSON are loaded directly, without the proxy.

### Routing

- Hash history (for GitHub Pages) with Vite `base: "/IkSound/"`.
- `App.vue` keys `RouterView` on `route.fullPath`, so any change of path or query remounts the page. Pages load data in `onMounted` and do not watch the route.
- `/search` is driven entirely by the query string: `term`, `genre`, `mood` and `sfx`. `sfx` must always be present, because `SearchPage.vue` calls `.toLowerCase()` on it.
- `/track/:id` is linked with the track's `publicSlug`.

### Search and playback

`MusicPage.vue` and `SoundsPage.vue` fetch a flat tag list, nest it with `buildTagTree` (`src/tags.js`) and render links into `/search` through the recursive `TagItem.vue`.

`src/player.js` owns playback: a single `Audio` element and a reactive `player` state (`trackId`, `playing`, `progress`), so only one track can play. Use `toggle(track)` and `playAt(track, at)`; `WaveformPlayer.vue` draws the waveform with progress and click-to-seek. `router.afterEach` stops playback on navigation.

`SearchPage.vue` handles loading and infinite scroll for `TrackListItem.vue` rows. `TrackPage.vue` shows one track.

### External dependency

`Waveform.vue` imports `waveform-data` from a jsDelivr URL, not from `node_modules`.
