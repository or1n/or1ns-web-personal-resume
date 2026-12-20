// CV builder page: state, saving, preview and the panels (split from app.mjs).
import { html, nothing, fresh, sty } from "/shared/js/view.mjs";
import { adoptCss } from "/shared/js/css-sheet.mjs";
import { toast } from "/shared/js/feedback.mjs";
import * as M from "./model.mjs";
import { renderCV, fotoView } from "./render.mjs";
import { save } from "./store.mjs";

export const $ = (s, r = document) => r.querySelector(s);
export const panel = $('#panel'), sheet = $('#sheet');
export let state = { cvs: [], active: null };
export let view = 'inhoud';
export const setView = (v) => { view = v; };
export const cv = () => state.cvs.find((c) => c.id === state.active) || state.cvs[0];

// ---------- saving ----------
let timer = null;
export function persist() {
  cv().updated = new Date().toISOString();
  $('#save-status').textContent = 'Opslaan…';
  clearTimeout(timer);
  timer = setTimeout(async () => {
    const r = await save({ cvs: state.cvs, active: state.active });
    if (r === 'conflict') { toast('In een ander tabblad gewijzigd; opnieuw laden.', { tone: 'warn' }); setTimeout(() => location.reload(), 1200); }
    $('#save-status').textContent = r === 'ok' ? 'Opgeslagen' : r === 'error' ? 'Niet opgeslagen' : '';
    if (r === 'error') toast('Opslaan mislukt. Draait de server nog?', { tone: 'error' });
  }, 500);
}
export const changed = (panelToo = false) => { preview(); if (panelToo) drawPanel(); persist(); };

// ---------- preview ----------
export function preview() {
  const c = cv(), ats = $('#ats-view').checked;
  fresh(renderCV(c, { ats }), sheet);
  sheet.classList.toggle('is-landscape', c.indeling.oriëntatie === 'liggend');
  adoptCss(`@page { size: A4 ${c.indeling.oriëntatie === 'liggend' ? 'landscape' : 'portrait'}; margin: 0; }`, document, window, 'page-rule');
  $('#cv-naam-sub').textContent = c.naam;
  document.title = `${c.inhoud.persoon.naam || 'CV'} · Resume Builder`;
  requestAnimationFrame(() => {
    const art = sheet.querySelector('.cv'); if (!art) return;
    const ratio = c.indeling.oriëntatie === 'liggend' ? 297 / 210 : 210 / 297; // page height = width / ratio
    const pages = Math.max(1, Math.ceil((art.offsetHeight / art.offsetWidth) * ratio - 0.02));
    const note = $('#fit-note');
    note.hidden = false;
    note.textContent = `${pages} pagina${pages > 1 ? "'s" : ''}`;
  });
}

// ---------- panel: content ----------
// `d` holds the data-* keys the panel events read: { lijst, id, f } plus optional pattern / aria label
const field = (label, body, cls = '') => html`<label class=${`field ${cls}`}><span class="field__label">${label}</span>${body}</label>`;
const inp = (d, value, ph = '') => html`<input class="input" data-lijst=${d.lijst ?? nothing} data-id=${d.id ?? nothing} data-f=${d.f ?? nothing} pattern=${d.pattern ?? nothing} aria-label=${d.aria ?? nothing} .value=${value ?? ''} placeholder=${ph}>`;
const area = (d, value, rows = 3) => html`<textarea class="input" data-lijst=${d.lijst ?? nothing} data-id=${d.id ?? nothing} data-f=${d.f ?? nothing} aria-label=${d.aria ?? nothing} rows=${rows} .value=${value ?? ''}></textarea>`;
const check = (d, on, aria) => html`<input type="checkbox" data-lijst=${d.lijst} data-id=${d.id ?? nothing} data-f=${d.f} ?checked=${!!on} aria-label=${aria ?? nothing}>`;
const tools = (lijst, id) => html`<span class="cvb-row__tools">
  <button class="icon-btn" type="button" data-op="op" data-lijst=${lijst} data-id=${id} aria-label="Omhoog">↑</button>
  <button class="icon-btn" type="button" data-op="neer" data-lijst=${lijst} data-id=${id} aria-label="Omlaag">↓</button>
  <button class="icon-btn" type="button" data-op="weg" data-lijst=${lijst} data-id=${id} aria-label="Verwijderen">✕</button></span>`;
/** @param {unknown} titel @param {unknown} body @param {unknown} [add] */
const sec = (titel, body, add = '') => html`<section class="cvb-sec"><div class="cvb-sec__head"><h2>${titel}</h2>${add}</div>${body}</section>`;
const addBtn = (lijst, label = '+ Toevoegen', soort) => html`<button class="btn btn--ghost btn--sm" type="button" data-op="nieuw" data-lijst=${lijst} data-soort=${soort ?? nothing}>${label}</button>`;
const opties = (lijst, cur) => lijst.map(([v, t]) => html`<option value=${v} ?selected=${String(cur) === String(v)}>${t}</option>`);

function inhoudView(c) {
  const i = c.inhoud, p = i.persoon, t = M.KOPPEN[c.taal];
  const f = (k) => ({ lijst: 'persoon', f: k });
  const r = (l, x, k, extra = {}) => ({ lijst: l, id: x.id, f: k, ...extra });
  const jm = '[0-9]{4}(-[0-9]{2})?';
  const items = M.SOORTEN.map((s) => sec(t[s], html`<div class="cvb-rows">${M.vanSoort(c, s).map((x) => html`
    <div class="cvb-row">
      <div class="cvb-row__head"><strong>${x.titel || 'Nieuw'}</strong>${tools('items', x.id)}</div>
      ${s === 'werk' ? field('Functie', inp(r('items', x, 'titel'), x.titel))
        : html`<div class="grid-2">${field('Niveau (vet, optioneel)', inp(r('items', x, 'niveau'), x.niveau, 'bijv. HBO Bachelor'))}${field('Opleiding / cursus', inp(r('items', x, 'titel'), x.titel))}</div>`}
      <div class="grid-2">${field('Organisatie', inp(r('items', x, 'organisatie'), x.organisatie))}${field('Plaats', inp(r('items', x, 'plaats'), x.plaats))}</div>
      <div class="grid-3">${field('Van', inp(r('items', x, 'van', { pattern: jm }), x.van, 'JJJJ of JJJJ-MM'))}${field('Tot', inp(r('items', x, 'tot', { pattern: jm }), x.tot, 'leeg = heden'))}
        ${field('Soort', html`<select class="select" data-lijst="items" data-id=${x.id} data-f="soort">${opties(M.SOORTEN.map((k) => [k, t[k]]), x.soort)}</select>`)}</div>
      ${s !== 'werk' ? html`<label class="check small">${check(r('items', x, 'diploma'), x.diploma)} ${M.diplomaTekst(x, c.taal)} (tonen)</label>` : ''}
      ${field('Tekst (regels met "- " worden opsommingstekens)', area(r('items', x, 'tekst'), x.tekst))}
      ${field('Voorbeeld of toelichting (kleine letters)', area(r('items', x, 'voorbeeld'), x.voorbeeld, 2))}
    </div>`)}</div>`, addBtn('items', '+ Toevoegen', s)));
  return html`
  ${sec('Naam en introductie', html`
    ${field('Volledige naam', inp(f('naam'), p.naam))}
    ${field('Functietitel of richting (optioneel)', inp(f('titel'), p.titel))}
    ${field('Introductie', area(f('intro'), p.intro, 5))}
    <div class="cvb-sec__head">${p.foto ? html`<strong class="small">Foto</strong>` : html`<span class="cvb-note">Geen foto (in Nederland optioneel)</span>`}
      <span><label class="btn btn--ghost btn--sm file-btn">${p.foto ? 'Andere foto' : 'Foto kiezen'}<input type="file" accept="image/png,image/jpeg,image/webp" id="foto"></label>
      ${p.foto ? html`<button class="btn btn--ghost btn--sm" type="button" data-op="geenfoto">Weghalen</button>` : ''}</span></div>
    ${p.foto ? fotoEditor(c) : ''}`)}
  ${sec('Personalia', html`<p class="cvb-note">Vinkje = tonen op het CV. Geboortedatum, geslacht en foto zijn in Nederland niet verplicht.</p><div class="cvb-rows">${i.personalia.map((x) => html`
    <div class="cvb-row cvb-row--line">${inp(r('personalia', x, 'label', { aria: 'Label' }), x.label)}${inp(r('personalia', x, 'waarde', { aria: 'Waarde' }), x.waarde)}
      ${check(r('personalia', x, 'tonen'), x.tonen, 'Tonen')}${tools('personalia', x.id)}</div>`)}</div>`, addBtn('personalia'))}
  ${sec('Talen', html`<div class="cvb-rows">${i.talen.map((x) => html`
    <div class="cvb-row cvb-row--line">${inp(r('talen', x, 'naam', { aria: 'Taal' }), x.naam)}${inp(r('talen', x, 'niveau', { aria: 'Niveau' }), x.niveau, 'niveau (optioneel)')}<span></span>${tools('talen', x.id)}</div>`)}</div>`, addBtn('talen'))}
  ${sec('Vaardigheden', html`<p class="cvb-note">Per groep, gescheiden door komma's. Gebruik de woorden uit de vacature: daar zoekt een ATS op.</p><div class="cvb-rows">${i.vaardigheden.map((x) => html`
    <div class="cvb-row"><div class="cvb-row__head">${inp(r('vaardigheden', x, 'groep', { aria: 'Groep' }), x.groep)}${tools('vaardigheden', x.id)}</div>${area(r('vaardigheden', x, 'items', { aria: 'Vaardigheden' }), x.items, 2)}${inp(r('vaardigheden', x, 'toelichting', { aria: 'Toelichting' }), x.toelichting, 'toelichting in kleine letters (optioneel)')}</div>`)}</div>`, addBtn('vaardigheden'))}
  ${sec('Kwaliteiten', html`<div class="cvb-rows">${i.kwaliteiten.map((x) => html`
    <div class="cvb-row cvb-row--line">${inp(r('kwaliteiten', x, 'tekst', { aria: 'Kwaliteit' }), x.tekst)}<span></span><span></span>${tools('kwaliteiten', x.id)}</div>`)}</div>`, addBtn('kwaliteiten'))}
  ${sec('Interesses', html`<div class="cvb-rows">${i.interesses.map((x) => html`
    <div class="cvb-row cvb-row--line">${inp(r('interesses', x, 'tekst', { aria: 'Interesse' }), x.tekst)}${inp(r('interesses', x, 'toelichting', { aria: 'Toelichting' }), x.toelichting, 'voorbeeld (optioneel)')}<span></span>${tools('interesses', x.id)}</div>`)}</div>`, addBtn('interesses'))}
  ${items}`;
}

// Photo frame: size and shape, plus which part shows (drag in the frame, or the sliders).
export const kaderMaat = (s) => { const k = Math.min(4, 200 / s.fotoBreedte, 200 / s.fotoHoogte); return `width:${s.fotoBreedte * k}px;height:${s.fotoHoogte * k}px`; };
function fotoEditor(c) {
  const p = c.inhoud.persoon, s = c.stijl;
  const num = (k, l, min, max) => field(`${l} (mm)`, html`<input class="input" type="number" data-s=${k} min=${min} max=${max} step="1" .value=${String(s[k])}>`);
  const schuif = (k, l, min, max, step) => field(l, html`<input type="range" data-foto=${k} min=${min} max=${max} step=${step} .value=${String(p[k])}>`);
  return html`<div class="cvb-fotobox">
    ${fotoView(p, s, 'cvb-kader', '', kaderMaat(s))}
    <p class="cvb-note" ${sty("text-align:center")}>Sleep in het kader om te kiezen welk deel te zien is.</p>
    <div class="grid-3">${num('fotoBreedte', 'Breedte', 10, 80)}${num('fotoHoogte', 'Hoogte', 10, 100)}
      ${field('Vorm', html`<select class="select" data-s="fotoVorm">${opties([['rond', 'Rond'], ['afgerond', 'Afgeronde hoeken'], ['recht', 'Recht']], s.fotoVorm)}</select>`)}</div>
    ${schuif('fotoZoom', 'Inzoomen', 1, 4, 0.05)}
    <div class="grid-2">${schuif('fotoX', 'Links – rechts', 0, 100, 1)}${schuif('fotoY', 'Boven – onder', 0, 100, 1)}</div>
    <button class="btn btn--ghost btn--sm" type="button" data-op="fotoreset">Uitsnede herstellen</button>
  </div>`;
}
export function fotoBijwerken() {
  const p = cv().inhoud.persoon, img = panel.querySelector('.cvb-kader img');
  if (img) { const pos = `${p.fotoX}% ${p.fotoY}%`; Object.assign(img.style, { objectPosition: pos, transformOrigin: pos, transform: `scale(${p.fotoZoom})` }); }
  for (const k of ['fotoX', 'fotoY', 'fotoZoom']) { const r = panel.querySelector(`[data-foto="${k}"]`); if (r && document.activeElement !== r) r.value = p[k]; }
  changed();
}
// drag in the frame: moving right shows more of the left side, like moving the photo itself
let pan = null;
panel.addEventListener('pointerdown', (e) => {
  const k = /** @type {any} */ (e.target).closest('.cvb-kader'); if (!k) return;
  const p = cv().inhoud.persoon;
  pan = { x: e.clientX, y: e.clientY, fx: p.fotoX, fy: p.fotoY, w: k.clientWidth, h: k.clientHeight };
  k.setPointerCapture(e.pointerId); e.preventDefault();
});
panel.addEventListener('pointermove', (e) => {
  if (!pan) return;
  const p = cv().inhoud.persoon, f = 100 / p.fotoZoom;
  p.fotoX = Math.round(Math.min(100, Math.max(0, pan.fx - ((e.clientX - pan.x) / pan.w) * f)));
  p.fotoY = Math.round(Math.min(100, Math.max(0, pan.fy - ((e.clientY - pan.y) / pan.h) * f)));
  fotoBijwerken();
});
panel.addEventListener('pointerup', () => { pan = null; });
panel.addEventListener('wheel', (e) => {
  if (!/** @type {any} */ (e.target).closest('.cvb-kader')) return;
  e.preventDefault();
  const p = cv().inhoud.persoon;
  p.fotoZoom = Math.round(Math.min(4, Math.max(1, p.fotoZoom - Math.sign(e.deltaY) * 0.1)) * 100) / 100;
  fotoBijwerken();
}, { passive: false });

export const NIEUW = {
  personalia: () => ({ label: '', waarde: '', tonen: true }), talen: () => ({ naam: '', niveau: '' }),
  vaardigheden: () => ({ groep: '', items: '' }), kwaliteiten: () => ({ tekst: '' }), interesses: () => ({ tekst: '', toelichting: '' }),
  items: (soort) => ({ soort, titel: '', organisatie: '', plaats: '', van: '', tot: '', tekst: '' }),
};

// ---------- panel: layout ----------
function indelingView(c) {
  const ind = c.indeling;
  const chip = (b) => html`<div class="cvb-chip" draggable="true" data-blok=${b}><span>${M.BLOKKEN[b].label}</span>
    <button class="icon-btn" type="button" data-op="verberg" data-blok-id=${b} aria-label="Niet tonen">✕</button></div>`;
  const rijen = ind.rijen.map((r, ri) => html`
    <div class="cvb-maprow">
      <div class="cvb-maprow__tools"><span>Rij ${ri + 1}</span><span>
        <button class="btn btn--ghost btn--sm" type="button" data-op="kolom+" data-rij=${r.id} ?disabled=${r.kolommen.length >= 4}>+ Kolom</button>
        <button class="icon-btn" type="button" data-op="rij-op" data-rij=${r.id} aria-label="Rij omhoog">↑</button>
        <button class="icon-btn" type="button" data-op="rij-neer" data-rij=${r.id} aria-label="Rij omlaag">↓</button>
        <button class="icon-btn" type="button" data-op="rij-weg" data-rij=${r.id} aria-label="Rij verwijderen" ?disabled=${ind.rijen.length < 2}>✕</button></span></div>
      <div class="cvb-mapcols">${r.kolommen.map((k) => html`
        <div class="cvb-mapcol" data-kolom=${k.id} ${sty(`flex:${k.breedte}`)}>
          <div class="cvb-mapcol__tools"><span title="Breedte">↔</span><input class="input" type="number" min="0.5" max="5" step="0.1" .value=${String(k.breedte)} data-breedte=${k.id} aria-label="Kolombreedte">
            <button class="icon-btn" type="button" data-op="kol-links" data-kol=${k.id} aria-label="Naar links">←</button>
            <button class="icon-btn" type="button" data-op="kol-rechts" data-kol=${k.id} aria-label="Naar rechts">→</button>
            ${r.kolommen.length > 1 ? html`<button class="icon-btn" type="button" data-op="kol-weg" data-kol=${k.id} aria-label="Kolom verwijderen">✕</button>` : ''}</div>
          ${k.blokken.map(chip)}</div>`)}</div>
    </div>`);
  const ori = (v, label) => html`<button class=${`seg__btn${ind.oriëntatie === v ? ' is-active' : ''}`} type="button" data-op="ori" data-v=${v} aria-pressed=${String(ind.oriëntatie === v)}>${label}</button>`;
  return html`
  ${sec('Pagina', html`<div class="seg" role="group" aria-label="Oriëntatie">
      ${ori('staand', 'A4 staand')}
      ${ori('liggend', 'A4 liggend')}</div>
    <p class="cvb-note">Staand is de norm. Liggend valt op, maar is ongebruikelijk; lever bij een online sollicitatie liever staand of de ATS-weergave aan.</p>`)}
  ${sec('Blokken', html`<p class="cvb-note">Sleep blokken tussen kolommen, hier of direct in het voorbeeld. Leesvolgorde voor ATS en AI: rij voor rij, kolom van links naar rechts.</p>
    <div class="cvb-map">${rijen}</div><button class="btn btn--ghost btn--sm" type="button" data-op="rij+">+ Rij</button>`)}
  ${sec('Niet getoond', html`<div class="cvb-tray" data-kolom="verborgen">${ind.verborgen.length ? ind.verborgen.map((b) => html`<div class="cvb-chip" draggable="true" data-blok=${b}><span>${M.BLOKKEN[b].label}</span></div>`) : html`<span class="cvb-note">Sleep een blok hierheen om het te verbergen.</span>`}</div>`)}
  ${sec('Herstellen', html`<button class="btn btn--ghost btn--sm" type="button" data-op="standaard">Standaardindeling</button>`)}`;
}

// ---------- panel: style ----------
function stijlView(c) {
  const s = c.stijl;
  const kleur = (k, l) => field(l, html`<input class="input" type="color" data-s=${k} .value=${s[k] ?? ''}>`);
  const num = (k, l, min, max, step, unit) => field(`${l} (${unit})`, html`<input class="input" type="number" data-s=${k} min=${min} max=${max} step=${step} .value=${String(s[k])}>`);
  const sel = (k, l, opts) => field(l, html`<select class="select" data-s=${k}>${opties(opts, s[k])}</select>`);
  const fonts = Object.keys(M.FONTS).map((f) => [f, f]);
  const box = (k, l) => html`<label class="check"><input type="checkbox" data-s=${k} ?checked=${!!s[k]}> ${l}</label>`;
  return html`
  ${sec('Taal', field('Taal van de koppen', html`<select class="select" data-cv="taal">${opties([['nl', 'Nederlands'], ['en', 'English']], c.taal)}</select>`))}
  ${sec('Kleuren', html`<div class="grid-2">${kleur('accent', 'Accent')}${kleur('tekst', 'Tekst')}${kleur('grijs', 'Grijs')}${kleur('vlak', 'Zijvlak')}</div>
    <button class="btn btn--ghost btn--sm" type="button" data-op="kleuren">Standaard groen</button>`)}
  ${sec('Letters', html`<div class="grid-2">${sel('fontTekst', 'Tekst', fonts)}${sel('fontKop', 'Koppen', fonts)}</div>
    <div class="grid-3">${num('grootte', 'Tekst', 7, 13, 0.25, 'pt')}${num('naamGrootte', 'Naam', 14, 44, 1, 'pt')}${num('kopGrootte', 'Koppen', 7, 18, 0.25, 'pt')}</div>
    <div class="grid-3">${num('introGrootte', 'Introductie', 7, 13, 0.25, 'pt')}${num('itemGrootte', 'Opsommingen', 6.5, 12, 0.25, 'pt')}${num('kleinGrootte', 'Toelichting', 6, 10, 0.25, 'pt')}</div>
    <div class="grid-2">${sel('kopDikte', 'Dikte koppen', [[400, 'Normaal'], [500, 'Medium'], [600, 'Halfvet'], [700, 'Vet'], [800, 'Extra vet']])}${num('regel', 'Regelafstand', 1, 2, 0.05, '×')}</div>
    ${box('hoofdletterKoppen', 'Koppen in hoofdletters')}`)}
  ${sec('Ruimte en lijnen', html`<div class="grid-3">${num('marge', 'Marge', 6, 30, 1, 'mm')}${num('tussenruimte', 'Tussenruimte', 2, 16, 0.5, 'mm')}${num('lijn', 'Lijndikte', 0, 2, 0.1, 'pt')}</div>
    ${box('zijvlak', 'Zachte achtergrond achter de smalle linkerkolom')}`)}
  ${sec('Tijdlijn', html`${sel('tijdlijn', 'Ervaring en opleiding', [['lijn', 'Verticale tijdlijn met punten'], ['lijst', 'Lijst zonder lijn']])}
    ${sel('levenslijn', 'Levenslijn-blok', [['horizontaal', 'Horizontaal (balken per jaar)'], ['verticaal', 'Verticaal (alles op één lijn)']])}
    <p class="cvb-note">Het levenslijn-blok zet alles op één tijdlijn. Zet het aan via Indeling → Niet getoond. De horizontale balken zijn beeld; de tekst staat ook in de andere blokken.</p>`)}`;
}

// ---------- panel: versions ----------
function versiesView() {
  return html`
  ${sec('Versies', html`<p class="cvb-note">Bijvoorbeeld één per vacature of richting.</p><div class="cvb-versions">${state.cvs.map((c) => html`
    <div class=${`cvb-version${c.id === state.active ? ' is-active' : ''}`}>
      <strong>${c.naam}</strong><span class="small muted">${new Date(c.updated).toLocaleDateString('nl-NL')}</span>
      ${c.id === state.active ? html`<span class="small">actief</span>` : html`<button class="btn btn--ghost btn--sm" type="button" data-op="kies" data-cvid=${c.id}>Openen</button>`}
    </div>`)}</div>
    <div class="cvb-sec__head"><span>
      <button class="btn btn--ghost btn--sm" type="button" data-op="hernoem">Hernoemen</button>
      <button class="btn btn--ghost btn--sm" type="button" data-op="kopie">Dupliceren</button>
      <button class="btn btn--ghost btn--sm" type="button" data-op="leeg">Nieuw leeg</button></span>
      <button class="btn btn--danger btn--sm" type="button" data-op="verwijder-cv" ?disabled=${state.cvs.length < 2}>Verwijderen</button></div>`)}
  ${sec('Back-up', html`<div><button class="btn btn--ghost btn--sm" type="button" data-op="export">Exporteer JSON</button>
    <label class="btn btn--ghost btn--sm file-btn">Importeer JSON<input type="file" accept="application/json,.json" id="import"></label></div>`)}`;
}

export function drawPanel() {
  const c = cv();
  fresh(view === 'inhoud' ? inhoudView(c) : view === 'indeling' ? indelingView(c) : view === 'stijl' ? stijlView(c) : versiesView(), panel);
}
