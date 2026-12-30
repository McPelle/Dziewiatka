// 2.2.0 UBIÓR (KP3): prawdziwy kreator wyglądu (EdytorWygladu + postać 3D) sterowany z okna — window.__kr. Uruchamia scripts/stroje3d/kreatorPola.mjs.
import React, { useState } from "react";
import { createRoot } from "react-dom/client";
import { View } from "react-native";
import stan from "../zdjecie-druzyny/podglad/stan.json";
import { EdytorWygladu } from "../../src/ui/zawodnik/EdytorWygladu";
import { POLA_WYGLADU, wartosciBazowe } from "../../src/ui/zawodnik/wygladSchemat";
const q = new URLSearchParams(location.search), s: any = (stan as any).stan, klub = s.kluby[s.mojKlub], w = window as any, br = q.get("br") === "1", dna = +(q.get("dna") ?? "424242"), wiek = +(q.get("wiek") ?? "24");
const baza = wartosciBazowe(dna, 182, wiek) as Record<string, number>;
{ const t = setInterval(() => { const o = w.__stroj360?.widok?.(); if (!o || o.__lap) return; o.__lap = 1; clearInterval(t); const rys = o.rysuj; o.rysuj = (r: any) => { w.__r = r; rys.call(o, r); }; }, 20); }
/** Kadr na kość w stałej pozie (kąt, przybliżenie) — ten sam przed i po zmianie. */
w.__kadr = (kat: number, kosc: string, zoom: number) => { const o = w.__stroj360.widok(), r = w.__r, b = o.postac.rig.korzen.getObjectByName(kosc); o.widoczny = false; o.obrotnica.updateMatrixWorld(true); const t = o.obrotnica.worldToLocal(b.getWorldPosition(o.tgt.clone())).applyAxisAngle(o.tgt.clone().set(0, 1, 0), kat); o.cel = null; o.v = 0; o.kat = kat; o.zoom = zoom; o.pochyl = 0.08; o.cy = t.y; o.tgt.copy(t); o.rysuj(r); return r.domElement.toDataURL("image/jpeg", 0.9); };
function Strona() {
  const [v, setV] = useState(baza), [wz, setWz] = useState(182);
  w.__kr = { pola: POLA_WYGLADU.filter((p) => br || !p.tylkoBramkarz), baza, v, ustaw: (x: Record<string, number>) => setV({ ...baza, ...x }), wzrost: setWz, postac: () => w.__stroj360?.widok?.()?.postac };
  return <View style={{ flex: 1 }}><EdytorWygladu dna={dna} imie="Jan" nazwisko="Kreatorski" pozS={(br ? "BR" : "ŚP") as never} wiekStart={wiek} wzrost={wz} setWzrost={setWz} wzrostMin={160} wzrostMax={205} klub={klub} jersey="#c8102e" dodatek="#ffffff" v={v} setV={setV} baza={baza} poziom={7} /></View>;
}
createRoot(document.getElementById("root")!).render(<Strona />);
