// PIŁKA MECZU wg ROZGRYWEK (łatka 1.11.2) — wynika z tej samej tożsamości rozgrywek co oprawa (engine/realizmMeczu/oprawaRozgrywek:
// tozsamoscMeczu), więc kariera menedżera i kariera zawodnika (także mecze kadr w „Obejrzyj” świata reprezentacji) widzą tę samą
// piłkę: scena 3D (Mecz3D), postument przy tunelu (oprawaStadionu3d), zdjęcia (zdjecie/scena3d), podgląd i relacja (pogodaLive).
// Czysty TypeScript, deterministyczny: (rozgrywki, faza, gospodarz) → zawsze ta sama piłka.
import { szczebelLigi, type Szczebel } from "../obsadaSedziowska";
import { ZPN } from "../zpn";
import type { TozsamoscRozgrywek } from "../realizmMeczu/oprawaRozgrywek/typy";
import { BARWY_GOSPODARZA, PILKI, type BarwyPilki, type PewnoscPilki, type PilkaDef, type WzorPilki } from "./katalog";
import type { DnaPilki } from "./dna";
import { markaPilki } from "./marki";
import { pilkaZwiazku } from "./zwiazki";
export { PILKI, type PilkaDef, type WzorPilki, type BarwyPilki, type PewnoscPilki } from "./katalog";
export { PRODUCENT_NA_MARKE, markaPilki, type ProducentPilki } from "./marki";
export { decyzjaPilkiZimowej, czyPilkaZimowa, type DecyzjaPilkiZimowej, type PowodPilkiZimowej, type WarunkiPilkiZimowej } from "./zima";

/** Piłka meczu (UI, 3D). Pola baza/pas1/pas2/szwy — zgodność z dawnym przebarwianiem maski. */
export interface PilkaMeczu {
  /** id wpisu katalogu albo „gospodarz:<marka>” */ id: string;
  /** nazwa do UI: nasza marka + nasz model + rozgrywki (bez prawdziwych producentów) */ nazwa: string;
  marka: { id: string; nazwa: string };
  model: string;
  wzor: WzorPilki;
  barwy: BarwyPilki;
  zimowa: BarwyPilki;
  zimowaProducenta: boolean;
  oficjalna: boolean;
  pewnosc: PewnoscPilki;
  /** geny niepowtarzalnej piłki (PL7); brak — piłka odwzorowana ze zdjęcia */ dna?: DnaPilki;
  napis?: string;
  /** rozmiar przepisowy: 5 — trawa i plaża, 4 — futsal */ rozmiar?: 4 | 5;
  /** znaki na piłce: [znak rozgrywek — ligi, pucharu, podokręgu, edycji; znak związku] — ta sama reguła co naszywka (2.2.0) */ herby?: HerbPilki[];
  baza: string; pas1: string; pas2: string; szwy: string;
}
/** Znak na piłce: nazwa i szczebel dla LogoLigi, gotowy obraz albo znak PZPN (ui/pilkaHerby zamienia go na adres obrazka). */
export type HerbPilki = { nazwa: string; poziom?: number } | { uri: string } | { pzpn: true };

/** Znane prawdziwe piłki lig ZPN (ze znakiem ligi); wszędzie indziej — własna piłka związku (zwiazki.ts). */
export const PILKI_ZPN: { woj: string; szczeble: Szczebel[]; id: string }[] = [
  { woj: "warmińsko-mazurskie", szczeble: ["4liga"], id: "odlamki" },
  { woj: "pomorskie", szczeble: ["4liga"], id: "odlamki" },
  { woj: "dolnośląskie", szczeble: ["4liga"], id: "odlamkiKp" },
  { woj: "kujawsko-pomorskie", szczeble: ["4liga"], id: "odlamkiKp" },
  { woj: "kujawsko-pomorskie", szczeble: ["5liga", "okregowa", "A", "B", "C"], id: "odlamkiNieb" },
  { woj: "małopolskie", szczeble: ["4liga", "5liga"], id: "wiatrak" },
  { woj: "mazowieckie", szczeble: ["okregowa", "A", "B", "C"], id: "cyklonMaz" },
];

/** Kadra meczu (z tożsamości reprezentacji). */
export interface KadraPilki { repr: string; kat?: string; konf?: string; skrot?: string; etap?: string }
export type TozsamoscPilki = Pick<TozsamoscRozgrywek, "klucz" | "rodzaj" | "poziom" | "zpn" | "nazwa"> & Partial<Pick<TozsamoscRozgrywek, "logo" | "logoObraz" | "plikLogo">> & { kadra?: KadraPilki };
export interface GospodarzPilki { nazwa?: string; producent?: string }

const KONF_PILKI: Record<string, string> = { CONMEBOL: "CONMEBOL", CAF: "CAF", AFC: "AFC", CONCACAF: "CONCACAF" };
// półfinały, mecz o 3. miejsce i finał (nie „1/8 finału”, nie „ćwierćfinał”, nie „Finały” LN)
const POZNIEJ = /półfina|o 3\.? miejsce|o trzecie|(^|[\s—-])fina[łl](?![a-ząęóśżźćńy])/i;

/** Półfinały, mecz o 3. miejsce i finał — wersja finałowa piłki. */
export const czyFazaFinalowa = (etap: string) => POZNIEJ.test(etap);

/** Id piłki z katalogu dla rozgrywek (null — piłka gospodarza). */
export function idPilkiRozgrywek(t: TozsamoscPilki): string | null {
  switch (t.rodzaj) {
    case "uefa": { const [u, f] = t.klucz.split(":"); return u === "SUP" ? "spuefa" : u === "LM" ? (f === "final" ? "LMfinal" : "LM") : u === "LE" ? "LE" : "LK"; }
    case "reprezentacja": {
      const k = t.kadra; if (!k) return "neutralna";
      const etap = k.etap ?? "", finalowe = POZNIEJ.test(etap);
      const mlodziez = !!k.kat && k.kat !== "A";
      switch (k.repr) {
        case "ligaNarodow": case "ligaNarodowFinaly": return "LN";
        case "eliminacjeME": return "LNel";
        case "eliminacjeMS": return !k.konf || k.konf === "UEFA" ? "LNel" : KONF_PILKI[k.konf] ?? "neutralna";
        case "turniejME": case "turniej": return finalowe ? "EUROfinal" : "EURO";
        case "turniejMS": return finalowe ? "MSfinal" : "MS";
        case "kontynentalny": case "eliminacjeKontynentalne": return !mlodziez && k.konf && KONF_PILKI[k.konf] ? KONF_PILKI[k.konf] : "neutralna";
        case "towarzyski": return null; // piłka gospodarza (federacja gospodarza)
        default: return "mlodziez"; // U-21/U-19/U-17 UEFA, MŚ U-20/U-17, turniej olimpijski: dostawca znany, wzór edycji
      }
    }
    case "liga": case "baraz": {
      const sz = szczebelLigi(t.klucz.replace(/^(liga|baraz):/, "").replace(/@.*$/, ""), t.poziom);
      if (sz === "ekstraklasa" || sz === "1liga" || sz === "2liga" || sz === "3liga") return sz;
      const woj = t.zpn ? Object.values(ZPN).find((z) => z.kod === t.zpn)?.woj : undefined;
      return PILKI_ZPN.find((p) => p.woj === woj && p.szczeble.includes(sz))?.id ?? (t.zpn ? pilkaZwiazku(t.zpn, "liga") : null);
    }
    case "pucharPolski": return /:final$/.test(t.klucz) ? "ppfinal" : "pp";
    case "superpuchar": return "sp";
    case "pucharZPN": case "pucharOkregowy": if (t.zpn === "MZPN" && t.rodzaj === "pucharZPN" && /:final$/.test(t.klucz)) return "wiatrak"; // finał pucharu — piłka IV ligi (malopolskizpn.pl)
      return t.zpn ? pilkaZwiazku(t.zpn, "puchar") : null;
    case "superpucharZPN": return t.zpn ? pilkaZwiazku(t.zpn, "superpuchar") : null;
    default: return null; // sparing: piłka gospodarza
  }
}

const fnv = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/** Dopisek rozgrywek do nazwy piłki (po polsku, nazwy rozgrywek — bez producentów). */
function dopisek(t: TozsamoscPilki, d: PilkaDef | null): string {
  if (!d) return "piłka gospodarza z atestem meczowym";
  if (d.id === "neutralna") return `piłka meczowa organizatora (${t.nazwa})`;
  return `oficjalna piłka: ${t.nazwa}`;
}

/** Znaki na piłce: znak rozgrywek (liga centralna, puchar, edycja kadr) — z tej samej tożsamości co naszywka i oprawa. Rozgrywki związków
 *  (IV liga → klasa C, puchary i superpuchary ZPN, podokręgi): herb podokręgu, gdy go ma, i herb związku — bez napisów i bez reklam z emblematów klas (decyzja gracza 30.12). */
export function herbyPilki(t: TozsamoscPilki): HerbPilki[] {
  if (t.rodzaj === "sparing" || t.kadra?.repr === "towarzyski") return [];
  const zw = t.zpn ? Object.values(ZPN).find((x) => x.kod === t.zpn) : undefined; if (zw) return t.logo && /_pod_/.test(t.plikLogo ?? "") ? [t.logo, { nazwa: zw.mian }] : [{ nazwa: zw.mian }];
  const o: HerbPilki[] = t.logoObraz ? [{ uri: t.logoObraz.uri }] : t.logo ? [t.logo] : [];
  return o;
}

/** PIŁKA rozgrywek dla tożsamości meczu i gospodarza. */
export function pilkaRozgrywek(t: TozsamoscPilki, gosp: GospodarzPilki = {}): PilkaMeczu {
  const id = idPilkiRozgrywek(t);
  const d = id ? PILKI[id] : null;
  if (d) {
    const m = markaPilki(d.producent, gosp);
    return { id: d.id, nazwa: `${m.nazwa} ${d.model} — ${dopisek(t, d)}`, marka: { id: m.id, nazwa: m.nazwa }, model: d.model, wzor: d.wzor, barwy: d.barwy, zimowa: d.zimowa, zimowaProducenta: d.zimowaProducenta,
      oficjalna: d.id !== "neutralna", herby: herbyPilki(t), pewnosc: d.pewnosc, napis: t.zpn ? undefined : d.napis, baza: d.barwy.baza, pas1: d.barwy.p1, pas2: d.barwy.p2, szwy: d.barwy.linia };
  }
  const m = markaPilki("gospodarz", gosp);
  const [p1, p2, p3] = BARWY_GOSPODARZA[fnv(`pilka:${m.id}:${gosp.nazwa ?? "?"}`) % BARWY_GOSPODARZA.length];
  const barwy: BarwyPilki = { baza: "#f4f4f4", p1, p2, p3, linia: "#9a9ca3", znak: "#111111" };
  return { id: `gospodarz:${m.id}`, nazwa: `${m.nazwa} Mecz — ${dopisek(t, null)}`, marka: { id: m.id, nazwa: m.nazwa }, model: "Mecz", wzor: "klasyczny", barwy, zimowa: { ...barwy, baza: "#ff7a1a", linia: "#c85a10" }, zimowaProducenta: false,
    oficjalna: false, pewnosc: "niepotwierdzone", baza: barwy.baza, pas1: p1, pas2: p2, szwy: barwy.linia };
}

/** Barwy na mecz: `zima` = decyzja sędziego (decyzjaPilkiZimowej — jedna dla silnika, sceny i obu karier) → wersja zimowa. */
export const barwyNaMecz = (p: PilkaMeczu, zima: boolean): BarwyPilki => (zima ? p.zimowa : p.barwy);
