// Kluby AI w tle: każdy klub piramidy ma swój okres (ramy szczebla), decyzję o obozie (szansa zagranicy/kraju wg szczebla
// i kasy), sparingi w parach (oba kluby mają ten sam mecz w planie, bez kolizji z meczami o punkty, UEFA i własnym obozem),
// wyniki poza oficjalnymi statystykami. Plan liczony deterministycznie z ziarna kariery — bez zapisu w stanie (pamięć podręczna).
import type { Klub, StanGry, Zawodnik } from "../types";
import { profil, type Rodzaj } from "./szczeble";
import { MIEJSCA, zagraniczne } from "./osrodki";
import { zagraniczniDla } from "./rywaleZagraniczni";
import { formatSparingu, km, lokKlubu, wynikSparingu } from "./sparingi";
import { datyUefaKlubu, najwczesniejKlubu, ramyOkresu, type RamyOkresu } from "./terminy";
import type { PlanAI, SparingAI } from "./typy";
import { moralePrzygotowanAI } from "../rownowaga/kalendarzAI";
import { datyRundZpn } from "../generatorPucharow/terminy";
import { zpnSciezki } from "../zpn";
import { calk, iso, nrDnia, plusDni, rng, tasuj, wez, ziarnoKariery, zIso } from "./los";
import { efektKondycjiMiejsca } from "./oboz";
import { OBC, dzienTygodnia, faza, type TypDnia } from "./fazy";
import { PRZYGOTOWANIE, mnKondycjiDnia, stopienPrzygotowania, sufitZPrzygotowania, szansaUrazuPrzygotowan } from "./przygotowanie";
import { dzisiaj, losujUraz, nadajUraz } from "../urazy";
import { zLosem } from "../losuj";
import { przyNowejGrze } from "../resetModulow";

const pamiec = new Map<string, Record<string, PlanAI>>();
przyNowejGrze(() => pamiec.clear()); // paczka 1.14: klucz (ziarno kariery, sezon, klub) bywa ten sam w dwóch różnych grach — plany AI liczone od nowa

/** Plany wszystkich klubów AI (okres `rodzaj` bieżącego sezonu). */
export function planyAI(s: StanGry, rodzaj: Rodzaj): Record<string, PlanAI> {
  const kluby = Object.values(s.kluby).filter((k) => !k.pozaLiga && !k.pozaPiramida && k.id !== s.mojKlub && s.ligi[k.poziom - 1]);
  const klucz = `${ziarnoKariery(s)}|${s.sezon}|${rodzaj}|${s.mojKlub}|${kluby.length}|${s.uefa?.rok ?? ""}${rodzaj === "lato" && s.stykSezonuAI?.sezon === s.sezon ? "|g136" : ""}`; // G136: ramy styku sezonów (brak = klucz jak dotąd — stare zapisy)
  const z = pamiec.get(klucz); if (z) return z;
  const out = budujPlany(s, kluby, rodzaj, wejsciaPlanow(s, klucz, kluby));
  if (pamiec.size > 6) pamiec.clear();
  pamiec.set(klucz, out); return out;
}

const PROG_BOGATEGO: Record<number, number> = { 1: 5e6, 2: 2e6, 3: 7e5, 4: 2.2e5, 5: 7.5e4, 6: 2.8e4, 7: 9e3, 8: 3.7e3, 9: 2.5e3 };
type WejsciaPlanow = { b: string[]; u: Record<string, string[]> };
/** Sesja 2 (zapis = gra bez przerwy): plany liczone są raz, przy pierwszym użyciu, z kasy klubów i terminów UEFA z tej
 *  chwili — te wejścia idą do zapisu (s.okresAIWe), żeby plany po wczytaniu były te same co w grze bez przerwy. */
function wejsciaPlanow(s: StanGry, klucz: string, kluby: Klub[]): WejsciaPlanow {
  const juz = s.okresAIWe?.[klucz]; if (juz) return juz;
  const we: WejsciaPlanow = { b: kluby.filter((k) => k.kasa > PROG_BOGATEGO[k.poziom]).map((k) => k.id), u: {} };
  for (const k of kluby) { const d = datyUefaKlubu(s, k.id); if (d.length) we.u[k.id] = [...d]; }
  const sez = `|${s.sezon}|`; // tylko bieżący sezon (lato, zima)
  s.okresAIWe = { ...Object.fromEntries(Object.entries(s.okresAIWe ?? {}).filter(([kl]) => kl.includes(sez))), [klucz]: we };
  return we;
}

function budujPlany(s: StanGry, kluby: Klub[], rodzaj: Rodzaj, we: WejsciaPlanow): Record<string, PlanAI> {
  const bogaci = new Set(we.b);
  // G136 (sekcja 352): lato klubu od dnia po końcu JEGO ligi (awans/spadek — szczebel sprzed przełomu); ramy wg szczebla i tego dnia
  const ram = new Map<string, RamyOkresu>(); const ramy = (k: Klub) => { const n = najwczesniejKlubu(s, k.id, rodzaj); const kl = `${k.poziom}|${n ? iso(n) : ""}`; let r = ram.get(kl); if (!r) { r = ramyOkresu(s, k.poziom, rodzaj, n); ram.set(kl, r); } return r; };
  const plany: Record<string, PlanAI> = {};
  const wolne: Record<string, Set<string>> = {}; // dni dozwolone na sparing
  const zajete: Record<string, Set<string>> = {}; // dni z meczem ±1
  const potrzeba: Record<string, number> = {};
  const z0 = ziarnoKariery(s);
  let ppZpn: Date | undefined; if (rodzaj === "lato") { try { ppZpn = datyRundZpn(zpnSciezki(s.sciezka).kod, s.sezon, 6, 4)[0]; } catch { ppZpn = undefined; } }
  for (const k of kluby) {
    const r = rng(z0, "ai", s.sezon, rodzaj, k.id); const p = profil(k.poziom); const rm = ramy(k);
    const prz0 = plusDni(rm.start, rm.urlop);
    const uefa = new Set(we.u[k.id] ?? []); const wEuropie = [...uefa].some((d) => d >= iso(prz0) && d < iso(rm.koniec));
    // obóz: szansa wg szczebla, skorygowana kasą względem mediany szczebla (bogaci częściej za granicą)
    const bogaty = bogaci.has(k.id) ? 1.15 : 0.85;
    let oboz: PlanAI["oboz"];
    const x = r();
    const pz = wEuropie && rodzaj === "lato" ? 0 : Math.min(0.99, p.zagr[rodzaj] * bogaty), pk = Math.min(0.99, p.kraj[rodzaj] * bogaty);
    const dniPrz = rm.przygotowania;
    if (x < pz + pk && dniPrz > 8) {
      const zag = x < pz;
      const m = wez(MIEJSCA.filter((mm) => mm.pory.includes(rodzaj) && zagraniczne(mm) === zag && k.poziom >= mm.minPoziom && k.poziom <= mm.maxPoziom), r);
      if (m) {
        const dni = Math.min(dniPrz - 6, calk(r, p.dniObozu[0], p.dniObozu[1]) + (zag && rodzaj === "zima" ? 2 : 0));
        const od = plusDni(prz0, Math.max(k.poziom <= 2 ? 5 : 8, Math.min(Math.floor(dniPrz * 0.35), dniPrz - dni - 4)));
        oboz = { miejsceId: m.id, miasto: m.miasto || k.miasto, kraj: m.kraj, od: iso(od), dni: Math.max(1, dni) };
      }
    }
    plany[k.id] = { klubId: k.id, rodzaj, oboz, sparingi: [], urlop: rm.urlop, przygotowania: rm.przygotowania, start: iso(rm.start), koniec: iso(rm.koniec) };
    const zaj = new Set<string>(); for (const d of uefa) for (const o of [-1, 0, 1]) zaj.add(iso(plusDni(zIso(d), o)));
    if (ppZpn && k.poziom >= 4) for (const o of [-1, 0, 1]) zaj.add(iso(plusDni(ppZpn, o))); // 1. runda PP na szczeblu ZPN (środa)
    zaj.add(iso(plusDni(rm.koniec, -1))); zajete[k.id] = zaj;
    const w = new Set<string>();
    for (let d = plusDni(prz0, k.poziom <= 3 ? 3 : 5); d < plusDni(rm.koniec, -1); d = plusDni(d, 1)) {
      const t = iso(d); if (zaj.has(t)) continue;
      const dt = (d.getDay() + 6) % 7;
      const wObozie = oboz && t >= oboz.od && t < iso(plusDni(zIso(oboz.od), oboz.dni));
      if (wObozie && !zagraniczne(MIEJSCA.find((m) => m.id === oboz!.miejsceId)!)) continue; // krajowy obóz: bez sparingów krajowych w parach (zwykle 1 sparing lokalny)
      if (!wObozie && k.poziom >= 4 && dt !== 5 && dt !== 6 && dt !== 2) continue; // amatorzy grają w weekendy (i czasem w środę)
      if (!wObozie && k.poziom <= 3 && dt !== 5 && dt !== 6 && dt !== 2 && dt !== 3) continue;
      w.add(t);
    }
    wolne[k.id] = w;
    potrzeba[k.id] = calk(r, p.sparingi[rodzaj][0], p.sparingi[rodzaj][1]);
  }
  // 1) sparingi na obozach zagranicznych — z prawdziwymi klubami z krajów trenujących w regionie
  for (const k of kluby) {
    const pl = plany[k.id]; const ob = pl.oboz; if (!ob) continue;
    const m = MIEJSCA.find((x) => x.id === ob.miejsceId)!; if (!zagraniczne(m)) continue;
    const r = rng(z0, "ai-oboz", s.sezon, rodzaj, k.id);
    const pula = tasuj(zagraniczniDla(m.rywaleKraje, k.poziom, 1.3), r);
    const dni = [...wolne[k.id]].filter((t) => t >= ob.od && t < iso(plusDni(zIso(ob.od), ob.dni))).sort();
    let ost = "";
    for (const t of dni) {
      if (potrzeba[k.id] <= 0 || !pula.length) break;
      if (ost && (new Date(t).getTime() - new Date(ost).getTime()) / 864e5 < 2) continue;
      const ryw = pula.shift()!; const w = wynikSparingu(r, k.poziom, ryw.p);
      pl.sparingi.push({ data: t, dom: k.id, gosc: "", zagr: `${ryw.n} (${ryw.kraj})`, wynik: w, format: formatSparingu(k.poziom, r, { naObozie: true }), miejsce: `${m.miasto} (${m.kraj})` });
      potrzeba[k.id]--; ost = t; wolne[k.id].delete(t);
    }
  }
  // 2) pary krajowe: chętni wg kolejności z ziarna, partner blisko i na podobnym szczeblu, wolny w ten dzień (±2 dni)
  const r = rng(z0, "ai-pary", s.sezon, rodzaj);
  const kolejnosc = tasuj(kluby, r);
  const wolnyOd = (id: string, t: string) => !plany[id].sparingi.some((x) => Math.abs(new Date(x.data).getTime() - new Date(t).getTime()) < 2 * 864e5);
  for (let runda = 0; runda < 12; runda++) {
    let cos = false;
    for (const k of kolejnosc) {
      if (potrzeba[k.id] <= 0) continue;
      const lk = lokKlubu(k);
      const dni = tasuj([...wolne[k.id]].filter((t) => wolnyOd(k.id, t)), r).slice(0, 6);
      let ok = false;
      for (const t of dni) {
        const kand = kluby.filter((x) => x.id !== k.id && potrzeba[x.id] > 0 && Math.abs(x.poziom - k.poziom) <= 2 && wolne[x.id].has(t) && wolnyOd(x.id, t) && x.rezerwaDla !== k.id && k.rezerwaDla !== x.id && !plany[k.id].sparingi.some((sp) => sp.dom === x.id || sp.gosc === x.id));
        if (!kand.length) continue;
        kand.sort((a, b) => km(lk, lokKlubu(a)) + Math.abs(a.poziom - k.poziom) * 40 - km(lk, lokKlubu(b)) - Math.abs(b.poziom - k.poziom) * 40);
        const x = kand[Math.min(kand.length - 1, Math.floor(r() * Math.min(3, kand.length)))];
        if (km(lk, lokKlubu(x)) > (k.poziom <= 3 ? 450 : 90)) continue;
        const dom = (k.poziom > x.poziom ? r() < 0.75 : r() < 0.45) ? k : x, gosc = dom === k ? x : k;
        const rr = rng(z0, "wynik", s.sezon, rodzaj, dom.id, gosc.id, t);
        const sp: SparingAI = { data: t, dom: dom.id, gosc: gosc.id, wynik: wynikSparingu(rr, dom.poziom, gosc.poziom, 0.08), format: formatSparingu(Math.min(dom.poziom, gosc.poziom), rr, {}), miejsce: rodzaj === "zima" && dom.poziom >= 3 ? `${dom.miasto} (sztuczna murawa)` : dom.miasto };
        plany[k.id].sparingi.push(sp); plany[x.id].sparingi.push(sp);
        potrzeba[k.id]--; potrzeba[x.id]--; wolne[k.id].delete(t); wolne[x.id].delete(t);
        ok = cos = true; break;
      }
      if (!ok && runda > 4) potrzeba[k.id] = Math.max(0, potrzeba[k.id] - 1); // nie znalazł rywala — gra wewnętrzną gierkę
    }
    if (!cos) break;
  }
  for (const p of Object.values(plany)) p.sparingi.sort((a, b) => a.data.localeCompare(b.data));
  return plany;
}

/** Czy klub AI ma w danym dniu (±1) sparing lub jest na obozie zagranicznym (zajęty dla propozycji gracza). */
export function zajetyAI(s: StanGry, klubId: string, rodzaj: Rodzaj, data: string): string | null {
  const p = planyAI(s, rodzaj)[klubId]; if (!p) return null;
  if (data < iso(plusDni(zIso(p.start), p.urlop)) ) return "rywal ma jeszcze urlop";
  if (data >= p.koniec) return "rywal gra już mecze o punkty";
  if (p.oboz && data >= p.oboz.od && data < iso(plusDni(zIso(p.oboz.od), p.oboz.dni))) return `rywal jest na obozie (${p.oboz.miasto})`;
  if (p.sparingi.some((x) => Math.abs(new Date(x.data).getTime() - new Date(data).getTime()) < 2 * 864e5)) return "rywal ma w tym terminie inny sparing";
  if (datyUefaKlubu(s, klubId).some((d) => Math.abs(new Date(d).getTime() - new Date(data).getTime()) < 2 * 864e5)) return "rywal gra w tym terminie w pucharach";
  return null;
}

/** Efekt przygotowań klubów AI na start rundy (sesja 5, L3 — ta sama ścieżka co klub gracza, deterministycznie z ziarna
 *  kariery): dzień po dniu planu AI (rytm tygodnia szczebla — fazy.ts: dzienTygodnia, obóz, sparingi z planu, plan
 *  obciążeń zrównoważony) liczone są obciążenie i zmęczenie drużyny, urazy przeciążeniowe na treningach (ta sama szansa co
 *  u gracza — przygotowanie.ts: szansaUrazuPrzygotowan; bez pogody dnia), udział zawodnika w pracy i praca na obozie →
 *  przygotowanie P, sufit kondycji sufitZPrzygotowania(P) — 88 / 95 / 100 (L1) i ochrona w rundzie (L2). Zgranie i forma jak dotąd.
 *  Zwraca liczbę urazów treningowych i zawodników (tester obozów). */
export function efektPrzygotowanAI(s: StanGry, rodzaj: Rodzaj): { urazy: number; zawodnikow: number; wgPoziomu: Record<number, [number, number]> } {
  const plany = planyAI(s, rodzaj); const z0 = ziarnoKariery(s); const dzis = dzisiaj(s);
  const wynik = { urazy: 0, zawodnikow: 0, wgPoziomu: {} as Record<number, [number, number]> };
  for (const p of Object.values(plany)) {
    const k = s.kluby[p.klubId]; if (!k) continue;
    const r = rng(z0, "efekt", s.sezon, rodzaj, k.id);
    const m = p.oboz ? MIEJSCA.find((x) => x.id === p.oboz!.miejsceId) : undefined;
    const ob = m ? (zagraniczne(m) ? 2 : 1) : 0;
    const premiaObozu = m ? efektKondycjiMiejsca(m) : 0;
    const zaw = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
    // dni przygotowań: typ dnia, obciążenie, zmęczenie drużyny
    const prz0 = plusDni(zIso(p.start), p.urlop); const spar = new Set(p.sparingi.map((x) => x.data));
    const dni: { nr: number; typ: TypDnia; obc: number; zm: number; oboz: boolean; mnK: number }[] = [];
    let zm = 0;
    for (let d = 0; d < p.przygotowania; d++) {
      const data = plusDni(prz0, d); const t = iso(data); const f = faza(d, p.przygotowania);
      const naObozie = !!p.oboz && t >= p.oboz.od && t < iso(plusDni(zIso(p.oboz.od), p.oboz.dni));
      let typ: TypDnia = spar.has(t) ? "sparing" : dzienTygodnia(k.poziom, (data.getDay() + 6) % 7, naObozie, f);
      if (naObozie && m && zagraniczne(m) && t === p.oboz!.od && typ === "dwaTreningi") typ = "trening"; // dzień przylotu (jak u gracza)
      const obc = OBC[typ]; zm = Math.round((zm * 0.82 + obc) * 100) / 100;
      dni.push({ nr: nrDnia(data), typ, obc, zm, oboz: naObozie && typ !== "sparing", mnK: mnKondycjiDnia(typ, f, 1) });
    }
    const den = dni.reduce((a, x) => a + x.obc, 0);
    const wp = (wynik.wgPoziomu[k.poziom] ??= [0, 0]);
    for (const z of zaw) {
      wynik.zawodnikow++; wp[1]++;
      const rr = rng(z0, "uraz-ai", s.sezon, rodzaj, z.id);
      let zdrowyOd = z.uraz ? z.uraz.do : z.kontuzja > 0 ? (dni[0]?.nr ?? dzis) + z.kontuzja * 7 : -Infinity;
      let num = 0, pracaObozu = 0, nowy: { typ: string; dni: number; ciezki: boolean; koniec: number } | undefined;
      for (let d = 0; d < dni.length; d++) {
        const x = dni[d]; if (x.nr < zdrowyOd) continue;
        num += x.obc; if (x.oboz) pracaObozu += premiaObozu * x.mnK;
        if (x.obc > 0 && x.typ !== "sparing" && rr() < szansaUrazuPrzygotowan(z, { obc: x.obc, planUraz: 1, dzienPrzyg: d, zmeczenie: x.zm })) {
          const lekki = rr() < 0.7; const ziarno = Math.floor(rr() * 4294967296);
          const u = zLosem({ ziarno }, () => losujUraz(s, z, { lekki, murawa: rodzaj === "zima" ? "sztuczna" : undefined })); // osobny strumień — bez zużycia losu gry
          nowy = { ...u, koniec: x.nr + u.dni }; zdrowyOd = nowy.koniec; wynik.urazy++; wp[0]++;
        }
      }
      if (nowy && nowy.koniec > dzis && !(z.kontuzja > 0)) nadajUraz(s, z, nowy.typ, Math.min(nowy.dni, nowy.koniec - dzis), nowy.ciezki); // uraz trwa jeszcze na start rundy
      const P = stopienPrzygotowania(den > 0 ? num / den : 1, pracaObozu / PRZYGOTOWANIE.celObozu);
      z.przygotowanie = { p: Math.round(P * 1000) / 1000, k0: s.kolejka, sez: s.sezon };
      if (z.kontuzja > 0) continue;
      z.kondycja = Math.round(sufitZPrzygotowania(P) - r() * 3); // jak u gracza: kondycja dobija do sufitu, ostatnie sparingi ją lekko zbijają
      z.zgranie = Math.min(100, (z.zgranie ?? 70) + 2 + ob * 2 + Math.min(4, p.sparingi.length * 0.6));
      z.forma = Math.max(-5, Math.min(5, z.forma * 0.5 + (r() - 0.45) * 0.8));
    }
    if (k.id !== s.mojKlub) moralePrzygotowanAI(s, k, p); // łatka 1.10: urlop, dni wolne, dzień medialny, prezentacja — jak u gracza
  }
  return wynik;
}
