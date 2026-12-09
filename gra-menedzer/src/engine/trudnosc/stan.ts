// Stan poziomu trudności kariery: wybór przy nowej grze, obniżanie w trakcie (tylko w dół, z adnotacją w historii kariery),
// zasady specjalne Legendarnego, pamięć zaufania zarządu (do skalowania zmian z całego silnika) i pamięć kibiców.
// Hot-seat: `trudnosc` i `trudnoscKariery` są w PROFIL_KLUCZE (engine/hotseat/stan.ts) — każdy menedżer ma własny poziom.
import type { StanGry } from "../types";
import { OPISY, PARAMETRY, POZIOMY, normalizujPoziom, poziomTrudnosci, rangaPoziomu, type PoziomTrudnosci } from "./poziomy";

export interface ZmianaPoziomu { sezon: number; kolejka: number; z: PoziomTrudnosci; na: PoziomTrudnosci; klub?: string; powod?: string }
export interface BolesnaPorazka { sezon: number; kolejka: number; rywal: string; rywalId: string; wynik: string; derby?: boolean }
export interface StanTrudnosci {
  /** poziom wybrany na starcie kariery */
  start: PoziomTrudnosci;
  /** najniższy poziom, na jakim kariera była prowadzona (do osiągnięć: „bez taryfy ulgowej” liczy się tylko bez obniżenia) */
  najnizszy: PoziomTrudnosci;
  zmiany: ZmianaPoziomu[];
  /** Legendarny: tryb „jeden zapis” (bez wczytywania wcześniejszych zapisów) */
  jedenZapis?: boolean;
  /** identyfikator kariery (klucz strażnika jednego zapisu) */
  idKariery?: string;
  /** pamięć zaufania zarządu (wartość po ostatnim skalowaniu) i klub, którego dotyczy */
  zarzadOst?: number; zarzadKlub?: string;
  /** sezon, w którym cel zarządu dopasowano do poziomu (i cel wyjściowy) */
  celSezon?: number; celPrzed?: string;
  /** kolejka ostatnio przetworzona przez smaczki tygodnia */
  kolejkaOst?: string;
  /** pamięć kibiców: bolesne porażki (derby, wysokie) */
  pamiec: BolesnaPorazka[];
  /** ostatnio użyte szablony smaczków (bez powtórek) */
  uzyte: string[];
  /** sezony rozegrane na danym poziomie (do medali i historii) */
  sezony: Partial<Record<PoziomTrudnosci, number>>;
  /** etapy w klubach z poziomem (klub|od → poziom) */
  etapy: Record<string, PoziomTrudnosci>;
  /** mecenas z gminy (Łatwy): sezon ostatniej dotacji */
  mecenas?: number;
  /** licencja: sezon odnotowanej reakcji zarządu */
  licencja?: number;
  /** przypomnienia asystenta: klucze już wysłanych w sezonie */
  przypomnienia?: string[];
}

type ZTrudnoscia = StanGry & { trudnoscKariery?: StanTrudnosci };

/** Stan (tworzony leniwie; stare zapisy — od bieżącego poziomu, bez historii zmian). */
export function stanTrudnosci(s: StanGry): StanTrudnosci {
  const x = s as ZTrudnoscia;
  const p = poziomTrudnosci(s);
  if (!x.trudnoscKariery) x.trudnoscKariery = { start: p, najnizszy: p, zmiany: [], pamiec: [], uzyte: [], sezony: {}, etapy: {} };
  const st = x.trudnoscKariery;
  st.zmiany ??= []; st.pamiec ??= []; st.uzyte ??= []; st.sezony ??= {}; st.etapy ??= {};
  st.start = normalizujPoziom(st.start); st.najnizszy = normalizujPoziom(st.najnizszy);
  return st;
}

/** Migracja zapisu: dawny „normalny” → „sredni”; profile hot-seat tak samo. Zwraca true, gdy coś zmieniono. */
export function migrujTrudnosc(s: StanGry): boolean {
  let zm = false;
  const n = normalizujPoziom(s.trudnosc);
  if (s.trudnosc !== n) { s.trudnosc = n; zm = true; }
  const hs = (s as { hotseat?: { menedzerowie?: { profil?: Record<string, unknown> }[] } }).hotseat;
  for (const m of hs?.menedzerowie ?? []) {
    const pr = m.profil; if (!pr) continue;
    const t = normalizujPoziom(pr.trudnosc);
    if (pr.trudnosc !== t) { pr.trudnosc = t; zm = true; }
  }
  if (s.mojKlub && s.kluby?.[s.mojKlub]) stanTrudnosci(s);
  return zm;
}

/** Wybór poziomu przy nowej karierze (po rozpocznijKariere i ustawTryb): budżet startowy, zasady specjalne, wpis w dzienniku. */
export function ustawPoziomStart(s: StanGry, poziom: PoziomTrudnosci, opcje: { jedenZapis?: boolean } = {}): void {
  const p = normalizujPoziom(poziom);
  s.trudnosc = p;
  const x = s as ZTrudnoscia;
  x.trudnoscKariery = { start: p, najnizszy: p, zmiany: [], pamiec: [], uzyte: [], sezony: {}, etapy: {},
    jedenZapis: !!opcje.jedenZapis && PARAMETRY[p].jedenZapisMozliwy, idKariery: `k${Date.now().toString(36)}${Math.floor(Math.random() * 1e6).toString(36)}` };
  const st = x.trudnoscKariery;
  const k = s.kluby[s.mojKlub];
  if (k) {
    const P = PARAMETRY[p];
    // budżet startowy: dodatnia kasa ×, dług (tryb „Ratuj klub”) — łagodniej na łatwiejszych, głębiej na trudniejszych
    if (k.kasa >= 0) k.kasa = Math.round((k.kasa * P.budzetStart) / 100) * 100;
    else k.kasa = Math.round((k.kasa / P.budzetStart) / 100) * 100;
    st.etapy[`${k.nazwa}|${s.sezon}`] = p;
  }
  st.zarzadOst = s.zarzad; st.zarzadKlub = s.mojKlub;
}

/** Poziomy, na które wolno zejść (tylko łatwiejsze od obecnego). */
export function nizszePoziomy(s: StanGry): PoziomTrudnosci[] {
  const r = rangaPoziomu(poziomTrudnosci(s));
  return POZIOMY.filter((p) => rangaPoziomu(p) < r);
}

/** Obniżenie poziomu w trakcie kariery (podwyższyć nie można — zasada uczciwości osiągnięć). Adnotacja w historii kariery. */
export function obnizPoziom(s: StanGry, na: PoziomTrudnosci, powod?: string): string | null {
  const z = poziomTrudnosci(s);
  const cel = normalizujPoziom(na);
  if (rangaPoziomu(cel) >= rangaPoziomu(z)) return "Poziom trudności można w trakcie kariery tylko obniżyć.";
  const st = stanTrudnosci(s);
  const klub = s.kluby[s.mojKlub]?.nazwa;
  st.zmiany.push({ sezon: s.sezon, kolejka: s.kolejka, z, na: cel, klub, powod });
  if (rangaPoziomu(cel) < rangaPoziomu(st.najnizszy)) st.najnizszy = cel;
  if (st.jedenZapis) st.jedenZapis = false; // jeden zapis to zasada Legendarnego
  s.trudnosc = cel;
  if (klub) st.etapy[`${klub}|${s.sezon}`] = cel;
  st.zarzadOst = s.zarzad; // bez skalowania zmian sprzed decyzji
  s.wiadomosci?.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🎚 Poziom trudności obniżony: ${OPISY[z].nazwa} → ${OPISY[cel].nazwa}. Adnotacja trafiła do historii kariery — osiągnięcia za trudniejsze poziomy liczą się do tej chwili.` });
  return null;
}

/** Najtrudniejszy poziom, który kariera utrzymała bez obniżenia od startu (do osiągnięć). */
export const poziomBezObnizenia = (s: StanGry): PoziomTrudnosci => stanTrudnosci(s).najnizszy;
/** Czy kariera jest prowadzona co najmniej na poziomie `p` przez cały czas (od startu, bez obniżania). */
export const calaKarieraNa = (s: StanGry, p: PoziomTrudnosci) => rangaPoziomu(poziomBezObnizenia(s)) >= rangaPoziomu(p);
/** Tryb „jeden zapis” aktywny (Legendarny). */
export const jedenZapisAktywny = (s: StanGry) => !!(s as ZTrudnoscia).trudnoscKariery?.jedenZapis && poziomTrudnosci(s) === "legendarny";
