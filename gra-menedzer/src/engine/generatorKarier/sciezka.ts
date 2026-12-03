// Spójność ścieżki klubowej zawodnika (z.kariera) — reguły, walidator i naprawa. Używane: przy tworzeniu karier
// (prawdziwe dane, generator), przy wczytaniu starych zapisów, w profilu (sumy) i w testerze scripts/kariery/tester.ts.
//
// Model etapu (WpisKariery): klub, od–do (lata kalendarzowe: „2022” = półrocze/rok, „2023–2025”; do: null = obecny),
// mecze/gole (ligowe; bez meczów rezerw), opcjonalnie: wypozyczenie + z (klub-właściciel), rez (mecze/gole w rezerwach
// tego samego klubu w tym okresie), ck (czyste konta bramkarza), bezStat (statystyki nieznane — nie zero!).
//
// Reguły:
//  R1 od ≤ do; R2 etapy rosnąco wg „od”; R3 etapy własne (nie-wypożyczenia) nie nakładają się (poprzedni.do ≤ następny.od);
//  R4 wypożyczenie zawsze z klubu-właściciela do INNEGO klubu: właściciel = etap własny obejmujący okres wypożyczenia
//     (zapis zagnieżdżony, dane prawdziwe) albo poprzedni etap własny (zapis kolejny, transfery w grze);
//  R5 gra w rezerwach własnego klubu to nie wypożyczenie i nie osobny etap obok pierwszego zespołu — idzie do `rez`;
//  R6 co najwyżej jeden otwarty etap własny (ostatni) i jedno otwarte wypożyczenie; otwarty etap = obecny klub zawodnika;
//  R7 statystyki ≥ 0, gole ≤ mecze·3 (gdy liczba meczów jest pełna), czyste konta ≤ mecze, brak zdublowanych etapów (ta sama rodzina klubu,
//     nakładające się lata i identyczny dorobek > 0 — typowy błąd źródeł: rezerwy skopiowane z pierwszego zespołu);
//  R8 kariera seniorska nie zaczyna się przed 14. rokiem życia (najmłodsi w kadrach gry) ani po bieżącym sezonie.
// Sumy: każdy mecz liczony raz — etap właściciela NIE zawiera meczów z wypożyczeń, `rez` jest osobno, a bieżący sezon
// (z.mecze/z.gole) dolicza się wyłącznie do otwartego etapu.
import type { StanGry, WpisKariery, Zawodnik } from "../types";

/** Rdzeń nazwy klubu bez oznaczeń zespołu rezerw/młodzieży: „ŁKS Łódź II” i „Legia II Warszawa” → rodzina „łks łódź”. */
const _rodziny = new Map<string, string>();
export function rodzinaKlubu(nazwa: string): string {
  const z = _rodziny.get(nazwa);
  if (z !== undefined) return z;
  const r = rodzinaKlubuBez(nazwa);
  if (_rodziny.size > 20000) _rodziny.clear();
  _rodziny.set(nazwa, r);
  return r;
}
function rodzinaKlubuBez(nazwa: string): string {
  return (nazwa || "")
    .replace(/\((?:rezerwy|juniorzy|ME|PE)\)/gi, " ")
    .replace(/^Jong\s+/i, "")
    .replace(/\s+(II|III|2|B|U-?\d{2}|Castilla|Atl[eè]tic|Primavera|Reserves|Akademia)(?=\s|$)/gi, " ")
    .replace(/\s+/g, " ").trim().toLowerCase();
}
/** Czy nazwa to zespół rezerw (II/III/B…) jakiegoś klubu. */
export function toRezerwy(nazwa: string): boolean {
  return /^Jong\s/i.test(nazwa) || /\s(II|III|2|B|Castilla|Atl[eè]tic|Reserves)(\s|$)/i.test(nazwa);
}
export const tenSamKlub = (a: string, b: string) => rodzinaKlubu(a) === rodzinaKlubu(b);

export interface Naruszenie { kod: string; opis: string; i?: number }
export interface KontekstKariery {
  sezon: number;          // bieżący sezon gry
  rokUr?: number;         // rok urodzenia (R8)
  obecnyKlub?: string;    // nazwa klubu, w którym zawodnik jest (R6)
  macierzysty?: string;   // nazwa klubu-właściciela, gdy zawodnik jest wypożyczony
}

const koniec = (w: WpisKariery, sezon: number) => w.do ?? sezon;
/** Najniższy wiek etapu seniorskiego (rocznik; gra przyjmuje do kadr 14–15-latków z akademii). */
const WIEK_MIN = 14;

/** Właściciel wypożyczenia nr i: etap własny obejmujący okres (zagnieżdżenie) albo poprzedni etap własny. */
export function wlascicielWypozyczenia(k: WpisKariery[], i: number, sezon: number): WpisKariery | undefined {
  const w = k[i];
  const wl = k.filter((x) => !x.wypozyczenie);
  const obejm = wl.find((x) => x.od <= w.od && koniec(x, sezon) >= koniec(w, sezon) && (w.z ? tenSamKlub(x.klub, w.z) : true) && !tenSamKlub(x.klub, w.klub));
  if (obejm) return obejm;
  const prev = [...k.slice(0, i)].reverse().find((x) => !x.wypozyczenie);
  if (prev && (!w.z || tenSamKlub(prev.klub, w.z))) return prev;
  return w.z ? { klub: w.z, od: w.od, do: w.do, mecze: 0, gole: 0 } : undefined;
}

/** Walidator — lista naruszeń reguł R1–R8 (pusta = kariera spójna). */
export function sprawdzKariere(k: WpisKariery[], ctx: KontekstKariery): Naruszenie[] {
  const n: Naruszenie[] = [];
  const S = ctx.sezon;
  k.forEach((w, i) => {
    if (!w.klub) n.push({ kod: "R0", opis: "etap bez klubu", i });
    if (w.do !== null && w.do < w.od) n.push({ kod: "R1", opis: `koniec przed początkiem (${w.od}–${w.do})`, i });
    if (i > 0 && w.od < k[i - 1].od) n.push({ kod: "R2", opis: `etapy nie rosną (${k[i - 1].od} → ${w.od})`, i });
    if (w.od > S || (w.do !== null && w.do > S + 1)) n.push({ kod: "R8", opis: `etap w przyszłości (${w.od}–${w.do})`, i });
    if (ctx.rokUr && w.od < ctx.rokUr + WIEK_MIN) n.push({ kod: "R8", opis: `etap seniorski w wieku ${w.od - ctx.rokUr} lat`, i });
    if (w.mecze < 0 || w.gole < 0 || !Number.isFinite(w.mecze) || !Number.isFinite(w.gole)) n.push({ kod: "R7", opis: "ujemne/niepoprawne statystyki", i });
    if (w.gole > Math.max(3, w.mecze * 3) && !w.czesciowe && !w.bezStat) n.push({ kod: "R7", opis: `gole (${w.gole}) nieproporcjonalne do meczów (${w.mecze})`, i });
    if ((w.ck ?? 0) > w.mecze) n.push({ kod: "R7", opis: "więcej czystych kont niż meczów", i });
    if (w.wypozyczenie) {
      const wl = wlascicielWypozyczenia(k, i, S);
      if (!wl) n.push({ kod: "R4", opis: `wypożyczenie do ${w.klub} bez klubu-właściciela`, i });
      else if (tenSamKlub(wl.klub, w.klub)) n.push({ kod: "R5", opis: `wypożyczenie do własnego klubu/rezerw (${wl.klub} → ${w.klub})`, i });
    }
  });
  // R3: etapy własne bez nakładania; R5: rezerwy jako osobny etap obok pierwszego zespołu
  const wl = k.map((w, i) => ({ w, i })).filter((x) => !x.w.wypozyczenie);
  for (let j = 1; j < wl.length; j++) {
    const a = wl[j - 1].w, b = wl[j].w;
    if (a.do === null) n.push({ kod: "R6", opis: `otwarty etap ${a.klub} przed kolejnym (${b.klub})`, i: wl[j - 1].i });
    else if (a.do > b.od) n.push({ kod: "R3", opis: `nakładające się etapy ${a.klub} (${a.od}–${a.do}) i ${b.klub} (od ${b.od})`, i: wl[j].i });
    if (a.klub !== b.klub && tenSamKlub(a.klub, b.klub) && (toRezerwy(a.klub) || toRezerwy(b.klub)) && (a.do ?? S) >= b.od)
      n.push({ kod: "R5", opis: `rezerwy jako osobny etap (${a.klub} / ${b.klub})`, i: wl[j].i });
  }
  // R7: zdublowane etapy (ta sama rodzina, nakładające się lata, identyczny dorobek; etapy rozegrane w grze — `sez` — to osobne zapisy, nie duplikaty)
  for (let a = 0; a < k.length; a++) for (let b = a + 1; b < k.length; b++) {
    const x = k[a], y = k[b];
    if (!x.sez?.length && !y.sez?.length && tenSamKlub(x.klub, y.klub) && x.mecze > 0 && x.mecze === y.mecze && x.gole === y.gole && x.od <= koniec(y, S) && y.od <= koniec(x, S))
      n.push({ kod: "R7", opis: `zdublowany dorobek ${x.klub} / ${y.klub} (${x.mecze} m.)`, i: b });
  }
  // R6: otwarte etapy
  const otwW = k.filter((w) => w.do === null && !w.wypozyczenie), otwL = k.filter((w) => w.do === null && w.wypozyczenie);
  if (otwW.length > 1) n.push({ kod: "R6", opis: `${otwW.length} otwarte etapy własne` });
  if (otwL.length > 1) n.push({ kod: "R6", opis: `${otwL.length} otwarte wypożyczenia` });
  if (ctx.obecnyKlub !== undefined) {
    const otw = k.filter((w) => w.do === null);
    // obecny klub albo jego rezerwy/pierwszy zespół (ta sama rodzina — jeden etap, gra w rezerwach idzie do `rez`)
    const ok = ctx.obecnyKlub === "" ? otw.length === 0 : otw.some((w) => tenSamKlub(w.klub, ctx.obecnyKlub!));
    if (!ok) n.push({ kod: "R6", opis: ctx.obecnyKlub ? `brak otwartego etapu w obecnym klubie (${ctx.obecnyKlub})` : "otwarty etap u zawodnika bez klubu" });
    if (ctx.obecnyKlub && otw.some((w) => !tenSamKlub(w.klub, ctx.obecnyKlub!) && !(ctx.macierzysty && tenSamKlub(w.klub, ctx.macierzysty))))
      n.push({ kod: "R6", opis: "otwarty etap w klubie innym niż obecny/macierzysty" });
  }
  return n;
}

/** Sumy kariery bez podwójnego liczenia: etapy (+ bieżący sezon raz, do otwartego etapu), osobno rezerwy. */
export function sumyKariery(k: WpisKariery[], biezacy?: { mecze: number; gole: number; czysteKonta?: number }) {
  let m = 0, g = 0, ck = 0, rm = 0, rg = 0, nieznane = 0;
  const otw = k.findIndex((w) => w.do === null && w.wypozyczenie) >= 0 ? k.findIndex((w) => w.do === null && w.wypozyczenie) : k.findIndex((w) => w.do === null);
  k.forEach((w, i) => {
    if (w.bezStat) nieznane++;
    m += w.mecze; g += w.gole; ck += w.ck ?? 0; rm += w.rez?.mecze ?? 0; rg += w.rez?.gole ?? 0;
    if (i === otw && biezacy) { m += biezacy.mecze; g += biezacy.gole; ck += biezacy.czysteKonta ?? 0; }
  });
  return { mecze: m, gole: g, czysteKonta: ck, rezMecze: rm, rezGole: rg, nieznane, indeksBiezacego: otw };
}

/** Naprawa (deterministyczna, bez losowania) — po niej sprawdzKariere zwraca pustą listę dla tego samego kontekstu.
 *  Stosowana do karier generowanych i starych zapisów; prawdziwe dane przechodzą przez nią jako zabezpieczenie. */
export function naprawKariere(wej: WpisKariery[], ctx: KontekstKariery): WpisKariery[] {
  let k = naprawRaz(wej, ctx);
  // kroki naprawy wpływają na siebie (np. zdjęte wypożyczenie tworzy nowe nakładanie) — kilka przebiegów do zbieżności
  for (let i = 0; i < 4 && sprawdzKariere(k, ctx).length; i++) k = naprawRaz(k, ctx);
  return k;
}

function naprawRaz(wej: WpisKariery[], ctx: KontekstKariery): WpisKariery[] {
  const S = ctx.sezon;
  let k: WpisKariery[] = (wej ?? []).filter((w) => w && w.klub).map((w) => {
    const x: WpisKariery = { ...w, mecze: Math.max(0, Math.round(Number(w.mecze) || 0)), gole: Math.max(0, Math.round(Number(w.gole) || 0)) };
    x.od = Math.round(Number(x.od) || S);
    if (x.do !== null) x.do = Math.max(x.od, Math.round(Number(x.do)));
    if (x.od > S) x.od = S;
    if (x.do !== null && x.do > S) x.do = S;
    if (ctx.rokUr && x.od < ctx.rokUr + WIEK_MIN) x.od = ctx.rokUr + WIEK_MIN;
    if (x.do !== null && x.do < x.od) x.do = x.od;
    if (x.gole > Math.max(3, x.mecze * 3) && !x.czesciowe && !x.bezStat) x.gole = Math.max(3, x.mecze * 3);
    if (x.ck !== undefined) x.ck = Math.min(x.ck, x.mecze);
    if (!x.wypozyczenie) { delete x.wypozyczenie; delete x.z; }
    return x;
  });
  k = k.map((w, i) => ({ w, i })).sort((a, b) => a.w.od - b.w.od || (a.w.wypozyczenie ? 1 : 0) - (b.w.wypozyczenie ? 1 : 0) || a.i - b.i).map((x) => x.w);
  // zdublowany dorobek (ta sama rodzina, nakładające się lata, identyczne liczby) → zostaje jeden etap (pierwszy zespół)
  for (let a = 0; a < k.length; a++) for (let b = a + 1; b < k.length; b++) {
    const x = k[a], y = k[b];
    if (!x.sez?.length && !y.sez?.length && tenSamKlub(x.klub, y.klub) && x.mecze > 0 && x.mecze === y.mecze && x.gole === y.gole && x.od <= koniec(y, S) && y.od <= koniec(x, S)) {
      const zostaw = toRezerwy(x.klub) && !toRezerwy(y.klub) ? y : x, usun = zostaw === x ? y : x;
      zostaw.od = Math.min(x.od, y.od); zostaw.do = x.do === null || y.do === null ? null : Math.max(x.do, y.do);
      k.splice(k.indexOf(usun), 1); b = a;
    }
  }
  // wypożyczenie do własnej rodziny (np. do własnych rezerw) → to nie wypożyczenie: rezerwy w ramach etapu
  for (const w of k) if (w.wypozyczenie) {
    const i = k.indexOf(w); const wl = wlascicielWypozyczenia(k, i, S);
    if (!wl || tenSamKlub(wl.klub, w.klub)) { delete w.wypozyczenie; delete w.z; }
  }
  // rezerwy obok pierwszego zespołu tej samej rodziny (nakładające się lub sąsiednie) → scalone w jeden etap z `rez`
  for (let j = 0; j < k.length; j++) {
    const a = k[j]; if (a.wypozyczenie) continue;
    for (let l = j + 1; l < k.length; l++) {
      const b = k[l]; if (b.wypozyczenie) continue;
      if (!tenSamKlub(a.klub, b.klub) || a.klub === b.klub || (!toRezerwy(a.klub) && !toRezerwy(b.klub))) break;
      if (koniec(a, S) < b.od) break;
      const [glowny, rez] = toRezerwy(a.klub) ? [b, a] : [a, b];
      const nowy: WpisKariery = { ...glowny, od: Math.min(a.od, b.od), do: a.do === null || b.do === null ? null : Math.max(a.do, b.do) };
      nowy.rez = { mecze: (glowny.rez?.mecze ?? 0) + rez.mecze + (rez.rez?.mecze ?? 0), gole: (glowny.rez?.gole ?? 0) + rez.gole + (rez.rez?.gole ?? 0) };
      if (rez.bezStat && !glowny.bezStat && !rez.mecze) { /* nieznane mecze rezerw — zostaje 0 */ }
      k.splice(l, 1); k[j] = nowy; l = j;
    }
  }
  // nakładanie etapów własnych: krótki etap zawarty w dłuższym → wypożyczenie (gdy inny klub), w przeciwnym razie przycięcie
  for (let j = 1; j < k.length; j++) {
    const b = k[j]; if (b.wypozyczenie) continue;
    const prevI = [...k.keys()].slice(0, j).reverse().find((i) => !k[i].wypozyczenie); if (prevI === undefined) continue;
    const a = k[prevI];
    if (a.do === null || a.do > b.od) {
      const zawarty = b.do !== null && (a.do === null || b.do <= a.do) && b.do - b.od <= 1 && !tenSamKlub(a.klub, b.klub);
      if (zawarty && (a.do === null || a.do > b.do!)) { b.wypozyczenie = true; b.z = a.klub; continue; }
      if (tenSamKlub(a.klub, b.klub) && a.klub === b.klub) { // ten sam klub dwa razy na zakładkę → jeden etap
        a.do = b.do === null || a.do === null ? null : Math.max(a.do, b.do); a.mecze += b.mecze; a.gole += b.gole;
        if (b.ck) a.ck = (a.ck ?? 0) + b.ck; k.splice(j, 1); j--; continue;
      }
      a.do = Math.max(a.od, b.od);
      if (a.do > b.od) b.od = a.do;
    }
  }
  // wypożyczenia: z = właściciel; otwarte wypożyczenie tylko jedno i tylko gdy zawodnik nadal tam gra
  for (let i = 0; i < k.length; i++) { const w = k[i]; if (w.wypozyczenie && !w.z) { const wl = wlascicielWypozyczenia(k, i, S); if (wl) w.z = wl.klub; } }
  // obecny klub: dokładnie jeden otwarty etap w obecnym klubie (albo wypożyczenie + otwarty właściciel)
  if (ctx.obecnyKlub !== undefined) {
    const akt = ctx.obecnyKlub;
    for (const w of k) if (w.do === null && !(akt && tenSamKlub(w.klub, akt)) && !(ctx.macierzysty && tenSamKlub(w.klub, ctx.macierzysty) && !w.wypozyczenie)) w.do = Math.max(w.od, S);
    const wl = k.filter((w) => !w.wypozyczenie);
    for (let j = 0; j < wl.length - 1; j++) if (wl[j].do === null) wl[j].do = Math.max(wl[j].od, Math.min(S, wl[j + 1].od));
    if (akt && !k.some((w) => w.do === null && tenSamKlub(w.klub, akt))) {
      const ost = wl[wl.length - 1];
      const naWyp = !!ctx.macierzysty && !tenSamKlub(ctx.macierzysty, akt);
      const od = Math.max(...k.map((w) => w.do ?? w.od), S - 0);
      if (!naWyp && ost && tenSamKlub(ost.klub, akt)) { // ten sam klub (pierwszy zespół ↔ rezerwy) → etap trwa dalej
        ost.do = null;
        if (toRezerwy(ost.klub) && !toRezerwy(akt)) { ost.rez = { mecze: (ost.rez?.mecze ?? 0) + ost.mecze, gole: (ost.rez?.gole ?? 0) + ost.gole }; ost.klub = akt; ost.mecze = 0; ost.gole = 0; delete ost.ck; }
      } else k.push({ klub: akt, od: Math.min(S, od), do: null, mecze: 0, gole: 0, ...(naWyp ? { wypozyczenie: true, z: ctx.macierzysty } : {}) });
      if (naWyp && ost && ost.do === null && !tenSamKlub(ost.klub, ctx.macierzysty!)) ost.do = Math.max(ost.od, S);
    }
    if (!akt) for (const w of k) if (w.do === null) w.do = Math.max(w.od, S);
  }
  // ostatnie domknięcie: rosnąco, bez nakładania (po zmianach powyżej)
  k.sort((a, b) => a.od - b.od || (a.wypozyczenie ? 1 : 0) - (b.wypozyczenie ? 1 : 0));
  const wl = k.filter((w) => !w.wypozyczenie);
  for (let j = 1; j < wl.length; j++) { const a = wl[j - 1], b = wl[j]; if (a.do === null) a.do = Math.max(a.od, b.od); if (a.do > b.od) { b.od = a.do; if (b.do !== null && b.do < b.od) b.do = b.od; } }
  k.sort((a, b) => a.od - b.od || (a.wypozyczenie ? 1 : 0) - (b.wypozyczenie ? 1 : 0));
  for (let i = 0; i < k.length; i++) { const w = k[i]; if (w.wypozyczenie) { const wl2 = wlascicielWypozyczenia(k, i, S); if (!wl2 || tenSamKlub(wl2.klub, w.klub)) { delete w.wypozyczenie; delete w.z; } } }
  const otwL = k.filter((w) => w.do === null && w.wypozyczenie); for (const w of otwL.slice(0, -1)) w.do = Math.max(w.od, S);
  return k;
}

/** Kontekst kariery zawodnika ze stanu gry (bieżący sezon, rok urodzenia, obecny i macierzysty klub). */
export function kontekstZawodnika(s: Pick<StanGry, "sezon" | "kluby">, z: Zawodnik): KontekstKariery {
  const rokUr = z.dataUr && /\d{4}$/.test(z.dataUr) ? Number(z.dataUr.slice(-4)) : s.sezon - z.wiek;
  const ctx: KontekstKariery = { sezon: s.sezon, rokUr };
  if (z.klubId && s.kluby[z.klubId]) ctx.obecnyKlub = s.kluby[z.klubId].nazwa;
  if (z.macierzysty && s.kluby[z.macierzysty]) ctx.macierzysty = s.kluby[z.macierzysty].nazwa;
  return ctx;
}

/** Stare zapisy i strażnik: każda kariera w świecie zgodna z regułami (naprawa tylko tam, gdzie są naruszenia). */
export function uporzadkujKariery(s: Pick<StanGry, "sezon" | "kluby" | "zawodnicy">): number {
  let n = 0;
  for (const z of Object.values(s.zawodnicy ?? {})) {
    if (!z) continue;
    const ctx = kontekstZawodnika(s, z);
    if (!Array.isArray(z.kariera)) z.kariera = [];
    if (sprawdzKariere(z.kariera, ctx).length) { z.kariera = naprawKariere(z.kariera, ctx); n++; }
  }
  return n;
}

const lataEtapu = (w: WpisKariery) => (w.do === null ? `od ${w.od}` : w.do !== w.od ? `${w.od}–${w.do}` : `${w.od}`);
const odmM = (n: number) => `${n} ${n === 1 ? "mecz" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "mecze" : "meczów"}`;
const odmG = (n: number) => `${n} ${n === 1 ? "gol" : n % 10 >= 2 && n % 10 <= 4 && (n % 100 < 10 || n % 100 >= 20) ? "gole" : "goli"}`;

/** Ścieżka klubowa słownie (biografia): juniorzy → etapy własne z wypożyczeniami i rezerwami → sumy (bez podwójnego liczenia). */
export function opisSciezki(k: WpisKariery[], opcje: { juniorzy?: string[]; biezacy?: { mecze: number; gole: number }; bramkarz?: boolean } = {}): string[] {
  const t: string[] = [];
  if (opcje.juniorzy?.length) t.push(`Juniorzy: ${opcje.juniorzy.join(", ")}.`);
  const wl = k.filter((w) => !w.wypozyczenie);
  const czesci = wl.map((w) => {
    const wyp = k.filter((x) => x.wypozyczenie && (x.z ? tenSamKlub(x.z, w.klub) : false) && x.od >= w.od && (w.do === null || x.od <= w.do));
    const dop: string[] = [];
    if (w.rez?.mecze) dop.push(`także rezerwy`);
    if (wyp.length) dop.push(`${wyp.length === 1 ? "wypożyczenie" : "wypożyczenia"}: ${wyp.map((x) => `${x.klub} ${lataEtapu(x)}`).join(", ")}`);
    return `${w.klub} (${lataEtapu(w)}${dop.length ? `; ${dop.join("; ")}` : ""})`;
  });
  // wypożyczenia bez przypisanego właściciela na liście (np. sprzed pierwszego etapu własnego)
  const luzem = k.filter((x) => x.wypozyczenie && !wl.some((w) => x.z && tenSamKlub(x.z, w.klub) && x.od >= w.od && (w.do === null || x.od <= w.do)));
  for (const x of luzem) czesci.push(`${x.klub} (${lataEtapu(x)}; wypożyczenie${x.z ? ` z ${x.z}` : ""})`);
  if (czesci.length) t.push(`${czesci.join(" → ")}.`);
  const s = sumyKariery(k, opcje.biezacy);
  if (s.mecze > 0) t.push(`Łącznie w lidze: ${odmM(s.mecze)}${s.nieznane ? "+" : ""}${opcje.bramkarz ? (s.czysteKonta ? `, ${s.czysteKonta} czystych kont` : "") : `, ${odmG(s.gole)}`}${s.rezMecze ? `; w rezerwach ${odmM(s.rezMecze)}` : ""}.`);
  return t;
}
