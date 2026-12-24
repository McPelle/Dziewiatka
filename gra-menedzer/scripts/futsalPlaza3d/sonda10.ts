// 2.1.23 (d): sonda 10 sezonów hali i plaży — świat menedżera i świat zawodnika w JEDNYM przebiegu, dzień po dniu (dalejDzien / dalejDzienZawodnika).
// Co sezon (na przełomie) pełna piramida FP sezonu na KOPII stanu hali i plaży (stan gry przywracany — sonda nie zmienia przebiegu świata):
//  • finanse (budzet.ts): kwoty skończone i nieujemne, fundusz zawodników ≥ 0, premie ≤ 30% funduszu, amatorzy bez deficytu (gmina), deficyty i dryf przychodów;
//  • kadry (skladyFP.ts): kadra i piątka każdej drużyny, bramkarz pierwszy, wiek 18–45, bez duplikatów osób w lidze i w lidze tej samej dyscypliny;
//  • awanse/spadki (piramida.ts, finaly.ts): liczba drużyn każdej ligi stała, bilans stref na stykach (w dół = w górę), pary ZPN, baraże (dwumecz) i finały rozstrzygnięte.
// W trakcie gry: wyjątki, widokFP osób z undefined/NaN, finały świata (st.finaly) rozliczone po terminie, kadry i budżety lig z udziałem osób.
// Uruchomienie: npx tsx scripts/futsalPlaza3d/sonda10.ts [--sezony N] (10 sezonów ok. 30–40 min). Kod wyjścia 1 przy anomalii.
import { ustawZiarno } from "../testy-gry/srodowisko";
(async () => {
  const { swiatKariery } = await import("../latka19/scenariusz"); const FP = await import("../../src/engine/futsalPlaza");
  const FS = await import("../../src/engine/futsalPlaza/stan"); const SK = await import("../../src/engine/futsalPlaza/skladyFP");
  const { rozgrywki } = await import("../../src/engine/futsalPlaza/rozgrywki");
  const { dalejDzien } = await import("../../src/engine/dzien"); const { nowySezon, przejmijKlub, wolneKlubyDlaZwolnionego } = await import("../../src/engine/sezon");
  const { dalejDzienZawodnika } = await import("../../src/engine/karieraZawodnika/dzien"); const { osobyB } = await import("../../src/engine/smaczkiB/stan");
  const arg = (n: string, d: number) => { const i = process.argv.indexOf(n); return i > 0 ? Number(process.argv[i + 1]) : d; }; const NS = arg("--sezony", 10), DNI = arg("--dni", 366 * NS + 40); const czas = () => Math.round(performance.now() / 1000);
  const ZLE = /\bundefined\b|\bNaN\b|\bInfinity\b|\[object Object\]/; const anomalie: string[] = []; const juz = new Set<string>(); const an = (t: string) => { if (juz.has(t)) return; juz.add(t); if (anomalie.length < 400) anomalie.push(t); };
  const ZPN = ["dolnośląskie", "kujawsko-pomorskie", "lubelskie", "lubuskie", "łódzkie", "małopolskie", "mazowieckie", "opolskie", "podkarpackie", "podlaskie", "pomorskie", "śląskie", "świętokrzyskie", "warmińsko-mazurskie", "wielkopolskie", "zachodniopomorskie"];
  // III liga ZPN — regiony, które gra tworzy (oferta: ligaFP(…, klub.woj)): województwa z klubem z wpisanym województwem oraz „PL” (klub bez wpisu)
  const ligi = (s: any): [string, string | undefined][] => [["fEkstra", undefined], ["fI", "mazowieckie"], ["fI", "śląskie"], ["fII", "mazowieckie"], ["fII", "pomorskie"], ["fII", "śląskie"], ["fII", "małopolskie"],
    ["fZPN", undefined], ...[...new Set((Object.values(s.kluby) as any[]).filter((k) => k.woj).map((k) => FP.regionLigi("fZPN", 4, k.woj).id))].sort().map((w) => ["fZPN", w] as [string, string]), ["pEkstra", undefined], ["pI", undefined]];
  const SCHEMAT = ["fEkstra", "fI", "fII", "fZPN", "pEkstra", "pI"];
  const sr = (x: number[]) => x.reduce((a, b) => a + b, 0) / Math.max(1, x.length); const zl = (x: number) => Math.round(x).toLocaleString("pl-PL").replace(/\u00a0/g, " ");
  const sum = (x: { kwota: number }[]) => x.reduce((a, y) => a + y.kwota, 0);
  // statystyki zbiorcze: grupa ligi (kod) → per sezon
  type St = { prz: number[]; def: number; n: number; kadMin: number; kadSr: number[]; bezBR: number; puste: number; wiekZly: number; dupL: number; dupD: number; druzyny: Set<number> };
  const nowa = (): St => ({ prz: [], def: 0, n: 0, kadMin: 99, kadSr: [], bezBR: 0, puste: 0, wiekZly: 0, dupL: 0, dupD: 0, druzyny: new Set<number>() });
  const wynik: Record<string, Record<string, St>> = {}; const bilans: string[] = []; const seria: string[] = []; const sw: Record<string, { dni: number; wyj: number; widoki: number; zleWidoki: number; finaly: number; nierozl: number; ligiOsob: number; zleLigi: number; osoby: number; sezony: number; zwolnienia: number }> = {};

  /** Kadry ligi: anomalie i statystyki; `wDysc` — id → klucz ligi (duplikaty między ligami tej samej dyscypliny). */
  function kadry(s: any, L: any, st: St | undefined, wDysc: Map<string, string>, tag: string) {
    const K = SK.kadryLigiFP(s, L); const wl = new Set<string>(); let lacznie = 0;
    K.forEach((k: string[], i: number) => { const dr = L.druzyny[i]?.nazwa; lacznie += k.length; if (st) st.kadMin = Math.min(st.kadMin, k.length);
      if (k.length < 5) { if (st) st.puste++; an(`${tag} ${L.key}: kadra ${dr} — ${k.length} osób`); }
      if (!k.length || s.zawodnicy[k[0]]?.poz !== "BR") { if (st) st.bezBR++; an(`${tag} ${L.key}: ${dr} bez bramkarza na 1. miejscu kadry`); }
      for (const id of k) { const z = s.zawodnicy[id]; if (!z) { an(`${tag} ${L.key}: ${dr} — brak osoby ${id}`); continue; }
        if (!((z.wiek ?? 0) >= 18 && z.wiek <= 45)) { if (st) st.wiekZly++; an(`${tag} ${L.key}: ${dr} — wiek ${z.wiek} (${id})`); }
        if (wl.has(id)) { if (st) st.dupL++; an(`${tag} ${L.key}: ${id} w dwóch drużynach ligi`); } wl.add(id);
        const inna = wDysc.get(id); if (inna && inna !== L.key) { if (st) st.dupD++; if (st ? st.dupD <= 3 : true) an(`${tag} ${L.key}: ${id} (${z.imie} ${z.nazwisko}) także w ${inna}`); } else wDysc.set(id, L.key); }
      const sk = SK.skladMeczowyFP(s, L, i); if (sk.piatka.length !== 5 || sk.piatka.some((x: string) => !k.includes(x)) || ZLE.test(JSON.stringify(sk))) { if (st) st.puste++; an(`${tag} ${L.key}: ${dr} — piątka ${sk.piatka.length}`); }
    });
    if (st) st.kadSr.push(lacznie / Math.max(1, K.length));
  }
  /** Budżety ligi: anomalie; zwraca średnie przychody własne (bez gminy). */
  function budzety(s: any, L: any, st: St | undefined, tag: string): number {
    const p: number[] = [];
    for (const d of L.druzyny) { const b = FP.budzetDruzyny(s, L, d.nazwa, L.kod === "fEkstra" ? 150 : 60);
      if (ZLE.test(JSON.stringify(b)) || ![...b.przychody, ...b.koszty].every((x: any) => Number.isFinite(x.kwota) && x.kwota >= 0) || !Number.isFinite(b.saldo)) an(`${tag} ${L.key}: budżet ${d.nazwa} — kwota ujemna/nieskończona`);
      const w = b.koszty.find((x: any) => x.tytul.startsWith("wynagrodzenia"))?.kwota ?? 0, pr = b.koszty.find((x: any) => x.tytul.startsWith("premie"))?.kwota ?? 0;
      const amator = L.dysc === "plaza" || L.kod === "fZPN";
      if (!amator && pr > Math.round((w + pr) * 0.3 / 100) * 100 + 100) an(`${tag} ${L.key}: ${d.nazwa} premie ${pr} > 30% funduszu ${w + pr}`);
      if (amator && b.saldo < 0) an(`${tag} ${L.key}: ${d.nazwa} amatorzy z deficytem ${b.saldo} (gmina nie domyka)`);
      const g = b.przychody.find((x: any) => x.tytul.startsWith("gmina"))?.kwota ?? 0; p.push(sum(b.przychody) - g);
      if (st) { st.n++; if (b.saldo < -1000) st.def++; } }
    return sr(p);
  }
  /** Pełna piramida sezonu `sez` na kopii stanu hali i plaży. */
  function piramida(s: any, sez: number, tag: string) {
    const kopia = s.futsalPlaza ? structuredClone(s.futsalPlaza) : undefined; const zw = s.zawodnicy; s.zawodnicy = { ...zw }; // osobna pamięć kadr (skladyFP: cache wg s.zawodnicy)
    try {
      const Ls: any[] = []; const wDysc = { futsal: new Map<string, string>(), plaza: new Map<string, string>() };
      for (const [kod, woj] of ligi(s)) { const L = FP.ligaFP(s, kod, kod.startsWith("p") ? sez + 1 : sez, woj);
        L.wyniki = L.terminarz.map((k: any, ki: number) => L.wyniki[ki] ?? k.map(([a, b]: [number, number]) => FP.symulujMecz(s, L, ki, a, b))); Ls.push(L);
        const g = kod; const st = ((wynik[tag] ??= {})[g] ??= nowa()); st.druzyny.add(L.druzyny.length);
        if (L.druzyny.length !== rozgrywki(kod).druzyn) an(`${tag} ${L.key}: ${L.druzyny.length} drużyn zamiast ${rozgrywki(kod).druzyn}`);
        if (new Set(L.druzyny.map((d: any) => d.nazwa)).size !== L.druzyny.length) an(`${tag} ${L.key}: powtórzona nazwa drużyny`);
        if (L.wyniki.flat().some((m: any) => !Number.isFinite(m.ga) || !Number.isFinite(m.gb))) an(`${tag} ${L.key}: wynik meczu nieskończony`);
        (st as any).przS ??= {}; ((st as any).przS[sez] ??= []).push(budzety(s, L, st, tag)); kadry(s, L, st, wDysc[L.dysc as "futsal" | "plaza"], tag); }
      // strefy i bilans na stykach
      const T = (L: any) => FP.tabelaFP(L); const ile = (L: any, r: string) => T(L).filter((_: any, i: number) => FP.strefa(L.kod, i + 1, T(L).length) === r).length;
      const po = (kod: string) => Ls.filter((L) => L.kod === kod); const dz = (L: any) => L.terminy[L.terminy.length - 1];
      const bar = (key: string, A: any, B: any, start: string) => { const F: any = { key, typ: "baraz", dysc: "futsal", sezon: sez, nazwa: key, druzyny: [A, B], mecze: [], pokazane: 0, klasyfikacja: [], koniec: "" };
        FP.dwumecz(s, F, start); const k = F.klasyfikacja; if (F.mecze.length !== 2 || k.length !== 2 || new Set(k).size !== 2 || !k.every((x: number) => x === 0 || x === 1) || ZLE.test(JSON.stringify(F))) { an(`${tag} ${key}: baraż nierozstrzygnięty`); return 0; } return 1; };
      const dr = (L: any, poz: number) => { const w = T(L)[poz - 1]; return { nazwa: L.druzyny[w.i].nazwa, miasto: L.druzyny[w.i].miasto, sila: L.druzyny[w.i].sila }; };
      const [fI1, fI2] = po("fI"); const barI = bar(`bar|fI|${sez}`, dr(fI1, 2), dr(fI2, 2), dz(fI1));
      const pary = new Map<string, string>(); for (const w of ZPN) { const p = FP.paraZPN(sez, w); if (!p || FP.paraZPN(sez, p) !== w || p === w) an(`${tag} ${sez}: para ZPN ${w} → ${p}`); else pary.set([w, p].sort().join("-"), w); }
      let barZ = 0; for (const [k] of pary) { const [a, b] = k.split("-"); const La = po("fZPN").find((L) => L.key.endsWith(`|${a}`)), Lb = po("fZPN").find((L) => L.key.endsWith(`|${b}`));
        if (!La && !Lb) { barZ++; continue; } // obie ligi poza światem gry — baraż w tle (fikcyjne drużyny, finaly.fikcyjna)
        if ((La && ile(La, "baraz") !== 1) || (Lb && ile(Lb, "baraz") !== 1)) { an(`${tag} ${sez}: para ZPN ${k} bez mistrza`); continue; }
        const L0 = (La ?? Lb)!; const ich = La && Lb ? dr(Lb, 1) : { nazwa: "rywal spoza świata", miasto: "", sila: dr(L0, 1).sila }; barZ += bar(`bar|fZPN|${sez}|${k}`, dr(L0, 1), ich, dz(L0)); }
      const styk = [
        ["fEkstra↔fI", ile(po("fEkstra")[0], "spadek"), po("fI").reduce((a, L) => a + ile(L, "awans"), 0) + barI],
        ["fI↔fII", po("fI").reduce((a, L) => a + ile(L, "spadek"), 0), po("fII").reduce((a, L) => a + ile(L, "awans"), 0)],
        ["fII↔fZPN", po("fII").reduce((a, L) => a + ile(L, "spadek"), 0), barZ],
        ["pEkstra↔pI", ile(po("pEkstra")[0], "spadek"), ile(po("pI")[0], "awans")],
      ] as [string, number, number][];
      for (const [n, d, g] of styk) if (d !== g) an(`${tag} ${sez}: styk ${n} — spada ${d}, awansuje ${g}`);
      bilans.push(`${tag.padEnd(9)} ${sez}/${String(sez + 1).slice(2)} | ${styk.map(([n, d, g]) => `${n} ${d}↓/${g}↑`).join(" | ")} | baraże fI ${barI}/1, ZPN ${barZ}/8`);
      // play-off FE i turniej MP plaży (rozliczLige bez osób) — klasyfikacja pełna
      for (const L of [po("fEkstra")[0], po("pEkstra")[0]]) { L.rozliczona = false; FP.rozliczLige(s, L, [], dz(L)); const F = FS.stanFP(s).finaly?.[`${L.kod === "fEkstra" ? "po" : "mp"}|${L.key}`];
        if (!F || F.klasyfikacja.length !== 8 || new Set(F.klasyfikacja).size !== 8 || ZLE.test(JSON.stringify(F))) an(`${tag} ${L.key}: faza finałowa nierozstrzygnięta`); }
    } catch (e) { an(`${tag} piramida ${sez}: wyjątek ${(e as Error).message.slice(0, 160)}`); }
    finally { s.zawodnicy = zw; if (kopia) s.futsalPlaza = kopia; else delete s.futsalPlaza; }
  }

  for (const tryb of ["menedzer", "zawodnik"] as const) {
    const tag = tryb === "menedzer" ? "menedżer" : "zawodnik"; ustawZiarno(tryb === "menedzer" ? 2026 : 7); const s: any = swiatKariery(tryb === "menedzer" ? 4321 : 2026, tryb);
    const zid = tryb === "zawodnik" ? s.karieraZawodnika.zawodnikId : undefined; const x = (sw[tag] = { dni: 0, wyj: 0, widoki: 0, zleWidoki: 0, finaly: 0, nierozl: 0, ligiOsob: 0, zleLigi: 0, osoby: 0, sezony: 0, zwolnienia: 0 });
    const sez0 = s.sezon; let sezOst = -1; const sprawdzone = new Set<string>(); const t0 = czas();
    for (let d = 0; d < DNI; d++) {
      if (s.sezon !== sezOst) { if (s.sezon - sez0 >= NS) break; sezOst = s.sezon; x.sezony++; piramida(s, s.sezon, tag); console.error(`${tag}: sezon ${s.sezon} (dzień ${d}, ${czas() - t0} s)`); }
      try { if (tryb === "zawodnik") dalejDzienZawodnika(s); else { if (s.koniecSezonu) nowySezon(s); dalejDzien(s); if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (w.length) { przejmijKlub(s, w[0]); x.zwolnienia++; } } } } catch (e) { x.wyj++; if (x.wyj <= 3) an(`${tag} dzień ${d}: wyjątek ${(e as Error).message.slice(0, 160)}`); }
      x.dni++; const st = FS.odczytFP(s); if (!st) continue;
      // zawodnik — jak gracz w panelu: przyjmuje pierwszą ofertę w dyscyplinie bez udziału, prosi o zgodę
      if (zid) { const o: any = st.osoby[zid]; if (o) { for (const of of [...(o.oferty ?? [])]) if (!o.udzial[of.dysc]) { try { FP.przyjmijOferteFP(s, zid, of.id); } catch (e) { an(`${tag}: przyjmijOferteFP ${(e as Error).message.slice(0, 120)}`); } }
        for (const dd of ["futsal", "plaza"] as const) { const u = o.udzial[dd]; if (!u || u.do) continue; const up = FP.uprawnienie(s, s.zawodnicy[zid], dd, u.druzyna); if (!up.moze && up.potrzebnaZgoda && o.zgody[dd]?.status !== "wniosek") FP.poprosOZgode(s, zid, dd); } } }
      if (d % 30 === 0) {
        const ids = osobyB(s).filter((id: string) => st.osoby[id]).slice(0, 12); x.osoby = Math.max(x.osoby, Object.keys(st.osoby).length);
        for (const id of ids) { x.widoki++; try { const w = FP.widokFP(s, id); const j = JSON.stringify(w); if (ZLE.test(j)) { x.zleWidoki++; if (x.zleWidoki <= 3) an(`${tag} dzień ${d}: widokFP ${id} — ${j.match(new RegExp(`.{0,80}(${ZLE.source}).{0,40}`))?.[0]}`); } } catch (e) { x.wyj++; an(`${tag} dzień ${d}: widokFP wyjątek ${(e as Error).message.slice(0, 120)}`); } }
        const dzis = (() => { const t = FS.odczytFP(s)?.ostatniDzien; return t ?? ""; })();
        for (const F of Object.values(st.finaly ?? {}) as any[]) { if (sprawdzone.has("F" + F.key)) continue;
          if (F.koniec && dzis && F.koniec < dzis && F.pokazane >= F.mecze.length) { sprawdzone.add("F" + F.key); x.finaly++; const k = F.klasyfikacja;
            if (!F.rozliczone || !k.length || new Set(k).size !== k.length || ZLE.test(JSON.stringify(F))) { x.nierozl++; an(`${tag}: finał ${F.key} nierozstrzygnięty`); } }
          else if (F.koniec && dzis && F.koniec < dzis && F.koniec.slice(0, 7) < dzis.slice(0, 7)) { sprawdzone.add("F" + F.key); x.nierozl++; an(`${tag}: finał ${F.key} po terminie ${F.koniec} bez rozliczenia (${F.pokazane}/${F.mecze.length})`); } }
        // ligi z udziałem osób (istniejące naraz): kadry bez duplikatów między ligami tej samej dyscypliny i sezonu
        const wD = new Map<string, Map<string, string>>(); for (const L of (Object.values(st.ligi) as any[]).filter((L) => SCHEMAT.includes(L.kod)).sort((a, b) => a.key.localeCompare(b.key))) {
          const g = `${L.dysc}|${L.sezon}`; if (!wD.has(g)) wD.set(g, new Map()); try { kadry(s, L, undefined, wD.get(g)!, `${tag} (liga osób)`); } catch (e) { an(`${tag} ${L.key}: kadry wyjątek ${(e as Error).message.slice(0, 120)}`); } }
        const pelne = (Object.values(st.ligi) as any[]).filter((L) => L.wyniki.length && L.wyniki.every(Boolean));
        for (const L of pelne) { const k = `${L.key}`; if (sprawdzone.has(k)) continue; sprawdzone.add(k); x.ligiOsob++; const a0 = anomalie.length;
          try { budzety(s, L, undefined, `${tag} (liga osób)`); if (ZLE.test(JSON.stringify(FP.tabelaFP(L)))) an(`${tag} ${L.key}: tabela z undefined/NaN`); } catch (e) { an(`${tag} ${L.key}: wyjątek ${(e as Error).message.slice(0, 120)}`); }
          if (anomalie.length > a0) x.zleLigi++; }
      }
    }
    console.error(`${tag}: koniec po ${x.dni} dniach, ${czas() - t0} s`);
  }

  console.log(`SONDA 10 SEZONÓW HALI I PLAŻY (sezony: ${NS})\n`);
  console.log("świat     | dni  | sezony | wyjątki | widoki (zle) | finały świata (nierozl.) | ligi osób (z anomalią) | osoby FP | zwolnienia menedżera");
  for (const [t, x] of Object.entries(sw)) console.log(`${t.padEnd(9)} | ${String(x.dni).padStart(4)} | ${String(x.sezony).padStart(6)} | ${String(x.wyj).padStart(7)} | ${`${x.widoki} (${x.zleWidoki})`.padStart(12)} | ${`${x.finaly} (${x.nierozl})`.padStart(24)} | ${`${x.ligiOsob} (${x.zleLigi})`.padStart(22)} | ${String(x.osoby).padStart(8)} | ${x.zwolnienia}`);
  console.log("\nświat     | liga    | drużyn | przych. 1. | przych. ost. | dryf (trend) |   t   | deficyt | kadra min/śr | bez BR | puste | wiek | dup. liga/dysc.");
  for (const [t, G] of Object.entries(wynik)) for (const [g, st] of Object.entries(G)) { if (!st?.druzyny) { console.log("DEBUG", t, g, JSON.stringify(st)?.slice(0, 300)); continue; }
    const S = Object.keys((st as any).przS ?? {}).map(Number).sort(); const prz = S.map((z) => sr((st as any).przS[z])); const xs = prz.map((_, i) => i), mx = sr(xs), my = sr(prz);
    const den = xs.reduce((q, v) => q + (v - mx) ** 2, 0); const a = den ? xs.reduce((q, v, i) => q + (v - mx) * (prz[i] - my), 0) / den : 0; const dryf = prz.length > 1 ? (my + a * (prz.length - 1 - mx)) / (my + a * (0 - mx)) - 1 : 0;
    // istotność trendu (t = nachylenie / błąd standardowy): w lidze 8 drużyn z 0–1 sponsorem (los umów z nazwy drużyny, nowe drużyny co sezon)
    // 10 punktów daje dryf ±20% bez zmiany kwot — dryf jest anomalią dopiero przy |t| ≥ 2 (trend istotny)
    const res = prz.map((v, i) => v - (my + a * (i - mx))); const se = den && prz.length > 2 ? Math.sqrt(res.reduce((q, r) => q + r * r, 0) / (prz.length - 2) / den) : 0; const tt = se ? a / se : 0;
    const defP = st.def / Math.max(1, st.n); if (defP > 0.1) an(`${t} ${g}: deficyt ${(defP * 100).toFixed(1)}% drużyn`); if (Math.abs(dryf) > 0.2 && Math.abs(tt) >= 2) an(`${t} ${g}: dryf przychodów ${(dryf * 100).toFixed(1)}% (t = ${tt.toFixed(2)})`);
    if (st.druzyny.size !== 1) an(`${t} ${g}: liczba drużyn zmienna (${[...st.druzyny].join(", ")})`);
    console.log(`${t.padEnd(9)} | ${g.padEnd(7)} | ${[...st.druzyny].join("/").padStart(6)} | ${zl(prz[0] ?? 0).padStart(10)} | ${zl(prz[prz.length - 1] ?? 0).padStart(12)} | ${((dryf >= 0 ? "+" : "") + (dryf * 100).toFixed(1) + "%").padStart(12)} | ${tt.toFixed(2).padStart(5)} | ${(defP * 100).toFixed(1).padStart(6)}% | ${`${st.kadMin}/${sr(st.kadSr).toFixed(1)}`.padStart(12)} | ${String(st.bezBR).padStart(6)} | ${String(st.puste).padStart(5)} | ${String(st.wiekZly).padStart(4)} | ${st.dupL}/${st.dupD}`); seria.push(`${t.padEnd(9)} | ${g.padEnd(7)} | ${prz.map((v) => zl(v)).join(" · ")}`); }
  console.log("\nPRZYCHODY WŁASNE (śr. drużyny) SEZON PO SEZONIE:"); console.log(seria.join("\n"));
  console.log("\nBILANS STREF NA STYKACH (spada↓ / awansuje↑):"); console.log(bilans.join("\n"));
  console.log(anomalie.length ? `\nANOMALIE: ${anomalie.length}${anomalie.length >= 400 ? "+" : ""}\n${anomalie.map((a) => "  • " + a).join("\n")}` : "\nANOMALIE: 0");
  if (anomalie.length) process.exitCode = 1;
})();
