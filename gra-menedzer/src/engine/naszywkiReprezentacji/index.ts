// Naszywki reprezentacji — wszystkie rozgrywki świata, każda reprezentacja (U-15 → A, kobiety), logo i naszywki edycji
// (prawdziwe dla bieżących, generowane dla przyszłych: gospodarze, rok, motyw kraju). README: scripts/naszywki-reprezentacji/README.md.
// API:
//  • rozgrywkiDla(kat, konf) — wszystkie rozgrywki kadry (chipy podglądu strojów);
//  • wpisDlaRozgrywek(r) — wpis katalogu dla meczu; uzupelnijNaszywkiReprezentacji — hak generatora naszywek;
//  • obrazNaszywkiReprezentacji(emblemat) — obraz (SVG, bez tła) dla naszywkiObraz.obrazEmblematu;
//  • obrazEdycji / logoEdycji / logoEdycjiSwiata / logoRozgrywekPZPN — logo edycji na ekrany.
import type { Emblemat, ReprRodzaj } from "../generatorNaszywek/typy";
import type { StanGry } from "../types";
import { KAMPANIE_TEKST, wpis, wpisDlaRozgrywek } from "./dobor";
import { gospodarzeR, logoEdycji, obrazEdycji, rokEdycji, type ObrazR } from "./edycja";
import { KATALOG as KATALOG_, katR, type RozgrywkaR } from "./katalog";
import { numerMaskotki, tozsamoscEdycji, type Maskotka, type TozsamoscEdycji } from "./tozsamosc";
import { rokCyklu } from "../gospodarzeTurniejow/regionalne";
import { rysujMaskotke, type RysunekMaskotki } from "./maskotka";

export { KATALOG, PO_KLUCZU, ROZGRYWKI_MECZOWE, KATEGORIE_WSZYSTKIE, KONFEDERACJE_R, rozgrywkiDla, katR, type RozgrywkaR, type KatR } from "./katalog";
export { wpisDlaRozgrywek, uzupelnijNaszywkiReprezentacji, wpisZastepczy, KAMPANIE_TEKST } from "./dobor";
export { obrazEdycji, logoEdycji, gospodarzeR, rokEdycji, type ObrazR, type OpisEdycji } from "./edycja";
export { rysuj } from "./rysunek";
export { LOGA_OFICJALNE, logoOficjalne, rejestrujLogaOficjalne, type LogoOficjalne } from "./oficjalne";

type Odznaka = Extract<Emblemat, { typ: "odznaka" }> & { klucz?: string; gosp?: string[]; kat?: string };
const WZOR_REPR: Partial<Record<Odznaka["wzor"], ReprRodzaj>> = {
  ln: "ligaNarodow", lnFinaly: "ligaNarodowFinaly", elEuro: "eliminacjeME", euro: "turniejME", elMs: "eliminacjeMS", ms: "turniejMS",
  elU21: "eliminacjeU21", u21: "turniejU21", elU19: "eliminacjeU19", u19: "turniejU19", elU17: "eliminacjeU17", u17: "turniejU17",
  msU20: "msU20", msU17: "msU17", olimpijski: "olimpijski", kontynentalny: "kontynentalny", elKontynentalny: "eliminacjeKontynentalne",
};

/** Obraz naszywki reprezentacji (odznaka rozgrywek z kluczem edycji, odznaka reprezentacji bez klucza, kampanie) albo null. */
export function obrazNaszywkiReprezentacji(e: Emblemat): (ObrazR & { pole: true }) | null {
  let o: ObrazR | null = null;
  if (e.typ === "tekst") { const k = KAMPANIE_TEKST[e.tekst.trim().toUpperCase()]; if (k) o = obrazEdycji({ klucz: k }); }
  else if (e.typ === "odznaka") {
    const x = e as Odznaka;
    if (x.klucz && wpis(x.klucz)) o = obrazEdycji({ klucz: x.klucz, rok: x.rok, gosp: x.gosp, kat: x.kat, wariant: x.wariant === "obronca" ? "obronca" : undefined }, "naszywka", wpis(x.klucz));
    else if (x.wzor === "mistrzSwiata") o = obrazEdycji({ klucz: "fifa:mistrz", rok: x.rok });
    else if (x.wzor === "zwyciezcaEuro") o = obrazEdycji({ klucz: "uefa:zwyciezcaEuro", rok: x.rok });
    else if (WZOR_REPR[x.wzor]) {
      // odznaka bez klucza (podglądy, stare ścieżki): wpis z rodzaju, gospodarze z generatora (ziarno stałe)
      const w = wpisDlaRozgrywek({ repr: WZOR_REPR[x.wzor], skrot: x.podpis, konf: x.konf, kat: x.kat }, x.wariant);
      o = obrazEdycji({ klucz: w.klucz, rok: x.rok, gosp: gospodarzeR(w, x.rok), kat: x.kat, wariant: x.wariant === "obronca" ? "obronca" : undefined }, "naszywka", w);
    }
  }
  return o ? { ...o, pole: true } : null;
}

/** Logo edycji świata reprezentacji (Edycja z generatorSwiataReprezentacji: id, def, skrót, konf, kat, rok). */
export function logoEdycjiSwiata(s: Partial<StanGry> | undefined, e: { id: string; def?: string; skrot?: string; konf?: string; kat?: string; rok: number; nazwa?: string; gosp?: string[] }, repr: ReprRodzaj, skrot?: string, konf?: string): ObrazR | null {
  const w = wpisDlaRozgrywek({ repr, skrot: skrot ?? e.skrot, konf: konf ?? e.konf, kat: e.kat, nazwa: e.nazwa });
  const kat = katR(e.kat);
  const g = gospodarzeR(w, e.rok, s);
  return obrazEdycji({ klucz: w.klucz, rok: e.rok, gosp: g.length ? g : w.cykl ? e.gosp ?? [] : [], kat }, "logo", w);
}
/** Logo rozgrywek kadr PZPN (RodzajR generatora reprezentacji) w danym roku edycji. */
export function logoRozgrywekPZPN(s: Partial<StanGry> | undefined, repr: ReprRodzaj, rok: number | undefined, kat?: string): ObrazR | null {
  const w = wpisDlaRozgrywek({ repr, kat, konf: "UEFA" });
  const r = rok ?? (w.cykl ? rokEdycji(w.cykl, new Date(), w.typ === "eliminacje") : undefined);
  return logoEdycji(s, w.klucz, r, katR(kat));
}

/** Logo edycji z cyklu gospodarzy (engine/gospodarzeTurniejow: „ms”, „euro”, „pna”…) i znanych gospodarzy — zakładka Gospodarze. */
export function logoCyklu(k: string, rok: number, gosp: string[]): ObrazR | null {
  const w = KATALOG_.find((x) => x.cykl === k && (x.typ === "turniej" || x.typ === "finaly"));
  return w ? obrazEdycji({ klucz: w.klucz, rok, gosp, kat: w.kat[0] }, "logo", w) : null;
}

// ——— TOŻSAMOŚĆ EDYCJI (#1162 E): logo + naszywka na rękaw + maskotki + hasło + obrońca tytułu (ekrany turnieju) ———
export { maMaskotke, tozsamoscEdycji, tozWizualna, obroncaTytulu, HASLA_PRAWDZIWE, type TozsamoscEdycji, type Maskotka, type TozWizualna, type Wzor } from "./tozsamosc";
export { rysujMaskotke, type RysunekMaskotki } from "./maskotka";
export interface PelnaEdycja {
  wpis: RozgrywkaR; rok: number; gosp: string[];
  /** pełne logo (ekrany) i naszywka (rękaw — tylko turniej finałowy; eliminacje mają własną odznakę) */ logo: ObrazR | null; naszywka: ObrazR | null;
  /** true — projekt gry (edycja bez prawdziwego logo) */ generowana: boolean;
  toz: TozsamoscEdycji;
  maskotki: (Maskotka & { obraz: RysunekMaskotki })[];
}
/** Pełna tożsamość edycji turnieju z cyklu gospodarzy (zakładka Gospodarze, ekran turnieju). Null — cykl bez wpisu katalogu. */
export function pelnaEdycjaCyklu(s: Partial<StanGry> | undefined, k: string, rok: number, gosp?: string[]): PelnaEdycja | null {
  const w = KATALOG_.find((x) => x.cykl === k && (x.typ === "turniej" || x.typ === "finaly")); if (!w) return null;
  return pelna(s, w, rok, gosp ?? gospodarzeR(w, rok, s));
}
/** Pełna tożsamość edycji świata reprezentacji (Edycja z generatorSwiataReprezentacji). */
export function pelnaEdycjaSwiata(s: Partial<StanGry> | undefined, e: { id: string; skrot?: string; konf?: string; kat?: string; rok: number; nazwa?: string; gosp?: string[] }, repr: ReprRodzaj, skrot?: string, konf?: string): PelnaEdycja | null {
  const w = wpisDlaRozgrywek({ repr, skrot: skrot ?? e.skrot, konf: konf ?? e.konf, kat: e.kat, nazwa: e.nazwa });
  if (w.typ === "towarzyski") return null;
  const g = gospodarzeR(w, e.rok, s);
  return pelna(s, w, e.rok, g.length ? g : e.gosp ?? []);
}
/** Pełna edycja dla wpisu katalogu (testy, arkusze). */
export const pelnaEdycjaWpisu = (s: Partial<StanGry> | undefined, w: RozgrywkaR, rok: number, gosp: string[]) => pelna(s, w, rok, gosp);
/** Pełna edycja po kluczu katalogu (kobiety, młodzież, futsal, plaża — katalogDodatkowy.ts). */
export function pelnaEdycjaKlucza(s: Partial<StanGry> | undefined, klucz: string, rok: number): PelnaEdycja | null {
  const w = KATALOG_.find((x) => x.klucz === klucz); return w ? pelna(s, w, rok, gospodarzeR(w, rok, s)) : null;
}
/** Turnieje katalogu dodatkowego w latach (zakładka Gospodarze): gospodarz ogłoszony z góry albo dwa lata przed edycją (coroczne — rok). */
export interface EdycjaDod { klucz: string; wpis: RozgrywkaR; rok: number; kraje: string[]; data: string; znany: boolean }
export function edycjeDodatkowe(s: Partial<StanGry> | undefined, od: number, doR: number): EdycjaDod[] {
  const out: EdycjaDod[] = [];
  for (const w of KATALOG_) { const c = w.cyklD; if (!c || w.typ !== "turniej") continue;
    for (let rok = od; rok <= doR; rok++) if (rokCyklu(c, rok)) { const znany = !!c.znane?.[rok]; out.push({ klucz: w.klucz, wpis: w, rok, kraje: gospodarzeR(w, rok, s), znany, data: znany ? "2026-06-30" : `${rok - (c.co === 1 ? 1 : 2)}-09-30` }); }
  }
  return out.sort((a, b) => a.rok - b.rok);
}
function pelna(s: Partial<StanGry> | undefined, w: RozgrywkaR, rok: number, gosp: string[]): PelnaEdycja {
  const kat = w.kat[0];
  const logo = obrazEdycji({ klucz: w.klucz, rok, gosp, kat }, "logo", w), naszywka = obrazEdycji({ klucz: w.klucz, rok, gosp, kat }, "naszywka", w);
  const generowana = !(logo?.real ?? false);
  const toz = tozsamoscEdycji(w, rok, gosp, generowana, s);
  const nr = numerMaskotki(rok);
  return { wpis: w, rok, gosp, logo, naszywka, generowana, toz, maskotki: toz.maskotki.map((m) => ({ ...m, obraz: rysujMaskotke(m, toz.paleta, nr) })) };
}
