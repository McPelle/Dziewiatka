// Harness ekranu meczu na żywo (MeczNaZywo) — kontrola D10: mecz poziomo także na pionowym telefonie (sesja 4).
import React from "react";
import { createRoot } from "react-dom/client";
import { nowaGra, PAUZA } from "../../src/engine/swiat";
import { MeczNaZywo } from "../../src/ui/MeczNaZywo";
import { wczytajDaneGry } from "../../src/ui/zapis";
async function start() {
  const s: any = nowaGra("Zrzuty — mecz na żywo");
  const liga = s.ligi[0]; s.mojKlub = liga.kluby[0];
  const para = liga.terminarz.flat().find(([d, g]: [string, string]) => (d === s.mojKlub || g === s.mojKlub) && d !== PAUZA && g !== PAUZA) ?? liga.terminarz[0][0];
  createRoot(document.getElementById("root")!).render(<div style={{ position: "absolute", inset: 0 }}><MeczNaZywo s={s} para={para} onKoniec={() => undefined} onAnuluj={() => undefined} /></div>);
}
wczytajDaneGry().then(start, start);
