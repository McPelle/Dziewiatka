// UMOWY NA PIŁKI (decyzja gracza 30.12): jeden organizator — jedna marka na czas umowy. Ekstraklasa osobno; 1.–3. liga — jedna umowa; każdy
// związek wojewódzki — jedna na swoje ligi (IV liga → C klasa), puchary, superpuchar, podokręgi i futsal wojewódzki (Mazowsze naprawdę ma dwie:
// IV–V liga i klasy niższe); PZPN — hala (1.–2. liga, puchar, superpuchar) i plaża. Końce umów ze źródeł: 1.–3. liga do 2028/29, hala PZPN do 2030,
// Mazowsze IV–V liga 2025–2028, Małopolska trzy sezony; nieznane — typowe trzy lata (model). Po końcu: przedłużenie albo nowa marka i nowy
// wzór. Deterministyczne i bez granicy lat — nic do zapisu, stare kariery działają.
import { PRODUCENT_NA_MARKE, type ProducentPilki } from "./marki";
import type { WzorPilki } from "./katalog";

export interface UmowaPilki { klucz: string; producent: ProducentPilki; /** pierwszy sezon (rok startu) */ od: number; /** ostatni sezon umowy */ do: number; /** która z kolei zmiana marki (0 — umowa z 2026/27) */ zmiana: number; /** która z kolei umowa */ nr: number }
/** Ostatni sezon (rok startu) dzisiejszej umowy — tylko potwierdzone. */
const KONIEC: Record<string, number> = { centralne: 2028, "hala:pzpn": 2029, "zpn:MAZ": 2027, "zpn:MZPN": 2028 };
/** STS Puchar Polski i Superpuchar Polski: jedna umowa z innym dostawcą niż ligi centralne (decyzja gracza 30.12) — rozłączne grona, nigdy się nie pokryją. */
const PUCHAROWI = new Set<string>(["jako", "macron", "erima", "redbox", "keeza"]);
const PRODUCENCI = Object.keys(PRODUCENT_NA_MARKE).sort() as ProducentPilki[];
/** Wzory do nowych umów związków: przesunięcie o tę samą liczbę zachowuje różnicę ligi, pucharu i superpucharu. */
const WZORY_UMOW: WzorPilki[] = ["fale", "smigla", "pierscienie", "platki", "szewrony", "warstwy", "luski", "plaster", "szyb", "fasety", "blyskawice", "splot", "koronka", "parzenica", "arlekin", "wstegi", "korona", "cyklon", "odlamki", "wiatrak"];
const fnv = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } h ^= h >>> 15; h = Math.imul(h, 2246822519); return (h ^ (h >>> 13)) >>> 0; };

/** Klucz umowy dla piłki z katalogu (null — organizator spoza Polski: UEFA, FIFA…). */
export function kluczUmowy(idPilki: string, zpn?: string): string | null {
  const z = zpn || /^zpn:([^:]+):/.exec(idPilki)?.[1];
  if (z) return idPilki === "cyklonMaz" ? "zpn:MAZ:nizsze" : `zpn:${z}`;
  if (idPilki === "ekstraklasa") return "ekstraklasa"; if (/^[123]liga$/.test(idPilki)) return "centralne"; if (idPilki === "futsal:1") return "hala:ekstraklasa";
  return idPilki.startsWith("futsal:") ? "hala:pzpn" : idPilki.startsWith("plaza:") ? "plaza:pzpn" : /^(pp|ppfinal|sp)$/.test(idPilki) ? "puchary:pzpn" : null;
}
const PAM = new Map<string, UmowaPilki>();
/** Umowa obowiązująca w sezonie (rok startu). `dzis` — producent z 2026/27 (katalog). */
export function umowaPilki(klucz: string, dzis: ProducentPilki, sezon: number): UmowaPilki {
  const k = `${klucz}|${dzis}|${sezon}`, p = PAM.get(k); if (p) return p;
  let u: UmowaPilki = { klucz, producent: dzis, od: 2026, do: KONIEC[klucz] ?? 2027 + (fnv(`koniec|${klucz}`) % 3), zmiana: 0, nr: 0 };
  while (u.do < sezon) { const h = fnv(`przetarg|${klucz}|${u.do}`), nowa = h % 100 >= 55, inni = PRODUCENCI.filter((x) => x !== u.producent && (klucz === "puchary:pzpn" ? PUCHAROWI.has(x) : klucz === "ekstraklasa" || klucz === "centralne" ? !PUCHAROWI.has(x) : true));
    u = { klucz, producent: nowa ? inni[fnv(`marka|${klucz}|${u.do}`) % inni.length] : u.producent, od: u.do + 1, do: u.do + 3 + ((h >>> 8) % 2), zmiana: u.zmiana + (nowa ? 1 : 0), nr: u.nr + 1 }; }
  if (PAM.size > 4000) PAM.clear(); PAM.set(k, u); return u;
}
/** Kadry (decyzja gracza 30.12): każdy turniej ma własną umowę na tę edycję, zawartą przy wyborze gospodarza. Stroną jest organizator — piłki na
 *  turniej finałowy dostarcza wyłącznie on (regulaminy UEFA: EURO 2026–28 art. 50.03, U-19 i Liga Narodów art. 46.03, futsal EURO art. 34.03).
 *  Rozgrywki bez gospodarza (eliminacje, Liga Narodów) — umowa organizatora na cztery lata. Na piłce tylko znak rozgrywek, organizatora
 *  i producenta, żadnych reklam (IFAB, Przepis 2). `znanaDo` — do tego roku prawdziwy dostawca. */
export function dostawcaKadr(o: { klucz: string; org: string; rok: number; gosp: string[]; dzis?: ProducentPilki; znanaDo: number }): ProducentPilki {
  if (o.dzis && o.rok <= o.znanaDo) return o.dzis;
  const k = o.gosp.length ? `turniej|${o.klucz}|${o.rok}|${o.gosp.join("-")}` : `organizator|${o.org}|${Math.floor((o.rok - 2027) / 4)}`;
  return PRODUCENCI[fnv(k) % PRODUCENCI.length];
}
/** Wzór po zmianie marki (ta sama umowa — ten sam wzór). */
export const wzorUmowy = (w: WzorPilki, zmiana: number): WzorPilki => { const i = WZORY_UMOW.indexOf(w); return !zmiana || i < 0 ? w : WZORY_UMOW[(i + zmiana * 7) % WZORY_UMOW.length]; };
