// Napis nad numerem na koszulce (łatka 1.12) — JEDEN moduł dla kariery menedżera i kariery zawodnika:
//  • kreator zawodnika (oba tryby) wybiera, co jest nad numerem: nazwisko / imię / pseudonim / własny napis (np. „J. NOWAK”),
//  • w trakcie kariery zmienia to sam zawodnik (kariera zawodnika) albo menedżer swoim zawodnikom — ta sama funkcja `zmienNapisKoszulki`,
//  • stroje 2D/3D, okno 360° i mecz 3D biorą tekst z `napisNaKoszulce` (wg szczebla, na którym klub gra).
//
// Przepisy 2026/27 (sprawdzone w źródłach; w UI bez źródeł):
//  • UEFA Equipment Regulations, art. 11 (obowiązuje od 1.06.2024; edycja 2026 zatwierdzona 20.05.2026 — treść art. 11 w edycji 2026
//    niepotwierdzona, przyjęto brzmienie z 2024): 11.01 nazwisko i/lub imię albo pseudonim ZATWIERDZONY przez UEFA; 11.02 napis musi
//    odpowiadać nazwisku z listy zawodników; 11.03 na plecach nad numerem; 11.04 alfabet łaciński, jeden kolor; 11.05 bez reklam
//    i elementów ozdobnych; 11.06 litery do 7,5 cm.
//  • Betclic 1./2./3. Liga — Podręcznik marketingowy PZPN 2025/26 art. 6 ust. 13–16: nazwisko nad numerem OBOWIĄZKOWE (WIELKIE litery
//    5,5–7,5 cm, kolor numeru); dopuszczalne imię albo pseudonim. Ekstraklasa — nazwiska obowiązkowe (regulamin strojów Ekstraklasy).
//  • Ligi ZPN (IV liga → klasa C) — uchwała PZPN IX/140 § 11: obowiązkowe tylko ponumerowane koszulki zgodnie z protokołem; nazwisk
//    nikt nie wymaga (klub może grać bez nazwisk — engine/kompletMeczowy/nadruki.ts).
// LUKI (README łatki): żaden z dokumentów nie podaje limitu znaków; limit 14 znaków to założenie gry (czytelność przy literach
// 5,5–7,5 cm na plecach). Procedura zgody PZPN/Ekstraklasy na pseudonim nie jest opisana — w grze: wniosek klubu przyjmowany od ręki,
// gdy napis przejdzie walidację. Inicjał + nazwisko traktujemy jako „imię i nazwisko” w rozumieniu UEFA 11.01.
import type { StanGry, Zawodnik } from "./types";
import { nazwiskoNaKoszulce } from "./generatorBrandinguLig/edycje";
import { nadrukiDruzyny } from "./kompletMeczowy/nadruki";

export type TypNapisu = "nazwisko" | "imie" | "pseudonim" | "wlasny";
export interface NapisKoszulki { typ: TypNapisu; /** pseudonim albo własny napis (dla „nazwisko”/„imie” pusty) */ tekst?: string }
export const TYPY_NAPISU: [TypNapisu, string][] = [["nazwisko", "Nazwisko"], ["imie", "Imię"], ["pseudonim", "Pseudonim"], ["wlasny", "Własny napis"]];
export const MAKS_ZNAKOW_NAPISU = 14;

export type SzczebelNapisu = "uefa" | "ekstraklasa" | "centralny" | "zpn";
export interface ZasadyNapisu {
  szczebel: SzczebelNapisu;
  /** czy na tym szczeblu nazwisko (lub dopuszczony zamiennik) nad numerem jest obowiązkowe */ wymagany: boolean;
  /** dozwolone typy; inne zostaną zastąpione nazwiskiem w meczu */ dozwolone: TypNapisu[];
  /** czy pseudonim/własny napis wymaga zgody organizatora (wniosek klubu) */ zgoda: boolean;
  opis: string;
}

/** Szczebel przepisów o napisie z poziomu ligi (1 = Ekstraklasa) i rodzaju rozgrywek. */
export function szczebelNapisu(poziom: number, o: { uefa?: boolean } = {}): SzczebelNapisu {
  if (o.uefa) return "uefa";
  if (poziom <= 1) return "ekstraklasa";
  if (poziom <= 4) return "centralny";
  return "zpn";
}

export function zasadyNapisu(poziom: number, o: { uefa?: boolean } = {}): ZasadyNapisu {
  const sz = szczebelNapisu(poziom, o);
  if (sz === "uefa") return { szczebel: sz, wymagany: true, dozwolone: ["nazwisko", "imie", "pseudonim", "wlasny"], zgoda: true,
    opis: "Puchary UEFA: nad numerem nazwisko i/lub imię albo pseudonim zatwierdzony przez UEFA — napis musi zgadzać się z listą zawodników (inicjał z nazwiskiem jest w porządku). Litery łacińskie, jeden kolor, bez ozdobników, do 7,5 cm." };
  if (sz === "ekstraklasa") return { szczebel: sz, wymagany: true, dozwolone: ["nazwisko", "imie", "pseudonim", "wlasny"], zgoda: true,
    opis: "Ekstraklasa: napis nad numerem obowiązkowy. Zamiast nazwiska można mieć imię albo pseudonim — klub zgłasza go razem z numerem na cały sezon. Własny napis musi być formą imienia i nazwiska (np. „J. NOWAK”)." };
  if (sz === "centralny") return { szczebel: sz, wymagany: true, dozwolone: ["nazwisko", "imie", "pseudonim", "wlasny"], zgoda: true,
    opis: "Betclic 1., 2. i 3. Liga: nazwisko nad numerem obowiązkowe, WIELKIE litery 5,5–7,5 cm w kolorze numeru. Dopuszczalne imię albo pseudonim (zgłoszenie klubu). Własny napis — tylko jako forma imienia i nazwiska." };
  return { szczebel: sz, wymagany: false, dozwolone: ["nazwisko", "imie", "pseudonim", "wlasny"], zgoda: false,
    opis: "Ligi wojewódzkie i okręgowe: obowiązkowe są tylko ponumerowane koszulki zgodnie z protokołem — nazwisk nikt nie wymaga. Jeśli klub drukuje napisy, możesz mieć dowolny (przyzwoity) napis." };
}

// ——— walidacja treści: bez wulgaryzmów, obelg i haseł politycznych/ideologicznych (UEFA 11.05: bez elementów ozdobnych i reklam) ———
// rdzenie szukane WEWNĄTRZ napisu (wulgaryzmy, obelgi, nienawiść — także w odmianach i sklejone)
const ZAKAZANE_RDZENIE = [
  "kurw", "chuj", "pierdol", "jeba", "jebi", "jebn", "pizd", "skurw", "dziwk", "cwel", "pedal", "spierd", "wypierd", "zajeb", "fuck", "shit", "bitch", "cunt", "nigg",
  "hitler", "nazis", "heil", "stalin", "lenin", "komuch", "konfederac", "putin", "kaczyn", "rydzyk", "jihad", "banderow", "whitepower", "casino", "kasyno", "http",
];
// całe słowa (krótkie — żeby nie blokować zwykłych nazwisk, np. „Nazimek”, „Pisarek”)
const ZAKAZANE_SLOWA = ["huj", "debil", "kretyn", "idiota", "szmata", "frajer", "dick", "fag", "nazi", "ss", "pis", "po", "konfa", "lewica", "platforma", "trump", "biden", "tusk", "allah", "akbar", "isis", "zyd", "zydzi", "ruski", "ukrainiec", "www", "bet", "pl", "com"];
const bezOgonkow = (t: string) => t.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/ł/g, "l").replace(/[0@]/g, "o").replace(/[1!|]/g, "i").replace(/3/g, "e").replace(/4/g, "a").replace(/[5$]/g, "s").replace(/7/g, "t");
/** Litery łacińskie (z polskimi i innymi znakami diakrytycznymi), spacja, kropka, łącznik, apostrof (UEFA 11.04: alfabet łaciński). */
const DOZWOLONE_ZNAKI = /^[A-Za-zÀ-ÖØ-öø-ÿĀ-žḀ-ỿ .'\-]+$/u;

/** Błędy treści napisu (pusta lista = napis do przyjęcia). */
export function walidujTrescNapisu(tekst: string): string[] {
  const b: string[] = [];
  const t = (tekst ?? "").trim().replace(/\s+/g, " ");
  if (t.length < 2) b.push("Napis musi mieć co najmniej 2 znaki.");
  if (t.length > MAKS_ZNAKOW_NAPISU) b.push(`Napis najwyżej ${MAKS_ZNAKOW_NAPISU} znaków (musi zmieścić się nad numerem).`);
  if (t && !DOZWOLONE_ZNAKI.test(t)) b.push("Tylko litery alfabetu łacińskiego, spacja, kropka, łącznik i apostrof — bez cyfr, emotek i symboli.");
  const n = bezOgonkow(t), zwarty = n.replace(/[^a-z0-9]/g, "");
  const slowa = n.split(/[^a-z0-9]+/).filter(Boolean);
  // krótkie rdzenie (pis, zyd, 88, bet) tylko jako całe słowo — długie także wewnątrz
  if (ZAKAZANE_RDZENIE.some((r) => zwarty.includes(r)) || slowa.some((w) => ZAKAZANE_SLOWA.includes(w)))
    b.push("Ten napis jest niedozwolony — na koszulce nie może być wulgaryzmów, obelg, haseł politycznych ani reklam.");
  return b;
}

/** Tekst domyślny dla typu (bez przepisów szczebla). */
function tekstTypu(z: Pick<Zawodnik, "imie" | "nazwisko">, n: NapisKoszulki | undefined): string {
  if (!n || n.typ === "nazwisko") return z.nazwisko;
  if (n.typ === "imie") return z.imie;
  return (n.tekst ?? "").trim() || z.nazwisko;
}

/** Czy własny napis jest formą imienia i nazwiska (wymóg szczebla centralnego i UEFA 11.02 — zgodność z listą zawodników). */
export function zgodnyZNazwiskiem(z: Pick<Zawodnik, "imie" | "nazwisko">, tekst: string): boolean {
  const n = (x: string) => bezOgonkow(x).replace(/[^a-z]/g, " ").split(" ").filter(Boolean);
  const t = n(tekst), naz = n(z.nazwisko), im = n(z.imie);
  if (!t.length) return false;
  const maNazwisko = naz.every((x) => t.includes(x)), maImie = im.every((x) => t.includes(x));
  // dopuszczalne: nazwisko, imię, imię + nazwisko, inicjał(y) + nazwisko, nazwisko + inicjał
  const reszta = t.filter((x) => !naz.includes(x) && !im.includes(x));
  const inicjaly = reszta.every((x) => x.length === 1 && (im.some((i) => i[0] === x) || naz.some((i) => i[0] === x)));
  return (maNazwisko || maImie) && inicjaly;
}

export interface OcenaNapisu { tekst: string; /** co faktycznie trafi na koszulkę (WIELKIE litery) */ naKoszulce: string; dozwolony: boolean; bledy: string[]; uwagi: string[]; zasady: ZasadyNapisu }

/** Ocena wybranego napisu wg szczebla: treść, wymogi przepisów i podpowiedź, co gra wydrukuje. */
export function ocenNapis(z: Pick<Zawodnik, "imie" | "nazwisko">, n: NapisKoszulki | undefined, poziom: number, o: { uefa?: boolean } = {}): OcenaNapisu {
  const zasady = zasadyNapisu(poziom, o);
  const tekst = tekstTypu(z, n);
  const bledy: string[] = [], uwagi: string[] = [];
  if (n && (n.typ === "pseudonim" || n.typ === "wlasny")) bledy.push(...walidujTrescNapisu(n.tekst ?? ""));
  else if (tekst.trim().length > MAKS_ZNAKOW_NAPISU) uwagi.push(`${n?.typ === "imie" ? "Imię" : "Nazwisko"} ma ponad ${MAKS_ZNAKOW_NAPISU} znaków — litery będą węższe.`);
  if (n?.typ === "wlasny" && zasady.szczebel !== "zpn" && !bledy.length && !zgodnyZNazwiskiem(z, n.tekst ?? "")) {
    bledy.push(zasady.szczebel === "uefa"
      ? "W pucharach UEFA napis musi zgadzać się z nazwiskiem z listy zawodników — wybierz nazwisko, imię, pseudonim albo np. inicjał z nazwiskiem."
      : "Na szczeblu centralnym własny napis musi być formą imienia i nazwiska (np. „J. NOWAK”). Inny tekst zgłoś jako pseudonim.");
  }
  if (n?.typ === "pseudonim" && zasady.zgoda && !bledy.length) uwagi.push(zasady.szczebel === "uefa" ? "Pseudonim wymaga zatwierdzenia przez UEFA — klub dołącza go do listy zawodników." : "Klub zgłosi pseudonim organizatorowi razem z numerem na sezon.");
  if (!zasady.wymagany) uwagi.push("W tej lidze napisy nie są obowiązkowe — jeśli klub nie drukuje nazwisk, na plecach będzie sam numer.");
  const dozwolony = !bledy.length;
  const naKoszulce = nazwiskoNaKoszulce(dozwolony ? tekst : z.nazwisko);
  return { tekst, naKoszulce, dozwolony, bledy, uwagi, zasady };
}

/** Napis nad numerem w danym kontekście (mecz, podgląd stroju). `undefined` — klub ZPN bez nazwisk na koszulkach. */
export function napisNaKoszulce(z: Pick<Zawodnik, "imie" | "nazwisko"> & { napisKoszulki?: NapisKoszulki; klubId?: string | null }, ctx: { poziom: number; uefa?: boolean; sezon?: number; nazwaLigi?: string; zawszeNapis?: boolean }): string | undefined {
  if (!ctx.zawszeNapis && !ctx.uefa && ctx.poziom >= 5 && z.klubId && ctx.sezon != null && !nadrukiDruzyny(z.klubId, ctx.sezon, ctx.poziom, ctx.nazwaLigi).nazwiska) return undefined;
  return ocenNapis(z, z.napisKoszulki, ctx.poziom, { uefa: ctx.uefa }).naKoszulce;
}

/** Napis zawodnika w świecie gry (szczebel jego klubu). */
export function napisZawodnika(s: StanGry, z: Zawodnik, o: { uefa?: boolean; zawszeNapis?: boolean } = {}): string | undefined {
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  const poziom = k?.poziom ?? 9;
  return napisNaKoszulce(z, { poziom, uefa: o.uefa, sezon: s.sezon, nazwaLigi: s.ligi[poziom - 1]?.nazwa, zawszeNapis: o.zawszeNapis });
}

/** Zmiana napisu w trakcie kariery — ta sama funkcja dla zawodnika (sam o sobie) i menedżera (dla swoich zawodników). Zwraca błąd albo null. */
export function zmienNapisKoszulki(s: StanGry, zawodnikId: string, n: NapisKoszulki, kto: "zawodnik" | "menedzer"): string | null {
  const z = s.zawodnicy[zawodnikId]; if (!z) return "Nie ma takiego zawodnika.";
  if (kto === "menedzer" && z.klubId !== s.mojKlub) return "Napis możesz zmienić tylko zawodnikom swojego klubu.";
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  const oc = ocenNapis(z, n, k?.poziom ?? 9);
  if (!oc.dozwolony) return oc.bledy.join(" ");
  const nowy: NapisKoszulki = n.typ === "nazwisko" || n.typ === "imie" ? { typ: n.typ } : { typ: n.typ, tekst: (n.tekst ?? "").trim().replace(/\s+/g, " ") };
  if (JSON.stringify(nowy) === JSON.stringify(z.napisKoszulki ?? { typ: "nazwisko" })) return null;
  if (nowy.typ === "nazwisko") delete z.napisKoszulki; else z.napisKoszulki = nowy;
  const zgl = oc.zasady.zgoda && (nowy.typ === "pseudonim" || nowy.typ === "wlasny");
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `👕 ${z.imie} ${z.nazwisko}: nowy napis nad numerem — „${oc.naKoszulce}”${kto === "zawodnik" ? " (Twoja prośba do kierownika drużyny)" : ""}.${zgl ? " Klub zgłosił zmianę organizatorowi rozgrywek — nowe koszulki od najbliższego meczu." : " Nowe nadruki od najbliższego meczu."}` });
  return null;
}

/** Migracja starych zapisów: niepoprawny obiekt napisu → usunięty (nazwisko). Zwraca liczbę poprawionych. */
export function migrujNapisy(s: StanGry): number {
  let n = 0;
  for (const z of Object.values(s.zawodnicy ?? {})) {
    const x = z?.napisKoszulki as NapisKoszulki | undefined; if (!x) continue;
    if (typeof x !== "object" || !TYPY_NAPISU.some(([t]) => t === x.typ) || ((x.typ === "pseudonim" || x.typ === "wlasny") && walidujTrescNapisu(x.tekst ?? "").length)) { delete z.napisKoszulki; n++; }
  }
  return n;
}
