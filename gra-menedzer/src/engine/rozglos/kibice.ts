// Kibice zawodnika (2.0.4): popularność (dryf do bazy), fan-klub, przyśpiewki z nazwiskiem (tylko pozytywne lub neutralne —
// generatorRozmow/rozglos, strażnik unikalności), reakcja kibiców na transfer (do rywala: rozczarowanie bez obrażania).
// Rywal = mecz podwyższonego ryzyka / derby (engine/derby.ts: jestDerby) — ta sama reguła co frekwencja i oprawy. Oba tryby.
import type { StanGry, Zawodnik } from "../types";
import { jestDerby } from "../derby";
import { imieP, nazwiskoP } from "../generatorRozmow/odmiana";
import { przyspiewkaZNazwiskiem, wpisFanklubu, wpisTransferu } from "../generatorRozmow/rozglos";
import { plecOsoby } from "../generatorRozmow/meczZawodnika";
import { cl, dataTxt, losR, logR, popBazowa, poziomMediow } from "./stan";
import { faktyOsoby, nowyWpis } from "./media";
import type { OsobaR } from "./typy";
import { sympatiaRegionu } from "../tozsamosc/pochodzenie"; // 2.1.10: „powrót do domu”

export const PROG_FANKLUBU = 58;

/** Raz w tygodniu: popularność wraca powoli ku bazie (szczebel, umiejętności, kadra); fan-klub rośnie lub maleje z popularnością. */
export function tydzienKibicow(s: StanGry, z: Zawodnik, o: OsobaR) {
  const baza = popBazowa(s, z);
  o.pop = cl(Math.round((o.pop + (baza - o.pop) * 0.06) * 10) / 10, 0, 100);
  if (o.fanklub) {
    const cel = czlonkowieCel(s, z, o.pop);
    o.fanklub.czlonkowie = Math.max(8, Math.round(o.fanklub.czlonkowie + (cel - o.fanklub.czlonkowie) * 0.15));
  } else if (o.pop >= PROG_FANKLUBU && z.wiek >= 16) zalozFanklub(s, z, o);
}
const czlonkowieCel = (s: StanGry, z: Zawodnik, pop: number) => Math.round((12 + Math.max(0, pop - 45) * 2.4) * [9, 5, 3, 2, 1.6, 1.3, 1.1, 1, 1][Math.min(8, poziomMediow(s, z) - 1)]);

export function zalozFanklub(s: StanGry, z: Zawodnik, o: OsobaR) {
  const pl = plecOsoby(z.imie);
  const im = imieP(z.imie, "D", pl), nz = nazwiskoP(z.nazwisko, "D", pl);
  const nazwa = im && nz ? `Fan-klub ${im} ${nz}` : `Fan-klub „${z.imie} ${z.nazwisko}”`;
  o.fanklub = { nazwa, od: dataTxt(s), czlonkowie: czlonkowieCel(s, z, o.pop) };
  const f = { ...faktyOsoby(s, z), fanklub: nazwa, ziarno: `fk|${z.id}|${s.sezon}` };
  nowyWpis(s, z, o, "fanklub", wpisFanklubu(s, f), { ziarno: `fk|${s.sezon}`, plus: true });
  logR(s, o, "🎉", `${nazwa} — kibice założyli grupę wsparcia (${o.fanklub.czlonkowie} osób na start).`, 3);
  nowaPrzyspiewka(s, z, o, `fk|${s.sezon}`);
}

/** Nowa przyśpiewka z nazwiskiem (po golu, przy fan-klubie). Zapamiętujemy najwyżej 6 ostatnich. */
export function nowaPrzyspiewka(s: StanGry, z: Zawodnik, o: OsobaR, klucz: string): string {
  const t = przyspiewkaZNazwiskiem(s, { ...faktyOsoby(s, z), ziarno: `prz|${z.id}|${klucz}` });
  o.przysp.unshift(t); if (o.przysp.length > 6) o.przysp.length = 6;
  logR(s, o, "🎶", `Trybuny mają nową przyśpiewkę: „${t}”`, 2);
  return t;
}
/** Po golu: przy popularności ≥ 40 trybuny czasem układają przyśpiewkę. */
export function poGoluKibice(s: StanGry, z: Zawodnik, o: OsobaR, klucz: string) {
  if (o.pop >= 40 && losR(s, "przysp", z.id, klucz).szansa(o.przysp.length ? 0.12 : 0.3)) nowaPrzyspiewka(s, z, o, klucz);
}

/** Zmiana klubu: reakcja kibiców starego klubu (rywal — rozczarowanie; inny klub — podziękowania), popularność od nowa w części. */
export function transferKibice(s: StanGry, z: Zawodnik, o: OsobaR, staryId: string) {
  const stary = s.kluby[staryId], nowy = z.klubId ? s.kluby[z.klubId] : undefined;
  o.klub = z.klubId ?? "";
  if (!stary || !nowy || stary.id === nowy.id) return;
  if (stary.rezerwaId === nowy.id || stary.rezerwaDla === nowy.id) return; // przesunięcie do rezerw tego samego klubu
  let rywal = false; try { rywal = !!jestDerby(s, stary.id, nowy.id); } catch { rywal = false; }
  const f = { ...faktyOsoby(s, z), nowyKlub: nowy.nazwa, ziarno: `tr|${z.id}|${nowy.id}|${s.sezon}` };
  nowyWpis(s, z, o, "transfer", wpisTransferu(s, f, rywal), { ziarno: `tr|${nowy.id}`, plus: !rywal, klub: stary });
  o.pop = cl(Math.round(o.pop * (rywal ? 0.55 : 0.8)), 0, 100);
  if (o.fanklub) { o.fanklub.czlonkowie = Math.max(5, Math.round(o.fanklub.czlonkowie * (rywal ? 0.35 : 0.7))); }
  // 2.1.10: powrót do domu — klub młodzieżowy albo klub z miasta pochodzenia (z innego regionu niż poprzedni klub)
  const sy = sympatiaRegionu(s, z, nowy), sy0 = sympatiaRegionu(s, z, stary);
  if (sy.pkt >= 5 && sy0.pkt < sy.pkt && z.tozsamosc?.powrotKlub !== nowy.id) {
    (z.tozsamosc ??= {}).powrotKlub = nowy.id;
    o.pop = cl(o.pop + sy.pkt + 4, 0, 100); z.morale = Math.min(100, (z.morale ?? 65) + 5);
    logR(s, o, "🏠", `Powrót do domu: ${z.imie} ${z.nazwisko} w ${nowy.nazwa} — ${sy.powod}. Kibice witają swojego (popularność +${sy.pkt + 4}, morale +5).`, 3);
  }
  logR(s, o, rywal ? "💔" : "👋", rywal ? `Kibice ${stary.nazwa} źle przyjęli przejście do rywala (${nowy.nazwa}) — popularność wyraźnie spadła${o.fanklub ? ", fan-klub stracił wielu członków" : ""}.` : `Kibice ${stary.nazwa} żegnają ${z.nazwisko} z podziękowaniami — w ${nowy.nazwa} popularność trzeba budować od nowa.`, rywal ? 3 : 2);
  void losR;
}
