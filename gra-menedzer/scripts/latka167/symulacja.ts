// Łatka 1.6.7 — wspólna symulacja wielu sezonów dla testera łatki (scripts/latka167/tester.ts) i testera parytetu trybów
// (scripts/parytet-trybow/tester.ts). Oba tryby idą tymi samymi funkcjami silnika: rozpocznijKariere → dalejDzien … → nowySezon.
// Kariera zawodnika: jeśli w drzewie jest src/engine/karieraZawodnika (gałąź 2.0), świat powstaje jej kreatorem; inaczej (1.6.x)
// — ten sam świat z oznaczeniem s.karieraZawodnika (stan kariery zawodnika), bo wspólny silnik sezonu i dnia jest ten sam.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import fs from "node:fs"; import path from "node:path";
import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, nowySezon } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { zapewnijLudziSwiata, wszyscyLudzieSwiata, type OsobaSwiata } from "../../src/engine/ludzieSwiata";
import { zapisZTekstu } from "../../src/ui/zapis";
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

async function startZawodnika(sciezka: string, ziarno: number): Promise<{ s: StanGry; emulacja: boolean } | null> {
  if (!fs.existsSync(path.join(GRA, "src/engine/karieraZawodnika/index.ts"))) return null;
  try {
    const modul = "../../src/engine/karieraZawodnika";
    const kz = await import(modul) as { swiatDlaKreatora: (id: string) => StanGry; klubyStartowe: (s: StanGry, t: string) => { id: string }[]; stworzKariereZawodnika: (s: StanGry, d: object) => StanGry };
    ustawZiarno(ziarno);
    const s0 = kz.swiatDlaKreatora(sciezka);
    const klub = kz.klubyStartowe(s0, "amator")[0];
    const s = kz.stworzKariereZawodnika(s0, { imie: "Jan", nazwisko: "Parytetowy", dataUr: "01.03.2008", pozS: "SP", noga: "P", wzrost: 180, start: "amator", klubId: klub.id });
    return { s, emulacja: false };
  } catch (e) { console.log(`  (kariera zawodnika: kreator niedostępny — ${(e as Error).message}; emulacja)`); return null; }
}

/** Symulacja: N przełomów sezonu (po kilku dniach gry), zapis i wczytanie w połowie. */
export async function symuluj(tryb: Tryb, o: { sezony: number; ziarno: number; sciezka?: string; dni?: number; pelne?: boolean }): Promise<Przebieg> {
  const sc = SCIEZKI.find((x) => x.id === (o.sciezka ?? SCIEZKA_DOMYSLNA)) ?? SCIEZKI[0];
  let s: StanGry; let emulacja = false;
  const kz = tryb === "zawodnik" ? await startZawodnika(sc.id, o.ziarno) : null;
  if (kz) s = kz.s;
  else {
    ustawZiarno(o.ziarno);
    s = nowaGra("Jan Testowy", sc); // ten sam świat (to samo ziarno i nazwisko gracza) w obu trybach
    rozpocznijKariere(s, s.ligi[s.ligi.length - 1].kluby[0]);
    if (tryb === "zawodnik") { // kariera zawodnika na wspólnym silniku: stan kariery zawodnika w tym samym świecie
      const mk = s.kluby[s.mojKlub]; const zid = mk.zawodnicy.find((id) => s.zawodnicy[id]?.poz !== "BR") ?? mk.zawodnicy[0];
      (s as unknown as { karieraZawodnika: object }).karieraZawodnika = { zawodnikId: zid, emulacja: "1.6.7: kariera zawodnika z gałęzi 2.0 — ten sam silnik sezonu" };
      emulacja = true;
    }
  }
  zapewnijLudziSwiata(s);
  const migawki: Migawka[] = [migawka(s)];
  let zapisOk = true; const zapisRozne: string[] = [];
  for (let i = 0; i < o.sezony; i++) {
    if (o.pelne) { let d = 0; while (!s.koniecSezonu && d < 420) { dalejDzien(s); d++; } }
    else for (let d = 0; d < (o.dni ?? 6); d++) dalejDzien(s);
    nowySezon(s);
    for (let d = 0; d < 2; d++) dalejDzien(s); // pierwszy dzień nowego sezonu: strażnicy (DNA, ludzie nowej ligi)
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
export function haszWProcesie(tryb: Tryb, sezony: number, ziarno: number): { hasz: string; osob: number; emulacja: boolean } {
  const out = execFileSync(path.join(GRA, "node_modules/.bin/tsx"), [path.join(__dirname, "hasz.ts"), "--tryb", tryb, "--sezony", String(sezony), "--ziarno", String(ziarno)], { cwd: GRA, encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 64 << 20 });
  const l = out.split("\n").find((x) => x.startsWith("HASZ "));
  if (!l) throw new Error("brak wyniku procesu pomocniczego");
  return JSON.parse(l.slice(5));
}
