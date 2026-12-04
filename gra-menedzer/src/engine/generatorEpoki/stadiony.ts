// Stadiony w epoce: rozbudowy pod wymogi licencyjne (PZPN: pojemność, oświetlenie, podgrzewana murawa), modernizacje
// z dotacji (program „boisko ze sztuczną nawierzchnią”, nowa trybuna), rzadko nowy stadion (z imieniem legendy epoki).
// Kluby gracza nie są ruszane (o swoim stadionie decyduje gracz). Koszt pokrywa klub (z udziałem samorządu).
import { Los } from "../generatorSwiata/los";
import { minPojemnoscLicencji } from "../licencjaKlubu";
import type { Klub, StanGry } from "../types";
import { zapiszZmiane, type StanEpoki } from "./stan";
import { wMiejscowosci } from "../audyt2026/miejsce";

export interface ZmianaStadionu { id: string; r: "stadionNowy" | "stadionRozbudowa" | "oswietlenie" | "murawa"; opis: string; stadion: string; z?: number; na?: number }

/** Typowa pojemność „sufitowa” wg szczebla (powyżej — rozbudowy już się nie opłacają). */
const SUFIT = [32000, 15000, 8000, 4000, 2500, 1500, 800, 500, 400];
const zaokr = (n: number, d = 50) => Math.round(n / d) * d;

function nazwaNowegoStadionu(los: Los, k: Klub, legenda?: string): string {
  const v = los.f();
  if (legenda && v < 0.4) return `Stadion ${k.poziom >= 7 ? "Gminny" : "Miejski"} im. ${legenda}`; // legenda w dopełniaczu
  if (k.poziom <= 3) return v < 0.6 ? `Stadion Miejski ${wMiejscowosci(k.miasto)}` : `Arena ${k.miasto}`;
  if (k.poziom <= 6) return v < 0.5 ? `Stadion Miejski ${wMiejscowosci(k.miasto)}` : v < 0.8 ? `Ośrodek Sportu i Rekreacji ${wMiejscowosci(k.miasto)}` : `Kompleks Sportowy ${k.miasto}`;
  return v < 0.6 ? `Gminny Stadion Sportowy ${wMiejscowosci(k.miasto)}` : `Boisko Sportowe ${wMiejscowosci(k.miasto)}`;
}

/** Raz na sezon. `legendy` — legendy klubów w dopełniaczu (id → „Jana Kowalskiego”) do nazw obiektów. */
export function stadionyEpoki(s: StanGry, e: StanEpoki, ziarno: number, legendy: Record<string, string>, poziomyPrzed: Record<string, number> = {}): ZmianaStadionu[] {
  const out: ZmianaStadionu[] = [];
  const pierwszy = e.stat.length === 0; // pierwsze przejście: uzupełnienie braków danych (bez kroniki)
  for (const l of s.ligi) for (const id of l.kluby) {
    const k = s.kluby[id];
    if (!k || id === s.mojKlub || k.wlasny || k.rezerwaDla || k.pozaLiga) continue;
    const los = new Los(ziarno, "stadion", id, s.sezon);
    const min = minPojemnoscLicencji(k.poziom);
    // 1) wymóg licencyjny pojemności (I–III liga, Ekstraklasa): rozbudowa trybun przed sezonem
    if (min > 0 && k.pojemnosc < min) {
      const z = k.pojemnosc; k.pojemnosc = zaokr(min * (1 + los.f() * 0.35));
      k.kasa = Math.max(0, k.kasa - Math.round((k.pojemnosc - z) * 900 * 0.4)); // ~900 zł/miejsce, 60% z dotacji samorządu
      out.push({ id, r: "stadionRozbudowa", opis: "licencja", stadion: k.stadion, z, na: k.pojemnosc });
      continue;
    }
    // 2) oświetlenie (wymóg licencyjny II ligi i wyżej; w III lidze coraz częściej)
    if (!k.oswietlenie && (k.poziom <= 3 || (k.poziom === 4 && los.szansa(0.12)))) {
      k.oswietlenie = true;
      const awans = (poziomyPrzed[id] ?? k.poziom) > k.poziom;
      if (pierwszy || (k.prawdziwy && !awans && k.poziom <= 3)) continue; // istniejące maszty (dane gry bez tej informacji)
      k.kasa = Math.max(0, k.kasa - 250_000);
      out.push({ id, r: "oswietlenie", opis: "maszty", stadion: k.stadion });
      continue;
    }
    // 3) murawa: podgrzewana w Ekstraklasie/I lidze; sztuczna z programów ministerialnych w niższych ligach
    if (k.poziom <= 2 && k.murawa !== "podgrzewana") { k.murawa = "podgrzewana"; if (pierwszy || !((poziomyPrzed[id] ?? 9) > k.poziom)) continue; out.push({ id, r: "murawa", opis: "podgrzewana", stadion: k.stadion }); continue; }
    if (k.poziom >= 6 && k.murawa === "naturalna" && los.szansa(0.012)) { k.murawa = "sztuczna"; out.push({ id, r: "murawa", opis: "sztuczna", stadion: k.stadion }); continue; }
    // 4) modernizacja / nowa trybuna (dobre lata, renoma, kasa)
    const sufit = SUFIT[Math.min(SUFIT.length - 1, k.poziom - 1)];
    const p = 0.008 + k.renoma * 0.02 + (k.kasa > 0 ? 0.004 : 0);
    if (k.pojemnosc < sufit && los.szansa(p)) {
      const z = k.pojemnosc;
      if (k.poziom <= 5 && los.szansa(0.18)) { // nowy obiekt
        const stary = k.stadion;
        k.pojemnosc = zaokr(Math.max(z * 1.4, Math.min(sufit, z * (1.6 + los.f()))));
        if (!k.prawdziwy || k.poziom >= 4) k.stadion = nazwaNowegoStadionu(los, k, legendy[id]);
        k.oswietlenie = k.oswietlenie || k.poziom <= 5;
        out.push({ id, r: "stadionNowy", opis: stary, stadion: k.stadion, z, na: k.pojemnosc });
      } else {
        k.pojemnosc = zaokr(Math.min(sufit, z * (1.1 + los.f() * 0.3)), k.pojemnosc >= 2000 ? 100 : 50);
        if (k.pojemnosc <= z) continue;
        out.push({ id, r: "stadionRozbudowa", opis: "trybuna", stadion: k.stadion, z, na: k.pojemnosc });
      }
      k.kasa = Math.max(0, k.kasa - Math.round((k.pojemnosc - z) * 600 * 0.35));
    }
  }
  for (const x of out) zapiszZmiane(e, { s: s.sezon, r: x.r, k: x.id, t: `${s.kluby[x.id]?.nazwa}: ${x.stadion}${x.na ? ` ${x.z} → ${x.na}` : ""} (${x.opis})` });
  return out;
}
