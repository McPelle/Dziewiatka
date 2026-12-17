// Paczka P8 — kontrola wizualna (tylko do przeglądu, NIE do repozytorium): zdjęcie-wzór | portret z gry (ta sama droga co gra:
// osoba realna → parametryTwarzy → data/twarzeRealne) | portret bez wzoru (sama DNA, dla porównania).
//   npx tsx scripts/paczka-p8/porownaj.ts id1,id2,… [--wyjscie <dir>] [--z-pamieci] [--poprzednie <parametry.json>] [--kolaz]
// --z-pamieci: parametry wprost z pamięci skanów (scratchpad/p8_cache) — do strojenia przed przebudową danych.
import fs from "node:fs";
import path from "node:path";
import { dnaOsoby, haszDna } from "../../src/engine/dna";
import { SCR, iso, wczytajKatalog, wiekNa } from "./osoby";
import { normNazwy } from "../../src/data/twarzeRealne";

const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
const WY = arg("--wyjscie") ?? path.join(SCR, "p8_zrzuty");
const ids = (process.argv[2] ?? "").split(",").filter(Boolean);
const POPRZEDNIE = arg("--poprzednie") ? (JSON.parse(fs.readFileSync(arg("--poprzednie")!, "utf8")) as Record<string, Record<string, number> | null>) : null;

const SKLADAJ = `async ([foto, a, b, podpis, opis3]) => {
  const im = (u) => new Promise((ok, nie) => { const i = new Image(); i.onload = () => ok(i); i.onerror = nie; i.src = u; });
  const [f, ra, rb] = await Promise.all([im(foto), a ? im(a) : null, b ? im(b) : null]);
  const H = 400, FW = 320, c = document.createElement("canvas");
  c.width = FW + H * 2 + 20; c.height = H + 52; const g = c.getContext("2d");
  g.fillStyle = "#0d1117"; g.fillRect(0, 0, c.width, c.height);
  const sk = Math.min(FW / f.naturalWidth, H / f.naturalHeight), w = f.naturalWidth * sk, h = f.naturalHeight * sk;
  g.drawImage(f, (FW - w) / 2, (H - h) / 2, w, h); if (ra) g.drawImage(ra, FW + 10, 0, H, H); if (rb) g.drawImage(rb, FW + H + 20, 0, H, H);
  g.fillStyle = "#e6edf3"; g.font = "bold 16px sans-serif"; g.fillText(podpis, 8, H + 22);
  g.fillStyle = "#8b949e"; g.font = "14px sans-serif"; g.fillText("wzór (poza grą)", 8, H + 44); g.fillText("gra: NOWA twarz", FW + 14, H + 44); g.fillText(opis3, FW + H + 24, H + 44);
  return c.toDataURL("image/jpeg", 0.86);
}`;
/** Kolaż: wiersze porównań w dwóch kolumnach, pomniejszone. */
const KOLAZ = `async (L) => {
  const im = (u) => new Promise((ok) => { const i = new Image(); i.onload = () => ok(i); i.src = u; });
  const I = await Promise.all(L.map(im)); const W = 560, sk = W / I[0].naturalWidth, H = Math.round(I[0].naturalHeight * sk);
  const c = document.createElement("canvas"); c.width = W * 2; c.height = H * Math.ceil(I.length / 2); const g = c.getContext("2d");
  g.fillStyle = "#0d1117"; g.fillRect(0, 0, c.width, c.height);
  I.forEach((x, i) => g.drawImage(x, (i % 2) * W, Math.floor(i / 2) * H, W, H)); return c.toDataURL("image/jpeg", 0.82);
}`;

async function main() {
  fs.mkdirSync(WY, { recursive: true });
  const kat = new Map(wczytajKatalog().map((k) => [k.id, k] as const));
  const cache = JSON.parse(fs.readFileSync(path.join(SCR, "p8_cache/skany.json"), "utf8")) as Record<string, { v?: Record<string, number>; wiek?: number }>;
  const { otworz } = await import("../latka1171/przegladarka");
  const p = await otworz();
  const wiersze: string[] = [];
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
      // --poprzednie <json>: trzeci panel = poprzednia wersja parametrów wzoru (porównanie przed/po), inaczej twarz z DNA
      const pop = POPRZEDNIE ? POPRZEDNIE[sedzia ? `dna:${dna}` : normNazwy(`${k.imie} ${k.nazwisko}`)] ?? null : null;
      // poprzednie parametry jak wartości edytora (bez flagi realna — dane tekstowe nie przykrywają porównywanej wersji)
      const bez = await p.wywolaj<string | null>("renderuj", POPRZEDNIE && pop ? { ...os, realna: false } : os, POPRZEDNIE ? pop : null, widok);
      await p.wywolaj("twarzeWzoru", true);
      const foto = "data:image/jpeg;base64," + fs.readFileSync(path.join(SCR, "twarze42", k.plik_lokalny)).toString("base64");
      const u = await p.strona.evaluate<string>(`(${SKLADAJ})(${JSON.stringify([foto, zWzoru, bez, `${k.imie} ${k.nazwisko} — ${k.klub} (wiek na zdjęciu ${cache[id]?.wiek ?? "?"})`, POPRZEDNIE ? (pop ? `gra: POPRZEDNIA (${arg("--opis") ?? "2.1.6 r1"})` : "gra: poprzednio bez wzoru") : "gra: bez wzoru (DNA)"])})`);
      wiersze.push(u);
      const plik = path.join(WY, `${id}.jpg`); fs.writeFileSync(plik, Buffer.from(u.split(",")[1], "base64")); console.log(plik);
    }
    if (process.argv.includes("--kolaz") && wiersze.length) {
      const u = await p.strona.evaluate<string>(`(${KOLAZ})(${JSON.stringify(wiersze)})`);
      fs.writeFileSync(path.join(WY, arg("--kolaz-nazwa") ?? "kolaz.jpg"), Buffer.from(u.split(",")[1], "base64")); console.log(path.join(WY, arg("--kolaz-nazwa") ?? "kolaz.jpg"));
    }
  } finally { await p.zamknij(); }
}
void main().then(() => process.exit(0), (e) => { console.error(e); process.exit(1); });
