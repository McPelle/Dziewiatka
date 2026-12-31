// Kluby w epoce: wykrywanie zmian (nowe kluby, upadki, reaktywacje, fuzje, wyjścia z piramidy), tożsamość nowych klubów,
// sponsorzy tytularni w nazwach i zmiany nazw klubów powstałych w trakcie gry (UKS → KS po dorośnięciu do seniorskiej piłki).
// Nazw klubów z danych gry (prawdziwych) NIE zmieniamy — od nich zależą herby, barwy, derby, regiony.
import { zmianaNazwyRelacji } from "../kibiceRelacje/siec";
import { barwyKlubu } from "../../data/barwy";
import { PRZYDOMKI } from "../../data/przydomki";
import { Los } from "../generatorSwiata/los";
import type { Klub, StanGry } from "../types";
import { firmaLokalna, nazwaWolna, skrotKlubu, STYL_NAZW_NOWYCH } from "./nazwy";
import { zapiszZmiane, type StanEpoki } from "./stan";
import { monogramKlubu, nadajTozsamosc, rejestrujKlub } from "./tozsamosc";
import type { Migawka } from "./migawka";

export interface ZmianaKlubu { r: "nowyKlub" | "dolaczenie" | "upadek" | "reaktywacja" | "fuzja" | "pozaPiramida" | "powrotDoPiramidy"; id: string; nazwa: string; liga?: string; inny?: string }

/** Porównuje piramidę przed i po przejściu sezonu. Nowym klubom spoza danych gry nadaje tożsamość (barwy/herb/przydomek). */
export function wykryjZmianyKlubow(s: StanGry, e: StanEpoki, m: Migawka): ZmianaKlubu[] {
  const out: ZmianaKlubu[] = [];
  const teraz = new Map<string, number>();
  s.ligi.forEach((l, i) => l.kluby.forEach((id) => teraz.set(id, i)));
  for (const [id, i] of teraz) {
    if (m.wPiramidzie.has(id)) continue;
    const k = s.kluby[id]; if (!k) continue;
    const liga = s.ligi[i].nazwa;
    let r: ZmianaKlubu["r"];
    if (m.wycofane.has(id)) r = "reaktywacja";
    else if (e.znane[id] || m.znaneWszystkie.has(id)) r = "powrotDoPiramidy";
    else r = k.prawdziwy ? "dolaczenie" : "nowyKlub"; // klub z danych (grupa-rodzeństwo) albo świeżo założony
    if (r === "nowyKlub" && !k.prawdziwy && !k.wlasny && !k.barwyWlasne && !k.herb) nadajTozsamosc(s, k, k.zalozony ?? s.sezon);
    if (r === "nowyKlub" && !k.zalozony && !k.prawdziwy) k.zalozony = s.sezon;
    e.znane[id] = k.nazwa;
    out.push({ r, id, nazwa: k.nazwa, liga });
    zapiszZmiane(e, { s: s.sezon, r, k: id, t: `${k.nazwa} (${liga})` });
  }
  for (const id of m.wPiramidzie) {
    if (teraz.has(id)) continue;
    const k = s.kluby[id];
    const nazwa = k?.nazwa ?? m.nazwy[id] ?? "?";
    let r: ZmianaKlubu["r"] = "pozaPiramida", inny: string | undefined;
    if (!k) r = "upadek";
    else if (k.polaczonyZ) { r = "fuzja"; inny = s.kluby[k.polaczonyZ]?.nazwa; }
    else if (k.wycofany) r = "upadek";
    out.push({ r, id, nazwa, liga: m.ligaKlubu[id], inny });
    zapiszZmiane(e, { s: s.sezon, r, k: id, t: `${nazwa}${inny ? ` + ${inny}` : ""} (${m.ligaKlubu[id] ?? ""})` });
  }
  return out;
}

/** Klub, którego nazwą epoka może dysponować: powstały w trakcie gry albo spoza danych (nie gracza, nie rezerwy). */
const nazwaEpoki = (s: StanGry, k: Klub) => !k.prawdziwy && !k.wlasny && !k.rezerwaDla && !k.rezerwaId && k.id !== s.mojKlub && !k.pozaLiga;

function zmienNazwe(s: StanGry, k: Klub, nowa: string) {
  const stara = k.nazwa;
  if (k.tozsamosc?.przydomek && PRZYDOMKI[stara] === k.tozsamosc.przydomek) delete PRZYDOMKI[stara];
  k.barwyWlasne ??= barwyKlubu(stara); // barwy zostają (zmienia się tylko nazwa)
  k.herbProjekt ??= { mono: monogramKlubu(stara), rokNaWstedze: true };
  k.nazwa = nowa; zmianaNazwyRelacji(s, stara, nowa); k.skrot = skrotKlubu(nowa);
  // historia zawodników: bieżący etap kariery pod nową nazwą (stare etapy zostają pod dawną nazwą — jak w realnych kronikach)
  for (const zid of k.zawodnicy) { const z = s.zawodnicy[zid]; const w = z?.kariera?.find((x) => x.do === null && x.klub === stara); if (w) w.klub = nowa; }
  rejestrujKlub(k);
}

export interface ZmianaNazwy { id: string; z: string; na: string; powod: "sponsor" | "koniecSponsora" | "status" }

/** Sponsorzy tytularni w nazwach klubów (niższe ligi: „Sokół-Agromex Kamionka”), ich odejścia i zmiany statusu (UKS → KS). */
export function nazwyKlubow(s: StanGry, e: StanEpoki, ziarno: number): ZmianaNazwy[] {
  const out: ZmianaNazwy[] = [];
  for (const l of s.ligi) for (const id of l.kluby) {
    const k = s.kluby[id]; if (!k || !nazwaEpoki(s, k)) continue;
    const los = new Los(ziarno, "nazwaKlubu", id, s.sezon);
    const sp = e.sponsorzyKlubow[id];
    if (sp) {
      if (s.sezon > sp.do) { // umowa wygasła — powrót do nazwy bazowej
        const z = k.nazwa; delete e.sponsorzyKlubow[id];
        if (nazwaWolna(s, sp.nazwaBazowa)) { zmienNazwe(s, k, sp.nazwaBazowa); out.push({ id, z, na: k.nazwa, powod: "koniecSponsora" }); zapiszZmiane(e, { s: s.sezon, r: "koniecSponsoraKlubu", k: id, t: `${z} → ${k.nazwa}` }); }
      }
      continue;
    }
    // UKS dorasta: po awansie do klasy okręgowej (i wyżej) szkolny klub staje się stowarzyszeniem kultury fizycznej
    if (/^UKS /.test(k.nazwa) && k.poziom <= 7 && los.szansa(0.5)) {
      const nowa = k.nazwa.replace(/^UKS (Orlik |Jedynka |Dwójka |Trójka |Czwórka |Piątka |Szóstka )?/, (_m, x) => x ? `KS ${x}` : "KS ");
      if (nowa !== k.nazwa && nazwaWolna(s, nowa)) { const z = k.nazwa; zmienNazwe(s, k, nowa); out.push({ id, z, na: nowa, powod: "status" }); zapiszZmiane(e, { s: s.sezon, r: "zmianaNazwy", k: id, t: `${z} → ${nowa}` }); continue; }
    }
    // nowy sponsor tytularny (rzadko; częściej w klubach z ambicjami — wyższa renoma)
    if (STYL_NAZW_NOWYCH.sponsorTytularny && k.poziom >= 4 && !/Akademia|Academy|^AP |^FC | FC$/.test(k.nazwa) && los.szansa(0.025 + k.renoma * 0.03)) {
      const firma = firmaLokalna(los);
      const sl = k.nazwa.split(" ");
      const forma = /^[A-ZŁŚŻ]{2,}$/.test(sl[0]) && sl.length > 2 ? sl[0] + " " : "";
      const reszta = forma ? sl.slice(1) : sl;
      const nowa = reszta.length >= 2 && !/^[A-ZŁŚŻ]{2,}$/.test(reszta[0]) ? `${forma}${reszta[0]}-${firma} ${reszta.slice(1).join(" ")}` : `${sl[0]} ${firma} ${sl.slice(1).join(" ")}`;
      if (!nazwaWolna(s, nowa)) continue;
      const z = k.nazwa;
      e.sponsorzyKlubow[id] = { nazwaBazowa: z, sponsor: firma, od: s.sezon, do: s.sezon + los.int(2, 5) - 1 };
      zmienNazwe(s, k, nowa);
      out.push({ id, z, na: nowa, powod: "sponsor" });
      zapiszZmiane(e, { s: s.sezon, r: "sponsorKlubu", k: id, t: `${z} → ${nowa}` });
    }
  }
  return out;
}
