// Sesja 7 — strażnik imion: KAŻDA osoba świata ma własne imię i nazwisko (zasada gracza: każda osoba unikalna, jak twarz z DNA).
// Ta sama para imię + nazwisko u dwóch różnych osób (różne DNA) to imiennik — generatory losują z pul (zawodnicy, juniorzy,
// regeny, sztaby, sędziowie, ludzie świata), więc przy tysiącach osób zderzenia są pewne. Strażnik chodzi po tych samych
// strukturach co strażnik DNA (dna.kazdaOsoba), zostawia osobę „starszą” i nadaje nowe imię (od połowy prób także nazwisko)
// osobie późniejszej — tego samego dnia, w którym powstała, zanim trafi do tekstów. Kopie tej samej osoby w kilku
// strukturach (to samo DNA) zmieniają się razem.
//
// Kto zostaje: (1) prawdziwe osoby z danych gry (nigdy nie zmieniane), (2) postać gracza (kariera zawodnika) i trener gracza,
// (3) ludzie świata (rejestr niezależny od trybu gry — parytet trybów; strażnik ich nie zmienia), (4) reszta w kolejności stanu (starsi wcześniej:
// kolejność wstawiania przetrwa zapis JSON). Nowe imię: Polak — z pul generatora świata wg roku urodzenia i płci
// (generatorSwiata/osoby), obcokrajowiec — imiona i nazwiska rodaków z tego samego kraju w świecie gry. Deterministycznie z DNA.
import { haszDna, kazdaOsoba, pewnyBrakImiennikow, plecZImienia } from "./dna";
import { Los } from "./generatorSwiata/los";
import { nazwiskoZenskie, noweImie } from "./generatorSwiata/osoby";
import { NAZW_SZER } from "./generatorRozmow/osobowosc";
import { imiennikRealnej } from "./osobyGenerowane/bariera";
import type { StanGry } from "./types";

type Os = { dna?: number; imie?: string; nazwisko?: string; plec?: string; kraj?: string; wiek?: number; rokUr?: number; real?: boolean; realny?: boolean };
const klucz = (i: string, n: string) => `${i.trim()}\u0001${n.trim()}`;

/** Nadaje nowe imię (i w razie potrzeby nazwisko) każdemu imiennikowi. Zwraca liczbę zmienionych osób. */
export function zapewnijImiona(s: StanGry, o: { poDna?: boolean } = {}): number {
  if (!s || typeof s !== "object") return 0;
  // wołane zaraz po strażniku DNA (dzien.ts): on w tym samym przejściu sprawdził skróty imion — zwykły dzień bez drugiego przejścia
  if (o.poDna && pewnyBrakImiennikow(s)) return 0;
  // szybka ścieżka (zwykły dzień): jedno przejście, imię+nazwisko → pierwsze DNA; pełny przebieg tylko przy imienniku
  {
    const pierwsze = new Map<string, number>(); let jest = false;
    const tr0 = typeof s.trener === "string" ? s.trener.trim() : "";
    kazdaOsoba(s, (x) => {
      if (jest) return; const o = x as Os;
      if (typeof o.imie !== "string" || typeof o.nazwisko !== "string" || typeof o.dna !== "number") return;
      const k = o.imie + "\u0001" + o.nazwisko, d = pierwsze.get(k);
      if (d === undefined) pierwsze.set(k, o.dna); else if (d !== o.dna) jest = true;
    });
    if (!jest && !(tr0 && pierwsze.size && tr0.includes(" ") && pierwsze.has(tr0.replace(/\s+(\S+)$/, "\u0001$1")) && pierwsze.get(tr0.replace(/\s+(\S+)$/, "\u0001$1")) !== (s as { trenerDna?: number }).trenerDna)) return 0;
  }
  const grupy = new Map<string, Map<number, Os[]>>(); // imię+nazwisko → DNA → obiekty (kopie jednej osoby)
  const ludzie = new Set<number>();
  for (const o of Object.values((s as { ludzieSwiata?: { osoby?: Record<string, Os> } }).ludzieSwiata?.osoby ?? {})) if (typeof o?.dna === "number") ludzie.add(o.dna);
  const kz = (s as { karieraZawodnika?: { zawodnikId?: string } }).karieraZawodnika?.zawodnikId;
  const gracz = new Set<number>(); const zg = kz ? s.zawodnicy?.[kz] : undefined; if (typeof zg?.dna === "number") gracz.add(zg.dna);
  if (typeof (s as { trenerDna?: number }).trenerDna === "number") gracz.add((s as { trenerDna: number }).trenerDna);
  const kraje = new Map<string, { im: Set<string>; na: Set<string> }>();
  let konflikt = false;
  kazdaOsoba(s, (x) => {
    const o = x as Os;
    if (typeof o.imie !== "string" || typeof o.nazwisko !== "string" || typeof o.dna !== "number" || !o.imie.trim() || !o.nazwisko.trim()) return;
    const k = klucz(o.imie, o.nazwisko);
    let g = grupy.get(k); if (!g) grupy.set(k, (g = new Map()));
    const l = g.get(o.dna); if (l) l.push(o); else { g.set(o.dna, [o]); if (g.size > 1) konflikt = true; }
    if (o.kraj && o.kraj !== "Polska") { let p = kraje.get(o.kraj); if (!p) kraje.set(o.kraj, (p = { im: new Set(), na: new Set() })); p.im.add(o.imie); p.na.add(o.nazwisko); }
  });
  const tr = typeof s.trener === "string" ? s.trener.trim().split(/\s+/) : [];
  const trKlucz = tr.length >= 2 ? klucz(tr.slice(0, -1).join(" "), tr[tr.length - 1]) : "";
  if (!konflikt && !(trKlucz && (grupy.get(trKlucz)?.size ?? 0) > 0 && ![...grupy.get(trKlucz)!.keys()].some((d) => gracz.has(d)))) return 0;
  const zajete = new Set(grupy.keys()); if (trKlucz) zajete.add(trKlucz);
  let n = 0;
  for (const [k, g] of grupy) {
    const osoby = [...g.entries()];
    const ranga = ([d, l]: [number, Os[]]) => (l.some((o) => o.real || o.realny) ? 0 : gracz.has(d) ? 1 : ludzie.has(d) ? 2 : 3);
    // stabilne sortowanie: przy równej randze zostaje kolejność stanu (starsi pierwsi)
    const kolej = osoby.map((e, i) => ({ e, i, r: ranga(e) })).sort((a, b) => a.r - b.r || a.i - b.i);
    const zostaje = k === trKlucz && !kolej.some((x) => x.r <= 1) ? 0 : 1; // trener gracza „zajmuje” swoje imię
    for (const { e: [dna, l], r } of kolej.slice(zostaje)) {
      // prawdziwa osoba — nigdy nie zmieniana (dwie prawdziwe o tym samym imieniu i nazwisku: tak jest w rzeczywistości);
      // człowiek świata — też nie: imienników w rejestrze rozstrzyga sam rejestr (ludzieSwiata.nowaOsoba), niezależnie od trybu
      if (r === 0 || r === 2) continue;
      const nowe = noweImieNazwisko(s, l[0], dna, zajete, kraje);
      if (!nowe) continue;
      for (const o of l) { o.imie = nowe.imie; o.nazwisko = nowe.nazwisko; }
      zajete.add(klucz(nowe.imie, nowe.nazwisko)); n++;
    }
  }
  return n;
}

function noweImieNazwisko(s: StanGry, o: Os, dna: number, zajete: Set<string>, kraje: Map<string, { im: Set<string>; na: Set<string> }>): { imie: string; nazwisko: string } | null {
  const plec: "M" | "K" = o.plec === "K" || o.plec === "M" ? o.plec : plecZImienia(o.imie ?? "");
  const rokUr = typeof o.rokUr === "number" ? o.rokUr : (s.sezon ?? 2025) - (typeof o.wiek === "number" ? o.wiek : 30);
  const obcy = o.kraj && o.kraj !== "Polska" ? kraje.get(o.kraj) : undefined;
  const IM = obcy ? [...obcy.im].sort() : null, NA = obcy ? [...obcy.na].sort() : null;
  let imie = o.imie ?? "", nazw = o.nazwisko ?? "";
  for (let p = 0; p < 80; p++) {
    const los = new Los(`imiona:${haszDna(`${dna}|${p}`)}`);
    if (IM && NA) { imie = los.z(IM); if (p >= 6 || IM.length < 3) nazw = los.z(NA); }
    else {
      imie = noweImie(los, plec, rokUr);
      // od 4. próby także nazwisko — z szerokiej puli (ogólnopolskie + regionalne): sama pula generatora zawodników (~70)
      // przy tysiącach młodych osób jest nasycona
      if (p >= 4) { const b = los.z(NAZW_SZER); nazw = plec === "K" ? nazwiskoZenskie(b) : b; }
    }
    if (!zajete.has(klucz(imie, nazw)) && !imiennikRealnej(imie, nazw)) return { imie, nazwisko: nazw };
  }
  return null;
}
