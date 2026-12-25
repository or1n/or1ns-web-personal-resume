import test from 'node:test';
import assert from 'node:assert/strict';
import { setTimeout as wacht } from 'node:timers/promises';
import * as M from '../js/model.mjs';
import { packFotos, unpackFotos } from '../js/fotos.mjs';
import { createSaver } from '../../../shared/js/saver.mjs';

const FOTO = 'data:image/png;base64,AAAA';
const metNaam = (foto) => { const c = M.nieuwCV('a'); c.inhoud.persoon.foto = foto; return c; };

test('repair drops an outside photo address and bad types', () => {
  assert.equal(M.herstelCV(metNaam('https://example.com/x.png')).inhoud.persoon.foto, null);
  assert.equal(M.herstelCV(metNaam(FOTO)).inhoud.persoon.foto, FOTO);
  const c = M.herstelCV({ naam: 5, updated: 'nonsense', stijl: { accent: 'red;x:url(y)', grootte: 99, fontKop: 'Comic', zijvlak: 'ja' } });
  assert.equal(c.naam, 'Mijn CV');
  assert.ok(Number.isFinite(Date.parse(c.updated)));
  assert.equal(c.stijl.accent, M.STIJL.accent);
  assert.equal(c.stijl.grootte, 13);
  assert.equal(c.stijl.fontKop, 'Inter');
  assert.equal(c.stijl.zijvlak, true);
});

test('import needs content', () => {
  for (const t of ['{}', '[]', '{"cvs":[]}', '{"a":1}']) assert.throws(() => M.leesImport(t));
  assert.equal(M.leesImport(JSON.stringify({ cvs: [M.nieuwCV()] })).length, 1);
});

test('text version follows the layout: hidden blocks left out, order kept', () => {
  const c = M.nieuwCV();
  c.inhoud.persoon.naam = 'Sam';
  c.inhoud.talen = [{ id: 't', naam: 'Spaans', niveau: '' }];
  c.inhoud.kwaliteiten = [{ id: 'q', tekst: 'Rustig' }];
  const kol = c.indeling.rijen[0].kolommen[0].id;
  c.indeling = M.verplaatsBlok(c.indeling, 'talen', kol, 'kop');
  c.indeling = M.verplaatsBlok(c.indeling, 'kwaliteiten', 'verborgen');
  const txt = M.platteTekst(c);
  assert.ok(txt.indexOf('TALEN') < txt.indexOf('SAM'));
  assert.doesNotMatch(txt, /Rustig/);
});

test('page count keeps the margins of every page', () => {
  assert.equal(M.paginas(297, 297, 14), 1);
  assert.equal(M.paginas(300, 297, 14), 2);
  assert.equal(M.paginas(566, 297, 14), 2);
  assert.equal(M.paginas(570, 297, 14), 3);
});

test('a block moves up and down inside its column', () => {
  const ind = M.standaardIndeling();
  assert.deepEqual(M.schuifBlok(ind, 'talen', -1).rijen[1].kolommen[0].blokken.slice(0, 2), ['talen', 'personalia']);
  assert.equal(M.schuifBlok(ind, 'personalia', -1), ind);
});

test('photos are sent once and come back', () => {
  const cvs = [metNaam(FOTO), metNaam(FOTO), metNaam(null)];
  const p = packFotos(cvs);
  assert.deepEqual(p.fotos, [FOTO]);
  assert.equal(p.cvs[1].inhoud.persoon.foto, 'foto:0');
  assert.deepEqual(unpackFotos(p.cvs, p.fotos), cvs);
});

test('saver: one save at a time, later edits go out after it', async () => {
  let running = 0, most = 0, calls = 0;
  const s = createSaver({ delay: 1, send: async () => { calls++; most = Math.max(most, ++running); await wacht(20); running--; return 'ok'; } });
  s.touch(); await wacht(5); s.touch();
  assert.equal(await s.flush(), true);
  assert.equal(most, 1);
  assert.equal(calls, 2);
  assert.equal(s.unsaved, false);
});

test('saver: a failed save stays unsaved and is tried again; a conflict stops', async () => {
  const antwoorden = ['error', 'ok'];
  const s = createSaver({ delay: 1, retry: 5, stopOnConflict: true, send: async () => antwoorden.shift() });
  s.touch();
  assert.equal(await s.flush(), false);
  assert.equal(s.unsaved, true);
  await wacht(40);
  assert.equal(s.unsaved, false);
  const c = createSaver({ delay: 1, stopOnConflict: true, send: async () => 'conflict' });
  c.touch(); await c.flush();
  assert.equal(c.unsaved, false);
  assert.equal(c.stopped, true);
});
