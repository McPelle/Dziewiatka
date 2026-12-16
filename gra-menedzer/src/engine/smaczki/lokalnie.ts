// Punkt 15 — życie lokalne: kalendarz miasta klubu na sezon (piknik rodzinny klubu we wrześniu, jesienny turniej Orlików
// dla dzieci, Mikołajki w klubie, wiosenny turniej Orlików, Dni Miasta w czerwcu, letni kamp piłkarski dla dzieci, festyn,
// dożynki w mniejszych miejscowościach). Zaproszenie przychodzi kilka dni wcześniej (decyzja: idę / nie mam czasu; kamp —
// płatna praca instruktora na umowę zlecenia). Wpływ: popularność i kibice, morale, zmęczenie, pieniądze, więź z miastem.
import type { StanGry, Zawodnik } from "../types";
import { czyKZ, logS, losS, stanSmaczkow, isoS } from "./stan";
import { hakDecyzji, nowaDecyzja } from "./decyzje";
import { zastosujSkutki } from "./wplyw";
import { slotyOsoby, tekstS, wMiescieS } from "./rozmowy";
import { zarejestrujSmaczek, type KontekstDnia } from "./rejestr";
import type { KlubS, OsobaS, WydarzenieLokalne } from "./typy";
import { dodajWiadomosc } from "../skrzynka";
import { duzeMiasto } from "./nazwy";
import type { Klub } from "../types";

const NAZWY: Record<WydarzenieLokalne["rodzaj"], string> = { dniMiasta: "Dni Miasta", festyn: "festyn rodzinny", dozynki: "dożynki gminne", turniejOrlikow: "turniej Orlików", kamp: "letni kamp piłkarski dla dzieci", mikolajki: "Mikołajki w klubie", piknik: "piknik rodzinny klubu" };
const ZADANIE: Record<WydarzenieLokalne["rodzaj"], string> = {
  dniMiasta: "stoisko klubu, autografy i konkurs strzałów na bramkę z tarczą", festyn: "mecz pokazowy z drużyną strażaków ochotników i loteria", dozynki: "pokaz żonglerki i mecz kawalerów z żonatymi",
  turniejOrlikow: "sędziowanie meczów dzieci i wręczanie medali", kamp: "prowadzenie zajęć z dziećmi", mikolajki: "rozdawanie paczek i trening z najmłodszymi", piknik: "dmuchańce, grill i mecz rodziców z dziećmi",
};
/** n-ty dzień tygodnia `dow` w miesiącu (n od 1). */
function nty(rok: number, mies: number, dow: number, n: number): Date { const d = new Date(Date.UTC(rok, mies - 1, 1)); const off = (dow - d.getUTCDay() + 7) % 7; return new Date(Date.UTC(rok, mies - 1, 1 + off + (n - 1) * 7)); }
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Kalendarz lokalny sezonu (deterministyczny z klubu i sezonu). */
export function kalendarzLokalny(s: StanGry, k: Klub, sezon: number): WydarzenieLokalne[] {
  const r = losS(s, "lok-kal", k.id, sezon); const R = sezon; const w = wMiescieS(k.miasto);
  const l: WydarzenieLokalne[] = [
    { id: "kamp", rodzaj: "kamp", nazwa: `${NAZWY.kamp} ${w}`, iso: iso(nty(R, 7, 1, r.int(2, 3))), dni: 5, platne: Math.round((600 + r.f() * 800) / 50) * 50 },
    { id: "festyn", rodzaj: "festyn", nazwa: duzeMiasto(k.miasto) ? `Festyn dzielnicowy ${w}` : `Festyn rodzinny ${w}`, iso: iso(nty(R, 8, 0, r.int(1, 2))), dni: 1 },
    { id: "piknik", rodzaj: "piknik", nazwa: `Piknik rodzinny klubu ${k.nazwa}`, iso: iso(nty(R, 9, 0, 1)), dni: 1 },
    { id: "orlikJ", rodzaj: "turniejOrlikow", nazwa: `Jesienny turniej Orlików o puchar klubu ${k.nazwa}`, iso: iso(nty(R, 9, 6, 3)), dni: 1 },
    { id: "mikolajki", rodzaj: "mikolajki", nazwa: `Mikołajki w klubie ${k.nazwa}`, iso: `${R}-12-06`, dni: 1 },
    { id: "orlikW", rodzaj: "turniejOrlikow", nazwa: `Wiosenny turniej Orlików ${w}`, iso: iso(nty(R + 1, 5, 6, r.int(2, 3))), dni: 1 },
    { id: "dniMiasta", rodzaj: "dniMiasta", nazwa: `Dni Miasta ${k.miasto}`, iso: iso(nty(R + 1, 6, 6, r.int(1, 3))), dni: 2 },
  ];
  if (k.poziom >= 6 && !duzeMiasto(k.miasto)) l.push({ id: "dozynki", rodzaj: "dozynki", nazwa: `Dożynki gminne ${w}`, iso: iso(nty(R, 8, 0, 4)), dni: 1 });
  return l.sort((a, b) => (a.iso < b.iso ? -1 : 1));
}

hakDecyzji("lokalne", (s, z, o, d, op) => {
  if (op.kod === "nie") return;
  const rodzaj = d.id.split("@")[1] ?? "festyn";
  o.lokalnie.udzial.unshift({ d: d.d, rodzaj, nazwa: d.tytul }); if (o.lokalnie.udzial.length > 30) o.lokalnie.udzial.length = 30;
  if (rodzaj === "kamp") o.lokalnie.kampy++;
  if (rodzaj === "turniejOrlikow") o.lokalnie.turnieje++;
  void s; void z;
});

function klubLokalnie(s: StanGry, klubId: string, ks: KlubS, c: KontekstDnia) {
  const k = s.kluby[klubId]; if (!k) return;
  if (!ks.kalendarz || ks.kalendarz.sezon !== s.sezon) ks.kalendarz = { sezon: s.sezon, lista: kalendarzLokalny(s, k, s.sezon) };
  const st = stanSmaczkow(s);
  for (const e of ks.kalendarz.lista) {
    const dzis = new Date(Date.UTC(c.rok, c.mies - 1, c.dzienMies));
    const dni = Math.round((Date.parse(`${e.iso}T00:00:00Z`) - dzis.getTime()) / 86400000);
    const wyprzedzenie = e.rodzaj === "kamp" ? 7 : 4;
    if (dni !== wyprzedzenie) continue;
    if (!czyKZ(s)) dodajWiadomosc(s, `🎪 ${e.nazwa} (${e.iso.slice(8, 10)}.${e.iso.slice(5, 7)}) — klub zaproszony: ${ZADANIE[e.rodzaj]}. Zawodnicy decydują sami (szczegóły w profilach: Życie).`);
    for (const [id, o] of Object.entries(st.osoby)) {
      const z = s.zawodnicy[id]; if (!z || z.klubId !== klubId || z.uraz) continue;
      zaproszenie(s, z, o, e, c);
    }
  }
}

function zaproszenie(s: StanGry, z: Zawodnik, o: OsobaS, e: WydarzenieLokalne, c: KontekstDnia) {
  const data = `${e.iso.slice(8, 10)}.${e.iso.slice(5, 7)}`;
  const k = s.kluby[z.klubId!]!;
  const sl = slotyOsoby(z, { organizator: e.rodzaj === "dniMiasta" || e.rodzaj === "dozynki" || e.rodzaj === "festyn" ? `${duzeMiasto(k.miasto) ? "Urząd miasta" : "Urząd gminy"} i dom kultury` : "Klub", urzad: duzeMiasto(k.miasto) ? "Urząd miasta" : "Urząd gminy", klubD: k.nazwa, wydarzenie: e.nazwa, data, zadanie: ZADANIE[e.rodzaj], dni: e.dni, kwota: e.platne ?? 0, komentarz: "" });
  const opis = e.rodzaj === "kamp" ? tekstS(s, "lokalne_kamp", `${z.id}|${e.id}|${s.sezon}`, sl) : tekstS(s, "lokalne_zaproszenie", `${z.id}|${e.id}|${s.sezon}`, sl);
  const opcje = e.rodzaj === "kamp"
    ? [{ kod: "tak", tekst: `Biorę kamp (${e.platne} zł, umowa zlecenia)`, skutki: { kasa: e.platne ?? 0, kondycja: -10, pop: 4, morale: 2 } },
       { kod: "nie", tekst: "Odpoczywam przed sezonem", skutki: { kondycja: 4 } }]
    : [{ kod: "tak", tekst: "Idę — trzeba pokazać się ludziom", skutki: { pop: e.rodzaj === "dniMiasta" ? 4 : 3, morale: 2, kondycja: -3 } },
       { kod: "krotko", tekst: "Wpadnę na godzinę", skutki: { pop: 1, morale: 1 } },
       { kod: "nie", tekst: "Nie mam czasu", skutki: { pop: -1 } }];
  const d = nowaDecyzja(s, z, o, { kod: "lokalnie", rodzaj: "lokalne", tytul: e.nazwa, opis, dni: 3, opcje });
  d.id = `${d.id}@${e.rodzaj}`;
  void c; void logS; void zastosujSkutki; void isoS;
}

zarejestrujSmaczek({ kod: "lokalnie", nazwa: "Życie lokalne", ikona: "🎪", punkt: 15, klub: klubLokalnie });
