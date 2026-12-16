// Łatka 1.6.7 — zrzut „przed i po”: ta sama osoba świata (ten sam id i DNA z rejestru engine/ludzieSwiata) w sezonie 1 i 5.
// Portret przez wspólny mechanizm gry: portret3dTeraz → parametryTwarzy → generatorStarzenia.starzenieTwarzy (jak u piłkarzy).
// Dane osób: scripts/latka167/tester.ts --zrzut (osoby.json), wstrzykiwane przez zrzut.mjs jako window.OSOBY.
import { portret3dTeraz } from "../../src/ui/three/twarz3d";
import { starzenieTwarzy } from "../../src/engine/generatorStarzenia";
import type { RolaOsoby } from "../../src/engine/dna";

type O = { id: string; imie: string; nazwisko: string; plec: "M" | "K"; rola: RolaOsoby; funkcja: string; funkcja0: string; dna: number; wiek1: number; wiek5: number; sezon1: number; sezon5: number };

export async function start() {
  const osoby = (window as unknown as { OSOBY: O[] }).OSOBY;
  const sz = 150;
  document.body.style.cssText = "margin:0;background:#0b1220;padding:8px;font:12px system-ui;color:#c9d6e6";
  const tab = document.createElement("table"); tab.style.borderSpacing = "6px"; document.body.appendChild(tab);
  tab.innerHTML = `<tr><td></td><td style="text-align:center;font-weight:bold">sezon 1 (${osoby[0]?.sezon1}/${String((osoby[0]?.sezon1 ?? 0) + 1).slice(2)})</td><td style="text-align:center;font-weight:bold">sezon 5 (${osoby[0]?.sezon5}/${String((osoby[0]?.sezon5 ?? 0) + 1).slice(2)})</td></tr>`;
  for (const o of osoby) {
    const tr = document.createElement("tr");
    const opis = o.funkcja0 !== o.funkcja ? `${o.funkcja0} → ${o.funkcja}` : o.funkcja; // nazwy funkcji z rejestru (z płcią)
    tr.innerHTML = `<td style="width:170px;vertical-align:middle"><b>${o.imie} ${o.nazwisko}</b><br>${opis}<br><span style="color:#7f93ab">id ${o.id}<br>DNA ${o.dna}</span></td>`;
    for (const wiek of [o.wiek1, o.wiek5]) {
      const url = await portret3dTeraz({ dna: o.dna, seed: `${o.imie} ${o.nazwisko}`, wiek, kraj: "Polska", rola: o.rola, plec: o.plec });
      const S = starzenieTwarzy(o.dna, wiek, { plec: o.plec, rola: o.rola });
      const td = document.createElement("td"); td.style.textAlign = "center";
      td.innerHTML = `<img src="${url ?? ""}" width="${sz}" height="${sz}" style="border-radius:8px;display:block"><div>${wiek} lat · siwizna ${Math.round(S.siwizna * 100)}% · zmarszczki ${S.zmarszczkiOgolne.toFixed(2)} · N${S.norwood.toFixed(1)}</div>`;
      tr.appendChild(td);
    }
    tab.appendChild(tr);
  }
  (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start();
