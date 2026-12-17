// Łatka 1.19 C — zmiana koszulki przy krwawiącej ranie. Czysta logika (bez three.js), wspólna dla kariery menedżera, kariery
// zawodnika i kadr: mecz na żywo (meczNaZywo) pyta tylko te funkcje, scena 3D czyta zapisany wynik (m.koszulkiZapasowe).
//
// Przepisy (tylko w komentarzu, w grze bez źródeł):
//  • IFAB, Przepis 5.3 — sędzia dopilnowuje, by zawodnik krwawiący z rany opuścił boisko; wraca na znak sędziego, który musi
//    się upewnić, że krwawienie ustało i NA STROJU NIE MA KRWI (koszulka/spodenki z krwią — do wymiany).
//  • IFAB, Przepis 4 — obowiązkowy ubiór; numer na koszulce wymagany regulaminami rozgrywek (UEFA, PZPN — numery na plecach;
//    w ligach ZPN numery bez nazwisk). Zapasowa koszulka musi mieć ten sam kolor i numer zgłoszony w protokole.
//  • Praktyka: kierownik sprzętu w Ekstraklasie, 1. Lidze, pucharach UEFA i kadrach ma komplet zapasowych koszulek z numerem
//    i nazwiskiem; w 2.–3. Lidze zapasowa bywa bez nazwiska; w IV lidze i niżej zapasowa jest „czysta” — numer nakleja się
//    z taśmy (biała albo czarna, kontrast do koszulki), czasem dopisuje markerem.
// Deterministyczne: hasz klucza meczu i osoby (bez losowania, bez przesuwania strumienia RNG meczu).
import { h32, jasnosc } from "./wspolne";

export type RodzajRany = "luk" | "nos" | "glowa" | "warga" | "kolano";
export type KoszulkaZapasowa = "pelna" | "bezNazwiska" | "numerTasma";
export interface ZmianaKoszulki {
  id: string; sd: "dom" | "gosc"; min: number; /** minuta powrotu na boisko */ wraca: number;
  rana: RodzajRany; koszulka: KoszulkaZapasowa; /** numer zgłoszony w protokole (ten sam co na pierwszej koszulce) */ numer: number;
  /** kolor taśmy numeru (kontrast do koszulki) — tylko przy „numerTasma” */ kolorTasmy: string | null;
  /** opatrunek widoczny w 3D: opaska na głowie / plaster na łuku / tampon w nosie */ opatrunek: "opaska" | "plaster" | "tampon" | null;
  /** zakrwawione spodenki też do wymiany (rzadko) */ spodenki: boolean;
}

const u = (k: string) => (h32(k) % 100000) / 100000;
/** Szansa na krwawiącą ranę w danej minucie meczu dla jednej drużyny (zderzenie głowami, łokieć, korki) — ok. 1 mecz na 14. */
export const KREW_NA_MINUTE = 0.0004;

/** Czy w tej minucie (klucz meczu + minuta + drużyna) ktoś krwawi — hasz, bez losowania. */
export function czyKrwawiacaRana(klucz: string): boolean { return u(`krew|${klucz}`) < KREW_NA_MINUTE; }

/** Zapasowa koszulka wg szczebla i organizatora: komplet z nazwiskiem (centralne szczeble, UEFA, kadry), bez nazwiska (2.–3. Liga),
 *  czysta z numerem z taśmy (IV liga i niżej, część klubów 3. Ligi). */
export function koszulkaZapasowa(o: { poziom: number; organizator?: string; klucz: string }): KoszulkaZapasowa {
  if (o.organizator === "UEFA" || o.organizator === "FIFA" || o.poziom <= 2) return "pelna";
  const x = u(`zapas|${o.klucz}`);
  if (o.poziom === 3) return x < 0.85 ? "bezNazwiska" : "numerTasma";
  if (o.poziom === 4) return x < 0.5 ? "bezNazwiska" : "numerTasma";
  return "numerTasma";
}

/** Kolor taśmy numeru: kontrast do koszulki (jasna koszulka → czarna taśma). */
export const kolorTasmyNumeru = (koszulka: string) => (jasnosc(koszulka) > 0.55 ? "#151515" : "#f4f4f4");

/** Pełna decyzja o zmianie koszulki (zawodnik, rana, zapasowa, czas poza boiskiem, opatrunek). */
export function zmianaKoszulki(o: { id: string; sd: "dom" | "gosc"; min: number; numer: number; poziom: number; organizator?: string; koszulka: string; klucz: string; klubId: string }): ZmianaKoszulki {
  const r = u(`rana|${o.klucz}|${o.id}`);
  const rana: RodzajRany = r < 0.34 ? "luk" : r < 0.56 ? "glowa" : r < 0.74 ? "nos" : r < 0.9 ? "warga" : "kolano";
  const koszulka = koszulkaZapasowa({ poziom: o.poziom, organizator: o.organizator, klucz: `${o.klubId}|${o.klucz}` });
  // poza boiskiem: opatrzenie + przebranie przy linii — 2–4 min (dłużej bez kompletu: taśma na plecach)
  const poza = 2 + Math.floor(u(`poza|${o.klucz}|${o.id}`) * 2) + (koszulka === "numerTasma" ? 1 : 0);
  const opatrunek = rana === "glowa" ? "opaska" : rana === "luk" ? "plaster" : rana === "nos" ? "tampon" : null;
  return { id: o.id, sd: o.sd, min: o.min, wraca: o.min + poza, rana, koszulka, numer: o.numer, kolorTasmy: koszulka === "numerTasma" ? kolorTasmyNumeru(o.koszulka) : null,
    opatrunek, spodenki: u(`spod|${o.klucz}|${o.id}`) < 0.12 };
}

const RANA_TXT: Record<RodzajRany, string> = { luk: "rozcięty łuk brwiowy", glowa: "rozcięta głowa po zderzeniu", nos: "krew z nosa", warga: "rozcięta warga", kolano: "zdarte do krwi kolano" };
/** Komentarz przy zejściu (bez źródeł). */
export function tekstZejsciaKrew(nazwisko: string, z: ZmianaKoszulki): string {
  return `🩸 ${nazwisko} krwawi — ${RANA_TXT[z.rana]}. Sędzia odsyła go za linię: wróci, gdy krew przestanie lecieć, a na stroju nie będzie śladów krwi.`;
}
/** Komentarz przy powrocie (zapasowa koszulka). */
export function tekstPowrotuKrew(nazwisko: string, z: ZmianaKoszulki): string {
  const op = z.opatrunek === "opaska" ? " z opaską na głowie" : z.opatrunek === "plaster" ? " z plastrem na łuku" : z.opatrunek === "tampon" ? " z tamponem w nosie" : "";
  const k = z.koszulka === "pelna" ? `w zapasowej koszulce z numerem ${z.numer}` : z.koszulka === "bezNazwiska" ? `w zapasowej koszulce z numerem ${z.numer}, bez nazwiska` : `w czystej zapasowej koszulce — numer ${z.numer} naklejony z taśmy`;
  return `↩️ ${nazwisko} wraca${op} ${k}${z.spodenki ? " i w nowych spodenkach" : ""}. Sędzia sprawdził strój przy linii.`;
}
/** Zgodność z przepisami: powrót dopiero po wymianie zakrwawionej koszulki, numer ten sam co w protokole. */
export function zmianaZgodna(z: ZmianaKoszulki, numerProtokolu: number): boolean { return z.wraca > z.min && z.numer === numerProtokolu && (z.koszulka !== "numerTasma" || !!z.kolorTasmy); }
