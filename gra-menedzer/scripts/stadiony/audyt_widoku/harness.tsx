// Harness renderu: prawdziwy komponent Stadion3DWidok (zakładka klubu → „Stadion z lotu ptaka”) w przeglądarce.
// Parametry w #hash: klub, miasto, woj, poziom, poj, kolejka (data gry), moj=0 (oglądany cudzy klub).
import React from "react";
import { createRoot } from "react-dom/client";
import { Stadion3DWidok } from "../../../src/ui/three/Stadion3DWidok";
import { nowaGra } from "../../../src/engine/swiat";
import { pojemnoscKlubu } from "../../../src/data/pojemnosci";
const q = new URLSearchParams(location.hash.slice(1));
const s: any = nowaGra("Audyt");
const nazwa = q.get("klub") ?? "Stoczniowiec Gdańsk", poziom = +(q.get("poziom") ?? 4);
let klub: any = Object.values(s.kluby).find((k: any) => k.nazwa === nazwa);
if (!klub) { klub = Object.values(s.kluby).find((k: any) => k.poziom === Math.min(poziom, s.ligi.length)) ?? Object.values(s.kluby)[0]; klub.nazwa = nazwa; klub.poziom = poziom; }
if (q.get("miasto")) klub.miasto = q.get("miasto"); if (q.get("woj")) klub.woj = q.get("woj");
klub.pojemnosc = +(q.get("poj") ?? 0) || pojemnoscKlubu(nazwa) || klub.pojemnosc;
const moj = q.get("moj") !== "0"; if (moj) s.mojKlub = klub.id;
if (q.get("kolejka")) s.kolejka = +q.get("kolejka")!;
(window as any).info = { nazwa: klub.nazwa, poziom: klub.poziom, poj: klub.pojemnosc, miasto: klub.miasto };
createRoot(document.getElementById("root")!).render(<div style={{ width: "100%", padding: 16, boxSizing: "border-box" }}><Stadion3DWidok s={moj ? s : null} swiat={s} klub={klub} /></div>);
