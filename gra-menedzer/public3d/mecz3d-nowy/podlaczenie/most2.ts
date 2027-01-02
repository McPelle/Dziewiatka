// Most sceny MeczGrany3D z nowym silnikiem: te same funkcje co src/ui/mecz3d/most.ts, ale odgrywaczMeczu daje silnik grywalny.
// Podstawiany za "./most" przy budowaniu (narzedzia/buduj.mjs); w grze — jeden warunek w most.ts (DO_PODPIECIA.md).
import { opiekaPoFaulu, zdjecieKoszulki } from "../../../src/engine/przepisyIfab/sytuacje";
import * as most from "../../../src/ui/mecz3d/most";
import { tempoGoli, type MeczLive } from "../../../src/engine/meczNaZywo";
import type { StanGry } from "../../../src/engine/types";
import type { DecyzjeSedziow, MigawkaSedziow } from "../../../src/engine/aiSedziow3d";
import type { Odgrywacz, OpcjeOdgrywacza, SkladOdgrywacza } from "../../../src/ui/mecz3d/rdzen/odgrywacz";
import { detale, IDX, KLUCZE_UM, type KluczUm } from "../../../src/engine/umiejetnosci";
import { tabelaLigi } from "../../../src/engine/swiat";
import * as mostFP from "../../../src/ui/mecz3d/mostFP";
import type { ProfilCiala } from "../../../src/ui/mecz3d/rdzen/ciala";
import { cieszynkaNaGol } from "../../../src/engine/kreatorZawodnika/api3d";
import { charakterTrenera, type StylTrenera } from "../../../src/engine/generatorAkcji/trenerAI";
import { OdgrywaczGra, type OpcjeGry } from "../silnik/odgrywaczGra";
import type { Styl } from "../silnik/gra/model";
import { nrBoiska, podlaczBoisko } from "./hakBoiska";
import { klipDla, OdtwarzaczKlipu } from "../silnik/obraz/klipy";
import { seriaKarnychHali } from "../../../src/engine/aiSedziow3d";
import { belkaMeczu, rozstrzygniecieZrodla, seriaNaZywo, zegarBoiska, type MinutaRozstrzygniecia } from "./rozstrzygniecie";

export { nastepnaMinuta, wejscieMinuty, znani } from "../../../src/ui/mecz3d/most";
import { ustawieniaGry } from "./ustawieniaGry";
export { ustawieniaGry };

export const kluczMinuty = (m: MeczLive) => `${most.kluczMinuty(m)}|${nrBoiska(m)}`;
export const przedMinuta = (m: MeczLive): most.PrzedMinuta => ({ ...most.przedMinuta(m), klucz: kluczMinuty(m) });

/** Styl gry na boisku: u gracza z jego taktyki i instrukcji, u rywala z charakteru trenera; wynik i końcówka zmieniają tempo. */
const STYLE: Record<StylTrenera, Styl> = { posiadanie: { dlugie: -0.9, skrzydla: 0, tempo: -0.6, kontra: 0, szerokosc: 0.6 }, kontra: { dlugie: 0.3, skrzydla: 0.1, tempo: 0.5, kontra: 1, szerokosc: -0.2 }, dlugie: { dlugie: 1, skrzydla: 0, tempo: 0.6, kontra: 0.3, szerokosc: 0 }, skrzydla: { dlugie: 0, skrzydla: 1, tempo: 0.2, kontra: 0.2, szerokosc: 0.9 }, pressing: { dlugie: -0.2, skrzydla: 0, tempo: 0.5, kontra: 0.5, szerokosc: 0.2 }, bezposredni: { dlugie: 0.5, skrzydla: -0.3, tempo: 0.9, kontra: 0.4, szerokosc: -0.2 } };
export function stylDruzyny(s: StanGry, m: MeczLive, sd: 0 | 1): Styl {
  const z = sd ? m.gosc : m.dom, r = (sd ? m.gg - m.gd : m.gd - m.gg), kon = m.min > 72 ? Math.min(1, (m.min - 72) / 14) : 0, w = (a: Styl, b: Styl, k: number): Styl => ({ dlugie: a.dlugie + (b.dlugie - a.dlugie) * k, skrzydla: a.skrzydla + (b.skrzydla - a.skrzydla) * k, tempo: a.tempo + (b.tempo - a.tempo) * k, kontra: a.kontra + (b.kontra - a.kontra) * k, szerokosc: a.szerokosc + (b.szerokosc - a.szerokosc) * k }); let y: Styl;
  if (z.klubId === s.mojKlub) { const t = s.taktyka, a = t.stylAtaku; y = { dlugie: ({ krotkie: -0.8, mieszane: 0, dlugie: 1, bezposrednie: 0.5 } as Record<string, number>)[t.rozegranie ?? "mieszane"] ?? 0, skrzydla: t.kanal === "skrzydla" ? 1 : t.kanal === "srodek" ? -1 : 0, tempo: t.tempo === "szybkie" ? 0.8 : t.tempo === "wolne" ? -0.8 : 0, kontra: t.kontry ? 1 : 0, szerokosc: t.szerokosc === "szeroka" ? 1 : t.szerokosc === "waska" ? -1 : 0 }; if (a && a !== "normalny") y = w(y, STYLE[a], 0.6); }
  else { const c = charakterTrenera(s, z.klubId); y = w(STYLE[c.styl], STYLE[c.styl2], 0.3); }
  return { ...y, tempo: Math.max(-1, Math.min(1.4, y.tempo + kon * (r < 0 ? 0.7 : r > 0 ? -0.7 : 0.1))), dlugie: Math.min(1.2, y.dlugie + (r < 0 ? kon * 0.5 : 0)) };
}

/** Ile par wymienia koszulki na murawie po końcowym gwizdku (G123). Na turniejach finałowych FIFA dzieje się to poza boiskiem (flashscore.pl o MŚ 2026), więc tam tylko podziękowanie.
 *  MODEL: im niższy szczebel, tym rzadziej (drużyny mają po jednym komplecie), derby — najwyżej jedna para, młodzież — nikt. */
const paryWymiany = (poziom: number, o: { derby?: boolean; mlodziez?: boolean; fifa?: boolean }): number => (o.mlodziez || o.fifa ? 0 : Math.min(o.derby ? 1 : 3, Math.max(0, 4 - poziom)));
type Opcje = Partial<OpcjeOdgrywacza> & { aiSesji6?: boolean; graczSd?: 0 | 1; sedziowie?: boolean; klasyczny?: boolean; /** powtórka na żądanie: tor akcji z zapisu meczu (z numerem klipu nagranego przez silnik) */ sekPowtorki?: readonly { zdarzenie?: string }[] };
export function odgrywaczMeczu(s: StanGry, m: MeczLive, o: Opcje = {}): Odgrywacz {
  if (o.sekPowtorki && !o.dyscyplina) { const k = klipDla(m, o.sekPowtorki); if (k) return new OdtwarzaczKlipu(k, m) as unknown as Odgrywacz; } // nagrany ruch z tego meczu
  if (o.klasyczny || o.dyscyplina) return most.odgrywaczMeczu(s, m, o); // powtórki akcji z zapisu, hala i plaża — dotychczasowy odgrywacz
  if (!ustawieniaGry.nowySilnik) { const st = most.odgrywaczMeczu(s, m, o); (globalThis as unknown as { __boiskoStare: Odgrywacz }).__boiskoStare = st; return st; } // porównania stary–nowy (narzedzia/film.mjs)
  const dane: OpcjeGry["dane"] = (id) => { const z = s.zawodnicy[id], d = z ? detale(z) : null, u = {} as Record<KluczUm, number>; for (const k of KLUCZE_UM) u[k] = d?.[IDX[k]] ?? 50;
    return { nazwisko: z?.nazwisko ?? "", numer: z?.numer ?? 0, wzrost: z?.wzrost ?? 181, lewa: (z as { noga?: string } | undefined)?.noga === "lewa", slaba: u.slabN || 3, kondycja: z?.kondycja ?? 90, br: z?.poz === "BR", u }; };
  const od = new OdgrywaczGra({ sloty: () => most.skladyMeczu(s, m), kondycja: (id) => s.zawodnicy[id]?.kondycja ?? 85, ziarno: `${most.kluczMinuty(m)}|${(m as { los?: { ziarno: number } }).los?.ziarno ?? 0}`, m, dane, pogoda: o.pogoda, minuty: ustawieniaGry.minuty, poziom: ustawieniaGry.poziom, pomoc: ustawieniaGry.pomoc, trening: ustawieniaGry.trening,
    zablokowany: !!(s as { karieraZawodnika?: unknown }).karieraZawodnika, aiSedziow: o.sedziowie ? most.aiSedziow(s, m) as OpcjeGry["aiSedziow"] : undefined,
    tempo: () => tempoGoli(s, m), styl: (sd) => stylDruzyny(s, m, sd), wymiana: () => paryWymiany(m.poziom, { derby: m.derby || m.bezp?.derby, mlodziez: !!m.juniorzy, fifa: /mistrzostwa świata|mundial/i.test(m.puchar?.nazwa ?? "") }),
    ceremonia: () => { try { if (m.akcjeKibicow?.some((q) => /minuta ciszy/.test(q.tekst))) return { typ: "cisza" }; const li = !m.puchar && m.poziom === 1 ? s.ligi[0] : null; if (!li) return null; const [a, b] = tabelaLigi(s, li); if (!a || !b || a.m < 20 || a.pkt - b.pkt <= 3 * (li.terminarz.length - b.m)) return null; return a.klubId === m.dom.klubId ? { typ: "szpaler", mistrz: 0 } : a.klubId === m.gosc.klubId ? { typ: "szpaler", mistrz: 1 } : null; } catch { return null; } },
    debiut: (id) => { const z = s.zawodnicy[id]; if (!z || (z.mecze ?? 0) > 0 || (m as { towarzyski?: unknown; tylkoSparing?: unknown }).towarzyski) return null; const K = z.kariera ?? [], tu = K.find((k) => k.do === null), razem = K.reduce((a, k) => a + (k.bezStat ? 1 : k.mecze ?? 0), 0); return razem === 0 && z.wiek <= 21 ? "DEBIUT W SENIORACH" : tu && !tu.bezStat && (tu.mecze ?? 0) === 0 ? "DEBIUT W KLUBIE" : null; },
    varMeczu: () => !!m.var,
    opieka: (kto) => opiekaPoFaulu(`ifab|l53|${m.dom.klubId}|${m.gosc.klubId}|${s.sezon}|${s.kolejka}|${m.polowa}|${m.min}|${kto}`, "zywo", { kartka: false, bramkarz: false })?.schodzi ?? false,
    koszulka: (kto) => zdjecieKoszulki(`ifab|kosz|${m.dom.klubId}|${m.gosc.klubId}|${s.sezon}|${s.kolejka}|${kto}|${Math.max(1, m.polowa === 1 ? Math.min(45, m.min) : m.polowa === 3 ? Math.min(105, m.min) : m.polowa === 4 ? Math.min(120, m.min) : m.min)}`),
    cieszynka: (kto, klucz) => { const z = s.zawodnicy[kto]; try { return z ? cieszynkaNaGol(z, { wazny: false, klucz: `${m.dom.klubId}|${m.gosc.klubId}|${klucz}` }).id3d : 0; } catch { return 0; } },
    emocje: (id) => { const z = s.zawodnicy[id]; if (!z) return null; const rywal = z.klubId === m.dom.klubId ? m.gosc.klubId : m.dom.klubId; let typ = -1; try { typ = cieszynkaNaGol(z, { wazny: false, klucz: "ulubiona" }).id3d; } catch { /* bez ulubionej */ } return { nrGola: (z.goleKariera ?? 0) + (z.gole ?? 0), ulubiony: ["wyskokPiesc", "wyskok", undefined, "slizgKolana", "kolyska", "stoiDumnie"][typ], bylyKlub: (z.kariera ?? []).some((k) => (k as { klubId?: string }).klubId === rywal), lider: !!z.cechy?.some((q) => /lider|kapitan/i.test(String(q))) }; } });
  podlaczBoisko(m, od); (globalThis as unknown as { __boisko: OdgrywaczGra }).__boisko = od; // testy i pomiary
  return od as unknown as Odgrywacz;
}

/** Umiejętności zawodnika hali z profilu ciała ligi (reszta — średnia klasy rozgrywek z rozrzutem stałym dla osoby). MODEL. */
const umHali = (id: string, p: ProfilCiala) => { const u = {} as Record<KluczUm, number>; let h = 11; for (const z of id) h = (h * 31 + z.charCodeAt(0)) >>> 0; const r = () => ((h = (h * 1103515245 + 12345) >>> 0) / 4294967296 - 0.5) * 22; for (const k of KLUCZE_UM) u[k] = 62 + r(); return { ...u, szyb: p.szyb, przysp: p.przysp, zwin: p.zwin, sila: p.sila, rown: p.rown, wytrz: p.wytrz, skocz: p.skocz }; };
type OpcjeHali = NonNullable<Parameters<typeof mostFP.odgrywaczFP>[1]>;
/** Mecz hali i plaży na nowym silniku: skład i wynik z ligi, przebieg — z boiska (gole padają, kiedy w relacji, i strzela je ten sam zawodnik). */
export function odgrywaczHali(H: mostFP.MeczHali, o: OpcjeHali = {}) {
  const z = H.h.zrodlo; if (!ustawieniaGry.nowySilnik) return mostFP.odgrywaczFP(z, o);
  // przerwy na żądanie i przekroczone 4 sekundy z minut ligi (minutaFP): boisko pokazuje je przy najbliższym wznowieniu tej drużyny
  const syg: { czas: (0 | 1)[]; zwloki: (0 | 1)[] } = { czas: [], zwloki: [] }, minutaLigi = z.minuta; (z as { minuta: typeof z.minuta }).minuta = (min) => { const w = minutaLigi(min) as ReturnType<typeof z.minuta> & { timeouty?: { kto: 0 | 1 }[]; czterySekundy?: { kto: 0 | 1 }[] }; for (const q of w.timeouty ?? []) syg.czas.push(q.kto); for (const q of w.czterySekundy ?? []) syg.zwloki.push(q.kto); karny = (w as unknown as MinutaRozstrzygniecia).karny ?? null; return w; };
  // dogrywka i karne z zapisu rozgrywek (rozstrzygniecie.ts): strzelcy serii wchodzą z ławki, na belce wynik rzutów, sędziowie na miejscach z przepisów
  const R = rozstrzygniecieZrodla(z), belka = H.belka.bind(H); let karny: MinutaRozstrzygniecia["karny"] | null = null; seriaNaZywo.w = [0, 0]; seriaNaZywo.trwa = false; zegarBoiska.s = () => od.g.zegar; zegarBoiska.akum = () => [...od.g.akum]; zegarBoiska.staty = () => od.statyBoiska(); const LZ = z as { zolte?: [number, number]; fauleLigi?: [[number, number], [number, number]] };
  H.belka = () => { const q = od.g.faza === "koniec" && !seriaNaZywo.trwa && H.stan.koniec ? null : belkaMeczu(z.dyscyplina, R, H.stan.min - 1, (z as { okresMin?: number }).okresMin); return q ? { zegar: `${q.okres.toUpperCase().replace("POŁOWA", "POŁ").replace("TERCJA", "TER")} ${q.czas}` } : belka(); };
  if (R?.karne.length) { const nast = H.nastepna.bind(H); H.nastepna = () => { const w = nast(); if (!karny) return w; const nowi = [...(w.nowi ?? [])]; for (const q of R.karne) if (q.kto && !H.stan.naBoisku.has(q.kto)) { H.stan.naBoisku.add(q.kto); H.stan.strona.set(q.kto, q.sd); nowi.push({ id: q.kto, sd: q.sd, slot: "SO", bramkarz: false, profil: z.profil?.(q.kto, q.sd) ?? mostFP.PROFIL_FP }); } z.poZmianach?.(H.stan.naBoisku); return { ...w, naBoisku: new Set(H.stan.naBoisku), nowi: nowi.length ? nowi : undefined }; }; }
  // kto z ławki może wejść: pierwszy zmiennik po karze, lotny bramkarz i strzelcy serii karnych — ich postacie powstają przed meczem (MeczGrany3D)
  { const P = new Map<string, 0 | 1>(); for (const sd of [0, 1] as const) { const lot = z.dyscyplina === "futsal" ? z.lotnyBramkarz?.(sd) : undefined, pierwszy = z.lawka?.[sd]?.find((id) => id !== lot); if (lot) P.set(lot, sd); if (pierwszy) P.set(pierwszy, sd); } for (const q of R?.karne ?? []) if (q.kto && !H.stan.naBoisku.has(q.kto)) P.set(q.kto, q.sd); (z as { potrzebni?: { id: string; sd: 0 | 1 }[] }).potrzebni = [...P].map(([id, sd]) => ({ id, sd })); }
  let boisko: OdgrywaczGra | null = null; /* sędziowie są pytani już przy tworzeniu boiska */ const aiS = (z.aiSedziow ?? o.aiSedziow) as ((m: MigawkaSedziow) => DecyzjeSedziow) | undefined, sedziowie = aiS && ((m: MigawkaSedziow): DecyzjeSedziow => { const d = aiS(m); if (!boisko?.g.seria) return d; const P = seriaKarnychHali({ dyscyplina: z.dyscyplina, stronaStolika: 1, trzeci: d.intencje.some((i) => i.id === "T3"), czasowy: d.intencje.some((i) => i.id === "CZ") }, 1, m.boisko); return { ...d, intencje: d.intencje.map((i) => { const c = P[i.id as "S"], p = m.sedziowie.find((q) => q.id === i.id)?.p; if (!c) return i; const dal = p ? Math.hypot(c[0] - p[0], c[1] - p[1]) : 0; return { ...i, gest: undefined, ruch: { cel: c, v: Math.min(5, dal * 1.3), patrz: [(m.boisko?.dl ?? 40) / 2 - 3, 0], chod: dal > 5 ? "bieg" : dal > 1 ? "trucht" : "stoi" } }; }) as DecyzjeSedziow["intencje"] }; });
  /* zmiany w locie (silnik/emocje/lotne.ts): kto siedzi na ławce, kto z zapisu ligi będzie zaraz potrzebny na boisku i kogo liga ma w tej minucie na boisku (zmiany blokami, engine/futsalPlaza/asystentFP) */
  const podglad = (z as { podglad?: (min: number) => { sek: readonly { nosnik?: string; zdarzenie?: string }[]; kartki: readonly { id: string }[]; naBoisku?: [string[], string[]] } }).podglad, naprzod = { min: -1, kto: new Set<string>() };
  /* czerwona z zapisu ligi do 12 minut naprzód (każda minuta czytana raz): kto ma dostać drugą żółtą, pierwszą dostaje wcześniej przy swoim faulu (gra/kartkiLigi.ts) */
  const kartkiMin = new Map<number, string | null>(), czerwonaWkrotce = (): { id: string; min: number } | null => { const min = H.stan.min; if (podglad) for (let j = min; j < min + 12 && j < z.dlugosc; j++) { let id = kartkiMin.get(j); if (id === undefined) { try { id = podglad(j).kartki[0]?.id ?? null; } catch { id = null; } kartkiMin.set(j, id); } if (id) return { id, min: j + 1 }; } return null; };
  const potrzebni = (): ReadonlySet<string> => { const min = H.stan.min; if (naprzod.min !== min) { naprzod.min = min; naprzod.kto = new Set(); if (podglad) for (let k = 0; k < 4 && min + k < z.dlugosc; k++) try { const w = podglad(min + k); for (const p of w.sek) if (p.zdarzenie === "gol" && p.nosnik) naprzod.kto.add(p.nosnik); for (const q of w.kartki) naprzod.kto.add(q.id); } catch { /* bez podglądu — zmiany i tak działają */ } const cz = czerwonaWkrotce(); if (cz && cz.min - min <= 8) naprzod.kto.add(cz.id); } return naprzod.kto; };
  const wedlugLigi = (): ReadonlySet<string> => { try { const w = podglad?.(Math.min(z.dlugosc - 1, H.stan.min + 1)).naBoisku; return new Set(w ? [...w[0], ...w[1]] : []); } catch { return new Set(); } };
  const zmiennicy = (sd: 0 | 1): SkladOdgrywacza[] => { const lot = z.dyscyplina === "futsal" ? z.lotnyBramkarz?.(sd) : undefined; return (z.lawka?.[sd] ?? []).filter((id) => id !== lot && !H.stan.naBoisku.has(id) && !(z as { bramkarze?: ReadonlySet<string> }).bramkarze?.has(id)).map((id) => ({ id, sd, slot: "SO" as const, bramkarz: false, profil: z.profil?.(id, sd) ?? mostFP.PROFIL_FP })); };
  const profil = (id: string) => z.profil?.(id, H.stan.strona.get(id) ?? 0) ?? mostFP.PROFIL_FP, od = new OdgrywaczGra({ sloty: () => mostFP.skladyFP(z), kondycja: () => 90, ziarno: z.klucz, m: H.m as unknown as MeczLive, minuty: z.dyscyplina === "futsal" ? 2.4 * (((z as { okresMin?: number }).okresMin ?? 20) / 20) : 1.6, poziom: 3, trening: ustawieniaGry.trening, aiSedziow: sedziowie as unknown as OpcjeGry["aiSedziow"] /* obsada i gesty z przepisów hali (engine/aiSedziow3d/hala), dopiero potem prosty zamiennik sceny */, mala: { dysc: z.dyscyplina, okresMin: (z as { okresMin?: number }).okresMin, zmiennicy, potrzebni, wedlugLigi, czerwonaWkrotce, okres: () => H.stan.okres, nazwa: (sd) => H.h.nazwy[sd], sygnaly: () => ({ czas: syg.czas.splice(0), zwloki: syg.zwloki.splice(0) }), karny: () => { const q = karny; karny = null; if (q) seriaNaZywo.trwa = true; return q ?? null; }, napisOkresu: (okr) => { const n = R?.dogrywka ? okr - R.okresy : 0; return n < 1 ? null : R!.dogrywka!.czesci.length > 1 ? `DOGRYWKA · ${n}. CZĘŚĆ` : "DOGRYWKA"; }, poRzucie: (sd, gol) => { if (gol) seriaNaZywo.w[sd]++; }, zolte: LZ.zolte, faule: LZ.fauleLigi?.map((q) => q[0] + q[1]) as [number, number] | undefined },
    wymiana: () => Math.min(1, paryWymiany(/^(fI|pI)\|/.test(z.klucz) ? 3 : /^(fII|fZPN)\|/.test(z.klucz) ? 4 : 1, { mlodziez: /U-?1[5-9]|U-?21|clj|mlodz/i.test(z.klucz), fifa: /^ms(Futsal|Plaza)/.test(z.klucz) })),
    dane: (id) => { const p = profil(id), q = H.h.zawodnik?.(id); return { nazwisko: q?.nazwisko ?? "", numer: q?.numer ?? 0, wzrost: p.wzrost, lewa: id.length % 4 === 0, slaba: 3, kondycja: 92, u: umHali(id, p) }; } });
  boisko = od; (globalThis as unknown as { __boisko: OdgrywaczGra }).__boisko = od; return od as unknown as ReturnType<typeof mostFP.odgrywaczFP>;
}
