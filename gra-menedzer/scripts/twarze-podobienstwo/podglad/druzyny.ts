// Twarze na podobieństwo — podgląd: portrety 3D kadr kilku drużyn Ekstraklasy „przed” (tylko DNA) i „po” (cechy z danych).
// Renderuje tym samym kodem co gra (twarz3d.ts → twarzParametry.ts). Bundlowany esbuildem przez ../zrzuty.mjs.
import ROSTERY from "../../../assets/rostery-pelne.json";
import { portret3dTeraz } from "../../../src/ui/three/twarz3d";
import { dnaOsoby } from "../../../src/engine/dna";
import { ustawCechyRealne } from "../../../src/data/cechyRealnych";
import { cechyRealne } from "../../../src/ui/three/twarzParametry";

export async function start() {
  const par = new URLSearchParams(location.search);
  const przed = par.get("przed") === "1";
  const kluby = (par.get("kluby") ?? "Legia Warszawa").split(",");
  const sz = +(par.get("sz") ?? 96);
  const tylkoZDanymi = par.get("zdanymi") === "1";
  ustawCechyRealne(!przed);
  document.body.style.cssText = "margin:0;background:#0b1220;padding:6px;font:10px system-ui;color:#9db0c6";
  const h = document.createElement("h3"); h.style.color = "#fff"; h.textContent = przed ? "PRZED — wygląd tylko z DNA" : "PO — cechy z publicznych danych (bez zdjęć) + DNA"; document.body.appendChild(h);
  for (const klub of kluby) {
    const kadra = ((ROSTERY as unknown as Record<string, unknown[][]>)[klub] ?? []) as [string, string, string, string, number, string][];
    const t = document.createElement("div"); t.style.cssText = "color:#fff;font-weight:bold;margin:8px 0 4px"; t.textContent = klub; document.body.appendChild(t);
    const siatka = document.createElement("div"); siatka.style.cssText = "display:flex;flex-wrap:wrap;gap:4px"; document.body.appendChild(siatka);
    for (const [imie, nazwisko, poz, data, , kraj] of kadra) {
      ustawCechyRealne(true); const c = cechyRealne({ seed: imie + nazwisko, realna: true }); ustawCechyRealne(!przed);
      if (tylkoZDanymi && !c) continue;
      const wiek = 2026 - +(data.slice(-4) || 2000);
      const url = await portret3dTeraz({ dna: dnaOsoby("zawodnik", `${imie} ${nazwisko}|${data}`), seed: imie + nazwisko, realna: true, wiek, kraj: kraj || "Polska", rola: poz === "BR" ? "bramkarz" : "zawodnik" });
      const d = document.createElement("div"); d.style.cssText = `width:${sz}px;text-align:center`;
      const opis = c ? Object.entries(c).map(([k, v]) => k === "bmi" ? `BMI ${v}` : k === "pochodzenie" ? "poch." : k).join(", ") : "—";
      d.innerHTML = `<img src="${url ?? ""}" width="${sz}" height="${sz}" style="border-radius:6px;display:block"><div style="color:#dfe7f1">${nazwisko}</div><div>${wiek} l. · ${opis}</div>`;
      siatka.appendChild(d);
    }
  }
  (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start();
