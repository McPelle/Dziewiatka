// Flaga kibiców w 2D (react-native-svg) — ten sam generator pól co 3D (flagaRysunek.ts): układ, kolory, napis, symbol.
// PlotFlag2D: płoty z flagami gospodarzy (nad boiskiem) i gości (pod boiskiem) w podglądzie meczu 2D.
import React from "react";
import { View } from "react-native";
import Svg, { G, Image as SvgImage, Path, Polygon, Rect, Text as SvgText } from "react-native-svg";
import type { ImageSourcePropType } from "react-native";
import type { Flaga, KulturaTrybun } from "../engine/flagi";
import { kolorNapisu, polaFlagi, proporcjaFlagi, rodzinaFontu, wczytajFontyFlag, wygladFlagi } from "./flagaRysunek";

/** herb: plik herbu klubu z assets — rysowany zamiast uproszczonej tarczy, gdy flaga ma odczytany symbol „herb”. */
export function FlagaRys({ f, x, y, w, h, herb }: { f: Flaga; x: number; y: number; w: number; h: number; herb?: ImageSourcePropType }) {
  const wy = wygladFlagi(f), kn = kolorNapisu(wy), t = f.tekst.slice(0, 64), rodz = rodzinaFontu(wy.font);
  if (rodz) void wczytajFontyFlag(); // przeglądarka odświeży napis SVG po wczytaniu fontu
  const rs = Math.min(h * 0.36, w * 0.07), sym = wy.sym ? w * 0.02 + rs * 2.3 : 0;
  const r1 = Math.min(h * (wy.ks === "transparent" ? 0.62 : 0.5), ((w - sym) * 0.94) / Math.max(4, t.length * 0.62));
  // długi napis w dwóch wierszach (jak w flagaRysunek.rysujFlage)
  const sl = t.split(" "); let linie = [t];
  if (sl.length > 2 && (wy.ks === "transparent" || wy.ks === "sektorowka" ? r1 < h * 0.3 : r1 < h * 0.2)) { let b = 1, d = Infinity; for (let i = 1; i < sl.length; i++) { const x2 = Math.abs(sl.slice(0, i).join(" ").length - sl.slice(i).join(" ").length); if (x2 < d) { d = x2; b = i; } } linie = [sl.slice(0, b).join(" "), sl.slice(b).join(" ")]; }
  const rozm = linie.length === 1 ? r1 : Math.min(h * 0.36, ((w - sym) * 0.94) / Math.max(4, Math.max(...linie.map((l) => l.length)) * 0.62));
  return (
    <G>
      {polaFlagi(wy).map((p, i) => p.ksztalt === "ukos"
        ? <Polygon key={i} points={`${x + w * 0.15},${y} ${x + w * 0.35},${y} ${x + w * 0.85},${y + h} ${x + w * 0.65},${y + h}`} fill={p.kolor} />
        : p.ksztalt === "pol_ukos" ? <Polygon key={i} points={`${x + w},${y} ${x + w},${y + h} ${x},${y + h}`} fill={p.kolor} />
        : p.ksztalt === "krzyz_ukos" ? <Path key={i} d={`M${x} ${y}L${x + w} ${y + h}M${x + w} ${y}L${x} ${y + h}`} stroke={p.kolor} strokeWidth={h * 0.18} />
        : p.ksztalt === "krzyz"
          ? <G key={i}><Rect x={x} y={y + h * 0.4} width={w} height={h * 0.2} fill={p.kolor} /><Rect x={x + w * 0.3} y={y} width={w * 0.08} height={h} fill={p.kolor} /></G>
          : <Rect key={i} x={x + p.x * w} y={y + p.y * h} width={p.w * w + 0.05} height={p.h * h + 0.05} fill={p.kolor} />)}
      {f.kolory2 && !f.wyglad ? <Rect x={x + w / 2} y={y} width={w / 2} height={h} fill={f.kolory2[0]} /> : null}
      {wy.sym === "herb" && herb ? <SvgImage href={herb} x={x + w * 0.02 + rs * 0.1} y={y + h / 2 - rs} width={rs * 2} height={rs * 2} preserveAspectRatio="xMidYMid meet" />
        : wy.sym ? <Path d={`M${x + w * 0.02 + rs * 0.35} ${y + h / 2 - rs * 0.85}h${rs * 1.5}v${rs * 0.95}q0 ${rs * 0.65} -${rs * 0.75} ${rs * 0.9}q-${rs * 0.75} -${rs * 0.25} -${rs * 0.75} -${rs * 0.9}z`} fill={wy.k[1] ?? kn} stroke="#111" strokeWidth={rs * 0.1} /> : null}
      {linie.map((l, i) => <SvgText key={i} x={x + sym + (w - sym) / 2} y={y + h * (linie.length === 1 ? 0.5 : i ? 0.7 : 0.36) + rozm * 0.36} fontSize={rozm} fontWeight={rodz ? "normal" : "bold"} fontFamily={rodz ? `${rodz}, Arial` : undefined} fill={kn} stroke={wy.u.startsWith("pasy") ? "#111" : undefined} strokeWidth={wy.u.startsWith("pasy") ? rozm * 0.08 : 0} textAnchor="middle">{l}</SvgText>)}
    </G>
  );
}

/** Pojedyncza flaga jako samodzielny obrazek (np. lista flag w widoku klubu). */
export function FlagaSvg({ f, wys = 22, herb }: { f: Flaga; wys?: number; herb?: ImageSourcePropType }) {
  const prop = Math.max(proporcjaFlagi(f), Math.min(8, 1.2 + f.tekst.length * 0.32)), w = wys * prop;
  return <Svg width={w} height={wys} viewBox={`0 0 ${w} ${wys}`}><FlagaRys f={f} x={0} y={0} w={w} h={wys} herb={herb} /></Svg>;
}

/** Płot z flagami w 2D: pas flag (w skali boiska 105 m). */
export function PlotFlag2D({ kultura, herb }: { kultura?: { dom: KulturaTrybun; gosc: KulturaTrybun }; herb?: ImageSourcePropType }) {
  if (!kultura) return null;
  const rzad = (fl: Flaga[]) => {
    const n = Math.min(fl.length, 7), w = 105 / Math.max(1, n);
    return <Svg width="100%" viewBox="0 0 105 5" style={{ aspectRatio: 105 / 5 }}>
      <Rect x={0} y={0} width={105} height={5} fill="#3b3f46" />
      {fl.slice(0, n).map((f, i) => <FlagaRys key={i} f={f} x={i * w + 0.3} y={0.4} w={w - 0.6} h={4.2} herb={herb} />)}
    </Svg>;
  };
  return <View>{rzad(kultura.dom.flagi)}</View>;
}
export function PlotFlag2DGosci({ kultura, herb }: { kultura?: { dom: KulturaTrybun; gosc: KulturaTrybun }; herb?: ImageSourcePropType }) {
  if (!kultura?.gosc.flagi.length) return null;
  const fl = [...kultura.gosc.flagi.filter((f) => f.typ === "ekipa"), ...kultura.gosc.flagi.filter((f) => f.typ !== "ekipa")].slice(0, 4), w = 105 / 4;
  return <Svg width="100%" viewBox="0 0 105 5" style={{ aspectRatio: 105 / 5 }}>
    <Rect x={0} y={0} width={105} height={5} fill="#2a2d33" />
    {fl.map((f, i) => <FlagaRys key={i} f={f} x={i * w + 0.3} y={0.4} w={w - 0.6} h={4.2} herb={herb} />)}
  </Svg>;
}
