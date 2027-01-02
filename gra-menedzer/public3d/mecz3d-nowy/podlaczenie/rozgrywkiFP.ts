// Mecze hali i plaży ze wszystkich rozgrywek gry w meczu 3D: Puchar Polski, play-off, baraże, Superpuchar, turniej mistrzowski, puchary klubowe,
// turnieje towarzyskie, reprezentacje i młodzież (U-19, U-21). Rozgrywki mają już wynik, więc mecz powstaje z zapisu: „liga” z dwiema drużynami
// (tego kształtu używa scena hali), kadry, obiekt, faza (piłka, naszywka, oprawa) i dogrywka z karnymi (rozstrzygniecie.ts). Nic nie wraca do zapisu gry.
// Kadry: drużyna z ligi gry — jej zawodnicy z tej ligi; klub ze świata gry — jego piłkarze; pozostałe polskie — dobór jak w lidze (skladyFP).
// MODEL: kadra Polski to najlepsi Polacy z hali albo plaży z lig gry; rywale z zagranicy i drużyny U-19 to osoby wymyślone, z imionami i nazwiskami
// z danego kraju (losowanymi osobno, bez imienników prawdziwych piłkarzy). W U-19 grają tylko osiemnastolatkowie: gra nie pokazuje twarzy młodszych.
// Obiekty turniejów: Puchar Polski i mistrzostwa na plaży — Gdańsk (źródła w engine/futsalPlaza/puchar i finaly), Euro Winners Cup — Nazaré
// (beachsoccer.com/event/euro-winners-cup-2026/overview); Superpuchar futsalu i pozostałe turnieje bez podanego miejsca — obiekt neutralny.
import "../../../src/engine/futsalPlaza";
import type { Pozycja, StanGry, Zawodnik } from "../../../src/engine/types";
import type { Dyscyplina, LigaFP, MeczFP } from "../../../src/engine/futsalPlaza/typy";
import type { FazaFP } from "../../../src/engine/futsalPlaza/oprawaTV";
import { odczytFP } from "../../../src/engine/futsalPlaza/stan";
import { kadryLigiFP, type KadryLigiFP } from "../../../src/engine/futsalPlaza/skladyFP";
import { MMP_ZASADY, ocenaDyscypliny } from "../../../src/engine/futsalPlaza/kategorieMMP";
import { obiektDruzyny, type ObiektFP } from "../../../src/engine/futsalPlaza/obiekty";
import { odczytSwiata, type EdycjaT } from "../../../src/engine/futsalPlaza/turniej";
import { katalogSwiata } from "../../../src/engine/futsalPlaza/swiat";
import { regionLigi } from "../../../src/engine/futsalPlaza/piramida";
import { ligaFP } from "../../../src/engine/futsalPlaza/liga";
import { maObywatelstwoPolskie } from "../../../src/engine/lista2Reszta/obywatelstwo";
import { generujAtrybuty, overall } from "../../../src/engine/atrybuty";
import { imiennikRealnej } from "../../../src/engine/osobyGenerowane/bariera";
import { haszDna } from "../../../src/engine/dna";
import { dataB, isoB } from "../../../src/engine/smaczkiB/stan";
import { nazwaRz } from "../../../src/engine/generatorSwiataReprezentacji";
import { wczytajReprezentacjeZ } from "../../../src/engine/reprezentacjeZagraniczne";
import { gospodarzeR, PO_KLUCZU, type RozgrywkaR } from "../../../src/engine/naszywkiReprezentacji";
import { kodKadry } from "../../../src/ui/reprezentacje/herbFederacji";
import type { EdycjaKadr } from "../silnik/obraz/edycjaKadr";
import { losyMeczu, zRozstrzygnieciem, type MeczZRozstrzygnieciem } from "./rozstrzygniecie";

export type RodzajRozgrywekFP = "puchar" | "playoff" | "baraz" | "superpuchar" | "mp" | "klubowe" | "zimowe" | "reprezentacje" | "mlodziez";
interface Druzyna { nazwa: string; miasto: string; sila: number; kraj?: string; /** szczebel ligi, z której dobiera się kadrę (1 — Ekstraklasa … 4 — liga wojewódzka) */ szczebel?: number; woj?: string }
/** Mecz na liście: co, kiedy, kto z kim i jak się skończył. */
export interface OpisMeczuFP { klucz: string; rodzaj: RodzajRozgrywekFP; rozgrywki: string; etap: string; data: string; nazwy: [string, string]; wynik: string; dysc: Dyscyplina; d: { a: Druzyna; b: Druzyna; ga: number; gb: number; dogr?: boolean; karne?: [number, number]; pierwszy?: [number, number]; neutralny: boolean; faza: FazaFP; kod: string; sezon: number; poziom: number; wiek?: number; /** krótszy mecz młodzieży: minuty czasu gry */ minut?: number; /** wpis katalogu turniejów kadr i rok */ kadra?: { klucz: string | null; rok: number } } }
/** Mecz gotowy do sceny (te same pola co mecz ligi, plus faza i — dla kadr — edycja turnieju oraz świat z dodanymi osobami). */
export interface MeczScenyFP { L: LigaFP; kol: number; m: MeczZRozstrzygnieciem; obiekt: ObiektFP; nazwy: [string, string]; faza: FazaFP; etap: string; kadry?: EdycjaKadr; kadra?: boolean; s?: StanGry; /** rozgrywki spoza PZPN: piłka bez znaku związku */ bezZnaku?: boolean }

const PL = (t: string) => t.toLocaleUpperCase("pl"), wynikTxt = (m: { ga: number; gb: number; dogr?: boolean; karne?: [number, number] }) => `${m.ga}:${m.gb}${m.karne ? ` k. ${m.karne[0]}:${m.karne[1]}` : m.dogr ? " po dogrywce" : ""}`;
/** Eliminacje i turniej finałowy kadr mają w katalogu osobne wpisy (naszywka, piłka). */
const WPIS_KADR: Record<string, [string, string | null]> = { euroFutsal: ["uefa:euroF", "uefa:elEuroF"], euroU19Futsal: ["uefa:u19F", "uefa:elU19F"], msFutsal: ["fifa:msF", "fifa:elMsF"], msPlaza: ["fifa:msP", "fifa:elMsP"], ebsl: ["uefa:ebsl", null] };
const ELIMINACJE = /eliminacj|kwalifikacj|baraż|runda (wstępna|główna|elitarna)/i;

/** Wszystkie rozegrane mecze rozgrywek poza ligą, od najnowszych. Kobiet nie ma na liście: postacie meczu 3D to mężczyźni. */
export function meczeRozgrywekFP(s: StanGry, dysc: Dyscyplina, dzis = isoB(dataB(s))): OpisMeczuFP[] {
  const st = odczytFP(s), out: OpisMeczuFP[] = []; if (!st) return out; const dodaj = (o: Omit<OpisMeczuFP, "nazwy" | "wynik" | "dysc">) => { if (o.data <= dzis) out.push({ ...o, dysc, nazwy: [o.d.a.nazwa, o.d.b.nazwa], wynik: wynikTxt(o.d) }); };
  for (const P of Object.values(st.puchary ?? {})) if (P.dysc === dysc) for (const R of P.rundy) R.mecze?.forEach((l, leg) => l?.forEach((m, i) => {
    const dr = (k: number): Druzyna => { const d = P.druzyny[k]; return { nazwa: d.nazwa, miasto: d.miasto, sila: d.sila, szczebel: d.poz, woj: d.woj }; }, p1 = leg ? R.mecze![0]?.find((q) => q.a === m.b && q.b === m.a) : undefined, plaza = dysc === "plaza", trzeci = plaza && R.kod === "f" && P.trzeci !== undefined && (m.a === P.trzeci || m.b === P.trzeci);
    dodaj({ klucz: `${P.key}|${R.kod}|${leg}|${i}`, rodzaj: "puchar", rozgrywki: `${P.nazwa} ${plaza ? P.sezon : `${P.sezon}/${String(P.sezon + 1).slice(2)}`}`, etap: trzeci ? "mecz o 3. miejsce" : `${R.kod === "f" ? "finał" : R.nazwa}${R.daty.length > 1 && !plaza ? (leg ? " — rewanż" : " — 1. mecz") : ""}`, data: R.daty[plaza ? 0 : leg] ?? R.daty[0],
      d: { a: dr(m.a), b: dr(m.b), ga: m.ga, gb: m.gb, dogr: m.dogr, karne: m.karne, ...(p1 && (m.dogr || m.karne) ? { pierwszy: [p1.gb, p1.ga] as [number, number] } : {}), neutralny: plaza, faza: R.kod === "f" && !trzeci ? "pucharFinal" : "puchar", kod: P.key, sezon: P.sezon, poziom: 1 } });
  }));
  for (const F of Object.values(st.finaly ?? {})) if (F.dysc === dysc) F.mecze.slice(0, F.pokazane).forEach((m, i) => {
    const kod = F.ligaKey?.split("|")[0] ?? (dysc === "futsal" ? "fEkstra" : "pEkstra"), szczebel = { fEkstra: 1, fI: 2, fII: 3, fZPN: 4, pEkstra: 1, pI: 2 }[kod] ?? 1, dr = (k: number): Druzyna => ({ ...F.druzyny[k], szczebel }), p1 = F.typ === "baraz" && i === 1 ? F.mecze[0] : undefined, final = /^finał/.test(m.etap);
    dodaj({ klucz: `${F.key}|${i}`, rodzaj: F.typ, rozgrywki: F.typ === "playoff" ? `Play-off: ${F.nazwa}` : F.nazwa, etap: m.etap, data: m.data, d: { a: dr(m.a), b: dr(m.b), ga: m.ga, gb: m.gb, dogr: m.dogr, karne: m.karne, ...(p1 && (m.dogr || m.karne) ? { pierwszy: [p1.gb, p1.ga] as [number, number] } : {}), neutralny: m.dom < 0, faza: F.typ === "superpuchar" ? "superpuchar" : F.typ === "mp" ? (final ? "final" : "turniejMP") : final ? "final" : "playoff", kod: F.key, sezon: F.sezon, poziom: szczebel } });
  });
  const K = new Map(katalogSwiata().map((k) => [k.kod, k])); for (const E of Object.values(odczytSwiata(s) ?? {})) { const k = K.get(E.kod); if (E.dysc !== dysc || !k || k.rodzaj === "kobiety" || /kobiet/.test(E.nazwa)) continue; for (const et of E.etapy) et.mecze.forEach((m, i) => {
    const kadr = k.rodzaj === "reprezentacje", dr = (q: number): Druzyna => { const d = E.druzyny[q]; return { nazwa: k.kod === "euroU19Futsal" && !/U-19/.test(d.nazwa) ? `${d.nazwa} U-19` : d.nazwa, miasto: kadr ? "" : k.rodzaj === "klubowe" ? "" : d.kraj, kraj: k.rodzaj === "zimowe" || k.rodzaj === "mlodziez" ? undefined : d.kraj, sila: d.sila, szczebel: 1 }; };
    const p1 = /rewanż/.test(m.etap) ? et.mecze.find((q) => q.a === m.b && q.b === m.a && /1\. mecz/.test(q.etap)) : undefined, el = ELIMINACJE.test(m.etap), final = /^finał|Superfinał — finał/.test(m.etap), w = WPIS_KADR[E.kod];
    dodaj({ klucz: `${E.key}|${et.kod}|${i}`, rodzaj: k.rodzaj as RodzajRozgrywekFP, rozgrywki: E.nazwa.replace(/ \(z (eliminacjami|kwalifikacjami)[^)]*\)/, ""), etap: m.etap, data: m.data, d: { a: dr(m.a), b: dr(m.b), ga: m.ga, gb: m.gb, dogr: m.dogr, karne: m.karne, ...(p1 && (m.dogr || m.karne) ? { pierwszy: [p1.gb, p1.ga] as [number, number] } : {}), neutralny: m.dom < 0, faza: final ? "final" : k.rodzaj === "mlodziez" && dysc === "plaza" ? "turniejMP" : "puchar", kod: E.kod, sezon: E.sezon, poziom: k.rodzaj === "zimowe" || k.rodzaj === "mlodziez" ? 2 : 1, ...(k.kod === "euroU19Futsal" ? { wiek: 19 } : k.rodzaj === "mlodziez" ? { wiek: 21 } : {}), ...(kadr ? { kadra: { klucz: w ? (el && w[1]) || w[0] : null, rok: E.sezon } } : {}) } });
  }); }
  if (dysc === "futsal" && st.mlodziez) {
    const dr = (d: { nazwa: string; miasto: string; sila: number; woj: string }): Druzyna => ({ nazwa: d.nazwa, miasto: d.miasto, sila: d.sila, woj: d.woj, szczebel: 4 });
    for (const L of Object.values(st.mlodziez.clj)) L.grupy.forEach((G, gi) => G.wyniki.forEach((k, ki) => k?.forEach((m, i) => dodaj({ klucz: `${L.key}|${gi}|${ki}|${i}`, rodzaj: "mlodziez", rozgrywki: `${L.nazwa} ${L.sezon}/${String(L.sezon + 1).slice(2)}`, etap: `${G.nazwa}, ${ki + 1}. kolejka`, data: m.data ?? L.terminy[ki], d: { a: dr(L.druzyny[m.a]), b: dr(L.druzyny[m.b]), ga: m.ga, gb: m.gb, neutralny: false, faza: "liga", kod: L.key, sezon: L.sezon, poziom: 3, wiek: 19 } }))));
    for (const E of Object.values(st.mlodziez.mmp)) if (E.kat === "U-19") { const daj = (m: { a: number; b: number; ga: number; gb: number; karne?: [number, number]; etap?: string; data?: string }, k: string, etap: string, data: string) => dodaj({ klucz: `${E.key}|${k}`, rodzaj: "mlodziez", rozgrywki: `${E.nazwa} ${E.sezon}/${String(E.sezon + 1).slice(2)}`, etap: (m.etap ?? etap).replace(/ \(mecz nr \d+\)/, ""), data: m.data ?? data, d: { a: dr(E.druzyny[m.a]), b: dr(E.druzyny[m.b]), ga: m.ga, gb: m.gb, karne: m.karne, neutralny: true, faza: m.etap === "finał" ? "final" : "playoff", minut: !k.startsWith("final|") ? MMP_ZASADY.minuty.eliminacje : /^grupa/.test(m.etap ?? "") ? MMP_ZASADY.minuty.finalGrupy : MMP_ZASADY.minuty.finalPuchar, kod: E.key, sezon: E.sezon, poziom: 3, wiek: 19 } }); for (const F of E.fazy) F.turnieje?.forEach((t, ti) => t.mecze.forEach((m, i) => daj(m, `${F.kod}|${ti}|${i}`, F.nazwa, t.data))); E.final.mecze?.forEach((m, i) => daj(m, `final|${i}`, "turniej finałowy", E.final.data)); }
  }
  return out.sort((a, b) => b.data.localeCompare(a.data));
}

// ——— kadry ———
const ILE = 12, KOD_SZCZEBLA = { futsal: ["fEkstra", "fI", "fII", "fZPN"], plaza: ["pEkstra", "pI", "pI", "pI"] } as const;
/** Kopia ligi do odczytu kadr: przeglądanie meczu nie zmienia zapisu gry. */
const kadraZLigi = (s: StanGry, L: LigaFP, i: number) => kadryLigiFP(s, { ...L })[i] ?? [];
/** Osoby wymyślone: imiona i nazwiska losowane osobno z puli kraju; nikt nie nosi imienia i nazwiska prawdziwego piłkarza. */
function osobyKraju(klucz: string, kraj: string | undefined, pula: { imiona: string[]; nazwiska: string[] }, wiek: number | undefined, poziom: number): Zawodnik[] {
  const los = losyMeczu(`osoby|${klucz}`), byl = new Set<string>(), w = (l: string[]) => l[Math.floor(los() * l.length)] ?? "", POZ: Pozycja[] = ["BR", "OBR", "POM", "POM", "NAP", "OBR", "POM", "NAP", "POM", "OBR", "NAP", "BR"], numery = [1, 4, 7, 10, 9, 5, 8, 11, 14, 3, 17, 12];
  return POZ.slice(0, ILE).map((poz, i) => {
    let imie = "", nazwisko = ""; for (let p = 0; p < 40; p++) { imie = w(pula.imiona); nazwisko = w(pula.nazwiska); if (nazwisko && !byl.has(nazwisko) && !imiennikRealnej(imie, nazwisko)) break; } byl.add(nazwisko); const lat = wiek ? (wiek === 19 ? 18 : 18 + Math.floor(los() * 4)) : 21 + Math.floor(los() * 12), at = generujAtrybuty(poz, poziom + 3 - ((i * 7) % 8), lat), u = overall(poz, at);
    return { id: `fp3d:${klucz}:k${i}`, imie, nazwisko, poz, atrybuty: at, kraj: kraj === "Polska" ? undefined : kraj, wiek: lat, umiej: u, potencjal: u, kondycja: 100, forma: 0, pensja: 0, klubId: null, kontuzja: 0, podatnosc: 1, urazy: 0, gole: 0, asysty: 0, czysteKonta: 0, mecze: 0, kontraktTyp: "zawodowy", kontraktDo: 0, kartki: 0, zawieszenie: 0, morale: 75, prosiOTransfer: false, noga: los() < 0.24 ? "lewa" : "prawa", numer: numery[i], kariera: [], dna: haszDna(`fp3d:${klucz}:${i}`), wzrost: Math.round((poz === "BR" ? 185 : 177) + (los() - 0.5) * 14), waga: Math.round(74 + (los() - 0.5) * 12) } as unknown as Zawodnik;
  });
}
/** Imiona i nazwiska z kraju: z kadr tego kraju w danych gry (każda kategoria wieku), dla Polski — z zawodników świata gry. */
async function pulaKraju(s: StanGry, kraj: string | undefined): Promise<{ imiona: string[]; nazwiska: string[] }> {
  if (kraj && kraj !== "Polska") { const kod = kodKadry(kraj), r = kod ? await wczytajReprezentacjeZ(nazwaRz(kod)).catch(() => null) : null, l = Object.values(r?.kategorie ?? {}).flatMap((k) => k?.zawodnicy ?? []); if (l.length > 10) return { imiona: l.map((z) => z.imie).filter(Boolean), nazwiska: l.map((z) => z.nazwisko).filter(Boolean) }; }
  const l = Object.values(s.zawodnicy).filter((z) => !z.kraj || z.kraj === "Polska"); return { imiona: l.map((z) => z.imie), nazwiska: l.map((z) => z.nazwisko) };
}
/** Ustawia kadrę: bramkarz pierwszy, bez powtórzonych numerów. */
const ulozKadre = (s: StanGry, ids: string[], d: Dyscyplina) => { const o = (id: string) => ocenaDyscypliny(s.zawodnicy[id], d), br = ids.filter((id) => s.zawodnicy[id]?.poz === "BR").sort((a, b) => o(b) - o(a)), pole = ids.filter((id) => s.zawodnicy[id] && s.zawodnicy[id].poz !== "BR").sort((a, b) => o(b) - o(a)), nr = new Set<number>(), out: string[] = []; for (const id of [...br.slice(0, 1), ...pole.slice(0, 24), ...br.slice(1, 2)]) { const n = s.zawodnicy[id].numer ?? 0; if (out.length >= ILE || (n && nr.has(n))) continue; if (n) nr.add(n); out.push(id); } return out; };

/** Buduje mecz do sceny z opisu na liście. */
export async function przygotujMeczFP(s: StanGry, o: OpisMeczuFP): Promise<MeczScenyFP> {
  const { d, dysc } = o, kodL = KOD_SZCZEBLA[dysc][Math.max(1, Math.min(4, d.a.szczebel ?? 1)) - 1], kadr = !!d.kadra, ligi = Object.values(odczytFP(s)?.ligi ?? {}).filter((L) => L.dysc === dysc), dodani: Record<string, Zawodnik> = {};
  const kadra = async (q: Druzyna): Promise<string[] | null> => {
    if (kadr && q.kraj === "Polska" && !d.wiek) { const E = ligi.find((L) => L.kod === KOD_SZCZEBLA[dysc][0] && L.sezon >= s.sezon - 1) ?? ligaFP({ ...s, futsalPlaza: structuredClone((s as { futsalPlaza?: unknown }).futsalPlaza) } as StanGry, KOD_SZCZEBLA[dysc][0], s.sezon, undefined), k = ulozKadre(s, kadryLigiFP(s, { ...E }).flat().filter((id) => maObywatelstwoPolskie(s.zawodnicy[id])), dysc); if (k.length >= 8) return k; }
    if (!kadr && !d.wiek && (!q.kraj || q.kraj === "Polska")) { const L = ligi.filter((x) => x.sezon === d.sezon).concat(ligi).find((x) => x.druzyny.some((t) => t.nazwa === q.nazwa)); if (L) { const k = kadraZLigi(s, L, L.druzyny.findIndex((t) => t.nazwa === q.nazwa)); if (k.length >= 8) return k; } const klub = Object.values(s.kluby).find((k) => k.nazwa === q.nazwa); if (klub) { const k = ulozKadre(s, klub.zawodnicy.filter((id) => (s.zawodnicy[id]?.wiek ?? 0) >= 18), dysc); if (k.length >= 8) return k; } return null; }
    const los = osobyKraju(`${q.kraj ?? "PL"}:${q.nazwa}:${d.wiek ?? "A"}:${d.sezon}:${dysc}`, q.kraj, await pulaKraju(s, q.kraj), d.wiek, Math.max(35, Math.min(85, q.sila))); for (const z of los) dodani[z.id] = z; return los.map((z) => z.id);
  };
  const [ka, kb] = [await kadra(d.a), await kadra(d.b)]; let swiat: StanGry = Object.keys(dodani).length ? { ...s, zawodnicy: { ...s.zawodnicy, ...dodani } } : s; const region = regionLigi(kodL, Math.max(1, d.a.szczebel ?? 1), d.a.woj ?? "mazowieckie").id, turniej = kadr || !!d.wiek || (!!ka && !!kb);
  const L = { key: `${turniej ? "turniej" : kodL}|${d.sezon}|${region}|${o.klucz}`, kod: turniej ? "turniej" : kodL, dysc, nazwa: o.rozgrywki, poziom: d.poziom, sezon: d.sezon, druzyny: [d.a, d.b].map((q) => ({ nazwa: q.nazwa, miasto: q.miasto, sila: q.sila })), terminy: [o.data], terminarz: [[[0, 1]]], wyniki: [null], ujemne: {} } as LigaFP;
  const m0 = { a: 0, b: 1, ga: d.ga, gb: d.gb, data: o.data, ...(d.karne ? { karne: d.karne, roz: "karne" as const } : d.dogr ? { roz: "dogr" as const } : {}), dogr: !!d.dogr, ...(d.minut ? { minut3d: d.minut } : {}), ...(d.pierwszy ? { pierwszy: d.pierwszy } : {}) } as unknown as MeczFP; L.wyniki = [[m0]];
  // drużyny bez kadry w zapisie dobiera liga (skladyFP); pozostałe dostają swoją
  const LZ = L as LigaFP & { kadryFP?: KadryLigiFP }, bez = (l: string[], inni: string[] | null) => l.filter((id) => !inni?.includes(id)); kadryLigiFP(swiat, L); let k = [ka ?? bez(LZ.kadryFP!.k[0], kb), kb ?? bez(LZ.kadryFP!.k[1], ka)];
  for (const i of [0, 1] as const) if (k[i].length < 9) { const q = [d.a, d.b][i], z = osobyKraju(`PL:${q.nazwa}:${d.sezon}:${dysc}`, "Polska", await pulaKraju(s, "Polska"), d.wiek, Math.max(35, Math.min(80, q.sila))); swiat = { ...swiat, zawodnicy: { ...swiat.zawodnicy, ...Object.fromEntries(z.map((x) => [x.id, x])) } }; k = k.map((l, j) => (j === i ? z.map((x) => x.id) : l)); } // liga nie ma już wolnych zawodników: skład z osób wymyślonych
  LZ.kadryFP = { ...LZ.kadryFP!, k }; if ([d.a, d.b].some((q) => q.kraj && q.kraj !== "Polska")) L.kod = "turniej"; // limity obcokrajowców i młodzieżowców to przepis polskich lig, nie turniejów UEFA i FIFA
  const wpis = d.kadra ? (d.kadra.klucz ? PO_KLUCZU[d.kadra.klucz] : ({ klucz: "towarzyski", nazwa: o.rozgrywki, kat: ["A"], dysc } as unknown as RozgrywkaR)) : undefined;
  return { L, kol: 0, m: zRozstrzygnieciem(swiat, L, 0, m0), obiekt: obiektMeczu(s, o, wpis), nazwy: o.nazwy, faza: d.faza, etap: `${PL(o.etap)}${d.pierwszy ? ` · 1. MECZ ${d.pierwszy[1]}:${d.pierwszy[0]}` : ""}`, kadra: kadr, ...(wpis && d.kadra ? { kadry: { wpis, rok: d.kadra.rok, etap: o.etap } } : {}), ...(swiat !== s ? { s: swiat } : {}), ...(o.rodzaj === "klubowe" ? { bezZnaku: true } : {}) };
}

/** Gdzie grają: u gospodarza jego obiekt; turniej w obiekcie turnieju — ten sam przez cały turniej. */
function obiektMeczu(s: StanGry, o: OpisMeczuFP, wpis: RozgrywkaR | undefined): ObiektFP {
  const { d, dysc } = o, hala = dysc === "futsal"; if (!d.neutralny) { const ob = obiektDruzyny(s, d.a.nazwa, d.a.miasto || d.a.nazwa, dysc, d.poziom); return d.a.miasto ? ob : { ...ob, nazwa: hala ? `Hala gospodarzy — ${d.a.nazwa}` : `Arena plażowa — ${d.a.nazwa}` }; }
  const [gdzie, nazwa] = /^pp\|plaza/.test(d.kod) ? ["Gdańsk", "Arena plażowa w Gdańsku"] : /^mp\|/.test(d.kod) || o.rodzaj === "mp" ? ["Gdańsk", "Stadion Letni w Gdańsku"] : d.kod === "ewc" ? ["Nazaré", "Arena plażowa w Nazaré"] : /Viareggio/.test(o.etap) || (d.kod === "ebsl" && /Superfinał/.test(o.etap)) ? ["Viareggio", "Arena plażowa w Viareggio"] : wpis && !ELIMINACJE.test(o.etap) && PO_KLUCZU[wpis.klucz] ? (() => { let g = ""; try { g = krajGospodarza(s, wpis, d.kadra!.rok); } catch { g = ""; } return g ? [g, `${hala ? "Hala turnieju" : "Arena turnieju"} — ${g}`] : ["turniej", hala ? "Hala turnieju" : "Arena turnieju"]; })() : ["turniej", hala ? (o.rodzaj === "superpuchar" ? "Hala Superpucharu Polski" : "Hala turnieju") : "Arena turnieju"];
  return { ...obiektDruzyny(s, `${d.kod.split("|").slice(0, 2).join("|")}|${d.sezon}|${gdzie}`, gdzie, dysc, 1), nazwa };
}
const krajGospodarza = (s: StanGry, w: RozgrywkaR, rok: number) => { const k = gospodarzeR(w, rok, s)[0]; const E = Object.values(odczytSwiata(s) ?? {}).flatMap((e: EdycjaT) => e.druzyny).find((q) => kodKadry(q.kraj) === k); return E?.kraj ?? ""; };
