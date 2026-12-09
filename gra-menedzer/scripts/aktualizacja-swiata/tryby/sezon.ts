// TRYB „sezon” — przełom sezonów (pierwsze użycie: 2027/28). Jedno polecenie:
//   npx tsx scripts/nowy-sezon/index.ts analiza --sezon 2027/28 [--szczeble E,1L,2L,3L,IV,V,OKR,A,B,C] [--woj opolskie,…]
// Co robi (na sucho → raport MD+JSON; z --zastosuj → kopia zapasowa, zapis, walidacja, testy):
//  1. składy lig centralnych (Ekstraklasa, I, II liga): 90minut.pl + Transfermarkt (2 niezależne źródła) + reczne/sezon.csv,
//  2. grupy III ligi: 90minut.pl (+ wpisy gracza) — przydział klubów do grup,
//  3. IV liga → klasa C we wszystkich 16 województwach: regiowyniki.pl (narzędzia wielkiego audytu) + 90minut.pl (okręgi),
//     klasyfikacja: awans / spadek / przeniesienie między grupami / nowa drużyna / drużyna wycofana / nowa grupa,
//  4. baraże (90minut), nazwy lig ze sponsorem tytularnym, przepisy do potwierdzenia, polskie kluby w pucharach UEFA,
//  5. pakiet danych KAŻDEGO nowego klubu (tryby/kompletnosc.ts — istniejące skrypty, raport kompletności pól).
// Pliki województw z generatora (scripts/wojewodztwa/generuj.py) nie są edytowane — raport podaje polecenia regeneracji.
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "fs";
import { join } from "path";
import { czytajLigiCentralne, czytajNazwyLig, ustawNazweLigi, zapiszLigeCentralna, czytajRostery } from "../rdzen/dane";
import { domknijKopie, zrobKopie } from "../rdzen/kopia";
import { bezOgonkow, dopasujKlub, podobienstwoKlubow } from "../rdzen/nazwy";
import { dodajDoGrupy, indeksGrup, skrotKlubu, usunZGrupy, daneZLinii, type DaneKlubu, type GrupaGry } from "../rdzen/plikiLig";
import { zapiszRaport } from "../rdzen/raport";
import { PLIKI, WYJ_SEZONU, naGlownymDrzewie, plikGry } from "../rdzen/sciezki";
import { konfigSezonu, komunikatyKonfigu, normSezon, plikSezonu, potwierdzone, zapiszKonfig } from "../rdzen/konfigSezonu";
import { STAT, hostZablokowany } from "../rdzen/siec";
import { testyGry } from "../rdzen/testy";
import type { NazwaZrodla, Pewnosc, StanZrodla, Zmiana } from "../rdzen/typy";
import { porownajWalidacje, walidujCentralne } from "../rdzen/walidacja";
import { baraze90, liga90, ligaNazwa90, ligiSezonu90, ligiZpn90, okregi90, szczebel90 } from "../zrodla/minut90";
import { sezonReczny } from "../zrodla/reczne";
import { grupyRegio, KAT_SZCZEBEL, WOJ_REGIO } from "../zrodla/regio";
import { klubyLigiTM } from "../zrodla/transfermarkt";
import { polskieKlubyUefa } from "../zrodla/wikipedia";
import { pakietyNowychKlubow, type NowyKlub } from "./kompletnosc";

export interface OpcjeSezonu {
  sezon: string; zastosuj: boolean; woj?: string[]; szczeble?: string[]; bezSieci: boolean; jednoZrodlo: boolean;
  pakiety: boolean; limitPakietow: number; pelneTesty: boolean; regioKatalog?: string;
}

type Sz = "E" | "1L" | "2L" | "3L" | "IV" | "V" | "OKR" | "A" | "B" | "C";
const RANGA: Record<Sz, number> = { E: 0, "1L": 1, "2L": 2, "3L": 3, IV: 4, V: 5, OKR: 6, A: 7, B: 8, C: 9 };
const WSZYSTKIE: Sz[] = ["E", "1L", "2L", "3L", "IV", "V", "OKR", "A", "B", "C"];
const CENTRALNE = ["PKO BP Ekstraklasa", "Betclic 1. Liga", "Betclic 2. Liga"];
const SZ_CENTR: Record<string, 1 | 2 | 3> = { E: 1, "1L": 2, "2L": 3 };
const RZYM: Record<string, string> = { I: "I", II: "II", III: "III", IV: "IV" };

export function szczebelLigiGry(n: string): Sz | null {
  if (n === CENTRALNE[0]) return "E";
  if (n === CENTRALNE[1]) return "1L";
  if (n === CENTRALNE[2]) return "2L";
  if (/3\. Liga|III liga/i.test(n)) return "3L";
  if (/^IV liga/i.test(n)) return "IV";
  if (/^V liga/i.test(n)) return "V";
  if (/okręgow/i.test(n)) return "OKR";
  const m = n.match(/^Klasa ([ABC])\b/);
  return m ? (m[1] as Sz) : null;
}

interface KlubWGrze { liga: string; sz: Sz; grupa?: GrupaGry; woj?: string }

/** Cel: liga gry → co mówią źródła (nazwa w grze albo „§nowy:<nazwa źródła>”). */
interface Cel { liga: string; sz: Sz; woj?: string; zrodla: Map<NazwaZrodla, Set<string>>; dzialajace: Set<NazwaZrodla>; url: Record<string, string>; noweDane: Map<string, Partial<NowyKlub>> }

export async function polecenieSezon(o: OpcjeSezonu): Promise<number> {
  o.sezon = normSezon(o.sezon);
  const KS = konfigSezonu(o.sezon);           // brak pliku → szablon z poprzedniego sezonu + lista pól do potwierdzenia
  const kf = KS.zrodla;
  const szczeble = new Set<Sz>((o.szczeble?.length ? o.szczeble : WSZYSTKIE) as Sz[]);
  const wojWybrane = (o.woj?.length ? o.woj : Object.keys(WOJ_REGIO)).map((w) => Object.keys(WOJ_REGIO).find((k) => bezOgonkow(k) === bezOgonkow(w.toLowerCase()) || WOJ_REGIO[k].toLowerCase() === w.toLowerCase()) ?? w);
  const KAT = join(WYJ_SEZONU(o.sezon), "sezon");
  mkdirSync(KAT, { recursive: true });
  const zrodla: StanZrodla[] = [];
  const sekcje: { tytul: string; linie: string[] }[] = [];

  // ——— stan gry (tekstowo, działa na kopii) ———
  const centralne = czytajLigiCentralne();
  const grupy = indeksGrup();
  const gdzie = new Map<string, KlubWGrze>();
  ([1, 2, 3] as const).forEach((p) => centralne[p].forEach((k) => gdzie.set(k.nazwa, { liga: CENTRALNE[p - 1], sz: (["E", "1L", "2L"] as Sz[])[p - 1] })));
  const wojGrupy = (g: GrupaGry) => g.plikiOdwolan.map((p) => p.replace(/^src\/data\/|\.ts$/g, "")).map((x) => ({ malopolska: "małopolskie", slaskie: "śląskie", lodzkie: "łódzkie", dolnoslaskie: "dolnośląskie", swietokrzyskie: "świętokrzyskie", "warminsko-mazurskie": "warmińsko-mazurskie" } as Record<string, string>)[x] ?? x);
  for (const g of grupy) {
    const sz = szczebelLigiGry(g.liga);
    if (!sz || SZ_CENTR[sz]) continue;
    for (const k of g.kluby) if (!gdzie.has(k)) gdzie.set(k, { liga: g.liga, sz, grupa: g, woj: sz === "3L" ? undefined : wojGrupy(g)[0] });
  }
  const wszystkieNazwy = [...gdzie.keys()];
  const poWoj = new Map<string, string[]>();
  for (const [n, k] of gdzie) if (k.woj) poWoj.set(k.woj, [...(poWoj.get(k.woj) ?? []), n]);
  const centrIII = wszystkieNazwy.filter((n) => RANGA[gdzie.get(n)!.sz] <= 3);
  const mapuj = (n: string, woj?: string) => (woj ? dopasujKlub(n, [...(poWoj.get(woj) ?? []), ...centrIII]) : null) ?? dopasujKlub(n, centrIII) ?? (woj ? null : dopasujKlub(n, wszystkieNazwy));

  const cele = new Map<string, Cel>();
  const cel = (liga: string, sz: Sz, woj?: string) => { let c = cele.get(liga); if (!c) { c = { liga, sz, woj, zrodla: new Map(), dzialajace: new Set(), url: {}, noweDane: new Map() }; cele.set(liga, c); } return c; };
  // „reczne” (wpis gracza) to pojedyncze fakty, NIE pełny skład ligi — nie wchodzi do „działających” źródeł listy (inaczej
  // każdy klub ligi bez wpisu wyglądałby na wycofany); „nowy” z wpisu gracza dopasowujemy tylko dokładnie (gracz wie, że to nowy klub)
  const wpisz = (c: Cel, zr: NazwaZrodla, nazwaZr: string, woj: string | undefined, url: string, dane?: Partial<NowyKlub>, dokladnie = false) => {
    const g = dokladnie ? (gdzie.has(nazwaZr) ? nazwaZr : null) : mapuj(nazwaZr, woj);
    const klucz = g ?? `§nowy:${nazwaZr}`;
    if (!c.zrodla.has(zr)) c.zrodla.set(zr, new Set());
    c.zrodla.get(zr)!.add(klucz);
    if (zr !== "reczne") c.dzialajace.add(zr);
    c.url[zr] = url;
    if (!g) c.noweDane.set(klucz, { ...(c.noweDane.get(klucz) ?? {}), nazwa: nazwaZr, ...(dane ?? {}) });
  };

  // ═════ 1. Ligi centralne i III liga (90minut + Transfermarkt) ═════
  const ligiNazwy: { wewn: string; tytul90: string; url: string }[] = [];
  if (["E", "1L", "2L", "3L"].some((s) => szczeble.has(s as Sz))) {
    const l90 = o.bezSieci && !existsSync(join(KAT, "ligi90.json")) ? [] : await ligiSezonu90(kf.pelny, kf.id90);
    zrodla.push({ nazwa: "90minut", host: "www.90minut.pl", stan: l90.length ? "dziala" : (hostZablokowany("www.90minut.pl") ? "blokada" : "brak-danych"), uwagi: l90.length ? `ligi sezonu ${kf.pelny}: ${l90.map((x) => x.szczebel).join(", ")}` : `sezon ${kf.pelny} jeszcze nieopublikowany albo strona niedostępna` });
    for (const l of l90) {
      const sz = (l.szczebel.startsWith("3L") ? "3L" : l.szczebel) as Sz;
      if (!szczeble.has(sz)) continue;
      const L = await liga90(l.id);
      if (!L.druzyny.length) continue;
      const wewn = sz === "3L" ? `Betclic 3. Liga, gr. ${RZYM[l.szczebel.slice(3)] ?? l.szczebel.slice(3)}` : CENTRALNE[SZ_CENTR[sz] - 1];
      const c = cel(wewn, sz);
      for (const d of L.druzyny) wpisz(c, "90minut", d.nazwa, undefined, L.url, { id90: d.idKlub, szczebel: sz, liga: wewn });
      ligiNazwy.push({ wewn, tytul90: L.tytul || l.tytul, url: L.url });
    }
    const TM = kf.ligiTM;
    for (const t of TM) {
      const sz = (["E", "1L", "2L"] as Sz[])[t.poziom - 1];
      if (!szczeble.has(sz) || o.bezSieci) continue;
      const r = await klubyLigiTM(t.kod, t.slug, kf.rokTM);
      if (r.blokada || !r.kluby.length) { zrodla.push({ nazwa: "transfermarkt", host: "www.transfermarkt.pl", stan: r.blokada ? "blokada" : "brak-danych", uwagi: `${t.kod}: ${r.blokada ? r.blokada + " — nie obchodzimy" : r.brak ?? "pusta tabela (sezon nieopublikowany?)"}` }); continue; }
      const c = cel(CENTRALNE[t.poziom - 1], sz);
      for (const k of r.kluby) wpisz(c, "transfermarkt", k.nazwa, undefined, r.url, { idTM: k.id, szczebel: sz, liga: c.liga });
      zrodla.push({ nazwa: "transfermarkt", host: "www.transfermarkt.pl", stan: "dziala", uwagi: `${t.kod}: ${r.kluby.length} klubów` });
    }
  }

  // ═════ 2. IV liga → klasa C (regiowyniki + 90minut okręgi) ═════
  const regionalne = (["IV", "V", "OKR", "A", "B", "C"] as Sz[]).filter((s) => szczeble.has(s));
  const generowaneWoj = new Set<string>();
  const noweGrupy: string[] = [];
  if (regionalne.length) {
    const katRegio = o.regioKatalog ?? join(KAT, "regio");
    const rg = grupyRegio(katRegio, wojWybrane, kf.regio, o.bezSieci);
    zrodla.push({ nazwa: "regiowyniki", host: "regiowyniki.pl", stan: rg.blad || !Object.values(rg.zrodlo).some((g) => g.length) ? "brak-danych" : "dziala", uwagi: !rg.blad && !Object.values(rg.zrodlo).some((g) => g.length) ? `brak grup sezonu ${kf.regio} (jeszcze nieopublikowany)` : rg.blad ? `${rg.blad}; ${rg.log.slice(-300)}` : `grupy ${Object.values(rg.zrodlo).reduce((a, g) => a + g.length, 0)} (${Object.keys(rg.zrodlo).length} woj.), narzędzia audytu: zgodnosc_pobierz.py + zgodnosc.ts` });
    const okr = o.bezSieci ? {} : await okregi90(kf.id90);
    let ile90 = 0;
    for (const woj of wojWybrane) {
      const slug = WOJ_REGIO[woj];
      const gz = rg.zrodlo[slug] ?? [];
      const zg = rg.zgodnosc[woj];
      if (!zg) continue;
      const poUrl = new Map(gz.map((g) => [g.url, g]));
      // 90minut: ligi okręgu
      const ligi90w: { sz: Sz; nazwy: string[]; url: string }[] = [];
      if (okr[woj]) for (const l of await ligiZpn90(kf.id90, okr[woj])) {
        const sz = szczebel90(l.tytul) as Sz | null;
        if (!sz || !regionalne.includes(sz)) continue;
        const L = await liga90(l.id);
        if (L.druzyny.length) { ligi90w.push({ sz, nazwy: L.druzyny.map((d) => mapuj(d.nazwa, woj) ?? `§nowy:${d.nazwa}`), url: L.url }); ile90++; }
      }
      for (const w of zg.grupy) {
        const sz = szczebelLigiGry(w.liga);
        if (!sz || !regionalne.includes(sz)) continue;
        const g = poUrl.get(w.zrodlo);
        if (!g) continue;
        const c = cel(w.liga, sz, woj);
        const gr = grupy.find((x) => x.liga === w.liga);
        if (gr?.generowany) generowaneWoj.add(woj);
        for (const d of g.druzyny.filter((x) => !x.bezMeczow)) wpisz(c, "regiowyniki", d.nazwa, woj, g.url, { fid: d.id, woj, szczebel: sz, liga: w.liga, grupaUrl: g.url });
        // drugie źródło: liga 90minut tego samego szczebla o największym wspólnym składzie
        const mojeR = c.zrodla.get("regiowyniki")!;
        const best = ligi90w.filter((l) => l.sz === sz).map((l) => ({ l, wsp: l.nazwy.filter((n) => mojeR.has(n)).length })).sort((a, b) => b.wsp - a.wsp)[0];
        if (best && best.wsp >= Math.min(3, mojeR.size)) { c.zrodla.set("90minut", new Set(best.l.nazwy)); c.dzialajace.add("90minut"); c.url["90minut"] = best.l.url; }
      }
      for (const u of zg.bezOdpowiednika) { const g = poUrl.get(u); if (g && regionalne.includes((KAT_SZCZEBEL[g.kat] ?? "") as Sz)) noweGrupy.push(`${woj}: ${g.kat}/${g.grupa} (${g.n} drużyn) — ${g.url}`); }
    }
    if (Object.keys(okr).length) zrodla.push({ nazwa: "90minut", host: "www.90minut.pl", stan: "dziala", uwagi: `okręgi ZPN: ${Object.keys(okr).length}/16, ligi regionalne porównane: ${ile90}` });
  }

  // ═════ 3. Wpisy gracza (reczne/sezon.csv) — pewność „potwierdzona” ═════
  const wycofaneReczne: string[] = []; // wpis gracza „wycofany” (komunikat ZPN o wycofaniu drużyny) — bez ligi docelowej
  for (const w of sezonReczny()) {
    if (w.zmiana === "wycofany" && w.klub) { const k = mapuj(w.klub, w.wojewodztwo || undefined) ?? (gdzie.has(w.klub) ? w.klub : null); if (k) wycofaneReczne.push(k); continue; }
    if (!w.klub || !w.do_ligi) continue;
    const sz = szczebelLigiGry(w.do_ligi);
    if (!sz) continue;
    const c = cel(w.do_ligi, sz, w.wojewodztwo || undefined);
    wpisz(c, "reczne", w.klub, w.wojewodztwo || undefined, "reczne/sezon.csv", { miasto: w.miasto, woj: w.wojewodztwo, szczebel: sz, liga: w.do_ligi }, w.zmiana === "nowy");
  }

  // ═════ 3b. Dopasowanie reszty w obrębie ligi: nazwa źródła bez pary w grze ↔ klub tej ligi w grze, którego to źródło
  // „nie widzi” (np. „LZS Starowice Dolne” ↔ „LZS Starowice”, „LKS Kadłub (k. Strzelec Opolskich)” ↔ „Adamietz Kadłub”).
  // Pary zachłannie od najlepszego podobieństwa, próg 0,25 — tylko w obrębie jednej ligi, więc bez ryzyka pomylenia miejscowości.
  const czysta = (n: string) => n.replace(/\s*\([^)]*\)/g, "").trim();
  for (const c of cele.values()) {
    const wGrze = c.sz in SZ_CENTR ? centralne[SZ_CENTR[c.sz]].map((k) => k.nazwa) : (grupy.find((g) => g.liga === c.liga)?.kluby ?? []);
    for (const [zr, zbior] of c.zrodla) {
      if (zr === "reczne") continue; // wpis gracza nie jest listą ligi — nie parujemy go z „niewidzianymi” klubami
      const bez = [...zbior].filter((x) => x.startsWith("§nowy:"));
      const wolne = wGrze.filter((g) => !zbior.has(g));
      const pary = bez.flatMap((b) => wolne.map((g) => ({ b, g, p: podobienstwoKlubow(czysta(b.slice(6)), g) }))).filter((x) => x.p >= 0.25).sort((a, b) => b.p - a.p);
      const ub = new Set<string>(), ug = new Set<string>();
      for (const x of pary) {
        if (ub.has(x.b) || ug.has(x.g)) continue;
        ub.add(x.b); ug.add(x.g);
        zbior.delete(x.b); zbior.add(x.g);
        if (![...c.zrodla.values()].some((z) => z.has(x.b))) c.noweDane.delete(x.b);
      }
    }
  }

  // ═════ 4. Klasyfikacja zmian ═════
  const zmiany: Zmiana[] = [];
  let nr = 0;
  const dodaj = (z: Omit<Zmiana, "id">) => { const p = { id: `S${String(++nr).padStart(4, "0")}`, ...z } as Zmiana; zmiany.push(p); return p; };
  const niezal = (s: Set<NazwaZrodla>) => [...s].filter((x) => x !== "reczne").length;
  const pewn = (s: Set<NazwaZrodla>): Pewnosc => (s.has("reczne") || niezal(s) >= 2 ? "potwierdzona" : "jedno-zrodlo");
  const przybycia = new Map<string, { do: Cel; zr: Set<NazwaZrodla> }[]>();
  for (const c of cele.values()) {
    const wszyscy = new Set([...c.zrodla.values()].flatMap((s) => [...s]));
    for (const k of wszyscy) {
      if (!k.startsWith("§") && gdzie.get(k)?.liga === c.liga) continue;
      const zr = new Set([...c.zrodla].filter(([, s]) => s.has(k)).map(([z]) => z));
      przybycia.set(k, [...(przybycia.get(k) ?? []), { do: c, zr }]);
    }
  }
  const nowe: NowyKlub[] = [];
  for (const [k, lista] of przybycia) {
    lista.sort((a, b) => niezal(b.zr) - niezal(a.zr) || RANGA[a.do.sz] - RANGA[b.do.sz]);
    const [x] = lista;
    const sprzeczne = lista.length > 1 && niezal(lista[1].zr) >= niezal(x.zr);
    const zrodlaZm = [...x.zr].map((z) => ({ zrodlo: z, url: x.do.url[z] ?? "" }));
    if (k.startsWith("§nowy:")) {
      const d = x.do.noweDane.get(k) ?? {};
      const nazwa = k.slice(6);
      const nk: NowyKlub = { nazwa, liga: x.do.liga, szczebel: x.do.sz, woj: x.do.woj ?? d.woj, fid: d.fid, grupaUrl: d.grupaUrl, id90: d.id90, idTM: d.idTM, miasto: d.miasto };
      const z = dodaj({ rodzaj: "klub-nowy", opis: `Nowa drużyna w grze: ${nazwa} → ${x.do.liga}${x.do.woj ? ` (${x.do.woj})` : ""}`, pewnosc: sprzeczne ? "sprzeczna" : pewn(x.zr), zrodla: zrodlaZm, klub: nazwa, dane: { ...nk } });
      nowe.push({ ...nk, idZmiany: z.id });
      continue;
    }
    const teraz = gdzie.get(k)!;
    const ruch = RANGA[x.do.sz] < RANGA[teraz.sz] ? "awans" : RANGA[x.do.sz] > RANGA[teraz.sz] ? "spadek" : "przeniesienie";
    dodaj({ rodzaj: ruch === "przeniesienie" ? "grupa" : "liga-sklad", opis: `${ruch === "awans" ? "Awans" : ruch === "spadek" ? "Spadek" : "Zmiana grupy"}: ${k} — ${teraz.liga} → ${x.do.liga}`, pewnosc: sprzeczne ? "sprzeczna" : pewn(x.zr), zrodla: zrodlaZm, klub: k, dane: { ruch, z: teraz.liga, do: x.do.liga, szZ: teraz.sz, szDo: x.do.sz, woj: x.do.woj ?? teraz.woj } });
  }
  // kluby obecne w przetworzonych ligach, których nie podaje żadne działające źródło i nie mają nowego miejsca
  for (const c of cele.values()) {
    const wGrze = c.sz in SZ_CENTR ? centralne[SZ_CENTR[c.sz]].map((k) => k.nazwa) : (grupy.find((g) => g.liga === c.liga)?.kluby ?? []);
    for (const k of wGrze) {
      if (przybycia.has(k)) continue;
      const brakW = new Set([...c.dzialajace].filter((z) => !c.zrodla.get(z)?.has(k)));
      if (!brakW.size) continue;
      const nizej = WSZYSTKIE.filter((s) => RANGA[s] > RANGA[c.sz]);
      const pelnyZakres = nizej.every((s) => szczeble.has(s));
      const p: Pewnosc = brakW.size === c.dzialajace.size ? pewn(brakW) : "sprzeczna";
      dodaj({ rodzaj: "klub-wycofany", opis: `${c.liga}: ${k} — brak w składzie na ${o.sezon}${pelnyZakres ? " i w żadnej niższej grupie (wycofanie / fuzja / przeniesienie poza województwo)" : " — prawdopodobnie spadek do szczebla spoza przetworzonego zakresu"}`, pewnosc: p, zrodla: [...brakW].map((z) => ({ zrodlo: z, url: c.url[z] ?? "" })), klub: k, dane: { z: c.liga, pelnyZakres, woj: c.woj } });
    }
  }

  for (const k of wycofaneReczne) {
    const jest = zmiany.find((z) => z.rodzaj === "klub-wycofany" && z.klub === k);
    if (jest) { jest.pewnosc = "potwierdzona"; jest.dane = { ...jest.dane, pelnyZakres: true }; jest.zrodla.push({ zrodlo: "reczne", url: "reczne/sezon.csv" }); continue; }
    const t = gdzie.get(k);
    if (t && !przybycia.has(k)) dodaj({ rodzaj: "klub-wycofany", opis: `${t.liga}: ${k} — wycofany (wpis gracza)`, pewnosc: "potwierdzona", zrodla: [{ zrodlo: "reczne", url: "reczne/sezon.csv" }], klub: k, dane: { z: t.liga, pelnyZakres: true, woj: t.woj } });
  }

  // ═════ 5. Nazwy lig ze sponsorem tytularnym ═════
  const nazwyGry = czytajNazwyLig();
  const sponsor = (s: string) => bezOgonkow(s).toLowerCase().replace(/bank polski/g, "bp").replace(/\b(19|20)\d\d\/(19|20)\d\d\b/g, "").replace(/\b(ekstraklasa|i|ii|iii|iv|1|2|3|4|liga|gr|grupa)\b/g, " ").replace(/[^a-z ]/g, " ").replace(/\s+/g, " ").trim();
  for (const l of ligiNazwy) {
    const tytul = l.tytul90.replace(/\s*\d{4}\/\d{4}.*$/, "").trim();
    const obecna = nazwyGry[l.wewn] ?? l.wewn;
    if (!tytul || sponsor(tytul) === sponsor(obecna)) continue;
    const nowa = ligaNazwa90(tytul, l.wewn);
    dodaj({ rodzaj: "nazwa-ligi", opis: `Nazwa ligi: „${obecna}” → „${nowa}” (sponsor tytularny wg tytułu rozgrywek)`, pewnosc: "jedno-zrodlo", zrodla: [{ zrodlo: "90minut", url: l.url }], dane: { wewn: l.wewn, nowa } });
  }
  // nazwy z konfiguracji sezonu (potwierdzone przez człowieka = pewność jak wpis gracza)
  if (potwierdzone(KS, "ligi.nazwy")) for (const [wewn, nowa] of Object.entries(KS.ligi.nazwy)) {
    const obecna = nazwyGry[wewn] ?? wewn;
    if (nowa && nowa !== obecna && !zmiany.some((z) => z.rodzaj === "nazwa-ligi" && z.dane?.wewn === wewn)) dodaj({ rodzaj: "nazwa-ligi", opis: `Nazwa ligi (konfiguracja sezonu ${o.sezon}): „${obecna}” → „${nowa}”`, pewnosc: "potwierdzona", zrodla: [{ zrodlo: "reczne", url: `konfig/sezony/${plikSezonu(o.sezon)}.json` }], dane: { wewn, nowa } });
  }
  for (const w of sezonReczny().filter((x) => x.zmiana === "nazwa-ligi" && x.klub && x.do_ligi)) dodaj({ rodzaj: "nazwa-ligi", opis: `Nazwa ligi (wpis gracza): „${w.klub}” → „${w.do_ligi}”`, pewnosc: "potwierdzona", zrodla: [{ zrodlo: "reczne", url: "reczne/sezon.csv" }], dane: { wewn: w.klub, nowa: w.do_ligi } });

  // ═════ 6. Baraże, puchary UEFA, przepisy ═════
  if (!o.bezSieci) {
    const b = await baraze90(kf.id90);
    const b90 = b.wiersze.filter((w) => /\d+-\d+/.test(w) && w.length > 20);
    sekcje.push({ tytul: `Baraże ${o.sezon.replace("/", "/20")} (wyjaśnienie awansów i spadków)`, linie: b90.length ? [...b90, `źródło: ${b.url}`] : [`brak danych (${b.blokada ?? "strona baraży pusta — baraże sezonu jeszcze się nie odbyły albo nieopublikowane"}): ${b.url}`] });
    const u = await polskieKlubyUefa(kf.en);
    sekcje.push({ tytul: "Polskie kluby w pucharach UEFA", linie: u.blokada ? [`Wikipedia niedostępna (${u.blokada}) — program się wycofał, NIC nie obchodzi. Obsada pucharów: DZ_SEZON_EN=${kf.en} python3 scripts/kluby-europejskie/lista.py (sezon jako parametr) i scripts/kluby-uefa; plik gry: src/data/kluby-europejskie/sezon2026.ts (OBSADA_2026).`] : [...u.kluby.map((k) => `${k.puchar}: ${k.klub}`), ...u.zrodla.map((z) => `źródło: ${z}`), `Wpięcie do gry: DZ_SEZON_EN=${kf.en} python3 scripts/kluby-europejskie/lista.py → buduj (osobny potok, nie duplikujemy go).`] });
    for (const k of u.kluby) dodaj({ rodzaj: "puchary-europejskie", opis: `${k.puchar}: ${k.klub}`, pewnosc: "jedno-zrodlo", zrodla: u.zrodla.map((z) => ({ zrodlo: "wikipedia" as NazwaZrodla, url: z })), klub: k.klub, dane: k });
    zrodla.push({ nazwa: "wikipedia", host: "en.wikipedia.org", stan: u.blokada ? "blokada" : "dziala", uwagi: u.blokada ? `${u.blokada} — wycofanie bez ponawiania` : `puchary UEFA: ${u.kluby.length} polskich klubów` });
  }
  sekcje.push({ tytul: "Przepisy na nowy sezon — do potwierdzenia z uchwałami PZPN / regulaminami (wartości obecnie w grze)", linie: przepisyDoPotwierdzenia(KS) });
  if (noweGrupy.length) sekcje.push({ tytul: `Grupy źródła bez odpowiednika w grze (${noweGrupy.length}) — nowe grupy / reorganizacja (decyzja koordynatora: nowa ścieżka w pliku województwa albo regeneracja)`, linie: noweGrupy });
  if (generowaneWoj.size) sekcje.push({ tytul: "Województwa z generatora — zmiany NIE są wpisywane ręcznie", linie: [...generowaneWoj].map((w) => `${w}: DZ_SEZON_REGIO=${kf.regio} DZ_SEZON_90=${kf.id90} python3 scripts/wojewodztwa/generuj.py --woj ${bezOgonkow(w)} (potem --wpnij); zmiany z tabeli wyżej są podglądem tego, co zrobi generator`) });

  // ═════ 7. Decyzja „stosowana” ═════
  const regionalnaGen = (liga?: string) => !!liga && !!grupy.find((g) => g.liga === liga)?.generowany;
  for (const z of zmiany) {
    const ok = z.pewnosc === "potwierdzona" || (o.jednoZrodlo && z.pewnosc === "jedno-zrodlo");
    z.przepisy = [];
    if (z.rodzaj === "puchary-europejskie") { z.stosowana = false; z.przepisy.push("osobny potok (scripts/kluby-europejskie)"); continue; }
    if (regionalnaGen(String(z.dane?.z ?? "")) || regionalnaGen(String(z.dane?.do ?? "")) || (z.rodzaj === "klub-nowy" && regionalnaGen(String(z.dane?.liga ?? "")))) { z.stosowana = false; z.przepisy.push("województwo z generatora — przez generuj.py"); continue; }
    if (z.rodzaj === "klub-wycofany" && !z.dane?.pelnyZakres) { z.stosowana = false; z.przepisy.push("niepełny zakres szczebli — klub mógł spaść niżej; uruchom ze wszystkimi szczeblami"); continue; }
    z.stosowana = ok;
  }

  // ═════ 8. Pakiety nowych klubów + raport kompletności ═════
  let kompl: { linie: string[]; plik: string } | null = null;
  if (o.pakiety && nowe.length) {
    const doPakietu = nowe.slice(0, o.limitPakietow);
    kompl = await pakietyNowychKlubow(doPakietu, join(KAT, "pakiety"), { sezonRegio: kf.regio, id90: kf.id90, bezSieci: o.bezSieci, zastosuj: false, katalogRegio: o.regioKatalog ?? join(KAT, "regio") });
    if (nowe.length > doPakietu.length) kompl.linie.push(`… pominięto ${nowe.length - doPakietu.length} nowych klubów (limit --limit-pakietow ${o.limitPakietow}); dokończ: npx tsx scripts/nowy-sezon/index.ts kompletnosc --sezon ${o.sezon} --plik ${join(KAT, "nowe_kluby.json")}`);
    sekcje.push({ tytul: `Pakiet danych i kompletność NOWYCH klubów (${doPakietu.length})`, linie: kompl.linie });
  }
  writeFileSync(join(KAT, "nowe_kluby.json"), JSON.stringify(nowe, null, 1));
  // wykryte ze źródeł → konfiguracja sezonu (pole „wykryte”: podpowiedź do potwierdzenia, nic nie nadpisuje)
  const liczebnosc: Record<string, number> = {};
  for (const c of cele.values()) { const n = Math.max(0, ...[...c.zrodla.values()].map((x) => x.size)); if (n) liczebnosc[c.liga] = n; }
  KS.wykryte = { data: new Date().toISOString().slice(0, 10), nazwyLig90: Object.fromEntries(ligiNazwy.map((l) => [l.wewn, ligaNazwa90(l.tytul90, l.wewn)])), liczebnoscGrup: liczebnosc, grupyIIIligi: ligiNazwy.filter((l) => l.wewn.startsWith("Betclic 3.")).length || undefined };
  const pK = zapiszKonfig(KS);
  sekcje.unshift({ tytul: `Konfiguracja sezonu ${o.sezon} (${pK})`, linie: [...komunikatyKonfigu(), `potwierdzone: ${KS.status.potwierdzone.join(", ") || "—"}`, ...KS.status.doPotwierdzenia.map((x) => `DO POTWIERDZENIA: ${x}`), `wykryte ze źródeł (podpowiedź): ${JSON.stringify(KS.wykryte).slice(0, 900)}`, `potwierdzenie: npx tsx scripts/nowy-sezon/index.ts konfig --sezon ${o.sezon} --potwierdz okna,ligi.nazwy,…`] });

  const migracja = [
    "Składy lig i dane klubów czyta tylko `nowaGra` — ISTNIEJĄCE kariery mają własny świat w zapisie i NIE zmieniają się; nowe dane wchodzą do nowych karier.",
    "`nowaGra` zawsze startuje w sezonie 2026 (src/engine/swiat.ts) — żeby nowe kariery startowały w nowym sezonie, potrzebny osobny hak koordynatora (rok startu + kalendarz), NIE zrobiony automatycznie.",
    "Bezpieczna migracja trwających karier (propozycja, do decyzji): na przełomie sezonów w zapisie (src/ui/zapis.ts → krok migracji) podmienić składy lig AI wg listy zmian „stosowanych” z raportu JSON — z wyjątkiem ligi gracza (jego awans/spadek wynika z rozgrywek w grze, nie z rzeczywistości).",
  ];
  const param = { sezon: o.sezon, szczeble: [...szczeble].join(","), woj: o.woj?.length ? wojWybrane.join(",") : "wszystkie 16", gra: naGlownymDrzewie() ? "główne drzewo" : "KOPIA", jednoZrodlo: o.jednoZrodlo };
  const nazwa = `sezon_${o.sezon.replace("/", "-")}`;
  if (!o.zastosuj) {
    const p = zapiszRaport({ program: "nowy-sezon", tytul: `Program nowego sezonu — ${o.sezon}`, tryb: "na-sucho", parametry: param, zrodla, zmiany, sekcje, migracja }, join(WYJ_SEZONU(o.sezon), "raporty", nazwa));
    podsumuj(zmiany, p.md, nowe.length);
    return 0;
  }

  // ═════ 9. Zastosowanie ═════
  const przed = walidujCentralne();
  const doZmiany = new Set<string>([PLIKI.kluby, PLIKI.nazwyLig]);
  for (const z of zmiany.filter((x) => x.stosowana)) for (const l of [z.dane?.z, z.dane?.do, z.dane?.liga]) { const g = grupy.find((x) => x.liga === l); if (g) doZmiany.add(g.plik); }
  for (const g of grupy.filter((x) => CENTRALNE.includes(x.liga))) doZmiany.add(g.plik);
  const kopia = zrobKopie([...doZmiany], process.argv.slice(2).join(" "));
  const wynik = zastosujSezon(zmiany, grupy, centralne, nowe, kompl ? join(KAT, "pakiety") : null, o.sezon);
  domknijKopie(kopia);
  const walidacja = porownajWalidacje(przed, walidujCentralne());
  const r = czytajRostery();
  for (const p of [1, 2, 3] as const) for (const k of czytajLigiCentralne()[p]) if (!r[k.nazwa]) walidacja.push(`UWAGA: ${k.nazwa} (poziom ${p}) bez prawdziwej kadry — uruchom: npx tsx scripts/transfery-roszady/index.ts podglad --kluby "${k.nazwa}" (kadra z Transfermarktu) albo reczne/transfery.csv`);
  const testy = testyGry(o.pelneTesty, naGlownymDrzewie() ? [{ nazwa: "województwa (test-wojewodztwa)", polecenie: "npx tsx scripts/wojewodztwa/test-wojewodztwa.ts" }, { nazwa: "stroje 3+3 każdego klubu (stroje-komplet/tester)", polecenie: "npx tsx scripts/stroje-komplet/tester.ts" }] : []);
  sekcje.push({ tytul: "Zastosowanie", linie: [`zastosowano ${wynik.zastosowane} zmian`, ...wynik.uwagi] });
  const p = zapiszRaport({ program: "nowy-sezon", tytul: `Program nowego sezonu — ${o.sezon} ZASTOSOWANY`, tryb: "zastosuj", parametry: param, zrodla, zmiany, sekcje, walidacja, testy, migracja, kopia: kopia.znacznik }, join(WYJ_SEZONU(o.sezon), "raporty", nazwa + "_zastosowane"));
  podsumuj(zmiany, p.md, nowe.length);
  console.log(`Zastosowano ${wynik.zastosowane}; kopia ${kopia.znacznik}; walidacja: ${walidacja.filter((w) => w.startsWith("NOWE")).length} nowych błędów; testy: ${testy.map((t) => `${t.nazwa} ${t.wynik.startsWith("POMINIĘTE") ? "POMINIĘTE (praca na kopii)" : t.ok ? "OK" : "BŁĄD"}`).join(", ")}`);
  return testy.every((t) => t.ok) && !walidacja.some((w) => w.startsWith("NOWE")) ? 0 : 1;
}

function zastosujSezon(zmiany: Zmiana[], grupy: GrupaGry[], centralne: ReturnType<typeof czytajLigiCentralne>, nowe: NowyKlub[], katPakietow: string | null, sezon: string): { zastosowane: number; uwagi: string[] } {
  const uwagi: string[] = [];
  let ile = 0;
  const kom = `aktualizacja świata ${sezon}`;
  const pakiet = (n: string): Partial<DaneKlubu> => {
    if (!katPakietow || !existsSync(join(katPakietow, "propozycje.json"))) return {};
    const p = JSON.parse(readFileSync(join(katPakietow, "propozycje.json"), "utf8"))[n];
    return p?.stadion ? { stadion: p.stadion.v, adres: p.stadion.adres } : {};
  };
  // dane linii klubu z dowolnej grupy (przed zmianami) — do przeniesienia
  const daneKlubu = (n: string): DaneKlubu | null => {
    const c = ([1, 2, 3] as const).flatMap((p) => centralne[p]).find((k) => k.nazwa === n);
    for (const g of grupy) if (g.kluby.includes(n)) {
      const t = readFileSync(plikGry(g.plik), "utf8").split("\n").find((l) => l.includes(JSON.stringify(n)));
      const d = t ? daneZLinii(t, g.parametry) : null;
      if (d) return d;
    }
    return c ? { nazwa: c.nazwa, skrot: c.skrot, miasto: c.miasto } : null;
  };
  const sklad = { 1: centralne[1].map((k) => ({ ...k })), 2: centralne[2].map((k) => ({ ...k })), 3: centralne[3].map((k) => ({ ...k })) } as Record<1 | 2 | 3, { nazwa: string; skrot: string; miasto: string }[]>;
  const poziomCentr = (l: string) => (CENTRALNE.indexOf(l) + 1) as 0 | 1 | 2 | 3;
  const lustro = (liga: string) => grupy.filter((g) => g.liga === liga && !g.generowany); // m.in. kopia lig centralnych w malopolska.ts
  for (const z of zmiany.filter((x) => x.stosowana)) {
    if (z.rodzaj === "nazwa-ligi") { ustawNazweLigi(String(z.dane!.wewn), String(z.dane!.nowa)); ile++; continue; }
    const zL = String(z.dane?.z ?? ""), doL = String(z.dane?.do ?? z.dane?.liga ?? "");
    const nazwa = z.klub!;
    let dane: DaneKlubu | null = z.rodzaj === "klub-nowy" ? null : daneKlubu(nazwa);
    if (z.rodzaj === "klub-nowy") {
      const nk = nowe.find((x) => x.idZmiany === z.id)!;
      const pk = pakiet(nazwa);
      const miasto = nk.miasto || (pk.adres?.split(",").pop()?.trim()) || nazwa.split(" ").slice(1).join(" ") || nazwa;
      dane = { nazwa, miasto, skrot: skrotKlubu(nazwa), ...pk };
    }
    if (!dane) { uwagi.push(`${z.id}: brak danych linii klubu ${nazwa} — pominięto`); z.stosowana = false; continue; }
    // usunięcie ze starego miejsca
    if (zL) {
      const pz = poziomCentr(zL);
      if (pz) sklad[pz] = sklad[pz].filter((k) => k.nazwa !== nazwa);
      for (const g of lustro(zL)) usunZGrupy(g, nazwa);
    }
    if (z.rodzaj === "klub-wycofany") { ile++; continue; }
    const pd = poziomCentr(doL);
    if (pd && !sklad[pd].some((k) => k.nazwa === nazwa)) sklad[pd].push({ nazwa, skrot: dane.skrot, miasto: dane.miasto });
    const cele = lustro(doL);
    if (!pd && !cele.length) { uwagi.push(`${z.id}: brak grupy „${doL}” w plikach gry — pominięto`); continue; }
    for (const g of cele) dodajDoGrupy(g, dane, kom);
    ile++;
  }
  ([1, 2, 3] as const).forEach((p) => { if (JSON.stringify(sklad[p]) !== JSON.stringify(centralne[p].map(({ nazwa, skrot, miasto }) => ({ nazwa, skrot, miasto })))) zapiszLigeCentralna(p, sklad[p].map(({ nazwa, skrot, miasto }) => ({ nazwa, skrot, miasto })), `${CENTRALNE[p - 1]} ${sezon} — ${kom} (źródła w raporcie programu)`); });
  for (const p of [1, 2, 3] as const) if (sklad[p].length !== 18) uwagi.push(`${CENTRALNE[p - 1]}: ${sklad[p].length} drużyn (oczekiwane 18) — sprawdź zmiany niezastosowane`);
  // pakiety nowych klubów: rok, barwy, pojemność, stadion → słowniki gry (scal.py z audytu, DZ_GRA → kopia)
  if (katPakietow && existsSync(join(katPakietow, "propozycje.json"))) {
    const stos = new Set(zmiany.filter((x) => x.stosowana && x.rodzaj === "klub-nowy").map((x) => x.klub!));
    const prop = JSON.parse(readFileSync(join(katPakietow, "propozycje.json"), "utf8"));
    const wyb = Object.fromEntries(Object.entries(prop).filter(([k]) => stos.has(k)));
    if (Object.keys(wyb).length) {
      const p = join(katPakietow, "propozycje_stosowane.json");
      writeFileSync(p, JSON.stringify(wyb, null, 1));
      uwagi.push(`pakiety → słowniki gry: python3 scripts/audyt-wojewodztw/scal.py ${p} (wołane przez tryb kompletnosc --zastosuj; tu tylko plik wejściowy)`);
    }
  }
  return { zastosowane: ile, uwagi };
}

function przepisyDoPotwierdzenia(KS: ReturnType<typeof konfigSezonu>): string[] {
  const out: string[] = [];
  const P = KS.przepisy;
  const pew = potwierdzone(KS, "przepisy");
  out.push(`Konfiguracja ${KS.sezon}: młodzieżowiec — rocznik ${P.mlodziezowiec.rocznikOd} i młodsi, na boisku: ${Object.entries(P.mlodziezowiec.liczba).map(([k, v]) => `${k} ${v}`).join(", ")} (${potwierdzone(KS, "przepisy.mlodziezowiec") ? "potwierdzone" : "DO POTWIERDZENIA"}; ${P.mlodziezowiec.zrodlo})`);
  try {
    // eslint-disable-next-line @typescript-eslint/no-var-requires
    const kl = require("../../../src/engine/kadryLimity/przepisy");
    for (const sz of ["ekstraklasa", "1liga", "2liga", "3liga"]) {
      const g = kl.przepisyKadrySzczebla(sz).limit, k = P.limityKadr[sz];
      out.push(`limit kadry ${sz}: gra ${g}, konfiguracja ${k ?? "—"}${k && k !== g ? " ⚠ RÓŻNICA — program sprawdza limit z konfiguracji; silnik gry (src/engine/kadryLimity/przepisy.ts) do zmiany przez koordynatora" : ""}`);
    }
    const a = kl.LISTA_A_EKSTRAKLASY, b = kl.LISTA_B_EKSTRAKLASY;
    if (JSON.stringify(a) !== JSON.stringify(P.listaA)) out.push(`lista A Ekstraklasy: gra ${JSON.stringify(a)}, konfiguracja ${JSON.stringify(P.listaA)} ⚠ RÓŻNICA`);
    if (JSON.stringify(b) !== JSON.stringify(P.listaB)) out.push(`lista B Ekstraklasy: gra ${JSON.stringify(b)}, konfiguracja ${JSON.stringify(P.listaB)} ⚠ RÓŻNICA`);
  } catch (e) { out.push(`(nie udało się wczytać przepisów gry: ${String(e).slice(0, 120)})`); }
  if (!pew) out.push(`Przepisy sezonu ${KS.sezon} NIEPOTWIERDZONE (szablon) — sprawdź uchwały PZPN i regulaminy, potem: npx tsx scripts/nowy-sezon/index.ts konfig --sezon ${KS.sezon} --potwierdz przepisy.mlodziezowiec,przepisy.limityKadr`);
  out.push(
    "Młodzieżowiec w grze: src/engine/przepisyPzpn/rejestr.ts, src/engine/lista2Reszta/mlodziezowiec.ts — rocznik z konfiguracji wymaga haka w silniku (do decyzji koordynatora).",
    "Liczba drużyn, awanse/spadki, baraże (regulaminy ZPN) → src/engine/regulyZpn.ts; kalendarz rund → src/engine/kalendarz.ts (audyt: scripts/audyt-wojewodztw/kalendarz_regio.py).",
    "Treść uchwał PZPN to PDF-y bez stałego formatu — program NIE zgaduje zmian przepisów; wartości wpisuje i potwierdza człowiek w konfig/sezony/RRRR-RR.json.",
  );
  return out;
}

function podsumuj(zmiany: Zmiana[], md: string, nowych: number): void {
  const l = (p: Pewnosc) => zmiany.filter((z) => z.pewnosc === p).length;
  console.log(`Zmiany: potwierdzone ${l("potwierdzona")}, jedno źródło ${l("jedno-zrodlo")}, sprzeczne ${l("sprzeczna")}; do zastosowania ${zmiany.filter((z) => z.stosowana).length}; nowych klubów ${nowych}.`);
  console.log(`Ruch: ${Object.entries(STAT).map(([h, s]) => `${h} ${s.zapytania}+${s.pamiec}p${s.blokada ? " BLOKADA" : ""}`).join(", ")}`);
  console.log(`Raport: ${md}`);
}
