// Generator sponsorów klubu — API dla UI (ekran Sponsorzy) i migracji zapisu. Haki silnika: ./haki (bez importu sezon.ts).
//   szukajPartnerow(s, typ)        — 3 oferty dla slotu (agencja / firma / lokalny / były zawodnik / gmina / barter)
//   negocjuj(s, id, żądanie)        — negocjacje (./negocjacje)
//   podpiszOferte(s, id)            — prawo (branże), wyłączność, kara za zerwanie, zaliczka, prowizja agencji, zgłoszenie stroju
//   rozstrzygnijSprawe(s, id, opcja) — sprawy sponsorów (./sprawy)
//   dzialanieObslugi / ustawObsluge — eventy, wizyty zawodników, posty, poziom obsługi partnerów
//   przepisyReklam(s), zaslonyUefa(s), podsumowanieSponsorow(s) — dane do zakładek Wymogi / Przepisy / Raporty
import { blokadaSlotu, LOKALNI, nazwaSponsora, podpiszSponsora, PRODUCENCI, SPONSORZY_NAZWY } from "../sezon";
import { nowaNazwaSponsora } from "../poprawkiGracza/sponsorzy";
import { zasadyReklam } from "../generatorReklamStroju/zasady";
import type { SponsorTyp, StanGry } from "../types";
import { BRANZE, ZAKAZY_KRAJOW, ocenaPrawna } from "./branze";
import { aktywniS, celSatysfakcji, dzialanieObslugi, kosztObslugi, realizacja, umowaS, zapewnijWarunki } from "./obsluga";
import { branzaZNazwy, generujOferte } from "./oferty";
import { sprawaNaming } from "./sprawy";
import { DNI_ZGLOSZENIA, NAZWA_SZCZEBLA, centralny, widelki } from "./szczebel";
import { dzienGry, mojKlub, stanSponsoringu, szczebelKlubu, wiad, zaokr, zlS } from "./stan";
import type { OfertaSponsora, ZrodloOferty } from "./typy";

export { negocjuj, odrzucOferte, ZADANIA, zadanieDostepne, type ZadanieNegocjacji } from "./negocjacje";
export { rozstrzygnijSprawe } from "./sprawy";
export { dzialanieObslugi, celSatysfakcji, realizacja, kosztObslugi, WAGA_TYPU } from "./obsluga";
export { BRANZE, ZAKAZY_KRAJOW, ocenaPrawna } from "./branze";
export { widelki, NAZWA_SZCZEBLA, WIDELKI_GLOWNY, szczebelSponsorski } from "./szczebel";
export { stanSponsoringu, osobaPoId, szczebelKlubu } from "./stan";
export type * from "./typy";

const MIEJSCA_KOSZULKI: SponsorTyp[] = ["glowny", "rekaw", "plecy", "spodenki", "techniczny"];

/** Szukaj partnerów dla slotu: 3 oferty z różnych źródeł (raz na 7 dni na slot). */
export function szukajPartnerow(s: StanGry, typ: SponsorTyp): { oferty: OfertaSponsora[]; komunikat?: string } {
  const k = mojKlub(s); if (!k) return { oferty: [] };
  const blok = blokadaSlotu(k, typ); if (blok) return { oferty: [], komunikat: `Slot niedostępny: ${blok}.` };
  const st = stanSponsoringu(s); const d = dzienGry(s);
  const juz = st.oferty.filter((o) => o.sponsor.typ === typ && (o.status === "otwarta" || o.status === "kontra"));
  if ((st.szukano[typ] ?? -99) > d - 7) return { oferty: juz, komunikat: juz.length ? undefined : "Dział marketingu dzwonił do firm kilka dni temu — kolejne zapytania za tydzień." };
  st.szukano[typ] = d;
  const sz = szczebelKlubu(s);
  const zrodla: (ZrodloOferty | undefined)[] = sz === "klasaB" ? ["lokalny", "barter", "bylyZawodnik"] : sz === "klasaA" || sz === "okregowa" ? [undefined, "barter", typ === "glowny" ? "gmina" : "bylyZawodnik"] : [undefined, undefined, centralny(sz) ? undefined : "lokalny"];
  const nowe = zrodla.map((z, i) => generujOferte(s, typ, `szukaj|${d}|${i}`, { zrodlo: z, konkurencja: aktywniS(s).some((x) => x.typ === typ) }));
  st.oferty.unshift(...nowe);
  return { oferty: [...nowe, ...juz] };
}

/** Konflikty przed podpisem: prawo branży, wyłączność branżowa obecnych sponsorów. */
export function konfliktyOferty(s: StanGry, of: OfertaSponsora): string[] {
  const out: string[] = [];
  const u = of.sponsor.umowa;
  const pr = ocenaPrawna(u.branza, { typ: of.sponsor.typ, licencjaMF: u.licencjaMF }); if (pr.zakaz) out.push(pr.zakaz);
  for (const sp of aktywniS(s)) {
    if (sp.typ === of.sponsor.typ) continue;
    const w = umowaS(s, sp);
    if (w.klauzule.wylacznosc && w.branza === u.branza && u.branza !== "samorzad") out.push(`wyłączność branżowa ${sp.nazwa} (${BRANZE[u.branza].nazwa})`);
    if (u.klauzule.wylacznosc && w.branza === u.branza && u.branza !== "samorzad") out.push(`oferta wymaga wyłączności, a ${sp.nazwa} jest z tej samej branży`);
  }
  return out;
}

export function podpiszOferte(s: StanGry, id: string): string | null {
  const st = stanSponsoringu(s); const of = st.oferty.find((x) => x.id === id);
  if (!of || (of.status !== "otwarta" && of.status !== "kontra")) return "Oferta jest już nieaktualna.";
  const konf = konfliktyOferty(s, of); if (konf.length) return `Nie można podpisać: ${konf.join("; ")}.`;
  const k = mojKlub(s)!; const sz = szczebelKlubu(s);
  const sp = of.sponsor; const u = sp.umowa;
  u.podpisano = { sezon: s.sezon, dzien: dzienGry(s) };
  const b = podpiszSponsora(s, sp); if (b) return b;
  of.status = "podpisana";
  for (const o of st.oferty) if (o !== of && o.sponsor.typ === sp.typ && (o.status === "otwarta" || o.status === "kontra")) { o.status = "wycofana"; o.ostatniaOdpowiedz = "Klub wybrał innego partnera."; }
  if (u.agencja && sp.wartosc > 0) { const pr = zaokr(sp.wartosc * u.agencja.prowizja); k.kasa -= pr; wiad(s, `🧾 Prowizja agencji ${u.agencja.nazwa}: ${zlS(pr)} (${Math.round(u.agencja.prowizja * 100)}% rocznej kwoty).`); }
  if (!s.okres && s.kolejka > 0 && MIEJSCA_KOSZULKI.includes(sp.typ) && centralny(sz)) {
    const dni = DNI_ZGLOSZENIA[sz] ?? 7; u.zgloszenie = { stan: "oczekuje", doDnia: dzienGry(s) + dni };
    wiad(s, `📝 Zmiana sponsora na stroju w trakcie sezonu: klub zgłasza nowy wzór koszulki do organizatora rozgrywek (${NAZWA_SZCZEBLA[sz]}). Do zatwierdzenia (ok. ${dni} dni) ${sp.nazwa} widnieje na bandach i w programie, a nie na koszulce.`);
  }
  if (sp.typ === "stadionowy" && k.zalozony && s.sezon - k.zalozony >= 40 && k.poziom <= 5) sprawaNaming(s, sp);
  if (u.branza === "piwo") wiad(s, `🍺 ${sp.nazwa}: na koszulkach i bandach wyłącznie marka bezalkoholowa 0,0% — bez strojów juniorów i akademii.`);
  if (u.branza === "bukmacher") wiad(s, `🎲 ${sp.nazwa} (${u.licencjaMF}): komunikaty z informacją o ryzyku, bez udziału juniorów i akademii.`);
  return null;
}

export function ustawObsluge(s: StanGry, poziom: "minimalna" | "standard" | "premium"): void { stanSponsoringu(s).obsluga = poziom; }

/** Zasady reklam na strojach i stadionie dla klubu gracza (liga, Puchar Polski, UEFA) + prawo branż. */
export function przepisyReklam(s: StanGry) {
  const k = mojKlub(s)!; const sz = szczebelKlubu(s);
  const org = k.poziom === 1 ? "Ekstraklasa S.A." : k.poziom <= 4 ? "PZPN" : "ZPN";
  const liga = zasadyReklam({ rodzaj: "liga", poziom: k.poziom, nazwa: s.ligi?.[k.poziom - 1]?.nazwa ?? "", sezon: s.sezon, organizator: org } as never);
  const pp = zasadyReklam({ rodzaj: "pucharPolski", poziom: k.poziom, nazwa: "Puchar Polski", sezon: s.sezon, organizator: "PZPN" } as never);
  const uefa = zasadyReklam({ rodzaj: "uefa", poziom: 1, nazwa: "UEFA", sezon: s.sezon, organizator: "UEFA", fazaUefa: "ligowa" } as never);
  const prawo = [
    "Wyroby tytoniowe i e-papierosy — całkowity zakaz reklamy i sponsoringu.",
    "Alkohol — dozwolona tylko reklama piwa, nie do małoletnich; producent piwa nie może informować o sponsorowaniu meczu, więc na stroju i bandach jest marka bezalkoholowa 0,0%. Mocny alkohol — zakaz.",
    "Bukmacherzy — tylko z zezwoleniem Ministra Finansów; reklama bez udziału i bez kierowania do małoletnich (nie na strojach akademii), z informacją o ryzyku.",
    "Treści polityczne i religijne na strojach — zakazane (Przepisy gry, regulaminy PZPN i UEFA).",
    "Wyłączność branżowa w umowie — klub nie podpisze drugiego sponsora z tej samej branży.",
  ];
  const zmiana = centralny(sz)
    ? `Zmiana sponsora na stroju w trakcie sezonu: nowy wzór koszulki zgłaszany organizatorowi (${org}); do zatwierdzenia (ok. ${DNI_ZGLOSZENIA[sz] ?? 7} dni) drużyna gra w dotychczasowym wzorze.`
    : "W ligach ZPN zmiana sponsora na stroju nie wymaga zgłoszenia — wystarczy nowy komplet koszulek.";
  return { liga, pp, uefa, prawo, zmiana, kraje: ZAKAZY_KRAJOW };
}

/** Sponsorzy zasłaniani w meczu UEFA na wyjeździe (prawo kraju gospodarza). */
export function zaslonyUefa(s: StanGry): { kraj: string; sponsorzy: string[]; opis: string } | null {
  const e = s.europa; if (!e || e.faza !== "w_toku" || !e.przeciwnikDane) return null;
  const z = ZAKAZY_KRAJOW.find((x) => x.kraj === e.przeciwnikDane!.kraj); if (!z) return null;
  const lista = aktywniS(s).filter((sp) => z.branze.includes(umowaS(s, sp).branza)).map((sp) => sp.nazwa);
  return lista.length ? { kraj: z.kraj, sponsorzy: lista, opis: z.opis } : null;
}

/** Podsumowanie do UI. */
export function podsumowanieSponsorow(s: StanGry) {
  // sesja 2: ekran tylko czyta — warunki umów nadaje logika dnia (dzien.ts, koniec dnia; nowySezon), nie otwarcie ekranu
  const st = stanSponsoringu(s); const lista = aktywniS(s); const sz = szczebelKlubu(s);
  const gotowka = lista.reduce((a, x) => a + x.wartosc, 0);
  const barter = lista.reduce((a, x) => a + (umowaS(s, x).barter?.wartoscRoczna ?? 0) + (umowaS(s, x).sprzet?.wartoscRoczna ?? 0), 0);
  const sat = lista.length ? Math.round(lista.reduce((a, x) => a + umowaS(s, x).satysfakcja, 0) / lista.length) : 0;
  const raport = st.raporty[0];
  const ekw = st.raporty.filter((r) => r.sezon === s.sezon).reduce((a, r) => a + r.pozycje.reduce((b, p) => b + p.ekwiwalent, 0), 0);
  const frek = st.frekwencja.mecze ? Math.round(st.frekwencja.suma / st.frekwencja.mecze) : 0;
  return { gotowka, barter, sat, raport, ekw, frek, szczebel: NAZWA_SZCZEBLA[sz], widelkiGlowny: widelki(sz, "glowny"), otwarteSprawy: st.sprawy.filter((x) => !x.rozstrzygnieta).length,
    otwarteOferty: st.oferty.filter((o) => o.status === "otwarta" || o.status === "kontra").length, kosztObslugi: kosztObslugi(s) };
}

export const etykietaTypu = (t: SponsorTyp) => nazwaSponsora(t);

/** Migracja zapisu: stan, warunki umów, sponsor techniczny o nazwie lokalnej firmy → marka sprzętu sportowego. */
export function migrujSponsoring(s: StanGry): void {
  if (!s.mojKlub || !s.kluby?.[s.mojKlub]) return;
  stanSponsoringu(s);
  const uzyte = new Set((s.sponsorzy ?? []).map((x) => x.nazwa));
  for (const sp of s.sponsorzy ?? []) {
    const lokalnaNazwa = /\s/.test(sp?.nazwa ?? "") || LOKALNI.includes(sp?.nazwa) || SPONSORZY_NAZWY.includes(sp?.nazwa) || branzaZNazwy(sp?.nazwa ?? "", "techniczny") !== "odziezSportowa";
    if (sp?.typ === "techniczny" && !PRODUCENCI.includes(sp.nazwa) && lokalnaNazwa && sp.umowa?.branza !== "odziezSportowa") { sp.nazwa = nowaNazwaSponsora(s, "producent", uzyte); if (sp.umowa) sp.umowa.branza = "odziezSportowa"; }
  }
  zapewnijWarunki(s);
  // zapisy sprzed poprawki: stare umowy bukmacherskie bez zezwolenia MF / zakazane na strojach młodzieży
  for (const sp of s.sponsorzy ?? []) {
    const u = sp?.umowa; if (!u) continue;
    if ((sp.typ === "akademia" || sp.typ === "treningowy") && (u.branza === "bukmacher" || u.branza === "piwo")) u.branza = "uslugi";
    if (u.branza === "bukmacher" && !u.licencjaMF && u.zrodlo === "start") u.licencjaMF = `zezwolenie MF nr ${10 + (u.kwotaStala % 90)}/${u.odSezonu ?? s.sezon}`;
  }
}

export { dzialanieObslugi as dzialanie, celSatysfakcji as satysfakcjaSkladniki, realizacja as realizacjaUmowy };
