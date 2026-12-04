// Galeria Sław epoki i rekordy: legendy (zawodnicy kończący kariery z wielkim dorobkiem), królowie strzelców, mistrzowie
// lig, rekordy pobite W TRAKCIE gry (gole w sezonie na danym szczeblu, tytuły klubu, seria mistrzostw), „złote
// pokolenia” wychowanków. Wszystko z żywego stanu gry — nic zmyślonego wstecz.
import { dopOsoby, imieINazwisko } from "../odmiana";
import { odm } from "../losuj";
import type { StanGry } from "../types";
import type { Migawka } from "./migawka";
import { zapiszZmiane, type RekordEpoki, type SezonEpoki, type Slawa, type StanEpoki } from "./stan";

const SZCZEBLE = ["Ekstraklasa", "I liga", "II liga", "III liga", "IV liga", "V liga / okręgówka", "klasa okręgowa / A", "klasa A / B", "klasa B / C"];
export const etykietaSzczebla = (s: StanGry, i: number) => s.ligi[i]?.nazwa.match(/Ekstraklasa|1\. Liga|2\. Liga|3\. Liga|IV liga|V liga|[Kk]lasa okręgowa|[Kk]lasa [ABC]/)?.[0]
  ?.replace("1. Liga", "I liga").replace("2. Liga", "II liga").replace("3. Liga", "III liga").replace(/^klasa/, "Klasa") ?? SZCZEBLE[i] ?? `poziom ${i + 1}`;

export interface WynikPanteonu { legendy: Slawa[]; rekordy: RekordEpoki[]; pokolenia: { klubId: string; klub: string; ile: number; najlepszy: string }[]; sezon: SezonEpoki }

/** Wołane po przejściu sezonu: kto zakończył karierę (zniknął ze świata), mistrzowie, królowie strzelców, rekordy. */
export function panteonSezonu(s: StanGry, e: StanEpoki, m: Migawka): WynikPanteonu {
  const legendy: Slawa[] = [], rekordy: RekordEpoki[] = [];
  // ——— legendy: kandydaci (30+, wielki dorobek), których po sezonie nie ma już w świecie gry (koniec kariery) ———
  // Galeria Sław jest elitarna: tylko wielkie kariery i najwyżej 3 nowe nazwiska na sezon w całym świecie gry.
  const terazWLigach = new Set(s.ligi.flatMap((l) => l.kluby));
  const kand = [...m.kandydaci].filter(([id, c]) => !s.zawodnicy[id] && terazWLigach.has(c.klubId) // zniknął, a klub dalej gra — koniec kariery (nie wyjście klubu z piramidy)
    && (c.mecze >= 420 || c.gole >= 170 || c.meczeKlub >= 280 || (c.wychowanek && c.meczeKlub >= 230)));
  const ocena = (c: typeof kand[number][1]) => c.meczeKlub * 1.6 + c.mecze + c.gole * 2.5 + (c.wychowanek ? 120 : 0) + (10 - (m.poziomy[c.klubId] ?? 9)) * 25;
  for (const [, c] of kand.sort((a, b) => ocena(b[1]) - ocena(a[1])).slice(0, 3)) {
    const kto = `${c.imie} ${c.nazwisko}`;
    const typ: Slawa["typ"] = c.gole >= 170 || (c.poz === "NAP" && c.goleKlub >= 100) ? "snajper" : "zawodnik";
    const gol = (n: number) => `${n} ${n === 1 ? "gol" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "gole" : "goli"}`;
    const opis = c.wychowanek && c.meczeKlub >= 230 ? `wychowanek, ${odm(c.meczeKlub, "mecz", "mecze", "meczów")} i ${gol(c.goleKlub)} w barwach klubu`
      : typ === "snajper" ? `${gol(c.gole)} w karierze (${c.goleKlub} w ostatnim klubie)` : `${odm(c.mecze, "mecz", "mecze", "meczów")} w karierze, ${c.meczeKlub} w ostatnim klubie`;
    const sl: Slawa = { s: m.sezon, typ, kto, klub: c.klub, opis, mecze: c.mecze, gole: c.gole };
    legendy.push(sl); e.galeria.push(sl);
    zapiszZmiane(e, { s: s.sezon, r: "legenda", k: c.klubId, t: `${kto} (${c.klub}) — ${opis}` });
  }
  if (e.galeria.length > 400) e.galeria = e.galeria.slice(-400);
  // ——— kronika sezonu: mistrz, ostatni, król strzelców każdej ligi ———
  const sezon: SezonEpoki = { s: m.sezon, l: m.tabele.map((t, i) => {
    const kr = m.krolowie[i];
    return { n: m.ligi[i], m: m.nazwy[t[0]] ?? "?", o: m.nazwy[t[t.length - 1]] ?? "?", ...(kr ? { ks: `${kr.kto} (${kr.klub})`, g: kr.gole } : {}) };
  }) };
  e.sezony.push(sezon);
  if (e.sezony.length > 60) e.sezony = e.sezony.slice(-60);
  // ——— rekordy epoki ———
  const pobij = (klucz: string, etykieta: string, wartosc: number, kto: string) => {
    const r = e.rekordy[klucz];
    if (r && r.wartosc >= wartosc) return;
    const nowy = { klucz, etykieta, wartosc, kto, sezon: m.sezon };
    e.rekordy[klucz] = nowy;
    if (r) { rekordy.push(nowy); zapiszZmiane(e, { s: s.sezon, r: "rekord", t: `${etykieta}: ${wartosc} — ${kto} (poprzednio ${r.wartosc}, ${r.kto})` }); }
  };
  m.krolowie.forEach((kr, i) => { if (kr) pobij(`gole|${i}`, `Najwięcej goli w sezonie — ${etykietaSzczebla(s, i)}`, kr.gole, `${kr.kto} (${kr.klub}, ${m.sezon}/${String((m.sezon + 1) % 100).padStart(2, "0")})`); });
  // tytuły klubów w epoce i najdłuższa seria mistrzostw (każdy szczebel)
  m.tabele.forEach((t, i) => {
    const mistrz = m.nazwy[t[0]]; if (!mistrz) return;
    const tytuly = e.sezony.filter((x) => x.l[i]?.m === mistrz && x.l[i]?.n === m.ligi[i]).length;
    if (tytuly >= 2) pobij(`tytuly|${i}`, `Najwięcej mistrzostw w epoce — ${etykietaSzczebla(s, i)}`, tytuly, mistrz);
    let seria = 0; for (let j = e.sezony.length - 1; j >= 0 && e.sezony[j].l[i]?.m === mistrz; j--) seria++;
    if (seria >= 2) pobij(`seria|${i}`, `Najdłuższa seria mistrzostw — ${etykietaSzczebla(s, i)}`, seria, mistrz);
  });
  // ——— złote pokolenia: ≥3 wychowanków do 21 lat w kadrze z wyraźnym potencjałem (raz na 6 sezonów na klub) ———
  const pokolenia: WynikPanteonu["pokolenia"] = [];
  for (const l of s.ligi) for (const id of l.kluby) {
    const k = s.kluby[id]; if (!k || (e.pokolenia[id] ?? -99) > s.sezon - 6) continue;
    const mlodzi = k.zawodnicy.map((x) => s.zawodnicy[x]).filter((z) => z && z.wiek <= 21 && z.wychowanek === k.nazwa && z.potencjal >= 40 + (9 - k.poziom) * 5);
    if (mlodzi.length < 3) continue;
    const naj = mlodzi.sort((a, b) => b.potencjal - a.potencjal)[0];
    e.pokolenia[id] = s.sezon;
    pokolenia.push({ klubId: id, klub: k.nazwa, ile: mlodzi.length, najlepszy: `${naj.imie} ${naj.nazwisko}` });
    zapiszZmiane(e, { s: s.sezon, r: "zlotePokolenie", k: id, t: `${k.nazwa}: ${mlodzi.length} wychowanków ≤21 l. (lider: ${imieINazwisko(naj)})` });
  }
  return { legendy, rekordy, pokolenia, sezon };
}

/** Legendy epoki klubu w dopełniaczu (do nazw stadionów/trybun): id klubu → „Jana Kowalskiego”. */
export function legendyDoNazw(s: StanGry, e: StanEpoki): Record<string, string> {
  const out: Record<string, string> = {};
  const poNazwie = new Map(Object.values(s.kluby).map((k) => [k.nazwa, k.id]));
  for (const g of e.galeria) {
    if (g.typ === "trener" || g.typ === "sedzia") continue;
    const id = poNazwie.get(g.klub); if (!id) continue;
    const i = g.kto.indexOf(" ");
    out[id] = dopOsoby({ imie: g.kto.slice(0, i), nazwisko: g.kto.slice(i + 1) });
  }
  return out;
}
