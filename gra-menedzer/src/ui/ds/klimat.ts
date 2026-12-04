// Klimat ekranów kariery: pora dnia (zegar urządzenia + wschód/zachód słońca w mieście klubu), dzień meczowy (inny nastrój:
// światło jupiterów, mocniejszy akcent klubu) i pora roku. Wynik to JEDNA warstwa gradientu CSS (--dz-klimat) w tle ekranu
// (styl.ts → st.ekran) — bez dodatkowych elementów DOM i bez animacji, więc nie kosztuje klatek. Odświeżane przy zmianie
// klucza (pora/dzień meczowy), nie przy każdym renderze.
import type { StanGry } from "../../engine/types";
import { dzisiaj } from "../../engine/dzien";
import { poraDnia, type KodPoryDnia } from "../menu/poraDnia";
import { WEB } from "./tokeny";

export type RodzajDnia = "meczowy" | "przedmeczowy" | "zwykly" | "wolny";
export interface Klimat {
  pora: KodPoryDnia;
  /** dzień meczowy w kalendarzu gry (liga, puchar, Europa) */
  dzien: RodzajDnia;
  zima: boolean;
  /** krótki podpis do nagłówka (np. „Dzień meczowy · wieczór”) */
  podpis: string;
}

const PORA_PODPIS: Record<KodPoryDnia, string> = { noc: "noc", swit: "świt", ranek: "ranek", dzien: "dzień", zachod: "zachód słońca", zmierzch: "wieczór" };

/** Klimat dla stanu kariery w chwili `teraz` (zegar urządzenia). Bez stanu — tylko pora dnia (menu). */
export function klimat(s: StanGry | null, teraz = new Date()): Klimat {
  const klub = s ? s.kluby[s.mojKlub] : undefined;
  const pora = poraDnia(teraz, klub?.miasto).kod;
  let dzien: RodzajDnia = "zwykly";
  if (s && !s.okres) {
    try {
      const d = dzisiaj(s);
      dzien = d.typ === "mecz" || d.typ === "puchar" || d.typ === "europa" ? "meczowy" : d.typ === "odprawa" ? "przedmeczowy" : d.typ === "wolne" ? "wolny" : "zwykly";
    } catch { /* stary zapis bez kalendarza — zwykły dzień */ }
  }
  const m = teraz.getMonth();
  const zima = m === 11 || m <= 1;
  const podpis = dzien === "meczowy" ? `Dzień meczowy · ${PORA_PODPIS[pora]}` : dzien === "przedmeczowy" ? `Przed meczem · ${PORA_PODPIS[pora]}` : PORA_PODPIS[pora][0].toUpperCase() + PORA_PODPIS[pora].slice(1);
  return { pora, dzien, zima, podpis };
}

/** Warstwa tła CSS dla klimatu: noc ciemniejsza i chłodna, świt/zachód z ciepłą poświatą przy horyzoncie, dzień meczowy
 *  z dwoma snopami światła jupiterów z górnych narożników. */
export function warstwaKlimatu(k: Klimat): string {
  const w: string[] = [];
  if (k.dzien === "meczowy") {
    w.push("radial-gradient(60% 38% at 4% -4%, rgba(255,250,228,0.20) 0%, rgba(255,250,228,0.06) 45%, rgba(255,250,228,0) 70%)");
    w.push("radial-gradient(60% 38% at 96% -4%, rgba(255,250,228,0.20) 0%, rgba(255,250,228,0.06) 45%, rgba(255,250,228,0) 70%)");
  } else if (k.dzien === "przedmeczowy") {
    w.push("radial-gradient(80% 30% at 50% -6%, rgba(255,250,228,0.10) 0%, rgba(255,250,228,0) 70%)");
  }
  if (k.pora === "noc") w.push("linear-gradient(180deg, rgba(3,6,20,0.38) 0%, rgba(3,6,20,0.12) 50%, rgba(3,6,20,0.3) 100%)");
  else if (k.pora === "zmierzch") w.push("linear-gradient(180deg, rgba(40,24,70,0.30) 0%, rgba(10,10,30,0.08) 55%, rgba(0,0,0,0) 100%)");
  else if (k.pora === "zachod" || k.pora === "swit") w.push("linear-gradient(180deg, rgba(255,140,70,0.16) 0%, rgba(255,140,70,0.04) 40%, rgba(0,0,0,0) 70%)");
  else if (k.pora === "dzien" || k.pora === "ranek") w.push("linear-gradient(180deg, rgba(120,180,255,0.07) 0%, rgba(0,0,0,0) 45%)");
  if (k.zima) w.push("linear-gradient(180deg, rgba(200,225,255,0.05) 0%, rgba(0,0,0,0) 30%)");
  return w.length ? w.join(", ") : "linear-gradient(transparent, transparent)";
}

let ostatni = "";
/** Ustawia zmienną --dz-klimat na <html> (web). null → zdejmuje. Wołane z App przy wejściu do kariery i po każdym dniu. */
export function zastosujKlimat(k: Klimat | null): void {
  if (!WEB || typeof document === "undefined") return;
  const klucz = k ? `${k.pora}|${k.dzien}|${k.zima}` : "";
  if (klucz === ostatni) return;
  ostatni = klucz;
  const el = document.documentElement;
  if (!k) { for (const n of ["--dz-klimat", "--dz-klimat-size", "--dz-klimat-pos"]) el.style.removeProperty(n); el.removeAttribute("data-dz-dzien"); return; }
  // warstwa może mieć kilka gradientów — rozmiary i pozycje w tej samej liczbie, żeby nie przesunąć warstw tła ekranu (styl.ts)
  const w = warstwaKlimatu(k), n = w.split(/,\s*(?=(?:radial|linear)-gradient)/).length;
  el.style.setProperty("--dz-klimat", w);
  el.style.setProperty("--dz-klimat-size", Array(n).fill("100% 100%").join(", "));
  el.style.setProperty("--dz-klimat-pos", Array(n).fill("center top").join(", "));
  el.setAttribute("data-dz-dzien", k.dzien);
}
