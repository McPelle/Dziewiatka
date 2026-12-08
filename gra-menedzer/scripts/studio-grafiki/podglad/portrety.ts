// Studio graficzne — podgląd portretów 3D (bundlowany esbuildem przez scripts/studio-grafiki/portrety.mjs).
// Renderuje siatkę różnych osób (wiek, kraj, rola, płeć, nastrój) tym samym kodem co gra (src/ui/three/twarz3d.ts).
import { portret3dTeraz } from "../../../src/ui/three/twarz3d";
import { dnaOsoby, type RolaOsoby } from "../../../src/engine/dna";
import { ustawKarnacjeDawna } from "../../../src/engine/karnacja";

type Os = { seed: string; wiek: number; kraj: string; rola: RolaOsoby; nastroj?: number; plec?: "M" | "K"; przezroczyste?: boolean };
const IMIONA = ["Jakub Nowak", "Kacper Wiśniewski", "Bartosz Kowalczyk", "Mateusz Lewandowski", "Szymon Zieliński", "Michał Wójcik", "Paweł Kamiński", "Tomasz Szymański",
  "Adrian Dąbrowski", "Kamil Kozłowski", "Patryk Jankowski", "Łukasz Mazur", "Marcin Krawczyk", "Dawid Piotrowski", "Grzegorz Grabowski", "Krzysztof Pawlak",
  "Emmanuel Okafor", "João Silva", "Luka Marić", "Ivan Petrenko", "Mamadou Diallo", "Kenji Sato", "Andrés Gómez", "Henryk Sikora"];
const KRAJE = ["Polska", "Polska", "Polska", "Polska", "Polska", "Polska", "Polska", "Polska", "Polska", "Polska", "Polska", "Polska", "Polska", "Polska", "Polska", "Polska",
  "Nigeria", "Portugalia", "Chorwacja", "Ukraina", "Senegal", "Japonia", "Hiszpania", "Polska"];
const ROLE: RolaOsoby[] = ["zawodnik", "zawodnik", "bramkarz", "zawodnik", "junior", "zawodnik", "zawodnik", "trener", "zawodnik", "sedzia", "zawodnik", "prezes", "zawodnik", "kibic", "trener", "zawodnik",
  "zawodnik", "zawodnik", "zawodnik", "zawodnik", "zawodnik", "zawodnik", "zawodnik", "prezes"];
const WIEK = [22, 27, 31, 19, 17, 24, 29, 48, 33, 41, 25, 62, 35, 54, 56, 21, 26, 30, 28, 23, 20, 27, 34, 67];

export async function start() {
  const par = new URLSearchParams(location.search);
  const ile = +(par.get("ile") ?? 24), duze = par.has("duze");
  const osoby: Os[] = Array.from({ length: ile }, (_, i) => ({ seed: IMIONA[i % IMIONA.length], wiek: WIEK[i % WIEK.length], kraj: KRAJE[i % KRAJE.length], rola: ROLE[i % ROLE.length], nastroj: [0, 0.6, -0.6][i % 3] * (i % 5 === 0 ? 1 : 0) }));
  if (par.has("kobiety")) osoby.push({ seed: "Anna Kowalska", wiek: 34, kraj: "Polska", rola: "dziennikarz", plec: "K" }, { seed: "Magdalena Nowicka", wiek: 45, kraj: "Polska", rola: "prezes", plec: "K" });
  const sz = duze ? 256 : 128;
  // --osoby <plik.json> [--przedpo]: osoby z pliku (np. scripts/karnacja/tester.ts --galeria); przed/po — dawny i obecny rozkład karnacji
  const zPliku = (window as unknown as { __osoby?: (Os & { dna?: number; opis?: string })[] }).__osoby;
  if (zPliku) {
    document.body.style.cssText = "margin:0;background:#0b1220;display:flex;flex-wrap:wrap;gap:8px;padding:6px;font:11px system-ui;color:#9db0c6";
    for (const o of zPliku) {
      const d = document.createElement("div"); d.style.cssText = `width:${par.has("przedpo") ? sz * 2 + 4 : sz}px;text-align:center`;
      let html = `<div style="display:flex;gap:4px">`;
      for (const dawna of par.has("przedpo") ? [true, false] : [false]) {
        ustawKarnacjeDawna(dawna);
        const url = await portret3dTeraz({ ...o, dna: o.dna ?? dnaOsoby(o.rola, o.seed) });
        html += `<img src="${url ?? ""}" width="${sz}" height="${sz}" style="border-radius:10px;display:block;outline:2px solid ${dawna ? "#a33" : "#3a7"}">`;
      }
      ustawKarnacjeDawna(false);
      d.innerHTML = html + `</div><div>${o.seed} ${o.wiek ?? ""} · ${o.opis ?? o.kraj}</div>`;
      document.body.appendChild(d);
    }
    (window as unknown as { gotowe: boolean }).gotowe = true;
    return;
  }
  document.body.style.cssText = "margin:0;background:#0b1220;display:flex;flex-wrap:wrap;gap:6px;padding:6px;font:11px system-ui;color:#9db0c6";
  for (const o of osoby) {
    const url = await portret3dTeraz({ ...o, dna: dnaOsoby(o.rola, o.seed) });
    const d = document.createElement("div"); d.style.cssText = `width:${sz}px;text-align:center`;
    d.innerHTML = `<img src="${url ?? ""}" width="${sz}" height="${sz}" style="border-radius:10px;display:block"><div>${o.seed.split(" ")[1]} ${o.wiek} ${o.kraj.slice(0, 3)}</div>`;
    document.body.appendChild(d);
  }
  (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start();
