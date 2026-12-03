// Jedna kariera gracza-bota na PRAWDZIWYM silniku: nowaGra(ścieżka) → rozpocznijKariere → dalejDzien … nowySezon,
// z decyzjami bota w stylu `styl`. Zwraca zwięzły zapis sezon po sezonie (do agregacji w raporcie).
import { nowaGra, tabelaLigi, silaKlubu } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijKariere, nowySezon, wolneKlubyDlaZwolnionego, przejmijKlub, ileKolejek } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { ustawAutoBadania } from "../../src/engine/extranet";
import type { StanGry } from "../../src/engine/types";
import { type Styl, type Dziennik, nowyDziennik, transfery, przedSezonem, codziennie, tygodniowo, handel } from "./bot";

/** Szczebel startowy po nazwie (różne ścieżki mają różną liczbę lig: z V ligą, bez klasy B …). */
export type Szczebel = "E" | "1L" | "2L" | "3L" | "4L" | "O" | "A" | "B";
export const NAZWA_SZCZEBLA: Record<Szczebel, string> = { E: "Ekstraklasa", "1L": "I liga", "2L": "II liga", "3L": "III liga", "4L": "IV liga", O: "okręgówka", A: "klasa A", B: "klasa B" };
export function poziomSzczebla(nazwyLig: string[], sz: Szczebel): number | null {
  const stale: Partial<Record<Szczebel, number>> = { E: 1, "1L": 2, "2L": 3, "3L": 4, "4L": 5 };
  if (stale[sz]) return stale[sz]!;
  const re = sz === "O" ? /okręgow/i : sz === "A" ? /klasa a\b|a[- ]klasa/i : /klasa b\b|b[- ]klasa/i;
  const i = nazwyLig.findIndex((n) => re.test(n));
  return i >= 0 ? i + 1 : null;
}

export type Trudnosc = "latwy" | "sredni" | "trudny";
export interface ScenariuszKariery { nr: number; ziarno: number; sciezkaId: string; woj: string; szczebel: Szczebel; trudnosc: Trudnosc; styl: Styl; sezony: number }

export interface ZapisSezonu {
  sezon: number; poziom: number; liga: string; n: number; miejsce: number; wynik: string;
  /** Siła składu (śr. XI) — ranking w lidze w połowie sezonu (0 = najsilniejszy, 1 = najsłabszy) i różnica do średniej ligi. */
  rankSily: number; silaVsLiga: number;
  /** Pary (ranking siły w połowie sezonu, znormalizowane miejsce) klubów AI tej ligi — punkt odniesienia dla bota. */
  ai: [number, number][];
  kasaStart: number; kasaKoniec: number; zarzad: number; kara: number; morale: number;
  zwolniony: boolean; zmianaKlubu: boolean; d: Dziennik;
}
export interface WynikKariery { sc: ScenariuszKariery; klubStart: string; poziomStart: number; sezony: ZapisSezonu[]; zwolnienia: number; wygasniecia?: number; zmianyKlubu: number; kasaMax: number; kasaMin: number; czasMs: number; blad?: string }

const srednia = (t: number[]) => t.reduce((a, b) => a + b, 0) / Math.max(1, t.length);

/** Klub startowy wg trudności: łatwy = jeden z 3 najsilniejszych składów ligi, trudny = z 3 najsłabszych. */
function wybierzKlub(s: StanGry, poziom: number, tr: Trudnosc, los: number): string {
  const l = s.ligi[poziom - 1];
  const kl = l.kluby.filter((id) => s.kluby[id] && !s.kluby[id].rezerwaDla && !s.kluby[id].pozaLiga && !s.kluby[id].pozaPiramida)
    .sort((a, b) => silaKlubu(s, b) - silaKlubu(s, a) || s.kluby[b].renoma - s.kluby[a].renoma);
  const n = kl.length; const k = Math.min(3, n);
  const idx = tr === "latwy" ? Math.floor(los * k) : tr === "trudny" ? n - 1 - Math.floor(los * k) : Math.floor(n / 2 - 1 + los * 3);
  return kl[Math.max(0, Math.min(n - 1, idx))];
}

function nowaPraca(s: StanGry): boolean {
  // zwolniony / bez umowy: bierze klub z listy wolnych (gra podsuwa najpierw dolną połowę tabel) — preferuje ten sam szczebel
  const poz = s.kluby[s.mojKlub]?.poziom ?? 9;
  const lista = wolneKlubyDlaZwolnionego(s);
  if (!lista.length) return false;
  const wyb = [...lista].sort((a, b) => Math.abs(s.kluby[a].poziom - poz) - Math.abs(s.kluby[b].poziom - poz) || s.kluby[a].poziom - s.kluby[b].poziom)[0];
  przejmijKlub(s, wyb);
  return !s.zwolniony;
}

export function symulujKariere(sc: ScenariuszKariery): WynikKariery {
  const t0 = performance.now(); // Date.now jest podmieniony przez ustawZiarno (determinizm)
  const sciezka = SCIEZKI.find((x) => x.id === sc.sciezkaId)!;
  const s = nowaGra("Bot", sciezka);
  const poziom = poziomSzczebla(s.ligi.map((l) => l.nazwa), sc.szczebel) ?? s.ligi.length;
  const klub = wybierzKlub(s, poziom, sc.trudnosc, (sc.ziarno % 1000) / 1000);
  rozpocznijKariere(s, klub);
  const w: WynikKariery = { sc, klubStart: s.kluby[klub].nazwa, poziomStart: poziom, sezony: [], zwolnienia: 0, zmianyKlubu: 0, kasaMax: s.kluby[klub].kasa, kasaMin: s.kluby[klub].kasa, czasMs: 0 };
  const ceny = new Map<string, number>();
  try {
    for (let nr = 0; nr < sc.sezony; nr++) {
      const d = nowyDziennik();
      let przygotowany = false, zima = false, zwolnionyWSezonie = false, zmiana = false;
      const kasaStart = s.kluby[s.mojKlub].kasa;
      let rankSily = 0.5, silaVsLiga = 0; let migawka: Map<string, number> | null = null;
      let dni = 0;
      while (!s.koniecSezonu && dni++ < 900) {
        if (s.zwolniony) {
          w.zwolnienia++; zwolnionyWSezonie = true;
          const stary = s.mojKlub; if (!nowaPraca(s)) break; if (s.mojKlub !== stary) { w.zmianyKlubu++; zmiana = true; }
        }
        const klub0 = s.mojKlub;
        if (!przygotowany && (s.okres || s.kolejka === 0)) { przygotowany = true; przedSezonem(s, sc.styl, d); transfery(s, sc.styl, d, ceny); }
        if (s.okres && s.kolejka > 0 && !zima) { zima = true; transfery(s, sc.styl, d, ceny); }
        if ((s.licznikDni ?? 0) % 7 === 0) { tygodniowo(s, sc.styl, d); handel(s, sc.styl); }
        codziennie(s, sc.styl, d, ceny);
        if (s.mojKlub !== klub0) { w.zmianyKlubu++; zmiana = true; przygotowany = false; }
        ustawAutoBadania(s, true);
        dalejDzien(s);
        // migawka sił w połowie sezonu (po letnich transferach wszystkich klubów)
        if (!migawka && s.kolejka >= Math.ceil(ileKolejek(s) / 2) - 1) {
          const l = s.ligi[s.kluby[s.mojKlub].poziom - 1];
          const sil = l.kluby.filter((id) => s.kluby[id]).map((id) => [id, silaKlubu(s, id)] as const).sort((a, b) => b[1] - a[1]);
          migawka = new Map(sil.map(([id], i) => [id, i / Math.max(1, sil.length - 1)]));
          rankSily = migawka.get(s.mojKlub) ?? 0.5;
          silaVsLiga = silaKlubu(s, s.mojKlub) - srednia(sil.map((x) => x[1]));
        }
        const kasa = s.kluby[s.mojKlub].kasa; w.kasaMax = Math.max(w.kasaMax, kasa); w.kasaMin = Math.min(w.kasaMin, kasa);
      }
      if (!s.koniecSezonu) { w.blad = `sezon ${s.sezon} nie dobiegł końca (${dni} dni, zwolniony: ${s.zwolniony})`; break; }
      const moj = s.kluby[s.mojKlub]; const l = s.ligi[moj.poziom - 1];
      const tab = tabelaLigi(s, l); const n = tab.length;
      const miejsca = new Map(tab.map((r, i) => [r.klubId, i / Math.max(1, n - 1)]));
      const ai: [number, number][] = migawka ? [...migawka.entries()].filter(([id]) => id !== s.mojKlub && miejsca.has(id)).map(([id, r]) => [Math.round(r * 100) / 100, Math.round(miejsca.get(id)! * 100) / 100]) : [];
      const zapis: Omit<ZapisSezonu, "miejsce" | "wynik"> = {
        sezon: s.sezon, poziom: moj.poziom, liga: l.nazwa, n, rankSily, silaVsLiga: Math.round(silaVsLiga * 10) / 10, ai,
        kasaStart, kasaKoniec: moj.kasa, zarzad: Math.round(s.zarzad), kara: moj.karaPunktowa ?? 0,
        morale: Math.round(srednia(moj.zawodnicy.map((id) => s.zawodnicy[id]?.morale ?? 0))),
        zwolniony: zwolnionyWSezonie, zmianaKlubu: zmiana, d,
      };
      const zwolnieniPrzed = s.zwolniony;
      nowySezon(s);
      const h = s.historia[s.historia.length - 1];
      w.sezony.push({ ...zapis, miejsce: h?.miejsce ?? 0, wynik: h?.wynik ?? "?" });
      if (s.zwolniony && !zwolnieniPrzed) {
        if (s.powodWolny === "wygasl") w.wygasniecia = (w.wygasniecia ?? 0) + 1; else w.zwolnienia++; w.sezony[w.sezony.length - 1].zwolniony = true;
        const stary = s.mojKlub; if (!nowaPraca(s)) { w.blad = "brak pracy po zwolnieniu"; break; }
        if (s.mojKlub !== stary) w.zmianyKlubu++;
      }
    }
  } catch (e) { w.blad = String((e as Error)?.stack ?? e).split("\n").slice(0, 4).join(" | "); }
  w.czasMs = Math.round(performance.now() - t0);
  return w;
}
