// Tester spójności wyglądu osoby (npx tsx scripts/wyglad/tester.ts [liczba]):
// jedno źródło prawdy — parametry twarzy z DNA (twarzParametry.ts) — i portret zastępczy z puli dobrany do tych samych cech.
// Wypisuje przykładowe osoby (fryzura, kolor włosów, zarost, łysienie, karnacja) i odsetek zgodności portretu z puli z DNA.
import { dnaOsoby } from "../../src/engine/dna";
import { parametryTwarzy } from "../../src/ui/three/twarzParametry";
import { cechyPortretuPuli, idPortretuPuli, klasaWlosow } from "../../src/ui/portretPuli";
import { PORTRETY_WIEK } from "../../src/ui/zasoby/portrety";

const N = Number(process.argv[2] ?? 400);
const KRAJE = ["Polska", "Polska", "Polska", "Polska", "Polska", "Polska", "Ukraina", "Słowacja", "Nigeria", "Brazylia", "Hiszpania", "Serbia", "Japonia"];
const FRYZ = ["krótko", "maszynka", "boki krótko, góra dłuższa", "ogolona", "loki/afro", "dredy", "dłuższe związane", "średnie zaczesane"];
const ZAR = ["gładko", "kilkudniowy", "krótka broda", "pełna broda", "kozia bródka", "wąsy + zarost", "wąsy"];
const KW = ["czarne", "ciemny brąz", "brąz", "blond", "rude", "siwe"];
let zgW = 0, zgB = 0, zgR = 0, n = 0;
const rozklad: Record<string, number> = {};
for (let i = 0; i < N; i++) {
  const id = "z" + i, wiek = 17 + (i * 7) % 22, kraj = KRAJE[i % KRAJE.length];
  const o = { dna: dnaOsoby("zawodnik", id), seed: `Osoba ${i}`, wiek, kraj, rola: "zawodnik" as const };
  const p = parametryTwarzy(o);
  const wiekP = PORTRETY_WIEK.reduce((a, b) => (Math.abs(b - wiek) < Math.abs(a - wiek) ? b : a), PORTRETY_WIEK[0]);
  const pid = idPortretuPuli(o, wiekP, i * 2654435761 >>> 0), c = cechyPortretuPuli(pid, wiekP);
  const kw = klasaWlosow(p), broda = p.zarost >= 2 && p.zarost <= 4 ? 1 : 0;
  const L = p.skora[0] * 0.3 + p.skora[1] * 0.59 + p.skora[2] * 0.11, rasa = L < 0.56 ? "a" : L < 0.72 ? "s" : "c";
  n++; if (c.wlosy === kw) zgW++; if (p.zarost === 1 || p.zarost === 5 || c.broda === broda) zgB++; if (c.rasa === rasa) zgR++;
  rozklad[KW[kw]] = (rozklad[KW[kw]] ?? 0) + 1;
  if (i < 16) console.log(`${o.seed.padEnd(9)} ${String(wiek).padStart(2)} l. ${kraj.padEnd(9)} | ${FRYZ[p.fryzura] ?? p.fryzura} (dł. ${p.dlugosc.toFixed(1)}), włosy ${KW[kw]}${p.siwizna > 0.05 ? ` siwizna ${(p.siwizna * 100).toFixed(0)}%` : ""}${p.lysina > 0 ? `, łysina ${p.lysina.toFixed(2)}` : ""}${p.zakola > 0.2 ? `, zakola ${p.zakola.toFixed(2)}` : ""} | ${ZAR[p.zarost]} | skóra ${p.skora.map((x) => Math.round(x * 255)).join(",")}`
    + `  → pula o${String(pid).padStart(2, "0")}_${wiekP}: ${KW[c.wlosy]}, ${c.broda ? "broda" : "bez brody"}`);
}
const pr = (x: number) => `${((x / n) * 100).toFixed(0)}%`;
console.log(`\nZgodność portretu z puli z DNA (${n} osób): kolor włosów ${pr(zgW)}, broda/zarost ${pr(zgB)}, karnacja ${pr(zgR)}`);
console.log("Rozkład kolorów włosów (DNA):", rozklad);
