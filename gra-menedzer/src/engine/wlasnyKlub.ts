// Własny klub: gracz zakłada nowy klub i zgłasza go do wybranej ligi (zastępuje jedną z drużyn).
import { BARWY_WLASNE } from "../data/barwy";
import { PRZYDOMKI } from "../data/przydomki";
import { GRUPY_KIBICOW } from "../data/grupyKibicow";
import { DERBY } from "../data/derby";
import { RENOMA_POZIOM } from "../data/renoma";
import { KADRA, KASA_START, nadajNumery, noweId, nowyZawodnik, terminarz } from "./swiat";
import type { StanGry, WlasnoscKlubu } from "./types";

export interface OpcjeKlubu {
  nazwa: string;
  skrot: string;
  miasto: string;
  rokZalozenia: number;
  barwy: [string, string];
  stadion: string;
  pojemnosc: number;
  wlasciciel: WlasnoscKlubu;
  budzet: "skromny" | "sredni" | "bogaty";
  zastepujeId: string; // klub, którego miejsce w lidze zajmuje nowy klub (Ekstraklasa → okręgówka: stała liczba drużyn)
  dolacz?: boolean; // klasa A/B (C): klub DOCHODZI jako dodatkowa drużyna — grupa powiększa się o jeden zespół
  herbWlasny?: string; // wgrany plik herbu (data URI)
  herbProjekt?: { kolo?: boolean; wzor?: string; mono?: string; gwiazdy?: number; rokNaWstedze?: boolean };
  tozsamosc?: { przydomek?: string; motto?: string; hymn?: string; maskotka?: string; grupaKibicow?: string; rywal?: string; historia?: string };
  akademia?: number; // 1–3 na start (więcej = mniej pieniędzy)
  murawa?: "podgrzewana" | "naturalna" | "sztuczna";
  oswietlenie?: boolean;
}
/** Klasy A/B/C mają zmienną liczbę drużyn (nowe zgłoszenia do ZPN) — tam nowy klub dołącza, a nie zastępuje. */
export const ligaOtwarta = (nazwaLigi: string) => /klasa [ABC]\b|[ABC] klasa|klasa-[abc]|kl\. [ABC]/i.test(nazwaLigi);

/** Rejestruje barwy i tożsamość klubów gracza (po wczytaniu zapisu): przydomek, grupa kibiców (flagi), derby z rywalem. */
export function zarejestrujBarwy(s: StanGry) {
  for (const k of Object.values(s.kluby)) {
    if (k.barwyWlasne) BARWY_WLASNE[k.nazwa] = k.barwyWlasne;
    const t = k.tozsamosc; if (!t) continue;
    if (t.przydomek) PRZYDOMKI[k.nazwa] = t.przydomek;
    if (t.grupaKibicow) { const g = (GRUPY_KIBICOW[k.nazwa] ??= {}); g.ultras = [t.grupaKibicow]; g.flagi = [...new Set([...(g.flagi ?? []), t.grupaKibicow, ...(t.motto ? [t.motto] : [])])]; }
    const r = t.rywal ? s.kluby[t.rywal] : undefined;
    if (r && !DERBY.some((d) => (d.a === k.nazwa && d.b === r.nazwa) || (d.b === k.nazwa && d.a === r.nazwa)))
      DERBY.push({ a: k.nazwa, b: r.nazwa, nazwa: k.miasto === r.miasto ? `Derby ${k.miasto}` : "Derby regionu" });
  }
}

/** Tworzy własny klub w miejscu `zastepujeId` (ta sama liga). Zwraca id klubu. */
export function stworzWlasnyKlub(s: StanGry, o: OpcjeKlubu): string {
  let k = s.kluby[o.zastepujeId];
  if (o.dolacz) { // nowa drużyna w grupie A/B klasy: kopia struktury klubu z tej ligi, nowe id, grupa +1, terminarz od nowa
    const liga = s.ligi.find((l) => l.kluby.includes(o.zastepujeId))!;
    const nowy = { ...JSON.parse(JSON.stringify(k)), id: noweId(s, "k"), zawodnicy: [], juniorzy: [] } as typeof k;
    s.kluby[nowy.id] = nowy; liga.kluby.push(nowy.id);
    liga.terminarz = terminarz(liga.kluby); liga.wyniki = [];
    k = nowy;
  } else {
  for (const zid of k.zawodnicy) delete s.zawodnicy[zid];
  if (k.rezerwaId && s.kluby[k.rezerwaId]) s.kluby[k.rezerwaId].rezerwaDla = undefined;
  }
  const bazaRen = RENOMA_POZIOM[Math.min(k.poziom - 1, RENOMA_POZIOM.length - 1)] ?? 0.2;
  Object.assign(k, {
    nazwa: o.nazwa.trim(), skrot: (o.skrot.trim() || o.nazwa.trim().slice(0, 3)).toUpperCase().slice(0, 4), miasto: o.miasto.trim(),
    herb: undefined, prawdziwy: false, wlasny: true, barwyWlasne: o.barwy, zalozony: o.rokZalozenia,
    stadion: o.stadion.trim() || `Stadion Miejski w ${o.miasto.trim()}`, adres: undefined, pojemnosc: Math.max(100, Math.round(o.pojemnosc)),
    renoma: Math.max(0.05, bazaRen * 0.6), rezerwaId: undefined, rezerwaDla: undefined, wlasciciel: o.wlasciciel,
    kasa: Math.round(KASA_START[k.poziom - 1] * { skromny: 0.6, sredni: 1, bogaty: 1.8 }[o.budzet]),
    obiekty: { gastronomia: 0, parking: 0, sklep: 0 }, zawodnicy: [], juniorzy: [], trenerReal: false, trenerHistoria: undefined,
    herbWlasny: o.herbWlasny, herbProjekt: o.herbProjekt, tozsamosc: o.tozsamosc,
    akademia: Math.max(1, Math.min(3, o.akademia ?? 1)), murawa: o.murawa ?? k.murawa, oswietlenie: o.oswietlenie ?? k.oswietlenie,
  });
  // Akademia i infrastruktura na start kosztują (inwestycja z budżetu założycielskiego).
  k.kasa = Math.max(0, k.kasa - ((k.akademia ?? 1) - 1) * Math.round(KASA_START[k.poziom - 1] * 0.12) - (o.oswietlenie ? Math.round(KASA_START[k.poziom - 1] * 0.08) : 0) - (o.murawa === "podgrzewana" ? Math.round(KASA_START[k.poziom - 1] * 0.15) : 0));
  BARWY_WLASNE[k.nazwa] = o.barwy;
  zarejestrujBarwy(s);
  // Kadra generowana na poziomie ligi (nowy klub — bez gwiazd, ale pełny skład).
  for (const poz of KADRA) { const z = nowyZawodnik(s, k.poziom, poz); z.klubId = k.id; k.zawodnicy.push(z.id); }
  nadajNumery(s, k);
  return k.id;
}
