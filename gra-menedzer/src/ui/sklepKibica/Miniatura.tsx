// Miniatury produktów sklepu kibica. Koszulki: istniejący renderer stroju (StrojSvg → strój 3D z herbem, sponsorami,
// naszywkami ligi i edycjami; wektor tylko bez WebGL). Szaliki: rysunek szalika ze sklepu (SzalikPodglad).
// Pozostałe gadżety — proste wektorowe sylwetki w barwach klubu z herbem (nie ma dla nich odpowiednika 3D).
import type { ReactNode } from "react";
import { View } from "react-native";
import Svg, { Circle, Ellipse, G, Path, Rect } from "react-native-svg";
import type { Klub, StanGry } from "../../engine/types";
import type { SzablonProduktu, ProduktDynamiczny } from "../../engine/sklepKibica";
import { kity, type Kit } from "../strojeDane";
import { StrojSvg } from "../StrojSvg";
import { Herb, uriHerbu } from "../Herb";
import { sponsorzyStroju } from "../sponsorzyStroju";
import { strojMeczu } from "../naszywkiObraz";
import { SzalikPodglad } from "../Sklep";
import { barwyKlubu } from "../barwy";
import type { EdycjaProjektu } from "../three/wzorStroju";

const jasny = (hex: string) => { const n = hex.replace("#", ""); if (n.length < 6) return true; const r = parseInt(n.slice(0, 2), 16), g = parseInt(n.slice(2, 4), 16), b = parseInt(n.slice(4, 6), 16); return (r * 299 + g * 587 + b * 114) / 1000 > 150; };

/** Komplet do podglądu produktu-koszulki. */
export function kitProduktu(klub: Klub, sz: SzablonProduktu): { kit: Kit; bramkarz: boolean } {
  const k = kity(klub);
  const r = sz.koszulka;
  if (r === "br") return { kit: k.bramkarz[0] ?? k.pole[0], bramkarz: true };
  if (r === "wyj") return { kit: k.pole[1] ?? k.pole[0], bramkarz: false };
  if (r === "trzeci") return { kit: k.pole[2] ?? k.pole[1] ?? k.pole[0], bramkarz: false };
  if (r === "retro") return { kit: { ...k.pole[0], wzor: "jednolity", wzorSvg: undefined, kolnierz: "polo", nazwa: "Retro" }, bramkarz: false };
  if (r === "treningowa") { const b = k.pole[0]; return { kit: { ...b, baza: b.dodatek === "#ffffff" ? "#1b2533" : b.dodatek, dodatek: b.baza, wzor: "rekaw", wzorSvg: undefined, nazwa: "Treningowa" }, bramkarz: false }; }
  if (r === "kibica") { const b = k.pole[0]; return { kit: { ...b, wzor: "jednolity", wzorSvg: undefined, kolnierz: "okragly", nazwa: "Kibica" }, bramkarz: false }; }
  return { kit: k.pole[0], bramkarz: false };
}

export function Miniatura({ s, klub, sz, szer = 64, tyl, nazwisko, numer, duza }: { s: StanGry; klub: Klub; sz: SzablonProduktu; szer?: number; tyl?: boolean; nazwisko?: string; numer?: number; duza?: boolean }) {
  const [b1, b2] = klub.barwyWlasne ?? barwyKlubu(klub.nazwa);
  const dyn = sz as ProduktDynamiczny;
  if (sz.koszulka || sz.id === "minikit" || sz.id === "body") {
    const { kit, bramkarz } = kitProduktu(klub, sz);
    const replika = sz.koszulka !== "kibica" && sz.koszulka !== "treningowa" && sz.koszulka !== "retro";
    let naszywki; try { naszywki = replika ? strojMeczu(s, null, klub.id, { bezEdycji: true }).projekt : undefined; } catch { naszywki = undefined; }
    return (
      <View style={{ width: szer, height: szer * (sz.id === "minikit" ? 1.5 : 0.8), alignItems: "center" }}>
        <StrojSvg kit={kit} szer={szer} bramkarz={bramkarz} tylkoKoszulka={sz.id !== "minikit"} tyl={tyl} numer={tyl ? numer ?? 10 : undefined} nazwisko={tyl ? nazwisko : undefined}
          herb={uriHerbu(klub)} sponsorzy={replika ? sponsorzyStroju(s, klub) : undefined} naszywki={naszywki} edycja={dyn.projekt as EdycjaProjektu | undefined}
          podglad360={duza ? { tytul: `${klub.nazwa} — sklep kibica` } : undefined} />
      </View>
    );
  }
  if (sz.kat === "szaliki" || /szal/.test(sz.id)) {
    const p = dyn.szalik ?? { kolor1: b1, kolor2: b2, wzor: sz.id === "szal-letni" ? "gladki" : sz.id.includes("11") ? "polszalik" : "pasy", napis: (sz.id === "szal-letni" ? klub.miasto : klub.skrot || klub.nazwa).toUpperCase() };
    const kol = sz.id.startsWith("ed-11") ? { kolor1: "#ffffff", kolor2: "#d4213d" } : {};
    return <View style={{ width: szer, height: szer * (duza ? 0.4 : 0.8), justifyContent: "center", alignItems: "center", overflow: "hidden" }}><SzalikPodglad p={{ ...p, ...kol, wzor: p.wzor as never, cena: 0 }} szer={duza ? szer * 0.86 : szer * 0.78} /></View>;
  }
  const h = szer, herb = Math.round(szer * 0.3);
  const naHerb = (x: number, y: number, r = herb) => <View style={{ position: "absolute", left: x - r / 2, top: y - r / 2 }}><Herb klub={klub} rozmiar={r} bezPoswiaty /></View>;
  const ksztalt = (): { svg: ReactNode; herbXY?: [number, number, number?] } => {
    const id = sz.id;
    const ciemny = jasny(b1) ? "#1d2a3a" : "#ffffff";
    if (id.startsWith("kubek") || id === "bidon") return { svg: <G><Rect x={22} y={22} width={46} height={58} rx={6} fill={id === "kubek-termo" ? "#2a3442" : b1} /><Path d="M68 34h8a10 10 0 010 20h-8" stroke={b2} strokeWidth={6} fill="none" /><Rect x={22} y={22} width={46} height={8} rx={3} fill={b2} /></G>, herbXY: [45, 52] };
    if (id.startsWith("czapka")) return { svg: <G><Path d="M18 68a32 32 0 0164 0z" fill={id === "czapka-mikolaj" ? "#c8102e" : b1} /><Rect x={14} y={64} width={72} height={14} rx={5} fill={id === "czapka-mikolaj" ? "#ffffff" : b2} />{id !== "czapka-daszek" ? <Circle cx={50} cy={30} r={9} fill={id === "czapka-mikolaj" ? "#ffffff" : b2} /> : <Path d="M50 70h40l-6 8H50z" fill={b2} />}</G>, herbXY: [50, 54] };
    if (id === "flaga" || id === "flaga-auto") return { svg: <G><Rect x={14} y={12} width={4} height={76} fill="#888" /><Rect x={18} y={14} width={66} height={22} fill={b1} /><Rect x={18} y={36} width={66} height={22} fill={b2} /></G>, herbXY: [51, 36] };
    if (id === "proporczyk") return { svg: <G><Path d="M22 14h56v40L50 88 22 54z" fill={b1} stroke={b2} strokeWidth={4} /><Rect x={20} y={10} width={60} height={6} fill={b2} /></G>, herbXY: [50, 42] };
    if (id === "wlepki") return { svg: <G><Rect x={16} y={20} width={50} height={36} rx={6} fill={b1} transform="rotate(-8 41 38)" /><Rect x={34} y={40} width={50} height={36} rx={6} fill={b2} /></G>, herbXY: [59, 58] };
    if (id === "smycz" || id === "brelok" || id === "przypinka" || id === "magnes") return { svg: <G>{id === "smycz" ? <Path d="M30 8v50a20 20 0 0040 0V8" stroke={b1} strokeWidth={9} fill="none" /> : null}<Circle cx={50} cy={id === "smycz" ? 78 : 52} r={id === "smycz" ? 12 : 28} fill={b2} stroke={b1} strokeWidth={4} /></G>, herbXY: [50, id === "smycz" ? 78 : 52, id === "smycz" ? herb * 0.7 : herb] };
    if (id.startsWith("pilka")) return { svg: <G><Circle cx={50} cy={50} r={id === "pilka-mini" ? 26 : 36} fill="#f4f4f4" stroke="#222" strokeWidth={2} /><Path d="M50 36l12 9-5 14H43l-5-14z" fill={b1} /></G>, herbXY: [50, 72, herb * 0.6] };
    if (id === "pluszak") return { svg: <G><Circle cx={50} cy={58} r={28} fill="#b07a45" /><Circle cx={50} cy={34} r={20} fill="#b07a45" /><Circle cx={36} cy={18} r={7} fill="#8a5a30" /><Circle cx={64} cy={18} r={7} fill="#8a5a30" /><Circle cx={44} cy={32} r={2.5} fill="#111" /><Circle cx={56} cy={32} r={2.5} fill="#111" /><Ellipse cx={50} cy={40} rx={5} ry={3.5} fill="#3a2414" /><Rect x={26} y={56} width={48} height={22} rx={6} fill={b1} /></G>, herbXY: [50, 67, herb * 0.6] };
    if (["monografia", "album-kart", "kalendarz", "kalendarz-adw", "plakat", "program", "gazetka", "kolorowanka", "puzzle"].includes(id) || sz.kat === "kolekcje") return { svg: <G><Rect x={20} y={12} width={60} height={76} rx={4} fill={b1} /><Rect x={20} y={12} width={8} height={76} fill={b2} /><Rect x={34} y={70} width={38} height={5} fill={ciemny} opacity={0.7} /></G>, herbXY: [53, 42] };
    if (sz.kat === "vouchery") return { svg: <G><Path d="M10 30h80v12a8 8 0 000 16v12H10V58a8 8 0 000-16z" fill={b1} stroke={b2} strokeWidth={3} /><Rect x={62} y={34} width={2} height={32} fill={b2} /></G>, herbXY: [36, 50] };
    if (id === "cegielka" || id === "los") return { svg: <G><Rect x={14} y={30} width={72} height={40} rx={3} fill={id === "los" ? "#f3e6b0" : "#b5483a"} /><Path d="M14 50h72M50 30v20M32 50v20M68 50v20" stroke="#7a2e24" strokeWidth={2} opacity={id === "los" ? 0 : 1} /></G>, herbXY: [50, 50] };
    if (id === "parasol") return { svg: <G><Path d="M10 50a40 32 0 0180 0z" fill={b1} /><Path d="M30 50a20 32 0 0140 0" fill={b2} /><Path d="M50 50v30a6 6 0 01-12 0" stroke="#333" strokeWidth={3} fill="none" /></G>, herbXY: [50, 36, herb * 0.7] };
    if (id === "plecak" || id === "worek") return { svg: <G><Rect x={24} y={22} width={52} height={64} rx={14} fill={b1} /><Rect x={30} y={56} width={40} height={22} rx={6} fill={b2} /><Path d="M38 22a12 10 0 0124 0" stroke={b2} strokeWidth={4} fill="none" /></G>, herbXY: [50, 42] };
    // odzież i reszta: sylwetka bluzy/koszulki
    return { svg: <G><Path d="M30 16l-16 10 6 18 10-4v44h40V40l10 4 6-18-16-10c-4 6-10 9-20 9s-16-3-20-9z" fill={b1} stroke={b2} strokeWidth={3} />{/bluza|kurtka|dres/.test(id) ? <Path d="M50 25v59" stroke={b2} strokeWidth={2} /> : null}</G>, herbXY: [60, 44, herb * 0.6] };
  };
  const { svg, herbXY } = ksztalt();
  return (
    <View style={{ width: szer, height: h }}>
      <Svg width={szer} height={h} viewBox="0 0 100 100">{svg}</Svg>
      {herbXY ? naHerb((herbXY[0] / 100) * szer, (herbXY[1] / 100) * h, herbXY[2] ?? herb) : null}
    </View>
  );
}
