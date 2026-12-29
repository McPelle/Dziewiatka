// Warunki umów transferowych klubów AI (kwota zgodna z kalibracją + klauzule) i ich wykonanie:
//  • kwota: cena rynkowa z efektem długości kontraktu (sezon.ts → cenaKupna: ostatni rok umowy ≈ 10–20% wartości,
//    długi kontrakt ≈ 105–130%) × popyt kupca wg cennika polskich lig (rynekTransferowy/wycena),
//  • amator: bez kwoty transferowej — zgoda klubu (deklaracja gry) + ekwiwalent za wyszkolenie albo „porozumienie”,
//  • klauzule: % od następnego transferu (sell-on), raty, bonus za występy / awans, klauzula odstępnego w nowym kontrakcie,
//  • wypożyczenia AI z opcją / obowiązkiem wykupu (rozliczane po sezonie).
import { cenaKupna, wyplacOdsprzedaz, wiadomosc } from "../sezon";
import { dlugoscKontraktu, koniecUmowy, kontraktTyp, nadajNumerNowemu, pensjaDla, przejscieDoKlubu } from "../swiat";
import { zapiszTransfer, type TypTransferu } from "../rejestrTransferow";
import { klauzulaOdstepnego, popytKupca, sufitKupca, wycenaTransferowa } from "../rynekTransferowy/wycena";
import { bierOsoby, dopKlubu, dopOsoby, zKlubu, imieINazwisko } from "../odmiana";
import { zl } from "../losuj";
import { jestAmatorem, zgodaNaZmiane } from "./amatorzy";
import { profilAgenta, prowizjaAgentaDla } from "./agenci";
import { prowizjaZwalniajacego } from "./agenciFifa";
import { stanRynku, wiesc } from "./stan";
import type { Rng } from "./los";
import type { Klub, StanGry, Zawodnik } from "../types";
import { czTer } from "../audyt2026/rodzaj";
import { premieUmowyAI } from "../aiKlubu/premieUmowy";

export interface WarunkiAI {
  kwota: number;
  typ: TypTransferu;          // kupno / ekwiwalent / wolny (zgoda bez kwoty)
  ods?: number;               // % od następnego transferu
  raty?: number;
  bonus?: { kwota: number; war: "mecze" | "awans"; prog?: number };
  opis?: string;              // np. powód zgody amatora
}

/** Kwota „bazowa” za zawodnika między klubami AI (przed licytacją). 0 = bez kwoty (amator / wolny). */
export function kwotaAI(s: StanGry, z: Zawodnik, sprzedajacy: Klub, kupiec: Klub): number {
  if (!z.klubId || jestAmatorem(z)) return 0;
  const weteranNizej = kupiec.poziom > sprzedajacy.poziom && z.wiek >= 31 ? 0.6 : 1;
  // Efekt długości kontraktu (sezon.ts → cenaKupna: 0,1–1,3 wartości) łagodzony do 0,6–1,4 — mnożnik szczebla z kalibracji
  // był dostrojony do samej wartości rynkowej, a w niższych ligach większość umów kończy się w ciągu roku (laboratorium przed/po).
  // rynekTransferowy/wycena: cennik polskich lig (wycena wg szczebla sprzedawcy × popyt kupca, sufit wydatku szczebla kupca)
  // zastępuje wartość × KALIBRACJA.cenaTransferuAI (kwoty Ekstraklasy i I ligi były kilkukrotnie zawyżone).
  const w = Math.max(1, wycenaTransferowa(s, z, sprzedajacy.poziom)), wsp = cenaKupna(s, z.id) / w;
  const kw = Math.round(Math.min(w * (0.5 + 0.5 * wsp / 0.75) * weteranNizej * popytKupca(kupiec.poziom, sprzedajacy.poziom), sufitKupca(s, kupiec.poziom)) / 100) * 100;
  // klub amatorski (okręgówka i niżej) nie płaci „ligowych” kwot — najwyżej kilka tysięcy (budżet z gminy i od sponsora)
  return Math.min(kw, sufitAmatorski(kupiec));
}
/** Audyt 2026: górna granica kwoty, jaką zapłaci klub amatorski / półzawodowy. Okręgówka i niżej — kilka tysięcy (budżet z gminy
 *  i od sponsora); IV liga — kilkadziesiąt tysięcy w najbogatszych klubach (doniesienia regionalnych mediów o „rekordach” IV lig
 *  rzędu 20–50 tys. zł). Wcześniej IV liga bez limitu (fuzzer: kupno do 145 tys. zł), a licytacja podbijała kwotę ponad limit. */
export function sufitAmatorski(kupiec: Klub): number {
  if (kupiec.poziom >= 6) return Math.round(3000 * (0.6 + kupiec.renoma) / 100) * 100;
  if (kupiec.poziom === 5) return Math.round(40_000 * (0.6 + kupiec.renoma) / 100) * 100;
  return Infinity;
}

/** Klauzula sell-on, której zażąda sprzedający (klub AI albo — przy wyjeździe za granicę — klub gracza dostaje ją w ofercie):
 *  klub niższy/równy sprzedaje młodego (≤ 23 l.) wyżej → zastrzega sobie część przyszłego zysku. Praktyka umów transferowych
 *  (sell-on clause, zwykle 10–30% kwoty następnego transferu). Szanse i stawki: MODEL. `poziomKupca` 0 = klub zagraniczny.
 *  Zwraca % albo undefined. Kolejność losowań jak w dawnym warunkiAI (determinizm zapisów). */
export function odsprzedazAI(wiek: number, poziomSprzedawcy: number, poziomKupca: number, r: Rng): number | undefined {
  if (wiek <= 23 && poziomSprzedawcy >= poziomKupca && r.szansa(0.45)) return r.wybierz([10, 10, 15, 15, 20, 25]);
  if (r.szansa(0.08)) return r.wybierz([5, 10]);
  return undefined;
}

/** Pełne warunki umowy AI↔AI (null = klub amatora nie zgodził się na odejście). `presja` > 1 — licytacja podbiła cenę. */
export function warunkiAI(s: StanGry, z: Zawodnik, sprzedajacy: Klub, kupiec: Klub, r: Rng, presja = 1): WarunkiAI | null {
  if (jestAmatorem(z)) {
    const d = zgodaNaZmiane(s, z, kupiec, r);
    if (!d.zgoda) return null;
    if (d.ekwiwalent > 0) return { kwota: d.ekwiwalent, typ: "ekwiwalent", opis: d.powod };
    return { kwota: d.porozumienie, typ: d.porozumienie > 0 ? "zgoda" : "wolny", opis: d.powod };
  }
  // sesja 6 (2.1.20): rzadki wykup klauzuli odstępnego między klubami AI — kupiec z Ekstraklasy, klauzula nie wyżej niż 120% wyceny,
  // kupca stać na całość od razu, szansa 15% (MODEL; w polskich umowach klauzule głównie w Ekstraklasie — rynekTransferowy/wycena.ts)
  if (kupiec.poziom === 1 && z.klauzula && z.klauzula > 0 && kupiec.id !== s.mojKlub && sprzedajacy.id !== s.mojKlub
    && z.klauzula <= kwotaAI(s, z, sprzedajacy, kupiec) * 1.2 && kupiec.kasa >= z.klauzula && r.szansa(0.15)) return { kwota: z.klauzula, typ: "klauzula" };
  const kwota = Math.min(sufitAmatorski(kupiec), sufitKupca(s, kupiec.poziom), Math.round(kwotaAI(s, z, sprzedajacy, kupiec) * presja / 100) * 100); // wycena: licytacja nie przebija sufitu szczebla
  const w: WarunkiAI = { kwota, typ: kwota > 0 ? "kupno" : "wolny" };
  if (kwota <= 0) return w;
  { const ods = odsprzedazAI(z.wiek, sprzedajacy.poziom, kupiec.poziom, r); if (ods) w.ods = ods; }
  // raty: większe kwoty na szczeblu centralnym
  if (kwota >= 250_000 && kupiec.poziom <= 2 && r.szansa(0.5)) w.raty = r.int(2, 3);
  // bonus warunkowy (występy / awans kupującego)
  if (kwota >= 15_000 && r.szansa(0.3)) {
    const awans = kupiec.poziom > 1 && r.szansa(0.4);
    w.bonus = { kwota: Math.round(kwota * (0.1 + r.f() * 0.25) / 100) * 100, war: awans ? "awans" : "mecze", ...(awans ? {} : { prog: r.int(12, 22) }) };
  }
  return w;
}

/** Wykonanie transferu definitywnego między klubami AI (kasa, raty, klauzule, kadra, rejestr, kontrakt, numer). */
export function wykonajTransferAI(s: StanGry, z: Zawodnik, sprzedajacy: Klub, kupiec: Klub, w: WarunkiAI, r: Rng): void {
  const raty = Math.max(1, w.raty ?? 1);
  const teraz = raty > 1 ? Math.ceil(w.kwota / raty / 100) * 100 : w.kwota;
  kupiec.kasa -= teraz; sprzedajacy.kasa += w.kwota;
  if (raty > 1) kupiec.raty = [...(kupiec.raty ?? []), { kwota: Math.round((w.kwota - teraz) / (raty - 1) / 100) * 100, sezonow: raty - 1 }];
  if (w.kwota > 0) wyplacOdsprzedaz(s, z, w.kwota, sprzedajacy.id, kupiec.id); // stara klauzula sell-on (np. dla klubu-wychowawcy)
  if (w.ods) z.odsprzedaz = { klubId: sprzedajacy.id, proc: w.ods };
  // agencja pracuje też na zlecenie klubu sprzedającego (osobna umowa, nie jako przedstawiciel zawodnika) — maks. 10% kwoty (agenciFifa.ts)
  if (z.agent && w.kwota > 0) { const p = profilAgenta(z.agent).prowizjaKlub; if (p > 0) sprzedajacy.kasa -= prowizjaZwalniajacego(w.kwota, p); }
  if (w.bonus) stanRynku(s).bon.push({ z: z.id, dla: sprzedajacy.id, pl: kupiec.id, kw: w.bonus.kwota, war: w.bonus.war, prog: w.bonus.prog, pz: kupiec.poziom, do: (s.koniecSezonu ? s.sezon + 1 : s.sezon) + (w.bonus.war === "awans" ? 1 : 0) });
  sprzedajacy.zawodnicy = sprzedajacy.zawodnicy.filter((x) => x !== z.id);
  z.klubId = kupiec.id; if (!kupiec.zawodnicy.includes(z.id)) kupiec.zawodnicy.push(z.id);
  przejscieDoKlubu(s, z, kupiec.nazwa); zapiszTransfer(s, z, sprzedajacy.nazwa, kupiec.nazwa, w.typ, w.kwota || undefined);
  z.pensja = pensjaDla(z.umiej, kupiec.poziom, s);
  const lataUmowy = dlugoscKontraktu(kupiec.poziom, false, z.wiek);
  z.kontraktTyp = kontraktTyp(kupiec.poziom); z.kontraktDo = koniecUmowy(s, lataUmowy, z.wiek);
  // P71: klub pozyskujący AI płaci agentowi zawodnika tym samym kodem co gracz (rozliczenieAgenta — limity 5% / 3%, małoletni bez umowy zawodowej 0 zł)
  if (z.agent) kupiec.kasa -= prowizjaAgentaDla(z.agent, z.pensja, lataUmowy, z);
  premieUmowyAI(s, z, kupiec); // 2.1.25: premie za gole i występy jak w umowach gracza
  // nowy kontrakt = nowa klauzula odstępnego (stara przepada); tylko zawodowcy
  { const kl = klauzulaOdstepnego(s, z, kupiec.poziom, r.f(), r.f()); if (kl) z.klauzula = kl; else delete z.klauzula; } // wycena: klauzule rzadkie, głównie Ekstraklasa
  z.wystawiony = undefined; z.prosiOTransfer = false;
  nadajNumerNowemu(s, kupiec, z);
}

/** Opcja / obowiązek wykupu przy wypożyczeniu AI→AI (dorosły zawodnik, kupujący stać na wykup). */
export function opcjaWykupuAI(s: StanGry, z: Zawodnik, sprzedajacy: Klub, kupiec: Klub, r: Rng): void {
  if (z.wiek < 19 || jestAmatorem(z) || kupiec.poziom > sprzedajacy.poziom + 1 || !r.szansa(0.35)) return;
  const kw = Math.round(Math.min(sufitKupca(s, kupiec.poziom), kwotaAI(s, z, sprzedajacy, kupiec) * (0.8 + r.f() * 0.5)) / 100) * 100; // wycena: sufit szczebla
  if (kw <= 0 || kupiec.kasa < kw * 0.6) return;
  z.wykup = { kwota: kw, obowiazek: r.szansa(0.25), klubId: sprzedajacy.id };
}

/** Po sezonie (przed powrotami z wypożyczeń): kluby AI korzystają z opcji wykupu (dobry sezon + pieniądze) albo
 *  wykonują obowiązek wykupu. Także wypożyczeni OD gracza z opcją wykupu. Wołane z sezon.ts (nowySezonWlasciwy). */
export function rozliczWykupyAI(s: StanGry, r: Rng): string[] {
  const out: string[] = [];
  for (const z of Object.values(s.zawodnicy)) {
    if (!z.wykup || !z.macierzysty || !z.klubId || z.klubId === s.mojKlub) continue; // wykup gracza — zakonczWypozyczenia
    const kupiec = s.kluby[z.klubId], wlasciciel = s.kluby[z.wykup.klubId];
    if (!kupiec || !wlasciciel) { z.wykup = undefined; continue; }
    const kol = Math.max(1, s.ligi[kupiec.poziom - 1]?.terminarz.length ?? 30);
    const gral = (z.mecze ?? 0) / kol;
    const chce = z.wykup.obowiazek || (gral >= 0.45 && r.szansa(0.7)) || (gral >= 0.25 && r.szansa(0.3));
    const kw = z.wykup.kwota;
    if (!chce || kupiec.kasa < kw) { z.wykup = undefined; continue; }
    kupiec.kasa -= kw; wlasciciel.kasa += kw;
    wyplacOdsprzedaz(s, z, kw, wlasciciel.id, kupiec.id); // sell-on od kwoty wykupu (jak transfery.wykupZWypozyczenia)
    z.macierzysty = undefined; z.wypozyczenieDo = undefined; z.juniorMacierzysty = undefined;
    if (z.pensjaPelna) { z.pensja = Math.max(pensjaDla(z.umiej, kupiec.poziom, s), Math.min(z.pensjaPelna, z.pensja * 1.3)); z.pensjaPelna = undefined; z.doplataMacierzystego = undefined; }
    z.kontraktDo = koniecUmowy({ sezon: s.sezon + 1 }, dlugoscKontraktu(kupiec.poziom, false, z.wiek), z.wiek); premieUmowyAI(s, z, kupiec); // 2.1.25
    zapiszTransfer(s, z, wlasciciel.nazwa, kupiec.nazwa, "kupno", kw);
    const ob = z.wykup.obowiazek; z.wykup = undefined;
    const t = `🔁 ${kupiec.nazwa} ${ob ? `${czTer(kupiec.nazwa, "wykupuje", "wykupują")} (obowiązek z umowy) ${bierOsoby(z)}` : `${czTer(kupiec.nazwa, "korzysta", "korzystają")} z opcji wykupu ${dopOsoby(z)}`} ${zKlubu(wlasciciel.nazwa)} za ${zl(kw)}.`; // audyt r7: przypadki osoby po czasowniku
    if (wlasciciel.id === s.mojKlub) wiadomosc(s, `${t} Pieniądze trafiają do Waszej kasy.`); else out.push(t);
  }
  return out;
}

/** Bonusy z umów transferowych: wypłata po spełnieniu warunku, wygaśnięcie po terminie. Codziennie (tanio) + po sezonie. */
export function rozliczBonusy(s: StanGry, poSezonie = false): void {
  const st = stanRynku(s); if (!st.bon.length) return;
  st.bon = st.bon.filter((b) => {
    const z = s.zawodnicy[b.z], pl = s.kluby[b.pl], dla = s.kluby[b.dla];
    if (!pl || !dla) return false;
    const spelniony = b.war === "awans" ? pl.poziom < b.pz : poSezonie && s.sezon === b.do && !!z && z.klubId === pl.id && (z.mecze ?? 0) >= (b.prog ?? 15);
    if (spelniony) {
      pl.kasa -= b.kw; dla.kasa += b.kw;
      const co = b.war === "awans" ? `awans ${dopKlubu(pl.nazwa)}` : `${b.prog ?? 15} występów ${z ? `${imieINazwisko(z)}` : "zawodnika"}`;
      if (dla.id === s.mojKlub) wiesc(s, "g", `💰 Bonus z umowy transferowej: ${co} — ${pl.nazwa} ${czTer(pl.nazwa, "przelewa", "przelewają")} ${zl(b.kw)}.`, true);
      if (pl.id === s.mojKlub) wiesc(s, "g", `💸 Bonus z umowy transferowej dla ${dopKlubu(dla.nazwa)} (${co}): ${zl(b.kw)}.`, true);
      return false;
    }
    return b.war === "mecze" ? !(poSezonie && s.sezon >= b.do) : s.sezon <= b.do; // występy liczone w pierwszym sezonie po transferze
  });
}
