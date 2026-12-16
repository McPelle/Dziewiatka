// Łatka 1.9 — wspólny scenariusz testów relacji kibiców (scripts/latka19/tester.ts i scripts/parytet-trybow/tester.ts):
// ten sam świat z tym samym ziarnem w obu trybach (kariera menedżera / kariera zawodnika na wspólnym silniku), mecz klubu gracza
// z relacją kibiców (relacja zmieniona w grze — ten sam mechanizm co dane) rozgrywany pełną kolejką silnika (dalejDzien).
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { zapewnijLudziSwiata } from "../../src/engine/ludzieSwiata";
import { paryDanych, profilKibicowMeczu } from "../../src/engine/kibiceRelacje";
import type { StanGry } from "../../src/engine/types";

// ——— świat testowy ———
export function swiat(ziarno: number, zawodnik: boolean): StanGry {
  ustawZiarno(ziarno);
  const sc = SCIEZKI.find((x) => x.id === "krakow-i") ?? SCIEZKI[0];
  const s = nowaGra("Jan Testowy", sc);
  rozpocznijKariere(s, s.ligi[2].kluby[0]); // klub z ruchem kibicowskim (szczebel centralny) — impreza masowa
  if (zawodnik) { const mk = s.kluby[s.mojKlub]; (s as unknown as { karieraZawodnika: object }).karieraZawodnika = { zawodnikId: mk.zawodnicy[1] ?? mk.zawodnicy[0], emulacja: "1.9: kariera zawodnika na wspólnym silniku" }; }
  zapewnijLudziSwiata(s);
  return s;
}
export function paraWSwiecie(s: StanGry, typ: "zgoda" | "kosa"): [string, string] | null {
  const pierwsze = Object.values(s.kluby).filter((k) => k && !k.rezerwaDla);
  const poNazwie = new Map(pierwsze.map((k) => [k.nazwa, k.id]));
  for (const [a, b, t] of paryDanych()) if ((typ === "kosa" ? t === "kosa" : t !== "kosa") && poNazwie.has(a) && poNazwie.has(b)) return [poNazwie.get(a)!, poNazwie.get(b)!];
  return null;
}

// ——— 3. pełna kolejka w obu trybach ———
export type Wynik = { teksty: string[]; stan: string; kat: number; zagrany: boolean };
export function kolejkaZRelacja(tryb: "menedzer" | "zawodnik", typ: "kosa" | "zgoda"): Wynik {
  const s = swiat(1919, tryb === "zawodnik");
  const liga = s.ligi.find((l) => l.kluby.includes(s.mojKlub))!;
  const k0 = s.kolejka;
  const para = liga.terminarz[k0]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
  if (!para) return { teksty: [], stan: "", kat: 0, zagrany: false };
  const ryw = s.kluby[para[0] === s.mojKlub ? para[1] : para[0]];
  s.relacjeDyn = [{ a: s.kluby[s.mojKlub].nazwa, b: ryw.nazwa, typ, od: s.sezon }]; // relacja zmieniona w grze (ten sam mechanizm co dane)
  const kat = profilKibicowMeczu(s, para[0], para[1]).kategoria;
  const stare = new Set(s.wiadomosci);
  for (let d = 0; d < 200 && s.kolejka === k0 && !s.koniecSezonu; d++) dalejDzien(s);
  const teksty = s.wiadomosci.filter((w) => !stare.has(w)).map((w) => w.tekst).filter((t) => /Kategoria meczu|Mecz przyjaźni|kosą|meczu podwyższonego ryzyka|Gwizdy|z kosą/.test(t));
  return { teksty, stan: JSON.stringify(s.kibiceRelacje), kat, zagrany: s.kolejka > k0 };
}
