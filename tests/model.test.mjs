import test from 'node:test';
import assert from 'node:assert/strict';
import * as M from '../js/model.mjs';
import { startCV } from '../js/seed.mjs';
import { renderCV as cvView } from '../js/render.mjs';

// a lit template as markup text (strings with the values in between), enough to check what it would draw
const flat = (v) => Array.isArray(v) ? v.map(flat).join('') : v && v.strings ? v.strings.reduce((s, x, i) => s + x + (i < v.values.length ? flat(v.values[i]) : ''), '') : String(v ?? '');
const renderCV = (cv, o) => flat(cvView(cv, o));

const alle = (ind) => [...ind.rijen.flatMap((r) => r.kolommen.flatMap((k) => k.blokken)), ...ind.verborgen].sort();

test('every block exactly once in the default layout', () => {
  assert.deepEqual(alle(M.standaardIndeling()), Object.keys(M.BLOKKEN).sort());
});
test('verplaatsBlok moves without duplicating', () => {
  const ind = M.standaardIndeling(), doel = ind.rijen[0].kolommen[0].id;
  const n = M.verplaatsBlok(ind, 'talen', doel, 'kop');
  assert.deepEqual(n.rijen[0].kolommen[0].blokken, ['talen', 'kop']);
  assert.deepEqual(alle(n), alle(ind));
  assert.ok(M.verplaatsBlok(n, 'talen', 'verborgen').verborgen.includes('talen'));
});
test('removing a row or column keeps its blocks', () => {
  let ind = M.standaardIndeling();
  ind = M.kolomVerwijderen(ind, ind.rijen[1].kolommen[1].id);
  assert.equal(ind.rijen[1].kolommen.length, 1);
  ind = M.rijVerwijderen(ind, ind.rijen[1].id);
  assert.deepEqual(alle(ind), Object.keys(M.BLOKKEN).sort());
});
test('max 4 columns', () => {
  let ind = M.standaardIndeling(); const r = ind.rijen[0].id;
  for (let i = 0; i < 6; i++) ind = M.kolomToevoegen(ind, r);
  assert.equal(ind.rijen[0].kolommen.length, 4);
});
test('herstelIndeling drops unknown and duplicate blocks', () => {
  const ind = M.herstelIndeling({ rijen: [{ kolommen: [{ blokken: ['kop', 'kop', 'onzin'] }] }], verborgen: [] });
  assert.deepEqual(alle(ind), Object.keys(M.BLOKKEN).sort());
});
test('dates and order', () => {
  assert.ok(M.geldigeDatum('2025') && M.geldigeDatum('2025-03') && !M.geldigeDatum('2025-13'));
  assert.equal(M.periode({ van: '2012', tot: '' }), '2012 – heden');
  const s = M.nieuwsteEerst([{ van: '2013', tot: '2014' }, { van: '2025', tot: '' }, { van: '2018', tot: '2020' }]);
  assert.deepEqual(s.map((x) => x.van), ['2025', '2018', '2013']);
});
test('lifeline lanes never overlap', () => {
  const l = M.levenslijn([{ soort: 'werk', van: '2010', tot: '2015' }, { soort: 'werk', van: '2012', tot: '2013' }, { soort: 'werk', van: '2016', tot: '2017' }], new Date(2026, 0));
  assert.equal(l.banen.werk, 2);
});
test('seed CV: repair keeps it, text export and render contain the content', () => {
  const cv = M.herstelCV(startCV());
  const txt = M.platteTekst(cv);
  assert.match(txt, /SAM VOORBEELD/);
  assert.match(txt, /WERKERVARING/);
  const html = renderCV(cv);
  assert.equal((html.match(/<h1/g) || []).length, 1);
  assert.match(renderCV(cv, { ats: true }), /cv--ats/);
});
