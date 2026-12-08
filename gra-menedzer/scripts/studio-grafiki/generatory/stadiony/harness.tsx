// Harness macierzy stadionów: prawdziwy komponent Stadion3DWidok (karta klubu → „Stadion z lotu ptaka”), parametry w #hash:
// klub, miasto, woj, poziom, poj, kolejka, moj=0/1, poza=1 (podgląd startuje POD ekranem — jak w karcie klubu, gdzie trzeba przewinąć).
import React from "react";
import { createRoot } from "react-dom/client";
import { Stadion3DWidok } from "../../../../src/ui/three/Stadion3DWidok";
import { nowaGra } from "../../../../src/engine/swiat";
import { pojemnoscKlubu } from "../../../../src/data/pojemnosci";
const q = new URLSearchParams(location.hash.slice(1));
const s: any = nowaGra("Macierz");
const nazwa = q.get("klub") ?? "Lech Poznań", poziom = +(q.get("poziom") ?? 1);
let klub: any = Object.values(s.kluby).find((k: any) => k.nazwa === nazwa);
if (!klub) { klub = Object.values(s.kluby).find((k: any) => k.poziom === Math.min(poziom, s.ligi.length)) ?? Object.values(s.kluby)[0]; klub.nazwa = nazwa; klub.poziom = poziom; }
if (q.get("miasto")) klub.miasto = q.get("miasto"); if (q.get("woj")) klub.woj = q.get("woj");
klub.pojemnosc = +(q.get("poj") ?? 0) || pojemnoscKlubu(nazwa) || klub.pojemnosc;
const moj = q.get("moj") !== "0"; if (moj) s.mojKlub = klub.id;
if (q.get("kolejka")) s.kolejka = +q.get("kolejka")!;
const poza = q.get("poza") === "1";
createRoot(document.getElementById("root")!).render(<div style={{ width: "100%", padding: 16, boxSizing: "border-box" }}>
  {poza && <div id="odstep" style={{ height: 3000, color: "#789" }}>karta klubu…</div>}
  <Stadion3DWidok s={moj ? s : null} swiat={s} klub={klub} /></div>);
