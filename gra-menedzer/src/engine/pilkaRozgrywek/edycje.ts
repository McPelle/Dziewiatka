// PIŁKA EDYCJI (GP1): każda edycja rozgrywek kadr (turnieje sześciu konfederacji, eliminacje, Liga Narodów, młodzież) i każdy
// sezon rozgrywek klubowych z oficjalną piłką (LM, LE, LK, ligi) ma własną piłkę w barwach swojej naszywki: turniej — barwy flag
// gospodarza, reszta — barwy emblematu; inny wzór niż rok wcześniej, własna nazwa, od półfinałów wersja finałowa ze złotem.
// Prawdziwa piłka zostaje tam, gdzie jest znana (ZNANA_DO). Deterministyczne i bez granicy lat: (rozgrywki, rok, gospodarze).
import { gospodarzeR, obrazEdycji } from "../naszywkiReprezentacji/edycja";
import { CYKL } from "../gospodarzeTurniejow/turnieje";
import { rokCyklu } from "../gospodarzeTurniejow/regionalne";
import { turniejEliminacji } from "./eliminacje";
import { wpisDlaRozgrywek } from "../naszywkiReprezentacji/dobor";
import { jasnosc, kontrast } from "../naszywkiReprezentacji/motywy";
import { tozWizualna } from "../naszywkiReprezentacji/tozsamosc";
import type { RozgrywkaR } from "../naszywkiReprezentacji/katalog";
import type { ReprRodzaj } from "../generatorNaszywek/typy";
import { nazwaKraju } from "../generatorSwiataReprezentacji/kraje";
import type { StanGry } from "../types";
import { gospodarze } from "../gospodarzeTurniejow/stan";
import type { KluczT } from "../gospodarzeTurniejow/typy";
import { SCIEZKI } from "../../data/sciezki";
import { tozsamoscLigi } from "../realizmMeczu/oprawaRozgrywek/tozsamosc";
import { szczebelLigi } from "../obsadaSedziowska";
import type { DnaPilki } from "./dna";
import { markaPilki, type ProducentPilki } from "./marki";
import { PILKI_PL } from "./zwiazki";
import { dostawcaKadr, kluczUmowy, umowaPilki, type UmowaPilki } from "./umowy";
import { PILKI, type BarwyPilki, type WzorPilki } from "./katalog";
import { czyFazaFinalowa, idPilkiRozgrywek, pilkaRozgrywek, type HerbPilki, type PilkaMeczu, type TozsamoscPilki } from "./index";

/** Wzory paneli dla piłek edycji (bez „klasycznego” — ten zostaje piłce gospodarza meczu towarzyskiego). */
export const WZORY_E: WzorPilki[] = ["trojfala", "skrzydla", "geometria", "zellij", "szprychy", "romby", "jubileusz", "linie", "odlamki", "lukowa", "pierscienie", "kanciasta", "szlif", "polewa", "kola", "cyklon", "mimas", "topografia", "wiatrak",
  "fale", "smigla", "arlekin", "wstegi", "fasety", "platki", "blyskawice", "koronka", "wiry", "warstwy", "szewrony", "plaster", "parzenica", "luski", "splot", "szyb", "pedzel", "korona"]; // 37 — liczba pierwsza; gwiazdy zostają Lidze Mistrzów
/** Dostawca piłek organizatora — ten sam w seniorach, młodzieży, kobietach, hali i na plaży. */
const DOSTAWCA: Record<string, ProducentPilki> = { FIFA: "adidas", UEFA: "adidas", "UEFA-CONMEBOL": "adidas", MKOl: "adidas", CONMEBOL: "puma", CAF: "puma", AFC: "kelme", CONCACAF: "molten", BSWW: "puma" };
/** Ostatni rok potwierdzonej umowy: FIFA — do MŚ 2030; pozostali — najbliższe edycje z katalogu. */
const DOSTAWCA_DO: Record<string, number> = { FIFA: 2030, UEFA: 2028, "UEFA-CONMEBOL": 2027, MKOl: 2028, CONMEBOL: 2027, CAF: 2027, AFC: 2027, CONCACAF: 2027, BSWW: 2027 };
/** Dostawca piłek edycji kadr — ta sama reguła w meczu i na ekranach turniejów. */
const dostawcaEdycji = (w: RozgrywkaR, rok: number, gosp: string[]): ProducentPilki => { const o = w.klucz === "uefa:ebsl" ? "BSWW" : w.org; return dostawcaKadr({ klucz: w.klucz, org: o, rok, gosp, dzis: DOSTAWCA[o], znanaDo: DOSTAWCA_DO[o] ?? 0 }); };
const NAZWY_E = ["Fala", "Iskra", "Zenit", "Szlak", "Horyzont", "Kometa", "Rytm", "Płomień", "Mgławica", "Zorza", "Nurt", "Mozaika", "Wicher", "Latawiec", "Kompas", "Echo", "Szczyt", "Promień", "Kaskada", "Żagiel", "Grom", "Meteor", "Korona", "Puls", "Wir", "Świt", "Pasat", "Krąg", "Orbita", "Lawina", "Azymut", "Strumień", "Klucz", "Blask", "Skrzydło", "Taran", "Rafa", "Tajfun", "Wulkan", "Delta", "Obłok"];
const DRUGIE_E = ["Prima", "Magna", "Nova", "Ultra", "Forte", "Viva", "Terra", "Aqua", "Luna", "Solar", "Astra", "Vega", "Lira", "Rosa", "Alba", "Celesta", "Aurora", "Bravo", "Alfa", "Gamma", "Sigma", "Omega", "Tango", "Samba", "Allegro", "Presto", "Vivo", "Grande", "Regia", "Stella", "Marea", "Vento", "Fiamma", "Corona", "Mistral", "Onda", "Lux"];
const fnv = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/** Ostatni rok (kadry: rok edycji; kluby i ligi: rok startu sezonu), dla którego katalog ma prawdziwą albo ostatnią znaną piłkę. */
const ZNANA_DO: Record<string, number> = { MS: 2026, MSfinal: 2026, EURO: 2024, EUROfinal: 2024, LN: 2027, LNel: 2028, AFC: 2027, CAF: 2027, CONMEBOL: 2026, CONCACAF: 2027 };
const ZNANY_SEZON = 2026;
/** Prawdziwa piłka należy do głównego turnieju — puchary regionalne tej samej konfederacji (COSAFA, Puchar Zatoki…) mają własne. */
const ZE_ZNANA = new Set(["caf:pna", "afc:pa", "conmebol:copa", "concacaf:gc", "fifa:ms", "uefa:euro"]);
const znanaEdycja = (w: RozgrywkaR, kat: string | null, rok: number) => !!kat && rok <= (ZNANA_DO[kat] ?? 0) && (ZE_ZNANA.has(w.klucz) || /^inne:.*(Puchar Narodów Afryki|Puchar Azji|Copa América|Złoty Puchar)/.test(w.klucz) || kat === "LN" || kat === "LNel");
/** Akcent sezonu (kluby i ligi): stałe barwy rozgrywek + jedna barwa, która co sezon jest inna. */
const AKCENTY = ["#ff3d8b", "#00a7b5", "#f28c28", "#7b3ff2", "#2fbf4a", "#e3242b", "#1f6fd1", "#c9a227", "#b5179e", "#0f8b6d", "#ff5a14"];
/** Wzory, które są znakiem rozgrywek i nie zmieniają się z sezonem (gwiazdy Ligi Mistrzów). */
const STALY_WZOR = new Set(["LM", "LMfinal"]);

/** Barwy piłki: jasna baza (przepisowa widoczność), trzy odrębne barwy gospodarza czytelne na bieli. */
function barwyEdycji(paleta: string[], final: boolean): BarwyPilki {
  const p: string[] = [];
  for (const c of [...paleta, "#14183a", "#c8102e", "#1f6fd1"]) if (p.length < 3 && kontrast(c, "#f6f6f6") >= 1.35 && !p.some((x) => kontrast(x, c) < 1.12 && x.slice(1, 3) === c.slice(1, 3)) && !p.includes(c)) p.push(c);
  const ciemna = [...p].sort((a, b) => jasnosc(a) - jasnosc(b))[0];
  return final ? { baza: "#f1ecdc", p1: "#d4af37", p2: p[0], p3: p[1], linia: "#b9962c", znak: ciemna } : { baza: "#f6f6f6", p1: p[0], p2: p[1], p3: p[2], linia: "#b9bec8", znak: ciemna };
}

type Edycja = { klucz: string; rok: number; final: boolean; paleta: string[]; wzor?: WzorPilki; miejsce: string; napis?: string; podpis: string; umowa?: UmowaPilki; /** kadry: dostawca tej edycji */ producent?: ProducentPilki; /** geny: rozgrywki i sezon, gdy inne niż klucz i rok (umowa trwa kilka sezonów, piłka co sezon jest inna) */ dna?: DnaPilki };

/** Rozgrywki piłki co do klasy i podokręgu: każdy szczebel, puchar i podokręg ma własne geny. */
const kluczGenow = (kat: string, t: TozsamoscPilki): string => `${kat}|${t.zpn ?? ""}|${t.rodzaj}|${t.rodzaj === "liga" || t.rodzaj === "baraz" ? szczebelLigi(t.klucz.replace(/^(liga|baraz):/, "").replace(/@.*$/, ""), t.poziom) : t.klucz.replace(/@.*$/, "")}|${/_pod_/.test(t.plikLogo ?? "") ? t.plikLogo : ""}`;
/** Numer klasy w swoim związku (szczebel × podokręg, alfabetycznie): wzory klas jednego związku rozchodzą się po liście 37 i się nie powtarzają. */
let NR: Map<string, number> | null = null;
function numerKlasy(k: string): number {
  if (!NR) { NR = new Map(); const zb = new Map<string, Set<string>>();
    for (const s of SCIEZKI) s.ligi.forEach((l, i) => { if (i < 4) return; const q = tozsamoscLigi(l.nazwa, i + 1) as TozsamoscPilki; if (!q.zpn) return; const [, z, ...reszta] = kluczGenow("", q).split("|"); if (!zb.has(z)) zb.set(z, new Set()); zb.get(z)!.add(reszta.join("|")); });
    for (const [z, x] of zb) [...x].sort().forEach((q, i) => NR!.set(`${z}|${q}`, i)); }
  const [, z, ...reszta] = k.split("|"); return NR.get(`${z}|${reszta.join("|")}`) ?? NR.get(`${z}|${reszta.join("|").replace(/^baraz/, "liga")}`) ?? 30 + (fnv(reszta.join("|")) % 7);
}
/** Wzór klasy, pucharu i ligi hali związku w sezonie: różny w jednym związku i inny co sezon. */
const wzorKlasy = (k: string, sezon: number): WzorPilki => {
  const z = k.split("|")[1], zajete = sezon <= ZNANY_SEZON ? [`zpn:${z}:puchar`, `zpn:${z}:superpuchar`].map((q) => PILKI_PL[q]?.wzor) : [], l = WZORY_E.filter((x) => !zajete.includes(x)); // puchar i superpuchar związku mają swoje wzory
  return l[(fnv(`zwiazek|${z}`) + numerKlasy(k) + sezon * 5) % l.length];
};

/** Prawdziwa piłka ze zdjęcia zostaje 1:1 tam, gdzie była pokazana (sezon 2026/27, pierwsze rozgrywki na liście); ta sama piłka w innych
 *  rozgrywkach i sezonach dostaje własne geny i barwy związku — zostaje rodzina wzoru. */
const ZE_ZDJECIA: Record<string, string> = { odlamki: "WM|4liga", odlamkiNieb: "KP|5liga", wiatrak: "MZPN|4liga", cyklonMaz: "MAZ|okregowa", "zpn:ZZPN:liga": "ZZPN|4liga" };
const CENTRALNE = /^(ekstraklasa|[123]liga|LM|LMfinal|LE|LK|spuefa|futsal:1|futsal:2)$/;
function zGenamiKatalogu(p: PilkaMeczu, k: string, sezon: number, zpn = ""): PilkaMeczu {
  const szcz = k.split("|")[3]; if (sezon <= ZNANY_SEZON && (CENTRALNE.test(p.id) || ZE_ZDJECIA[p.id] === `${zpn}|${szcz}`)) return p;
  const foto = p.id in ZE_ZDJECIA || p.id === "odlamkiKp" || CENTRALNE.test(p.id), zw = foto && zpn && sezon <= ZNANY_SEZON ? PILKI_PL[`zpn:${zpn}:liga`]?.barwy : undefined;
  const barwy = zw ? { ...p.barwy, p1: zw.p1, p2: zw.p2, p3: zw.p3, p4: undefined, p5: undefined, znak: zw.znak } : p.barwy;
  // wspólne zostają marka i barwy umowy; pierwsze rozgrywki związku (IV liga, puchar, superpuchar) trzymają jego wzór, pozostałe klasy mają własne
  const wlasny = !foto && sezon <= ZNANY_SEZON && (!/\|(liga|baraz)\|/.test(k) && !/\|fp\|futsal:[4-9]/.test(k)), nr = /\|(liga|baraz)\|/.test(k) && zpn ? numerKlasy(k) : -1;
  const wzor = wlasny ? p.wzor : zpn || /\|fp\|futsal:[4-9]/.test(k) ? wzorKlasy(k, sezon) : WZORY_E[(fnv(`szczebel|${k}`) + sezon * 5) % WZORY_E.length];
  const model = nr >= 0 ? `${p.model} ${DRUGIE_E[(nr + fnv(zpn) + sezon) % DRUGIE_E.length]}` : p.model;
  return { ...p, wzor, model, nazwa: p.nazwa.replace(p.model, model), barwy, pas1: barwy.p1, pas2: barwy.p2, dna: { k, n: sezon, sila: 1 } };
}
/** Piłka z katalogu z genami rozgrywek i sezonu; piłka gospodarza (sparing, mecz towarzyski) — geny klubu. */
export function pilkaZGenami(p: PilkaMeczu, t: TozsamoscPilki, sezon: number, gospodarz = ""): PilkaMeczu {
  if (p.dna) return p;
  if (p.id.startsWith("gospodarz:")) { const k = `gosp|${gospodarz}|${p.marka.id}`, h = fnv(k); return { ...p, wzor: WZORY_E[(h + sezon * 5) % WZORY_E.length], dna: { k, n: sezon, sila: 1 } }; }
  if (t.rodzaj === "reprezentacja") return p; // prawdziwa piłka kadr do ostatniej znanej edycji
  return zGenamiKatalogu(p, kluczGenow(p.id, t), sezon, t.zpn);
}

/** Kadry: turniej finałowy, eliminacje i Liga Narodów — barwy z tej samej tożsamości edycji co naszywka i logo (tozWizualna). */
function edycjaKadr(s: StanGry | undefined, t: TozsamoscPilki): Edycja | null {
  const k = t.kadra; if (!k || k.repr === "towarzyski") return null;
  const rok = Number(t.klucz.split(":")[3]) || (s?.sezon ?? 0) + 1; if (rok < 2000) return null;
  const w = wpisDlaRozgrywek({ repr: k.repr as ReprRodzaj, skrot: k.skrot, konf: k.konf, kat: k.kat as never, nazwa: t.nazwa }); if (w.typ === "towarzyski") return null;
  const kat = idPilkiRozgrywek(t); if (znanaEdycja(w, kat, rok)) return null;
  // eliminacje i faza ligowa grają w barwach organizatora (jak ich naszywka), turnieje i finały — w barwach gospodarza
  const gosp = w.typ === "turniej" || w.typ === "finaly" ? gospodarzeR(w, rok, s) : [];
  return { klucz: w.klucz, rok, final: w.typ === "turniej" && czyFazaFinalowa(k.etap ?? ""), paleta: tozWizualna(w, rok, gosp).paleta, miejsce: gosp.join("-"), napis: String(rok), podpis: gosp.map(nazwaKraju).join(", "), producent: dostawcaEdycji(w, rok, gosp)};
}

/** Kluby i ligi: od sezonu po ostatnim znanym — barwy z emblematu rozgrywek (barwyZrodla, te same co naszywka) i akcent sezonu. */
function edycjaKlubow(s: StanGry | undefined, t: TozsamoscPilki): Edycja | null {
  const sezon = s?.sezon ?? 0, kat = idPilkiRozgrywek(t); if (!kat || sezon <= ZNANY_SEZON) return null;
  const ku = kluczUmowy(kat, t.zpn), umowa = ku ? umowaPilki(ku, PILKI[kat].producent, sezon) : undefined;
  const final = kat === "LMfinal" || kat === "ppfinal" || kat === "spuefa" || kat.endsWith(":superpuchar") || kat === "sp" || (t.rodzaj === "uefa" && /:final$/.test(t.klucz)), pl = PILKI_PL[kat], barwy = pl && kat !== "spuefa" ? [pl.barwy.p1, pl.barwy.p2, pl.barwy.p3].filter((c) => c !== "#d4af37") : ku === "centralne" ? [PILKI["1liga"].barwy.p1, PILKI["1liga"].barwy.p2] /* 1.–3. liga: ta sama piłka, inny znak */ : (t as { barwyZrodla?: string[] }).barwyZrodla ?? []; // piłka związku: barwy związku, nie emblematu klasy (jedna na wszystkie klasy)
  if (t.zpn && umowa) { // związek: jedna piłka przez całą umowę (do końca dzisiejszej — piłka z katalogu); nowa umowa — nowa piłka, nowa marka — nowy wzór
    if (!umowa.nr) return null;
    const kg = kluczGenow(kat, t);
    return { dna: { k: kg, n: sezon, sila: 1 }, klucz: `${kat}${pl ? "" : `:${t.zpn}`}`, rok: umowa.od, final, paleta: [...(PILKI_PL[`zpn:${t.zpn}:liga`] ? [PILKI_PL[`zpn:${t.zpn}:liga`].barwy.p1, PILKI_PL[`zpn:${t.zpn}:liga`].barwy.p2] : barwy), AKCENTY[(fnv(`akcent|${kat}`) + umowa.od * 3) % AKCENTY.length]], wzor: wzorKlasy(kg, sezon), miejsce: "", podpis: "", umowa };
  }
  const klucz = ku === "centralne" ? ku : kat === "LMfinal" ? "LM" : pl ? kat : t.rodzaj === "uefa" ? t.klucz.split(":")[0] : `${kat}${t.zpn ? `:${t.zpn}` : ""}`;
  const akcent = AKCENTY[(fnv(`akcent|${klucz}`) + sezon * 3) % AKCENTY.length];
  let miasto = "";
  if (final && s && t.rodzaj === "uefa") { const c = klucz === "LM" ? "flm" : klucz === "LE" ? "fle" : klucz === "LK" ? "flk" : "spuefa"; try { const d = gospodarze(s, c as KluczT, c === "spuefa" ? sezon : sezon + 1); miasto = d?.miasto ?? d?.st[0]?.[1] ?? ""; } catch { miasto = ""; } }
  const yy = String((sezon + 1) % 100).padStart(2, "0");
  return { klucz, dna: { k: kluczGenow(kat, t), n: sezon, sila: STALY_WZOR.has(kat) ? 0.45 : 1 }, rok: sezon + 1, final, paleta: [...barwy.filter((c) => kontrast(c, "#f6f6f6") >= 1.35).slice(0, 2), akcent], wzor: STALY_WZOR.has(kat) ? PILKI[kat].wzor : undefined, umowa,
    miejsce: miasto, napis: miasto ? `${miasto.toUpperCase()} ${yy}` : undefined, podpis: miasto };
}

/** Rok turnieju, do którego prowadzą eliminacje: podany albo najbliższa kolejna edycja (mecz bez roku, rok kwalifikacji inny niż rok turnieju). */
export function rokTurnieju(cel: RozgrywkaR, od: number): number {
  const c = cel.cykl ? CYKL[cel.cykl as KluczT] : undefined;
  for (let r = od; r < od + 12; r++) if (c ? c.rok(r) : cel.cyklD ? rokCyklu(cel.cyklD, r) : true) return r;
  return od;
}
/** Znak edycji na piłce — ten sam obraz co logo i naszywka edycji (rok, gospodarze). */
const znakEdycji = (w: RozgrywkaR, rok: number, gosp: string[]): HerbPilki[] => { const o = obrazEdycji({ klucz: w.klucz, rok, gosp, kat: w.kat[0] }, "logo", w); return o ? [{ uri: o.uri }] : []; };
/** Mecz turnieju i jego eliminacji: jedno wspólne wywołanie pilkaWpisu — ekran, eliminacje i turniej nie mogą się rozjechać. */
function pilkaTurnieju(s: StanGry | undefined, t: TozsamoscPilki): PilkaMeczu | null {
  const k = t.kadra; if (!k || k.repr === "towarzyski") return null;
  const w = wpisDlaRozgrywek({ repr: k.repr as ReprRodzaj, skrot: k.skrot, konf: k.konf, kat: k.kat as never, nazwa: t.nazwa });
  const od = Number(t.klucz.split(":")[3]) || (s?.sezon ?? 2026) + 1; if (turniejEliminacji(w)) return pilkaWpisu(s, w, od, []);
  if (w.typ !== "turniej" && w.typ !== "finaly") return null; // Liga Narodów i ligi kadr — piłka organizatora
  const rok = Number(t.klucz.split(":")[3]) || rokTurnieju(w, od); return pilkaWpisu(s, w, rok, gospodarzeR(w, rok, s), k.etap ?? "");
}

/** Piłka edycji/sezonu; null — prawdziwa piłka z katalogu albo piłka gospodarza (towarzyski, puchary bez oficjalnej piłki). */
export function pilkaEdycji(s: StanGry | undefined, t: TozsamoscPilki): PilkaMeczu | null {
  const el = t.rodzaj === "reprezentacja" ? pilkaTurnieju(s, t) : null; if (el) return el;
  const e = t.rodzaj === "reprezentacja" ? edycjaKadr(s, t) : edycjaKlubow(s, t); return e ? zbuduj(e, t) : null;
}

/** Piłka edycji wprost z wpisu katalogu (ekrany turniejów, kobiety, futsal, plaża). Prawdziwa edycja — piłka z katalogu. */
export function pilkaWpisu(s: StanGry | undefined, w: RozgrywkaR, rok: number, gosp: string[], etap = "faza grupowa"): PilkaMeczu {
  const cel = turniejEliminacji(w);
  if (cel) { const r = rokTurnieju(cel, rok); return pilkaWpisu(s, cel, r, gospodarzeR(cel, r, s)); } // zawsze wersja grupowa — finałowa dopiero w półfinałach turnieju
  const t: TozsamoscPilki = { klucz: `repr:${w.repr}:${w.kat[0]}:${rok}:${w.skrot ?? ""}`, rodzaj: "reprezentacja", poziom: 1, zpn: "", nazwa: w.nazwa, kadra: { repr: w.repr, kat: w.kat[0], konf: w.konf[0] === "*" ? undefined : w.konf[0], skrot: w.skrot, etap } } as TozsamoscPilki;
  const znak = znakEdycji(w, rok, gosp);
  const halaPlaza = w.dysc ? ({ "uefa:euroF": [2026, "euroF"], "fifa:msF": [2024, "msF"], "fifa:msP": [2025, "msP"], "uefa:ebsl": [2026, "bsww"] } as Record<string, [number, string]>)[w.klucz] : undefined;
  if (halaPlaza && rok <= halaPlaza[0]) { const d = PILKI[halaPlaza[1]], m = markaPilki(d.producent); return { ...pilkaRozgrywek(t), herby: znak, id: d.id, model: d.model, wzor: d.wzor, barwy: d.barwy, zimowa: d.zimowa, zimowaProducenta: false, marka: { id: m.id, nazwa: m.nazwa },
    nazwa: `${m.nazwa} ${d.model} — oficjalna piłka: ${w.nazwa}`, oficjalna: true, pewnosc: d.pewnosc, napis: String(rok), rozmiar: w.dysc === "futsal" ? 4 : 5, baza: d.barwy.baza, pas1: d.barwy.p1, pas2: d.barwy.p2, szwy: d.barwy.linia }; }
  if (!w.dysc) { const kat = idPilkiRozgrywek(t); if (znanaEdycja(w, kat, rok)) return { ...pilkaRozgrywek(t), herby: znak }; }
  const g = w.typ === "turniej" || w.typ === "finaly" ? gosp : [];
  const producent = dostawcaEdycji(w, rok, g);
  const pe = zbuduj({ klucz: w.klucz, rok, final: w.typ === "turniej" && czyFazaFinalowa(etap), paleta: tozWizualna(w, rok, g).paleta, miejsce: g.join("-"), napis: String(rok), podpis: g.map(nazwaKraju).join(", "), producent }, t, undefined, znak);
  return { ...pe, rozmiar: w.dysc === "futsal" ? 4 : 5 };
}

/** Hala i plaża w sezonie `sezon`: umowa organizatora (PZPN, Futsal Ekstraklasa, związek) — piłka z katalogu do jej końca, potem nowa. */
export function pilkaUmowyFP(p0: PilkaMeczu, sezon: number, nazwa: string, k = p0.id): PilkaMeczu {
  const d = PILKI[p0.id], ku = d && kluczUmowy(d.id), u = ku ? umowaPilki(ku, d.producent, sezon) : null; if (!u?.nr) return zGenamiKatalogu(p0, k, sezon);
  return zbuduj({ klucz: d.id, rok: u.od, final: /superpuchar|final$/.test(d.id), paleta: [d.barwy.p1, d.barwy.p2, AKCENTY[(fnv(`akcent|${d.id}`) + u.od * 3) % AKCENTY.length]].filter((c) => c !== "#d4af37"), wzor: WZORY_E[(fnv(`szczebel|${k}`) + sezon * 5) % WZORY_E.length], miejsce: "", podpis: "", umowa: u, dna: { k, n: sezon, sila: 1 } }, { nazwa } as TozsamoscPilki, p0);
}
function zbuduj(e: Edycja, t: TozsamoscPilki, baza?: PilkaMeczu, znak?: HerbPilki[]): PilkaMeczu {
  const h = fnv(`pilka-edycji|${e.dna?.k ?? e.klucz}`); // własny wzór i nazwa także w ligach i klasach jednej umowy
  // kolejne lata przesuwają się po listach o stały krok (względnie pierwszy z ich długością): sąsiednie edycje nigdy nie mają tego
  // samego wzoru, a nazwa z rokiem jest zawsze inna — bez granicy lat
  const kat = baza ? null : idPilkiRozgrywek(t), zn = kat ? PILKI[kat].wzor : null, i = (h + e.rok * 5) % WZORY_E.length;
  // pierwsza generowana edycja nie powtarza wzoru ostatniej prawdziwej piłki
  const wzor = e.wzor ?? WZORY_E[WZORY_E[i] === zn && e.rok <= (ZNANA_DO[kat!] ?? ZNANY_SEZON + 1) + 4 ? (i + 1) % WZORY_E.length : i], model = `${NAZWY_E[(h + e.rok * 7) % NAZWY_E.length]} ${DRUGIE_E[((h >>> 7) + e.rok * 5) % DRUGIE_E.length]} ${e.rok}${e.final ? " Finał" : ""}`;
  const p1 = baza ?? pilkaRozgrywek(t), mu = e.umowa || e.producent ? markaPilki(e.umowa?.producent ?? e.producent!) : null, p0 = mu ? { ...p1, marka: { id: mu.id, nazwa: mu.nazwa } } : p1, barwy = barwyEdycji(e.paleta, e.final), zimowa: BarwyPilki = { ...barwy, baza: "#ffd400", linia: "#c8a200" };
  return { ...p0, ...(znak?.length ? { herby: znak } : {}), id: `edycja:${e.klucz}:${e.rok}:${e.miejsce}${e.final ? ":final" : ""}`, model, wzor, dna: e.dna ?? { k: `${e.klucz}${e.final ? ":final" : ""}`, n: e.rok, sila: 1 }, barwy, zimowa, zimowaProducenta: false, oficjalna: true, pewnosc: "niepotwierdzone",
    nazwa: `${p0.marka.nazwa} ${model} — oficjalna piłka: ${t.nazwa}${e.podpis ? ` (${e.podpis})` : ""}`, napis: e.napis, baza: barwy.baza, pas1: barwy.p1, pas2: barwy.p2, szwy: barwy.linia };
}
