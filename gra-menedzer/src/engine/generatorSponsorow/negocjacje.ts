// Negocjacje umowy sponsorskiej: klub żąda (wyższa kwota, dłuższa/krótsza umowa, bez klauzuli spadkowej, wyższa premia
// za awans, bez wyłączności, gotówka zamiast barteru), sponsor odpowiada wg ukrytej granicy (atrakcyjność klubu,
// konkurencyjne oferty w slocie) i cierpliwości: przyjmuje, daje kontrofertę „po połowie” albo wycofuje się.
// Deterministycznie z ziarna (oferta, runda).
import { Los } from "../generatorSwiata/los";
import type { StanGry } from "../types";
import { tekstRozmowy } from "../generatorRozmow/rejestr"; // łatka 2.0.1
import { dzienGry, stanSponsoringu, zaokr, zlS } from "./stan";
import type { OfertaSponsora } from "./typy";

export type ZadanieNegocjacji =
  | { rodzaj: "kwota"; o: number } | { rodzaj: "dluzej" } | { rodzaj: "krocej" } | { rodzaj: "bezSpadku" }
  | { rodzaj: "premiaAwans" } | { rodzaj: "bezWylacznosci" } | { rodzaj: "gotowka" };

export const ZADANIA: { z: ZadanieNegocjacji; etykieta: string }[] = [
  { z: { rodzaj: "kwota", o: 0.1 }, etykieta: "+10% kwoty" },
  { z: { rodzaj: "kwota", o: 0.2 }, etykieta: "+20% kwoty" },
  { z: { rodzaj: "kwota", o: 0.35 }, etykieta: "+35% kwoty" },
  { z: { rodzaj: "dluzej" }, etykieta: "Dłuższa umowa" },
  { z: { rodzaj: "krocej" }, etykieta: "Krótsza umowa" },
  { z: { rodzaj: "bezSpadku" }, etykieta: "Bez obniżki po spadku" },
  { z: { rodzaj: "premiaAwans" }, etykieta: "Wyższa premia za awans" },
  { z: { rodzaj: "bezWylacznosci" }, etykieta: "Bez wyłączności branżowej" },
  { z: { rodzaj: "gotowka" }, etykieta: "Gotówka zamiast barteru" },
];

/** Czy żądanie ma sens dla tej oferty. */
export function zadanieDostepne(of: OfertaSponsora, z: ZadanieNegocjacji, sezon: number): boolean {
  const u = of.sponsor.umowa;
  switch (z.rodzaj) {
    case "kwota": return of.sponsor.wartosc > 0;
    case "dluzej": return of.sponsor.sezonDo - sezon < 4 && u.branza !== "samorzad";
    case "krocej": return of.sponsor.sezonDo > sezon;
    case "bezSpadku": return !!u.klauzule.spadekObnizka;
    case "premiaAwans": return !!u.premie.awans;
    case "bezWylacznosci": return !!u.klauzule.wylacznosc;
    case "gotowka": return !!u.barter && u.barter.wartoscRoczna > 0;
  }
}

/** Liczba otwartych ofert w tym samym slocie (konkurencja podnosi granicę). */
const konkurenci = (s: StanGry, of: OfertaSponsora) => stanSponsoringu(s).oferty.filter((x) => x !== of && x.sponsor.typ === of.sponsor.typ && (x.status === "otwarta" || x.status === "kontra") && !x.blokada).length;

export function negocjuj(s: StanGry, ofertaId: string, z: ZadanieNegocjacji): { ok: boolean; tekst: string } {
  const st = stanSponsoringu(s);
  const of = st.oferty.find((x) => x.id === ofertaId);
  if (!of || (of.status !== "otwarta" && of.status !== "kontra")) return { ok: false, tekst: "Ta oferta jest już nieaktualna." };
  if (of.blokada) return { ok: false, tekst: `Nie negocjujemy: ${of.blokada}.` };
  if (!zadanieDostepne(of, z, s.sezon)) return { ok: false, tekst: "To żądanie nie dotyczy tej oferty." };
  const los = new Los("negocjacje", of.id, of.runda, z.rodzaj);
  of.runda++;
  const sp = of.sponsor; const u = sp.umowa;
  const granica = of.granica + konkurenci(s, of) * 0.05;
  const teraz = sp.wartosc / Math.max(1, of.kwotaWyjsciowa); // obecny mnożnik
  const nazwa = sp.nazwa;
  const odpowiedz = (t0: string) => { const t = tekstRozmowy(s, "sponsor", `${ofertaId}|${z}|${s.sezon}|${dzienGry(s)}`, t0, { rama: "po" }).tekst; of.ostatniaOdpowiedz = t; return t; };
  const wycofaj = (t: string) => { of.status = "wycofana"; return { ok: false, tekst: odpowiedz(t) }; };
  // koszt żądania w „mnożniku kwoty”
  let koszt = 0;
  switch (z.rodzaj) {
    case "kwota": koszt = z.o; break;
    case "bezSpadku": koszt = (u.klauzule.spadekObnizka ?? 0) * 0.35; break;
    case "premiaAwans": koszt = ((u.premie.awans ?? 0) * 0.5 / Math.max(1, of.kwotaWyjsciowa)) * 0.4; break;
    case "bezWylacznosci": koszt = 0.1; break;
    case "gotowka": koszt = ((u.barter?.wartoscRoczna ?? 0) * 0.3) / Math.max(1, of.kwotaWyjsciowa || 1000); break;
    case "dluzej": koszt = u.wielkosc === "duza" ? -0.02 : 0.04; break;
    case "krocej": koszt = 0.03; break;
  }
  const zastosuj = (frac: number) => {
    if (z.rodzaj !== "kwota") of.granica -= Math.max(0, koszt) * frac; // ustępstwo „zjada” zapas sponsora
    switch (z.rodzaj) {
      case "kwota": sp.wartosc = zaokr(sp.wartosc * (1 + z.o * frac)); u.kwotaStala = sp.wartosc; break;
      case "bezSpadku": if (frac >= 1) u.klauzule.spadekObnizka = undefined; else u.klauzule.spadekObnizka = Math.round((u.klauzule.spadekObnizka ?? 0) * 0.5 * 20) / 20; break;
      case "premiaAwans": u.premie.awans = zaokr((u.premie.awans ?? 0) * (1 + 0.5 * frac)); if (sp.premia?.cel === "awans") sp.premia.kwota = u.premie.awans; break;
      case "bezWylacznosci": u.klauzule.wylacznosc = false; if (frac < 1) { sp.wartosc = zaokr(sp.wartosc * 0.95); u.kwotaStala = sp.wartosc; } break;
      case "gotowka": { const b = u.barter!; sp.wartosc = zaokr(sp.wartosc + b.wartoscRoczna * (frac >= 1 ? 0.7 : 0.5)); u.kwotaStala = sp.wartosc; u.barter = undefined; break; }
      case "dluzej": sp.sezonDo++; break;
      case "krocej": sp.sezonDo--; break;
    }
  };
  if (teraz - 1 + koszt <= granica - 1 + 1e-9 || koszt <= 0) {
    zastosuj(1); of.status = "kontra";
    return { ok: true, tekst: odpowiedz(los.z([`${nazwa}: „Zgoda, przygotujemy aneks.”`, `${nazwa} przyjmuje warunki — „chcemy być z klubem”.`, `${nazwa}: „Niech będzie. Podpisujemy?”`])) };
  }
  if (of.cierpliwosc <= 0) return wycofaj(los.z([`${nazwa} kończy rozmowy: „Za wysoko się cenicie.”`, `${nazwa} wycofuje ofertę — zarząd firmy nie zgodził się na kolejne ustępstwa.`, `${nazwa}: „Nie tędy droga. Dziękujemy.”`]));
  of.cierpliwosc--;
  if (los.szansa(0.18)) return wycofaj(`${nazwa} obraża się na twarde negocjacje i wycofuje ofertę.`);
  zastosuj(0.5); of.status = "kontra";
  const opis = z.rodzaj === "kwota" ? `proponuje ${zlS(sp.wartosc)} za sezon` : "zgadza się w połowie";
  return { ok: true, tekst: odpowiedz(`Kontroferta: ${nazwa} ${opis}${of.cierpliwosc === 0 ? " — „to nasze ostatnie słowo”" : ""}.`) };
}

/** Odrzucenie oferty przez klub. */
export function odrzucOferte(s: StanGry, ofertaId: string): void {
  const of = stanSponsoringu(s).oferty.find((x) => x.id === ofertaId);
  if (of && (of.status === "otwarta" || of.status === "kontra")) { of.status = "odrzucona"; of.wazna = dzienGry(s); }
}
