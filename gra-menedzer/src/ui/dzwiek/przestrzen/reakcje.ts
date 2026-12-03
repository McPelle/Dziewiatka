// Tłum: warstwy zależne od frekwencji (74 widzów B-klasy to pojedyncze głosy przy barierce, 30 tys. to ściana) i
// scenariusze reakcji na akcje z generatorAkcji / silnika meczu: okazja, strzał obok, obrona, słupek, gol, gol
// nieuznany (VAR/asystent), faul, karny (gwizdek → wrzawa → cisza przed strzałem → wybuch albo jęk), kartki, zmiany.
// Czyste dane: lista zdarzeń dźwiękowych z opóźnieniem, sektorem i siłą — odtwarza je silnik (Web Audio) i tester.
import { Los, zakres } from "../dsp";
import type { ParametryZdarzenia, TypZdarzenia } from "../generator";
import type { KategoriaTlumu, Sektor, UkladStadionu, WarstwyTlumu } from "./typy";

export function kategoriaTlumu(widzow: number): KategoriaTlumu {
  return widzow < 20 ? "pusto" : widzow < 150 ? "garstka" : widzow < 1200 ? "kameralnie" : widzow < 9000 ? "tlum" : "sciana";
}

/** Warstwy gwaru: ile słychać pojedynczych osób, ile „masy”, jak rozłożony jest gwar po sektorach. */
export function warstwyTlumu(widzow: number, u: UkladStadionu): WarstwyTlumu {
  const w = Math.max(0, Math.round(widzow)), kat = kategoriaTlumu(w), lg = Math.log10(w + 1);
  const masa = zakres((lg - 2.2) / 2.3, 0, 1);
  // gwar sektora ~ pierwiastek z liczby ludzi (nieskorelowane źródła sumują się mocą), znormalizowany do 30 tys.
  const sektory = u.sektory.map((s) => ({ id: s.id, g: zakres(Math.sqrt((w * s.udzial) / 30000), 0, 1) ** 0.8 }));
  const blisko = kat === "pusto" ? 0.35 : kat === "garstka" ? 1 : kat === "kameralnie" ? 0.7 : 0.35 * (1 - masa) + 0.1;
  const opoznienie = kat === "garstka" || kat === "pusto" ? 0.35 : kat === "kameralnie" ? 0.22 : 0.12;
  const rozmycie = kat === "garstka" || kat === "pusto" ? 0.6 : kat === "kameralnie" ? 0.35 : 0.15;
  const okrzykiNaMin = kat === "pusto" ? 0.6 : kat === "garstka" ? 3.5 : kat === "kameralnie" ? 2.5 : 1.2;
  const opis = {
    pusto: "pusto — słychać każdego zawodnika i trenera, pojedyncze głosy z ławki",
    garstka: `${w} widzów przy barierce — pojedyncze rozmowy, okrzyki do sędziego, kaszel`,
    kameralnie: `${w} widzów — skupiska głosów, oklaski słychać dłońmi`,
    tlum: `${w.toLocaleString("pl")} widzów — gwar tłumu, młyn prowadzi resztę`,
    sciana: `${w.toLocaleString("pl")} widzów — ściana dźwięku, reakcje całego stadionu naraz`,
  }[kat];
  return { kategoria: kat, widzow: w, sektory, blisko, masa, opoznienie, rozmycie, okrzykiNaMin, opis };
}

/** Akcja meczu (z sekwencji silnika / generatorAkcji / ważnego zdarzenia). `nasi` = z perspektywy gospodarzy. */
export type RodzajAkcji =
  | "okazja" | "strzalObok" | "obrona" | "slupek" | "gol" | "nieuznany" | "faul" | "karny" | "karnyStrzal" | "karnyGol" | "karnyPudlo"
  | "zolta" | "czerwona" | "zmiana" | "kontuzja" | "przerwa" | "koniec" | "rozny";
export interface KontekstReakcji { nasi: boolean; widzow: number; gosci: number; nastroj?: string; wynik?: number; min?: number; derby?: boolean }
export interface KrokReakcji {
  t: number; typ: TypZdarzenia; par: ParametryZdarzenia;
  /** Skąd słychać: gospodarze (sektory domowe), goście (klatka), wszyscy, boisko. */
  skad: "dom" | "gosci" | "wszyscy" | "boisko" | "sedzia";
}
/** Przyciszenie trybun (cisza przed karnym, protest) — dB i czas trwania. */
export interface Scenariusz { kroki: KrokReakcji[]; cisza?: { od: number; sek: number; db: number }; emocja?: number }

/** Scenariusz dźwiękowy reakcji na akcję — deterministyczny (ziarno), zależny od frekwencji i stron. */
export function reakcjaNaAkcje(rodzaj: RodzajAkcji, k: KontekstReakcji, ziarno: string): Scenariusz {
  const L = new Los(`reakcja:${ziarno}:${rodzaj}`), kat = kategoriaTlumu(k.widzow);
  const maGosci = k.gosci > 0, ug = zakres(k.gosci / Math.max(1, k.widzow), 0.01, 0.5), maly = kat === "garstka" || kat === "pusto";
  const op = (a: number) => a + (maly ? L.od(0.1, 0.45) : L.od(0, 0.15)); // garstka reaguje „po kolei”
  const S = (a: number) => zakres(a * (kat === "pusto" ? 0.5 : 1), 0.1, 1.4);
  const kroki: KrokReakcji[] = [];
  const dodaj = (t: number, typ: TypZdarzenia, par: ParametryZdarzenia, skad: KrokReakcji["skad"]) => kroki.push({ t, typ, par, skad });
  switch (rodzaj) {
    case "okazja":
      if (k.nasi) dodaj(op(0.1), "uuu", { sila: S(0.7 + L.f() * 0.3) }, "dom");
      else { dodaj(op(0.15), "obrona", { sila: S(0.6) }, "dom"); if (maGosci) dodaj(op(0.1), "uuu", { sila: 0.8, udzial: ug }, "gosci"); }
      return { kroki, emocja: k.nasi ? 0.75 : 0.55 };
    case "strzalObok":
      if (k.nasi) { dodaj(op(0.25), "pudlo", { sila: S(0.9) }, "dom"); if (!maly && L.szansa(0.5)) dodaj(2.4, "oklaski", { sila: 0.5, sek: 2.5 }, "dom"); }
      else { dodaj(op(0.3), "oklaski", { sila: S(0.35), sek: 1.6, udzial: 0.25 }, "dom"); if (maGosci) dodaj(op(0.2), "pudlo", { sila: 0.9, udzial: ug }, "gosci"); }
      return { kroki, emocja: 0.6 };
    case "obrona":
      dodaj(op(0.2), k.nasi ? "pudlo" : "obrona", { sila: S(0.9) }, "dom");
      if (!k.nasi) dodaj(1.6, "oklaski", { sila: S(0.7), sek: 3 }, "dom"); // brawa dla bramkarza
      return { kroki, emocja: 0.7 };
    case "slupek":
      dodaj(op(0.3), k.nasi ? "pudlo" : "obrona", { sila: S(1.1) }, "dom");
      if (!k.nasi && maGosci) dodaj(op(0.3), "pudlo", { sila: 1, udzial: ug }, "gosci");
      return { kroki, emocja: 0.85 };
    case "gol":
      if (k.nasi) { dodaj(op(0.05), "gol", { sila: S(1) }, "dom"); if (!maly) dodaj(6 + L.od(0, 3), "doping", {}, "dom"); }
      else { dodaj(0.15, "golGosci", { sila: maGosci ? 1 : 0.3, udzial: maGosci ? ug : 0.05 }, "gosci"); dodaj(op(0.8), "buczenie", { sila: S(0.35), sek: 2 }, "dom"); if (!maly) dodaj(9, "oklaski", { sila: 0.45, sek: 2.5, udzial: 0.3 }, "dom"); }
      return { kroki, emocja: k.nasi ? 1 : 0.3 };
    case "nieuznany":
      // radość ucięta w pół (chorągiewka / VAR), potem gwizdy na sędziego i buczenie; po drugiej stronie odwrotnie
      if (k.nasi) {
        dodaj(op(0.05), "gol", { sila: S(0.9), ucin: 2.6 }, "dom");
        dodaj(2.4 + L.od(0, 0.6), "gwizdy", { sila: S(1), sek: 4.5 }, "dom");
        dodaj(2.8, "buczenie", { sila: S(0.8), sek: 4 }, "dom");
        if (maGosci) dodaj(3.2, "oklaski", { sila: 0.8, sek: 2.5, udzial: ug }, "gosci");
      } else {
        if (maGosci) dodaj(0.1, "golGosci", { sila: 0.9, udzial: ug, ucin: 2.4 }, "gosci");
        dodaj(op(0.6), "buczenie", { sila: S(0.4), sek: 1.6 }, "dom");
        dodaj(2.6 + L.od(0, 0.5), "oklaski", { sila: S(0.9), sek: 3.5 }, "dom");
        if (!maly) dodaj(6.5, "doping", {}, "dom");
      }
      return { kroki, emocja: k.nasi ? 0.85 : 0.7 };
    case "faul":
      dodaj(0, "gwizdek", { rodzaj: "przewinienie" }, "sedzia");
      if (k.nasi) dodaj(op(0.25), "gwizdy", { sila: S(0.45 + L.f() * 0.3), sek: 2.2 }, "dom"); // fauluje gość — gwizdy na rywala
      else if (L.szansa(0.3)) dodaj(op(0.3), "buczenie", { sila: S(0.25), sek: 1.4 }, "dom"); // gwizdek przeciw nam — pomruk
      return { kroki, emocja: 0.5 };
    case "karny":
      dodaj(0, "gwizdek", { rodzaj: "karny" }, "sedzia");
      if (k.nasi) dodaj(op(0.2), "uuu", { sila: S(1.1), sek: 2.6 }, "dom");
      else { dodaj(op(0.25), "gwizdy", { sila: S(1.1), sek: 5 }, "dom"); dodaj(op(0.6), "buczenie", { sila: S(0.8), sek: 4 }, "dom"); if (maGosci) dodaj(0.3, "uuu", { sila: 1, udzial: ug }, "gosci"); }
      return { kroki, emocja: 0.9 };
    case "karnyStrzal":
      // cisza przed strzałem: trybuny wstrzymują oddech (ducking), gwizdek, rozbieg
      dodaj(0.6, "gwizdek", { rodzaj: "krotki" }, "sedzia");
      if (!k.nasi && !maly) dodaj(0.2, "gwizdy", { sila: 0.7, sek: 2 }, "dom"); // gwizdy w rozbieg rywala
      return { kroki, cisza: { od: 0, sek: 2.2, db: k.nasi ? -14 : -6 }, emocja: 0.95 };
    case "karnyGol": return reakcjaNaAkcje("gol", k, ziarno + "k");
    case "karnyPudlo":
      if (k.nasi) dodaj(op(0.05), "pudlo", { sila: S(1.2) }, "dom");
      else { dodaj(op(0.05), "gol", { sila: S(0.85), ucin: 4 }, "dom"); if (maGosci) dodaj(0.2, "pudlo", { sila: 1, udzial: ug }, "gosci"); }
      return { kroki, emocja: 0.95 };
    case "zolta":
      dodaj(0, "gwizdek", { rodzaj: "przewinienie" }, "sedzia");
      if (!k.nasi) dodaj(op(0.6), "oklaski", { sila: S(0.4), sek: 1.5, udzial: 0.4 }, "dom"); else dodaj(op(0.4), "gwizdy", { sila: S(0.5), sek: 2 }, "dom");
      return { kroki };
    case "czerwona":
      dodaj(0, "gwizdek", { rodzaj: "przewinienie" }, "sedzia");
      if (k.nasi) { dodaj(op(0.4), "gwizdy", { sila: S(1.1), sek: 5 }, "dom"); dodaj(op(0.8), "buczenie", { sila: S(0.9), sek: 4 }, "dom"); }
      else { dodaj(op(0.5), "oklaski", { sila: S(0.9), sek: 3 }, "dom"); if (maGosci) dodaj(0.6, "gwizdy", { sila: 1, sek: 4, udzial: ug }, "gosci"); }
      return { kroki, emocja: 0.8 };
    case "zmiana": if (k.nasi) dodaj(0.2, "oklaski", { sila: S(0.6), sek: 2.5 }, "dom"); return { kroki };
    case "kontuzja": dodaj(0, "gwizdek", { rodzaj: "krotki" }, "sedzia"); dodaj(op(4), "oklaski", { sila: S(0.5), sek: 2 }, "wszyscy"); return { kroki };
    case "rozny": dodaj(0, "gwizdek", { rodzaj: "krotki" }, "sedzia"); if (k.nasi && !maly) dodaj(0.8, "doping", {}, "dom"); return { kroki, emocja: k.nasi ? 0.55 : 0.4 };
    case "przerwa": dodaj(0, "gwizdek", { rodzaj: "podwojny" }, "sedzia"); dodaj(2.2, (k.wynik ?? 0) < 0 && !maly ? "gwizdy" : "oklaski", { sek: 4 }, "dom"); return { kroki, emocja: 0.3 };
    case "koniec": {
      const w = k.wynik ?? 0;
      dodaj(0, "gwizdek", { rodzaj: "potrojny" }, "sedzia");
      dodaj(2.4, w >= 0 ? "oklaski" : "gwizdy", { sila: S(w > 0 ? 1.1 : 0.8), sek: 6 }, "dom");
      if (w > 0 && !maly) dodaj(5, "doping", {}, "dom");
      if (maGosci) dodaj(2.6, w < 0 ? "oklaski" : "gwizdy", { sila: 0.8, sek: 4, udzial: ug }, "gosci");
      return { kroki, emocja: w > 0 ? 0.9 : 0.25 };
    }
  }
}

/** Sektor, z którego słychać reakcję „dom” — ważone udziałem; „gosci” → klatka. */
export function sektoryReakcji(u: UkladStadionu, skad: KrokReakcji["skad"]): { poz: Sektor["poz"]; w: number }[] {
  if (skad === "gosci" && u.gosci) return [{ poz: u.gosci, w: 1 }];
  return u.sektory.filter((s) => s.udzial > 0.05).map((s) => ({ poz: s.poz, w: s.udzial }));
}
