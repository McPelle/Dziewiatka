// Fakty klubu (z danych gry — NIE zmyślane) + kontekst miejsca: typ miejscowości, samorząd, media lokalne (wymyślone),
// branże regionu. Wszystko, co powstaje w generatorze, opiera się o te fakty, żeby nie było sprzeczności
// (rok założenia, liga, miejscowość, stadion, pojemność).
import STADIONY_JSON from "../../../assets/stadiony.json";
import { nazwaLigi } from "../../data/nazwyLigOficjalne";
import { przydomek } from "../../data/przydomki";
import { BRANZE_REGIONU } from "../region";
import { wojKlubu } from "../regiony";
import type { Klub, StanGry } from "../types";
import { ZPN } from "../zpn";
import { Los } from "./los";
import { stanSwiata } from "./stan";
import { BRANZE_OGOLNE, GAZETY_LOKALNE, MEDIA_KRAJOWE, MEDIA_REGIONALNE, PORTALE_LOKALNE, RADIA_LOKALNE } from "./slowniki";

const STADIONY = STADIONY_JSON as Record<string, { stadion?: string; pojemnosc?: number; pelna?: string; rok?: number }>;

export type TypMiejscowosci = "miasto" | "miasteczko" | "wies";

export interface FaktyKlubu {
  id: string;
  nazwa: string;
  pelnaNazwa?: string;
  miasto: string;
  woj?: string;
  kodZpn?: string;
  poziom: number;
  liga: string;        // pełna nazwa obecnej ligi (jak w grze)
  ligaOgolna: string;  // „klasa A”, „IV liga” — bez sponsorów
  stadion: string;
  pojemnosc: number;
  zalozony?: number;   // tylko gdy znany (fakt publiczny)
  przydomek?: string;  // tylko potwierdzony (data/przydomki.ts) albo nadany przez gracza
  prawdziwy: boolean;
  wlasny: boolean;
  typMiejscowosci: TypMiejscowosci;
  samorzad: string;    // „wójt”, „burmistrz”, „prezydent miasta”
  centralny: boolean;  // klub szczebla centralnego (udokumentowana historia) — bez zmyślonych legend i sezonów
}

/** Ogólna nazwa szczebla z nazwy ligi (bez sponsora i grupy). */
export function ogolnaNazwaLigi(nazwa: string | undefined, poziom: number): string {
  const n = nazwa ?? "";
  if (/ekstraklasa/i.test(n)) return "Ekstraklasa";
  if (/\b1\.\s*liga|\bI liga/i.test(n)) return "I liga";
  if (/\b2\.\s*liga|\bII liga/i.test(n)) return "II liga";
  if (/\b3\.\s*liga|\bIII liga/i.test(n)) return "III liga";
  if (/\bIV liga/i.test(n)) return "IV liga";
  if (/\bV liga/i.test(n)) return "V liga";
  if (/okręgow/i.test(n)) return "klasa okręgowa";
  if (/klasa a\b/i.test(n)) return "klasa A";
  if (/klasa b\b/i.test(n)) return "klasa B";
  if (/klasa c\b/i.test(n)) return "klasa C";
  return ["Ekstraklasa", "I liga", "II liga", "III liga", "IV liga", "klasa okręgowa", "klasa A", "klasa B", "klasa C"][Math.min(8, Math.max(0, poziom - 1))];
}

/** Rok założenia — tylko wiarygodny (dane gry; odrzucamy np. daty lokacji wsi). */
export function rokZalozeniaKlubu(k: Klub, sezon: number): number | undefined {
  const r = k.zalozony ?? STADIONY[k.nazwa]?.rok;
  return r && r >= 1870 && r <= sezon + 1 ? r : undefined;
}

const _duzeMiasta = new WeakMap<object, Set<string>>();
function duzeMiasta(s: StanGry): Set<string> {
  let z = _duzeMiasta.get(s.kluby);
  if (!z) { z = new Set(Object.values(s.kluby).filter((k) => k.poziom <= 3 && !k.wlasny).map((k) => k.miasto)); _duzeMiasta.set(s.kluby, z); }
  return z;
}

export function typMiejscowosci(s: StanGry, k: Klub): TypMiejscowosci {
  if (duzeMiasta(s).has(k.miasto) || k.pojemnosc >= 8000) return k.pojemnosc >= 4000 || k.poziom <= 2 ? "miasto" : "miasteczko";
  if (k.poziom <= 4 || k.pojemnosc >= 1500) return "miasteczko";
  return "wies";
}

export function kodZpnWoj(woj?: string): string | undefined {
  if (!woj) return undefined;
  return Object.values(ZPN).find((z) => z.woj === woj)?.kod;
}

export function faktyKlubu(s: StanGry, k: Klub): FaktyKlubu {
  const liga = s.ligi[k.poziom - 1]?.nazwa;
  const woj = k.woj ?? wojKlubu(k);
  const typ = typMiejscowosci(s, k);
  const st = stanSwiata(s);
  // „centralny” ustalany raz (przy pierwszym zobaczeniu klubu) — awans/spadek nie zmienia potem jego historii
  if (st.meta.centralne[k.id] == null) st.meta.centralne[k.id] = k.prawdziwy && !k.wlasny && k.poziom <= 3 ? 1 : 0;
  return {
    id: k.id, nazwa: k.nazwa, pelnaNazwa: STADIONY[k.nazwa]?.pelna, miasto: k.miasto, woj, kodZpn: kodZpnWoj(woj),
    poziom: k.poziom, liga: nazwaLigi(liga) || liga || "", ligaOgolna: ogolnaNazwaLigi(liga, k.poziom),
    stadion: STADIONY[k.nazwa]?.stadion ?? k.stadion, pojemnosc: STADIONY[k.nazwa]?.pojemnosc ?? k.pojemnosc,
    zalozony: rokZalozeniaKlubu(k, s.sezon), przydomek: k.tozsamosc?.przydomek || przydomek(k.nazwa),
    prawdziwy: !!k.prawdziwy, wlasny: !!k.wlasny, typMiejscowosci: typ,
    samorzad: typ === "miasto" ? "prezydent miasta" : typ === "miasteczko" ? "burmistrz" : "wójt",
    centralny: st.meta.centralne[k.id] === 1,
  };
}

const slug = (t: string) => t.toLowerCase().normalize("NFKD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/[^a-z0-9]+/g, "");

export interface MediaKlubu { gazeta: string; portal: string; radio: string; kibice: string; krajowe?: string }
/** Media piszące o klubie (wymyślone; stałe dla klubu w danej karierze). Szczebel decyduje, kto się nim zajmuje. */
export function mediaKlubu(s: StanGry, f: FaktyKlubu): MediaKlubu {
  const los = new Los(stanSwiata(s).ziarno, "media", f.id);
  const portale = PORTALE_LOKALNE(f.miasto, slug(f.miasto));
  const kibice = los.z([`grupa kibiców w sieci „${f.nazwa} — nasz klub”`, `fanpage „Kibice — ${f.miasto}”`, `forum „Trybuna ${f.nazwa}”`, `profil „${f.nazwa} od kuchni”`]);
  if (f.poziom <= 2) return { gazeta: los.z(MEDIA_KRAJOWE.slice(0, 2)), portal: los.z(MEDIA_KRAJOWE.slice(2, 5)), radio: MEDIA_KRAJOWE[5], kibice, krajowe: los.z(MEDIA_KRAJOWE) };
  if (f.poziom <= 4) return { gazeta: los.z(MEDIA_REGIONALNE.slice(0, 3)), portal: los.z([MEDIA_REGIONALNE[4], ...portale.slice(0, 2)]), radio: MEDIA_REGIONALNE[3], kibice };
  return { gazeta: los.z(GAZETY_LOKALNE), portal: los.z(portale), radio: `${los.z(RADIA_LOKALNE)}`, kibice };
}

/** Branża lokalnego przedsiębiorcy (realia regionu; nowe województwa — branże ogólne). */
export function branzaRegionu(los: Los, f: FaktyKlubu): string {
  const reg = f.kodZpn ? BRANZE_REGIONU[f.kodZpn] : undefined;
  return reg && los.szansa(0.45) ? los.z(reg) : los.z(BRANZE_OGOLNE);
}

/** „100-lecie”, „75-lecie”, „5. rocznica” */
export function nazwaRocznicy(lat: number): string {
  if (lat % 25 === 0 || lat % 10 === 0) return `${lat}-lecie`;
  return `${lat}. rocznica`;
}
