// Rejestr systemów rozmów (łatka 2.0.1) — JEDNA warstwa, przez którą przechodzi KAŻDY tekst rozmowy w grze, w obu trybach
// (kariera menedżera i kariera zawodnika): rozmowy 1:1, szatnia, konferencje, odprawy, przerwa, zarząd, negocjacje,
// sztab, media i kibice. Systemy zachowują własną logikę i skutki (morale, zarząd, kibice…) — tu ujednolicone jest tylko
// to, że gotowy tekst:
//   1) jest sprawdzany przez strażnika unikalności zapisu (unikat.ts — hasze pełnych tekstów w StanRozmow.uh),
//   2) przy kolizji dostaje deterministyczny wariant: najpierw kolejna próba generatora systemu (gdy system ją ma),
//      potem rama kontekstowa z gramatyki (miejsce, pora, pogoda, moment sezonu, tabela, rywal, miasto) — z tego samego
//      ziarna, więc ten sam zapis daje te same teksty,
//   3) jest liczony per system (licznikSystemow) — tester parytetu sprawdza, że oba tryby wołają te same systemy.
// API dla innych łatek (np. 2.0.2 — negocjacje kontraktów i transferów): `tekstRozmowy(s, "negocjacje", ziarno, gen)`.
import type { StanGry } from "../types";
import { Generator, PamiecFraz, popraw, type Gramatyka, type WartoscSlotu } from "./gramatyka";
import { losZ } from "./los";
import { MIEJSCA } from "./wspolne";
import { zbudujKontekst, slotyKontekstu } from "./kontekst";
import { unikalnie, tekstZnany, zapamietajTekst } from "./unikat";
import { przyNowejGrze } from "../resetModulow";

export type SystemRozmowy =
  | "szatnia" | "rozmowa1na1" | "rozmowaProsta" | "konferencja" | "odprawa" | "przemowaPrzed" | "przerwa"
  | "zarzad" | "negocjacje" | "sponsor" | "sztab" | "media" | "kibice" | "agent"
  // 2.0.2: kontrakty i transfery (generatorRozmow/kontrakty.ts)
  | "testy" | "prezentacja" | "gieldaPlotek" | "izbaPzpn"
  // 2.0.3: mecz z oczu zawodnika (generatorRozmow/meczZawodnika.ts)
  | "meczZawodnika"
  // 2.0.4: kadra, media i sponsorzy (generatorRozmow/rozglos.ts)
  | "kadra"
  // 2.0.5: koniec kariery (engine/koniecKariery/rozmowy.ts)
  | "koniecKariery"
  // 2.0.6: smaczki — szkoła, dieta, fizjo, rodzina, agent, plebiscyty, praca, dojazdy, lokalne media, festyny (engine/smaczki/rozmowy.ts)
  | "smaczki"
  // 2.0.6 część B: smaczki zawodnika 16–30 (engine/smaczkiB/rozmowy.ts) oraz futsal i piłka plażowa (engine/futsalPlaza/rozmowy.ts)
  | "zyciePilkarza" | "halaPlaza";

export interface OpisSystemu { nazwa: string; menedzer: string; zawodnik: string; modul: string }

/** Wszystkie systemy rozmów gry — opis dla dokumentacji (docs/PARYTET_TRYBOW.md) i testera parytetu. */
export const SYSTEMY_ROZMOW: Record<SystemRozmowy, OpisSystemu> = {
  szatnia: { nazwa: "Szatnia: prośby do trenera, gesty, głosowanie na kapitana", menedzer: "profil zawodnika → prośba zawodnika; kapitanowie → głosowanie", zawodnik: "zakładka Szatnia → rozmowa z trenerem, gesty, głosowanie", modul: "generatorRozmow/szatnia + szatnia/*" },
  rozmowa1na1: { nazwa: "Rozmowy 1:1 (zawodnik, sztab, prezes, agent, lekarz)", menedzer: "Rozmowy (gabinet trenera)", zawodnik: "przez szatnię (rozmowa z trenerem) — ta sama pamięć rozmów i strażnik", modul: "generatorRozmow/silnik" },
  rozmowaProsta: { nazwa: "Szybka rozmowa z zawodnikiem (pochwała, krytyka, obietnica)", menedzer: "profil zawodnika", zawodnik: "reakcje kolegów w szatni (te same reakcje)", modul: "engine/rozmowy" },
  konferencja: { nazwa: "Konferencje prasowe przed i po meczu", menedzer: "ekran meczu → konferencja", zawodnik: "dziennik dnia meczowego: słowa trenera AI z konferencji", modul: "engine/konferencje + generatorRozmow/konferencja" },
  odprawa: { nazwa: "Odprawa asystenta (taktyka przed meczem)", menedzer: "taktyka → odprawa asystenta", zawodnik: "dzień meczowy: odprawa trenera AI", modul: "generatorTaktyki/odprawa" },
  przemowaPrzed: { nazwa: "Szatnia przed meczem: rozmowy przy przebieraniu i mowa trenera", menedzer: "mecz na żywo → przed meczem", zawodnik: "dzień meczowy: mowa trenera AI", modul: "engine/przedmecz" },
  przerwa: { nazwa: "Mowa w przerwie meczu", menedzer: "mecz na żywo → przerwa", zawodnik: "mecz na żywo zawodnika → przerwa (trener AI)", modul: "engine/meczNaZywo" },
  zarzad: { nazwa: "Zarząd i prezes: kwartalne spotkania, budżet", menedzer: "skrzynka / biuro", zawodnik: "wiadomości klubu w dzienniku (ta sama funkcja)", modul: "engine/budzetZarzadu" },
  negocjacje: { nazwa: "Negocjacje kontraktów i transferów", menedzer: "Transfery → Negocjacje (klub AI, zawodnik)", zawodnik: "zakładka Kontrakt → oferty, kontrpropozycje, zgoda klubów, podpis", modul: "generatorRozmow/kontrakty (rozmowaKontraktowa) + transfery.ts + kontrakty/oferty.ts" },
  sponsor: { nazwa: "Negocjacje ze sponsorami i sponsor sprzętowy zawodnika", menedzer: "finanse → sponsorzy; profil zawodnika → sponsor sprzętowy (agent decyduje)", zawodnik: "zakładka Sponsor → oferty marek, podpis, sesje, upomnienia", modul: "generatorSponsorow/negocjacje + generatorRozmow/rozglos + rozglos/sponsor" },
  sztab: { nazwa: "Rozmowy ze sztabem", menedzer: "Rozmowy (sztab) — silnik rozmów", zawodnik: "po meczu: rozmowa z fizjoterapeutą / sztabem (rozmowaZFizjo)", modul: "generatorRozmow/silnik + generatorRozmow/meczZawodnika" },
  media: { nazwa: "Media i wywiady", menedzer: "konferencje (wspólny generator); profil zawodnika → wywiady i wpisy (odpowiada AI zawodnika)", zawodnik: "po meczu: wywiad dla mediów; zakładka Media → wywiad z wyborem tonu, własne wpisy", modul: "generatorRozmow/konferencja + generatorRozmow/meczZawodnika + generatorRozmow/rozglos" },
  kibice: { nazwa: "Kibice", menedzer: "społeczność / prasa; profil zawodnika → Kibicownik, fan-klub, przyśpiewki", zawodnik: "zakładka Media → Kibicownik, fan-klub, przyśpiewki", modul: "generatorSpolecznosci + generatorRozmow/rozglos" },
  agent: { nazwa: "Agent zawodnika", menedzer: "Transfery → Negocjacje (agent drugiej strony mówi za zawodnika)", zawodnik: "zakładka Kontrakt → agent (umowa, rozstanie, żądania w negocjacjach)", modul: "generatorRozmow/kontrakty + kontrakty/agent.ts" },
  testy: { nazwa: "Testy zawodników", menedzer: "Transfery → testy (przyjazd, koniec testów, zgoda klubu)", zawodnik: "zakładka Kontrakt → zaproszenie na testy, werdykt trenera", modul: "generatorRozmow/kontrakty + testy.ts + kontrakty/oferty.ts" },
  prezentacja: { nazwa: "Prezentacja nowego zawodnika", menedzer: "pulpit → prezentacja nowego zawodnika", zawodnik: "zakładka Kontrakt → prezentacja po transferze", modul: "generatorRozmow/kontrakty + prezentacja.ts" },
  gieldaPlotek: { nazwa: "Giełda plotek transferowych", menedzer: "Transfery → giełda plotek", zawodnik: "zakładka Kontrakt → giełda plotek", modul: "generatorRozmow/kontrakty + generatorRynku/plotki.ts" },
  izbaPzpn: { nazwa: "Spory w Izbie PZPN", menedzer: "skrzynka: wnioski zawodników, nakaz zapłaty, zakaz transferów", zawodnik: "zakładka Kontrakt → spory (wniosek, decyzja)", modul: "generatorRozmow/kontrakty + kontrakty/spory.ts + wydzialGier.ts" },
  kadra: { nazwa: "Kadra: powołania, lista rezerwowa, decyzja klubu", menedzer: "profil zawodnika → Kadra (te same wiadomości)", zawodnik: "zakładka Kadra i raport dnia", modul: "generatorRozmow/rozglos + rozglos/kadra + generatorReprezentacji" },
  meczZawodnika: { nazwa: "Mecz z oczu zawodnika: podpowiedzi z ławki, okrzyki kolegów, wywiad przy linii", menedzer: "mecz 3D → „Śledź zawodnika”: podpowiedzi do śledzonego zawodnika", zawodnik: "mecz na żywo zawodnika: ławka, koledzy, wywiad pomeczowy", modul: "generatorRozmow/meczZawodnika + silnikSymulacja/decyzje + meczNaZywo" },
  koniecKariery: { nazwa: "Koniec kariery: rozmowa z zarządem, pożegnanie z kibicami, ceremonia, życie po karierze", menedzer: "wiadomości po sezonie (emerytury w kadrze, mecz pożegnalny, sztab)", zawodnik: "decyzja o końcu kariery, ceremonia, ścieżki po karierze", modul: "engine/koniecKariery/rozmowy" },
  smaczki: { nazwa: "Smaczki: szkoła, dieta i sen, fizjo, rodzina i agent, plebiscyty, rekordy, Galeria Sław, kontrole, życie prywatne, praca, dojazdy, pieniądze, lokalne media, festyny", menedzer: "profil zawodnika → Życie (dziennik i decyzje zawodników kadry); Więcej → Galeria Sław klubu", zawodnik: "zakładka Życie i raport dnia (decyzje gracza)", modul: "engine/smaczki/rozmowy" },
  zyciePilkarza: { nazwa: "Życie piłkarza: obozy, trener personalny, kursy, święta, podatki, kadra ZPN, dyscyplina, testy, wyjazdy, oferty, boisko, sponsorzy lokalni, rytuały, szatnia, po 35", menedzer: "profil zawodnika → Życie → „Wokół piłki” (te same wpisy; decyduje AI zawodnika)", zawodnik: "zakładka „Życie” → „Wokół piłki” i raport dnia", modul: "engine/smaczkiB/rozmowy" },
  halaPlaza: { nazwa: "Futsal i piłka plażowa: zgoda klubu, mecze, turnieje, powołania do kadr", menedzer: "profil zawodnika → „Hala i plaża” (zgoda klubu na łączenie gry)", zawodnik: "zakładka „Hala i plaża” i raport dnia", modul: "engine/futsalPlaza/rozmowy" },
};

const uzycia: Record<string, number> = {};
przyNowejGrze(() => wyzerujLicznikSystemow()); // łatka 1.19 (pkt 21): bez pamięci poprzedniej gry (licznik systemów rozmów)
/** Ile tekstów przeszło przez rejestr w tym procesie (per system) — dla testerów. */
export function licznikSystemow(): Record<string, number> { return { ...uzycia }; }
export function wyzerujLicznikSystemow() { for (const k of Object.keys(uzycia)) delete uzycia[k]; }

// ——— rama kontekstowa: wariant przy kolizji ———
const G: Gramatyka = {
  rama: [
    "#miejsce# #czas#",
    "#czas# #miejsce#",
    "#czas# #tabela#",
    "#miejsce# #tabela#",
    "#dzien# #czas#",
    "#dzien# #miejsce#",
    "#tabela# #dzien#",
  ],
  czas: [
    "[Za oknem|Na zewnątrz|Nad boiskiem] #pogoda#.",
    "#pora#, #pogoda#.",
    "[Sezon {sezonTxt}|Sezon {sezonTxt}, rok {rok}], [po {kolejka}. kolejce|przed kolejką numer {kolejkaNast}|{dzienSez}. dzień sezonu].",
    "[{wMiescie} #pogoda#.|#pogoda#, a {miasto} [żyje piłką|czeka na weekend|rozmawia tylko o meczu].]",
  ],
  pogoda: ["[{temp}°C|{temp} stopni|termometr pokazuje {temp} stopni]", "#poraRoku#"],
  poraRoku: ["{poraOpis}"],
  pora: ["[Rano|Przed południem|Po południu|Wieczorem]", "[Tuż po treningu|Przed zajęciami|Między treningami]"],
  tabela: ["[Tabela: {pozycja}. miejsce, {punkty} pkt.|Drużyna na {pozycja}. miejscu z dorobkiem {punkty} pkt.|{klub} — {pozycja}. pozycja w lidze ({liga}).]", "[Ostatnio: {ostRywal}, {ostWynik}.|Po meczu z {ostRywalN}: {ostWynik}.]", "[Następny rywal: {nastRywal}.|Za kilka dni {nastRywal}.]"],
  dzien: ["[{dzienTyg}|{dzienTyg}, dzień {dzienSez}. sezonu|Dzień gry {dzien}].", "[{dzienTyg}, {data}.|{data}, {dzienTyg}.]"],
  miejsce: MIEJSCA.flatMap((m) => m.opis),
};
const DNI = ["Poniedziałek", "Wtorek", "Środa", "Czwartek", "Piątek", "Sobota", "Niedziela"];
const PORY: Record<string, string> = { zima: "[mróz szczypie w uszy|szaro i zimno|szron na trawie]", wiosna: "[wiosenne słońce|pachnie skoszoną trawą|wiatr od rzeki]", lato: "[upał nad murawą|ciepły wieczór|słońce nisko nad trybuną]", jesien: "[liście na bieżni|mokra jesień|mgła nad boiskiem]" };

function slotyRamy(s: StanGry): Record<string, WartoscSlotu> {
  let kx; try { kx = zbudujKontekst(s); } catch { kx = null; }
  const sl: Record<string, WartoscSlotu> = kx ? { ...slotyKontekstu(kx) } : {};
  const dzien = (s as { licznikDni?: number }).licznikDni ?? 0;
  sl.dzien = dzien; sl.dzienSez = (dzien % 365) + 1; sl.rok = s.sezon; sl.sezonTxt = `${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")}`;
  sl.kolejka = s.kolejka || null; sl.kolejkaNast = (s.kolejka ?? 0) + 1;
  sl.dzienTyg = DNI[(s.dzien ?? 0) % 7]; sl.poraOpis = kx ? PORY[kx.poraRoku] : null; sl.temp = kx?.temp ?? null;
  const d = new Date(2026, 6, 1 + dzien); sl.data = `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, "0")}`;
  return sl;
}

/** Deterministyczna rama kontekstowa (1–2 zdania) dla danego ziarna i próby. */
export function ramaKontekstu(s: StanGry, ziarno: string, proba: number): string {
  const g = new Generator({ r: losZ(`rama|${ziarno}|${proba}`), gram: G, sloty: slotyRamy(s), pamiec: new PamiecFraz(50) });
  return popraw(g.symbol("rama") ?? "");
}

export interface OpcjeTekstu { zapisz?: boolean; /** gdzie dokleić ramę przy kolizji (domyślnie przed tekstem) */ rama?: "przed" | "po"; /** prób generatora systemu (gdy gen jest funkcją) */ max?: number }

/**
 * Główne API: przepuść tekst systemu rozmów przez strażnika unikalności. `tekst` — gotowy tekst albo generator wariantu
 * (`proba` → tekst; kolejne próby = kolejne deterministyczne warianty). Gdy wszystkie warianty systemu już padły
 * w zapisie, dokleja ramę kontekstową (miejsce, pora, pogoda, tabela, data) — też deterministycznie.
 * Zwraca tekst nowy w tym zapisie (i zapamiętuje go, chyba że `zapisz: false`).
 */
export function tekstRozmowy(s: StanGry, system: SystemRozmowy, ziarno: string, tekst: string | ((proba: number) => string), o: OpcjeTekstu = {}): { tekst: string; proby: number; rama: boolean } {
  const w = tekstRozmowyBez(s, system, ziarno, tekst, o);
  for (const f of PODSLUCH) { try { f(system, ziarno, w.tekst, s); } catch { /* */ } }
  return w;
}
/** Sesja 7: podsłuch tekstów dla audytu powtórzeń fraz (scripts/dialogi) — bez słuchaczy nic nie robi. */
const PODSLUCH = new Set<(system: SystemRozmowy, ziarno: string, tekst: string, s: StanGry) => void>();
export function sluchajTekstowRozmow(f: (system: SystemRozmowy, ziarno: string, tekst: string, s: StanGry) => void) { PODSLUCH.add(f); return () => { PODSLUCH.delete(f); }; }
function tekstRozmowyBez(s: StanGry, system: SystemRozmowy, ziarno: string, tekst: string | ((proba: number) => string), o: OpcjeTekstu): { tekst: string; proby: number; rama: boolean } {
  uzycia[system] = (uzycia[system] ?? 0) + 1;
  const gen = typeof tekst === "function" ? tekst : () => tekst;
  const maxGen = typeof tekst === "function" ? (o.max ?? 6) : 1;
  for (let i = 0; i < maxGen; i++) {
    const t = gen(i);
    if (t && !tekstZnany(s, t)) { if (o.zapisz !== false) zapamietajTekst(s, t); return { tekst: t, proby: i + 1, rama: false }; }
  }
  const baza = gen(0);
  const w = unikalnie(s, (p) => { const r = ramaKontekstu(s, `${system}|${ziarno}`, p); return o.rama === "po" ? `${baza} ${r}` : `${r} ${baza}`; }, (x) => x, { zapisz: o.zapisz, max: 24 });
  return { tekst: w.tekst, proby: maxGen + w.proby, rama: true };
}

/** Wersja dla list wypowiedzi (np. kwestie rozmowy): unikalny jest PEŁNY tekst; przy kolizji rama trafia do pierwszej linii. */
export function linieRozmowy<T extends { tekst: string }>(s: StanGry, system: SystemRozmowy, ziarno: string, linie: T[], o: { zapisz?: boolean } = {}): T[] {
  if (!linie.length) return linie;
  const pelny = linie.map((l) => l.tekst).join("\n");
  const w = tekstRozmowy(s, system, ziarno, pelny, { zapisz: o.zapisz });
  if (!w.rama) return linie;
  const pierwsza = w.tekst.slice(0, w.tekst.length - pelny.length).trim();
  return [{ ...linie[0], tekst: `${pierwsza} ${linie[0].tekst}` }, ...linie.slice(1)];
}
