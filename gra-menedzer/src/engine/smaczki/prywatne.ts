// Punkt 9 — życie prywatne. Mieszkanie (u rodziców, internat, wynajem, kredyt, własne), auto, hobby, przyjaciele, skłonność
// do nocnych wyjść (z ukrytych cech: temperament, profesjonalizm). Koszty miesięczne (portfel), sen (dieta.ts), dojazd
// (przeprowadzka bliżej klubu → dojazdy.ts), decyzje: impreza przed meczem, przeprowadzka, zakup auta; hobby i przyjaciele
// obniżają stres. Wspólny generator biografii (ślub, dziecko, studia) zostaje źródłem dużych wydarzeń życia.
import type { StanGry, Zawodnik } from "../types";
import { cl, logS, losS, niedawno } from "./stan";
import { hakDecyzji, nowaDecyzja } from "./decyzje";
import { ksiegujS, naUtrzymaniu, zastosujSkutki } from "./wplyw";
import { slotyOsoby, tekstS, wMiescieS } from "./rozmowy";
import { zarejestrujSmaczek, type KontekstDnia } from "./rejestr";
import { HOBBY } from "./nazwy";
import type { OsobaS, PrywatneS } from "./typy";
import { um } from "../umiejetnosci";

export const KOSZT_MIESZKANIA: Record<PrywatneS["mieszkanie"], number> = { rodzice: 300, internat: 650, wynajem: 1500, kredyt: 2300, wlasne: 450 };
export const KOSZT_AUTA: Record<PrywatneS["auto"], number> = { brak: 0, uzywane: 380, nowe: 1450 };
export const NAZWA_MIESZKANIA: Record<PrywatneS["mieszkanie"], string> = { rodzice: "u rodziców", internat: "internat szkoły / bursa", wynajem: "wynajmowane mieszkanie", kredyt: "mieszkanie na kredyt", wlasne: "własne mieszkanie" };

function initPrywatne(s: StanGry, z: Zawodnik, o: OsobaS) {
  const r = losS(s, "prywatne-init", z.id);
  const w = z.wiek;
  const mieszkanie: PrywatneS["mieszkanie"] = w < 19 ? (r.f() < 0.12 ? "internat" : "rodzice") : w < 24 ? (r.f() < 0.5 ? "rodzice" : "wynajem") : w < 29 ? (r.f() < 0.45 ? "wynajem" : r.f() < 0.6 ? "kredyt" : "rodzice") : (r.f() < 0.55 ? "kredyt" : "wlasne");
  const auto: PrywatneS["auto"] = w < 18 ? "brak" : r.f() < (w < 21 ? 0.35 : 0.8) ? (z.kontraktTyp === "zawodowy" && r.f() < 0.5 ? "nowe" : "uzywane") : "brak";
  o.prywatne = { mieszkanie, auto, hobby: r.wybierz(HOBBY), noc: Math.round(cl(um(z, "temper") * 0.6 + (100 - um(z, "prof")) * 0.35 - (w > 30 ? 15 : 0) + r.f() * 15, 0, 100)), przyjaciele: Math.round(40 + r.f() * 40) };
}

hakDecyzji("przeprowadzka", (s, _z, o, _d, op) => { if (op.kod === "tak") { o.prywatne.mieszkanie = "wynajem"; o.dojazd.km = Math.min(o.dojazd.km, 6); o.dojazd.srodek = o.prywatne.auto !== "brak" ? "auto" : "rower"; o.dojazd.minuty = 15; void s; } });
hakDecyzji("auto", (_s, _z, o, _d, op) => { if (op.kod !== "nie") { o.prywatne.auto = op.kod === "nowe" ? "nowe" : "uzywane"; if (o.dojazd.km >= 3) { o.dojazd.srodek = "auto"; o.dojazd.minuty = Math.round(o.dojazd.km / 0.9 + 5); } } });

function dzienPrywatne(s: StanGry, z: Zawodnik, o: OsobaS, c: KontekstDnia) {
  const p = o.prywatne; const r = losS(s, "prywatne", z.id, c.d);
  if (c.dzienMies === 10) {
    const dom = naUtrzymaniu(z, o); // rachunki domu i część kosztów auta pokrywają rodzice
    if (!dom) ksiegujS(o, c.iso, "mieszkanie", -KOSZT_MIESZKANIA[p.mieszkanie]);
    if (p.auto !== "brak") ksiegujS(o, c.iso, "auto", -Math.round(KOSZT_AUTA[p.auto] * (dom ? 0.4 : 1)));
    ksiegujS(o, c.iso, "hobby i telefon", dom ? -80 : -140);
  }
  if (c.dzienMies === 1 && naUtrzymaniu(z, o)) ksiegujS(o, c.iso, "kieszonkowe od rodziców", Math.round((150 + o.bliscy.rodzice * 2.5) / 10) * 10);
  // hobby i przyjaciele w dzień wolny — mniej stresu
  if (c.dow === 0 && r.f() < 0.35) { o.stres = cl(o.stres - 4, 0, 100); if (!niedawno(s, o, "hobby", 45)) logS(s, o, "prywatne", "🎣", tekstS(s, "prywatne_hobby", `${z.id}|${c.d}`, slotyOsoby(z, { hobby: p.hobby })), 1); }
  // impreza w przeddzień meczu (piątek; skłonność do nocnych wyjść)
  if (c.dow === 5 && !c.okres && !niedawno(s, o, "impreza", 35, false) && r.f() < 0.05 + p.noc / 900) {
    o.ost.impreza = c.d;
    nowaDecyzja(s, z, o, { kod: "prywatne", rodzaj: "impreza", tytul: "Impreza w piątek", opis: tekstS(s, "prywatne_impreza", `${z.id}|${c.d}`, slotyOsoby(z, { kolega: undefined })), dni: 1, opcje: [
      { kod: "do-rana", tekst: "Idę i bawię się do rana", skutki: { morale: 4, sen: -4, forma: -0.4, kondycja: -10, relTrener: -2 } },
      { kod: "chwile", tekst: "Wpadam na godzinę, bez alkoholu", skutki: { morale: 2, sen: -1 } },
      { kod: "nie", tekst: "Zostaję w domu — jutro mecz", skutki: { morale: -2, forma: 0.05 } },
    ] });
  }
  // przeprowadzka bliżej klubu (długie dojazdy)
  if (c.dzienMies === 15 && o.dojazd.km >= 35 && z.wiek >= 19 && p.mieszkanie !== "kredyt" && !niedawno(s, o, "przeprowadzka", 200, false) && r.f() < 0.2) {
    o.ost.przeprowadzka = c.d;
    const cena = r.int(1100, 1900);
    nowaDecyzja(s, z, o, { kod: "prywatne", rodzaj: "przeprowadzka", tytul: "Przeprowadzka bliżej klubu?", opis: tekstS(s, "prywatne_mieszkanie", `${z.id}|${c.d}`, slotyOsoby(z, { wMiescie: wMiescieS(s.kluby[z.klubId ?? ""]?.miasto ?? ""), cena })), dni: 4, opcje: [
      { kod: "tak", tekst: `Wynajmuję (kaucja ${cena} zł, czynsz ${cena} zł/mies.)`, skutki: { kasa: -cena, morale: 2, stres: -4, relRodzina: -2 }, koszt: cena, wymaga: "kasa" },
      { kod: "nie", tekst: "Zostaję, dojeżdżam dalej", skutki: { stres: 2 } },
    ] });
  }
  // zakup auta (bez auta, dojazd > 8 km, oszczędności)
  if (c.dzienMies === 20 && p.auto === "brak" && z.wiek >= 18 && o.dojazd.km > 8 && o.portfel.saldo > 9000 && !niedawno(s, o, "auto", 240, false) && r.f() < 0.25) {
    o.ost.auto = c.d;
    const cena = r.int(9000, 18000);
    nowaDecyzja(s, z, o, { kod: "prywatne", rodzaj: "auto", tytul: "Kupić auto?", opis: tekstS(s, "prywatne_auto", `${z.id}|${c.d}`, slotyOsoby(z, { cena })), dni: 4, opcje: [
      { kod: "uzywane", tekst: `Kupuję używane (${cena} zł)`, skutki: { kasa: -cena, morale: 3, stres: -3 }, koszt: cena, wymaga: "kasa" },
      { kod: "nie", tekst: "Jeszcze nie — oszczędzam", skutki: {} },
    ] });
  }
  if (c.tydzien) p.przyjaciele = cl(p.przyjaciele + (p.noc > 50 ? 0.5 : -0.2), 0, 100);
  void zastosujSkutki;
}

zarejestrujSmaczek({ kod: "prywatne", nazwa: "Życie prywatne", ikona: "🏠", punkt: 9, init: initPrywatne, dzien: dzienPrywatne });
