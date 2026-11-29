# Japanese Tools

A small static site (installable as a PWA) with two tools, switched with the nav bar at the top.

## Vocab list (`index.html`)

Turns "Kaishi words known + WaniKani level + grammar points known" into an allowed-vocab list and a ready-to-paste AI practice prompt.

- **Generator:** enter how many Kaishi 1.5k words you know and your WaniKani level; get the allowed words grouped by part of speech.
- **Grammar checklist:** grammar points in Tae Kim order; checked points are added to the list.
- **Practice types:** scenarios, dialogue, short story, JP→EN, EN→JP, roleplay, reading questions.
- **Copy prompt / Copy list only:** full AI prompt (rules + self-check + practice + list) or just the list.
- **Master list:** all words, searchable, filterable to your allowed list.
- All options are remembered in `localStorage` (per device).

## Wanikanify (`wanikanify.html`)

Adds WaniKani mnemonics and kanji breakdowns to an Anki deck (e.g. Kaishi 1.5k). Upload an `.apkg`, paste your own WaniKani API token, and the deck is rebuilt in the browser. Nothing goes to a server except your token, which goes only to WaniKani.

## Files

| File | What it is |
|---|---|
| `index.html` | Vocab list tool |
| `wanikanify.html` | Wanikanify tool |
| `data.json` | Word data: `[word, reading, meaning, kaishi_index, wk_level, part_of_speech]`, one record per line |
| `manifest.webmanifest`, icons | PWA install metadata |
| `sw.js` | Service worker: caches site files, libraries and fonts for offline use. Never caches WaniKani API responses. |

Parts of speech in `data.json` were tagged automatically with fugashi + unidic-lite, so some may be wrong.

## Deploy (Cloudflare Pages)

Create a Pages project from this repo with build output directory `site` and no build command. Then open the URL in Safari → Share → Add to Home Screen.

**After changing any file, bump `VERSION` in `sw.js`** so installed copies pick up the update.
