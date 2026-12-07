# Japanese Tools

**Live:** https://isaiahjf689.github.io/japanese-lang-tools/

A React app (installable as a PWA) with three pages: **Reader**, **Chat** and **Settings**. Everything is kept in your browser's `localStorage`; AI calls go straight from the browser to the provider with your own key.

## Pages

**Settings** (`#settings`): AI provider and key (shared by Reader and Chat), your level (Kaishi words known + WaniKani level), the Tae Kim grammar checklist, and a copy-paste practice prompt for any AI chat. The master list searches every word.

**Reader** (`#reader`, the default): graded reading at your level.

- Until verbs plus を and に are checked, it defaults to unconnected example sentences, which read far more naturally at low grammar. Each sentence gets a short English context line (who is speaking, the situation) so dropped subjects are clear; it also feeds translations and Ask tutor. The most recently checked grammar point is used on purpose.
- An AI writes the text; it's tokenized in the browser (kuromoji) and checked word by word and form by form. Unknown words and unchecked grammar trigger up to two minimal repairs by the reviewer model.
- Optional naturalness check: a second model edits for native phrasing; edits that would add unknown words or grammar are undone.
- Tap a word for reading, meaning and Kaishi/WK position; 訳 reveals a line's English (fetched once, saved with the story). Furigana, highlighting, text-to-speech.
- Notes: ✎ on any sentence (or Story note) adds a color-coded note, saved with the story. **Ask tutor** sends the sentence or story plus your note to the Tutor chat, which answers in English.
- Switching tabs keeps your place; if the app is closed, it reopens the story you were reading where you left off.
- Every story is saved automatically. After reading: coverage, lookups, speed, comprehension questions, a difficulty rating and level-up tips.

**Guide** (`#guide`): Tae Kim's *Japanese Grammar Guide*, word for word, laid out for reading on a phone: contents with read checkmarks and search, lessons with "on this page" jumps, vocabulary cards, rule boxes, tables, text size, and previous/next. Tap any Japanese word for a card with its meaning from the lesson's own vocabulary list, your deck (with Kaishi / WaniKani position) and JMdict. It remembers the open lesson and where you were in each one. Swipe left/right for next/previous (the page follows your finger and slides), pull down at the top for the contents. **Tofugu links**: under a section heading, chips open the matching Tofugu grammar article (e.g. 3.8.2 → Particle に, に vs で) when there is one; the mapping lives in `src/lib/guide/tofugu.js`. Each chip has a **例** button: it writes 8 fresh example sentences for that grammar point using only your words (the taught part highlighted, English underneath), replaces any that still use an unknown word, and saves the set per point (`gd-pt-<slug>`) until you ask for a new one or your level changes. Only the link points to Tofugu; none of the article is copied. **Summarize this page** (end of each lesson) lists the patterns it teaches, the key points, and what it lets you say, with examples; saved per lesson. **My words** (per page) rewrites that lesson's example sentences with vocabulary from your level, keeping the grammar, particles, conjugation and highlight; the original stays one tap away (原) and the guide files are never changed. **Practice pages** (`3.2-ex` … `3.7-ex`, each right after its lesson) are Tae Kim's online exercises as fill-in drills: type kanji or kana, it's checked on Enter or when you move on (punctuation ignored, では accepted for じゃ), with Show / Show answers / Reset and a score; answers are saved per page. Drills can be typed answers, particle blanks inside a sentence or dialogue, or tap-to-choose (ru-verb / u-verb / exception). **Practice problems** (`#guide/practice`, from the contents page or the link at the end of any lesson, which preselects it): pick a section and every section from 3.1 up to it is sent to the AI, which writes a fresh mixed set (particle blanks, conjugation, pick the right form, what does it mean, spot the mistake, transform, unscramble, best reply, read and answer; never English → Japanese). About 40% test the newest section; each answer comes with a short explanation and the section it tests. Optionally limited to your words. Uses the reviewer model; the whole guide up to 6.10 is about 150k tokens. The last set and your answers are kept. See `THIRD-PARTY.md` for the guide's and JMdict's licenses.

**Chat** (`#chat`): tutor, friend or girlfriend, each limited to your words and grammar, with tap-to-define replies, per-role history, prompt caching (Anthropic) and a running cost estimate.

## Code

```
src/
  lib/                  plain JS, no React except small hooks
    storage.js          localStorage + useStored hook (keys unchanged from the old pages)
    data.js level.js    word data, allowed words and grammar for your level
    tokenizer.js        client for public/tok-worker.js
    wordcheck.js        grouping tokens into words; known / new / off-list / grammar
    grammar.js          token → grammar point, checked against your checklist
    grammarList.js      the checklist (Tae Kim order)
    sentences.js text.js speech.js
    models.js           models, defaults, prices
    ai/                 one file per provider + index.js (ask, chatCall)
    prompts/            every prompt and JSON schema
    reader/             generate pipeline, review, library, history, translations
    chat/               conversation storage
  components/           shared UI (Nav, Word, WordPopup, ModelPicker, …)
  pages/{reader,chat,settings}/
  styles/
public/                 data.json, kuromoji + dictionary, worker, icons, manifest, sw.js
tests/lib  tests/ui     vitest; uses the real dictionary and word data
```

```
npm ci
npm run dev       # local dev server
npm test          # all tests
npm run build     # → dist/
```

Rebuilding the guide (only needed if the source changes):

```
python3 scripts/extract-guide.py grammar_guide.pdf public/guide     # needs: pip install pymupdf
node scripts/build-guide-dict.mjs <path to @johnmorrisdotca/jisho package> public/guide
```

`data.json` rows are `[word, reading, meaning, kaishi_index, wk_level, part_of_speech]`. Parts of speech were tagged automatically, so a few may be wrong.

## Deploy

Pushes to `main` that touch `app/` run the tests, build, and deploy `dist/` to GitHub Pages (`.github/workflows/pages.yml`). Pull requests run the tests and build only. The service worker's version and file list are filled in at build time, and each build writes `version.json`. The app compares it with its own build id on launch, on return and every minute, and shows the update banner when they differ. There's nothing to bump.

`reader.html` and `chat.html` still exist as redirects for old bookmarks and home-screen installs.
