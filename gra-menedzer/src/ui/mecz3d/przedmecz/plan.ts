// 2.1.24 (tunel i szpaler, PLAN_MECZ3D pkt 3 i 5): plan sekwencji przedmeczowej — czysta funkcja bez three.js, DOM i losowania.
// Jedna wersja dla stadionu 11 × 11, hali futsalu i areny plażowej: różnice tylko w parametrach obiektu (`obiektPrzedmeczu`).
// Kolejność wyjścia (film 7, wzorzec N1–N14): sędziowie na czele, za nimi kapitanowie prowadzący drużyny (kolumna jak w starej
// scenie — realizm3d/wyjscieDruzyn: kapitan na czele, rytuał „ostatni z tunelu” na końcu), przy każdym zawodniku
// dziecko z eskorty (gdy rozgrywki je mają), drużyny dwiema kolumnami. Potem szereg (szpaler) twarzą do kamery głównej i przejazd
// kamery wzdłuż zawodników. Bez rnd() silnika i bez Math.random (kolejność i gesty z tożsamości zawodników): wynik meczu nietknięty.

import { CZAS_POWITANIA, KONIEC_LOSOWANIA, kadrPowitania } from "../../mecz2/silnik/obraz/usciskiPrzedmeczu";
export type Dyscyplina3D = "11" | "futsal" | "plaza";
export type Punkt = [number, number];

/** Parametry obiektu dla przedmeczu (MODEL; wymiary boiska z profilu sceny). */
export interface ObiektPrzedmeczu {
  dyscyplina: Dyscyplina3D;
  boisko: { dl: number; sz: number };
  /** wylot tunelu / drzwi na płytę (x, z) i kierunek wyjścia (jednostkowy, w stronę boiska) */ wylot: Punkt; kierunek: Punkt;
  /** korytarz tunelu: szerokość, wysokość, długość [m]; null — wyjście bez tunelu (plaża: wejście z piasku) */
  korytarz: { szer: number; wys: number; dl: number } | null;
  /** linia szeregu: z (x = 0 to środek) i rozstaw zawodników w szeregu [m] */ zSzeregu: number; rozstaw: number;
  /** prędkość marszu [m/s] i odstęp między kolejnymi w kolumnie [m] */ v: number; odstep: number;
  /** podpis wyjścia w obiekcie (dla belki i testów) */ nazwaWyjscia: "tunel" | "drzwi" | "wejście";
  /** 2.1.27 (plaża): ranga wyjścia, brama wejściowa (ranga „brama”, bez korytarza) i długość maty / podestu od wylotu do linii bocznej [m] */
  ranga?: RangaPrzedmeczu; brama?: { szer: number; wys: number } | null; mata?: number;
}

/** 2.1.27 (prośba gracza G44 — na plaży też wyjście z tunelu): ranga wyjścia na arenie plażowej z danych rozgrywek meczu.
 *  „pelny” — kadra (reprezentacja) i finały (mecz finałowy, finał Pucharu, Superpuchar, turniej finałowy MP): pełny tunel z płótnem;
 *  „krotszy” — Ekstraklasa i I liga plażowa (poziom 1–2; Puchar Polski poza finałem): krótszy tunel; „brama” — niższe szczeble i turnieje
 *  amatorskie (poziom ≥ 3): prosta brama wejściowa. FIFA Beach Soccer Laws of the Game 2024/25 nie opisują wyjścia drużyn ani tunelu
 *  (Przepis 1 — tylko pole gry, strefa zmian i reklamy ≥ 1 m od linii): podział na rangi i wymiary — MODEL. */
export type RangaPrzedmeczu = "pelny" | "krotszy" | "brama";
const FINALY = ["final", "pucharFinal", "superpuchar", "turniejMP"];
export function rangaPrzedmeczuPlazy(r?: { poziom?: number; faza?: string; kadra?: boolean } | null): RangaPrzedmeczu {
  if (!r) return "krotszy";
  if (r.kadra || (r.faza && FINALY.includes(r.faza))) return "pelny";
  return (r.poziom ?? 1) <= 2 ? "krotszy" : "brama";
}
/** Wymiary wyjścia wg rangi (MODEL — lekkie konstrukcje aren tymczasowych: stelaż z rur i płótno; brak wzoru w źródłach). */
export const WYJSCIE_PLAZY: Record<RangaPrzedmeczu, { korytarz: { szer: number; wys: number; dl: number } | null; brama: { szer: number; wys: number } | null }> = {
  pelny: { korytarz: { szer: 2.6, wys: 2.7, dl: 9 }, brama: null },
  krotszy: { korytarz: { szer: 2.4, wys: 2.5, dl: 5 }, brama: null },
  brama: { korytarz: null, brama: { szer: 2.8, wys: 2.6 } },
};
/** Wylot na plaży: narożna przerwa między trybuną po stronie kamery TV (S: front sz/2 + 6, długość dl + 4 — arena3d.ARENA.odLinii)
 *  a trybuną za linią końcową (E: front dl/2 + 5, długość sz + 6); kierunek ukośny ku narożnikowi pola, tak by mata (podest) z wylotu
 *  sięgała linii bocznej przy chorągiewce, a kolumny mijały koniec siatki za bramką (x = dl/2 + 3,2, z ≤ sz/2 + 2) i ławki (|x| ≤ 9,2). Wylot (dl/2 + 3; sz/2 + 4).
 *  MODEL; test sekcji 100 sprawdza obrys prawdziwej areny (Box3 trybun, ławek, siatek) — tunel nie wchodzi w żadną z brył. */
export function wylotPlazy(boisko: { dl: number; sz: number }): { wylot: Punkt; kierunek: Punkt } {
  const k = Math.hypot(0.7, 0.714); return { wylot: [boisko.dl / 2 + 3, boisko.sz / 2 + 4], kierunek: [-0.7 / k, -0.714 / k] };
}

/** Obiekt przedmeczu wg dyscypliny — stadion: tunel pod trybuną główną (strona kamery TV, +z) między ławkami; hala: drzwi
 *  w narożniku przy trybunie głównej (krótki korytarz); plaża (2.1.27): tunel z płótna w narożnej przerwie między trybunami
 *  tymczasowymi, długość wg rangi rozgrywek, najniższe szczeble — brama wejściowa (bez korytarza). MODEL. */
export function obiektPrzedmeczu(d: Dyscyplina3D, boisko: { dl: number; sz: number }, /** 2.1.27: plaża — ranga wyjścia (rangaPrzedmeczuPlazy); bez — „krotszy” */ ranga?: RangaPrzedmeczu): ObiektPrzedmeczu {
  const { dl, sz } = boisko;
  if (d === "futsal") return { dyscyplina: d, boisko, wylot: [-(dl / 4) - 3.4, sz / 2 + 3.2], kierunek: [0, -1], korytarz: { szer: 2.4, wys: 2.6, dl: 6 },
    zSzeregu: sz / 2 - 4, rozstaw: 0.95, v: 1.9, odstep: 1.15, nazwaWyjscia: "drzwi" };
  if (d === "plaza") { // 2.1.27 (G44): tunel plażowy wg rangi rozgrywek w narożnej przerwie między trybunami tymczasowymi (wylotPlazy)
    const r = ranga ?? "krotszy", W = WYJSCIE_PLAZY[r], { wylot, kierunek } = wylotPlazy(boisko);
    return { dyscyplina: d, boisko, wylot, kierunek, korytarz: W.korytarz, ranga: r, brama: W.brama, mata: Math.round(((wylot[1] - sz / 2) / -kierunek[1] + 0.6) * 100) / 100,
      zSzeregu: sz / 2 - 5, rozstaw: 0.95, /* 2.1.27: dłuższa droga z narożnika (MODEL) */ v: 1.9, odstep: 1.1, nazwaWyjscia: r === "brama" ? "wejście" : "tunel" }; }
  return { dyscyplina: d, boisko, wylot: [0, sz / 2 + 4.6], kierunek: [0, -1], korytarz: { szer: 3.4, wys: 3.1, dl: 14 },
    zSzeregu: sz / 2 - 13, rozstaw: 0.95, v: 2.1, odstep: 1.2, nazwaWyjscia: "tunel" };
}

export type Rola = "sedzia" | "kapitan" | "zawodnik" | "dziecko";
export interface Uczestnik {
  /** id ciała / sędziego; dziecko: `esk:<id zawodnika>` */ id: string; rola: Rola;
  /** -1 sędziowie (środek), 0 gospodarze, 1 goście */ kol: -1 | 0 | 1;
  /** miejsce w kolejności wyjścia (0 = pierwszy z tunelu) */ nr: number;
  /** opóźnienie startu [s] i droga (łamana) z tunelu na miejsce w szeregu */ start: number; droga: Punkt[];
  /** dziecko: indeks instancji eskorty i zawodnik, którego prowadzi */ esk?: number; prowadzi?: string;
  /** 2.1.27: rezerwowy (plaża — wychodzi z drużyną i staje w szeregu; ciało buduje scena tylko na przedmecz) */ rezerwowy?: true;
}

/** 2.1.27 (G44, plaża): kolejność kolumny — kapitan na czele i reszta wg realizm3d/wyjscieDruzyn.kolejnoscWyjscia (podane `ids`), za piątką
 *  rezerwowi; bramkarz zamyka kolumnę (na końcu), a gdy sam jest kapitanem — prowadzi ją (z przodu). MODEL (Laws 2024/25 nie opisują). */
export function kolumnaPlazy(ids: readonly string[], rezerwowi: readonly string[], kapitan: string | null, bramkarz: string | null): string[] {
  const reszta = [...ids, ...rezerwowi.filter((x) => !ids.includes(x))];
  if (!bramkarz || !reszta.includes(bramkarz) || bramkarz === kapitan) return reszta;
  return [...reszta.filter((x) => x !== bramkarz), bramkarz];
}

/** Ujęcie kamery sekwencji (czasy względem początku przedmeczu). */
export interface UjeciePrzedmeczu { rodzaj: "tunel" | "wyjscie" | "przejscie" | "szpaler" | "sklad" | "podanie" | "losowanie"; od: number; do: number }
export interface PlanPrzedmeczu { ob: ObiektPrzedmeczu; uczestnicy: Uczestnik[]; ujecia: UjeciePrzedmeczu[]; T: number; belka: [number, number]; szereg: { xMin: number; xMax: number };
  /** 2.1.25: chwila powitania spikera (drużyny wychodzą — jak w starej scenie: tuż po starcie wyjścia) */ powitanie: number;
  /** 2.1.25: motyw przedmeczowy / hymn — drużyny w szeregu (szpaler i oba składy), cichnie przed losowaniem / gwizdkiem */ hymn: [number, number];
  /** 2.1.25: losowanie stron w kole środkowym (od, do) albo null — bez losowania (brak danych m.losowanie) */ losowanie: [number, number] | null }

/** Czas ceremonii losowania w przedmeczu [s] — ta sama liczba co realizm3d/losowanie3d.LOS_KONIEC_CEREMONII (plan bez three.js;
 *  test sekcji 100 pilnuje równości). Po uścisku dłoni — cięcie do pierwszego gwizdka (kapitanów na pozycje ustawia rdzeń). */
export const CZAS_LOSOWANIA = KONIEC_LOSOWANIA;


const dlugosc = (d: Punkt[]) => { let s = 0; for (let i = 1; i < d.length; i++) s += Math.hypot(d[i][0] - d[i - 1][0], d[i][1] - d[i - 1][1]); return s; };

/**
 * Plan przedmeczu: druzyny[sd] — id zawodników na boisku (kolejność składu), sedziowie — id zespołu sędziowskiego (S pierwszy),
 * kolejnosc — kolejność kolumny jednej drużyny (wspólna ze starą sceną: realizm3d/wyjscieDruzyn.kolejnoscWyjscia), eskorta — czy wychodzą dzieci. Kolumny: gospodarze po lewej (−x z perspektywy kamery głównej), goście po prawej.
 */
export function planPrzedmeczu(ob: ObiektPrzedmeczu, druzyny: [readonly string[], readonly string[]], kapitanowie: [string | null, string | null],
  kolejnosc: (ids: readonly string[], kapitan: string | null) => string[], sedziowie: readonly string[], eskorta: boolean, losowanie = false,
  /** 2.1.27 (plaża, G44): rezerwowi [gospodarze, goście] — wychodzą za piątką i stają w drugim rzędzie szeregu (Beach Soccer LotG 2024/25, Przepis 3:
   *  5 na boisku, w protokole do 12 — skład z protokołu meczu); bramkarze na boisku — miejsce w kolumnie (kolumnaPlazy). Stroje boso — Przepis 4
   *  (profil dyscypliny: modelPostaci.boso), rezerwowi w tym samym komplecie co piątka */
  opcje: { rezerwowi?: [readonly string[], readonly string[]]; bramkarze?: [string | null, string | null] } = {}): PlanPrzedmeczu {
  const [wx, wz] = ob.wylot, [kx, kz] = ob.kierunek, bx = -kz, bz = kx; // bok kolumny (prostopadle do kierunku)
  const glab = ob.korytarz ? ob.korytarz.dl - 2 : 6; // start w głębi tunelu (plaża: za wejściem)
  const naPlycie: Punkt = [wx + kx * 5, wz + kz * 5], zS = ob.zSzeregu;
  const kolX = 0.85; // pół rozstawu kolumn
  const uczestnicy: Uczestnik[] = []; let nr = 0;
  const kroki = (i: number) => i * ob.odstep / ob.v;
  // sędziowie: obok siebie (S w środku, asystenci po bokach), dalsi (czwarty, techniczny) rząd za nimi
  const sedz = [...sedziowie].sort((a, b) => (a === "S" ? -1 : b === "S" ? 1 : a < b ? -1 : 1));
  const slotS = (i: number) => (i === 0 ? 0 : i % 2 ? -Math.ceil(i / 2) * 0.9 : Math.ceil(i / 2) * 0.9);
  sedz.forEach((id, i) => {
    const rz = Math.floor(i / 3), bok = i < 3 ? [0, -1, 1][i] * 0.9 : slotS(i);
    const st: Punkt = [wx - kx * glab + bx * bok, wz - kz * glab + bz * bok];
    const droga: Punkt[] = [st, [wx + bx * bok, wz + bz * bok], [naPlycie[0] + bx * bok, naPlycie[1] + bz * bok], [slotS(i), zS]];
    uczestnicy.push({ id, rola: "sedzia", kol: -1, nr: nr++, start: rz * kroki(1), droga });
  });
  const zaS = sedz.length ? (Math.ceil(sedz.length / 3) + 0.8) * ob.odstep : 0; // kapitanowie tuż za sędziami (głębiej w tunelu)
  const xSedz = sedz.length ? Math.ceil((sedz.length - 1) / 2) * 0.9 + 1.1 : 0.6;
  let xMin = 0, xMax = 0, esk = 0;
  for (const sd of [0, 1] as const) {
    const ids0 = kolejnosc(druzyny[sd], kapitanowie[sd]), str = sd === 0 ? -1 : 1;
    const rez = (opcje.rezerwowi?.[sd] ?? []).filter((id) => !ids0.includes(id));
    const ids = ob.dyscyplina === "plaza" ? kolumnaPlazy(ids0, rez, kapitanowie[sd], opcje.bramkarze?.[sd] ?? null) : [...ids0, ...rez];
    let iP = 0, iR = 0; // miejsce w szeregu: piątka (i bramkarz) w pierwszym rzędzie, rezerwowi (2.1.27, plaża) w drugim — 1,15 m za nim
    ids.forEach((id, i) => {
      const r = rez.includes(id), xs = r ? str * (xSedz + (iR++ + 0.5) * ob.rozstaw) : str * (xSedz + iP++ * ob.rozstaw); // kapitan najbliżej sędziów
      const cx = str * kolX;
      const gl = glab + zaS + i * ob.odstep, st: Punkt = [wx - kx * gl + bx * cx, wz - kz * gl + bz * cx];
      const droga: Punkt[] = r ? [st, [wx + bx * cx, wz + bz * cx], [naPlycie[0] + bx * cx, naPlycie[1] + bz * cx], [xs, zS - 2.6], [xs, zS - 1.15]] // drugi rząd: podchodzą od strony boiska, za plecami piątki
        : [st, [wx + bx * cx, wz + bz * cx], [naPlycie[0] + bx * cx, naPlycie[1] + bz * cx], [xs, zS + 1.6], [xs, zS]];
      const start = 0;
      uczestnicy.push({ id, rola: i === 0 && id === kapitanowie[sd] ? "kapitan" : "zawodnik", kol: sd, nr: nr++, start, droga, ...(rez.includes(id) ? { rezerwowy: true } : {}) });
      if (!r) { xMin = Math.min(xMin, xs); xMax = Math.max(xMax, xs); }
      // dziecko z eskorty: po zewnętrznej stronie zawodnika, za rękę; w szeregu staje przed nim (twarzą do kamery)
      if (eskorta) uczestnicy.push({ id: `esk:${id}`, rola: "dziecko", kol: sd, nr: nr++, start, droga: droga.map(([x, z], j) => [j < droga.length - 1 ? x + str * 0.48 : x, j < droga.length - 1 ? z : z + 0.78] as Punkt), esk: esk++, prowadzi: id });
    });
  }
  // czasy: przyjście ostatniego na miejsce
  let koniecMarszu = 0; for (const u of uczestnicy) koniecMarszu = Math.max(koniecMarszu, u.start + dlugosc(u.droga) / ob.v);
  const tWylot = (glab + zaS) / ob.v; // kapitanowie w wylocie tunelu
  const ujecia: UjeciePrzedmeczu[] = [];
  let t = 0;
  if (ob.korytarz) { ujecia.push({ rodzaj: "tunel", od: 0, do: tWylot + 0.6 }); t = tWylot + 0.6; }
  const tWyj = t + Math.max(4.5, Math.min(8, (ids0Len(druzyny) * ob.odstep) / ob.v)); ujecia.push({ rodzaj: "wyjscie", od: t, do: tWyj }); t = tWyj;
  const tPrz = Math.max(t + 3, koniecMarszu + 0.8); ujecia.push({ rodzaj: "przejscie", od: t, do: tPrz }); t = tPrz;
  const dlSzer = xMax - xMin, tSz = t + Math.max(6, Math.min(11, dlSzer / 2.3)); ujecia.push({ rodzaj: "szpaler", od: t, do: tSz }); t = tSz;
  ujecia.push({ rodzaj: "sklad", od: t, do: t + 3.2 }); t += 3.2;
  const hymn: [number, number] = [tPrz, t]; ujecia.push({ rodzaj: "podanie", od: t, do: t + CZAS_POWITANIA }); t += CZAS_POWITANIA;
  // 2.1.25: losowanie stron (stara scena: po ustawieniu przy linii, przed pierwszym gwizdkiem) — sędzia i kapitanowie w kole środkowym
  const los: [number, number] | null = losowanie ? [t, t + CZAS_LOSOWANIA] : null; if (los) { ujecia.push({ rodzaj: "losowanie", od: los[0], do: los[1] }); t = los[1]; }
  const belka: [number, number] = [ujecia[ob.korytarz ? 1 : 0].od + 0.8, tPrz];
  const powitanie = ujecia[ob.korytarz ? 1 : 0].od + 0.4;
  return { ob, uczestnicy, ujecia, T: t, belka, szereg: { xMin, xMax }, powitanie, hymn, losowanie: los };
}
/** Miejsce sędziego po przedmeczu, zanim AI sędziów (rdzeń) przejmie ciało: trzej na boisku — środek (AI ustawi), dalsi
 *  (czwarty, mierzący czas) — przy stoliku / strefie zmian przy linii bocznej po stronie kamery głównej. MODEL. */
export function spoczynekSedziego(ob: ObiektPrzedmeczu, i: number): Punkt { return i < 3 ? [0, 0] : [(i - 3) * 1.3 - 0.6, ob.boisko.sz / 2 + 2.6]; }
const ids0Len = (d: [readonly string[], readonly string[]]) => Math.max(d[0].length, d[1].length);

/** Położenie, kierunek (rad, jak rotation.y postaci) i prędkość uczestnika w chwili t. Na końcu drogi — twarzą do kamery (+z). */
export function polozenie(u: Uczestnik, v: number, t: number): { x: number; z: number; ry: number; v: number; naMiejscu: boolean } {
  const d = u.droga; let s = Math.max(0, t - u.start) * v;
  for (let i = 1; i < d.length; i++) {
    const [ax, az] = d[i - 1], [bx, bz] = d[i], l = Math.hypot(bx - ax, bz - az);
    if (s <= l && l > 1e-6) { const k = s / l; return { x: ax + (bx - ax) * k, z: az + (bz - az) * k, ry: Math.atan2(bx - ax, bz - az), v: t < u.start ? 0 : v, naMiejscu: false }; }
    s -= l;
  }
  const [x, z] = d[d.length - 1]; return { x, z, ry: 0, v: 0, naMiejscu: true };
}

/** Ujęcie w chwili t (ostatnie po końcu). */
export const ujecieW = (p: PlanPrzedmeczu, t: number): UjeciePrzedmeczu => p.ujecia.find((u) => t < u.do) ?? p.ujecia[p.ujecia.length - 1];

/** 2.1.26 (zgłoszenie S5 i koordynatora 25.12 — czarny prostokąt w ujęciu „tunel”): kamera stoi 4,2 m za czołem kolumn, a czoło startuje
 *  na głębokości glab + zaS — piłka 11 do ok. 19,6 m od wylotu przy korytarzu 14 m (futsal 11,4 m przy 6 m), więc przez pierwsze ~2,5–3 s
 *  była za drzwiami szatni. Długość BRYŁY korytarza = największa głębokość kamery w ujęciu „tunel” + zapas 1,5 m (próbki co 0,05 s), nie
 *  mniej niż korytarz planu. Start kolumn (glab z korytarz.dl) i czas sekwencji bez zmian — rośnie tylko geometria. */
export function dlugoscBrylyTunelu(p: PlanPrzedmeczu, srodekKolumny: (t: number) => Punkt, zapas = 1.5): number { return brylaTunelu(p, srodekKolumny, zapas).dl; }
/** Bryła korytarza na całą drogę kamery: długość (jak wyżej) i szerokość — ściana co najmniej 0,75 m od kamery (bliższą przycina
 *  płaszczyzna bliska kamery 0,5 m: futsal, korytarz 2,4 m — przy lewej krawędzi kadru było widać halę za ścianą). */
export function brylaTunelu(p: PlanPrzedmeczu, srodekKolumny: (t: number) => Punkt, zapas = 1.5): { dl: number; szer: number } {
  const k = p.ob.korytarz; if (!k) return { dl: 0, szer: 0 }; const uj = p.ujecia.find((u) => u.rodzaj === "tunel"); if (!uj) return { dl: k.dl, szer: k.szer };
  const [wx, wz] = p.ob.wylot, [kx, kz] = p.ob.kierunek; let mx = k.dl, bok = 0;
  for (let t = uj.od; t <= uj.do + 1e-6; t += 0.05) { const c = kameraPrzedmeczu(p, t, srodekKolumny); const dx = c.poz[0] - wx, dz = c.poz[2] - wz;
    mx = Math.max(mx, -(dx * kx + dz * kz) + zapas); bok = Math.max(bok, Math.abs(dx * kz - dz * kx)); }
  return { dl: Math.ceil(mx * 4) / 4, szer: Math.max(k.szer, Math.ceil((bok + 0.75) * 2 * 10) / 10) };
}

/** Kamera przedmeczu: pozycja, cel, kąt widzenia (MODEL ujęć z filmów 1, 7, 10: za plecami w tunelu, nisko przy wylocie,
 *  szeroko z góry, przejazd wzdłuż szeregu na wysokości klatki piersiowej, szeroko na oba składy). */
export function kameraPrzedmeczu(p: PlanPrzedmeczu, t: number, srodekKolumny: (t: number) => Punkt): { poz: [number, number, number]; cel: [number, number, number]; fov: number; uj: UjeciePrzedmeczu["rodzaj"] } {
  const ob = p.ob, uj = ujecieW(p, t), k = Math.max(0, Math.min(1, (t - uj.od) / Math.max(0.01, uj.do - uj.od))), g = k * k * (3 - 2 * k);
  const [wx, wz] = ob.wylot, [kx, kz] = ob.kierunek, zS = ob.zSzeregu;
  if (uj.rodzaj === "tunel") { // za plecami kolumn, w głębi korytarza; kamera idzie za drużynami
    const [cx, cz] = srodekKolumny(t), wys = Math.min(1.9, (ob.korytarz?.wys ?? 3) - 0.6);
    return { poz: [cx - kx * 4.2, wys, cz - kz * 4.2], cel: [cx + kx * 6, 1.35, cz + kz * 6], fov: 58, uj: uj.rodzaj };
  }
  if (uj.rodzaj === "wyjscie") { // na płycie, nisko z boku wylotu: kolumny wychodzą na kamerę (belka z herbami)
    const [cx, cz] = srodekKolumny(t), bok = ob.dyscyplina === "11" ? 5.5 : 4;
    const px = wx + kx * 11 - kz * bok, pz = wz + kz * 11 + kx * bok; // bok prostopadle do wyjścia (stadion i hala: kierunek −z → +x jak dotąd)
    return { poz: [px, 1.55, pz], cel: [cx * 0.6 + wx * 0.4, 1.45, cz], fov: 40 - 6 * g, uj: uj.rodzaj };
  }
  if (uj.rodzaj === "przejscie") { // szeroko z góry od strony kamery głównej: drużyny idą na miejsca w szeregu
    const d = ob.boisko.sz, x0 = wx - ob.boisko.dl * 0.16 + ob.boisko.dl * 0.1 * g, zc = zS + (wz - zS) * 0.35 * (1 - g);
    return { poz: [x0, 3 + d * 0.09, zS + d * 0.36], cel: [wx * 0.5 * (1 - g), 0.6, zc], fov: 40, uj: uj.rodzaj };
  }
  if (uj.rodzaj === "podanie") return { ...kadrPowitania(p, k), uj: uj.rodzaj };
  if (uj.rodzaj === "losowanie") // zbliżenie z boku koła środkowego jak w starej scenie (realizm3d/losowanie3d.kadrLosowania; lot monety — index.ts)
    return { poz: [0.9, 1.7, 4.6], cel: [0, 1.05, -0.35], fov: 40, uj: uj.rodzaj };
  if (uj.rodzaj === "szpaler") { // przejazd wzdłuż szeregu: twarze zawodników z bliska, od gospodarzy do gości
    const a = p.szereg.xMin - 1.2, b = p.szereg.xMax + 1.2, x = a + (b - a) * g;
    return { poz: [x - 1.1, 2.05, zS + 4.4], cel: [x + 0.9, 1.3, zS], fov: 36, uj: uj.rodzaj };
  }
  // 2.1.27 (plaża): trybuna po stronie kamery TV ma front sz/2 + 6 (arena3d.ARENA.odLinii) — kamera 13–16 m od szeregu stała w pierwszych
  // rzędach (głowy kibiców w kadrze, ławki i bandy przed szeregiem); przed frontem trybuny, nad ławkami i bandami, z góry jak kamera TV
  if (ob.dyscyplina === "plaza") { const zP = ob.boisko.sz / 2 + 5.4; return { poz: [0, 4.4 + 0.4 * g, zP], cel: [0, 1.15, zS], fov: 41, uj: uj.rodzaj }; }
  if (ob.dyscyplina === "futsal") { const zH = ob.boisko.sz / 2 + 2.8 /* trybuna zaczyna się 4 m za linią (arena3d.ARENA.odLinii), ławki kończą się niżej */, pol = Math.max(-p.szereg.xMin, p.szereg.xMax) + 0.8; return { poz: [0, 2.7 + 0.4 * g, zH], cel: [0, 1.5, zS] /* nisko: z góry skrajni zawodnicy pochylali się na boki */, fov: Math.max(41, Math.min(56, (360 / Math.PI) * Math.atan(pol / (zH - zS) / 2.1))), uj: uj.rodzaj }; }
  return { poz: [0, 3.2 + 1.2 * g, zS + 13 + 3 * g], cel: [0, 1.1, zS], fov: 40, uj: uj.rodzaj }; // oba składy w kadrze
}
