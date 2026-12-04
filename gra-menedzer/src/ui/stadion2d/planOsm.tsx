// Plan 2D stadionu z PRAWDZIWYCH danych obiektu (OpenStreetMap, ODbL — atrybucja tylko na ekranie autorów):
// • kształt trybun (które boki, długość, dach, bieżnia) — ksztaltStadionu (ręczne opracowania + układ z OSM, ten sam co w 3D),
// • otoczenie (budynki, drogi, tory, drzewa, lasy, użytki, wody, parkingi, boiska obok) — otoczenieDane (ten sam dekoder co w 3D).
// Oba moduły są ciężkie (dane wszystkich klubów), więc ładowane LENIWIE — do czasu wczytania rysunek używa podziału z pojemności.
import { useEffect, useState, type ReactElement } from "react";
import { Circle, G, Line, Polygon, Polyline, Rect } from "react-native-svg";
import type { OtoczenieOsm } from "../three/otoczenieDane";
import type { KsztaltStadionu } from "../../data/ksztaltyStadionow";

export type Strona = "S" | "N" | "W" | "E";
export interface DaneRealne { ks?: KsztaltStadionu; osm?: OtoczenieOsm | null; boisko?: [number, number] }

const bezRezerw = (n: string) => n.replace(/\s+(II|III|IV)(?=\s|$)/, "");

/** Leniwe wczytanie kształtu i otoczenia klubu (null do czasu wczytania; {} gdy klub nie ma prawdziwych danych). */
export function useDaneRealne(nazwa: string): DaneRealne | null {
  const [d, setD] = useState<DaneRealne | null>(null);
  useEffect(() => {
    let zyje = true;
    setD(null);
    (async () => {
      try {
        const [ksM, osmM, obM] = await Promise.all([import("../../data/ksztaltyStadionow"), import("../three/otoczenieDane"), import("../../data/stadionyOsm")]);
        const ks = ksM.ksztaltStadionu(nazwa) ?? ksM.ksztaltStadionu(bezRezerw(nazwa));
        const osm = osmM.otoczenieKlubu(nazwa);
        const ob = obM.OBIEKTY_OSM[nazwa] ?? obM.OBIEKTY_OSM[bezRezerw(nazwa)];
        if (zyje) setD({ ks, osm, boisko: ob?.boisko });
      } catch { if (zyje) setD({}); }
    })();
    return () => { zyje = false; };
  }, [nazwa]);
  return d;
}

/** Podział miejsc na trybuny wg PRAWDZIWEGO kształtu (udziały u); null → brak kształtu (zostaje podział z pojemności). */
export function podzialWgKsztaltu(ks: KsztaltStadionu | undefined, pojemnosc: number): Partial<Record<Strona, number>> | null {
  if (!ks) return null;
  const boki = (Object.keys(ks.trybuny) as Strona[]).filter((b) => (ks.trybuny[b]?.u ?? 0) > 0);
  if (!boki.length) return null;
  const suma = boki.reduce((a, b) => a + ks.trybuny[b]!.u, 0) || 1;
  const out: Partial<Record<Strona, number>> = {};
  for (const b of boki) out[b] = Math.max(20, Math.round((pojemnosc * ks.trybuny[b]!.u) / suma));
  return out;
}

const KOLOR_BUD = ["#cdbba5", "#b9bdc6", "#ddd0ad", "#a9afb6", "#9d968c", "#c9b49b", "#a8916f", "#c6a88c", "#c4675f", "#8f949b"];
const KOLOR_UZ = ["#9fae6a", "#7fae5f", "#a3a29a", "#a19a92", "#7c8f73", "#86a85c", "#8fb06a", "#6fa35b", "#6f8f55", "#a89778", "#b3a58f", "#6e9e5c", "#d8c48f"];
const SZER_DROGI = [9, 7, 5.5, 3.5, 2.5, 2.5, 1.4];

/** Warstwa prawdziwego otoczenia pod rysunkiem stadionu: (cx, cy) — środek boiska w SVG, s — piksele na metr. */
export function warstwaOtoczenia(o: OtoczenieOsm, cx: number, cy: number, s: number, W: number, H: number, klucz: () => string): ReactElement {
  const P = (x: number, z: number) => `${(cx + x * s).toFixed(1)},${(cy + z * s).toFixed(1)}`;
  const pkt = (p: [number, number][]) => p.map(([x, z]) => P(x, z)).join(" ");
  const widac = (p: [number, number][]) => p.some(([x, z]) => { const X = cx + x * s, Y = cy + z * s; return X > -20 && X < W + 20 && Y > -20 && Y < H + 20; });
  const el: ReactElement[] = [];
  for (const u of o.uzytki) if (widac(u.p)) el.push(<Polygon key={klucz()} points={pkt(u.p)} fill={KOLOR_UZ[u.k] ?? "#7fae5f"} opacity={0.55} />);
  for (const l of o.lasy) if (widac(l.p)) el.push(<Polygon key={klucz()} points={pkt(l.p)} fill="#2a5a30" opacity={0.85} />);
  for (const w of o.wody) if (widac(w.p)) el.push(<Polygon key={klucz()} points={pkt(w.p)} fill="#3f7fb6" />);
  for (const c of o.cieki) if (widac(c.p)) el.push(<Polyline key={klucz()} points={pkt(c.p)} fill="none" stroke="#3f7fb6" strokeWidth={c.k === 0 ? 5 : 1.8} />);
  for (const p of o.parkingi) if (widac(p.p)) el.push(<Polygon key={klucz()} points={pkt(p.p)} fill="#55595f" stroke="#7a7e84" strokeWidth={0.4} />);
  for (const d of o.drogi) if (widac(d.p)) {
    const w = (SZER_DROGI[d.k] ?? 3) * Math.max(0.5, s);
    el.push(<Polyline key={klucz()} points={pkt(d.p)} fill="none" stroke={d.k >= 6 ? "#c9c2ae" : "#4a4e54"} strokeWidth={w} strokeLinecap="round" strokeLinejoin="round" />);
  }
  for (const t of o.tory) if (widac(t.p)) {
    el.push(<Polyline key={klucz()} points={pkt(t.p)} fill="none" stroke="#5b4f45" strokeWidth={3} />);
    el.push(<Polyline key={klucz()} points={pkt(t.p)} fill="none" stroke="#d7d0c4" strokeWidth={1} strokeDasharray="2,2" />);
  }
  for (const b of o.boiska) {
    const X = cx + b.x * s, Y = cy + b.z * s;
    if (X < -40 || X > W + 40 || Y < -40 || Y > H + 40) continue;
    const kol = b.k === 6 ? "#b5483c" : b.k === 1 ? "#2b8a4b" : b.k <= 0 ? "#2f9a4c" : "#5f86a8";
    el.push(<Rect key={klucz()} x={X - (b.dl * s) / 2} y={Y - (b.sz * s) / 2} width={b.dl * s} height={b.sz * s} fill={kol} stroke="#e9f5ea" strokeWidth={0.5}
      transform={`rotate(${((b.kat * 180) / Math.PI).toFixed(1)} ${X.toFixed(1)} ${Y.toFixed(1)})`} />);
  }
  for (const o2 of o.ogrodzenia) if (widac(o2.p)) el.push(<Polyline key={klucz()} points={pkt(o2.p)} fill="none" stroke={o2.k === 2 ? "#2f5d2f" : "#d0d0c8"} strokeWidth={o2.k === 2 ? 1.6 : 0.5} opacity={0.8} />);
  for (const b of o.budynki) if (b.typ !== 9 && widac(b.p)) el.push(<Polygon key={klucz()} points={pkt(b.p)} fill={KOLOR_BUD[b.typ] ?? "#b9bdc6"} stroke="#3b3b3b" strokeWidth={0.4} />);
  for (const d of o.drzewa) {
    const X = cx + d.x * s, Y = cy + d.z * s;
    if (X < -5 || X > W + 5 || Y < -5 || Y > H + 5) continue;
    el.push(<Circle key={klucz()} cx={X} cy={Y} r={Math.max(1.6, 3.2 * s)} fill={d.rodzaj === 1 ? "#1d4423" : "#2c5f2e"} opacity={0.92} />);
  }
  return <G key={klucz()}>{el}</G>;
}

/** Bieżnia lekkoatletyczna (czerwony tartan) albo żużlowa wokół boiska — gdy obiekt ją ma. */
export function biezniaSvg(rodzaj: KsztaltStadionu["bieznia"], x0: number, y0: number, x1: number, y1: number, klucz: () => string): ReactElement[] {
  if (!rodzaj) return [];
  const m = 9, kol = rodzaj === "zuzlowa" ? "#7a5a3c" : "#b5483c", rr = (y1 - y0) / 2 + m;
  return [
    <Rect key={klucz()} x={x0 - m} y={y0 - m} width={x1 - x0 + 2 * m} height={y1 - y0 + 2 * m} rx={rr} fill={kol} />,
    <Rect key={klucz()} x={x0 - m + 2.5} y={y0 - m + 2.5} width={x1 - x0 + 2 * m - 5} height={y1 - y0 + 2 * m - 5} rx={rr - 2.5} fill="none" stroke="#f2e7e4" strokeWidth={0.3} />,
    <Line key={klucz()} x1={x0} y1={y1 + m - 4} x2={x1} y2={y1 + m - 4} stroke="#f2e7e4" strokeWidth={0.3} />,
  ];
}
