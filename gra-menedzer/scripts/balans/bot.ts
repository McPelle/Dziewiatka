// Bot-trener dla balansera: decyzje gracza w kilku stylach, wyłącznie przez publiczne API silnika (to samo, co klika UI).
// Każda decyzja jest zliczana w `Dziennik` (ile wydano na transfery, ile zarobiono na sprzedaży, ile kosztowały budowy…),
// żeby raport mógł powiązać decyzje z wynikiem.
import {
  rynek, kup, cenaKupna, zwolnijZawodnika, bilansKolejki, pensjaPoTransferze, przyjmijOferte, oknoOtwarte,
  ofertySponsorow, umowaSponsora, blokadaSlotu, podpiszSponsora, SPONSOR_GRUPY, rozbudujAkademie, kosztAkademii, poziomAkademii,
  rozbudujObiekt, kosztObiektu, wymogObiektu, poziomObiektu, MAX_POZIOM_OBIEKTU, rozbudujStadion, kosztRozbudowy,
  odpowiedzKonferencja, przyjmijPropozycjeTrenera, sugerowanaCenaSprzedazy, wystawNaSprzedaz, przyjmijOferteTrenera, latDoKonca,
} from "../../src/engine/sezon";
import { juniorzy, promujJuniora } from "../../src/engine/juniorzy";
import { wybierzWariant } from "../../src/engine/budzetZarzadu";
import { tematyRozmowy, zastosujRozmowe } from "../../src/engine/rozmowy";
import { silaKlubu, wartosc } from "../../src/engine/swiat";
import type { StanGry, Zawodnik, Obiekty } from "../../src/engine/types";

export type Styl = "rozsadny" | "agresywny" | "oszczedny" | "mlodziezowy" | "handlarz" | "bierny";
export const STYLE: Styl[] = ["rozsadny", "agresywny", "oszczedny", "mlodziezowy", "handlarz", "bierny"];
export const OPIS_STYLU: Record<Styl, string> = {
  rozsadny: "rozsądny — wzmocnienia w granicach budżetu, sponsorzy, akademia przy nadwyżce, konferencje i rozmowy z zawodnikami",
  agresywny: "agresywny finansowo — budżet „ambitny”, do 6 wzmocnień za ~90% kasy, budowy, przyjmuje oferty pracy z wyższych lig",
  oszczedny: "oszczędny — budżet „oszczędny”, tylko wolni zawodnicy, sprzedaje na każdą rozsądną ofertę, bez budów",
  mlodziezowy: "młodzieżowy — akademia na maksa, promocja juniorów, kupuje tylko ≤ 21 lat z potencjałem",
  handlarz: "handlarz (sonda exploitu) — kupuje tanio (koniec umowy, amatorzy, wolni), wystawia po wartości rynkowej",
  bierny: "bierny (grupa kontrolna) — tylko „Dalej”: przyjmuje przedłużenie umowy, nic więcej",
};

/** Liczniki decyzji w sezonie (zerowane w nowym sezonie przez karierę). */
export interface Dziennik {
  kupieni: number; wydaneTransfery: number; sprzedani: number; wplywySprzedaz: number;
  budowy: number; wydaneBudowy: number; akademia: number; sponsorzyNowi: number; juniorzyPromowani: number;
  konferencjeZarzad: number; konferencje: number; rozmowy: number; ofertyPracyPrzyjete: number;
  /** handlarz: koszt zakupu zawodników, których potem sprzedano (do zysku z obrotu). */
  kosztSprzedanych: number;
}
export const nowyDziennik = (): Dziennik => ({ kupieni: 0, wydaneTransfery: 0, sprzedani: 0, wplywySprzedaz: 0, budowy: 0, wydaneBudowy: 0, akademia: 0, sponsorzyNowi: 0, juniorzyPromowani: 0, konferencjeZarzad: 0, konferencje: 0, rozmowy: 0, ofertyPracyPrzyjete: 0, kosztSprzedanych: 0 });

interface Parametry {
  maxKupno: number; udzialKasy: number; minPrzewaga: number; maxWiek: number; tylkoWolni: boolean;
  wariant?: "oszczedny" | "zrownowazony" | "ambitny";
  sponsorzy: boolean; akademiaPrzy: number; budowyPrzy: number; konferencje: "zarzad" | "motywacja" | null; rozmowy: boolean;
  sprzedajPrzy: number; juniorzy: boolean; ofertyPracy: boolean; handel: boolean;
}
const P: Record<Styl, Parametry> = {
  rozsadny: { maxKupno: 3, udzialKasy: 0.4, minPrzewaga: 3, maxWiek: 33, tylkoWolni: false, wariant: "zrownowazony", sponsorzy: true, akademiaPrzy: 3, budowyPrzy: 6, konferencje: "zarzad", rozmowy: true, sprzedajPrzy: 1.5, juniorzy: true, ofertyPracy: false, handel: false },
  agresywny: { maxKupno: 6, udzialKasy: 0.9, minPrzewaga: 2, maxWiek: 34, tylkoWolni: false, wariant: "ambitny", sponsorzy: true, akademiaPrzy: 0, budowyPrzy: 2, konferencje: "motywacja", rozmowy: false, sprzedajPrzy: 3, juniorzy: false, ofertyPracy: true, handel: false },
  oszczedny: { maxKupno: 2, udzialKasy: 0.15, minPrzewaga: 4, maxWiek: 32, tylkoWolni: true, wariant: "oszczedny", sponsorzy: true, akademiaPrzy: 0, budowyPrzy: 0, konferencje: null, rozmowy: false, sprzedajPrzy: 0.8, juniorzy: false, ofertyPracy: false, handel: false },
  mlodziezowy: { maxKupno: 2, udzialKasy: 0.3, minPrzewaga: 0, maxWiek: 21, tylkoWolni: false, wariant: "zrownowazony", sponsorzy: true, akademiaPrzy: 1.2, budowyPrzy: 0, konferencje: "zarzad", rozmowy: true, sprzedajPrzy: 2.5, juniorzy: true, ofertyPracy: false, handel: false },
  handlarz: { maxKupno: 5, udzialKasy: 0.8, minPrzewaga: -6, maxWiek: 30, tylkoWolni: false, wariant: "zrownowazony", sponsorzy: true, akademiaPrzy: 0, budowyPrzy: 0, konferencje: null, rozmowy: false, sprzedajPrzy: 1.1, juniorzy: false, ofertyPracy: false, handel: true },
  bierny: { maxKupno: 0, udzialKasy: 0, minPrzewaga: 99, maxWiek: 0, tylkoWolni: true, sponsorzy: false, akademiaPrzy: 0, budowyPrzy: 0, konferencje: null, rozmowy: false, sprzedajPrzy: 0, juniorzy: false, ofertyPracy: false, handel: false },
};

const kadra = (s: StanGry): Zawodnik[] => s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
const top11 = (s: StanGry) => new Set([...kadra(s)].sort((a, b) => b.umiej - a.umiej).slice(0, 11).map((z) => z.id));

/** Koszt zakupu (z premią i prowizją) — różnica kasy przed/po `kup`. */
function kupILicz(s: StanGry, id: string, d: Dziennik, ceny: Map<string, number>): boolean {
  const k = s.kluby[s.mojKlub]; const przed = k.kasa;
  if (kup(s, id) !== null) return false;
  const koszt = przed - k.kasa; d.kupieni++; d.wydaneTransfery += koszt; ceny.set(id, koszt);
  return true;
}

/** Wzmocnienia (przed sezonem i zimą). */
export function transfery(s: StanGry, styl: Styl, d: Dziennik, ceny: Map<string, number>) {
  const p = P[styl]; if (p.maxKupno <= 0) return;
  const moj = s.kluby[s.mojKlub];
  const r = rynek(s);
  const okno = oknoOtwarte(s);
  let kand = [...r.wolni, ...(okno && !p.tylkoWolni ? r.zKlubow : [])].filter((z) => z.wiek <= p.maxWiek && !z.kontuzja);
  if (p.handel) {
    // handlarz: najlepszy stosunek wartości rynkowej do ceny (amatorzy i końcówki umów są za grosze)
    kand = kand.filter((z) => (z.wiek <= 26 || z.kontraktTyp === "amator") && wartosc(z) > 0)
      .sort((a, b) => wartosc(b) / (cenaKupna(s, b.id) + 100) - wartosc(a) / (cenaKupna(s, a.id) + 100));
  } else if (styl === "mlodziezowy") kand.sort((a, b) => (b.potencjal + b.umiej) - (a.potencjal + a.umiej));
  else kand.sort((a, b) => b.umiej - a.umiej);
  let kupione = 0, prob = 0;
  for (const z of kand) {
    if (kupione >= p.maxKupno || prob > 40) break;
    if (moj.zawodnicy.length >= 25) break;
    const zs = kadra(s).filter((x) => x.poz === z.poz).sort((a, b) => a.umiej - b.umiej);
    const najsl = zs[0];
    if (!p.handel && najsl && z.umiej < najsl.umiej + p.minPrzewaga) continue;
    if (styl === "mlodziezowy" && najsl && z.potencjal < najsl.umiej + 6) continue;
    const cena = cenaKupna(s, z.id);
    if (cena > moj.kasa * p.udzialKasy) continue;
    if (styl !== "agresywny" && bilansKolejki(s, pensjaPoTransferze(s, z.id) - (najsl?.pensja ?? 0)).bilans < 0) continue;
    prob++;
    if (kupILicz(s, z.id, d, ceny)) {
      kupione++;
      if (p.handel) wystawNaSprzedaz(s, z.id, Math.max(sugerowanaCenaSprzedazy(s, z.id), 100));
      if (moj.zawodnicy.length > 22 && najsl && !p.handel) zwolnijZawodnika(s, najsl.id);
    }
  }
}

/** Odpowiedzi na oferty za zawodników (codziennie — oferty wygasają). */
export function oferty(s: StanGry, styl: Styl, d: Dziennik, ceny: Map<string, number>) {
  const p = P[styl]; if (!p.sprzedajPrzy || !s.oferty.length || !oknoOtwarte(s)) return;
  const t11 = top11(s);
  for (let i = s.oferty.length - 1; i >= 0; i--) {
    const o = s.oferty[i]; if ((o.typ ?? "kupno") !== "kupno") continue;
    const z = s.zawodnicy[o.zawodnikId]; if (!z) continue;
    const ref = Math.max(100, sugerowanaCenaSprzedazy(s, z.id));
    const kluczowy = t11.has(z.id) && !p.handel && styl !== "oszczedny";
    if (kluczowy || o.kwota < ref * p.sprzedajPrzy) continue;
    const k = s.kluby[s.mojKlub]; const przed = k.kasa;
    if (przyjmijOferte(s, i) === null) { d.sprzedani++; d.wplywySprzedaz += k.kasa - przed; d.kosztSprzedanych += ceny.get(z.id) ?? 0; }
  }
}

/** Decyzje przedsezonowe: budżet, sponsorzy, akademia, budowy, juniorzy, przedłużenie kontraktu. */
export function przedSezonem(s: StanGry, styl: Styl, d: Dziennik) {
  const p = P[styl]; const k = s.kluby[s.mojKlub];
  if (p.wariant) wybierzWariant(s, p.wariant);
  if (p.sponsorzy) {
    for (const typ of new Set(SPONSOR_GRUPY.flatMap((g) => g.typy))) {
      if (umowaSponsora(s, typ) || blokadaSlotu(k, typ)) continue;
      const of = ofertySponsorow(s, typ).sort((a, b) => b.wartosc - a.wartosc)[0];
      if (of && podpiszSponsora(s, of) === null) d.sponsorzyNowi++;
    }
  }
  if (p.akademiaPrzy > 0 && poziomAkademii(k) < 5 && k.kasa > kosztAkademii(s) * p.akademiaPrzy) {
    const c = kosztAkademii(s); if (rozbudujAkademie(s) === null) { d.akademia++; d.wydaneBudowy += c; }
  }
  if (p.budowyPrzy > 0) {
    const typy: (keyof Obiekty)[] = ["gastronomia", "parking", "sklep", "toalety", "kasy", "strefaKibica", "loze", "telebim", "zadaszenie"];
    for (const t of typy) {
      if (poziomObiektu(k, t) >= MAX_POZIOM_OBIEKTU || wymogObiektu(k, t, s.sezon)) continue;
      const c = kosztObiektu(s, t); if (k.kasa < c * p.budowyPrzy) continue;
      if (rozbudujObiekt(s, t as never) === null) { d.budowy++; d.wydaneBudowy += c; }
    }
    const c = kosztRozbudowy(s);
    if (styl === "agresywny" && c > 0 && k.kasa > c * p.budowyPrzy * 2 && rozbudujStadion(s, 1) === null) { d.budowy++; d.wydaneBudowy += c; }
  }
  if (p.juniorzy) {
    const slabi = [...kadra(s)].sort((a, b) => a.umiej - b.umiej);
    const prog = slabi[Math.min(slabi.length - 1, 4)]?.umiej ?? 0;
    for (const j of juniorzy(s).sort((a, b) => b.umiej - a.umiej)) {
      if (k.zawodnicy.length >= 24) break;
      const warto = styl === "mlodziezowy" ? j.umiej >= prog - 4 || j.potencjal >= prog + 12 : j.umiej >= prog;
      if (warto && promujJuniora(s, j.id) === null) d.juniorzyPromowani++;
    }
  }
}

/** Codzienne drobiazgi: przedłużenie kontraktu, konferencje, oferty pracy, handel. */
export function codziennie(s: StanGry, styl: Styl, d: Dziennik, ceny: Map<string, number>) {
  const p = P[styl];
  if (s.propozycjaTrenera?.status === "otwarta") przyjmijPropozycjeTrenera(s);
  if (p.konferencje && s.konferencja) {
    let g = 0;
    while (s.konferencja && g++ < 8) {
      const op = s.konferencja.opcje ?? [];
      if (!op.length) { s.konferencja = undefined; break; }
      const ocena = (o: (typeof op)[number]) => p.konferencje === "zarzad" ? o.zarzad * 3 + o.morale + (o.kibice ?? 0) : (o.motywacja ?? 0) * 400 + o.morale + o.zarzad;
      let best = 0; op.forEach((o, i) => { if (ocena(o) > ocena(op[best])) best = i; });
      d.konferencjeZarzad += op[best].zarzad; d.konferencje++;
      odpowiedzKonferencja(s, best);
    }
  }
  if (p.ofertyPracy && s.ofertyTrenera?.length) {
    const poz = s.kluby[s.mojKlub].poziom;
    const i = s.ofertyTrenera.findIndex((o) => !o.obecny && s.kluby[o.klubId] && s.kluby[o.klubId].poziom < poz);
    if (i >= 0 && przyjmijOferteTrenera(s, i) === null) d.ofertyPracyPrzyjete++;
  }
  oferty(s, styl, d, ceny);
}

/** Raz w tygodniu: rozmowy indywidualne (sonda: czy rozmowy „za darmo” windują morale do 100). */
export function tygodniowo(s: StanGry, styl: Styl, d: Dziennik) {
  if (!P[styl].rozmowy) return;
  for (const z of kadra(s)) {
    if (z.morale >= 90) continue;
    const t = tematyRozmowy(s, z);
    let best: { o: Parameters<typeof zastosujRozmowe>[2]; w: number } | null = null;
    for (const tem of t) for (const o of tem.opcje) {
      if (o.obietnica || o.podwyzka || o.kapitan) continue;
      if (!best || o.morale > best.w) best = { o, w: o.morale };
    }
    if (best && best.w > 0) { zastosujRozmowe(s, z, best.o); d.rozmowy++; }
  }
}

/** Handlarz: ponowne wystawienie zawodników, którzy zostali w klubie (oferty wygasają). */
export function handel(s: StanGry, styl: Styl) {
  if (!P[styl].handel || !oknoOtwarte(s)) return;
  const t11 = top11(s);
  for (const z of kadra(s)) if (!z.wystawiony && !t11.has(z.id) && latDoKonca(s, z) >= 0) wystawNaSprzedaz(s, z.id, Math.max(100, sugerowanaCenaSprzedazy(s, z.id)));
}

export const silaMoja = (s: StanGry) => silaKlubu(s, s.mojKlub);
