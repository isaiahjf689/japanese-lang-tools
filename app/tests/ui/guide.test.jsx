import { it, expect } from 'vitest';
import { render, screen, fireEvent, waitFor, act } from '@testing-library/react';
import { get } from './setup.js';
import App from '../../src/App.jsx';

const go = async (hash) => act(async () => { location.hash = hash; window.dispatchEvent(new HashChangeEvent('hashchange')); });

it('contents → lesson → tap a word → card; the Guide tab returns to the open lesson', async () => {
  location.hash = '#guide';
  const { container } = render(<App />);
  await screen.findByRole('heading', { level: 1, name: 'Japanese Grammar Guide' });
  expect(screen.getByText('0 / 64 read')).toBeTruthy();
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
