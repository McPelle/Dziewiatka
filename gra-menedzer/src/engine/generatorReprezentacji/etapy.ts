// Etapy rozgrywek: tworzenie (prawdziwe dane 2026/27 + cykl UEFA/FIFA dla kolejnych sezonów), losowania, przejścia
// grupa → baraże → turniej finałowy, mecze towarzyskie w wolnych terminach okien FIFA i zgrupowania kadr.
import type { StanGry } from "../types";
import { ELITE_LEAGUE_U20, EURO2028_KOSZYKI, LN_BARAZE_2027, EURO2028_TERMINY, GOSPODARZE_EURO2028, KADRY, LN_CWIERCFINALISCI, ME_U21_2027_GRUPY, MECZE_2026, U21_GRUPA_E_START } from "./dane";
import { BEZ_SPARINGOW, KRAJE, mlodziezowaSila, silaKraju, wKraju } from "./kraje";
import { iso, kolejkiKolowe, losStaly, losujGrupy, miejsce, nowyMecz, nrIso, oknaSezonu, plusDni, szybkaGrupa, szybkaGrupaPkt, tabelaGrupy, zIso } from "./rozgrywki";
import type { Kat, MeczR, RodzajR, RozgrywkiR, StanReprezentacji, TypRozgrywek, ZgrupowanieR } from "./typy";
import type { Rng } from "../generatorWydarzen/los";
import { stadionRywala } from "../reprezentacjeZagraniczne";
import { awansGospodarzy, gospodarzMiniTurnieju, gospodarzeEdycji, nazwaZGospodarzem } from "../gospodarzeTurniejow/stan";
import { nazwaKraju } from "../generatorSwiataReprezentacji/kraje";

const UEFA = KRAJE.filter((k) => k.konf === "UEFA").map((k) => k.n);
/** Pary rozdzielane w losowaniach UEFA (decyzje Komitetu Wykonawczego UEFA dot. bezpieczeństwa). */
const ZAKAZANE: [string, string][] = [["Ukraina", "Białoruś"], ["Kosowo", "Serbia"], ["Kosowo", "Bośnia i Hercegowina"], ["Armenia", "Azerbejdżan"], ["Gibraltar", "Hiszpania"]];
const STADIONY_A = ["Stadion Narodowy, Warszawa", "Stadion Śląski, Chorzów", "Stadion Wrocław, Wrocław", "Stadion Miejski, Poznań", "Stadion Gdańsk, Gdańsk"];

export function rozgrywki(st: StanReprezentacji, o: { id: string; kat: Kat; typ: TypRozgrywek; rodzaj: RodzajR; rok: number; sezon: number; nazwa: string; skrot: string; grupy?: { nazwa: string; druzyny: string[] }[]; zasady: string[]; realne?: boolean; dywizja?: string; losowanie?: RozgrywkiR["losowanie"] }): RozgrywkiR {
  if (st.rozgrywki[o.id]) return st.rozgrywki[o.id];
  const r: RozgrywkiR = { mecze: [], stan: "plan", ...o, grupy: o.grupy ?? [] } as RozgrywkiR;
  r.polskaGrupa = r.grupy.find((g) => g.druzyny.includes("Polska"))?.nazwa;
  st.rozgrywki[o.id] = r; return r;
}

/** Miejsce meczu u siebie: kadra A — największe stadiony; młodzieżowe — stadiony klubów świata gry (szczebel centralny). */
function stadionPL(s: StanGry, kat: Kat, r: Rng): string {
  if (kat === "A") return r.wybierz(STADIONY_A);
  const kl = s.ligi.slice(0, kat === "U21" ? 2 : 4).flatMap((l) => l.kluby).map((id) => s.kluby[id]).filter((k) => k && k.stadion && !k.pozaLiga);
  const k = kl.length ? r.wybierz(kl) : null;
  if (!k) return "Stadion Miejski";
  const st0 = k.stadion.replace(/\s*\([^)]*\)/g, "").replace(/,\s*$/, "").trim();
  return st0.toLowerCase().includes(k.miasto.toLowerCase().slice(0, 4)) ? st0 : `${st0}, ${k.miasto}`;
}

/** Rywal sparingowy podobnej siły (bez krajów, z którymi gra nie układa sparingów). */
function rywalTowarzyski(r: Rng, kat: Kat, wyklucz: Set<string>, poza = false): string {
  const sPL = mlodziezowaSila("Polska", kat);
  const pula = KRAJE.filter((k) => k.n !== "Polska" && !wyklucz.has(k.n) && !BEZ_SPARINGOW.has(k.n) && (k.konf === "UEFA" || (poza && kat === "A")) && (k.koszyk ?? 1) <= 4);
  return r.wazone(pula, (k) => Math.exp(-Math.abs(mlodziezowaSila(k.n, kat) - sPL - 1) / 5))?.n ?? "Słowacja";
}

/** Mecze Polski bez zgrupowania → zgrupowania (mecze odległe o ≤ 9 dni w jednym zgrupowaniu). */
export function zgrupowaniaDla(st: StanReprezentacji, roz: RozgrywkiR) {
  const pl = roz.mecze.map((id) => st.mecze[id]).filter((m) => m && (m.dom === "Polska" || m.gosc === "Polska")).sort((a, b) => a.data.localeCompare(b.data));
  for (const m of pl) {
    if (st.zgrupowania.some((z) => z.mecze.includes(m.id))) continue;
    const bliskie = st.zgrupowania.find((z) => z.kat === m.kat && !z.zakonczone && Math.abs(nrIso(m.data) - nrIso(z.do)) <= 9 && nrIso(m.data) >= nrIso(z.od) - 9);
    if (bliskie) { bliskie.mecze.push(m.id); if (m.data >= bliskie.do) bliskie.do = plusDni(m.data, 1); if (plusDni(m.data, -3) < bliskie.od && !bliskie.powolani) bliskie.od = plusDni(m.data, -3); continue; }
    const turniej = roz.typ === "turniej";
    const od = plusDni(m.data, turniej ? -10 : m.kat === "A" ? -4 : -3);
    const okno = oknaSezonu(zIso(m.data).getMonth() >= 6 ? zIso(m.data).getFullYear() : zIso(m.data).getFullYear() - 1).find((w) => m.data >= w.od && m.data <= w.do);
    const start = okno && !turniej && m.kat === "A" ? okno.od : od;
    st.zgrupowania.push({ id: `zg-${m.kat}-${m.data}`, kat: m.kat, od: start, do: plusDni(m.data, 1), ogloszenie: plusDni(start, m.kat === "A" ? -10 : -8), mecze: [m.id], obowiazkowe: !!okno || turniej,
      miejsce: m.dom === "Polska" ? m.miejsce : undefined });
  }
  st.zgrupowania.sort((a, b) => a.od.localeCompare(b.od));
}

function meczPL(st: StanReprezentacji, roz: RozgrywkiR, data: string, dom: string, gosc: string, faza: string, extra: Partial<MeczR> = {}): MeczR {
  // mecz domowy rywala bez podanego miejsca → prawdziwy stadion domowy jego kadry w tej kategorii (reprezentacjeZagraniczne; brak w źródłach → bez miejsca)
  const miejsceRywala = !extra.miejsce && !extra.neutralny && dom !== "Polska" ? stadionRywala(dom, roz.kat) : undefined;
  return nowyMecz(st, roz, { data, dom, gosc, faza, ...extra, ...(miejsceRywala ? { miejsce: miejsceRywala } : {}) });
}

// ——— Sezon 2026/27: prawdziwe dane ———
const ZASADY_LN = ["Dywizja B, grupa czterozespołowa, mecz i rewanż (6 kolejek, wrzesień–listopad 2026).", "1. miejsce — awans do Dywizji A; 2. — baraż o Dywizję A (marzec 2027); 3. — utrzymanie; 4. — baraż o utrzymanie z wiceliderem Dywizji C.",
  "Kartki: zawieszenie po 3. żółtej (i 5., 7.…); niezrealizowane żółte wygasają po fazie ligowej.", "Kadra meczowa: 23 zawodników, 5 zmian w 3 przerwach (+ przerwa).", "Miejsce w Lidze Narodów ustala koszyk w losowaniu eliminacji EURO 2028."];
const ZASADY_DYW: Record<string, string> = {
  A: "1. i 2. miejsce — ćwierćfinał (dwumecz, marzec 2027) i Final Four (czerwiec); dwie najsłabsze 3. drużyny i dwie najlepsze 4. — baraż o utrzymanie; dwie najsłabsze 4. — spadek do B.",
  B: "1. miejsce — awans do Dywizji A; 2. — baraż o Dywizję A (marzec 2027); 3. — utrzymanie; 4. — baraż o utrzymanie z wiceliderem Dywizji C.",
  C: "1. miejsce — awans do Dywizji B; 2. — baraż o Dywizję B z ostatnim zespołem Dywizji B; w edycji 2026/27 bez spadków z Dywizji C.",
  D: "Wszystkie drużyny Dywizji D awansują do Dywizji C (od 2028/29 trzy dywizje po 18 drużyn).",
};
const ZASADY_EURO = ["12 grup, mecz i rewanż: A–F po 4 drużyny (grają od września), G–L po 5 (od marca 2027, do listopada).", "Zwycięzcy ćwierćfinałów Ligi Narodów trafiają do różnych grup czterozespołowych; w grupie pięciozespołowej najwyżej jedna drużyna zajęta w marcu barażem LN lub ćwierćfinałem.",
  "Awans: zwycięzcy grup i 8 najlepszych drużyn z 2. miejsc; baraże (marzec 2028) o pozostałe miejsca; 2 miejsca zarezerwowane dla gospodarzy (Anglia, Szkocja, Walia, Irlandia) bez awansu.",
  "Kryteria: punkty → mecze bezpośrednie → bilans → bramki → bilans ogólny…; w rankingu drugich miejsc pomija się mecze z 5. drużyną.", "Żółte kartki: pauza po 3., 5., 7.…; wygasają po fazie grupowej.", "Turniej finałowy: 24 drużyny, kadry 26-osobowe."];

export function start2026(s: StanGry, st: StanReprezentacji) {
  const r = losStaly(s, "start2026");
  const byId = new Map(MECZE_2026.map((m) => [m[0], m]));
  const dodaj = (roz: RozgrywkiR, id: string, extra: Partial<MeczR> = {}) => {
    const x = byId.get(id)!; const [, , data, dom, gosc, miejsc, wynik, faza, sd, sg] = x;
    const m = nowyMecz(st, roz, { id, data, dom, gosc, faza, miejsce: miejsc || undefined, ...extra });
    if (wynik) { const [a, b] = wynik.split(":").map(Number); m.gd = a; m.gg = b; m.realny = true; m.sd = sd ? sd.split(", ").filter(Boolean) : undefined; m.sg = sg ? sg.split(", ").filter(Boolean) : undefined; delete m.gd; delete m.gg; (m as MeczR & { _real?: [number, number] })._real = [a, b]; }
    return m;
  };
  // A — Liga Narodów 2026/27, Dywizja B, grupa 4
  const ln = rozgrywki(st, { id: "ln2027", kat: "A", typ: "liga-narodow", rodzaj: "LN", rok: 2027, sezon: 2026, nazwa: "Liga Narodów UEFA 2026/27 — Dywizja B", skrot: "Liga Narodów", dywizja: "B", realne: true,
    grupy: [{ nazwa: "B4", druzyny: ["Szwecja", "Bośnia i Hercegowina", "Polska", "Rumunia"] }], zasady: ZASADY_LN, losowanie: { data: "2026-02-12", miejsce: "Bruksela", wykonane: true } });
  for (let i = 1; i <= 12; i++) dodaj(ln, `ln${i}`);
  st.ln = { dywizja: "B" };
  // losowanie eliminacji EURO 2028 (6.12.2026, Belfast)
  st.zadania.push({ data: "2026-12-06", typ: "los-euro", rok: 2028 });
  // U-21 — eliminacje ME U-21 2027, grupa E (stan po marcu 2026) + sparingi listopadowe + turniej (losowanie 26.11.2026)
  const u21 = rozgrywki(st, { id: "elu21-2027", kat: "U21", typ: "eliminacje", rodzaj: "EL_U21", rok: 2027, sezon: 2025, nazwa: "Eliminacje ME U-21 2027 — grupa E", skrot: "el. ME U-21", realne: true,
    grupy: [{ nazwa: "E", druzyny: U21_GRUPA_E_START.map((x) => x[0]) }], zasady: ["9 grup, mecz i rewanż (wrzesień 2025 – październik 2026).", "Awans: zwycięzcy grup i najlepsza drużyna z 2. miejsc (w rankingu bez meczów z 6. drużyną grupy); pozostali wiceliderzy — baraże (listopad 2026).", "Turniej finałowy: Serbia i Albania, 16.06–3.07.2027, 16 drużyn."] });
  u21.start = U21_GRUPA_E_START; u21.stan = "trwa";
  dodaj(u21, "u21e9"); dodaj(u21, "u21e10");
  const u21t = rozgrywki(st, { id: "tow-u21-2026", kat: "U21", typ: "towarzyskie", rodzaj: "TOW", rok: 2026, sezon: 2026, nazwa: "Mecze towarzyskie U-21 (listopad 2026)", skrot: "towarzyski", zasady: ["Mecze kontrolne w oknie FIFA (Pinatar Arena, Hiszpania)."], realne: true });
  dodaj(u21t, "u21t1", { neutralny: true }); dodaj(u21t, "u21t2", { neutralny: true });
  st.zadania.push({ data: "2026-11-26", typ: "los-me-u21", rok: 2027 });
  // U-20 — Elite League 2026/27
  const el = rozgrywki(st, { id: "el-u20-2027", kat: "U20", typ: "elite-league", rodzaj: "EL_U20", rok: 2027, sezon: 2026, nazwa: "Elite League U-20 2026/27", skrot: "Elite League", realne: true,
    grupy: [{ nazwa: "Elite League", druzyny: ELITE_LEAGUE_U20 }], zasady: ["8 federacji, każdy z każdym (jeden mecz), wrzesień 2026 – czerwiec 2027.", "Rozgrywki rozwojowe — bez awansów; tabela prestiżowa."] });
  for (const id of ["u20e1", "u20e2", "u20e3", "u20e4", "u20e5", "u20e6"]) dodaj(el, id, id === "u20e2" ? { neutralny: true } : {});
  meczPL(st, el, "2027-06-10", "Polska", "Szwajcaria", "Elite League U-20", { orient: true, miejsce: stadionPL(s, "U20", r) });
  // pozostałe mecze ligi (terminy z kolejek Polski; wyniki symulowane — w zrodla.md)
  meczeInnychEL(st, el, ["Portugalia", "Czechy", "Niemcy", "Rumunia", "Anglia", "Włochy", "Szwajcaria"], ["2026-09-26", "2026-09-29", "2026-11-13", "2026-11-17", "2027-03-26", "2027-03-30", "2027-06-10"], r);
  // U-19 — el. ME U-19 2027: runda 2 (liga B), grupa B7 w Polsce
  const u19 = rozgrywki(st, { id: "u19r2-2027", kat: "U19", typ: "eliminacje", rodzaj: "U19_R2", rok: 2027, sezon: 2026, nazwa: "Eliminacje ME U-19 2027 — runda 2, liga B (grupa B7)", skrot: "el. ME U-19", realne: true,
    grupy: [{ nazwa: "B7", druzyny: ["Polska", "Andora", "Luksemburg"] }], zasady: ["Runda 2 (listopad 2026): turniej w kraju gospodarza (Przeworsk, Leżajsk).", "Zwycięzca grupy ligi B awansuje do ligi A rundy 3 (marzec 2027); w rundzie 3 tylko zwycięzcy grup czterozespołowych jadą na ME U-19 (Czechy, lato 2027).", "Runda 1 (marzec 2026, Szkocja): 4. miejsce w grupie A2 → spadek do ligi B."] });
  for (const id of ["u19r1", "u19r2", "u19r3"]) dodaj(u19, id);
  // U-17 — Turniej Syrenki 2026 + el. ME U-17 2027, runda 1 (grupa 9, Anglia)
  const syr = rozgrywki(st, { id: "syrenka-2026", kat: "U17", typ: "turniej-towarzyski", rodzaj: "SYRENKA", rok: 2026, sezon: 2026, nazwa: "Turniej Syrenki 2026 (U-17)", skrot: "Syrenka", realne: true,
    grupy: [{ nazwa: "Syrenka", druzyny: ["Polska", "Czechy", "Irlandia", "Gruzja"] }], zasady: ["Międzynarodowy turniej U-17 na Mazowszu (Grodzisk Mazowiecki, Ząbki), wrzesień — każdy z każdym."] });
  for (const id of ["u17s1", "u17s2", "u17s3"]) dodaj(syr, id);
  meczPL(st, syr, "2026-09-25", "Irlandia", "Gruzja", "Turniej Syrenki 2026", { orient: true, neutralny: true }); meczPL(st, syr, "2026-09-27", "Czechy", "Gruzja", "Turniej Syrenki 2026", { orient: true, neutralny: true });
  meczPL(st, syr, "2026-09-30", "Czechy", "Irlandia", "Turniej Syrenki 2026", { orient: true, neutralny: true });
  const u17 = rozgrywki(st, { id: "u17r1-2027", kat: "U17", typ: "eliminacje", rodzaj: "U17_R1", rok: 2027, sezon: 2026, nazwa: "Eliminacje ME U-17 2027 — runda 1 (grupa 9)", skrot: "el. ME U-17", realne: true,
    grupy: [{ nazwa: "9", druzyny: ["Anglia", "Polska", "Ukraina", "Czarnogóra"] }], zasady: ["Runda 1 (23.09–17.11.2026): 14 grup turniejowych; dwie pierwsze drużyny → runda 2, liga A (wiosna 2027), pozostałe → liga B.", "Runda 2: zwycięzcy grup ligi A jadą na ME U-17 (Łotwa, 2027); turniej finałowy kwalifikuje na MŚ U-17 (Katar)."] });
  for (const id of ["u17r4", "u17r1", "u17r2", "u17r3", "u17r5", "u17r6"]) dodaj(u17, id, { neutralny: !byId.get(id)![3].includes("Anglia") });
  // wyniki meczów bez udziału Polski nieznane — ustawione zgodnie z rzeczywistą kolejnością (Anglia 1., Polska 2. → liga A rundy 2)
  for (const [id, a, b] of [["u17r4", 3, 0], ["u17r3", 0, 1], ["u17r6", 2, 0]] as [string, number, number][]) { const m = st.mecze[id] as MeczR & { _real?: [number, number] }; m._real = [a, b]; m.orient = true; }
  for (const roz of [ln, u21, u21t, el, u19, syr, u17]) { roz.stan = "trwa"; zgrupowaniaDla(st, roz); }
  zaplanujTowarzyskie(st, 2026);
}

/** Wynik realny ustawiony przy tworzeniu — ujawniany dopiero w dniu meczu (patrz studio: rozegrajDzien). */
export const wynikRealny = (m: MeczR) => (m as MeczR & { _real?: [number, number] })._real;

// ——— kolejne sezony: cykl UEFA/FIFA ———
export function zaplanujSezon(s: StanGry, st: StanReprezentacji, rJ: number) {
  if (rJ <= 2026) return;
  const r = losStaly(s, `sezon|${rJ}`);
  // A: Liga Narodów w latach parzystych (jesień), losowanie eliminacji w grudniu
  if (rJ % 2 === 0) {
    utworzLN(s, st, rJ, r);
    st.zadania.push({ data: `${rJ}-12-06`, typ: rJ % 4 === 2 ? "los-euro" : "los-ms", rok: rJ % 4 === 2 ? rJ + 2 : rJ + 2 });
  }
  // U-21: nowe eliminacje w latach nieparzystych (wrzesień), turniej w kolejnym nieparzystym
  if (rJ % 2 === 1) utworzElU21(s, st, rJ, r);
  utworzEliteLeague(s, st, rJ, r);
  utworzMiniTurniej(s, st, "U19", "U19_R2", rJ, r);
  utworzSyrenke(s, st, rJ, r);
  utworzMiniTurniej(s, st, "U17", "U17_R1", rJ, r);
  zaplanujTowarzyskie(st, rJ);
}

/** Zadania „towarzyskie” — 4 tygodnie przed każdym oknem (wolne terminy wypełniane sparingami). */
function zaplanujTowarzyskie(st: StanReprezentacji, rJ: number) {
  oknaSezonu(rJ).forEach((w, i) => { const d = plusDni(w.od, -28); if (!st.zadania.some((z) => z.typ === "tow" && z.data === d)) st.zadania.push({ data: d, typ: "tow", rok: rJ, arg: String(i) }); });
}

/** Liga Narodów od 2028/29 (koncepcja UEFA z 20.05.2026): 3 dywizje po 18 drużyn, 3 grupy po 6; 3 koszyki po 6, w grupie po 2 z koszyka.
 *  Każdy gra 6 meczów: dwumecz z drużyną z własnego koszyka + po jednym meczu z 4 pozostałymi (z każdego koszyka jeden u siebie, jeden na wyjeździe). */
const ZASADY_LN18: Record<string, string> = {
  A: "1. i 2. miejsce oraz dwie najlepsze 3. drużyny — ćwierćfinał (dwumecz w marcu) i Final Four (czerwiec); 4. i 5. — baraż o utrzymanie z 2./3. drużyną Dywizji B; 6. — spadek.",
  B: "1. miejsce — awans do Dywizji A; 2. i 3. — baraż o Dywizję A; 4. i 5. — baraż o utrzymanie z 2./3. drużyną Dywizji C; 6. — spadek.",
  C: "1. miejsce — awans do Dywizji B; 2. i 3. — baraż o Dywizję B (z 4./5. drużyną Dywizji B).",
};
function terminarzLN18(grupa: string[], kos: number[], r: Rng): [string, string][][] {
  // grupa: 6 drużyn, kos[i] — koszyk drużyny i (po dwie z każdego koszyka)
  const pary = [0, 1, 2].map((k) => grupa.filter((_, i) => kos[i] === k));
  const mecze: [string, string][] = [];
  for (const [a, b] of pary) { mecze.push([a, b], [b, a]); }
  for (let x = 0; x < 3; x++) for (let y = x + 1; y < 3; y++) {
    const [a1, a2] = pary[x], [b1, b2] = pary[y];
    mecze.push([a1, b1], [a2, b2], [b1, a2], [b2, a1]);
  }
  // 6 kolejek po 3 mecze (każdy gra raz w kolejce); dwumecz z tym samym rywalem nie w kolejnych kolejkach — przeszukiwanie z nawrotami
  const tas = r.tasuj(mecze);
  for (let proba = 0; proba < 50; proba++) {
    const rd: [string, string][][] = Array.from({ length: 6 }, () => []);
    const ukl = (i: number): boolean => {
      if (i === tas.length) return true;
      const [a, b] = tas[i];
      for (let k = 0; k < 6; k++) {
        if (rd[k].length >= 3 || rd[k].some(([x, y]) => x === a || y === a || x === b || y === b)) continue;
        if ([k - 1, k + 1].some((j) => rd[j]?.some(([x, y]) => (x === b && y === a)))) continue;
        rd[k].push(tas[i]); if (ukl(i + 1)) return true; rd[k].pop();
      }
      return false;
    };
    if (ukl(0)) return rd;
    tas.push(tas.shift()!);
  }
  return kolejkiKolowe(grupa.slice(0, 4), true, r); // awaryjnie (nie powinno się zdarzyć)
}

function utworzLN(s: StanGry, st: StanReprezentacji, rJ: number, r: Rng) {
  if (rJ >= 2028) return utworzLN18(s, st, rJ, r);
  const dyw = st.ln?.dywizja ?? "B";
  const ranking = UEFA.filter((n) => n !== "Polska").sort((a, b) => silaKraju(b) - silaKraju(a));
  const idx = { A: 0, B: 16, C: 32, D: 48 }[dyw] ?? 16;
  const pula = ranking.slice(idx, idx + 16);
  const koszyki = [pula.slice(0, 4), pula.slice(4, 8), pula.slice(8, 12), pula.slice(12, 16)];
  const grupa = ["Polska", ...koszyki.filter((_, i) => i !== 1).map((k) => r.wybierz(k))];
  const roz = rozgrywki(st, { id: `ln${rJ + 1}`, kat: "A", typ: "liga-narodow", rodzaj: "LN", rok: rJ + 1, sezon: rJ, nazwa: `Liga Narodów UEFA ${rJ}/${String(rJ + 1).slice(2)} — Dywizja ${dyw}`, skrot: "Liga Narodów", dywizja: dyw,
    grupy: [{ nazwa: `${dyw}${r.int(1, 4)}`, druzyny: grupa }], zasady: ZASADY_LN.map((t) => t.replace("Dywizja B", `Dywizja ${dyw}`).replace(/^1\. miejsce.*$/, ZASADY_DYW[dyw] ?? "$&").replace(/2026|2027/g, (y) => String(Number(y) + rJ - 2026))) });
  const okna = oknaSezonu(rJ); const daty = [...okna[0].dni, ...okna[1].dni];
  kolejkiKolowe(grupa, true, r).forEach((rd, i) => rd.forEach(([a, b]) => meczPL(st, roz, daty[i], a, b, `Liga Narodów ${roz.grupy[0].nazwa} — ${i + 1}. kolejka`, { miejsce: a === "Polska" ? stadionPL(s, "A", r) : undefined })));
  roz.stan = "trwa"; zgrupowaniaDla(st, roz);
}

function utworzLN18(s: StanGry, st: StanReprezentacji, rJ: number, r: Rng) {
  const dyw = st.ln?.dywizja === "A" ? "A" : st.ln?.dywizja === "B" ? "B" : "C"; // Dywizja D zlikwidowana
  const ranking = UEFA.filter((n) => n !== "Polska").sort((a, b) => silaKraju(b) - silaKraju(a));
  const idx = { A: 0, B: 18, C: 36 }[dyw];
  const pula = ranking.slice(idx, idx + 17);
  const wszyscy = [...pula, "Polska"].sort((a, b) => silaKraju(b) - silaKraju(a)); // Polska rozstawiona wg siły
  const koszyki = [wszyscy.slice(0, 6), wszyscy.slice(6, 12), wszyscy.slice(12, 18)];
  const grupa: string[] = [], kos: number[] = [];
  koszyki.forEach((k, i) => {
    const z = k.includes("Polska") ? ["Polska", r.wybierz(k.filter((x) => x !== "Polska"))] : r.tasuj(k).slice(0, 2);
    for (const d of z) { grupa.push(d); kos.push(i); }
  });
  const roz = rozgrywki(st, { id: `ln${rJ + 1}`, kat: "A", typ: "liga-narodow", rodzaj: "LN", rok: rJ + 1, sezon: rJ, nazwa: `Liga Narodów UEFA ${rJ}/${String(rJ + 1).slice(2)} — Dywizja ${dyw}`, skrot: "Liga Narodów", dywizja: dyw,
    grupy: [{ nazwa: `${dyw}${r.int(1, 3)}`, druzyny: grupa }],
    zasady: [`Dywizja ${dyw}: 18 drużyn, 3 grupy po 6 (po dwie z każdego koszyka); 6 kolejek, wrzesień–listopad ${rJ}.`, "Dwumecz z drużyną z tego samego koszyka i po jednym meczu z czterema pozostałymi — z każdego koszyka jeden mecz u siebie i jeden na wyjeździe.",
      ZASADY_LN18[dyw], `Baraże i ćwierćfinały: dwumecze w marcu ${rJ + 1}.`, "Kartki: zawieszenie po 3. żółtej (i 5., 7.…); niezrealizowane żółte wygasają po fazie ligowej.", "Kadra meczowa: 23 zawodników, 5 zmian w 3 przerwach (+ przerwa)."] });
  const okna = oknaSezonu(rJ); const daty = [...okna[0].dni, ...okna[1].dni];
  terminarzLN18(grupa, kos, r).forEach((rd, i) => rd.forEach(([a, b]) => meczPL(st, roz, daty[i], a, b, `Liga Narodów ${roz.grupy[0].nazwa} — ${i + 1}. kolejka`, { miejsce: a === "Polska" ? stadionPL(s, "A", r) : undefined })));
  roz.stan = "trwa"; zgrupowaniaDla(st, roz);
}

/** Losowanie EURO 2028: 12 grup — 0–5 (A–F) po 4 drużyny, 6–11 (G–L) po 5; koszyk 5 tylko do G–L. */
function losujEuro2028(r: Rng, koszyki: string[][], wolno: (g: string[], d: string, gi: number) => boolean): string[][] {
  for (let proba = 0; proba < 300; proba++) {
    const grupy: string[][] = Array.from({ length: 12 }, () => []); let ok = true;
    for (let p = 0; p < koszyki.length && ok; p++) {
      const cele = p < 4 ? r.tasuj(grupy.map((_, i) => i)) : r.tasuj([6, 7, 8, 9, 10, 11]);
      for (const d of r.tasuj(koszyki[p])) {
        const i = cele.find((ix) => grupy[ix].length === p && wolno(grupy[ix], d, ix));
        if (i == null) { ok = false; break; }
        grupy[i].push(d); cele.splice(cele.indexOf(i), 1);
      }
    }
    if (ok) return grupy;
  }
  return losujGrupy(r, koszyki, 12);
}

/** Losowanie eliminacji (EURO lub MŚ) — grupa Polski z pełnym terminarzem, pozostałe grupy rozstrzygane na końcu. */
export function losujEliminacje(s: StanGry, st: StanReprezentacji, rodzaj: "EL_EURO" | "EL_MS", rok: number) {
  const id = `${rodzaj === "EL_EURO" ? "eleuro" : "elms"}${rok}`; if (st.rozgrywki[id]) return;
  const r = losStaly(s, `losowanie|${id}`);
  const koszyki = rok === 2028 ? EURO2028_KOSZYKI.map((k) => [...k]) : (() => { const u = UEFA.filter((n) => n !== "Polska").concat("Polska").sort((a, b) => silaKraju(b) - silaKraju(a)); return [u.slice(0, 12), u.slice(12, 24), u.slice(24, 36), u.slice(36, 48), u.slice(48)]; })();
  const gosp = rok === 2028 ? GOSPODARZE_EURO2028 : [];
  const lnQF = rok === 2028 ? LN_CWIERCFINALISCI : [];
  // UEFA: gospodarze rozdzieleni; pary zakazane decyzją Komitetu Wykonawczego (bezpieczeństwo); kraje zimowe — ograniczenia pomijamy
  // EURO 2028 (regulamin losowania UEFA, 6.12.2026): grupy A–F czterozespołowe (grają od 5. kolejki — wrzesień), G–L pięciozespołowe;
  // zwycięzcy ćwierćfinałów LN — każdy w innej grupie A–F; w grupie G–L najwyżej jedna drużyna zajęta w marcu (baraż LN lub przegrany ćwierćfinalista);
  // koszyk 5 tylko do G–L; gospodarze i Irlandia Płn. rozdzieleni. Ćwierćfinały LN nie są znane w dniu losowania (UEFA: „zwycięzca/przegrany QFx”) —
  // gra rozstrzyga je przy losowaniu deterministycznie wg siły (uproszczenie: zamiast par z placeholderami).
  const plZajeta = rok === 2028 && Object.values(st.mecze).some((m) => m.kat === "A" && (m.dom === "Polska" || m.gosc === "Polska") && m.data >= "2027-03-20" && m.data <= "2027-03-31");
  const zwyc = rok === 2028 ? [...lnQF].sort((a, b) => silaKraju(b) + r.int(0, 6) - silaKraju(a) - r.int(0, 6)).slice(0, 4) : [];
  const zajete = rok === 2028 ? new Set([...lnQF, ...LN_BARAZE_2027, ...(plZajeta ? ["Polska"] : [])]) : new Set<string>();
  const rozdz = rok === 2028 ? [...gosp, "Irlandia Północna"] : gosp;
  const wolno = (g: string[], d: string, gi: number) => !(rozdz.includes(d) && g.some((x) => rozdz.includes(x))) && !g.some((x) => ZAKAZANE.some(([a, b]) => (a === x && b === d) || (a === d && b === x)))
    && (rok !== 2028 ? !(lnQF.includes(d) && g.some((x) => lnQF.includes(x)))
      : zwyc.includes(d) ? gi < 6 && !g.some((x) => zwyc.includes(x)) : !(gi >= 6 && zajete.has(d) && g.some((x) => zajete.has(x))));
  const grupy = rok === 2028 ? losujEuro2028(r, koszyki, wolno) : losujGrupy(r, koszyki, 12, (g, d) => wolno(g, d, -1));
  const nazwyG = "ABCDEFGHIJKL".split("");
  const grupyR = grupy.map((g, i) => ({ nazwa: nazwyG[i], druzyny: g }));
  const euro = rodzaj === "EL_EURO";
  const roz = rozgrywki(st, { id, kat: "A", typ: "eliminacje", rodzaj, rok, sezon: rok - 2, nazwa: euro ? `Eliminacje EURO ${rok}` : `Eliminacje MŚ ${rok} (strefa UEFA)`, skrot: euro ? `el. EURO ${rok}` : `el. MŚ ${rok}`,
    grupy: grupyR, zasady: euro ? ZASADY_EURO.map((t) => t.replace(/2027/g, String(rok - 1)).replace(/2028/g, String(rok))) : ["12 grup (4–5 drużyn), mecz i rewanż.", "Awans: zwycięzcy grup; 12 drugich drużyn + 4 najlepsi zwycięzcy grup Ligi Narodów spoza czołówki — baraże (półfinał i finał w 4 ścieżkach) o 4 miejsca.", "Kartki: pauza po 2. żółtej (zasady FIFA) — w grze jak w eliminacjach UEFA.", "Turniej finałowy: 48 drużyn."],
    losowanie: { data: `${rok - 2}-12-06`, miejsce: rok === 2028 ? "Belfast" : undefined, wykonane: true, koszyki }, realne: rok === 2028 });
  roz.polskaGrupa = grupyR.find((g) => g.druzyny.includes("Polska"))?.nazwa;
  const g = grupyR.find((x) => x.druzyny.includes("Polska"))!;
  const czteroz = rok === 2028 && g.druzyny.length === 4; // grupy A–F: kolejki 5–10
  const terminy = rok === 2028 ? (czteroz ? EURO2028_TERMINY.slice(4) : EURO2028_TERMINY) : (() => { const a = oknaSezonu(rok - 2), b = oknaSezonu(rok - 1); return [a[2].dni[0], a[2].dni[1], a[3].dni[0], a[3].dni[1], ...b[0].dni, ...b[1].dni]; })();
  let kol = kolejkiKolowe(g.druzyny, true, r);
  // grupa pięciozespołowa z drużyną zajętą w marcu (inną niż Polska): jej pauzy na kolejki 1 i 2
  const zajInna = rok === 2028 && !czteroz ? g.druzyny.find((x) => x !== "Polska" && zajete.has(x)) : undefined;
  if (zajInna) { const pauza = (rd: [string, string][]) => !rd.some(([a, b]) => a === zajInna || b === zajInna); kol = [...kol.filter(pauza), ...kol.filter((rd) => !pauza(rd))]; }
  // 5 drużyn → 10 kolejek (Polska pauzuje w dwóch); 4 drużyny → 6 kolejek w 10 terminach (wolne dni = sparingi).
  // Terminy zajęte już przez Polskę (np. baraż Ligi Narodów w marcu) dostają kolejki, w których Polska pauzuje — jak w UEFA.
  const zajety = (d: string) => Object.values(st.mecze).some((m) => m.kat === "A" && (m.dom === "Polska" || m.gosc === "Polska") && Math.abs(nrIso(m.data) - nrIso(d)) <= 1);
  const zPL = kol.filter((rd) => rd.some(([a, b]) => a === "Polska" || b === "Polska")), bezPL = kol.filter((rd) => !zPL.includes(rd));
  const przydzial: [string, [string, string][]][] = [];
  for (const d of terminy) {
    const wolnych = terminy.length - terminy.indexOf(d);
    const rd = zajety(d) ? bezPL.shift() : zPL.length >= wolnych ? zPL.shift() : (zPL.shift() ?? bezPL.shift());
    if (rd) przydzial.push([d, rd]);
  }
  for (const rd of [...zPL, ...bezPL]) przydzial.push([plusDni(terminy[terminy.length - 1], 3), rd]); // awaryjnie (nie powinno się zdarzyć)
  przydzial.forEach(([d, rd], i) => rd.forEach(([a, b]) => meczPL(st, roz, d, a, b, `${roz.skrot}, grupa ${g.nazwa} — ${i + 1}. kolejka`, { miejsce: a === "Polska" ? stadionPL(s, "A", r) : undefined })));
  roz.stan = "trwa"; zgrupowaniaDla(st, roz);
  return roz;
}

function utworzElU21(s: StanGry, st: StanReprezentacji, rJ: number, r: Rng) {
  const rok = rJ + 2; const id = `elu21-${rok}`; if (st.rozgrywki[id]) return;
  const u = UEFA.filter((n) => n !== "Polska").sort((a, b) => silaKraju(b) - silaKraju(a));
  const kosz = [u.slice(0, 9), u.slice(9, 18), u.slice(18, 27), u.slice(27, 36), u.slice(36, 45), u.slice(45)];
  const pozycjaPL = 1; // Polska rozstawiona w 2. koszyku (ranking U-21 UEFA po ME U-21 2027)
  const grupa = kosz.map((k, i) => (i === pozycjaPL ? "Polska" : r.wybierz(k)));
  const roz = rozgrywki(st, { id, kat: "U21", typ: "eliminacje", rodzaj: "EL_U21", rok, sezon: rJ, nazwa: `Eliminacje ME U-21 ${rok}`, skrot: "el. ME U-21",
    grupy: [{ nazwa: "ABCDEFGHI"[r.int(0, 8)], druzyny: grupa }], zasady: ["9 grup po 6 drużyn, mecz i rewanż (wrzesień – październik roku następnego).", "Awans: zwycięzcy grup i najlepsza drużyna z 2. miejsc; pozostali wiceliderzy — baraże (listopad).", `Uprawnieni: urodzeni od 1.01.${rJ - 21}.`] });
  const a = oknaSezonu(rJ), b = oknaSezonu(rJ + 1);
  const daty = [...a[0].dni, ...a[1].dni, ...a[2].dni, b[0].dni[0], b[0].dni[2] ?? b[0].dni[1]];
  kolejkiKolowe(grupa, true, r).forEach((rd, i) => rd.forEach(([x, y]) => meczPL(st, roz, daty[i], x, y, `el. ME U-21 — ${i + 1}. kolejka`, { miejsce: x === "Polska" ? stadionPL(s, "U21", r) : undefined })));
  roz.stan = "trwa"; zgrupowaniaDla(st, roz);
}

/** Elite League: 7 drużyn bez Polski gra „każdy z każdym” (7 kolejek, w każdej jedna pauzuje) — pauzujący gra w tej kolejce z Polską. */
function meczeInnychEL(st: StanReprezentacji, roz: RozgrywkiR, rywaleKolejno: string[], daty: string[], r: Rng) {
  const inni = rywaleKolejno.slice();
  const kol = kolejkiKolowe(inni, false, r);
  const pauza = (rd: [string, string][]) => inni.find((d) => !rd.some(([a, b]) => a === d || b === d))!;
  rywaleKolejno.forEach((x, i) => { const rd = kol.find((k) => pauza(k) === x); if (!rd) return; for (const [a, b] of rd) meczPL(st, roz, daty[i], a, b, "Elite League U-20", { orient: true }); });
}
function utworzEliteLeague(s: StanGry, st: StanReprezentacji, rJ: number, r: Rng) {
  const id = `el-u20-${rJ + 1}`; if (st.rozgrywki[id]) return;
  const druzyny = ELITE_LEAGUE_U20;
  const roz = rozgrywki(st, { id, kat: "U20", typ: "elite-league", rodzaj: "EL_U20", rok: rJ + 1, sezon: rJ, nazwa: `Elite League U-20 ${rJ}/${String(rJ + 1).slice(2)}`, skrot: "Elite League",
    grupy: [{ nazwa: "Elite League", druzyny }], zasady: ["8 federacji, każdy z każdym (jeden mecz), wrzesień – czerwiec.", "Rozgrywki rozwojowe — bez awansów."] });
  const o = oknaSezonu(rJ); const daty = [o[0].dni[0], o[0].dni[1], o[1].dni[0], o[1].dni[1], o[2].dni[0], o[2].dni[1], o[3].dni[0]];
  const rywale = r.tasuj(druzyny.filter((d) => d !== "Polska"));
  rywale.forEach((x, i) => { const dom = i % 2 === 0; meczPL(st, roz, daty[i], dom ? "Polska" : x, dom ? x : "Polska", "Elite League U-20", { orient: true, miejsce: dom ? stadionPL(s, "U20", r) : undefined }); });
  meczeInnychEL(st, roz, rywale, daty, r);
  roz.stan = "trwa"; zgrupowaniaDla(st, roz);
}

function utworzSyrenke(s: StanGry, st: StanReprezentacji, rJ: number, r: Rng) {
  const id = `syrenka-${rJ}`; if (st.rozgrywki[id]) return;
  const ryw = [rywalTowarzyski(r, "U17", new Set())]; while (ryw.length < 3) { const x = rywalTowarzyski(r, "U17", new Set(ryw)); if (!ryw.includes(x)) ryw.push(x); }
  const roz = rozgrywki(st, { id, kat: "U17", typ: "turniej-towarzyski", rodzaj: "SYRENKA", rok: rJ, sezon: rJ, nazwa: `Turniej Syrenki ${rJ} (U-17)`, skrot: "Syrenka",
    grupy: [{ nazwa: "Syrenka", druzyny: ["Polska", ...ryw] }], zasady: ["Międzynarodowy turniej U-17 na Mazowszu, wrzesień — każdy z każdym (rywale wg zaproszeń PZPN — w grze losowani)."] });
  const d0 = oknaSezonu(rJ)[0].od;
  [4, 6, 9].forEach((x, i) => {
    meczPL(st, roz, plusDni(d0, x), "Polska", ryw[i], `Turniej Syrenki ${rJ}`, { orient: true, miejsce: i === 1 ? "Stadion Miejski, Ząbki" : "Stadion Miejski, Grodzisk Mazowiecki" });
    const [a, b] = ryw.filter((_, j) => j !== i); meczPL(st, roz, plusDni(d0, x), a, b, `Turniej Syrenki ${rJ}`, { orient: true, neutralny: true, miejsce: "Stadion Miejski, Grodzisk Mazowiecki" });
  });
  roz.stan = "trwa"; zgrupowaniaDla(st, roz);
}

/** Runda turniejowa eliminacji ME U-19/U-17 (grupa 4 drużyn w jednym kraju, 3 mecze w 7 dni). */
function utworzMiniTurniej(s: StanGry, st: StanReprezentacji, kat: Kat, rodzaj: RodzajR, rJ: number, r: Rng, wiosna = false, liga = ""): RozgrywkiR | null {
  const rok = rJ + 1; const id = `${rodzaj.toLowerCase()}-${rok}`; if (st.rozgrywki[id]) return null;
  const u = UEFA.filter((n) => n !== "Polska").sort((a, b) => mlodziezowaSila(b, kat) - mlodziezowaSila(a, kat));
  const grupa = ["Polska", r.wybierz(u.slice(0, 14)), r.wybierz(u.slice(14, 30)), r.wybierz(u.slice(30))];
  // UEFA nie powierza turniejów eliminacyjnych krajom objętym zakazem rozgrywania meczów u siebie; wybór wg zaplecza (gospodarzeTurniejow)
  const poprz = Object.values(st.rozgrywki).filter((x) => x.kat === kat && x.typ === "eliminacje" && x.id !== id).flatMap((x) => (x as RozgrywkiR & { gospodarz?: string }).gospodarz ?? []);
  const gosp = gospodarzMiniTurnieju(grupa, r, (d) => BEZ_SPARINGOW.has(d), poprz);
  const nazwaR = kat === "U19" ? (wiosna ? "runda 2 (elitarna)" : "runda 1") : wiosna ? "runda 2" : "runda 1";
  const roz = rozgrywki(st, { id, kat, typ: "eliminacje", rodzaj, rok, sezon: rJ, nazwa: `Eliminacje ME ${kat === "U19" ? "U-19" : "U-17"} ${rok} — ${nazwaR}${liga}`, skrot: `el. ME ${kat === "U19" ? "U-19" : "U-17"}`,
    grupy: [{ nazwa: String(r.int(1, 13)), druzyny: grupa }], zasady: wiosna ? ["Turniej w kraju gospodarza, każdy z każdym. Awans na turniej finałowy: zwycięzca grupy."] : ["Turniej w kraju gospodarza, każdy z każdym. Dwie pierwsze drużyny → runda wiosenna (liga A)."] });
  (roz as RozgrywkiR & { gospodarz?: string }).gospodarz = gosp;
  const start = wiosna ? oknaSezonu(rJ)[2].od : oknaSezonu(rJ)[1].od;
  const daty = [plusDni(start, 2), plusDni(start, 5), plusDni(start, 8)];
  kolejkiKolowe(grupa, false, r).forEach((rd, i) => rd.map(([a, b]) => (b === gosp ? [b, a] : [a, b])).forEach(([a, b]) => meczPL(st, roz, daty[i], a, b, `${roz.skrot} — ${nazwaR}`, { orient: true, neutralny: a !== gosp, miejsce: gosp === "Polska" ? (a === "Polska" || b === "Polska" ? stadionPL(s, kat, r) : undefined) : `turniej ${wKraju(gosp)}` })));
  roz.stan = "trwa"; zgrupowaniaDla(st, roz); return roz;
}

/** Wolne terminy okna → mecze towarzyskie (A, U-21 poza turniejem, U-20…U-15). */
export function towarzyskieOkna(s: StanGry, st: StanReprezentacji, rJ: number, idx: number) {
  const w = oknaSezonu(rJ)[idx]; if (!w) return;
  const r = losStaly(s, `tow|${rJ}|${idx}`);
  const zajete = (kat: Kat, d: string) => Object.values(st.mecze).some((m) => m.kat === kat && (m.dom === "Polska" || m.gosc === "Polska") && Math.abs(nrIso(m.data) - nrIso(d)) <= 2);
  const turniejLatem = (kat: Kat) => Object.values(st.rozgrywki).some((x) => x.kat === kat && x.typ === "turniej" && x.mecze.some((id) => st.mecze[id]?.data >= w.od && st.mecze[id]?.data <= plusDni(w.do, 30)));
  const id = `tow-${rJ}-${idx}`;
  const roz = rozgrywki(st, { id, kat: "A", typ: "towarzyskie", rodzaj: "TOW", rok: rJ, sezon: rJ, nazwa: `Mecze towarzyskie — okno ${w.nazwa} ${zIso(w.od).getFullYear()}`, skrot: "towarzyski", zasady: ["Mecze towarzyskie w oknie FIFA: 6 zmian (12 w porozumieniu z rywalem), bez wpływu na kartki w rozgrywkach.", "Ranking FIFA: mecz towarzyski w oknie — waga I = 10."] });
  // A: każdy wolny termin w oknie (realne 2026 — okna jesienne pełne)
  if (!(rJ === 2026 && idx < 2) && !turniejLatem("A")) {
    const wykl = new Set<string>(); for (const d of w.dni.slice(0, idx === 0 ? 4 : 2)) if (!zajete("A", d)) {
      const ryw = rywalTowarzyski(r, "A", wykl, idx === 3); wykl.add(ryw); const dom = r.szansa(0.6);
      meczPL(st, roz, d, dom ? "Polska" : ryw, dom ? ryw : "Polska", "mecz towarzyski", { orient: true, miejsce: dom ? stadionPL(s, "A", r) : undefined });
    }
  }
  // kadry młodzieżowe: dwumecz z jednym rywalem w oknie (tam, gdzie nie ma meczów o punkty)
  const plan: [Kat, number[]][] = [["U21", [0, 1, 2]], ["U20", []], ["U19", [0, 2]], ["U18", [0, 1, 2, 3]], ["U17", [2]], ["U16", [0, 1, 2, 3]], ["U15", [0, 2, 3]]];
  for (const [kat, okna] of plan) {
    if (!okna.includes(idx)) continue;
    if (rJ === 2026 && idx < 2 && (kat === "U21" || kat === "U19" || kat === "U17")) continue; // realny terminarz jesieni 2026
    if (turniejLatem(kat)) continue;
    const dni = idx === 0 ? [w.dni[0], w.dni[1]] : w.dni.slice(0, 2);
    if (dni.some((d) => zajete(kat, d))) continue;
    const ryw = rywalTowarzyski(r, kat, new Set()); const dom = r.szansa(0.55);
    const rk = rozgrywki(st, { id: `${id}-${kat}`, kat, typ: "towarzyskie", rodzaj: "TOW", rok: rJ, sezon: rJ, nazwa: `${KADRY[kat].nazwa}: mecze towarzyskie (${w.nazwa})`, skrot: "towarzyski", zasady: ["Dwumecz kontrolny / konsultacja szkoleniowa — terminy orientacyjne, rywal z planu PZPN (w grze losowany)."] });
    const miejsc = dom ? stadionPL(s, kat, r) : undefined;
    dni.forEach((d) => meczPL(st, rk, d, dom ? "Polska" : ryw, dom ? ryw : "Polska", "mecz towarzyski", { orient: true, miejsce: miejsc }));
    rk.stan = "trwa"; zgrupowaniaDla(st, rk);
  }
  if (roz.mecze.length) { roz.stan = "trwa"; zgrupowaniaDla(st, roz); } else delete st.rozgrywki[id];
}

// ——— turnieje finałowe ———
interface DefTurnieju { druzyn: number; grup: number; wychodzi: number; trzecie: number; start: string; dniGrup: number[]; dniKO: number[]; nazwaKO: string[]; gospodarz: string }
function turniej(s: StanGry, st: StanReprezentacji, o: { id: string; kat: Kat; rodzaj: RodzajR; rok: number; nazwa: string; skrot: string; zasady: string[]; def: DefTurnieju; pula: string[]; grupy?: [string, string[]][]; realne?: boolean; meczeGrupy?: string[] }) {
  if (st.rozgrywki[o.id]) return st.rozgrywki[o.id];
  // gospodarze z modułu gospodarzeTurniejow (prawdziwi albo wygenerowani): nazwa z gospodarzem, gospodarz w terminarzu i w puli
  const dg = gospodarzeEdycji(s, o.id);
  if (dg?.kraje.length) o = { ...o, nazwa: nazwaZGospodarzem(o.nazwa, dg), def: { ...o.def, gospodarz: dg.kraje.includes("POL") ? "Polska" : nazwaKraju(dg.kraje[0]) } };
  const r = losStaly(s, `turniej|${o.id}`);
  let grupy: string[][];
  if (o.grupy) grupy = o.grupy.map((g) => g[1]);
  else {
    // uczestnicy: najsilniejsi (z losowym „szumem” eliminacji), gospodarz zawsze
    const ocen = new Map(o.pula.map((x) => [x, mlodziezowaSila(x, o.kat) + r.f() * 7 + (x === o.def.gospodarz ? 50 : 0)]));
    const uczest = ["Polska", ...o.pula.filter((x) => x !== "Polska").sort((a, b) => ocen.get(b)! - ocen.get(a)!).slice(0, o.def.druzyn - 1)].sort((a, b) => mlodziezowaSila(b, o.kat) - mlodziezowaSila(a, o.kat));
    const per = o.def.druzyn / o.def.grup; const kosz = Array.from({ length: per }, (_, i) => uczest.slice(i * o.def.grup, (i + 1) * o.def.grup));
    grupy = losujGrupy(r, kosz, o.def.grup);
  }
  const nazwyG = "ABCDEFGHIJKL".split("");
  const roz = rozgrywki(st, { id: o.id, kat: o.kat, typ: "turniej", rodzaj: o.rodzaj, rok: o.rok, sezon: zIso(o.def.start).getFullYear() - 1, nazwa: o.nazwa, skrot: o.skrot, zasady: o.zasady, realne: o.realne,
    grupy: grupy.map((g, i) => ({ nazwa: o.grupy?.[i]?.[0] ?? nazwyG[i], druzyny: g })) });
  const g = roz.grupy.find((x) => x.druzyny.includes("Polska"))!;
  if (o.meczeGrupy) { for (const id of o.meczeGrupy) { const x = MECZE_2026.find((m) => m[0] === id)!; nowyMecz(st, roz, { id, data: x[2], dom: x[3], gosc: x[4], miejsce: x[5], faza: x[7], neutralny: x[3] !== o.def.gospodarz }); } }
  else kolejkiKolowe(g.druzyny, false, r).forEach((rd, i) => rd.forEach(([a, b]) => meczPL(st, roz, plusDni(o.def.start, o.def.dniGrup[i]), a, b, `${o.skrot}, grupa ${g.nazwa} — ${i + 1}. kolejka`, { orient: true, neutralny: a !== o.def.gospodarz })));
  (roz as RozgrywkiR & { _def?: DefTurnieju })._def = o.def;
  roz.stan = "trwa"; zgrupowaniaDla(st, roz);
  return roz;
}
export const defTurnieju = (roz: RozgrywkiR) => (roz as RozgrywkiR & { _def?: DefTurnieju })._def;

/** Łowca N6: Polska bez awansu na ME U-21 2027 — jej miejsce w grupie A zajmuje drużyna spoza turnieju (bez dubla w grupach). */
function bezPolskiMeU21(st: StanReprezentacji): string | null {
  const t = st.rozgrywki["meu21-2027"]; if (!t || !t.grupy.some((g) => g.druzyny.includes("Polska"))) return null;
  const zajete = new Set(t.grupy.flatMap((g) => g.druzyny));
  const za = ["Słowacja", "Szwecja", "Dania", "Ukraina", "Austria", "Szwajcaria", "Rumunia"].find((d) => !zajete.has(d)) ?? "Słowacja";
  for (const id of t.mecze) { const m = st.mecze[id]; if (!m) continue; if (m.dom === "Polska") m.dom = za; if (m.gosc === "Polska") m.gosc = za; }
  t.grupy = t.grupy.map((x) => ({ ...x, druzyny: x.druzyny.map((d) => (d === "Polska" ? za : d)) }));
  return za;
}
function meU21(s: StanGry, st: StanReprezentacji, rok: number, realne: boolean) {
  return turniej(s, st, { id: `meu21-${rok}`, kat: "U21", rodzaj: "ME_U21", rok, nazwa: rok === 2027 ? "ME U-21 2027 (Serbia i Albania)" : `ME U-21 ${rok}`, skrot: "ME U-21", realne,
    zasady: ["16 drużyn, 4 grupy; dwie pierwsze z każdej grupy → ćwierćfinały, półfinały, finał.", "Pojedyncze żółte kartki anulowane po fazie grupowej.", "Kadra turniejowa: 23 zawodników."],
    def: { druzyn: 16, grup: 4, wychodzi: 2, trzecie: 0, start: `${rok}-06-16`, dniGrup: [0, 3, 6], dniKO: [11, 15, 17 + 1], nazwaKO: ["ćwierćfinał", "półfinał", "finał"], gospodarz: rok === 2027 ? "Serbia" : "—" },
    pula: UEFA, grupy: rok === 2027 ? ME_U21_2027_GRUPY : undefined, meczeGrupy: rok === 2027 ? ["u21m1", "u21m2", "u21m3", "u21m4", "u21m5", "u21m6"] : undefined });
}

/** Grupy i KO turnieju — mecze Polski dokładane po każdym etapie (studio woła po rozegraniu meczu). */
export function postepTurnieju(s: StanGry, st: StanReprezentacji, roz: RozgrywkiR): string | null {
  const def = defTurnieju(roz); if (!def) return null;
  const mecze = roz.mecze.map((id) => st.mecze[id]);
  if (mecze.some((m) => m.gd == null)) return null;
  const ko = mecze.filter((m) => m.pucharowy);
  const r = losStaly(s, `ko|${roz.id}|${ko.length}`);
  if (!ko.length) { // koniec grup
    const g = roz.grupy.find((x) => x.druzyny.includes("Polska"))!;
    const tab = tabelaGrupy(st, roz, roz.grupy.find((x) => x.nazwa === g.nazwa)!);
    const msc = tab.findIndex((x) => x.d === "Polska") + 1;
    const pl = tab.find((x) => x.d === "Polska")!;
    roz.inneGrupy = Object.fromEntries(roz.grupy.filter((x) => x !== g).map((x) => [x.nazwa, szybkaGrupa(r, x.druzyny, roz.kat, false)]));
    const awans = msc <= def.wychodzi || (def.trzecie > 0 && msc === 3 && pl.pkt >= 4);
    if (!awans) { zakoncz(st, roz, `${msc}. miejsce w grupie ${g.nazwa} (${pl.pkt} pkt) — odpadnięcie po fazie grupowej.`); return "odpadli"; }
    return nastepnyKO(s, st, roz, def, 0, r, tab.map((x) => x.d));
  }
  const ost = ko[ko.length - 1];
  const wygral = ost.karne ? (ost.dom === "Polska" ? ost.karne[0] > ost.karne[1] : ost.karne[1] > ost.karne[0]) : (ost.dom === "Polska" ? ost.gd! > ost.gg! : ost.gg! > ost.gd!);
  const etap = def.nazwaKO[ko.length - 1];
  if (!wygral) { zakoncz(st, roz, `${etap} — odpadnięcie (${ost.dom} ${ost.gd}:${ost.gg} ${ost.gosc}${ost.karne ? `, k. ${ost.karne[0]}:${ost.karne[1]}` : ""}).`); return "odpadli"; }
  if (ko.length >= def.nazwaKO.length) { zakoncz(st, roz, `🏆 MISTRZOSTWO! Polska wygrywa ${roz.nazwa}.`); return "mistrz"; }
  return nastepnyKO(s, st, roz, def, ko.length, r, []);
}
function nastepnyKO(s: StanGry, st: StanReprezentacji, roz: RozgrywkiR, def: DefTurnieju, i: number, r: Rng, grupa: string[]): string {
  const wyklucz = new Set([...grupa, ...roz.mecze.map((id) => st.mecze[id]).filter((m) => m.pucharowy).flatMap((m) => [m.dom, m.gosc])]);
  const kand = roz.grupy.flatMap((g) => g.druzyny).filter((d) => !wyklucz.has(d) && d !== "Polska");
  const silniejsi = i >= 1;
  const ryw = r.wazone(kand, (d) => Math.exp((mlodziezowaSila(d, roz.kat) - 75) / (silniejsi ? 4 : 8))) ?? kand[0] ?? "Hiszpania";
  meczPL(st, roz, plusDni(def.start, def.dniKO[i]), "Polska", ryw, def.nazwaKO[i], { orient: true, neutralny: true, pucharowy: true });
  roz.etap = def.nazwaKO[i]; zgrupowaniaDla(st, roz);
  return def.nazwaKO[i];
}

function zakoncz(st: StanReprezentacji, roz: RozgrywkiR, wynik: string) { roz.stan = "koniec"; roz.wynik = wynik; for (const z of st.zgrupowania) if (z.mecze.some((id) => roz.mecze.includes(id))) { const ost = z.mecze.map((id) => st.mecze[id]).filter(Boolean).sort((a, b) => b.data.localeCompare(a.data)).find((m) => m.gd != null); if (ost) z.do = plusDni(ost.data, 1); z.mecze = z.mecze.filter((id) => st.mecze[id]?.gd != null || !roz.mecze.includes(id)); } }

/** Po rozegraniu ostatniego meczu rozgrywek grupowych — rozstrzygnięcie i kolejny etap. Zwraca opis dla wiadomości. */
export function rozstrzygnij(s: StanGry, st: StanReprezentacji, roz: RozgrywkiR): string | null {
  if (roz.stan === "koniec") return null;
  if (roz.typ === "turniej") {
    const w = postepTurnieju(s, st, roz); if (!w) return null;
    if ((roz.stan as string) !== "koniec") return `${roz.skrot}: Polska w fazie „${w}”.`;
    const ko = roz.mecze.filter((id) => st.mecze[id]?.pucharowy).length;
    if (roz.rodzaj === "ME_U19" && ko >= 1) { mistrzostwaSwiata(s, st, "U20", roz.rok + 1); return `${roz.wynik} Półfinał ME U-19 = awans na MŚ U-20 ${roz.rok + 1}!`; }
    if (roz.rodzaj === "ME_U17") { const ms = mistrzostwaSwiata(s, st, "U17", roz.rok); return `${roz.wynik} Udział w ME U-17 = awans na ${ms.nazwa}!`; }
    return roz.wynik!;
  }
  const mecze = roz.mecze.map((id) => st.mecze[id]); if (mecze.some((m) => m.gd == null)) return null;
  const r = losStaly(s, `rozstrz|${roz.id}`);
  const msc = roz.polskaGrupa ? miejsce(st, roz, "Polska") : 0;
  const g = roz.grupy.find((x) => x.druzyny.includes("Polska"));
  const pkt = g ? tabelaGrupy(st, roz, g).find((x) => x.d === "Polska")?.pkt ?? 0 : 0;
  let wynik = "";
  switch (roz.rodzaj) {
    case "LN": { // regulamin LN 2026/27 + system awansów/spadków UEFA z 15.09.2026 (regulaminy.ts: ln2627, lnAwanse)
      const dyw = roz.dywizja ?? "B"; const gora = { A: "A", B: "A", C: "B", D: "C" }[dyw]!, dol = { A: "B", B: "C", C: "D", D: "D" }[dyw]!;
      if (roz.grupy[0].druzyny.length === 6) { // format od 2028/29: 3 × 18
        if (dyw === "A" && (msc <= 2 || (msc === 3 && pkt >= 10))) { wynik = `${msc}. miejsce${msc === 3 ? ` (${pkt} pkt — wśród dwóch najlepszych trzecich)` : ""} — ćwierćfinał Ligi Narodów (dwumecz w marcu).`; koLN(s, st, roz, msc, r); }
        else if (dyw !== "A" && msc === 1) { st.ln = { dywizja: gora }; wynik = `1. miejsce — awans do Dywizji ${gora}!`; }
        else if (dyw !== "A" && msc <= 3) { wynik = `${msc}. miejsce — baraż o Dywizję ${gora} (marzec).`; barazLN(s, st, roz, "awans", r); }
        else if (dyw !== "C" && (msc === 4 || msc === 5)) { wynik = `${msc}. miejsce — baraż o utrzymanie w Dywizji ${dyw} (marzec).`; barazLN(s, st, roz, "utrzymanie", r); }
        else if (dyw !== "C" && msc === 6) { st.ln = { dywizja: dol }; wynik = `6. miejsce — spadek do Dywizji ${dol}.`; }
        else wynik = `${msc}. miejsce — Polska zostaje w Dywizji ${dyw}.`;
        break;
      }
      if (dyw === "D") { st.ln = { dywizja: "C" }; wynik = `${msc}. miejsce — cała Dywizja D awansuje do Dywizji C (ostatnia edycja z Dywizją D).`; }
      else if (dyw === "A" && msc <= 2) { wynik = `${msc}. miejsce — ćwierćfinał Ligi Narodów (dwumecz w marcu, rewanż u zwycięzcy grupy).`; koLN(s, st, roz, msc, r); }
      else if (msc === 1) { st.ln = { dywizja: gora }; wynik = `1. miejsce — awans do Dywizji ${gora}!`; }
      else if (dyw === "A" && msc === 3) { // dwie najsłabsze trzecie drużyny A → baraż z wiceliderem B
        if (pkt < 7) { wynik = `3. miejsce (${pkt} pkt — wśród dwóch najsłabszych trzecich) — baraż o utrzymanie w Dywizji A (marzec).`; barazLN(s, st, roz, "utrzymanie", r); }
        else wynik = `3. miejsce — utrzymanie w Dywizji A.`;
      } else if (dyw === "A" && msc === 4) { // dwie najsłabsze czwarte — spadek, dwie najlepsze — baraż
        if (pkt >= 4) { wynik = `4. miejsce (${pkt} pkt — wśród dwóch najlepszych czwartych) — baraż o utrzymanie (marzec).`; barazLN(s, st, roz, "utrzymanie", r); }
        else { st.ln = { dywizja: dol }; wynik = `4. miejsce — bezpośredni spadek do Dywizji ${dol}.`; }
      } else if (msc === 4 && dyw === "B") { wynik = `4. miejsce — baraż o utrzymanie z wiceliderem Dywizji C (marzec).`; barazLN(s, st, roz, "utrzymanie", r); }
      else if (msc === 2) { wynik = `2. miejsce — baraż o Dywizję ${gora} (marzec).`; barazLN(s, st, roz, "awans", r); }
      else wynik = `${msc}. miejsce — Polska zostaje w Dywizji ${dyw}${dyw === "C" && msc === 4 ? " (w edycji 2026/27 brak spadków z Dywizji C)" : ""}.`;
      break;
    }
    case "LN_KO": { // ćwierćfinał (dwumecz) → Final Four (półfinał, finał / mecz o 3. miejsce)
      const pl = (m: MeczR) => (m.dom === "Polska" ? m.gd! : m.gg!), ry = (m: MeczR) => (m.dom === "Polska" ? m.gg! : m.gd!);
      const wygrPoj = (m: MeczR) => (m.karne ? (m.dom === "Polska" ? m.karne[0] > m.karne[1] : m.karne[1] > m.karne[0]) : pl(m) > ry(m));
      const rokF = roz.rok;
      if (mecze.length === 2) {
        const [m1, m2] = mecze; const bil = pl(m1) + pl(m2) - ry(m1) - ry(m2);
        const wygr = bil > 0 || (bil === 0 && wygrPoj(m2));
        if (!wygr) { wynik = "Ćwierćfinał Ligi Narodów przegrany w dwumeczu."; st.ln = { dywizja: "A" }; break; }
        const ryw = r.wazone(UEFA.filter((x) => x !== "Polska" && x !== m1.dom && x !== m1.gosc), (d) => Math.exp(-Math.abs(silaKraju(d) - 86) / 2.5)) ?? "Hiszpania";
        const pf = oknaSezonu(roz.sezon)[3].dni[0];
        meczPL(st, roz, pf, ryw, "Polska", "Final Four LN — półfinał (teren neutralny)", { pucharowy: true, neutralny: true, miejsce: "Final Four Ligi Narodów" });
        zgrupowaniaDla(st, roz); return `Ćwierćfinał wygrany — Polska w Final Four Ligi Narodów ${rokF}!`;
      }
      if (mecze.length === 3) {
        const m = mecze[2]; const w = wygrPoj(m);
        const ryw = r.wazone(UEFA.filter((x) => x !== "Polska" && x !== m.dom && x !== m.gosc), (d) => Math.exp(-Math.abs(silaKraju(d) - 86) / 2.5)) ?? "Francja";
        meczPL(st, roz, plusDni(m.data, 4), "Polska", ryw, w ? "Final Four LN — finał" : "Final Four LN — mecz o 3. miejsce", { pucharowy: true, neutralny: true, miejsce: "Final Four Ligi Narodów" });
        zgrupowaniaDla(st, roz); return w ? "Półfinał wygrany — Polska w finale Ligi Narodów!" : "Półfinał przegrany — mecz o 3. miejsce.";
      }
      const fin = mecze[3]; const w = wygrPoj(fin); const final = fin.faza.includes("finał") && !fin.faza.includes("3.");
      wynik = final ? (w ? `🏆 Polska wygrywa Ligę Narodów ${rokF}!` : `Finał Ligi Narodów przegrany — 2. miejsce.`) : (w ? "3. miejsce w Lidze Narodów." : "4. miejsce w Lidze Narodów.");
      st.ln = { dywizja: "A" }; break;
    }
    case "LN_BARAZ": {
      const [m1, m2] = mecze; const pl = (m: MeczR) => (m.dom === "Polska" ? m.gd! : m.gg!), ryw = (m: MeczR) => (m.dom === "Polska" ? m.gg! : m.gd!);
      const bil = pl(m1) + pl(m2) - ryw(m1) - ryw(m2); const k = m2.karne; const wygr = bil > 0 || (bil === 0 && !!k && (m2.dom === "Polska" ? k[0] > k[1] : k[1] > k[0]));
      const cel = roz.nazwa.includes("awans"); const dyw = roz.dywizja ?? "B"; const gora = { A: "A", B: "A", C: "B", D: "C" }[dyw]!, dol = { A: "B", B: "C", C: "D", D: "D" }[dyw]!;
      if (cel) { if (wygr) st.ln = { dywizja: gora }; wynik = wygr ? `Baraż wygrany — awans do Dywizji ${gora}!` : `Baraż przegrany — Polska zostaje w Dywizji ${dyw}.`; }
      else { if (!wygr) st.ln = { dywizja: dol }; wynik = wygr ? `Baraż wygrany — utrzymanie w Dywizji ${dyw}.` : `Baraż przegrany — spadek do Dywizji ${dol}.`; }
      break;
    }
    case "EL_EURO": case "EL_MS": {
      const euro = roz.rodzaj === "EL_EURO";
      const inne = roz.grupy.filter((x) => x !== g).map((x) => [x.nazwa, szybkaGrupaPkt(r, x.druzyny, "A", true)] as const);
      roz.inneGrupy = Object.fromEntries(inne.map(([n, t]) => [n, t.map((x) => x[0])]));
      const plTab = g ? tabelaGrupy(st, roz, g) : [];
      const ppg = (p: number, m: number) => p / Math.max(1, m);
      const plW = plTab.find((x) => x.d === "Polska");
      const drugie = inne.map(([, t]) => ppg(t[1][1], t[1][3])).sort((a, b) => b - a);
      const lepszych = drugie.filter((x) => x > ppg(plW?.pkt ?? 0, plW?.m ?? 1)).length;
      const zUrzedu = awansGospodarzy(gospodarzeEdycji(s, `${euro ? "euro" : "ms"}${roz.rok}`)).includes("POL"); // Polska gospodarzem z awansem z urzędu
      if (msc === 1) { wynik = `1. miejsce w grupie ${g!.nazwa} — bezpośredni awans na ${euro ? "EURO" : "MŚ"} ${roz.rok}!`; finalyA(s, st, roz.rok, euro); }
      else if (msc === 2 && euro && lepszych < 8) { wynik = `2. miejsce (${lepszych + 1}. wśród drugich) — bezpośredni awans na EURO ${roz.rok}!`; finalyA(s, st, roz.rok, euro); }
      else if (zUrzedu) { wynik = `${msc}. miejsce w grupie ${g?.nazwa ?? ""} — Polska i tak zagra na ${euro ? "EURO" : "MŚ"} ${roz.rok} jako gospodarz (awans z urzędu).`; finalyA(s, st, roz.rok, euro); }
      else if (msc === 2) { wynik = `2. miejsce — baraże o ${euro ? "EURO" : "MŚ"} ${roz.rok} (marzec).`; barazA(s, st, roz, r); }
      else wynik = `${msc}. miejsce w grupie ${g?.nazwa ?? ""} — bez awansu na ${euro ? "EURO" : "MŚ"} ${roz.rok}.`;
      break;
    }
    case "BARAZ": {
      const ost = mecze[mecze.length - 1];
      const wygr = ost.karne ? (ost.dom === "Polska" ? ost.karne[0] > ost.karne[1] : ost.karne[1] > ost.karne[0]) : (ost.dom === "Polska" ? ost.gd! > ost.gg! : ost.gg! > ost.gd!);
      if (!wygr) { wynik = `Baraże przegrane (${ost.faza}) — bez turnieju ${roz.rok}.`; break; }
      if (mecze.length === 1) { // półfinał wygrany → finał ścieżki
        const ryw = r.wazone(UEFA.filter((x) => x !== "Polska" && x !== ost.dom && x !== ost.gosc), (d) => Math.exp(-Math.abs(silaKraju(d) - 78) / 3)) ?? "Szkocja";
        const dom = r.szansa(0.5);
        meczPL(st, roz, plusDni(ost.data, 5), dom ? "Polska" : ryw, dom ? ryw : "Polska", "baraże — finał ścieżki", { pucharowy: true, miejsce: dom ? stadionPL(s, "A", r) : undefined });
        zgrupowaniaDla(st, roz); return `Półfinał baraży wygrany — w finale ścieżki ${roz.skrot}.`;
      }
      wynik = `Baraże wygrane — Polska jedzie na ${roz.nazwa.includes("EURO") ? "EURO" : "MŚ"} ${roz.rok}!`; finalyA(s, st, roz.rok, roz.nazwa.includes("EURO"));
      break;
    }
    case "EL_U21": {
      const mm = g ? tabelaGrupy(st, roz, g).find((x) => x.d === "Polska")?.m ?? 10 : 10;
      // najlepszy wicelider (1 z 9) awansuje bezpośrednio — 2026/27 realnie Polska; dalej: próg ≥ 2,3 pkt/mecz
      if (msc === 1 || (msc === 2 && (roz.realne || pkt / Math.max(1, mm) >= 2.3))) { wynik = `${msc}. miejsce — awans na ME U-21 ${roz.rok}!`; if (roz.rok !== 2027) meU21(s, st, roz.rok, false); }
      else if (msc === 2) { wynik = "2. miejsce — baraże o ME U-21 (listopad)."; barazU21(s, st, roz, r); }
      else { wynik = `${msc}. miejsce — bez awansu na ME U-21 ${roz.rok}.`; if (roz.rok === 2027) bezPolskiMeU21(st); } // łowca N6
      break;
    }
    case "BARAZ_U21": {
      const [m1, m2] = mecze; const pl = (m: MeczR) => (m.dom === "Polska" ? m.gd! : m.gg!), ryw = (m: MeczR) => (m.dom === "Polska" ? m.gg! : m.gd!);
      const bil = pl(m1) + pl(m2) - ryw(m1) - ryw(m2); const k = m2.karne; const wygr = bil > 0 || (bil === 0 && !!k && (m2.dom === "Polska" ? k[0] > k[1] : k[1] > k[0]));
      wynik = wygr ? `Baraż wygrany — awans na ME U-21 ${roz.rok}!` : `Baraż przegrany — bez ME U-21 ${roz.rok}.`;
      if (wygr && roz.rok !== 2027) meU21(s, st, roz.rok, false);
      if (!wygr && roz.rok === 2027) bezPolskiMeU21(st);
      break;
    }
    case "EL_U20": wynik = `${msc}. miejsce w Elite League (${pkt} pkt).`; break;
    case "SYRENKA": wynik = msc === 1 ? "Polska wygrywa Turniej Syrenki!" : `${msc}. miejsce w Turnieju Syrenki.`; break;
    case "U19_R2": case "U17_R1": {
      const awans = roz.realne && roz.rodzaj === "U19_R2" ? msc === 1 : msc <= 2;
      const kat = roz.kat; const etykieta = kat === "U19" ? "U-19" : "U-17";
      if (awans) { wynik = `${msc}. miejsce — awans do rundy wiosennej eliminacji ME ${etykieta} (liga A).`; st.zadania.push({ data: `${roz.sezon}-12-0${kat === "U19" ? 4 : 3}`, typ: kat === "U19" ? "los-u19-wiosna" : "los-u17-wiosna", rok: roz.rok }); }
      else wynik = `${msc}. miejsce — bez awansu do ligi A rundy wiosennej (liga B).`;
      break;
    }
    case "U19_R3": case "U17_R2": {
      const kat = roz.kat; const etykieta = kat === "U19" ? "U-19" : "U-17";
      if (msc === 1) {
        wynik = `1. miejsce — awans na ME ${etykieta} ${roz.rok}!`;
        turniej(s, st, kat === "U19" ? { id: `meu19-${roz.rok}`, kat, rodzaj: "ME_U19", rok: roz.rok, nazwa: `ME U-19 ${roz.rok}${roz.rok === 2027 ? " (Czechy)" : ""}`, skrot: "ME U-19", zasady: ["8 drużyn, 2 grupy; dwie pierwsze → półfinały i finał.", "Półfinaliści i zwycięzca baraży o 5. miejsce — awans na MŚ U-20."], pula: UEFA,
          def: { druzyn: 8, grup: 2, wychodzi: 2, trzecie: 0, start: `${roz.rok}-06-28`, dniGrup: [0, 3, 6], dniKO: [10, 14], nazwaKO: ["półfinał", "finał"], gospodarz: roz.rok === 2027 ? "Czechy" : "—" } }
          : { id: `meu17-${roz.rok}`, kat, rodzaj: "ME_U17", rok: roz.rok, nazwa: `ME U-17 ${roz.rok}${roz.rok === 2027 ? " (Łotwa)" : ""}`, skrot: "ME U-17", zasady: ["8 drużyn, 2 grupy; dwie pierwsze → półfinały i finał.", "Uczestnicy turnieju finałowego kwalifikują się na MŚ U-17 (Katar, listopad)."], pula: UEFA,
          def: { druzyn: 8, grup: 2, wychodzi: 2, trzecie: 0, start: `${roz.rok}-05-19`, dniGrup: [0, 3, 6], dniKO: [10, 14], nazwaKO: ["półfinał", "finał"], gospodarz: roz.rok === 2027 ? "Łotwa" : "—" } });
      } else wynik = `${msc}. miejsce — bez awansu na ME ${etykieta} ${roz.rok}.`;
      break;
    }
    case "TOW": wynik = (() => { const pl = mecze.filter((m) => m.dom === "Polska" || m.gosc === "Polska"); const w = pl.filter((m) => (m.dom === "Polska" ? m.gd! > m.gg! : m.gg! > m.gd!)).length; return `Bilans: ${w} zw. z ${pl.length}.`; })(); break;
    default: wynik = msc ? `${msc}. miejsce.` : "Zakończone.";
  }
  roz.stan = "koniec"; roz.wynik = wynik;
  return wynik;
}

function barazLN(s: StanGry, st: StanReprezentacji, roz: RozgrywkiR, cel: "awans" | "utrzymanie", r: Rng) {
  const dyw = roz.dywizja ?? "B"; const rJ = roz.sezon;
  // rywal z sąsiedniej dywizji: o awans — drużyna z dywizji wyższej, o utrzymanie — z niższej (siła wg typowego poziomu dywizji)
  const cl = (cel === "awans" ? { A: 86, B: 82, C: 76, D: 70 } : { A: 80, B: 74, C: 68, D: 64 })[dyw as "A" | "B" | "C" | "D"] ?? 78;
  const ryw = r.wazone(UEFA.filter((x) => x !== "Polska" && !roz.grupy[0].druzyny.includes(x)), (d) => Math.exp(-Math.abs(silaKraju(d) - cl) / 2.5)) ?? "Węgry";
  const b = rozgrywki(st, { id: `lnb${roz.rok}`, kat: "A", typ: "baraze", rodzaj: "LN_BARAZ", rok: roz.rok, sezon: rJ, nazwa: `Liga Narodów — baraż o ${cel} (Dywizja ${dyw})`, skrot: "baraż LN", dywizja: dyw, zasady: ["Dwumecz; rewanż u drużyny z wyższej dywizji. Remis w dwumeczu — dogrywka i karne."] });
  const w = oknaSezonu(rJ)[2];
  const plDomPierwszy = cel === "awans";
  meczPL(st, b, w.dni[0], plDomPierwszy ? "Polska" : ryw, plDomPierwszy ? ryw : "Polska", "baraż LN — 1. mecz", { miejsce: plDomPierwszy ? stadionPL(s, "A", r) : undefined });
  meczPL(st, b, w.dni[1], plDomPierwszy ? ryw : "Polska", plDomPierwszy ? "Polska" : ryw, "baraż LN — rewanż", { pucharowy: true, miejsce: plDomPierwszy ? undefined : stadionPL(s, "A", r) });
  b.stan = "trwa"; zgrupowaniaDla(st, b);
}
/** LN Dywizja A: ćwierćfinał — dwumecz w marcu ze zwycięzcą/wiceliderem innej grupy (rewanż u zwycięzcy grupy). */
function koLN(s: StanGry, st: StanReprezentacji, roz: RozgrywkiR, msc: number, r: Rng) {
  const rJ = roz.sezon; const ryw = r.wazone(UEFA.filter((x) => x !== "Polska" && !roz.grupy[0].druzyny.includes(x)), (d) => Math.exp(-Math.abs(silaKraju(d) - 86) / 2.5)) ?? "Niemcy";
  const k = rozgrywki(st, { id: `lnko${roz.rok}`, kat: "A", typ: "baraze", rodzaj: "LN_KO", rok: roz.rok, sezon: rJ, nazwa: `Liga Narodów ${rJ}/${String(rJ + 1).slice(2)} — faza pucharowa`, skrot: "LN — faza pucharowa", dywizja: "A",
    zasady: ["Ćwierćfinał: dwumecz w marcu, zwycięzca grupy gra rewanż u siebie; remis w dwumeczu — dogrywka i karne (bez reguły bramek wyjazdowych).", "Final Four (czerwiec): półfinały (pary losowane), finał i mecz o 3. miejsce; gospodarz wybierany przez Komitet Wykonawczy UEFA."] });
  const w = oknaSezonu(rJ)[2]; const plRewanz = msc === 1;
  meczPL(st, k, w.dni[0], plRewanz ? ryw : "Polska", plRewanz ? "Polska" : ryw, "ćwierćfinał LN — 1. mecz", { miejsce: plRewanz ? undefined : stadionPL(s, "A", r) });
  meczPL(st, k, w.dni[1], plRewanz ? "Polska" : ryw, plRewanz ? ryw : "Polska", "ćwierćfinał LN — rewanż", { pucharowy: true, miejsce: plRewanz ? stadionPL(s, "A", r) : undefined });
  k.stan = "trwa"; zgrupowaniaDla(st, k);
}
function barazA(s: StanGry, st: StanReprezentacji, roz: RozgrywkiR, r: Rng) {
  const ryw = r.wazone(UEFA.filter((x) => x !== "Polska" && !roz.grupy.find((g) => g.druzyny.includes("Polska"))!.druzyny.includes(x)), (d) => Math.exp(-Math.abs(silaKraju(d) - 78) / 3)) ?? "Albania";
  const b = rozgrywki(st, { id: `baraz${roz.rok}`, kat: "A", typ: "baraze", rodzaj: "BARAZ", rok: roz.rok, sezon: roz.rok - 1, nazwa: `Baraże o ${roz.rodzaj === "EL_EURO" ? "EURO" : "MŚ"} ${roz.rok}`, skrot: "baraże", zasady: ["Półfinał i finał ścieżki — pojedyncze mecze (gospodarz półfinału: drużyna wyżej w rankingu eliminacji), dogrywka i karne."] });
  const w = oknaSezonu(roz.rok - 1)[2];
  meczPL(st, b, w.dni[0], "Polska", ryw, "baraże — półfinał", { pucharowy: true, miejsce: stadionPL(s, "A", r) });
  b.stan = "trwa"; zgrupowaniaDla(st, b);
}
function barazU21(s: StanGry, st: StanReprezentacji, roz: RozgrywkiR, r: Rng) {
  const ryw = roz.rok === 2027 ? "Grecja" : r.wazone(UEFA.filter((x) => x !== "Polska"), (d) => Math.exp(-Math.abs(mlodziezowaSila(d, "U21") - 68) / 2)) ?? "Grecja";
  const b = rozgrywki(st, { id: `barazu21-${roz.rok}`, kat: "U21", typ: "baraze", rodzaj: "BARAZ_U21", rok: roz.rok, sezon: roz.rok - 1, nazwa: `Baraże o ME U-21 ${roz.rok}`, skrot: "baraż U-21", zasady: ["Dwumecz wiceliderów grup (listopad); dogrywka i karne w rewanżu."] });
  const w = oknaSezonu(roz.rok - 2 + (roz.rok % 2 === 1 ? 1 : 0))[1];
  meczPL(st, b, w.dni[0], ryw, "Polska", "baraż ME U-21 — 1. mecz");
  meczPL(st, b, w.dni[1], "Polska", ryw, "baraż ME U-21 — rewanż", { pucharowy: true, miejsce: stadionPL(s, "U21", r) });
  b.stan = "trwa"; zgrupowaniaDla(st, b);
}
function finalyA(s: StanGry, st: StanReprezentacji, rok: number, euro: boolean) {
  const pula = euro ? UEFA : KRAJE.map((k) => k.n);
  turniej(s, st, euro
    ? { id: `euro${rok}`, kat: "A", rodzaj: "EURO", rok, nazwa: rok === 2028 ? "EURO 2028 (Anglia, Szkocja, Walia, Irlandia)" : `EURO ${rok}`, skrot: `EURO ${rok}`, pula,
      zasady: ["24 drużyny, 6 grup; dwie pierwsze z grup i 4 najlepsze trzecie → 1/8 finału.", "Kadra 26-osobowa; pojedyncze żółte kartki anulowane po ćwierćfinałach.", "Kluby dostają od UEFA świadczenie za każdy dzień pobytu zawodnika na turnieju."],
      def: { druzyn: 24, grup: 6, wychodzi: 2, trzecie: 4, start: `${rok}-06-09`, dniGrup: [3, 8, 12], dniKO: [17, 22, 26, 30], nazwaKO: ["1/8 finału", "ćwierćfinał", "półfinał", "finał"], gospodarz: "—" } }
    : { id: `ms${rok}`, kat: "A", rodzaj: "MS", rok, nazwa: `Mistrzostwa Świata ${rok}`, skrot: `MŚ ${rok}`, pula,
      zasady: ["48 drużyn, 12 grup; dwie pierwsze i 8 najlepszych trzecich → 1/16 finału.", "Kadra 26-osobowa.", "Kluby dostają od FIFA świadczenie za każdy dzień pobytu zawodnika na turnieju (w 2026 r. co najmniej 5000 USD dziennie)."],
      def: { druzyn: 48, grup: 12, wychodzi: 2, trzecie: 8, start: `${rok}-06-11`, dniGrup: [3, 8, 13], dniKO: [18, 23, 27, 32, 36], nazwaKO: ["1/16 finału", "1/8 finału", "ćwierćfinał", "półfinał", "finał"], gospodarz: "—" } });
}

/** MŚ U-20 (wrzesień–październik, 24 drużyny) / MŚ U-17 (Katar, listopad, 48 drużyn — od 2025 coroczne). */
function mistrzostwaSwiata(s: StanGry, st: StanReprezentacji, kat: "U20" | "U17", rok: number) {
  const pula = KRAJE.map((k) => k.n);
  if (kat === "U20") return turniej(s, st, { id: `msu20-${rok}`, kat, rodzaj: "MS_U20", rok, nazwa: `MŚ U-20 ${rok}`, skrot: "MŚ U-20", pula,
    zasady: ["24 drużyny, 6 grup; dwie pierwsze i 4 najlepsze trzecie → 1/8 finału.", "Turniej poza oknami FIFA — kluby nie mają obowiązku zwalniania zawodników."],
    def: { druzyn: 24, grup: 6, wychodzi: 2, trzecie: 4, start: `${rok}-09-24`, dniGrup: [0, 3, 6], dniKO: [10, 14, 18, 22], nazwaKO: ["1/8 finału", "ćwierćfinał", "półfinał", "finał"], gospodarz: "—" } });
  return turniej(s, st, { id: `msu17-${rok}`, kat, rodzaj: "MS_U17", rok, nazwa: `MŚ U-17 ${rok}`, skrot: "MŚ U-17", pula,
    zasady: [`48 drużyn, 12 grup; dwie pierwsze i 8 najlepszych trzecich → 1/16 finału. Turniej coroczny${rok <= 2029 ? " w Katarze (2025–2029)" : " — gospodarz wybierany przez FIFA"}.`],
    def: { druzyn: 48, grup: 12, wychodzi: 2, trzecie: 8, start: `${rok}-11-05`, dniGrup: [0, 3, 6], dniKO: [10, 13, 16, 20, 24], nazwaKO: ["1/16 finału", "1/8 finału", "ćwierćfinał", "półfinał", "finał"], gospodarz: rok <= 2029 ? "Katar" : "—" } });
}

/** Wykonanie zadania z kalendarza (losowania, nowe rundy). */
export function wykonajZadanie(s: StanGry, st: StanReprezentacji, z: { typ: string; rok: number; arg?: string }): string | null {
  switch (z.typ) {
    case "los-euro": { const r = losujEliminacje(s, st, "EL_EURO", z.rok); if (!r) return null; const g = r.grupy.find((x) => x.druzyny.includes("Polska"))!; return `🎱 Losowanie eliminacji EURO ${z.rok}${z.rok === 2028 ? " (Belfast)" : ""}: Polska w grupie ${g.nazwa} — rywale: ${g.druzyny.filter((d) => d !== "Polska").join(", ")}.`; }
    case "los-ms": { const r = losujEliminacje(s, st, "EL_MS", z.rok); if (!r) return null; const g = r.grupy.find((x) => x.druzyny.includes("Polska"))!; return `🎱 Losowanie eliminacji MŚ ${z.rok}: Polska w grupie ${g.nazwa} — ${g.druzyny.filter((d) => d !== "Polska").join(", ")}.`; }
    case "los-me-u21": {
      meU21(s, st, 2027, true);
      const el = st.rozgrywki["elu21-2027"];
      if (el?.wynik && /bez awansu|bez ME U-21/.test(el.wynik)) { const za = bezPolskiMeU21(st); return `🎱 Losowanie ME U-21 2027 (Belgrad) bez Polski (${el.wynik.split(" — ")[0]} w eliminacjach): w grupie A Serbia (gospodarz), Anglia, Francja i ${za ?? "Słowacja"}. Start 16 czerwca 2027.`; }
      return "🎱 Losowanie ME U-21 2027 (Belgrad): Polska w grupie A z Serbią (gospodarz), Anglią i Francją. Start 16 czerwca 2027."; }
    case "los-u19-wiosna": case "los-u17-wiosna": {
      const kat: Kat = z.typ === "los-u19-wiosna" ? "U19" : "U17"; const rJ = z.rok - 1;
      const roz = utworzMiniTurniej(s, st, kat, kat === "U19" ? "U19_R3" : "U17_R2", rJ, losStaly(s, `wiosna|${kat}|${z.rok}`), true, " (liga A)");
      if (!roz) return null; const g = roz.grupy[0];
      return `🎱 ${KADRY[kat].nazwa} — losowanie rundy wiosennej eliminacji ME: rywale w grupie — ${g.druzyny.filter((d) => d !== "Polska").join(", ")} (marzec ${z.rok}).`;
    }
    case "tow": towarzyskieOkna(s, st, z.rok, Number(z.arg ?? 0)); return null;
  }
  return null;
}
export { iso };
