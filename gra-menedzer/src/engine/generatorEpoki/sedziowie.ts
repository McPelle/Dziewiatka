// Sędziowie w epoce: co sezon część kadry kończy karierę (limit wieku, decyzje kolegiów), najlepsi awansują o klasę,
// z kursów sędziowskich przychodzą nowi (także kobiety). Realni sędziowie szczebla centralnego z czasem odchodzą —
// ich miejsca zajmują awansujący z III ligi / niższych lig (generowani). Liczebność każdej klasy zostaje stała.
import { klasaSedziego, regionSwiata } from "../../data/sedziowie";
import { imiennikRealnej } from "../osobyGenerowane/bariera";
import { Los } from "../generatorSwiata/los";
import { IMIONA } from "../../data/nazwy";
import { nazwiskoRegionu, nazwiskoZenskie } from "../generatorSwiata/osoby";
import { IMIONA_K_MLODE } from "../generatorSwiata/slowniki";
import type { SedziaOsoba, StanGry } from "../types";
import { zapiszZmiane, type StanEpoki } from "./stan";
import { zpnGracza } from "../zpn";

export interface ZmianySedziow { koniec: number; awanse: number; nowi: number; centralneOdejscia: string[]; centralneAwanse: string[] }

const rdzen = (k: string) => k.split(" (")[0].split(" — ")[0];
const pelne = (o: SedziaOsoba) => `${o.imie} ${o.nazwisko}`;

export function sedziowieEpoki(s: StanGry, e: StanEpoki, ziarno: number): ZmianySedziow {
  const wynik: ZmianySedziow = { koniec: 0, awanse: 0, nowi: 0, centralneOdejscia: [], centralneAwanse: [] };
  const sd = s.sedziowie; if (!sd?.region?.length) return wynik;
  const region = regionSwiata(s);
  const woj = zpnGracza(s).woj;
  const lata = s.sezon - e.startSezon;
  // ——— region (III liga → klasa B/C): poziom sędziego z etykiety klasy ———
  const poziomOsoby = (o: SedziaOsoba) => { for (let p = 4; p <= 9; p++) if (rdzen(o.klasa) === rdzen(klasaSedziego(p, region))) return p; return 9; };
  const wg = new Map<number, SedziaOsoba[]>();
  for (const o of sd.region) { const p = poziomOsoby(o); wg.set(p, [...(wg.get(p) ?? []), o]); }
  const cele = new Map<number, number>([...wg].map(([p, l]) => [p, l.length]));
  const etykieta = (p: number, los: Los) => { const l = wg.get(p) ?? []; return l.length ? los.z(l).klasa : klasaSedziego(p, region); };
  // odejścia (koniec kariery) — co roku ok. 6–9% kadry
  for (const [p, l] of wg) {
    const zostaja: SedziaOsoba[] = [];
    l.forEach((o, i) => { const los = new Los(ziarno, "sedziaKoniec", pelne(o), s.sezon, i); if (los.szansa(p <= 5 ? 0.06 : 0.09)) { wynik.koniec++; zapiszZmiane(e, { s: s.sezon, r: "sedziaKoniec", t: `${pelne(o)} (${rdzen(o.klasa)})` }); } else zostaja.push(o); });
    wg.set(p, zostaja);
  }
  // ——— szczebel centralny: realni sędziowie stopniowo kończą kariery (wiek, decyzje KS PZPN) ———
  const listy: [keyof typeof sd, string][] = [["ekstraklasa", "Ekstraklasa (szczebel centralny)"], ["iLiga", "I liga (szczebel centralny)"], ["iiLiga", "II liga (szczebel centralny)"]];
  const pCent = Math.min(0.22, 0.025 + lata * 0.008);
  for (let li = 0; li < listy.length; li++) {
    const [klucz, klasa] = listy[li];
    const l = sd[klucz] as SedziaOsoba[];
    const cel = l.length;
    const zostaja = l.filter((o, i) => { const los = new Los(ziarno, "sedziaCentr", pelne(o), s.sezon, i); const odch = los.szansa(pCent); if (odch) { wynik.centralneOdejscia.push(`${pelne(o)} (${rdzen(klasa)})`); zapiszZmiane(e, { s: s.sezon, r: "sedziaKoniec", t: `${pelne(o)} (${rdzen(klasa)})` }); } return !odch; });
    // uzupełnienie: z listy niżej (Ekstraklasa ← I liga ← II liga ← III liga z regionu)
    while (zostaja.length < cel) {
      const los = new Los(ziarno, "sedziaAwansC", klucz, s.sezon, zostaja.length);
      let awansujacy: SedziaOsoba | undefined;
      if (li < listy.length - 1) {
        const nizej = sd[listy[li + 1][0]] as SedziaOsoba[];
        if (nizej.length > 2) awansujacy = nizej.splice(los.int(0, Math.min(3, nizej.length - 1)), 1)[0];
      } else {
        const iii = wg.get(4) ?? [];
        if (iii.length > 2) awansujacy = iii.splice(los.int(0, iii.length - 1), 1)[0];
      }
      if (!awansujacy) break;
      zostaja.push({ ...awansujacy, klasa, region: "centralny" });
      wynik.centralneAwanse.push(`${pelne(awansujacy)} → ${rdzen(klasa)}`);
      zapiszZmiane(e, { s: s.sezon, r: "sedziaAwans", t: `${pelne(awansujacy)} → ${rdzen(klasa)}` });
    }
    (sd[klucz] as SedziaOsoba[]) = zostaja;
  }
  // II liga uzupełniona z III ligi wyżej; teraz kaskada w regionie: braki klasy p uzupełniają najlepsi z klasy p+1
  for (let p = 4; p <= 9; p++) {
    const l = wg.get(p) ?? []; const cel = cele.get(p) ?? 0;
    while (l.length < cel) {
      const los = new Los(ziarno, "sedziaAwansR", p, s.sezon, l.length);
      const nizej = wg.get(p + 1) ?? [];
      if (p < 9 && nizej.length > 1 && los.szansa(0.85)) {
        const o = nizej.splice(los.int(0, nizej.length - 1), 1)[0];
        l.push({ ...o, klasa: etykieta(p, los) }); wynik.awanse++;
        zapiszZmiane(e, { s: s.sezon, r: "sedziaAwans", t: `${pelne(o)} → ${rdzen(klasaSedziego(p, region))}` });
      } else {
        // nowy sędzia po kursie (kandydaci wchodzą do najniższych klas; przy braku — bezpośrednio)
        const plec = los.szansa(0.12) ? "K" : "M";
        const naz = nazwiskoRegionu(los, woj);
        let im = plec === "K" ? los.z(IMIONA_K_MLODE) : los.z(IMIONA);
        for (let p2 = 0; p2 < 12 && imiennikRealnej(im, naz); p2++) im = plec === "K" ? los.z(IMIONA_K_MLODE) : los.z(IMIONA); // nie imiennik prawdziwej osoby
        l.push({ imie: im, nazwisko: plec === "K" ? nazwiskoZenskie(naz) : naz, klasa: etykieta(p, los), region });
        wynik.nowi++;
        zapiszZmiane(e, { s: s.sezon, r: "sedziaNowy", t: `${pelne(l[l.length - 1])} (${rdzen(klasaSedziego(p, region))})` });
      }
    }
    wg.set(p, l);
  }
  sd.region = [...wg.values()].flat();
  return wynik;
}
