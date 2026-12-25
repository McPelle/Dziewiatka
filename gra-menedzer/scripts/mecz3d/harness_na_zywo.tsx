// Harness ekranu meczu na żywo (MeczNaZywo) — kontrola D10: mecz poziomo także na pionowym telefonie (sesja 4).
import React from "react";
import { createRoot } from "react-dom/client";
import { nowaGra, PAUZA } from "../../src/engine/swiat";
import { MeczNaZywo } from "../../src/ui/MeczNaZywo";
import { autoSklad } from "../../src/engine/mecz";
import { wczytajDaneGry } from "../../src/ui/zapis";
async function start() {
  const s: any = nowaGra("Zrzuty — mecz na żywo");
  const liga = s.ligi[0]; const klub = (n: string) => (Object.values(s.kluby) as any[]).find((k) => k.nazwa === n)?.id as string | undefined;
  // mecz wzorcowy (scena wzorcowa 26.12): Lech Poznań (klub gracza) – Cracovia; stroje dobiera MeczNaZywo jak w grze
  const lech = klub("Lech Poznań"), crac = klub("Cracovia"); s.mojKlub = lech ?? liga.kluby[0];
  // skład klubu gracza jak po starcie kariery (asystent układa XI) — bez tego nowaGra ma pusty s.taktyka.sklad, drużyna gracza
  // wychodzi bez zawodników (walkower 3:0, w scenie i powtórce akcji tylko rywal)
  if (!s.taktyka.sklad?.length) s.taktyka.sklad = autoSklad(s, s.mojKlub, s.taktyka.formacja);
  const para = lech && crac ? [lech, crac] as [string, string] : liga.terminarz.flat().find(([d, g]: [string, string]) => (d === s.mojKlub || g === s.mojKlub) && d !== PAUZA && g !== PAUZA) ?? liga.terminarz[0][0];
  createRoot(document.getElementById("root")!).render(<div style={{ position: "absolute", inset: 0 }}><MeczNaZywo s={s} para={para} onKoniec={() => undefined} onAnuluj={() => undefined} /></div>);
}
wczytajDaneGry().then(start, start);
