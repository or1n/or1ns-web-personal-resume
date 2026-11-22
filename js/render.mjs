// Draws the CV as plain, semantic HTML: real text, one h1, h2 per section, lists for items. No tables, text boxes or
// text in images, so the PDF keeps a clean text layer in reading order (top to bottom, left column before right).
import { BLOKKEN, KOPPEN, FONTS, vanSoort, periode, levenslijn, nieuwsteEerst, datumTekst, diplomaTekst } from './model.mjs';

const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const alinea = (s) => esc(s).split(/\n{2,}/).map((p) => `<p>${p.replace(/\n/g, '<br>')}</p>`).join('');
// "- punt" lines become a real list; other lines stay a paragraph
function tekstBlok(s) {
  if (!s) return '';
  const regels = s.split('\n');
  if (regels.some((r) => /^\s*[-•]\s+/.test(r))) {
    const losse = regels.filter((r) => r.trim() && !/^\s*[-•]\s+/.test(r));
    const punten = regels.filter((r) => /^\s*[-•]\s+/.test(r)).map((r) => `<li>${esc(r.replace(/^\s*[-•]\s+/, ''))}</li>`);
    return `${losse.length ? alinea(losse.join('\n')) : ''}<ul class="cv-punten">${punten.join('')}</ul>`;
  }
  return alinea(s);
}

function itemsHtml(cv, lijst, variant, metSoort = false) {
  const t = KOPPEN[cv.taal];
  return `<ol class="cv-items cv-items--${variant}">${lijst.map((x) => `
    <li class="cv-item">
      <p class="cv-item__periode">${esc(periode(x, cv.taal))}</p>
      <div class="cv-item__body">
        <h3 class="cv-item__titel${x.niveau ? ' cv-item__titel--niveau' : ''}">${x.niveau ? `<strong>${esc(x.niveau)}</strong> ` : ''}${esc(x.titel)}${metSoort ? ` <span class="cv-item__soort">${esc(t[x.soort])}</span>` : ''}</h3>
        ${x.organisatie || x.plaats || x.diploma ? `<p class="cv-item__org">${esc([x.organisatie, x.plaats].filter(Boolean).join(', '))}${x.diploma ? `${x.organisatie || x.plaats ? ' · ' : ''}<span class="cv-item__diploma">${esc(diplomaTekst(x, cv.taal))}</span>` : ''}</p>` : ''}
        ${x.tekst ? `<div class="cv-item__tekst">${tekstBlok(x.tekst)}</div>` : ''}
        ${x.voorbeeld ? `<p class="cv-klein">${esc(x.voorbeeld)}</p>` : ''}
      </div>
    </li>`).join('')}</ol>`;
}

function horizontaal(cv) {
  const l = levenslijn(cv.inhoud.items);
  if (!l.items.length) return '';
  const span = l.tot - l.van || 1, pct = (j) => ((j - l.van) / span) * 100;
  const t = KOPPEN[cv.taal];
  const banen = Object.entries(l.banen).filter(([, n]) => n);
  return `<div class="cv-lijn">
    ${banen.map(([soort, n]) => `<div class="cv-lijn__soort" style="--banen:${n}"><p class="cv-lijn__label">${esc(t[soort])}</p><div class="cv-lijn__vak">
      ${nieuwsteEerst(l.items.filter((i) => i.soort === soort)).map((i) => `<p class="cv-lijn__balk cv-lijn__balk--${soort}" style="left:${pct(i.a)}%;width:${Math.max(1.5, pct(i.b) - pct(i.a))}%;top:calc(${i.baan} * var(--baan))" title="${esc(periode(i, cv.taal))}"><span>${esc(i.titel)}</span></p>`).join('')}
    </div></div>`).join('')}
    <div class="cv-lijn__jaren" aria-hidden="true">${l.jaren.filter((j, k) => k % Math.ceil(l.jaren.length / 12) === 0).map((j) => `<span style="left:${pct(j)}%">${j}</span>`).join('')}</div>
  </div>`;
}

/** The photo in its frame: size and shape from the style, the shown part (focus point and zoom) from the person. */
export function fotoHoogteBreedte(s) { return `width:${s.fotoBreedte}mm;height:${s.fotoHoogte}mm`; }
export function fotoHtml(p, s, cls, alt = '', maat = fotoHoogteBreedte(s)) {
  const pos = `${p.fotoX ?? 50}% ${p.fotoY ?? 50}%`;
  return `<div class="${cls} ${cls}--${s.fotoVorm || 'rond'}" style="${maat}"><img src="${esc(p.foto)}" alt="${alt}" draggable="false"
    style="object-position:${pos};transform-origin:${pos};transform:scale(${p.fotoZoom ?? 1})"></div>`;
}

function blokHtml(cv, id) {
  const i = cv.inhoud, s = cv.stijl, t = KOPPEN[cv.taal];
  const kop = (tekst) => `<h2 class="cv-kop">${esc(tekst)}</h2>`;
  switch (id) {
    case 'kop': {
      const p = i.persoon;
      return `<header class="cv-blok cv-kopblok">
        ${p.foto ? fotoHtml(p, s, 'cv-foto', esc(p.naam)) : ''}
        <div class="cv-kopblok__tekst">
          <h1 class="cv-naam">${esc(p.naam)}</h1>
          ${p.titel ? `<p class="cv-titel">${esc(p.titel)}</p>` : ''}
          ${p.intro ? `<div class="cv-intro">${alinea(p.intro)}</div>` : ''}
        </div>
      </header>`;
    }
    case 'personalia': {
      const rijen = i.personalia.filter((x) => x.tonen && x.waarde);
      return rijen.length ? `<section class="cv-blok">${kop(t.personalia)}<dl class="cv-pers">${rijen.map((x) => `<dt>${esc(x.label)}</dt><dd>${esc(x.waarde)}</dd>`).join('')}</dl></section>` : '';
    }
    case 'talen':
      return i.talen.length ? `<section class="cv-blok">${kop(t.talen)}<ul class="cv-lijst">${i.talen.map((x) => `<li><span>${esc(x.naam)}</span>${x.niveau ? ` <span class="cv-zacht">· ${esc(x.niveau)}</span>` : ''}</li>`).join('')}</ul></section>` : '';
    case 'vaardigheden':
      return i.vaardigheden.length ? `<section class="cv-blok">${kop(t.vaardigheden)}<div class="cv-groepen">${i.vaardigheden.map((g) => `
        <div class="cv-groep"><h3 class="cv-groep__naam">${esc(g.groep)}</h3><p class="cv-tags">${g.items.split(/,(?![^()]*\))/).map((x) => x.trim()).filter(Boolean).map((x) => `<span class="cv-tag">${esc(x)}</span>`).join('<span class="cv-sep">, </span>')}</p>${g.toelichting ? `<p class="cv-klein">${esc(g.toelichting)}</p>` : ''}</div>`).join('')}</div></section>` : '';
    case 'kwaliteiten':
      return i.kwaliteiten.length ? `<section class="cv-blok">${kop(t.kwaliteiten)}<ul class="cv-lijst cv-lijst--twee">${i.kwaliteiten.map((x) => `<li>${esc(x.tekst)}</li>`).join('')}</ul></section>` : '';
    case 'interesses':
      // a running list saves space; the example sits right after each interest in small type
      return i.interesses.length ? `<section class="cv-blok">${kop(t.interesses)}<ul class="cv-lijst cv-lijst--loop">${i.interesses.map((x) => `<li>${esc(x.tekst)}${x.toelichting ? ` <span class="cv-klein">(${esc(x.toelichting)})</span>` : ''}</li>`).join('')}</ul></section>` : '';
    case 'levenslijn': {
      if (!i.items.length) return '';
      const inhoud = s.levenslijn === 'horizontaal' ? horizontaal(cv) : itemsHtml(cv, nieuwsteEerst(i.items), 'lijn', true);
      return `<section class="cv-blok">${kop(t.levenslijn)}${inhoud}</section>`;
    }
    default: {
      const soort = BLOKKEN[id]?.soort;
      const lijst = soort ? vanSoort(cv, soort) : [];
      return lijst.length ? `<section class="cv-blok">${kop(t[soort])}${itemsHtml(cv, lijst, `${s.tijdlijn}${soort === 'cursus' ? ' cv-items--compact' : ''}`)}</section>` : '';
    }
  }
}

/** The CV page(s). `ats` draws every block in one column, in the same order, for automated systems. */
export function renderCV(cv, { ats = false } = {}) {
  const s = cv.stijl, ind = cv.indeling;
  const vars = [
    `--accent:${s.accent}`, `--tekst:${s.tekst}`, `--grijs:${s.grijs}`, `--vlak:${s.vlak}`,
    `--f-tekst:${FONTS[s.fontTekst] || FONTS.Inter}`, `--f-kop:${FONTS[s.fontKop] || FONTS.Inter}`,
    `--grootte:${s.grootte}pt`, `--itemtekst:${s.itemGrootte}pt`, `--klein:${s.kleinGrootte}pt`, `--intro:${s.introGrootte}pt`, `--naam:${s.naamGrootte}pt`, `--kop:${s.kopGrootte}pt`, `--kopdikte:${s.kopDikte}`, `--regel:${s.regel}`,
    `--marge:${s.marge}mm`, `--ruimte:${s.tussenruimte}mm`, `--lijn:${s.lijn}pt`,
  ].join(';');
  const rijen = ats
    ? `<div class="cv-rij">${ind.rijen.flatMap((r) => r.kolommen.flatMap((k) => k.blokken)).map((b) => blokHtml(cv, b)).join('')}</div>`
    : ind.rijen.map((r) => {
      const kols = r.kolommen.map((k, j) => {
        const html = k.blokken.map((b) => `<div class="cv-sleep" data-blok="${b}">${blokHtml(cv, b)}</div>`).join('');
        // a narrow first column of several gets the soft side panel
        const zij = s.zijvlak && r.kolommen.length > 1 && j === 0 && k.breedte < Math.max(...r.kolommen.map((x) => x.breedte));
        return `<div class="cv-kol${zij ? ' cv-kol--zij' : ''}" data-kolom="${k.id}">${html}</div>`;
      }).join('');
      return `<div class="cv-rij" style="grid-template-columns:${r.kolommen.map((k) => `minmax(0,${k.breedte}fr)`).join(' ')}">${kols}</div>`;
    }).join('');
  return `<article class="cv cv--${ind.oriëntatie}${s.hoofdletterKoppen ? ' cv--caps' : ''}${ats ? ' cv--ats' : ''}" lang="${cv.taal}" style="${vars}">${rijen}</article>`;
}

export { datumTekst };
