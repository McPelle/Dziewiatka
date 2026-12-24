// Indeks imion i nazwisk osób stanu gry (moduł-liść bez importów — mogą go używać pliki danych, np. data/trenerzy, bez cyklu).
// Zbiera osoby z całego stanu (zawodnicy, sztaby, trenerzy, ludzie świata, juniorzy, personel, życie klubu, akademia,
// sędziowie, komentatorzy, źródła zarejestrowane — np. spikerzy). Generatory pytają zajetaWSwiecie(s, imię, nazwisko), zanim
// nadadzą nową tożsamość; przejście unikalności (unikalnosc.ts) odświeża indeks i usuwa kolizje osób, które wolno przemianować.
export interface OsobaDoKontroli { imie?: string; nazwisko?: string; dna?: number }
type Zrodlo = (s: object) => Iterable<OsobaDoKontroli>;
const ZRODLA: Zrodlo[] = [];
/** Inne moduły (spikerzy, komentatorzy spoza stanu…) rejestrują swoje osoby — liczą się jako stałe (nie przemianowujemy ich). */
export function zarejestrujZrodloOsob(f: Zrodlo) { if (!ZRODLA.includes(f)) ZRODLA.push(f); }

/** zmien — wolno przemianować; kopia — ta sama osoba zapisana w innej strukturze (idzie za resztą swojej tożsamości). */
export interface Wpis { o: OsobaDoKontroli; id: string; zmien: boolean; nr: number; kraj?: string; gdzie: string; plec?: "M" | "K"; kopia?: boolean; ustaw?: (imie: string, nazwisko: string) => void }
export const klucz = (o: OsobaDoKontroli) => `${o.imie} ${o.nazwisko}`;
/** Tożsamość: DNA (ta sama osoba w kilku strukturach ma to samo DNA), bez DNA — miejsce w stanie. */
const toz = (o: OsobaDoKontroli, zapas: string) => (typeof o.dna === "number" ? `d:${o.dna >>> 0}` : zapas);
/** Numer z licznika id (noweId: „z1f”, „sz3k” → liczba base36), -1 gdy id spoza licznika. */
const nrId = (id?: string) => { const m = /^(?:sz|z)([0-9a-z]+)$/.exec(id ?? ""); if (!m) return -1; const n = parseInt(m[1], 36); return Number.isFinite(n) ? n : -1; };

/** Kto jest dziś widoczny dla gracza: postać kariery zawodnika i kluby (klub gracza, klub postaci) — wspólne z S7. */
function widokGracza(s: Record<string, unknown>): { kz: { zawodnikId?: string } | undefined; kluby: Set<string> } {
  const kz = s.karieraZawodnika as { zawodnikId?: string } | undefined, mojZ = kz?.zawodnikId ? (s.zawodnicy as Record<string, { klubId?: string | null }> | undefined)?.[kz.zawodnikId] : undefined;
  return { kz, kluby: new Set([s.mojKlub as string | undefined, mojZ?.klubId ?? undefined].filter((x): x is string => !!x)) };
}
/** Poprawka S6 w obszarze S7: id zawodników widocznych dziś dla gracza (kadry widocznych klubów i postać kariery zawodnika). */
export function widoczniZawodnicy(s: Record<string, unknown>): string[] {
  const { kz, kluby } = widokGracza(s); const zaw = (s.zawodnicy ?? {}) as Record<string, { id: string; klubId?: string | null }>;
  const kl = (s.kluby ?? {}) as Record<string, { zawodnicy?: string[] } | undefined>;
  const out = [...kluby].flatMap((id) => kl[id]?.zawodnicy ?? []).filter((id) => zaw[id]);
  if (kz?.zawodnikId && zaw[kz.zawodnikId]) out.push(kz.zawodnikId);
  return out;
}
const st_ls = (s: Record<string, unknown>) => s.ludzieSwiata as { osoby?: unknown } | undefined;
/** Wszystkie osoby stanu: stałe i do ewentualnej zmiany. */
export function zbierz(s: Record<string, unknown>, granica: number | null): Wpis[] {
  const out: Wpis[] = [];
  const odwiedz = (x: unknown, gdzie: string, gl = 0) => {
    if (!x || typeof x !== "object" || gl > 4) return;
    if (Array.isArray(x)) { for (const e of x) odwiedz(e, gdzie, gl + 1); return; }
    const o = x as Record<string, unknown>;
    if (typeof o.imie === "string" && typeof o.nazwisko === "string") out.push({ o: o as OsobaDoKontroli, id: toz(o as OsobaDoKontroli, `${gdzie}:${out.length}`), zmien: false, nr: -1, gdzie, kopia: true });
    for (const v of Object.values(o)) if (v && typeof v === "object") odwiedz(v, gdzie, gl + 1);
  };
  const mozna = (id?: string) => granica === null || nrId(id) > granica;
  // widoczni dla gracza: kadra jego klubu i postać kariery zawodnika (ich nie przemianowujemy po starcie)
  const { kz, kluby } = widokGracza(s);
  // Poprawka S6 w obszarze S7 (2.1.21): kto raz był widoczny (kolega z drużyny, który odszedł do klubu AI albo został zwolniony),
  // zostaje chroniony — lista s.unikalneOsoby.widziani (dopisywana w ujednolicOsoby), nie tylko dzisiejsza kadra
  const widziani = new Set((s.unikalneOsoby as { widziani?: string[] } | undefined)?.widziani ?? []);
  const widoczny = (z: { id: string; klubId?: string }) => z.id === kz?.zawodnikId || (!!z.klubId && kluby.has(z.klubId)) || widziani.has(z.id);
  for (const z of Object.values((s.zawodnicy ?? {}) as Record<string, OsobaDoKontroli & { id: string; realny?: boolean; kraj?: string; klubId?: string }>)) {
    if (!z?.imie) continue;
    // nowy (id po ostatnim przejściu) albo niewidoczny dla gracza (inne kluby — np. imię zmienione przez inny moduł w trakcie sezonu)
    out.push({ o: z, id: toz(z, `z:${z.id}`), zmien: !z.realny && (mozna(z.id) || (granica !== Infinity && !widoczny(z))), nr: nrId(z.id), kraj: z.kraj, gdzie: "zawodnik" });
  }
  for (const k of Object.values((s.kluby ?? {}) as Record<string, { id: string; sztab?: Record<string, (OsobaDoKontroli & { id?: string; kraj?: string }) | undefined>; trenerImie?: string; trenerNazwisko?: string; trenerDna?: number; trenerReal?: boolean; trenerOd?: number; trenerKraj?: string }>)) {
    const wSztabie = new Set<string>();
    for (const p of Object.values(k?.sztab ?? {})) if (p?.imie) { wSztabie.add(klucz(p)); out.push({ o: p, id: toz(p, `sz:${k.id}:${klucz(p)}`), zmien: granica === null || (nrId(p.id) >= 0 && mozna(p.id)) || (granica !== Infinity && !kluby.has(k.id)), nr: nrId(p.id), kraj: p.kraj, gdzie: "sztab" }); }
    if (k?.trenerNazwisko && !wSztabie.has(`${k.trenerImie} ${k.trenerNazwisko}`)) {
      // trener AI zatrudniony w tym sezonie (nie prawdziwy, nie klub gracza) — przy kolizji nowe imię; DNA i id osoby od nowa (zapewnijDna)
      const nowy = granica === null || (granica !== Infinity && !k.trenerReal && !kluby.has(k.id) && k.trenerOd === s.sezon);
      out.push({ o: { imie: k.trenerImie, nazwisko: k.trenerNazwisko, dna: k.trenerDna, staly: !!k.trenerReal || kluby.has(k.id) } as OsobaDoKontroli, id: toz({ dna: k.trenerDna }, `tr:${k.id}`), zmien: nowy && !k.trenerReal, nr: -1, kraj: k.trenerKraj, gdzie: "trener",
        ustaw: (imie, nazwisko) => { k.trenerImie = imie; k.trenerNazwisko = nazwisko; delete k.trenerDna; delete (k as { trenerId?: string }).trenerId; } });
    }
  }
  const st = s as { juniorzy?: unknown; ludzieSwiata?: { osoby?: unknown }; personel?: unknown; zycieKlubu?: { osoby?: unknown }; zycieDawne?: Record<string, { osoby?: unknown[] }>; akademiaKlubu?: unknown; kadraSedziow?: unknown; komentatorzy?: { osoby?: unknown } };
  // ludzie świata (stewardzi, kibice, policja, prezesi…): imię i nazwisko zapisane w osobie; po starcie zmieniamy tylko osoby
  // tylko na starcie (nowa gra); potem NIGDY — ludzie świata są unikalni w swojej kategorii już przy tworzeniu (ludzieSwiata:
  // rejestr, ten sam w obu trybach — parytet 17), a ich tożsamość jest trwała (latka167). Przy kolizji ustępuje druga strona.
  for (const o of Object.values(((st_ls(s))?.osoby ?? {}) as Record<string, OsobaDoKontroli & { id: string; funkcja?: string; zakres?: string; plec?: "M" | "K" }>)) {
    if (!o?.imie) continue;
    out.push({ o, id: toz(o, `ls:${o.id}`), zmien: o.funkcja !== "spiker" && !(o as { realny?: boolean }).realny && granica === null, nr: -1, gdzie: "ludzie", plec: o.plec });
  }
  odwiedz((s as { trenerzyWolni?: unknown }).trenerzyWolni, "trenerWolny");
  odwiedz(st.juniorzy, "junior"); odwiedz(st.personel, "personel"); odwiedz(st.zycieKlubu?.osoby, "zycie"); odwiedz(Object.values(st.zycieDawne ?? {}).flatMap((x) => x?.osoby ?? []), "zycie"); // sesja 7: osoby dawnych klubów gracza (powrót) — imiona zarezerwowane
  odwiedz(st.akademiaKlubu, "akademia"); // sędziowie generowani: po starcie tylko ci bez ocen z meczów gracza w tym sezonie (kolizja z osobą stałą — np. postacią nowego klubu)
  const kad = (st.kadraSedziow ?? {}) as { osoby?: Record<string, OsobaDoKontroli & { id: string; plec?: "M" | "K"; oc?: unknown; hist?: unknown[]; odSezonu?: number }> };
  for (const o of Object.values(kad.osoby ?? {})) if (o?.imie) out.push({ o, id: toz(o, `sg:${o.id}`), zmien: granica === null || (granica !== Infinity && !o.oc), nr: -1, gdzie: "sedzia", plec: o.plec }); odwiedz(st.komentatorzy?.osoby, "komentator");
  for (const f of ZRODLA) { try { for (const o of f(s)) if (o.imie && o.nazwisko) out.push({ o, id: toz(o, `zr:${klucz(o)}`), zmien: false, nr: -1, gdzie: "zrodlo" }); } catch { /* źródło nie zatrzymuje gry */ } }
  return out;
}


const INDEKS = new WeakMap<object, Map<string, string>>();
/** Indeks stanu (budowany raz, odświeżany przez przejście unikalności). */
export function indeksImion(s: object): Map<string, string> {
  let m = INDEKS.get(s);
  if (!m) { m = new Map(); for (const w of zbierz(s as Record<string, unknown>, Infinity)) if (!m.has(klucz(w.o))) m.set(klucz(w.o), w.id); INDEKS.set(s, m); }
  return m;
}
/** Początek partii nowych osób (kadra sędziów, obsada ludzi świata): indeks od nowa ze stanu — wynik zależy tylko od stanu. */
export const odswiezIndeks = (s: object) => { INDEKS.delete(s); };
export const ustawIndeks = (s: object, m: Map<string, string>) => { INDEKS.set(s, m); };
/** Czy imię i nazwisko nosi już ktoś w świecie gry (dla generatorów nowych osób). */
export const zajetaWSwiecie = (s: object, imie?: string, nazwisko?: string) => !!imie && !!nazwisko && indeksImion(s).has(`${imie} ${nazwisko}`);
/** Nowa osoba przyjęta — od razu w indeksie (kolejna z tej samej partii nie dostanie tego samego imienia i nazwiska). */
export const zajmijWSwiecie = (s: object, imie?: string, nazwisko?: string, id = "nowa") => { if (imie && nazwisko) indeksImion(s).set(`${imie} ${nazwisko}`, id); };
