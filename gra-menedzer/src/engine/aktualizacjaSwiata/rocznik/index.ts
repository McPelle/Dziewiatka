// Roczna aktualizacja świata (sesja 7, P119 + #78): dane PRAWDZIWEGO świata (transfery w trakcie sezonu, nazwy lig i klubów,
// przepisy nowego sezonu) w paczkach z KAŻDĄ zmianą przypisaną do oficjalnego źródła — bez źródła zmiany nie ma (luka w raporcie).
// Ta sama funkcja działa dla nowej gry i przy wczytaniu zapisu (ui/zapis.ts: krok „aktualizacja świata”) — stare zapisy dostają
// zaległe paczki raz, idempotentnie; zapis z paczką wczytuje się bez zmian (round-trip — tester parytetu 215).
// Zasady (KROK 0 — README.md obok): źródła tylko oficjalne lub dozwolone (komunikaty klubów i związków, uchwały PZPN, regulaminy
// UEFA, IFAB); NIC NIE ZMYŚLAMY. Klubu gracza paczka nie zmienia (jego kadrę prowadzi gracz) — taka zmiana trafia do raportu.
import type { StanGry } from "../../types";
import { dataGry } from "../../extranet";
import { uwolnijTrenera } from "../../../data/trenerzy";
import { PACZKI_SWIATA } from "./paczki";
import type { PaczkaSwiata, RaportAktualizacji, StanAktualizacji, ZmianaSwiata } from "./typy";

export * from "./typy";
export { PACZKI_SWIATA } from "./paczki";

/** Numer najnowszej paczki w grze. */
export const NUMER_PACZKI = (): number => PACZKI_SWIATA.reduce((a, p) => Math.max(a, p.numer), 0);

/** Ta sama osoba: imię i nazwisko bez nadmiarowych spacji (zawodnik z jednym członem, np. „Josema”, ma puste nazwisko). */
const tenSam = (a: string, b: string) => a.replace(/\s+/g, " ").trim() === b.replace(/\s+/g, " ").trim();
const znajdzKlub = (s: StanGry, nazwa: string) => Object.values(s.kluby ?? {}).find((k) => k.nazwa === nazwa);

const dzien = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
/** Czy zmiana musi jeszcze poczekać: sezon gry przed `odSezonu` albo dzień gry przed prawdziwą datą transferu
 *  (potwierdzenie w oknie PZPN — zawodnik nie zmienia klubu w grze wcześniej niż naprawdę). */
function czeka(s: StanGry, z: ZmianaSwiata, dzis: string): string | null {
  if (z.odSezonu != null && (s.sezon ?? 0) < z.odSezonu) return `od sezonu ${z.odSezonu}/${String((z.odSezonu + 1) % 100).padStart(2, "0")}`;
  if ((z.typ === "transfer" || z.typ === "odejscie" || z.typ === "trener") && dzis && z.data > dzis) return `od ${z.data}`;
  return null;
}
/** Dzień gry (RRRR-MM-DD); świat bez kalendarza — pusty (czeka tylko na sezon). */
function dzisGry(s: StanGry, d?: Date): string { try { return dzien(d ?? dataGry(s)); } catch { return ""; } }

/** Jedna zmiana na stanie (true — zastosowana, string — powód pominięcia). */
function zastosuj(s: StanGry, z: ZmianaSwiata): true | string {
  switch (z.typ) {
    case "nazwaLigi": {
      const l = (s.ligi ?? []).filter((x) => x.nazwa === z.stara); if (!l.length) return "liga nie występuje w tym świecie";
      for (const x of l) x.nazwa = z.nowa; return true;
    }
    case "nazwaKlubu": {
      const k = znajdzKlub(s, z.stara); if (!k) return "klub nie występuje w tym świecie";
      if (k.id === s.mojKlub) return "klub gracza — nazwę zmienia gracz (edytor klubu)";
      k.nazwa = z.nowa; return true;
    }
    case "transfer": {
      const z0 = znajdzKlub(s, z.z), d = znajdzKlub(s, z.do); if (!z0 || !d) return "klub nie występuje w tym świecie";
      if (z0.id === s.mojKlub || d.id === s.mojKlub) return "dotyczy klubu gracza — decyduje gracz";
      const id = z0.zawodnicy.find((x) => { const p = s.zawodnicy[x]; return p && tenSam(`${p.imie} ${p.nazwisko}`, z.zawodnik); });
      if (!id) return "zawodnika nie ma już w klubie (świat gry poszedł inną drogą)";
      z0.zawodnicy = z0.zawodnicy.filter((x) => x !== id); if (!d.zawodnicy.includes(id)) d.zawodnicy.push(id);
      const p = s.zawodnicy[id]; p.klubId = d.id;
      // numer w nowym klubie: zostaje, gdy wolny; zajęty (albo zastrzeżony po legendzie) — najniższy wolny (bramkarz od 12)
      // — prawdziwy numer po transferze poda dopiero oficjalny komunikat klubu (wtedy osobna zmiana w paczce)
      const zajete = new Set<number>([...(d.numeryZastrzezone ?? []), ...d.zawodnicy.filter((x) => x !== id).map((x) => s.zawodnicy[x]?.numer).filter((n): n is number => typeof n === "number" && n > 0)]);
      if (!(p.numer > 0) || zajete.has(p.numer)) { let n = p.poz === "BR" ? 12 : 2; while (zajete.has(n)) n++; p.numer = n; }
      // sesja 7: wypożyczenie — klub macierzysty i powrót po sezonie (jak wypożyczenia silnika); powrót / transfer — bez wypożyczenia
      if (z.rodzaj === "wypozyczenie") { p.macierzysty = z0.id; p.wypozyczenieDo = s.sezon; } else { p.macierzysty = undefined; p.wypozyczenieDo = undefined; }
      return true;
    }
    case "odejscie": {
      const z0 = znajdzKlub(s, z.z); if (!z0) return "klub nie występuje w tym świecie";
      if (z0.id === s.mojKlub) return "dotyczy klubu gracza — decyduje gracz";
      const id = z0.zawodnicy.find((x) => { const p = s.zawodnicy[x]; return p && tenSam(`${p.imie} ${p.nazwisko}`, z.zawodnik); });
      if (!id) return "zawodnika nie ma już w klubie (świat gry poszedł inną drogą)";
      z0.zawodnicy = z0.zawodnicy.filter((x) => x !== id);
      const p = s.zawodnicy[id]; p.klubId = null; p.macierzysty = undefined; p.wypozyczenieDo = undefined;
      if (!(s.wolni ?? []).includes(id)) (s.wolni ??= []).push(id);
      return true;
    }
    case "trener": {
      const k = znajdzKlub(s, z.klub); if (!k) return "klub nie występuje w tym świecie";
      if (k.id === s.mojKlub) return "klub gracza — trenerem jest gracz";
      if (k.trenerImie === z.imie && k.trenerNazwisko === z.nazwisko) return "ten trener już prowadzi klub";
      // poprzedni trener na rynek wolnych trenerów (karuzela: historia, licencja, DNA — może objąć inny klub)
      uwolnijTrenera(s, k);
      // nowy — prawdziwa osoba z komunikatu klubu; jeśli czekał na rynku, zdejmujemy go z listy wolnych (bierze swoją historię i DNA)
      const zRynku = (s.trenerzyWolni ?? []).findIndex((t) => t.imie === z.imie && t.nazwisko === z.nazwisko);
      const wolny = zRynku >= 0 ? s.trenerzyWolni!.splice(zRynku, 1)[0] : undefined;
      k.trenerHistoria = wolny?.historia ?? [];
      k.trenerImie = z.imie; k.trenerNazwisko = z.nazwisko; k.trenerReal = true; k.trenerOd = s.sezon;
      if (z.kraj) k.trenerKraj = z.kraj; else delete k.trenerKraj;
      delete k.trenerDna; delete (k as { trenerId?: string }).trenerId;
      if (wolny?.dna != null) k.trenerDna = wolny.dna;
      if (wolny?.wiek != null) k.trenerWiek = wolny.wiek; else delete k.trenerWiek;
      return true;
    }
    case "przepis": return true; // przepis działa przez moduł przepisów (klucz) — paczka tylko go ogłasza
  }
}

/** Stosuje zaległe paczki (numer > s.aktualizacjaSwiata.paczka) i odłożone zmiany, których sezon albo dzień już nadszedł.
 *  Idempotentne. `dzis` — dzień gry (domyślnie z kalendarza gry). Zwraca raport ostatniego przebiegu. */
export function zastosujPaczkiSwiata(s: StanGry, paczki: readonly PaczkaSwiata[] = PACZKI_SWIATA, dzis?: Date): RaportAktualizacji {
  const st: StanAktualizacji = s.aktualizacjaSwiata ?? { paczka: 0, raporty: [] };
  const zalegle = [...paczki].filter((p) => p.numer > st.paczka).sort((a, b) => a.numer - b.numer);
  const raport: RaportAktualizacji = { paczki: [], zastosowane: [], pominiete: [], luki: [], odlozone: [] };
  const d = dzisGry(s, dzis), czekaja: { paczka: number; zmiana: ZmianaSwiata }[] = [];
  const jedna = (numer: number, z: ZmianaSwiata) => {
    const c = czeka(s, z, d); if (c) { czekaja.push({ paczka: numer, zmiana: z }); raport.odlozone.push(`${opisZmiany(z)} (${c})`); return; }
    const w = zastosuj(s, z);
    if (w === true) raport.zastosowane.push(opisZmiany(z)); else raport.pominiete.push({ zmiana: opisZmiany(z), powod: w });
  };
  const bylo = st.oczekujace ?? [];
  for (const o of bylo) jedna(o.paczka, o.zmiana); // najpierw odłożone ze starszych paczek (kolejność prawdziwych zdarzeń)
  for (const p of zalegle) {
    raport.paczki.push(p.numer);
    for (const z of p.zmiany) {
      if (!p.zrodla.some((x) => x.id === z.zrodlo)) { raport.pominiete.push({ zmiana: opisZmiany(z), powod: "zmiana spoza tej paczki" }); continue; }
      jedna(p.numer, z);
    }
    raport.luki.push(...p.luki);
    st.paczka = p.numer;
  }
  if (czekaja.length) st.oczekujace = czekaja; else delete st.oczekujace;
  if (zalegle.length || raport.zastosowane.length) st.raporty = [...st.raporty, { paczki: raport.paczki, zastosowane: raport.zastosowane.length, pominiete: raport.pominiete.length, sezon: s.sezon }].slice(-10);
  s.aktualizacjaSwiata = st;
  return raport;
}

export function opisZmiany(z: ZmianaSwiata): string {
  switch (z.typ) {
    case "transfer": return `${z.zawodnik}: ${z.z} → ${z.do}${z.rodzaj === "wypozyczenie" ? " (wypożyczenie)" : z.rodzaj === "powrot" ? " (powrót z wypożyczenia)" : ""}`;
    case "odejscie": return `${z.zawodnik}: ${z.z} → ${z.dokad}`;
    case "trener": return `trener: ${z.klub} — ${z.imie} ${z.nazwisko}`;
    case "nazwaLigi": return `liga: ${z.stara} → ${z.nowa}`;
    case "nazwaKlubu": return `klub: ${z.stara} → ${z.nowa}`;
    case "przepis": return `przepis: ${z.opis}`;
  }
}

/** Wiadomość dla gracza (zwykłym językiem) — tylko gdy coś się zmieniło w jego świecie. */
export function wiadomoscAktualizacji(r: RaportAktualizacji): string | null {
  if (!r.zastosowane.length) return null;
  const n = r.zastosowane.length;
  return `🌍 Aktualizacja świata: ${n} ${n === 1 ? "zmiana" : n < 5 ? "zmiany" : "zmian"} z prawdziwego futbolu (${r.zastosowane.slice(0, 3).join("; ")}${n > 3 ? "…" : ""}).`;
}

/** Hak tygodnia i przełomu sezonu (sezon.ts): odłożone zmiany, których sezon albo dzień nadszedł; wiadomość dla gracza.
 *  Tani, gdy nic nie czeka (bez przebiegu po paczkach). */
export function zmianySwiataNaDzis(s: StanGry): RaportAktualizacji | null {
  if (!s.aktualizacjaSwiata?.oczekujace?.length) return null;
  const r = zastosujPaczkiSwiata(s);
  const w = wiadomoscAktualizacji(r); if (w) s.wiadomosci?.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: w });
  return r;
}
