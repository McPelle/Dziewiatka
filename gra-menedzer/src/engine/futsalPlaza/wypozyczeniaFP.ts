// 2.1.22 (d) (sesja 3) — wypożyczenia (uprawnienie czasowe) w futsalu i limit dopisanych na plaży; limity ze WSPÓLNEGO kodu rynku 11 × 11.
// Źródła (tylko w kodzie i README, odczyt 24.12.2026):
// • Regulamin Futsal Ekstraklasy (tekst jednolity 28.08.2024) art. 9.9 — „Uprawnienie czasowe w nowym Klubie przerywa uprawnienie do gry
//   w poprzednim Klubie” (wypożyczenie w futsalu istnieje); art. 9.3 a/ b/ — uprawnienia tylko w okresach transferowych (okna.ts, H33);
//   art. 9.7 e/ — łączący grę z piłką 11-osobową: wyłącznie w terminach 9.3 a/ i b/.
// • Uchwała Zarządu PZPN nr VII/104 z 30.07.2024, art. 4 ust. 3 — łączący grę: w sezonie mecze tylko jednego klubu drugiej dyscypliny
//   (wypożyczeń i przejść w drugiej dyscyplinie nie ma — zgoda.uprawnienie). Uchwała V/82 z 25.05.2017 (status zawodników futsalu) utraciła
//   moc na mocy VII/104 — status i zmiany przynależności w futsalu idą za ogólną uchwałą PZPN o statusie zawodników (VIII/124 ze zm.).
// • Limity liczbowe wypożyczeń krajowych — rynekTransferowy/przepisy.ts (VIII/124 § 26 ust. 4–7: 8 do / 8 z klubu, z jednym klubem 4,
//   do 21 lat poza limitem, amatorzy bez limitu) — stałe i zwolnienie wołane stamtąd, bez kopii.
// • Piłka plażowa 2026 (PZPN II/29 z 19.02.2026) art. 6 ust. 4 — w trakcie sezonu do 3 zawodników spoza klubu (przepisyMeczu.kadraPlazyOk).
// MODEL GRY (README): wypożyczenie tylko dla zawodnika z dyscypliną główną futsal (bez klubu 11-osobowego), w ligach futsalu (nie w letnich
//   turniejach i nie na plaży — sezon plażowy to kilka zjazdów); długość: z okna letniego — na rundę jesienną albo do końca sezonu, z okna
//   zimowego — do końca sezonu (VIII/124 § 26: najwyżej do końca sezonu; FIFA RSTP art. 10: co najmniej do następnego okna); podwypożyczenie
//   zakazane (FIFA RSTP art. 10); udział ofert przejścia, które są wypożyczeniem — 35%, runda albo sezon pół na pół (losFP „wypozyczenieFP”).
//   Limity liczone wśród osób gry (drużyny hali to nazwy, nie kluby świata). Regulamin I/II ligi futsalu (II/25) i zimowe terminy Zarządu FE
//   nie podają osobnych limitów wypożyczeń — luka danych.
import type { StanGry, Zawodnik } from "../types";
import { LIMIT_KRAJOWY, LIMIT_KRAJOWY_PARA, zwolnionyZLimitu117 } from "../rynekTransferowy/przepisy";
import { kadraPlazyOk } from "./przepisyMeczu";
import { oknaLigi, uprawnionyOd } from "./okna";
import { rozgrywki } from "./rozgrywki";
import { glowna } from "./glowna";
import { odczytFP } from "./stan";
import type { LigaFP, OfertaFP, OsobaFP } from "./typy";

export const WYPOZYCZENIA_FP = { udzialOfert: 0.35, naRunde: 0.5 };

/** Liga futsalu z oknami (bez letnich turniejów). */
export const ligaZWypozyczeniami = (kod: string) => { const r = rozgrywki(kod); return r.dysc === "futsal" && r.format === "liga" && kod !== "fLato"; };

/** Koniec wypożyczenia zawartego w dniu `dzis` w lidze `L` (ISO): okno letnie — runda (ostatni mecz jesieni) albo sezon, zimowe — sezon. */
export function koniecWypozyczenia(L: LigaFP, dzis: string, naRunde: boolean): string {
  const ok = oknaLigi(L); const kon = L.terminy[L.terminy.length - 1];
  return naRunde && ok[0] && dzis >= ok[0].od && dzis <= ok[0].do && ok[1] ? ok[1].od : kon;
}

/** Limit wypożyczeń (wspólne stałe 11 × 11: 8 do / 8 z drużyny, 4 między parą, do 21 lat i amatorzy — poza limitem liczbowym). null = OK. */
export function limitWypozyczenFP(s: StanGry, z: Zawodnik, doDruzyny: string, zDruzyny: string): string | null {
  if (z.kontraktTyp === "amator") return null; // jak limitWypozyczenPro: amatorzy bez limitów liczbowych
  const zwolniony = (x: Zawodnik | undefined) => !!x && zwolnionyZLimitu117(s, x, "", false); // krajowo — sam wiek (do 21 lat)
  const st = odczytFP(s); let doMnie = 0, odeMnie = 0, para = 0;
  for (const [zid, o] of Object.entries(st?.osoby ?? {})) {
    const u = o.udzial.futsal; if (zid === z.id || !u?.wypozyczenie) continue;
    const x = s.zawodnicy[zid]; if (x?.kontraktTyp === "amator") continue;
    if (u.druzyna === doDruzyny && u.wypozyczenie.z === zDruzyny) para++;
    if (zwolniony(x)) continue;
    if (u.druzyna === doDruzyny) doMnie++;
    if (u.wypozyczenie.z === zDruzyny) odeMnie++;
  }
  const z21 = zwolniony(z);
  if (!z21 && doMnie >= LIMIT_KRAJOWY) return `Limit wypożyczeń: drużyna ${doDruzyny} ma już ${LIMIT_KRAJOWY} wypożyczonych zawodników starszych niż 21 lat.`;
  if (!z21 && odeMnie >= LIMIT_KRAJOWY) return `Limit wypożyczeń: drużyna ${zDruzyny} wypożyczyła już ${LIMIT_KRAJOWY} zawodników starszych niż 21 lat.`;
  if (para >= LIMIT_KRAJOWY_PARA) return `Limit wypożyczeń: między tymi drużynami najwyżej ${LIMIT_KRAJOWY_PARA} wypożyczenia w jedną stronę.`;
  return null;
}

/** Czy oferta przejścia może być wypożyczeniem: dyscyplina główna futsal, gra w drużynie (nie na wypożyczeniu), liga z oknami, okno otwarte. */
export function wypozyczenieDozwolone(s: StanGry, z: Zawodnik, o: OsobaFP, of: OfertaFP, L: LigaFP, dzis: string): string | null {
  const u = o.udzial.futsal;
  if (of.dysc !== "futsal" || glowna(o) !== "futsal" || (z.klubId && s.kluby[z.klubId])) return "Wypożyczenie w hali — tylko dla zawodnika, którego klubem macierzystym jest drużyna futsalu.";
  if (!u) return "Najpierw drużyna macierzysta w futsalu.";
  if (u.wypozyczenie) return "Jesteś już na wypożyczeniu — dalsze wypożyczenie jest zakazane.";
  if (!ligaZWypozyczeniami(of.ligaKod) || !ligaZWypozyczeniami(u.ligaKey.split("|")[0])) return "W tych rozgrywkach nie ma wypożyczeń.";
  if (uprawnionyOd(L, dzis) !== dzis) return "Wypożyczenie tylko w otwartym oknie uprawnień (Extranet).";
  return limitWypozyczenFP(s, z, of.druzyna, u.druzyna);
}

/** Plaża: po terminie list zawodników (7 dni przed pierwszym zjazdem) — zawodnik dołącza jako dopisany w trakcie sezonu. */
export const poTerminieList = (L: LigaFP, dzis: string) => { const ok = oknaLigi(L)[0]; return L.dysc === "plaza" && !!ok && dzis > ok.do; };
/** Plaża: dopisanie w trakcie sezonu (po terminie list, II/29 art. 6 ust. 4) — limit 3 spoza klubu w drużynie (kadraPlazyOk). null = OK. */
export function dopisaniePlazy(s: StanGry, zid: string, L: LigaFP, druzyna: string, dzis: string): string | null {
  if (!poTerminieList(L, dzis)) return null;
  const st = odczytFP(s); const ilu = Object.values(st?.osoby ?? {}).filter((o) => o.zid !== zid && o.udzial.plaza?.ligaKey === L.key && o.udzial.plaza.druzyna === druzyna && o.udzial.plaza.dopisany).length;
  const w = kadraPlazyOk(0, ilu + 1); return w.ok ? null : `Drużyna ${druzyna} dopisała już w tym sezonie najwięcej zawodników spoza klubu — ${w.powod}.`;
}
