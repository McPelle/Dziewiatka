// Szatnia (2.0.1) — punkty zaczepienia w silniku sezonu (engine/sezon.ts), wspólne dla obu trybów:
//  • przedKolejkaSzatni — po ustaleniu składu przez asystenta AUTO / trenera AI: realizacja ustaleń z rozmów (wykonawca SFG,
//    obiecane minuty: ławka, a gdy termin się kończy — pierwszy skład). Gdy skład ustawia gracz-menedzer ręcznie, to on dotrzymuje słowa.
//  • poKolejceSzatni — relacje w szatni po meczu klubu prowadzonego w grze.
//  • nowySezonSzatni — głosowanie na kapitana (trener AI / asystent AUTO), sprzątanie relacji i wygasłych ustaleń.
import type { StanGry } from "../types";
import { dostepny, ocenaNaMecz } from "../mecz";
import { regulaZmian } from "../zmiany";
import { dzienGry, kolejkaKlucz, stanSzatni } from "./stan";
import { przytnijRelacje, relacjePoKolejce } from "./relacje";
import { kapitanNaSezon } from "./kapitan";

import { korektaZaufania } from "./relacjaTrenera";
import { poMeczuKryzys } from "./kryzys"; // P66
export function przedKolejkaSzatni(s: StanGry): string[] {
  const wpisy: string[] = [];
  const k = s.kluby[s.mojKlub]; if (!k || !s.taktyka.auto) return wpisy;
  const st = s.szatnia; const dz = dzienGry(s);
  // wykonawcy SFG uzgodnieni z trenerem (gdy wykonawca jest w jedenastce)
  if (st) for (const [zid, l] of Object.entries(st.ustalenia)) {
    const wazne = l.filter((u) => u.doDnia > dz && k.zawodnicy.includes(zid));
    if (wazne.length) st.ustalenia[zid] = wazne; else delete st.ustalenia[zid];
    for (const u of wazne) if (u.typ === "sfg" && s.taktyka.sklad.includes(zid)) s.wykonawcy = { ...(s.wykonawcy ?? {}), [u.rodzaj]: zid };
  }
  // obiecane minuty: trener AI dotrzymuje słowa
  const teraz = kolejkaKlucz(s);
  for (const id of k.zawodnicy) {
    const z = s.zawodnicy[id]; const o = z?.obietnica;
    if (!z || !o || o.typ !== "minuty" || !dostepny(s, z) || s.taktyka.sklad.includes(id)) continue;
    const zostalo = o.doKolejki - teraz, brakuje = 2 - (z.mecze - o.mecze);
    if (brakuje <= 0) continue;
    if (zostalo <= brakuje) {
      // termin się kończy — do pierwszego składu zamiast najsłabszego z tej samej grupy pozycji
      const slaby = s.taktyka.sklad.map((x) => s.zawodnicy[x]).filter((x) => x && x.poz === z.poz && (x.poz !== "BR" || z.poz === "BR")).sort((a, b) => ocenaNaMecz(a) - ocenaNaMecz(b))[0];
      if (slaby) {
        s.taktyka.sklad = s.taktyka.sklad.map((x) => (x === slaby.id ? id : x)); s.taktyka.reczneSloty = false;
        s.taktyka.lawka = (s.taktyka.lawka ?? []).filter((x) => x !== id);
        if (!s.taktyka.lawka.includes(slaby.id)) s.taktyka.lawka.push(slaby.id);
        wpisy.push(`Trener dotrzymuje słowa: ${z.imie} ${z.nazwisko} w pierwszym składzie zamiast ${slaby.imie} ${slaby.nazwisko}.`);
        continue;
      }
    }
    const lawka = (s.taktyka.lawka ??= []);
    if (!lawka.includes(id)) {
      const zamiast = [...lawka].reverse().find((x) => s.zawodnicy[x]?.poz === z.poz && !s.zawodnicy[x]?.obietnica) ?? [...lawka].reverse().find((x) => s.zawodnicy[x]?.poz !== "BR" && !s.zawodnicy[x]?.obietnica);
      if (zamiast && lawka.length >= regulaZmian(s, k.poziom).rezerwowi) lawka[lawka.indexOf(zamiast)] = id; else lawka.push(id);
    }
  }
  wpisy.push(...korektaZaufania(s)); // P110: wyrównana rywalizacja — rozstrzyga zaufanie (po obietnicach)
  return wpisy;
}

export function poKolejceSzatni(s: StanGry, w: { dom: string; gosc: string; gd: number; gg: number }) {
  const dom = w.dom === s.mojKlub; const my = dom ? w.gd : w.gg, oni = dom ? w.gg : w.gd;
  relacjePoKolejce(s, my > oni ? "W" : my < oni ? "P" : "R");
  for (const w2 of poMeczuKryzys(s, [...s.taktyka.sklad])) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: w2 }); // P66: kryzys mentalny po nieudanym meczu
}

export function nowySezonSzatni(s: StanGry) {
  przytnijRelacje(s);
  const st = s.szatnia;
  if (st) for (const kid of Object.keys(st.wybory)) if (!s.kluby[kid]) delete st.wybory[kid];
  if (s.mojKlub && s.kluby[s.mojKlub]) { stanSzatni(s); kapitanNaSezon(s); }
}
