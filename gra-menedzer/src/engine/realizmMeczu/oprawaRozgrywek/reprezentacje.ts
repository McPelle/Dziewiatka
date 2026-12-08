// Oprawa transmisji meczu REPREZENTACJI (świat reprezentacji „Obejrzyj”, mecze kadr): tożsamość rozgrywek z logo EDYCJI
// turnieju (engine/naszywkiReprezentacji: logoEdycjiSwiata / logoRozgrywekPZPN — wektor bez tła, z rokiem i gospodarzami),
// barwy wg organizatora (UEFA / FIFA / konfederacje), styl belki wg rangi (towarzyski → eliminacje → turniej finałowy → finał).
// Dawniej mecz kadr wpadał w gałąź „liga” i dostawał belkę PKO BP Ekstraklasy z emblematem ligi podmienionych klubów.
import type { ReprRodzaj, Rozgrywki } from "../../generatorNaszywek/typy";
import { nazwaReprRodzaju } from "../../generatorNaszywek/reprezentacje";
import { logoEdycjiSwiata, logoRozgrywekPZPN } from "../../naszywkiReprezentacji";
import { miesz, rgba } from "./kolory";
import { STYLE } from "./tozsamosc";
import type { PaletaOprawy, TozsamoscRozgrywek } from "./typy";

/** Identyfikacje barwne organizatorów (własne, nie kopie grafik nadawców). */
const PAL: Record<string, PaletaOprawy> = {
  UEFA: { tlo: "#071433", tlo2: "#10275e", akcent: "#38c6f4", akcent2: "#ffffff", tekst: "#ffffff", wynikTlo: "#ffffff", wynikTekst: "#071433", zegarTlo: "#38c6f4", zegarTekst: "#071433", linia: rgba("#38c6f4", 0.6) },
  EURO: { tlo: "#0a0f2e", tlo2: "#1b2470", akcent: "#e7b03a", akcent2: "#5b8cff", tekst: "#ffffff", wynikTlo: "#e7b03a", wynikTekst: "#0a0f2e", zegarTlo: "#ffffff", zegarTekst: "#0a0f2e", linia: rgba("#e7b03a", 0.65) },
  LN: { tlo: "#0b0b14", tlo2: "#20203a", akcent: "#9be15d", akcent2: "#ffffff", tekst: "#ffffff", wynikTlo: "#9be15d", wynikTekst: "#0b0b14", zegarTlo: "#ffffff", zegarTekst: "#0b0b14", linia: rgba("#9be15d", 0.6) },
  FIFA: { tlo: "#08142c", tlo2: "#153063", akcent: "#d9b45a", akcent2: "#43a6ff", tekst: "#ffffff", wynikTlo: "#ffffff", wynikTekst: "#08142c", zegarTlo: "#d9b45a", zegarTekst: "#08142c", linia: rgba("#d9b45a", 0.65) },
  CONMEBOL: { tlo: "#0d1a3a", tlo2: "#173270", akcent: "#f2c230", akcent2: "#ffffff", tekst: "#ffffff", wynikTlo: "#f2c230", wynikTekst: "#0d1a3a", zegarTlo: "#ffffff", zegarTekst: "#0d1a3a", linia: rgba("#f2c230", 0.6) },
  CAF: { tlo: "#1b1206", tlo2: "#3b2a0c", akcent: "#f0a31b", akcent2: "#36b37e", tekst: "#ffffff", wynikTlo: "#f0a31b", wynikTekst: "#1b1206", zegarTlo: "#36b37e", zegarTekst: "#ffffff", linia: rgba("#f0a31b", 0.6) },
  AFC: { tlo: "#0d1d2e", tlo2: "#14385a", akcent: "#2bb3e8", akcent2: "#e8c547", tekst: "#ffffff", wynikTlo: "#ffffff", wynikTekst: "#0d1d2e", zegarTlo: "#2bb3e8", zegarTekst: "#0d1d2e", linia: rgba("#2bb3e8", 0.6) },
  CONCACAF: { tlo: "#101418", tlo2: "#28313a", akcent: "#e63946", akcent2: "#ffffff", tekst: "#ffffff", wynikTlo: "#e63946", wynikTekst: "#ffffff", zegarTlo: "#ffffff", zegarTekst: "#101418", linia: rgba("#e63946", 0.6) },
  OFC: { tlo: "#06222b", tlo2: "#0b4552", akcent: "#2ec4b6", akcent2: "#ffffff", tekst: "#ffffff", wynikTlo: "#ffffff", wynikTekst: "#06222b", zegarTlo: "#2ec4b6", zegarTekst: "#06222b", linia: rgba("#2ec4b6", 0.6) },
  TOW: { tlo: "#1a1f2b", tlo2: "#2c3447", akcent: "#d4202c", akcent2: "#ffffff", tekst: "#ffffff", wynikTlo: "#ffffff", wynikTekst: "#1a1f2b", zegarTlo: "#d4202c", zegarTekst: "#ffffff", linia: rgba("#d4202c", 0.55) },
};

const TURNIEJ = new Set<ReprRodzaj>(["turniejME", "turniej", "turniejMS", "turniejU21", "turniejU19", "turniejU17", "msU20", "msU17", "kontynentalny", "olimpijski", "ligaNarodowFinaly"]);
const FIFA = (r: ReprRodzaj) => r === "turniejMS" || r === "eliminacjeMS" || r === "msU20" || r === "msU17" || r === "olimpijski";

/** Paleta wg organizatora i rozgrywek. */
function paletaR(repr: ReprRodzaj, konf?: string): PaletaOprawy {
  if (repr === "towarzyski") return PAL.TOW;
  if (repr === "kontynentalny" || repr === "eliminacjeKontynentalne") return PAL[konf ?? ""] ?? PAL.FIFA;
  if (FIFA(repr) && repr !== "eliminacjeMS") return PAL.FIFA;
  if (repr === "ligaNarodow" || repr === "ligaNarodowFinaly") return PAL.LN;
  if (repr === "turniejME" || repr === "turniej") return PAL.EURO;
  if (repr === "eliminacjeMS" && konf && konf !== "UEFA") return PAL[konf] ?? PAL.FIFA;
  return PAL.UEFA;
}

/** Kontekst edycji ze świata reprezentacji (MeczSwiata3D) — przekazany przez ustawKontekstReprezentacji. */
export interface EdycjaOprawy { id: string; def?: string; skrot?: string; konf?: string; kat?: string; rok: number; nazwa?: string; gosp?: string[] }

/** Logo edycji rozgrywek meczu: najpierw edycja świata (rok + gospodarze), potem rozgrywki kadr PZPN; null — towarzyski bez logo. */
export function logoOprawyReprezentacji(s: Parameters<typeof logoRozgrywekPZPN>[0], r: Pick<Rozgrywki, "repr" | "kat" | "rok" | "skrot" | "konf">, e?: EdycjaOprawy): { uri: string; prop: number } | null {
  const repr = r.repr ?? "towarzyski";
  try {
    const o = e ? logoEdycjiSwiata(s, e, repr, r.skrot ?? e.skrot, r.konf ?? e.konf) : logoRozgrywekPZPN(s, repr, r.rok, r.kat);
    return o ? { uri: o.uri, prop: o.prop } : null;
  } catch { return null; }
}

const wers = (t: string) => t.toUpperCase().replace(/\s+/g, " ").trim();

/** Tożsamość meczu reprezentacji (belka, plansza otwarcia, przerywniki). `faza` — część nazwy meczu po „ — ” (np. „Grupa A — 2. kolejka”). */
export function tozsamoscReprezentacji(r: Pick<Rozgrywki, "repr" | "kat" | "rok" | "skrot" | "konf" | "nazwa" | "organizator">, logo: { uri: string; prop: number } | null, faza = ""): TozsamoscRozgrywek {
  const repr = r.repr ?? "towarzyski";
  const tur = TURNIEJ.has(repr), tow = repr === "towarzyski";
  const [pierwsza, ...reszta] = (r.nazwa ?? "").split(" — ");
  const nazwa = tow ? "Mecz towarzyski" : (pierwsza || nazwaReprRodzaju(repr)).trim();
  const etap = (faza || reszta.join(" — ")).trim();
  const final = /^fina[łl]/i.test(etap) && !/^fina[łl]y/i.test(etap);
  const kat = r.kat && r.kat !== "A" ? ` ${r.kat.replace(/^U(\d+)/, "U-$1")}` : "";
  const p0 = paletaR(repr, r.konf);
  const paleta = final ? { ...p0, akcent2: "#f2c14e", zegarTlo: "#f2c14e", zegarTekst: p0.tlo } : !tur && !tow ? { ...p0, tlo: miesz(p0.tlo, "#1a1f2a", 0.25) } : p0;
  const znak = etap && !/^towarzysk/i.test(etap) ? wers(etap) : tow ? "MECZ TOWARZYSKI" : tur ? "TURNIEJ FINAŁOWY" : wers(nazwaReprRodzaju(repr));
  return {
    klucz: `repr:${repr}:${r.kat ?? "A"}:${r.rok ?? ""}:${r.skrot ?? ""}`, rodzaj: "reprezentacja", nazwa: `${nazwa}${kat && !nazwa.includes(kat.trim()) ? kat : ""}`, krotka: wers(nazwa), znak,
    organizator: r.organizator === "FIFA" ? "FIFA" : r.konf && r.konf !== "UEFA" ? r.konf : "UEFA",
    logo: null, logoObraz: logo ?? undefined, paleta, zrodloBarw: "identyfikacja",
    styl: final ? STYLE.uefaFinal : tur ? STYLE.uefa : tow ? { ...STYLE.pp, logo: logo ? "male" : "brak" } : STYLE.uefaElim,
    uroczystosc: final ? 3 : tur ? 2 : tow ? 0 : 1,
    motyw: tow ? "mecz towarzyski kadr" : tur ? `${nazwa}${r.rok ? ` ${r.rok}` : ""} — turniej finałowy` : `${nazwa} — mecz o punkty`, poziom: 1,
  };
}
