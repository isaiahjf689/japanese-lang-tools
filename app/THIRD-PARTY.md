# Third-party content

## Japanese Grammar Guide (public/guide/*.json, except dict.json)

*Japanese Grammar Guide* by Tae Kim, November 21, 2012 edition (http://www.guidetojapanese.org/learn/grammar).
Released under the Creative Commons Attribution-NonCommercial-ShareAlike 3.0 license
(https://creativecommons.org/licenses/by-nc-sa/3.0/). The text is reproduced word for word; it was converted from the
PDF into structured JSON for display (`scripts/extract-guide.py`), and the only changes are layout and the removal of
hyphens that existed only where a word broke across a line. These files are shared under the same license and may not
be used commercially.

## Dictionary (public/guide/dict.json)

Derived from JMdict, the property of the Electronic Dictionary Research and Development Group (EDRDG), used under the
Creative Commons Attribution-ShareAlike 4.0 licence and the Group's conditions (https://www.edrdg.org/edrdg/licence.html).
Built with `scripts/build-guide-dict.mjs` from the JMdict data in the `@johnmorrisdotca/jisho` package (JMdict_e as of
2026-11). `dict.json` is shared under the same licence.
