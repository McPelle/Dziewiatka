// Grafika kompletu meczowego (SVG, projekt wektorowy jak w Inkscape): koszulka z rękawami, kołnierzem, mankietami
// i wzorem (jednolity, pasy pionowe, obręcze, rękawy w drugim kolorze, szarfa, połówki, szachownica), spodenki z lampasem,
// getry z wywinięciem i korkami. Bramkarz — długie rękawy, łokciówki i rękawice. Kolory zgodnie z danymi strojów (strojeDane.ts).
import { kolorKontrastowy } from "../engine/generatorUbioru/rekawiczki"; // rękawice zawsze inne niż rękaw (łatka 1.4)
import { useEffect, useId, useState, type ReactNode } from "react";
import { Image, PixelRatio, Platform, Pressable, View } from "react-native";
import { leniwy } from "./leniwe/leniwy";
import type { Opcje360 } from "./stroj360/typy";
import { stroj3d, stroj3dZPamieci, webglDostepny, type OpcjeStroju3D } from "./leniwe/stroj3d";
import { obrazSprawdzony, obrazWidoczny, zapomnijSprawdzenie } from "./obraz3d/pamiec";
import type { SponsorzyStroju } from "./sponsorzyStroju";
import { uriZasobu } from "./uriZasobu";
import { dekoduj, RODZINA_V } from "../engine/generatorKolnierzy/kod";
import { uriNaszywkiLigi, wariantNaPodloze } from "./naszywkiWektorowe";
export { uriZasobu } from "./uriZasobu";
import Svg, { Circle, ClipPath, Defs, G, Image as SvgImage, LinearGradient, Path, Pattern, Rect, Stop, Text as SvgText } from "react-native-svg";

export type WzorStroju = "jednolity" | "pasy" | "rekaw" | "poziome" | "szarfa" | "polowki" | "szachownica" | "prazki" | "pasPiers" | "pasSrodek" | "pasSzeroki" | "gradient" | "tonalny";
export interface StrojRysunek { baza: string; dodatek: string; wzor: string; wzorSvg?: string; spodenki?: string; getry?: string; /** krój kołnierza z danych ("okragly" | "v" | "polo" | "stojka"); brak — dobierany */ kolnierz?: string;
  /** szczegóły z danych kompletu: kolor numerów, kołnierza, rękawy (wzorStroju.WygladKompletu) */ wyglad?: import("./three/wzorStroju").WygladKompletu }

const rgb = (h: string) => { const x = h.replace("#", ""); const f = x.length === 3 ? x.split("").map((c) => c + c).join("") : x.slice(0, 6); return [0, 2, 4].map((i) => parseInt(f.slice(i, i + 2), 16) || 0); };
/** Krój kołnierza z danych kompletu → krój rysowany (jak wzorStroju.normalizujKolnierz; tu bez importu — 3D ładuje się leniwie). */
const normalizujKolnierz = (k: string | undefined): "okragly" | "V" | "polo" | undefined => {
  const o = dekoduj(k); // kod generatora kołnierzy (#1155) → najbliższy krój rysunku 2D
  if (o) return RODZINA_V.includes(o.typ) ? "V" : o.typ === "polo" || o.typ === "stojka" || o.typ === "mandaryn" ? "polo" : "okragly";
  const x = (k ?? "").toLowerCase(); return x === "v" ? "V" : x === "polo" || x === "stojka" ? "polo" : x === "okragly" ? "okragly" : undefined; };
const jasny = (h: string) => { const [r, g, b] = rgb(h); return (r * 299 + g * 587 + b * 114) / 1000 > 150; };

// Kontury (viewBox 0 0 100 150): koszulka 0–78, spodenki 80–113, getry 115–150
const KORPUS = "M36 5 Q50 12 64 5 L79 9 L77 33 L77 74 Q50 78.5 23 74 L23 33 L21 9 Z";
const REKAW_L = "M21 9 L3 29 L14 41 L23 33 Z", REKAW_P = "M79 9 L97 29 L86 41 L77 33 Z";
const MANKIET_L = "M3 29 L6.2 26 L16.8 38.2 L14 41 Z", MANKIET_P = "M97 29 L93.8 26 L83.2 38.2 L86 41 Z";
const DLUGI_L = "M21 9 L6 30 L2 62 L12 64 L17 40 L23 33 Z", DLUGI_P = "M79 9 L94 30 L98 62 L88 64 L83 40 L77 33 Z";
const SPODENKI = "M24 81 L76 81 L79.5 109 L55 112 L50 97 L45 112 L20.5 109 Z";

// ——— naszywki ligowe na rękawie ———
// Realia: PKO Bank Polski Ekstraklasa i Betclic 1./2./3. Liga — oficjalna naszywka rozgrywek na rękawie koszulki meczowej (PZPN/Ekstraklasa
// dostarczają klubom naszywki na rękaw). IV liga i niższe (ligi wojewódzkich ZPN) — bez naszywek ligowych.
// Naszywka na PRAWYM rękawie zawodnika (na rysunku z przodu: rękaw po lewej stronie), w połowie długości rękawa.
export interface NaszywkaLigi { logo: number | string; prop: number; tlo?: string; obwodka: string; promien: number }
const NASZYWKI: Record<number, NaszywkaLigi> = {
  // KAŻDA naszywka bez tła (decyzja gracza): sam znak, bez plakietki i ramki. Ekstraklasa (łatka 1.6.6): piłka z „e” nad nazwą
  // sponsora tytularnego „PKO Bank Polski EKSTRAKLASA” (jak Betclic w 1.–3. Lidze); pełny projekt z wariantem koloru — naszywkiObraz
  1: { logo: require("../../assets/ligi/ekstraklasa_rekaw_bialy.png"), prop: 1.795, obwodka: "transparent", promien: 0 },
  // Betclic 1./2./3. Liga: wektor bez czerwonego i białego pola (scripts/naszywki-wektor) — ostry w każdej skali
  2: { logo: uriNaszywkiLigi("l1").uri, prop: 0.92, obwodka: "transparent", promien: 0 },
  3: { logo: uriNaszywkiLigi("l2").uri, prop: 0.92, obwodka: "transparent", promien: 0 },
  4: { logo: uriNaszywkiLigi("l3").uri, prop: 0.92, obwodka: "transparent", promien: 0 },
};
/** Naszywka ligi dla poziomu rozgrywek (1 = Ekstraklasa … ) albo null, gdy liga w rzeczywistości jej nie ma. */
export function naszywkaLigi(poziom: number): NaszywkaLigi | null { return NASZYWKI[poziom] ?? null; }

/** Komplet (koszulka + spodenki + getry) albo sama koszulka (`tylkoKoszulka`). Szerokość w px; wysokość wynika z proporcji. */
export interface PropsStroju { kit: StrojRysunek; szer?: number; bramkarz?: boolean; tylkoKoszulka?: boolean; numer?: number | string; tyl?: boolean;
  /** nazwisko na plecach (zawsze mieści się w całości) */ nazwisko?: string; /** kolor skóry: rysuje ręce i kolana (postać na zdjęciu drużyny) */ skora?: string; /** naszywka ligi na rękawie (naszywkaLigi(poziom)) */ naszywka?: NaszywkaLigi | null; /** napis sponsora na froncie */ sponsor?: string;
  /** (3D) sponsorzy na miejscach stroju — sponsorzyStroju(s, klub); brak → tylko `sponsor` na piersi */ sponsorzy?: SponsorzyStroju;
  /** (3D) herb klubu na piersi — obraz (uri) */ herb?: string | null;
  /** (3D) pełny układ naszywek meczu (ui/naszywkiObraz.ts: strojMeczu) — zastępuje `naszywka` */ naszywki?: import("./three/wzorStroju").NaszywkiProjektu;
  /** (3D) edycja okolicznościowa (generatorBrandinguLig/edycje) */ edycja?: import("./three/wzorStroju").EdycjaProjektu;
  /** (3D) opaski: kapitańska, żałobna */ opaski?: import("./three/wzorStroju").OpaskiProjektu;
  /** wymuś grafikę wektorową (bez 3D) */ plaski?: boolean;
  /** obraz 3D tylko, gdy już jest w pamięci (bez zlecania renderu) — np. na czas wczytywania sceny 360° */ tylkoZPamieci?: boolean;
  /** (2D) nogi z kompletu meczowego (kompletMeczowy/getry): wariant getrów, taśma, kolor nagolennika i butów */ nogi?: { wariant: "zrolowane" | "doKolana" | "nadKolano"; tasma?: "podKolanem" | "kostka" | null; nagolennik?: string; buty?: string; skora?: string };
  /** dotknięcie otwiera okno „Strój 360°” (obrót palcem/myszą); obiekt — dodatkowe opcje (komplety do przełączania, zawodnik, tytuł) */ podglad360?: boolean | Partial<Opcje360> }

/** Grafika wektorowa kompletu (zapas bez WebGL i do pierwszego wyrenderowania stroju 3D). */
export function StrojSvgPlaski({ kit, szer = 60, bramkarz, tylkoKoszulka, numer, tyl, nazwisko, naszywka: naszywkaLegacy, naszywki, sponsor, skora, nogi }: PropsStroju) {
  // pełny układ naszywek meczu (rozgrywki TEGO meczu) zastępuje stałą naszywkę ligi — także w grafice wektorowej
  const naszywka = naszywki ? null : naszywkaLegacy;
  const uid = useId().replace(/[^a-zA-Z0-9]/g, "");
  const wz = (kit.wzorSvg ?? kit.wzor) as WzorStroju;
  const b = kit.baza, d = kit.dodatek;
  const spodenki = kit.spodenki ?? (bramkarz ? kit.baza : d);
  const getry = kit.getry ?? b;
  const trimSp = spodenki.toLowerCase() === d.toLowerCase() ? b : d;
  const trimG = getry.toLowerCase() === d.toLowerCase() ? b : d;
  const rekawKolor = wz === "rekaw" ? d : b;
  const wys = tylkoKoszulka ? 80 : 150;
  const kontur = "rgba(0,0,0,0.38)";
  const clip = `k${uid}`, cien = `c${uid}`, cienS = `s${uid}`;
  const napis = jasny(b) ? "#151515" : "#ffffff";
  const odcienCiemny = "rgba(0,0,0,0.45)";
  // krój kołnierza stały dla kompletu (deterministyczny z kolorów): okrągły / V / polo; bramkarz — okrągły
  const kolnierz: "okragly" | "V" | "polo" = normalizujKolnierz(kit.kolnierz) ?? (bramkarz ? "okragly" : (["okragly", "V", "polo", "okragly", "V"] as const)[(rgb(b).reduce((x, y) => x + y, 0) + rgb(d)[1] * 3) % 5]);
  // kolory kołnierza z generatora (ściągacz, pasek / lamówka, guzik listwy „henley”) — ten sam kołnierz co w 3D
  const opisK = dekoduj(kit.kolnierz), dK = opisK?.c1 ?? d, pasK = opisK?.pasy ? opisK.c2 : opisK?.lam ? opisK.c3 : null, listwaK = opisK?.typ === "henley";
  const roznica = (x: string, y: string) => { const [r1, g1, b1] = rgb(x), [r2, g2, b2] = rgb(y); return Math.abs(r1 - r2) + Math.abs(g1 - g2) + Math.abs(b1 - b2); };
  /** wzór pod napisami (pasy, obręcze, szarfa, połówki, szachownica) — numer i nazwisko dostają obwódkę jak nadruk klubowy */
  const wzorzysty = wz !== "jednolity" && wz !== "rekaw";
  const kolorSponsora = wz === "jednolity" || wz === "rekaw" ? (roznica(d, b) > 200 ? d : napis) : napis;
  return (
    <Svg width={szer} height={(szer * wys) / 100} viewBox={`0 0 100 ${wys}`}>
      <Defs>
        <ClipPath id={clip}><Path d={KORPUS} /></ClipPath>
        <LinearGradient id={cien} x1="0" y1="0" x2="1" y2="1">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0.22} />
          <Stop offset="0.45" stopColor="#ffffff" stopOpacity={0} />
          <Stop offset="1" stopColor="#000000" stopOpacity={0.28} />
        </LinearGradient>
        {naszywka ? <ClipPath id={`${clip}n`}><Rect x={-4 * naszywka.prop} y={-4} width={8 * naszywka.prop} height={8} rx={naszywka.promien} /></ClipPath> : null}
        <LinearGradient id={`${cien}n`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0.16} />
          <Stop offset="0.5" stopColor="#ffffff" stopOpacity={0} />
          <Stop offset="1" stopColor="#000000" stopOpacity={0.24} />
        </LinearGradient>
        {/* studio graficzne: bryła (walec — ciemniejsze boki tułowia i rękawów) i splot tkaniny (siateczka oddychającego poliestru) */}
        <LinearGradient id={`${cien}w`} x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#000000" stopOpacity={0.3} />
          <Stop offset="0.24" stopColor="#000000" stopOpacity={0.04} />
          <Stop offset="0.5" stopColor="#ffffff" stopOpacity={0.07} />
          <Stop offset="0.76" stopColor="#000000" stopOpacity={0.04} />
          <Stop offset="1" stopColor="#000000" stopOpacity={0.34} />
        </LinearGradient>
        <Pattern id={`${cien}t`} x={0} y={0} width={2.2} height={2.2} patternUnits="userSpaceOnUse">
          <Circle cx={0.55} cy={0.55} r={0.42} fill="#000000" opacity={0.16} />
          <Circle cx={1.65} cy={1.65} r={0.42} fill="#000000" opacity={0.16} />
          <Rect x={1.1} y={0} width={1.1} height={0.35} fill="#ffffff" opacity={0.06} />
        </Pattern>
        <LinearGradient id={cienS} x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#ffffff" stopOpacity={0.12} />
          <Stop offset="1" stopColor="#000000" stopOpacity={0.3} />
        </LinearGradient>
      </Defs>
      {/* ręce (postać): przedramiona wzdłuż tułowia, dłonie przy biodrach */}
      {skora && !bramkarz ? (
        <>
          <Path d="M4 31 L13.5 39.5 L19 64 Q18 71 12.5 70.5 Q8.5 69.5 9 63 Z" fill={skora} stroke="rgba(0,0,0,0.25)" strokeWidth={0.6} />
          <Path d="M96 31 L86.5 39.5 L81 64 Q82 71 87.5 70.5 Q91.5 69.5 91 63 Z" fill={skora} stroke="rgba(0,0,0,0.25)" strokeWidth={0.6} />
        </>
      ) : null}
      {skora && bramkarz ? (
        <>
          <Path d="M2.5 62 Q1 70 5 73 Q10 74 12 66 Z" fill={skora} />
          <Path d="M97.5 62 Q99 70 95 73 Q90 74 88 66 Z" fill={skora} />
        </>
      ) : null}
      {/* rękawy */}
      {bramkarz ? (
        <>
          <Path d={DLUGI_L} fill={rekawKolor} stroke={kontur} strokeWidth={0.8} />
          <Path d={DLUGI_P} fill={wz === "polowki" ? d : rekawKolor} stroke={kontur} strokeWidth={0.8} />
          <Path d="M7.5 44 L16 46 L15 52 L6.5 50 Z" fill={d} opacity={0.9} />
          <Path d="M92.5 44 L84 46 L85 52 L93.5 50 Z" fill={d} opacity={0.9} />
          {/* rękawice */}
          <Path d="M1 62 Q0 72 4 75 Q9 77 12 72 L13 64 Z" fill={kolorKontrastowy([d, b], [rekawKolor, wz === "polowki" ? d : rekawKolor])} stroke={kontur} strokeWidth={0.8} />
          <Path d="M99 62 Q100 72 96 75 Q91 77 88 72 L87 64 Z" fill={kolorKontrastowy([d, b], [rekawKolor, wz === "polowki" ? d : rekawKolor])} stroke={kontur} strokeWidth={0.8} />
        </>
      ) : (
        <>
          <Path d={REKAW_L} fill={rekawKolor} stroke={kontur} strokeWidth={0.8} />
          <Path d={REKAW_P} fill={wz === "polowki" ? d : rekawKolor} stroke={kontur} strokeWidth={0.8} />
          <Path d={MANKIET_L} fill={wz === "rekaw" ? b : d} />
          <Path d={MANKIET_P} fill={wz === "rekaw" ? b : d} />
          <Path d={REKAW_L} fill={`url(#${cien}t)`} />
          <Path d={REKAW_P} fill={`url(#${cien}t)`} />
          <Path d="M21 9 L14 17 L23 25 Z" fill="#000" opacity={0.12} />
          <Path d="M79 9 L86 17 L77 25 Z" fill="#000" opacity={0.12} />
        </>
      )}
      {/* korpus + wzór */}
      <Path d={KORPUS} fill={b} />
      <G clipPath={`url(#${clip})`}>
        {wz === "pasy" && [22, 36, 50, 64, 78].map((x) => <Rect key={x} x={x - 3.6} y={0} width={7.2} height={80} fill={d} />)}
        {wz === "poziome" && [18, 34, 50, 66].map((y) => <Rect key={y} x={0} y={y} width={100} height={8} fill={d} />)}
        {wz === "szarfa" && <Path d="M14 2 L32 2 L88 76 L70 76 Z" fill={d} />}
        {wz === "polowki" && <Rect x={50} y={0} width={50} height={80} fill={d} />}
        {wz === "szachownica" && [0, 1, 2, 3, 4, 5, 6, 7].flatMap((r) => [0, 1, 2, 3, 4, 5].map((c) => ((r + c) % 2 ? <Rect key={`${r}-${c}`} x={20 + c * 10} y={2 + r * 10} width={10} height={10} fill={d} /> : null)))}
        {wz === "prazki" && [17, 25, 33, 41, 49, 57, 65, 73, 81].map((x) => <Rect key={x} x={x - 0.7} y={0} width={1.4} height={80} fill={d} opacity={0.9} />)}
        {wz === "pasPiers" && !tyl && <Rect x={0} y={37} width={100} height={14} fill={d} />}
        {wz === "pasSzeroki" && !tyl && <Rect x={35.5} y={0} width={29} height={80} fill={d} />}
        {wz === "pasSrodek" && !tyl && <Rect x={43} y={0} width={14} height={80} fill={d} />}
        {wz === "gradient" && [0, 1, 2, 3, 4, 5, 6, 7].map((i) => <Rect key={i} x={0} y={40 + i * 5} width={100} height={5.2} fill={d} opacity={(i + 1) / 8} />)}
        {wz === "tonalny" && [24, 40, 56, 72].map((x) => <Rect key={x} x={x - 4} y={0} width={8} height={80} fill="#000" opacity={0.09} />)}
        {wz === "jednolity" && <><Rect x={20} y={30} width={5} height={50} fill={d} opacity={0.85} /><Rect x={75} y={30} width={5} height={50} fill={d} opacity={0.85} /></>}
        {/* sponsor na froncie — nadruk na tkaninie: pod fałdami i cieniowaniem koszulki (kolor dobrany do stroju) */}
        {sponsor && !tyl ? (
          <SvgText x={50} y={47} fontSize={sponsor.length > 9 ? 7 : 9} fontWeight="900" fill={kolorSponsora} textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif"
            {...(wz === "jednolity" || wz === "rekaw" ? {} : { stroke: jasny(kolorSponsora) ? "rgba(0,0,0,0.75)" : "rgba(255,255,255,0.85)", strokeWidth: 0.9, strokeLinejoin: "round" as const, paintOrder: "stroke" })}
            {...(sponsor.length * (sponsor.length > 9 ? 4.6 : 5.9) > 46 ? { textLength: 46, lengthAdjust: "spacingAndGlyphs" } : {})}>{sponsor.toUpperCase()}</SvgText>
        ) : null}
        {/* fałdy i cieniowanie */}
        <Path d="M30 40 Q36 52 32 70 M68 44 Q63 56 67 72" stroke="rgba(0,0,0,0.13)" strokeWidth={1.6} fill="none" />
        <Rect x={0} y={0} width={100} height={80} fill={`url(#${cien})`} />
        <Rect x={20} y={0} width={60} height={80} fill={`url(#${cien}w)`} />
        <Rect x={0} y={0} width={100} height={80} fill={`url(#${cien}t)`} />
        {/* podwinięty dół koszulki (szew) */}
        <Path d="M23 71.2 Q50 75.6 77 71.2" stroke="rgba(0,0,0,0.2)" strokeWidth={0.7} fill="none" />
      </G>
      <Path d={KORPUS} fill="none" stroke={kontur} strokeWidth={0.9} />
      {/* kołnierz: okrągły / V / polo (stały dla kompletu) — czyste, proste kształty */}
      {tyl ? (
        <Path d="M36 5 Q50 12 64 5 L65.2 6.4 Q50 14.2 34.8 6.4 Z" fill={dK} />
      ) : kolnierz === "V" ? (
        <>
          <Path d="M38.5 5 L50 16 L61.5 5 Q50 3.2 38.5 5 Z" fill={odcienCiemny} />
          <Path d="M36 5 L50 19.5 L64 5 L61.2 5 L50 15.6 L38.8 5 Z" fill={dK} />
          {pasK && <Path d="M37.4 5 L50 17.5 L62.6 5" stroke={pasK} strokeWidth={0.6} fill="none" />}
        </>
      ) : kolnierz === "polo" ? (
        <>
          <Path d="M36 5 Q50 12 64 5 Q50 2.6 36 5 Z" fill={odcienCiemny} />
          <Rect x={48.6} y={10} width={2.8} height={11} fill={dK} opacity={0.9} />
          <Path d="M50 10.5 L35 4.2 L37.5 13.5 Z" fill={dK} stroke={kontur} strokeWidth={0.4} />
          <Path d="M50 10.5 L65 4.2 L62.5 13.5 Z" fill={dK} stroke={kontur} strokeWidth={0.4} />
          <Rect x={49.4} y={14} width={1.2} height={1.2} fill={b} /><Rect x={49.4} y={17.5} width={1.2} height={1.2} fill={b} />
        </>
      ) : (
        <>
          <Path d="M36 5 Q50 12 64 5 Q50 2.6 36 5 Z" fill={odcienCiemny} />
          <Path d="M36 5 Q50 12 64 5 L65.5 6.6 Q50 15.2 34.5 6.6 Z" fill={dK} />
          {pasK && <Path d="M35.3 5.8 Q50 13.6 64.7 5.8" stroke={pasK} strokeWidth={0.6} fill="none" />}
          {listwaK && <><Rect x={48.8} y={12} width={2.4} height={6} fill={dK} /><Rect x={49.5} y={14.2} width={1} height={1} fill={b} /></>}
        </>
      )}
      {/* naszywka ligi na prawym rękawie zawodnika: pionowo względem osi rękawa (góra ku barkowi), skrót perspektywy w poprzek rękawa,
          cieniowanie tkaniny jak na rękawie, cienka obwódka haftu/silikonu i minimalny cień — wszyta, nie naklejona */}
      {naszywka && !tyl ? (() => {
        const H = 8, W = H * naszywka.prop, r = naszywka.promien;
        return (
          <G transform={bramkarz ? "translate(15.4 27) rotate(41) scale(0.84 1)" : "translate(15.2 25.6) rotate(44) scale(0.84 1)"}>
            {naszywka.tlo ? <Rect x={-W / 2 + 0.25} y={-H / 2 + 0.3} width={W} height={H} rx={r} fill="#000" opacity={0.22} /> : null}
            {naszywka.tlo ? <Rect x={-W / 2} y={-H / 2} width={W} height={H} rx={r} fill={naszywka.tlo} /> : null}
            <G clipPath={`url(#${clip}n)`}>
              <SvgImage href={naszywka.logo as never} x={naszywka.tlo ? -W * 0.39 : -W / 2} y={naszywka.tlo ? -H * 0.39 : -H / 2} width={naszywka.tlo ? W * 0.78 : W} height={naszywka.tlo ? H * 0.78 : H} preserveAspectRatio="xMidYMid meet" />
              {naszywka.tlo ? <Rect x={-W / 2} y={-H / 2} width={W} height={H} fill={`url(#${cien}n)`} /> : null}
            </G>
            {naszywka.obwodka !== "transparent" ? <Rect x={-W / 2 + 0.15} y={-H / 2 + 0.15} width={W - 0.3} height={H - 0.3} rx={Math.max(0.2, r - 0.15)} fill="none" stroke={naszywka.obwodka} strokeWidth={0.3} opacity={0.9} /> : null}
          </G>
        );
      })() : null}
      {/* naszywki rozgrywek meczu (generatorNaszywek → naszywkiObraz): prawy rękaw zawodnika (na rysunku po lewej) — odznaka rozgrywek
          i pod nią kampania; lewy rękaw — PP / kampania reprezentacji; nad herbem — gwiazdki, odznaka mistrza; śliniak pod kołnierzem */}
      {naszywki && !tyl ? (() => {
        const el: ReactNode[] = [];
        // naszywka bez tła: wariant koloru znaku (np. Betclic czerwony / biały) dobrany do tkaniny pod spodem
        const uriNa = (n: { uri: string; warianty?: { kolor: string; uri: string }[] }, podloze: string) => (n.warianty?.length ? wariantNaPodloze(n.warianty, podloze).uri : n.uri);
        const rek = (n: { uri: string; prop: number; warianty?: { kolor: string; uri: string }[] }, x: number, y: number, kat: number, H: number, k: string) => {
          const W = H * n.prop;
          el.push(<G key={k} transform={`translate(${x} ${y}) rotate(${kat}) scale(0.86 1)`}><SvgImage href={uriNa(n, rekawKolor) as never} x={-W / 2} y={-H / 2} width={W} height={H} preserveAspectRatio="xMidYMid meet" /></G>);
        };
        const [g, pod] = naszywki.prawy; const lewy = naszywki.lewy[0];
        const bx = bramkarz ? 15.4 : 15.2, by = bramkarz ? 27 : 25.6, kat = bramkarz ? 41 : 44;
        if (g) rek(g, bx - (pod ? 1.1 : 0), by - (pod ? 1.4 : 0), kat, pod ? 7.2 : 8.6, "np");
        if (pod) rek(pod, bx + 2.6, by + 3.4, kat, 3.6, "npp");
        if (lewy) rek(lewy, 100 - bx, by, -kat, lewy.prop > 1.8 ? 4.4 : 8.2, "nl");
        let xh = 64.5; naszywki.nadHerbem.slice(0, 2).forEach((n, i) => { const H = n.prop > 2 ? 3.4 : 5, W = H * n.prop; const x = i ? xh - W - 0.6 : 64.5 - W / 2; if (!i) xh = x; el.push(<SvgImage key={`nh${i}`} href={n.uri as never} x={x} y={12.8 - H} width={W} height={H} preserveAspectRatio="xMidYMid meet" />); });
        if (naszywki.sliniak) { const n = naszywki.sliniak, H = 3.4, W = H * n.prop; el.push(<SvgImage key="sl" href={uriNa(n, b) as never} x={50 - W / 2} y={tyl ? 13.5 : kolnierz === "polo" ? 21.8 : kolnierz === "V" ? 20.6 : n.liniaHerbu ? 17 : 13.5} width={W} height={H} preserveAspectRatio="xMidYMid meet" />); }
        return <>{el}</>;
      })() : null}
      {/* nazwisko na plecach — zawsze w całości: ściśnięte do szerokości pleców */}
      {tyl && nazwisko ? (
        <SvgText x={50} y={24} fontSize={8.6} fontWeight="900" fill={napis} textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif" letterSpacing={0.4}
          {...(wzorzysty ? { stroke: jasny(napis) ? "rgba(0,0,0,0.8)" : "rgba(255,255,255,0.92)", strokeWidth: 1.1, strokeLinejoin: "round" as const, paintOrder: "stroke" } : {})}
          {...(nazwisko.length * 6.3 > 46 ? { textLength: 46, lengthAdjust: "spacingAndGlyphs" } : {})}>{nazwisko.toUpperCase()}</SvgText>
      ) : null}
      {numer != null && numer !== "" && (tyl || !naszywki || naszywki.numerPrzod) ? (() => {
        // 1.15: z przodu numer tylko tam, gdzie wymaga go regulamin (reprezentacje: FIFA 13.4.2 / UEFA 10.10 — numerPrzod);
        // stroje klubowe w meczu (naszywki rozgrywek podane) — numer na plecach i spodenkach, przód bez numeru
        // numer w kroju klubowym: obwódka w drugiej barwie stroju (gdy odróżnia się od tła i od cyfr), inaczej cienki cień
        const obw = wz !== "jednolity" || roznica(d, b) < 140 || roznica(d, napis) < 140 ? null : d;
        const y = tyl ? (nazwisko ? 58 : 54) : wz === "pasPiers" ? 65 : 40, /* pas przez pierś: numer pod pasem */ fs = tyl ? 30 : 14;
        return (
          <>
            {obw ? <SvgText x={50} y={y} fontSize={fs} fontWeight="900" fill={obw} stroke={obw} strokeWidth={tyl ? 2.6 : 1.4} strokeLinejoin="round" textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif">{String(numer)}</SvgText> : null}
            <SvgText x={50} y={y} fontSize={fs} fontWeight="900" fill={napis} {...(wzorzysty ? { stroke: jasny(napis) ? "rgba(0,0,0,0.8)" : "rgba(255,255,255,0.92)", strokeWidth: tyl ? 2.2 : 1.1, strokeLinejoin: "round" as const, paintOrder: "stroke" } : { stroke: obw ? "none" : jasny(b) ? "none" : "rgba(0,0,0,0.35)", strokeWidth: 0.6 })} textAnchor="middle" fontFamily="Arial Black, Arial, sans-serif">{String(numer)}</SvgText>
          </>
        );
      })() : null}
      {!tylkoKoszulka && (
        <>
          {skora ? <><Rect x={31} y={104} width={13} height={14} fill={skora} /><Rect x={56} y={104} width={13} height={14} fill={skora} /></> : null}
          {/* spodenki */}
          <Path d={SPODENKI} fill={spodenki} stroke={kontur} strokeWidth={0.8} />
          <Path d="M24 81 L21.6 101 L23.5 101.4 L26 81 Z M76 81 L78.4 101 L76.5 101.4 L74 81 Z" fill={trimSp} />
          <Path d="M24 81 L76 81 L76.3 84 L23.7 84 Z" fill="rgba(0,0,0,0.22)" />
          <Path d={SPODENKI} fill={`url(#${cienS})`} />
          <Path d={SPODENKI} fill={`url(#${cien}t)`} />
          <Path d="M50 97 L50 86" stroke="rgba(0,0,0,0.18)" strokeWidth={0.7} />
          {/* getry */}
          {/* nogi z kompletu meczowego: getry zrolowane (skóra nad wałkiem; ochraniacz cały pod getrem — Przepis 4, 2.1.11) / nad kolano (getr pod spodenki) */}
          {nogi && nogi.wariant !== "doKolana" ? [30, 56].map((x) => nogi.wariant === "zrolowane"
            ? <G key={`n${x}`}><Path d={`M${x + 0.4} 112.5 L${x + 13.6} 112.5 L${x + 13.4} 124 L${x + 0.6} 124 Z`} fill={nogi.skora ?? "#d7a989"} /></G>
            : <Path key={`n${x}`} d={`M${x + 0.2} 111 L${x + 13.8} 111 L${x + 14} 116 L${x} 116 Z`} fill={getry} stroke={kontur} strokeWidth={0.8} />) : null}
          {[30, 56].map((x, _i, _a, gT = nogi?.wariant === "zrolowane" ? 124 : 116 /* górna krawędź getra: zrolowany — od wałka */) => (
            <G key={x}>
              <Path d={`M${x + (nogi?.wariant === "zrolowane" ? 0.5 : 0)} ${gT} L${x + (nogi?.wariant === "zrolowane" ? 13.5 : 14)} ${gT} L${x + 13} 141 L${x + 1} 141 Z`} fill={getry} stroke={kontur} strokeWidth={0.8} />
              {nogi?.wariant === "zrolowane" ? <Rect x={x + 0.2} y={122.6} width={13.6} height={3.4} rx={1.4} fill={getry} stroke="rgba(0,0,0,0.35)" strokeWidth={0.5} /> : <Rect x={x} y={nogi?.wariant === "nadKolano" ? 111 : 116} width={14} height={nogi?.wariant === "nadKolano" ? 2.6 : 5} fill={trimG} />}
              {nogi?.wariant === "zrolowane" ? null : <Rect x={x + 0.4} y={123} width={13.4} height={2} fill={trimG} opacity={0.8} />}
              {nogi?.tasma ? <Rect x={x + 0.3} y={nogi.tasma === "kostka" ? 136.5 : 118} width={13.4} height={1.8} fill={getry} stroke="rgba(0,0,0,0.3)" strokeWidth={0.4} /> : null}
              <Path d={`M${x + 1} 141 L${x + 13} 141 Q${x + 17} 143 ${x + 16} 148 L${x - 1} 148 Q${x - 1} 143 ${x + 1} 141 Z`} fill={nogi?.buty ?? "#16181d"} stroke={nogi?.buty ? "rgba(0,0,0,0.35)" : "none"} strokeWidth={0.5} />
              <Path d={`M${x} ${gT} L${x + 14} ${gT} L${x + 13} 141 L${x + 1} 141 Z`} fill={`url(#${cienS})`} />
              <Path d={`M${x + 3.5} 126 L${x + 3.7} 140 M${x + 7} 126 L${x + 7} 140 M${x + 10.5} 126 L${x + 10.3} 140`} stroke="rgba(0,0,0,0.12)" strokeWidth={0.5} />
              <Path d={`M${x} ${gT} L${x + 2.5} ${gT} L${x + 2.3} 141 L${x + 1} 141 Z`} fill="#000" opacity={0.16} />
            </G>
          ))}
        </>
      )}
    </Svg>
  );
}

const stroje3d = Platform.OS === "web";
// okno 360° (stroj360/Stroj360.tsx) — osobny kawałek, pobierany przy pierwszym otwarciu (bez cyklu importów i bez three.js w paczce startowej)
const Okno360 = leniwy<{ widoczny: boolean; onZamknij: () => void; opcje: Opcje360 }>(() => import("./stroj360/Stroj360").then((m) => m.Okno360), { ladujGdy: (x) => x.widoczny });
/** Opcje okna 360° z właściwości miniatury (ten sam komplet i nadruki). */
export function opcje360ZMiniatury(p: PropsStroju): Opcje360 {
  const extra = typeof p.podglad360 === "object" ? p.podglad360 : {};
  const kit = p.kit as StrojRysunek & { nazwa?: string };
  return { komplety: [{ etykieta: kit.nazwa ?? (p.bramkarz ? "Bramkarski" : "Komplet"), kit, bramkarz: p.bramkarz }], numer: p.numer, nazwisko: p.nazwisko, herb: p.herb ?? null,
    sponsorzy: p.sponsorzy ?? (p.sponsor ? { piers: p.sponsor } : undefined), naszywka: p.naszywka, naszywki: p.naszywki, edycja: p.edycja, opaski: p.opaski, ...extra };
}
function StrojZPodgladem360(p: PropsStroju) {
  const [okno, setOkno] = useState(false);
  // mała miniatura (np. 24 px w historii kariery): pole dotyku ≥ 44 px przez padding + ujemny margines — układ wiersza bez zmian
  const szer = p.szer ?? 60, wys = (szer * (p.tylkoKoszulka ? 80 : 150)) / 100;
  const padH = Math.max(0, Math.ceil((44 - szer) / 2)), padV = Math.max(0, Math.ceil((44 - wys) / 2));
  const pole = padH || padV ? { paddingHorizontal: padH, marginHorizontal: -padH, paddingVertical: padV, marginVertical: -padV } : null;
  return (
    <>
      <Pressable onPress={() => setOkno(true)} accessibilityRole="imagebutton" accessibilityLabel="Obejrzyj strój w 360°" style={[pole, Platform.OS === "web" ? ({ cursor: "zoom-in" } as object) : null]}>
        <StrojSvgObraz {...p} />
      </Pressable>
      {okno ? <Okno360 widoczny onZamknij={() => setOkno(false)} opcje={opcje360ZMiniatury(p)} /> : null}
    </>
  );
}

/** Komplet meczowy: render 3D (stroj3d.ts — tkanina, fałdy, nadruki wtopione w materiał; pamięć podręczna obrazów),
 *  a do czasu wyrenderowania i bez WebGL — grafika wektorowa (StrojSvgPlaski). Te same właściwości co dawniej.
 *  Z `podglad360` miniatura jest przyciskiem: dotknięcie otwiera obrót 360°. */
export function StrojSvg(p: PropsStroju) { return p.podglad360 ? <StrojZPodgladem360 {...p} /> : <StrojSvgObraz {...p} />; }
function StrojSvgObraz(p: PropsStroju) {
  const { kit, szer = 60, tylkoKoszulka } = p;
  const uzyj = stroje3d && !p.plaski && webglDostepny();
  const o: OpcjeStroju3D | null = uzyj ? {
    baza: kit.baza, dodatek: kit.dodatek, wzor: kit.wzorSvg ?? kit.wzor, spodenki: kit.spodenki, getry: kit.getry, bramkarz: p.bramkarz, tylkoKoszulka, tyl: p.tyl,
    numer: p.numer, nazwisko: p.nazwisko, herb: p.herb ?? null, skora: p.skora,
    sponsorzy: p.sponsorzy ?? (p.sponsor ? { piers: p.sponsor } : undefined),
    naszywki: p.naszywki, edycja: p.edycja, opaski: p.opaski, kolnierz: kit.kolnierz, wyglad: kit.wyglad,
    piksele: Math.round(szer * PixelRatio.get()), // render w pikselach urządzenia (DPR 2/3) — bez powiększania bitmapy
    naszywka: p.naszywka ? (() => { const u = uriZasobu(p.naszywka!.logo); return u ? { uri: u, tlo: p.naszywka!.tlo, obwodka: p.naszywka!.obwodka, prop: p.naszywka!.prop, promien: p.naszywka!.promien } : null; })() : null,
  } : null;
  const klucz = o ? JSON.stringify(o) : "";
  // obraz z 3D tylko sprawdzony (dekoduje się, nie jest pustą klatką z utraconego kontekstu WebGL) — inaczej wektor
  const zPamieci = (oo: OpcjeStroju3D) => { const u = stroj3dZPamieci(oo); return u && obrazSprawdzony(u) ? u : null; };
  const [obraz, setObraz] = useState<string | null>(() => (o ? zPamieci(o) : null));
  useEffect(() => {
    if (!o) { setObraz(null); return; }
    const z = zPamieci(o); setObraz(z); if (z || p.tylkoZPamieci) return;
    let zyje = true;
    stroj3d(o, () => zyje).then(async (u) => { if (zyje && u && (await obrazWidoczny(u)) && zyje) setObraz(u); }).catch(() => undefined);
    return () => { zyje = false; };
  }, [klucz, !!p.tylkoZPamieci]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!obraz) return <StrojSvgPlaski {...p} />;
  const h = (szer * (tylkoKoszulka ? 80 : 150)) / 100;
  return <View style={{ width: szer, height: h }}><Image source={{ uri: obraz }} style={{ width: szer, height: h }} resizeMode="contain" onError={() => { zapomnijSprawdzenie(obraz); setObraz(null); }} /></View>;
}
