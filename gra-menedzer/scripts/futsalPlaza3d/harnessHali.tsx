// Harness zrzutów meczu hali i plaży w nowej scenie 3D (sesja 3): MeczGrany3D (sesja 4) w PRAWDZIWYM obiekcie gospodarza (stadionFP),
// minuty z silnika hali (minutaFP), profil dyscypliny (profilDyscypliny3d). #hala=futsal|plaza, profil=…, tempo=N.
import React from "react";
import { createRoot } from "react-dom/client";
import { nowaGra } from "../../src/engine/swiat";
import { wczytajDaneGry } from "../../src/ui/zapis";
import { ligaFP, symulujMecz } from "../../src/engine/futsalPlaza/liga";
import { obiektDruzyny } from "../../src/engine/futsalPlaza/obiekty";
import { MeczGrany3D } from "../../src/ui/mecz3d/MeczGrany3D";
import { scenaMeczuFP } from "../../src/ui/futsalPlaza/scenaMeczuFP";
import { HERBY_FUTSAL } from "../../src/data/herbyFutsal";
import { naszywkiProjektu } from "../../src/ui/naszywkiObraz";
import { naszywkiFP } from "../../src/engine/futsalPlaza/umowy";
import { MostOprawyFP } from "../../src/ui/transmisja/most3d";
import { oprawaRozgrywekFP, profilOprawyFP } from "../../src/engine/futsalPlaza/oprawaTV";
import { tablicaTV } from "../../src/engine/futsalPlaza/grafikaTV";
import { relacjaMeczu } from "../../src/engine/futsalPlaza/relacja";
import { herbBelki } from "../../src/ui/futsalPlaza/HerbFP";
import { sluchajZdarzen3D } from "../../src/ui/three/zdarzenia3d";

const q = new URLSearchParams(location.hash.slice(1));
let a = 42; Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
async function start() {
  const s: any = nowaGra("Zrzuty hali 3D");
  const d = (q.get("hala") ?? "futsal") as "futsal" | "plaza";
  const L = ligaFP(s, d === "futsal" ? "fEkstra" : "pEkstra", s.sezon, undefined);
  const [i, j] = L.terminarz[0][+(q.get("para") ?? 0)]; /* para kolejki (zrzuty nagrań: gol z przewrotki na początku) */ const m = symulujMecz(s, L, 0, i, j); L.wyniki[0] = [m];
  const dom = L.druzyny[m.a]; const ob = obiektDruzyny(s, dom.nazwa, dom.miasto ?? "", d, L.poziom);
  const sc = scenaMeczuFP(s, L, 0, m, ob as any, [L.druzyny[m.a].nazwa, L.druzyny[m.b].nazwa]);
  const nz = [L.druzyny[m.a].nazwa, L.druzyny[m.b].nazwa]; const hu = (n: string) => { const x = HERBY_FUTSAL[n] as any; return typeof x === "string" ? x : x?.uri ?? x?.default ?? null; };
  const p0 = sc.hala.projekt; sc.hala.projekt = (sd) => ({ ...(p0?.(sd) ?? {}), herb: hu(nz[sd]), naszywki: naszywkiProjektu(naszywkiFP(s, L, nz[sd])) });
  (window as any).__mecz = { s, L, m, ob };
  // 2.1.27 (zrzuty nagrań MŚ, --nagrania): zdarzenia szyny 3D do okna i techniki goli z minut silnika (przewrotka / wolej wg relacji)
  if (q.get("nagrania")) { const zd: any[] = ((window as any).__zd = []); sluchajZdarzen3D((z: any) => { zd.push({ ...z, tw: performance.now() }); if ((window as any).__pauza?.(z)) (window as any).__klatka = 0; }); // pauza w klatce zdarzenia
    const tech: Record<number, Record<string, string>> = {}; for (let mm = 0; mm < sc.hala.zrodlo.dlugosc; mm++) { const w: any = sc.hala.zrodlo.minuta(mm); if (w.technika) tech[mm] = w.technika;
      const ost = w.sek[w.sek.length - 1]; if (ost?.zdarzenie === "obrona" && !(window as any).__obrona) (window as any).__obrona = { min: mm, kto: ost.nosnik }; }
    (window as any).__tech = tech; }
  createRoot(document.getElementById("root")!).render(<div style={{ position: "absolute", inset: 0 }}>
    <MeczGrany3D s={s} hala={sc.hala} dyscyplina={sc.dyscyplina} noc={false} data={q.get("stare") ? undefined : sc.termin?.data} godz={q.get("stare") ? undefined : sc.termin?.godz} profil={(q.get("profil") as any) ?? undefined} tempo={+(q.get("tempo") ?? "1")}
      czasNaKlatke={() => (window as any).__klatka ?? 0.05} onGotowe={(u) => { (window as any).__rdzen = u; }} />
    {/* nakładka 2D oprawy TV jak w Mecz3DFP (tablica po całej relacji — zrzut belki) */}
    {(() => { const mo = { dysc: d, poziom: L.poziom ?? 1, nazwa: L.nazwa, faza: "liga" as const, etap: "1. KOLEJKA", sezon: s.sezon }; const w = relacjaMeczu(s, L, 0, m);
      const tb = tablicaTV(L, m.a, m.b, w, w.length) as any; return <MostOprawyFP o={oprawaRozgrywekFP(mo)} prof={profilOprawyFP(mo)} tablica={tb} herb={herbBelki(tb)} />; })()}</div>);
}
void wczytajDaneGry().then(start);
