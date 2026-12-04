// Awatary — arkusz podglądu: 30 różnych osób (wiek, płeć, pochodzenie, role) albo ta sama osoba w kolejnych latach życia.
// Renderuje tym samym kodem co gra (src/ui/three/twarz3d.ts → twarzParametry.ts → engine/generatorStarzenia), mierzy czas renderu.
// Bundlowany esbuildem przez scripts/awatary/arkusz.mjs.
import { portret3dTeraz } from "../../../src/ui/three/twarz3d";
import { parametryTwarzy } from "../../../src/ui/three/twarzParametry";
import { dnaOsoby, type RolaOsoby } from "../../../src/engine/dna";
import { rolaWZyciu, FRYZURY_M, FRYZURY_K, ZAROSTY } from "../../../src/engine/generatorStarzenia";
import { STYLE_KART, jestStylemKart } from "../../../src/ui/three/wlosy/karty";

type Os = { seed: string; id: string; kraj: string; wiek: number; rola: RolaOsoby; plec?: "M" | "K"; kit?: [string, string, string] };
const KITY: [string, string, string][] = [["#c8102e", "#ffffff", "jednolity"], ["#0b3d91", "#ffffff", "pasy"], ["#1f7a43", "#ffffff", "jednolity"], ["#f2c500", "#0a2a66", "jednolity"],
  ["#ffffff", "#c8102e", "rekaw"], ["#111111", "#d4af37", "jednolity"], ["#6a1b9a", "#ffffff", "pasy"], ["#0077c8", "#ffd100", "jednolity"]];
const OSOBY: Os[] = [
  ["Kacper Wiśniewski", "Polska", 17, "junior"], ["Jakub Lewandowski", "Polska", 21, "zawodnik"], ["Mateusz Kamiński", "Polska", 26, "bramkarz"], ["Bartosz Zając", "Polska", 31, "zawodnik"],
  ["Łukasz Dudek", "Polska", 35, "zawodnik"], ["Kwame Mensah", "Ghana", 24, "zawodnik"], ["Ibrahima Diallo", "Senegal", 29, "zawodnik"], ["Rafael Costa", "Brazylia", 27, "zawodnik"],
  ["Hiroshi Tanaka", "Japonia", 23, "zawodnik"], ["Ołeksandr Bondarenko", "Ukraina", 28, "zawodnik"], ["Milan Petrović", "Serbia", 33, "zawodnik"], ["Juraj Hudák", "Słowacja", 19, "junior"],
  ["Andrzej Kowalczyk", "Polska", 44, "trener"], ["Zbigniew Mazur", "Polska", 61, "trener"], ["Tomasz Krawczyk", "Polska", 38, "sztab"], ["Krzysztof Piotrowski", "Polska", 52, "sztab"],
  ["Ryszard Grabowski", "Polska", 66, "prezes"], ["Henryk Pawlak", "Polska", 57, "prezes"], ["Marcin Michalski", "Polska", 34, "sedzia"], ["Agnieszka Król", "Polska", 29, "sedzia", "K"],
  ["Monika Wieczorek", "Polska", 41, "dziennikarz", "K"], ["Piotr Jabłoński", "Polska", 48, "dziennikarz"], ["Ewa Nowakowska", "Polska", 63, "prezes", "K"], ["Julia Adamczyk", "Polska", 22, "kibic", "K"],
  ["Stanisław Górski", "Polska", 74, "kibic"], ["Damian Sikora", "Polska", 27, "kibic"], ["Grzegorz Baran", "Polska", 39, "steward"], ["Katarzyna Rutkowska", "Polska", 35, "policjant", "K"],
  ["Jean-Baptiste Kouassi", "Francja", 46, "trener"], ["Dawid Ostrowski", "Polska", 55, "inna"],
].map(([seed, kraj, wiek, rola, plec], i) => ({ seed: seed as string, id: "awatar-" + i, kraj: kraj as string, wiek: wiek as number, rola: rola as RolaOsoby, plec: plec as "K" | undefined, kit: KITY[i % KITY.length] }));
const WIEKI = [18, 25, 32, 40, 55, 70];

function opis(o: Os & { dna: number }, wiek: number, rola: RolaOsoby): string {
  const p = parametryTwarzy({ dna: o.dna, seed: o.seed, wiek, kraj: o.kraj, rola, plec: o.plec });
  const fr = jestStylemKart(p.fryzura3d) ? STYLE_KART[p.fryzura3d] : p.fryzura >= 10 ? FRYZURY_K[p.fryzura] : FRYZURY_M[p.fryzura];
  return `${fr}${p.plec === "M" ? " · " + ZAROSTY[p.zarost] : ""}${p.siwizna > 0.08 ? ` · siwe ${Math.round(p.siwizna * 100)}%` : ""}${p.lysina > 0.05 || p.zakola > 0.3 ? " · łysienie" : ""}${(p.morfy.waga ?? 0) > 0.45 ? " · tusza" : ""}`;
}

export async function start() {
  const par = new URLSearchParams(location.search);
  const tryb = par.get("tryb") ?? "30", sz = +(par.get("sz") ?? 128);
  document.body.style.cssText = "margin:0;background:#0b1220;padding:8px;font:10px system-ui;color:#9db0c6";
  const czasy: number[] = [];
  const portret = async (o: Os & { dna: number }, wiek: number, rola: RolaOsoby) => {
    const os = { dna: o.dna, seed: o.seed, wiek, kraj: o.kraj, rola, plec: o.plec, stroj: o.kit ? { baza: o.kit[0], dodatek: o.kit[1], wzor: o.kit[2] } : undefined };
    await portret3dTeraz(os); // rozgrzewka (tekstury, projekt koszulki)
    const t0 = performance.now(); const u = await portret3dTeraz(os); czasy.push(performance.now() - t0);
    return u;
  };
  if (tryb === "30") {
    const siatka = document.createElement("div"); siatka.style.cssText = `display:grid;grid-template-columns:repeat(6,${sz + 8}px);gap:6px`; document.body.appendChild(siatka);
    for (const o0 of OSOBY) {
      const o = { ...o0, dna: dnaOsoby(o0.rola, o0.id) };
      const u = await portret(o, o.wiek, o.rola);
      const d = document.createElement("div"); d.style.textAlign = "center";
      d.innerHTML = `<img src="${u ?? ""}" width="${sz}" height="${sz}" style="border-radius:50%;display:block;margin:0 auto"><b style="color:#dbe6f3">${o.seed}</b><br>${o.wiek} l. · ${o.rola} · ${o.kraj}<br><span style="font-size:9px">${opis(o, o.wiek, o.rola)}</span>`;
      siatka.appendChild(d);
    }
  } else {
    const tab = document.createElement("table"); tab.style.borderSpacing = "5px"; document.body.appendChild(tab);
    tab.innerHTML = `<tr><td></td>${WIEKI.map((w) => `<td style="text-align:center;font-weight:bold;color:#dbe6f3">${w} lat</td>`).join("")}</tr>`;
    const lista = (par.get("osoby") ?? "1,4,12,13").split(",").map(Number);
    for (const i of lista) {
      const o0 = OSOBY[i]; const doros = o0.rola === "junior" ? "trener" : o0.rola === "zawodnik" ? "trener" : o0.rola;
      const o = { ...o0, dna: dnaOsoby("zawodnik", o0.id) };
      const tr = document.createElement("tr"); tr.innerHTML = `<td style="width:110px"><b style="color:#dbe6f3">${o.seed}</b><br>${o.kraj}<br>${o.plec === "K" ? "kobieta" : "mężczyzna"}</td>`;
      for (const w of WIEKI) {
        const rola = rolaWZyciu(w, doros as RolaOsoby);
        const u = await portret(o, w, rola);
        const td = document.createElement("td"); td.style.cssText = `text-align:center;width:${sz}px;vertical-align:top`;
        td.innerHTML = `<img src="${u ?? ""}" width="${sz}" height="${sz}" style="border-radius:10px;display:block">${rola}<br><span style="font-size:9px">${opis(o, w, rola)}</span>`;
        tr.appendChild(td);
      }
      tab.appendChild(tr);
    }
  }
  czasy.sort((a, b) => a - b);
  const sr = czasy.reduce((a, b) => a + b, 0) / Math.max(1, czasy.length);
  (window as unknown as { czasy: unknown }).czasy = { n: czasy.length, srednia: +sr.toFixed(1), mediana: +czasy[Math.floor(czasy.length / 2)].toFixed(1), maks: +czasy[czasy.length - 1].toFixed(1) };
  (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start();
