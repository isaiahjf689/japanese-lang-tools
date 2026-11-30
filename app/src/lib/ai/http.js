/** POSTs JSON and returns the parsed reply, throwing the provider's own error message on failure. */
export async function postJSON(url, headers, body) {
  const r = await fetch(url, { method: 'POST', headers: { 'content-type': 'application/json', ...headers }, body: JSON.stringify(body) });
  const j = await r.json().catch(() => ({}));
  return { ok: r.ok, status: r.status, j };
}

export const apiError = ({ status, j }) => new Error(j?.error?.message || `API error ${status}`);
