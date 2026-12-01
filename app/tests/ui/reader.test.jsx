import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ai, set, get, tool } from './setup.js';
import { BASIC, STORY_READY } from '../helpers.js';
import App from '../../src/App.jsx';

const open = () => { location.hash = '#reader'; return render(<App />); };
const book = (c) => c.container.querySelector('.book');

async function paste(c, text) {
  fireEvent.click(screen.getByText('Paste text'));
  fireEvent.change(screen.getByPlaceholderText('Paste a story here'), { target: { value: text } });
  await waitFor(() => expect(screen.getByText('Read this').disabled).toBe(false));
  fireEvent.click(screen.getByText('Read this'));
  await waitFor(() => expect(book(c)).toBeTruthy());
}

describe('Reader', () => {
  it('defaults to sentences below story-ready grammar, with a one-tap switch back', async () => {
    set('vl-gram2', BASIC);
    open();
    await screen.findByText((_, el) => el?.matches?.('.pg-reader .level') && /Using Kaishi/.test(el.textContent));
    expect(screen.getByLabelText('Type').value).toBe('sentences');
    expect(screen.getByLabelText('Length').options[0].textContent).toBe('Short (8 sentences)');
    expect(screen.getByText(/Focus: です/)).toBeTruthy();
    fireEvent.change(screen.getByLabelText('Type'), { target: { value: 'story' } });
    expect(screen.getByText(/Heads up/)).toBeTruthy();
    fireEvent.click(screen.getByText('Switch to Sentences'));
    expect(get('rd-type')).toBe('sentences');
    expect(screen.queryByText(/Heads up/)).toBeNull();
  });

  it('defaults to a story once verbs, を and に are checked', async () => {
    set('vl-gram2', STORY_READY);
    open();
    await screen.findByText((_, el) => el?.matches?.('.pg-reader .level') && /Using Kaishi/.test(el.textContent));
    expect(screen.getByLabelText('Type').value).toBe('story');
  });

  it('reads pasted text: coverage, tap-to-define, finish, rate, saved', async () => {
    set('vl-gram2', BASIC);
    const c = open();
    await screen.findByText((_, el) => el?.matches?.('.pg-reader .level') && /Using Kaishi/.test(el.textContent));
    await paste(c, '今日は寒いです。');
    expect(c.container.querySelector('.seal b').textContent).toBe('50%');
    expect(c.container.querySelector('.w.off').textContent).toContain('寒い');
    expect(c.container.querySelector('.w.off rt').textContent).toBe('さむい'); // furigana on unknown words

    fireEvent.click(c.container.querySelector('.w.off'));
    const pop = c.container.querySelector('.pop');
    expect(pop.textContent).toContain('寒い');
    expect(pop.textContent).toContain('Not on your list');

    fireEvent.click(screen.getByText('I finished reading'));
    expect(screen.getByText('How did it go?')).toBeTruthy();
    expect(screen.getByText('lookups').previousSibling.textContent).toBe('1');
    fireEvent.click(screen.getByText('Just right'));
    expect(get('rd-hist')[0]).toMatchObject({ pct: 50, lookups: 1, rating: 'right' });
    expect(screen.getByText('Saved.')).toBeTruthy();

    const lib = get('rd-lib');
    expect(lib[0]).toMatchObject({ source: 'paste', text: '今日は寒いです。', ka: 200, wk: 5 });
    expect(screen.getByText(/pasted · just right/)).toBeTruthy();
  });

  it('meanings need a key, then load once and are saved with the story', async () => {
    const c = open();
    await screen.findByText((_, el) => el?.matches?.('.pg-reader .level') && /Using Kaishi/.test(el.textContent));
    await paste(c, '今日は寒いです。本が好きです。');
    fireEvent.click(screen.getAllByLabelText('Show meaning')[0]);
    await screen.findByText(/to see meanings/);

    set('rd-key-anthropic', 'k');
    ai.reply = () => tool({ translations: ['It is cold today.', 'I like books.'] });
    fireEvent.click(screen.getAllByLabelText('Show meaning')[1]);
    await screen.findByText('I like books.');
    expect(screen.queryByText('It is cold today.')).toBeNull(); // only the tapped line
    fireEvent.click(screen.getByText('All meanings'));
    await screen.findByText('It is cold today.');
    expect(ai.calls).toHaveLength(1);
    expect(get('rd-lib')[0].trans).toEqual(['It is cold today.', 'I like books.']);
  });

  it('generates a story, repairs it, and saves it', async () => {
    set('vl-gram2', BASIC); set('rd-key-anthropic', 'k'); set('rd-review', false); set('rd-type', 'story');
    let n = 0;
    ai.reply = () => tool(n++ === 0
      ? { title: '朝', text: '今日は寒いです。', new_words: [], questions: [] }
      : { title: '朝', text: '今日は元気です。', new_words: [], questions: [] });
    const c = open();
    await screen.findByText((_, el) => el?.matches?.('.pg-reader .level') && /Using Kaishi/.test(el.textContent));
    fireEvent.click(screen.getByText('Generate story'));
    await screen.findByText('Done. Every word and grammar point is on your list.');
    expect(ai.calls.map((x) => x.body.model)).toEqual(['claude-haiku-5-5', 'claude-sonnet-5-5']);
    expect(book(c).querySelector('h2').textContent).toBe('朝');
    expect(get('rd-lib')[0]).toMatchObject({ source: 'ai', text: '今日は元気です。' });
  });

  it('sentences mode shows a context line above each sentence, used for meanings', async () => {
    set('vl-gram2', BASIC); set('rd-key-anthropic', 'k'); set('rd-review', false);
    set('rd-type', 'sentences'); set('rd-len', '300');
    const eight = ['毎日元気です。', '本が好きです。', ...Array(6).fill('私は元気です。')];
    ai.reply = (url, body) => {
      const p = body.messages[0].content;
      if (p.startsWith('Translate')) return tool({ translations: ["I'm well every day.", 'I like books.'] });
      if (p.startsWith('These are unconnected')) return tool({ contexts: ['(You, telling a friend how you’ve been)', '(You, talking about hobbies)', ...Array(6).fill('(You)')] });
      return tool({ title: '練習', text: eight.join('\n'), new_words: [], questions: [] });
    };
    const c = open();
    await screen.findByText((_, el) => el?.matches?.('.pg-reader .level') && /Using Kaishi/.test(el.textContent));
    fireEvent.click(screen.getByText('Generate story'));
    await waitFor(() => expect(book(c)).toBeTruthy());
    expect([...c.container.querySelectorAll('.ctx')].map((x) => x.textContent).slice(0, 2)).toEqual(['(You, telling a friend how you’ve been)', '(You, talking about hobbies)']);
    expect(get('rd-lib')[0].contexts).toHaveLength(8);
    fireEvent.click(screen.getAllByLabelText('Show meaning')[0]);
    await screen.findByText("I'm well every day.");
    expect(ai.calls.at(-1).body.messages[0].content).toContain('(context: (You, telling a friend how you’ve been))');
  });

  it('reopens and deletes saved stories (two taps)', async () => {
    set('rd-lib', [{ id: 'a1', date: '2026-11-01', source: 'ai', title: '古い話', text: '本が好きです。', new_words: [], questions: [], ka: 100, wk: 3 }]);
    const c = open();
    fireEvent.click(await screen.findByText('古い話'));
    await waitFor(() => expect(book(c)).toBeTruthy());
    const del = screen.getByLabelText('Delete 古い話');
    fireEvent.click(del);
    expect(del.textContent).toBe('Delete?');
    fireEvent.click(del);
    expect(get('rd-lib')).toEqual([]);
  });

  it('copies one sentence or the whole story', async () => {
    const writeText = vi.fn(async () => {});
    Object.defineProperty(navigator, 'clipboard', { value: { writeText }, configurable: true });
    const c = open();
    await screen.findByText((_, el) => el?.matches?.('.pg-reader .level') && /Using Kaishi/.test(el.textContent));
    await paste(c, '今日は寒いです。本が好きです。');
    const second = screen.getAllByLabelText('Copy sentence')[1];
    fireEvent.click(second);
    await waitFor(() => expect(writeText).toHaveBeenLastCalledWith('本が好きです。'));
    await waitFor(() => expect(second.textContent).toBe('✓'));
    fireEvent.click(c.container.querySelector('.w[role=button]'));
    fireEvent.click(screen.getByLabelText('Copy 今日'));
    await waitFor(() => expect(writeText).toHaveBeenLastCalledWith('今日'));
    const story = screen.getByText('Copy story');
    fireEvent.click(story);
    await waitFor(() => expect(writeText).toHaveBeenLastCalledWith('今日は寒いです。本が好きです。'));
    await waitFor(() => expect(story.textContent).toBe('Copied'));
  });

  it('notes color-code a sentence, save with the story, and can be deleted', async () => {
    const c = open();
    await screen.findByText((_, el) => el?.matches?.('.pg-reader .level') && /Using Kaishi/.test(el.textContent));
    await paste(c, '今日は寒いです。本が好きです。');
    fireEvent.click(screen.getAllByLabelText('Note on this sentence')[1]);
    fireEvent.change(screen.getByRole('textbox', { name: 'Note on this sentence' }), { target: { value: 'why が?' } });
    fireEvent.click(screen.getByRole('radio', { name: 'Blue' }));
    fireEvent.click(screen.getByText('Save'));
    const noted = c.container.querySelectorAll('.sl')[1];
    expect(noted.className).toContain('note-blue');
    expect(noted.textContent).toContain('✎ why が?');
    expect(get('rd-lib')[0].notes).toEqual({ 1: { text: 'why が?', color: 'blue' } });

    fireEvent.click(screen.getByText('Story note'));
    fireEvent.change(screen.getByRole('textbox', { name: 'Note on the whole story' }), { target: { value: 'reread tomorrow' } });
    fireEvent.click(screen.getByText('Save'));
    expect(get('rd-lib')[0].notes.story).toEqual({ text: 'reread tomorrow', color: 'yellow' });

    fireEvent.click(screen.getByText('✎ why が?'));
    fireEvent.click(screen.getByText('Delete'));
    expect(c.container.querySelectorAll('.sl')[1].className).not.toContain('noted');
    expect(Object.keys(get('rd-lib')[0].notes)).toEqual(['story']);
  });

  it('Ask tutor sends the sentence and note to the tutor, answered in English', async () => {
    set('rd-key-anthropic', 'k');
    ai.reply = () => ({ content: [{ type: 'text', text: 'Here が marks what you like.' }], usage: {} });
    const c = open();
    await screen.findByText((_, el) => el?.matches?.('.pg-reader .level') && /Using Kaishi/.test(el.textContent));
    await paste(c, '今日は寒いです。本が好きです。');
    fireEvent.click(screen.getAllByLabelText('Note on this sentence')[1]);
    fireEvent.change(screen.getByRole('textbox', { name: 'Note on this sentence' }), { target: { value: 'why が?' } });
    fireEvent.click(screen.getByText('Ask tutor'));
    await waitFor(() => expect(location.hash).toBe('#chat'));
    await screen.findByText('Here が marks what you like.');
    const sent = ai.calls.at(-1).body;
    expect(sent.model).toBe('claude-sonnet-5-5');
    expect(sent.max_tokens).toBe(1500);
    expect(sent.system[0].text).toContain('READING QUESTIONS');
    expect(sent.messages.at(-1).content[0].text).toMatch(/^\[Reading question\][\s\S]*本が好きです。[\s\S]*why が\?/);
    expect(screen.getByText('Reading question')).toBeTruthy();
    expect(get('ch-role')).toBe('tutor');
    expect(get('ch-ask')).toBe(null);
    expect(get('ch-hist-tutor').at(-1)).toMatchObject({ role: 'assistant', english: true });
    expect(get('rd-lib')[0].notes[1].text).toBe('why が?'); // the note is kept
  });

  it('shows a clear error without a key', async () => {
    open();
    await screen.findByText((_, el) => el?.matches?.('.pg-reader .level') && /Using Kaishi/.test(el.textContent));
    expect(screen.getByText(/Add your API key on the Settings page to generate stories/)).toBeTruthy();
  });
});
