// Sponsor tytularny ligi i jego obowiązki na stroju — z ŻYWEGO stanu (nazwa handlowa sezonu: dane 2026/27 albo
// wymyślony sponsor z generatora epoki). Po awansie/spadku i przy zmianie sponsora tytularnego zmienia się samo.
import { nazwaLigi } from "../../data/nazwyLigOficjalne";
import { bezSponsora } from "../generatorEpoki/nazwy";
import { NAZWY_EPOKI, NAZWY_OFICJALNE } from "../../data/nazwyLigOficjalne";
import type { Naszywka, Rozgrywki } from "../generatorNaszywek/typy";
import { zrodlo } from "../generatorNaszywek/zrodla";

export type Branza = "bukmacher" | "bank" | "sport" | "inna";

export interface SponsorTytularny {
  /** nazwa marki w nazwie rozgrywek (null = rozgrywki bez sponsora tytularnego) */ sponsor: string | null;
  /** sponsor z danych 2026/27 (prawdziwa marka — rysujemy emblemat ligi z zasobów gry) czy wymyślony przez epokę (logo z logoSponsora) */ prawdziwy: boolean;
  nazwaHandlowa: string;
  branza: Branza;
}

/** Branża marki (wyłączność branżowa): po nazwie i — dla marek z danych — po wiedzy o 2026/27. */
export function branzaMarki(nazwa: string): Branza {
  if (/bet|bukmach|\bSTS\b|Fortuna|Superbet|Totolotek|Typ/i.test(nazwa)) return "bukmacher";
  if (/bank|PKO|kasa|leasing|finans/i.test(nazwa)) return "bank";
  if (/Decathlon|Macron|Keeza|KEEZA|Unisport|JAKO|MAGIC SPORT|R-GOL|Football World|InterHall|Sport/i.test(nazwa)) return "sport";
  return "inna";
}

/** Sponsor tytularny rozgrywek ligowych (po nazwie handlowej sezonu). */
export function sponsorTytularnyLigi(nazwaWewn: string): SponsorTytularny {
  const handlowa = nazwaLigi(nazwaWewn);
  const zEpoki = NAZWY_EPOKI[nazwaWewn] != null; // wymyślony sponsor z generatora epoki (dane 2026/27 wygasły)
  const baza = bezSponsora(NAZWY_OFICJALNE[nazwaWewn] ?? nazwaWewn); // nazwa rozgrywek bez żadnego sponsora
  let sponsor: string | null = null;
  if (baza !== handlowa) {
    const wb = new Set(baza.split(/[\s,"„”:]+/).filter(Boolean));
    sponsor = handlowa.split(/[\s,"„”:]+/).filter((w) => w && !wb.has(w) && /[\p{L}\d]/u.test(w)).join(" ").trim() || null;
  }
  // nazwy ogólne szczebli PZPN (region losowy: „III liga”) — w danych 2026/27 1.–3. Liga mają sponsora Betclic
  if (!sponsor && !zEpoki && /^(I|II|III|1\.|2\.|3\.) liga$/i.test(handlowa.trim())) sponsor = "Betclic";
  return { sponsor, prawdziwy: !zEpoki, nazwaHandlowa: handlowa, branza: sponsor ? branzaMarki(sponsor) : "inna" };
}

/** Sponsor tytularny rozgrywek pucharowych/krajowych (STS PP) — z nazwy rozgrywek meczu. */
export function sponsorTytularnyRozgrywek(r: Rozgrywki): SponsorTytularny | null {
  if (r.rodzaj === "liga" || r.rodzaj === "baraz") return r.nazwaLigi ? sponsorTytularnyLigi(r.nazwaLigi) : null;
  if (r.rodzaj === "pucharPolski") return { sponsor: /STS/.test(r.nazwa) ? "STS" : null, prawdziwy: true, nazwaHandlowa: r.nazwa, branza: "bukmacher" };
  return null;
}

/** Elementy ligowe na stroju obowiązkowe przez sponsora tytularnego / partnera rozgrywek (Betclic 1./2./3. Liga — Podręcznik
 *  marketingowy PZPN 2025/26 art. 3 i 6). Ekstraklasa: Regulamin Strojów Meczowych Ekstraklasy S.A. nie jest publiczny — sama
 *  naszywka ligi (generatorNaszywek). Ligi ZPN: żaden dostępny regulamin nie nakłada obowiązku noszenia sponsora tytularnego
 *  (Uchwała IX/140 nie reguluje reklam) — brak elementów. `niepelnoletni` — logotyp sponsora tytularnego nie może być
 *  eksponowany (2025/26, art. 6 ust. 22). */
export function naszywkiSponsoraLigi(r: Rozgrywki, o: { niepelnoletni?: boolean } = {}): { naszywki: Naszywka[]; uwagi: string[] } {
  const uwagi: string[] = [];
  if (r.rodzaj !== "liga" && r.rodzaj !== "baraz") return { naszywki: [], uwagi };
  const sp = r.nazwaLigi ? sponsorTytularnyLigi(r.nazwaLigi) : null;
  if (r.poziom >= 5) { uwagi.push(sp?.sponsor ? `Sponsor tytularny „${sp.sponsor}” — w regulaminach ZPN brak obowiązku noszenia na stroju (nie naszywamy).` : "Rozgrywki bez sponsora tytularnego — miejsce zostaje puste."); return { naszywki: [], uwagi }; }
  if (r.poziom === 1) { if (sp?.sponsor) uwagi.push(`${sp.nazwaHandlowa}: marka sponsora tytularnego w naszywce ligi na prawym rękawie.`);
    // PK101: partner główny Ekstraklasy (LOTTO, 2026/27) na środku piersi, w linii herbu i producenta — wszystkie komplety, tylko mecze ligi; w sezonach z wymyślonym sponsorem ligi znika razem z danymi 2026/27
    if (!sp?.prawdziwy) return { naszywki: [], uwagi };
    return { naszywki: [{ id: "partnerLigi:LOTTO", nazwa: "Partner główny ligi — LOTTO", emblemat: { typ: "sponsor", nazwa: "LOTTO" }, miejsce: "piersSrodek", maxCm2: 40, styl: { obwodka: "transparent", promien: 0 }, pewnosc: "V2", zrodla: [zrodlo("lottoEkstra2627")] }], uwagi }; }
  if (!sp?.sponsor) { uwagi.push("Liga PZPN bez sponsora tytularnego w tym sezonie — śliniak pusty."); return { naszywki: [], uwagi }; }
  // śliniak: SAM znak sponsora tytularnego (prawdziwy Betclic — wektor bez czerwonego pola, kolor dobierany do koszulki w UI:
  // naszywkiWektorowe), wymyślony sponsor epoki — logo z logoSponsora; awans/spadek/zmiana sponsora → inny znak od nowego sezonu
  const emb = { typ: "sponsor" as const, nazwa: sp.sponsor };
  const z = [zrodlo("pmBetclic2526")];
  const out: Naszywka[] = [];
  if (o.niepelnoletni) uwagi.push(`Zawodnik niepełnoletni: bez logotypu sponsora tytularnego (${sp.sponsor}).`); // Podręcznik licencyjny 2025/26 art. 6 ust. 22
  else out.push({ id: `sliniak:${sp.sponsor}`, nazwa: `Śliniak — ${sp.sponsor}`, emblemat: emb, miejsce: "sliniak", maxCm2: 96, styl: { obwodka: "#9d0f1b", promien: 0.5 }, pewnosc: "V", zrodla: z, uwaga: "przód pod kołnierzykiem, centralnie, na WSZYSTKICH kompletach (3 z pola + 3 bramkarskie) w meczach ligowych; w pucharach brak; pola ochronne wokół śliniaczka" });
  if (r.poziom === 2 && !o.niepelnoletni) { // 1. Liga: sponsor rozgrywek nad nazwiskiem; na prawym rękawie JEDNA naszywka —
    // logotyp „Betclic 1. Liga” już zawiera markę sponsora, więc drugi znak pod nim (regulamin dopuszcza ≤64 cm²) wyglądał jak
    // zdublowana naszywka ligi — gra naszywa tylko jedną (zgłoszenie z ekranu Stroje).
    uwagi.push(`${sp.sponsor}: marka sponsora rozgrywek w naszywce ligi na prawym rękawie — bez drugiego znaku pod nią.`);
    out.push({ id: `plecy:${sp.sponsor}`, nazwa: `Sponsor rozgrywek (nad nazwiskiem) — ${sp.sponsor}`, emblemat: emb, miejsce: "plecyNadNazwiskiem", maxCm2: 80, styl: { obwodka: "#9d0f1b", promien: 0.5 }, pewnosc: "V", zrodla: z });
  }
  return { naszywki: out, uwagi };
}
