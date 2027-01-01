// Łatka 1.6.7 — ludzie świata: trwałe osoby wokół klubów i miast (prezes i działacze, spiker, kierownik ochrony i stewardzi,
// gniazdowy, ultrasi i stali kibice, dziennikarze, rzecznik policji i policjanci, fotoreporter). Każda osoba ma stałe id
// i DNA (twarz, postura, chód) przez kolejne sezony, wiek rośnie o 1 co sezon, a wygląd starzeje się przez WSPÓLNY generator
// starzenia (engine/generatorStarzenia — ten sam co u zawodników i sztabu; tu nie ma żadnej własnej logiki starzenia).
// Rotacja jak w życiu: emerytura, przeprowadzka, zmiana pracy, przeniesienie; część stanowisk obsadza ktoś „z ławki”
// (ultras zostaje gniazdowym, steward kierownikiem ochrony, działacz prezesem, policjant rzecznikiem).
//
// JEDEN SILNIK: moduł nie zna trybu gry. Kariera menedżera i kariera zawodnika wołają te same punkty: nowySezon (sezon.ts),
// dalejDzien (dzien.ts), wczytanie zapisu (ui/zapis.ts). Klub „w centrum” to s.mojKlub w obu trybach.
// Deterministycznie: losowanie wyłącznie z trwałych kluczy (hasz id + sezon), bez Math.random.
// Unikalność twarzy: nowe DNA omija zajęte w całym świecie (dna.zajeteDna), a strażnik zapewnijDna pilnuje ich co dzień.
import { klucz, odswiezIndeks, zbierz, zajmijWSwiecie } from "../osobyGenerowane/indeks";
import { wolneImieWSwiecie } from "../osobyGenerowane/unikalnosc";
import { haszDna, losDna, zajeteDna, type RolaOsoby } from "../dna";
import { zapamietajWiek } from "../generatorStarzenia";
import { osobaZKlucza, prezesZKlucza, imionaPrezesowRealnych } from "../generatorRozmow/osobowosc";
import type { StanGry } from "../types";
import type { FunkcjaSwiata, OsobaSwiata, StanLudziSwiata } from "./typy";
import { slotLudzi as slot, zakresKlubu, zakresMiasta } from "./odczyt";
export type { FunkcjaSwiata, OsobaSwiata, OdejscieSwiata, StanLudziSwiata } from "./typy";

interface OpisFunkcji { rola: RolaOsoby; ile: number; kobiety: number; wiek: [number, number]; emerytura: number; odejscie: number; zakres: "klub" | "miasto"; nastepca?: { z: FunkcjaSwiata; p: number }; nazwa: [string, string] }
/** Katalog funkcji: liczba osób na zakres, wiek startowy, granica (emerytura / koniec aktywności), roczna szansa odejścia. */
export const FUNKCJE_SWIATA: Record<FunkcjaSwiata, OpisFunkcji> = {
  prezes: { rola: "prezes", ile: 1, kobiety: 0.12, wiek: [45, 68], emerytura: 80, odejscie: 0.07, zakres: "klub", nastepca: { z: "dzialacz", p: 0.5 }, nazwa: ["prezes klubu", "prezeska klubu"] },
  dzialacz: { rola: "prezes", ile: 2, kobiety: 0.2, wiek: [38, 72], emerytura: 84, odejscie: 0.06, zakres: "klub", nazwa: ["działacz", "działaczka"] },
  spiker: { rola: "inna", ile: 1, kobiety: 0.15, wiek: [24, 58], emerytura: 74, odejscie: 0.06, zakres: "klub", nazwa: ["spiker stadionowy", "spikerka stadionowa"] },
  kierownikOchrony: { rola: "steward", ile: 1, kobiety: 0.08, wiek: [34, 55], emerytura: 66, odejscie: 0.07, zakres: "klub", nastepca: { z: "steward", p: 0.6 }, nazwa: ["kierownik ochrony", "kierowniczka ochrony"] },
  steward: { rola: "steward", ile: 4, kobiety: 0.1, wiek: [20, 48], emerytura: 62, odejscie: 0.16, zakres: "klub", nazwa: ["steward", "stewardka"] },
  gniazdowy: { rola: "kibic", ile: 1, kobiety: 0.003, wiek: [24, 40], emerytura: 54, odejscie: 0.07, zakres: "klub", nastepca: { z: "ultras", p: 0.8 }, nazwa: ["gniazdowy", "gniazdowa"] },
  ultras: { rola: "kibic", ile: 4, kobiety: 0.05, wiek: [17, 32], emerytura: 46, odejscie: 0.12, zakres: "klub", nazwa: ["ultras", "ultraska"] },
  kibic: { rola: "kibic", ile: 4, kobiety: 0.25, wiek: [12, 70], emerytura: 88, odejscie: 0.05, zakres: "klub", nazwa: ["stały kibic", "stała kibicka"] },
  dziennikarz: { rola: "dziennikarz", ile: 2, kobiety: 0.4, wiek: [25, 58], emerytura: 70, odejscie: 0.08, zakres: "klub", nazwa: ["dziennikarz lokalnej gazety", "dziennikarka lokalnej gazety"] },
  rzecznikPolicji: { rola: "policjant", ile: 1, kobiety: 0.35, wiek: [32, 48], emerytura: 56, odejscie: 0.1, zakres: "miasto", nastepca: { z: "policjant", p: 0.4 }, nazwa: ["rzecznik policji", "rzeczniczka policji"] },
  policjant: { rola: "policjant", ile: 4, kobiety: 0.15, wiek: [22, 42], emerytura: 55, odejscie: 0.12, zakres: "miasto", nazwa: ["policjant", "policjantka"] },
  fotoreporter: { rola: "dziennikarz", ile: 1, kobiety: 0.2, wiek: [22, 55], emerytura: 70, odejscie: 0.08, zakres: "miasto", nazwa: ["fotoreporter", "fotoreporterka"] },
};
const KOLEJNOSC = Object.keys(FUNKCJE_SWIATA) as FunkcjaSwiata[];
/** Funkcje, o których zmianie w klubie gracza (i jego mieście) gra pisze w skrzynce. */
const WAZNE = new Set<FunkcjaSwiata>(["prezes", "gniazdowy", "kierownikOchrony", "spiker", "rzecznikPolicji", "dziennikarz"]);

const los = (klucz: string) => losDna(haszDna(klucz));

/** Stan rejestru (tworzony leniwie; zły kształt ze starego/uszkodzonego zapisu → czysty stan). */
export function stanLudziSwiata(s: StanGry): StanLudziSwiata {
  const st = s as StanGry & { ludzieSwiata?: StanLudziSwiata };
  const l = st.ludzieSwiata;
  if (!l || l.wersja !== 1 || typeof l.osoby !== "object" || !l.osoby || typeof l.sloty !== "object" || !l.sloty) {
    st.ludzieSwiata = { wersja: 1, sezon: s.sezon, osoby: {}, sloty: {}, pok: {}, odeszli: [], zakresy: {} };
  } else {
    l.pok ??= {}; l.zakresy ??= {}; if (!Array.isArray(l.odeszli)) l.odeszli = [];
    if (typeof l.sezon !== "number") l.sezon = s.sezon;
  }
  return st.ludzieSwiata!;
}

// ——— tworzenie osób ———
type Tozsamosc = { klucz: string; imie: string; nazwisko: string; plec: "M" | "K"; wiek?: number; dna?: number; realny?: true };
let zajete: Set<number> | null = null; // DNA całego świata (liczone raz na obsadzanie)
// Imiona i nazwiska LUDZI ŚWIATA (rejestr) + przyjęci w tej partii + cały świat gry (indeks osobyGenerowane): decyzja 23.12 wieczór
// — imię i nazwisko jedyne GLOBALNIE (także względem zawodników, sztabów, sędziów), nadawane przy narodzinach osoby; istniejącej
// nikt nie przemianowuje. Dwie osobne gry (parytet 17) są zgodne do pierwszego rozejścia, potem świat (i kolizje) się różni. DNA — globalnie.
let imionaL: Set<string> | null = null, imionaLDla: unknown = null;
const imionaLudzi = (s: StanGry) => { const L = (s as { ludzieSwiata?: StanLudziSwiata }).ludzieSwiata; if (!imionaL || imionaLDla !== L) { imionaL = new Set(Object.values(L?.osoby ?? {}).map((o) => `${o.imie} ${o.nazwisko}`)); imionaLDla = L; } return imionaL; };
// imiona osób świata gry (zbierz — wszystkie grupy). W przełomie sezonu — zamrożone na jego początku (zamrozStalych), bo dalej
// gałęzie trybu w nowySezon rozchodzą losowania (umowy kolegów, trenerzy AI): następcy w obu trybach wtedy ci sami (parytet 17)
let stali: Set<string> | null = null, staliDla: unknown = null;
// przełom sezonu: zbiór zamrożony na początku nowySezon (stan jeszcze wspólny dla obu trybów — dalej gałęzie trybu w nowySezon
// rozchodzą losowania: umowy kolegów, trenerzy AI), żeby następcy w starych zakresach byli w obu trybach ci sami (parytet 17)
let zamrozeni: { s: unknown; set: Set<string> } | null = null;
/** Woła nowySezon na samym początku: imiona osób stałych świata do narodzin ludzi świata w tym przełomie. */
export function zamrozStalych(s: StanGry): void { stali = null; zamrozeni = null; zamrozeni = { s, set: new Set(imionaStalych(s)) }; }
const imionaStalych = (s: StanGry) => {
  if (zamrozeni && zamrozeni.s === s) return zamrozeni.set;
  if (stali && staliDla === s) return stali;
  const moj = new Set([s.mojKlub].filter(Boolean) as string[]); // klub „w centrum” (oba tryby: s.mojKlub)
  stali = new Set(); staliDla = s;
  void moj;
  for (const w of zbierz(s as unknown as Record<string, unknown>, Infinity)) stali.add(klucz(w.o)); // cały świat gry (w przełomie — zamrożony na jego początku)
  return stali;
};
// prezes klubu gracza (prezes:<mojKlub>) to ta sama osoba co w rozmowach starych zapisów — nie zmienia imienia, więc jego imię jest
// zarezerwowane z góry: inni ludzie świata go omijają, nawet gdy jego zakres jest obsadzany później w tym samym przełomie (S4, parytet 86)
const prezesGracza = (s: StanGry) => { if (!s.mojKlub) return ""; const p = prezesZKlucza(s, s.mojKlub); return `${p.imie} ${p.nazwisko}`; };
// sesja 7 (2.1.22): imiona prawdziwych prezesów (nowe gry) — zarezerwowane z góry, jak prezes klubu gracza
const zajetaL = (s: StanGry, imie?: string, nazwisko?: string) => !!imie && !!nazwisko && (imionaLudzi(s).has(`${imie} ${nazwisko}`) || imionaStalych(s).has(`${imie} ${nazwisko}`) || prezesGracza(s) === `${imie} ${nazwisko}` || (!!s.prezesiRealni && imionaPrezesowRealnych(s).has(`${imie} ${nazwisko}`)));
// tożsamości przejęte (prezes, dziennikarze, działacze i spiker z życia klubu) są w świecie same sobą — sprawdzane tylko z rejestrem
const zajetaRej = (s: StanGry, imie?: string, nazwisko?: string) => !!imie && !!nazwisko && imionaLudzi(s).has(`${imie} ${nazwisko}`);
// sesja 7 (audyt 10 sezonów): prezes klubu gracza zostaje przy imieniu z klucza tylko wtedy, gdy gracz mógł go już widzieć — życie
// tego klubu jest zapisane w stanie (stary zapis, dalszy ciąg kariery w tym samym klubie). Klub przejęty w trakcie kariery (zwolnienie,
// oferta) albo start kariery: prezes RODZI SIĘ w rejestrze teraz — przy zajętym imieniu wariant klucza jak u innych prezesów
// (rozmowy i życie klubu czytają prezesa z rejestru). Wcześniej zwolniony gracz przejmował klub, którego prezes był imiennikiem
// istniejącego stewarda („Michał Kaczmarek”), a przejście unikalności ludzi świata nie zmienia.
const klubWidziany = (s: StanGry) => (s as { zycieKlubu?: { klubId?: string } }).zycieKlubu?.klubId === s.mojKlub;
const prezesWidziany = (s: StanGry, kl: string) => kl === `prezes:${s.mojKlub}` && klubWidziany(s);
/** Sprawdzenie zajętości tożsamości przejętej: dziennikarze klubu gracza — tylko rejestr, gdy gracz mógł ich już widzieć (życie klubu
 *  w stanie); po przejęciu klubu / na starcie rodzą się teraz — pełne sprawdzenie świata (audyt 10 sezonów: dziennikarz nowego klubu
 *  „Bartosz Wieczorek” = trener AI od startu gry). Prezes klubu gracza — bez rezerwacji samego siebie. */
const sprawdzTz = (s: StanGry, kl: string) => kl === `prezes:${s.mojKlub}` ? zajetaBezPrezesa : kl.includes(`:${s.mojKlub}:`) && klubWidziany(s) ? zajetaRej : zajetaL;
const zajetaBezPrezesa = (s: StanGry, imie?: string, nazwisko?: string) => !!imie && !!nazwisko && (imionaLudzi(s).has(`${imie} ${nazwisko}`) || imionaStalych(s).has(`${imie} ${nazwisko}`) || (!!s.prezesiRealni && imionaPrezesowRealnych(s).has(`${imie} ${nazwisko}`)));
const zajmijL = (s: StanGry, imie?: string, nazwisko?: string) => { if (imie && nazwisko) { imionaLudzi(s).add(`${imie} ${nazwisko}`); zajmijWSwiecie(s, imie, nazwisko); } };

function nowaOsoba(s: StanGry, L: StanLudziSwiata, zakres: string, f: FunkcjaSwiata, nr: number, t?: Tozsamosc): OsobaSwiata {
  const op = FUNKCJE_SWIATA[f];
  const sl = slot(zakres, f, nr);
  const pok = L.pok[sl] ?? 0;
  let tz = t;
  // prezes i dziennikarze: tożsamość z własnego klucza (rozmowy czytają ją z tego rejestru) — przy zajętym imieniu wariant klucza,
  // jak u osób z generatora (latka167: bez tego bariera unikalności przemianowywała potem osobę już widzianą)
  if (tz && !tz.realny && /^(prezes|dziennikarz):/.test(tz.klucz) && !prezesWidziany(s, tz.klucz) && sprawdzTz(s, tz.klucz)(s, tz.imie, tz.nazwisko)) { // prezes klubu gracza — ten sam co w rozmowach starych zapisów (klucz prezes:<klub>)
    const kob = /^prezes:/.test(tz.klucz) ? 0.12 : 0.4;
    for (let u = 1; u <= 30; u++) { const kl = `${tz.klucz}~u${u}`; const x = osobaZKlucza(kl, kob); if (!zajetaL(s, x.imie, x.nazwisko)) { tz = { ...tz, klucz: kl, imie: x.imie, nazwisko: x.nazwisko, plec: x.plec, dna: x.dna }; break; } }
  }
  // warianty klucza wyczerpane (wąska pula rozmów przy tysiącach osób świata) — wolne imię z pul świata, ten sam klucz osoby
  if (tz && !tz.realny && /^(prezes|dziennikarz):/.test(tz.klucz) && !prezesWidziany(s, tz.klucz) && sprawdzTz(s, tz.klucz)(s, tz.imie, tz.nazwisko)) {
    const w = wolneImieWSwiecie(s, tz.klucz, tz, false, new Set([...imionaLudzi(s), ...imionaStalych(s)])); if (w) tz = { ...tz, ...w, klucz: `${tz.klucz}~w` }; // inny klucz = inna osoba (id), nie ta sama z innym imieniem
  }
  if (tz) zajmijL(s, tz.imie, tz.nazwisko);
  if (!tz) {
    let klucz = `swiat:${f}:${zakres}:${nr}${pok ? `#${pok}` : ""}`;
    let o = osobaZKlucza(klucz, op.kobiety);
    // 2.1.18: imię i nazwisko jedyne w świecie gry (osobyGenerowane/indeks) — klucz z wariantem zapisany w osobie (ta sama tożsamość)
    for (let u = 1; u <= 30 && zajetaL(s, o.imie, o.nazwisko); u++) { const kl = `${klucz}~u${u}`; const x = osobaZKlucza(kl, op.kobiety); if (u === 30 || !zajetaL(s, x.imie, x.nazwisko)) { klucz = kl; o = x; break; } }
    if (zajetaL(s, o.imie, o.nazwisko)) { const w = wolneImieWSwiecie(s, klucz, o, false, new Set([...imionaLudzi(s), ...imionaStalych(s)])); if (w) { o = { ...o, ...w }; klucz = `${klucz}~w`; } } // pule losowania wyczerpane
    zajmijL(s, o.imie, o.nazwisko);
    tz = { klucz, imie: o.imie, nazwisko: o.nazwisko, plec: o.plec, dna: o.dna };
  }
  const r = los(`${tz.klucz}|wiek`);
  const wiek = tz.wiek ?? op.wiek[0] + Math.floor(r() * (op.wiek[1] - op.wiek[0] + 1));
  // DNA: z klucza tożsamości (ta sama osoba co w rozmowach / życiu klubu), przy kolizji z KIMKOLWIEK w świecie — przesunięcie
  zajete ??= zajeteDna(s);
  let dna = (tz.dna ?? haszDna(tz.klucz)) >>> 0, i = 0;
  const wRejestrze = (d: number) => Object.values(L.osoby).some((x) => x.dna === d);
  const wlasna = tz.dna != null; // tożsamość przejęta z innej struktury (ta sama osoba, to samo DNA) — zajęte przez nią samą
  while ((!wlasna && zajete.has(dna)) || wRejestrze(dna)) dna = haszDna(`${tz.klucz}#u${++i}`);
  zajete.add(dna);
  // id z klucza, zakresu ORAZ imienia i nazwiska (2.1.20, zgłoszenia S4/S5 do parytetu 17(3)): imię przejętej osoby z życia klubu albo
  // z puli wolnych imion zależy od chwili obsadzenia (świat gry idzie swoją drogą) — inne imię = inna osoba (inne id), a nie ta sama
  // osoba pod innym imieniem; w tym samym świecie (oba tryby krok w krok) — to samo imię i to samo id
  let id = `ls:${haszDna(`${tz.klucz}|${zakres}|${tz.imie} ${tz.nazwisko}`).toString(36)}`;
  while (L.osoby[id]) id += "x";
  return { id, klucz: tz.klucz, funkcja: f, zakres, nr, imie: tz.imie, nazwisko: tz.nazwisko, plec: tz.plec, wiek, dna, od: s.sezon, zSezonu: s.sezon, ...(tz.realny ? { realny: true as const } : {}) };
}

/** Tożsamości przejmowane z istniejących struktur gry (ta sama osoba na każdym ekranie, ciągłość starych zapisów). */
function przejete(s: StanGry, klubId: string): Partial<Record<FunkcjaSwiata, Tozsamosc[]>> & { zycie?: Tozsamosc[] } {
  const out: Partial<Record<FunkcjaSwiata, Tozsamosc[]>> & { zycie?: Tozsamosc[] } = {};
  // prezes — ten sam co w rozmowach (generatorRozmow: rozmowcaPrezes) i w życiu klubu
  const p = prezesZKlucza(s, klubId); // sesja 7 (2.1.22): w nowych grach prawdziwy prezes (imię i nazwisko; DNA z klucza)
  out.prezes = [{ klucz: `prezes:${klubId}`, imie: p.imie, nazwisko: p.nazwisko, plec: p.plec, wiek: Math.max(p.wiek, 42), dna: p.dna, ...(p.realny ? { realny: true as const } : {}) }];
  // dziennikarze — stała pula konferencji prasowych klubu (generatorRozmow/konferencja: dziennikarzeKlubu)
  const poz = s.kluby[klubId]?.poziom ?? 6;
  out.dziennikarz = [0, 1].map((i) => { const k = `dziennikarz:${klubId}:${poz}:${i}`; const o = osobaZKlucza(k, 0.4); return { klucz: k, imie: o.imie, nazwisko: o.nazwisko, plec: o.plec, wiek: o.wiek, dna: o.dna }; });
  // działacze i spiker — z życia klubu (generatorZyciaKlubu: osobyKlubu), jeśli moduł jest dostępny
  try {
    const os = hakOsobyKlubu?.(s, klubId) ?? [];
    out.dzialacz = os.filter((o) => o.rola === "dzialacz").map((o) => ({ klucz: o.id, imie: o.imie, nazwisko: o.nazwisko, plec: o.plec, wiek: o.wiek, dna: o.dna }));
    out.spiker = os.filter((o) => o.rola === "spiker").map((o) => ({ klucz: o.id, imie: o.imie, nazwisko: o.nazwisko, plec: o.plec, wiek: o.wiek, dna: o.dna }));
    out.zycie = os.filter((o) => o.rola !== "prezes").map((o) => ({ klucz: o.id, imie: o.imie, nazwisko: o.nazwisko, plec: o.plec, wiek: o.wiek, dna: o.dna }));
  } catch { /* życie klubu niedostępne — osoby z generatora */ }
  return out;
}
type OsobaZycia = { id: string; rola: string; imie: string; nazwisko: string; plec: "M" | "K"; wiek: number; dna: number };
let hakOsobyKlubu: ((s: StanGry, klubId: string) => OsobaZycia[]) | null = null;
/** Hak: życie klubu (generatorZyciaKlubu) podaje swoje osoby do przejęcia (bez cyklu importów). */
export function ustawHakOsobKlubu(f: (s: StanGry, klubId: string) => OsobaZycia[]) { hakOsobyKlubu = f; }

function obsadzZakres(s: StanGry, L: StanLudziSwiata, zakres: string, klubId?: string): number {
  if (L.zakresy[zakres] != null) return 0;
  const typ = zakres.startsWith("k:") ? "klub" : "miasto";
  const prz: ReturnType<typeof przejete> = klubId ? przejete(s, klubId) : {};
  // działacze i spiker z życia klubu (generatorZyciaKlubu — tam ich imiona są stałe) zajmują swoje imiona w indeksie świata przed
  // losowaniem reszty zakresu: wylosowani je omijają (latka167 — bez przemianowania osoby już widzianej)
  // Imię już noszone w świecie (starsza osoba, którą gracz mógł widzieć, zostaje przy swoim) — wtedy nowa osoba z generatora.
  const zajeteJuz = new Set<string>();
  for (const x of [...(prz.dzialacz ?? []), ...(prz.spiker ?? [])]) { if ((klubId === s.mojKlub && klubWidziany(s) ? zajetaRej : zajetaL)(s, x.imie, x.nazwisko)) zajeteJuz.add(x.klucz); else zajmijL(s, x.imie, x.nazwisko); }
  // sesja 7 (audyt 10 sezonów): klub gracza, którego życie nie jest jeszcze zapisane w stanie (przejęcie klubu, start kariery) — osoby
  // życia klubu (zarząd, wolontariusze, media…) urodziły się w generatorze życia przed tą partią; wylosowani ludzie świata je omijają.
  // Wcześniej indeks świata ich nie znał (s.zycieKlubu — jeszcze poprzedni klub), więc ultras dostawał imię sekretarza nowego klubu.
  if (klubId && klubId === s.mojKlub && (s as { zycieKlubu?: { klubId?: string } }).zycieKlubu?.klubId !== klubId) for (const x of prz.zycie ?? []) if (!zajetaL(s, x.imie, x.nazwisko)) zajmijL(s, x.imie, x.nazwisko); // klub gracza: życie klubu jest w stanie (osoba sama sobą) — tylko rejestr; inne kluby — globalnie
  let n = 0;
  for (const f of KOLEJNOSC) {
    const op = FUNKCJE_SWIATA[f]; if (op.zakres !== typ) continue;
    for (let nr = 0; nr < op.ile; nr++) {
      const sl = slot(zakres, f, nr); if (L.sloty[sl] && L.osoby[L.sloty[sl]]) continue;
      let t = prz[f]?.[nr];
      // osoba przejęta z innej struktury mogła już trafić do rejestru jako inna funkcja (np. działacz = spiker) — wtedy nowa z generatora
      if (t && Object.values(L.osoby).some((x) => x.dna === t!.dna || x.klucz === t!.klucz)) t = undefined;
      if (t && zajeteJuz.has(t.klucz)) t = undefined;
      // osoba z życia klubu starzeje się tam bez emerytury — po odejściu z funkcji (emerytura) nie wraca przy ponownym obsadzaniu (latka167: spiker 80)
      if (t && t.wiek != null && t.wiek >= op.emerytura) t = undefined;
      const o2 = nowaOsoba(s, L, zakres, f, nr, t);
      // staż: przejęta osoba pełni funkcję od lat; nowa z generatora — od kilku sezonów wstecz (świat istniał przed grą)
      o2.od = s.sezon - Math.floor(los(`${o2.klucz}|od`)() * Math.max(1, Math.min(15, o2.wiek - 16)));
      L.osoby[o2.id] = o2; L.sloty[sl] = o2.id; n++;
    }
  }
  L.zakresy[zakres] = s.sezon;
  return n;
}

/** Kluby „w centrum” świata: liga klubu gracza (w obu trybach s.mojKlub) — ich ludzi widać w meczach, rozmowach i 3D. */
function klubyWCentrum(s: StanGry): string[] {
  const moj = s.mojKlub; if (!moj || !s.kluby?.[moj]) return [];
  const liga = (s.ligi ?? []).find((l) => l.kluby?.includes(moj));
  const ids = liga ? [...liga.kluby] : [moj];
  if (!ids.includes(moj)) ids.unshift(moj);
  return ids.filter((id) => s.kluby[id]);
}

const _gotowe = new WeakMap<object, string>();
/**
 * Strażnik rejestru: obsadza ludzi klubów ligi klubu gracza i ich miast (nowa gra, stary zapis, awans/spadek, zmiana klubu)
 * i zgłasza wiek osób do rejestru wieku generatora starzenia (sceny 3D i portrety bez stanu gry). Zwykły dzień — jedno porównanie.
 */
export function zapewnijLudziSwiata(s: StanGry): number {
  if (!s?.kluby || !s.mojKlub) return 0;
  const L = stanLudziSwiata(s);
  const znacznik = `${s.mojKlub}|${s.kluby[s.mojKlub]?.poziom}|${s.sezon}|${Object.keys(L.osoby).length}`;
  if (_gotowe.get(s) === znacznik) return 0;
  let n = 0;
  zajete = null; imionaL = null; stali = null; odswiezIndeks(s);
  try {
    for (const id of klubyWCentrum(s)) {
      n += obsadzZakres(s, L, zakresKlubu(id), id);
      n += obsadzZakres(s, L, zakresMiasta(s.kluby[id].miasto));
    }
  } finally { zajete = null; }
  for (const o of Object.values(L.osoby)) zapamietajWiek(o.dna, o.wiek);
  _gotowe.set(s, `${s.mojKlub}|${s.kluby[s.mojKlub]?.poziom}|${s.sezon}|${Object.keys(L.osoby).length}`);
  return n;
}

/** Klub spoza ligi (puchar, sparing): obsadza jego ludzi na żądanie (raz, potem trwali jak wszyscy). */
export function zapewnijLudziKlubu(s: StanGry, klubId: string): void {
  const k = s.kluby?.[klubId]; if (!k) return;
  const L = stanLudziSwiata(s);
  if (L.zakresy[zakresKlubu(klubId)] != null && L.zakresy[zakresMiasta(k.miasto)] != null) return;
  zajete = null; imionaL = null; stali = null; odswiezIndeks(s);
  try { obsadzZakres(s, L, zakresKlubu(klubId), klubId); obsadzZakres(s, L, zakresMiasta(k.miasto)); } finally { zajete = null; }
  for (const o of Object.values(L.osoby)) if (o.zakres === zakresKlubu(klubId) || o.zakres === zakresMiasta(k.miasto)) zapamietajWiek(o.dna, o.wiek);
}

// ——— przełom sezonu ———
function powodOdejscia(f: FunkcjaSwiata, emerytura: boolean, K: boolean, r: () => number): string {
  const a = (m: string, k: string) => (K ? k : m);
  if (emerytura) {
    if (f === "kibic") return a("coraz rzadziej bywa na stadionie", "coraz rzadziej bywa na stadionie");
    if (f === "ultras" || f === "gniazdowy") return a("odsunął się od młyna", "odsunęła się od młyna");
    return a("przeszedł na emeryturę", "przeszła na emeryturę");
  }
  const P: Partial<Record<FunkcjaSwiata, [string, string][]>> = {
    prezes: [["ustąpił ze stanowiska", "ustąpiła ze stanowiska"], ["nie kandydował ponownie", "nie kandydowała ponownie"]],
    dzialacz: [["wycofał się z działalności", "wycofała się z działalności"]],
    spiker: [["przeszedł do innego klubu", "przeszła do innego klubu"], ["zrezygnował z mikrofonu", "zrezygnowała z mikrofonu"]],
    kierownikOchrony: [["zmienił firmę ochroniarską", "zmieniła firmę ochroniarską"]],
    steward: [["zmienił pracę", "zmieniła pracę"], ["wyjechał do pracy za granicę", "wyjechała do pracy za granicę"]],
    gniazdowy: [["oddał megafon", "oddała megafon"]],
    ultras: [["odsunął się od grupy", "odsunęła się od grupy"], ["wyprowadził się z miasta", "wyprowadziła się z miasta"]],
    kibic: [["wyprowadził się z miasta", "wyprowadziła się z miasta"], ["zmienił karnet na transmisje w telewizji", "zmieniła karnet na transmisje w telewizji"]],
    dziennikarz: [["przeszedł do innej redakcji", "przeszła do innej redakcji"]],
    rzecznikPolicji: [["awansował w komendzie wojewódzkiej", "awansowała w komendzie wojewódzkiej"]],
    policjant: [["przeniesiony do innej jednostki", "przeniesiona do innej jednostki"]],
    fotoreporter: [["przeszedł do agencji w stolicy", "przeszła do agencji w stolicy"]],
  };
  const l = P[f] ?? [["odszedł", "odeszła"]];
  const w = l[Math.floor(r() * l.length)];
  return K ? w[1] : w[0];
}

/**
 * Nowy sezon (wołane po s.sezon++ w nowySezon — oba tryby): każda osoba +1 rok, potem rotacja (emerytura, odejścia,
 * następcy z ławki), na końcu obsadzenie klubów nowej ligi klubu gracza. Zwraca liczbę zmian (odejść).
 */
export function ludzieNowySezon(s: StanGry): number {
  try { return ludzieNowySezonRdzen(s); } finally { zamrozeni = null; } // zamrożenie (zamrozStalych) tylko na ten przełom
}
function ludzieNowySezonRdzen(s: StanGry): number {
  const L = stanLudziSwiata(s);
  if (L.sezon >= s.sezon) { zapewnijLudziSwiata(s); return 0; } // już policzony (np. ponowne wołanie) — bez podwójnego +1
  const lat = Math.max(1, Math.min(5, s.sezon - L.sezon));
  for (const o of Object.values(L.osoby)) o.wiek += lat;
  L.sezon = s.sezon;
  let odejsc = 0;
  const moje = new Set([zakresKlubu(s.mojKlub), zakresMiasta(s.kluby[s.mojKlub]?.miasto ?? "")]);
  const wiad: string[] = [];
  zajete = null; imionaL = null; stali = null; odswiezIndeks(s);
  try {
    for (const sl of Object.keys(L.sloty).sort()) {
      const id = L.sloty[sl]; const o = L.osoby[id];
      if (!o) { delete L.sloty[sl]; continue; }
      const op = FUNKCJE_SWIATA[o.funkcja]; if (!op) continue;
      if (o.zSezonu === s.sezon) continue; // następca przyjęty w tym przełomie — nie odchodzi od razu
      const r = los(`${o.id}|${s.sezon}|rot`);
      const emer = o.wiek >= op.emerytura;
      const p = emer ? 1 : op.odejscie + (o.wiek >= op.emerytura - 3 ? 0.25 : 0);
      if (r() >= p) continue;
      // odejście
      L.odeszli.push({ id: o.id, imie: o.imie, nazwisko: o.nazwisko, funkcja: o.funkcja, zakres: o.zakres, wiek: o.wiek, sezon: s.sezon, powod: powodOdejscia(o.funkcja, emer, o.plec === "K", r) });
      delete L.osoby[id]; delete L.sloty[sl]; odejsc++;
      const zakres = o.zakres, nr = o.nr;
      // następca z ławki (ta sama osoba awansuje: id i DNA bez zmian), jej dawne miejsce obsadza nowa osoba
      let nast: OsobaSwiata | null = null;
      if (op.nastepca && r() < op.nastepca.p) {
        const kandydaci = Object.values(L.osoby).filter((x) => x.zakres === zakres && x.funkcja === op.nastepca!.z && x.wiek < op.emerytura - 2).sort((a, b) => a.od - b.od || a.id.localeCompare(b.id));
        nast = kandydaci[0] ?? null;
      }
      if (nast) {
        const stary = slot(nast.zakres, nast.funkcja, nast.nr);
        delete L.sloty[stary];
        L.pok[stary] = (L.pok[stary] ?? 0) + 1;
        const nowy = nowaOsoba(s, L, nast.zakres, nast.funkcja, nast.nr); L.osoby[nowy.id] = nowy; L.sloty[stary] = nowy.id;
        nast.funkcja = o.funkcja; nast.nr = nr; nast.od = s.sezon; L.sloty[sl] = nast.id;
      } else {
        L.pok[sl] = (L.pok[sl] ?? 0) + 1;
        const nowa = nowaOsoba(s, L, zakres, o.funkcja, nr); L.osoby[nowa.id] = nowa; L.sloty[sl] = nowa.id;
        nast = nowa;
      }
      if (moje.has(zakres) && WAZNE.has(o.funkcja)) {
        const K = o.plec === "K", Kn = nast.plec === "K";
        const naz = FUNKCJE_SWIATA[o.funkcja].nazwa;
        wiad.push(`👥 ${naz[K ? 1 : 0][0].toUpperCase()}${naz[K ? 1 : 0].slice(1)} ${o.imie} ${o.nazwisko} (${o.wiek} l.) ${L.odeszli[L.odeszli.length - 1].powod}. Funkcję ${Kn ? "przejęła" : "przejął"} ${nast.imie} ${nast.nazwisko} (${nast.wiek} l.).`);
      }
    }
  } finally { zajete = null; }
  if (L.odeszli.length > 80) L.odeszli = L.odeszli.slice(-80);
  for (const t of wiad.slice(0, 4)) s.wiadomosci?.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t });
  zapewnijLudziSwiata(s);
  return odejsc;
}

export { osobaSwiata, wszyscyLudzieSwiata, slotLudzi, zakresKlubu, zakresMiasta } from "./odczyt";
/** Rola osoby dla generatorów wyglądu (twarz, ciało, starzenie). */
export const rolaOsobySwiata = (o: Pick<OsobaSwiata, "funkcja">): RolaOsoby => FUNKCJE_SWIATA[o.funkcja]?.rola ?? "inna";
/** Nazwa funkcji (z płcią). */
export const nazwaFunkcji = (o: Pick<OsobaSwiata, "funkcja" | "plec">): string => FUNKCJE_SWIATA[o.funkcja]?.nazwa[o.plec === "K" ? 1 : 0] ?? "";
