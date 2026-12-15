// Łatka 1.6.6 — arkusz typów postaci: TA SAMA osoba (DNA z roli i id, jak w grze) w wieku 18/30/45/60/75 dla każdego typu
// postaci z twarzą (zawodnik, sztab, pracownik klubu, sędzia, kibic, policjant, steward, dziennikarz, prezes). Jeden wspólny
// mechanizm: portret3dTeraz → twarzParametry.parametryTwarzy → engine/generatorStarzenia.starzenieTwarzy.
//   node scripts/starzenie/arkusz.mjs typy --plik typy [--wieki 18,30,45,60,75]
import { portret3dTeraz } from "../../../src/ui/three/twarz3d";
import { dnaOsoby, type RolaOsoby } from "../../../src/engine/dna";
import { starzenieTwarzy, ustawHistorieOsoby } from "../../../src/engine/generatorStarzenia";
import { ustawWygladOsoby } from "../../../src/engine/wygladOsoby";

type Os = { seed: string; id: string; kraj: string; plec?: "M" | "K"; rola: RolaOsoby; opis: string; /** 2.0.0: przygotowanie (historia, wygląd z kreatora) */ przed?: (dna: number) => void };
const OSOBY: Os[] = [
  { seed: "Kamil Grabowski", id: "z-166-1", kraj: "Polska", rola: "zawodnik", opis: "zawodnik" },
  { seed: "Tomasz Wrona", id: "s-166-2", kraj: "Polska", rola: "sztab", opis: "sztab (asystent)" },
  { seed: "Jan Kos", id: "p-166-3", kraj: "Polska", rola: "inna", opis: "pracownik klubu (greenkeeper)" },
  { seed: "Piotr Lis", id: "r-166-4", kraj: "Polska", rola: "sedzia", opis: "sędzia" },
  { seed: "Adam Mazur", id: "k-166-5", kraj: "Polska", rola: "kibic", opis: "kibic" },
  { seed: "Robert Pawlak", id: "po-166-6", kraj: "Polska", rola: "policjant", opis: "policjant" },
  { seed: "Marcin Duda", id: "st-166-7", kraj: "Polska", rola: "steward", opis: "steward / ochrona" },
  { seed: "Ewa Sikora", id: "d-166-8", kraj: "Polska", plec: "K", rola: "dziennikarz", opis: "dziennikarka (K)" },
  { seed: "Henryk Baran", id: "pr-166-9", kraj: "Polska", rola: "prezes", opis: "prezes" },
  // 2.0.0 — nowe wiersze: zawodnik z kreatora (wygląd i geny z edytora), trener przed i po serii porażek / zwolnieniach, złamany nos
  { seed: "Tomasz Kreatorski", id: "kz-200-1", kraj: "Polska", rola: "zawodnik", opis: "zawodnik z kreatora (siw. od 29, łysienie 0,8, pasmo)",
    przed: (d) => ustawWygladOsoby(d, { wersja: 1, v: { fryzura: 6, kolorWlosow: 3, zarost: 2, siwienieOd: 29, tempoSiwienia: 20, wzorSiwienia: 1, lysienie: 0.8, lysienieOd: 26, m_nos_garb: 0.6, m_szczeka: 0.7 } }) },
  { seed: "Zbigniew Trenerski", id: "tr-200-2", kraj: "Polska", rola: "trener", opis: "trener — spokojna kariera", przed: (d) => ustawHistorieOsoby(d, { stres: 0 }) },
  { seed: "Zbigniew Trenerski", id: "tr-200-2", kraj: "Polska", rola: "trener", opis: "ten sam trener — 3 zwolnienia, serie porażek (stres 0,8)", przed: (d) => ustawHistorieOsoby(d, { stres: 0.8 }) },
  { seed: "Kamil Grabowski", id: "z-166-1", kraj: "Polska", rola: "zawodnik", opis: "zawodnik z 1. wiersza po złamaniu nosa (sezon 2028) i rozcięciu łuku brwiowego", przed: (d) => ustawHistorieOsoby(d, { slady: { nos: 2028, blizna: 1, bliznaSezon: 2030 } }) },
];
const WIEKI = [18, 30, 45, 60, 75];

export async function start() {
  const par = new URLSearchParams(location.search);
  const sz = +(par.get("sz") ?? 120);
  document.body.style.cssText = "margin:0;background:#0b1220;padding:6px;font:11px system-ui;color:#9db0c6";
  const tab = document.createElement("table"); tab.style.borderSpacing = "4px"; document.body.appendChild(tab);
  const wieki = par.get("wieki")?.split(",").map(Number) ?? WIEKI;
  tab.innerHTML = `<tr><td></td>${wieki.map((w) => `<td style="text-align:center;font-weight:bold">${w} lat</td>`).join("")}</tr>`;
  const wybor = par.get("osoby")?.split(",").map(Number);
  for (const o of OSOBY.filter((_, i) => !wybor || wybor.includes(i))) {
    const dna = dnaOsoby(o.rola, o.id); // DNA jak w grze: rola + stałe id osoby (nie zmienia się z dnia na dzień)
    o.przed?.(dna);
    const tr = document.createElement("tr");
    const g = starzenieTwarzy(dna, 75, { plec: o.plec ?? "M", rola: o.rola }).geny;
    tr.innerHTML = `<td style="width:130px;vertical-align:middle"><b>${o.seed}</b><br>${o.opis}<br>siw. od ${g.startSiwienia.toFixed(0)} l.<br>Norwood maks. ${g.norwoodMaks.toFixed(1)}${g.palenie > 0 ? "<br>palacz" : ""}</td>`;
    for (const wiek of wieki) {
      const url = await portret3dTeraz({ dna, seed: o.seed, wiek, kraj: o.kraj, rola: o.rola, plec: o.plec });
      const S = starzenieTwarzy(dna, wiek, { plec: o.plec ?? "M", rola: o.rola });
      const td = document.createElement("td"); td.style.textAlign = "center";
      td.innerHTML = `<img src="${url ?? ""}" width="${sz}" height="${sz}" style="border-radius:8px;display:block"><div>N${S.norwood.toFixed(1)} · siw ${Math.round(S.siwizna * 100)} · zm ${S.zmarszczkiOgolne.toFixed(2)}</div>`;
      tr.appendChild(td);
    }
    tab.appendChild(tr);
  }
  (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start();
