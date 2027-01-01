// Lista kamer do wyboru i pamięć wyboru (osobno 11, hala i plaża, osobno kamera zawodnika). Bez three.js: czyta to także ekran ustawień gry. Obraz liczy kameryGry.ts.
export type IdKamery = "transmisja" | "meczowa" | "bliska" | "daleka" | "szeroka" | "klasyczna" | "dynamiczna" | "taktyczna" | "srodek" | "wzdluz" | "zlotu";
export type Dysc = "11" | "futsal" | "plaza";
export interface UstawieniaKamery { id: IdKamery; /** 0–20 */ wys: number; /** 0–20 */ zoom: number }
export interface UstawieniaZawodnika { wl: boolean; wys: number; zoom: number; /** jak szybko obraca się za grą 0–20 */ szyb: number; /** jak bardzo buja się na boki 0–20 */ kol: number }
export const KAMERY: readonly { id: IdKamery; nazwa: string; opis: string }[] = [
  { id: "transmisja", nazwa: "Transmisja", opis: "Jak w telewizji: z boku, z wysoka." }, { id: "meczowa", nazwa: "Meczowa", opis: "Z boku, bliżej gry niż transmisja." },
  { id: "bliska", nazwa: "Bliska", opis: "Mocne zbliżenie z boku, duże postacie." }, { id: "daleka", nazwa: "Daleka", opis: "Z boku i z daleka, widać pół boiska." },
  { id: "szeroka", nazwa: "Szeroka", opis: "Skośnie z góry, widać najwięcej kolegów." }, { id: "klasyczna", nazwa: "Klasyczna", opis: "Nisko z boku, przy samej linii." },
  { id: "dynamiczna", nazwa: "Dynamiczna", opis: "Tuż za piłką, przybliża się przy dryblingu." }, { id: "taktyczna", nazwa: "Taktyczna", opis: "Stromo z góry, całe ustawienie." },
  { id: "srodek", nazwa: "Ze środka", opis: "Stoi na wysokości połowy i tylko się obraca." }, { id: "wzdluz", nazwa: "Wzdłuż boiska", opis: "Zza pleców drużyny, od bramki do bramki." },
  { id: "zlotu", nazwa: "Z lotu ptaka", opis: "Bardzo wysoko, prawie pionowo w dół." },
];
export const DOMYSLNA: UstawieniaKamery = { id: "transmisja", wys: 10, zoom: 10 }, DOMYSLNY_ZAWODNIK: UstawieniaZawodnika = { wl: false, wys: 10, zoom: 10, szyb: 10, kol: 6 };

// ——— pamięć wyboru: osobno 11, hala i plaża, osobno kamera zawodnika ———
const KLUCZ = "dziewiatka:kamery", kl = (x: number, a: number, b: number) => Math.min(b, Math.max(a, x)), liczba = (x: unknown, z: number) => (typeof x === "number" && Number.isFinite(x) ? kl(x, 0, 20) : z);
type Zapis = Partial<Record<Dysc, { g?: Partial<UstawieniaKamery>; z?: Partial<UstawieniaZawodnika> }>>;
const zapis = (): Zapis => { try { return JSON.parse(window.localStorage.getItem(KLUCZ) ?? "{}") as Zapis; } catch { return {}; } };
export function wczytajKamery(d: Dysc): { g: UstawieniaKamery; z: UstawieniaZawodnika } { const q = zapis()[d] ?? {}, id = KAMERY.some((k) => k.id === q.g?.id) ? q.g!.id! : "transmisja"; return { g: { id, wys: liczba(q.g?.wys, 10), zoom: liczba(q.g?.zoom, 10) }, z: { wl: q.z?.wl === true, wys: liczba(q.z?.wys, 10), zoom: liczba(q.z?.zoom, 10), szyb: liczba(q.z?.szyb, 10), kol: liczba(q.z?.kol, 6) } }; }
export function zapiszKamery(d: Dysc, g: UstawieniaKamery, z: UstawieniaZawodnika): void { try { window.localStorage.setItem(KLUCZ, JSON.stringify({ ...zapis(), [d]: { g, z } })); } catch { /* prywatna karta: wybór działa do końca meczu */ } }

