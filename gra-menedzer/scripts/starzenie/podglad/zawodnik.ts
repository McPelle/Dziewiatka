// 2.0.0 — arkusz „starzenie zawodnika z kreatora”: ten sam zawodnik (DNA + wygląd i geny z edytora) po 0, 5, 10, 15, 20 sezonach
// kariery zawodnika (dane z testera scripts/kariera-zawodnika/test_starzenie.ts — stan po zapisie i wczytaniu), w barwach klubu
// z danego sezonu; drugi wiersz — weteran (start jako amator, gra do 50 l.), na końcu ta sama osoba jako trener.
// Jeden wspólny mechanizm: portret3dTeraz → twarzParametry.parametryTwarzy → engine/generatorStarzenia.
//   node scripts/starzenie/arkusz.mjs starzenie_zawodnika --plik zawodnik --dane <json> [--dane2 <json weterana>] --sz 150
import { portret3dTeraz } from "../../../src/ui/three/twarz3d";
import { ustawWygladOsoby, type WygladOsoby } from "../../../src/engine/wygladOsoby";
import { ustawHistorieOsoby, type SladyKariery } from "../../../src/engine/generatorStarzenia";
import { paletaKlubu } from "../../../src/ui/motyw";

type Wpis = { sezonGry: number; sezon: number; wiek: number; ovr: number; klub: string; poziom: number; siwizna: number; norwood: number; zmarszczki: number; slady: SladyKariery | null; wyglad: WygladOsoby; dna: number };
type Dane = { imie: string; nazwisko: string; wpisy: Wpis[] };

async function wiersz(tab: HTMLTableElement, d: Dane, tytul: string, sz: number, trener: number[]) {
  const tr = document.createElement("tr");
  const w0 = d.wpisy[0];
  tr.innerHTML = `<td style="width:150px;vertical-align:middle"><b>${d.imie} ${d.nazwisko}</b><br>${tytul}<br>DNA ${w0.dna}</td>`;
  for (const w of d.wpisy) {
    ustawWygladOsoby(w.dna, w.wyglad); if (w.slady) ustawHistorieOsoby(w.dna, { slady: w.slady });
    const p = paletaKlubu(w.klub);
    const url = await portret3dTeraz({ dna: w.dna, seed: d.imie + d.nazwisko, wiek: w.wiek, rola: w.wiek < 19 ? "junior" : "zawodnik", stroj: { baza: p.akcent, dodatek: p.akcent2 } });
    const td = document.createElement("td"); td.style.textAlign = "center"; td.style.verticalAlign = "top";
    td.innerHTML = `<img src="${url ?? ""}" width="${sz}" height="${sz}" style="border-radius:8px;display:block;margin:auto"><div style="color:#e8eef6;font-weight:bold">${w.wiek} l. · po ${w.sezonGry} sez.</div><div>${w.sezon}/${String((w.sezon + 1) % 100).padStart(2, "0")} · ${w.klub}</div><div>OVR ${String(w.ovr).replace(".", ",")} · siw ${Math.round(w.siwizna * 100)}% · N${w.norwood.toFixed(1)}</div>`;
    tr.appendChild(td);
  }
  const ost = d.wpisy[d.wpisy.length - 1];
  for (const wiek of trener) {
    const url = await portret3dTeraz({ dna: ost.dna, seed: d.imie + d.nazwisko, wiek, rola: "trener" });
    const td = document.createElement("td"); td.style.textAlign = "center"; td.style.verticalAlign = "top";
    td.innerHTML = `<img src="${url ?? ""}" width="${sz}" height="${sz}" style="border-radius:8px;display:block;margin:auto;outline:2px dashed #3a4a60"><div style="color:#e8eef6;font-weight:bold">${wiek} l.</div><div>jako trener</div>`;
    tr.appendChild(td);
  }
  tab.appendChild(tr);
}

export async function start() {
  const par = new URLSearchParams(location.search);
  const sz = +(par.get("sz") ?? 140);
  document.body.style.cssText = "margin:0;background:#0b1220;padding:8px;font:11px system-ui;color:#9db0c6";
  const h = document.createElement("div"); h.innerHTML = `<div style="font:bold 16px system-ui;color:#ffce47;margin:4px 6px 8px">Dziewiątka: Piłkarski Świat — starzenie zawodnika z kreatora (ten sam generator co w karierze menedżera; stan po zapisie i wczytaniu)</div>`; document.body.appendChild(h);
  const tab = document.createElement("table"); tab.style.borderSpacing = "6px"; document.body.appendChild(tab);
  const wczytaj = async (u: string | null) => (u ? (await (await fetch("file://" + u)).json()) as Dane : null);
  const d1 = await wczytaj(par.get("dane")), d2 = await wczytaj(par.get("dane2"));
  if (d1) await wiersz(tab, d1, "start: akademia U-17", sz, d2 ? [] : [55, 65]);
  if (d2) await wiersz(tab, d2, "weteran: amator, gra do 50 l.", sz, [58, 68]);
  (window as unknown as { gotowe: boolean }).gotowe = true;
}
void start();
