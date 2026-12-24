// Spiker zawodów — generator zapowiedzi stadionowych (polskie realia, od klasy okręgowej po Ekstraklasę).
// Deterministyczny: ten sam mecz i to samo zdarzenie → ta sama kwestia (ziarno: id meczu + rodzaj + licznik), kompozycyjny
// (zdania składane z kilku niezależnych części — nie skończona lista gotowców). Bez nazw prawdziwych firm i mediów.
// Realia (źródła w komentarzu, nie w grze): Ustawa o bezpieczeństwie imprez masowych (art. 59 ust. 1 — wnoszenie i posiadanie
// wyrobów pirotechnicznych; komunikaty spikera to element regulaminu imprezy; 2.1.18: katalog przepisów — spiker/bezpieczenstwo.ts), regulaminy obiektów PZPN/Ekstraklasy (komunikaty
// porządkowe, zatrzymanie kibiców gości w sektorze po meczu, „dzisiejsze spotkanie obejrzało…” w drugiej połowie),
// zwyczaj polskich stadionów: spiker podaje numer i imię strzelca, kibice wykrzykują nazwisko.
// Hak UI: Mecz3D woła te funkcje przy zdarzeniach sceny i mówi je głosem roli „spiker” (ui/three/glos.ts → mow).
import type { MeczLive } from "../meczNaZywo";
import type { StanGry, Zawodnik } from "../types";
import { dopKlubu } from "../odmiana";
import { odm } from "../losuj";

function ziarno(t: string): () => number {
  let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0; h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0; h = (h ^ (h >>> 16)) >>> 0; return h / 4294967296; };
}
const wyb = <T,>(r: () => number, t: readonly T[]): T => t[Math.floor(r() * t.length) % t.length];
const idMeczu = (s: StanGry, m: MeczLive) => `${s.sezon}|${s.kolejka}|${m.dom.klubId}|${m.gosc.klubId}`;
const osoba = (z?: Zawodnik) => (z ? `${z.imie} ${z.nazwisko}` : "");
const nr = (z?: Zawodnik) => (z?.numer ? `z numerem ${z.numer}` : "");

/** Czy na tym meczu jest spiker (Ekstraklasa–IV liga zawsze; niżej, gdy klub ma nagłośnienie — z oprawy szczebla). */
export const jestSpiker = (oprawaSpiker: boolean | undefined, poziom: number) => oprawaSpiker ?? poziom <= 5;

/** Powitanie przy wyjściu drużyn z tunelu. */
export function spikerPowitanie(s: StanGry, m: MeczLive): string {
  const r = ziarno(idMeczu(s, m) + "|powitanie");
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId]; if (!kd || !kg) return "";
  const pora = wyb(r, ["Dzień dobry Państwu!", "Witamy serdecznie!", "Szanowni Państwo, dobry wieczór i dzień dobry!", "Drodzy kibice!"]);
  const obiekt = kd.stadion ? `na stadionie ${kd.stadion}` : `na stadionie w miejscowości ${kd.miasto}`;
  const rozg = m.puchar ? `spotkanie ${m.puchar.nazwa}` : `mecz ${s.kolejka + 1}. kolejki ${s.ligi[m.poziom - 1]?.nazwa ?? "ligi"}`;
  const goscie = wyb(r, [`Witamy również kibiców ${dopKlubu(kg.nazwa)}, którzy przyjechali z miejscowości ${kg.miasto}.`, `Gorące powitanie dla drużyny gości — ${kg.nazwa}!`, `Witamy przyjezdnych z miejscowości ${kg.miasto} i życzymy wszystkim sportowych emocji.`]);
  const prosba = wyb(r, ["Prosimy o kulturalny doping.", "Życzymy dobrego widowiska i fair play na boisku i na trybunach.", "Zachęcamy do głośnego, ale sportowego dopingu.", ""]);
  return `${pora} Witamy ${obiekt} na meczu, w którym ${kd.nazwa} podejmuje ${kg.nazwa} — ${rozg}. ${goscie} ${prosba}`.replace(/\s+/g, " ").trim();
}

/** Zmiana zawodnika (spiker podaje numery i nazwiska; przy gospodarzach — prośba o brawa dla schodzącego). */
export function spikerZmiana(s: StanGry, m: MeczLive, klubId: string, schodzi: string, wchodzi: string, licznik: number): string {
  const r = ziarno(`${idMeczu(s, m)}|zmiana|${licznik}`);
  const gosp = klubId === m.dom.klubId, kl = s.kluby[klubId];
  const zs = s.zawodnicy[schodzi], zw = s.zawodnicy[wchodzi]; if (!zs || !zw || !kl) return "";
  const wstep = wyb(r, [`Zmiana w drużynie ${gosp ? "gospodarzy" : "gości"}.`, `Zmiana w zespole ${dopKlubu(kl.nazwa)}.`, `Proszę Państwa, zmiana w ${gosp ? "naszej drużynie" : "drużynie gości"}.`]);
  const schodziT = wyb(r, [`Boisko opuszcza zawodnik ${nr(zs)}, ${osoba(zs)}.`, `Schodzi ${osoba(zs)}, numer ${zs.numer ?? ""}.`]);
  const wchodziT = wyb(r, [`W jego miejsce wchodzi ${osoba(zw)}, ${nr(zw)}.`, `Zastąpi go ${osoba(zw)}.`, `Na boisku pojawia się ${osoba(zw)}.`]);
  const brawa = gosp ? wyb(r, [" Brawa dla schodzącego!", " Dziękujemy za grę!", ""]) : "";
  return `${wstep} ${schodziT} ${wchodziT}${brawa}`.replace(/\s+/g, " ").trim();
}

/** Doliczony czas (tablica sędziego technicznego albo informacja od sędziego). */
export function spikerDoliczony(s: StanGry, m: MeczLive, minut: number, polowa: number): string {
  if (minut <= 0) return "";
  const r = ziarno(`${idMeczu(s, m)}|dolicz|${polowa}`);
  const ile = odm(minut, "minutę", "minuty", "minut");
  return wyb(r, [`Sędzia doliczył ${ile}.`, `Do ${polowa === 1 ? "pierwszej" : "drugiej"} połowy doliczono ${ile}.`, `Doliczony czas gry: ${ile}.`]);
}

/** Frekwencja (zwykle w drugiej połowie). */
export function spikerFrekwencja(s: StanGry, m: MeczLive, widzowie: number): string {
  if (widzowie <= 0) return "";
  const r = ziarno(`${idMeczu(s, m)}|frekwencja`);
  const liczba = widzowie >= 1000 ? `${Math.round(widzowie)}`.replace(/\B(?=(\d{3})+(?!\d))/g, " ") : String(Math.round(widzowie));
  const zdanie = wyb(r, [`Dzisiejsze spotkanie ogląda ${liczba} widzów.`, `Proszę Państwa, na trybunach zasiadło dziś ${liczba} widzów.`, `Oficjalna frekwencja: ${liczba} widzów.`]);
  return `${zdanie} ${wyb(r, ["Dziękujemy za tak liczne przybycie!", "Dziękujemy za Waszą obecność!", "Brawo dla kibiców!"])}`;
}

/** Komunikat porządkowy po pirotechnice (ustawa o bezpieczeństwie imprez masowych). */
export function spikerPirotechnika(s: StanGry, m: MeczLive, licznik: number): string {
  const r = ziarno(`${idMeczu(s, m)}|piro|${licznik}`);
  const prosba = wyb(r, ["Uprzejmie prosimy o nieodpalanie środków pirotechnicznych.", "Przypominamy, że używanie pirotechniki na stadionie jest zabronione.", "Apelujemy o niestosowanie rac i świec dymnych."]);
  const skutek = wyb(r, ["Wnoszenie i posiadanie wyrobów pirotechnicznych na imprezie masowej jest przestępstwem.", "Gdy dym ograniczy widoczność, sędzia przerwie zawody."]); // UBIM art. 59 ust. 1; IFAB Przepis 5.3
  return `${prosba} ${skutek}`;
}

/** Przerwa (koniec pierwszej połowy). */
export function spikerPrzerwa(s: StanGry, m: MeczLive): string {
  const r = ziarno(`${idMeczu(s, m)}|przerwa`);
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId]; if (!kd || !kg) return "";
  return `Koniec pierwszej połowy. ${kd.nazwa} ${m.gd}, ${kg.nazwa} ${m.gg}. ${wyb(r, ["Zapraszamy do bufetu.", "Zapraszamy do punktów gastronomicznych.", "Zapraszamy na gorącą herbatę i kiełbaskę z grilla.", "Za kwadrans druga połowa."])}`;
}

/** Koniec meczu: wynik, podziękowanie za doping, komunikat dla sektora gości (zatrzymanie do odwołania na dużych obiektach). */
export function spikerKoniec(s: StanGry, m: MeczLive, o: { sektorGosci: boolean; karne?: [number, number] }): string {
  const r = ziarno(`${idMeczu(s, m)}|koniec`);
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId]; if (!kd || !kg) return "";
  const wynik = `${kd.nazwa} ${m.gd}, ${kg.nazwa} ${m.gg}${o.karne ? `, w rzutach karnych ${o.karne[0]} do ${o.karne[1]}` : ""}.`;
  const dzieki = wyb(r, ["Dziękujemy za doping i zapraszamy na kolejny mecz!", "Dziękujemy za wspaniałą atmosferę. Do zobaczenia na następnym spotkaniu!", "Dziękujemy za wsparcie drużyny. Prosimy o spokojne opuszczanie stadionu."]);
  const goscie = o.sektorGosci ? ` ${wyb(r, ["Kibiców gości prosimy o pozostanie w sektorze do czasu komunikatu służb porządkowych.", "Sektor gości zostanie otwarty po opuszczeniu stadionu przez kibiców gospodarzy."])}` : "";
  return `Koniec meczu! ${wynik} ${dzieki}${goscie}`;
}

/** Seria rzutów karnych: zapowiedź i kolejny wykonawca (spiker podaje numer i nazwisko). */
export function spikerKarny(s: StanGry, m: MeczLive, id: string, nrSerii: number): string {
  const z = s.zawodnicy[id]; if (!z) return "";
  const r = ziarno(`${idMeczu(s, m)}|karny|${nrSerii}`);
  const kl = s.kluby[z.klubId ?? ""] ?? s.kluby[m.dom.naBoisku.includes(id) || m.dom.zagrali.includes(id) ? m.dom.klubId : m.gosc.klubId];
  const wst = nrSerii === 0 ? "Rzuty karne. " : "";
  return `${wst}${wyb(r, ["Do piłki podchodzi", "Strzela", "Rzut karny wykona"])} ${osoba(z)}${kl ? `, ${kl.nazwa}` : ""}.`;
}

// 2.1.18: S1 — spiker każdego klubu (osoba, charakter, styl, nagłośnienie), S2 — przebieg meczu (kwestie spikera i odzew trybun)
export { spikerKlubu, odlegloscCech, ODLEGLOSC_CHARAKTERU, CECHY_SPIKERA, warunkiNaglosnienia, prawdziweOsoby, nazwiskoPrawdziwe, NAZWA_STYLU, type SpikerKlubu, type StylSpikera, type Naglosnienie, type WarunkiNaglosnienia } from "./osoba";
export { spikerMeczu, kwestiePowitania, kwestieSkladow, kwestieSedziow, kwestieWyjscia, kwestieGola, kwestieZmiany, kwestieDoliczonego, kwestieFrekwencji, kwestieZawodnikaMeczu, kwestiePozegnania, kwestiePrzedmeczowe, zawodnikMeczu, type KwestiaSpikera } from "./przebieg";
export { PRZEPISY_SPIKERA, podstawaProcedury, proceduraDyskryminacji, opisProcedury, komunikatyBezpieczenstwa, poKroku2, przebiegProcedury, walkowerUefa, zakonczenieKrokiem3, type ZdarzenieProcedury, type PrzepisSpikera, type KodPrzepisuSpikera, type PodstawaProcedury, type ProceduraDyskryminacji } from "./bezpieczenstwo";
export { repertuarSpikera, okrzykKlubu, kwestieZyciaKlubu, kwestiePrzedmeczoweZycie, kwestiePrzerwy, kwestieZbiorki, kwestieOprawy, minutaDopingu, kwestieDopingu, kwestieDerby, type RepertuarSpikera } from "./zycie";
export { gospodarzZaGranica, jezykGosci, mlodziezowy, meczKadr, kwestieHymnow, obceBezpieczenstwo, type GospodarzZaGranica, type KwestiaObca } from "./zagranica";
export { JEZYKI, JEZYK_KRAJU, jezykKraju, type ZestawJezyka } from "./jezyki";
export { spikerObcy } from "./osoba";
export { spikerHaliPlazy } from "./hala";
export { spikerMeczuFP, kwestiePrzedmeczoweFP, kwestieMinutyFP, kwestieKoncaFP, type MeczSpikeraFP, type MinutaSpikeraFP } from "./meczFP"; // 2.1.23: spiker hali i plaży w meczu 3D
export { spikerObiektuFP } from "./osoba";
export { zarejestrujSpikeraFP, profilSpikeraFP, osobySpikerowFP } from "./osoba"; // 2.1.23: rejestr spikerów hali i plaży
