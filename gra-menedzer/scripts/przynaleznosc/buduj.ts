// Etap „przynależność”: dla KAŻDEGO klubu z danych 2026/27 (16 województw) ustala ZPN, okręg/podokręg, powiat i gminę
// i zapisuje wynik do src/data/przynaleznosc/<woj>.ts (+ index.ts). Wejście: wynik scripts/przynaleznosc/geo.py.
// Zasady (README w src/engine/generatorPrzynaleznosci/):
//  1. ZPN = województwo rozgrywek, w których klub gra w 2026/27 (dla lig centralnych — siedziba klubu).
//  2. Gmina/powiat (TERYT) = położenie stadionu (OSM), a gdy stadion leży poza województwem rozgrywek — miejscowość klubu;
//     kluby z gmin sąsiedniego województwa grające w „obcym” ZPN (np. Jaworzno w MZPN) zostają tam, gdzie grają (wyjątek).
//  3. Podokręg = jednostka wskazana nazwą grupy, w której klub gra (źródło), a dla lig obejmujących kilka jednostek
//     (IV/V liga, wspólne okręgówki) — jednostka, do której należy jego gmina (większość klubów gminy w grupach podokręgów),
//     potem powiat, potem najbliższe kluby. Klub z gminy „sąsiedniego” podokręgu zostaje tak, jak w źródle (wyjątek).
// Użycie: npx tsx scripts/przynaleznosc/buduj.ts <geo.json> [--sprawdz]
import { SCIEZKI } from "../../src/data/sciezki";
import { wojSciezki, wojKlubu } from "../../src/engine/regiony";
import { PODZIAL_ZPN, podzialWoj, jednostkiZNazwy, jednostkaDeklarowana, rodzajLigi, type PodzialZpn } from "../../src/data/przynaleznosc/podzial";
import { readFileSync, writeFileSync } from "fs";
import { join } from "path";

const geo = JSON.parse(readFileSync(process.argv[2], "utf8")) as {
  kluby: Record<string, { kand: { zr: string; terc: string; woj: string; odl?: number }[]; odlStadionMiejsc: number | null }>;
  gminy: Record<string, string>; powiaty: Record<string, string>;
};
const WYJ = join(__dirname, "../../src/data/przynaleznosc");
const WOJ_TERC: Record<string, string> = { "02": "dolnośląskie", "04": "kujawsko-pomorskie", "06": "lubelskie", "08": "lubuskie", "10": "łódzkie", "12": "małopolskie", "14": "mazowieckie", "16": "opolskie", "18": "podkarpackie", "20": "podlaskie", "22": "pomorskie", "24": "śląskie", "26": "świętokrzyskie", "28": "warmińsko-mazurskie", "30": "wielkopolskie", "32": "zachodniopomorskie" };

// Ręczne poprawki położenia (współrzędne miejscowości w danych wskazują inną wieś o tej samej nazwie) — gmina wg TERYT.
const RECZNE: Record<string, { terc: string; zrodlo: string }> = {
  "Orzeł Szlichtyngowa": { terc: "0812023", zrodlo: "Szlichtyngowa (pow. wschowski, lubuskie) — klub gra w DZPN (OZPN Legnica)" },
  "LKS 35 Gierałtowice": { terc: "2405032", zrodlo: "Gierałtowice (pow. gliwicki) — klasa C Zabrze" },
  "LKS Wojnowice": { terc: "2411033", zrodlo: "Wojnowice (gm. Krzanowice, pow. raciborski) — klasa B Racibórz" },
  "Hetman Żółkiewka": { terc: "0606112", zrodlo: "Żółkiewka (pow. krasnostawski) — okręgówka Chełm" },
  "Witniczanka Witnica": { terc: "3206063", zrodlo: "Witnica (gm. Moryń, pow. gryfiński) — klasa A ZZPN gr. III" },
  "Warta Pławno": { terc: "1012032", zrodlo: "Pławno (gm. Gidle, pow. radomszczański, łódzkie) — klub gra w Śl. ZPN (Częstochowa)" },
  "LZS Olesno": { terc: "1204052", zrodlo: "Olesno (pow. dąbrowski) — klasa B Żabno" },
  "LKS Zagórzany": { terc: "1205042", zrodlo: "Zagórzany (gm. Gorlice, pow. gorlicki) — okręgówka Nowy Sącz-Gorlice" },
  "Orkan Niedźwiedź": { terc: "1207102", zrodlo: "Niedźwiedź (pow. limanowski) — okręgówka Limanowa-Podhale" },
  "Dunajec Zbylitowska Góra": { terc: "1216092", zrodlo: "Zbylitowska Góra (gm. Tarnów, pow. tarnowski) — okręgówka Żabno-Tarnów" },
  "Babia Góra Sucha Beskidzka": { terc: "1215021", zrodlo: "Sucha Beskidzka (pow. suski) — miejscowość w danych skrócona do „Beskidzka”" },
  "Czarni Czarny Dunajec": { terc: "1211032", zrodlo: "Czarny Dunajec (pow. nowotarski) — miejscowość w danych skrócona do „Dunajec”" },
  "MKP Szlachta": { terc: "2213072", zrodlo: "Szlachta (gm. Osieczna, pow. starogardzki)" },
};

// Ręczne poprawki jednostki (gdy grupa obejmuje kilka jednostek, a gmina leży w podokręgu spoza tej grupy).
const RECZNE_JEDN: Record<string, { jedn: string; zrodlo: string }> = {
  "Jordan Jordanów": { jedn: "MZPN/Podhale", zrodlo: "potwierdzone: rezerwy Jordan II Jordanów grają w klasie B Podhale I 2026/27 (PPN Podhale) — https://regiowyniki.pl/kalendarz/Pilka_Nozna/2026/2027/Malopolskie/Klasa_B/Podhale_I/; pierwszy zespół w okręgówce Limanowa-Podhale" },
};

type Klub = { nazwa: string; miasto: string; woj: string; poz: number; liga: string; sciezki: string[] };
const kluby = new Map<string, Klub>();
const dzieci = new Map<string, Set<string>>();
for (const sc of SCIEZKI) {
  const wj = wojSciezki(sc.nazwa);
  sc.ligi.forEach((l, i) => {
    if (sc.ligi[i + 1]) { const d = dzieci.get(l.nazwa) ?? new Set<string>(); d.add(sc.ligi[i + 1].nazwa); dzieci.set(l.nazwa, d); }
    for (const k of l.kluby ?? []) {
      const woj = i >= 4 ? wj : wojKlubu(k);
      const x = kluby.get(k.nazwa) ?? { nazwa: k.nazwa, miasto: k.miasto, woj: woj ?? "", poz: i + 1, liga: l.nazwa, sciezki: [] };
      if (!x.sciezki.includes(sc.nazwa)) x.sciezki.push(sc.nazwa);
      if (woj && !x.woj) x.woj = woj;
      kluby.set(k.nazwa, x);
    }
  });
}
// rodzic grupy (od IV ligi w dół każda grupa ma w danych dokładnie jedną ligę nadrzędną)
const rodzic = new Map<string, string>();
for (const sc of SCIEZKI) sc.ligi.forEach((l, i) => { if (i >= 5) rodzic.set(l.nazwa, sc.ligi[i - 1].nazwa); });
const sciezkiLigi = new Map<string, string[]>();
for (const sc of SCIEZKI) for (const l of sc.ligi) { const a = sciezkiLigi.get(l.nazwa) ?? []; if (!a.includes(sc.nazwa)) a.push(sc.nazwa); sciezkiLigi.set(l.nazwa, a); }

/** Najdrobniejsze jednostki (PPN zamiast OZPN w Małopolsce). */
function rozwin(p: PodzialZpn, ids: string[]): string[] {
  const out = new Set<string>();
  for (const id of ids) { const pod = p.jednostki.filter((j) => j.nad === id); if (pod.length) pod.forEach((j) => out.add(j.id)); else out.add(id); }
  return [...out];
}
const najdrobniejsze = (p: PodzialZpn) => p.jednostki.filter((j) => !p.jednostki.some((x) => x.nad === j.id)).map((j) => j.id);

type Wynik = { k: Klub; terc: string; zr: string; jedn: string; skad: string; uwagi: string[] };
const wyniki = new Map<string, Wynik>();
const uwagiGlobalne: string[] = [];

// ——— 1. gmina ———
function wybierzGmine(k: Klub, preferowana?: (terc: string) => boolean): { terc: string; zr: string; uwagi: string[] } | null {
  const r = RECZNE[k.nazwa];
  if (r) return { terc: r.terc, zr: "ręcznie", uwagi: [r.zrodlo] };
  const g = geo.kluby[`${k.nazwa}|${k.miasto}`];
  if (!g || !g.kand.length) return null;
  const wWoj = g.kand.filter((c) => c.woj === k.woj && c.zr !== "najblizsza");
  if (preferowana) { const p = wWoj.find((c) => preferowana(c.terc)); if (p) return { terc: p.terc, zr: p.zr, uwagi: p !== wWoj[0] ? ["stadion daleko od miejscowości — gmina wg miejscowości (zgodna z grupą)"] : [] }; }
  if (wWoj.length) return { terc: wWoj[0].terc, zr: wWoj[0].zr, uwagi: [] };
  const najb = g.kand.find((c) => c.zr === "najblizsza");
  const obce = g.kand.filter((c) => c.zr !== "najblizsza");
  if (obce.length) return { terc: obce[0].terc, zr: obce[0].zr, uwagi: [`gmina w woj. ${obce[0].woj} — klub gra w ZPN woj. ${k.woj} (wg źródła)`] };
  return najb ? { terc: najb.terc, zr: "najbliższa", uwagi: ["położenie niepewne — najbliższa gmina województwa"] } : null;
}

for (const k of kluby.values()) {
  const g = wybierzGmine(k);
  if (!g) { uwagiGlobalne.push(`BRAK GMINY: ${k.nazwa} (${k.miasto})`); continue; }
  wyniki.set(k.nazwa, { k, terc: g.terc, zr: g.zr, jedn: "", skad: "", uwagi: g.uwagi });
}

// ——— 2. jednostki wskazane nazwą grupy ———
const tokeny = (k: Klub): string[] => {
  const p = podzialWoj(k.woj); if (!p || k.poz < 5) return [];
  // grupa bez jednostki w nazwie (np. „Klasa A — łódzka (gr. VII)”) należy do jednostki ligi nadrzędnej (okręgówki), do której awansuje
  let liga: string | undefined = k.liga; let t: string[] = [];
  for (let i = 0; i < 4 && liga; i++) {
    t = jednostkiZNazwy(k.woj, liga, sciezkiLigi.get(liga) ?? []); if (t.length) break;
    const r = rodzic.get(liga); if (!r || !["OKR", "A", "B", "C"].includes(rodzajLigi(r) ?? "")) break; liga = r;
  }
  return t.length ? rozwin(p, t) : [];
};
function wiekszosci(): { gm: Map<string, Map<string, number>>; pw: Map<string, Map<string, number>> } {
  const gm = new Map<string, Map<string, number>>(), pw = new Map<string, Map<string, number>>();
  for (const w of wyniki.values()) {
    const t = tokeny(w.k); if (t.length !== 1) continue;
    const dod = (m: Map<string, Map<string, number>>, kl: string) => { const x = m.get(kl) ?? new Map<string, number>(); x.set(t[0], (x.get(t[0]) ?? 0) + 1); m.set(kl, x); };
    dod(gm, `${w.k.woj}|${w.terc}`); dod(pw, `${w.k.woj}|${w.terc.slice(0, 4)}`);
  }
  return { gm, pw };
}
const najczestsza = (m: Map<string, number> | undefined, dozw?: string[]) => {
  if (!m) return null; let best: [string, number] | null = null;
  for (const [j, n] of m) if ((!dozw || dozw.includes(j)) && (!best || n > best[1] || (n === best[1] && j < best[0]))) best = [j, n];
  return best?.[0] ?? null;
};
let W = wiekszosci();
// geokodowanie: stadion w innej gminie niż miejscowość — wybierz kandydata zgodnego z grupą klubu (pass 2)
let poprawionePolozenie = 0;
for (const w of wyniki.values()) {
  const t = tokeny(w.k); if (t.length !== 1 || RECZNE[w.k.nazwa]) continue;
  if (najczestsza(W.gm.get(`${w.k.woj}|${w.terc}`)) === t[0]) continue;
  const g = wybierzGmine(w.k, (terc) => najczestsza(W.gm.get(`${w.k.woj}|${terc}`)) === t[0]);
  if (g && g.terc !== w.terc) { w.terc = g.terc; w.zr = g.zr; w.uwagi.push(...g.uwagi); poprawionePolozenie++; }
}
W = wiekszosci();

// ——— 3. jednostka każdego klubu ———
const wsp = (terc: string) => terc; void wsp;
for (const w of wyniki.values()) {
  const p = podzialWoj(w.k.woj);
  if (!p) { w.jedn = ""; w.skad = "brak ZPN"; continue; }
  const rj = RECZNE_JEDN[w.k.nazwa];
  if (rj) { w.jedn = rj.jedn; w.skad = "ręcznie"; w.uwagi.push(rj.zrodlo); continue; }
  const t = tokeny(w.k);
  if (t.length === 1) {
    w.jedn = t[0]; w.skad = "grupa";
    const gmJ = najczestsza(W.gm.get(`${w.k.woj}|${w.terc}`));
    if (gmJ && gmJ !== t[0]) w.uwagi.push(`gmina należy w większości do ${gmJ.split("/")[1]} — klub gra w grupie ${t[0].split("/")[1]} (wg źródła)`);
    continue;
  }
  const dozw = t.length ? t : najdrobniejsze(p);
  if (dozw.length === 1) { w.jedn = dozw[0]; w.skad = p.bezPodokregow ? "ZPN bez podokręgów" : "grupa"; continue; }
  const zGminy = najczestsza(W.gm.get(`${w.k.woj}|${w.terc}`), dozw);
  if (zGminy) { w.jedn = zGminy; w.skad = "gmina"; continue; }
  const dekl = jednostkaDeklarowana(w.terc, dozw);
  if (dekl) { w.jedn = dekl; w.skad = "terytorium ZPN"; continue; }
  const zPowiatu = najczestsza(W.pw.get(`${w.k.woj}|${w.terc.slice(0, 4)}`), dozw);
  if (zPowiatu) { w.jedn = zPowiatu; w.skad = "powiat"; continue; }
  w.skad = "sąsiedztwo"; w.jedn = "";
}
// sąsiedztwo: powiaty bez klubów niższych klas — jednostka najczęstsza wśród klubów z sąsiednich powiatów (TERC wg kolejności) albo pierwsza
for (const w of wyniki.values()) {
  if (w.jedn) continue;
  const p = podzialWoj(w.k.woj)!;
  const t = tokeny(w.k); const dozw = t.length ? t : najdrobniejsze(p);
  const licz = new Map<string, number>();
  for (const x of wyniki.values()) if (x.jedn && x.k.woj === w.k.woj && dozw.includes(x.jedn) && x.k.miasto === w.k.miasto) licz.set(x.jedn, (licz.get(x.jedn) ?? 0) + 3);
  for (const x of wyniki.values()) if (x.jedn && x.k.woj === w.k.woj && dozw.includes(x.jedn) && x.terc.slice(0, 4) === w.terc.slice(0, 4)) licz.set(x.jedn, (licz.get(x.jedn) ?? 0) + 1);
  w.jedn = najczestsza(licz, dozw) ?? dozw[0];
  w.uwagi.push("jednostka z sąsiedztwa (brak klubów niższych klas w powiecie)");
}
// rezerwy: jak pierwsza drużyna, chyba że źródło (grupa) mówi inaczej
const pierwsza = (n: string) => n.replace(/\s+(II|III|IV)(?=\s|$)/, "");
let rezerwyRozne = 0;
for (const w of wyniki.values()) {
  const n1 = pierwsza(w.k.nazwa); if (n1 === w.k.nazwa) continue;
  const p1 = wyniki.get(n1); if (!p1) continue;
  if (p1.jedn !== w.jedn) {
    if (w.skad === "grupa") { w.uwagi.push(`rezerwy grają w innej jednostce niż pierwszy zespół (${p1.jedn.split("/")[1]}) — wg źródła`); rezerwyRozne++; }
    else { w.jedn = p1.jedn; w.skad = "pierwszy zespół"; }
  }
}

// ——— 4. zapis ———
const slug = (w: string) => w.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L").replace(/[^a-zA-Z]+/g, "_").toLowerCase();
const pliki: string[] = [];
const statystyki: string[] = [];
for (const p of PODZIAL_ZPN) {
  const lista = [...wyniki.values()].filter((w) => w.k.woj === p.woj).sort((a, b) => a.k.nazwa.localeCompare(b.k.nazwa, "pl"));
  const jIdx = new Map(p.jednostki.map((j, i) => [j.id, i] as const));
  const gminy: Record<string, string> = {}, powiaty: Record<string, string> = {};
  for (const w of lista) { gminy[w.terc] = geo.gminy[w.terc] ?? "?"; powiaty[w.terc.slice(0, 4)] = geo.powiaty[w.terc.slice(0, 4)] ?? "?"; }
  // terytorium: powiat → jednostka (większość klubów wszystkich szczebli), gminy-wyjątki
  const powJ = new Map<string, Map<string, number>>(), gmJ = new Map<string, Map<string, number>>();
  for (const w of lista) for (const [m, kl] of [[powJ, w.terc.slice(0, 4)], [gmJ, w.terc]] as const) { const x = m.get(kl) ?? new Map<string, number>(); x.set(w.jedn, (x.get(w.jedn) ?? 0) + 1); m.set(kl, x); }
  const teryt: Record<string, string[]> = {};
  for (const [pw, m] of powJ) { const j = najczestsza(m)!; (teryt[j] ??= []).push(pw); }
  const wyjatkiGmin: Record<string, string> = {};
  for (const [gm, m] of gmJ) { const j = najczestsza(m)!; const pj = najczestsza(powJ.get(gm.slice(0, 4))); if (j !== pj) wyjatkiGmin[gm] = j; }
  const dane = {
    j: p.jednostki.map((j) => j.id),
    g: gminy, p: powiaty,
    t: Object.fromEntries(Object.entries(teryt).map(([j, l]) => [j, l.sort()])),
    w: wyjatkiGmin,
    // klub → [terc, indeks jednostki, skąd, uwagi]
    k: Object.fromEntries(lista.map((w) => [w.k.nazwa, [w.terc, jIdx.get(w.jedn) ?? 0, w.skad, ...(w.uwagi.length ? [w.uwagi.join("; ")] : [])]])),
  };
  const plik = `${slug(p.woj)}.ts`;
  pliki.push(plik);
  writeFileSync(join(WYJ, plik), `// WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — nie edytować ręcznie (zmiany: src/data/przynaleznosc/podzial.ts,\n` +
    `// RECZNE w scripts/przynaleznosc/buduj.ts). ${p.nazwa}: ${lista.length} klubów. Gminy/powiaty: PRG/TERYT (GUGiK), położenie: OSM.\n` +
    `// Format (JSON w napisie — parsowany leniwie przy pierwszym użyciu): j — jednostki, g — gminy TERC→nazwa, p — powiaty,\n` +
    `// t — powiaty jednostek (większość klubów), w — gminy-wyjątki (inna jednostka niż reszta powiatu), k — klub → [TERC, jednostka, źródło, uwagi].\n` +
    `export const DANE = ${JSON.stringify(JSON.stringify(dane))};\n`);
  const ile = new Map<string, number>(); for (const w of lista) ile.set(w.jedn, (ile.get(w.jedn) ?? 0) + 1);
  statystyki.push(`${p.skrot.padEnd(18)} ${String(lista.length).padStart(4)}  ` + p.jednostki.filter((j) => ile.get(j.id)).map((j) => `${j.id.split("/")[1]} ${ile.get(j.id)}`).join(", "));
}
// dane wszystkich ZPN — osobna część paczki (import() w index.ts), nie ma jej w paczce startowej (scripts/paczka/graf.mjs)
writeFileSync(join(WYJ, "wszystkie.ts"), `// WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — dane wszystkich 16 ZPN w jednej części ładowanej leniwie (import()).\n` +
  pliki.map((f, i) => `import { DANE as D${i} } from "./${f.replace(/\.ts$/, "")}";`).join("\n") + "\n" +
  `export const SUROWE: Record<string, string> = { ${PODZIAL_ZPN.map((p, i) => `${JSON.stringify(p.woj)}: D${i}`).join(", ")} };\n`);
writeFileSync(join(WYJ, "index.ts"), `// WYGENEROWANE: npx tsx scripts/przynaleznosc/buduj.ts — rejestr danych przynależności terytorialnej klubów (16 ZPN).\n` +
  `// Dane (wszystkie.ts) są OSOBNĄ częścią paczki ładowaną przez import() — nie ma ich w paczce startowej. Gra czeka na\n` +
  `// wczytajPrzynaleznosc() przed nową grą / wczytaniem zapisu (App.tsx, ui/zapis.ts); w node (narzędzia, testy) dane\n` +
  `// wczytują się synchronicznie przy pierwszym użyciu. Każde województwo to napis JSON parsowany dopiero przy pierwszym użyciu.\n` +
  `export { PODZIAL_ZPN, podzialWoj, jednostkaZpn, jednostkiZNazwy, rodzajLigi } from "./podzial";\n` +
  `export type { PodzialZpn, JednostkaZpn, RegulaNazwy, RodzajLigi, TypJednostki } from "./podzial";\n` +
  `export interface DanePrzynaleznosciWoj { j: string[]; g: Record<string, string>; p: Record<string, string>; t: Record<string, string[]>; w: Record<string, string>; k: Record<string, [string, number, string, string?]> }\n` +
  `declare const module: { require?: (p: string) => { SUROWE: Record<string, string> } } | undefined;\n` +
  `let SUROWE: Record<string, string> | null = null;\n` +
  `let obietnica: Promise<void> | null = null;\n` +
  `/** Wczytuje dane (raz); bezpieczne do wielokrotnego wołania. */\n` +
  `export function wczytajPrzynaleznosc(): Promise<void> {\n` +
  `  if (SUROWE) return Promise.resolve();\n` +
  `  return (obietnica ??= import("./wszystkie").then((m) => { SUROWE ??= m.SUROWE; }, (e) => { obietnica = null; throw e; }));\n` +
  `}\n` +
  `export const przynaleznoscWczytana = () => SUROWE !== null;\n` +
  `function surowe(): Record<string, string> {\n` +
  `  if (SUROWE) return SUROWE;\n` +
  `  // node (tsx: narzędzia, testy-gry, strażnik): wczytanie synchroniczne; module.require nie jest widoczne dla Metro (bez dołączania do paczki startowej)\n` +
  `  const wymagaj = typeof module !== "undefined" ? (module as unknown as { require?: (p: string) => { SUROWE: Record<string, string> } }).require : undefined;\n` +
  `  if (typeof wymagaj === "function") return (SUROWE = wymagaj.call(module, "./wszystkie").SUROWE);\n` +
  `  throw new Error("Dane przynależności nie są jeszcze wczytane (wczytajPrzynaleznosc).");\n` +
  `}\n` +
  `const cache = new Map<string, DanePrzynaleznosciWoj>();\n` +
  `/** Dane przynależności klubów województwa (leniwie). */\n` +
  `export function danePrzynaleznosci(woj: string): DanePrzynaleznosciWoj | undefined {\n` +
  `  let d = cache.get(woj); if (d) return d;\n  const s = surowe()[woj]; if (!s) return undefined;\n  d = JSON.parse(s) as DanePrzynaleznosciWoj; cache.set(woj, d); return d;\n}\n` +
  `export const WOJ_PRZYNALEZNOSCI: string[] = [${PODZIAL_ZPN.map((p) => JSON.stringify(p.woj)).join(", ")}];\n` +
  `export const WOJ_Z_TERC: Record<string, string> = ${JSON.stringify(WOJ_TERC)};\n`);

const sk = new Map<string, number>(); for (const w of wyniki.values()) sk.set(w.skad, (sk.get(w.skad) ?? 0) + 1);
const zUwagami = [...wyniki.values()].filter((w) => w.uwagi.length);
console.log(`klubów ${wyniki.size}/${kluby.size}; źródło jednostki: ${[...sk].map(([a, b]) => `${a} ${b}`).join(", ")}`);
console.log(`poprawione położenie (stadion ↔ miejscowość): ${poprawionePolozenie}; rezerwy w innej jednostce niż I zespół (wg źródła): ${rezerwyRozne}; z uwagami: ${zUwagami.length}`);
for (const s of statystyki) console.log(s);
for (const u of uwagiGlobalne) console.log(u);
if (process.argv.includes("--sprawdz")) for (const w of zUwagami) console.log(`  ${w.k.woj} | ${w.k.nazwa} | ${w.k.liga} | ${w.jedn} | ${geo.gminy[w.terc]} (${geo.powiaty[w.terc.slice(0, 4)]}) | ${w.uwagi.join("; ")}`);
void rodzajLigi; void WOJ_TERC;
