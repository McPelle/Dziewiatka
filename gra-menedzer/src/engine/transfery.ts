import { ligaKlubuZawodnika } from "./sezon";
import type { ZapisyUmowy } from "./kontrakty/zapisy";
import { opisZapisow, ustawZapisy, zapisyOczekiwane } from "./kontrakty/zapisy";
import { zlMies } from "./przepisyKadrowe/pensje"; // punkt 43 (#19): pensje w zł/mies.
import { rozmowaKontraktowa, type DaneKontraktu, type ScenaKontraktu } from "./generatorRozmow/kontrakty";
import { zakazTransferow } from "./wydzialGier";
import { dataGry } from "./extranet";
import { dopKlubu, narzKlubu, narzOsoby, dopOsoby, zZe, bierOsoby, imieINazwisko } from "./odmiana";
import { narodowoscKraju } from "../data/narodowosci";
// Transfery rozłożone w czasie (dni kalendarza), z realiami polskiego futbolu:
// oferta → odpowiedź klubu po 1–3 dniach (akceptacja / kontra / odmowa / konkurencja) → negocjacje z zawodnikiem lub agentem
// (pensja, długość, premia za podpis, premie za gole i występy, klauzula, obiecana rola) → badania medyczne →
// rejestracja w Extranecie PZPN → zawodnik w klubie. Dodatkowo: ekwiwalent za wyszkolenie (U-23), umowa wstępna
// z zawodnikiem, któremu wygasa kontrakt (wolny transfer latem), wypożyczenia z opcją / obowiązkiem wykupu, obserwowani.
import { los, losInt, szansa, wybierz, zl, odm } from "./losuj";
import { cenaWywolawcza, ekwiwalentPZPN, latDoKonca, negocjujTransfer, oknoOtwarte, premiaPodpisu, wypozyczDoSiebie, zadaniePlacowe, type OfertaTransferu } from "./sezon";
import { koniecUmowy, przejscieDoKlubu } from "./swiat";
import { zmienTypOstatniego } from "./rejestrTransferow";
import { wiekMinimalny } from "./skauting";
import { typLigi } from "./regulyZpn";
import { PROG_PRESJI_ZARZADU, potrzebaSprzedazy } from "./przepisyTransferowe/sprzedaz";
import { deklaracjaWazna, losAI, presjaPlotek, profilAgenta, prowizjaAgentaDla, stylNegocjacji, zgodaNaZmiane } from "./generatorRynku";
import type { StanGry, Zawodnik } from "./types";
import { wynikBadan } from "./przepisyTransferowe/badania";
import { UDZIAL_ROLI, umowaZaMeczDostepna, ustawUmoweZaMecz } from "./lista2Reszta/zaMecz";
import { korektaOceny, nastawienieDoRozmow, poPrzedluzeniu, reakcjaNaPropozycje } from "./poprawkiGracza/przedluzenie";
import { czTer } from "./audyt2026/rodzaj";
import { ocenaWarunkow } from "./kontrakty/warunki";
import { WIEK_KONTRAKTU, walidujWarunki } from "./kontrakty/przepisy";
import { klauzulaKwota } from "./rynekTransferowy/wycena";
import { przytnijSkrzynke } from "./skrzynka";
import { realizujWstepnaInnegoKlubu, zapiszUmoweWstepna } from "./przepisyTransferowe/umowaWstepna";
import { wpisPlatformy } from "./przepisyTransferowe/agenci";
import { ekwiwalentKrajowy } from "./przepisyTransferowe/szkolenie";
import { zastosujKontrakt } from "./kontrakty/oferty";
import { typUmowyKlubu } from "./kontrakty/przepisy";
import { wiescK } from "./kontrakty/stan";
import { poZmianieKlubu } from "./kontrakty/haki";
import { cenaKlubuAI, progKontryAI, progZawodnika, rundyKlubuAI, rundyZawodnika, szansaKonkurencji, zadaniaZawodnika } from "./trudnosc/haki";

export type EtapNeg = "klub" | "zawodnik" | "medyczne" | "rejestracja" | "zakonczona" | "zerwana";
export type Rola = "kluczowy" | "rotacja" | "rezerwowy" | "perspektywa";
export const ROLA_NAZWA: Record<Rola, string> = { kluczowy: "kluczowy zawodnik", rotacja: "rotacja w składzie", rezerwowy: "zmiennik", perspektywa: "perspektywiczny młody" };
export interface WarunkiKontraktu extends ZapisyUmowy { pensja: number; lata: number; premia: number; bonusGol: number; bonusMecz: number; klauzula: number; rola: Rola;
  /** lista 2 #127: umowa „za mecz” (IV liga i niżej) — stawka za każdy rozegrany mecz zamiast pensji (pensja = 0) */ zaMecz?: number;
  /** poprawkiGracza: jednostronna opcja przedłużenia o rok dla klubu (przedłużenia umów zawodowych) */ opcja?: boolean }
export interface Negocjacja {
  id: string; zawodnikId: string; klubSprzedajacy?: string; etap: EtapNeg; odpowiedz: number; // dzień gry, w którym przyjdzie odpowiedź
  oferta: OfertaTransferu; rundyKlub: number; rundyZaw: number; zadania?: WarunkiKontraktu; propozycja?: WarunkiKontraktu;
  wstepna?: boolean; // umowa wstępna (zawodnik przyjdzie latem za darmo)
  przedluzenie?: boolean;
  zrodlo?: "testy" | "wyroznienie" | "skauting"; // skąd zawodnik (testowany / wyróżniony w sparingu / raport skauta) // przedłużenie kontraktu własnego zawodnika (te same negocjacje co z wolnym zawodnikiem)
  dziennik: string[];
  uraz?: boolean;
  badania?: import("./przepisyTransferowe/badania").WynikBadan; // 2.1.18 (P54): wynik badań przed podpisem (RSTP art. 18 ust. 4)
  koniec?: number; // dzień zamknięcia (do sprzątania listy)
}

/** Licznik dni gry (rośnie z każdym „Dalej" — w sezonie i w okresach przygotowawczych). */
export const dzienGry = (s: StanGry) => s.licznikDni ?? 0;
/** Rozmowa negocjacyjna z generatora (2.0.2: wspólne sceny obu trybów, unikalne w zapisie) — do dziennika negocjacji i skrzynki. */
function rozmowaNeg(s: StanGry, n: Negocjacja, ikona: string, sc: ScenaKontraktu, d: DaneKontraktu, doSkrzynki = true): void {
  const t = rozmowaKontraktowa(s, sc, { ...d, sluchacz: "menedzer" });
  n.dziennik.push(`${ikona} ${t}`); if (doSkrzynki) wiad(s, `${ikona} ${t}`);
}
const warunkiTxt = (s: StanGry, w: WarunkiKontraktu) => `${zlMies(s, w.pensja)}, ${odm(w.lata, "sezon", "sezony", "sezonów")}, premia za podpis ${zl(w.premia)}${w.bonusGol ? `, ${zl(w.bonusGol)} za gola` : ""}${w.bonusMecz ? `, ${zl(w.bonusMecz)} za mecz` : ""}${w.klauzula ? `, klauzula ${zl(w.klauzula)}` : ""}, rola: ${ROLA_NAZWA[w.rola]}${opisZapisow(w).length ? `; ${opisZapisow(w).join(", ")}` : ""}`;
const faktyNeg = (s: StanGry, z: Zawodnik, w: WarunkiKontraktu): DaneKontraktu => ({ z, pensja: w.pensja, lata: w.lata, premia: w.premia, klauzula: w.klauzula || undefined, warunki: warunkiTxt(s, w), agent: z.agent, mowiAgent: !!z.agent });
const wiad = (s: StanGry, t: string) => { s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t }); przytnijSkrzynke(s); };
const nazwa = (s: StanGry, z: Zawodnik) => `${imieINazwisko(z)}`;


/** Charakter agenta (stały dla danego nazwiska): rzetelny, szybki, twardy negocjator albo „przeciągacz". */
export function typAgenta(agent?: string): "rzetelny" | "szybki" | "twardy" | "przeciaga" | null {
  return stylNegocjacji(agent); // generatorRynku/agenci.ts: pełny profil (osobowość, agencja, prowizja) → 4 style negocjacji
}
const OPIS_AGENTA = { rzetelny: "rzetelny, dotrzymuje słowa", szybki: "działa szybko", twardy: "twardy negocjator — wyśrubowane żądania", przeciaga: "przeciąga rozmowy" } as const;

/** Czy transfer jest międzynarodowy (zawodnik nie był dotąd zarejestrowany w polskim klubie z gry) — wtedy ITC i FIFA art. 19. */
export function transferMiedzynarodowy(s: StanGry, z: Zawodnik): boolean {
  if (z.klubId) return false; // przechodzi z polskiego klubu
  if (!z.kraj || z.kraj === "Polska") return false;
  const pl = new Set(Object.values(s.kluby).map((k) => k.nazwa));
  return !(z.kariera ?? []).some((w) => w.klub && pl.has(w.klub));
}
// ——— Łatka 1.17: wspólne przepisy zmiany klubu (menedżer, kariera zawodnika, kadry — jedna funkcja) ———
// Źródła (tylko w kodzie): uchwała PZPN VIII/124 o statusie zawodników (t.j.) — § 21 ust. 2 (potwierdzenie w najwyżej 3 klubach
// w sezonie, mecze oficjalne najwyżej w 2), § 25 (w czasie prawomocnej dyskwalifikacji czasowej nie można zmienić klubu),
// § 27 ust. 1 lit. b i e (bezczynny 12 miesięcy; bramkarz, gdy uprawniony bramkarz ma kontuzję potwierdzoną zaświadczeniem),
// § 27 ust. 4–5 (wolny zawodnik: po oknie letnim — do końca okna zimowego, po oknie zimowym — najpóźniej do 31 marca);
// FIFA RSTP art. 5 ust. 4 i art. 6 ust. 3.

/** Kluby, w których zawodnik był zarejestrowany w bieżącym sezonie (z historii kariery), i te, w których zagrał. */
export function klubyWSezonie(s: StanGry, z: Zawodnik): { zarejestrowany: string[]; gral: string[] } {
  const w = (z.kariera ?? []).filter((x) => x.od <= s.sezon && (x.do == null || x.do >= s.sezon));
  const zar = [...new Set(w.map((x) => x.klub))];
  const gral = [...new Set(w.filter((x) => (x.mecze ?? 0) > 0 && (x.od === s.sezon || x.do == null)).map((x) => x.klub))];
  const obecny = z.klubId ? s.kluby[z.klubId]?.nazwa : undefined;
  if (obecny && !zar.includes(obecny)) zar.push(obecny);
  return { zarejestrowany: zar, gral };
}
/** § 27 ust. 1 lit. e: wyjątek bramkarza — klub, którego uprawniony bramkarz ma kontuzję, może uprawnić bramkarza poza oknem. */
export function wyjatekBramkarza(s: StanGry, z: Zawodnik, doKlubuId: string): boolean {
  if (z.poz !== "BR") return false;
  return (s.kluby[doKlubuId]?.zawodnicy ?? []).some((id) => id !== z.id && s.zawodnicy[id]?.poz === "BR" && (s.zawodnicy[id]?.kontuzja ?? 0) > 0);
}
/** § 27 ust. 1 lit. b: zawodnik bez gry (bez klubu) od co najmniej 12 miesięcy — ostatni klub opuścił najpóźniej sezon temu. */
export function bezczynny12Miesiecy(s: StanGry, z: Zawodnik): boolean {
  if (z.klubId) return false;
  const ost = (z.kariera ?? []).filter((x) => x.do != null).sort((a, b) => (b.do ?? 0) - (a.do ?? 0))[0];
  return !ost || (ost.do ?? s.sezon) <= s.sezon - 1;
}
/** Wolny zawodnik poza oknem: do 31 marca (§ 27 ust. 4–5); od 1 kwietnia do otwarcia okna letniego — nie (chyba że wyjątek). */
export function wolnyPozaOknem(dzien: Date, sezon: number): boolean {
  return dzien.getTime() < new Date(sezon + 1, 3, 1).getTime();
}
/** Czy zawodnik może zmienić klub (przejść do `doKlubuId`) — null = tak, inaczej powód odmowy. */
export function blokadaZmianyKlubu(s: StanGry, z: Zawodnik, doKlubuId: string, opcje: { okno?: boolean; dzien?: Date } = {}): string | null {
  const kto = imieINazwisko(z);
  const dzien = opcje.dzien ?? (() => { try { return dataGry(s); } catch { return new Date(s.sezon, 8, 1); } })();
  if (z.dyskwalifikacjaDo && z.dyskwalifikacjaDo > dzien.toISOString().slice(0, 10)) return `${kto} odbywa karę dyskwalifikacji czasowej (do ${z.dyskwalifikacjaDo.split("-").reverse().join(".")}) — w tym czasie nie może zmienić klubu.`;
  const doNazwa = s.kluby[doKlubuId]?.nazwa;
  const kl = klubyWSezonie(s, z);
  if (doNazwa && !kl.zarejestrowany.includes(doNazwa)) {
    if (kl.zarejestrowany.length >= 3) return `${kto} był już w tym sezonie zarejestrowany w 3 klubach — przepisy nie pozwalają na czwarty.`;
    if (kl.gral.length >= 2) return `${kto} zagrał już w tym sezonie w meczach oficjalnych 2 klubów — w trzecim nie mógłby wystąpić.`;
  }
  const okno = opcje.okno ?? oknoOtwarte(s);
  if (!okno && !z.klubId && !wolnyPozaOknem(dzien, s.sezon) && !bezczynny12Miesiecy(s, z) && !wyjatekBramkarza(s, z, doKlubuId))
    return `Wolnego zawodnika można poza oknem zarejestrować najpóźniej do 31 marca — ${kto} poczeka na otwarcie okna letniego.`;
  return null;
}

/** Oczekiwania zawodnika/agenta wobec kontraktu. */
export function zadaniaKontraktowe(s: StanGry, z: Zawodnik, klubId: string = s.mojKlub): WarunkiKontraktu { // 2.0.2: także wobec dowolnego klubu (oferty dla zawodnika)
  const moj = s.kluby[klubId];
  const pensja = zadaniePlacowe(s, z, moj.poziom);
  const kadra = moj.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.umiej - a.umiej);
  const miejsce = kadra.filter((x) => x.umiej > z.umiej).length;
  const rola: Rola = z.wiek <= 20 ? "perspektywa" : miejsce < 6 ? "kluczowy" : miejsce < 14 ? "rotacja" : "rezerwowy";
  return {
    pensja, lata: z.wiek < 18 ? 3 : z.wiek >= 31 ? 2 : z.wiek <= 22 ? 4 : 3, premia: moj.poziom <= 5 ? Math.round(premiaPodpisu(pensja) / 100) * 100 : 0,
    bonusGol: moj.poziom <= 4 && (z.poz === "NAP" || z.poz === "POM") ? Math.round(pensja * 0.4 / 50) * 50 : 0,
    bonusMecz: moj.poziom <= 6 ? Math.round(pensja * 0.15 / 10) * 10 : 0,
    klauzula: z.umiej >= 60 && moj.poziom <= 2 ? klauzulaKwota(s, z, moj.poziom) : 0, rola, // rynekTransferowy/wycena
    ...zapisyOczekiwane(s, z, klubId, pensja), // 2.1.9: zapisy umowy, na których zawodnikowi zależy (hala i plaża, świadczenia, szkoła)
  };
}

/** Rozpoczęcie: oferta dla klubu (albo od razu negocjacje z zawodnikiem, gdy wolny / amator / umowa wstępna). */
export function zlozOferte(s: StanGry, zId: string, oferta: OfertaTransferu, opcje: { wstepna?: boolean; zrodlo?: Negocjacja["zrodlo"] } = {}): string | null {
  if (zakazTransferow(s)) return "⛔ Zakaz transferów (Izba PZPN) — najpierw spłać zaległości wobec zawodników.";

  const z = s.zawodnicy[zId];
  if (!z) return "Brak zawodnika.";
  if (z.klubId === s.mojKlub || z.macierzysty === s.mojKlub) return "To Twój zawodnik (także wypożyczony z Twojego klubu).";
  if (z.przyszlyKlub && z.przyszlyKlub.klubId !== s.mojKlub) return `${imieINazwisko(z)} podpisał umowę wstępną z ${s.kluby[z.przyszlyKlub.klubId]?.nazwa ?? "innym klubem"} — od 1 lipca zmienia klub (RSTP art. 18 ust. 3).`; // 2.1.18 (P72)

  if (z.macierzysty) return `${imieINazwisko(z)} jest tylko wypożyczony — oferta do klubu macierzystego po powrocie.`;
  { const minW = transferMiedzynarodowy(s, z) ? Math.max(WIEK_KONTRAKTU, wiekMinimalny(z)) : WIEK_KONTRAKTU; /* 2.0.2: wspólny wiek kontraktu obu trybów */ if (z.wiek < minW) return `${imieINazwisko(z)} ma ${z.wiek} lat — pierwszy kontrakt od ${minW} lat.`; }
  if ((s.negocjacje ?? []).some((n) => n.zawodnikId === zId && n.etap !== "zakonczona" && n.etap !== "zerwana")) return "Już negocjujesz z tym zawodnikiem.";
  // FIFA RSTP art. 6 / uchwała PZPN VIII/124 § 27: wolny zawodnik także poza oknem (do 31 marca), bramkarz — gdy uprawniony bramkarz ma kontuzję.
  if (!opcje.wstepna && !oknoOtwarte(s) && z.klubId && !wyjatekBramkarza(s, z, s.mojKlub)) return "Okno transferowe jest zamknięte (wolnych zawodników możesz podpisać do 31 marca, albo zaproponuj umowę wstępną zawodnikowi z wygasającym kontraktem).";
  if (!opcje.wstepna) { const bl = blokadaZmianyKlubu(s, z, s.mojKlub); if (bl) return bl; } // łatka 1.17: 3 kluby w sezonie, dyskwalifikacja czasowa, wolny po 31 marca
  if (opcje.wstepna && z.klubId && latDoKonca(s, z) === 0 && s.kolejka < Math.ceil((s.ligi[s.kluby[s.mojKlub].poziom - 1]?.terminarz.length ?? 30) / 2)) return "Umowę wstępną można podpisać dopiero w ostatnich 6 miesiącach kontraktu (od rundy wiosennej).";
  if (opcje.wstepna && !(z.klubId && latDoKonca(s, z) === 0)) return "Umowę wstępną można zawrzeć tylko z zawodnikiem, któremu kontrakt kończy się po tym sezonie.";
  // PZPN (uchwała o statusie zawodników): amator z ważną deklaracją gry — najpierw zgoda klubu macierzystego.
  const doKlubu = !!z.klubId && (z.kontraktTyp !== "amator" || deklaracjaWazna(s, z)) && !opcje.wstepna;
  const n: Negocjacja = {
    id: `n${Date.now().toString(36)}${losInt(0, 999)}`, zawodnikId: zId, klubSprzedajacy: z.klubId ?? undefined,
    etap: doKlubu ? "klub" : "zawodnik", odpowiedz: dzienGry(s) + (doKlubu ? losInt(1, 3) : 1), oferta, rundyKlub: 0, rundyZaw: 0,
    wstepna: opcje.wstepna, zrodlo: opcje.zrodlo, dziennik: [],
  };
  const ta = typAgenta(z.agent);
  if (!doKlubu) {
    n.zadania = zadaniaKontraktowe(s, z);
    n.zadania.pensja = zadaniaZawodnika(s, n.zadania.pensja); // trudnosc: żądania płacowe wg poziomu
    if (ta === "twardy") n.zadania.pensja = Math.round(n.zadania.pensja * 1.08 / 10) * 10;
    if (ta === "przeciaga") n.odpowiedz += 2; else if (ta === "szybki") n.odpowiedz = Math.max(dzienGry(s) + 1, n.odpowiedz - 1);
    // Testowany / wyróżniony w sparingu: bez klubu, chce się zaczepić — skromniejsze żądania (chyba że ma agenta albo był świetny).
    if (opcje.zrodlo === "testy" || opcje.zrodlo === "wyroznienie") {
      const swietny = (z.test?.werdykt ?? "").includes("perełka");
      const mn = (z.agent ? 0.97 : 0.88) + (swietny ? 0.08 : 0);
      n.zadania.pensja = Math.max(0, Math.round((n.zadania.pensja * mn) / 10) * 10); n.zadania.premia = Math.round(n.zadania.premia * 0.5 / 100) * 100;
    }
  }
  n.dziennik.push(doKlubu ? `Oferta ${zl(oferta.kwota)} wysłana do ${dopKlubu(s.kluby[z.klubId!].nazwa)} — odpowiedź za ${odm(n.odpowiedz - dzienGry(s), "dzień", "dni", "dni")}.`
    : opcje.wstepna ? `Rozmowy o umowie wstępnej ${zZe(narzOsoby(z))} (${z.agent ? `agent: ${z.agent}` : "bez agenta"}).` : `Rozmowy ${zZe(narzOsoby(z))} — ${z.agent ? `agent ${z.agent}` : "bez agenta"} przedstawi oczekiwania jutro.`);
  if (ta) { const pa = profilAgenta(z.agent!); n.dziennik.push(`🕴 Agent ${z.agent} (${pa.agencja}): ${pa.opis}; prowizja ${Math.min(5, pa.prowizja)}% pensji (limit licencji FIFA: do 5%, 3% od nadwyżki ponad 800 tys. zł rocznie)${z.wiek < 18 ? "; za niepełnoletniego bez umowy zawodowej agent nie dostaje nic" : ""}.`); void OPIS_AGENTA; }
  (s.negocjacje ??= []).push(n);
  return null;
}
/** Przedłużenie kontraktu z WŁASNYM zawodnikiem — pełne negocjacje (zawodnik/agent przedstawia oczekiwania, rundy, kontry),
 *  dokładnie jak z wolnym zawodnikiem. Oczekiwania zależą od roli w drużynie, formy, morale i lojalności. */
export function zlozPrzedluzenie(s: StanGry, zId: string): string | null {
  const z = s.zawodnicy[zId];
  if (!z || z.klubId !== s.mojKlub) return "To nie jest Twój zawodnik.";
  if (z.macierzysty) return `${z.nazwisko} jest tylko wypożyczony — kontrakt przedłuża klub macierzysty.`;
  if (z.przyszlyKlub && z.przyszlyKlub.klubId !== s.mojKlub) return `${imieINazwisko(z)} podpisał umowę wstępną z ${s.kluby[z.przyszlyKlub.klubId]?.nazwa ?? "innym klubem"} — od 1 lipca zmienia klub (RSTP art. 18 ust. 3).`; // 2.1.18 (P72)
  if ((s.negocjacje ?? []).some((n) => n.zawodnikId === zId && n.etap !== "zakonczona" && n.etap !== "zerwana")) return "Już rozmawiasz z tym zawodnikiem.";
  if (z.prosiOTransfer && z.morale < 35) return `${imieINazwisko(z)} chce odejść — nie chce teraz rozmawiać o nowej umowie.`;
  const nast = nastawienieDoRozmow(s, z); if (nast.odmowa) return nast.odmowa; // poprawkiGracza: ambicje, relacja, „Bosman”, odmowa po zerwanych rozmowach
  const w = zadaniaKontraktowe(s, z); if (nast.lata) w.lata = nast.lata;
  // Lojalność i morale obniżają żądania, obecna niska pensja kluczowego zawodnika — podnosi; „profesjonalista” twardo negocjuje.
  let mn = 1 + (w.rola === "kluczowy" ? 0.12 : 0) - (z.cechy?.includes("lojalny") ? 0.1 : 0) - (z.morale >= 75 ? 0.05 : 0) + (z.morale < 45 ? 0.1 : 0) + (z.agent ? 0.06 : 0);
  if (z.wychowanek === s.kluby[s.mojKlub].nazwa) mn -= 0.06;
  mn *= presjaPlotek(s, z) * (z.agent ? profilAgenta(z.agent).chciwosc : 1) / (z.agent ? 1.06 : 1) * nast.mn; // generatorRynku: plotki i charakter agenta; poprawkiGracza: nastawienie
  w.pensja = Math.max(z.pensja, Math.round((w.pensja * mn) / 10) * 10);
  const n: Negocjacja = { id: `n${Date.now().toString(36)}${losInt(0, 999)}`, zawodnikId: zId, etap: "zawodnik", odpowiedz: dzienGry(s) + 1, oferta: { kwota: 0, pensja: w.pensja, lata: w.lata } as OfertaTransferu, rundyKlub: 0, rundyZaw: 0, zadania: w, przedluzenie: true, dziennik: [] };
  n.dziennik.push(`Rozmowy o przedłużeniu umowy ${zZe(narzOsoby(z))} (${z.agent ? `agent: ${z.agent}` : "bez agenta"}) — oczekiwania jutro.`, ...nast.uwagi);
  (s.negocjacje ??= []).push(n);
  return null;
}
/** Twoja propozycja kontraktu dla zawodnika/agenta (odpowiedź następnego dnia). */
export function zaproponujKontrakt(s: StanGry, negId: string, w: WarunkiKontraktu): string | null {
  const n = (s.negocjacje ?? []).find((x) => x.id === negId);
  if (!n || n.etap !== "zawodnik") return "Te negocjacje nie są na etapie kontraktu.";
  const z = s.zawodnicy[n.zawodnikId];
  // FIFA RSTP art. 18 ust. 2 + uchwała PZPN: kontrakt maks. 5 lat; zawodnik niepełnoletni — maks. 3 lata (2.0.2: wspólna walidacja obu trybów)
  { const b = walidujWarunki(z?.wiek ?? 20, "zawodowy", w); if (b) return z ? b.replace("Zawodnik niepełnoletni", `${imieINazwisko(z)} jest niepełnoletni`) : b; }
  if (w.zaMecz && !umowaZaMeczDostepna(s)) return "Umowę „za mecz” można zawrzeć tylko w IV lidze i niższych klasach.";
  if (w.zaMecz) w = { ...w, pensja: 0 };
  n.propozycja = w; n.odpowiedz = dzienGry(s) + 1;
  n.dziennik.push(w.zaMecz ? `Propozycja: umowa „za mecz” — ${zl(w.zaMecz)} za każdy rozegrany mecz (bez stałej pensji), ${w.lata} sez., premia ${zl(w.premia)}, rola: ${ROLA_NAZWA[w.rola]} — czekamy na odpowiedź.` : `Propozycja: ${zlMies(s, w.pensja)}, ${w.lata} sez., premia ${zl(w.premia)}, rola: ${ROLA_NAZWA[w.rola]} — czekamy na odpowiedź.`);
  return null;
}
/** Nowa kwota dla klubu (po kontrze / odmowie). */
export function podbijOferte(s: StanGry, negId: string, kwota: number): string | null {
  const n = (s.negocjacje ?? []).find((x) => x.id === negId);
  if (!n || n.etap !== "klub") return "Te negocjacje nie są na etapie klubu.";
  n.oferta = { ...n.oferta, kwota }; n.odpowiedz = dzienGry(s) + losInt(1, 2);
  n.dziennik.push(`Nowa oferta ${zl(kwota)} — klub odpowie za ${odm(n.odpowiedz - dzienGry(s), "dzień", "dni", "dni")}.`);
  return null;
}
export function zerwijNegocjacje(s: StanGry, negId: string) {
  const n = (s.negocjacje ?? []).find((x) => x.id === negId);
  if (n) { n.etap = "zerwana"; n.dziennik.push("Zerwałeś rozmowy."); }
}
/** Decyzja po badaniach medycznych, które wykryły uraz. */
export function decyzjaMedyczna(s: StanGry, negId: string, d: "kontynuuj" | "renegocjuj" | "zerwij") {
  const n = (s.negocjacje ?? []).find((x) => x.id === negId);
  if (!n || n.etap !== "medyczne" || !n.uraz) return;
  if (d === "zerwij") { n.etap = "zerwana"; n.dziennik.push("Transfer anulowany po badaniach medycznych."); return; }
  const ob = n.badania?.werdykt === "uwagi" ? n.badania.obnizka : 0.15;
  if (d === "renegocjuj") { n.oferta = { ...n.oferta, kwota: Math.round(n.oferta.kwota * (1 - ob) / 100) * 100 }; n.dziennik.push(`Kwota obniżona o ${Math.round(ob * 100)}% po badaniach: ${zl(n.oferta.kwota)}.`); }
  n.uraz = false; n.etap = "rejestracja"; n.odpowiedz = dzienGry(s) + 1;
  if (n.badania?.werdykt === "niezdolny") s.zawodnicy[n.zawodnikId].kontuzja = Math.max(s.zawodnicy[n.zawodnikId].kontuzja, losInt(1, 3));
}

/** Ekwiwalent za wyszkolenie (uchwała PZPN): młody (≤23) podpisujący umowę — jego ostatni klub dostaje rekompensatę. */
export function ekwiwalentZaWyszkolenie(s: StanGry, z: Zawodnik): { kwota: number; klub?: string } {
  return ekwiwalentKrajowy(s, z, s.mojKlub); // 2.1.19 (P70): jedna reguła dla wszystkich klubów (przepisyTransferowe/szkolenie.ts)
}

/** Codzienne przetwarzanie negocjacji (wołane z kalendarza). */
export function przetworzNegocjacje(s: StanGry) {
  const dzis = dzienGry(s);
  for (const n of s.negocjacje ?? []) {
    if (n.etap === "zakonczona" || n.etap === "zerwana" || n.odpowiedz > dzis) continue;
    const z = s.zawodnicy[n.zawodnikId];
    if (!z) { n.etap = "zerwana"; continue; }
    if (n.etap === "klub") {
      const stary = z.klubId ? s.kluby[z.klubId] : undefined;
      if (!stary) { n.etap = "zawodnik"; n.zadania = zadaniaKontraktowe(s, z); continue; }
      if (z.kontraktTyp === "amator") { // generatorRynku/amatorzy.ts: zgoda na zmianę klubu (bez kwoty transferowej)
        const d = zgodaNaZmiane(s, z, s.kluby[s.mojKlub], losAI(s, `zgoda|${n.id}`)); n.rundyKlub++;
        if (d.zgoda) { n.etap = "zawodnik"; n.zadania = zadaniaKontraktowe(s, z); n.odpowiedz = dzis + 1;
          if (d.porozumienie > 0) { s.kluby[s.mojKlub].kasa -= d.porozumienie; stary.kasa += d.porozumienie; }
          rozmowaNeg(s, n, "✅", "zgodaAmatora", { z, klub: s.kluby[s.mojKlub], stary, powod: d.powod }); }
        else { n.etap = "zerwana"; rozmowaNeg(s, n, "❌", "odmowaAmatora", { z, klub: s.kluby[s.mojKlub], stary, powod: d.powod }); }
        continue;
      }
      const ask = cenaKlubuAI(s, cenaWywolawcza(s, z.id)) * (n.rundyKlub > 0 && szansa(0.15) ? 1.1 : 1); // trudnosc: żądania klubów AI wg poziomu
      const eff = n.oferta.kwota * (1 + (n.oferta.odsprzedazProc ?? 0) / 200) * (1 - Math.max(0, (n.oferta.ratySezony ?? 1) - 1) * 0.04);
      n.rundyKlub++;
      { const pt = potrzebaSprzedazy(s, stary); if (n.rundyKlub === 1 && pt.st >= PROG_PRESJI_ZARZADU) n.dziennik.push(`💸 ${stary.nazwa}: ${pt.powody.join(", ")} — klub musi sprzedawać i obniża oczekiwania.`); } // 2.1.20 (P78)
      if (szansa(szansaKonkurencji(s)) && n.rundyKlub === 1) { // trudnosc: konkurencja / podkupowanie (Średni 12%)
        const konk = wybierz(Object.values(s.kluby).filter((k) => k.poziom <= s.kluby[s.mojKlub].poziom + 1 && k.id !== s.mojKlub && k.id !== stary.id && !k.pozaLiga && !k.pozaPiramida));
        rozmowaNeg(s, n, "⚔️", "konkurencja", { z, klub: s.kluby[s.mojKlub], stary, konkurent: konk?.nazwa ?? "inny klub" });
        n.odpowiedz = dzis + 1e9; continue; // czeka na Twój ruch (podbij / zerwij)
      }
      if (eff >= ask) {
        n.etap = "zawodnik"; n.zadania = zadaniaKontraktowe(s, z); n.odpowiedz = dzis + 1;
        rozmowaNeg(s, n, "✅", "klubSprzedaje", { z, klub: stary, kwota: n.oferta.kwota, agent: z.agent });
      } else if (eff >= ask * progKontryAI(s) && n.rundyKlub < rundyKlubuAI(s)) { // trudnosc (Średni: 80%, 4 rundy)
        const kontra = Math.round((ask + eff) / 2 / 100) * 100;
        n.odpowiedz = dzis + 1e9;
        rozmowaNeg(s, n, "↩", "klubKontraKwota", { z, klub: stary, kwota: n.oferta.kwota, prog: kontra });
      } else {
        n.etap = "zerwana"; rozmowaNeg(s, n, "❌", "klubOdrzucaKwote", { z, klub: stary, kwota: n.oferta.kwota, prog: Math.round(ask / 1000) * 1000 });
      }
    } else if (n.etap === "zawodnik") {
      if (!n.zadania) n.zadania = zadaniaKontraktowe(s, z); // starszy zapis gry bez oczekiwań
      if (!n.propozycja) { n.odpowiedz = dzis + 1e9; rozmowaNeg(s, n, "📋", "zadania", { ...faktyNeg(s, z, n.zadania!), klub: s.kluby[s.mojKlub] }, false); continue; }
      const p = n.propozycja, w = n.zadania!;
      // ocena propozycji: pensja najważniejsza, potem rola, premia, bonusy, długość
      // 2.0.2: ta sama ocena warunków w obu trybach (kontrakty/warunki.ts: ocenaWarunkow) + korekta przedłużeń (poprawkiGracza)
      const ocena = ocenaWarunkow(p, w) + korektaOceny(s, n, z, p);
      n.rundyZaw++;
      if (n.przedluzenie) n.dziennik.push(reakcjaNaPropozycje(s, n, z, ocena)); // poprawkiGracza: reakcja zawodnika/agenta
      if (ocena >= 0.98) {
        if (n.przedluzenie && (z.klubId !== s.mojKlub || z.macierzysty)) { n.etap = "zerwana"; n.dziennik.push("❌ Zawodnik nie jest już w klubie — rozmowy o przedłużeniu nieaktualne."); continue; }
        if (n.przedluzenie) { // przedłużenie: bez badań i rejestracji — nowa umowa od razu
          const moj = s.kluby[s.mojKlub]; const prow = z.agent ? prowizjaAgentaDla(z.agent, p.pensja, p.lata, z) : 0; // SIL-029 + generatorRynku: stawka wg profilu agenta
          if (moj.kasa < p.premia + prow) { n.etap = "zerwana"; n.dziennik.push(`❌ Brak środków na premię za podpis${prow ? " i prowizję agenta" : ""} (${zl(p.premia + prow)}).`); continue; }
          moj.kasa -= p.premia + prow; z.pensja = p.pensja; z.kontraktDo = koniecUmowy(s, p.lata, z.wiek); z.bonusy = { gol: p.bonusGol, mecz: p.bonusMecz };
          ustawUmoweZaMecz(s, z, p.zaMecz); // #127
          ustawZapisy(s, z, p, moj.id); // 2.1.9: zapisy umowy (hala i plaża, premie, spadek, świadczenia, szkoła)
          z.klauzula = moj.poziom <= 4 ? p.klauzula || undefined : undefined; // amatorzy (V liga i niżej) nie mają klauzul odstępnego
          poPrzedluzeniu(s, z, p); // poprawkiGracza: data umowy, opcja klubu, relacja
          z.morale = Math.min(100, z.morale + (z.wiek <= 23 ? 10 : 7)); z.prosiOTransfer = false; // SIL-006: wcześniej w komentarzu
          if (p.rola === "kluczowy" || p.rola === "rotacja") z.obietnica = { typ: "minuty", doKolejki: s.sezon * 100 + s.kolejka + 5, mecze: z.mecze, kontraktDo: z.kontraktDo };
          n.etap = "zakonczona"; rozmowaNeg(s, n, "✍️", "przedluzenie", { ...faktyNeg(s, z, p), klub: moj, doRoku: z.kontraktDo + 1 });
          if (prow) { n.dziennik.push(`💼 Prowizja agenta: ${zl(prow)} (wpis w platformie agentów FIFA).`); wpisPlatformy(s, z.agent, z.id, prow, "zawodnik"); } continue;
        }
        n.etap = n.wstepna ? "zakonczona" : "medyczne"; n.odpowiedz = dzis + 1;
        rozmowaNeg(s, n, "🤝", "zawodnikAkceptuje", { ...faktyNeg(s, z, p), klub: s.kluby[s.mojKlub] }, false);
        n.dziennik.push(n.wstepna ? "📝 Umowa wstępna podpisana." : "🩺 Jutro badania medyczne.");
        if (n.wstepna) { zapiszUmoweWstepna(s, z, s.kluby[s.mojKlub], p); n.dziennik.push(`✉️ ${s.kluby[z.klubId ?? ""]?.nazwa ?? "Obecny klub"} zawiadomiony pisemnie o umowie (RSTP art. 18 ust. 3).`); wiad(s, `✍️ Umowa wstępna: ${nazwa(s, z)} przejdzie do Was latem za darmo (koniec jego kontraktu).`); }
      } else if (ocena >= progZawodnika(s) && n.rundyZaw < rundyZawodnika(s)) { // trudnosc: cierpliwość zawodnika/agenta (Średni: 0,85, 3 rundy)
        w.pensja = Math.round(((w.pensja + p.pensja) / 2) / 10) * 10; n.odpowiedz = dzis + 1e9;
        rozmowaNeg(s, n, "↩", "zawodnikKontra", { ...faktyNeg(s, z, w), klub: s.kluby[s.mojKlub], runda: n.rundyZaw, rundyMax: 3 });
      } else {
        n.etap = "zerwana"; rozmowaNeg(s, n, "❌", "zawodnikZrywa", { ...faktyNeg(s, z, p), klub: s.kluby[s.mojKlub] });
      }
    } else if (n.etap === "medyczne") {
      if (n.uraz) continue;
      // rynekTransferowy: ryzyko oblanych badań wg historii urazów, wieku i obecnego urazu (zamiast stałych 5%)
      // 2.1.18 (P54): wspólny, stopniowany wynik badań (przepisyTransferowe/badania.ts) — ten sam co w ofertach dla zawodnika kariery i AI
      if (!n.badania) {
        n.badania = wynikBadan(s, z, `neg|${n.id}`);
        if (n.badania.werdykt === "leczenie") { n.odpowiedz = dzis + n.badania.dni; n.dziennik.push(`🩺 Badania: ${n.badania.opis} — podpis przesunięty o ${odm(n.badania.dni, "dzień", "dni", "dni")}.`); continue; }
        if (n.badania.werdykt === "uwagi" || n.badania.werdykt === "niezdolny") {
          n.uraz = true; n.odpowiedz = dzis + 1e9;
          n.dziennik.push(n.badania.werdykt === "uwagi" ? `🩺 Badania: ${n.badania.opis} — lekarz sugeruje obniżkę kwoty o ${Math.round(n.badania.obnizka * 100)}%. Zdecyduj: kontynuuj, renegocjuj albo zerwij.` : `🩺 Badania: ${n.badania.opis} — zdecyduj: kontynuuj, renegocjuj kwotę albo zerwij.`);
          wiad(s, `🩺 Badania medyczne ${nazwa(s, z)}: ${n.badania.opis} — decyzja w Transfery → Negocjacje.`); continue;
        }
      }
      { // zawodnik spoza UE: zezwolenie na pracę (wojewoda) i certyfikat ITC z FIFA TMS — kilka dni dłużej
        const miedzyn = transferMiedzynarodowy(s, z); // ITC potrzebny, gdy zawodnik przychodzi z federacji zagranicznej (nie z polskiego klubu)
        const ukr = z.kraj === "Ukraina";
        const spozaUE = !!z.kraj && z.kraj !== "Polska" && !narodowoscKraju(z.kraj)?.ue && !z.klubId && !ukr; // zezwolenie na pracę; obywatele Ukrainy — uproszczone powiadomienie
        const zagr = miedzyn;
        n.etap = "rejestracja"; n.odpowiedz = dzis + (spozaUE ? losInt(14, 30) : ukr && miedzyn ? losInt(3, 7) : zagr ? losInt(2, 4) : 1);
        n.dziennik.push(spozaUE ? `🩺 Badania OK. Wniosek o zezwolenie na pracę i certyfikat ITC (FIFA TMS) — rejestracja za ${odm(n.odpowiedz - dzis, "dzień", "dni", "dni")}.` : zagr ? `🩺 Badania OK. Czekamy na certyfikat ITC z federacji macierzystej (${odm(n.odpowiedz - dzis, "dzień", "dni", "dni")}).` : "🩺 Badania medyczne OK. Jutro rejestracja w Extranecie PZPN.");
      }
    } else if (n.etap === "rejestracja") {
      const p = n.propozycja!;
      const r = negocjujTransfer(s, z.id, { ...n.oferta, pensja: p.pensja, lata: p.lata, premia: p.premia, klauzula: p.klauzula || undefined }, { uzgodnione: true }); // warunki już uzgodnione z zawodnikiem/agentem
      if (!r.ok) { n.etap = "zerwana"; n.dziennik.push(`❌ Nie udało się sfinalizować: ${r.powod}`); wiad(s, `❌ Transfer ${dopOsoby(z)} nie doszedł do skutku: ${r.powod}`); continue; }
      z.bonusy = { gol: p.bonusGol, mecz: p.bonusMecz };
      ustawUmoweZaMecz(s, z, p.zaMecz); // #127: umowa „za mecz” (albo wyczyszczenie po zwykłej umowie)
      ustawZapisy(s, z, p, s.mojKlub); // 2.1.9: zapisy umowy
      // Lista 2 #19/#20: opłata za potwierdzenie/zmianę barw w Extranecie wg taryfikatora ZPN (szczebel centralny — PZPN)
      { const mk = s.kluby[s.mojKlub]; const opl = mk.poziom <= 3 ? 500 : mk.poziom <= 5 ? 150 : 50; mk.kasa -= opl; n.dziennik.push(`🖥 Potwierdzenie zawodnika w Extranecie — opłata ${opl} zł (${mk.poziom <= 3 ? "PZPN" : "taryfikator ZPN"}).`); }
      // #17 niepełnoletni: zgoda rodziców/opiekunów prawnych na zmianę klubu (podpis na wniosku w Extranecie)
      if (z.wiek < 18) n.dziennik.push("👨‍👩‍👦 Zawodnik niepełnoletni — rodzice/opiekunowie podpisali zgodę na zmianę przynależności klubowej.");
      if (p.rola === "kluczowy" || p.rola === "rotacja") z.obietnica = { typ: "minuty", doKolejki: s.sezon * 100 + s.kolejka + 5, mecze: z.mecze, kontraktDo: z.kontraktDo };
      const ekw = ekwiwalentZaWyszkolenie(s, z);
      if (ekw.kwota > 0 && n.oferta.kwota === 0) {
        s.kluby[s.mojKlub].kasa -= ekw.kwota;
        const k = Object.values(s.kluby).find((x) => x.nazwa === ekw.klub); if (k) k.kasa += ekw.kwota;
        wiad(s, `🎓 Ekwiwalent za wyszkolenie (PZPN): ${zl(ekw.kwota)} dla ${ekw.klub ? dopKlubu(ekw.klub) : "klubu macierzystego"}.`);
      }
      {
        const moj = s.kluby[s.mojKlub];
        moj.testowani = (moj.testowani ?? []).filter((x) => x !== z.id); z.test = undefined;
        if (s.okres) s.okres.kandydaci = (s.okres.kandydaci ?? []).filter((x) => x !== z.id);
        s.odkryci = (s.odkryci ?? []).filter((x) => x !== z.id);
        if (s.raportySkauta) delete s.raportySkauta[z.id];
        s.obserwowani = (s.obserwowani ?? []).filter((x) => x !== z.id);
        if (n.zrodlo) zmienTypOstatniego(s, z.id, n.zrodlo);
      }
      n.etap = "zakonczona"; n.dziennik.push(`✅ Zarejestrowany w Extranecie${z.wiek < 18 ? " (zgoda rodziców/opiekunów dołączona)" : ""}${z.kraj && z.kraj !== "Polska" ? " · certyfikat ITC otrzymany" : ""} — zawodnik w klubie!`);
    }
  }
  // sprzątanie starych
  for (const n of s.negocjacje ?? []) if ((n.etap === "zakonczona" || n.etap === "zerwana") && n.koniec === undefined) n.koniec = dzis;
  s.negocjacje = (s.negocjacje ?? []).filter((n) => n.koniec === undefined || dzis - n.koniec < 7); // zakończone widać jeszcze tydzień
}
/** Kontynuacja po kontrze/konkurencji: odblokuj czekające negocjacje (po Twojej decyzji odpowiedź za 1 dzień). */
export function czekaNaCiebie(n: Negocjacja, s: StanGry): boolean { return n.odpowiedz > dzienGry(s) + 1e6; }

/** Na koniec sezonu: umowy wstępne → zawodnicy przechodzą za darmo. */
export function realizujUmowyWstepne(s: StanGry) {
  for (const z of Object.values(s.zawodnicy)) {
    if (!z.przyszlyKlub) continue;
    const { klubId, warunki, kontrakt } = z.przyszlyKlub;
    z.przyszlyKlub = undefined;
    // 2.1.18 (P72): umowy wstępne klubów AI i zawodnika kariery — ta sama realizacja (wolny transfer 1 lipca)
    if (klubId !== s.mojKlub || s.karieraZawodnika) {
      realizujWstepnaInnegoKlubu(s, z, klubId, warunki, kontrakt, (zz, k, w, typ) => {
        const opis = zastosujKontrakt(s, zz, typ ?? typUmowyKlubu(k.poziom, zz.wiek), { ...w }, k);
        wiescK(s, zz.id, "✈️", `Umowa wstępna wchodzi w życie: od dziś grasz w ${k.nazwa}${opis.length ? ` (${opis.join("; ")})` : ""}.`);
        poZmianieKlubu(s, zz, k.id, "wolny");
      });
      continue;
    }
    const stary = z.klubId ? s.kluby[z.klubId] : undefined;
    if (stary) stary.zawodnicy = stary.zawodnicy.filter((x) => x !== z.id);
    z.klubId = null; s.wolni.push(z.id);
    (z as { _umowaWstepna?: boolean })._umowaWstepna = true;
    const r = negocjujTransfer(s, z.id, { kwota: 0, pensja: warunki.pensja, lata: warunki.lata, premia: warunki.premia, klauzula: warunki.klauzula || undefined });
    if (r.ok) { ustawUmoweZaMecz(s, z, warunki.zaMecz); ustawZapisy(s, z, warunki, s.mojKlub); } // #127, 2.1.9: zapisy umowy
    wiad(s, r.ok ? `✈️ ${imieINazwisko(z)} dołącza na mocy umowy wstępnej (wolny transfer).` : `⚠ Umowa wstępna ${zZe(narzOsoby(z))} nie doszła do skutku: ${r.powod}`);
  }
}

/** Wypożyczenie z opcją lub obowiązkiem wykupu. */
export function wypozyczZWykupem(s: StanGry, zId: string, kwotaWykupu: number, obowiazek: boolean): string | null {
  if (zakazTransferow(s)) return "⛔ Zakaz transferów (Izba PZPN) — najpierw spłać zaległości wobec zawodników.";

  const z = s.zawodnicy[zId]; const parent = z?.klubId;
  const b = wypozyczDoSiebie(s, zId);
  if (b) return b;
  z.wykup = { kwota: kwotaWykupu, obowiazek, klubId: parent! };
  wiad(s, `🔁 Wypożyczenie ${imieINazwisko(z)} ${obowiazek ? "z OBOWIĄZKIEM" : "z opcją"} wykupu za ${zl(kwotaWykupu)} (po sezonie).`);
  return null;
}
/** Skorzystanie z opcji wykupu (przy obowiązku — automatycznie na koniec sezonu). */
export function wykupZWypozyczenia(s: StanGry, zId: string): string | null {
  const z = s.zawodnicy[zId]; const moj = s.kluby[s.mojKlub];
  if (!z?.wykup) return "Brak opcji wykupu.";
  if (moj.kasa < z.wykup.kwota) return `Brakuje ${zl(z.wykup.kwota - moj.kasa)}.`;
  moj.kasa -= z.wykup.kwota; const par = s.kluby[z.wykup.klubId]; if (par) par.kasa += z.wykup.kwota;
  z.macierzysty = undefined; z.wypozyczenieDo = undefined;
  przejscieDoKlubu(s, z, moj.nazwa); // ścieżka klubowa: wypożyczenie → etap własny od tego sezonu
  if (z.pensjaPelna) { z.pensja = z.pensjaPelna; z.pensjaPelna = undefined; z.doplataMacierzystego = undefined; }
  z.kontraktDo = Math.max(z.kontraktDo, s.sezon + 2);
  wiad(s, `✍️ Wykupiony z wypożyczenia: ${imieINazwisko(z)} za ${zl(z.wykup.kwota)}.`);
  z.wykup = undefined;
  return null;
}
/** Obserwowani (lista życzeń). */
export function przelaczObserwowanego(s: StanGry, zId: string) {
  const l = s.obserwowani ?? [];
  s.obserwowani = l.includes(zId) ? l.filter((x) => x !== zId) : [...l, zId];
}
export { los };
