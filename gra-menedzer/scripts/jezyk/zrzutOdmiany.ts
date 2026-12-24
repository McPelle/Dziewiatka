// Pkt 47 (sesja 2): zrzut form odmiany, których używają dialogi (engine/generatorRozmow/odmiana.ts) — dla wszystkich klubów
// i miejscowości świata gry oraz imion i nazwisk zawodników — do sprawdzenia słownikiem Morfeusz 2 (sprawdzOdmiane.py).
// npx tsx scripts/jezyk/zrzutOdmiany.ts <plik.json>
import fs from "fs";
import { swiatKariery } from "../latka19/scenariusz";
import { imieP, klubP, miastoMs, nazwiskoP, rozbierzKlub, type Przyp } from "../../src/engine/generatorRozmow/odmiana";

const s = swiatKariery(47, "menedzer");
const P: Przyp[] = ["D", "C", "B", "N", "Ms"];
type W = { typ: string; lemat: string; p: Przyp; forma: string; plec?: string; zrodlo: string };
const out: W[] = []; const byl = new Set<string>();
const dodaj = (w: W) => { const k = `${w.typ}|${w.lemat}|${w.p}|${w.plec ?? ""}`; if (!byl.has(k) && w.forma) { byl.add(k); out.push(w); } };
for (const k of Object.values(s.kluby)) {
  const r = rozbierzKlub(k.nazwa, k.miasto);
  if (!r.akronim) for (const p of P) { const f = klubP(k.nazwa, k.miasto, p, true); if (f) dodaj({ typ: "klub", lemat: r.rdzen, p, forma: f, zrodlo: k.nazwa }); }
  if (k.miasto) { const m = miastoMs(k.miasto); if (m) dodaj({ typ: "miasto", lemat: k.miasto, p: "Ms", forma: m, zrodlo: k.nazwa }); }
}
for (const z of Object.values(s.zawodnicy)) {
  if (z.kraj && z.kraj !== "PL") continue; // polskie imiona i nazwiska — tam Morfeusz ma słownik nazw własnych
  const plec = (z as { plec?: "M" | "K" }).plec ?? "M";
  for (const p of P) {
    const a = imieP(z.imie, p, plec); if (a) dodaj({ typ: "imie", lemat: z.imie, p, forma: a, plec, zrodlo: "zawodnik" });
    const b = nazwiskoP(z.nazwisko, p, plec); if (b) dodaj({ typ: "nazwisko", lemat: z.nazwisko, p, forma: b, plec, zrodlo: "zawodnik" });
  }
}
fs.writeFileSync(process.argv[2] ?? "/dev/stdout", JSON.stringify(out));
console.error(`form: ${out.length} (kluby ${out.filter((x) => x.typ === "klub").length}, miasta ${out.filter((x) => x.typ === "miasto").length}, imiona ${out.filter((x) => x.typ === "imie").length}, nazwiska ${out.filter((x) => x.typ === "nazwisko").length})`);
