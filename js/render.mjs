// Draws the CV as plain, semantic HTML: real text, one h1, h2 per section, lists for items. No tables, text boxes or
// text in images, so the PDF keeps a clean text layer in reading order (top to bottom, left column before right).
// (the relative path reaches /shared both in the browser and under node:test)
import { html, sty } from '../../../shared/js/view.mjs';
import { BLOKKEN, KOPPEN, FONTS, vanSoort, periode, levenslijn, nieuwsteEerst, datumTekst, diplomaTekst } from './model.mjs';

const regels = (p) => p.split('\n').map((r, k) => (k ? html`<br>${r}` : r));
const alinea = (s) => String(s ?? '').split(/\n{2,}/).map((p) => html`<p>${regels(p)}</p>`);
// "- punt" lines become a real list; other lines stay a paragraph
function tekstBlok(s) {
  if (!s) return '';
  const rs = s.split('\n');
  if (rs.some((r) => /^\s*[-•]\s+/.test(r))) {
    const losse = rs.filter((r) => r.trim() && !/^\s*[-•]\s+/.test(r));
    const punten = rs.filter((r) => /^\s*[-•]\s+/.test(r)).map((r) => html`<li>${r.replace(/^\s*[-•]\s+/, '')}</li>`);
    return html`${losse.length ? alinea(losse.join('\n')) : ''}<ul class="cv-punten">${punten}</ul>`;
  }
  return alinea(s);
}

function itemsView(cv, lijst, variant, metSoort = false) {
  const t = KOPPEN[cv.taal];
  return html`<ol class=${`cv-items cv-items--${variant}`}>${lijst.map((x) => html`
    <li class="cv-item">
      <p class="cv-item__periode">${periode(x, cv.taal)}</p>
      <div class="cv-item__body">
        <h3 class=${`cv-item__titel${x.niveau ? ' cv-item__titel--niveau' : ''}`}>${x.niveau ? html`<strong>${x.niveau}</strong> ` : ''}${x.titel}${metSoort ? html` <span class="cv-item__soort">${t[x.soort]}</span>` : ''}</h3>
        ${x.organisatie || x.plaats || x.diploma ? html`<p class="cv-item__org">${[x.organisatie, x.plaats].filter(Boolean).join(', ')}${x.diploma ? html`${x.organisatie || x.plaats ? ' · ' : ''}<span class="cv-item__diploma">${diplomaTekst(x, cv.taal)}</span>` : ''}</p>` : ''}
        ${x.tekst ? html`<div class="cv-item__tekst">${tekstBlok(x.tekst)}</div>` : ''}
        ${x.voorbeeld ? html`<p class="cv-klein">${x.voorbeeld}</p>` : ''}
      </div>
    </li>`)}</ol>`;
}

function horizontaal(cv) {
  const l = levenslijn(cv.inhoud.items);
  if (!l.items.length) return '';
  const span = l.tot - l.van || 1, pct = (j) => ((j - l.van) / span) * 100;
  const t = KOPPEN[cv.taal];
  const banen = Object.entries(l.banen).filter(([, n]) => n);
  return html`<div class="cv-lijn">
    ${banen.map(([soort, n]) => html`<div class="cv-lijn__soort" ${sty(`--banen:${n}`)}><p class="cv-lijn__label">${t[soort]}</p><div class="cv-lijn__vak">
      ${nieuwsteEerst(l.items.filter((i) => i.soort === soort)).map((i) => html`<p class=${`cv-lijn__balk cv-lijn__balk--${soort}`} ${sty(`left:${pct(i.a)}%;width:${Math.max(1.5, pct(i.b) - pct(i.a))}%;top:calc(${i.baan} * var(--baan))`)} title=${periode(i, cv.taal)}><span>${i.titel}</span></p>`)}
    </div></div>`)}
    <div class="cv-lijn__jaren" aria-hidden="true">${l.jaren.filter((j, k) => k % Math.ceil(l.jaren.length / 12) === 0).map((j) => html`<span ${sty(`left:${pct(j)}%`)}>${j}</span>`)}</div>
  </div>`;
}

/** The photo in its frame: size and shape from the style, the shown part (focus point and zoom) from the person. */
export function fotoHoogteBreedte(s) { return `width:${s.fotoBreedte}mm;height:${s.fotoHoogte}mm`; }
export function fotoView(p, s, cls, alt = '', maat = fotoHoogteBreedte(s)) {
  const pos = `${p.fotoX ?? 50}% ${p.fotoY ?? 50}%`;
  return html`<div class=${`${cls} ${cls}--${s.fotoVorm || 'rond'}`} ${sty(maat)}><img src=${p.foto} alt=${alt} draggable="false"
    ${sty(`object-position:${pos};transform-origin:${pos};transform:scale(${p.fotoZoom ?? 1})`)}></div>`;
}

function blokView(cv, id) {
  const i = cv.inhoud, s = cv.stijl, t = KOPPEN[cv.taal];
  const kop = (tekst) => html`<h2 class="cv-kop">${tekst}</h2>`;
  switch (id) {
    case 'kop': {
      const p = i.persoon;
      return html`<header class="cv-blok cv-kopblok">
        ${p.foto ? fotoView(p, s, 'cv-foto', p.naam) : ''}
        <div class="cv-kopblok__tekst">
          <h1 class="cv-naam">${p.naam}</h1>
          ${p.titel ? html`<p class="cv-titel">${p.titel}</p>` : ''}
          ${p.intro ? html`<div class="cv-intro">${alinea(p.intro)}</div>` : ''}
        </div>
      </header>`;
    }
    case 'personalia': {
      const rijen = i.personalia.filter((x) => x.tonen && x.waarde);
      return rijen.length ? html`<section class="cv-blok">${kop(t.personalia)}<dl class="cv-pers">${rijen.map((x) => html`<dt>${x.label}</dt><dd>${x.waarde}</dd>`)}</dl></section>` : '';
    }
    case 'talen':
      return i.talen.length ? html`<section class="cv-blok">${kop(t.talen)}<ul class="cv-lijst">${i.talen.map((x) => html`<li><span>${x.naam}</span>${x.niveau ? html` <span class="cv-zacht">· ${x.niveau}</span>` : ''}</li>`)}</ul></section>` : '';
    case 'vaardigheden':
      return i.vaardigheden.length ? html`<section class="cv-blok">${kop(t.vaardigheden)}<div class="cv-groepen">${i.vaardigheden.map((g) => html`
        <div class="cv-groep"><h3 class="cv-groep__naam">${g.groep}</h3><p class="cv-tags">${g.items.split(/,(?![^()]*\))/).map((x) => x.trim()).filter(Boolean).map((x, k) => html`${k ? html`<span class="cv-sep">, </span>` : ''}<span class="cv-tag">${x}</span>`)}</p>${g.toelichting ? html`<p class="cv-klein">${g.toelichting}</p>` : ''}</div>`)}</div></section>` : '';
    case 'kwaliteiten':
      return i.kwaliteiten.length ? html`<section class="cv-blok">${kop(t.kwaliteiten)}<ul class="cv-lijst cv-lijst--twee">${i.kwaliteiten.map((x) => html`<li>${x.tekst}</li>`)}</ul></section>` : '';
    case 'interesses':
      // a running list saves space; the example sits right after each interest in small type
      return i.interesses.length ? html`<section class="cv-blok">${kop(t.interesses)}<ul class="cv-lijst cv-lijst--loop">${i.interesses.map((x) => html`<li>${x.tekst}${x.toelichting ? html` <span class="cv-klein">(${x.toelichting})</span>` : ''}</li>`)}</ul></section>` : '';
    case 'levenslijn': {
      if (!i.items.length) return '';
      const inhoud = s.levenslijn === 'horizontaal' ? horizontaal(cv) : itemsView(cv, nieuwsteEerst(i.items), 'lijn', true);
      return html`<section class="cv-blok">${kop(t.levenslijn)}${inhoud}</section>`;
    }
    default: {
      const soort = BLOKKEN[id]?.soort;
      const lijst = soort ? vanSoort(cv, soort) : [];
      return lijst.length ? html`<section class="cv-blok">${kop(t[soort])}${itemsView(cv, lijst, `${s.tijdlijn}${soort === 'cursus' ? ' cv-items--compact' : ''}`)}</section>` : '';
    }
  }
}

/** The CV page(s) as a lit template. `ats` draws every block in one column, in the same order, for automated systems. */
export function renderCV(cv, { ats = false } = {}) {
  const s = cv.stijl, ind = cv.indeling;
  const vars = [
    `--accent:${s.accent}`, `--tekst:${s.tekst}`, `--grijs:${s.grijs}`, `--vlak:${s.vlak}`,
    `--f-tekst:${FONTS[s.fontTekst] || FONTS.Inter}`, `--f-kop:${FONTS[s.fontKop] || FONTS.Inter}`,
    `--grootte:${s.grootte}pt`, `--itemtekst:${s.itemGrootte}pt`, `--klein:${s.kleinGrootte}pt`, `--intro:${s.introGrootte}pt`, `--naam:${s.naamGrootte}pt`, `--kop:${s.kopGrootte}pt`, `--kopdikte:${s.kopDikte}`, `--regel:${s.regel}`,
    `--marge:${s.marge}mm`, `--ruimte:${s.tussenruimte}mm`, `--lijn:${s.lijn}pt`,
  ].join(';');
  const rijen = ats
    ? html`<div class="cv-rij">${ind.rijen.flatMap((r) => r.kolommen.flatMap((k) => k.blokken)).map((b) => blokView(cv, b))}</div>`
    : ind.rijen.map((r) => {
      const kols = r.kolommen.map((k, j) => {
        // a narrow first column of several gets the soft side panel
        const zij = s.zijvlak && r.kolommen.length > 1 && j === 0 && k.breedte < Math.max(...r.kolommen.map((x) => x.breedte));
        return html`<div class=${`cv-kol${zij ? ' cv-kol--zij' : ''}`} data-kolom=${k.id}>${k.blokken.map((b) => html`<div class="cv-sleep" draggable="true" data-blok=${b}>${blokView(cv, b)}</div>`)}</div>`;
      });
      return html`<div class="cv-rij" ${sty(`grid-template-columns:${r.kolommen.map((k) => `minmax(0,${k.breedte}fr)`).join(' ')}`)}>${kols}</div>`;
    });
  return html`<article class=${`cv cv--${ind.oriëntatie}${s.hoofdletterKoppen ? ' cv--caps' : ''}${ats ? ' cv--ats' : ''}`} lang=${cv.taal} ${sty(vars)}>${rijen}</article>`;
}

export { datumTekst };
