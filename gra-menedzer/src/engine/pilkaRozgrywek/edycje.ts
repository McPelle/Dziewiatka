// PIŁKA EDYCJI (GP1): każda edycja rozgrywek kadr (turnieje sześciu konfederacji, eliminacje, Liga Narodów, młodzież) i każdy
// sezon rozgrywek klubowych z oficjalną piłką (LM, LE, LK, ligi) ma własną piłkę w barwach swojej naszywki: turniej — barwy flag
// gospodarza, reszta — barwy emblematu; inny wzór niż rok wcześniej, własna nazwa, od półfinałów wersja finałowa ze złotem.
// Prawdziwa piłka zostaje tam, gdzie jest znana (ZNANA_DO). Deterministyczne i bez granicy lat: (rozgrywki, rok, gospodarze).
import { gospodarzeR } from "../naszywkiReprezentacji/edycja";
import { wpisDlaRozgrywek } from "../naszywkiReprezentacji/dobor";
import { jasnosc, kontrast } from "../naszywkiReprezentacji/motywy";
import { tozWizualna } from "../naszywkiReprezentacji/tozsamosc";
import type { RozgrywkaR } from "../naszywkiReprezentacji/katalog";
import type { ReprRodzaj } from "../generatorNaszywek/typy";
import { nazwaKraju } from "../generatorSwiataReprezentacji/kraje";
import type { StanGry } from "../types";
import { gospodarze } from "../gospodarzeTurniejow/stan";
import type { KluczT } from "../gospodarzeTurniejow/typy";
import { PILKI, type BarwyPilki, type WzorPilki } from "./katalog";
import { czyFazaFinalowa, idPilkiRozgrywek, pilkaRozgrywek, type PilkaMeczu, type TozsamoscPilki } from "./index";

/** Wzory paneli dla piłek edycji (bez „klasycznego” — ten zostaje piłce gospodarza meczu towarzyskiego). */
const WZORY_E: WzorPilki[] = ["trojfala", "skrzydla", "geometria", "zellij", "szprychy", "romby", "jubileusz", "linie", "odlamki", "lukowa", "gwiazdy", "kanciasta", "szlif"];
const NAZWY_E = ["Fala", "Iskra", "Zenit", "Szlak", "Horyzont", "Kometa", "Rytm", "Płomień", "Orbita", "Zorza", "Nurt", "Mozaika", "Wicher", "Latawiec", "Kompas", "Echo", "Szczyt", "Promień", "Kaskada"];
const fnv = (t: string) => { let h = 2166136261; for (let i = 0; i < t.length; i++) { h ^= t.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; };
/** Ostatni rok (kadry: rok edycji; kluby i ligi: rok startu sezonu), dla którego katalog ma prawdziwą albo ostatnią znaną piłkę. */
const ZNANA_DO: Record<string, number> = { MS: 2026, MSfinal: 2026, EURO: 2024, EUROfinal: 2024, LN: 2027, LNel: 2028, AFC: 2027, CAF: 2027, CONMEBOL: 2026, CONCACAF: 2027 };
const ZNANY_SEZON = 2026;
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

type Edycja = { klucz: string; rok: number; final: boolean; paleta: string[]; wzor?: WzorPilki; miejsce: string; napis: string; podpis: string };

/** Kadry: turniej finałowy, eliminacje i Liga Narodów — barwy z tej samej tożsamości edycji co naszywka i logo (tozWizualna). */
function edycjaKadr(s: StanGry | undefined, t: TozsamoscPilki): Edycja | null {
  const k = t.kadra; if (!k || k.repr === "towarzyski") return null;
  const rok = Number(t.klucz.split(":")[3]) || (s?.sezon ?? 0) + 1; if (rok < 2000) return null;
  const w = wpisDlaRozgrywek({ repr: k.repr as ReprRodzaj, skrot: k.skrot, konf: k.konf, kat: k.kat as never, nazwa: t.nazwa }); if (w.typ === "towarzyski") return null;
  const kat = idPilkiRozgrywek(t); if (kat && rok <= (ZNANA_DO[kat] ?? 0)) return null;
  // eliminacje i faza ligowa grają w barwach organizatora (jak ich naszywka), turnieje i finały — w barwach gospodarza
  const gosp = w.typ === "turniej" || w.typ === "finaly" ? gospodarzeR(w, rok, s) : [];
  return { klucz: w.klucz, rok, final: w.typ === "turniej" && czyFazaFinalowa(k.etap ?? ""), paleta: tozWizualna(w, rok, gosp).paleta, miejsce: gosp.join("-"), napis: String(rok), podpis: gosp.map(nazwaKraju).join(", ") };
}

/** Kluby i ligi: od sezonu po ostatnim znanym — barwy z emblematu rozgrywek (barwyZrodla, te same co naszywka) i akcent sezonu. */
function edycjaKlubow(s: StanGry | undefined, t: TozsamoscPilki): Edycja | null {
  const sezon = s?.sezon ?? 0, kat = idPilkiRozgrywek(t); if (!kat || sezon <= ZNANY_SEZON) return null;
  const final = kat === "LMfinal" || (t.rodzaj === "uefa" && /:final$/.test(t.klucz)), barwy = (t as { barwyZrodla?: string[] }).barwyZrodla ?? [];
  const klucz = kat === "LMfinal" ? "LM" : t.rodzaj === "uefa" ? t.klucz.split(":")[0] : `${kat}${t.zpn ? `:${t.zpn}` : ""}`;
  const akcent = AKCENTY[(fnv(`akcent|${klucz}`) + sezon * 3) % AKCENTY.length];
  let miasto = "";
  if (final && s) { const c = klucz === "LM" ? "flm" : klucz === "LE" ? "fle" : klucz === "LK" ? "flk" : "spuefa"; try { const d = gospodarze(s, c as KluczT, c === "spuefa" ? sezon : sezon + 1); miasto = d?.miasto ?? d?.st[0]?.[1] ?? ""; } catch { miasto = ""; } }
  const yy = String((sezon + 1) % 100).padStart(2, "0");
  return { klucz, rok: sezon + 1, final, paleta: [...barwy.filter((c) => kontrast(c, "#f6f6f6") >= 1.35).slice(0, 2), akcent], wzor: STALY_WZOR.has(kat) ? PILKI[kat].wzor : undefined,
    miejsce: miasto, napis: miasto ? `${miasto.toUpperCase()} ${yy}` : `${String(sezon % 100).padStart(2, "0")}/${yy}`, podpis: miasto };
}

/** Piłka edycji/sezonu; null — prawdziwa piłka z katalogu albo piłka gospodarza (towarzyski, puchary bez oficjalnej piłki). */
export function pilkaEdycji(s: StanGry | undefined, t: TozsamoscPilki): PilkaMeczu | null {
  const e = t.rodzaj === "reprezentacja" ? edycjaKadr(s, t) : edycjaKlubow(s, t); return e ? zbuduj(e, t) : null;
}

/** Piłka edycji wprost z wpisu katalogu (ekrany turniejów, kobiety, futsal, plaża). Prawdziwa edycja — piłka z katalogu. */
export function pilkaWpisu(s: StanGry | undefined, w: RozgrywkaR, rok: number, gosp: string[], etap = "faza grupowa"): PilkaMeczu {
  const t: TozsamoscPilki = { klucz: `repr:${w.repr}:${w.kat[0]}:${rok}:${w.skrot ?? ""}`, rodzaj: "reprezentacja", poziom: 1, zpn: "", nazwa: w.nazwa, kadra: { repr: w.repr, kat: w.kat[0], konf: w.konf[0] === "*" ? undefined : w.konf[0], skrot: w.skrot, etap } } as TozsamoscPilki;
  if (!w.dysc) { const kat = idPilkiRozgrywek(t); if (kat && rok <= (ZNANA_DO[kat] ?? 0)) return pilkaRozgrywek(t); }
  const g = w.typ === "turniej" || w.typ === "finaly" ? gosp : [];
  return { ...zbuduj({ klucz: w.klucz, rok, final: w.typ === "turniej" && czyFazaFinalowa(etap), paleta: tozWizualna(w, rok, g).paleta, miejsce: g.join("-"), napis: String(rok), podpis: g.map(nazwaKraju).join(", ") }, t), rozmiar: w.dysc === "futsal" ? 4 : 5 };
}

function zbuduj(e: Edycja, t: TozsamoscPilki): PilkaMeczu {
  const h = fnv(`pilka-edycji|${e.klucz}`);
  // kolejne lata przesuwają się po listach o stały krok (względnie pierwszy z ich długością): sąsiednie edycje nigdy nie mają tego
  // samego wzoru, a nazwa z rokiem jest zawsze inna — bez granicy lat
  const kat = idPilkiRozgrywek(t), zn = kat ? PILKI[kat].wzor : null, i = (h + e.rok * 5) % WZORY_E.length;
  // pierwsza generowana edycja nie powtarza wzoru ostatniej prawdziwej piłki
  const wzor = e.wzor ?? WZORY_E[WZORY_E[i] === zn && e.rok <= (ZNANA_DO[kat!] ?? ZNANY_SEZON + 1) + 4 ? (i + 1) % WZORY_E.length : i], model = `${NAZWY_E[(h + e.rok * 7) % NAZWY_E.length]} ${e.rok}${e.final ? " Finał" : ""}`;
  const p0 = pilkaRozgrywek(t), barwy = barwyEdycji(e.paleta, e.final), zimowa: BarwyPilki = { ...barwy, baza: "#ffd400", linia: "#c8a200" };
  return { ...p0, id: `edycja:${e.klucz}:${e.rok}:${e.miejsce}${e.final ? ":final" : ""}`, model, wzor, barwy, zimowa, zimowaProducenta: false, oficjalna: true, pewnosc: "niepotwierdzone",
    nazwa: `${p0.marka.nazwa} ${model} — oficjalna piłka: ${t.nazwa}${e.podpis ? ` (${e.podpis})` : ""}`, napis: e.napis, baza: barwy.baza, pas1: barwy.p1, pas2: barwy.p2, szwy: barwy.linia };
}
