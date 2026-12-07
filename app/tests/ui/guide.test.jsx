import { it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { get } from './setup.js';
import App from '../../src/App.jsx';

const go = async (hash) => act(async () => { location.hash = hash; window.dispatchEvent(new HashChangeEvent('hashchange')); });

it('contents → lesson → tap a word → card; the Guide tab returns to the open lesson', async () => {
  location.hash = '#guide';
  const { container } = render(<App />);
  await screen.findByRole('heading', { level: 1, name: 'Japanese Grammar Guide' });
  expect(screen.getByText('0 / 70 read')).toBeTruthy();
  fireEvent.click(screen.getByText('Expressing State-of-Being'));
  await go('#guide/3.2');
  await screen.findByText('Declaring that something is so using', { exact: false });
  expect(get('gd-last')).toBe('3.2');

  await waitFor(() => expect(container.querySelectorAll('.g-body .gw').length).toBeGreaterThan(20));
  const word = [...container.querySelectorAll('.g-body .vocab .gw')].find((w) => w.textContent === '学生');
  fireEvent.click(word);
  const card = await screen.findByRole('dialog', { name: 'Meaning of 学生' });
  expect(card.textContent).toContain('This lesson');
  expect(card.textContent).toContain('student');
  expect(card.textContent).toContain('JMdict');

  await go('#reader');
  expect(screen.getByRole('link', { name: 'Guide' }).getAttribute('href')).toBe('#guide/3.2');
  await go('#guide/3.2');
  expect(container.querySelector('.g-lesson h1').textContent).toContain('Expressing State-of-Being');
});

const swipe = (el, [x0, y0], [x1, y1]) => {
  fireEvent.touchStart(el, { touches: [{ clientX: x0, clientY: y0 }] });
  fireEvent.touchMove(el, { touches: [{ clientX: x1, clientY: y1 }] });
  fireEvent.touchEnd(el, { changedTouches: [{ clientX: x1, clientY: y1 }] });
};

it('swipe left / right moves between lessons; pulling down at the top opens the contents', async () => {
  location.hash = '#guide/3.6-ex';
  const { container } = render(<App />);
  await waitFor(() => expect(container.querySelector('.g-lesson h1')?.textContent).toContain('Negative Verbs'));
  const lesson = () => container.querySelector('.g-lesson');

  swipe(lesson(), [300, 400], [150, 410]);
  await waitFor(() => expect(location.hash).toBe('#guide/3.7'));
  await go('#guide/3.7');
  await waitFor(() => expect(container.querySelector('.g-lesson h1')?.textContent).toContain('Past Tense'));

  swipe(lesson(), [100, 400], [260, 395]);
  await waitFor(() => expect(location.hash).toBe('#guide/3.6-ex'));
  await go('#guide/3.6');

  // a sideways swipe on a table scrolls the table, nothing else
  await waitFor(() => expect(container.querySelector('.g-lesson .tbl-scroll')).toBeTruthy());
  swipe(container.querySelector('.g-lesson .tbl-scroll'), [300, 400], [100, 400]);
  expect(location.hash).toBe('#guide/3.6');

  swipe(lesson(), [200, 150], [205, 320]);
  await waitFor(() => expect(location.hash).toBe('#guide'));
});

it('My words rewrites only this page’s examples, keeps the original a tap away, and can be turned off', async () => {
  localStorage.setItem('rd-key-anthropic', '"k"');
  const { ai } = await import('./setup.js');
  ai.reply = (url, body) => {
    const keys = [...body.messages[0].content.matchAll(/^\[([^\]]+)\]/gm)].map((m) => m[1]);
    return { content: [{ type: 'tool_use', name: 'respond', input: { items: keys.map((k) => ({ key: k, jp: '私は⟦食べない⟧。', en: 'I do not eat.' })) } }], stop_reason: 'tool_use' };
  };
  location.hash = '#guide/3.6';
  const { container } = render(<App />);
  await waitFor(() => expect(container.querySelector('.g-lesson h1')?.textContent).toContain('Negative Verbs'));
  fireEvent.click(screen.getByRole('button', { name: 'My words' }));
  await screen.findByText(/examples use your words/);
  expect(ai.calls[0].body.model).toBe('claude-sonnet-5-5');
  const first = container.querySelector('.g-body .mine-row');
  expect(first.textContent).toContain('私は食べない。');
  expect(container.querySelector('.g-body').textContent).not.toContain('アリスは食べない。'); // original hidden…
  fireEvent.click(screen.getAllByRole('button', { name: 'Show the original sentence' })[0]);
  expect(container.querySelector('.g-body .orig').textContent).toContain('アリスは食べない。'); // …one tap away
  expect(JSON.parse(localStorage.getItem('gd-mine-3.6')).items).toBeTruthy();
  expect(JSON.parse(localStorage.getItem('gd-mine-on'))).toEqual({ '3.6': true });

  // Other pages are untouched until you turn it on there.
  await go('#guide/3.7');
  await waitFor(() => expect(container.querySelector('.g-lesson h1')?.textContent).toContain('Past Tense'));
  expect(screen.getByRole('button', { name: 'My words' }).getAttribute('aria-pressed')).toBe('false');
  expect(ai.calls).toHaveLength(1);
  expect(localStorage.getItem('gd-mine-3.7')).toBe(null);

  // Turning it off shows the original text again (the rewrite stays saved for next time).
  await go('#guide/3.6');
  await waitFor(() => expect(container.querySelector('.g-body .mine-row')).toBeTruthy());
  fireEvent.click(screen.getByRole('button', { name: 'My words' }));
  expect(container.querySelector('.g-body .mine-row')).toBe(null);
  expect(container.querySelector('.g-body').textContent).toContain('アリスは食べない。');
});

it('the word card closes on a tap outside it or a scroll, and switches on a tap on another word', async () => {
  location.hash = '#guide/3.2';
  const { container } = render(<App />);
  await waitFor(() => expect(container.querySelectorAll('.g-body .vocab .gw').length).toBeGreaterThan(2));
  const words = () => [...container.querySelectorAll('.g-body .vocab .gw')];
  const card = () => container.querySelector('.wcard');
  const pause = () => act(() => new Promise((r) => setTimeout(r, 5)));

  fireEvent.click(words().find((w) => w.textContent === '学生'));
  await pause();
  fireEvent.pointerDown(card()); // tapping inside keeps it
  expect(card()).toBeTruthy();
  const other = words().find((w) => w.textContent === '元気');
  fireEvent.pointerDown(other); fireEvent.click(other); // another word switches it
  await waitFor(() => expect(card().getAttribute('aria-label')).toBe('Meaning of 元気'));
  await pause();
  fireEvent.pointerDown(container.querySelector('.g-body p')); // anywhere else closes it
  expect(card()).toBe(null);

  fireEvent.click(words().find((w) => w.textContent === '学生'));
  await pause();
  await act(async () => { window.scrollY = 10; window.dispatchEvent(new Event('scroll')); document.dispatchEvent(new Event('scroll')); });
  expect(card()).toBeTruthy(); // a nudge doesn't count
  await act(async () => { window.scrollY = 300; document.dispatchEvent(new Event('scroll')); });
  expect(card()).toBe(null);
});

it('Summarize this page: patterns, key points, what you can say now; cached per lesson', async () => {
  localStorage.setItem('rd-key-anthropic', '"k"');
  const { ai } = await import('./setup.js');
  ai.reply = () => ({ content: [{ type: 'tool_use', name: 'respond', input: {
    patterns: [{ form: 'Noun + じゃない', meaning: 'is not [noun]', example: '学生じゃない。', example_en: 'Is not student.' }],
    key_points: ['じゃない and だった are not declarative like だ.'],
    you_can_now: [{ what: 'Say what something is not', example: '友達じゃない。', example_en: 'Is not a friend.' }],
  } }], stop_reason: 'tool_use' });
  location.hash = '#guide/3.2';
  const { container, unmount } = render(<App />);
  await waitFor(() => expect(container.querySelector('.g-lesson h1')?.textContent).toContain('State-of-Being'));
  fireEvent.click(screen.getByRole('button', { name: 'Summarize this page' }));
  const sum = await screen.findByRole('region', { name: 'Page summary' });
  expect(sum.textContent).toContain('Patterns');
  expect(sum.textContent).toContain('Noun + じゃない');
  expect(sum.textContent).toContain('Key points');
  expect(sum.textContent).toContain('What you can say now');
  const sent = ai.calls[0].body;
  expect(sent.model).toBe('claude-sonnet-5-5');
  expect(sent.messages[0].content).toContain('3.2.2 Conjugating to the negative state-of-being');
  expect(JSON.parse(localStorage.getItem('gd-sum-3.2')).patterns).toHaveLength(1);

  unmount(); // reopening shows the saved summary with no new call
  const again = render(<App />);
  await waitFor(() => expect(again.container.querySelector('.g-sum h2')?.textContent).toBe('Summary'));
  expect(ai.calls).toHaveLength(1);
});

it('practice page: type answers, get checked, saved, show answers', async () => {
  location.hash = '#guide/3.2-ex';
  const { container } = render(<App />);
  await waitFor(() => expect(container.querySelector('.g-lesson h1')?.textContent).toContain('Expressing State-of-Being Exercises'));
  expect(container.querySelector('.g-lesson h1 .num').textContent).toBe('3.2');
  expect(container.querySelector('.mw-tog')).toBeNull();
  expect(screen.queryByText('Summarize this page')).toBeNull();

  const inputs = container.querySelectorAll('.drill input');
  expect(inputs).toHaveLength(40);
  fireEvent.change(inputs[0], { target: { value: 'これだ' } });
  fireEvent.keyDown(inputs[0], { key: 'Enter' });
  fireEvent.change(inputs[1], { target: { value: 'これだった' } });
  fireEvent.blur(inputs[1]);
  await waitFor(() => expect(inputs[0].closest('.dr-row').className).toContain('ok'));
  expect(inputs[1].closest('.dr-row').className).toContain('bad');
  expect(container.querySelector('.dr-score').textContent).toBe('1 / 20 right · 1 to fix');
  expect(JSON.parse(localStorage.getItem('gd-drill-3.2-ex-1')).values[0]).toBe('これだ');

  fireEvent.click(screen.getAllByText('Show answers')[1]);
  await waitFor(() => expect(container.querySelectorAll('.dr-ans').length).toBe(12));
  expect(container.querySelectorAll('.dr-ans')[0].textContent).toBe('大学だ。');
});

it('practice problems: sends every section up to the pick, shows mixed drills with explanations, keeps the set', async () => {
  localStorage.setItem('rd-key-anthropic', '"k"');
  const { ai } = await import('./setup.js');
  ai.reply = () => ({ content: [{ type: 'tool_use', name: 'respond', input: { sections: [
    { kind: 'particles', title: 'Fill in the particle.', items: [{ pre: '私', post: '学生だ。', answers: ['は'], why: 'は marks the topic.', tests: '3.4' }] },
    { kind: 'meaning', title: 'What does it mean?', items: [{ q: '友達じゃない。', choices: ['Is a friend.', 'Is not a friend.'], answers: ['Is not a friend.'], why: 'じゃない is negative.', tests: '3.2' }] },
    { kind: 'reading', title: 'Read and answer.', passage: 'これは車だ。', items: [{ q: 'これは何？', choices: ['車', '学校'], answers: ['車'], why: 'The passage says so.', tests: '3.2' }] },
  ] } }], stop_reason: 'tool_use' });
  location.hash = '#guide';
  const { container, unmount } = render(<App />);
  await waitFor(() => expect(container.querySelector('.g-prac-link')).not.toBeNull());
  await go('#guide/practice/3.4');
  await waitFor(() => expect(container.querySelector('.g-prac h1')?.textContent).toBe('Practice problems'));
  expect(container.querySelector('.pr-setup select').value).toBe('3.4');
  expect(container.textContent).toContain('Sends 4 sections (3.1 → 3.4)');

  fireEvent.click(screen.getByRole('button', { name: 'Generate' }));
  await waitFor(() => expect(container.querySelectorAll('.pr-sec')).toHaveLength(3));
  const sent = ai.calls[0].body.messages[0].content;
  expect(sent).toContain('=== SECTION 3.1 ');
  expect(sent).toContain('=== SECTION 3.4 ');
  expect(sent).not.toContain('=== SECTION 3.5 ');
  expect(container.querySelector('.pr-passage').textContent).toBe('これは車だ。');

  const input = container.querySelector('.pr-sec .drill input');
  fireEvent.change(input, { target: { value: 'は' } });
  fireEvent.keyDown(input, { key: 'Enter' });
  await waitFor(() => expect(input.closest('.dr-row').className).toContain('ok'));
  expect(input.closest('.dr-row').querySelector('.dr-why').textContent).toContain('は marks the topic.');
  fireEvent.click(screen.getByRole('button', { name: 'Is not a friend.' }));
  await waitFor(() => expect(screen.getByRole('button', { name: 'Is not a friend.' }).closest('.dr-row').className).toContain('ok'));

  unmount(); // the set and answers survive a reload
  const again = render(<App />);
  await waitFor(() => expect(again.container.querySelectorAll('.pr-sec')).toHaveLength(3));
  expect(again.container.querySelector('.pr-sec .drill input').value).toBe('は');
  expect(ai.calls).toHaveLength(1);
});

it('a lesson links to practice problems up to itself', async () => {
  location.hash = '#guide/3.5';
  const { container } = render(<App />);
  await waitFor(() => expect(container.querySelector('.g-prac-here')).not.toBeNull());
  expect(container.querySelector('.g-prac-here').getAttribute('href')).toBe('#guide/practice/3.5');
});

it('例 next to a Tofugu link writes examples for that point with your words, saved per point', async () => {
  localStorage.setItem('rd-key-anthropic', '"k"');
  const { ai } = await import('./setup.js');
  ai.reply = () => ({ content: [{ type: 'tool_use', name: 'respond', input: { items: [{ jp: '学校⟦に⟧行く。', en: 'Go to school.' }, { jp: '私は⟦食べない⟧。', en: 'I do not eat.' }] } }], stop_reason: 'tool_use' });
  location.hash = '#guide/3.8';
  const { container } = render(<App />);
  await waitFor(() => expect(container.querySelector('.g-lesson h1')?.textContent).toContain('Particles used with verbs'));
  expect(screen.getByRole('link', { name: 'Particle に ↗' })).toBeTruthy(); // the article is still only a link
  fireEvent.click(screen.getByRole('button', { name: 'Examples with my words: Particle に' }));
  const panel = await screen.findByRole('region', { name: 'Particle に examples with your words' });
  await waitFor(() => expect(panel.textContent).toContain('学校に行く。'));
  expect(panel.querySelector('.hl').textContent).toBe('に');
  expect(ai.calls[0].body.messages[0].content).toContain('GRAMMAR POINT: Particle に');
  expect(get('gd-pt-particle-ni').items).toHaveLength(2);

  // Closing and reopening uses the saved set; no new call.
  fireEvent.click(screen.getByRole('button', { name: 'Examples with my words: Particle に' }));
  expect(screen.queryByRole('region', { name: 'Particle に examples with your words' })).toBe(null);
  fireEvent.click(screen.getByRole('button', { name: 'Examples with my words: Particle に' }));
  await screen.findByText(/2 examples with your words/);
  const n = ai.calls.length;
  fireEvent.click(screen.getByRole('button', { name: 'New set' }));
  await waitFor(() => expect(ai.calls.length).toBeGreaterThan(n));
});
