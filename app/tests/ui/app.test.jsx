import { it, expect } from 'vitest';
import { render, screen, act } from '@testing-library/react';
import './setup.js';
import App from '../../src/App.jsx';
import { routeFromHash } from '../../src/lib/useRoute.js';

it('routes by hash, defaulting to the Reader', async () => {
  render(<App />);
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Graded reader');
  expect(screen.getByRole('link', { name: 'Reader' }).getAttribute('aria-current')).toBe('page');
  await act(async () => { location.hash = '#chat'; window.dispatchEvent(new HashChangeEvent('hashchange')); });
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Chat');
  expect(document.title).toBe('Chat');
  await act(async () => { location.hash = '#settings'; window.dispatchEvent(new HashChangeEvent('hashchange')); });
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe('Settings');
});

it('unknown hashes fall back to the Reader', () => {
  expect(routeFromHash('#nope')).toBe('reader');
  expect(routeFromHash('#/chat')).toBe('chat');
  expect(routeFromHash('')).toBe('reader');
});
