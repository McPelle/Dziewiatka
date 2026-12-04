// Kary w świecie sędziów (studio sędziów).
//
// 1) KRYTYKA SĘDZIÓW (trener/prezes/zawodnik publicznie, np. na konferencji). ŹRÓDŁO: odpowiedź PZPN dla Rzecznika Praw Obywatelskich
//    (2023) — publiczna krytyka sędziów jest w PZPN karana przez organy dyscyplinarne upomnieniem, naganą albo karą pieniężną
//    (Regulamin Dyscyplinarny PZPN — naruszenie zasad etyki/fair play). Wysokości kar i progi ostrości — MODEL GRY (RD PZPN daje
//    widełki, a konkretne kwoty ustala organ w uchwale); III liga i niżej — wydziały dyscypliny ZPN (kwoty niższe, model).
//    API dla rozmów/konferencji (te pliki mają innego właściciela): `karaZaKrytyke(s, {...})` — hak opisany w README.
// 2) SĘDZIOWIE: przerwa w obsadach po bardzo słabej ocenie obserwatora (praktyka kolegiów — „odsunięcie od obsad”; długość — MODEL).
//    Dotyczy tylko osób generowanych — prawdziwym (listy KS PZPN / ZPN) gra nie przypisuje błędów ani kar.
import { haszDna } from "../dna";
import type { StanGry } from "../types";
import { szczebelPoziomu } from "../obsadaSedziowska";
import { kadraSedziow } from "./kadra";
import type { SedziaGen } from "./typy";

export type Ostrosc = 1 | 2 | 3; // 1 — „miał słabszy dzień”, 2 — „skandaliczne decyzje”, 3 — zarzut stronniczości / obraźliwe słowa
export interface KaraKrytyki { kara: "upomnienie" | "nagana" | "kara pieniężna"; kwota?: number; organ: string; podstawa: string }

const KWOTY_CENTRALNE = [0, 5000, 10000, 20000]; // Ekstraklasa (model)
/** Kara za publiczną krytykę sędziego — deterministyczna z klucza. Nie zapisuje stanu. */
export function karaKrytyki(poziomLigi: number, szczebelCentralny: boolean, ostrosc: Ostrosc, klucz: string): KaraKrytyki {
  const h = haszDna(`krytyka:${klucz}`) % 100;
  const organ = szczebelCentralny ? "Komisja Ligi / Komisja Dyscyplinarna PZPN" : "Wydział Dyscypliny ZPN";
  const podstawa = "Regulamin Dyscyplinarny PZPN — publiczna krytyka sędziów (upomnienie, nagana, kara pieniężna; odpowiedź PZPN dla RPO, 2023)";
  if (ostrosc === 1 && h < 70) return { kara: "upomnienie", organ, podstawa };
  if (ostrosc === 1 || (ostrosc === 2 && h < 35)) return { kara: "nagana", organ, podstawa };
  const skala = szczebelCentralny ? Math.max(0.15, 1 - (poziomLigi - 1) * 0.3) : Math.max(0.02, 0.12 - (poziomLigi - 4) * 0.02);
  const kwota = Math.max(200, Math.round((KWOTY_CENTRALNE[ostrosc] * skala * (0.8 + (h % 40) / 100)) / 100) * 100);
  return { kara: "kara pieniężna", kwota, organ, podstawa };
}

/** Nakłada karę za krytykę (klub płaci karę pieniężną, wiadomość, rejestr w kadrze). Idempotentne per klucz. */
export function karaZaKrytyke(s: StanGry, o: { kto: string; klubId?: string; ostrosc: Ostrosc; klucz: string }): KaraKrytyki | undefined {
  const k = kadraSedziow(s);
  k.kary ??= [];
  if (k.kary.some((x) => x.kto === `${o.kto}|${o.klucz}`)) return undefined;
  const klub = s.kluby[o.klubId ?? s.mojKlub];
  const sz = szczebelPoziomu(s, klub?.poziom ?? 1);
  const centralny = ["ekstraklasa", "1liga", "2liga"].includes(sz);
  const kara = karaKrytyki(klub?.poziom ?? 1, centralny, o.ostrosc, o.klucz);
  if (kara.kwota && klub) klub.kasa -= kara.kwota;
  k.kary.push({ sezon: s.sezon, kolejka: s.kolejka, kto: `${o.kto}|${o.klucz}`, kara: kara.kara, kwota: kara.kwota, podstawa: kara.podstawa });
  k.kary = k.kary.slice(-40);
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `⚖️ ${kara.organ}: ${o.kto} — ${kara.kara}${kara.kwota ? ` ${kara.kwota.toLocaleString("pl-PL")} zł` : ""} za publiczną krytykę sędziów.` });
  return kara;
}

/** Przerwa w obsadach po słabej ocenie (generowani). Zwraca liczbę kolejek przerwy (0 — bez kary). */
export function przerwaPoOcenie(s: StanGry, o: SedziaGen, ocena: number, kolejka: number): number {
  if (o.real != null || ocena > 7.6) return 0;
  const n = ocena <= 7.4 ? 3 : 2;
  o.zawieszonyDo = { s: s.sezon, k: kolejka + 1 + n, powod: `przerwa w obsadach po ocenie ${ocena.toFixed(1).replace(".", ",")} (decyzja kolegium)` };
  return n;
}

const O3 = /(stronnicz|kupion|ustawi|złodziej|skandal.*(sędzi|arbitr)|(sędzi|arbitr).*(oszuk|złodziej)|okradzi|okradł)/i;
const O2 = /(skandal|wypaczy|kompromitac|haniebn|fatalne sędziow|sędzia zabrał|zabrał nam)/i;
const O1 = /(przesadził|słabszy dzień|nie popisał|pomylił|błąd sędziego|źle ocenił|sędzia się pomylił|arbiter się pomylił)/i;
const NIE = /(nie komentuj|sędzia miał rację|słuszn|nasza lekcja|kontrolować emocje|szanuj)/i;
/** Ostrość wypowiedzi o sędzim (0 — brak krytyki). Kontekst „Sędzia” albo wzmianka o sędzim/arbitrze w odpowiedzi. */
export function ostroscKrytyki(kontekst: string | undefined, tekst: string): 0 | Ostrosc {
  const oSedzi = kontekst === "Sędzia" || /sędzi|arbitr|gwizd/i.test(tekst);
  if (!oSedzi || NIE.test(tekst)) return 0;
  return O3.test(tekst) ? 3 : O2.test(tekst) ? 2 : O1.test(tekst) ? 1 : 0;
}
