// STS Superpuchar Polski z udziałem klubu gracza — rozgrywany NA ŻYWO w swoim terminie (lipiec, przed startem Ekstraklasy),
// a nie rozstrzygany od razu po sezonie. Zasady (PZPN): mistrz Polski kontra zdobywca Pucharu Polski (przy dublecie — finalista
// PP), jeden mecz na stadionie mistrza, przy remisie po 90 minutach od razu rzuty karne (bez dogrywki); trofeum — patera,
// bez nagród finansowych PZPN.
// sezon.ts (koniec sezonu) zapisuje mecz w `s.superpucharMecz`; PanelOkresu/PanelDnia pokazuje przycisk meczu na żywo w dniu
// Superpucharu; gdy gracz go nie rozegra (termin minął) — rozstrzyga go silnik (zalegtySuperpuchar, dzienny krok pucharów).
import { dopKlubu } from "./odmiana";
import { trofeumPucharu } from "./nagrody";
import { rozstrzygnij } from "./rozstrzygniecie";
import { silaKlubu } from "./swiat";
import { dataSuperpucharu } from "./generatorPucharow/terminy";
import type { StanGry } from "./types";

const isoD = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

/** Zapis meczu do rozegrania (wołane z sezon.ts zamiast natychmiastowego rozstrzygnięcia). */
export function zaplanujSuperpuchar(s: StanGry, mistrzId: string, ppId: string) {
  s.superpucharMecz = { sezon: s.sezon, dom: mistrzId, gosc: ppId, data: isoD(dataSuperpucharu(s.sezon + 1).data) };
}

/** Superpuchar do rozegrania dziś (lub zaległy z terminem do dziś) — para [gospodarz, gość] i opis. */
export function superpucharGracza(s: StanGry, dzis: Date): { para: [string, string]; nazwa: string; data: string } | null {
  const sp = s.superpucharMecz; if (!sp || !s.kluby[sp.dom] || !s.kluby[sp.gosc]) return null;
  if (isoD(dzis) < sp.data) return null;
  return { para: [sp.dom, sp.gosc], nazwa: "STS Superpuchar Polski", data: sp.data };
}

/** Rozliczenie meczu: trofeum (patera), archiwum `s.superpuchar`, wiadomość, zarząd. `domWygral` — wynik meczu na żywo albo symulacji. */
export function rozliczSuperpuchar(s: StanGry, domWygral: boolean, wynik: string, naZywo: boolean) {
  const sp = s.superpucharMecz; if (!sp) return;
  const A = s.kluby[sp.dom], B = s.kluby[sp.gosc]; s.superpucharMecz = undefined; if (!A || !B) return;
  const zwyc = domWygral ? A : B, przeg = domWygral ? B : A;
  s.superpuchar = { sezon: sp.sezon, zwyciezca: zwyc.nazwa, przegrany: przeg.nazwa, wynik };
  trofeumPucharu(s, "superpuchar", zwyc.id, przeg.id, sp.sezon + 1);
  const moj = zwyc.id === s.mojKlub;
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `🏆 STS Superpuchar Polski ${sp.sezon + 1}: ${A.nazwa} ${wynik} ${B.nazwa}${naZywo ? "" : " (mecz bez naszego prowadzenia z ławki)"} — patera dla ${dopKlubu(zwyc.nazwa)}.${moj ? " Zdobyliście Superpuchar Polski! 🎉" : " Zabrakło trofeum."}` });
  if (moj) s.zarzad = Math.min(100, s.zarzad + 2);
}

/** Termin minął, a meczu nie rozegrano na żywo — rozstrzyga silnik (jak dawniej: bez dogrywki, od razu karne). */
export function zalegtySuperpuchar(s: StanGry, dzis: Date) {
  const sp = s.superpucharMecz; if (!sp) return;
  if (isoD(dzis) <= sp.data && s.sezon === sp.sezon + 0 && s.okres) return; // jeszcze przed terminem (albo w dniu meczu)
  if (s.sezon === sp.sezon && isoD(dzis) <= sp.data) return;
  if (isoD(dzis) <= sp.data && s.okres) return;
  const r = rozstrzygnij(silaKlubu(s, sp.dom), silaKlubu(s, sp.gosc), { dogrywka: false });
  rozliczSuperpuchar(s, r.zwyciezca === "dom", r.tekst, false);
}
