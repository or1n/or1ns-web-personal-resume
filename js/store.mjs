// Storage on this PC through the local server (data/cv.json). Every write sends the `saved` stamp it last read;
// if another tab saved in between, the server answers 409 and the page reloads instead of overwriting.
const HEADERS = { 'content-type': 'application/json', 'x-cv-app': '1' };
let saved = null;

export async function load() {
  const r = await fetch('/api/state');
  if (!r.ok) throw new Error(`Server answered ${r.status}`);
  const d = await r.json();
  saved = d.saved;
  return d;
}

/** Saves; returns 'ok', 'conflict' or 'error'. */
export async function save(data, { keepalive = false } = {}) {
  try {
    const body = JSON.stringify({ ...data, base: saved });
    const r = await fetch('/api/state', { method: 'POST', headers: HEADERS, keepalive: keepalive && body.length < 60000, body });
    if (r.status === 409) return 'conflict';
    if (!r.ok) return 'error';
    saved = (await r.json()).saved;
    return 'ok';
  } catch {
    return 'error';
  }
}
