// Urodziny i wiek z daty gry (audyt r9, pkt 16).
// - Dzień i miesiąc urodzenia z trwałego id (albo prawdziwej daty „DD.MM.RRRR”) — engine/urodziny/data.ts, bez nowych pól zawodnika.
// - Po włączeniu (`s.wiekUr` = ostatni przeliczony dzień, ISO) wiek zawodnika rośnie W DNIU URODZIN, a nie na przełomie sezonów.
//   Migracja (stare zapisy i nowa gra przy pierwszym dniu): wiek każdego zawodnika przeliczony na dzień gry z dotychczasowej
//   daty urodzenia (wiek sezonowy na 1 lipca) — data w profilu się nie zmienia, zmienia się tylko moment „+1 rok”.
// - Prawdziwi zawodnicy (dataUr) — wiek zawsze dokładnie z daty (także dopisani w trakcie sezonu z wiekiem „na start sezonu”).
// - Skrzynka: tylko urodziny z konsekwencjami (16, 18 lat — przepisy; 30/35/40 — jubileusz u ważnych zawodników klubu gracza).
//   Zwykłe urodziny pokazują już Dzisiaj (generatorZywegoSwiata/dzisiaj.ts) i szatnia (generatorZyciaKlubu) — bez dubli.
// Sztab i trenerzy dalej starzeją się sezonowo (sztab.ts) — ich daty liczy dataUrOsoby w trybie sezonowym.
import type { StanGry, Zawodnik } from "../types";
import { dzienUrodzin, rokSezonowy, urodzinyWDniu, wiekWDniu, ustawZegarUrodzin } from "./data";
import { dataGry } from "../extranet";
import { dataOkresu } from "../okres";
import { dodajWiadomosc } from "../skrzynka";
import { imieINazwisko } from "../odmiana";

const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const zIso = (t: string) => { const [r, m, d] = t.split("-").map(Number); return new Date(r, m - 1, d, 12); };
/** Dzień gry (okres przygotowawczy albo tydzień kolejki) — jak w dzien.ts. */
export const dzisUrodzin = (s: StanGry): Date => { const d = s.okres ? dataOkresu(s) : dataGry(s); return new Date(d.getFullYear(), d.getMonth(), d.getDate(), 12); };

/** Czy gra liczy wiek wg urodzin (po migracji). */
export const wiekWgUrodzin = (s: StanGry): boolean => !!s.wiekUr;

const rokZDataUr = (z: Zawodnik) => Number(z.dataUr!.slice(-4));
const prawdziwa = (z: Zawodnik) => !!z.dataUr && /^\d{1,2}\.\d{1,2}\.\d{4}$/.test(z.dataUr);

/** Migracja: wiek sezonowy → wiek w dniu gry (raz; idempotentna). Ustawia zegar trybu „wg urodzin”. */
export function wlaczWiekWgUrodzin(s: StanGry, data: Date = dzisUrodzin(s)): number {
  if (s.wiekUr) { ustawZegarUrodzin({ data: zIso(s.wiekUr), sezon: s.sezon }); return 0; }
  let zm = 0;
  for (const z of Object.values(s.zawodnicy ?? {})) {
    if (!z || typeof z.wiek !== "number") continue;
    const u = dzienUrodzin(z);
    const rok = prawdziwa(z) ? rokZDataUr(z) : rokSezonowy(u, z.wiek, s.sezon);
    const w = wiekWDniu(u, rok, data);
    if (w !== z.wiek && Math.abs(w - z.wiek) <= 1) { z.wiek = w; zm++; }
  }
  s.wiekUr = iso(data);
  ustawZegarUrodzin({ data, sezon: s.sezon });
  return zm;
}

/** Ustawienie zegara po wczytaniu zapisu (bez zmiany stanu, gdy gra jeszcze w trybie sezonowym). */
export function zegarPoWczytaniu(s: StanGry): void {
  ustawZegarUrodzin(s.wiekUr ? { data: zIso(s.wiekUr), sezon: s.sezon } : null);
}

// indeks „DD.MM → id” (pamięć podręczna, przebudowa gdy zmieni się liczba zawodników)
// 2.1.24 (sesja 2, zapis = gra bez przerwy): klucz także z podpisu zbioru id — ta sama liczba zawodników przy innym składzie
// (jeden odszedł, inny przybył tego samego dnia) nie zostawia starego indeksu (po wczytaniu indeks byłby świeży)
let indeks: { klucz: object; n: number; h: number; mapa: Map<number, string[]> } | null = null;
function indeksUrodzin(s: StanGry): Map<number, string[]> {
  const ids = Object.keys(s.zawodnicy);
  let h = 2166136261 >>> 0; for (const id of ids) { for (let i = 0; i < id.length; i++) { h ^= id.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= 124; h = Math.imul(h, 16777619); } h >>>= 0;
  if (indeks && indeks.klucz === s.zawodnicy && indeks.n === ids.length && indeks.h === h) return indeks.mapa;
  const mapa = new Map<number, string[]>();
  for (const id of ids) { const z = s.zawodnicy[id]; if (!z) continue; const u = dzienUrodzin(z); const k = u.m * 100 + u.d; const l = mapa.get(k); if (l) l.push(id); else mapa.set(k, [id]); }
  indeks = { klucz: s.zawodnicy, n: ids.length, h, mapa };
  return mapa;
}

/** Dzienny hak (dzien.ts): urodziny od ostatnio przeliczonego dnia do dziś — wiek +1, prawdziwi z daty, ważne urodziny w skrzynce. */
export function urodzinyDnia(s: StanGry): void {
  const dzis = dzisUrodzin(s);
  if (!s.wiekUr) { wlaczWiekWgUrodzin(s, dzis); return; }
  ustawZegarUrodzin({ data: dzis, sezon: s.sezon });
  const ost = zIso(s.wiekUr);
  if (dzis.getTime() <= ost.getTime()) return; // ten sam dzień albo kalendarz cofnięty (tydzień przerwy) — bez podwójnego liczenia
  const mapa = indeksUrodzin(s);
  const moj = new Set(s.kluby[s.mojKlub]?.zawodnicy ?? []); for (const id of s.kluby[s.mojKlub]?.juniorzy ?? []) moj.add(id);
  const wazne: { z: Zawodnik; wiek: number }[] = [];
  const d = new Date(ost); let n = 0;
  while (d.getTime() < dzis.getTime() && n++ < 400) {
    d.setDate(d.getDate() + 1);
    const klucze = [(d.getMonth() + 1) * 100 + d.getDate()];
    if (d.getMonth() === 1 && d.getDate() === 28 && !(d.getFullYear() % 4 === 0 && (d.getFullYear() % 100 !== 0 || d.getFullYear() % 400 === 0))) klucze.push(229);
    for (const k of klucze) for (const id of mapa.get(k) ?? []) {
      const z = s.zawodnicy[id]; if (!z) continue;
      if (!urodzinyWDniu(dzienUrodzin(z), d)) continue;
      if (prawdziwa(z)) z.wiek = wiekWDniu(dzienUrodzin(z), rokZDataUr(z), d); else z.wiek++;
      if (moj.has(id)) wazne.push({ z, wiek: z.wiek });
    }
  }
  s.wiekUr = iso(dzis);
  for (const w of wazne.slice(0, 2)) { const t = tekstUrodzin(s, w.z, w.wiek); if (t) dodajWiadomosc(s, t); }
}

/** Ważne urodziny w klubie gracza (null = zwykłe — te pokazuje Dzisiaj i szatnia). */
export function tekstUrodzin(s: StanGry, z: Zawodnik, wiek: number): string | null {
  const kto = imieINazwisko(z);
  const k = s.kluby[s.mojKlub];
  const junior = (k?.juniorzy ?? []).includes(z.id);
  if (wiek === 16) return `🎂 ${kto} kończy 16 lat. Od teraz w obrębie UE/EOG może przejść do klubu zagranicznego (wyjątek w przepisach FIFA o małoletnich — klub musi zapewnić naukę, opiekę i szkolenie). Kontrakt zawodowy do 18. urodzin — najwyżej na 3 lata.`;
  if (wiek === 18) return `🎂 ${kto} kończy 18 lat — pełnoletność. Kontrakt zawodowy może teraz mieć do 5 lat (dotąd najwyżej 3), a kluby spoza UE/EOG mogą go pozyskać bez ograniczeń dla małoletnich.${junior ? " W akademii to sygnał: czas na decyzję o pierwszej drużynie." : ""}${z.kontraktTyp !== "zawodowy" && (k?.poziom ?? 9) <= 3 ? " Zarząd sugeruje rozmowę o pierwszym kontrakcie, zanim zrobią to inni." : ""}`;
  const wazny = z.id === s.kapitan || (k?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.umiej - a.umiej).slice(0, 5).some((x) => x.id === z.id);
  if (!wazny) return null;
  if (wiek === 30) return `🎂 ${kto} kończy 30 lat. W szatni tort z trzydziestką i żarty o „ostatnim kontrakcie”. Sztab medyczny dorzuca do planu więcej regeneracji.`;
  if (wiek === 35) return `🎂 ${kto} kończy 35 lat — weteran. Kibice szykują transparent, a dziennikarze pytają o plany na koniec kariery.`;
  if (wiek >= 40 && wiek % 5 === 0) return `🎂 ${kto} kończy ${wiek} lat i dalej gra! Lokalna gazeta pisze o „wiecznie młodym”, a rywale z ligi przysyłają gratulacje.`;
  return null;
}
