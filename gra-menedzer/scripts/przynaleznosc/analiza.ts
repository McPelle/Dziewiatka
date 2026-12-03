// Analiza przynależności terytorialnej klubów (generatorPrzynaleznosci) — cel: 0 niezgodności.
// 1) Każdy klub z danych 2026/27 (16 województw): ZPN, podokręg, gmina; linia lig od Ekstraklasy do najniższej klasy:
//    ścieżka skrajna W DÓŁ (spadki do najniższej klasy podokręgu) i W GÓRĘ (awanse do 3. Ligi) — każda liga musi być
//    z województwa klubu, obejmować jego podokręg (nazwa grupy i skład), istnieć w danych (brak grupy = niezgodność),
//    a wybór grupy musi być jednoznaczny (gmina/powiat/położenie, nie „pierwsza z listy”).
// 2) Symulacja 5 sezonów silnikiem (nowySezon) na ścieżkach wszystkich województw: żaden klub nie zmienia województwa
//    ani podokręgu, a każdy klub IV ligi i niżej gra w grupie ze swojej linii.
// Użycie: npx tsx scripts/przynaleznosc/analiza.ts [--bez-symulacji] [--sezony 5] [--sciezek N] [--woj małopolskie]
//         [--zapisz-linie plik.json] [--porownaj-z plik.json] [--wyj katalog]
import * as fs from "fs";
import * as path from "path";
import { SCIEZKI } from "../../src/data/sciezki";
import { PODZIAL_ZPN, podzialWoj, jednostkaZpn, jednostkiZNazwy, WOJ_PRZYNALEZNOSCI } from "../../src/data/przynaleznosc";
import { grupaIIILigi } from "../../src/engine/generatorAwansowSpadkow";
import {
  liniaKlubu, przynaleznoscKlubu, wszystkieKlubyDanych, jednostkiLigi, wojLigiDanych, poziomLigi, najnizszaLiga, docelowaLiga, opisPrzynaleznosci,
} from "../../src/engine/generatorPrzynaleznosci";
import { wojSciezki, wojKlubu } from "../../src/engine/regiony";
import { nowaGra, tabelaLigi } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import type { StanGry } from "../../src/engine/types";

const arg = (n: string) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : undefined; };
const BEZ_SYM = process.argv.includes("--bez-symulacji");
const SEZONY = Number(arg("--sezony") ?? 5);
const SCIEZEK = Number(arg("--sciezek") ?? 0);
const TYLKO_WOJ = arg("--woj");
const WYJ = arg("--wyj");

type Blad = { woj: string; rodzaj: string; opis: string };
const bledy: Blad[] = [];
const blad = (woj: string, rodzaj: string, opis: string) => bledy.push({ woj, rodzaj, opis });
const sciezkiLigi = new Map<string, string[]>();
for (const sc of SCIEZKI) for (const l of sc.ligi) { const a = sciezkiLigi.get(l.nazwa) ?? []; if (!a.includes(sc.nazwa)) a.push(sc.nazwa); sciezkiLigi.set(l.nazwa, a); }
const rozwin = (woj: string, ids: string[]) => { const p = podzialWoj(woj)!; const out = new Set<string>(); for (const id of ids) { const pod = p.jednostki.filter((j) => j.nad === id); if (pod.length) pod.forEach((j) => out.add(j.id)); else out.add(id); } return out; };

// ——— 1) kluby z danych: przynależność + ścieżki skrajne ———
const kluby = wszystkieKlubyDanych().filter((k) => !TYLKO_WOJ || k.woj === TYLKO_WOJ);
const linieTeraz: Record<string, string[]> = {};
const wybory = new Map<string, number>();
let wirtualnych = 0;
const wirtualne = new Map<string, number>(), spodInnej = new Map<string, number>();
for (const k of kluby) {
  const p = przynaleznoscKlubu(k);
  if (!p) { blad(k.woj, "brak przynależności", k.nazwa); continue; }
  const pz = podzialWoj(p.woj);
  if (!pz || !pz.jednostki.some((j) => j.id === p.jednostka)) { blad(k.woj, "jednostka spoza ZPN", `${k.nazwa}: ${p.jednostka}`); continue; }
  if (!p.terc || !p.gmina || !p.powiat) blad(k.woj, "brak gminy/powiatu", k.nazwa);
  const l = liniaKlubu(k)!;
  linieTeraz[k.nazwa] = l.map((x) => x.nazwa);
  const jedn = rozwin(p.woj, [p.jednostka]);
  if (l[k.poziom - 1]?.nazwa !== k.liga) blad(k.woj, "linia omija ligę klubu", `${k.nazwa}: ${k.liga} ≠ ${l[k.poziom - 1]?.nazwa}`);
  for (const x of l) {
    wybory.set(x.powod, (wybory.get(x.powod) ?? 0) + 1);
    const kier = x.poziom < k.poziom ? "awans" : x.poziom > k.poziom ? "spadek" : "liga";
    // grupa wirtualna: klasa podokręgu, której gra nie ma w danych (np. klasa A PPN Wadowice) — klub schodzi do SWOJEJ klasy
    // poza symulacją, nigdy do obcej grupy; nie jest to niezgodność, tylko luka danych (lista w raporcie)
    if (!x.wGrze) { wirtualnych++; const kl = `${p.woj} | ${x.nazwa}`; wirtualne.set(kl, (wirtualne.get(kl) ?? 0) + 1); continue; }
    if (x.powod.startsWith("grupa jednostki spod innej")) { const kl = `${p.woj} | ${x.nazwa}`; spodInnej.set(kl, (spodInnej.get(kl) ?? 0) + 1); }
    if (x.poziom === 4) { const g = grupaIIILigi(p.woj); const rz = ["", "I", "II", "III", "IV"][Number(g)] ?? String(g); if (g && !new RegExp(`gr(upa)?\\.? ?(${g}|${rz})(?![IVX\\d])`, "i").test(x.nazwa)) blad(k.woj, "obca grupa 3. Ligi", `${k.nazwa}: ${x.nazwa} (woj. ${p.woj} → gr. ${g})`); }
    if (x.poziom < 5) continue;
    const wl = wojLigiDanych(x.nazwa);
    if (wl !== p.woj) { blad(k.woj, "obce województwo", `${k.nazwa} (${p.woj}) — ${kier}: ${x.nazwa} (${wl})`); continue; }
    const S = jednostkiLigi(x.nazwa);
    if (![...jedn].some((j) => S.includes(j))) blad(k.woj, "obcy podokręg", `${k.nazwa} (${p.podokreg}) — ${kier}: ${x.nazwa}`);
    const tok = rozwin(p.woj, jednostkiZNazwy(p.woj, x.nazwa, sciezkiLigi.get(x.nazwa) ?? []));
    // w górę linia biegnie po realnych awansach z danych (np. A Rzeszów III (Mielec) → okręgowa Stalowa Wola — uchwała Podokręgu
    // Rzeszów); w dół grupa musi być grupą jednostki klubu
    if (kier === "spadek" && tok.size && ![...jedn].some((j) => tok.has(j))) blad(k.woj, "obcy podokręg (nazwa grupy)", `${k.nazwa} (${p.podokreg}) — ${kier}: ${x.nazwa}`);
    if (x.powod === "pierwsza grupa jednostki") blad(k.woj, "niejednoznaczność", `${k.nazwa} (${p.podokreg}) — ${kier}: ${x.nazwa}`);
  }
  // awans do 3. Ligi: linia musi dojść do grupy 3. Ligi jego województwa
  if (!l[3]) blad(k.woj, "brak drogi do 3. Ligi", k.nazwa);
  const naj = najnizszaLiga(k);
  if (naj && naj.poziom < k.poziom) blad(k.woj, "najniższa klasa nad ligą klubu", k.nazwa);
}

// porównanie z poprzednim przypisaniem (stary algorytm regiony.ts → linie zapisane przed integracją)
let poprawione = 0; const przyklady: string[] = [];
const porownaj = arg("--porownaj-z");
if (porownaj && fs.existsSync(porownaj)) {
  const stare = JSON.parse(fs.readFileSync(porownaj, "utf8")) as Record<string, string[]>;
  for (const [n, l] of Object.entries(linieTeraz)) {
    const s = stare[n]; if (!s) continue;
    const k = kluby.find((x) => x.nazwa === n)!;
    const rozne = l.map((x, i) => (i >= k.poziom && x !== s[i] ? i : -1)).filter((i) => i >= 0);
    if (rozne.length) { poprawione++; if (przyklady.length < 400) przyklady.push(`${k.woj} | ${n} (${przynaleznoscKlubu(k)!.podokreg}) | poz. ${rozne[0] + 1}: było „${s[rozne[0]] ?? "—"}” → jest „${l[rozne[0]]}”`); }
  }
}
const zapisz = arg("--zapisz-linie");
if (zapisz) fs.writeFileSync(zapisz, JSON.stringify(linieTeraz));

// ——— 2) symulacja 5 sezonów ———
function mulberry32(a: number) { return () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
let symSciezek = 0, symKlubow = 0;
function symuluj(scNazwa: string, ziarno: number) {
  const sc = SCIEZKI.find((x) => x.nazwa === scNazwa)!;
  const woj = wojSciezki(sc.nazwa) ?? "?";
  const orygR = Math.random; const rnd = mulberry32(ziarno); Math.random = rnd;
  const log = console.log, warn = console.warn; console.log = () => {}; console.warn = () => {};
  const start = new Map<string, { woj?: string; jedn: string }>();
  try {
    const s: StanGry = nowaGra("Analiza przynależności", sc);
    rozpocznijKariere(s, s.ligi[s.ligi.length - 1].kluby[0]);
    for (let se = 0; se <= SEZONY; se++) {
      for (const l of s.ligi) for (const id of l.kluby) {
        const k = s.kluby[id]; const p = przynaleznoscKlubu(k);
        if (!p) { if (l.poziom >= 5) blad(woj, "symulacja: brak przynależności", `${sc.nazwa} s${se}: ${k.nazwa} w ${l.nazwa}`); continue; }
        const st = start.get(id);
        if (!st) start.set(id, { woj: wojKlubu(k), jedn: p.jednostka });
        else {
          if (st.jedn !== p.jednostka) blad(woj, "symulacja: zmiana podokręgu", `${sc.nazwa} s${se}: ${k.nazwa} ${st.jedn} → ${p.jednostka}`);
          if (st.woj !== wojKlubu(k)) blad(woj, "symulacja: zmiana województwa", `${sc.nazwa} s${se}: ${k.nazwa} ${st.woj} → ${wojKlubu(k)}`);
        }
        if (l.poziom >= 4 && poziomLigi(l.nazwa)) {
          const d = docelowaLiga(k, l.poziom);
          if (d?.nazwa !== l.nazwa) blad(woj, "symulacja: klub poza swoją grupą", `${sc.nazwa} s${se}: ${k.nazwa} (${p.podokreg}) gra w ${l.nazwa}, linia: ${d?.nazwa ?? "—"}`);
        }
      }
      if (se === SEZONY) break;
      const porz = s.ligi.map((l) => { const r = [...l.kluby]; for (let i = r.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [r[i], r[j]] = [r[j], r[i]]; } return r; });
      s.ligi.forEach((l, li) => { const rank = new Map(porz[li].map((id, k) => [id, k])); l.wyniki = l.terminarz.map((k) => k.map(([dom, gosc]) => (rank.get(dom)! < rank.get(gosc)! ? { dom, gosc, gd: 2, gg: 0 } : { dom, gosc, gd: 0, gg: 2 }))); });
      s.kolejka = Math.max(...s.ligi.map((l) => l.terminarz.length)); s.koniecSezonu = true; s.zwolniony = false;
      void tabelaLigi;
      nowySezon(s);
    }
    symKlubow += start.size;
  } catch (e) { blad(woj, "symulacja: wyjątek", `${sc.nazwa}: ${(e as Error).stack?.slice(0, 300)}`); }
  finally { Math.random = orygR; console.log = log; console.warn = warn; }
  symSciezek++;
}
if (!BEZ_SYM) {
  for (const woj of WOJ_PRZYNALEZNOSCI) {
    if (TYLKO_WOJ && woj !== TYLKO_WOJ) continue;
    const sc = SCIEZKI.filter((x) => wojSciezki(x.nazwa) === woj);
    const wyb = !SCIEZEK || SCIEZEK >= sc.length ? sc : [...new Set(Array.from({ length: SCIEZEK }, (_, k) => Math.floor((k * sc.length) / SCIEZEK)))].map((k) => sc[k]);
    const t0 = Date.now(); const b0 = bledy.length;
    wyb.forEach((x, k) => symuluj(x.nazwa, 7000 + k * 17 + woj.length));
    process.stderr.write(`  symulacja ${woj}: ${wyb.length} ścieżek × ${SEZONY} sezonów — ${((Date.now() - t0) / 1000).toFixed(1)} s, niezgodności ${bledy.length - b0}\n`);
  }
}

// ——— raport ———
const ileJ = new Map<string, number>();
for (const k of kluby) { const p = przynaleznoscKlubu(k); if (p) ileJ.set(p.jednostka, (ileJ.get(p.jednostka) ?? 0) + 1); }
const linie: string[] = [];
linie.push("ZPN                 klubów  podokręgi (kluby)");
for (const p of PODZIAL_ZPN) {
  if (TYLKO_WOJ && p.woj !== TYLKO_WOJ) continue;
  const j = p.jednostki.filter((x) => ileJ.get(x.id));
  linie.push(`${p.skrot.padEnd(20)}${String(j.reduce((a, x) => a + ileJ.get(x.id)!, 0)).padStart(6)}  ${j.map((x) => `${x.id.split("/")[1]} ${ileJ.get(x.id)}`).join(", ")}`);
}
const poWoj = new Map<string, Map<string, number>>();
for (const b of bledy) { const m = poWoj.get(b.woj) ?? new Map<string, number>(); m.set(b.rodzaj, (m.get(b.rodzaj) ?? 0) + 1); poWoj.set(b.woj, m); }
linie.push("", `Kluby z danych: ${kluby.length}; wybory grup na liniach: ${[...wybory].sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(", ")}`);
if (!BEZ_SYM) linie.push(`Symulacja: ${symSciezek} ścieżek × ${SEZONY} sezonów, ${symKlubow} klubów sprawdzonych co sezon`);
if (porownaj) linie.push(`Poprawione przypisania względem poprzedniego algorytmu (klubów z inną grupą na ≥1 szczeblu niżej): ${poprawione}`);
linie.push("", `Grupy wirtualne (klasa podokręgu spoza danych gry — klub gra w niej poza symulacją): ${wirtualnych} kroków linii`);
for (const [k, v] of [...wirtualne].sort()) linie.push(`  ${k}: ${v} klubów`);
linie.push(`Spadek do grupy własnej jednostki podległej innej lidze nadrzędnej: ${[...spodInnej.values()].reduce((a, b) => a + b, 0)} kroków linii (${spodInnej.size} grup)`);
linie.push("", "Niezgodności wg województw:");
for (const woj of WOJ_PRZYNALEZNOSCI) { if (TYLKO_WOJ && woj !== TYLKO_WOJ) continue; const m = poWoj.get(woj); linie.push(`  ${woj.padEnd(20)} ${m ? [...m].map(([k, v]) => `${k}: ${v}`).join(", ") : "0"}`); }
for (const [woj, m] of poWoj) if (!WOJ_PRZYNALEZNOSCI.includes(woj)) linie.push(`  ${woj.padEnd(20)} ${[...m].map(([k, v]) => `${k}: ${v}`).join(", ")}`);
const przyk = [["Kraków", "małopolskie"], ["Nowy Sącz", "małopolskie"], ["Tarnów", "małopolskie"], ["Katowice", "śląskie"], ["Łódź", "łódzkie"]].flatMap(([m, w]) => {
  const t = kluby.filter((k) => k.miasto === m && k.woj === w && k.poziom >= 5).sort((a, b) => a.poziom - b.poziom || a.nazwa.localeCompare(b.nazwa));
  return t.length ? [t[0], t[Math.floor(t.length / 2)]].filter((x, i, a) => a.indexOf(x) === i) : [];
});
linie.push("", "Przykłady (ścieżka skrajna w dół od ligi 2026/27):");
for (const k of przyk) { const l = liniaKlubu(k)!; linie.push(`  ${k.nazwa} — ${opisPrzynaleznosci(k)}`, `    ${l.slice(k.poziom - 1).map((x) => x.nazwa + (x.wGrze ? "" : " [wirtualna]")).join(" → ")}`); }
console.log(linie.join("\n"));
if (WYJ) {
  fs.mkdirSync(WYJ, { recursive: true });
  fs.writeFileSync(path.join(WYJ, "analiza.txt"), linie.join("\n") + "\n\n" + bledy.map((b) => `${b.woj} | ${b.rodzaj} | ${b.opis}`).join("\n") + (przyklady.length ? "\n\nPoprawione:\n" + przyklady.join("\n") : ""));
}
console.log(bledy.length ? `\n✗ NIEZGODNOŚCI (${bledy.length}):\n${bledy.slice(0, 40).map((b) => `  - ${b.woj} | ${b.rodzaj} | ${b.opis}`).join("\n")}` : "\n✓ 0 niezgodności");
process.exitCode = bledy.length ? 1 : 0;
void jednostkaZpn;
