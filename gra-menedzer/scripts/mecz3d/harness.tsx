// Harness zrzutów nowego meczu 3D (sesja 4): prawdziwy komponent MeczGrany3D na świecie gry (Ekstraklasa), bez reszty aplikacji.
// #hash: profil=iphone17promax|slaby|komputer, tempo=N, noc=1, minuta=M (szybka symulacja do minuty M przed startem sceny).
import React from "react";
import { createRoot } from "react-dom/client";
import { nowaGra, PAUZA } from "../../src/engine/swiat";
import { rozpocznijMeczNaZywo, krokMinuty, sledzZawodnika } from "../../src/engine/meczNaZywo";
import { MeczGrany3D } from "../../src/ui/mecz3d/MeczGrany3D";
import { wczytajDaneGry } from "../../src/ui/zapis";

const q = new URLSearchParams(location.hash.slice(1));
let a = 42; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
async function start() {
const s: any = nowaGra("Zrzuty 3D");
const liga = s.ligi[0];
const lech = Object.values(s.kluby).find((k: any) => k.nazwa === "Lech Poznań") as any;
// mecz dwóch drużyn AI (składy z autoSkładu silnika); „mój klub” z innej ligi — jak w laboratorium
const gosp = lech?.id ?? liga.kluby[0];
s.mojKlub = s.ligi[1].kluby[0];
const para = liga.terminarz.flat().find(([d, g]: [string, string]) => d === gosp && g !== PAUZA) ?? liga.terminarz[0][0];
const m = rozpocznijMeczNaZywo(s, para[0], para[1]);
const do_ = +(q.get("minuta") ?? "0"); while (m.min < do_ && !m.koniec) krokMinuty(s, m);
const ster = m.dom.naBoisku.find((id: string) => s.zawodnicy[id]?.poz === "N") ?? m.dom.naBoisku[9];
sledzZawodnika(m, ster, "zawodnik", true);
(window as any).__mecz = { s, m };
createRoot(document.getElementById("root")!).render(
  <div style={{ position: "absolute", inset: 0 }}>
    <MeczGrany3D s={s} m={m} sterowany={ster} widzowie={q.get("widzowie") ? +q.get("widzowie")! : undefined} noc={q.get("noc") === "1" ? true : q.get("noc") === "auto" ? undefined : false} godz={q.get("godz") ?? undefined} profil={(q.get("profil") as any) ?? undefined} tempo={+(q.get("tempo") ?? "1")} aiSesji6={q.get("ai6") !== "0"} regulatorStaly={q.get("staly") === "1"} czasNaKlatke={() => (window as any).__klatka ?? 0.05}
      onGotowe={(u) => { (window as any).__rdzen = u; }} />
  </div>,
);
}
void wczytajDaneGry().then(start);
