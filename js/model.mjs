// CV: data model, layout operations, timeline and plain-text export. Pure: no DOM, no Node, tested with node --test.
//
// A CV = { id, naam (version name), taal, inhoud, indeling, stijl, updated }
//   inhoud:  persoon { naam, titel, intro, foto }, personalia [{ id, label, waarde, tonen }],
//            talen [{ id, naam, niveau }], vaardigheden [{ id, groep, items }], kwaliteiten [{ id, tekst }],
//            items [{ id, soort, titel, organisatie, plaats, van, tot, tekst }]   soort: werk | opleiding | cursus | persoonlijk
//   indeling: { oriëntatie, rijen: [{ id, kolommen: [{ id, breedte, blokken: [blokId] }] }], verborgen: [blokId] }
//   stijl:    colours, fonts, sizes, margins (see STIJL)
// Dates are "YYYY" or "YYYY-MM"; tot = "" means up to now.

export const SOORTEN = ['werk', 'opleiding', 'cursus', 'persoonlijk'];

export const BLOKKEN = {
  kop: { label: 'Naam en introductie' },
  personalia: { label: 'Personalia' },
  talen: { label: 'Talen' },
  vaardigheden: { label: 'Vaardigheden' },
  kwaliteiten: { label: 'Kwaliteiten' },
  interesses: { label: 'Interesses' },
  werk: { label: 'Werkervaring', soort: 'werk' },
  opleiding: { label: 'Opleidingen', soort: 'opleiding' },
  cursus: { label: 'Cursussen en certificaten', soort: 'cursus' },
  persoonlijk: { label: 'Persoonlijk', soort: 'persoonlijk' },
  levenslijn: { label: 'Levenslijn (alles op één tijdlijn)' },
};

// Standard Dutch and English section headings: automated systems (ATS) and AI readers look for these words.
export const KOPPEN = {
  nl: { personalia: 'Personalia', talen: 'Talen', vaardigheden: 'Vaardigheden', kwaliteiten: 'Kwaliteiten', interesses: 'Interesses', werk: 'Werkervaring', opleiding: 'Opleidingen', cursus: 'Cursussen en certificaten', persoonlijk: 'Persoonlijk', levenslijn: 'Tijdlijn', profiel: 'Profiel', heden: 'heden', diploma: 'Diploma behaald', certificaat: 'Certificaat behaald' },
  en: { personalia: 'Personal details', talen: 'Languages', vaardigheden: 'Skills', kwaliteiten: 'Strengths', interesses: 'Interests', werk: 'Work experience', opleiding: 'Education', cursus: 'Courses and certificates', persoonlijk: 'Personal', levenslijn: 'Timeline', profiel: 'Profile', heden: 'present', diploma: 'Diploma obtained', certificaat: 'Certificate obtained' },
};

export const FONTS = {
  Inter: "'Inter', Arial, sans-serif",
  Roboto: "'Roboto', Arial, sans-serif",
  Lato: "'Lato', Arial, sans-serif",
  'Playfair Display': "'Playfair Display', Georgia, serif",
  Arial: 'Arial, Helvetica, sans-serif',
  Georgia: 'Georgia, serif',
};

// Muted green from the shared design (tokens.css --good, light theme).
export const STIJL = {
  accent: '#366341', tekst: '#1f2421', grijs: '#5f6b64', vlak: '#eef3ef',
  fontTekst: 'Inter', fontKop: 'Inter', grootte: 9.5, naamGrootte: 26, kopGrootte: 10.5, kopDikte: 700, regel: 1.45,
  marge: 14, tussenruimte: 7, lijn: 0.6, zijvlak: true, tijdlijn: 'lijn', levenslijn: 'horizontaal', hoofdletterKoppen: true,
  itemGrootte: 8.5, kleinGrootte: 7.5, introGrootte: 9.5, fotoBreedte: 30, fotoHoogte: 30, fotoVorm: 'rond',
};
// Which part of the photo shows: focus point in % and zoom factor.
export const FOTO_UITSNEDE = { fotoX: 50, fotoY: 50, fotoZoom: 1 };
const klem = (v, min, max, d) => (Number.isFinite(Number(v)) ? Math.min(max, Math.max(min, Number(v))) : d);

let n = 0;
export const uid = (p = 'x') => `${p}${Date.now().toString(36)}${(n++).toString(36)}`;

export function standaardIndeling() {
  return {
    oriëntatie: 'staand',
    rijen: [
      { id: uid('r'), kolommen: [{ id: uid('k'), breedte: 1, blokken: ['kop'] }] },
      { id: uid('r'), kolommen: [
        { id: uid('k'), breedte: 1, blokken: ['personalia', 'talen', 'vaardigheden', 'kwaliteiten', 'interesses'] },
        { id: uid('k'), breedte: 2.3, blokken: ['werk', 'opleiding', 'cursus', 'persoonlijk'] },
      ] },
    ],
    verborgen: ['levenslijn'],
  };
}

export function nieuwCV(naam = 'Mijn CV') {
  return {
    id: uid('cv'), naam, taal: 'nl', updated: new Date().toISOString(),
    inhoud: { persoon: { naam: '', titel: '', intro: '', foto: null }, personalia: [], talen: [], vaardigheden: [], kwaliteiten: [], interesses: [], items: [] },
    indeling: standaardIndeling(), stijl: { ...STIJL },
  };
}

// ---------- dates ----------
const DATUM = /^\d{4}(-(0[1-9]|1[0-2]))?$/;
export const geldigeDatum = (s) => !s || DATUM.test(s);
/** Sort key: "YYYY-MM"; an open end counts as now. */
const sleutel = (s, open) => (s ? (s.length === 4 ? `${s}-${open ? '12' : '01'}` : s) : '9999-12');
export const MAANDEN = { nl: ['jan', 'feb', 'mrt', 'apr', 'mei', 'jun', 'jul', 'aug', 'sep', 'okt', 'nov', 'dec'], en: ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'] };
export function datumTekst(s, taal = 'nl') {
  if (!s) return '';
  const [y, m] = s.split('-');
  return m ? `${MAANDEN[taal][Number(m) - 1]} ${y}` : y;
}
export function periode(item, taal = 'nl') {
  const van = datumTekst(item.van, taal);
  const tot = item.tot ? datumTekst(item.tot, taal) : KOPPEN[taal].heden;
  if (!van) return item.tot ? tot : '';
  if (item.tot && item.tot === item.van) return van;
  return `${van} – ${tot}`;
}
/** Newest first (reverse chronological, the usual and best-parsed order): by end, then by start. */
export function nieuwsteEerst(items) {
  return [...items].sort((a, b) => sleutel(b.tot, true).localeCompare(sleutel(a.tot, true)) || sleutel(b.van).localeCompare(sleutel(a.van)));
}
export const vanSoort = (cv, soort) => nieuwsteEerst(cv.inhoud.items.filter((i) => i.soort === soort));

/** Everything on one line from the earliest start to now: years, and each item as a span (for the lifeline). */
export function levenslijn(items, nu = new Date()) {
  const metDatum = items.filter((i) => i.van);
  if (!metDatum.length) return { van: 0, tot: 0, items: [], jaren: [] };
  const jaar = (s, eind) => Number(s.slice(0, 4)) + (s.length > 4 ? (Number(s.slice(5, 7)) - (eind ? 0 : 1)) / 12 : eind ? 1 : 0);
  const nuJ = nu.getFullYear() + (nu.getMonth() + 1) / 12;
  const spans = metDatum.map((i) => ({ ...i, a: jaar(i.van, false), b: i.tot ? jaar(i.tot, true) : nuJ }));
  const van = Math.floor(Math.min(...spans.map((s) => s.a)));
  const tot = Math.ceil(Math.max(...spans.map((s) => s.b)));
  // lanes: an item goes in the first lane where it does not overlap, per kind, so bars never sit on top of each other
  const lanes = {};
  for (const s of spans.sort((x, y) => x.a - y.a)) {
    const l = (lanes[s.soort] ||= []);
    let i = l.findIndex((end) => end <= s.a);
    if (i < 0) { i = l.length; l.push(0); }
    l[i] = s.b; s.baan = i;
  }
  const jaren = [];
  for (let y = van; y <= tot; y++) jaren.push(y);
  return { van, tot, items: spans, jaren, banen: Object.fromEntries(SOORTEN.map((k) => [k, (lanes[k] || []).length])) };
}

// ---------- layout ----------
const alleKolommen = (ind) => ind.rijen.flatMap((r) => r.kolommen);
export const geplaatst = (ind) => new Set(alleKolommen(ind).flatMap((k) => k.blokken));

/** Put block `id` in column `kolomId` before `voorId` (or at the end). From hidden or another column. */
export function verplaatsBlok(ind, id, kolomId, voorId = null) {
  const out = structuredClone(ind);
  for (const k of alleKolommen(out)) k.blokken = k.blokken.filter((b) => b !== id);
  out.verborgen = out.verborgen.filter((b) => b !== id);
  if (kolomId === 'verborgen') { out.verborgen.push(id); return out; }
  const k = alleKolommen(out).find((x) => x.id === kolomId);
  if (!k) return ind;
  const i = voorId ? k.blokken.indexOf(voorId) : -1;
  k.blokken.splice(i < 0 ? k.blokken.length : i, 0, id);
  return out;
}
/** One place up or down inside its column. */
export function schuifBlok(ind, id, stap) {
  const out = structuredClone(ind);
  const k = alleKolommen(out).find((x) => x.blokken.includes(id));
  if (!k) return ind;
  const i = k.blokken.indexOf(id), j = i + stap;
  if (j < 0 || j >= k.blokken.length) return ind;
  [k.blokken[i], k.blokken[j]] = [k.blokken[j], k.blokken[i]];
  return out;
}
export function rijToevoegen(ind, naIndex = ind.rijen.length - 1) {
  const out = structuredClone(ind);
  out.rijen.splice(naIndex + 1, 0, { id: uid('r'), kolommen: [{ id: uid('k'), breedte: 1, blokken: [] }] });
  return out;
}
/** Removes a row; its blocks go to the row above (or below), never lost. */
export function rijVerwijderen(ind, rijId) {
  if (ind.rijen.length < 2) return ind;
  const out = structuredClone(ind);
  const i = out.rijen.findIndex((r) => r.id === rijId);
  if (i < 0) return ind;
  const [weg] = out.rijen.splice(i, 1);
  const doel = out.rijen[Math.max(0, i - 1)].kolommen[0];
  doel.blokken.push(...weg.kolommen.flatMap((k) => k.blokken));
  return out;
}
export function kolomToevoegen(ind, rijId) {
  const out = structuredClone(ind);
  const r = out.rijen.find((x) => x.id === rijId);
  if (!r || r.kolommen.length >= 4) return ind;
  r.kolommen.push({ id: uid('k'), breedte: 1, blokken: [] });
  return out;
}
/** Removes a column; its blocks go to the column next to it. */
export function kolomVerwijderen(ind, kolomId) {
  const out = structuredClone(ind);
  const r = out.rijen.find((x) => x.kolommen.some((k) => k.id === kolomId));
  if (!r || r.kolommen.length < 2) return ind;
  const i = r.kolommen.findIndex((k) => k.id === kolomId);
  const [weg] = r.kolommen.splice(i, 1);
  r.kolommen[Math.max(0, i - 1)].blokken.push(...weg.blokken);
  return out;
}
export function rijVerschuiven(ind, rijId, stap) {
  const out = structuredClone(ind);
  const i = out.rijen.findIndex((r) => r.id === rijId), j = i + stap;
  if (i < 0 || j < 0 || j >= out.rijen.length) return ind;
  [out.rijen[i], out.rijen[j]] = [out.rijen[j], out.rijen[i]];
  return out;
}
export function kolomVerschuiven(ind, kolomId, stap) {
  const out = structuredClone(ind);
  const r = out.rijen.find((x) => x.kolommen.some((k) => k.id === kolomId));
  if (!r) return ind;
  const i = r.kolommen.findIndex((k) => k.id === kolomId), j = i + stap;
  if (j < 0 || j >= r.kolommen.length) return ind;
  [r.kolommen[i], r.kolommen[j]] = [r.kolommen[j], r.kolommen[i]];
  return out;
}

/** Repairs a layout: every known block exactly once (in a column or hidden), no unknown ids, at least one row. */
export function herstelIndeling(ind) {
  const out = ind && Array.isArray(ind.rijen) && ind.rijen.length ? structuredClone(ind) : standaardIndeling();
  out.oriëntatie = out.oriëntatie === 'liggend' ? 'liggend' : 'staand';
  const gezien = new Set();
  for (const r of out.rijen) {
    r.id ||= uid('r');
    r.kolommen = (Array.isArray(r.kolommen) && r.kolommen.length ? r.kolommen : [{ blokken: [] }]).slice(0, 4);
    for (const k of r.kolommen) {
      k.id ||= uid('k');
      k.breedte = Math.min(5, Math.max(0.5, Number(k.breedte) || 1));
      k.blokken = (k.blokken || []).filter((b) => BLOKKEN[b] && !gezien.has(b) && gezien.add(b));
    }
  }
  out.verborgen = (out.verborgen || []).filter((b) => BLOKKEN[b] && !gezien.has(b) && gezien.add(b));
  for (const b of Object.keys(BLOKKEN)) if (!gezien.has(b)) out.verborgen.push(b);
  return out;
}

/** Checks and repairs a whole CV (from the server, an import or an old version). */
export function herstelCV(cv) {
  const basis = nieuwCV();
  const c = { ...basis, ...(cv || {}) };
  c.id = typeof c.id === 'string' && /^[\w-]{1,64}$/.test(c.id) ? c.id : uid('cv');
  c.taal = c.taal === 'en' ? 'en' : 'nl';
  c.naam = typeof c.naam === 'string' && c.naam.trim() ? c.naam.slice(0, 200) : basis.naam;
  c.updated = typeof c.updated === 'string' && Number.isFinite(Date.parse(c.updated)) ? c.updated : basis.updated;
  const i = { ...basis.inhoud, ...(c.inhoud || {}) };
  i.persoon = { ...basis.inhoud.persoon, ...FOTO_UITSNEDE, ...(i.persoon || {}) };
  for (const k of ['naam', 'titel', 'intro']) i.persoon[k] = typeof i.persoon[k] === 'string' ? i.persoon[k] : '';
  if (!geldigeFoto(i.persoon.foto)) i.persoon.foto = null;
  i.persoon.fotoX = klem(i.persoon.fotoX, 0, 100, 50);
  i.persoon.fotoY = klem(i.persoon.fotoY, 0, 100, 50);
  i.persoon.fotoZoom = klem(i.persoon.fotoZoom, 1, 4, 1);
  const lijst = (v, vorm) => (Array.isArray(v) ? v.filter((x) => x && typeof x === 'object').map((x) => ({ id: x.id || uid('i'), ...vorm(x) })) : []);
  i.personalia = lijst(i.personalia, (x) => ({ label: String(x.label || ''), waarde: String(x.waarde || ''), tonen: x.tonen !== false }));
  i.talen = lijst(i.talen, (x) => ({ naam: String(x.naam || ''), niveau: String(x.niveau || '') }));
  i.vaardigheden = lijst(i.vaardigheden, (x) => ({ groep: String(x.groep || ''), items: String(x.items || ''), toelichting: String(x.toelichting || '') }));
  i.kwaliteiten = lijst(i.kwaliteiten, (x) => ({ tekst: String(x.tekst || '') }));
  i.interesses = lijst(i.interesses, (x) => ({ tekst: String(x.tekst || ''), toelichting: String(x.toelichting || '') }));
  i.items = lijst(i.items, (x) => ({
    soort: SOORTEN.includes(x.soort) ? x.soort : 'werk', niveau: String(x.niveau || ''), titel: String(x.titel || ''), organisatie: String(x.organisatie || ''),
    plaats: String(x.plaats || ''), van: geldigeDatum(x.van) ? x.van || '' : '', tot: geldigeDatum(x.tot) ? x.tot || '' : '', tekst: String(x.tekst || ''), voorbeeld: String(x.voorbeeld || ''), diploma: x.diploma === true,
  }));
  c.inhoud = i;
  c.indeling = herstelIndeling(c.indeling);
  c.stijl = herstelStijl(c.stijl);
  return c;
}

/** Only a picture held in the file itself: an address would make the page ask an outside server. */
export const MAX_FOTO = 2_100_000; // a 1.5 MB photo as a data URL
export const geldigeFoto = (f) => typeof f === 'string' && f.length <= MAX_FOTO && /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/]+=*$/.test(f);

// [min, max] of every number, as in the style panel
const GRENZEN = {
  grootte: [7, 13], naamGrootte: [14, 44], kopGrootte: [7, 18], introGrootte: [7, 13], itemGrootte: [6.5, 12], kleinGrootte: [6, 10],
  kopDikte: [400, 800], regel: [1, 2], marge: [6, 30], tussenruimte: [2, 16], lijn: [0, 2], fotoBreedte: [10, 80], fotoHoogte: [10, 100],
};
const KEUZES = { fontTekst: Object.keys(FONTS), fontKop: Object.keys(FONTS), tijdlijn: ['lijn', 'lijst'], levenslijn: ['horizontaal', 'verticaal'], fotoVorm: ['rond', 'afgerond', 'recht'] };

function herstelStijl(stijl) {
  const s = {};
  for (const [k, d] of Object.entries(STIJL)) {
    const v = stijl?.[k] ?? d;
    if (GRENZEN[k]) s[k] = v === '' ? d : klem(v, ...GRENZEN[k], d);
    else if (KEUZES[k]) s[k] = KEUZES[k].includes(v) ? v : d;
    else if (typeof d === 'boolean') s[k] = typeof v === 'boolean' ? v : d;
    else s[k] = typeof v === 'string' && /^#[0-9a-f]{6}$/i.test(v) ? v : d;
  }
  return s;
}

/** The CVs in an exported file (one CV or { cvs }), with new ids. Throws when it is not a CV export. */
export function leesImport(text) {
  const d = JSON.parse(text);
  const ruw = Array.isArray(d?.cvs) ? d.cvs : [d];
  if (!ruw.length || !ruw.every((x) => x && typeof x.inhoud === 'object' && x.inhoud)) throw new Error('Not a CV export');
  return ruw.map((x) => ({ ...herstelCV(x), id: uid('cv') }));
}

/** Printed pages: every page keeps the margin above and below (all lengths in mm). */
export const paginas = (hoogte, pagina, marge) => Math.max(1, Math.ceil((hoogte - 2 * marge) / (pagina - 2 * marge) - 0.01));

export const diplomaTekst = (x, taal = 'nl') => KOPPEN[taal][x.soort === 'cursus' ? 'certificaat' : 'diploma'];

// ---------- plain text: what an ATS, AI or screen reader should get, in reading order ----------
export function platteTekst(cv) {
  const t = KOPPEN[cv.taal], { inhoud: i } = cv, p = i.persoon, out = [];
  const regels = (x) => {
    out.push(`${[[x.niveau, x.titel].filter(Boolean).join(' '), x.organisatie].filter(Boolean).join(' – ')}${x.plaats ? `, ${x.plaats}` : ''} (${periode(x, cv.taal)})${x.diploma ? ` – ${diplomaTekst(x, cv.taal)}` : ''}`);
    if (x.tekst) out.push(x.tekst);
    if (x.voorbeeld) out.push(x.voorbeeld);
  };
  const sectie = (kop, lijst) => { if (lijst.length) out.push('', kop.toUpperCase(), ...lijst); };
  const blok = {
    kop() {
      if (p.naam) out.push('', p.naam.toUpperCase());
      if (p.titel) out.push(p.titel);
      if (p.intro) out.push('', t.profiel.toUpperCase(), p.intro);
    },
    personalia: () => sectie(t.personalia, i.personalia.filter((x) => x.tonen && x.waarde).map((x) => `${x.label}: ${x.waarde}`)),
    vaardigheden: () => sectie(t.vaardigheden, i.vaardigheden.map((v) => `${v.groep}: ${v.items}${v.toelichting ? `. ${v.toelichting}` : ''}`)),
    talen: () => sectie(t.talen, i.talen.map((x) => `${x.naam}${x.niveau ? ` (${x.niveau})` : ''}`)),
    kwaliteiten: () => sectie(t.kwaliteiten, i.kwaliteiten.length ? [i.kwaliteiten.map((x) => x.tekst).join(', ')] : []),
    interesses: () => sectie(t.interesses, i.interesses.length ? [i.interesses.map((x) => (x.toelichting ? `${x.tekst} (${x.toelichting})` : x.tekst)).join(', ')] : []),
  };
  for (const id of cv.indeling.rijen.flatMap((r) => r.kolommen.flatMap((k) => k.blokken))) {
    if (blok[id]) { blok[id](); continue; }
    const lijst = id === 'levenslijn' ? nieuwsteEerst(i.items) : vanSoort(cv, BLOKKEN[id].soort);
    if (!lijst.length) continue;
    out.push('', t[id].toUpperCase());
    lijst.forEach(regels);
  }
  return out.join('\n').replace(/\n{3,}/g, '\n\n').trim() + '\n';
}
