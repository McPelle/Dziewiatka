// Źródła odgłosów otoczenia z prawdziwej okolicy stadionu (OpenStreetMap — ui/three/otoczenieDane.ts, ładowane
// leniwie): psy przy domach i gospodarstwach, auta na najbliższych drogach (główne częściej), pociąg na torach,
// dzwon najbliższego kościoła (Anioł Pański w południe, dzwonienie przed Mszą — częściej w niedzielę), kosiarka
// w sobotę/ciepły dzień przy domkach. Na dużych stadionach tłum to zagłusza — zostaje miasto (auta).
// Bez danych OSM — zastępczo z profilu stadionu (szczebel, wielkość). Wszystko deterministyczne z klucza.
import { Los, zakres } from "../dsp";
import type { ProfilStadionu } from "../profil";
import type { PogodaDzwieku, Wektor, ZrodloOtoczenia } from "./typy";

/** Strukturalny podzbiór OtoczenieOsm (bez importu modułu 3D). */
export interface OsmDzwieku {
  budynki: { typ: number; p: [number, number][] }[];
  drogi: { k: number; p: [number, number][] }[];
  tory: { k: number; p: [number, number][] }[];
}
export interface KontekstOtoczenia { godzina: number; dzienTygodnia: number; miesiac: number; pogoda: PogodaDzwieku; widzow: number; noc: boolean }

const srodek = (p: [number, number][]): [number, number] => { let x = 0, z = 0; for (const q of p) { x += q[0]; z += q[1]; } return [x / Math.max(1, p.length), z / Math.max(1, p.length)]; };
const odl = (a: [number, number]) => Math.hypot(a[0], a[1]);
/** Minuta meczu (0–90+) z godziny zegarowej; null gdy poza meczem. Przerwa 15 min. */
export function minutaZGodziny(godz: number, start: number): number | null {
  const m = (godz - start) * 60;
  if (m < 0) return null;
  if (m <= 47) return m;
  if (m < 62) return null; // przerwa — boisko puste, ale tłum słyszy; dla uproszczenia pomijamy
  return m - 15 <= 95 ? m - 15 : null;
}

export function zrodlaOtoczenia(osm: OsmDzwieku | null, p: ProfilStadionu, k: KontekstOtoczenia): ZrodloOtoczenia[] {
  const L = new Los(`otoczenie-dzwieku:${p.klucz}`), out: ZrodloOtoczenia[] = [];
  const masa = zakres((Math.log10(k.widzow + 1) - 2.3) / 2, 0, 1); // ile zagłusza tłum
  const pada = k.pogoda.kod === "deszcz" || k.pogoda.kod === "sztorm" || k.pogoda.kod === "snieg";
  const niedziela = k.dzienTygodnia === 0, sobota = k.dzienTygodnia === 6;
  const wys = (x: number, z: number, h = 1.5): Wektor => [x, h, z];
  const blisko = <T extends { p: [number, number][] }>(t: T[], max: number) => t.map((b) => ({ b, c: srodek(b.p) })).filter((x) => odl(x.c) < max).sort((a, b) => odl(a.c) - odl(b.c));

  // ——— psy: przy domach jednorodzinnych (0) i gospodarstwach (6) ———
  const domy = osm ? blisko(osm.budynki.filter((b) => b.typ === 0 || b.typ === 6), 260) : [];
  const wiejskie = osm ? osm.budynki.filter((b) => b.typ === 6).length / Math.max(1, domy.length) : p.poziom >= 7 ? 0.4 : 0.1;
  const ilePsow = osm ? Math.min(wiejskie > 0.25 ? 3 : 2, Math.floor(domy.length / 12) + (wiejskie > 0.2 ? 1 : 0)) : p.okolica.pies > 0 ? 1 + (p.poziom >= 8 ? 1 : 0) : 0;
  const wolne = domy.slice(0, 14);
  for (let i = 0; i < ilePsow; i++) {
    // każdy pies na innej posesji (losowanie bez powtórzeń spośród najbliższych domów)
    const d = wolne.length ? wolne.splice(L.int(0, wolne.length - 1), 1)[0].c : ([L.z() * 120, L.od(60, 140) * (L.szansa(0.5) ? 1 : -1)] as [number, number]);
    out.push({ rodzaj: "pies", poz: wys(d[0], d[1], 0.6), naMin: L.od(0.4, 1.4) * (k.noc ? 1.4 : 1), harmonogram: [], g: (0.9 - 0.6 * masa) * L.od(0.7, 1), ziarno: `${p.klucz}:pies${i}`, opis: `pies przy ${domy.length ? "domu" : "posesji"} ${Math.round(odl(d))} m od boiska` });
  }
  // ——— auta: najbliższe drogi (k 0 główne, 1 powiatowe, 2 osiedlowe) ———
  const drogi = osm ? osm.drogi.filter((d) => d.k <= 2 && d.p.length >= 2).map((d) => ({ d, m: Math.min(...d.p.map((q) => odl(q))) })).filter((x) => x.m < 320).sort((a, b) => a.d.k - b.d.k || a.m - b.m).slice(0, 3) : [];
  for (const [i, { d, m }] of drogi.entries()) {
    const a = d.p[0], b = d.p[d.p.length - 1];
    const naMin = (d.k === 0 ? L.od(3, 7) : d.k === 1 ? L.od(1, 2.5) : L.od(0.2, 0.7)) * (niedziela ? 0.6 : 1) * (k.noc ? 0.6 : 1);
    out.push({ rodzaj: d.k === 0 && L.szansa(0.25) ? "traktor" : "auto", poz: wys(a[0], a[1], 0.8), do: wys(b[0], b[1], 0.8), naMin, harmonogram: [], g: (d.k === 0 ? 1 : 0.8) * (1 - 0.5 * masa), ziarno: `${p.klucz}:droga${i}`, opis: `${["droga główna", "droga powiatowa", "ulica osiedlowa"][d.k]} ${Math.round(m)} m od boiska` });
  }
  if (!osm && p.okolica.ruch > 0.15) out.push({ rodzaj: "auto", poz: [-200, 0.8, -150], do: [200, 0.8, -150], naMin: 1 + p.okolica.ruch * 3, harmonogram: [], g: 0.7, ziarno: `${p.klucz}:droga`, opis: "pobliska ulica" });
  // ——— pociąg ———
  const tory = osm ? osm.tory.filter((t) => t.p.length >= 2 && Math.min(...t.p.map((q) => odl(q))) < 600) : [];
  if (tory.length) { const t = tory[0], a = t.p[0], b = t.p[t.p.length - 1]; out.push({ rodzaj: "pociag", poz: wys(a[0], a[1], 1), do: wys(b[0], b[1], 1), naMin: L.od(0.04, 0.1), harmonogram: [], g: 0.9, ziarno: `${p.klucz}:tory`, opis: `tory ${Math.round(Math.min(...t.p.map((q) => odl(q))))} m od boiska` }); }
  // ——— dzwon: najbliższy kościół (budynek typ 2) ———
  const koscioly = osm ? blisko(osm.budynki.filter((b) => b.typ === 2), 900) : [];
  const kosciol = koscioly[0]?.c ?? (!osm && p.poziom >= 6 && L.szansa(0.6) ? ([L.z() * 300, L.od(200, 500)] as [number, number]) : null);
  if (kosciol) {
    // dzwonienie: Anioł Pański (12:00) i przed Mszą wieczorną (18:00; w niedzielę także 11:00 i 9:00)
    const pory = [12, 18, ...(niedziela ? [9, 11, 13] : []), ...(sobota ? [17] : [])];
    const harm: number[] = [];
    for (const h of pory) { if (!L.szansa(h === 12 ? 0.7 : 0.85)) continue; const m = minutaZGodziny(h - 0.05, k.godzina); if (m != null) harm.push(Math.max(1, m)); }
    out.push({ rodzaj: "dzwon", poz: wys(kosciol[0], kosciol[1], 25), naMin: 0, harmonogram: harm, g: zakres(1.2 - odl(kosciol) / 1200, 0.4, 1) * (1 - 0.35 * masa), ziarno: `${p.klucz}:kosciol`, opis: `kościół ${Math.round(odl(kosciol))} m od boiska${harm.length ? ` — dzwony w ${harm.map((x) => `${Math.round(x)}.`).join(", ")} min.` : ""}` });
  }
  // ——— kosiarka: domki, ciepły suchy dzień, sobota/popołudnie, niższe ligi ———
  const sezon = k.miesiac >= 3 && k.miesiac <= 8, cieplo = k.pogoda.temp >= 12;
  if ((domy.length >= 4 || (!osm && p.poziom >= 6)) && sezon && cieplo && !pada && !k.noc && p.poziom >= 4 && L.szansa(sobota ? 0.5 : niedziela ? 0.04 : 0.2)) { // w niedzielę się nie kosi
    const d = domy.length ? domy[L.int(0, Math.min(domy.length - 1, 8))].c : ([L.z() * 100, L.od(70, 150)] as [number, number]);
    const start = L.od(5, 70);
    out.push({ rodzaj: "kosiarka", poz: wys(d[0], d[1], 0.4), naMin: 0, harmonogram: [start], g: 0.75 * (1 - 0.8 * masa), ziarno: `${p.klucz}:kosiarka`, opis: `sąsiad kosi trawnik ${Math.round(odl(d))} m od boiska (od ${Math.round(start)}. min.)` });
  }
  return out.filter((z) => z.g > 0.08);
}
