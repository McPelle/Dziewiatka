// Punkt 13 — pieniądze w niższych ligach, wyłącznie legalnie: umowa amatorska (bez wynagrodzenia, zwrot kosztów dojazdu),
// umowa „za występ” (wspólne pole z.umowaZaMecz), umowa zlecenia, kontrakt; premia za wygraną wg regulaminu premiowego
// klubu, stypendium sportowe gminy (wniosek, decyzja komisji, wypłata przez 10 miesięcy), uproszczone netto (wiek do 26 l.,
// student). Portfel osoby: przychody i wydatki z wszystkich punktów (praca, dojazdy, jedzenie, mieszkanie, fizjo, kampy),
// saldo i debet (stres, morale). Pensje klubowe czyta z liczników gry (z.pensja — zł za kolejkę) — nie zmienia budżetu klubu.
import type { StanGry, Zawodnik } from "../types";
import { cl, logS, losS, niedawno, poziomOsoby } from "./stan";
import { STYPENDIUM, netto } from "./zasady";
import { hakDecyzji, nowaDecyzja } from "./decyzje";
import { ksiegujS, zastosujSkutki } from "./wplyw";
import { slotyOsoby, tekstS } from "./rozmowy";
import { zarejestrujSmaczek, type KontekstDnia, type KontekstOsoby } from "./rejestr";
import type { FormaUmowy, OsobaS } from "./typy";
import { osobaR } from "../rozglos/stan";

export const NAZWA_FORMY: Record<FormaUmowy, string> = { amatorska: "umowa amatorska (bez wynagrodzenia, zwrot kosztów)", zlecenie: "umowa zlecenia", kontrakt: "kontrakt zawodowy", oPrace: "umowa o pracę", zaMecz: "umowa ze stawką za rozegrany mecz" };
const OPIS_FORMY: Record<FormaUmowy, string> = {
  amatorska: "Gra bez pensji; klub może zwracać udokumentowane koszty dojazdu i wypłacać premie z regulaminu premiowego, wszystko na podstawie dokumentów.",
  zlecenie: "Umowa zlecenia z kwotą miesięczną — klub odprowadza zaliczkę na podatek, a składki zależą od wieku i statusu studenta.",
  kontrakt: "Kontrakt zawodowy — stała pensja i premie, obowiązki jak w zawodzie.",
  oPrace: "Umowa o pracę z klubem — pensja, urlop i składki jak u każdego pracownika.",
  zaMecz: "Stawka za każdy rozegrany mecz zamiast stałej pensji — wypłata przelewem po rozliczeniu kolejki.",
};
export function formaUmowy(s: StanGry, z: Zawodnik): FormaUmowy {
  if (z.umowaZaMecz) return "zaMecz";
  if (z.kontraktTyp === "zawodowy") return poziomOsoby(s, z) <= 2 ? "kontrakt" : "oPrace";
  if (z.kontraktTyp === "polprofesjonalny") return "zlecenie";
  return "amatorska";
}

function initPieniadze(s: StanGry, z: Zawodnik, o: OsobaS) {
  const r = losS(s, "portfel-init", z.id);
  const forma = formaUmowy(s, z);
  const pz = poziomOsoby(s, z);
  o.portfel = { saldo: Math.round(z.wiek < 18 ? 300 + r.f() * 900 : 1500 + r.f() * (z.kontraktTyp === "zawodowy" ? 40000 : 9000) + (z.wiek - 18) * 400), forma, stypendium: 0, premiaWygrana: pz >= 5 ? (r.f() < 0.55 ? Math.round((50 + r.f() * 200) / 10) * 10 : 0) : pz === 4 ? Math.round((150 + r.f() * 350) / 10) * 10 : 0, mies: [] };
}

hakDecyzji("stypendium", (s, z, o, _d, op) => {
  if (op.kod !== "tak") return;
  const r = losS(s, "stypendium", z.id, s.sezon);
  let pop = 20; try { pop = osobaR(s, z).pop; } catch { pop = 20; }
  const szansa = 0.25 + pop / 160 + (z.reprezentant ? 0.3 : 0) + (o.wyroznienia.length ? 0.2 : 0);
  if (r.f() < szansa) {
    o.portfel.stypendium = Math.round((STYPENDIUM.min + r.f() * (STYPENDIUM.max - STYPENDIUM.min)) / 50) * 50;
    (o.ext ??= {}).stypendiumMies = STYPENDIUM.miesiecy;
    logS(s, o, "pieniadze", "🏅", tekstS(s, "kasa_stypendium", `${z.id}|${s.sezon}`, slotyOsoby(z, { kwota: o.portfel.stypendium })), 3);
  } else logS(s, o, "pieniadze", "📨", "Komisja sportu przy gminie odrzuciła wniosek o stypendium — tym razem zabrakło wyników na szczeblu wojewódzkim.", 2);
});

function dzienPieniedzy(s: StanGry, z: Zawodnik, o: OsobaS, c: KontekstDnia, k: KontekstOsoby) {
  const p = o.portfel; const r = losS(s, "kasa", z.id, c.d);
  p.forma = formaUmowy(s, z);
  // klub: pensja (z.pensja — zł za kolejkę ≈ 4 kolejki w miesiącu), stawka za mecz, premia za wygraną
  if (c.dzienMies === 10 && z.pensja > 0 && p.forma !== "amatorska" && p.forma !== "zaMecz") ksiegujS(o, c.iso, "klub — umowa", netto(z.pensja * 4, p.forma === "zlecenie" ? "zlecenie" : p.forma === "oPrace" ? "oPrace" : "kontrakt", z.wiek, !!o.praca?.studia));
  if (k.mecz) {
    if (p.forma === "zaMecz" && z.umowaZaMecz) ksiegujS(o, c.iso, "klub — za mecz", netto(z.umowaZaMecz, "zaMecz", z.wiek, false));
    if (k.mecz.rez === "W" && p.premiaWygrana > 0) {
      ksiegujS(o, c.iso, "premie", p.premiaWygrana);
      if (!niedawno(s, o, "premia", 45)) logS(s, o, "pieniadze", "💵", tekstS(s, "kasa_premia", `${z.id}|${c.d}`, slotyOsoby(z, { kwota: p.premiaWygrana })), 1);
    }
  }
  // stypendium gminy: wypłata co miesiąc przez 10 miesięcy; nabór w lutym (do 23 l.)
  const ile = (o.ext?.stypendiumMies as number | undefined) ?? 0;
  if (c.dzienMies === 25 && p.stypendium > 0 && ile > 0) { ksiegujS(o, c.iso, "stypendium gminy", p.stypendium); o.ext!.stypendiumMies = ile - 1; if (ile - 1 <= 0) p.stypendium = 0; }
  if (c.mmdd === "02-15" && z.wiek <= 23 && p.stypendium === 0 && poziomOsoby(s, z) >= 3) {
    nowaDecyzja(s, z, o, { kod: "pieniadze", rodzaj: "stypendium", tytul: "Stypendium sportowe gminy", opis: "Urząd gminy ogłasza nabór wniosków o stypendia dla zawodników z wynikami. Potrzebne zaświadczenie z klubu i opinia trenera.", dni: 5, opcje: [
      { kod: "tak", tekst: "Składam wniosek", skutki: { stres: 1 } },
      { kod: "nie", tekst: "Nie tym razem", skutki: {} },
    ] });
  }
  // umowa na nowy sezon — opis formy (lipiec)
  if (c.mmdd === "07-05" && !niedawno(s, o, "umowa", 300)) logS(s, o, "pieniadze", "📄", tekstS(s, "kasa_umowa", `${z.id}|${c.rok}`, slotyOsoby(z, { forma: NAZWA_FORMY[p.forma], opis: OPIS_FORMY[p.forma] })), 1);
  // debet
  if (c.dzienMies === 28) {
    if (p.saldo < 0) {
      zastosujSkutki(s, z, o, { stres: 8, morale: -3 }, c.iso, "pieniadze");
      if (!niedawno(s, o, "dlug", 60)) logS(s, o, "pieniadze", "📉", tekstS(s, "kasa_dlug", `${z.id}|${c.d}`, slotyOsoby(z, { saldo: Math.round(p.saldo) })), 2);
      // ratunek: rodzina pożycza (wsparcie rodziców)
      if (p.saldo < -3000 && o.bliscy.rodzice > 55 && r.f() < 0.5) { ksiegujS(o, c.iso, "pożyczka od rodziny", 2500); zastosujSkutki(s, z, o, { relRodzina: -3, stres: -6 }, c.iso, "pieniadze"); }
    } else o.stres = cl(o.stres - 1, 0, 100);
  }
}

zarejestrujSmaczek({ kod: "pieniadze", nazwa: "Pieniądze", ikona: "💰", punkt: 13, init: initPieniadze, dzien: dzienPieniedzy });
