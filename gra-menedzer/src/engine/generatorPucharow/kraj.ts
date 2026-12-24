// Sezon pucharowy całego kraju: 16 × PP ZPN → STS PP → Superpuchar (+ superpuchary regionalne), deterministycznie z ziarna kariery.
// Droga gracza (mecze rozegrane przez silnik gry — engine/puchar.ts) nadpisuje symulację: w jego ZPN i w STS PP pokazujemy
// rundy z s.puchar.historia, a zdobywców z s.puchar.zdobywcaRegion / zdobywcaGlowny. Zapis kraju (s.pucharyKraju) trzyma
// zwycięzców sezonów (archiwum gry + wejście do STS PP kolejnego sezonu) — stare zapisy działają bez niego (liczymy na nowo).
import { przyNowejGrze } from "../resetModulow";
import { dostawcaKadr } from "./kadry";
import { rokJesieni } from "../kalendarz";
import { ZPN, zpnSciezki, type KodZpn } from "../zpn";
import { pucharyWojewodztwa } from "../../data/archiwum/index";
import type { StanGry } from "../types";
import { KODY_ZPN, ziarnoPucharow, zagraj, iso, druzynyWojewodztwa } from "./model";
import { pucharWojewodzki } from "./wojewodzki";
import { oprawModel } from "./oprawa";
import { skladSts, stsPP, zdobywcyZpnArchiwum, druzynaZNazwy, tabelePoprzednie, polskieDruzynyUefa } from "./centralny";
import { dataSuperpucharu, RUNDY_STS } from "./terminy";
import { SUPERPUCHAR_2026, SUPERPUCHAR_ZASADY, SUPERPUCHAR_NAGRODY, ZRODLA_PP_ZPN } from "./zrodla";
import type { Druzyna, MeczPuch, Rozgrywki, RundaPuch, SezonPucharow } from "./typy";

/** Zapis kraju w stanie gry (małe: same nazwy zwycięzców). */
export interface ZapisSezonuPP { zpn: Record<string, { zw: string; fin?: string }>; sts?: { zw: string; fin?: string }; sp?: { zw: string; fin: string; wynik?: string } }
export const zapisKraju = (s: StanGry) => ((s as unknown as { pucharyKraju?: Record<number, ZapisSezonuPP> }).pucharyKraju ??= {});

const bazowe = new Map<string, SezonPucharow>();
przyNowejGrze(() => bazowe.clear()); // łatka 1.14: baza sezonu pucharów liczona od nowa dla nowej gry
// 2.1.23 (sesja 2): w kluczu także „liczone w bieżącym sezonie gry czy wcześniej” — kadry pucharowe bieżącego sezonu bierze się ze
// składów (s.kadryPPWe), a sezonu przyszłego z danych; baza sezonu policzona zawczasu (np. w poprzednim sezonie) nie może przetrwać
// w pamięci po przełomie, bo po wczytaniu zapisu liczy się od nowa ze składami (inni strzelcy niż w grze bez przerwy).
const kluczBazy = (s: StanGry, sezon: number) => `${ziarnoPucharow(s)}|${sezon}|${s.sciezka}|${s.mojKlub}|${s.ligi.map((l) => l.kluby.length).join(",")}|${polskieDruzynyUefa(s, sezon)?.join(",") ?? ""}|${sezon === s.sezon ? "biez" : "inny"}`;

/** Obrońca trofeum PP ZPN (zdobywca z poprzedniego sezonu). */
function obronca(s: StanGry, kod: string, sezon: number): string | undefined {
  const z = zapisKraju(s)[rokJesieni(sezon) - 1]?.zpn[kod]?.zw; if (z) return z;
  return pucharyWojewodztwa(ZPN[kod as KodZpn].woj).find((p) => p.rok === rokJesieni(sezon) - 1)?.zwyciezca;
}

/** 16 zdobywców PP ZPN sezonu `sezon-1` (wejście do STS PP sezonu `sezon`). */
export function zdobywcyZpnDoSts(s: StanGry, sezon: number): Druzyna[] {
  const r = rokJesieni(sezon);
  const zap = zapisKraju(s)[r - 1];
  if (zap && Object.keys(zap.zpn).length >= KODY_ZPN.length) return KODY_ZPN.map((kod) => {
    const nazwa = zap.zpn[kod].zw; const st = druzynyWojewodztwa(s, kod).find((d) => d.nazwa === nazwa);
    const d = druzynaZNazwy(s, nazwa, st?.poziom ?? 4, st?.miasto ?? ""); d.kod = kod; d.woj = ZPN[kod].woj; return d;
  });
  const arch = zdobywcyZpnArchiwum(s, sezon); if (arch) return arch;
  const poprz = bazaSezonu(s, sezon - 1, false);
  return poprz.wojewodzkie.map((w) => w.zwyciezca).filter((d): d is Druzyna => !!d);
}

/** Symulacja kraju bez nakładki kariery (deterministyczna, w pamięci podręcznej). */
function bazaSezonu(s: StanGry, sezon: number, zSts = true): SezonPucharow {
  const k = `${kluczBazy(s, sezon)}|${zSts}`; const c = bazowe.get(k); if (c) return c;
  const ziarno = ziarnoPucharow(s);
  const wojewodzkie = KODY_ZPN.map((kod) => pucharWojewodzki(s, kod, sezon, ziarno, { obronca: obronca(s, kod, sezon) }));
  const pusty: Rozgrywki = { kod: "STS", nazwa: "STS Puchar Polski", organizator: "PZPN", rundy: [], uczestnikow: 0, zasady: [], zrodla: [], nagrody: [] };
  let sts = pusty;
  if (zSts) {
    const zpPoprz = zapisKraju(s)[rokJesieni(sezon) - 1]?.sts?.zw ?? (rokJesieni(sezon) === 2026 ? "Górnik Zabrze" : bazaSezonu(s, sezon - 1).sts.zwyciezca?.nazwa);
    sts = stsPP(s, sezon, ziarno, skladSts(s, sezon, zdobywcyZpnDoSts(s, sezon), zpPoprz));
  }
  for (const r of [...wojewodzkie, sts]) oprawModel(s, r, ziarno); // godziny, światła, przeniesienia, nadkomplety (oprawa.ts)
  const out: SezonPucharow = { sezon, ziarno, wojewodzkie, sts, superpuchar: superpucharPolski(s, sezon, sts), superpucharyRegionalne: superpucharyRegionalne(s, sezon, wojewodzkie) };
  bazowe.set(k, out); if (bazowe.size > 8) bazowe.delete(bazowe.keys().next().value!);
  return out;
}

/** Superpuchar Polski po sezonie `sezon` (mistrz vs zdobywca STS PP; przy dublecie — finalista) + rozegrany przed sezonem. */
function superpucharPolski(s: StanGry, sezon: number, sts: Rozgrywki): Rozgrywki {
  const rundy: RundaPuch[] = [];
  const przed = dataSuperpucharu(sezon);
  const sp = s.superpuchar; const zap = zapisKraju(s)[rokJesieni(sezon) - 1]?.sp;
  // mecz przed sezonem (2026: prawdziwy wynik 16.07.2026; dalej — wynik z gry)
  const real = rokJesieni(sezon) === 2026 ? { zw: "Lech Poznań", fin: "Górnik Zabrze", wynik: "3:1" } : sp && rokJesieni(sp.sezon) === rokJesieni(sezon) - 1 ? { zw: sp.zwyciezca, fin: sp.przegrany, wynik: sp.wynik } : zap;
  if (real) {
    const a = druzynaZNazwy(s, real.zw, 1), b = druzynaZNazwy(s, real.fin, 1);
    rundy.push({ nazwa: `Superpuchar ${rokJesieni(sezon)}`, etap: "superpuchar", data: iso(przed.data), wchodza: [], wolnyLos: [], dogrywka: false,
      mecze: [{ id: `SP|${sezon}|przed`, data: iso(przed.data), dom: a, gosc: b, gd: 0, gg: 0, zwyciezca: a.klucz, widzowie: 0, zKariery: true, wynikTekst: real.wynik ? `${real.zw} ${real.wynik} ${real.fin}` : `zwycięzca: ${real.zw}` }] });
  }
  // mecz po sezonie: rozgrywa go silnik gry (sezon.ts: mistrz vs zdobywca PP, przy dublecie finalista) — pokazujemy wynik z gry
  const po = dataSuperpucharu(sezon + 1);
  const spPo = sp && rokJesieni(sp.sezon) === rokJesieni(sezon) ? { zw: sp.zwyciezca, fin: sp.przegrany, wynik: sp.wynik } : zapisKraju(s)[rokJesieni(sezon)]?.sp;
  if (spPo) {
    const a = druzynaZNazwy(s, spPo.zw, 1), b = druzynaZNazwy(s, spPo.fin, 1);
    rundy.push({ nazwa: `Superpuchar ${rokJesieni(sezon) + 1}${po.szacunek ? " (termin szacunkowy)" : ""}`, etap: "superpuchar", data: iso(po.data), wchodza: [], wolnyLos: [], dogrywka: false,
      mecze: [{ id: `SP|${sezon}|po`, data: iso(po.data), dom: a, gosc: b, gd: 0, gg: 0, zwyciezca: a.klucz, widzowie: 0, zKariery: true, transmisja: "Kanał Stadion", wynikTekst: `${spPo.zw} — ${spPo.fin} ${spPo.wynik ?? ""}`.trim() }] });
  } else if (sts.zwyciezca) {
    const zap2 = s.superpucharMecz && rokJesieni(s.superpucharMecz.sezon) === rokJesieni(sezon) ? ` — ${s.kluby[s.superpucharMecz.dom]?.nazwa} – ${s.kluby[s.superpucharMecz.gosc]?.nazwa} (mecz na żywo)` : "";
    rundy.push({ nazwa: `Superpuchar ${rokJesieni(sezon) + 1} — zapowiedź${zap2}`, etap: "superpuchar", data: iso(po.data), wchodza: [], wolnyLos: [], dogrywka: false, mecze: [] });
  }
  return { kod: "SP", nazwa: "STS Superpuchar Polski", organizator: "PZPN", logo: "Superpuchar Polski", rundy, uczestnikow: 2,
    zasady: ["Mistrz Polski kontra zdobywca Pucharu Polski (przy dublecie — finalista PP).", "Jeden mecz na stadionie mistrza, w lipcu przed startem Ekstraklasy.", "Remis po 90 minutach — od razu rzuty karne (bez dogrywki).", "Trofeum: patera; PZPN nie przewiduje nagród finansowych."],
    zrodla: [SUPERPUCHAR_2026, SUPERPUCHAR_ZASADY, SUPERPUCHAR_NAGRODY], nagrody: [{ za: "zdobywca", rzecz: "patera Superpucharu (bez premii PZPN)" }] };
}

/** Superpuchary regionalne — tylko tam, gdzie istnieją (scripts/audyt-wojewodztw/sprawdzone.ts, data/nagrodyZpn.ts): Dolny Śląsk. */
function superpucharyRegionalne(s: StanGry, sezon: number, woj: Rozgrywki[]): Rozgrywki[] {
  const dpp = woj.find((w) => w.kod === "DOL"); if (!dpp) return [];
  const rundy: RundaPuch[] = [];
  if (rokJesieni(sezon) === 2026) rundy.push({ nazwa: "Superpuchar Dolnego Śląska 2026", etap: "superpuchar", data: "2026-07-25", wchodza: [], wolnyLos: [], dogrywka: false,
    mecze: [{ id: "SPDOL|2026", data: "2026-07-25", dom: druzynaZNazwy(s, "Barycz Sułów", 5), gosc: druzynaZNazwy(s, "Górnik Polkowice", 4), gd: 0, gg: 0, zwyciezca: "n:Barycz Sułów", widzowie: 0, zKariery: true, wynikTekst: "Barycz Sułów (mistrz IV ligi) zdobywa Superpuchar — trofeum zostaje nad stawami milickimi" }] });
  // po sezonie: mistrz IV ligi dolnośląskiej vs zdobywca DPP (gdy region poza symulacją lig — najsilniejsza drużyna IV ligi)
  const iv = druzynyWojewodztwa(s, "DOL").filter((d) => d.klasa === "IV").sort((a, b) => b.sila - a.sila);
  const mojaIV = zpnSciezki(s.sciezka).kod === "DOL" ? s.ligi.find((l) => l.poziom === 5) : undefined;
  const mistrz = mojaIV ? iv.find((d) => d.id === [...mojaIV.kluby].sort((a, b) => (s.kluby[b]?.renoma ?? 0) - (s.kluby[a]?.renoma ?? 0))[0]) ?? iv[0] : iv[0];
  let rywal = dpp.zwyciezca; if (rywal && mistrz && rywal.nazwa === mistrz.nazwa) rywal = dpp.finalista;
  if (mistrz && rywal) {
    const data = `${rokJesieni(sezon) + 1}-07-24`;
    const m = zagraj(`SPDOL|${sezon}`, mistrz, rywal, data, { dogrywka: false, ziarno: ziarnoPucharow(s), kadra: dostawcaKadr(s, sezon) });
    rundy.push({ nazwa: `Superpuchar Dolnego Śląska ${rokJesieni(sezon) + 1} (termin szacunkowy)`, etap: "superpuchar", data, wchodza: [], wolnyLos: [], dogrywka: false, mecze: [m] });
  }
  return [{ kod: "SP-DOL", nazwa: "Superpuchar Dolnego Śląska", organizator: "Dolnośląski ZPN", rundy, uczestnikow: 2,
    zasady: ["Mistrz IV ligi dolnośląskiej kontra zdobywca JAXAN Dolnośląskiego Pucharu Polski, koniec lipca.", "Patera w prostokątnej ramie i medale dla zawodników.", "W pozostałych 15 województwach regionalny Superpuchar nie jest rozgrywany."],
    zrodla: (ZRODLA_PP_ZPN.DOL ?? []).filter((z) => /super/i.test(z.url)), nagrody: [{ za: "zdobywca", rzecz: "patera + medale" }] }];
}

// ——— nakładka kariery: mecze silnika gry ———
type HistP = { nazwa: string; faza: string; pary: { dom: string; gosc: string; wynik: string }[] };
function zwyciezcyZHistorii(s: StanGry, hist: HistP[], i: number): Set<string> {
  const p = s.puchar!; const dalej = new Set<string>([...(p.pole ?? []), p.zdobywcaRegion ?? "", p.zdobywcaGlowny ?? "", (p as { zdobywcaAI?: string }).zdobywcaAI ?? ""]);
  for (const h of hist.slice(i + 1)) for (const x of h.pary) { dalej.add(x.dom); dalej.add(x.gosc); }
  if (p.faza !== "odpadl" || (p.sciezka ?? []).some((x) => x.nazwa === hist[i].nazwa && x.awans)) dalej.add(s.mojKlub);
  return dalej;
}
function rundyZKariery(s: StanGry, faza: "regionalny" | "glowny"): RundaPuch[] {
  const p = s.puchar; if (!p?.historia?.length) return [];
  const hist = (p.historia as HistP[]); const out: RundaPuch[] = [];
  hist.forEach((h, i) => {
    if (h.faza !== faza) return; const zw = zwyciezcyZHistorii(s, hist, i);
    const mojMecz = (p.sciezka ?? []).some((x) => x.nazwa === h.nazwa);
    // mecz gracza bierzemy ze ścieżki (wynik z perspektywy gracza → odwracamy dla gospodarza); w historii bywa z wynikiem gracza
    const mecze: MeczPuch[] = h.pary.filter((x) => s.kluby[x.dom] && s.kluby[x.gosc] && !(mojMecz && (x.dom === s.mojKlub || x.gosc === s.mojKlub))).map((x, n) => {
      const d = druzynaZNazwy(s, s.kluby[x.dom].nazwa, s.kluby[x.dom].poziom), g = druzynaZNazwy(s, s.kluby[x.gosc].nazwa, s.kluby[x.gosc].poziom);
      return { id: `K|${i}|${n}`, data: "", dom: d, gosc: g, gd: 0, gg: 0, zwyciezca: zw.has(x.gosc) && !zw.has(x.dom) ? g.klucz : d.klucz, widzowie: 0, zKariery: true, wynikTekst: x.wynik };
    });
    const moj = (p.sciezka ?? []).find((x) => x.nazwa === h.nazwa); // mecz gracza (w historii są tylko pary pozostałych)
    if (moj && s.kluby[moj.przeciwnik] && s.kluby[s.mojKlub]) {
      const ja = druzynaZNazwy(s, s.kluby[s.mojKlub].nazwa, s.kluby[s.mojKlub].poziom), on = druzynaZNazwy(s, s.kluby[moj.przeciwnik].nazwa, s.kluby[moj.przeciwnik].poziom);
      const [d, g] = moj.uSiebie ? [ja, on] : [on, ja];
      const tekst = moj.uSiebie ? moj.wynik : moj.wynik.replace(/(\d+):(\d+)/g, (_, a, b) => `${b}:${a}`); // wynik z perspektywy gospodarza
      mecze.unshift({ id: `K|${i}|moj`, data: "", dom: d, gosc: g, gd: 0, gg: 0, zwyciezca: moj.awans ? ja.klucz : on.klucz, widzowie: 0, zKariery: true, wynikTekst: tekst });
    }
    out.push({ nazwa: h.nazwa, etap: faza === "glowny" ? "centralny" : /etap|podokr|stref|runda/i.test(h.nazwa) && !/Pucharu Polski/.test(h.nazwa) ? "podokreg" : "woj", data: "", wchodza: [], wolnyLos: [], mecze, dogrywka: true });
  });
  return out;
}

/** Sezon pucharowy kraju z nakładką kariery (to, co widzi gracz). */
export function sezonPucharow(s: StanGry, sezon = s.sezon): SezonPucharow {
  const baza = bazaSezonu(s, sezon);
  if (rokJesieni(sezon) !== rokJesieni(s.sezon) || !s.puchar) return baza;
  const p = s.puchar; const mojKod = zpnSciezki(s.sciezka).kod;
  const wojewodzkie = baza.wojewodzkie.map((w) => {
    if (w.kod !== mojKod) return w;
    const kar = rundyZKariery(s, "regionalny"); if (!kar.length) return w;
    const okreg = (p as { okreg?: string }).okreg;
    const inne = w.rundy.filter((r) => r.etap === "podokreg" && r.okreg !== okreg);
    const zw = p.zdobywcaRegion && s.kluby[p.zdobywcaRegion] ? druzynaZNazwy(s, s.kluby[p.zdobywcaRegion].nazwa, s.kluby[p.zdobywcaRegion].poziom) : undefined;
    // terminy: rundy okręgu gracza i etapu wojewódzkiego z kalendarza ZPN (wyrównane do końca)
    const daty = w.rundy.filter((r) => r.etap === "woj" || r.okreg === okreg).map((r) => r.data);
    kar.forEach((r, i) => { r.data = daty[i - (kar.length - daty.length)] ?? daty[0] ?? ""; });
    const fin = [...kar].reverse().find((r) => r.etap === "woj" && /^Finał/.test(r.nazwa))?.mecze[0];
    return { ...w, rundy: [...inne, ...kar], zwyciezca: zw, finalista: fin && zw ? (fin.dom.nazwa === zw.nazwa ? fin.gosc : fin.dom) : undefined };
  });
  let sts = baza.sts;
  const karG = rundyZKariery(s, "glowny");
  if (karG.length) {
    const dni = new Map(baza.sts.rundy.map((r) => [r.nazwa, r]));
    for (const r of karG) { const nr = RUNDY_STS.findIndex((x) => r.nazwa.startsWith(x) || (x === "I runda" && /1\/32/.test(r.nazwa))); const b = dni.get(RUNDY_STS[nr]); if (b) { r.data = b.data; r.daty = b.daty; r.nazwa = RUNDY_STS[nr]; } }
    const zg = p.zdobywcaGlowny ?? (p.fazaGry === "glowny" ? (p as { zdobywcaAI?: string }).zdobywcaAI : undefined);
    const fin = karG.find((r) => r.nazwa === "Finał")?.mecze[0];
    const zwS = zg && s.kluby[zg] ? druzynaZNazwy(s, s.kluby[zg].nazwa, s.kluby[zg].poziom) : undefined;
    sts = { ...baza.sts, rundy: karG, zwyciezca: zwS, finalista: fin && zwS ? (fin.dom.nazwa === zwS.nazwa ? fin.gosc : fin.dom) : undefined };
  }
  return { ...baza, wojewodzkie, sts };
}

/** API dla generatora pucharów europejskich: zdobywca i finalista STS PP sezonu (nazwa klubu; id, gdy klub jest w świecie gry). */
export function zdobywcaPP(s: StanGry, sezon = s.sezon): Druzyna | undefined {
  const zap = zapisKraju(s)[rokJesieni(sezon)]?.sts; if (zap) return druzynaZNazwy(s, zap.zw, 1);
  if (rokJesieni(sezon) === 2025) return druzynaZNazwy(s, "Górnik Zabrze", 1);
  return sezonPucharow(s, sezon).sts.zwyciezca;
}
export function finalistaPP(s: StanGry, sezon = s.sezon): Druzyna | undefined {
  const zap = zapisKraju(s)[rokJesieni(sezon)]?.sts; if (zap?.fin) return druzynaZNazwy(s, zap.fin, 1);
  if (rokJesieni(sezon) === 2025) return druzynaZNazwy(s, "Raków Częstochowa", 1);
  return sezonPucharow(s, sezon).sts.finalista;
}
/** Uczestnicy STS PP sezonu (do podglądu, testów i silnika gry). */
export function uczestnicyStsPP(s: StanGry, sezon = s.sezon) { return { tabele: tabelePoprzednie(s, sezon), zpn: zdobywcyZpnDoSts(s, sezon) }; }
