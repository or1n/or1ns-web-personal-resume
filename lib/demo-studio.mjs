// The one-page studio profile to send with a quote, for a suite with the "studioProfile" feature. The same CV model and pages as a
// resume, filled with a made-up studio (demo) or with placeholders to type over (the first profile of your own).
import { nieuwCV, uid } from "../js/model.mjs";

function profile({ version, name, title, intro, contact, services, strengths, work }) {
  const cv = nieuwCV(version), i = cv.inhoud;
  i.persoon = { naam: name, titel: title, intro, foto: null };
  i.personalia = contact.map(([label, waarde]) => ({ id: uid("p"), label, waarde, tonen: true }));
  i.vaardigheden = services.map(([groep, items]) => ({ id: uid("v"), groep, items }));
  i.kwaliteiten = strengths.map((tekst) => ({ id: uid("q"), tekst }));
  i.items = work.map(([van, titel, organisatie, tekst]) => ({ id: uid("i"), soort: "werk", van, tot: "", titel, organisatie, plaats: "", tekst }));
  return cv;
}

export const demoStudio = () => profile({
  version: "Studioprofiel", name: "Studio Voorbeeld", title: "Ontwerp en fotografie",
  intro: "Een verzonnen studio als voorbeeld. Studio Voorbeeld maakt huisstijlen, websites en foto's voor kleine ondernemingen, van eerste gesprek tot oplevering.",
  contact: [["E-mail", "studio@example.com"], ["Website", "example.com"]],
  services: [["Ontwerp", "Huisstijl, drukwerk, website"], ["Fotografie", "Portret, product, reportage"], ["Werkwijze", "Offerte vooraf, twee correctierondes, levering digitaal"]],
  strengths: ["Vaste aanspreekpersoon", "Heldere planning", "Duidelijke beeldrechten"],
  work: [["2026", "Huisstijl en website", "Voorbeeld BV", "Logo, kleuren, drukwerk en een website van vijf pagina's."], ["2025", "Productfotografie", "Proefbedrijf", "Vijftig producten voor de webwinkel."]],
});

export const startStudio = () => profile({
  version: "Studioprofiel", name: "Naam van je studio", title: "Wat je maakt",
  intro: "Twee of drie zinnen: voor wie je werkt, wat zij krijgen en hoe een opdracht verloopt.",
  contact: [["E-mail", ""], ["Website", ""]], services: [["Diensten", ""]], strengths: [], work: [],
});
