// CV builder page: editor panel (Inhoud, Indeling, Stijl, Versies) and a live A4 preview where blocks can be dragged.
import { initTheme, initTabs } from "/shared/js/ui.mjs";
import { html, fresh, sty } from "/shared/js/view.mjs";
import { startLoad } from "/shared/js/loader.mjs";
import { showPageError } from "/shared/js/data-states.mjs";
import { ask } from "/shared/js/dialog.mjs";
import { toast, initFeedback } from "/shared/js/feedback.mjs";
import { fileToDataUrl } from "/shared/js/image.mjs";
import * as M from "./model.mjs";
import { load, profile, profiles, createProfile } from "./store.mjs";
import { hubNames } from "/shared/js/hub-names.mjs";
import { $, NIEUW, changed, cv, drawPanel, fotoBijwerken, kaderMaat, panel, preview, saver, setView, state, view } from "./app-panel.mjs";
import { t as tl } from "./i18n.mjs";

/** @param {string} s @param {ParentNode} [r] @returns {any} */
// ---------- panel events ----------
panel.addEventListener('input', (e) => {
  const el = e.target, c = cv();
  if (el.dataset.breedte) {
    const k = c.indeling.rijen.flatMap((r) => r.kolommen).find((x) => x.id === el.dataset.breedte);
    const v = Number(el.value);
    if (k && v >= 0.5 && v <= 5) { k.breedte = v; el.closest('.cvb-mapcol').style.flex = v; changed(); }
    return;
  }
  if (el.dataset.foto) { c.inhoud.persoon[el.dataset.foto] = Number(el.value); return fotoBijwerken(); }
  if (el.dataset.s) {
    if (el.dataset.s.startsWith('foto') && view === 'inhoud') queueMicrotask(() => { const k = panel.querySelector('.cvb-kader'); if (k) { k.style.cssText = kaderMaat(c.stijl); k.className = `cvb-kader cvb-kader--${c.stijl.fotoVorm}`; } });
    const s = c.stijl, k = el.dataset.s;
    if (el.type === 'checkbox') s[k] = el.checked;
    else if (el.type === 'number' || k === 'kopDikte') { const v = Number(el.value); if (!Number.isFinite(v) || el.value === '') return; s[k] = v; }
    else s[k] = el.value;
    return changed();
  }
  if (el.dataset.cv) { c[el.dataset.cv] = el.value; return changed(true); }
  const lijst = el.dataset.lijst, f = el.dataset.f;
  if (!lijst || !f) return;
  if (lijst === 'persoon') { c.inhoud.persoon[f] = el.value; return changed(); }
  const x = c.inhoud[lijst].find((y) => y.id === el.dataset.id);
  if (!x) return;
  if (el.type === 'checkbox') x[f] = el.checked;
  else if (f === 'van' || f === 'tot') { el.classList.toggle('is-invalid', !M.geldigeDatum(el.value)); if (!M.geldigeDatum(el.value)) return; x[f] = el.value; }
  else x[f] = el.value;
  changed(lijst === 'items' && (f === 'soort' || f === 'titel'));
});
// reorder of items happens on blur of the date fields, so the list does not jump while typing
panel.addEventListener('change', (e) => {
  if (/** @type {any} */ (e.target).dataset.lijst === 'items' && ['van', 'tot'].includes(/** @type {any} */ (e.target).dataset.f)) setTimeout(drawPanel);   // after the focus has moved on
});
panel.addEventListener('change', (e) => {
  const el = /** @type {any} */ (e.target);
  if (!el.dataset.move) return;
  cv().indeling = M.verplaatsBlok(cv().indeling, el.dataset.move, el.value);
  changed(true);
});

panel.addEventListener('change', async (e) => {
  if (/** @type {any} */ (e.target).id === 'foto' && /** @type {any} */ (e.target).files[0]) {
    const f = /** @type {any} */ (e.target).files[0];
    /** @type {any} */ (e.target).value = '';   // the same file can be picked again
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(f.type)) return toast(tl("photoType"), { tone: 'warn' });
    if (f.size > 1_500_000) return toast(tl("thePhotoIsLargerThan"), { tone: 'warn' });
    Object.assign(cv().inhoud.persoon, { foto: await fileToDataUrl(f) }, M.FOTO_UITSNEDE);
    changed(true);
    toast(tl("dragInsideTheFrameTo2"), { tone: 'info' });
  }
  if (/** @type {any} */ (e.target).id === 'import' && /** @type {any} */ (e.target).files[0]) {
    try {
      const file = /** @type {any} */ (e.target).files[0];
      /** @type {any} */ (e.target).value = '';
      const list = M.leesImport(await file.text());
      state.cvs.push(...list); state.active = list[0].id;
      toast(tl("cvsImported", { count: list.length }), { tone: 'success' });
      changed(true, false);
    } catch { toast(tl("thisFileIsNotA"), { tone: 'error' }); }
  }
});

const verschuif = (arr, id, stap) => { const i = arr.findIndex((x) => x.id === id), j = i + stap; if (i < 0 || j < 0 || j >= arr.length) return; [arr[i], arr[j]] = [arr[j], arr[i]]; };
panel.addEventListener('click', async (e) => {
  const b = /** @type {any} */ (e.target).closest('[data-op]'); if (!b) return;
  const c = cv(), op = b.dataset.op, l = b.dataset.lijst, ind = c.indeling;
  const set = (n) => { c.indeling = n; changed(true); };
  switch (op) {
    case 'nieuw': c.inhoud[l].push({ id: M.uid('i'), ...NIEUW[l](b.dataset.soort) }); return changed(true);
    case 'weg': {
      const x = c.inhoud[l].find((y) => y.id === b.dataset.id);
      const text = x && ['titel', 'naam', 'tekst', 'groep', 'waarde', 'items', 'label', 'organisatie'].map((k) => x[k]).find((v) => v?.trim());
      if (text && !(await ask({ title: tl("delete2"), text, ok: tl("delete"), cancel: tl("cancel"), tone: 'danger' }))) return;
      c.inhoud[l] = c.inhoud[l].filter((y) => y.id !== b.dataset.id); return changed(true);
    }
    case 'op': case 'neer': verschuif(c.inhoud[l], b.dataset.id, op === 'op' ? -1 : 1); return changed(true);
    case 'fotoreset': Object.assign(c.inhoud.persoon, M.FOTO_UITSNEDE); return changed(true);
    case 'geenfoto': c.inhoud.persoon.foto = null; return changed(true);
    case 'ori': ind.oriëntatie = b.dataset.v; return changed(true);
    case 'blok-op': case 'blok-neer': return set(M.schuifBlok(ind, b.dataset.blokId, op === 'blok-op' ? -1 : 1));
    case 'verberg': return set(M.verplaatsBlok(ind, b.dataset.blokId, 'verborgen'));
    case 'rij+': return set(M.rijToevoegen(ind));
    case 'rij-weg': return set(M.rijVerwijderen(ind, b.dataset.rij));
    case 'rij-op': case 'rij-neer': return set(M.rijVerschuiven(ind, b.dataset.rij, op === 'rij-op' ? -1 : 1));
    case 'kolom+': return set(M.kolomToevoegen(ind, b.dataset.rij));
    case 'kol-weg': return set(M.kolomVerwijderen(ind, b.dataset.kol));
    case 'kol-links': case 'kol-rechts': return set(M.kolomVerschuiven(ind, b.dataset.kol, op === 'kol-links' ? -1 : 1));
    case 'standaard': if (await ask({ title: tl("restoreTheDefaultLayout"), text: tl("yourContentStaysOnlyThe") })) set(M.standaardIndeling()); return;
    case 'kleuren': for (const k of ['accent', 'tekst', 'grijs', 'vlak']) c.stijl[k] = M.STIJL[k]; return changed(true);
    case 'kies': state.active = b.dataset.cvid; return changed(true, false);
    case 'hernoem': { const n = await ask({ title: tl("nameOfThisVersion"), input: { value: c.naam } }); if (n?.trim()) { c.naam = n.trim(); changed(true); } return; }
    case 'kopie': { const n = { ...structuredClone(c), id: M.uid('cv'), naam: tl("copyName", { name: c.naam }) }; state.cvs.push(n); state.active = n.id; return changed(true); }
    case 'leeg': { const n = M.nieuwCV(tl("newCv")); state.cvs.push(n); state.active = n.id; return changed(true); }
    case 'verwijder-cv':
      if (!(await ask({ title: tl("deleteVersion", { name: c.naam }), text: tl("thisVersionIsThenGone"), ok: tl("delete"), tone: 'danger' }))) return;
      state.cvs = state.cvs.filter((x) => x.id !== c.id); state.active = state.cvs[0].id; return changed(true, false);
    case 'export': download(`${c.naam}.json`, JSON.stringify({ v: 1, cvs: [c] }, null, 2), 'application/json'); return;
  }
});

function download(name, text, type) {
  const a = Object.assign(document.createElement('a'), { href: URL.createObjectURL(new Blob([text], { type })), download: name.replace(/[\\/:*?"<>|]/g, '-') });
  a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000);
}

// ---------- drag blocks (map and preview share one handler) ----------
let dragging = null;
const zone = (el) => el.closest('[data-kolom]');
document.addEventListener('dragstart', (e) => {
  const b = /** @type {any} */ (e.target).closest?.('[data-blok]'); if (!b || $('#ats-view').checked) return;
  dragging = b.dataset.blok; b.classList.add('is-dragging');
  e.dataTransfer.effectAllowed = 'move'; e.dataTransfer.setData('text/plain', dragging);
});
function before(z, y) {
  const kids = [...z.querySelectorAll(':scope > [data-blok]')].filter((k) => k.dataset.blok !== dragging);
  return kids.find((k) => { const r = k.getBoundingClientRect(); return y < r.top + r.height / 2; }) || null;
}
const clear = () => document.querySelectorAll('.is-over, .is-before').forEach((x) => x.classList.remove('is-over', 'is-before'));
document.addEventListener('dragover', (e) => {
  if (!dragging) return;
  const z = zone(e.target); if (!z) return;
  e.preventDefault(); clear(); z.classList.add('is-over');
  before(z, e.clientY)?.classList.add('is-before');
});
document.addEventListener('drop', (e) => {
  if (!dragging) return;
  const z = zone(e.target); if (!z) return;
  e.preventDefault();
  const v = before(z, e.clientY);
  cv().indeling = M.verplaatsBlok(cv().indeling, dragging, z.dataset.kolom, v?.dataset.blok || null);
  dragging = null; clear(); changed(view === 'indeling');
});
document.addEventListener('dragend', () => { dragging = null; clear(); document.querySelectorAll('.is-dragging').forEach((x) => x.classList.remove('is-dragging')); });
// ---------- top bar ----------
$('#btn-pdf').addEventListener('click', () => window.print());
$('#ats-view').addEventListener('change', preview);
$('#btn-tekst').addEventListener('click', async () => {
  const txt = M.platteTekst(cv());
  const ok = await ask({ title: tl("textVersion"), wide: true, ok: tl("copy"), cancel: tl("close"), note: tl("howAnAtsOrAi"),
    html: html`<pre ${sty("white-space:pre-wrap;max-height:55vh;overflow:auto;font-size:13px")}>${txt}</pre>
      <button class="btn btn--ghost btn--sm" type="button" id="txt-dl">${tl("downloadTxt")}</button>` });
  if (ok) { try { await navigator.clipboard.writeText(txt); toast(tl("copied"), { tone: 'success' }); } catch { toast(tl("copyingDoesNotWorkIn"), { tone: 'warn' }); } }
});
document.addEventListener('click', (e) => { if (/** @type {any} */ (e.target).id === 'txt-dl') download(`${cv().inhoud.persoon.naam || 'cv'}.txt`, M.platteTekst(cv()), 'text/plain'); });

// ---------- profiles: one set of CVs per profile ("main" is cv.json; the rest sit in profiles/<name>/) ----------
async function goProfile(name) {
  if (saver.unsaved && !(await saver.flush())) { $('#profile-pick').value = profile; return toast(tl("savingFailedIsTheServer"), { tone: 'error' }); }
  const u = new URL(location.href); u.searchParams.set('profile', name); location.href = u.href;
}
async function drawProfiles() {
  const pick = /** @type {HTMLSelectElement} */ ($('#profile-pick'));
  try { const names = await profiles(); fresh(html`${names.map((n) => html`<option value=${n} ?selected=${n === profile}>${n === 'main' ? 'main' : n}</option>`)}`, pick); } catch { /* the picker stays empty */ }
  pick.addEventListener('change', () => goProfile(pick.value));
}
$('#profile-new').addEventListener('click', async () => {
  const name = await ask({ title: tl("newProfile"), text: tl("profileExplain"), input: { label: tl("name"), value: '', placeholder: tl("profilePlaceholder") }, ok: tl("makeProfile"), cancel: tl("cancel") });
  if (!name) return;
  const [made, why] = await createProfile(String(name));
  if (made) goProfile(made); else toast(why, { tone: 'warn' });
});

// ---------- start ----------
initFeedback();
initTheme({ key: 'cv-theme' });   // the theme button is the shared header's
initTabs($('#tabs'), (v) => { setView(v); drawPanel(); });
const loadUi = startLoad({ label: tl("cvBuilder") }); loadUi.step('Reading your saved CVs', 0, 1, 'Server: reading your saved data');
try {
  const d = await load(); loadUi.done();
  state.cvs = d.cvs.map(M.herstelCV);
  state.active = d.active;
  if (!state.cvs.length) state.cvs = [M.nieuwCV(tl("newCv"))];   // saved with the first edit
  if (!state.cvs.some((c) => c.id === state.active)) state.active = state.cvs[0].id;
  drawPanel(); preview(); drawProfiles(); hubNames(() => profile);
} catch (err) {
  loadUi.fail(err);
  showPageError(err, { message: 'Kan de gegevens niet laden / Could not load your CVs' });
  fresh(html`<p>${tl("couldNotLoadTheData")} ${err.message}${tl("startTheAppWithStart")}</p>`, panel);
}
