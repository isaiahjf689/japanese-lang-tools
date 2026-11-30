import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';
import { ai, set, get, text } from './setup.js';
import { BASIC } from '../helpers.js';
import App from '../../src/App.jsx';

const open = () => { location.hash = '#chat'; return render(<App />); };
const ready = () => screen.findByText(/words · \d+ grammar ·/);

describe('Chat', () => {
  it('sends a message, checks the reply word by word and tracks cost', async () => {
    set('rd-key-anthropic', 'k'); set('vl-gram2', BASIC);
    ai.reply = () => text('今日は寒いですね。\n---\nNice!', { input_tokens: 1000, output_tokens: 1000 });
    const c = open();
    await ready();
    fireEvent.change(screen.getByLabelText('Message'), { target: { value: 'こんにちは' } });
    fireEvent.click(screen.getByText('Send'));
    await screen.findByText('Nice!');
    await waitFor(() => expect(c.container.querySelector('.ai .w.off')).toBeTruthy());
    expect(c.container.querySelector('.ai .w.off').textContent).toContain('寒い');
    expect(screen.getByText('1 word off your list')).toBeTruthy();
    expect(screen.getByText('1 grammar you haven\'t checked')).toBeTruthy(); // ね

    const sent = ai.calls[0].body;
    expect(sent.model).toBe('claude-sonnet-5-5'); // tutor default
    expect(sent.messages.map((m) => m.role)).toEqual(['user', 'user']); // hidden start + message
    expect(get('ch-hist-tutor').map((m) => m.role)).toEqual(['user', 'user', 'assistant']);
    expect(get('ch-cost-tutor')).toBeCloseTo((1000 * 2 + 1000 * 10) / 1e6);
    expect(screen.getByText('this chat ≈ 1¢')).toBeTruthy();
  });

  it('keeps a separate conversation per role and can start fresh', async () => {
    set('ch-hist-friend', [{ role: 'user', content: 'やあ' }, { role: 'assistant', content: '元気？' }]);
    set('ch-cost-friend', 0.05);
    open();
    await ready();
    expect(screen.getByText(/let tutor start/)).toBeTruthy();
    fireEvent.click(screen.getByRole('button', { name: 'Friend' }));
    expect(get('ch-role')).toBe('friend');
    await screen.findByText('やあ');
    fireEvent.click(screen.getByText('New conversation'));
    expect(get('ch-hist-friend')).toEqual([]);
    expect(get('ch-cost-friend')).toBe(0);
    expect(screen.getByText(/let friend start/)).toBeTruthy();
  });

  it('lets the AI start, and shows API errors inline', async () => {
    set('rd-key-anthropic', 'k');
    ai.reply = () => ({ error: { message: 'overloaded' } });
    open();
    await ready();
    fireEvent.click(screen.getByText(/let tutor start/));
    await screen.findByText('overloaded');
    expect(get('ch-hist-tutor')).toEqual([{ role: 'user', content: expect.stringMatching(/^\(Start our conversation/), hidden: true }]);
  });

  it('per-role model picker saves under the old key', async () => {
    open();
    await ready();
    fireEvent.change(screen.getByRole('combobox', { name: 'Girlfriend model' }), { target: { value: 'claude-opus-5-5' } });
    expect(get('ch-model-anthropic-gf')).toBe('claude-opus-5-5');
    fireEvent.change(screen.getByRole('combobox', { name: 'Girlfriend model' }), { target: { value: 'custom' } });
    fireEvent.change(screen.getByLabelText('Girlfriend model (model ID)'), { target: { value: 'claude-x' } });
    expect(get('ch-model-anthropic-gf')).toBe('claude-x');
  });
});
