// Obrazy naszywek i projekt stroju meczowego (2D/3D) z generatorów: generatorNaszywek (naszywki rozgrywek), generatorReklamStroju
// (sponsorzy na koszulce wg regulaminu TEGO meczu) i generatorBrandinguLig (śliniak, mistrz, okolicznościowe).
// Używane w Stroje (podgląd wersji ligowej / pucharowej / UEFA), Mecz3D (projekt drużyny) i portretach.
import { naszywkaMeczu, type Emblemat, type MeczOpis, type Naszywka, type NaszywkiMeczu, type OpcjeNaszywek } from "../engine/generatorNaszywek";
import { reklamyStroju, type ReklamyStroju } from "../engine/generatorReklamStroju";
import type { StanGry } from "../engine/types";
import { zrodloLogoLigi, zrodloZasobuLigi } from "./LogoLigi";
import { uriLogo } from "./logoSponsora";
import type { EdycjaProjektu, NaszywkaProjektu, NaszywkiProjektu, OpaskiProjektu } from "./three/wzorStroju";
import { edycjaMeczu, opaskaKapitana, opaskaZalobna, type EdycjaStroju, type Opaska } from "../engine/generatorBrandinguLig/edycje";
import { uriZasobu } from "./uriZasobu";
import { jasnyKolor, kontrastLogo, PLAKIETKA_ZAPAS } from "./kontrastLogo";

const esc = (t: string) => t.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
/** Naszywka tekstowa (RESPECT, 11.11, „100 LAT”, odznaki reprezentacji) jako SVG. */
export function uriNaszywkiTekstowej(tekst: string, tlo: string, kolor: string): { uri: string; prop: number } {
  const w = Math.max(60, 14 + tekst.length * 11), h = 40;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}"><rect width="${w}" height="${h}" rx="6" fill="${tlo}"/><text x="${w / 2}" y="27" text-anchor="middle" font-family="Arial Black,Arial,sans-serif" font-weight="900" font-size="18" fill="${kolor}">${esc(tekst)}</text></svg>`;
  return { uri: "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg), prop: w / h };
}

/** Krótka nazwa rozgrywek na tekstową naszywkę („Klasa B, grupa 3” → „KLASA B”). */
export function skrotLigi(n: string): string {
  return n.replace(/[,(—–].*$/, "").replace(/\s+(grupa|gr\.).*$/i, "").trim().toUpperCase().slice(0, 18);
}

/** Obraz emblematu (uri + proporcja) albo null. */
export function obrazEmblematu(e: Emblemat): { uri: string; prop: number } | null {
  if (e.typ === "tekst") return uriNaszywkiTekstowej(e.tekst, e.tlo, e.kolor);
  if (e.typ === "sponsor") return { uri: uriLogo(e.nazwa, { uklad: "poziomy" }), prop: 2.6 };
  const z = e.typ === "zasob" ? zrodloZasobuLigi(e.klucz) : zrodloLogoLigi(e.nazwaLigi, e.poziom, e.zpn);
  const uri = z ? uriZasobu(z.src) : undefined;
  if (uri && z) return { uri, prop: z.prop };
  // liga bez emblematu w zasobach (np. ogólne „Klasa B” regionu losowego) — tekstowa naszywka z nazwą rozgrywek
  if (e.typ === "liga") return uriNaszywkiTekstowej(skrotLigi(e.nazwaLigi), "#ffffff", "#1d3557");
  return null;
}

/** Naszywka → element projektu 3D (wzorStroju). */
export function naszywkaProjektu(n: Naszywka): NaszywkaProjektu | null {
  const o = obrazEmblematu(n.emblemat); if (!o) return null;
  return { uri: o.uri, prop: Math.max(0.5, Math.min(3.2, o.prop)), ...tloNaszywki(n), promien: n.styl.promien };
}

/** Tło i obwódka naszywki z emblematem ligi: generator kontrastu (scripts/loga-lig/kontrast.py). Emblematy ZPN (konwencja gry) zawsze
 *  dostają plakietkę z generatora; regulaminowe (Ekstraklasa, PP, UEFA) zachowują swoje tło, chyba że logo zlałoby się z nim
 *  (tło jasne vs logo wymagające ciemnego — i odwrotnie). */
export function tloNaszywki(n: Naszywka): { tlo?: string; obwodka: string } {
  const e = n.emblemat;
  if (e.typ !== "liga" && e.typ !== "zasob") return { tlo: n.styl.tlo, obwodka: n.styl.obwodka };
  const z = e.typ === "zasob" ? zrodloZasobuLigi(e.klucz) : zrodloLogoLigi(e.nazwaLigi, e.poziom, e.zpn);
  const k = kontrastLogo(z?.plik, z?.src);
  if (!k) return { tlo: n.styl.tlo ?? PLAKIETKA_ZAPAS.tlo, obwodka: n.styl.obwodka };
  if (e.typ === "zasob" && jasnyKolor(n.styl.tlo) === k.jasne) return { tlo: n.styl.tlo, obwodka: n.styl.obwodka };
  return { tlo: k.tlo, obwodka: k.jasne ? n.styl.obwodka : "#c0c6d0" };
}

/** Zestaw naszywek meczu → układ na koszulce (prawy rękaw: góra→dół; lewy; śliniak; plecy nad nazwiskiem; nad herbem). */
export function naszywkiProjektu(nm: NaszywkiMeczu): NaszywkiProjektu {
  const w: NaszywkiProjektu = { prawy: [], lewy: [], nadHerbem: [] };
  let glowna: NaszywkaProjektu | null = null;
  for (const n of nm.naszywki) {
    const p = naszywkaProjektu(n); if (!p) continue;
    // prawy rękaw: DOKŁADNIE jedna naszywka rozgrywek (pierwsza wygrywa); pod nią tylko inny znak (kampania UEFA), nigdy duplikat
    if (n.miejsce === "rekawPrawy") { if (!glowna) { glowna = p; w.prawy.unshift(p); } }
    else if (n.miejsce === "rekawPrawyPod") { if (!w.prawy.some((x) => x.uri === p.uri) && w.prawy.length < 2) w.prawy.push(p); }
    else if (n.miejsce === "rekawLewy") w.lewy.push(p); else if (n.miejsce === "sliniak") w.sliniak = p;
    else if (n.miejsce === "plecyNadNazwiskiem") w.plecy = p; else w.nadHerbem.push(p);
  }
  return w;
}

type StanUI = Pick<StanGry, "ligi" | "kluby" | "sezon" | "mojKlub"> & { sponsorzy?: StanGry["sponsorzy"]; trofeaKlubow?: StanGry["trofeaKlubow"] };

export interface OpcjeStrojuMeczu extends OpcjeNaszywek {
  /** komplet meczu (barwy do edycji okolicznościowej i liczenia kolorów) */ kit?: { baza: string; dodatek: string; wzor?: string };
  /** nazwa derbów (engine/derby.ts → jestDerby) */ derby?: string | null;
  uSiebie?: boolean;
  /** powód żałoby (np. „pamięć zmarłego kibica”) → czarne opaski całej drużyny */ zaloba?: string | null;
  /** bez edycji okolicznościowej (podgląd zwykłego kompletu) */ bezEdycji?: boolean;
}
export interface StrojMeczu {
  naszywki: NaszywkiMeczu; projekt: NaszywkiProjektu; reklamy: ReklamyStroju;
  edycja: EdycjaStroju | null; edycjaProjektu?: EdycjaProjektu;
  kapitan: Opaska; zaloba: Opaska | null;
  /** opaski do projektu: zawodnik (kapitan = true → opaska kapitańska) */ opaski: (kapitan: boolean) => OpaskiProjektu | undefined;
}

/** Wszystko do stroju klubu w meczu: naszywki (silnik + obrazy), reklamy (sponsorzy wg regulaminu), edycja okolicznościowa
 *  (jubileusz, derby, 11.11, retro, charytatywna, „różowa”) i opaski (kapitan wg rozgrywek, żałoba). */
export function strojMeczu(s: StanUI, mecz: MeczOpis, klubId: string, o: OpcjeStrojuMeczu = {}): StrojMeczu {
  const naszywki = naszywkaMeczu(s, mecz, klubId, o);
  const r = naszywki.rozgrywki;
  const edycja = o.bezEdycji ? null : edycjaMeczu(s as never, r, klubId, { derby: o.derby, data: o.data, u_siebie: o.uSiebie, barwy: o.kit ? [o.kit.baza, o.kit.dodatek] : undefined, wzor: o.kit?.wzor });
  const kapitan = opaskaKapitana(r, { data: o.data, barwy: o.kit ? [o.kit.baza, o.kit.dodatek] : undefined });
  const zaloba = opaskaZalobna(o.zaloba);
  return {
    naszywki, projekt: naszywkiProjektu(naszywki), reklamy: reklamyStroju(s, mecz, klubId), edycja, edycjaProjektu: edycja?.projekt as EdycjaProjektu | undefined, kapitan, zaloba,
    opaski: (kap) => (kap || zaloba ? { kapitan: kap ? { kolor: kapitan.kolor, napis: kapitan.napis, obwodka: kapitan.obwodka } : undefined, zaloba: !!zaloba } : undefined),
  };
}
