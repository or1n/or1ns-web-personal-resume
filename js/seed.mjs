// A made-up CV (nobody's data), used as a fixture by the tests.
import { nieuwCV, uid } from './model.mjs';

export function startCV() {
  const cv = nieuwCV('CV fixture');
  const i = cv.inhoud;
  i.persoon = {
    naam: 'Sam Voorbeeld', titel: '', foto: null,
    intro: 'Dit is een verzonnen voorbeeld. Sam houdt van brood bakken, van overzicht in de bakkerij en van klanten die tevreden de deur uit gaan.',
  };
  const p = (label, waarde, tonen = true) => ({ id: uid('p'), label, waarde, tonen });
  i.personalia = [
    p('Naam', 'Sam Voorbeeld'), p('Adres', 'Fictiefpad 99, 1234 AB Voorbeeldstad'), p('Telefoonnummer', '06 00000000'),
    p('E-mailadres', 'sam@example.com'), p('Geboortedatum', '01-01-2000'), p('Geboorteplaats', 'Voorbeeldstad'),
    p('Geslacht', 'X'), p('Nationaliteit', 'Voorbeeldlandse'), p('Rijbewijs', 'B'),
  ];
  i.talen = ['Nederlands', 'Spaans'].map((naam) => ({ id: uid('t'), naam, niveau: '' }));
  const g = (groep, items) => ({ id: uid('v'), groep, items });
  i.vaardigheden = [
    g('Bakken', 'Brood, banket, desem'),
    g('Winkel', 'Kassa, klantcontact, etalage'),
    g('Planning', 'Roosters, voorraad, bestellingen'),
    g('Hygiene', 'Voedselveiligheid, schoonmaakplan'),
    g('Overig', 'Kantoorprogramma\'s'),
  ];
  i.kwaliteiten = ['Vroege vogel', 'Zorgvuldig', 'Vriendelijk', 'Volhouder'].map((tekst) => ({ id: uid('q'), tekst }));
  i.interesses = ['Schaken', 'Tuinieren', 'Sterrenkunde', 'Zwemmen', 'Puzzels'].map((tekst) => ({ id: uid('n'), tekst }));
  const it = (soort, van, tot, titel, organisatie, plaats, tekst = '') => ({ id: uid('i'), soort, van, tot, titel, organisatie, plaats, tekst });
  i.items = [
    it('werk', '2024', '', 'Bakker', 'Bakkerij Verzonnen', 'Voorbeeldstad', 'Deeg maken, afbakken en de voorraad bijhouden.'),
    it('werk', '2022', '2024', 'Banketbakker', 'Banketzaak Fictief', 'Voorbeeldstad', 'Taarten en gebak op bestelling.'),
    it('werk', '2020', '2022', 'Winkelmedewerker', 'Kaaswinkel Nergens', 'Voorbeeldstad', 'Verkoop, kassa en etalage.'),
    it('werk', '2018', '2020', 'Bezorger', 'Bloemenzaak Voorbeeld', 'Voorbeeldstad'),
    it('werk', '2017', '2018', 'Vakkenvuller', 'Supermarkt Verzonnen', 'Voorbeeldstad'),
    it('werk', '2016', '2017', 'Krantenbezorger', 'Dagblad Fictief', 'Voorbeeldstad'),
    it('werk', '2015', '2016', 'Oppas', 'Familie Voorbeeld', 'Voorbeeldstad'),
    it('werk', '2014', '2015', 'Hulp op de markt', 'Marktkraam Nergens', 'Voorbeeldstad'),
    it('opleiding', '2022', '2023', 'Cursus desembrood', 'Bakschool Verzonnen', '', 'Werken met zuurdesem.'),
    it('opleiding', '2018', '2022', 'MBO Brood en banket', 'Vakschool Fictief', ''),
    { ...it('opleiding', '2012', '2018', 'Middelbare school', 'College Nergens', 'Voorbeeldstad'), diploma: true },
  ];
  return cv;
}
