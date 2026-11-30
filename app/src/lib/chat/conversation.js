// Per-role chat histories and running cost, saved under ch-hist-<role> / ch-cost-<role>.
import { load, save } from '../storage.js';
import { START } from '../prompts/chat.js';

const MAX_SAVED = 80, MAX_SENT = 40;

export const histKey = (role) => `ch-hist-${role}`;
export const costKey = (role) => `ch-cost-${role}`;

export const getHist = (role) => load(histKey(role), []);
export const setHist = (role, h) => save(histKey(role), h.slice(-MAX_SAVED));
export const addCost = (role, usd) => save(costKey(role), load(costKey(role), 0) + usd);
export const clearChat = (role) => { save(histKey(role), []); save(costKey(role), 0); };

/**
 * Adds the user's turn (or the hidden "you start" turn). The conversation must open with a user message.
 * extra: e.g. { ask: true, display } for a question sent from the Reader.
 */
export function withUserTurn(h, text, extra = {}) {
  if (text == null) return [...h, { role: 'user', content: START, hidden: true }];
  const base = !h.length || h[0].role !== 'user' ? [{ role: 'user', content: START, hidden: true }, ...h] : h;
  return [...base, { role: 'user', content: text, ...extra }];
}

/** The messages to send: the most recent turns, starting with a user turn. */
export function toSend(h) {
  const msgs = h.slice(-MAX_SENT).map((m) => ({ role: m.role, content: m.content }));
  if (msgs[0]?.role !== 'user') msgs.unshift({ role: 'user', content: START });
  return msgs;
}

export const formatCost = (usd) => (usd ? `this chat ≈ ${usd < 0.01 ? '<1' : Math.round(usd * 100)}¢` : '');
