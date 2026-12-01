#!/usr/bin/env python3
"""Extracts Tae Kim's Japanese Grammar Guide (PDF, 2012-11-21 edition) into structured JSON, word for word.

Usage: python3 scripts/extract-guide.py grammar_guide.pdf public/guide/

Output: public/guide/index.json (chapters and lessons) and public/guide/<lesson>.json (blocks).
Blocks: h (heading), label, p, ol, ul, box, table. Text is a list of runs: "plain" or [text, style, url?]
where style letters are b (bold), i (italic), h (orange highlight), a (link).

The guide is (c) Tae Kim, released under Creative Commons Attribution-NonCommercial-ShareAlike 3.0.
"""
import json, os, re, sys, unicodedata
from collections import Counter
import pymupdf

PDF, OUT = sys.argv[1], sys.argv[2]
doc = pymupdf.open(PDF)

FIRST_PAGE = 10          # "Chapter 1": everything before is title and contents
HEADER_Y, FOOTER_Y = 45, 745
LEFT = 57                # body text left edge
RIGHT_WRAP = 548        # justified lines end ≈555; a line ending before this broke on purpose
ORANGE, BLUE, WHITE = 0xE28400, 0x0000FF, 0xFFFFFF

# The PDF writes many kanji as Kangxi radical code points (⼈ for 人). Map only those to normal kanji.
def fix_cjk(s):
    s = s.replace('\uffff', '')  # a glyph the PDF could not encode
    return ''.join(unicodedata.normalize('NFKC', c) if 0x2E80 <= ord(c) <= 0x2FDF else c for c in s)

JP = re.compile(r'[぀-ヿ㐀-鿿＀-￯々〆〜「」『』、。・]')

def style_of(span, link):
    f, st = span['font'], ''
    if 'Bold' in f: st += 'b'
    if 'Italic' in f or 'Oblique' in f: st += 'i'
    if span['color'] == ORANGE: st += 'h'
    if link or span['color'] == BLUE: st += 'a'
    return st

# ---------------------------------------------------------------- page model

class Line:
    def __init__(self, spans):
        self.spans = sorted(spans, key=lambda s: s['x0'])
        self.x0 = min(s['x0'] for s in spans); self.x1 = max(s['x1'] for s in spans)
        self.y0 = min(s['y0'] for s in spans); self.y1 = max(s['y1'] for s in spans)
        self.size = max(s['size'] for s in spans)
        t = ''
        for i, s in enumerate(self.spans):
            if i and s['x0'] - self.spans[i - 1]['x1'] > 2 and needs_space(t[-1:], s['text'][:1]): t += ' '
            t += s['text']
        self.text = t
        self.bold = all('b' in s['st'] for s in self.spans if s['text'].strip())

def spans_of(page, links):
    out = []
    for b in page.get_text('dict')['blocks']:
        for l in b.get('lines', []):
            for s in l['spans']:
                if not s['text'].strip() and not s['text']: continue
                x0, y0, x1, y1 = s['bbox']
                if y0 < HEADER_Y or y0 > FOOTER_Y: continue
                cx, cy = (x0 + x1) / 2, (y0 + y1) / 2
                link = next((u for r, u in links if r.x0 - 1 <= cx <= r.x1 + 1 and r.y0 - 1 <= cy <= r.y1 + 1), None)
                st = style_of(s, link)
                out.append({'text': fix_cjk(s['text']), 'x0': x0, 'x1': x1, 'y0': y0, 'y1': y1, 'size': round(s['size'], 1),
                            'font': s['font'], 'color': s['color'], 'st': st, 'url': link})
    # Box borders are drawn partly with lone "." glyphs; drop them.
    def lone_dot(s):
        if s['text'].strip() != '.' or not (290 < s['x0'] < 340): return False
        near = [o for o in out if o is not s and abs(o['y1'] - s['y1']) < 3 and (abs(o['x1'] - s['x0']) < 3 or abs(s['x1'] - o['x0']) < 3)]
        return not near
    return [s for s in out if not lone_dot(s)]

def group_lines(spans):
    """Spans on the same baseline (within 3pt) form a line."""
    spans = sorted(spans, key=lambda s: (round(s['y1']), s['x0']))
    lines, cur = [], []
    for s in spans:
        if cur and abs(s['y1'] - cur[-1]['y1']) > 3 and abs((s['y0'] + s['y1']) / 2 - (cur[-1]['y0'] + cur[-1]['y1']) / 2) > 4:
            lines.append(Line(cur)); cur = []
        cur.append(s)
    if cur: lines.append(Line(cur))
    # Drop decoration-only lines (box corners are drawn as "." glyphs at x≈316).
    return [l for l in sorted(lines, key=lambda l: (l.y0, l.x0)) if l.text.strip() not in ('', '.')]

def inside(s, r, pad=1):
    cx, cy = (s['x0'] + s['x1']) / 2, (s['y0'] + s['y1']) / 2
    return r.x0 - pad <= cx <= r.x1 + pad and r.y0 - pad <= cy <= r.y1 + pad

# ---------------------------------------------------------------- runs

def runs_from_spans(spans, join_space):
    """Merges spans into runs with styles. join_space: put a space before this span's text."""
    runs = []
    for s, sp in spans:
        t = s['text']
        if sp and runs: t = ' ' + t if not t.startswith(' ') else t
        st, url = s['st'], s['url']
        if runs and runs[-1][1] == st and runs[-1][2] == url:
            runs[-1][0] += t
        else:
            runs.append([t, st, url])
    return runs

def needs_space(prev, nxt):
    if not prev or not nxt: return False
    a, b = prev[-1], nxt[0]
    if a in ' \n' or b in ' \n': return False
    if JP.match(a) and (JP.match(b) or b in '-+＋'): return False
    if JP.match(b) and a in '-+＋(（': return False
    return True

def lines_to_runs(lines, hard_breaks=True):
    """Joins lines: wrapped lines with a space (or nothing between Japanese), deliberate breaks with \n."""
    items = []
    for i, l in enumerate(lines):
        for j, s in enumerate(l.spans):
            sep = False
            if j == 0 and i > 0:
                prev = lines[i - 1]
                if hard_breaks and prev.x1 < RIGHT_WRAP:
                    items.append(({'text': '\n', 'st': '', 'url': None}, False)); sep = False
                else:
                    sep = 'join'
            items.append((s, sep))
    # Resolve joins (dehyphenation and spacing).
    out = []
    for s, sep in items:
        s = dict(s)
        if sep == 'join' and out:
            prev = out[-1][0]
            pt = prev['text'].rstrip()
            if re.search(r'[A-Za-z]-$', pt) and re.match(r'[a-z]', s['text']):
                word = re.search(r'([A-Za-z]+)-$', pt).group(1) + re.match(r'[a-z]+', s['text']).group(0)
                compound = bool(re.search(r'[A-Za-z]+-[A-Za-z]+-$', pt))  # word-for-|word
                if compound or (word.lower() in HYPHENATED and word.lower() not in VOCAB_WORDS):
                    prev['text'] = pt; JOINS.append(('keep-hyphen', pt[-20:], s['text'][:15]))
                else:
                    prev['text'] = pt[:-1]; JOINS.append(('join', pt[-20:], s['text'][:15]))
                out.append((s, False)); continue
            prev['text'] = pt
            out.append((s, needs_space(pt, s['text'].lstrip())))
            s['text'] = s['text'].lstrip()
            continue
        out.append((s, False))
    runs = runs_from_spans(out, True)
    # tidy: spaces never belong inside a styled run
    fixed = []
    for t, st, url in runs:
        if (st or url) and t != t.strip():
            lead, core, trail = t[:len(t) - len(t.lstrip())], t.strip(), t[len(t.rstrip()):]
            if lead: fixed.append([lead, '', None])
            if core: fixed.append([core, st, url])
            if trail: fixed.append([trail, '', None])
        else:
            fixed.append([t, st, url])
    merged = []
    for r in fixed:
        if merged and merged[-1][1] == r[1] and merged[-1][2] == r[2]: merged[-1][0] += r[0]
        else: merged.append(r)
    runs = merged
    cleaned = []
    for t, st, url in runs:
        t = re.sub(r'[ \t]+', ' ', t)
        if not t: continue
        cleaned.append(t if not st and not url else ([t, st, url] if url else [t, st]))
    if cleaned and isinstance(cleaned[0], str): cleaned[0] = cleaned[0].lstrip()
    if cleaned and isinstance(cleaned[-1], str): cleaned[-1] = cleaned[-1].rstrip()
    return [c for c in cleaned if c]

def plain(runs):
    return ''.join(r if isinstance(r, str) else r[0] for r in runs)

# Words seen whole (for dehyphenation decisions)
ALLTEXT = '\n'.join(fix_cjk(doc[p].get_text()) for p in range(FIRST_PAGE, len(doc)))
VOCAB_WORDS = Counter(w.lower() for w in re.findall(r'[A-Za-z]+', ALLTEXT))
# Pairs written with a real hyphen somewhere mid-line (overlapping, so state-of-being gives state-of and of-being).
HYPHENATED = set((a + b).lower() for a, b in re.findall(r'(?=([A-Za-z]+)-([A-Za-z]+))', ALLTEXT.replace('-\n', '#')))
JOINS = []  # (decision, left, right) for review

# ---------------------------------------------------------------- tables and boxes

def page_regions(page):
    """Returns (boxes, tables): boxes [{rect, title_rect}], tables [{rect, title_rect, head_rects}]"""
    boxes, tabletitles, yellows, grays, hlines, vlines = [], [], [], [], [], []
    dark = []
    for d in page.get_drawings():
        r, f = d['rect'], d.get('fill')
        f = f and tuple(round(c, 2) for c in f)
        if d['type'] == 'fs' and f == (0.9, 0.9, 0.9) and r.height > 18: boxes.append(r)
        elif f == (0.4, 0.4, 0.4): dark.append(r)
        elif f == (0.9, 0.9, 0.9) and r.height < 18: tabletitles.append(r)
        elif f == (1.0, 0.99, 0.72): yellows.append(r)
        for it in d['items']:
            if it[0] == 'l':
                p1, p2 = it[1], it[2]
                if abs(p1.y - p2.y) < 0.5: hlines.append((min(p1.x, p2.x), max(p1.x, p2.x), p1.y))
                elif abs(p1.x - p2.x) < 0.5: vlines.append((p1.x, min(p1.y, p2.y), max(p1.y, p2.y)))
            elif it[0] == 're' and d['type'] != 'fs':
                rr = it[1]
                if rr.height < 1.5: hlines.append((rr.x0, rr.x1, rr.y0))
                elif rr.width < 1.5: vlines.append((rr.x0, rr.y0, rr.y1))
    bx = []
    for r in boxes:
        t = next((d for d in dark if abs(d.y1 - r.y0) < 14 and d.x0 >= r.x0 - 2 and d.x0 < r.x0 + 30), None)
        bx.append({'rect': r, 'title': t})
    tabs = []
    for t in tabletitles:
        # the table runs down from its title while ruling lines / yellow cells continue under it
        bottom = t.y1
        xs = (t.x0 - 2, t.x1 + 2)
        changed = True
        while changed:
            changed = False
            for (a, b, y) in hlines:
                if a >= xs[0] - 3 and b <= xs[1] + 3 and bottom - 1 <= y <= bottom + 22 and y > bottom:
                    bottom = y; changed = True
            for (x, a, b) in vlines:
                if xs[0] - 3 <= x <= xs[1] + 3 and a <= bottom + 2 and b > bottom:
                    bottom = b; changed = True
            for y in yellows:
                if y.x0 >= xs[0] - 3 and y.x1 <= xs[1] + 3 and y.y0 <= bottom + 3 and y.y1 > bottom:
                    bottom = y.y1; changed = True
        rect = pymupdf.Rect(t.x0, t.y0, t.x1, bottom)
        heads = [y for y in yellows if rect.contains(y) or (y.y0 >= rect.y0 - 1 and y.y1 <= rect.y1 + 1 and y.x0 >= rect.x0 - 2 and y.x1 <= rect.x1 + 2)]
        hl = sorted(set(round(y, 1) for (a, b, y) in hlines if a >= rect.x0 - 3 and b <= rect.x1 + 3 and rect.y0 - 1 <= y <= rect.y1 + 1))
        vl = sorted(set(round(x, 1) for (x, a, b) in vlines if rect.x0 - 3 <= x <= rect.x1 + 3 and a >= rect.y0 - 2 and b <= rect.y1 + 2))
        tabs.append({'rect': rect, 'title': t, 'heads': heads, 'hl': hl, 'vl': vl})
    return bx, tabs

def cluster(vals, tol):
    out = []
    for v in sorted(vals):
        if out and v - out[-1][-1] <= tol: out[-1].append(v)
        else: out.append([v])
    return [sum(c) / len(c) for c in out]

def build_table(tab, spans):
    rect, title = tab['rect'], tab['title']
    tspans = [s for s in spans if inside(s, title)]
    body = [s for s in spans if inside(s, rect) and not inside(s, title)]
    # Columns: vertical rules if the table has them, else yellow header cell edges, else text clusters.
    vl = cluster(tab['vl'], 2)
    if len(vl) > 2:  # inner rules, not just the outer frame
        edges = vl
    elif tab['heads']:
        hy = min(h.y0 for h in tab['heads'])
        first = [h for h in tab['heads'] if abs(h.y0 - hy) < 2]
        edges = sorted(set([rect.x0] + [h.x0 for h in first] + [h.x1 for h in first] + [rect.x1]))
        edges = cluster(edges, 3)
    else:
        edges = [rect.x0, rect.x1]
    cols = [(edges[i], edges[i + 1]) for i in range(len(edges) - 1) if edges[i + 1] - edges[i] > 6]
    # Rows: text baselines.
    rows_y = cluster([round((s['y0'] + s['y1']) / 2) for s in body], 4)
    rows = []
    for ry in rows_y:
        rs = [s for s in body if abs((s['y0'] + s['y1']) / 2 - ry) <= 5]
        cells = []
        for (a, b) in cols:
            cs = sorted([s for s in rs if a - 1 <= (s['x0'] + s['x1']) / 2 <= b + 1], key=lambda s: s['x0'])
            items = []
            for i, s in enumerate(cs):
                sp = i > 0 and s['x0'] - cs[i - 1]['x1'] > 2
                items.append((s, sp))
            runs = runs_from_spans(items, True)
            cell = [r[0] if not r[1] and not r[2] else ([r[0], r[1], r[2]] if r[2] else [r[0], r[1]]) for r in runs]
            cx = (a + b) / 2
            if any(h.x0 - 1 <= cx <= h.x1 + 1 and h.y0 - 1 <= ry <= h.y1 + 1 for h in tab['heads']): cell = {'h': cell}
            cells.append(cell)
        rows.append({'cells': cells, 'head': False})
    # Merge text that wrapped onto a second line within the same cell (no ruling line between).
    if tab['hl']:
        merged = []
        for ry, row in zip(rows_y, rows):
            if merged and not any(merged[-1]['_y'] < y < ry for y in tab['hl']) and len(tab['hl']) > 2:
                for i, c in enumerate(row['cells']):
                    prev = merged[-1]['cells'][i]
                    pr, cr = (prev['h'] if isinstance(prev, dict) else prev), (c['h'] if isinstance(c, dict) else c)
                    if cr:
                        new = pr + (['\n'] if pr else []) + cr
                        merged[-1]['cells'][i] = {'h': new} if isinstance(prev, dict) else new
            else:
                row['_y'] = ry; merged.append(row)
        rows = merged
    for r in rows: r.pop('_y', None)
    title_text = ' '.join(s['text'] for s in sorted(tspans, key=lambda s: s['x0'])).strip()
    return {'t': 'table', 'title': title_text, 'rows': [r['cells'] for r in rows]}

# ---------------------------------------------------------------- blocks

NUM = re.compile(r'^\s*(\d+)\.(?:\s|$)')
BULLET = re.compile(r'^\s*[•∙·]\s*')

def classify(line):
    if line.size >= 24: return 'chapter'
    if line.size >= 17: return 'section'
    if line.size >= 14: return 'subsection'
    return 'text'

def make_blocks(lines, in_box=False):
    """Groups lines into blocks. Returns list of block dicts with '_lines' kept for later joins."""
    blocks = []
    i = 0
    base_x = min((l.x0 for l in lines), default=LEFT)
    while i < len(lines):
        l = lines[i]
        kind = classify(l)
        if kind != 'text':
            # number and title can be separate lines at the same y; collect lines at this size/y
            same = [l]
            while i + 1 < len(lines) and classify(lines[i + 1]) == kind and lines[i + 1].y0 - same[-1].y1 < (40 if kind == 'chapter' else 8):
                i += 1; same.append(lines[i])
            text = ''
            for x in same:
                t = x.text.strip()
                text += (' ' if text and needs_space(text[-1:], t[:1]) else '') + t
            text = fix_ws(text)
            blocks.append({'t': kind, 'text': text, '_y': l.y0})
            i += 1; continue
        m, bu = NUM.match(l.text), BULLET.match(l.text)
        if (m or bu) and l.x0 < base_x + 40:
            kind = 'ol' if m else 'ul'
            group = [l]; i += 1
            while i < len(lines) and classify(lines[i]) == 'text' and not NUM.match(lines[i].text) and not BULLET.match(lines[i].text) \
                    and lines[i].x0 > l.x0 + 6 and lines[i].y0 - group[-1].y1 < 16:
                group.append(lines[i]); i += 1
            runs = lines_to_runs(group)
            runs = strip_marker(runs, NUM if m else BULLET)
            item = {'n': int(m.group(1)) if m else None, 'runs': runs, '_x': l.x0, '_lines': group}
            last_n = blocks[-1]['items'][-1]['n'] if blocks and blocks[-1]['t'] == kind else None
            same_list = kind == 'ul' or (last_n is not None and item['n'] == last_n + 1)
            if blocks and blocks[-1]['t'] == kind and same_list and abs(blocks[-1]['_x'] - l.x0) < 8 and l.y0 - blocks[-1]['_y1'] < 40:
                blocks[-1]['items'].append(item); blocks[-1]['_y1'] = group[-1].y1
            else:
                blocks.append({'t': kind, 'items': [item], '_x': l.x0, '_y': l.y0, '_y1': group[-1].y1})
            continue
        # paragraph / label
        group = [l]; i += 1
        while i < len(lines) and classify(lines[i]) == 'text' and not ((NUM.match(lines[i].text) or BULLET.match(lines[i].text)) and lines[i].x0 < base_x + 40) \
                and lines[i].y0 - group[-1].y1 < 9 and not (group[-1].bold and not lines[i].bold and len(group) == 1 and group[0].x1 < 400):
            group.append(lines[i]); i += 1
        if len(group) == 1 and l.bold and l.x1 < 450:
            blocks.append({'t': 'label', 'runs': [l.text.strip()], '_y': l.y0, '_y1': l.y1, '_lines': group})
        else:
            blocks.append({'t': 'p', 'runs': lines_to_runs(group), '_y': l.y0, '_y1': group[-1].y1, '_lines': group, '_x': l.x0})
    return blocks

def fix_ws(t):
    return re.sub(r'\s+', ' ', t).strip()

def strip_marker(runs, rx):
    if not runs: return runs
    first = runs[0]
    if isinstance(first, str): runs[0] = rx.sub('', first, count=1).lstrip()
    else: first[0] = rx.sub('', first[0], count=1).lstrip()
    runs = [r for r in runs if (r if isinstance(r, str) else r[0])]
    if runs and not isinstance(runs[0], str): runs[0][0] = runs[0][0].lstrip()
    return runs

# ---------------------------------------------------------------- run over pages

all_blocks = []   # (page, block)
for pno in range(FIRST_PAGE, len(doc)):
    page = doc[pno]
    links = [(pymupdf.Rect(l['from']), l.get('uri')) for l in page.get_links() if l.get('uri')]
    spans = spans_of(page, links)
    boxes, tables = page_regions(page)
    used = set()
    placed = []  # (y, block)
    for tab in tables:
        blk = build_table(tab, spans)
        placed.append((tab['title'].y0, blk))
        for k, s in enumerate(spans):
            if inside(s, tab['rect']) or inside(s, tab['title']): used.add(k)
    for bx in boxes:
        r = bx['rect']; t = bx['title']
        title_sp = [s for k, s in enumerate(spans) if t is not None and inside(s, t) and k not in used]
        inner = [s for k, s in enumerate(spans) if inside(s, r) and k not in used and not (t is not None and inside(s, t))]
        for k, s in enumerate(spans):
            if inside(s, r) or (t is not None and inside(s, t)): used.add(k)
        blk = {'t': 'box', 'title': fix_ws(' '.join(s['text'] for s in sorted(title_sp, key=lambda s: s['x0']))),
               'blocks': make_blocks(group_lines(inner), in_box=True)}
        placed.append(((t.y0 if t is not None else r.y0), blk))
    flow = [s for k, s in enumerate(spans) if k not in used]
    for b in make_blocks(group_lines(flow)):
        placed.append((b['_y'], b))
    placed.sort(key=lambda p: p[0])
    for y, b in placed:
        b['_page'] = pno
        all_blocks.append(b)

# ---------------------------------------------------------------- join across pages, then split into lessons

def ends_sentence(runs):
    t = plain(runs).rstrip()
    return bool(re.search(r'[.!?:。！？」)）]$', t))

def starts_continuation(runs):
    t = plain(runs).lstrip()
    return bool(t) and (t[0].islower() or t[0] in ',;)')

joined = []
for b in all_blocks:
    if joined:
        p = joined[-1]
        if b['t'] == 'p' and p['t'] == 'p' and p['_page'] + 1 == b['_page'] and b['_y'] < 80 and p['_lines'][-1].y1 > 660 \
                and (not ends_sentence(p['runs']) or starts_continuation(b['runs'])):
            sep = ' ' if needs_space(plain(p['runs'])[-1:], plain(b['runs'])[:1]) else ''
            p['runs'] = p['runs'] + ([sep] if sep else []) + b['runs']
            p['_lines'] = b['_lines']; p['_page'] = b['_page']; continue
        if b['t'] in ('ol', 'ul') and p['t'] == b['t'] and p['_page'] + 1 == b['_page'] and b['_y'] < 80 \
                and b['items'][0]['n'] and p['items'][-1]['n'] and b['items'][0]['n'] == p['items'][-1]['n'] + 1:
            p['items'] += b['items']; p['_page'] = b['_page']; continue
    joined.append(b)

def clean(b):
    out = {k: v for k, v in b.items() if not k.startswith('_')}
    if b['t'] in ('ol', 'ul'):
        out['items'] = [{k: v for k, v in it.items() if not k.startswith('_')} for it in b['items']]
        if b['t'] == 'ol': out['start'] = out['items'][0]['n'] or 1
        for it in out['items']: it.pop('n', None)  # items are consecutive from start
    if b['t'] == 'box': out['blocks'] = [clean(x) for x in b['blocks']]
    return out

chapters, lesson = [], None
for b in joined:
    if b['t'] == 'chapter':
        m = re.match(r'Chapter (\d+)\s*(.*)', b['text'])
        chapters.append({'n': int(m.group(1)) if m else len(chapters) + 1, 'title': (m.group(2) if m else b['text']).strip(), 'lessons': []})
        lesson = None; continue
    if not chapters: continue
    if b['t'] == 'section':
        m = re.match(r'(\d+\.\d+)\s+(.*)', b['text'])
        lesson = {'id': m.group(1) if m else b['text'], 'title': (m.group(2) if m else b['text']).strip(), 'blocks': [], 'page': b['_page'] + 1}
        chapters[-1]['lessons'].append(lesson); continue
    if lesson is None:
        lesson = {'id': f"{chapters[-1]['n']}.0", 'title': chapters[-1]['title'], 'blocks': [], 'page': b['_page'] + 1}
        chapters[-1]['lessons'].append(lesson)
    if b['t'] == 'subsection':
        m = re.match(r'(\d+\.\d+\.\d+)\s+(.*)', b['text'])
        lesson['blocks'].append({'t': 'h', 'id': m.group(1) if m else '', 'text': (m.group(2) if m else b['text']).strip()})
        continue
    lesson['blocks'].append(clean(b))

os.makedirs(OUT, exist_ok=True)
index = {'title': 'Japanese Grammar Guide', 'author': 'Tae Kim', 'edition': 'November 21, 2012',
         'license': 'Creative Commons Attribution-NonCommercial-ShareAlike 3.0', 'chapters': []}
for c in chapters:
    ch = {'n': c['n'], 'title': c['title'], 'lessons': []}
    for l in c['lessons']:
        ch['lessons'].append({'id': l['id'], 'title': l['title'], 'page': l['page'],
                              'subs': [b['text'] for b in l['blocks'] if b['t'] == 'h']})
        with open(os.path.join(OUT, f"{l['id']}.json"), 'w') as f:
            json.dump({'id': l['id'], 'title': l['title'], 'chapter': c['title'], 'blocks': l['blocks']}, f, ensure_ascii=False, separators=(',', ':'))
    index['chapters'].append(ch)
with open(os.path.join(OUT, 'index.json'), 'w') as f:
    json.dump(index, f, ensure_ascii=False, separators=(',', ':'))
with open(os.path.join(OUT, '..', 'guide-joins.txt') if os.environ.get('GUIDE_DEBUG') else os.devnull, 'w') as f:
    for j in JOINS: f.write('\t'.join(j) + '\n')
print(len(chapters), 'chapters,', sum(len(c['lessons']) for c in chapters), 'lessons')
