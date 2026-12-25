// Sesja 3 (2.1.19) — przepisy meczowe hali i plaży (lista P122–P150): czyste funkcje + teksty do zakładki „Zasady” (bez źródeł w UI —
// organ, uchwała i artykuł w README). Ten sam kod w 4 karierach.
import type { Dyscyplina } from "./typy";

export interface ZawodnikProtokolu { id: string; wiek: number; rokUr?: number; polak: boolean; ue: boolean; bramkarz?: boolean }
export interface PozycjaPrzepisu { kod: string; dysc: Dyscyplina | "obie"; tresc: string }
export const PRZEPISY_MECZU: PozycjaPrzepisu[] = [];
const dodaj = (p: PozycjaPrzepisu) => { if (!PRZEPISY_MECZU.some((x) => x.kod === p.kod)) PRZEPISY_MECZU.push(p); };

// ——— P122: protokół meczu futsalu — do 14 zawodników (5 + 9 rezerwowych), zmiany lotne bez limitu ———
// Przepisy Gry w Futsal FIFA 2025/26: Przepis 3.1 (najwyżej 5 zawodników na boisku, w tym bramkarz; mecz nie rozpoczyna się / nie jest
// wznawiany, gdy drużyna ma mniej niż 3), 3.2 (zmiany bez limitu, w rozgrywkach oficjalnych najwyżej 9 rezerwowych), 3.4 (zmiany „lotne”
// w strefie zmian, także w czasie gry, bez zgody sędziego; zmieniony zawodnik może wrócić). Regulamin Futsal Ekstraklasy art. 32.4
// (protokół 14 zawodników, pierwszych pięciu rozpoczyna mecz), art. 26.5 (dziewięciu rezerwowych).
export const PROTOKOL = { futsal: { naBoisku: 5, rezerwowiMax: 9, max: 14, min: 3 }, plaza: { naBoisku: 5, rezerwowiMax: 7, max: 12, min: 3 } };
dodaj({ kod: "P122", dysc: "futsal", tresc: "Protokół meczu futsalu: do 14 zawodników — pięciu rozpoczyna mecz, dziewięciu rezerwowych; zmiany lotne bez limitu, w strefie zmian, także w trakcie gry; zmieniony zawodnik może wrócić. Mecz nie rusza, gdy drużyna ma mniej niż trzech zawodników." });

export interface WynikProtokolu { ok: boolean; sklad: string[]; rezerwowi: string[]; bledy: string[] }
/** Sprawdzenie protokołu (liczba zawodników; kolejne przepisy dopisują swoje warunki — P124, P140). */
export interface KontekstProtokolu { kod?: string; sezon?: number }
export function sprawdzProtokol(d: Dyscyplina, lista: ZawodnikProtokolu[], ctx: KontekstProtokolu = {}): WynikProtokolu {
  const P = PROTOKOL[d]; const bledy: string[] = []; const max = P.max - brakMlodziezowcow(d, lista, ctx);
  if (lista.length > max) bledy.push(`za dużo zawodników w protokole (${lista.length} > ${max}${max < P.max ? " — mniej miejsc z powodu braku młodzieżowców" : ""})`);
  if (lista.length < P.min) bledy.push(`za mało zawodników — mecz nie może się rozpocząć (${lista.length} < ${P.min})`);
  for (const w of WARUNKI_PROTOKOLU) { const b = w(d, lista, ctx); if (b) bledy.push(b); }
  return { ok: !bledy.length, sklad: lista.slice(0, P.naBoisku).map((z) => z.id), rezerwowi: lista.slice(P.naBoisku, P.max).map((z) => z.id), bledy };
}
/** Warunki dodatkowe (P124 — obcokrajowcy i młodzieżowcy). */
export const WARUNKI_PROTOKOLU: ((d: Dyscyplina, l: ZawodnikProtokolu[], ctx: KontekstProtokolu) => string | undefined)[] = [];
/** Zmiany lotne: liczba zmian w meczu nie jest ograniczona (Przepis 3.2) — zmiana dozwolona zawsze, gdy zawodnik jest w protokole. */
export const zmianaDozwolona = (d: Dyscyplina, rezerwowi: string[], kto: string) => rezerwowi.includes(kto) && (d === "futsal" || d === "plaza");

// ——— P123: walkower i wycofanie drużyny (futsal) ———
// Regulamin Futsal Ekstraklasy art. 5.6.1 — walkower 0:5 (m.in. niestawienie się lub spóźnienie ponad 15 min, nieuprawniony zawodnik, zejście
// z boiska / mniej niż 3 zawodników, wykluczony nie opuszcza boiska w 2 min, więcej niż 2 zawodników spoza UE w protokole); art. 5.7 — walkower
// obustronny; art. 5.8 — gdy rzeczywisty wynik był korzystniejszy dla drużyny poszkodowanej, wynik zostaje; art. 8 — wycofanie: spadek o dwie
// klasy, nierozegranie 3 meczów z winy klubu — ostatnie miejsce, wykluczenie, spadek o dwie klasy. Uchwała PZPN II/25 z 11.08.2025 (I i II liga):
// art. 19 — walkower 0:5 (wg uchwały IX/140), art. 9 ust. 4 — kara za niestawienie: I liga 5000 zł, II liga 2000 zł, art. 9 ust. 1–3 — wycofanie:
// spadek o jedną klasę, 3 nierozegrane mecze — wykluczenie; mniej niż 50% rozegranych meczów — wyniki anulowane, co najmniej 50% — pozostałe mecze
// walkowerem dla rywali.
export type PowodWalkowera = "niestawienie" | "spoznienie15" | "nieuprawniony" | "mniejNiz3" | "wykluczonyNieZszedl" | "obcokrajowcy";
export const WALKOWER = { wynik: [0, 5] as [number, number], karyNiestawienie: { fI: 5000, fII: 2000 } as Record<string, number> };
dodaj({ kod: "P123", dysc: "futsal", tresc: "Walkower w futsalu: 0:5 — za niestawienie się lub spóźnienie ponad 15 minut, nieuprawnionego zawodnika, mniej niż trzech zawodników, wykluczonego, który nie zszedł w 2 minuty, albo zbyt wielu zawodników spoza UE; gdy wynik na boisku był korzystniejszy dla poszkodowanych — zostaje. Wycofanie z Futsal Ekstraklasy: spadek o dwie klasy; z I i II ligi: o jedną; trzy nierozegrane mecze — wykluczenie. Przy mniej niż połowie rozegranych meczów wyniki drużyny są anulowane, przy co najmniej połowie — pozostałe mecze kończą się walkowerami." });
/** Wynik po walkowerze dla drużyny `winna` (0 = gospodarz, 1 = gość, 2 = obie); `boisko` — wynik rzeczywisty (art. 5.8). */
export function walkowerFutsal(winna: 0 | 1 | 2, boisko?: [number, number]): { ga: number; gb: number; obustronny: boolean } {
  if (winna === 2) return { ga: 0, gb: 0, obustronny: true };
  const w: [number, number] = winna === 0 ? [0, 5] : [5, 0];
  if (boisko) { const poszk = winna === 0 ? 1 : 0; const roz = (x: [number, number]) => (poszk === 0 ? x[0] - x[1] : x[1] - x[0]); if (roz(boisko) > roz(w)) return { ga: boisko[0], gb: boisko[1], obustronny: false }; }
  return { ga: w[0], gb: w[1], obustronny: false };
}
/** Skutki wycofania drużyny z ligi. */
export function wycofanieFutsal(kod: string, rozegrane: number, wszystkie: number, nierozegraneZWiny = 0) {
  const spadek = kod === "fEkstra" ? 2 : 1; const wykluczenie = nierozegraneZWiny >= 3;
  return { spadekKlas: spadek, wykluczenie, wyniki: kod === "fEkstra" ? "ostatnie miejsce" : rozegrane < wszystkie / 2 ? "anulowane" : "pozostałe mecze walkowerem", kara: WALKOWER.karyNiestawienie[kod] ?? 0 };
}

// ——— P124: limity obcokrajowców i młodzieżowców ———
// Futsal Ekstraklasa (regulamin art. 9.11, 32.6, 32.7): rejestracja obcokrajowców bez limitu, w protokole i na boisku jednocześnie najwyżej 2 spoza
// UE; w protokole co najmniej 2 młodzieżowców (obywatel Polski, który w roku zakończenia sezonu kończy 21 lat lub mniej), brak — mniej rezerwowych.
// I i II liga (PZPN II/25 art. 10 ust. 8–9): najwyżej 2 spoza UE w protokole; I liga — 2 młodzieżowców (2026/27: urodzeni w 2006 i później).
// Ekstraliga futsalu kobiet (regulamin 2021/22 i następne): 1 zawodniczka spoza UE w protokole. Piłka plażowa 2026 (PZPN II/29 art. 6 ust. 5, 7, 9):
// 1 zawodnik spoza UE w protokole, co najmniej 3 Polaków na boisku przez cały mecz (inaczej — gra nieuprawnionego), w Ekstraklasie M i MP M —
// 3 młodzieżowców w protokole (obywatele Polski kończący w roku rozgrywek 22 lata lub mniej: 2026 — urodzeni w 2004 i później), brak — mniejsza kadra.
export const LIMITY_PROTOKOLU: Record<string, { spozaUE: number; mlodziezowcy: number; wiekMlodziezowca: number; polakowNaBoisku?: number }> = {
  fEkstra: { spozaUE: 2, mlodziezowcy: 2, wiekMlodziezowca: 21 }, fI: { spozaUE: 2, mlodziezowcy: 2, wiekMlodziezowca: 21 }, fII: { spozaUE: 2, mlodziezowcy: 0, wiekMlodziezowca: 21 },
  ekstraligaK: { spozaUE: 1, mlodziezowcy: 0, wiekMlodziezowca: 21 }, pEkstra: { spozaUE: 1, mlodziezowcy: 3, wiekMlodziezowca: 22, polakowNaBoisku: 3 }, pI: { spozaUE: 1, mlodziezowcy: 0, wiekMlodziezowca: 22, polakowNaBoisku: 3 },
};
/** Młodzieżowiec: Polak kończący w roku zakończenia sezonu (futsal: R+1; plaża: rok rozgrywek) najwyżej `wiek` lat. */
export function mlodziezowiec(z: ZawodnikProtokolu, ctx: KontekstProtokolu, d: Dyscyplina): boolean {
  const L = LIMITY_PROTOKOLU[ctx.kod ?? ""]; if (!L || !z.polak || ctx.sezon === undefined) return false;
  const rokKonca = d === "futsal" ? ctx.sezon + 1 : ctx.sezon; const ur = z.rokUr ?? rokKonca - z.wiek; return rokKonca - ur <= L.wiekMlodziezowca;
}
export function brakMlodziezowcow(d: Dyscyplina, l: ZawodnikProtokolu[], ctx: KontekstProtokolu): number {
  const L = LIMITY_PROTOKOLU[ctx.kod ?? ""]; if (!L?.mlodziezowcy) return 0; return Math.max(0, L.mlodziezowcy - l.filter((z) => mlodziezowiec(z, ctx, d)).length);
}
WARUNKI_PROTOKOLU.push((_d, l, ctx) => { const L = LIMITY_PROTOKOLU[ctx.kod ?? ""]; if (!L) return undefined; const n = l.filter((z) => !z.ue).length; return n > L.spozaUE ? `za dużo zawodników spoza UE w protokole (${n} > ${L.spozaUE})${ctx.kod?.startsWith("f") ? " — walkower 0:5" : ""}` : undefined; });
/** Plaża: co najmniej 3 Polaków na boisku przez cały mecz. */
export function polacyNaBoisku(kod: string, naBoisku: ZawodnikProtokolu[]): { ok: boolean; powod?: string } {
  const L = LIMITY_PROTOKOLU[kod]; if (!L?.polakowNaBoisku) return { ok: true }; const n = naBoisku.filter((z) => z.polak).length;
  return n >= L.polakowNaBoisku ? { ok: true } : { ok: false, powod: `na boisku tylko ${n} Polaków (wymagane ${L.polakowNaBoisku}) — jak gra nieuprawnionego zawodnika` };
}
dodaj({ kod: "P124", dysc: "obie", tresc: "Obcokrajowcy i młodzieżowcy: w futsalu w protokole najwyżej 2 zawodników spoza UE (kobiety — 1); w Futsal Ekstraklasie i I lidze co najmniej 2 młodzieżowców (Polak, który w roku zakończenia sezonu kończy najwyżej 21 lat) — za każdego brakującego jedno miejsce rezerwowego mniej. Na plaży: 1 zawodnik spoza UE w protokole, przez cały mecz co najmniej 3 Polaków na boisku, w Ekstraklasie 3 młodzieżowców (najwyżej 22 lata w roku rozgrywek)." });

// ——— P125: uprawnienie do gry w futsalu w Extranecie ———
// Regulamin Futsal Ekstraklasy art. 9.6 — wnioski o uprawnienie wyłącznie przez Extranet; art. 9.3 — okno letnie do ostatniego piątku przed
// rundą jesienną, do godziny 16:00; art. 9.13.1 — orzeczenie lekarskie ważne najwyżej 12 miesięcy. Uchwała PZPN II/25 art. 10 ust. 1–3
// (Extranet), ust. 10–11 (trener lub kierownik drużyny potwierdza pisemnie aktualne badania przed każdym meczem), art. 16 ust. 3 — sprawozdanie
// sędziego w Extranecie w ciągu 12 godzin. Okna — okna.ts (H33).
import { oknaLigi } from "./okna";
import type { LigaFP } from "./typy";
export const EXTRANET = { godzinaGraniczna: 16, badaniaMiesiecy: 12, sprawozdanieGodzin: 12 };
dodaj({ kod: "P125", dysc: "futsal", tresc: "Uprawnienie do gry w futsalu: wniosek tylko przez Extranet, w oknie rejestracyjnym — w ostatnim dniu okna (piątek przed rundą) do godziny 16:00. Badania lekarskie ważne najwyżej 12 miesięcy; przed każdym meczem trener lub kierownik drużyny potwierdza aktualne badania. Sprawozdanie sędziego trafia do Extranetu w ciągu 12 godzin." });
/** Czy wniosek złożony w dniu `data` o godzinie `godz` mieści się w oknie (z granicą 16:00 w ostatnim dniu okna). */
export function wniosekWTerminie(L: LigaFP, data: string, godz: number): boolean {
  return oknaLigi(L).some((o) => data >= o.od && (data < o.do || (data === o.do && (L.dysc !== "futsal" || godz < EXTRANET.godzinaGraniczna))));
}
/** Badania ważne w dniu meczu (data badań + 12 miesięcy). */
export function badaniaWazne(dataBadan: string, dataMeczu: string): boolean {
  const [y, m, d] = dataBadan.split("-").map(Number); const k = new Date(y, m - 1 + EXTRANET.badaniaMiesiecy, d); const iso = `${k.getFullYear()}-${String(k.getMonth() + 1).padStart(2, "0")}-${String(k.getDate()).padStart(2, "0")}`;
  return dataMeczu < iso;
}

// ——— P126: wiek juniora w seniorskim futsalu ———
// Regulamin Futsal Ekstraklasy art. 9.14–9.15: małoletni grają w rozgrywkach seniorskich od 16. roku życia; wyjątkowo od 15 lat — za pisemną
// zgodą rodziców (opiekunów) i z pozytywną opinią przychodni sportowo-lekarskiej (lekarza specjalisty medycyny sportowej). Ekstraliga futsalu
// kobiet (regulamin 2021/22 i następne, art. 12 ust. 9) — tak samo: od 16, wyjątkowo od 15. Piłka plażowa 2026 (II/29) — regulamin nie określa
// wieku minimalnego (w grze: jak w futsalu — model, opis w README).
export const WIEK_SENIORA = { od: 16, wyjatkowoOd: 15 };
dodaj({ kod: "P126", dysc: "obie", tresc: "Junior w rozgrywkach seniorskich: od 16 lat; wyjątkowo 15-latek — za pisemną zgodą rodziców i z pozytywną opinią lekarza medycyny sportowej. Młodszy junior gra tylko w rozgrywkach młodzieżowych." });
export function juniorMozeGracSeniorow(wiek: number, zgodaRodzicow = false, opiniaLekarza = false): { moze: boolean; powod: string } {
  if (wiek >= WIEK_SENIORA.od) return { moze: true, powod: "16 lat lub więcej" };
  if (wiek >= WIEK_SENIORA.wyjatkowoOd) return zgodaRodzicow && opiniaLekarza ? { moze: true, powod: "15 lat — zgoda rodziców i opinia lekarza sportowego" } : { moze: false, powod: `15 lat — potrzebna ${!zgodaRodzicow ? "pisemna zgoda rodziców" : ""}${!zgodaRodzicow && !opiniaLekarza ? " i " : ""}${!opiniaLekarza ? "opinia lekarza medycyny sportowej" : ""}` };
  return { moze: false, powod: "poniżej 15 lat — tylko rozgrywki młodzieżowe" };
}

// ——— P127: protesty i odwołania ———
// Regulamin Futsal Ekstraklasy art. 16: protest w ciągu 48 godzin, e-mailem z kopią do przeciwnika; termin w dzień świąteczny — do 12:00 następnego
// dnia roboczego; kaucja 500 zł, zwracana po uwzględnieniu protestu; protest spóźniony albo bez kaucji — nierozpatrywany. Uchwała PZPN II/25
// art. 20: 48 godzin, kaucja 500 zł, odwołanie do Najwyższej Komisji Odwoławczej PZPN w ciągu 3 dni. Piłka plażowa 2026 (II/29 art. 16):
// protest pisemny do Komisji Technicznej turnieju w ciągu 2 godzin po meczu, kaucja 500 zł; decyzje sędziego (faktyczne) nie podlegają protestowi;
// decyzja Komisji Technicznej jest ostateczna.
export const PROTESTY = { futsal: { godzin: 48, kaucja: 500, odwolanieDni: 3, organOdwolawczy: "Najwyższa Komisja Odwoławcza PZPN" }, plaza: { godzin: 2, kaucja: 500, odwolanieDni: 0, organ: "Komisja Techniczna turnieju" } };
dodaj({ kod: "P127", dysc: "obie", tresc: "Protesty: w futsalu w ciągu 48 godzin od meczu (kopia do rywala), kaucja 500 zł zwracana po uwzględnieniu; spóźniony albo bez kaucji — nierozpatrywany; od decyzji odwołanie w 3 dni. Na plaży — pisemnie do Komisji Technicznej w ciągu 2 godzin po meczu, kaucja 500 zł, decyzja ostateczna. Decyzji sędziego o faktach nie można oprotestować." });
export interface ProtestFP { dysc: Dyscyplina; godzinPoMeczu: number; kaucja: boolean; decyzjaSedziego?: boolean; zasadny: boolean; swieto?: boolean }
export function rozpatrzProtest(p: ProtestFP): { rozpatrzony: boolean; uwzgledniony: boolean; kaucjaZwrot: boolean; odwolanie: boolean; powod: string } {
  const P = PROTESTY[p.dysc]; const limit = p.dysc === "futsal" && p.swieto ? P.godzin + 12 : P.godzin; const nie = (powod: string) => ({ rozpatrzony: false, uwzgledniony: false, kaucjaZwrot: false, odwolanie: false, powod });
  if (p.godzinPoMeczu > limit) return nie(`po terminie (${P.godzin} h)`);
  if (!p.kaucja) return nie("brak kaucji 500 zł");
  if (p.dysc === "plaza" && p.decyzjaSedziego) return nie("decyzja sędziego nie podlega protestowi");
  return { rozpatrzony: true, uwzgledniony: p.zasadny, kaucjaZwrot: p.zasadny, odwolanie: p.dysc === "futsal", powod: p.zasadny ? "protest uwzględniony" : "protest oddalony" };
}

// ——— P128: Fair Play i ranking kartek ———
// Regulamin Futsal Ekstraklasy art. 18 — kluby przestrzegają zasad Fair Play; kryteria tabeli (art. 5.2) NIE zawierają klasyfikacji Fair Play,
// osobnego Pucharu Fair Play w regulaminach PZPN futsalu i plaży nie znaleziono. MODEL GRY (README): klasyfikacja kartek osoby w sezonie
// (żółta 1 pkt, czerwona 3 pkt) — tylko informacja w zakładce, bez wpływu na tabelę.
export const FAIR_PLAY = { zolta: 1, czerwona: 3 };
dodaj({ kod: "P128", dysc: "obie", tresc: "Fair Play: kluby mają przestrzegać zasad fair play, ale kolejność w tabeli nie zależy od kartek. Gra prowadzi własną klasyfikację kartek (żółta 1 pkt, czerwona 3 pkt) — tylko informacyjnie." });
export const punktyFairPlay = (zolte: number, czerwone: number) => zolte * FAIR_PLAY.zolta + czerwone * FAIR_PLAY.czerwona;

// ——— P131: bezpieczeństwo meczu — próg imprezy masowej ———
// Ustawa z 20.03.2009 o bezpieczeństwie imprez masowych (t.j. Dz.U. 2023 poz. 616), art. 3 pkt 3: masowa impreza sportowa — co najmniej 1000 miejsc
// udostępnionych na stadionie, innym obiekcie niebędącym budynkiem lub terenie otwartym; w hali sportowej lub innym budynku — co najmniej 300
// miejsc; art. 3 pkt 1 — ustawy nie stosuje się m.in. do zawodów sportowych dzieci i młodzieży, osób niepełnosprawnych i imprez w szkołach.
export const IMPREZA_MASOWA = { hala: 300, otwarte: 1000 };
dodaj({ kod: "P131", dysc: "obie", tresc: "Bezpieczeństwo: mecz w hali, na który udostępniono co najmniej 300 miejsc, jest masową imprezą sportową (na otwartej arenie plażowej — od 1000 miejsc) — organizator musi spełnić wymogi ustawy o bezpieczeństwie imprez masowych. Nie dotyczy to zawodów dzieci i młodzieży." });
export function imprezaMasowa(dysc: Dyscyplina, udostepnioneMiejsca: number, mlodziezowe = false): { masowa: boolean; prog: number; powod: string } {
  const prog = dysc === "futsal" ? IMPREZA_MASOWA.hala : IMPREZA_MASOWA.otwarte;
  if (mlodziezowe) return { masowa: false, prog, powod: "zawody dzieci i młodzieży — poza ustawą" };
  return udostepnioneMiejsca >= prog ? { masowa: true, prog, powod: `${udostepnioneMiejsca} miejsc ≥ ${prog} — masowa impreza sportowa` } : { masowa: false, prog, powod: `${udostepnioneMiejsca} miejsc < ${prog} — nie jest imprezą masową` };
}

// ——— P132: ubezpieczenie NNW i urazy w hali i na plaży ———
// Piłka plażowa 2026 (PZPN II/29 art. 6 ust. 6): zawodnik musi mieć ważny dokument tożsamości i ubezpieczenie NNW — inaczej nie zostaje dopuszczony
// do turnieju; art. 14 ust. 3 — drużyna ma ubezpieczenie od wszystkich ryzyk udziału. Regulamin Futsal Ekstraklasy art. 22.4 — klub ma polisę
// obejmującą wszystkie ryzyka udziału w rozgrywkach, gospodarz — OC organizatora; osobnego wymogu NNW zawodnika w futsalu nie znaleziono.
// Gra: uraz z hali i plaży to ten sam uraz zawodnika (z.uraz — wspólny dla piłki 11-osobowej, nadajUraz z urazy.ts) + dziennik urazów
// drugiej dyscypliny w zakładce. MODEL GRY: NNW na plaży zapewnia drużyna (zgłoszenie zawodnika = polisa).
export const UBEZPIECZENIE = { plaza: { nnwZawodnika: true, dokument: true }, futsal: { polisaKlubu: true, ocGospodarza: true, nnwZawodnika: false } };
dodaj({ kod: "P132", dysc: "obie", tresc: "Ubezpieczenie: na plaży zawodnik bez ważnego dokumentu tożsamości i ubezpieczenia NNW nie zostaje dopuszczony do turnieju; w futsalu klub ma polisę od wszystkich ryzyk udziału w lidze, a gospodarz — OC organizatora. Uraz z hali lub plaży to ten sam uraz, który wyklucza z gry w piłkę 11-osobową." });
export function dopuszczenieNaPlaze(dokument: boolean, nnw: boolean): { ok: boolean; powod: string } {
  if (!dokument) return { ok: false, powod: "brak ważnego dokumentu tożsamości" }; if (!nnw) return { ok: false, powod: "brak ubezpieczenia NNW" }; return { ok: true, powod: "dokument i NNW w porządku" };
}

// ——— P133: rozstrzygnięcie meczu pucharowego — dogrywka i rzuty karne ———
// Przepisy Gry w Futsal FIFA 2025/26, Przepis 10.2 — dogrywka: dwie równe części, każda najwyżej 5 minut (regulamin rozgrywek ustala długość);
// faule akumulowane z drugiej połowy przechodzą na dogrywkę (Przepis 13); w dogrywce bez time-outów (7.3); Przepis 10.3 — rzuty karne: po 5 na
// drużynę, potem do pierwszej różnicy. Puchar Polski w futsalu (PZPN II/29 z 11.08.2025): mecz jednorazowy — remis → dogrywka 2 × 5 min → karne;
// dwumecz 1/2 i finału — punkty, bilans, dogrywka 2 × 5, karne. Superpuchar (II/24 art. 6) — bez dogrywki od razu karne. Plaża (Przepisy Gry
// w Piłkę Nożną Plażową FIFA 2024/25, Przepis 10.2–10.3): dogrywka jedna część do 3 minut, potem karne (5 + nagła śmierć).
export const ROZSTRZYGNIECIE = { futsal: { dogrywka: [5, 5], karne: 5, timeoutWDogrywce: false, fauleZDrugiejPolowy: true }, plaza: { dogrywka: [3], karne: 5 } };
dodaj({ kod: "P133", dysc: "obie", tresc: "Mecz pucharowy bez zwycięzcy: w futsalu dogrywka 2 × 5 minut (faule akumulowane z drugiej połowy liczą się dalej, w dogrywce nie ma time-outów), potem rzuty karne — po 5, a dalej do pierwszej różnicy. W Superpucharze od razu karne. Na plaży dogrywka trwa 3 minuty, potem karne." });
export const czasDogrywki = (d: Dyscyplina) => ROZSTRZYGNIECIE[d].dogrywka.reduce((a, b) => a + b, 0);

// ——— P134: kary finansowe i dyscyplinarne sekcji ———
// Kwoty z regulaminów: niestawienie się — I liga futsalu 5000 zł, II liga 2000 zł (PZPN II/25 art. 9 ust. 4); plaża — walkower 0:5 i 1000 zł
// (PZPN II/29 z 19.02.2026 art. 12 ust. 1), wycofanie z Ekstraklasy / 1 Ligi / Pucharu — 2000 zł (art. 12 ust. 1a), z MP, MMP U-21, MP kobiet —
// 5000 zł (art. 12 ust. 1b); licencja — 100–5000 zł albo 1–5 pkt ujemnych (Przepisy Licencyjne futsalu, PZPN V/85); kaucja protestu 500 zł
// (Regulamin FE art. 16, II/25 art. 20, II/29 art. 16); Futsal Ekstraklasa — wycofanie: spadek o dwie klasy i sankcje finansowe (art. 8).
// Plaża — trzecia jednoczesna czerwona kartka w drużynie: przerwanie meczu i walkower 0:5 (II/29 art. 10 ust. 6). Kary za kartki zawodników —
// rozwoj / dzien (2.0.6, uproszczone — README „Luki”).
/** 2.1.26 (H26) — plaża: kto wykonuje rzut wolny i rzut karny. Beach Soccer Laws of the Game 2024/25 (FIFA, w mocy od 4.11.2024), Przepis 13.2:
 *  „If the offence was a foul, the player who was fouled must take the kick, unless this player has been seriously injured, in which case it
 *  must be taken by the substitute who replaces the fouled player. If the offence was not a foul, e.g. handball, the free kick may be taken by
 *  any player or substitute”; Przepis 14.1 — to samo przy rzucie karnym; Przepis 13.2 — wykonanie przez kolegę wskazanego zawodnika: napomnienie
 *  i rzut wolny dla broniących. Wcześniejszych wydań przepisów nie sprawdzano (od kiedy reguła obowiązuje — niezweryfikowane). Futsal — reguły
 *  nie ma (FIFA Futsal Laws 2025/26, Przepis 13: wykonuje dowolny zawodnik). */
export const WYKONAWCA_RZUTU_PLAZA = { przepis: "Beach Soccer Laws 2024/25, Przepis 13.2 i 14.1", faulowany: true, zmiennikGdyUraz: true } as const;
/** Wykonawca rzutu wolnego / karnego po przewinieniu: plaża i faul — sfaulowany (przy poważnym urazie jego zmiennik); inaczej — dowolny (undefined). */
export function wykonawcaRzutu(dysc: Dyscyplina, faul: boolean, faulowany: string, zmiennik?: string, uraz = false): string | undefined {
  if (dysc !== "plaza" || !faul) return undefined; return uraz ? zmiennik : faulowany;
}

export const KARY_SEKCJI: { kod: string; dysc: Dyscyplina; opis: string; zl?: number; zlZakres?: [number, number]; pkt?: [number, number]; skutek?: string }[] = [
  { kod: "niestawienie-fI", dysc: "futsal", opis: "niestawienie się na mecz — I liga futsalu", zl: 5000, skutek: "walkower 0:5" },
  { kod: "niestawienie-fII", dysc: "futsal", opis: "niestawienie się na mecz — II liga futsalu", zl: 2000, skutek: "walkower 0:5" },
  { kod: "licencja", dysc: "futsal", opis: "niespełnione kryterium licencyjne", zlZakres: [100, 5000], pkt: [1, 5] },
  { kod: "wycofanie-fEkstra", dysc: "futsal", opis: "wycofanie z Futsal Ekstraklasy", skutek: "spadek o dwie klasy, sankcje finansowe" },
  { kod: "niestawienie-plaza", dysc: "plaza", opis: "nieusprawiedliwione niestawienie się na plaży", zl: 1000, skutek: "walkower 0:5" },
  { kod: "wycofanie-plaza", dysc: "plaza", opis: "wycofanie z Ekstraklasy, 1 Ligi albo Pucharu (plaża)", zl: 2000, skutek: "wykluczenie z rozgrywek" },
  { kod: "wycofanie-mp-plaza", dysc: "plaza", opis: "wycofanie z MP, MMP U-21 albo MP kobiet (plaża)", zl: 5000, skutek: "wykluczenie" },
  { kod: "trzecia-czerwona-plaza", dysc: "plaza", opis: "trzecia jednoczesna czerwona kartka w drużynie", skutek: "przerwanie meczu, walkower 0:5" },
];
dodaj({ kod: "P134", dysc: "obie", tresc: "Kary dla drużyn: niestawienie się na mecz — walkower 0:5 i kara (I liga futsalu 5000 zł, II liga 2000 zł, plaża 1000 zł); wycofanie z rozgrywek plażowych — 2000 zł, z mistrzostw — 5000 zł; niespełnione kryterium licencyjne — 100–5000 zł albo 1–5 punktów ujemnych. Na plaży trzecia czerwona kartka w drużynie naraz przerywa mecz — walkower." });
export const karaSekcji = (kod: string) => KARY_SEKCJI.find((k) => k.kod === kod);

// ——— P135: kolejność wykonawców rzutów karnych ———
// Przepisy Gry w Futsal FIFA 2025/26 i w Piłkę Nożną Plażową FIFA 2024/25, Przepis 10.3: uprawnieni wszyscy zawodnicy i rezerwowi, poza
// kontuzjowanymi, którzy opuścili boisko, i wykluczonymi na koniec meczu / dogrywki; każdy uprawniony wykonuje rzut, zanim ktokolwiek wykona drugi;
// drużyna z większą liczbą uprawnionych może zmniejszyć ich liczbę do liczby rywala; po 5 rzutów, potem do pierwszej różnicy.
// MODEL GRY: kolejność wewnątrz drużyny — wg skuteczności (ocena wykonawcy), bramkarz na końcu.
export interface WykonawcaFP { id: string; ocena: number; bramkarz?: boolean; wykluczony?: boolean; kontuzjowany?: boolean }
dodaj({ kod: "P135", dysc: "obie", tresc: "Rzuty karne: strzelać mogą wszyscy zawodnicy i rezerwowi z protokołu poza wykluczonymi i kontuzjowanymi; każdy musi wykonać rzut, zanim ktoś strzeli drugi raz; drużyna z większą liczbą uprawnionych zmniejsza ją do liczby rywala. Po pięć rzutów, dalej do pierwszej różnicy." });
export function kolejnoscKarnych(a: WykonawcaFP[], b: WykonawcaFP[], rzutow: number): { a: string[]; b: string[]; uprawnionych: number } {
  const upr = (l: WykonawcaFP[]) => l.filter((x) => !x.wykluczony && !x.kontuzjowany).sort((x, y) => Number(!!x.bramkarz) - Number(!!y.bramkarz) || y.ocena - x.ocena);
  const A = upr(a), B = upr(b); const n = Math.min(A.length, B.length); const kol = (l: WykonawcaFP[]) => Array.from({ length: rzutow }, (_, i) => l.slice(0, n)[i % n]?.id ?? "");
  return { a: kol(A), b: kol(B), uprawnionych: n };
}

// ——— P129: czerwona kartka w futsalu ———
// Przepisy Gry w Futsal FIFA (Law 3 „Players and substitutes sent off”): rezerwowy może zastąpić wykluczonego i wejść po dwóch pełnych
// minutach gry od wykluczenia, chyba że wcześniej padnie gol: 5 na 4 i gola strzela drużyna w przewadze — czwórka uzupełnia do pięciu;
// obie drużyny w trójkę lub czwórkę — liczebność bez zmian; 5 na 3 albo 4 na 3 — trójka może zwiększyć skład tylko o jednego; gola
// strzela drużyna w mniejszej liczbie — gra toczy się bez zmiany liczebności. Wykluczony zawodnik nie wraca do gry.
dodaj({ kod: "P129", dysc: "futsal", tresc: "Czerwona kartka w futsalu: wykluczony zawodnik nie wraca, a drużyna gra w osłabieniu dwie pełne minuty — wcześniej uzupełnia skład tylko wtedy, gdy straci gola od drużyny w przewadze (przy 5 na 3 lub 4 na 3 tylko o jednego zawodnika). Gol przy równej liczbie zawodników albo gol drużyny w osłabieniu nie zmienia liczebności." });
/** P129: liczebność po golu w czasie osłabienia (FIFA Futsal Law 3). `strzelaja`/`traca` — zawodnicy na boisku drużyny, która strzeliła,
 *  i drużyny, która straciła; wynik — liczebność obu po wznowieniu (czas 2 minut uzupełnia skład osobno). */
export function poGoluWOslabieniu(strzelaja: number, traca: number): { strzelaja: number; traca: number } {
  if (strzelaja <= traca) return { strzelaja, traca };          // równa liczba (3–4) albo gol drużyny w mniejszej liczbie — bez zmian
  return { strzelaja, traca: Math.min(5, traca + 1) };           // 5 na 4 → 5 na 5; 5 na 3 / 4 na 3 → tylko o jednego
}

// ——— P137: czerwona kartka na plaży ———
// Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepis 3.8 — wykluczonego zastępuje rezerwowy po 2 minutach czystej gry (wcześniej, gdy
// przeciwnik zdobędzie gola w przewadze — zasady jak w futsalu); wykluczenie w przerwie albo przed dogrywką — drużyna zaczyna kolejną część
// w osłabieniu. Regulamin Rozgrywek Piłki Plażowej 2026 (PZPN II/29) art. 10 ust. 5 — 2 minuty gry w osłabieniu; art. 10 ust. 6 — trzecia
// jednoczesna czerwona kartka w drużynie: przerwanie meczu i walkower 0:5. Wpływ na wynik — od 2.1.16 (liga.ts: CZERWONA_FP, los „czerwona”).
dodaj({ kod: "P137", dysc: "plaza", tresc: "Czerwona kartka na plaży: wykluczony zawodnik nie wraca, a drużyna po 2 minutach gry w osłabieniu (albo po straconym golu) uzupełnia skład rezerwowym. Gdy drużyna ma jednocześnie trzech wykluczonych, mecz zostaje przerwany — walkower 0:5." });
export function czerwonePlaza(jednoczesnieWykluczonych: number): { przerwany: boolean; walkower?: [number, number]; naBoisku: number } {
  if (jednoczesnieWykluczonych >= 3) return { przerwany: true, walkower: [0, 5], naBoisku: 5 - jednoczesnieWykluczonych };
  return { przerwany: false, naBoisku: 5 - jednoczesnieWykluczonych };
}
/** Uzupełnienie składu: po 2 min albo po golu rywala (Przepis 3.8). */
export const uzupelnienie = (sekundOdKartki: number, golRywala: boolean) => golRywala || sekundOdKartki >= 120;

// ——— P139: pogoda na plaży — opis w Zasadach (logika: nawierzchnia.ts → pogodaPlazy, burzaPrzeklada; dzień: dzien.ts → rozegrajLigi) ———
// Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepis 5 (sędzia może mecz przerwać lub zakończyć) i 7.5 (przerwy na napój). Próg przełożenia
// (przerwa ponad 30 minut) i termin zaległego meczu — MODEL GRY (README).
dodaj({ kod: "P139", dysc: "plaza", tresc: "Pogoda na plaży: o tym, czy da się grać, decydują sędziowie — burza przerywa mecz, który wznawia się po jej przejściu. Gdy burza nie mija przez ponad pół godziny, mecze zjazdu tego dnia zostają przełożone na następny dzień zjazdu (po ostatnim dniu zjazdu — na kolejny zjazd); w nowym terminie burza już tylko przerywa grę. W upale regulamin może dać przerwę na napój do 1 minuty w każdej tercji." });

// ——— P140: protokół meczu plażowego ———
// Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepis 3.1–3.2: 5 zawodników (w tym bramkarz), mecz nie rusza przy mniej niż 3; zmiany bez
// limitu, w rozgrywkach oficjalnych najwyżej 7 rezerwowych (12). Regulamin Rozgrywek Piłki Plażowej 2026 (PZPN II/29): art. 6 ust. 8 — w protokole
// 3–12 zawodników i 4 osoby towarzyszące; ust. 10 — protokół 45 minut przed meczem; ust. 3–4 — kadra zgłoszona do 24 zawodników, w trakcie sezonu
// do 3 spoza klubu (oraz młodzież klubu) w limicie 24; ust. 12 — mecz nie rozpoczyna się ani nie jest kontynuowany przy mniej niż 3 zawodnikach.
export const KADRA_PLAZY = { kadraMax: 24, dopisaniSpozaKlubu: 3, osobTowarzyszacych: 4, protokolMinutPrzed: 45 };
dodaj({ kod: "P140", dysc: "plaza", tresc: "Protokół meczu plażowego: od 3 do 12 zawodników (5 na boisku, do 7 rezerwowych) i 4 osoby towarzyszące, oddany 45 minut przed meczem; zmiany bez limitu. Kadra drużyny na sezon — do 24 zawodników, w trakcie sezonu można dopisać najwyżej 3 spoza klubu." });
export function kadraPlazyOk(zgloszonych: number, dopisanychSpozaKlubu: number): { ok: boolean; powod: string } {
  if (zgloszonych > KADRA_PLAZY.kadraMax) return { ok: false, powod: `kadra ponad ${KADRA_PLAZY.kadraMax}` };
  if (dopisanychSpozaKlubu > KADRA_PLAZY.dopisaniSpozaKlubu) return { ok: false, powod: `w sezonie najwyżej ${KADRA_PLAZY.dopisaniSpozaKlubu} zawodników spoza klubu` };
  return { ok: true, powod: "kadra zgodna z regulaminem" };
}

// ——— P141: zgłoszenia na plaży i letnie okno ———
// Regulamin Rozgrywek Piłki Plażowej 2026 (PZPN II/29): art. 5 ust. 4 — zgłoszenia drużyn: Ekstraklasa mężczyzn do 22.03.2026, pozostałe
// rozgrywki do 18.05.2026; art. 5 ust. 5 — listy zawodników najpóźniej 7 dni przed rozpoczęciem rozgrywek; art. 5 ust. 3 — wpisowe (Ekstraklasa M
// 1000 zł, I liga 500 zł); art. 6 ust. 4 — w trakcie sezonu do 3 zawodników spoza klubu. Uprawnienie zawodnika w drużynie — okna.ts (H33):
// zgłoszenie po terminie działa od pierwszego zjazdu ≥ 7 dni później. Sposób składania list (Extranet czy pisemnie) — regulamin 2026 nie przesądza
// w zebranych źródłach (niezweryfikowane); w grze — „lista zawodników” bez nazwy systemu. MODEL: sezony od 2027 — te same dni i miesiące.
export const ZGLOSZENIA_PLAZY = { pEkstra: "03-22", inne: "05-18", listaDniPrzed: 7 };
dodaj({ kod: "P141", dysc: "plaza", tresc: "Zgłoszenia na plaży: drużyny Ekstraklasy zgłaszają się do 22 marca, pozostałe — do 18 maja; listy zawodników najpóźniej 7 dni przed rozpoczęciem rozgrywek, a w trakcie sezonu można dopisać najwyżej 3 zawodników spoza klubu. Zawodnik zgłoszony później gra od kolejnego zjazdu." });
export const terminZgloszeniaPlazy = (kod: string, R: number) => `${R}-${kod === "pEkstra" ? ZGLOSZENIA_PLAZY.pEkstra : ZGLOSZENIA_PLAZY.inne}`;

// ——— P142: przewrotki i nożyce (plaża) ———
// Przepisy Gry w Piłkę Nożną Plażową FIFA 2024/25, Przepis 12: „przewrotki i nożyce są nieodłączną częścią piłki plażowej i ich wykonanie musi
// być chronione” — przeszkadzanie w nich jest karane. Statystyka goli z przewrotki / nożyc — dzien.ts (los „golePlazaFP”, model udziału).
dodaj({ kod: "P142", dysc: "plaza", tresc: "Przewrotki i nożyce są nieodłączną częścią piłki plażowej — przeszkadzanie w ich wykonaniu jest karane. Gole z przewrotki i nożyc liczą się w statystykach osobno." });

// ——— P143: walkower i niestawienie się drużyny (plaża) ———
// Regulamin Rozgrywek Piłki Plażowej 2026 (PZPN II/29): art. 7 — walkower 0:5 (wg uchwały IX/140); art. 12 ust. 1 — nieusprawiedliwione
// niestawienie się: walkower 0:5 i 1000 zł; art. 12 ust. 1a–1b — wycofanie: wykluczenie i 2000 zł / 5000 zł; zawodnik gra w jednej drużynie
// w sezonie (gra w drugiej — walkower 0:5); art. 10 ust. 6 — trzecia jednoczesna czerwona — przerwanie, 0:5; brak 3 Polaków na boisku (art. 6
// ust. 7) — jak gra nieuprawnionego. Walkower w tabeli plażowej liczony jak zwycięstwo w czasie regulaminowym (3 pkt — art. 8 ust. 1; model
// zapisu: 5:0 bez dogrywki).
export type PowodWalkoweraPlazy = "niestawienie" | "nieuprawniony" | "druga-druzyna" | "trzecia-czerwona" | "mniej-niz-3-polakow";
dodaj({ kod: "P143", dysc: "plaza", tresc: "Walkower na plaży: 0:5 — za niestawienie się (do tego 1000 zł kary), nieuprawnionego zawodnika, grę zawodnika w drugiej drużynie w sezonie, mniej niż trzech Polaków na boisku albo trzecią czerwoną kartkę naraz. Zwycięzca walkowerem dostaje 3 punkty." });
export function walkowerPlaza(winna: 0 | 1, powod: PowodWalkoweraPlazy): { ga: number; gb: number; kara: number; punktyZwyciezcy: number } {
  const [ga, gb] = winna === 0 ? [0, 5] : [5, 0]; return { ga, gb, kara: powod === "niestawienie" ? 1000 : 0, punktyZwyciezcy: 3 };
}

// ——— P145: sędziowie plażowi — opis w Zasadach; wpisy w relacji (relacja.ts) z obsady (sedziowie.ts, H27) ———
dodaj({ kod: "P145", dysc: "plaza", tresc: "Sędziowie na plaży: mecz prowadzi dwóch sędziów, pomagają im trzeci sędzia (pilnuje m.in. strefy zmian) i mierzący czas; ich decyzje widać w relacji meczu." });

// ——— P147: doping — zasady wspólne z piłką 11-osobową (engine/antydoping) ———
dodaj({ kod: "P147", dysc: "obie", tresc: "Doping: w futsalu i na plaży obowiązują te same przepisy co w piłce 11-osobowej (Polska Agencja Antydopingowa). Kara za doping umyślny to 4 lata dyskwalifikacji, w pozostałych przypadkach 2 lata — i obejmuje wszystkie dyscypliny: piłkę, futsal i plażę." });
