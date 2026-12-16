// Punkt 12 — dojazdy na treningi i mecze. Odległość dom–klub z biografii (realna miejscowość rodzinna i współrzędne miast),
// środek (auto, pociąg, podwózka kolegi, rower, pieszo, bus klubowy na wyjazd), czas i koszt (paliwo, bilet; zwrot
// „kilometrówki” od klubu — nie wyżej niż limit stawki za 1 km), zima (śnieg, gołoledź — grudzień–luty), korki i remonty,
// awarie auta, spóźnienia (zaufanie trenera), zmęczenie po długiej podróży na mecz wyjazdowy, sen (dieta.ts).
import type { StanGry, Zawodnik } from "../types";
import { amatorOsoby, cl, logS, losS, niedawno, poziomOsoby } from "./stan";
import { BILET_ZL_KM, KILOMETROWKA, PALIWO_ZL_KM } from "./zasady";
import { hakDecyzji, nowaDecyzja } from "./decyzje";
import { ksiegujS, zastosujSkutki } from "./wplyw";
import { slotyOsoby, tekstS } from "./rozmowy";
import { zarejestrujSmaczek, type KontekstDnia, type KontekstOsoby } from "./rejestr";
import type { DojazdS, OsobaS, SrodekDojazdu } from "./typy";
import { odlegloscMiast } from "../../data/miasta";
import { wojKlubu } from "../regiony";

export const NAZWA_SRODKA: Record<SrodekDojazdu, string> = { auto: "własne auto", pociag: "pociąg regionalny", bus: "bus klubowy", rower: "rower", podwozka: "podwózka kolegi (składka na paliwo)", pieszo: "pieszo" };
const PREDKOSC: Record<SrodekDojazdu, number> = { auto: 0.9, pociag: 0.65, bus: 0.85, rower: 0.25, podwozka: 0.85, pieszo: 0.08 };
export const minutyDojazdu = (km: number, sr: SrodekDojazdu) => Math.round(km / PREDKOSC[sr] + (sr === "pociag" ? 20 : 5));
/** Koszt jednego dojazdu w obie strony (zł). */
export function kosztDojazdu(d: Pick<DojazdS, "km" | "srodek">): number {
  const km2 = d.km * 2;
  return Math.round(d.srodek === "auto" ? km2 * PALIWO_ZL_KM : d.srodek === "podwozka" ? km2 * PALIWO_ZL_KM * 0.4 : d.srodek === "pociag" ? Math.max(12, km2 * BILET_ZL_KM) : 0);
}
export function domyslnySrodek(km: number, auto: boolean): SrodekDojazdu { return km < 1.5 ? "pieszo" : km < 4 && !auto ? "rower" : auto ? "auto" : km >= 30 ? "pociag" : "podwozka"; }

function initDojazd(s: StanGry, z: Zawodnik, o: OsobaS) {
  const k = z.klubId ? s.kluby[z.klubId] : undefined; const r = losS(s, "dojazd-init", z.id);
  let km = 0;
  const dom = z.bio?.m;
  if (k && dom && dom !== k.miasto) km = odlegloscMiast(dom, k.miasto, z.bio?.wj, wojKlubu(k));
  if (!km || km > 400) km = Math.round(2 + r.f() * (poziomOsoby(s, z) <= 3 ? 12 : 18));
  if (o.prywatne?.mieszkanie === "wynajem" || o.prywatne?.mieszkanie === "internat" || km > 120) km = Math.round(2 + r.f() * 6); // mieszka przy klubie
  const srodek = domyslnySrodek(km, o.prywatne?.auto !== "brak");
  const zwrot = amatorOsoby(s, z) && km >= 10 && r.f() < 0.35 ? Math.round((0.4 + r.f() * (KILOMETROWKA.duze - 0.4)) * 100) / 100 : 0;
  o.dojazd = { km, srodek, minuty: minutyDojazdu(km, srodek), spoznienia: 0, kosztMies: 0, zwrot };
}

hakDecyzji("awaria", (_s, _z, o, _d, op) => { if (op.kod === "pociag") { o.dojazd.srodek = o.dojazd.km >= 5 ? "pociag" : "rower"; o.dojazd.minuty = minutyDojazdu(o.dojazd.km, o.dojazd.srodek); } });

function dzienDojazdu(s: StanGry, z: Zawodnik, o: OsobaS, c: KontekstDnia, k: KontekstOsoby) {
  const d = o.dojazd; const r = losS(s, "dojazd", z.id, c.d);
  if (c.nowyMiesiac) d.kosztMies = 0;
  if (c.trening && z.klubId && !z.uraz) {
    const koszt = kosztDojazdu(d);
    if (koszt) { ksiegujS(o, c.iso, "dojazdy", -koszt); d.kosztMies += koszt; }
    if (d.zwrot && (d.srodek === "auto")) ksiegujS(o, c.iso, "zwrot kosztów dojazdu", Math.round(d.km * 2 * d.zwrot));
    const zima = c.mies === 12 || c.mies <= 2;
    const sl = () => slotyOsoby(z, { km: d.km, cena: r.int(450, 1900) });
    if (zima && d.km >= 5 && d.srodek !== "pieszo" && r.f() < 0.045 && !niedawno(s, o, "zima", 10)) {
      d.spoznienia++; logS(s, o, "dojazdy", "❄️", tekstS(s, "dojazd_zima", `${z.id}|${c.d}`, sl()), 1);
      zastosujSkutki(s, z, o, { relTrener: -1, stres: 3, kondycja: -2 }, c.iso, "dojazdy");
    } else if (d.km >= 8 && (d.srodek === "auto" || d.srodek === "podwozka") && r.f() < 0.02 && !niedawno(s, o, "korek", 14)) {
      d.spoznienia++; logS(s, o, "dojazdy", "🚧", tekstS(s, "dojazd_korek", `${z.id}|${c.d}`, sl()), 1);
      zastosujSkutki(s, z, o, { relTrener: -1, stres: 2 }, c.iso, "dojazdy");
    } else if (d.srodek === "auto" && r.f() < 0.006 && !niedawno(s, o, "awaria", 120, false)) {
      o.ost.awaria = c.d; const cena = r.int(450, 1900);
      nowaDecyzja(s, z, o, { kod: "dojazdy", rodzaj: "awaria", tytul: "Awaria auta", opis: tekstS(s, "dojazd_awaria", `${z.id}|${c.d}`, { ...sl(), cena }), dni: 2, opcje: [
        { kod: "naprawa", tekst: `Naprawiam od razu (${cena} zł)`, skutki: { kasa: -cena, stres: -2 }, koszt: cena, wymaga: "kasa" },
        { kod: "pociag", tekst: "Na razie pociąg albo rower", skutki: { stres: 3 } },
      ] });
    }
    // dług czas dojazdu — zmęczenie
    if (d.minuty > 45) z.kondycja = cl(Math.round((z.kondycja - (d.minuty - 45) / 60) * 10) / 10, 0, 100);
  }
  // mecz wyjazdowy: podróż (zmęczenie zależne od odległości między miastami)
  if (k.mecz && !k.mecz.dom) {
    const kl = s.kluby[k.mecz.klubId], ry = s.kluby[k.mecz.rywalId];
    const km = kl && ry ? odlegloscMiast(kl.miasto, ry.miasto, wojKlubu(kl), wojKlubu(ry)) : 40;
    if (km > 150) z.kondycja = cl(z.kondycja - Math.min(6, km / 100), 0, 100);
    if (!niedawno(s, o, "wyjazd", 40) && r.f() < 0.3) logS(s, o, "dojazdy", "🚌", tekstS(s, "dojazd_wyjazd", `${z.id}|${c.d}`, slotyOsoby(z, { km })), 1);
  }
}

/** Zmiana środka dojazdu (UI — sprawa osobista: gracz za swoją postać). */
export function ustawSrodek(o: OsobaS, sr: SrodekDojazdu): string | null {
  if (sr === "auto" && o.prywatne.auto === "brak") return "Najpierw trzeba mieć auto.";
  if (sr === "bus") return "Bus klubowy jeździ tylko na mecze wyjazdowe.";
  o.dojazd.srodek = sr; o.dojazd.minuty = minutyDojazdu(o.dojazd.km, sr); return null;
}

zarejestrujSmaczek({ kod: "dojazdy", nazwa: "Dojazdy", ikona: "🚗", punkt: 12, init: initDojazd, dzien: dzienDojazdu });
