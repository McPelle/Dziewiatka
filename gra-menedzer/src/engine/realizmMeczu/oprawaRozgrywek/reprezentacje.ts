// Oprawa transmisji meczu REPREZENTACJI (świat reprezentacji „Obejrzyj”, mecze kadr): tożsamość rozgrywek z logo EDYCJI
// turnieju (engine/naszywkiReprezentacji: logoEdycjiSwiata / logoRozgrywekPZPN — wektor bez tła, z rokiem i gospodarzami),
// barwy wg organizatora (UEFA / FIFA / konfederacje), styl belki wg rangi (towarzyski → eliminacje → turniej finałowy → finał).
// Dawniej mecz kadr wpadał w gałąź „liga” i dostawał belkę PKO BP Ekstraklasy z emblematem ligi podmienionych klubów.
import type { ReprRodzaj, Rozgrywki } from "../../generatorNaszywek/typy";
import { nazwaReprRodzaju } from "../../generatorNaszywek/reprezentacje";
import { logoEdycjiSwiata, logoRozgrywekPZPN } from "../../naszywkiReprezentacji";
import { czytelna, kontrast, luminancja, miesz, napisNa, paletaZBarw, rgba } from "./kolory";
import { wpisDlaRozgrywek } from "../../naszywkiReprezentacji";
import { STYLE } from "./tozsamosc";
import type { PaletaOprawy, TozsamoscRozgrywek } from "./typy";

// 1.11.2: barwy z ZBADANEGO katalogu rozgrywek kadr (engine/naszywkiReprezentacji/katalog: barwy organizatora każdej rozgrywki
// — UEFA EURO, European Qualifiers, Liga Narodów, MŚ, U-21…, CONMEBOL, CAF, AFC, CONCACAF, OFC), nie z ogólnego wzoru organizatora.
const TURNIEJ = new Set<ReprRodzaj>(["turniejME", "turniej", "turniejMS", "turniejU21", "turniejU19", "turniejU17", "msU20", "msU17", "kontynentalny", "olimpijski", "ligaNarodowFinaly"]);

/** Paleta z barw wpisu katalogu: tło — najciemniejsza barwa identyfikacji (przyciemniona, gdy jasna), akcent — najbardziej
 *  kontrastowa z pozostałych, akcent2 — trzecia. */
function paletaR(barwy: string[]): PaletaOprawy {
  const pos = [...barwy].sort((x, y) => luminancja(x) - luminancja(y));
  const tlo0 = pos[0], tlo = luminancja(tlo0) > 0.08 ? miesz(tlo0, "#05070d", 0.45) : tlo0;
  const reszta = barwy.filter((c) => c !== tlo0).sort((x, y) => kontrast(y, tlo) - kontrast(x, tlo));
  const akcent = czytelna(reszta[0] ?? "#ffffff", tlo, 3), akcent2 = reszta[1] ?? "#ffffff";
  const p = paletaZBarw(tlo0, reszta[0]);
  return { ...p, tlo, tlo2: miesz(tlo0, "#05070d", 0.2), akcent, akcent2, zegarTlo: akcent, zegarTekst: napisNa(akcent), linia: rgba(akcent, 0.6) };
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
  let w: ReturnType<typeof wpisDlaRozgrywek> | undefined; try { w = wpisDlaRozgrywek(r); } catch { w = undefined; }
  const barwy = w?.barwy ? [...w.barwy] : ["#1a1f2b", "#ffffff", "#d4202c"];
  const paleta = paletaR(barwy);
  const znak = etap && !/^towarzysk/i.test(etap) ? wers(etap) : tow ? "MECZ TOWARZYSKI" : tur ? "TURNIEJ FINAŁOWY" : wers(nazwaReprRodzaju(repr));
  const pelna = `${nazwa}${kat && !nazwa.includes(kat.trim()) ? kat : ""}`;
  return {
    barwyZrodla: barwy, zrodloDanych: w ? `katalogR:${w.klucz}` : "brak", nazwaStadion: wers(pelna),
    kadra: { repr, kat: r.kat, konf: r.konf, skrot: r.skrot, etap },
    klucz: `repr:${repr}:${r.kat ?? "A"}:${r.rok ?? ""}:${r.skrot ?? ""}`, rodzaj: "reprezentacja", nazwa: pelna, krotka: wers(nazwa), znak,
    organizator: r.organizator === "FIFA" ? "FIFA" : r.konf && r.konf !== "UEFA" ? r.konf : "UEFA",
    logo: null, logoObraz: logo ?? undefined, paleta, zrodloBarw: "identyfikacja",
    styl: final ? STYLE.uefaFinal : tur ? STYLE.uefa : tow ? { ...STYLE.pp, logo: logo ? "male" : "brak" } : STYLE.uefaElim,
    uroczystosc: final ? 3 : tur ? 2 : tow ? 0 : 1,
    motyw: tow ? "mecz towarzyski kadr" : tur ? `${nazwa}${r.rok ? ` ${r.rok}` : ""} — turniej finałowy` : `${nazwa} — mecz o punkty`, poziom: 1,
  };
}
