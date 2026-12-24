// Unikalne kołnierze w KAŻDYM świecie gry (#1155 uzupełnienie, łatka 1.4.2). Rejestr rozwiązań kolizji (generatorKolnierzy/
// rozwiazania.ts) zna tylko kluby ścieżek i UEFA; kluby wylosowane przy nowaGra (np. „Losowy region”), własny klub gracza
// i inne kluby spoza rejestru dostają numery rozwiązań tutaj — deterministycznie ze składu świata: kluby z rejestru zajmują
// swoje (stałe) kołnierze, potem kluby spoza rejestru w kolejności ID (pierwsze zespoły, potem rezerwy); gdy komplet trafia
// na kołnierz już zajęty, jego grupa (pole / wyj / trzeci / bramkarz) dostaje kolejny numer (jak scripts/kolnierze/buduj.ts).
// Wynik: `Klub.kolnierzSol` (zapis) + aktywny świat (generatorKolnierzy/swiat.ts) dla wywołań kity({ nazwa }).
// Kołnierze klubów kanonicznych NIE zmieniają się. Wołane: nowaGra (engine/swiat.ts), przygotuj (ui/zapis.ts); nowe kluby
// w trakcie gry — ponowne rozstrzygnięcie przy pierwszym kity() klubu spoza rejestru.
import type { Klub } from "../engine/types";
import { kity, type Kit } from "./strojeDane";
import { druzynaKlubu, wRejestrze } from "../engine/generatorKolnierzy/rejestr";
import { grupaKompletu, type KompletWe, type SolKolnierza } from "../engine/generatorKolnierzy/generator";
import { ustawAktywnySwiat, ustawRozstrzyganie, zRozstrzyganiem } from "../engine/generatorKolnierzy/swiat";
import { jestKodemKolnierza } from "../engine/generatorKolnierzy/kod";

type KlubK = Pick<Klub, "nazwa"> & Partial<Pick<Klub, "id" | "rezerwaDla" | "kolnierzSol">>;
const we = (x: Kit): KompletWe => ({ rola: x.rola === "br" || !x.rola ? "br" : x.rola, baza: x.baza, dodatek: x.dodatek, wskazowka: x.kolnierzDane ?? (jestKodemKolnierza(x.kolnierz) ? undefined : x.kolnierz) });
const nrId = (id?: string) => { const m = /\d+/.exec(id ?? ""); return m ? Number(m[0]) : Number.MAX_SAFE_INTEGER; };

/** Komplety klubu (pole + bramkarz) z grupą kołnierza każdego kompletu. */
function kompletyZGrupa(k: KlubK, sol?: SolKolnierza): { kod: string; grupa: string }[] {
  const kk = kity({ nazwa: k.nazwa, ...(sol ? { kolnierzSol: sol as Record<string, number> } : {}) }), all = [...kk.pole, ...kk.bramkarz];
  const d = druzynaKlubu(k.nazwa), dom = all.find((x) => x.rola === "dom");
  return all.map((x) => ({ kod: x.kolnierz ?? "", grupa: grupaKompletu(d, we(x), dom ? we(dom) : undefined) }));
}

/** Rozstrzyga kolizje kołnierzy klubów spoza rejestru w świecie gry; zwraca liczbę klubów z nadanym numerem ≠ 0. */
export function rozstrzygnijKolnierzeSwiata(kluby: Record<string, KlubK | undefined>): number {
  const g = rozstrzygnijKolnierzeSwiataEtapami(kluby);
  for (;;) { const r = g.next(); if (r.done) return r.value; }
}

/** To samo etapami (paczka P17 — budowa świata kawałkami): oddaje sterowanie co kilka klubów; każdy kawałek liczony
 *  „w trakcie rozstrzygania” (zRozstrzyganiem), a między kawałkami reszta gry widzi poprzedni aktywny świat. Wynik identyczny. */
export function* rozstrzygnijKolnierzeSwiataEtapami(kluby: Record<string, KlubK | undefined>, co = 3): Generator<void, number, undefined> {
  const lista = Object.values(kluby).filter((k): k is KlubK => !!k?.nazwa);
  const zajete = new Map<string, string>(); // kod → nazwa klubu
  const rej = lista.filter((k) => wRejestrze(k.nazwa));
  for (let i = 0; i < rej.length; i += co) {
    zRozstrzyganiem(() => { for (const k of rej.slice(i, i + co)) for (const x of kompletyZGrupa(k)) if (!zajete.has(x.kod)) zajete.set(x.kod, k.nazwa); });
    yield;
  }
  const poza = lista.filter((k) => !wRejestrze(k.nazwa))
    .sort((a, b) => Number(!!a.rezerwaDla) - Number(!!b.rezerwaDla) || nrId(a.id) - nrId(b.id) || a.nazwa.localeCompare(b.nazwa, "pl"));
  const wynik = new Map<string, SolKolnierza>();
  let zmian = 0;
  // 2.1.23 (sesja 2): kołnierz klubu jest STAŁY — klub, który ma już rozwiązanie (kolnierzSol z zapisu albo z przełomu sezonu),
  // zachowuje je i zajmuje swoje kołnierze jako pierwszy; od nowa liczone są tylko kluby bez rozwiązania (nowe w świecie).
  // Dawniej całość liczyła się od nowa ze składu świata, więc po przełomie (goście PP, wycofania) ten sam klub mógł dostać inny
  // kołnierz niż w zapisie (sekcja 261: po 10 sezonach). Świat bez rozwiązań (nowa gra, stary zapis) — wynik bez zmian.
  const maSol = (k: KlubK) => !!k.kolnierzSol && typeof k.kolnierzSol === "object";
  const stale = poza.filter(maSol);
  for (let i = 0; i < stale.length; i += co) {
    zRozstrzyganiem(() => { for (const k of stale.slice(i, i + co)) { if (wynik.has(k.nazwa)) continue; const sol = k.kolnierzSol as SolKolnierza; for (const x of kompletyZGrupa(k, sol)) if (!zajete.has(x.kod)) zajete.set(x.kod, k.nazwa); wynik.set(k.nazwa, sol); } });
    yield;
  }
  const jeden = (k: KlubK) => {
    if (wynik.has(k.nazwa)) return; // ta sama nazwa drugi raz (nie powinno się zdarzyć) — jeden zestaw kompletów
    const sol: Record<string, number> = {};
    // rezerwy klubu spoza rejestru: wariant kroju pierwszej drużyny z JEJ numerami
    const rodzic = /^(.*)\s+(II|III|IV)$/.exec(k.nazwa)?.[1];
    const sr = rodzic ? wynik.get(rodzic) : undefined;
    if (sr) for (const [g, v] of Object.entries(sr)) if (!g.startsWith("^") && v !== undefined) sol[`^${g}`] = v;
    let kody = kompletyZGrupa(k, sol);
    for (let iter = 0; iter < 200; iter++) {
      const grupy = new Set(kody.filter((x) => { const w = zajete.get(x.kod); return w !== undefined && w !== k.nazwa; }).map((x) => x.grupa));
      if (!grupy.size) break;
      for (const g of grupy) sol[g] = (sol[g] ?? 0) + 1;
      kody = kompletyZGrupa(k, sol);
    }
    for (const x of kody) if (!zajete.has(x.kod)) zajete.set(x.kod, k.nazwa);
    if (Object.keys(sol).some((g) => !g.startsWith("^"))) zmian++;
    wynik.set(k.nazwa, sol);
    k.kolnierzSol = sol;
  };
  const nowe = poza.filter((k) => !maSol(k));
  for (let i = 0; i < nowe.length; i += co) {
    zRozstrzyganiem(() => { for (const k of nowe.slice(i, i + co)) jeden(k); });
    yield;
  }
  ustawAktywnySwiat(kluby, wynik);
  return zmian;
}
ustawRozstrzyganie((kluby) => { rozstrzygnijKolnierzeSwiata(kluby as Record<string, KlubK | undefined>); });
