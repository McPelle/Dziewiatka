// Wspólny punkt wejścia dla PRAWDZIWEGO otoczenia stadionów spoza polskich lig: rywale w pucharach europejskich
// (src/data/kluby-europejskie/otoczenie.ts, klucz = id klubu, np. „FRA-paris-saint-germain”), a w przyszłości reprezentacje
// zagraniczne (src/data/reprezentacje-zagraniczne/otoczenie — moduł danych rejestruje się przez dodajZrodloOtoczenia).
// Format binarny jak src/data/otoczenieOsm.ts (koduj.py) — dekoduje go otoczenieDane.ts (otoczenieKlubu sięga tu, gdy
// polskich danych brak). Dane ładowane LENIWIE (osobne kawałki JS) przed budową sceny meczu: przygotujOtoczenieZagraniczne().
// © autorzy OpenStreetMap (ODbL).

/** Źródło: zwraca listę wpisów {nazwy, pod którymi klub/reprezentacja występuje w meczu; dane base64}. */
export type ZrodloOtoczenia = () => Promise<{ nazwy: string[]; dane: string }[]>;

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/Ł/g, "L").toLowerCase()
  .replace(/\b(fc|fk|sk|sc|cf|ac|afc|nk|kf|ks|cd|club)\b/g, "").replace(/[^a-z0-9]/g, "");
const _mapa = new Map<string, string>(); // norm(nazwa) → base64

/** Rejestracja danych pod nazwami (np. nazwa polska, UEFA, id). */
export function zarejestrujOtoczenieZagraniczne(nazwy: string[], dane: string): void {
  for (const n of nazwy) { const k = norm(n); if (k && !_mapa.has(k)) _mapa.set(k, dane); }
}

/** Otoczenie (base64) stadionu klubu/reprezentacji spoza polskich lig — synchronicznie, po przygotowaniu; inaczej undefined. */
export function otoczenieZagraniczne(nazwa: string): string | undefined {
  const n = norm(nazwa); if (!n) return undefined;
  const d = _mapa.get(n); if (d) return d;
  if (n.length < 6) return undefined;
  for (const [k, v] of _mapa) if (k.length > 5 && (k.includes(n) || n.includes(k))) return v; // „Real Madryt CF” ↔ „realmadryt”
  return undefined;
}

// ——— źródła ———
const euro: ZrodloOtoczenia = async () => {
  const [o, m, u] = await Promise.all([import("../../data/kluby-europejskie/otoczenie"), import("../../data/kluby-europejskie"), import("../../data/kluby-europejskie/uzupelnienia")]);
  const nazwy = new Map<string, string[]>();
  for (const k of [...m.klubyEuropejskie(), ...u.UZUPELNIENIA]) {
    if (!(k.id in o.OTOCZENIE_EURO)) continue;
    const l = nazwy.get(k.id) ?? []; l.push(...[k.nazwa, (k as { nazwaUefa?: string }).nazwaUefa, k.id.slice(4)].filter((x): x is string => !!x)); nazwy.set(k.id, l);
  }
  return Object.entries(o.OTOCZENIE_EURO).map(([id, dane]) => ({ nazwy: [id, ...(nazwy.get(id) ?? [id.slice(4)])], dane }));
};
const _zrodla: ZrodloOtoczenia[] = [euro];
/** Nowe źródło (np. reprezentacje zagraniczne): `dodajZrodloOtoczenia(() => import("…/otoczenie").then(m => …))`. */
export function dodajZrodloOtoczenia(z: ZrodloOtoczenia): void { _zrodla.push(z); _p = null; }

let _p: Promise<void> | null = null;
/** Wczytuje wszystkie źródła (raz; błąd sieci/offline → zostaje otoczenie proceduralne). Wołane przed budową sceny 3D. */
export function przygotujOtoczenieZagraniczne(): Promise<void> {
  return (_p ??= Promise.all(_zrodla.map((z) => z().then((w) => { for (const x of w) zarejestrujOtoczenieZagraniczne(x.nazwy, x.dane); }).catch(() => undefined))).then(() => undefined));
}
