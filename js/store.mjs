// Storage on this PC through the local server (cv.json in the user data folder). Every write sends the `saved` stamp it last read;
// if another tab saved in between, the server answers 409 and the page reloads instead of overwriting.
import { fitsKeepalive } from '/shared/js/saver.mjs';
import { packFotos } from './fotos.mjs';

const HEADERS = { 'content-type': 'application/json', 'x-cv-app': '1' };
let saved = null, pakt = false;   // pakt: the running server understands the photo pool
/** The profile this page works on: ?profile=<name> in the address, the server's default when there is none ("main" if you have data, else the example profile jane-doe). */
export const profile = new URLSearchParams(location.search).get('profile') || await fetch('/api/profiles').then((r) => r.json()).then((j) => j.default || 'main').catch(() => 'main');
const q = '?profile=' + encodeURIComponent(profile);

export async function profiles() {
  const r = await fetch('/api/profiles');
  if (!r.ok) throw new Error('Server answered ' + r.status);
  return (await r.json()).profiles;
}
/** Makes an empty profile; returns its (cleaned-up) name, or null with the reason in the second value. */
export async function createProfile(name) {
  const r = await fetch('/api/profiles', { method: 'POST', headers: HEADERS, body: JSON.stringify({ name }) });
  const d = await r.json().catch(() => ({}));
  return r.ok ? [d.name, ''] : [null, d.error || 'Could not make the profile'];
}

export async function load() {
  const r = await fetch('/api/state' + q);
  if (!r.ok) throw new Error(`Server answered ${r.status}`);
  const d = await r.json();
  saved = d.saved;
  pakt = d.pack === true;
  return d;
}

/** Saves; returns 'ok', 'conflict', 'big' (too large for the server) or 'error'. */
export async function save(data, { keepalive = false } = {}) {
  try {
    const body = JSON.stringify({ ...data, ...(pakt ? packFotos(data.cvs) : {}), base: saved });
    const r = await fetch('/api/state' + q, { method: 'POST', headers: HEADERS, keepalive: keepalive && fitsKeepalive(body), body });
    if (r.status === 409) return 'conflict';
    if (r.status === 413) return 'big';
    if (!r.ok) return 'error';
    saved = (await r.json()).saved;
    return 'ok';
  } catch {
    return 'error';
  }
}
