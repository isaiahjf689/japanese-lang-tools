# Japanese Tools

**Live:** https://isaiahjf689.github.io/japanese-lang-tools/

A small static site (installable as a PWA) with three pages, switched with the nav bar at the top: Reader, Chat and Settings. The installed app opens on the Reader.

## Settings (`index.html`)

AI provider and API key (shared by Reader and Chat), plus your level:

Turns "Kaishi words known + WaniKani level + grammar points known" into an allowed-vocab list and a ready-to-paste AI practice prompt.

- **Generator:** enter how many Kaishi 1.5k words you know and your WaniKani level; get the allowed words grouped by part of speech.
- **Grammar checklist:** grammar points in Tae Kim order; checked points are added to the list.
- **Practice types:** scenarios, dialogue, short story, JP→EN, EN→JP, roleplay, reading questions.
- **Copy prompt / Copy list only:** full AI prompt (rules + self-check + practice + list) or just the list.
- **Master list:** all words, searchable, filterable to your allowed list.
- All options are remembered in `localStorage` (per device).

## Reader (`reader.html`)

A graded reader built on the same word list and grammar you set on the Vocab list page.

- **Sentences vs stories:** until verbs plus を and に are checked, the Reader defaults to unconnected example sentences (8/12/18), which read far more naturally at low grammar. Picking a connected story before then shows a warning with a one-tap switch.
- **Grammar focus:** the most recently checked grammar point is used on purpose (about half the sentences, or 3+ times in a story).
- **Generate:** an AI writes a story, dialogue or diary entry at your level (your own API key for Anthropic, OpenAI-compatible or Gemini, set on Settings and stored only in your browser). The text is tokenized in the browser (kuromoji.js) and checked word by word; off-list words trigger up to two automatic rewrites.
- **Naturalness check (on by default):** a second model (default Claude Sonnet 5.5) edits the story for native-sounding phrasing and particle nuance within your list. Its changes are re-checked word by word; any that add unknown words are undone. A collapsible panel shows each before/after with the reason.
- **Grammar check:** every particle, verb form and ending is mapped to the grammar checklist on Settings. Grammar you haven't checked is listed as "do not use" for the writer, flagged with a purple underline, and repaired like unknown words; the naturalness reviewer can't add any. Chat uses the same check.
- **Line-by-line meanings:** one sentence per line, each with a 訳 button that reveals its English underneath (plus Show/Hide all). Translations are fetched on first reveal in one call, then saved with the story.
- **Paste:** read any Japanese text against your list.
- **Saved stories:** every generated or pasted story is saved on the device automatically (searchable, reopenable, deletable). Reopening re-checks it against your current list, so old stories show your progress.
- **Reading:** tap any word for reading, meaning and its Kaishi/WK position; furigana for new words, all, or off; new and off-list words highlighted; text-to-speech.
- **After reading:** known-word %, lookups, time and characters/minute; comprehension questions (AI-graded if a key is set); rate the story too easy / just right / too hard. History and level-up tips are kept on this device.

## Chat (`chat.html`)

Text-chat practice with three roles, each kept within your word list and grammar:

- **Tutor** (polite です/ます, corrects every message with particle nuance notes). Default model: Claude Sonnet 5.5.
- **Friend** (casual plain forms, notes only for real mistakes). Default: Claude Haiku 5.5.
- **Girlfriend** (casual, warm, wholesome; notes only for real mistakes). Default: Claude Haiku 5.5.

Each role has its own saved conversation. Replies are tokenized for tap-to-define, furigana and off-list highlighting, with text-to-speech. Anthropic requests use prompt caching on the system prompt and conversation, and an estimated running cost is shown per chat. Provider and key come from Settings.

## Files

| File | What it is |
|---|---|
| `index.html` | Settings: AI key, level, grammar, prompt generator |
| `reader.html` | Graded reader |
| `chat.html` | Chat practice (tutor / friend / girlfriend) |
| `data.json` | Word data: `[word, reading, meaning, kaishi_index, wk_level, part_of_speech]`, one record per line |
| `manifest.webmanifest`, icons | PWA install metadata |
| `sw.js` | Service worker: caches site files, libraries and fonts for offline use. Never caches WaniKani API responses. |

Parts of speech in `data.json` were tagged automatically with fugashi + unidic-lite, so some may be wrong.

## Deploy

Pushes to `main` that touch `site/` deploy automatically to GitHub Pages via `.github/workflows/pages.yml` (repo Settings → Pages → Source must be **GitHub Actions**). Open the live URL in Safari → Share → Add to Home Screen.

**After changing any file, bump `VERSION` in `sw.js`** so installed copies pick up the update.
