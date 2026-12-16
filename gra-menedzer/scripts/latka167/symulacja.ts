// Łatka 1.6.7 — wspólna symulacja wielu sezonów dla testera łatki (scripts/latka167/tester.ts) i testera parytetu trybów
// (scripts/parytet-trybow/tester.ts). Oba tryby idą tymi samymi funkcjami silnika: rozpocznijKariere → dalejDzien … → nowySezon.
// Kariera zawodnika: jeśli w drzewie jest src/engine/karieraZawodnika (2.0), świat i zawodnik powstają jej kreatorem, a dni
// i przełom sezonu idą przez dalejDzienZawodnika (który woła dalejDzien / nowySezon); `klubKreatora` stawia menedżera w tym
// samym klubie (parytet 1:1). Bez modułu (1.6.x) — ten sam świat z oznaczeniem s.karieraZawodnika (emulacja).
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import fs from "node:fs"; import path from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, nowySezon } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { zapewnijLudziSwiata, wszyscyLudzieSwiata, type OsobaSwiata } from "../../src/engine/ludzieSwiata";
import { zapisZTekstu, wczytajDaneGry } from "../../src/ui/zapis";
import type { StanGry } from "../../src/engine/types";

export type Tryb = "menedzer" | "zawodnik";
export type Migawka = { sezon: number; ludzie: Record<string, Pick<OsobaSwiata, "dna" | "wiek" | "imie" | "nazwisko" | "funkcja" | "zakres" | "plec">>; odeszli: number;
  sedziowie: Record<string, { dna: number; wiek: number }>; zawodnicy: Record<string, { dna?: number; wiek: number }>; sztab: Record<string, { dna?: number; wiek?: number }> };
export type Przebieg = { pelne: boolean; tryb: Tryb; emulacja: boolean; migawki: Migawka[]; s: StanGry; zapisOk: boolean; zapisRozne: string[]; klub: string };

const GRA = path.resolve(__dirname, "../..");
export const SCIEZKA_DOMYSLNA = "krakow-i";

function migawka(s: StanGry): Migawka {
  const ludzie: Migawka["ludzie"] = {};
  for (const o of wszyscyLudzieSwiata(s)) ludzie[o.id] = { dna: o.dna, wiek: o.wiek, imie: o.imie, nazwisko: o.nazwisko, funkcja: o.funkcja, zakres: o.zakres, plec: o.plec };
  const sedziowie: Migawka["sedziowie"] = {};
  const kad = (s as unknown as { kadraSedziow?: { osoby?: Record<string, { dna: number; rokUr: number; koniec?: number }> } }).kadraSedziow;
  for (const [id, o] of Object.entries(kad?.osoby ?? {})) if (o && o.koniec == null) sedziowie[id] = { dna: o.dna, wiek: s.sezon - o.rokUr };
  const zawodnicy: Migawka["zawodnicy"] = {};
  for (const [id, z] of Object.entries(s.zawodnicy)) if (z) zawodnicy[id] = { dna: z.dna, wiek: z.wiek }; // wszyscy zawodnicy świata
  const sztab: Migawka["sztab"] = {};
  for (const k of Object.values(s.kluby)) for (const p of Object.values(k.sztab ?? {})) if (p?.id) sztab[p.id] = { dna: p.dna, wiek: p.wiek };
  return { sezon: s.sezon, ludzie, odeszli: s.ludzieSwiata?.odeszli?.length ?? 0, sedziowie, zawodnicy, sztab };
}

type ApiKZ = { swiatDlaKreatora: (id: string) => StanGry; klubyStartowe: (s: StanGry, t: string) => { klubId: string; poziom: number }[];
  stworzKariereZawodnika: (s: StanGry, d: object) => StanGry; dalejDzienZawodnika: (s: StanGry) => { typ: string } };
async function apiKZ(): Promise<ApiKZ | null> {
  if (!fs.existsSync(path.join(GRA, "src/engine/karieraZawodnika/index.ts"))) return null;
  const modul = "../../src/engine/karieraZawodnika";
  return await import(modul) as ApiKZ;
}
/** Klub startowy kariery zawodnika z kreatora (amator, pierwszy na liście) — w teście parytetu menedżer zaczyna w tym samym klubie. */
export const klubKreatora = (kz: ApiKZ, s: StanGry) => kz.klubyStartowe(s, "amator")[0].klubId;

async function startZawodnika(sciezka: string, ziarno: number): Promise<{ s: StanGry; kz: ApiKZ } | null> {
  try {
    const kz = await apiKZ(); if (!kz) return null;
    ustawZiarno(ziarno);
    const s0 = kz.swiatDlaKreatora(sciezka); // prawdziwy kreator 2.0: świat, klub startowy, zawodnik gracza
    const s = kz.stworzKariereZawodnika(s0, { imie: "Jan", nazwisko: "Parytetowy", dataUr: `01.03.${s0.sezon - 18}`, pozS: "SP", noga: "prawa", wzrost: 180, start: "amator", klubId: klubKreatora(kz, s0) });
    return { s, kz };
  } catch (e) { console.log(`  (kariera zawodnika: kreator niedostępny — ${(e as Error).message}; emulacja)`); return null; }
}

/** Symulacja: N przełomów sezonu (po kilku dniach gry), zapis i wczytanie w połowie. */
export async function symuluj(tryb: Tryb, o: { sezony: number; ziarno: number; sciezka?: string; dni?: number; pelne?: boolean; klubKreatora?: boolean }): Promise<Przebieg> {
  const sc = SCIEZKI.find((x) => x.id === (o.sciezka ?? SCIEZKA_DOMYSLNA)) ?? SCIEZKI[0];
  await wczytajDaneGry(); // jak aplikacja przed nową grą (silnik UEFA, kadry europejskie, flagi) — przebieg nie zależy od stanu procesu
  let s: StanGry; let emulacja = false;
  const kz = tryb === "zawodnik" ? await startZawodnika(sc.id, o.ziarno) : null;
  if (kz) s = kz.s;
  else {
    const api = o.klubKreatora ? await apiKZ() : null; // parytet z prawdziwą karierą zawodnika: ten sam świat (kreator) i klub startowy
    ustawZiarno(o.ziarno);
    s = api ? api.swiatDlaKreatora(sc.id) : nowaGra("Jan Testowy", sc); // ten sam świat (to samo ziarno i nazwisko gracza) w obu trybach
    if (api) { // menedżer o tym samym nazwisku co „trener świata” kariery zawodnika (trener klubu) — kronika świata z tego samego ziarna
      const k0 = s.kluby[klubKreatora(api, s)]; s.trener = `${k0.trenerImie ?? "Jan"} ${k0.trenerNazwisko ?? "Nowak"}`.trim();
    }
    rozpocznijKariere(s, api ? klubKreatora(api, s) : s.ligi[s.ligi.length - 1].kluby[0]);
    if (tryb === "zawodnik") { // kariera zawodnika na wspólnym silniku: stan kariery zawodnika w tym samym świecie
      const mk = s.kluby[s.mojKlub]; const zid = mk.zawodnicy.find((id) => s.zawodnicy[id]?.poz !== "BR") ?? mk.zawodnicy[0];
      (s as unknown as { karieraZawodnika: object }).karieraZawodnika = { zawodnikId: zid, emulacja: "1.6.7: kariera zawodnika z gałęzi 2.0 — ten sam silnik sezonu" };
      emulacja = true;
    }
  }
  if (kz || o.klubKreatora) ustawZiarno(o.ziarno + 1); // od startu kariery ten sam strumień losowań w obu trybach
  // dzień i przełom sezonu: kariera zawodnika przez SWÓJ dzień (dalejDzienZawodnika → dalejDzien, przełom → nowySezon),
  // kariera menedżera — dalejDzien / nowySezon wprost (to samo, co robi interfejs)
  const dzien = (st: StanGry) => { if (kz) kz.kz.dalejDzienZawodnika(st); else dalejDzien(st); };
  const przelom = (st: StanGry) => { if (kz) { st.koniecSezonu = true; kz.kz.dalejDzienZawodnika(st); } else nowySezon(st); };
  zapewnijLudziSwiata(s);
  const migawki: Migawka[] = [migawka(s)];
  let zapisOk = true; const zapisRozne: string[] = [];
  for (let i = 0; i < o.sezony; i++) {
    if (o.pelne) { let d = 0; while (!s.koniecSezonu && d < 420) { dzien(s); d++; } }
    else for (let d = 0; d < (o.dni ?? 6); d++) dzien(s);
    przelom(s);
    for (let d = 0; d < 2; d++) dzien(s); // pierwszy dzień nowego sezonu: strażnicy (DNA, ludzie nowej ligi)
    if (i === Math.floor(o.sezony / 2)) { // zapis i wczytanie w połowie — dalej gramy na wczytanym stanie
      const przed = JSON.stringify(s.ludzieSwiata);
      try { s = zapisZTekstu(JSON.stringify(s)); } catch (e) { zapisOk = false; zapisRozne.push(`wyjątek: ${(e as Error).message}`); }
      const po = JSON.stringify(s.ludzieSwiata);
      if (przed !== po) { zapisOk = false; zapisRozne.push(`rejestr różny po wczytaniu (${przed.length} vs ${po.length} B)`); }
    }
    migawki.push(migawka(s));
  }
  return { pelne: !!o.pelne, tryb, emulacja: emulacja || (tryb === "zawodnik" && !kz), migawki, s, zapisOk, zapisRozne, klub: s.mojKlub };
}

/** Hasz rejestru ludzi świata we wszystkich sezonach przebiegu (id, DNA, wiek, funkcja, imię). */
export const haszPrzebiegu = (p: Przebieg) => createHash("sha1").update(JSON.stringify(p.migawki.map((m) => m.ludzie))).digest("hex");

/** Ten sam przebieg w OSOBNYM procesie (świeże moduły) — porównanie determinizmu i parytetu bez wpływu pamięci podręcznych procesu. */
export function haszWProcesie(tryb: Tryb, sezony: number, ziarno: number, klubKreatora = false): { hasz: string; osob: number; emulacja: boolean } {
  const out = execFileSync(path.join(GRA, "node_modules/.bin/tsx"), [path.join(__dirname, "hasz.ts"), "--tryb", tryb, "--sezony", String(sezony), "--ziarno", String(ziarno), ...(klubKreatora ? ["--klub-kreatora"] : [])], { cwd: GRA, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 << 20 });
  const l = out.split("\n").find((x) => x.startsWith("HASZ "));
  if (!l) throw new Error("brak wyniku procesu pomocniczego");
  return JSON.parse(l.slice(5));
}
