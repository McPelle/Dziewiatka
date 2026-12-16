// Murawa — haki dla innych modułów (lekkie, bez importów silnika gry poza typami i czystym modelem):
// • hakMurawyMeczu(s, domId)  → mnożniki dla silnika meczu (mecz.ts): tempo/gole, urazy, atut gospodarza;
// • widokMurawy(s, klubId, …) → parametry obrazu 3D (wzór, pasy, wysokość, zużycie, błoto, śnieg, herb w kole) — Mecz3D/stadion;
// • rejestr ostatniego stanu gry (ustawianyprzez dzień i wczytanie zapisu) — zasoby/murawa.ts (3D) bierze z niego wzór
//   i wysokość wybraną przez gracza bez dostępu do StanGry.
import type { StanGry } from "../types";
import { przyNowejGrze } from "../resetModulow";
import { bramkoweMapy, docelowaWysokosc, jakoscMurawy, sredniaMapy } from "./model";
import type { StanMurawy, WzorKoszeniaGry } from "./typy";

let _stan: StanGry | null = null;
/** Zapamiętaj bieżący stan gry (dzień, wczytanie zapisu, ekran murawy). */
export function zarejestrujStanMurawy(s: StanGry | null): void { _stan = s; }
export function stanGryMurawy(): StanGry | null { return _stan; }
przyNowejGrze(() => { _stan = null; }); // łatka 1.14: nowa gra nie czyta murawy poprzedniej gry

/** Stan murawy klubu (tylko klub gracza ma pełny stan). */
export function stanMurawyKlubu(s: StanGry | null | undefined, klubId: string): StanMurawy | undefined {
  const st = s?.murawa; return st && st.klubId === klubId && s?.mojKlub === klubId ? st : undefined;
}

export interface MnoznikMurawy { gole: number; urazy: number; atut: number }
const NEUTRAL: MnoznikMurawy = { gole: 1, urazy: 1, atut: 1 };

/** Mnożniki meczu od murawy gospodarza (mały hak dla silnika — tylko korekty wokół 1). */
export function hakMurawyMeczu(s: StanGry, domId: string, goscId?: string): MnoznikMurawy {
  try {
    const kd = s.kluby[domId]; if (!kd) return NEUTRAL;
    const kg = goscId ? s.kluby[goscId] : undefined;
    // przewaga gospodarza na sztucznej trawie: goście grający na co dzień na naturalnej gorzej czują odbicie i tempo
    const atutSzt = kd.murawa === "sztuczna" && kg && kg.murawa !== "sztuczna" ? 1.03 : 1;
    const st = stanMurawyKlubu(s, domId);
    if (!st) return { ...NEUTRAL, atut: atutSzt };
    const j = jakoscMurawy(st, kd.poziom) / 100;
    const cel = docelowaWysokosc(st);
    const wys = st.nawierzchnia === "sztuczna" ? 0 : Math.max(0, st.wysokosc - Math.max(30, cel)) / 260; // długa trawa hamuje piłkę
    const polana = st.zabiegi[0]?.rodzaj === "polewanie" && st.zabiegi[0].nr === st.pamiec.ostatniNr ? 0.012 : 0;
    const gole = Math.max(0.9, Math.min(1.04, 0.955 + 0.06 * j - wys + polana - (st.zamarznieta ? 0.02 : 0)));
    const urazy = Math.max(0.88, Math.min(1.25, 0.9 + 0.32 * (1 - j) + st.mrozUszk * 0.1 + (st.zamarznieta ? 0.06 : 0) - (st.nawierzchnia === "hybrydowa" ? 0.02 : 0)));
    const atut = atutSzt * (kd.poziom >= 5 && j < 0.5 ? 1.02 : 1); // swoje „kartoflisko” zna się najlepiej
    return { gole: r3(gole), urazy: r3(urazy), atut: r3(atut) };
  } catch { return NEUTRAL; }
}
const r3 = (x: number) => Math.round(x * 1000) / 1000;

/** Parametry obrazu murawy dla 3D. */
export interface WidokMurawy {
  wzor: "pasy" | "kratka" | "kola" | "ukos" | "brak" | "szachownica" | "romby" | "pasyWzdluz";
  pasy: number; wysokoscMm: number; zuzycie: number; bloto: number; snieg: number; logo: boolean;
  sztuczna: boolean; hybryda: boolean; kretowiska: number; kolor: number; jakosc: number;
}
/** Widok murawy klubu (null = brak pełnego stanu — 3D liczy dotychczasowo). */
export function widokMurawy(s: StanGry | null | undefined, klubId: string, o: { mokro?: boolean; wielki?: boolean } = {}): WidokMurawy | null {
  const st = stanMurawyKlubu(s, klubId); if (!st) return null;
  const poz = s!.kluby[klubId]?.poziom ?? 5;
  const zuz = Math.max(0, Math.min(0.85, (1 - sredniaMapy(st.mapa) * st.gestosc) * 1.1 + (1 - bramkoweMapy(st.mapa)) * 0.25 + st.mrozUszk * 0.2));
  const wz = st.koszenie.wzor as WzorKoszeniaGry;
  return {
    wzor: st.nawierzchnia === "sztuczna" ? "brak" : wz, pasy: st.koszenie.pasy, wysokoscMm: st.nawierzchnia === "sztuczna" ? 40 : Math.round(st.wysokosc),
    zuzycie: Math.round(zuz * 100) / 100, bloto: o.mokro ? Math.min(1, zuz * 1.3 + (st.wilgoc > 0.75 ? 0.25 : 0)) : 0,
    snieg: st.snieg, logo: st.koszenie.logo || (!!o.wielki && st.plan.logoNaWielkieMecze), sztuczna: st.nawierzchnia === "sztuczna", hybryda: st.nawierzchnia === "hybrydowa",
    kretowiska: st.kretowiska, kolor: st.kolor, jakosc: jakoscMurawy(st, poz),
  };
}
/** Widok wg nazwy klubu z zarejestrowanego stanu (dla 3D, które zna tylko nazwę klubu). */
export function widokMurawyNazwy(nazwa: string): WidokMurawy | null {
  const s = _stan; if (!s?.murawa) return null;
  const k = s.kluby[s.mojKlub]; if (!k || k.nazwa !== nazwa) return null;
  return widokMurawy(s, k.id);
}

/** Stan głównego boiska treningowego z murawy (gdy klub trenuje na płycie stadionu — III liga i niżej bez bazy). */
export function stanBoiskaTreninguMurawy(k: { id: string; poziom: number; obiekty?: { baza?: number } }): { kod: "dobry" | "twardy" | "grzaski" | "zalany" | "zasniezony" | "zmrozony"; opis: string } | null {
  const st = stanMurawyKlubu(_stan, k.id); if (!st || k.poziom <= 3 || (k.obiekty?.baza ?? 0) >= 1 || st.nawierzchnia === "sztuczna") return null;
  if (st.snieg >= 3) return { kod: "zasniezony", opis: `płyta pod ${Math.round(st.snieg)} cm śniegu` };
  if (st.zamarznieta) return { kod: "zmrozony", opis: "zmarznięta płyta — greenkeeper prosi, żeby po niej nie biegać (kruszą się źdźbła)" };
  if (st.zalanie > 0.35) return { kod: "zalany", opis: "woda stoi na płycie — drenaż nie nadąża" };
  const j = jakoscMurawy(st, k.poziom);
  if (j < 40) return { kod: "twardy", opis: `zniszczona płyta (${Math.round(sredniaMapy(st.mapa) * 100)}% trawy) — łyse pola karne, piłka skacze` };
  if (st.wilgoc > 0.8) return { kod: "grzaski", opis: "nasiąknięta płyta — korki zostawiają dziury" };
  return null;
}
