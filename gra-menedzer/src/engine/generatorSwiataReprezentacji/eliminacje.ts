// Eliminacje kolejnych edycji turniejów bez osobnego modelu (kariera bez końca): ME U-19 i U-17 (runda 1 i runda elitarna),
// Puchar Narodów OFC (runda kwalifikacyjna), Złoty Puchar (Liga Narodów CONCACAF jako eliminacje), MŚ kobiet (eliminacje
// konfederacji), turnieje młodzieżowe AFC, CAF (strefy), CONCACAF i OFC, CHAN. Wspólny silnik: rundy grupowe (mini-turniej
// w jednym kraju albo mecz i rewanż), losowanie z koszyków wg siły, terminy w oknach FIFA, gospodarze turnieju z awansem
// z urzędu (nie grają w eliminacjach), `awans` = dokładnie tyle drużyn, ile miejsc ma turniej (`inne.miejsca`).
import { dniOkna, okna, plus } from "./kalendarz";
import { krajeKonf, PO_KODZIE, type Konf } from "./kraje";
import { pkt, type Ctx } from "./kontekst";
import { dwumecz, grupaPolskiPZPN, LITERY, lustroGrupy, nowaEdycja, terminarzGrupy, zwyciezcaDwumeczu } from "./formaty";
import { koszyki, losujGrupy, rankingMiejsca, type Rng } from "./silnik";
import type { Edycja, GrupaS, KatS } from "./typy";

/** Siła do koszyków: ranking kobiet albo ranking FIFA (kadry młodzieżowe — siła federacji). */
export const silaKw = (c: Ctx, kat: KatS) => (k: string) => (kat === "K" ? c.sw.pktK[k] ?? 900 : pkt(c, k));
/** Drużyny konfederacji (bez zawieszonych i gospodarzy), kobiety — tylko z rankingiem. */
export function pulaKonf(c: Ctx, konf: Konf, kat: KatS, bez: string[] = []): string[] {
  return krajeKonf(konf, silaKw(c, kat)).filter((k) => !bez.includes(k) && !PO_KODZIE[k]?.zawieszony && (kat !== "K" || c.sw.pktK[k] != null));
}

/** Okno FIFA roku zaczynające się w miesiącu (`"03"`, `"06"`, `"09"`, `"11"`). */
/** Pary rozdzielane przez UEFA w losowaniach (decyzje Komitetu Wykonawczego UEFA). */
export const UEFA_ZAKAZ = [["ARM", "AZE"], ["BLR", "UKR"], ["GIB", "ESP"], ["KOS", "BIH"], ["KOS", "SRB"]];
export const oknoMies = (rok: number, mies: string) => okna(rok).find((o) => o.od.slice(5, 7) === mies) ?? okna(rok).find((o) => o.od.slice(5, 7) >= mies) ?? okna(rok)[0];
/** Dni mini-turnieju w oknie: co 3 dni od drugiego dnia okna (3 kolejki w oknie 9-dniowym). */
export const dniTurnieju = (rok: number, mies: string, n = 3) => { const o = oknoMies(rok, mies); return Array.from({ length: n }, (_, i) => plus(o.od, 2 + 3 * i)); };
/** Dni meczu i rewanżu: okno wrzesień/październik (4 dni) + listopad (2 dni) roku `rok`. */
export const dniJesieni = (rok: number) => [...dniOkna(oknoMies(rok, "09"), "inne"), ...dniOkna(oknoMies(rok, "11"), "inne")];

export interface DefEl { id: string; def: string; nazwa: string; skrot: string; kat: KatS; konf: Konf; rok: number; miejsca: number; gosp: string[]; zasady: string[]; zrodla: string[]; I?: [number, number] }
/** Nowa edycja eliminacji: miejsca i gospodarze (awans z urzędu) w `inne`. */
export function nowaElim(d: DefEl): Edycja {
  const g = d.gosp.filter((k) => PO_KODZIE[k]);
  return nowaEdycja({ id: d.id, def: d.def, nazwa: d.nazwa, skrot: d.skrot, kat: d.kat, konf: d.konf, rok: d.rok, I: d.I ?? [0, 0], orient: true,
    zasady: [...d.zasady, ...(g.length ? [`Gospodarz turnieju (${g.map((k) => PO_KODZIE[k].n).join(", ")}) ma awans z urzędu i nie gra w eliminacjach.`] : [])], zrodla: d.zrodla,
    inne: { miejsca: [String(d.miejsca)], gosp: g } });
}
export const miejscaEl = (e: Edycja) => Number(e.inne?.miejsca?.[0] ?? 0);

/** Runda grupowa: `grup` grup (po ≤ 4 drużyny), koszyki wg siły. `turniej` — każdy z każdym w jednym kraju (gospodarz grupy
 *  gra u siebie, reszta na terenie neutralnym); inaczej mecz i rewanż. `pl` — grupa Polski z generatora PZPN (lustro). */
export function rundaGrupowa(c: Ctx, e: Edycja, r: Rng, druz: string[], o: { prefix: string; etykieta: string; grup?: number; dni: string[]; turniej?: boolean; pl?: { kody: string[]; mecze: { id: string; d: string; a: string; b: string }[] } | null; bilans?: boolean }) {
  const s = silaKw(c, e.kat);
  const pl = o.pl && o.pl.kody.length >= 3 && o.pl.kody.every((k) => PO_KODZIE[k]) ? o.pl : null;
  const lista = druz.filter((k) => !pl?.kody.includes(k)).sort((a, b) => s(b) - s(a));
  const n = Math.max(1, o.grup ?? Math.ceil(lista.length / 4));
  const gr = lista.length ? losujGrupy(r, koszyki(lista, n), n, { maks: 4, ...(e.konf === "UEFA" ? { rozdziel: UEFA_ZAKAZ } : {}) }) : [];
  let i = 0;
  if (pl) { const g: GrupaS = { n: `${o.prefix}${LITERY[i++]}`, d: pl.kody, ...(o.bilans ? { k: "b" as const } : {}) }; e.grupy.push(g); lustroGrupy(e, g, pl.mecze, o.etykieta); }
  for (const d of gr) {
    if (!d.length) continue;
    const g: GrupaS = { n: `${o.prefix}${LITERY[i++] ?? String(i)}`, d, ...(o.bilans ? { k: "b" as const } : {}) }; e.grupy.push(g);
    // mini-turniej: gospodarzem grupy drużyna z losowania (w praktyce zgłoszenia federacji)
    if (o.turniej) terminarzGrupy(e, g, d.length === 4 || d.length === 3 ? o.dni : [...o.dni, ...o.dni.map((x) => plus(x, 1))], r, { neutral: true, gosp: [r.wybierz(d)], etykieta: o.etykieta });
    else terminarzGrupy(e, g, o.dni, r, { dwumecz: true, etykieta: o.etykieta });
  }
}
/** Kolejność awansu z rundy: zwycięzcy grup (ranking), potem drugie miejsca, trzecie… */
export function kolejnoscRundy(e: Edycja, prefix: string): string[] {
  const gr = e.grupy.filter((g) => g.n.startsWith(prefix)); const maks = Math.max(0, ...gr.map((g) => g.d.length));
  const out: string[] = []; for (let m = 1; m <= maks; m++) out.push(...rankingMiejsca(gr, e.mecze, m).map((w) => w.d));
  return out;
}
/** Koniec eliminacji: gospodarze z urzędu + kolejni z listy — dokładnie `miejsca` drużyn. */
export function zakonczEl(e: Edycja, lista: string[]) {
  const g = e.inne?.gosp ?? [];
  e.awans = [...g, ...lista.filter((k) => !g.includes(k))].filter((k, i, t) => t.indexOf(k) === i).slice(0, miejscaEl(e));
  e.stan = "koniec";
}

// ════════ UEFA: ME U-19 / ME U-17 — runda 1 (listopad) i runda elitarna (marzec) ════════
/** Runda 1: wszystkie federacje UEFA poza gospodarzem, mini-turnieje grup po 4 (listopad roku poprzedniego); najwyżej notowane
 *  ponad pełne grupy — wolny los do rundy elitarnej. Runda elitarna: 28 drużyn, 7 grup po 4 (marzec); zwycięzcy grup → turniej. */
export function utworzElMlUefa(c: Ctx, kat: "U19" | "U17", rok: number, gosp: string[]): Edycja {
  const id = `elme${kat.toLowerCase()}-${rok}`; const r = c.los(id); const nz = kat === "U19" ? "U-19" : "U-17";
  const e = nowaElim({ id, def: "elim-ml-uefa", nazwa: `Eliminacje ME ${nz} ${rok}`, skrot: `el. ME ${nz}`, kat, konf: "UEFA", rok, miejsca: 8, gosp,
    zasady: [`Runda 1 (listopad ${rok - 1}): wszystkie federacje UEFA poza gospodarzem, grupy po 4 rozgrywane jako mini-turnieje w jednym kraju (każdy z każdym); dwie pierwsze drużyny → runda elitarna, najwyżej notowani ponad pełne grupy — wolny los.`,
      `Runda elitarna (marzec ${rok}): 28 drużyn w 7 grupach po 4 (mini-turnieje); zwycięzcy grup awansują na turniej finałowy (8 drużyn z gospodarzem).`,
      "Losowanie z koszyków wg współczynnika (w grze: siła federacji); terminy w oknach FIFA — orientacyjnie."], zrodla: [] });
  const druz = pulaKonf(c, "UEFA", kat, gosp);
  const pl = gosp.includes("POL") ? null : grupaPolskiPZPN(c, `${kat === "U19" ? "u19_r2" : "u17_r1"}-${rok}`);
  const bezPl = druz.filter((k) => !pl?.kody.includes(k));
  const wolny = bezPl.slice(0, bezPl.length % 4); // najwyżej notowani — wolny los
  e.inne!.wolny = wolny;
  rundaGrupowa(c, e, r, bezPl.filter((k) => !wolny.includes(k)), { prefix: "R1-", etykieta: "Runda 1, grupa", grup: Math.floor(bezPl.length / 4), dni: dniTurnieju(rok - 1, "11"), turniej: true, pl });
  e.etap = "r1"; return e;
}
export function dalejElMlUefa(c: Ctx, e: Edycja) {
  const kat = e.kat as "U19" | "U17";
  if (e.etap === "r1") {
    if (c.dzis < `${e.rok - 1}-12-05`) return; // losowanie rundy elitarnej na początku grudnia (po losowaniu PZPN)
    const wolny = e.inne!.wolny ?? [];
    const druz = [...wolny, ...kolejnoscRundy(e, "R1-")].slice(0, 28);
    const pl = druz.includes("POL") ? grupaPolskiPZPN(c, `${kat === "U19" ? "u19_r3" : "u17_r2"}-${e.rok}`) : null;
    const reszta = druz.filter((k) => !pl?.kody.includes(k));
    rundaGrupowa(c, e, c.los(`${e.id}|elit`), reszta, { prefix: "E-", etykieta: "Runda elitarna, grupa", grup: Math.ceil(reszta.length / 4), dni: dniTurnieju(e.rok, "03"), turniej: true, pl });
    e.etap = "elit"; return;
  }
  zakonczEl(e, kolejnoscRundy(e, "E-"));
}

// ════════ OFC: runda kwalifikacyjna Pucharu Narodów (format 2024: cztery najniżej notowane, turniej w jednym kraju) ════════
/** Drużyny spoza `miejsca − 1` najwyżej notowanych grają turniej kwalifikacyjny (listopad roku poprzedniego) o ostatnie miejsce. */
export function utworzElOfc(c: Ctx, o: { id: string; nazwa: string; skrot: string; kat: KatS; rok: number; miejsca: number; gosp: string[]; dni: string[] }): Edycja {
  const r = c.los(o.id);
  const e = nowaElim({ id: o.id, def: "elim-ofc", nazwa: o.nazwa, skrot: o.skrot, kat: o.kat, konf: "OFC", rok: o.rok, miejsca: o.miejsca, gosp: o.gosp,
    zasady: [`Najwyżej notowane drużyny OFC (ranking FIFA) mają bezpośredni awans; pozostałe grają turniej kwalifikacyjny w jednym kraju (każdy z każdym) — zwycięzca zajmuje ostatnie miejsce w turnieju finałowym (${o.miejsca} drużyn, format Pucharu Narodów OFC 2024).`, "Termin w oknie FIFA — orientacyjnie."], zrodla: [] });
  const pula = pulaKonf(c, "OFC", o.kat, o.gosp);
  const bezp = pula.slice(0, Math.max(0, o.miejsca - 1 - e.inne!.gosp.length)); const kw = pula.filter((k) => !bezp.includes(k));
  e.inne!.bezp = bezp;
  if (kw.length >= 2) rundaGrupowa(c, e, r, kw, { prefix: "Q-", etykieta: "Turniej kwalifikacyjny, grupa", grup: Math.ceil(kw.length / 4), dni: o.dni, turniej: true });
  e.etap = "q"; return e;
}
export function dalejElOfc(_c: Ctx, e: Edycja) {
  const q = e.grupy.filter((g) => g.n.startsWith("Q-"));
  zakonczEl(e, [...(e.inne!.bezp ?? []), ...rankingMiejsca(q, e.mecze, 1).map((w) => w.d), ...kolejnoscRundy(e, "Q-")]);
}

// ════════ CONCACAF: Liga Narodów jako eliminacje Złotego Puchar (od 2029) ════════
/** Liga A (16 drużyn) i liga B (16) — po 4 grupy po 4, mecz i rewanż (wrzesień–listopad roku poprzedniego). Złoty Puchar (16):
 *  zwycięzcy i wicemistrzowie grup ligi A, zwycięzcy grup ligi B, trzecie drużyny ligi A; gospodarze z urzędu kosztem ostatnich. */
export function utworzElGc(c: Ctx, rok: number, gosp: string[]): Edycja {
  const id = `elgc${rok}`; const r = c.los(id);
  const e = nowaElim({ id, def: "elim-gc", nazwa: `Liga Narodów CONCACAF ${rok - 1}/${String(rok).slice(2)} — eliminacje Złotego Pucharu ${rok}`, skrot: `el. Złotego Pucharu ${rok}`, kat: "A", konf: "CONCACAF", rok, miejsca: 16, gosp, I: [15, 15],
    zasady: [`Liga A: 16 najwyżej notowanych drużyn, liga B: kolejne 16 — po 4 grupy po 4, mecz i rewanż (okna FIFA wrzesień–listopad ${rok - 1}); pozostali — liga C (bez prawa gry w turnieju).`,
      "Złoty Puchar (16 drużyn): zwycięzcy i wicemistrzowie grup ligi A, zwycięzcy grup ligi B i trzecie drużyny ligi A.", "Kolejność w grupie (CONCACAF): punkty, bilans bramek, gole, mecze bezpośrednie.", "Waga w rankingu FIFA: I = 15."], zrodla: [] });
  e.par = { wyjazdowe: true };
  const pula = pulaKonf(c, "CONCACAF", "A", gosp); const dni = dniJesieni(rok - 1);
  rundaGrupowa(c, e, r, pula.slice(0, 16), { prefix: "A-", etykieta: "Liga A, grupa", grup: 4, dni, bilans: true });
  rundaGrupowa(c, e, r, pula.slice(16, 32), { prefix: "B-", etykieta: "Liga B, grupa", grup: 4, dni, bilans: true });
  e.etap = "liga"; return e;
}
export function dalejElGc(_c: Ctx, e: Edycja) {
  const A = e.grupy.filter((g) => g.n.startsWith("A-")), B = e.grupy.filter((g) => g.n.startsWith("B-"));
  const m = (g: GrupaS[], i: number) => rankingMiejsca(g, e.mecze, i).map((w) => w.d);
  zakonczEl(e, [...m(A, 1), ...m(A, 2), ...m(B, 1), ...m(A, 3), ...m(B, 2), ...m(A, 4)]);
}

// ════════ Eliminacje grupowe ogólne (MŚ kobiet w konfederacjach, turnieje młodzieżowe AFC / CONCACAF, U-23 CAF) ════════
/** Grupy po ≤ 4 (mini-turnieje albo mecz i rewanż), awans: zwycięzcy grup, potem najlepsze drugie, trzecie… do liczby miejsc.
 *  `strefy` — osobne rundy stref (CAF: UNAF, WAFU A/B, UNIFFAC, CECAFA, COSAFA) z liczbą miejsc każdej strefy. */
export function utworzElGrupowe(c: Ctx, o: DefEl & { dni: string[]; turniej?: boolean; bilans?: boolean; pula?: string[]; strefy?: [string, string[], number][] }): Edycja {
  const r = c.los(o.id); const e = nowaElim(o);
  const g = e.inne!.gosp; const pula = (o.pula ?? pulaKonf(c, o.konf, o.kat)).filter((k) => !g.includes(k) && PO_KODZIE[k] && !PO_KODZIE[k].zawieszony && (o.kat !== "K" || c.sw.pktK[k] != null));
  if (o.strefy) {
    // miejsce gospodarza odejmowane jego strefie
    const strefy = o.strefy.map(([n, l, m]) => [n, l.filter((k) => pula.includes(k)), Math.max(0, m - g.filter((k) => l.includes(k)).length)] as [string, string[], number]);
    e.inne!.strefy = strefy.map(([n, , m]) => `${n}:${m}`);
    for (const [n, l] of strefy) if (l.length) rundaGrupowa(c, e, r, l, { prefix: `${n}-`, etykieta: `Strefa ${n.replace("_", " ")}, grupa`, dni: o.dni, turniej: o.turniej, bilans: o.bilans });
  } else rundaGrupowa(c, e, r, pula, { prefix: "G-", etykieta: "Grupa", dni: o.dni, turniej: o.turniej, bilans: o.bilans });
  e.etap = "grupy"; return e;
}
export function dalejElGrupowe(_c: Ctx, e: Edycja) {
  const st = e.inne?.strefy;
  if (!st) { zakonczEl(e, kolejnoscRundy(e, "G-")); return; }
  // strefy: każda wypełnia swoje miejsca, nadwyżka (strefa bez drużyn) — najlepsi z pozostałych
  const wyb: string[] = []; const reszta: string[] = [];
  for (const s of st) { const [n, m] = s.split(":"); const k = kolejnoscRundy(e, `${n}-`); wyb.push(...k.slice(0, Number(m))); reszta.push(...k.slice(Number(m))); }
  zakonczEl(e, [...wyb, ...reszta]);
}

// ════════ CAF U-23: dwie rundy dwumeczów (format eliminacji PNA U-23 2023/2027) ════════
export function utworzElPary(c: Ctx, o: DefEl & { dni: [string, string][] }): Edycja {
  const e = nowaElim(o); const pula = pulaKonf(c, o.konf, o.kat, e.inne!.gosp);
  const ile = Math.min(pula.length, 4 * (o.miejsca - e.inne!.gosp.length)); // 2 rundy: 4 drużyny na każde miejsce
  const druz = pula.slice(0, ile); const r = c.los(o.id); const t = r.tasuj(druz.slice(ile / 2)); const top = druz.slice(0, ile / 2);
  top.forEach((a, i) => { if (t[i]) dwumecz(e, a, t[i], o.dni[0][0], o.dni[0][1], "runda 1", `R1-${i + 1}`); });
  e.inne!.dni2 = o.dni[1]; e.etap = "r1"; return e;
}
export function dalejElPary(c: Ctx, e: Edycja) {
  if (e.etap === "r1") {
    const zw = [...new Set(e.mecze.filter((m) => m.dw?.startsWith("R1")).map((m) => m.dw!))].map((k) => zwyciezcaDwumeczu(e, k)).filter((x): x is string => !!x);
    const r = c.los(`${e.id}|r2`); const t = r.tasuj(zw); const [d1, d2] = e.inne!.dni2;
    for (let i = 0; i + 1 < t.length; i += 2) dwumecz(e, t[i], t[i + 1], d1, d2, "runda 2", `R2-${i / 2 + 1}`);
    e.etap = "r2"; return;
  }
  const zw = [...new Set(e.mecze.filter((m) => m.dw?.startsWith("R2")).map((m) => m.dw!))].map((k) => zwyciezcaDwumeczu(e, k)).filter((x): x is string => !!x);
  const przeg = e.mecze.filter((m) => m.dw?.startsWith("R2")).flatMap((m) => [m.a, m.b]).filter((k) => !zw.includes(k));
  zakonczEl(e, [...zw, ...przeg]);
}
