import { zakazTransferow } from "./wydzialGier";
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
import { deklaracjaWazna, losAI, presjaPlotek, profilAgenta, prowizjaAgentaDla, stylNegocjacji, zgodaNaZmiane } from "./generatorRynku";
import type { StanGry, Zawodnik } from "./types";
import { ryzykoMedyczne } from "./rynekTransferowy/przepisy";
import { UDZIAL_ROLI, umowaZaMeczDostepna, ustawUmoweZaMecz } from "./lista2Reszta/zaMecz";
import { korektaOceny, nastawienieDoRozmow, poPrzedluzeniu, reakcjaNaPropozycje } from "./poprawkiGracza/przedluzenie";
import { czTer } from "./audyt2026/rodzaj";
import { klauzulaKwota } from "./rynekTransferowy/wycena";
import { przytnijSkrzynke } from "./skrzynka";
import { cenaKlubuAI, progKontryAI, progZawodnika, rundyKlubuAI, rundyZawodnika, szansaKonkurencji, zadaniaZawodnika } from "./trudnosc/haki";

export type EtapNeg = "klub" | "zawodnik" | "medyczne" | "rejestracja" | "zakonczona" | "zerwana";
export type Rola = "kluczowy" | "rotacja" | "rezerwowy" | "perspektywa";
export const ROLA_NAZWA: Record<Rola, string> = { kluczowy: "kluczowy zawodnik", rotacja: "rotacja w składzie", rezerwowy: "zmiennik", perspektywa: "perspektywiczny młody" };
export interface WarunkiKontraktu { pensja: number; lata: number; premia: number; bonusGol: number; bonusMecz: number; klauzula: number; rola: Rola;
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
  koniec?: number; // dzień zamknięcia (do sprzątania listy)
}

/** Licznik dni gry (rośnie z każdym „Dalej" — w sezonie i w okresach przygotowawczych). */
export const dzienGry = (s: StanGry) => s.licznikDni ?? 0;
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
/** Oczekiwania zawodnika/agenta wobec kontraktu. */
export function zadaniaKontraktowe(s: StanGry, z: Zawodnik): WarunkiKontraktu {
  const moj = s.kluby[s.mojKlub];
  const pensja = zadaniePlacowe(s, z, moj.poziom);
  const kadra = moj.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.umiej - a.umiej);
  const miejsce = kadra.filter((x) => x.umiej > z.umiej).length;
  const rola: Rola = z.wiek <= 20 ? "perspektywa" : miejsce < 6 ? "kluczowy" : miejsce < 14 ? "rotacja" : "rezerwowy";
  return {
    pensja, lata: z.wiek < 18 ? 3 : z.wiek >= 31 ? 2 : z.wiek <= 22 ? 4 : 3, premia: moj.poziom <= 5 ? Math.round(premiaPodpisu(pensja) / 100) * 100 : 0,
    bonusGol: moj.poziom <= 4 && (z.poz === "NAP" || z.poz === "POM") ? Math.round(pensja * 0.4 / 50) * 50 : 0,
    bonusMecz: moj.poziom <= 6 ? Math.round(pensja * 0.15 / 10) * 10 : 0,
    klauzula: z.umiej >= 60 && moj.poziom <= 2 ? klauzulaKwota(s, z, moj.poziom) : 0, rola, // rynekTransferowy/wycena
  };
}

/** Rozpoczęcie: oferta dla klubu (albo od razu negocjacje z zawodnikiem, gdy wolny / amator / umowa wstępna). */
export function zlozOferte(s: StanGry, zId: string, oferta: OfertaTransferu, opcje: { wstepna?: boolean; zrodlo?: Negocjacja["zrodlo"] } = {}): string | null {
  if (zakazTransferow(s)) return "⛔ Zakaz transferów (Izba PZPN) — najpierw spłać zaległości wobec zawodników.";

  const z = s.zawodnicy[zId];
  if (!z) return "Brak zawodnika.";
  if (z.klubId === s.mojKlub || z.macierzysty === s.mojKlub) return "To Twój zawodnik (także wypożyczony z Twojego klubu).";
  if (z.macierzysty) return `${imieINazwisko(z)} jest tylko wypożyczony — oferta do klubu macierzystego po powrocie.`;
  { const minW = transferMiedzynarodowy(s, z) ? wiekMinimalny(z) : 15; if (z.wiek < minW) return `${imieINazwisko(z)} ma ${z.wiek} lat — pierwszy kontrakt od ${minW} lat (${!z.kraj || z.kraj === "Polska" ? "PZPN" : "przepisy FIFA"}).`; }
  if ((s.negocjacje ?? []).some((n) => n.zawodnikId === zId && n.etap !== "zakonczona" && n.etap !== "zerwana")) return "Już negocjujesz z tym zawodnikiem.";
  // FIFA RSTP art. 6 ust. 1 / uchwała PZPN: zawodnik bez przynależności klubowej (wolny) może być zarejestrowany także poza oknem.
  if (!opcje.wstepna && !oknoOtwarte(s) && z.klubId) return "Okno transferowe jest zamknięte (wolnych zawodników możesz podpisać, albo zaproponuj umowę wstępną zawodnikowi z wygasającym kontraktem).";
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
  // FIFA RSTP art. 18 ust. 2 + uchwała PZPN: kontrakt maks. 5 lat; zawodnik niepełnoletni — maks. 3 lata.
  if (w.lata < 1 || w.lata > 5) return "Kontrakt: od 1 do 5 sezonów (przepisy FIFA/PZPN).";
  if (z && z.wiek < 18 && w.lata > 3) return `${imieINazwisko(z)} jest niepełnoletni — umowa maks. na 3 lata.`;
  if (z && z.wiek < 15) return "Pierwszy kontrakt najwcześniej w wieku 15 lat (PZPN).";
  if (w.zaMecz && !umowaZaMeczDostepna(s)) return "Umowę „za mecz” można zawrzeć tylko w IV lidze i niższych klasach.";
  if (w.zaMecz) w = { ...w, pensja: 0 };
  n.propozycja = w; n.odpowiedz = dzienGry(s) + 1;
  n.dziennik.push(w.zaMecz ? `Propozycja: umowa „za mecz” — ${zl(w.zaMecz)} za każdy rozegrany mecz (bez stałej pensji), ${w.lata} sez., premia ${zl(w.premia)}, rola: ${ROLA_NAZWA[w.rola]} — czekamy na odpowiedź.` : `Propozycja: ${zl(w.pensja)}/kol., ${w.lata} sez., premia ${zl(w.premia)}, rola: ${ROLA_NAZWA[w.rola]} — czekamy na odpowiedź.`);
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
  if (d === "renegocjuj") { n.oferta = { ...n.oferta, kwota: Math.round(n.oferta.kwota * 0.85 / 100) * 100 }; n.dziennik.push(`Kwota obniżona o 15% po badaniach: ${zl(n.oferta.kwota)}.`); }
  n.uraz = false; n.etap = "rejestracja"; n.odpowiedz = dzienGry(s) + 1;
  s.zawodnicy[n.zawodnikId].kontuzja = Math.max(s.zawodnicy[n.zawodnikId].kontuzja, losInt(1, 3));
}

/** Ekwiwalent za wyszkolenie (uchwała PZPN): młody (≤23) podpisujący umowę — jego ostatni klub dostaje rekompensatę. */
export function ekwiwalentZaWyszkolenie(s: StanGry, z: Zawodnik): { kwota: number; klub?: string } {
  if (z.wiek > 23) return { kwota: 0 };
  const ostatni = [...(z.kariera ?? [])].reverse().find((w) => w.klub && w.klub !== s.kluby[s.mojKlub].nazwa);
  if (!ostatni) return { kwota: 0 };
  const poz = s.kluby[s.mojKlub].poziom;
  // R006: ten sam wzór co wszędzie (uchwała PZPN V/88: E = L × W × M; klasy A–C — M = 0)
  const kwota = ekwiwalentPZPN(z.wiek, poz, s.ligi[poz - 1]?.nazwa ?? "");
  return kwota > 0 ? { kwota, klub: ostatni.klub } : { kwota: 0 };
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
          n.dziennik.push(`✅ ${stary.nazwa}: ${d.powod}.`); wiad(s, `✅ ${stary.nazwa} zgadza się na odejście amatora ${dopOsoby(z)} — ${d.powod}.`); }
        else { n.etap = "zerwana"; n.dziennik.push(`❌ ${d.powod}.`); wiad(s, `❌ ${d.powod}.`); }
        continue;
      }
      const ask = cenaKlubuAI(s, cenaWywolawcza(s, z.id)) * (n.rundyKlub > 0 && szansa(0.15) ? 1.1 : 1); // trudnosc: żądania klubów AI wg poziomu
      const eff = n.oferta.kwota * (1 + (n.oferta.odsprzedazProc ?? 0) / 200) * (1 - Math.max(0, (n.oferta.ratySezony ?? 1) - 1) * 0.04);
      n.rundyKlub++;
      if (szansa(szansaKonkurencji(s)) && n.rundyKlub === 1) { // trudnosc: konkurencja / podkupowanie (Średni 12%)
        const konk = wybierz(Object.values(s.kluby).filter((k) => k.poziom <= s.kluby[s.mojKlub].poziom + 1 && k.id !== s.mojKlub && k.id !== stary.id && !k.pozaLiga && !k.pozaPiramida));
        n.dziennik.push(`⚔️ ${konk?.nazwa ?? "Inny klub"} też złożył ofertę — ${stary.nazwa} czeka na lepszą propozycję.`);
        wiad(s, `⚔️ Konkurencja o ${bierOsoby(z)}: ${konk?.nazwa ?? "inny klub"} też jest zainteresowany. Rozważ podbicie oferty.`);
        n.odpowiedz = dzis + 1e9; continue; // czeka na Twój ruch (podbij / zerwij)
      }
      if (eff >= ask) {
        n.etap = "zawodnik"; n.zadania = zadaniaKontraktowe(s, z); n.odpowiedz = dzis + 1;
        n.dziennik.push(`✅ ${stary.nazwa} ${czTer(stary.nazwa, "przyjmuje", "przyjmują")} ofertę ${zl(n.oferta.kwota)}. Teraz rozmowy z zawodnikiem${z.agent ? ` i agentem (${z.agent})` : ""}.`);
        wiad(s, `✅ ${stary.nazwa} zgadza się sprzedać ${bierOsoby(z)} za ${zl(n.oferta.kwota)} — przejdź do negocjacji kontraktu (Transfery → Negocjacje).`);
      } else if (eff >= ask * progKontryAI(s) && n.rundyKlub < rundyKlubuAI(s)) { // trudnosc (Średni: 80%, 4 rundy)
        const kontra = Math.round((ask + eff) / 2 / 100) * 100;
        n.dziennik.push(`↩ ${stary.nazwa}: kontroferta ${zl(kontra)}.`); n.odpowiedz = dzis + 1e9;
        wiad(s, `↩ ${stary.nazwa} ${czTer(stary.nazwa, "odpowiada", "odpowiadają")} na ofertę za ${bierOsoby(z)}: chce ${zl(kontra)}.`);
      } else {
        n.etap = "zerwana"; n.dziennik.push(`❌ ${stary.nazwa} ${czTer(stary.nazwa, "odrzuca", "odrzucają")} — oczekuje ok. ${zl(Math.round(ask / 1000) * 1000)}.`);
        wiad(s, `❌ ${stary.nazwa} ${czTer(stary.nazwa, "odrzuca", "odrzucają")} ofertę za ${bierOsoby(z)} (oczekuje ok. ${zl(Math.round(ask / 1000) * 1000)}).`);
      }
    } else if (n.etap === "zawodnik") {
      if (!n.zadania) n.zadania = zadaniaKontraktowe(s, z); // starszy zapis gry bez oczekiwań
      if (!n.propozycja) { n.odpowiedz = dzis + 1e9; n.dziennik.push(`📋 Oczekiwania: ${zl(n.zadania!.pensja)}/kol., ${n.zadania!.lata} sez., premia ${zl(n.zadania!.premia)}${n.zadania!.bonusGol ? `, ${zl(n.zadania!.bonusGol)} za gola` : ""}${n.zadania!.bonusMecz ? `, ${zl(n.zadania!.bonusMecz)} za mecz` : ""}${n.zadania!.klauzula ? `, klauzula ${zl(n.zadania!.klauzula)}` : ""}, rola: ${ROLA_NAZWA[n.zadania!.rola]}.`); continue; }
      const p = n.propozycja, w = n.zadania!;
      // ocena propozycji: pensja najważniejsza, potem rola, premia, bonusy, długość
      const rolaPkt = { kluczowy: 3, rotacja: 2, perspektywa: 2, rezerwowy: 0 }[p.rola] - { kluczowy: 3, rotacja: 2, perspektywa: 2, rezerwowy: 0 }[w.rola];
      // #127 umowa „za mecz”: równoważnik pensji = stawka × spodziewany udział w meczach (wg roli); niepewność dochodu — 8% dyskonta
      const pensjaEkw = p.zaMecz ? p.zaMecz * (UDZIAL_ROLI[p.rola] ?? 0.5) * 0.92 : p.pensja;
      const ocena = pensjaEkw / Math.max(1, w.pensja) + rolaPkt * 0.04 + (p.premia - w.premia) / Math.max(1, w.pensja * 20) + (p.bonusGol + p.bonusMecz * 2 - w.bonusGol - w.bonusMecz * 2) / Math.max(1, w.pensja * 4) - Math.abs(p.lata - w.lata) * 0.03 + (p.klauzula > 0 && w.klauzula === 0 ? -0.03 : 0) + korektaOceny(s, n, z, p);
      n.rundyZaw++;
      if (n.przedluzenie) n.dziennik.push(reakcjaNaPropozycje(s, n, z, ocena)); // poprawkiGracza: reakcja zawodnika/agenta
      if (ocena >= 0.98) {
        if (n.przedluzenie && (z.klubId !== s.mojKlub || z.macierzysty)) { n.etap = "zerwana"; n.dziennik.push("❌ Zawodnik nie jest już w klubie — rozmowy o przedłużeniu nieaktualne."); continue; }
        if (n.przedluzenie) { // przedłużenie: bez badań i rejestracji — nowa umowa od razu
          const moj = s.kluby[s.mojKlub]; const prow = z.agent ? prowizjaAgentaDla(z.agent, p.pensja, p.lata, z) : 0; // SIL-029 + generatorRynku: stawka wg profilu agenta
          if (moj.kasa < p.premia + prow) { n.etap = "zerwana"; n.dziennik.push(`❌ Brak środków na premię za podpis${prow ? " i prowizję agenta" : ""} (${zl(p.premia + prow)}).`); continue; }
          moj.kasa -= p.premia + prow; z.pensja = p.pensja; z.kontraktDo = koniecUmowy(s, p.lata, z.wiek); z.bonusy = { gol: p.bonusGol, mecz: p.bonusMecz };
          ustawUmoweZaMecz(s, z, p.zaMecz); // #127
          z.klauzula = moj.poziom <= 4 ? p.klauzula || undefined : undefined; // amatorzy (V liga i niżej) nie mają klauzul odstępnego
          poPrzedluzeniu(s, z, p); // poprawkiGracza: data umowy, opcja klubu, relacja
          z.morale = Math.min(100, z.morale + (z.wiek <= 23 ? 10 : 7)); z.prosiOTransfer = false; // SIL-006: wcześniej w komentarzu
          if (p.rola === "kluczowy" || p.rola === "rotacja") z.obietnica = { typ: "minuty", doKolejki: s.sezon * 100 + s.kolejka + 5, mecze: z.mecze, kontraktDo: z.kontraktDo };
          n.etap = "zakonczona"; n.dziennik.push(`✍️ Nowa umowa do ${z.kontraktDo}: ${zl(p.pensja)}/kol., premia ${zl(p.premia)}${prow ? `, prowizja agenta ${zl(prow)}` : ""}.`);
          wiad(s, `✍️ ${nazwa(s, z)} przedłużył kontrakt do ${z.kontraktDo} (${zl(p.pensja)}/kol.).`); continue;
        }
        n.etap = n.wstepna ? "zakonczona" : "medyczne"; n.odpowiedz = dzis + 1;
        n.dziennik.push(`🤝 ${z.agent ? `${z.agent}: „Mamy porozumienie”` : `${z.imie}: „Zgoda!”`} — ${n.wstepna ? "umowa wstępna podpisana" : "jutro badania medyczne"}.`);
        if (n.wstepna) { z.przyszlyKlub = { klubId: s.mojKlub, warunki: p }; wiad(s, `✍️ Umowa wstępna: ${nazwa(s, z)} przejdzie do Was latem za darmo (koniec jego kontraktu).`); }
      } else if (ocena >= progZawodnika(s) && n.rundyZaw < rundyZawodnika(s)) { // trudnosc: cierpliwość zawodnika/agenta (Średni: 0,85, 3 rundy)
        w.pensja = Math.round(((w.pensja + p.pensja) / 2) / 10) * 10; n.odpowiedz = dzis + 1e9;
        n.dziennik.push(`↩ ${z.agent ?? z.imie}: „Za mało.” Nowe oczekiwania: ${zl(w.pensja)}/kol. (runda ${n.rundyZaw}/3).`);
        wiad(s, `↩ ${z.agent ? `Agent ${dopOsoby(z)}` : nazwa(s, z)} odrzuca propozycję — oczekuje ${zl(w.pensja)}/kol. (do końca rozmów: ${odm(3 - n.rundyZaw, "runda", "rundy", "rund")}).`);
      } else {
        n.etap = "zerwana"; n.dziennik.push(`❌ ${z.agent ?? z.imie} zrywa rozmowy — warunki nie do przyjęcia.`);
        wiad(s, `❌ ${nazwa(s, z)} zerwał rozmowy kontraktowe.`);
      }
    } else if (n.etap === "medyczne") {
      if (n.uraz) continue;
      // rynekTransferowy: ryzyko oblanych badań wg historii urazów, wieku i obecnego urazu (zamiast stałych 5%)
      if (szansa(ryzykoMedyczne(z))) { n.uraz = true; n.odpowiedz = dzis + 1e9; n.dziennik.push("🩺 Badania wykazały uraz — zdecyduj: kontynuuj, renegocjuj kwotę albo zerwij."); wiad(s, `🩺 Badania medyczne ${nazwa(s, z)} wykazały uraz — decyzja w Transfery → Negocjacje.`); continue; }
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
    const { klubId, warunki } = z.przyszlyKlub;
    z.przyszlyKlub = undefined;
    if (klubId !== s.mojKlub) continue;
    const stary = z.klubId ? s.kluby[z.klubId] : undefined;
    if (stary) stary.zawodnicy = stary.zawodnicy.filter((x) => x !== z.id);
    z.klubId = null; s.wolni.push(z.id);
    (z as { _umowaWstepna?: boolean })._umowaWstepna = true;
    const r = negocjujTransfer(s, z.id, { kwota: 0, pensja: warunki.pensja, lata: warunki.lata, premia: warunki.premia, klauzula: warunki.klauzula || undefined });
    if (r.ok) ustawUmoweZaMecz(s, z, warunki.zaMecz); // #127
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
