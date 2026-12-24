// Audyt SZTABU (sesja 5, 2.1.20): licencje trenera wg szczebla, komunikat i kara przy braku.
//   npx tsx scripts/audyt-szkolenia/sztab.ts
// Kontrole (✓/✗):
//  L1 wymagana licencja pierwszego trenera wg szczebla (wymaganaLicencja): Ekstraklasa i I liga — UEFA Pro (I liga:
//     Podręcznik licencyjny PZPN 2025/26 i następne, P.08), II i III liga — UEFA A, IV liga — B, klasy A–C — C;
//     monotonicznie: niższy szczebel nigdy nie wymaga więcej.
//  L2 I liga, P.21: trener bez licencji → komunikat z terminem 10 dni, w terminie bez kary; po 10 dniach kara za mecz.
//  L3 I liga, P.21: asystent z licencją wpisany jako trener (figurant) — bez kary.
//  L4 niższe ligi: brak licencji bez kursu → kara co 4. kolejkę; prowadzenie warunkowe, gdy nie ma prawa zapisu na kurs.
// Źródła, których nie udało się odczytać (403 z pzpn.pl dla automatycznego pobrania): Podręcznik Ekstraklasy 2026/27 i II ligi
// 2025/26 — wartości dla Ekstraklasy, II i III ligi zostają z uchwał przytoczonych w licencje.ts (luka opisana w raporcie).
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { tydzienLicencji, wymaganaLicencja } from "../../src/engine/licencje";
import { SZCZEBEL_P21, TERMIN_ZASTEPSTWA_DNI } from "../../src/engine/uprawnieniaTrenera";
import type { StanGry } from "../../src/engine/types";

console.warn = () => {}; const log = console.log; console.log = () => {};
const wyn: boolean[] = [];
const ok = (k: string, w: boolean, opis: string) => { wyn.push(w); log(`${w ? "✓" : "✗"} ${k}: ${opis}`); };
const R: Record<string, number> = { C: 0, B: 1, A: 2, PRO: 3 };

ustawZiarno(2026);
const s0: StanGry = nowaGra("Audyt sztabu", SCIEZKI.find((x) => x.id === "krakow-i")!);
{
  const tab = s0.ligi.map((l, i) => ({ p: i + 1, n: l.nazwa, w: wymaganaLicencja(i + 1, l.nazwa, s0.sciezka) }));
  log("  " + tab.map((t) => `${t.p}. ${t.n}: ${t.w}`).join(" | "));
  const oczek: Record<number, string> = { 1: "PRO", 2: "PRO", 3: "A", 4: "A" };
  const zle = tab.filter((t) => oczek[t.p] && t.w !== oczek[t.p]).map((t) => `${t.n} ${t.w}≠${oczek[t.p]}`);
  const mono = tab.every((t, i) => i === 0 || R[t.w] <= R[tab[i - 1].w]);
  const dol = tab.filter((t) => /^Klasa [ABC]\b/.test(t.n)).every((t) => t.w === "C");
  ok("L1 licencja wg szczebla", !zle.length && mono && dol, `${zle.join(", ") || "Ekstraklasa/I liga Pro, II/III liga A"}; monotonicznie ${mono ? "tak" : "NIE"}; klasy A–C: C ${dol ? "tak" : "NIE"}`);
}

/** Świeża gra z klubem gracza na szczeblu `p` i trenerem z licencją `lic`. */
function gra(p: number, lic: string): StanGry {
  ustawZiarno(2026);
  const s = nowaGra("Audyt sztabu", SCIEZKI.find((x) => x.id === "krakow-i")!);
  rozpocznijKariere(s, [...s.ligi[p - 1].kluby].sort()[0]);
  s.trenerLicencja = lic as never; s.trenerLicencjaOd = s.sezon; delete (s as { kursLicencji?: unknown }).kursLicencji; delete (s as { brakLicencji?: unknown }).brakLicencji;
  if (s.personel) s.personel.figurant = undefined as never;
  return s;
}
{
  const s = gra(SZCZEBEL_P21, "A"); const k = s.kluby[s.mojKlub];
  s.licznikDni = 100; const kasa0 = k.kasa; const m1 = tydzienLicencji(s) ?? "";
  s.licznikDni = 100 + TERMIN_ZASTEPSTWA_DNI - 1; const m2 = tydzienLicencji(s); const kasa1 = k.kasa;
  s.licznikDni = 100 + TERMIN_ZASTEPSTWA_DNI; const m3 = tydzienLicencji(s) ?? ""; const kasa2 = k.kasa;
  ok("L2 I liga P.21: komunikat → 10 dni → kara", /10 dni/.test(m1) && kasa1 === kasa0 && kasa2 < kasa1 && /kara/.test(m3),
    `komunikat: ${m1.slice(0, 70)}…; w terminie kasa bez zmian (${kasa1 === kasa0}), po terminie kara ${kasa1 - kasa2} zł${m2 ? "" : ""}`);
  const f = gra(SZCZEBEL_P21, "A"); const kf = f.kluby[f.mojKlub];
  (f as { personel?: { figurant?: unknown; klubId?: string } }).personel = { ...(f.personel ?? {}), figurant: { id: "asystent-z-licencja" }, klubId: f.mojKlub } as never;
  f.licznikDni = 100; tydzienLicencji(f); f.licznikDni = 100 + TERMIN_ZASTEPSTWA_DNI + 7; const kk0 = kf.kasa; const mf = tydzienLicencji(f);
  ok("L3 I liga P.21: asystent z licencją jako trener — bez kary", kf.kasa === kk0, `kasa ${kf.kasa === kk0 ? "bez zmian" : "SPADŁA"}${mf ? ` (${mf.slice(0, 60)})` : ""}`);
}
{
  const s = gra(4, "B"); const k = s.kluby[s.mojKlub];
  s.kolejka = 1; const m1 = tydzienLicencji(s) ?? "";
  s.kolejka = 4; const kasa0 = k.kasa; const m = tydzienLicencji(s) ?? m1;
  const kara = kasa0 - k.kasa;
  const warunk = /warunkowo/.test(m) || kara > 0;
  ok("L4 III liga bez UEFA A: kara co 4. kolejkę albo prowadzenie warunkowe", warunk, kara > 0 ? `kara ${kara} zł: ${m.slice(0, 80)}` : `komunikat: ${m.slice(0, 90) || "(brak w tej kolejce)"}`);
}
log(wyn.every(Boolean) ? "OK — audyt sztabu" : `BŁĘDY: ${wyn.filter((x) => !x).length}`);
