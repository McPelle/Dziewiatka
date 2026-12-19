// Punkt 4 — rodzina i agent. Rodzice (wsparcie, presja, wizyty na meczach — bliżej domu częściej), partnerka i dzieci
// (wspólny stan rodziny z biografii: generatorKarier/zycie.stanRodziny), agent (umowa z engine/kontrakty: z.mandat / z.agent):
// kontakt, zaufanie, propozycje. Wpływ: morale (dryf ku wsparciu rodziny), stres, relacje, decyzje o rozmowach.
import type { StanGry, Zawodnik } from "../types";
import { cechaOsoby, cl, logS, losS, niedawno, poziomOsoby } from "./stan";
import { nowaDecyzja } from "./decyzje";
import { zastosujSkutki } from "./wplyw";
import { slotyOsoby, tekstS } from "./rozmowy";
import { zarejestrujSmaczek, type KontekstDnia, type KontekstOsoby } from "./rejestr";
import type { OsobaS } from "./typy";
import { um } from "../umiejetnosci";
import { stanRodziny } from "../generatorKarier/zycie";
import { osobaR } from "../rozglos/stan";
import { zakresUmiej } from "../zakresUmiej";
import { typRodziny, WPLYW_RODZINY } from "../tozsamosc/rdzen"; // 2.1.10: rodzina z kreatora / DNA (wsparcie, presja, przeprowadzka)

export const maAgenta = (z: Zawodnik) => !!(z.mandat || z.agent);
export function rodzinaOsoby(z: Zawodnik): { zw: number; dzieci: number } {
  if (!z.bio) return { zw: 0, dzieci: 0 };
  const r = stanRodziny(z, z.bio); return { zw: r.zw, dzieci: r.dzieci.length };
}

function initBliscy(s: StanGry, z: Zawodnik, o: OsobaS) {
  const r = losS(s, "bliscy-init", z.id); const rd = rodzinaOsoby(z); const wr = WPLYW_RODZINY[typRodziny(z)];
  o.bliscy = {
    rodzice: cl(Math.round(45 + r.f() * 40 + wr.rodzice), 0, 100), presja: cl(Math.round(10 + r.f() * 45 + (z.wiek < 20 ? 10 : 0) + wr.presja), 0, 100),
    partner: rd.zw > 0 ? Math.round(55 + r.f() * 30) : -1, agent: maAgenta(z) ? Math.round(45 + r.f() * 30) : -1, meczeRodzicow: 0,
  };
}

function dzienBliskich(s: StanGry, z: Zawodnik, o: OsobaS, c: KontekstDnia, k: KontekstOsoby) {
  const b = o.bliscy; const r = losS(s, "bliscy", z.id, c.d);
  // agent mógł pojawić się/odejść (engine/kontrakty) — synchronizacja
  if (maAgenta(z) && b.agent < 0) b.agent = 55; else if (!maAgenta(z) && b.agent >= 0) b.agent = -1;
  const rd = rodzinaOsoby(z); if (rd.zw > 0 && b.partner < 0) b.partner = 65; else if (rd.zw === 0 && b.partner >= 0) b.partner = -1;
  // rodzice na trybunach (mecz domowy; bliżej domu — częściej)
  if (k.mecz?.dom && r.f() < (o.dojazd.km < 60 ? 0.3 : 0.12) * (b.rodzice / 70)) {
    b.meczeRodzicow++;
    zastosujSkutki(s, z, o, { morale: 2, relRodzina: 1 }, c.iso, "bliscy");
    if (!niedawno(s, o, "rodziceMecz", 35)) logS(s, o, "bliscy", "👨‍👩‍👦", tekstS(s, "bliscy_mecz", `${z.id}|${c.d}`, slotyOsoby(z, { skad: o.dojazd.km > 5 ? `${o.dojazd.km} km z domu` : "z drugiego końca miasta" })), 1);
  }
  if (c.tydzien) {
    // morale dryfuje lekko ku wsparciu rodziny; partner — ku relacji
    const cel = (b.rodzice - 50) / 50 * 0.6 + (b.partner >= 0 ? (b.partner - 50) / 50 * 0.4 : 0) - (b.presja - 40) / 60 * 0.4;
    zastosujSkutki(s, z, o, { morale: Math.round(cel * 10) / 10 }, c.iso, "bliscy");
    b.rodzice = cl(b.rodzice + (60 - b.rodzice) * 0.01, 0, 100);
  }
  // presja rodziny — rozmowa (co ok. 2 miesiące, młodsi i ci bez minut częściej)
  // 2.1.10: przeprowadzka rodziny bliżej klubu (typ rodziny z kreatora) — raz, po kilku tygodniach kariery w klubie oddalonym od domu
  if (typRodziny(z) === "przeprowadzka" && !z.tozsamosc?.przeprowadzkaDzien && o.dojazd.km > 15 && c.dow === 6 && r.f() < 0.08) {
    (z.tozsamosc ??= {}).przeprowadzkaDzien = c.d;
    const km0 = o.dojazd.km; o.dojazd.km = Math.max(3, Math.round(km0 * 0.15)); o.dojazd.minuty = Math.max(8, Math.round(o.dojazd.minuty * 0.25));
    b.rodzice = cl(b.rodzice + 8, 0, 100);
    zastosujSkutki(s, z, o, { morale: 3, stres: -4, relRodzina: 3 }, c.iso, "bliscy");
    logS(s, o, "bliscy", "📦", `Rodzina przeprowadziła się bliżej klubu — dojazd skrócił się z ${km0} do ${o.dojazd.km} km, rodzice częściej na trybunach.`, 2);
  }
  if (c.dow === 0 && b.presja > 35 && !niedawno(s, o, "presja", 55, false) && r.f() < Math.max(0.02, 0.12 + (z.wiek < 22 ? 0.08 : 0) + WPLYW_RODZINY[typRodziny(z)].rozmowa)) {
    o.ost.presja = c.d;
    nowaDecyzja(s, z, o, { kod: "bliscy", rodzaj: "presja", tytul: "Rozmowa z rodzicami", opis: tekstS(s, "bliscy_presja", `${z.id}|${c.d}`, slotyOsoby(z)), dni: 2, opcje: [
      { kod: "szczerze", tekst: "Szczera rozmowa o planach", skutki: { relRodzina: 6, stres: -5, morale: 1 } },
      { kod: "obiecuje", tekst: "Obiecuję więcej czasu na naukę/pracę", skutki: { relRodzina: 3, nauka: 4, forma: -0.05 } },
      { kod: "zbywam", tekst: "Zbywam temat — liczy się piłka", skutki: { relRodzina: -5, stres: 3, morale: -1 } },
    ] });
  }
  // partnerka (co ok. 2 miesiące)
  if (b.partner >= 0 && c.dow === 6 && !niedawno(s, o, "partner", 60, false) && r.f() < 0.15) {
    o.ost.partner = c.d;
    const dobrze = r.f() < b.partner / 100;
    b.partner = cl(b.partner + (dobrze ? 3 : -5), 0, 100);
    logS(s, o, "bliscy", dobrze ? "❤️" : "💬", tekstS(s, "bliscy_partner", `${z.id}|${c.d}`, slotyOsoby(z, { komentarz: dobrze ? "Wspólny weekend bez telefonu z klubu robi swoje." : "Kłótnia o kolejny wyjazd w sobotę." })), 1);
    zastosujSkutki(s, z, o, dobrze ? { morale: 2, stres: -3 } : { morale: -2, stres: 4 }, c.iso, "bliscy");
  }
  // agent: comiesięczny kontakt; gdy zawodnik wyrasta ponad szczebel — propozycja szukania klubu wyżej
  if (b.agent >= 0 && c.nowyMiesiac) {
    b.ostKontaktAgenta = c.d;
    const [, gora] = zakresUmiej(poziomOsoby(s, z));
    let pop = 20; try { pop = osobaR(s, z).pop; } catch { pop = 20; }
    const wyzej = z.umiej > gora - 2 && z.wiek <= 30;
    if ((wyzej || pop > 45) && !niedawno(s, o, "agentOferta", 120, false) && r.f() < 0.45) {
      o.ost.agentOferta = c.d;
      const tresc = wyzej ? "są kluby szczebel wyżej, które pytają o ciebie — mogę zacząć rozmowy" : "media o tobie piszą, to dobry moment, żeby podbić stawkę przy nowej umowie";
      nowaDecyzja(s, z, o, { kod: "bliscy", rodzaj: "agent", tytul: "Propozycja agenta", opis: tekstS(s, "bliscy_agent", `${z.id}|${c.d}`, slotyOsoby(z, { tresc })), dni: 3, opcje: [
        { kod: "szukaj", tekst: "Niech działa — sprawdzam opcje", skutki: { relAgent: 6, morale: 2, relTrener: -2 } },
        { kod: "zostaje", tekst: "Teraz skupiam się na grze tutaj", skutki: { relAgent: -4, relTrener: 3, morale: 1 } },
        { kod: "zmiana", tekst: "Myślę o zmianie agenta", skutki: { relAgent: -25, stres: 3 } },
      ] });
    } else {
      const zad = cechaOsoby(z, "agent") * 100 < b.agent;
      b.agent = cl(b.agent + (zad ? 1 : -2), 0, 100);
      if (!zad && !niedawno(s, o, "agentCisza", 150)) logS(s, o, "bliscy", "📵", "Agent od tygodni nie oddzwania. Zaufanie topnieje.", 1);
    }
  }
  void um;
}

zarejestrujSmaczek({ kod: "bliscy", nazwa: "Rodzina i agent", ikona: "👨‍👩‍👦", punkt: 4, init: initBliscy, dzien: dzienBliskich });
