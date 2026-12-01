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

it('switching tabs keeps the open story, and reopens it after a relaunch', async () => {
  const { container, unmount } = render(<App />);
  await screen.findByText((_, el) => el?.matches?.('.pg-reader .level') && /Using Kaishi/.test(el.textContent));
  const { fireEvent, waitFor } = await import('@testing-library/react');
  fireEvent.click(screen.getByText('Paste text'));
  fireEvent.change(screen.getByPlaceholderText('Paste a story here'), { target: { value: '本が好きです。' } });
  await waitFor(() => expect(screen.getByText('Read this').disabled).toBe(false));
  fireEvent.click(screen.getByText('Read this'));
  await waitFor(() => expect(container.querySelector('.book')).toBeTruthy());

  await act(async () => { location.hash = '#settings'; window.dispatchEvent(new HashChangeEvent('hashchange')); });
  expect(container.querySelector('.pg-reader').hidden).toBe(true);
  await act(async () => { location.hash = '#reader'; window.dispatchEvent(new HashChangeEvent('hashchange')); });
  expect(container.querySelector('.book h2').textContent).toBe('本が好きです。');

  unmount(); // app closed
  const again = render(<App />);
  await waitFor(() => expect(again.container.querySelector('.book h2')?.textContent).toBe('本が好きです。'));
});
