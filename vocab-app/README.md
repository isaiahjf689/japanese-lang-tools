# Allowed Vocab List

A small offline-capable web app (PWA) that turns "Kaishi words known + WaniKani level + grammar points known" into an allowed-vocab list and a ready-to-paste AI practice prompt.

## Features

- **Generator:** enter how many Kaishi 1.5k words you know and your WaniKani level; get the allowed words grouped by part of speech.
- **Grammar checklist:** grammar points in Tae Kim order; checked points are added to the list.
- **Practice types:** scenarios, dialogue, short story, JP→EN, EN→JP, roleplay, reading questions.
- **Copy prompt / Copy list only:** full AI prompt (rules + self-check + practice + list) or just the list.
- **Master list:** all words, searchable, filterable to your allowed list.
- All options are remembered in `localStorage` (per device).

## Files

| File | What it is |
|---|---|
| `index.html` | The whole app (HTML, CSS, JS) |
| `data.json` | Word data: `[word, reading, meaning, kaishi_index, wk_level, part_of_speech]`, one record per line |
| `manifest.webmanifest`, icons | PWA install metadata |
| `sw.js` | Service worker: caches the app for offline use |

Parts of speech were tagged automatically with fugashi + unidic-lite, so some may be wrong.

## Deploy (Cloudflare Pages)

Create a Pages project from this repo with build output directory `vocab-app` and no build command. Then open the URL in Safari → Share → Add to Home Screen.

**After changing `index.html` or `data.json`, bump `VERSION` in `sw.js`** so installed copies pick up the update.
