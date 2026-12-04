// Finanse akademii: rozbicie pozycji „młodzież” z planu budżetu klubu (generatorFinansow) na realne składniki, składki
// rodziców, dzieci w szkoleniu, dodatkowe przepływy wynikające z decyzji gracza (polityka składek, obozy, internat,
// stypendia) i dotacji (certyfikacja, granty). Kwoty ludzkie: setki niżej, tysiące wyżej.
import { budzetKlubu } from "../generatorFinansow/budzet";
import { samorzadNazwa, gminaKlubu } from "../generatorFinansow/gminy";
import { KATEGORIE } from "../generatorTalentow/kategorie";
import { zostaloWRoczniku } from "../generatorTalentow/roczniki";
import type { Klub, StanGry } from "../types";
import { typowaSkladka } from "./realia";
import { duzeMiasto, ksiega } from "./stan";
import type { StanAkademii } from "./typy";
import { dotacjaCertyfikatu } from "./certyfikacja";

const okr = (x: number) => (Math.abs(x) >= 50_000 ? Math.round(x / 1000) * 1000 : Math.round(x / 100) * 100);

/** Dzieci i młodzież w szkoleniu (wszystkie roczniki U-7…U-19). */
export function dzieciWSzkoleniu(k: Klub): number {
  let n = 0;
  for (const kat of KATEGORIE) n += zostaloWRoczniku(k, kat.u) * (k.poziom >= 7 ? 0.55 : 1);
  return Math.round(n + (k.juniorzy?.length ?? 0) * 0.3);
}

export interface PozycjaAkad { nazwa: string; kwota: number; opis?: string }
export interface FinanseAkademii {
  koszt: number; pozycjeKosztow: PozycjaAkad[]; przychody: PozycjaAkad[]; dzieci: number; skladka: number; skladkaTypowa: number; saldoPolityki: number;
}

/** Roczne finanse akademii (plan sezonu). Koszt = pozycja „młodzież” z budżetu klubu; przychody — składki, dotacje, obozy. */
export function finanseAkademii(s: StanGry, st: StanAkademii): FinanseAkademii {
  const k = s.kluby[st.klubId];
  const b = budzetKlubu(s, k);
  const koszt = b.koszty.find((x) => x.kod === "mlodziez")?.kwota ?? 0;
  const p = k.poziom;
  const udz: [string, number, string?][] = [
    ["Trenerzy i koordynatorzy", 0.42, p <= 3 ? "umowy o pracę i zlecenia, premie za awanse roczników" : "ryczałty i zlecenia — często po pracy zawodowej"],
    ["Boiska i hala zimą", 0.17, p <= 4 ? "boiska boczne, wynajem hali i balonu" : "orlik gminny, sala gimnastyczna w szkole"],
    ["Wyjazdy, turnieje, sędziowie", 0.13, "busy na mecze lig młodzieżowych, wpisowe na turnieje"],
    ["Sprzęt i stroje", 0.09, "piłki, znaczniki, komplety meczowe roczników"],
    ["Badania lekarskie i ubezpieczenie", 0.06, "karty zdrowia w przychodni sportowej, polisa NNW grup"],
    ...(st.polityka.obozy ? [["Obozy i zgrupowania", 0.08, "letni obóz roczników, zimowe zgrupowanie"] as [string, number, string]] : []),
    ["Administracja i dokumentacja", 0.05, "Extranet, zgłoszenia, sprawozdania z dotacji"],
  ];
  const suma = udz.reduce((a, x) => a + x[1], 0);
  const pozycjeKosztow = udz.map(([nazwa, w, opis]) => ({ nazwa, kwota: okr((koszt * w) / suma), opis }));
  const dzieci = dzieciWSzkoleniu(k);
  const skladkaTypowa = typowaSkladka(p, duzeMiasto(k));
  const skladka = st.polityka.skladka;
  const placacy = Math.round(dzieci * (skladka > skladkaTypowa * 1.3 ? 0.78 : 0.86)); // część rodzin zwolniona (rodzeństwo, trudna sytuacja)
  const wplywySkladek = okr(placacy * skladka * 10);
  const pozaBudzetem = wplywySkladek > koszt * 0.85; // niżej składki idą wprost na trenerów grup i wynajem orlika (UKS / sekcja)
  const cert = dotacjaCertyfikatu(s, st);
  const g = gminaKlubu(k.miasto);
  const przychody: PozycjaAkad[] = [
    { nazwa: "Składki rodziców", kwota: wplywySkladek, opis: skladka > 0 ? `${skladka} zł miesięcznie × ${placacy} płacących, 10 miesięcy${pozaBudzetem ? " — większość idzie prosto na trenerów grup i wynajem orlika, poza kasą klubu" : ""}` : "szkolenie bezpłatne — klub pokrywa całość" },
    { nazwa: "Program Certyfikacji (drużyny dziecięce)", kwota: cert.kwota, opis: cert.kwota ? `${cert.druzyny} drużyn × stawka poziomu; wkład własny ${cert.wklad.toLocaleString("pl-PL")} zł` : "brak certyfikatu z dotacją" },
    { nazwa: `Dotacja celowa — ${samorzadNazwa(g)}`, kwota: okr(Math.min(koszt * 0.25, 1500 + g.tys * (p <= 4 ? 220 : 120))), opis: "konkurs na szkolenie dzieci i młodzieży (w planie budżetu klubu)" },
  ];
  // saldo decyzji gracza względem typowej składki (płynie co miesiąc do kasy — dodatkowe wobec planu budżetu)
  const limit = koszt * 0.5 + 2000; // większość różnicy i tak zostaje w grupach (trenerzy, sprzęt) — do kasy klubu trafia część
  const saldoPolityki = okr(Math.max(-limit, Math.min(limit, (skladka - skladkaTypowa) * placacy * 10 * 0.6)));
  return { koszt, pozycjeKosztow, przychody, dzieci, skladka, skladkaTypowa, saldoPolityki };
}

/** Miesięczne przepływy akademii do kasy klubu (wołane co ~4 tygodnie): polityka składek, internat, stypendia. */
export function miesiacFinansow(s: StanGry, st: StanAkademii): number {
  const k = s.kluby[st.klubId]; const kk = ksiega(st, s.sezon);
  const f = finanseAkademii(s, st);
  let saldo = 0;
  const skl = Math.round(f.saldoPolityki / 10);
  kk.skladki += skl; saldo += skl;
  const stypendia = -Object.values(st.umowy).reduce((a, u) => a + (u.typ === "zawodowa" ? u.stypendium : 0), 0);
  kk.stypendia += stypendia; saldo += stypendia;
  if (st.polityka.internat) {
    const mieszk = (k.juniorzy ?? []).length * (k.poziom <= 2 ? 0.35 : 0.2);
    const koszt = -Math.round(mieszk * (k.poziom <= 2 ? 1400 : 900) / 100) * 100;
    kk.internat += koszt; saldo += koszt;
  }
  k.kasa += saldo;
  return saldo;
}
