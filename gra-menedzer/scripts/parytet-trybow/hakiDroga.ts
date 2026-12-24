// 2.1.23 (sesja 2) — sekcja 279 testera: ten sam świat i ziarno dają ten sam wynik bez względu na to, które moduły silnika
// wczytano. Tryb „sciezka”: tylko moduły silnika, które aplikacja ładuje przed pierwszym dniem (ui/silnikGry.ts: sezon,
// zapis, karieraZawodnika/wspolne, generatorSpolecznosci, hakiSilnika). Tryb „wszystko”: po nich KAŻDY plik src/engine
// (tak jakby gracz wcześniej otworzył każdy ekran). Tryb „bezHaka”: kontrola negatywna. Wypisuje skrót stanu po N dniach menedżera i zawodnika.
import "../testy-gry/srodowisko"; // MUSI być pierwsze (ziarno, środowisko bez przeglądarki)
import fs from "node:fs";
import path from "node:path";
import crypto from "node:crypto";

const tryb = ["wszystko", "bezHaka"].includes(process.argv[2]) ? process.argv[2] : "sciezka";
const dni = Number(process.argv[3] ?? 21);
const GRA = path.resolve(__dirname, "../..");
const pliki = (d: string): string[] => fs.readdirSync(d, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))
  .flatMap((e) => e.isDirectory() ? pliki(path.join(d, e.name)) : /\.ts$/.test(e.name) && !/\.d\.ts$/.test(e.name) ? [path.join(d, e.name)] : []);

(async () => {
  const cicho = console.log; console.log = () => {}; console.warn = () => {};
  // ta sama kolejność co ui/silnikGry.ts (część silnika)
  await import("../../src/engine/sezon"); const Z = await import("../../src/ui/zapis"); await import("../../src/engine/karieraZawodnika/wspolne");
  await import("../../src/engine/hakiSilnika"); await import("../../src/engine/generatorSpolecznosci");
  if (tryb === "wszystko") for (const f of pliki(path.join(GRA, "src/engine"))) await import(f);
  // „bezHaka”: kontrola negatywna — bez haka meczów tła (silnikSymulacja) wynik MUSI się różnić, inaczej test nic nie widzi
  if (tryb === "bezHaka") (await import("../../src/engine/silnikSymulacja/hakTla")).ustawHakTla(null as never);
  await Z.wczytajDaneGry();
  const { swiatKariery } = await import("../latka19/scenariusz");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { dalejDzienZawodnika } = await import("../../src/engine/karieraZawodnika/dzien");
  const kanon = (x: unknown) => JSON.stringify(x, (_k, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v);
  const wyn: string[] = [];
  for (const t of ["menedzer", "zawodnik"] as const) {
    const s = swiatKariery(279, t);
    for (let i = 0; i < dni; i++) { if (t === "menedzer") dalejDzien(s); else dalejDzienZawodnika(s); }
    const mecze = s.ligi.reduce((a, l) => a + (l.wyniki ?? []).flat().filter(Boolean).length, 0);
    wyn.push(`${t}:${mecze}:${crypto.createHash("sha1").update(kanon(s)).digest("hex").slice(0, 16)}`);
  }
  console.log = cicho; console.log("WYNIK " + wyn.join(" "));
  process.exit(0);
})().catch((e) => { console.error(e); process.exit(1); });
