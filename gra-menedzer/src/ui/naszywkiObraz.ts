// Obrazy naszywek i projekt stroju meczowego (2D/3D) z generatorów: generatorNaszywek (naszywki rozgrywek), generatorReklamStroju
// (sponsorzy na koszulce wg regulaminu TEGO meczu) i generatorBrandinguLig (śliniak, mistrz, okolicznościowe).
// Używane w Stroje (podgląd wersji ligowej / pucharowej / UEFA), Mecz3D (projekt drużyny) i portretach.
import { naszywkaMeczu, type Emblemat, type MeczOpis, type Naszywka, type NaszywkiMeczu, type OpcjeNaszywek } from "../engine/generatorNaszywek";
import { reklamyStroju, type ReklamyStroju } from "../engine/generatorReklamStroju";
import type { StanGry } from "../engine/types";
import { zrodloLogoLigi, zrodloZasobuLigi } from "./LogoLigi";
import { uriLogo } from "./logoSponsora";
import type { NaszywkaProjektu, NaszywkiProjektu } from "./three/wzorStroju";
import { uriZasobu } from "./uriZasobu";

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
  return { uri: o.uri, prop: Math.max(0.5, Math.min(3.2, o.prop)), tlo: n.styl.tlo, obwodka: n.styl.obwodka, promien: n.styl.promien };
}

/** Zestaw naszywek meczu → układ na koszulce (prawy rękaw: góra→dół; lewy; śliniak; plecy nad nazwiskiem; nad herbem). */
export function naszywkiProjektu(nm: NaszywkiMeczu): NaszywkiProjektu {
  const w: NaszywkiProjektu = { prawy: [], lewy: [], nadHerbem: [] };
  for (const n of nm.naszywki) {
    const p = naszywkaProjektu(n); if (!p) continue;
    if (n.miejsce === "rekawPrawy") w.prawy.unshift(p); else if (n.miejsce === "rekawPrawyPod") w.prawy.push(p);
    else if (n.miejsce === "rekawLewy") w.lewy.push(p); else if (n.miejsce === "sliniak") w.sliniak = p;
    else if (n.miejsce === "plecyNadNazwiskiem") w.plecy = p; else w.nadHerbem.push(p);
  }
  return w;
}

type StanUI = Pick<StanGry, "ligi" | "kluby" | "sezon" | "mojKlub"> & { sponsorzy?: StanGry["sponsorzy"]; trofeaKlubow?: StanGry["trofeaKlubow"] };

/** Wszystko do stroju klubu w meczu: naszywki (silnik + obrazy) i reklamy (sponsorzy wg regulaminu). */
export function strojMeczu(s: StanUI, mecz: MeczOpis, klubId: string, o: OpcjeNaszywek = {}): { naszywki: NaszywkiMeczu; projekt: NaszywkiProjektu; reklamy: ReklamyStroju } {
  const naszywki = naszywkaMeczu(s, mecz, klubId, o);
  return { naszywki, projekt: naszywkiProjektu(naszywki), reklamy: reklamyStroju(s, mecz, klubId) };
}
