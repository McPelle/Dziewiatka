// Charakter osoby (v2 „studio rozmów”) — jak twarz: stały, liczony deterministycznie z DNA i żywego stanu gry.
// Na osobowość (osobowosc.ts: temperament, ambicja, ego, lojalność, humor, rejestr, gwara) nakłada się tu:
//   • sposób mówienia (konkretny, gawędziarz, żartowniś, ironista, filozof, nerwus, cichy) i własne powiedzonka,
//   • pasje i zainteresowania (pasje.ts) — także tematy własne sztabu/prezesa/lekarza/kierownika,
//   • marzenie i lęk (sportowe i życiowe),
//   • relacje w szatni: przyjaciel (wspólne strony rodzinne, język, wiek, pasja) i konflikt (rywal o miejsce, ego),
//     zmieniane rozmowami (pamiec.ts: rel),
//   • sprawy prywatne z biografii (generatorKarier: z.bio — dziecko, ślub, studia, praca, tęsknota…).
// Prawdziwi zawodnicy (z.realny): bez prywatnych spraw i wymyślonych pasji — tylko sport i szatnia.
import { przyNowejGrze } from "../resetModulow";
import { haszDna, losDna } from "../dna";
import { stanRodziny } from "../generatorKarier/zycie";
import { wojKlubu } from "../regiony";
import type { StanGry, Zawodnik } from "../types";
import { kolNr, relacjaZmiana } from "./pamiec";
import { infoZKotwicy, pasjeOsoby, type InfoOsoby } from "./pasje";
import type { Rozmowca } from "./typy";

export type SposobMowienia = "konkretny" | "gawedziarz" | "zartownis" | "ironista" | "filozof" | "nerwus" | "cichy";
export interface Charakter {
  sposob: SposobMowienia;
  powiedzonka: string[];
  pasje: { id: string; d: Record<string, string> }[];
  marzenie?: string;
  lek?: string;
  przyjaciel?: string; // id zawodnika
  konflikt?: string;   // id zawodnika
  prywatne: { kod: string; arg?: string; data: string }[];
  rodzina?: { zw: number; dzieci: { p: "c" | "s"; i?: string }[] };
  /** etykiety do UI („wybuchowy”, „lojalny”…) */ cechy: string[];
  woj?: string;
}

export const SPOSOB_OPIS: Record<SposobMowienia, string> = {
  konkretny: "krótko i konkretnie", gawedziarz: "gawędziarz — lubi dygresje", zartownis: "żartowniś", ironista: "z przekąsem, ironicznie",
  filozof: "filozofuje, mówi obrazami", nerwus: "nerwowo, szybko, emocjonalnie", cichy: "cicho, niechętnie się otwiera",
};

// ——— powiedzonka: rama × maksyma (stałe dla osoby) ———
const MAKSYMY = [
  "piłka jest okrągła, a bramki są dwie", "kto nie biega, ten nie gra", "robota sama się nie zrobi", "nie od razu Kraków zbudowano", "co ma wisieć, nie utonie",
  "raz na wozie, raz pod wozem", "bez pracy nie ma kołaczy", "ważne, żeby zdrowie było", "spokojna głowa", "najpierw obowiązki, potem przyjemności",
  "jak się nie przewrócisz, to się nie nauczysz", "trawa zawsze jest zieleńsza u sąsiada", "lepszy wróbel w garści niż gołąb na dachu", "darowanemu koniowi nie zagląda się w zęby",
  "gdzie drwa rąbią, tam wióry lecą", "każdy kij ma dwa końce", "nie ma tego złego, co by na dobre nie wyszło", "kto pyta, nie błądzi", "jak sobie pościelesz, tak się wyśpisz",
  "cierpliwość to też umiejętność", "mecz trwa do ostatniego gwizdka", "najlepsza obrona to atak", "z pustego i Salomon nie naleje", "pierwsze koty za płoty",
  "apetyt rośnie w miarę jedzenia", "nosił wilk razy kilka", "prawda leży na boisku", "kto rano wstaje, temu Pan Bóg daje", "wolniej jedziesz, dalej zajedziesz",
  "nie chwal dnia przed zachodem słońca", "do odważnych świat należy", "głową muru nie przebijesz", "człowiek uczy się całe życie", "zgoda buduje, niezgoda rujnuje",
];
const RAMY = [
  "Jak to mawiał mój [dziadek|ojciec|pierwszy trener|wujek]: „{m}”.", "Wie <a:pan|pani>, jak to jest — {m}.", "No ale {m}, nie?", "Ja zawsze mówię: {m}.",
  "Mama mi zawsze powtarzała: {m}.", "{M}. Tak mnie uczyli.", "W szatni mówimy: {m}.", "Stara prawda: {m}.",
];
const ZAWOLANIA = ["Jedziemy z tym!", "Spokojnie, będzie dobrze.", "Nie ma lipy.", "Głowa do góry!", "Robimy swoje.", "Na luzie, ale na serio.", "Do przodu!", "Nie ma co płakać.", "Szkoda gadać.", "Takie życie.", "Grunt to spokój.", "Słowo się rzekło."];

function powiedzonka(dna: number, sp: SposobMowienia): string[] {
  const r = losDna(haszDna(`powiedzonka:${dna}`));
  const m = MAKSYMY[Math.floor(r() * MAKSYMY.length)];
  const rama = RAMY[Math.floor(r() * RAMY.length)];
  const out = [rama.replace("{m}", m).replace("{M}", m.charAt(0).toUpperCase() + m.slice(1))];
  if (sp !== "cichy") out.push(ZAWOLANIA[Math.floor(r() * ZAWOLANIA.length)]);
  return out;
}

// ——— marzenia i lęki ———
export interface DefMarzenia { id: string; ikona: string; nazwa: string; dla: (o: InfoOsoby & { z?: Zawodnik; s: StanGry }) => number }
export const MARZENIA: DefMarzenia[] = [
  { id: "zagranica", ikona: "✈️", nazwa: "Gra za granicą", dla: (o) => (o.poziom <= 3 && o.wiek <= 27 ? 2 : o.wiek <= 22 ? 0.6 : 0.1) },
  { id: "ekstraklasa", ikona: "🌟", nazwa: "Ekstraklasa", dla: (o) => (o.poziom >= 2 && o.poziom <= 5 && o.wiek <= 28 ? 2 : o.poziom >= 6 && o.wiek <= 22 ? 0.8 : 0) },
  { id: "wyzej", ikona: "📈", nazwa: "Gra kilka szczebli wyżej", dla: (o) => (o.poziom >= 5 && o.wiek <= 27 ? 1.6 : 0) },
  { id: "reprezentacja", ikona: "🇵🇱", nazwa: "Reprezentacja", dla: (o) => (o.poziom <= 2 && o.polak && (o.z?.umiej ?? 0) >= 62 ? 2.2 : 0) },
  { id: "awans", ikona: "🏆", nazwa: "Awans z tym klubem", dla: (o) => 1 + (o.z?.wychowanek ? 1 : 0) },
  { id: "trener", ikona: "📋", nazwa: "Zostać trenerem", dla: (o) => (o.wiek >= 28 ? 1.3 : 0.1) },
  { id: "szkolka", ikona: "⚽", nazwa: "Własna szkółka", dla: (o) => (o.wiek >= 26 ? 0.8 : 0.1) },
  { id: "dom", ikona: "🏡", nazwa: "Dom dla rodziców", dla: (o) => (o.polak ? 0.8 : 1.2) },
  { id: "setka", ikona: "💯", nazwa: "Sto meczów w barwach klubu", dla: (o) => (o.z && (o.z.meczeKariera ?? 0) < 300 ? 0.9 : 0.2) },
  { id: "krol", ikona: "👑", nazwa: "Korona króla strzelców", dla: (o) => (o.z?.poz === "NAP" ? 2 : 0) },
  { id: "zero", ikona: "🧤", nazwa: "Sezon z kompletem czystych kont", dla: (o) => (o.z?.poz === "BR" ? 2 : 0) },
  { id: "syn", ikona: "👦", nazwa: "Żeby dzieciaki zobaczyły go na boisku", dla: () => 0 }, // tylko gdy ma dzieci (niżej)
];
export const LEKI: DefMarzenia[] = [
  { id: "kolano", ikona: "🦵", nazwa: "Strach przed poważną kontuzją", dla: (o) => 1 + ((o.z?.podatnosc ?? 1) > 1.1 ? 1.5 : 0) },
  { id: "lawka", ikona: "🪑", nazwa: "Że młodszy zabierze mu miejsce", dla: (o) => (o.wiek >= 29 ? 1.6 : 0) },
  { id: "hejt", ikona: "📱", nazwa: "Hejt w internecie", dla: (o) => (o.poziom <= 4 ? 1.3 : 0.5) },
  { id: "karne", ikona: "🎯", nazwa: "Presja przy rzutach karnych", dla: () => 0.7 },
  { id: "koniec", ikona: "⏳", nazwa: "Co po piłce?", dla: (o) => (o.wiek >= 30 ? 1.8 : o.wiek >= 26 ? 0.5 : 0) },
  { id: "tesknota", ikona: "🏠", nazwa: "Tęsknota za domem", dla: (o) => (o.polak ? 0.15 : 2.2) },
  { id: "kasa", ikona: "💸", nazwa: "Rachunki i kredyt", dla: (o) => (o.amator ? 1.3 : 0.4) },
  { id: "ojciec", ikona: "👨", nazwa: "Że zawiedzie ojca", dla: (o) => (o.wiek <= 24 ? 1.2 : 0.3) },
  { id: "autokar", ikona: "🤢", nazwa: "Choroba lokomocyjna w autokarze", dla: () => 0.35 },
  { id: "niewidoczny", ikona: "👀", nazwa: "Że nikt go nie zauważy", dla: (o) => (o.poziom >= 5 && o.wiek <= 24 ? 1.5 : 0.1) },
];

function wazony<T>(r: () => number, t: T[], w: (x: T) => number): T | undefined {
  const ws = t.map((x) => Math.max(0, w(x))); const sum = ws.reduce((a, b) => a + b, 0);
  if (sum <= 0) return undefined;
  let x = r() * sum; for (let i = 0; i < t.length; i++) { x -= ws[i]; if (x <= 0) return t[i]; }
  return t[t.length - 1];
}

const grupaPoz = (p: string) => (p === "BR" ? "BR" : p === "OBR" ? "OBR" : p === "POM" ? "POM" : "NAP");

/** Informacje do wag pasji. */
export function infoOsoby(s: StanGry, r: Pick<Rozmowca, "rola" | "wiek" | "kraj" | "plec" | "z">): InfoOsoby {
  const k = s.kluby[s.mojKlub];
  const poziom = (r.z?.klubId ? s.kluby[r.z.klubId]?.poziom : k?.poziom) ?? 6;
  const kot = r.z?.bio;
  // zawodnik z biografią: dane z kotwicy (wiek, szczebel, region w chwili „poznania”) — pasje stałe przez całą karierę
  if (kot) return infoZKotwicy(kot, !r.kraj || r.kraj === "Polska");
  let woj: string | undefined;
  try { woj = k ? (wojKlubu(k) as string | undefined) : undefined; } catch { woj = undefined; }
  return { wiek: r.wiek, polak: !r.kraj || r.kraj === "Polska", poziom, rola: r.rola, plec: r.plec, woj, amator: r.z ? r.z.kontraktTyp === "amator" || poziom >= 6 : poziom >= 6 };
}

const cache = new Map<string, Charakter>();
przyNowejGrze(() => cache.clear()); // łatka 1.14: bez pamięci poprzedniej gry
/** Charakter rozmówcy (cache na kolejkę — relacje i sprawy prywatne zmieniają się w czasie). */
export function charakterDla(s: StanGry, r: Rozmowca): Charakter {
  const klucz = `${r.klucz}|${r.dna}|${kolNr(s)}|${s.mojKlub}|${r.z?.bio?.z?.length ?? 0}`;
  const c = cache.get(klucz);
  if (c) return c;
  const ch = policz(s, r);
  if (cache.size > 2000) cache.clear();
  cache.set(klucz, ch);
  return ch;
}

function policz(s: StanGry, r: Rozmowca): Charakter {
  const rr = losDna(haszDna(`charakter:${r.dna}`));
  const os = r.os;
  const info = infoOsoby(s, r);
  // sposób mówienia — z osobowości (DNA) + losu z DNA
  const kand: [SposobMowienia, number][] = [
    ["konkretny", 0.6 + os.profesjonalizm - os.gadatliwosc], ["gawedziarz", os.gadatliwosc * 1.6 - 0.2], ["zartownis", os.humor * 1.7 - 0.4],
    ["ironista", os.ego * 0.9 + os.humor * 0.5 - 0.5], ["filozof", (os.rejestr === "elokwentny" || os.rejestr === "standard" ? 0.7 : 0.1) + (r.wiek >= 30 ? 0.3 : 0) - 0.2],
    ["nerwus", os.temperament * 1.4 - 0.62], ["cichy", (1 - os.gadatliwosc) * 1.3 - 0.4 - os.ego * 0.3],
  ];
  const sposob = wazony(rr, kand, (x) => Math.max(0.02, x[1]) ** 2)![0];
  const realny = !!r.z?.realny;
  const z = r.z;
  const ch: Charakter = { sposob, powiedzonka: powiedzonka(r.dna, sposob), pasje: realny ? [] : pasjeOsoby(r.dna, info), prywatne: [], cechy: [], woj: info.woj };
  // sprawy prywatne z biografii (tylko wygenerowani zawodnicy)
  if (z && !realny && z.bio) {
    try { ch.rodzina = stanRodziny(z, z.bio); } catch { /* */ }
    const zz = z.bio.z ?? [];
    for (const [data, kod, arg] of zz.slice(-6)) ch.prywatne.push({ kod, arg, data });
    // spójność z biografią: studia/budowa jako pasja
    const st = [...zz].reverse().find((w) => w[1] === "studia");
    if (st && !zz.some((w) => w[1] === "dyplom")) {
      const i = ch.pasje.findIndex((p) => p.id === "studia");
      const d: Record<string, string> = { ...(i >= 0 ? ch.pasje[i].d : pasjeOsoby(r.dna, { ...info, wiek: 20, polak: true, amator: true }).find((p) => p.id === "studia")?.d ?? {}), ...(st[2] ? { kierunek: st[2] } : {}) };
      if (!d.przedmiot) { d.przedmiot = "statystyka"; d.przedmiotD = "statystyki"; }
      if (i >= 0) ch.pasje[i] = { id: "studia", d }; else ch.pasje.unshift({ id: "studia", d });
    }
    if (zz.some((w) => w[1] === "dom") && !ch.pasje.some((p) => p.id === "budowa")) ch.pasje.push({ id: "budowa", d: { etap: ["fundamenty", "stan surowy", "dach", "instalacje"][Math.floor(rr() * 4)] } });
  }
  // marzenie i lęk (u prawdziwych: tylko sportowe)
  if (z) {
    const o = { ...info, z, s };
    const mz = MARZENIA.filter((m) => !realny || ["ekstraklasa", "zagranica", "reprezentacja", "awans", "setka", "krol", "zero"].includes(m.id));
    const dzieci = (ch.rodzina?.dzieci.length ?? 0) > 0;
    ch.marzenie = wazony(rr, mz, (m) => (m.id === "syn" ? (dzieci ? 1.5 : 0) : m.dla(o)))?.id;
    const lk = LEKI.filter((m) => !realny || ["kolano", "lawka", "karne", "hejt"].includes(m.id));
    ch.lek = wazony(rr, lk, (m) => m.dla(o))?.id;
    // relacje w szatni
    const kadra = (s.kluby[z.klubId ?? s.mojKlub]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter((x) => x && x.id !== z.id);
    let best: [Zawodnik | null, number] = [null, -1], worst: [Zawodnik | null, number] = [null, 99];
    const mojePasje = new Set(ch.pasje.map((p) => p.id));
    for (const x of kadra) {
      const xd = x.dna ?? haszDna("zawodnik:" + x.id);
      const pr = losDna(haszDna(`para:${Math.min(r.dna, xd)}:${Math.max(r.dna, xd)}`));
      let sc = pr() * 3;
      if (z.bio?.m && x.bio?.m === z.bio.m) sc += 3; else if (z.bio?.wj && x.bio?.wj === z.bio.wj) sc += 0.8;
      if (z.kraj && z.kraj !== "Polska" && x.kraj === z.kraj) sc += 3;
      if (Math.abs(x.wiek - z.wiek) <= 2) sc += 1;
      if (z.wychowanek && x.wychowanek === z.wychowanek) sc += 1.2;
      if (!x.realny && pasjeOsoby(xd, { ...info, wiek: x.wiek, polak: !x.kraj || x.kraj === "Polska" }).some((p) => mojePasje.has(p.id))) sc += 1.5;
      const rel = relacjaZmiana(s, "z:" + z.id, "z:" + x.id);
      sc += rel / 20;
      // konflikt: rywal o tę samą pozycję o podobnym poziomie, wybuchowe charaktery
      let ks = sc - (grupaPoz(x.poz) === grupaPoz(z.poz) && Math.abs(x.umiej - z.umiej) <= 6 ? 2.2 : 0) - os.temperament * 1.2 - os.ego * 0.8 + pr() * 0.5;
      if (rel >= 30) ks += 10; // pogodzeni
      if (sc > best[1]) best = [x, sc];
      if (ks < worst[1]) worst = [x, ks];
    }
    if (best[0] && best[1] >= 3.2) ch.przyjaciel = best[0].id;
    const sklonnosc = os.temperament * 0.55 + os.ego * 0.45; // skłonność do spięć — z DNA
    if (worst[0] && worst[1] < 1 && worst[0].id !== ch.przyjaciel && losDna(haszDna(`konflikt:${r.dna}:${s.sezon}`))() < sklonnosc * 0.55) ch.konflikt = worst[0].id;
  }
  // etykiety
  const c = ch.cechy;
  if (os.temperament > 0.66) c.push("wybuchowy"); else if (os.temperament < 0.3) c.push("spokojny");
  if (os.ambicja > 0.66) c.push("ambitny"); if (os.lojalnosc > 0.68) c.push("lojalny"); else if (os.lojalnosc < 0.3) c.push("nie przywiązuje się");
  if (os.ego > 0.68) c.push("pewny siebie"); else if (os.ego < 0.3) c.push("skromny");
  if (os.humor > 0.66) c.push("poczucie humoru"); if (os.profesjonalizm > 0.7) c.push("profesjonalista");
  if (r.plec === "K") ch.cechy = c.map((x) => x.replace(/y$/, "a").replace("nie przywiązuje się", "nie przywiązuje się"));
  return ch;
}
