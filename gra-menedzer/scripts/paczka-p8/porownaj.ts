// Paczka P8 — kontrola wizualna (tylko do przeglądu, NIE do repozytorium): zdjęcie-wzór | portret z gry (ta sama droga co gra:
// osoba realna → parametryTwarzy → data/twarzeRealne) | portret bez wzoru (sama DNA, dla porównania).
//   npx tsx scripts/paczka-p8/porownaj.ts id1,id2,… [--wyjscie <dir>] [--z-pamieci]
// --z-pamieci: parametry wprost z pamięci skanów (scratchpad/p8_cache) — do strojenia przed przebudową danych.
import fs from "node:fs";
import path from "node:path";
import { dnaOsoby, haszDna } from "../../src/engine/dna";
import { SCR, iso, wczytajKatalog, wiekNa } from "./osoby";

const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
const WY = arg("--wyjscie") ?? path.join(SCR, "p8_zrzuty");
const ids = (process.argv[2] ?? "").split(",").filter(Boolean);

const SKLADAJ = `async ([foto, a, b, podpis]) => {
  const im = (u) => new Promise((ok, nie) => { const i = new Image(); i.onload = () => ok(i); i.onerror = nie; i.src = u; });
  const [f, ra, rb] = await Promise.all([im(foto), a ? im(a) : null, b ? im(b) : null]);
  const H = 400, c = document.createElement("canvas"); const fw = Math.round(f.naturalWidth * H / f.naturalHeight);
  c.width = fw + H * 2 + 20; c.height = H + 28; const g = c.getContext("2d");
  g.fillStyle = "#0d1117"; g.fillRect(0, 0, c.width, c.height);
  g.drawImage(f, 0, 0, fw, H); if (ra) g.drawImage(ra, fw + 10, 0, H, H); if (rb) g.drawImage(rb, fw + H + 20, 0, H, H);
  g.fillStyle = "#e6edf3"; g.font = "15px sans-serif"; g.fillText(podpis, 6, H + 20);
  g.fillStyle = "#8b949e"; g.fillText("wzór (poza grą) | gra: z wzoru | gra: bez wzoru (DNA)", fw + 14, H + 20);
  return c.toDataURL("image/jpeg", 0.86);
}`;

async function main() {
  fs.mkdirSync(WY, { recursive: true });
  const kat = new Map(wczytajKatalog().map((k) => [k.id, k] as const));
  const cache = JSON.parse(fs.readFileSync(path.join(SCR, "p8_cache/skany.json"), "utf8")) as Record<string, { v?: Record<string, number>; wiek?: number }>;
  const { otworz } = await import("../latka1171/przegladarka");
  const p = await otworz();
  try {
    for (const id of ids) {
      const k = kat.get(id); if (!k) { console.log("brak w katalogu:", id); continue; }
      const sedzia = id.startsWith("s-"), trener = id.startsWith("st-");
      const dob = iso(k.dob); const wiek = dob ? wiekNa(dob, "2026-12-17") : sedzia ? 40 : 45;
      const dna = sedzia ? dnaOsoby("sedzia", `${k.imie} ${k.nazwisko}|centralny`) : haszDna(`p8:${k.imie}|${k.nazwisko}`);
      const os = { dna, seed: `${k.imie} ${k.nazwisko}`, wiek: cache[id]?.wiek ?? wiek, rola: sedzia ? "sedzia" : trener ? "trener" : "zawodnik", realna: true, kraj: "Polska" };
      const widok = { obrot: 0.12, pochylenie: 0.02, rozmiar: 400 };
      const zWzoru = process.argv.includes("--z-pamieci") ? await p.wywolaj<string | null>("renderuj", { ...os, realna: false }, cache[id]?.v ?? null, widok) : await p.wywolaj<string | null>("renderuj", os, null, widok);
      await p.wywolaj("twarzeWzoru", false); // bez wzoru: ta sama osoba (DNA), dane wzoru wyłączone — także dla sędziów (klucz po DNA)
      const bez = await p.wywolaj<string | null>("renderuj", os, null, widok);
      await p.wywolaj("twarzeWzoru", true);
      const foto = "data:image/jpeg;base64," + fs.readFileSync(path.join(SCR, "twarze42", k.plik_lokalny)).toString("base64");
      const u = await p.strona.evaluate<string>(`(${SKLADAJ})(${JSON.stringify([foto, zWzoru, bez, `${k.imie} ${k.nazwisko} — ${k.klub} (wiek na zdjęciu ${cache[id]?.wiek ?? "?"})`])})`);
      const plik = path.join(WY, `${id}.jpg`); fs.writeFileSync(plik, Buffer.from(u.split(",")[1], "base64")); console.log(plik);
    }
  } finally { await p.zamknij(); }
}
void main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
