// Mapa województwa i mapa Polski — prawdziwe granice (PRG/GUGiK), podokręgi ZPN (z powiatów), relief (SRTM/EU-DEM),
// rzeki i jeziora (Natural Earth), autostrady (OSM), miasta, szczyty i krainy. Kluby jako herby na boiskach z OSM:
// skalowanie przy oddalaniu, klastry z liczbą, Twój klub pulsuje w barwach klubu, rywale z Twojej ligi podświetleni,
// derby i rezerwy połączone liniami, filtr lig, karta klubu z odległością i podglądem. Szczypanie / przesuwanie palcem.
import { podzielPewne } from "../engine/kibiceRelacje/pewnosc";
import { ligaDruzynyGracza } from "../engine/ligaJuniorow";
import { PrzyciskZamknij } from "./ds/zamknij";
import { memo, useEffect, useLayoutEffect, useMemo, useRef, useState, type ReactElement } from "react";
import { Animated, Easing, PanResponder, Platform, Pressable, ScrollView, Text, View } from "react-native";
import Svg, { Defs, G, Image as SvgImage, LinearGradient, Path, Rect, Stop, Text as SvgText, Circle, Line } from "react-native-svg";
import { relacjeNazw } from "../engine/kibiceRelacje/wsparcie";
import { jestDerby } from "../engine/derby";
import type { Klub, StanGry } from "../engine/types";
import { Herb } from "./Herb";
import { Ikona, ikonaDla, rozdzielEmoji } from "./Ikona";
import { CZCIONKA, K, st, web } from "./styl";
import { nazwaLigi } from "../data/nazwyLigOficjalne";
import { barwyKlubu } from "../data/barwy";
import { motywKlubu, paletaKlubu } from "./motyw";
import { nazwaPierwszejDruzyny } from "./Herb";
import { WidokKlubu } from "./WidokKlubu";
import { grafika3D } from "./leniwe/grafika";
import { Mapa3D } from "./leniwe/trojwymiar";
import { AUTOSTRADY, GRANICE_PANSTW_D, JEZIORA, KRAINY, KRAJE, LAD_D, MIASTA_MAPY, PODOKREGI, PODOKREGI_GRANICE, POLSKA_D, RAMA, RZEKI, SZCZYTY, WODY_D, WOJ_GEO } from "./zasoby/mapaPolski";
import { RELIEF } from "./zasoby/mapaRelief";
import { KATEGORIE, KOLOR_KAT, NAZWA_KAT, RANGA_KAT, WSP_DROGI, klastruj, km, klubyMapy, nazwaPunktu, polozenie, rzut, wojMapy, wojZDanymi, type Kat, type Klaster, type PunktKlubu } from "./mapaKlubow";
import { uklad } from "./ds/responsywnosc";
import { KartaMiejscowosci, ListaMiejscowosci, KrazekMiejsca, LegendaKlubow, WyszukiwarkaMiejsc, useMapaKibicow } from "./kibice/MapaKibicow";

type Widok = { vx: number; vy: number; z: number }; // lewy górny róg (km) i skala (px na km)
const WEB = Platform.OS === "web";
const NS = { vectorEffect: "non-scaling-stroke" } as object; // grubość linii w px niezależnie od skali
const WIELKA = (w: string) => w.charAt(0).toUpperCase() + w.slice(1);
const POLSKA_B: [number, number, number, number] = Object.values(WOJ_GEO).reduce((a, w) => [Math.min(a[0], w.b[0]), Math.min(a[1], w.b[1]), Math.max(a[2], w.b[2]), Math.max(a[3], w.b[3])], [1e9, 1e9, -1e9, -1e9] as [number, number, number, number]);
const ODCIENIE_PODOKREGOW = ["#ffce47", "#5aa9ff", "#3fd47f", "#ff8a65", "#c56cf0", "#2fd6c8", "#f06292", "#a3e26b", "#90a4ae", "#ffb74d", "#7986cb", "#4db6ac"];
const SKROT_WOJ: Record<string, string> = { "kujawsko-pomorskie": "KUJ.-POM.", "warmińsko-mazurskie": "WARM.-MAZ.", "zachodniopomorskie": "ZACH.-POM.", "świętokrzyskie": "ŚWIĘTOKRZ." };

// ——— Warstwa stała: ląd, relief, wody, granice, autostrady (bez zależności od skali — linie „non-scaling”) ———
const Podklad = memo(function Podklad({ woj, akcent, reliefO }: { woj: string; akcent: string; reliefO: number }) {
  const g = WOJ_GEO[woj];
  const pod = PODOKREGI[woj] ?? [];
  const [x0, y0, x1, y1] = RAMA;
  const duzy = `M${x0 - 3000} ${y0 - 3000}H${x1 + 3000}V${y1 + 3000}H${x0 - 3000}Z`;
  return (
    <G>
      <Defs>
        <LinearGradient id="mpMorze" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#061427" /><Stop offset="0.55" stopColor="#0a1d36" /><Stop offset="1" stopColor="#0c2140" />
        </LinearGradient>
      </Defs>
      <Rect x={x0 - 3000} y={y0 - 3000} width={x1 - x0 + 6000} height={y1 - y0 + 6000} fill="url(#mpMorze)" />
      <Path d={LAD_D} fill="#18263b" />
      <Path d={POLSKA_D} fill="#20375a" />
      <SvgImage href={RELIEF.uri} x={RELIEF.x} y={RELIEF.y} width={RELIEF.w} height={RELIEF.h} preserveAspectRatio="none" opacity={reliefO} {...({ style: { mixBlendMode: "hard-light" } } as object)} />
      {pod.map((p, i) => <Path key={p.n} d={p.d} fill={ODCIENIE_PODOKREGOW[i % ODCIENIE_PODOKREGOW.length]} fillOpacity={0.075} />)}
      <Path d={GRANICE_PANSTW_D} fill="none" stroke="#6b7d96" strokeWidth={0.9} strokeDasharray="5 3" opacity={0.6} {...NS} />
      <Path d={WODY_D} fill="#1f5a92" stroke="#4b8fd0" strokeWidth={0.6} {...NS} />
      {RZEKI.map((r) => <Path key={r.n} d={r.d} fill="none" stroke="#3f86cf" strokeWidth={r.r === 1 ? 2.3 : r.r === 2 ? 1.6 : r.r === 3 ? 1.05 : 0.8} strokeLinecap="round" strokeLinejoin="round" opacity={r.r >= 4 ? 0.7 : 0.95} {...NS} />)}
      {Object.entries(WOJ_GEO).map(([n, w]) => <Path key={n} d={w.d} fill="none" stroke="rgba(214,228,248,0.32)" strokeWidth={0.9} strokeLinejoin="round" {...NS} />)}
      {PODOKREGI_GRANICE[woj] ? <Path d={PODOKREGI_GRANICE[woj]} fill="none" stroke="rgba(255,255,255,0.5)" strokeWidth={1} strokeDasharray="4 3" {...NS} /> : null}
      {AUTOSTRADY.map((a) => <Path key={`c${a.n}`} d={a.d} fill="none" stroke="#0b0f17" strokeWidth={3.6} strokeLinecap="round" strokeLinejoin="round" opacity={0.85} {...NS} />)}
      {AUTOSTRADY.map((a) => <Path key={a.n} d={a.d} fill="none" stroke="#f2a33a" strokeWidth={1.7} strokeLinecap="round" strokeLinejoin="round" {...NS} />)}
      <Path d={POLSKA_D} fill="none" stroke="#08101c" strokeWidth={4} strokeLinejoin="round" opacity={0.8} {...NS} />
      <Path d={POLSKA_D} fill="none" stroke="#e7d6a3" strokeWidth={1.5} strokeLinejoin="round" {...NS} />
      {g ? <>
        <Path d={`${duzy}${g.d}`} fillRule="evenodd" fill="#040912" fillOpacity={0.55} />
        <Path d={g.d} fill="none" stroke={akcent} strokeWidth={8} strokeLinejoin="round" opacity={0.22} {...NS} />
        <Path d={g.d} fill="none" stroke={akcent} strokeWidth={2.2} strokeLinejoin="round" {...NS} />
      </> : null}
    </G>
  );
});

// ——— Podpisy (zależne od skali: rozmiar czcionki w px), bez nakładania się — ważniejsze wypierają mniej ważne ———
type Wariant = { b: [number, number, number, number]; el: ReactElement[] };
type Podp = { key: string; prio: number; warianty: Wariant[]; zawsze?: ReactElement[] };
const Podpisy = memo(function Podpisy({ woj, z, zFit, przeszkody }: { woj: string; z: number; zFit: number; przeszkody: [number, number, number, number][] }) {
  const px = (v: number) => v / z;
  const polska = woj === "polska";
  const halo = { stroke: "#081221", strokeWidth: px(3), strokeLinejoin: "round" as const, paintOrder: "stroke" } as object;
  const lista: Podp[] = [];
  /** Tekst wyśrodkowany w (x, y) — linia bazowa; ramka kolizji liczona z długości tekstu. */
  const zrob = (key: string, x: number, y: number, tekst: string, rozm: number, kolor: string, o: Record<string, unknown> = {}, kat = 0, kotwica: "middle" | "start" | "end" = "middle"): Wariant => {
    const ls = typeof o.letterSpacing === "number" ? (o.letterSpacing as number) : 0;
    const w = tekst.length * px(rozm) * (o.fontWeight === "800" || o.fontWeight === "700" ? 0.62 : 0.56) + Math.max(0, tekst.length - 1) * ls, h = px(rozm) * 1.05;
    const c = Math.abs(Math.cos((kat * Math.PI) / 180)), sn = Math.abs(Math.sin((kat * Math.PI) / 180));
    const bw = w * c + h * sn, bh = w * sn + h * c, cy = y - h * 0.35;
    const cx = kotwica === "start" ? x + bw / 2 : kotwica === "end" ? x - bw / 2 : x;
    return { b: [cx - bw / 2, cy - bh / 2, cx + bw / 2, cy + bh / 2], el: [
      <SvgText key={key} x={x} y={y} fontSize={px(rozm)} fill={kolor} textAnchor={kotwica} fontFamily={CZCIONKA} {...halo} {...(o as object)}>{tekst}</SvgText>] };
  };
  const dodaj = (key: string, prio: number, x: number, y: number, tekst: string, rozm: number, kolor: string, o: Record<string, unknown> = {}, extra: ReactElement[] = [], kat = 0) => {
    const v = zrob(key, x, y, tekst, rozm, kolor, o, kat); v.el.unshift(...extra); lista.push({ key, prio, warianty: [v] });
  };
  const w = WOJ_GEO[woj];
  const wWoj = (x: number, y: number, m = 30) => polska || !w || (x > w.b[0] - m && x < w.b[2] + m && y > w.b[1] - m && y < w.b[3] + m);
  for (const m of MIASTA_MAPY) {
    if ((m.t === 2 && z < 1.1) || (m.t === 3 && z < Math.max(2.3, zFit * 1.25)) || !wWoj(m.x, m.y, 15)) continue;
    const r = m.t === 0 ? 4.2 : m.t === 1 ? 3.3 : m.t === 2 ? 2.5 : 2;
    const kropka = [<Circle key={`mc${m.n}`} cx={m.x} cy={m.y} r={px(r)} fill={m.t <= 1 ? "#fff6dc" : "#dfe8f4"} stroke="#081221" strokeWidth={px(1.2)} />];
    if (m.t === 0) kropka.push(<Circle key={`mc2${m.n}`} cx={m.x} cy={m.y} r={px(r + 2.6)} fill="none" stroke="#fff6dc" strokeWidth={px(1)} />);
    // podpis nad kropką, a gdy zajęte — pod, z prawej, z lewej
    const rz = m.t <= 1 ? 11.5 : m.t === 2 ? 10.5 : 9.5, kol = m.t <= 1 ? "#fff6dc" : "#dbe6f3", o = { fontWeight: m.t <= 1 ? "800" : "600" };
    const warianty = [zrob(`m${m.n}`, m.x, m.y - px(r + 4), m.n, rz, kol, o), zrob(`m${m.n}`, m.x, m.y + px(r + rz), m.n, rz, kol, o),
      zrob(`m${m.n}`, m.x + px(r + 4), m.y + px(rz * 0.35), m.n, rz, kol, o, 0, "start"), zrob(`m${m.n}`, m.x - px(r + 4), m.y + px(rz * 0.35), m.n, rz, kol, o, 0, "end")];
    if (m.t <= 1) lista.push({ key: `m${m.n}`, prio: m.t, warianty, zawsze: kropka });
    else { for (const v of warianty) v.el.unshift(...kropka); lista.push({ key: `m${m.n}`, prio: m.t === 2 ? 5 : 8, warianty }); }
  }
  for (const k of KRAJE) dodaj(`k${k.n}`, 3, k.x, k.y, k.n, 11, "#7e93b0", { letterSpacing: px(3), fontWeight: "700", opacity: 0.8 });
  for (const k of KRAINY) {
    if (k.t === "m") { const duze = k.n.startsWith("MORZE"); dodaj(`m${k.n}`, duze ? 2 : 6, k.x, k.y, k.n, duze ? 12 : 9.5, "#6f9fd6", { letterSpacing: px(duze ? 4 : 2), fontStyle: "italic", opacity: 0.85 }); continue; }
    if ((k.t === "g" && z < 0.62) || (k.t === "k" && z < 1.25) || !wWoj(k.x, k.y, 60)) continue;
    dodaj(`r${k.n}`, k.t === "g" ? 6 : 9, k.x, k.y, k.n, k.t === "g" ? 9.5 : 8.5, k.t === "g" ? "#e2c99a" : "#a9bdd8", { letterSpacing: px(2), fontStyle: "italic", fontWeight: k.t === "g" ? "700" : "400", opacity: k.t === "g" ? 0.85 : 0.6 });
  }
  // województwa: na mapie Polski wszystkie, na mapie województwa — sąsiednie (kursywą)
  for (const [n, g] of Object.entries(WOJ_GEO)) {
    if (!polska && n === woj) continue;
    const s = polska && z >= 0.75 ? n.toUpperCase() : SKROT_WOJ[n] ?? n.toUpperCase();
    dodaj(`w${n}`, polska ? 2 : 7, g.l[0], g.l[1], s, polska ? 9.5 : 9, polska ? "rgba(232,240,252,0.66)" : "rgba(170,188,212,0.6)", { letterSpacing: px(1.6), fontWeight: "800", fontStyle: polska ? "normal" : "italic" });
  }
  if (!polska) for (const p of PODOKREGI[woj] ?? []) dodaj(`p${p.n}`, 3, p.l[0], p.l[1], p.t === "strefa" ? p.n.toUpperCase() : `PODOKRĘG ${p.n.toUpperCase()}`, 8.5, "rgba(255,240,200,0.78)", { letterSpacing: px(1.4), fontWeight: "800" });
  for (const r of RZEKI) {
    if (!r.l) continue;
    if ((r.r <= 2 && z < 0.5) || (r.r === 3 && z < 1.5) || (r.r >= 4 && z < 2) || !wWoj(r.l[0], r.l[1])) continue;
    dodaj(`rz${r.n}`, r.r === 1 ? 4 : 6 + r.r, r.l[0], r.l[1] - px(3), r.n, r.r === 1 ? 10.5 : 9.5, "#8cc4f5", { fontStyle: "italic", fontWeight: "600", letterSpacing: px(1), transform: `rotate(${r.l[2]} ${r.l[0]} ${r.l[1]})` }, [], r.l[2]);
  }
  for (const j of JEZIORA) if (z >= (j.a > 80 ? 1.1 : 2) && wWoj(j.x, j.y)) dodaj(`j${j.n}`, 9, j.x, j.y + px(3), j.n, 9, "#a5d0f7", { fontStyle: "italic" });
  for (const sz of SZCZYTY) {
    if (z < (sz.h > 1200 ? 1.2 : 2.2) || !wWoj(sz.x, sz.y)) continue;
    dodaj(`szt${sz.n}`, sz.h > 1500 ? 5 : 9, sz.x, sz.y + px(12), `${sz.n} ${sz.h}`, 8.5, "#f3e6c4", { fontWeight: "600" },
      [<Path key={`sz${sz.n}`} d={`M${sz.x} ${sz.y - px(4.5)}l${px(4)} ${px(7)}h${-px(8)}z`} fill="#f3e6c4" stroke="#081221" strokeWidth={px(0.8)} />]);
  }
  // tarcze autostrad (czerwone, jak znaki A1/A2/A4); mniejsze odcinki dopiero po przybliżeniu
  for (const a of AUTOSTRADY) {
    if (z < (["A1", "A2", "A4"].includes(a.n) ? 0.42 : 1.6) || !wWoj(a.l[0], a.l[1], 10)) continue;
    const bw = px(a.n.length > 2 ? 24 : 19);
    lista.push({ key: `a${a.n}`, prio: 2, warianty: [{ b: [a.l[0] - bw / 2, a.l[1] - px(7), a.l[0] + bw / 2, a.l[1] + px(7)], el: [
      <G key={`a${a.n}`}>
        <Rect x={a.l[0] - bw / 2} y={a.l[1] - px(6.5)} width={bw} height={px(13)} rx={px(2.5)} fill="#d7262e" stroke="#ffffff" strokeWidth={px(1)} />
        <SvgText x={a.l[0]} y={a.l[1] + px(3.4)} fontSize={px(9)} fill="#ffffff" fontWeight="800" textAnchor="middle" fontFamily={CZCIONKA}>{a.n}</SvgText>
      </G>] }] });
  }
  const przyjete: [number, number, number, number][] = [];
  const out: ReactElement[] = [];
  const kol = (b: [number, number, number, number]) => (q: [number, number, number, number]) => !(b[2] < q[0] || b[0] > q[2] || b[3] < q[1] || b[1] > q[3]);
  const kropki: ReactElement[] = [];
  for (const p of lista.sort((a, b) => a.prio - b.prio)) {
    if (p.zawsze) kropki.push(...p.zawsze);
    // znaczniki klubów zasłaniają podpisy; miasta wojewódzkie szukają wolnego miejsca, a w ostateczności stoją na znaczniku
    let v = p.warianty.find((w) => !przyjete.some(kol(w.b)) && !przeszkody.some(kol(w.b)));
    if (!v && p.prio <= 1) v = p.warianty.find((w) => !przyjete.some(kol(w.b)));
    if (!v) continue;
    przyjete.push(v.b); out.push(...v.el);
  }
  return <G>{kropki}{out}</G>;
});

export function MapaWojewodztwa({ s, odswiez }: { s: StanGry; odswiez?: () => void }) {
  const moj = s.kluby[s.mojKlub];
  const listaWoj = useMemo(() => wojZDanymi(), []);
  const [woj, setWoj] = useState<string>(() => (moj.poziom <= 4 ? "polska" : wojMapy(s, moj) ?? listaWoj[0] ?? "polska"));
  const [szer, setSzer] = useState(358);
  const wys = Math.round(Math.min(560, Math.max(400, szer * 1.22)));
  const paleta = useMemo(() => paletaKlubu(moj.nazwa, moj.barwyWlasne), [moj.nazwa, moj.barwyWlasne]);
  const akcent = motywKlubu() ? paleta.akcent : K.akcent;
  const [barwa1, barwa2] = moj.barwyWlasne ?? barwyKlubu(nazwaPierwszejDruzyny(moj.nazwa) ?? moj.nazwa);

  // ——— kluby ———
  const { punkty, bezPolozenia } = useMemo(() => klubyMapy(s, woj), [s, woj, moj.poziom]);
  const ja = punkty.find((p) => p.id === s.mojKlub);
  const mojLl = useMemo(() => ja?.ll ?? polozenie(moj.nazwa, moj.miasto, wojMapy(s, moj))?.ll, [ja, moj.nazwa]);
  const ligaGracza = ligaDruzynyGracza(s); // 2.1.12: junior kariery — jego liga juniorów (nie liga seniorów klubu)
  const rywale = useMemo(() => new Set((ligaGracza?.kluby ?? []).filter((id) => id !== s.mojKlub)), [ligaGracza]);
  const derby = useMemo(() => new Set(punkty.filter((p) => p.id !== s.mojKlub && p.rodzic !== moj.nazwa && nazwaPierwszejDruzyny(moj.nazwa) !== p.k.nazwa
    && (p.k.miasto === moj.miasto || (p.wSwiecie && !!mojLl && km(mojLl, p.ll) <= 25 && !!jestDerby(s, s.mojKlub, p.id)))).map((p) => p.id)), [punkty, mojLl]);
  const katObecne = useMemo(() => KATEGORIE.filter((x) => punkty.some((p) => p.kat === x.k)), [punkty]);
  const [kibice, setKibice] = useState(false); // KM1: mapa kibicowska zamiast klubów
  const [filtr, setFiltr] = useState<Set<Kat> | null>(null);
  const [tylkoLiga, setTylkoLiga] = useState(false);
  const [relacje, setRelacje] = useState(false);
  const aktywne = filtr ?? new Set<Kat>(woj === "polska" ? (["E", "1", "2", "3"] as Kat[]) : katObecne.map((x) => x.k));
  const [wyb, setWyb] = useState<string | null>(null);
  const mk = useMapaKibicow(s, woj, kibice); // KM1: ta sama mapa, tylko w kółkach miejscowości zamiast drużyn
  const [podglad, setPodglad] = useState<string | null>(null);
  const [tryb3d, setTryb3d] = useState(false); // makieta 3D (src/ui/menu/Mapa3D.tsx), ładowana leniwie
  const moze3d = WEB && grafika3D();
  const widoczne = useMemo(() => kibice ? mk.punkty : punkty.filter((p) => p.id === s.mojKlub || p.id === wyb || rywale.has(p.id) || (!tylkoLiga && aktywne.has(p.kat))), [punkty, wyb, rywale, tylkoLiga, [...aktywne].join(), kibice, mk.punkty]);
  const policz = useMemo(() => { const c: Record<string, number> = {}; for (const p of punkty) c[p.kat] = (c[p.kat] ?? 0) + 1; return c; }, [punkty]);

  // ——— widok (skala, przesunięcie) ———
  const ramka = woj === "polska" ? POLSKA_B : WOJ_GEO[woj]?.b ?? POLSKA_B;
  const zFit = Math.min(szer / (ramka[2] - ramka[0]), wys / (ramka[3] - ramka[1])) * 0.94;
  const zMin = zFit * 0.8, zMax = 90;
  // nie pokazujemy obszaru poza ramką danych (ląd, relief): kadr zawsze w jej obrębie
  const zRamy = Math.max(szer / (RAMA[2] - RAMA[0]), wys / (RAMA[3] - RAMA[1]));
  const ogranicz = (w: Widok): Widok => {
    const z = Math.max(zMin, zRamy, Math.min(zMax, w.z));
    let cx = Math.max(ramka[0] - 40, Math.min(ramka[2] + 40, w.vx + szer / 2 / w.z)), cy = Math.max(ramka[1] - 40, Math.min(ramka[3] + 40, w.vy + wys / 2 / w.z));
    const pw = szer / 2 / z, ph = wys / 2 / z;
    cx = Math.max(RAMA[0] + pw, Math.min(RAMA[2] - pw, cx)); cy = Math.max(RAMA[1] + ph, Math.min(RAMA[3] - ph, cy));
    return { z, vx: cx - pw, vy: cy - ph };
  };
  const dopasuj = (): Widok => ogranicz({ z: zFit, vx: (ramka[0] + ramka[2]) / 2 - szer / 2 / zFit, vy: (ramka[1] + ramka[3]) / 2 - wys / 2 / zFit });
  const [widok, setWidok] = useState<Widok>(dopasuj);
  useEffect(() => { setWidok(dopasuj()); setWyb(null); }, [woj, szer, wys]);

  const warstwa = useRef<any>(null), kont = useRef<any>(null); // eslint-disable-line @typescript-eslint/no-explicit-any -- węzeł DOM (web)
  const wyrenderowany = useRef(widok); wyrenderowany.current = widok;
  const zywy = useRef(widok);
  const ruch = useRef(false);
  const fn = useRef({ ogranicz, setWidok, zMin, zMax });
  fn.current = { ogranicz, setWidok, zMin, zMax };
  // telefon: mapa w całości przepuszcza pionowy ruch palca do przewijania strony (pan-y; w bok i dwoma palcami — mapa),
  // przybliżona — cały gest należy do mapy (none); inaczej mapa ~450 px zasłaniała ekran i „blokowała” przewijanie na iPhonie
  useEffect(() => {
    const el = kont.current as unknown as HTMLElement | null;
    if (WEB && el?.style) el.style.touchAction = widok.z > zFit * 1.05 ? "none" : "pan-y";
  }, [widok.z, zFit]);
  const przeksztalc = (w: Widok) => {
    zywy.current = w;
    const el = warstwa.current as unknown as HTMLElement | null; const r = wyrenderowany.current;
    if (!el?.style) return;
    el.style.transform = `translate(${(r.vx - w.vx) * w.z}px, ${(r.vy - w.vy) * w.z}px) scale(${w.z / r.z})`;
  };
  const przeksztalcRef = useRef(przeksztalc); przeksztalcRef.current = przeksztalc;
  useLayoutEffect(() => { zywy.current = widok; const el = warstwa.current as unknown as HTMLElement | null; if (el?.style) el.style.transform = ""; }, [widok]);
  const zatwierdz = () => fn.current.setWidok(fn.current.ogranicz(zywy.current));
  const anim = useRef<number | null>(null);
  const animujDo = (cel: Widok) => {
    if (anim.current != null) cancelAnimationFrame(anim.current);
    const c = fn.current.ogranicz(cel);
    if (!WEB || typeof requestAnimationFrame === "undefined") { setWidok(c); return; }
    const a = { ...zywy.current }, t0 = Date.now(), T = 320;
    const sa = [a.vx + szer / 2 / a.z, a.vy + wys / 2 / a.z], sc = [c.vx + szer / 2 / c.z, c.vy + wys / 2 / c.z];
    const krok = () => {
      const t = Math.min(1, (Date.now() - t0) / T), e = 1 - (1 - t) ** 3;
      const z = Math.exp(Math.log(a.z) + (Math.log(c.z) - Math.log(a.z)) * e);
      const cx = sa[0] + (sc[0] - sa[0]) * e, cy = sa[1] + (sc[1] - sa[1]) * e;
      przeksztalcRef.current({ z, vx: cx - szer / 2 / z, vy: cy - wys / 2 / z });
      if (t < 1) anim.current = requestAnimationFrame(krok); else { anim.current = null; setWidok(c); }
    };
    anim.current = requestAnimationFrame(krok);
  };
  const przybliz = (k: number, px?: [number, number]) => {
    const w = zywy.current; const p = px ?? [szer / 2, wys / 2];
    const z = Math.max(zMin, Math.min(zMax, w.z * k)); const mx = w.vx + p[0] / w.z, my = w.vy + p[1] / w.z;
    animujDo({ z, vx: mx - (k === 1 ? szer / 2 : p[0]) / z, vy: my - (k === 1 ? wys / 2 : p[1]) / z });
  };
  const przybliz_ = useRef(przybliz); przybliz_.current = przybliz;
  const doPunktu = (x: number, y: number, z: number, nadKarta = false) => animujDo({ z, vx: x - szer / 2 / z, vy: y - (nadKarta ? wys * 0.27 : wys / 2) / z });

  const doPunktuRef = useRef(doPunktu); doPunktuRef.current = doPunktu;

  // gesty (web): wskaźniki — przesuwanie jednym palcem, szczypanie dwoma, kółko myszy, podwójne dotknięcie
  useEffect(() => {
    if (!WEB) return;
    const el = kont.current as unknown as HTMLElement | null;
    if (!el?.addEventListener) return;
    const pts = new Map<number, [number, number]>();
    let g: { w: Widok; c: [number, number]; d: number } | null = null;
    let ostatniTap = 0, tw: ReturnType<typeof setTimeout> | undefined;
    const lok = (e: { clientX: number; clientY: number }): [number, number] => { const r = el.getBoundingClientRect(), k = uklad().skala; return [(e.clientX - r.left) / k, (e.clientY - r.top) / k]; }; // piksele okna → efektywne (ds/responsywnosc)
    const sr = () => { const a = [...pts.values()]; const c: [number, number] = [a.reduce((s, p) => s + p[0], 0) / a.length, a.reduce((s, p) => s + p[1], 0) / a.length]; return { c, d: a.length > 1 ? Math.hypot(a[0][0] - a[1][0], a[0][1] - a[1][1]) : 0 }; };
    const start = () => { const { c, d } = sr(); g = { w: { ...zywy.current }, c, d }; };
    const move = (e: PointerEvent) => {
      if (!pts.has(e.pointerId) || !g) return;
      pts.set(e.pointerId, lok(e));
      const { c, d } = sr();
      if (!ruch.current && pts.size < 2 && Math.hypot(c[0] - g.c[0], c[1] - g.c[1]) < 7) return;
      ruch.current = true; if (e.cancelable) e.preventDefault();
      const k = g.d > 0 && d > 0 ? d / g.d : 1;
      const z = Math.max(fn.current.zMin * 0.9, Math.min(fn.current.zMax, g.w.z * k));
      const mx = g.w.vx + g.c[0] / g.w.z, my = g.w.vy + g.c[1] / g.w.z;
      przeksztalcRef.current({ z, vx: mx - c[0] / z, vy: my - c[1] / z });
    };
    const up = (e: PointerEvent) => {
      if (!pts.has(e.pointerId)) return;
      pts.delete(e.pointerId);
      if (pts.size) { start(); return; }
      window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); window.removeEventListener("pointercancel", up);
      g = null;
      if (ruch.current) { zatwierdz(); return; }
      const naZnaczniku = (e.target as HTMLElement | null)?.closest?.("[data-znacznik]");
      const t = Date.now();
      if (!naZnaczniku && t - ostatniTap < 320) { przybliz_.current(2, lok(e)); ostatniTap = 0; } else ostatniTap = t;
    };
    const down = (e: PointerEvent) => {
      if (e.pointerType === "mouse" && e.button !== 0) return;
      if ((e.target as HTMLElement | null)?.closest?.("[data-sterowanie]")) return;
      if (anim.current != null) { cancelAnimationFrame(anim.current); anim.current = null; }
      if (!pts.size) ruch.current = false;
      pts.set(e.pointerId, lok(e)); start();
      window.addEventListener("pointermove", move, { passive: false }); window.addEventListener("pointerup", up); window.addEventListener("pointercancel", up);
    };
    const wheel = (e: WheelEvent) => {
      // mapa w całości (bez przybliżenia): kółko w dół przewija stronę (Centrum klubu), przybliża dopiero kółko w górę albo Ctrl
      if (!e.ctrlKey && e.deltaY > 0 && zywy.current.z <= (fn.current.zMin / 0.8) * 1.05) return;
      e.preventDefault();
      const p = lok(e), w = zywy.current;
      const z = Math.max(fn.current.zMin, Math.min(fn.current.zMax, w.z * Math.exp(-e.deltaY * 0.0018)));
      const mx = w.vx + p[0] / w.z, my = w.vy + p[1] / w.z;
      przeksztalcRef.current({ z, vx: mx - p[0] / z, vy: my - p[1] / z });
      clearTimeout(tw); tw = setTimeout(zatwierdz, 180);
    };
    const gest = (e: Event) => e.preventDefault(); // Safari: bez powiększania całej strony
    el.addEventListener("pointerdown", down);
    el.addEventListener("wheel", wheel, { passive: false });
    el.addEventListener("gesturestart", gest);
    return () => { el.removeEventListener("pointerdown", down); el.removeEventListener("wheel", wheel); el.removeEventListener("gesturestart", gest); window.removeEventListener("pointermove", move); window.removeEventListener("pointerup", up); };
  }, []);
  // urządzenia natywne: przesuwanie jednym palcem
  const pan = useMemo(() => PanResponder.create({
    onMoveShouldSetPanResponder: (_, gs) => !WEB && Math.abs(gs.dx) + Math.abs(gs.dy) > 6,
    onPanResponderGrant: () => { ruch.current = true; },
    onPanResponderMove: (_, gs) => { const w = wyrenderowany.current; zywy.current = { ...w, vx: w.vx - gs.dx / w.z, vy: w.vy - gs.dy / w.z }; },
    onPanResponderRelease: () => zatwierdz(),
  }), []);

  // ——— znaczniki (liczone po każdym zatwierdzeniu widoku) ———
  const r = widok;
  const doEkranu = (x: number, y: number): [number, number] => [(x - r.vx) * r.z, (y - r.vy) * r.z];
  const MARG = Math.round(szer * 0.5);
  const f = Math.log2(r.z / zFit);
  const rozm = Math.max(20, Math.min(34, 22 + 4.5 * f));
  const znaczniki = useMemo(() => {
    const wEkranie = (p: PunktKlubu) => { const [sx, sy] = doEkranu(p.x, p.y); return sx > -MARG && sx < szer + MARG && sy > -MARG && sy < wys + MARG; };
    const przypiete = widoczne.filter((p) => (p.id === s.mojKlub || p.id === wyb || rywale.has(p.id)) && wEkranie(p));
    const reszta = widoczne.filter((p) => !(p.id === s.mojKlub || p.id === wyb || rywale.has(p.id)) && wEkranie(p));
    const kl: Klaster[] = r.z >= 45 ? reszta.map((p) => ({ x: p.x, y: p.y, n: 1, czlonkowie: [p], kat: p.kat })) : klastruj(reszta, doEkranu, 50 + Math.max(0, 1 - f) * 6);
    type Zn = { p?: PunktKlubu; kl?: Klaster; sx: number; sy: number; r: number };
    const out: Zn[] = [];
    for (const c of kl) { const [sx, sy] = doEkranu(c.x, c.y); out.push(c.n > 1 ? { kl: c, sx, sy, r: (22 + Math.min(12, Math.log2(c.n) * 3)) / 2 } : { p: c.czlonkowie[0], sx, sy, r: (rozm - RANGA_KAT[c.kat] * 0.6) / 2 }); }
    for (const p of przypiete) { const [sx, sy] = doEkranu(p.x, p.y); out.push({ p, sx, sy, r: p.id === s.mojKlub ? 20 : (rozm + 5) / 2 }); }
    // rozsuwanie nakładających się znaczników (np. pierwsza drużyna i rezerwy na jednym boisku, sąsiednie wsie) —
    // kilka przebiegów odpychania; Twój klub stoi w miejscu, każdy herb zostaje dotykalny
    for (let it = 0; it < 6; it++) {
      let ruszone = false;
      for (let i = 0; i < out.length; i++) for (let j = i + 1; j < out.length; j++) {
        const A = out[i], B = out[j];
        let dx = B.sx - A.sx, dy = B.sy - A.sy; let d = Math.hypot(dx, dy);
        const min = (A.r + B.r) * 0.92;
        if (d >= min) continue;
        if (d < 0.01) { const k = (j * 2.39996) % (Math.PI * 2); dx = Math.cos(k); dy = Math.sin(k); d = 1; }
        const wA = A.p?.id === s.mojKlub ? 0 : 1, wB = B.p?.id === s.mojKlub ? 0 : 1; if (!wA && !wB) continue;
        const push = (min - d) / (wA + wB);
        A.sx -= (dx / d) * push * wA; A.sy -= (dy / d) * push * wA; B.sx += (dx / d) * push * wB; B.sy += (dy / d) * push * wB; ruszone = true;
      }
      if (!ruszone) break;
    }
    // 2.1.12: herby ustępują podpisom miast wojewódzkich (Szczecin, Toruń, Białystok… nie są zasłonięte) — znacznik nachodzący na
    // kropkę z podpisem przesuwa się pod albo nad niego (Twój klub stoi w miejscu; to samo miejsce na mapie Polski i województwa)
    for (const m of MIASTA_MAPY) {
      if (m.t > 1) continue;
      const [cx, cy] = doEkranu(m.x, m.y); const w2 = (m.n.length * 6.6 + 8) / 2;
      const b = [cx - w2, cy - 20, cx + w2, cy + 6];
      for (const A of out) {
        if (A.p?.id === s.mojKlub) continue;
        const nx = Math.max(b[0], Math.min(A.sx, b[2])), ny = Math.max(b[1], Math.min(A.sy, b[3]));
        if (Math.hypot(A.sx - nx, A.sy - ny) >= A.r) continue;
        A.sy = A.sy >= cy - 7 ? b[3] + A.r + 1 : b[1] - A.r - 1;
      }
    }
    const waga = (z: Zn) => (z.p?.id === wyb ? 3 : z.p?.id === s.mojKlub ? 2 : z.p && rywale.has(z.p.id) ? 1 : 0);
    return out.sort((a, b) => waga(a) - waga(b));
  }, [widoczne, r.vx, r.vy, r.z, szer, wys, wyb]);
  const poz = new Map(znaczniki.flatMap((z) => (z.p ? [[nazwaPunktu(z.p), z] as const] : z.kl!.czlonkowie.map((c) => [nazwaPunktu(c), z] as const))));
  const ekranMoj = ja && !kibice ? poz.get(ja.k.nazwa) : undefined;
  const przeszkody = useMemo(() => znaczniki.map((z) => [r.vx + (z.sx - z.r) / r.z, r.vy + (z.sy - z.r) / r.z, r.vx + (z.sx + z.r) / r.z, r.vy + (z.sy + z.r) / r.z] as [number, number, number, number]), [znaczniki]);

  // podpisy znaczników bez nakładania się
  const podpisy = useMemo(() => {
    const zajete: [number, number, number, number][] = znaczniki.map((z) => [z.sx - z.r, z.sy - z.r, z.sx + z.r, z.sy + z.r]);
    const out: { x: number; y: number; t: string; mj: boolean; ryw: boolean }[] = [];
    const prio = (z: (typeof znaczniki)[number]) => (z.p?.id === s.mojKlub ? 0 : z.p?.id === wyb ? 1 : z.p && rywale.has(z.p.id) ? 2 : 3 + (z.p ? RANGA_KAT[z.p.kat] : 9));
    const pokaz = (z: (typeof znaczniki)[number]) => !!z.p && (z.p.id === s.mojKlub || z.p.id === wyb || (rywale.has(z.p.id) && (tylkoLiga || r.z > zFit * 1.25)) || r.z > zFit * 2.2 || (woj === "polska" && RANGA_KAT[z.p.kat] <= 0 && r.z > zFit * 1.4));
    for (const z of [...znaczniki].filter(pokaz).sort((a, b) => prio(a) - prio(b))) {
      const n = nazwaPunktu(z.p!), t = n.length > 24 ? n.slice(0, 23) + "…" : n;
      const w = t.length * 5.7 + 10, h = 16;
      for (const [x, y] of [[z.sx - w / 2, z.sy + z.r + 2], [z.sx + z.r + 3, z.sy - h / 2], [z.sx - z.r - 3 - w, z.sy - h / 2], [z.sx - w / 2, z.sy - z.r - h - 2]] as [number, number][]) {
        const b: [number, number, number, number] = [x, y, x + w, y + h];
        if (b[0] < 2 || b[2] > szer - 46 || b[1] < 2 || b[3] > wys - 2 || zajete.some((q) => !(b[2] < q[0] || b[0] > q[2] || b[3] < q[1] || b[1] > q[3]))) continue;
        zajete.push(b); out.push({ x, y, t, mj: z.p!.id === s.mojKlub, ryw: rywale.has(z.p!.id) }); break;
      }
    }
    return out;
  }, [znaczniki, tylkoLiga]);

  // linie: rezerwy ↔ pierwsza drużyna, derby, rywale (tryb „Twoja liga”), zgody/kosy wybranego
  const linie = useMemo(() => {
    const out: { a: [number, number]; b: [number, number]; kolor: string; w: number; dash?: string; o: number }[] = [];
    if (kibice) return out;
    const ek = (n: string) => { const z = poz.get(n); return z ? ([z.sx, z.sy] as [number, number]) : null; };
    for (const p of widoczne) {
      if (!p.rodzic) continue;
      const a = ek(p.k.nazwa), b = ek(p.rodzic);
      if (a && b && (a[0] !== b[0] || a[1] !== b[1])) out.push({ a: b, b: a, kolor: "#d8e6ff", w: 1.4, dash: "2 3", o: 0.85 });
    }
    if (ekranMoj && ja) {
      const m: [number, number] = [ekranMoj.sx, ekranMoj.sy];
      if (tylkoLiga) for (const p of widoczne) if (rywale.has(p.id)) { const b = ek(p.k.nazwa); if (b) out.push({ a: m, b, kolor: akcent, w: 1, o: 0.35 }); }
      for (const id of derby) { const p = widoczne.find((q) => q.id === id); const b = p && ek(p.k.nazwa); if (b) out.push({ a: m, b, kolor: "#ff4d4d", w: 1.8, dash: "6 4", o: 0.9 }); }
    }
    if (relacje) {
      const fok = (wyb && punkty.find((p) => p.id === wyb)) || ja;
      if (fok) for (const rel of ((r) => ([["zgoda", r.zgody], ["uklad", r.uklady], ["kosa", r.kosy]] as const).flatMap(([typ, l]) => l.map((b) => ({ a: fok.k.nazwa, b, typ }))))(relacjeNazw(s, fok.k))) {
        const a = ek(rel.a), b = ek(rel.b);
        if (a && b) out.push({ a, b, kolor: rel.typ === "kosa" ? "#ff5a5a" : rel.typ === "uklad" ? "#5aa9ff" : "#3fe08a", ...(podzielPewne(s, rel.a, [rel.b]).pewne.length ? { w: 2.4, dash: rel.typ === "uklad" ? "6 4" : undefined, o: 0.9 } : { w: 1.5, dash: "2 5", o: 0.6 }) /* OD58a: niepotwierdzona — cienka, kropkowana */ });
      }
    }
    return out;
  }, [znaczniki, relacje, tylkoLiga]);

  // pulsowanie Twojego klubu
  const puls = useRef(new Animated.Value(0)).current;
  useEffect(() => {
    const a = Animated.loop(Animated.timing(puls, { toValue: 1, duration: 1700, easing: Easing.out(Easing.quad), useNativeDriver: !WEB }));
    a.start(); return () => a.stop();
  }, []);

  const wybierz = (p: PunktKlubu) => {
    if (ruch.current) return;
    if (p.id === wyb) { setWyb(null); return; }
    setWyb(p.id);
    const [, sy] = doEkranu(p.x, p.y); if (sy > wys * 0.42) doPunktu(p.x, p.y, r.z, true); // nie pod kartą
  };
  const rozwin = (c: Klaster) => {
    if (ruch.current) return;
    const xs = c.czlonkowie.map((p) => p.x), ys = c.czlonkowie.map((p) => p.y);
    const bw = Math.max(...xs) - Math.min(...xs), bh = Math.max(...ys) - Math.min(...ys);
    const z = Math.min(zMax, Math.max(r.z * 2, Math.min((szer * 0.6) / Math.max(bw, 0.01), (wys * 0.6) / Math.max(bh, 0.01))));
    doPunktu((Math.min(...xs) + Math.max(...xs)) / 2, (Math.min(...ys) + Math.max(...ys)) / 2, Math.min(z, r.z * 6));
  };
  const pokazMoj = () => { if (ja) { setWyb(null); doPunktu(ja.x, ja.y, Math.max(r.z, zFit * 3)); } else if (mojLl) { const w = wojMapy(s, moj); if (w && w !== woj && WOJ_GEO[w]) setWoj(w); } };
  const wybraneM = kibice && wyb ? mk.znajdz(wyb) : null;
  const wybrany = wyb && !kibice ? punkty.find((p) => p.id === wyb) ?? null : null;
  const pokazMiejsce = (id: string) => { const w = mk.znajdz(id); if (!w) return; if (woj !== "polska" && w.woj && w.woj !== woj && WOJ_GEO[w.woj]) setWoj(w.woj); mk.setKlub(null); setTimeout(() => { setWyb(id); if (w.punkt) doPunktuRef.current(w.punkt.x, w.punkt.y, Math.max(3.2, zywy.current.z), true); }, woj !== "polska" && w.woj !== woj ? 120 : 0); };
  const zmienWoj = (w: string) => { setWoj(w); setFiltr(null); setWyb(null); setTylkoLiga(false); };
  const przelaczKat = (k: Kat) => { const n = new Set(aktywne); if (n.has(k)) n.delete(k); else n.add(k); setFiltr(n); setTylkoLiga(false); };

  // skala w km
  const pxKm = r.z; const kmSkali = [0.5, 1, 2, 5, 10, 20, 25, 50, 100, 200].find((x) => x * pxKm >= 56) ?? 200;
  const M_ = MARG;
  const vb = `${r.vx - M_ / r.z} ${r.vy - M_ / r.z} ${(szer + 2 * M_) / r.z} ${(wys + 2 * M_) / r.z}`;
  const zPodp = Math.round(r.z * 100) / 100;
  const tytulWoj = woj === "polska" ? "Polska" : `Województwo ${woj}`;
  const rywaleLista = useMemo(() => punkty.filter((p) => rywale.has(p.id)).map((p) => ({ p, d: mojLl ? Math.round(km(mojLl, p.ll) * WSP_DROGI) : 0 })).sort((a, b) => a.d - b.d), [punkty, rywale, mojLl]);

  const chip = (akt: boolean, t: string, on: () => void, kolor?: string, key?: string) => (
    <Pressable key={key ?? t} onPress={on} style={[st.chip, { marginBottom: 0, marginRight: 6, minHeight: 44, justifyContent: "center", paddingVertical: 6, paddingHorizontal: 12 }, akt && st.chipAktywny]}>
      {/* wiodące emoji (⭐ Twoja liga) → ikona wektorowa */}
      {rozdzielEmoji(t)[0] && ikonaDla(rozdzielEmoji(t)[0]) ? <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}><Ikona nazwa={ikonaDla(rozdzielEmoji(t)[0])!} rozmiar={14} kolor={akt ? K.naZlocie : K.akcent} /><Text style={{ color: akt ? K.naZlocie : K.tekst, fontSize: 12, fontWeight: akt ? "800" : "600", fontFamily: CZCIONKA }}>{rozdzielEmoji(t)[1]}</Text></View>
        : <Text style={{ color: akt ? K.naZlocie : K.tekst, fontSize: 12, fontWeight: akt ? "800" : "600", fontFamily: CZCIONKA }}>{kolor ? <Text style={{ color: kolor }}>● </Text> : null}{t}</Text>}
    </Pressable>);
  const przycisk = (t: string, on: () => void, opis: string) => (
    <Pressable key={opis} accessibilityLabel={opis} onPress={on} style={{ width: 44, height: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(8,15,28,0.88)", borderWidth: 1, borderColor: "rgba(255,255,255,0.16)", ...web({ boxShadow: "0 4px 12px rgba(0,0,0,0.45), inset 0 1px 0 rgba(255,255,255,0.12)" }) }}>
      <Text style={{ color: K.tekst, fontSize: t.length > 1 ? 15 : 20, fontWeight: "800", lineHeight: 22 }}>{t}</Text>
    </Pressable>);

  const przelacznik = <View style={{ flexDirection: "row", marginBottom: 8 }}>{chip(!kibice, "Kluby", () => { setKibice(false); setWyb(null); }, undefined, "tkl")}{chip(kibice, "Kibice", () => { setKibice(true); setTryb3d(false); setWyb(null); }, undefined, "tki")}</View>;
  return (
    <View style={[st.karta, { marginTop: 10, padding: 12 }]}>
      <Text style={st.naglowek}>🗺 {kibice ? "Mapa kibicowska" : `Mapa ${woj === "polska" ? "Polski" : "województwa"}`}</Text>
      {przelacznik}
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 6 }} contentContainerStyle={{ paddingRight: 8 }}>
        {chip(woj === "polska", "🇵🇱 Polska", () => zmienWoj("polska"), undefined, "pl")}
        {listaWoj.map((w) => chip(woj === w, WIELKA(w), () => zmienWoj(w), undefined, w))}
      </ScrollView>
      {kibice ? <WyszukiwarkaMiejsc mk={mk} wybierz={pokazMiejsce} /> : <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 8 }} contentContainerStyle={{ paddingRight: 8 }}>
        {rywale.size > 0 && chip(tylkoLiga, `⭐ Twoja liga (${rywale.size + 1})`, () => {
          const wl = !tylkoLiga; setTylkoLiga(wl); setWyb(null);
          const pk = punkty.filter((p) => p.id === s.mojKlub || rywale.has(p.id));
          if (wl && pk.length > 1) { // dopasuj widok do całej ligi
            const xs = pk.map((p) => p.x), ys = pk.map((p) => p.y);
            const [x0, x1, y0, y1] = [Math.min(...xs), Math.max(...xs), Math.min(...ys), Math.max(...ys)];
            const z = Math.max(zMin, Math.min(zMax, (szer - 90) / Math.max(1, x1 - x0), (wys - 90) / Math.max(1, y1 - y0)));
            doPunktu((x0 + x1) / 2, (y0 + y1) / 2, z);
          }
        }, undefined, "liga")}
        {moze3d && chip(tryb3d, tryb3d ? "Widok 3D ✓" : "Widok 3D", () => setTryb3d(!tryb3d), undefined, "3d")}
        {chip(!tylkoLiga && katObecne.every((x) => aktywne.has(x.k)), "Wszystkie", () => { setFiltr(new Set(katObecne.map((x) => x.k))); setTylkoLiga(false); }, undefined, "wsz")}
        {katObecne.map((x) => chip(!tylkoLiga && aktywne.has(x.k), `${x.n} ${policz[x.k] ?? 0}`, () => przelaczKat(x.k), x.kolor, x.k))}
      </ScrollView>}

      {tryb3d && moze3d && <View>
        <Mapa3D woj={woj} punkty={widoczne} mojId={s.mojKlub} rywale={rywale} wyb={wyb} onWybierz={(id) => setWyb(id)} wysokosc={wys} barwa={barwa1} akcent={akcent} onBlad={() => setTryb3d(false)} miasto={moj.miasto} derby={[...derby]} />
        {wybrany && <Pressable onPress={() => (wybrany.wSwiecie ? setPodglad(wybrany.id) : setWyb(null))} style={{ position: "absolute", left: 8, right: 8, bottom: 8, padding: 10, borderRadius: 14, backgroundColor: "rgba(10,18,32,0.94)", borderWidth: 1, borderColor: "rgba(255,255,255,0.14)", flexDirection: "row", alignItems: "center", gap: 10 }}>
          <Herb klub={wybrany.k} rozmiar={40} />
          <View style={{ flex: 1 }}>
            <Text numberOfLines={1} style={[st.tekst, { fontSize: 15, fontWeight: "900" }]}>{wybrany.k.nazwa}</Text>
            <Text numberOfLines={1} style={{ color: KOLOR_KAT[wybrany.kat], fontSize: 12, fontWeight: "800", fontFamily: CZCIONKA }}>● {nazwaLigi(wybrany.liga) || NAZWA_KAT[wybrany.kat]}{mojLl && wybrany.id !== s.mojKlub ? ` · ~${Math.max(1, Math.round(km(mojLl, wybrany.ll) * WSP_DROGI))} km` : ""}</Text>
            <Text numberOfLines={1} style={[st.maly, { fontSize: 12 }]}>{wybrany.k.miasto}{wybrany.wSwiecie ? " · dotknij, by otworzyć podgląd" : ""}</Text>
          </View>
        </Pressable>}
      </View>}
      <View
        ref={kont}
        onLayout={(e) => setSzer(Math.max(240, Math.round(e.nativeEvent.layout.width)))}
        {...(WEB ? {} : pan.panHandlers)}
        style={{ height: wys, borderRadius: 14, overflow: "hidden", backgroundColor: "#081426", display: tryb3d && moze3d ? "none" : "flex", borderWidth: 1, borderColor: "rgba(255,255,255,0.16)", ...web({ touchAction: "pan-y", userSelect: "none", cursor: "grab", boxShadow: "inset 0 0 0 1px rgba(0,0,0,0.5), 0 10px 28px rgba(0,0,0,0.45)" }) }}
      >
        <View ref={warstwa} style={{ position: "absolute", left: 0, top: 0, width: szer, height: wys, ...web({ transformOrigin: "0 0", willChange: "transform" }) }}>
          <Svg width={szer + 2 * M_} height={wys + 2 * M_} viewBox={vb} style={{ position: "absolute", left: -M_, top: -M_ }}>
            <Podklad woj={woj} akcent={akcent} reliefO={r.z > 2.5 ? Math.max(0.25, Math.round((0.95 - Math.log2(r.z / 2.5) * 0.36) * 20) / 20) : 0.95} />
            <Podpisy woj={woj} z={zPodp} zFit={zFit} przeszkody={przeszkody} />
          </Svg>
          <Svg width={szer} height={wys} style={{ position: "absolute", left: 0, top: 0 }} pointerEvents="none">
            {linie.map((l, i) => <Line key={i} x1={l.a[0]} y1={l.a[1]} x2={l.b[0]} y2={l.b[1]} stroke={l.kolor} strokeWidth={l.w} strokeDasharray={l.dash} strokeLinecap="round" opacity={l.o} />)}
          </Svg>
          {znaczniki.map((z) => {
            if (z.kl) {
              const c = z.kl, d = z.r * 2, top = kibice ? mk.przewaga(c.czlonkowie) : c.czlonkowie[0], obw = kibice ? mk.obwodka(top) : [KOLOR_KAT[c.kat], KOLOR_KAT[c.kat]];
              return (
                // cel dotyku ≥ 44 px (DOTYK): przezroczysty obszar wokół krążka, krążek bez zmian
                <Pressable key={`kl${top.id}`} onPress={() => rozwin(c)} accessibilityLabel={kibice ? `${c.n} miejscowości, najwięcej: ${top.k.nazwa}` : `${c.n} klubów`} {...({ dataSet: { znacznik: "1" } } as object)} style={{ position: "absolute", left: z.sx - Math.max(z.r, 22), top: z.sy - Math.max(z.r, 22), width: Math.max(d, 44), height: Math.max(d, 44), alignItems: "center", justifyContent: "center" }}>
                  <View style={{ width: d, height: d, borderRadius: z.r, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(9,17,31,0.9)", borderWidth: 2, borderColor: obw[0], ...(kibice ? { borderRightColor: obw[1], borderBottomColor: obw[1], borderWidth: 2.5 } : {}), ...web({ boxShadow: `0 3px 8px rgba(0,0,0,0.55), 0 0 0 3px rgba(9,17,31,0.35), inset 0 1px 0 rgba(255,255,255,0.18)` }) }}>
                  <Text style={{ color: "#fff", fontSize: d > 34 ? 13 : 11.5, fontWeight: "900", fontFamily: CZCIONKA }}>{c.n}</Text>
                  {top.miejsce && !top.miejsce.kluby.length ? null : <View style={{ position: "absolute", left: kibice ? -8 : -5, top: kibice ? -9 : -6 }}><Herb klub={top.k} rozmiar={kibice ? 20 : 15} /></View>}
                </View>
                </Pressable>);
            }
            if (z.p!.miejsce) { const p = z.p!; return <KrazekMiejsca key={p.id} p={p} x={z.sx} y={z.sy} r={z.r} wyb={p.id === wyb} na={() => wybierz(p)} />; }
            const p = z.p!, mj = p.id === s.mojKlub, ryw = rywale.has(p.id), sel = p.id === wyb, d = z.r * 2;
            return (
              <View key={p.id} style={{ position: "absolute", left: z.sx - z.r, top: z.sy - z.r, width: d, height: d }}>
                {mj && <Animated.View pointerEvents="none" style={{ position: "absolute", left: -d * 0.35, top: -d * 0.35, width: d * 1.7, height: d * 1.7, borderRadius: d, borderWidth: 3, borderColor: barwa1, opacity: puls.interpolate({ inputRange: [0, 1], outputRange: [0.85, 0] }), transform: [{ scale: puls.interpolate({ inputRange: [0, 1], outputRange: [0.6, 1.25] }) }] }} />}
                <Pressable onPress={() => wybierz(p)} accessibilityLabel={p.k.nazwa} {...({ dataSet: { znacznik: "1" } } as object)} style={{ position: "absolute", left: Math.min(0, (d - 44) / 2), top: Math.min(0, (d - 44) / 2), width: Math.max(d, 44), height: Math.max(d, 44), alignItems: "center", justifyContent: "center", // cel dotyku ≥ 44 px, herb bez zmian
                  // herb BEZ krążka/kafelka: kategoria, rywal, derby, zaznaczenie i mój klub — kolorowa poświata po kształcie herbu
                  ...web({ filter: (() => { const kol = mj ? barwa1 : sel ? "#ffffff" : ryw ? akcent : derby.has(p.id) ? "#ff4d4d" : KOLOR_KAT[p.kat]; const r0 = mj ? 2.4 : sel ? 2 : ryw ? 1.8 : 1.3;
                    return `drop-shadow(0 0 ${r0}px ${kol}) drop-shadow(0 0 ${r0}px ${kol})${mj ? ` drop-shadow(0 0 8px ${akcent})` : ""} drop-shadow(0 2px 3px rgba(0,0,0,0.6))`; })() }) }}>
                  <Herb klub={p.k} rozmiar={d * (mj ? 0.92 : 0.9)} />
                </Pressable>
                {p.dokl === "miejscowość" && r.z > zFit * 2.2 ? <View pointerEvents="none" style={{ position: "absolute", right: -2, bottom: -2, width: 7, height: 7, borderRadius: 4, backgroundColor: "#9db0c6", borderWidth: 1, borderColor: "#081221" }} /> : null}
              </View>);
          })}
          {podpisy.map((p, i) => (
            <View key={`pp${i}`} pointerEvents="none" style={{ position: "absolute", left: p.x, top: p.y, height: 16, paddingHorizontal: 5, borderRadius: 5, justifyContent: "center", backgroundColor: p.mj ? akcent : "rgba(7,13,24,0.82)", borderWidth: p.ryw ? 1 : 0, borderColor: akcent }}>
              <Text numberOfLines={1} style={{ color: p.mj ? paleta.naAkcencie : "#eef4fb", fontSize: 10, fontWeight: p.mj || p.ryw ? "800" : "600", fontFamily: CZCIONKA }}>{p.t}</Text>
            </View>))}
        </View>

        {/* winieta: przyciemnione brzegi kadru (głębia, czytelność przycisków) */}
        <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, ...web({ backgroundImage: "radial-gradient(130% 105% at 50% 48%, rgba(4,9,18,0) 58%, rgba(4,9,18,0.6) 100%)", boxShadow: "inset 0 0 24px rgba(0,0,0,0.55)" }) }} />
        {/* kompas i skala */}
        <View pointerEvents="none" style={{ position: "absolute", left: 10, top: 10, width: 30, height: 30, borderRadius: 15, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(8,15,28,0.8)", borderWidth: 1, borderColor: "rgba(255,255,255,0.18)" }}>
          <Text style={{ color: akcent, fontSize: 9 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, fontWeight: "900", marginBottom: -2 }}>▲</Text>
          <Text style={{ color: K.tekst, fontSize: 10, fontWeight: "900", fontFamily: CZCIONKA }}>N</Text>
        </View>
        {!wybrany && !wybraneM && <View pointerEvents="none" style={{ position: "absolute", left: 10, bottom: 10, paddingHorizontal: 7, paddingVertical: 4, borderRadius: 8, backgroundColor: "rgba(8,15,28,0.72)" }}>
          <View style={{ flexDirection: "row" }}>
            <View style={{ width: (kmSkali * pxKm) / 2, height: 5, backgroundColor: "#eef4fb" }} />
            <View style={{ width: (kmSkali * pxKm) / 2, height: 5, backgroundColor: "#1b2a40", borderWidth: 1, borderColor: "#eef4fb" }} />
          </View>
          <Text style={{ color: "#eef4fb", fontSize: 10, fontWeight: "700", marginTop: 2, fontFamily: CZCIONKA }}>{kmSkali} km</Text>
        </View>}
        <View {...({ dataSet: { sterowanie: "1" } } as object)} style={{ position: "absolute", right: 10, top: 10, gap: 8 }}>
          {przycisk("+", () => przybliz(1.8), "Przybliż")}
          {przycisk("−", () => przybliz(1 / 1.8), "Oddal")}
          {przycisk("◎", pokazMoj, "Pokaż mój klub")}
          {przycisk("⤢", () => { setWyb(null); animujDo(dopasuj()); }, "Cała mapa")}
        </View>

        {wybraneM && <KartaMiejscowosci s={s} w={wybraneM} wys={wys} akcent={akcent} zamknij={() => setWyb(null)} pokazKlub={setPodglad} odMnie={mojLl ? (ll) => Math.max(1, Math.round(km(mojLl, ll) * WSP_DROGI)) : undefined} />}
        {/* karta klubu */}
        {wybrany && (() => {
          const p = wybrany, mj = p.id === s.mojKlub;
          const prosta = mojLl && !mj ? km(mojLl, p.ll) : null;
          const tagi = [mj && "Twój klub", rywale.has(p.id) && "Rywal z Twojej ligi", derby.has(p.id) && "Derby", p.rodzic && `Rezerwy · ${p.rodzic}`, punkty.some((q) => q.rodzic === p.k.nazwa) && "Ma drużynę rezerw"].filter(Boolean) as string[];
          return (
            <View {...({ dataSet: { sterowanie: "1" } } as object)} style={{ position: "absolute", left: 8, right: 8, bottom: 8, padding: 12, borderRadius: 14, backgroundColor: "rgba(10,18,32,0.96)", borderWidth: 1, borderColor: mj ? akcent : KOLOR_KAT[p.kat], ...web({ boxShadow: "0 10px 30px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.1)", backgroundImage: `linear-gradient(135deg, ${KOLOR_KAT[p.kat]}22 0%, rgba(10,18,32,0) 55%)` }) }}>
              <View style={{ flexDirection: "row", gap: 12, alignItems: "center" }}>
                <Herb klub={p.k} rozmiar={52} />
                <View style={{ flex: 1 }}>
                  <Text numberOfLines={1} style={[st.tekst, { fontSize: 16, fontWeight: "900" }]}>{p.k.nazwa}</Text>
                  <Text numberOfLines={1} style={{ color: KOLOR_KAT[p.kat], fontSize: 12, fontWeight: "800", fontFamily: CZCIONKA }}>● {nazwaLigi(p.liga) || NAZWA_KAT[p.kat]}</Text>
                  <Text numberOfLines={1} style={[st.maly, { fontSize: 12 }]}>📍 {p.k.miasto}{p.k.stadion ? ` · ${p.k.stadion}` : ""}</Text>
                </View>
                <View style={{ alignSelf: "flex-start" }}><PrzyciskZamknij onPress={() => setWyb(null)} etykieta="Zamknij kartę klubu" rozmiar={44} /></View>
              </View>
              {prosta != null && <Text style={[st.tekst, { fontSize: 13, marginTop: 8 }]}>🚌 <Text style={{ fontWeight: "900", color: akcent }}>~{Math.max(1, Math.round(prosta * WSP_DROGI))} km</Text> drogą <Text style={{ color: K.szary, fontSize: 12 }}>· {prosta < 1 ? "<1" : Math.round(prosta)} km w linii prostej</Text></Text>}
              {tagi.length > 0 && <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 7 }}>{tagi.map((t) => <Text key={t} style={{ color: "#e9f1fb", fontSize: 11, fontWeight: "700", paddingHorizontal: 7, paddingVertical: 3, borderRadius: 8, overflow: "hidden", backgroundColor: t === "Derby" ? "rgba(255,77,77,0.25)" : "rgba(255,255,255,0.08)", fontFamily: CZCIONKA }}>{t}</Text>)}</View>}
              <View style={{ flexDirection: "row", gap: 8, marginTop: 10, alignItems: "center" }}>
                {p.wSwiecie ? <Pressable onPress={() => setPodglad(p.id)} style={[st.chip, st.chipAktywny, { marginBottom: 0, marginRight: 0, minHeight: 36, flex: 1, alignItems: "center" }]}><Text style={{ color: K.naZlocie, fontWeight: "900", fontSize: 13, fontFamily: CZCIONKA }}>🔎 Podgląd klubu</Text></Pressable>
                  : <Text style={[st.maly, { flex: 1, fontSize: 11.5 }]}>Klub spoza rozgrywek Twojej kariery — podgląd po awansie/spadku do jego ligi.</Text>}
                <Text style={[st.maly, { fontSize: 10.5 }]}>{p.dokl === "boisko" ? "położenie boiska" : "środek miejscowości"}</Text>
              </View>
            </View>);
        })()}
      </View>
      <Text style={[st.maly, { fontSize: 11, marginTop: 6 }]}>{tytulWoj} · {kibice ? `miejscowości na mapie: ${widoczne.length}${mk.bezPunktu ? ` · bez znanego położenia: ${mk.bezPunktu}` : ""}. Dotknij kółka lub grupy` : ""}{kibice ? "" : "klubów na mapie: "}{kibice ? "" : widoczne.length}{!kibice && bezPolozenia ? ` · bez znanego położenia: ${bezPolozenia}` : ""}. Szczypnij, by przybliżyć; przesuwaj palcem{kibice ? "" : "; dotknij herbu lub grupy"}.</Text>

      {kibice && <LegendaKlubow mk={mk} />}
      {kibice && <ListaMiejscowosci mk={mk} wyb={wyb} wybierz={pokazMiejsce} zWoj={woj === "polska"} />}
      {/* legenda */}
      {!kibice && <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, marginTop: 8, padding: 10, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.04)", borderWidth: 1, borderColor: K.linia }}>
        <Legenda znak={<View style={{ width: 14, height: 14, borderRadius: 7, backgroundColor: barwa1, borderWidth: 2, borderColor: barwa2 }} />} t="Twój klub" />
        <Legenda znak={<View style={{ width: 14, height: 14, borderRadius: 7, borderWidth: 2, borderColor: akcent }} />} t="rywal z Twojej ligi" />
        <Legenda znak={<View style={{ width: 16, height: 16, borderRadius: 8, borderWidth: 2, borderColor: "#9fb3c8", alignItems: "center", justifyContent: "center" }}><Text style={{ color: "#fff", fontSize: 8 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, fontWeight: "900" }}>5</Text></View>} t="grupa klubów" />
        <Legenda znak={<Kreska kolor="#ff4d4d" dash />} t="derby" />
        <Legenda znak={<Kreska kolor="#d8e6ff" kropki />} t="rezerwy ↔ klub" />
        <Legenda znak={<Kreska kolor="#f2a33a" gruba />} t="autostrada" />
        <Legenda znak={<Kreska kolor="#3f86cf" />} t="rzeka" />
        <Legenda znak={<View style={{ width: 9, height: 9, borderRadius: 5, backgroundColor: "#fff6dc", borderWidth: 1, borderColor: "#081221" }} />} t="miasto woj." />
        <Legenda znak={<Text style={{ color: "#f3e6c4", fontSize: 10 }}>▲</Text>} t="szczyt" />
        {(PODOKREGI[woj]?.length ?? 0) > 0 && <Legenda znak={<Kreska kolor="rgba(255,255,255,0.6)" dash />} t={PODOKREGI[woj]?.[0]?.t === "strefa" ? "granica stref grup" : "granica podokręgu ZPN"} />}
        <Pressable onPress={() => setRelacje(!relacje)} accessibilityRole="checkbox" accessibilityState={{ checked: relacje }} style={{ minHeight: 44, justifyContent: "center", paddingRight: 8 }}><Legenda znak={<Text style={{ fontSize: 11 }}>{relacje ? "☑" : "☐"}</Text>} t="zgody / kosy kibiców (kropkowane: niepotwierdzone)" /></Pressable>
      </View>}
      {!kibice && (PODOKREGI[woj]?.length ?? 0) > 0 && <Text style={[st.maly, { fontSize: 10.5, marginTop: 4 }]}>{PODOKREGI[woj]?.[0]?.t === "strefa" ? "Strefy terytorialne grup (ZPN bez podokręgów w nazwach lig) odwzorowane z powiatów wg siedzib klubów — B → A → okręgówka jak w przydziale grup (przybliżenie; powiaty mieszane bez przydziału)." : "Podokręgi ZPN odwzorowane z powiatów wg siedzib klubów lig podokręgów (przybliżenie; powiaty mieszane bez przydziału)."}</Text>}

      {!kibice && rywaleLista.length > 0 && <Text style={[st.naglowek, { marginTop: 14 }]}>Twoja liga — odległości od stadionu</Text>}
      {!kibice && rywaleLista.map(({ p, d }) => (
        <Pressable key={p.id} onPress={() => { setWyb(p.id); doPunktu(p.x, p.y, Math.max(r.z, zFit * 2.5), true); }} style={[st.wiersz, { gap: 10, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: K.linia, backgroundColor: p.id === wyb ? "rgba(255,206,71,0.1)" : "transparent" }]}>
          <Herb klub={p.k} rozmiar={26} />
          <Text style={[st.tekst, { fontSize: 13, flexShrink: 1 }]} numberOfLines={2} /* Z8: długie nazwy (Bruk-Bet Termalica Nieciecza) bez „…” */>{p.k.nazwa}</Text>
          {/* derby: ikona wektorowa (było emoji 🔥) */}
          {derby.has(p.id) ? <Ikona nazwa="ogien" rozmiar={14} kolor="#ff7a45" /> : null}
          <View style={{ flex: 1 }} />
          <Text style={st.maly}>{p.k.miasto} · ~{d} km</Text>
        </Pressable>))}
      <WidokKlubu s={s} klubId={podglad} onClose={() => setPodglad(null)} odswiez={odswiez ?? (() => {})} />
    </View>
  );
}

function Legenda({ znak, t }: { znak: ReactElement; t: string }) {
  return <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>{znak}<Text style={{ color: K.szary, fontSize: 11, fontFamily: CZCIONKA }}>{t}</Text></View>;
}
function Kreska({ kolor, dash, kropki, gruba }: { kolor: string; dash?: boolean; kropki?: boolean; gruba?: boolean }) {
  return <View style={{ width: 20, height: 0, borderTopWidth: gruba ? 3 : 2, borderColor: kolor, borderStyle: dash ? "dashed" : kropki ? "dotted" : "solid" }} />;
}
