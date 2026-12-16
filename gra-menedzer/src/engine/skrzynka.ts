// Skrzynka wiadomości — jedna stała limitu i ochrona WAŻNYCH wiadomości.
//
// Dawniej każdy moduł przycinał s.wiadomosci do 60 na własną rękę (≈25 plików). Przejście sezonu w Ekstraklasie dodaje
// ~78 wiadomości naraz, więc najstarsze z nich — nagroda za miejsce, ocena zarządu, gala, Superpuchar, wyjaśnienia
// awansów — wypadały, zanim gracz je zobaczył. Teraz:
//  • LIMIT_WIADOMOSCI — limit zwykłych wiadomości (jedna stała dla całej gry);
//  • ważne wiadomości (flaga `wazna` albo rozpoznane po treści) nie liczą się do limitu zwykłych i mają własny limit;
//  • dodatkowo trafiają do archiwum `s.wiadomosciWazne` (odporne na przycięcie listy przez moduł, który robi to po staremu),
//    a Pulpit przypina świeże ważne wiadomości nad skrzynką (`przypieteWiadomosci`).
// Moduł-liść: importuje tylko typy.
import type { StanGry, Wiadomosc } from "./types";

/** Limit zwykłych wiadomości w skrzynce. */
export const LIMIT_WIADOMOSCI = 60;
/** Limit ważnych wiadomości (w skrzynce ponad zwykłe i w archiwum ważnych). */
export const LIMIT_WAZNYCH = 40;
/** Przez ile kolejek od nadejścia ważna wiadomość jest przypięta na Pulpicie. */
export const PRZYPIETE_KOLEJEK = 2;

// Rozpoznawanie ważnych wiadomości po treści (wiadomości dodawane bez flagi — stare moduły, surowe unshift).
// Tylko sprawy klubu gracza i kariery: wynik sezonu, cel i ocena zarządu, pieniądze za miejsce, kończące się kontrakty,
// Superpuchar, gala (podsumowanie i nagrody dla Twojego klubu), awanse i spadki (z wyjaśnieniami), licencja, zwolnienie.
const WAZNE: RegExp[] = [
  /^Nagroda za \d+\. miejsce/u, /\bnagrod[aęy] za (miejsce|zajęte|awans|mistrz)/iu, /premi[aię] za (miejsce|awans|mistrz|utrzymanie)/iu,
  /^(✅ )?Cel zarządu/u, /^Zarząd (rozczarowany|zadowolony|zachwycony)/u, /Cel zarządu: /u, /długofalowy cel/iu, /Awans ponad plan zarządu/u, /* r8: także „📉 Spadek przekreśla długofalowy cel…”, „⌛ Długofalowy cel „…” nieosiągnięty” */ /\bocen[aęy] (zarządu|pracy trenera)/iu,
  /Kontrakt kończy się po tym sezonie/u,
  /Superpuchar/u, /^🎤 Gala/u,
  /\b(awans do|awansują także|prawo awansu|miejsce rezerw|uzupełnienie wolnych miejsc|reorganizacj)/iu,
  /\b(zostałeś zwolniony|przedłuż(ył|enie) (Twój )?kontrakt|oferta pracy dla Ciebie)/iu,
  /\blicencj[aię] (na sezon|odmówion|przyznan|dla klubu)/iu,
  /^🏆 .*(Mistrz Polski|mistrzostwo|Puchar Polski|Superpuchar)/u,
];
// Ważne, gdy dotyczą klubu gracza (nagrody gali, nagłówki o spadku/awansie, trofea).
const WAZNE_MOJ: RegExp[] = [/Gala/u, /\b(spada|spadek|awans|mistrz|utrzym|zdobywa|trofeum|puchar)/iu];

/** Czy wiadomość jest ważna (flaga albo treść; z `s` — także sprawy klubu gracza po jego nazwie). */
export function waznaWiadomosc(w: Wiadomosc, s?: StanGry): boolean {
  if (w.wazna != null) return w.wazna;
  if (WAZNE.some((r) => r.test(w.tekst))) return true;
  const moj = s?.kluby[s.mojKlub]?.nazwa;
  return !!moj && w.tekst.includes(moj) && WAZNE_MOJ.some((r) => r.test(w.tekst));
}

const klucz = (w: Wiadomosc) => `${w.sezon}|${w.kolejka}|${w.tekst.slice(0, 80)}`;

/** Zapisz ważne wiadomości z listy w archiwum ważnych (bez duplikatów, najnowsze pierwsze). */
export function zabezpieczWazne(s: StanGry, lista: Wiadomosc[] = s.wiadomosci): void {
  const nowe = lista.filter((w) => waznaWiadomosc(w, s));
  if (!nowe.length) return;
  const arch = (s.wiadomosciWazne ??= []);
  const znane = new Set(arch.map(klucz));
  const dodaj = nowe.filter((w) => !znane.has(klucz(w)));
  if (!dodaj.length) return;
  // archiwum trzyma porządek od najnowszych: nowe (już w kolejności skrzynki) przed starszymi
  const wynik = [...dodaj, ...arch];
  wynik.sort((a, b) => b.sezon - a.sezon || b.kolejka - a.kolejka);
  s.wiadomosciWazne = wynik.slice(0, LIMIT_WAZNYCH);
}

/** Przytnij skrzynkę: najnowsze LIMIT_WIADOMOSCI zwykłych + najnowsze LIMIT_WAZNYCH ważnych (porządek zachowany). */
export function przytnijSkrzynke(s: StanGry): void {
  const l = s.wiadomosci;
  if (!l || l.length <= LIMIT_WIADOMOSCI) return;
  zabezpieczWazne(s, l);
  let zw = 0, wa = 0;
  const out: Wiadomosc[] = [];
  for (const w of l) {
    if (waznaWiadomosc(w, s)) { if (wa++ < LIMIT_WAZNYCH) out.push(w); }
    else if (zw++ < LIMIT_WIADOMOSCI) out.push(w);
  }
  if (out.length !== l.length) s.wiadomosci = out;
}

/** Dodaj wiadomość na górę skrzynki i przytnij (wspólna droga dla wszystkich modułów). */
export function dodajWiadomosc(s: StanGry, tekst: string, wazna?: boolean): void {
  const w: Wiadomosc = { sezon: s.sezon, kolejka: s.kolejka, tekst };
  if (wazna != null) w.wazna = wazna;
  s.wiadomosci.unshift(w);
  if (waznaWiadomosc(w, s)) zabezpieczWazne(s, [w]);
  przytnijSkrzynke(s);
}

/** Świeże ważne wiadomości (ten sezon, ostatnie PRZYPIETE_KOLEJEK kolejek) spoza `pomin` najnowszych pozycji skrzynki —
 *  do przypięcia na Pulpicie (np. po przejściu sezonu, gdy dziesiątki wiadomości zasłaniają nagrodę i ocenę zarządu). */
export function przypieteWiadomosci(s: StanGry, pomin = 12, ile = 8): Wiadomosc[] {
  zabezpieczWazne(s);
  const widoczne = new Set(s.wiadomosci.slice(0, pomin).map(klucz));
  return (s.wiadomosciWazne ?? [])
    // świeże: z tego sezonu (ostatnie kolejki) albo z przejścia sezonu (wysłane jeszcze z numerem starego sezonu), dopóki
    // nowy sezon nie rozegrał PRZYPIETE_KOLEJEK kolejek
    .filter((w) => (w.sezon === s.sezon ? s.kolejka - w.kolejka <= PRZYPIETE_KOLEJEK : w.sezon === s.sezon - 1 && s.kolejka <= PRZYPIETE_KOLEJEK) && !widoczne.has(klucz(w)))
    .slice(0, ile);
}

// ——— kariera zawodnika: ta sama skrzynka, inny adresat ———
// Wiadomości o decyzjach zarządu, finansach, sponsorach, budowach i pracy trenera trafiają do osoby, która decyduje
// (menedżer albo — w karierze zawodnika — trener AI i zarząd klubu). Zawodnik widzi resztę: mecze, urazy, kadrę,
// pogodę, sprzęt, nagrody, media i życie drużyny. Jedna skrzynka, jeden filtr — PARYTET_TRYBOW.md.
const TYLKO_DECYDUJACY: RegExp[] = [
  /\b(budżet|kasa klubu|zarząd (ocenia|oczekuje|przyznał|obciął)|cel zarządu|sponsor\w*|umow\w+ sponsorsk|przetarg|budow\w+|licencj\w+ (klubu|na sezon)|bilet\w*|frekwencj\w+ i wpływy)/iu,
  /\b(Twój kontrakt|przedłuż\w+ (Twój )?kontrakt|oferta pracy|zostałeś zwolniony|kurs licencyjn|zatrudnij|zwolnij)/iu,
  /^(💰|🏗|💼|📑|🧾|📌)/u,
  /(decyzj\w+ zarządu|wójt|burmistrz|włodar\w+|interpelac\w+|radn[ayi]\s|^🗓 Tydzień w klubie)/iu, // sprawy gminy i zarządu — decyduje klub
];
/** Skrzynka kariery zawodnika: wiadomości klubu bez spraw osoby decydującej, plus wszystkie wiadomości o zawodniku. */
export function wiadomosciZawodnika(s: StanGry, zid: string, ile = 40): Wiadomosc[] {
  const z = s.zawodnicy[zid]; const kto = z ? `${z.imie} ${z.nazwisko}`.trim() : "";
  return s.wiadomosci.filter((w) => (kto && w.tekst.includes(kto)) || !TYLKO_DECYDUJACY.some((r) => r.test(w.tekst))).slice(0, ile);
}
/** Wiadomości o osobie (imię i nazwisko w treści) — do raportu dnia i dziennika kariery zawodnika. */
export function wiadomosciOOsobie(s: StanGry, zid: string, lista: Wiadomosc[] = s.wiadomosci): Wiadomosc[] {
  const z = s.zawodnicy[zid]; if (!z) return [];
  const kto = `${z.imie} ${z.nazwisko}`.trim(), kr = `${(z.imie ?? "")[0] ?? ""}. ${z.nazwisko}`;
  return lista.filter((w) => w.tekst.includes(kto) || w.tekst.includes(kr));
}
