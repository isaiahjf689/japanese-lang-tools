import { describe, it, expect } from 'vitest';
import { render, screen, fireEvent, within } from '@testing-library/react';
import { set, get } from './setup.js';
import { rows } from '../helpers.js';
import { allowedRows, POS } from '../../src/lib/prompts/practice.js';
import App from '../../src/App.jsx';

const open = () => { location.hash = '#settings'; return render(<App />); };
const seal = (c) => c.container.querySelector('.seal b').textContent;
const expected = (ka, wk, pos = POS.map(([k]) => k)) => String(allowedRows(rows, ka, wk, new Set(pos)).length);

describe('Settings', () => {
  it('shows the allowed word count for the saved level', async () => {
    set('vl-ka', 300); set('vl-wk', 4);
    const c = open();
    await screen.findByText('Your allowed list');
    expect(seal(c)).toBe(expected(300, 4));
  });

  it('saves level changes and updates the count', async () => {
    const c = open();
    await screen.findByText('Your allowed list');
    fireEvent.change(screen.getByLabelText('Kaishi words known'), { target: { value: '500' } });
    expect(get('vl-ka')).toBe(500);
    expect(seal(c)).toBe(expected(500, 5));
    fireEvent.change(screen.getByLabelText('Kaishi words known'), { target: { value: '99999' } });
    expect(get('vl-ka')).toBe(1500); // clamped
    fireEvent.click(screen.getByText('Nouns + na-adj only'));
    expect(get('vl-pos')).toEqual(['noun', 'na-adj']);
    expect(seal(c)).toBe(expected(1500, 5, ['noun', 'na-adj']));
  });

  it('saves grammar ticks in the order ticked', async () => {
    open();
    await screen.findByText('Grammar you know');
    fireEvent.click(screen.getByRole('checkbox', { name: /^をObject marking particle/ }));
    fireEvent.click(screen.getByRole('checkbox', { name: /^だTo be, is$/ }));
    expect(get('vl-gram2')).toEqual(['0|を|Object marking particle', '0|だ|To be, is']);
    expect(screen.getByText('2 checked')).toBeTruthy();
  });

  it('API key is per provider; base URL only for OpenAI-compatible', async () => {
    open();
    fireEvent.change(screen.getByLabelText('API key'), { target: { value: ' sk-ant-1 ' } });
    expect(get('rd-key-anthropic')).toBe('sk-ant-1');
    expect(screen.queryByLabelText(/Base URL/)).toBeNull();
    fireEvent.change(screen.getByLabelText('Provider'), { target: { value: 'openai' } });
    expect(get('rd-prov')).toBe('openai');
    expect(screen.getByLabelText('API key').value).toBe('');
    expect(screen.getByLabelText(/Base URL/)).toBeTruthy();
    expect(screen.getByText(/No key yet/)).toBeTruthy();
  });

  it('builds the practice prompt from the options', async () => {
    const c = open();
    await screen.findByText('Your allowed list');
    fireEvent.click(screen.getByRole('checkbox', { name: /Allow new words/ }));
    expect(get('vl-newOn')).toBe(true);
    const pre = c.container.querySelector('pre').textContent;
    expect(pre).toContain('NEW WORDS: you may use words');
    expect(pre).toContain('PARTICLE NUANCE');
  });

  it('master list searches all words', async () => {
    open();
    fireEvent.click(await screen.findByRole('tab', { name: 'Master list' }));
    fireEvent.change(screen.getByPlaceholderText(/Search word/), { target: { value: 'station' } });
    const table = screen.getByRole('table');
    expect(within(table).getAllByRole('row').length).toBeGreaterThan(1);
    expect(get('vl-tab')).toBe('master');
  });
});
