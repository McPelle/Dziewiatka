// Generator starzenia — geny starzenia osoby: osobny strumień losowy z DNA (engine/dna.ts), niezależny od roli,
// więc piłkarz, który zostaje trenerem, działaczem czy legendą muzeum, starzeje się dokładnie tak samo (to samo DNA → te same geny).
//
// Realia (źródła tylko w komentarzu, nie w UI):
// • siwienie: początek u osób rasy białej średnio ok. 34 ± 10 lat, u Azjatów pod koniec 30., u osób czarnoskórych ok. 44 lat
//   (Tobin & Paus, Exp Gerontol 2001; Panhard i in., Br J Dermatol 2012 — reguła „50-50-50” zawyża: 6–23% ma połowę siwych włosów w wieku 50 lat);
//   broda i skronie siwieją zwykle wcześniej niż czubek, brwi najpóźniej.
// • łysienie androgenowe: skala Hamiltona–Norwooda (I–VII); umiarkowane i rozległe ok. 16% mężczyzn 18–29 lat i ok. 53% w wieku 40–49
//   (Rhodes i in., Br J Dermatol 1998); część mężczyzn nie łysieje nigdy. U kobiet — rozlane przerzedzenie (skala Ludwiga), bez zakoli.
// • zmarszczki: palenie i słońce (fotostarzenie) przyspieszają je o kilka–kilkanaście lat (Kadunce i in. 1991; badania bliźniąt — Guyuron 2009);
//   ciemniejsza karnacja (melanina) opóźnia zmarszczki i plamy soczewicowate.
// • Polska: pali ok. 28% mężczyzn i 18% kobiet (GIS/CBOS, ok. 2019–2022).
import { losDna } from "../dna";

export interface GenyStarzenia {
  /** wiek pierwszych siwych włosów (skronie) */ startSiwienia: number;
  /** ile lat od początku do „całkiem siwy” (jeśli w ogóle) */ czasSiwienia: number;
  /** maks. siwizna w starości 0.6..1 (część osób zachowuje pigment) */ siwMaks: number;
  /** broda siwieje wcześniej (lata) */ brodaWczesniej: number;
  /** brwi siwieją później (lata) */ brwiPozniej: number;
  /** maks. stopień w skali Norwooda (1 = nigdy nie łysieje, 7 = podkowa) — tylko mężczyźni */ norwoodMaks: number;
  /** wiek początku łysienia */ startLysienia: number;
  /** lata od początku do stopnia maksymalnego */ czasLysienia: number;
  /** łysienie od czubka (typ „vertex”) zamiast tylko od czoła (typ A) */ odCzubka: boolean;
  /** przerzedzenie rozlane (obie płcie; kobiety — skala Ludwiga) 0..1 */ przerzedzenie: number;
  /** geny zmarszczek 0.6..1.4 */ zmarszczki: number;
  /** palenie: 0 = nie pali, 0.3..1 intensywność */ palenie: number;
  /** skłonność do przebywania na słońcu (praca na zewnątrz, działka, opalanie) 0..1 */ slonce: number;
  /** skłonność do tycia z wiekiem (po karierze sportowej) 0..1 */ tycie: number;
  /** opadanie tkanek (policzki, podbródek, powieki) 0.6..1.4 */ opadanie: number;
  /** kifoza i spowolnienie chodu w starości 0.5..1.5 */ postawa: number;
  /** opóźnienie dojrzewania (lata, −1..+1,5) */ dojrzewanie: number;
  /** wiek pojawienia się zarostu (pierwszy wąsik 14–17, broda 16–21) */ startZarostu: number;
  /** kobieta farbuje siwe włosy (do ok. 60–70 lat) */ farbuje: boolean;
  /** wiek, od którego przestaje farbować (kobiety i nieliczni mężczyźni) */ koniecFarbowania: number;
}

export interface KontekstGenow {
  plec?: "M" | "K";
  /** pochodzenie (z karnacji/kraju): przesuwa siwienie i zmarszczki */
  pochodzenie?: "europa" | "afryka" | "azja" | "poludnie";
}

const pamiec = new Map<string, GenyStarzenia>();
const klamra = (x: number, a: number, b: number) => Math.max(a, Math.min(b, x));

/** Geny starzenia z DNA (deterministycznie; pamięć podręczna — liczone raz na osobę). */
export function genyStarzenia(dna: number, k: KontekstGenow = {}): GenyStarzenia {
  const klucz = `${dna >>> 0}|${k.plec ?? "M"}|${k.pochodzenie ?? "europa"}`;
  const z = pamiec.get(klucz); if (z) return z;
  const r = losDna(((dna >>> 0) ^ 0x51a7e5c3) >>> 0);
  const n = () => (r() + r() + r() + r() - 2) / 0.577; // ~N(0,1), obcięty do ±3,5
  const K = k.plec === "K";
  const poch = k.pochodzenie ?? "europa";
  const przesSiw = poch === "afryka" ? 9 : poch === "azja" ? 4 : poch === "poludnie" ? 1 : 0;
  const przedwczesne = r() < 0.05; // ok. 5% — siwe pasma przed 25 r.ż.
  const startSiwienia = klamra(przedwczesne ? 20 + r() * 6 : 36 + przesSiw + n() * 7.5, 18, 64);
  const czasSiwienia = 22 + r() * 26;
  const siwMaks = r() < 0.12 ? 0.55 + r() * 0.25 : 0.85 + r() * 0.15;
  // Norwood: ok. 20% mężczyzn praktycznie nie łysieje (I), ok. 30% kończy na zakolach (II–III), reszta III vertex…VII
  const u = r();
  const norwoodMaks = K ? 1 : u < 0.2 ? 1 + r() * 0.5 : u < 0.5 ? 2 + r() * 1.3 : u < 0.78 ? 3.3 + r() * 1.9 : 5.2 + r() * 1.8;
  // im mocniej łysieje, tym zwykle wcześniej zaczyna
  const startLysienia = klamra(16 + (1 - (norwoodMaks - 1) / 6) * 14 + n() * 4.5, 16, 50);
  const czasLysienia = 18 + r() * 20;
  const odCzubka = r() < 0.55;
  const przerzedzenie = klamra((K ? 0.25 : 0.15) + n() * 0.15, 0, 0.6);
  const ciemna = poch === "afryka" ? 0.25 : 0;
  const zmarszczki = klamra(1 + n() * 0.18 - ciemna, 0.55, 1.45);
  const palenie = r() < (K ? 0.18 : 0.28) ? 0.3 + r() * 0.7 : 0;
  const slonce = klamra(0.4 + n() * 0.22, 0, 1);
  const tycie = klamra(0.45 + n() * 0.25, 0, 1);
  const opadanie = klamra(1 + n() * 0.17, 0.6, 1.4);
  const postawa = klamra(1 + n() * 0.2, 0.5, 1.5);
  const dojrzewanie = klamra(n() * 0.8, -1, 1.5);
  const startZarostu = klamra(16.2 + dojrzewanie + n() * 0.9 + (poch === "azja" ? 1.5 : 0), 14.5, 21);
  const farbuje = K ? r() < 0.72 : r() < 0.05;
  const koniecFarbowania = 58 + r() * 18;
  const g: GenyStarzenia = { startSiwienia, czasSiwienia, siwMaks, brodaWczesniej: 2 + r() * 6, brwiPozniej: 8 + r() * 10, norwoodMaks, startLysienia, czasLysienia, odCzubka,
    przerzedzenie, zmarszczki, palenie, slonce, tycie, opadanie, postawa, dojrzewanie, startZarostu, farbuje, koniecFarbowania };
  if (pamiec.size > 6000) pamiec.clear();
  pamiec.set(klucz, g);
  return g;
}
