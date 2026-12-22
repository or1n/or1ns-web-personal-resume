// The Resume Builder's interface in English (the page is written in Dutch). Only the interface: the CV itself is never translated.
// The page strings are keyed in i18n-strings.mjs and drawn with t(); what stays here is only what carries its own numbers or dates (patterns) and the DOM pass for static markup.
import { appI18n, startDomTranslation } from '/shared/js/i18n-app.mjs';
import { STRINGS } from './i18n-strings.mjs';

export const { t, i18n, locale, words } = appI18n(STRINGS, { base: 'nl' });
const patterns = [
  [/^(\d+) pagina's?$/, (_, n) => `${n} page${n === '1' ? '' : 's'}`],
  [/^Rij (\d+)$/, (_, n) => `Row ${n}`],
  [/^"(.*)" verwijderen\?$/, (_, n) => `Delete "${n}"?`],
  [/^Deze versie is daarna weg/, 'This version is then gone (the daily backup in data/backups stays).'],
];
await startDomTranslation({ t, base: 'nl', words, patterns, skip: ['#sheet', '.cvb-sheet-wrap'] });
