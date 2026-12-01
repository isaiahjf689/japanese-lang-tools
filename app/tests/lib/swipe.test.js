// @vitest-environment node
import { it, expect } from 'vitest';
import { classifySwipe } from '../../src/lib/useSwipe.js';

it.each([
  [{ dx: -120, dy: 10, ms: 300 }, 'left'],
  [{ dx: 120, dy: -15, ms: 300 }, 'right'],
  [{ dx: 40, dy: 5, ms: 200 }, null], // too short
  [{ dx: 100, dy: 80, ms: 300 }, null], // diagonal: probably scrolling
  [{ dx: -120, dy: 0, ms: 2000 }, null], // slow drag, not a swipe
  [{ dx: 5, dy: 150, atTop: true }, 'down'],
  [{ dx: 5, dy: 150, atTop: false }, null], // pull-down only at the very top
  [{ dx: 5, dy: 50, atTop: true }, null],
])('%j → %s', (d, expected) => expect(classifySwipe(d)).toBe(expected));
