// Harness macierzy stadionów: prawdziwy komponent Stadion3DWidok (karta klubu → „Stadion z lotu ptaka”), parametry w #hash:
// klub, miasto, woj, poziom, poj, kolejka, moj=0/1, sponsorzy=1, poza=1 (podgląd startuje POD ekranem — jak w karcie klubu, gdzie trzeba przewinąć).
import React from "react";
import { createRoot } from "react-dom/client";
import { Stadion3DWidok } from "../../../../src/ui/three/Stadion3DWidok";
import { nowaGra } from "../../../../src/engine/swiat";
import { pojemnoscKlubu } from "../../../../src/data/pojemnosci";
import { domyslnaPozycja, obrysyIstniejacych, walidujPozycje, wymiaryTrybuny, type PozycjaTrybuny } from "../../../../src/engine/ukladTrybun";
import type { Konstrukcja, Strona } from "../../../../src/engine/projektTrybuny";
const q = new URLSearchParams(location.hash.slice(1));
const s: any = nowaGra("Macierz");
const nazwa = q.get("klub") ?? "Lech Poznań", poziom = +(q.get("poziom") ?? 1);
let klub: any = Object.values(s.kluby).find((k: any) => k.nazwa === nazwa);
if (!klub) { klub = Object.values(s.kluby).find((k: any) => k.poziom === Math.min(poziom, s.ligi.length)) ?? Object.values(s.kluby)[0]; klub.nazwa = nazwa; klub.poziom = poziom; }
if (q.get("miasto")) klub.miasto = q.get("miasto"); if (q.get("woj")) klub.woj = q.get("woj");
klub.pojemnosc = +(q.get("poj") ?? 0) || pojemnoscKlubu(nazwa) || klub.pojemnosc;
const moj = q.get("moj") !== "0"; if (moj) s.mojKlub = klub.id;
if (q.get("kolejka")) s.kolejka = +q.get("kolejka")!;
// sponsorzy=1: podpisane umowy klubu gracza (nośniki na stadionie: dach, pylon, elewacja, maty 3D, ścianka, telebim)
if (q.get("sponsorzy") === "1" && moj) s.sponsorzy = [["Arena Kruszywa", "stadionowy"], ["Mleczarnia Gródek", "glowny"], ["Okna Sokół", "trybuna"], ["Ciepłownia Nadwarciańska", "telebim"], ["Piekarnia Kłos", "bandy"]].map(([nazwa, typ]) => ({ nazwa, typ, wartosc: 100000, sezonDo: (s.sezon ?? 2026) + 2 }));
const poza = q.get("poza") === "1";
// duch=1: projekt nowej trybuny (duch 3D) po stronie `strona` (domyślnie wschodnia), przesuwany palcem w scenie
function Scena() {
  const [poz, setPoz] = React.useState<PozycjaTrybuny | null>(null);
  const duchWl = q.get("duch") === "1";
  const w = wymiaryTrybuny(Math.round(klub.pojemnosc * 0.4), (q.get("konstrukcja") as Konstrukcja) ?? "zelbetowa");
  const ist = obrysyIstniejacych(klub.pojemnosc);
  const p = poz ?? domyslnaPozycja((q.get("strona") as Strona) ?? "wschodnia", w, ist);
  const wal = walidujPozycje(p, w, ist);
  (window as any).__dzDuch = { poz: p, ok: wal.ok, bledy: wal.bledy, ustaw: setPoz };
  const duch = duchWl ? { cx: p.x, cz: p.z, rot: p.rot, dl: w.dl, gl: w.gl, wys: w.wys, rzedy: w.rzedy, ok: wal.ok, dach: true } : null;
  return <div style={{ width: "100%", padding: 16, boxSizing: "border-box" }}>
    {poza && <div id="odstep" style={{ height: 3000, color: "#789" }}>karta klubu…</div>}
    <Stadion3DWidok s={moj ? s : null} swiat={s} klub={klub} duch={duch} onPrzesunDucha={duchWl ? (x, z) => setPoz({ ...p, x, z }) : undefined} /></div>;
}
createRoot(document.getElementById("root")!).render(<Scena />);
