// Generator starzenia — arkusz podglądu: ta sama osoba (to samo DNA) w wieku 14…70, kilka różnych DNA (karnacje, łysienie,
// broda, kobiety). Renderuje tym samym kodem co gra (src/ui/three/twarz3d.ts → twarzParametry.ts → engine/generatorStarzenia).
// Bundlowany esbuildem przez scripts/starzenie/arkusz.mjs.
import { portret3dTeraz } from "../../../src/ui/three/twarz3d";
import { dnaOsoby, type RolaOsoby } from "../../../src/engine/dna";
import { starzenieTwarzy, rolaWZyciu } from "../../../src/engine/generatorStarzenia";

type Os = { seed: string; id: string; kraj: string; plec?: "M" | "K"; rolaDorosla: RolaOsoby; opis: string };
const OSOBY: Os[] = [
  { seed: "Jakub Nowak", id: "arkusz-1", kraj: "Polska", rolaDorosla: "trener", opis: "Polska, kariera → trener" },
  { seed: "Marek Zieliński", id: "arkusz-2", kraj: "Polska", rolaDorosla: "prezes", opis: "Polska, działacz" },
  { seed: "Paweł Wójcik", id: "arkusz-7", kraj: "Polska", rolaDorosla: "kibic", opis: "Polska, kibic" },
  { seed: "Emmanuel Okafor", id: "arkusz-3", kraj: "Nigeria", rolaDorosla: "trener", opis: "Nigeria" },
  { seed: "Kenji Sato", id: "arkusz-4", kraj: "Japonia", rolaDorosla: "sztab", opis: "Japonia, sztab" },
  { seed: "João Silva", id: "arkusz-5", kraj: "Portugalia", rolaDorosla: "dziennikarz", opis: "Portugalia" },
  { seed: "Anna Kowalska", id: "arkusz-6", kraj: "Polska", plec: "K", rolaDorosla: "sedzia", opis: "Polska, sędzia (K)" },
  { seed: "Magdalena Nowicka", id: "arkusz-8", kraj: "Polska", plec: "K", rolaDorosla: "dziennikarz", opis: "Polska, dziennikarka (K)" },
];
const WIEKI = [14, 18, 25, 32, 40, 50, 60, 70];

export async function start() {
  const par = new URLSearchParams(location.search);
  const sz = +(par.get("sz") ?? 120);
  const dnaPrzes = +(par.get("przes") ?? 0);
  document.body.style.cssText = "margin:0;background:#0b1220;padding:6px;font:11px system-ui;color:#9db0c6";
  const tab = document.createElement("table"); tab.style.borderSpacing = "4px"; document.body.appendChild(tab);
  const wieki = par.get("wieki")?.split(",").map(Number) ?? WIEKI;
  const nag = document.createElement("tr"); nag.innerHTML = `<td></td>` + wieki.map((w) => `<td style="text-align:center;font-weight:bold">${w} lat</td>`).join(""); tab.appendChild(nag);
  const wybor = par.get("osoby")?.split(",").map(Number);
  for (const o of OSOBY.filter((_, i) => !wybor || wybor.includes(i))) {
    const dna = dnaOsoby("zawodnik", o.id + (dnaPrzes ? ":" + dnaPrzes : ""));
    const tr = document.createElement("tr");
    const td0 = document.createElement("td"); td0.style.cssText = "width:120px;vertical-align:middle"; tr.appendChild(td0);
    const S70 = starzenieTwarzy(dna, 70, { plec: o.plec ?? "M" });
    td0.innerHTML = `<b>${o.seed}</b><br>${o.opis}<br>siw. od ${S70.geny.startSiwienia.toFixed(0)} l.<br>Norwood maks. ${S70.geny.norwoodMaks.toFixed(1)}${S70.geny.palenie > 0 ? "<br>palacz" : ""}`;
    for (const wiek of wieki) {
      const rola = rolaWZyciu(wiek, o.rolaDorosla);
      const url = await portret3dTeraz({ dna, seed: o.seed, wiek, kraj: o.kraj, rola, plec: o.plec });
      const S = starzenieTwarzy(dna, wiek, { plec: o.plec ?? "M" });
      const td = document.createElement("td"); td.style.textAlign = "center";
      td.innerHTML = `<img src="${url ?? ""}" width="${sz}" height="${sz}" style="border-radius:8px;display:block"><div>${rola} · N${S.norwood.toFixed(1)} · s${Math.round(S.siwizna * 100)}</div>`;
      tr.appendChild(td);
    }
    tab.appendChild(tr);
  }
  (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start();
