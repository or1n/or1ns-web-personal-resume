// CV builder page: state, saving, preview and the panels (split from app.mjs).
import { html, nothing, draw, repeat, live, sty } from "/shared/js/view.mjs";
import { adoptCss } from "/shared/js/css-sheet.mjs";
import { toast } from "/shared/js/feedback.mjs";
import * as M from "./model.mjs";
import { renderCV, fotoView } from "./render.mjs";
import { save } from "./store.mjs";
import { createSaver, bindLeave } from "/shared/js/saver.mjs";
import { t as tl, locale } from "./i18n.mjs";

export const $ = (s, r = document) => r.querySelector(s);
export const panel = $('#panel'), sheet = $('#sheet');
export let state = { cvs: [], active: null };
export let view = 'inhoud';
export const setView = (v) => { view = v; };
export const cv = () => state.cvs.find((c) => c.id === state.active) || state.cvs[0];

// ---------- saving ----------
let last = '';
const showStatus = (r) => { $('#save-status').textContent = r === 'saving' ? tl("saving") : r === 'ok' ? tl("saved") : r === 'conflict' ? '' : tl("notSaved"); };
export const saver = createSaver({
  delay: 500,
  retry: 5000,
  stopOnConflict: true,   // another tab saved first: the page reloads
  send: (opts) => save({ cvs: state.cvs, active: state.active }, opts),
  onChange: () => showStatus('saving'),
  onResult: (r, { pending }) => {
    showStatus(r === 'ok' && pending ? 'saving' : r);
    if (r === 'ok' && pending) return;
    if (r === 'conflict') { toast(tl("changedInAnotherTabReloading"), { tone: 'warn' }); setTimeout(() => location.reload(), 1200); }
    if (r === 'big') toast(tl("tooLargeToSave"), { tone: 'error' });
    if (r === 'error' && last !== 'error') toast(tl("savingFailedIsTheServer"), { tone: 'error' });
    last = r;
  },
});
// edits are not lost on close: send what is waiting, and ask before leaving while something is unsaved
bindLeave({ leave: () => { saver.flush({ keepalive: true }); }, risk: () => saver.unsaved, leaveWhenAsking: true });
export const persist = () => saver.touch();
/** `stamp` false: only the choice of version changed, so no version gets a new date. */
export const changed = (panelToo = false, stamp = true) => { if (stamp) cv().updated = new Date().toISOString(); preview(); if (panelToo) drawPanel(); persist(); };

// ---------- preview ----------
let queued = false, pageRule = '';
/** Draws once per frame, however many edits came in. */
export function preview() {
  if (queued) return;
  queued = true;
  requestAnimationFrame(() => { queued = false; drawPreview(); });
}
function drawPreview() {
  const c = cv(), ats = $('#ats-view').checked, liggend = c.indeling.oriëntatie === 'liggend';
  draw(renderCV(c, { ats }), sheet);
  sheet.classList.toggle('is-landscape', liggend);
  const rule = `@page { size: A4 ${liggend ? 'landscape' : 'portrait'}; margin: 0; }`;
  if (rule !== pageRule) adoptCss(pageRule = rule, document, window, 'page-rule');
  $('#cv-naam-sub').textContent = c.naam;
  document.title = `${c.inhoud.persoon.naam || 'CV'} · Resume Builder`;
  const art = sheet.querySelector('.cv'); if (!art) return;
  const [breed, hoog] = liggend ? [297, 210] : [210, 297];
  const pages = M.paginas((art.offsetHeight / art.offsetWidth) * breed, hoog, c.stijl.marge);
  const note = $('#fit-note');
  note.hidden = false;
  note.textContent = `${pages} pagina${pages > 1 ? "'s" : ''}`;
  $('#long-hint').hidden = pages <= 2;
}

// ---------- panel: content ----------
// `d` holds the data-* keys the panel events read: { lijst, id, f } plus optional pattern / aria label
const field = (label, body, cls = '') => html`<label class=${`field ${cls}`}><span class="field__label">${label}</span>${body}</label>`;
const inp = (d, value, ph = '') => html`<input class="input" data-lijst=${d.lijst ?? nothing} data-id=${d.id ?? nothing} data-f=${d.f ?? nothing} pattern=${d.pattern ?? nothing} list=${d.list ?? nothing} aria-label=${d.aria ?? nothing} .value=${live(value ?? '')} placeholder=${ph}>`;
const area = (d, value, rows = 3) => html`<textarea class="input" data-lijst=${d.lijst ?? nothing} data-id=${d.id ?? nothing} data-f=${d.f ?? nothing} aria-label=${d.aria ?? nothing} rows=${rows} .value=${live(value ?? '')}></textarea>`;
const check = (d, on, aria) => html`<input type="checkbox" data-lijst=${d.lijst} data-id=${d.id ?? nothing} data-f=${d.f} .checked=${live(!!on)} aria-label=${aria ?? nothing}>`;
const tools = (lijst, id) => html`<span class="cvb-row__tools">
  <button class="icon-btn" type="button" data-op="op" data-lijst=${lijst} data-id=${id} aria-label="${tl("up")}">↑</button>
  <button class="icon-btn" type="button" data-op="neer" data-lijst=${lijst} data-id=${id} aria-label="${tl("down")}">↓</button>
  <button class="icon-btn" type="button" data-op="weg" data-lijst=${lijst} data-id=${id} aria-label="${tl("delete")}">✕</button></span>`;
/** @param {unknown} titel @param {unknown} body @param {unknown} [add] */
const sec = (titel, body, add = '') => html`<section class="cvb-sec"><div class="cvb-sec__head"><h2>${titel}</h2>${add}</div>${body}</section>`;
const addBtn = (lijst, label = tl("add"), soort) => html`<button class="btn btn--ghost btn--sm" type="button" data-op="nieuw" data-lijst=${lijst} data-soort=${soort ?? nothing}>${label}</button>`;
const opties = (lijst, cur) => lijst.map(([v, t]) => html`<option value=${v} .selected=${live(String(cur) === String(v))}>${t}</option>`);

function inhoudView(c) {
  const i = c.inhoud, p = i.persoon, t = M.KOPPEN[c.taal];
  const f = (k) => ({ lijst: 'persoon', f: k });
  const r = (l, x, k, extra = {}) => ({ lijst: l, id: x.id, f: k, ...extra });
  const jm = '[0-9]{4}(-[0-9]{2})?';
  const items = M.SOORTEN.map((s) => sec(t[s], html`<div class="cvb-rows">${repeat(M.vanSoort(c, s), (x) => x.id, (x) => html`
    <div class="cvb-row">
      <div class="cvb-row__head"><strong>${x.titel || tl("newItem")}</strong>${tools('items', x.id)}</div>
      ${s === 'werk' ? field(tl("role"), inp(r('items', x, 'titel'), x.titel))
        : html`<div class="ui-cols ui-cols--tight">${field(tl("levelBoldOptional"), inp(r('items', x, 'niveau'), x.niveau, tl("eGBachelor")))}${field(tl("studyCourse"), inp(r('items', x, 'titel'), x.titel))}</div>`}
      <div class="ui-cols ui-cols--tight">${field(tl("organisation"), inp(r('items', x, 'organisatie', { list: 'hub-parties' }), x.organisatie))}${field(tl("place"), inp(r('items', x, 'plaats'), x.plaats))}</div>
      <div class="ui-cols ui-cols--3 ui-cols--tight">${field(tl("from"), inp(r('items', x, 'van', { pattern: jm }), x.van, tl("yyyyOrYyyyMm")))}${field(tl("to"), inp(r('items', x, 'tot', { pattern: jm }), x.tot, tl("emptyPresent")))}
        ${field(tl("kind"), html`<select class="select" data-lijst="items" data-id=${x.id} data-f="soort">${opties(M.SOORTEN.map((k) => [k, t[k]]), x.soort)}</select>`)}</div>
      ${s !== 'werk' ? html`<label class="check small">${check(r('items', x, 'diploma'), x.diploma)} ${M.diplomaTekst(x, c.taal)} ${tl("show2")}</label>` : ''}
      ${field(tl("textLinesStartingWithBecome"), area(r('items', x, 'tekst'), x.tekst))}
      ${field(tl("exampleOrNoteSmallPrint"), area(r('items', x, 'voorbeeld'), x.voorbeeld, 2))}
    </div>`)}</div>`, addBtn('items', tl("add"), s)));
  return html`
  ${sec(tl("nameAndIntroduction"), html`
    ${field(tl("fullName"), inp(f('naam'), p.naam))}
    ${field(tl("jobTitleOrDirectionOptional"), inp(f('titel'), p.titel))}
    ${field(tl("introduction"), area(f('intro'), p.intro, 5))}
    <div class="cvb-sec__head">${p.foto ? html`<strong class="small">${tl("photo")}</strong>` : html`<span class="cvb-note">${tl("noPhotoOptionalInThe")}</span>`}
      <span><label class="btn btn--ghost btn--sm ui-file-btn">${p.foto ? tl("otherPhoto") : tl("choosePhoto")}<input type="file" accept="image/png,image/jpeg,image/webp" id="foto"></label>
      ${p.foto ? html`<button class="btn btn--ghost btn--sm" type="button" data-op="geenfoto">${tl("remove")}</button>` : ''}</span></div>
    ${p.foto ? fotoEditor(c) : ''}`)}
  ${sec(tl("personalDetails"), html`<p class="cvb-note">${tl("tickedShownOnTheCv")}</p><div class="cvb-rows">${repeat(i.personalia, (x) => x.id, (x) => html`
    <div class="cvb-row cvb-row--line">${inp(r('personalia', x, 'label', { aria: tl("label") }), x.label)}${inp(r('personalia', x, 'waarde', { aria: tl("value") }), x.waarde)}
      ${check(r('personalia', x, 'tonen'), x.tonen, tl("show"))}${tools('personalia', x.id)}</div>`)}</div>`, addBtn('personalia'))}
  ${sec(tl("languages"), html`<div class="cvb-rows">${repeat(i.talen, (x) => x.id, (x) => html`
    <div class="cvb-row cvb-row--line">${inp(r('talen', x, 'naam', { aria: tl("language") }), x.naam)}${inp(r('talen', x, 'niveau', { aria: tl("level") }), x.niveau, tl("levelOptional"))}<span></span>${tools('talen', x.id)}</div>`)}</div>`, addBtn('talen'))}
  ${sec(tl("skills"), html`<p class="cvb-note">${tl("perGroupSeparatedByCommas")}</p><div class="cvb-rows">${repeat(i.vaardigheden, (x) => x.id, (x) => html`
    <div class="cvb-row"><div class="cvb-row__head">${inp(r('vaardigheden', x, 'groep', { aria: tl("group") }), x.groep)}${tools('vaardigheden', x.id)}</div>${area(r('vaardigheden', x, 'items', { aria: tl("skills") }), x.items, 2)}${inp(r('vaardigheden', x, 'toelichting', { aria: tl("note") }), x.toelichting, tl("noteInSmallPrintOptional"))}</div>`)}</div>`, addBtn('vaardigheden'))}
  ${sec(tl("strengths"), html`<div class="cvb-rows">${repeat(i.kwaliteiten, (x) => x.id, (x) => html`
    <div class="cvb-row cvb-row--line">${inp(r('kwaliteiten', x, 'tekst', { aria: tl("strength") }), x.tekst)}<span></span><span></span>${tools('kwaliteiten', x.id)}</div>`)}</div>`, addBtn('kwaliteiten'))}
  ${sec(tl("interests"), html`<div class="cvb-rows">${repeat(i.interesses, (x) => x.id, (x) => html`
    <div class="cvb-row cvb-row--line">${inp(r('interesses', x, 'tekst', { aria: tl("interest") }), x.tekst)}${inp(r('interesses', x, 'toelichting', { aria: tl("note") }), x.toelichting, tl("exampleOptional"))}<span></span>${tools('interesses', x.id)}</div>`)}</div>`, addBtn('interesses'))}
  ${items}`;
}

// Photo frame: size and shape, plus which part shows (drag in the frame, or the sliders).
export const kaderMaat = (s) => { const k = Math.min(4, 200 / s.fotoBreedte, 200 / s.fotoHoogte); return `width:${s.fotoBreedte * k}px;height:${s.fotoHoogte * k}px`; };
function fotoEditor(c) {
  const p = c.inhoud.persoon, s = c.stijl;
  const num = (k, l, min, max) => field(`${l} (mm)`, html`<input class="input" type="number" data-s=${k} min=${min} max=${max} step="1" .value=${live(String(s[k]))}>`);
  const schuif = (k, l, min, max, step) => field(l, html`<input type="range" data-foto=${k} min=${min} max=${max} step=${step} .value=${live(String(p[k]))}>`);
  return html`<div class="cvb-fotobox">
    ${fotoView(p, s, 'cvb-kader', '', kaderMaat(s))}
    <p class="cvb-note" ${sty("text-align:center")}>${tl("dragInsideTheFrameTo")}</p>
    <div class="ui-cols ui-cols--3 ui-cols--tight">${num('fotoBreedte', tl("width"), 10, 80)}${num('fotoHoogte', 'Hoogte', 10, 100)}
      ${field(tl("shape"), html`<select class="select" data-s="fotoVorm">${opties([['rond', tl("round")], ['afgerond', tl("roundedCorners")], ['recht', tl("square")]], s.fotoVorm)}</select>`)}</div>
    ${schuif('fotoZoom', tl("zoom"), 1, 4, 0.05)}
    <div class="ui-cols ui-cols--tight">${schuif('fotoX', tl("leftRight"), 0, 100, 1)}${schuif('fotoY', tl("topBottom"), 0, 100, 1)}</div>
    <button class="btn btn--ghost btn--sm" type="button" data-op="fotoreset">${tl("resetCrop")}</button>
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
  const plekken = ind.rijen.flatMap((r, ri) => r.kolommen.map((k, ki) => [k.id, tl("rowColumn", { row: ri + 1, column: ki + 1 })]));
  const kies = (b, nu) => html`<select class="select" data-move=${b} aria-label="${tl("moveBlock", { block: M.BLOKKEN[b].label })}">${opties([...plekken, ['verborgen', tl("hidden")]], nu)}</select>`;
  const chip = (b, kolom) => html`<div class="cvb-chip" draggable="true" data-blok=${b}><span>${M.BLOKKEN[b].label}</span>${kies(b, kolom)}
    <button class="icon-btn" type="button" data-op="blok-op" data-blok-id=${b} aria-label="${tl("up")}">↑</button>
    <button class="icon-btn" type="button" data-op="blok-neer" data-blok-id=${b} aria-label="${tl("down")}">↓</button>
    <button class="icon-btn" type="button" data-op="verberg" data-blok-id=${b} aria-label="${tl("hide")}">✕</button></div>`;
  const rijen = repeat(ind.rijen, (r) => r.id, (r, ri) => html`
    <div class="cvb-maprow">
      <div class="cvb-maprow__tools"><span>${tl("row2")} ${ri + 1}</span><span>
        <button class="btn btn--ghost btn--sm" type="button" data-op="kolom+" data-rij=${r.id} ?disabled=${r.kolommen.length >= 4}>${tl("column")}</button>
        <button class="icon-btn" type="button" data-op="rij-op" data-rij=${r.id} aria-label="${tl("rowUp")}">↑</button>
        <button class="icon-btn" type="button" data-op="rij-neer" data-rij=${r.id} aria-label="${tl("rowDown")}">↓</button>
        <button class="icon-btn" type="button" data-op="rij-weg" data-rij=${r.id} aria-label="${tl("deleteRow")}" ?disabled=${ind.rijen.length < 2}>✕</button></span></div>
      <div class="cvb-mapcols">${repeat(r.kolommen, (k) => k.id, (k) => html`
        <div class="cvb-mapcol" data-kolom=${k.id} ${sty(`flex:${k.breedte}`)}>
          <div class="cvb-mapcol__tools"><span title="${tl("width")}">↔</span><input class="input" type="number" min="0.5" max="5" step="0.1" .value=${live(String(k.breedte))} data-breedte=${k.id} aria-label="${tl("columnWidth")}">
            <button class="icon-btn" type="button" data-op="kol-links" data-kol=${k.id} aria-label="${tl("toTheLeft")}">←</button>
            <button class="icon-btn" type="button" data-op="kol-rechts" data-kol=${k.id} aria-label="${tl("toTheRight")}">→</button>
            ${r.kolommen.length > 1 ? html`<button class="icon-btn" type="button" data-op="kol-weg" data-kol=${k.id} aria-label="${tl("deleteColumn")}">✕</button>` : ''}</div>
          ${repeat(k.blokken, (b) => b, (b) => chip(b, k.id))}</div>`)}</div>
    </div>`);
  const ori = (v, label) => html`<button class=${`seg__btn${ind.oriëntatie === v ? ' is-active' : ''}`} type="button" data-op="ori" data-v=${v} aria-pressed=${String(ind.oriëntatie === v)}>${label}</button>`;
  return html`
  ${sec(tl("page"), html`<div class="seg" role="group" aria-label="${tl("orientation")}">
      ${ori('staand', tl("a4Portrait"))}
      ${ori('liggend', tl("a4Landscape"))}</div>
    <p class="cvb-note">${tl("portraitIsTheNormLandscape")}</p>`)}
  ${sec(tl("blocks"), html`<p class="cvb-note">${tl("dragBlocksBetweenColumnsHere")}</p>
    <div class="cvb-map">${rijen}</div><button class="btn btn--ghost btn--sm" type="button" data-op="rij+">${tl("row")}</button>`)}
  ${sec(tl("hidden"), html`<div class="cvb-tray" data-kolom="verborgen">${ind.verborgen.length ? repeat(ind.verborgen, (b) => b, (b) => html`<div class="cvb-chip" draggable="true" data-blok=${b}><span>${M.BLOKKEN[b].label}</span>${kies(b, 'verborgen')}</div>`) : html`<span class="cvb-note">${tl("dragABlockHereTo")}</span>`}</div>`)}
  ${sec(tl("restore"), html`<button class="btn btn--ghost btn--sm" type="button" data-op="standaard">${tl("defaultLayout")}</button>`)}`;
}

// ---------- panel: style ----------
function stijlView(c) {
  const s = c.stijl;
  const kleur = (k, l) => field(l, html`<input class="input" type="color" data-s=${k} .value=${live(s[k] ?? '')}>`);
  const num = (k, l, min, max, step, unit) => field(`${l} (${unit})`, html`<input class="input" type="number" data-s=${k} min=${min} max=${max} step=${step} .value=${live(String(s[k]))}>`);
  const sel = (k, l, opts) => field(l, html`<select class="select" data-s=${k}>${opties(opts, s[k])}</select>`);
  const fonts = Object.keys(M.FONTS).map((f) => [f, f]);
  const box = (k, l) => html`<label class="check"><input type="checkbox" data-s=${k} .checked=${live(!!s[k])}> ${l}</label>`;
  return html`
  ${sec(tl("language"), field(tl("headingLanguage"), html`<select class="select" data-cv="taal">${opties([['nl', tl("dutch")], ['en', tl("english")]], c.taal)}</select>`))}
  ${sec(tl("colours"), html`<div class="ui-cols ui-cols--tight">${kleur('accent', tl("accent"))}${kleur('tekst', tl("text"))}${kleur('grijs', tl("grey"))}${kleur('vlak', tl("sidePanel"))}</div>
    <button class="btn btn--ghost btn--sm" type="button" data-op="kleuren">${tl("defaultGreen")}</button>`)}
  ${sec(tl("fonts"), html`<div class="ui-cols ui-cols--tight">${sel('fontTekst', tl("text"), fonts)}${sel('fontKop', tl("headings"), fonts)}</div>
    <div class="ui-cols ui-cols--3 ui-cols--tight">${num('grootte', tl("text"), 7, 13, 0.25, 'pt')}${num('naamGrootte', 'Naam', 14, 44, 1, 'pt')}${num('kopGrootte', tl("headings"), 7, 18, 0.25, 'pt')}</div>
    <div class="ui-cols ui-cols--3 ui-cols--tight">${num('introGrootte', tl("introduction"), 7, 13, 0.25, 'pt')}${num('itemGrootte', 'Opsommingen', 6.5, 12, 0.25, 'pt')}${num('kleinGrootte', tl("note"), 6, 10, 0.25, 'pt')}</div>
    <div class="ui-cols ui-cols--tight">${sel('kopDikte', tl("headingWeight"), [[400, tl("regular")], [500, tl("medium")], [600, tl("semibold")], [700, tl("bold")], [800, tl("extraBold")]])}${num('regel', 'Regelafstand', 1, 2, 0.05, '×')}</div>
    ${box('hoofdletterKoppen', tl("headingsInCapitals"))}`)}
  ${sec(tl("spaceAndLines"), html`<div class="ui-cols ui-cols--3 ui-cols--tight">${num('marge', 'Marge', 6, 30, 1, 'mm')}${num('tussenruimte', 'Tussenruimte', 2, 16, 0.5, 'mm')}${num('lijn', 'Lijndikte', 0, 2, 0.1, 'pt')}</div>
    ${box('zijvlak', tl("softBackgroundBehindTheNarrow"))}`)}
  ${sec(tl("timeline"), html`${sel('tijdlijn', tl("experienceAndEducation"), [['lijn', tl("verticalTimelineWithDots")], ['lijst', tl("listWithoutALine")]])}
    ${sel('levenslijn', tl("lifeLineBlock"), [['horizontaal', tl("horizontalBarsPerYear")], ['verticaal', tl("verticalEverythingOnOneLine")]])}
    <p class="cvb-note">${tl("theLifeLineBlockPuts")}</p>`)}`;
}

// ---------- panel: versions ----------
function versiesView() {
  return html`
  ${sec(tl("versions"), html`<p class="cvb-note">${tl("forExampleOnePerJob")}</p><div class="cvb-versions">${repeat(state.cvs, (c) => c.id, (c) => html`
    <div class=${`cvb-version${c.id === state.active ? ' is-active' : ''}`}>
      <strong>${c.naam}</strong><span class="small muted">${new Date(c.updated).toLocaleDateString(locale())}</span>
      ${c.id === state.active ? html`<span class="small">${tl("active")}</span>` : html`<button class="btn btn--ghost btn--sm" type="button" data-op="kies" data-cvid=${c.id}>${tl("open")}</button>`}
    </div>`)}</div>
    <div class="cvb-sec__head"><span>
      <button class="btn btn--ghost btn--sm" type="button" data-op="hernoem">${tl("rename")}</button>
      <button class="btn btn--ghost btn--sm" type="button" data-op="kopie">${tl("duplicate")}</button>
      <button class="btn btn--ghost btn--sm" type="button" data-op="leeg">${tl("newEmpty")}</button></span>
      <button class="btn btn--danger btn--sm" type="button" data-op="verwijder-cv" ?disabled=${state.cvs.length < 2}>${tl("delete")}</button></div>`)}
  ${sec(tl("backup"), html`<div><button class="btn btn--ghost btn--sm" type="button" data-op="export">${tl("exportJson")}</button>
    <label class="btn btn--ghost btn--sm ui-file-btn">${tl("importJson")}<input type="file" accept="application/json,.json" id="import"></label></div>`)}`;
}

/** Redraws in place: elements stay, so focus and the next click are not lost. */
export function drawPanel() {
  const c = cv(), had = /** @type {any} */ (document.activeElement);
  const inPanel = had && panel.contains(had);
  draw(view === 'inhoud' ? inhoudView(c) : view === 'indeling' ? indelingView(c) : view === 'stijl' ? stijlView(c) : versiesView(), panel);
  if (!inPanel || had === document.activeElement) return;
  // a moved row or block takes the focus with it
  const terug = had.isConnected ? had : had.dataset.move ? panel.querySelector(`[data-move="${had.dataset.move}"]`) : null;
  terug?.focus();
}
