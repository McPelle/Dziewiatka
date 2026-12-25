// Futsal i piłka plażowa — łączenie z piłką 11-osobową: klub macierzysty, sekcja futsalu klubu, limity klubów w sezonie,
// amator bez zgody, zawodnik z kontraktem — zgoda w Extranecie (po 1 lipca, cofnięcie = utrata prawa po 7 dniach),
// zapis w umowie (dozwolone / za zgodą / zakaz), zmiana klubu macierzystego wygasza zgodę. Te same reguły w obu trybach.
import type { StanGry, Zawodnik } from "../types";
import { haszDna } from "../dna";
import { aneksHalaPlaza, decyzjaAneksuAI, hpKlubuStart, prefHalaPlaza, zapisyZawodnika } from "../kontrakty/zapisy";
import { czyKarieraZawodnika, dataB, decydujeGracz, dzienB, logB, maKontrakt, osobaB, pelne } from "../smaczkiB/stan";
import { LACZENIE } from "./przepisy";
import { losFP, odczytFP, osobaFP, stanFP } from "./stan";
import { tekstFP } from "./rozmowy";
import type { Dyscyplina, Klauzula, Zgoda } from "./typy";

export const NAZWA_DYSC: Record<Dyscyplina, string> = { futsal: "futsal", plaza: "piłka plażowa" };
export const NAZWA_KLAUZULI: Record<Klauzula, string> = { dozwolone: "gra dozwolona", zaZgoda: "gra za zgodą klubu", zakaz: "zakaz gry w innej dyscyplinie" };
/** Sezon rozgrywkowy z daty (1 lipca – 30 czerwca). */
export const sezonDaty = (d: Date) => (d.getMonth() + 1 >= LACZENIE.sezonOd.m ? d.getFullYear() : d.getFullYear() - 1);

/** Zapis w umowie z klubem macierzystym (amator: brak ograniczeń). 2.1.9: zapis z umowy (negocjacje w obu trybach,
 *  aneks); umowy sprzed 2.1.9 bez zapisu — dotychczasowa wartość z haszu (hpKlubuStart, bez zmiany zachowania). */
export function klauzula(s: StanGry, z: Zawodnik): Klauzula {
  if (!maKontrakt(z) || !z.klubId) return "dozwolone";
  return zapisyZawodnika(z)?.halaPlaza ?? hpKlubuStart(s, z, z.klubId);
}
/** Czy klub prowadzi w sezonie drużynę futsalu (model: część klubów od III ligi w dół). */
export function sekcjaFutsalu(s: StanGry, klubId: string | null | undefined): boolean {
  const k = klubId ? s.kluby[klubId] : undefined; if (!k || k.poziom < 3) return false;
  return haszDna(`sekcjaFutsalu|${klubId}`) % 100 < 9;
}
export interface Uprawnienie { moze: boolean; potrzebnaZgoda: boolean; powod: string; tylkoDruzyna?: string; wlasnaSekcja?: boolean }

/** Prawo gry w drugiej dyscyplinie dziś (bez oceny konkretnej drużyny, chyba że podano). */
export function uprawnienie(s: StanGry, z: Zawodnik, dysc: Dyscyplina, druzyna?: string): Uprawnienie {
  // 2.1.19 (H37): dyscyplina główna (futsal / plaża) — zawodnik bez klubu 11-osobowego, uprawniony w klubie tej dyscypliny (VII/104 art. 2)
  if ((!z.klubId || !s.kluby[z.klubId]) && (osobaFP(s, z.id) as { glowna?: { dysc: Dyscyplina } }).glowna?.dysc === dysc) return { moze: true, potrzebnaZgoda: false, powod: `${NAZWA_DYSC[dysc]} — dyscyplina główna (klub macierzysty tej dyscypliny)` };
  if (!z.klubId || !s.kluby[z.klubId]) return { moze: false, potrzebnaZgoda: false, powod: "najpierw uprawnienie w klubie piłki 11-osobowej (klub macierzysty)" };
  const o = osobaFP(s, z.id); const dt = dataB(s); const sez = sezonDaty(dt); const d = dzienB(s);
  const juz = (o.kluby[sez] ?? []).filter((x) => x.startsWith(`${dysc}:`)).map((x) => x.slice(dysc.length + 1));
  if (druzyna && juz.length && !juz.includes(druzyna)) return { moze: false, potrzebnaZgoda: false, powod: "w tym sezonie masz już klub w tej dyscyplinie — drugi klub drugiej dyscypliny nie jest dozwolony", tylkoDruzyna: juz[0] };
  const wlasna = dysc === "futsal" && sekcjaFutsalu(s, z.klubId);
  if (wlasna && druzyna && !druzyna.includes(s.kluby[z.klubId].nazwa)) return { moze: false, potrzebnaZgoda: false, powod: "Twój klub ma sekcję futsalu — w futsal możesz grać tylko u siebie", wlasnaSekcja: true };
  if (!maKontrakt(z)) return { moze: true, potrzebnaZgoda: false, powod: "amator — zgoda klubu niepotrzebna", wlasnaSekcja: wlasna };
  const kl = klauzula(s, z);
  if (kl === "zakaz") return { moze: false, potrzebnaZgoda: true, powod: "umowa z klubem zakazuje gry w innej dyscyplinie" };
  if (wlasna) return { moze: true, potrzebnaZgoda: false, powod: "sekcja futsalu własnego klubu", wlasnaSekcja: true };
  const zg = o.zgody[dysc];
  if (zg?.status === "udzielona" && zg.klubId === z.klubId && zg.sezon === sez) return { moze: true, potrzebnaZgoda: true, powod: "zgoda klubu macierzystego w Extranecie" };
  if (zg?.status === "cofnieta" && zg.klubId === z.klubId && (zg.doDnia ?? 0) > d) return { moze: true, potrzebnaZgoda: true, powod: `zgoda cofnięta — prawo gry wygasa za ${(zg.doDnia ?? d) - d} dni` };
  if (kl === "dozwolone") return { moze: false, potrzebnaZgoda: true, powod: "umowa pozwala — wystarczy formalna zgoda w Extranecie (klub jej nie odmówi)" };
  return { moze: false, potrzebnaZgoda: true, powod: zg?.status === "wniosek" ? "wniosek o zgodę czeka na decyzję klubu" : zg?.status === "odmowa" ? "klub odmówił zgody w tym sezonie" : "potrzebna zgoda klubu macierzystego (Extranet)" };
}

/** Decyzja klubu (AI): klauzula, rola w drużynie, zdrowie, poziom ligi. Kariera menedżera: decyduje menedżer, AI tylko gdy milczy. */
export function decyzjaKlubuAI(s: StanGry, z: Zawodnik, dysc: Dyscyplina): { zgoda: boolean; powod: string } {
  const kl = klauzula(s, z); if (kl === "zakaz") return { zgoda: false, powod: "zapis w umowie" };
  if (kl === "dozwolone") return { zgoda: true, powod: "umowa na to pozwala" };
  const k = s.kluby[z.klubId!]; const r = losFP(s, "zgodaAI", z.id, dysc, sezonDaty(dataB(s)));
  let p = 0.55 + (k.poziom - 3) * 0.08;
  if ((z.podatnosc ?? 1) > 1.2) p -= 0.2;
  if (z.uraz) p -= 0.25;
  if ((z.umiej ?? 0) >= (k.zawodnicy.map((id) => s.zawodnicy[id]?.umiej ?? 0).sort((a, b) => b - a)[5] ?? 99)) p -= 0.2; // podstawowy zawodnik
  if (dysc === "plaza") p += 0.05; // lato — przerwa w lidze 11-osobowej
  const zgoda = r.szansa(Math.max(0.05, Math.min(0.95, p)));
  return { zgoda, powod: zgoda ? "" : r.wybierz(["Ryzyko kontuzji jest za duże — jesteś nam potrzebny w lidze", "Najpierw forma w klubie, potem dodatkowe granie", "Za dużo meczów w nogach — sztab mówi „nie”", "Nie w tej rundzie, wrócimy do tematu"]) };
}
const czyMenedzerDecyduje = (s: StanGry, z: Zawodnik) => !czyKarieraZawodnika(s) && z.klubId === s.mojKlub;

function ustaw(s: StanGry, z: Zawodnik, dysc: Dyscyplina, zg: Zgoda) {
  const o = osobaFP(s, z.id); o.zgody[dysc] = zg;
  const sym = zg.status === "udzielona" ? "zgoda_tak" : zg.status === "odmowa" ? "zgoda_nie" : zg.status === "cofnieta" ? "zgoda_cofnieta" : "zgoda_wniosek";
  logB(s, osobaB(s, z.id), 31, zg.status === "udzielona" ? "✅" : zg.status === "wniosek" ? "📨" : "⛔", tekstFP(s, sym, `zg|${z.id}|${dysc}|${zg.status}|${zg.d}`, { imie: pelne(z), dysc: NAZWA_DYSC[dysc], powod: zg.powod ?? "decyzja klubu" }), zg.status === "wniosek" ? 1 : 2);
}
/** Zawodnik prosi o zgodę (Extranet). */
export function poprosOZgode(s: StanGry, zid: string, dysc: Dyscyplina): string {
  const z = s.zawodnicy[zid]; if (!z?.klubId) return "Brak klubu macierzystego.";
  const u = uprawnienie(s, z, dysc); if (u.moze) return "Możesz już grać.";
  if (!u.potrzebnaZgoda) return u.powod;
  if (klauzula(s, z) === "zakaz") return "Umowa zakazuje — klub nie wyda zgody.";
  const zg = osobaFP(s, zid).zgody[dysc]; const sez = sezonDaty(dataB(s));
  if (zg && zg.sezon === sez && zg.klubId === z.klubId && (zg.status === "wniosek" || zg.status === "odmowa")) return zg.status === "wniosek" ? "Wniosek już czeka." : "Klub już odmówił w tym sezonie.";
  ustaw(s, z, dysc, { dysc, status: "wniosek", d: dzienB(s), klubId: z.klubId, sezon: sez });
  if (czyMenedzerDecyduje(s, z)) stanFP(s).wnioski.push({ zid, dysc, d: dzienB(s) });
  return "Wniosek złożony — decyzja klubu w Extranecie.";
}
/** P126 (sesja 3): 15-latek w rozgrywkach seniorskich — wyjątek z Regulaminu Futsal Ekstraklasy art. 9.14–9.15: pisemna zgoda rodziców
 *  (opiekunów) i pozytywna opinia przychodni sportowo-lekarskiej. MODEL GRY (README): rodzice zgadzają się z szansą ZGODA_JUNIORA.rodzice
 *  (nowy los „zgodaRodzicowFP”, raz na sezon — odmowa obowiązuje do końca sezonu); lekarz wydaje pozytywną opinię zdrowemu zawodnikowi
 *  (z urazem — opinia dopiero po wyleczeniu). Stan w OsobaFP.junior (pole opcjonalne). */
export const ZGODA_JUNIORA = { rodzice: 0.8 };
export function stanJuniora(s: StanGry, zid: string): { wiek: number; rodzice?: boolean; lekarz?: boolean; potrzebna: boolean } | undefined {
  const z = s.zawodnicy[zid]; if (!z) return undefined; const j = odczytFP(s)?.osoby[zid]?.junior; const sez = sezonDaty(dataB(s));
  const akt = (k: "rodzice" | "lekarz") => j?.[k] === true ? true : j?.sezon === sez ? j?.[k] : undefined; // zgoda trwa; odmowa — do końca sezonu
  const x = { rodzice: akt("rodzice"), lekarz: akt("lekarz") };
  return { wiek: z.wiek, rodzice: x.rodzice, lekarz: x.lekarz, potrzebna: z.wiek === 15 };
}
export function zgodaJuniora(s: StanGry, zid: string, co: "rodzice" | "lekarz"): string {
  const z = s.zawodnicy[zid]; if (!z) return "Brak zawodnika.";
  if (z.wiek >= 16) return "Masz 16 lat — zgody nie są potrzebne."; if (z.wiek < 15) return "Poniżej 15 lat — tylko rozgrywki młodzieżowe.";
  const o = osobaFP(s, zid); const sez = sezonDaty(dataB(s)); const j = (o.junior ??= { sezon: sez });
  if (j.sezon !== sez) { if (j.rodzice === false) delete j.rodzice; if (j.lekarz === false) delete j.lekarz; j.sezon = sez; }
  if (co === "rodzice") {
    if (j.rodzice === true) return "Rodzice już wyrazili pisemną zgodę."; if (j.rodzice === false) return "Rodzice odmówili w tym sezonie.";
    j.rodzice = losFP(s, "zgodaRodzicowFP", zid, sez).szansa(ZGODA_JUNIORA.rodzice);
    logB(s, osobaB(s, zid), 31, j.rodzice ? "✍️" : "⛔", j.rodzice ? `Rodzice ${pelne(z)} podpisują zgodę na grę w rozgrywkach seniorskich hali i plaży.` : `Rodzice ${pelne(z)} nie zgadzają się na grę w rozgrywkach seniorskich — wrócą do tematu w kolejnym sezonie.`, 1);
    return j.rodzice ? "Rodzice podpisali zgodę." : "Rodzice odmówili — spróbuj w kolejnym sezonie.";
  }
  if (j.lekarz === true) return "Opinia lekarza już jest.";
  if (z.uraz || (z.kontuzja ?? 0) > 0) return "Lekarz wyda opinię dopiero po wyleczeniu urazu.";
  j.lekarz = true; logB(s, osobaB(s, zid), 31, "🩺", `Lekarz medycyny sportowej wydaje ${pelne(z)} pozytywną opinię — może grać z seniorami.`, 1);
  return "Lekarz medycyny sportowej wydał pozytywną opinię.";
}
/** Menedżer (klub macierzysty) rozpatruje wniosek. */
export function rozpatrzWniosek(s: StanGry, zid: string, dysc: Dyscyplina, zgoda: boolean, powod?: string): string {
  const z = s.zawodnicy[zid]; const o = osobaFP(s, zid); const zg = o.zgody[dysc];
  const st = stanFP(s); st.wnioski = st.wnioski.filter((w) => !(w.zid === zid && w.dysc === dysc));
  if (!z || zg?.status !== "wniosek") return "Brak wniosku.";
  if (zgoda && klauzula(s, z) === "zakaz") return "Umowa zakazuje — najpierw aneks do umowy.";
  ustaw(s, z, dysc, { ...zg, status: zgoda ? "udzielona" : "odmowa", d: dzienB(s), powod: zgoda ? undefined : powod ?? "Decyzja trenera — pełne skupienie na lidze" });
  // 2.1.9: decyzja menedżera ma skutki wg tego, jak bardzo zawodnikowi zależy (prefHalaPlaza): morale i relacja z trenerem
  const pref = prefHalaPlaza(s, z);
  if (!zgoda) { z.morale = Math.max(0, z.morale - Math.round(3 + 5 * pref)); z.relacja = Math.max(0, (z.relacja ?? 60) - Math.round(1 + 4 * pref)); }
  else { z.morale = Math.min(100, z.morale + Math.round(1 + 3 * pref)); z.relacja = Math.min(100, (z.relacja ?? 60) + Math.round(1 + 2 * pref)); }
  return zgoda ? "Zgoda wydana w Extranecie." : "Odmowa zapisana.";
}
/** 2.1.9: zawodnik z zapisem „zakaz” prosi o aneks (zakaz → gra za zgodą klubu). Raz na sezon. Klub menedżera — decyzja
 *  menedżera (milczenie 7 dni → dyrektor sportowy, jak przy zgodach); inny klub — decyzja AI (szczebel, rola). */
export function poprosOAneks(s: StanGry, zid: string): string {
  const z = s.zawodnicy[zid]; if (!z?.klubId || !maKontrakt(z)) return "Aneks dotyczy zawodnika z umową.";
  if (klauzula(s, z) !== "zakaz") return "Umowa nie zakazuje gry w hali i na plaży.";
  const o = osobaFP(s, zid); const sez = sezonDaty(dataB(s));
  if (o.aneks === sez) return "W tym sezonie prośba o aneks była już złożona.";
  o.aneks = sez;
  if (czyMenedzerDecyduje(s, z)) {
    (stanFP(s).aneksy ??= []).push({ zid, d: dzienB(s) });
    logB(s, osobaB(s, z.id), 31, "📨", `${pelne(z)} prosi o aneks do umowy: gra w hali i na plaży za zgodą klubu zamiast zakazu.`, 2);
    return "Prośba o aneks czeka na decyzję trenera.";
  }
  return aneksHalaPlaza(s, zid, "zaZgoda", decyzjaAneksuAI(s, z));
}
/** Menedżer rozpatruje prośbę o aneks. */
export function rozpatrzAneks(s: StanGry, zid: string, zgoda: boolean): string {
  const st = stanFP(s); if (!(st.aneksy ?? []).some((a) => a.zid === zid)) return "Brak prośby o aneks.";
  st.aneksy = (st.aneksy ?? []).filter((a) => a.zid !== zid);
  return aneksHalaPlaza(s, zid, "zaZgoda", zgoda);
}
/** Klub cofa zgodę — zawodnik traci prawo gry po 7 dniach. */
export function cofnijZgode(s: StanGry, zid: string, dysc: Dyscyplina, powod = "Za dużo meczów, za mało świeżości w lidze"): string {
  const z = s.zawodnicy[zid]; const zg = osobaFP(s, zid).zgody[dysc]; if (!z || zg?.status !== "udzielona") return "Brak zgody do cofnięcia.";
  ustaw(s, z, dysc, { ...zg, status: "cofnieta", d: dzienB(s), doDnia: dzienB(s) + LACZENIE.dniPoCofnieciu, powod });
  return `Zgoda cofnięta — prawo gry wygasa za ${LACZENIE.dniPoCofnieciu} dni.`;
}
/** Dzień: rozpatrzenie wniosków przez AI klubu (2–4 dni; menedżer milczy 7 dni → decyzja dyrektora sportowego),
 *  wygaśnięcie zgód (nowy sezon 1 lipca, zmiana klubu macierzystego). */
export function zgodyDnia(s: StanGry, z: Zawodnik): void {
  const o = osobaFP(s, z.id); const d = dzienB(s); const sez = sezonDaty(dataB(s));
  { const st = stanFP(s); const a = (st.aneksy ?? []).find((x) => x.zid === z.id); // 2.1.9: menedżer milczy 7 dni albo zawodnik zmienił klub
    if (a && (d - a.d >= 7 || !czyMenedzerDecyduje(s, z))) { st.aneksy = (st.aneksy ?? []).filter((x) => x.zid !== z.id); if (z.klubId && klauzula(s, z) === "zakaz") aneksHalaPlaza(s, z.id, "zaZgoda", decyzjaAneksuAI(s, z)); } }
  for (const dysc of ["futsal", "plaza"] as Dyscyplina[]) {
    const zg = o.zgody[dysc]; if (!zg) continue;
    if ((zg.status === "udzielona" || zg.status === "cofnieta") && (zg.klubId !== z.klubId || zg.sezon !== sez)) {
      o.zgody[dysc] = { ...zg, status: "wygasla", d, powod: zg.klubId !== z.klubId ? "zmiana klubu macierzystego" : "nowy sezon — nowa zgoda w Extranecie" };
      logB(s, osobaB(s, z.id), 31, "⌛", `Zgoda na grę (${NAZWA_DYSC[dysc]}) wygasła: ${o.zgody[dysc]!.powod}.`, 1);
      if (!decydujeGracz(s, z.id) && o.udzial[dysc] && !o.udzial[dysc]!.do) poprosOZgode(s, z.id, dysc);
      continue;
    }
    if (zg.status === "wniosek") {
      const czeka = d - zg.d; const men = czyMenedzerDecyduje(s, z);
      if ((!men && czeka >= 2 + (haszDna(`zw|${z.id}|${zg.d}`) % 3)) || (men && czeka >= 7)) {
        const dec = decyzjaKlubuAI(s, z, dysc);
        stanFP(s).wnioski = stanFP(s).wnioski.filter((w) => !(w.zid === z.id && w.dysc === dysc));
        ustaw(s, z, dysc, { ...zg, status: dec.zgoda ? "udzielona" : "odmowa", d, powod: dec.zgoda ? undefined : dec.powod });
      }
    }
  }
}
