// Tester rezerw (punkty 2, 17, 36 audytu propozycji): kilka sezonów, kilka ziaren, prawdziwe ścieżki.
//   • rezerwy nie dominują: rozkład miejsc, % zwycięstw, najdłuższa seria wygranych każdej drużyny „II/III” w świecie
//     (porównanie z klubami samodzielnymi tej samej ligi);
//   • przepisy: każdy występ zawodnika z wyższej drużyny w meczu rezerw sprawdzony NIEZALEŻNIE (własny licznik minut
//     z obserwatora meczów): 48 h, 450 min w półroczu (rocznik > 22), 2/3 meczów, zasada klubu (5 / 3 starszych);
//   • brak „samodzielnego klubu”: kariera trenera rezerw — zero własnych sponsorów i „Budżetu Gminy”, sklep wyłączony,
//     budżet = przydział klubu-matki (dotacja 0, partnerzy 0), cel nie „Awans” bez prawa awansu, klub-matka płaci;
//   • przesunięcia gracza: plan na kolejkę (kierujDoRezerw), odmowy (XI, przepisy, zasada klubu), stałe przesunięcia
//     w obie strony (limit kadry, lista A w oknie), dziennik meczów rezerw.
// Uruchomienie (przez kolejkę ciężkich poleceń):
//   flock …/ciezkie.lock -c 'npx tsx scripts/rezerwy/tester.ts [--ziarna 2026,7,42] [--sezony 2] [--kariery E,III,B,REZ]'
//   pojedyncza kariera: npx tsx scripts/rezerwy/tester.ts --jedna <ziarno> <tryb> <sezony>
// Tryby karier: E — Ekstraklasa (klub z rezerwami, Kraków I), III — III liga / IV liga (klub z rezerwami),
// B — klasa B (Opole), REZ — gracz prowadzi drużynę rezerw (sekcja klubu), POM — Pomorskie (zwolnienie do 21 lat).
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { spawnSync } from "node:child_process";
import path from "node:path";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };

interface WynikRez { nazwa: string; liga: string; poziom: number; matkaPoziom: number; m: number; w: number; r: number; p: number; miejsce: number; n: number; seria: number }
interface Wynik {
  tryb: string; ziarno: number; klub: string; sezony: number;
  rezerwy: WynikRez[]; samodzielne: { seria: number; procW: number; miejsce: number; n: number }[];
  wystepyZGory: number; naruszenia: string[]; politykaMax: number; politykaStarsiMax: number;
  sekcja: string[]; ruchy: string[]; bledy: string[]; zGoryNaMecz: number[]; mlodziZGory: number; starsiZGory: number;
}

const SCIEZKA: Record<string, string> = { E: "krakow-i", III: "krakow-i", B: "opolskie-b5", REZ: "opolskie-b5", POM: "pomorskie-gdansk" };

async function jedna(ziarno: number, tryb: string, sezony: number): Promise<Wynik> {
  ustawZiarno(ziarno);
  const log = console.log; console.log = () => {}; console.warn = () => {};
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { nowaGra, tabelaLigi } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, przejmijKlub, wolneKlubyDlaZwolnionego, nowySezon, ofertySponsorow } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { obserwatorzyMeczu } = await import("../../src/engine/mecz");
  const R = await import("../../src/engine/rezerwy");
  const RK = await import("../../src/engine/rezerwyKlubu");
  const { rocznikZawodnika } = await import("../../src/engine/generatorTalentow/kategorie");
  const { planGracza } = await import("../../src/engine/generatorFinansow");
  const { sklepKibicaAktywny } = await import("../../src/engine/sklepKibica");
  const { szukajPartnerow } = await import("../../src/engine/generatorSponsorow");
  const { sciezkaDlaKlubu } = await import("../../src/engine/regiony");

  const sc = SCIEZKI.find((x) => x.id === SCIEZKA[tryb])!;
  let s = nowaGra("Tester Rezerw", sc);
  const wynik: Wynik = { tryb, ziarno, klub: "", sezony: 0, rezerwy: [], samodzielne: [], wystepyZGory: 0, naruszenia: [], politykaMax: 0, politykaStarsiMax: 0, sekcja: [], ruchy: [], bledy: [], zGoryNaMecz: [], mlodziZGory: 0, starsiZGory: 0 };
  // wybór klubu
  const wszystkie = () => Object.values(s.kluby).filter((k) => !k.pozaPiramida && !k.pozaLiga && !k.wycofany && s.ligi[k.poziom - 1]?.kluby.includes(k.id));
  let klub = tryb === "E" ? wszystkie().filter((k) => k.poziom === 1 && k.rezerwaId && s.kluby[k.rezerwaId]).sort((a, b) => a.nazwa.localeCompare(b.nazwa))[ziarno % 3]
    : tryb === "III" || tryb === "POM" ? wszystkie().filter((k) => k.poziom >= 4 && k.poziom <= 5 && !k.rezerwaDla && k.rezerwaId && s.kluby[k.rezerwaId])[0]
    : tryb === "REZ" ? wszystkie().filter((k) => k.rezerwaDla && s.kluby[k.rezerwaDla] && k.poziom >= 6).sort((a, b) => b.poziom - a.poziom)[ziarno % 2]
    : wszystkie().filter((k) => /klasa b/i.test(s.ligi[k.poziom - 1]?.nazwa ?? "") && !k.rezerwaDla)[0];
  if (!klub) klub = wszystkie().find((k) => k.rezerwaId) ?? wszystkie()[0];
  if (tryb !== "E") { const sc2 = sciezkaDlaKlubu(klub, klub.poziom - 1); if (sc2 && sc2.id !== sc.id) { ustawZiarno(ziarno); const nowy = nowaGra("Tester Rezerw", sc2); const k2 = Object.values(nowy.kluby).find((x) => x.nazwa === klub!.nazwa); if (k2) { s = nowy; klub = k2; } } }
  rozpocznijKariere(s, klub.id);
  wynik.klub = `${klub.nazwa} (${s.ligi[klub.poziom - 1]?.nazwa})`;
  const P = RK.przepisyRezerw(s);

  // ——— niezależny licznik minut (obserwator) i kontrola przepisów przy każdym meczu rezerw ———
  const minPol = new Map<string, number>(); // klucz: półrocze ligi drużyny wyższej + zawodnik
  const runda = new Map<string, { klubId: string; min: number; br: boolean }[]>(); let rundaKlucz = "";
  const minuty = (nb: Set<string>, zd: { typ: string; klubId: string; min: number; zawodnikId: string; za?: string }[], klubId: string) => {
    const wsz = new Map<string, number>(), zsz = new Map<string, number>();
    for (const e of zd) if (e.klubId === klubId) { if (e.typ === "zmiana") { wsz.set(e.zawodnikId, e.min); if (e.za) zsz.set(e.za, e.min); } else if (e.typ === "czerwona") zsz.set(e.zawodnikId, Math.min(zsz.get(e.zawodnikId) ?? 90, e.min)); }
    return new Map([...nb].map((id) => [id, Math.max(1, Math.min(90, zsz.get(id) ?? 90) - Math.min(89, wsz.get(id) ?? 0))]));
  };
  obserwatorzyMeczu.push((m) => {
    const rk = `${s.sezon}:${s.kolejka}`; if (rk !== rundaKlucz) { rundaKlucz = rk; runda.clear(); }
    for (const klubId of [m.dom, m.gosc]) {
      const k = s.kluby[klubId]; if (!k || (!k.rezerwaDla && !k.rezerwaId)) continue;
      const nb = m.naBoisku[klubId]; if (!nb) continue;
      const mins = minuty(nb, m.zdarzenia as never, klubId);
      // kontrola: zawodnicy z wyższych drużyn klubu w tym meczu
      if (k.rezerwaDla) {
        const zespoly = R.zespolyKlubu(s, klubId);
        const najwyzszy = Math.min(...zespoly.map((x) => x.poziom));
        const zGory = [...nb].filter((id) => { const z = s.zawodnicy[id]; const zk = z?.klubId ? s.kluby[z.klubId] : undefined; return !!zk && zk.id !== klubId && zespoly.some((x) => x.id === zk.id) && R.nrZespolu(zk) < R.nrZespolu(k); });
        const rok = s.sezon + 1;
        let starsi = 0;
        for (const id of zGory) {
          const z = s.zawodnicy[id]; const wiek = rok - rocznikZawodnika(s, z); const wyz = s.kluby[z.klubId!];
          wynik.wystepyZGory++;
          if (wiek > P.centralny.wiekBezLimitu) { starsi++; wynik.starsiZGory++; } else wynik.mlodziZGory++;
          const opis = `${s.sezon}/${s.kolejka} ${k.nazwa}: ${z.imie ?? ""} ${z.nazwisko} (${wiek} l. w ${rok})`;
          const inne = (runda.get(id) ?? []).filter((w) => w.klubId !== klubId);
          const mx = inne.reduce((a, w) => Math.max(a, w.min), 0);
          if (mx > P.progMinut48h && !(z.poz === "BR" && inne.every((w) => w.br))) wynik.naruszenia.push(`48h: ${opis} — ${mx} min w innej drużynie w tej kolejce`);
          const kp = `${RK.kluczPolrocza(s, wyz.poziom)}|${id}`;
          if (najwyzszy <= 3 && wiek > P.centralny.wiekBezLimitu && (minPol.get(kp) ?? 0) >= P.centralny.minutyPolrocze) wynik.naruszenia.push(`450: ${opis} — ${minPol.get(kp)} min w półroczu`);
          if (najwyzszy > 3) {
            const zw = !!P.regionalny.zwolnieniDoWieku && wiek <= P.regionalny.zwolnieniDoWieku;
            const mW = s.ligi[wyz.poziom - 1]?.wyniki.filter(Boolean).length ?? 0;
            if (!zw && mW >= 3 && z.mecze >= Math.ceil(mW * P.regionalny.ulamekMeczow)) wynik.naruszenia.push(`2/3: ${opis} — ${z.mecze}/${mW} meczów wyższej drużyny`);
          }
        }
        if (zGory.length) wynik.zGoryNaMecz.push(zGory.length);
        wynik.politykaMax = Math.max(wynik.politykaMax, zGory.length); wynik.politykaStarsiMax = Math.max(wynik.politykaStarsiMax, starsi);
        // zgranie z polityką (bez zmian w trakcie meczu — limit dotyczy składu meczowego; z ławki rzadko)
        if (zGory.length > RK.POLITYKA_KLUBU.maksZPierwszej) wynik.naruszenia.push(`zasada klubu: ${k.nazwa} ${s.sezon}/${s.kolejka} — ${zGory.length} zawodników z góry`);
      }
      for (const [id, mi] of mins) {
        const z = s.zawodnicy[id]; const l = runda.get(id); const w = { klubId, min: mi, br: z?.poz === "BR" }; if (l) l.push(w); else runda.set(id, [w]);
        if (k.rezerwaId) { const kp = `${RK.kluczPolrocza(s, k.poziom)}|${id}`; minPol.set(kp, (minPol.get(kp) ?? 0) + mi); }
      }
    }
  });

  // ——— sekcja rezerw (tryb REZ): kontrole na starcie ———
  const sekcjaKontrola = (etap: string) => {
    if (tryb !== "REZ" || !RK.graczTrenerRezerw(s)) return;
    const k = s.kluby[s.mojKlub]; const m = RK.klubMatki(s, k)!;
    if (s.sponsorzy.length) wynik.bledy.push(`${etap}: rezerwy mają sponsorów: ${s.sponsorzy.map((x) => x.nazwa).join(", ")}`);
    if (s.sponsorzy.some((x) => /Budżet Gminy|Dotacja/.test(x.nazwa))) wynik.bledy.push(`${etap}: „Budżet Gminy” u rezerw`);
    if (sklepKibicaAktywny(s)) wynik.bledy.push(`${etap}: sklep kibica rezerw aktywny`);
    if (ofertySponsorow(s, "glowny").length) wynik.bledy.push(`${etap}: oferty sponsora głównego dla rezerw`);
    const sp = szukajPartnerow(s, "rekaw"); if (sp.oferty.length) wynik.bledy.push(`${etap}: szukajPartnerow daje oferty rezerwom`);
    const plan = planGracza(s); if (plan.dotacja || plan.partnerzy) wynik.bledy.push(`${etap}: plan budżetu rezerw z dotacją/partnerami (${plan.dotacja}/${plan.partnerzy})`);
    if (s.cel === "Awans" && !RK.awansRezerwMozliwy(s, k)) wynik.bledy.push(`${etap}: cel „Awans” bez prawa awansu`);
    wynik.sekcja.push(`${etap}: ${k.nazwa} ← ${m.nazwa} (${s.ligi[m.poziom - 1]?.nazwa}); cel „${s.cel}”; przydział ${plan.doplata} zł; kasa rezerw ${Math.round(k.kasa)} zł; sponsorów ${s.sponsorzy.length}; sklep ${sklepKibicaAktywny(s) ? "TAK" : "nie"}; awans możliwy: ${RK.awansRezerwMozliwy(s, k) ? "tak" : "nie"}`);
  };
  sekcjaKontrola("start");
  const kasaMatkiStart = tryb === "REZ" && RK.klubMatki(s, s.kluby[s.mojKlub]) ? RK.klubMatki(s, s.kluby[s.mojKlub])!.kasa : 0;

  // ——— przesunięcia gracza (tryby E / III / POM): co kilka kolejek ———
  let probowano = false;
  const ruchyGracza = () => {
    const rez = RK.rezerwyGracza(s); if (!rez || s.zwolniony) return;
    const kand = RK.kandydaciDoRezerw(s);
    if (!probowano) {
      probowano = true;
      // 1) zawodnik z XI — odmowa
      const xi = s.taktyka.sklad[1]; const r1 = xi ? RK.kierujDoRezerw(s, xi) : "brak XI";
      wynik.ruchy.push(`XI → rezerwy: ${r1 ? "odmowa ✓ (" + r1.slice(0, 70) + ")" : "PRZYJĘTO ✗"}`); if (!r1) wynik.bledy.push("kierujDoRezerw przyjął zawodnika z XI");
      // 2) propozycja asystenta → plan
      const n = RK.przyjmijPropozycje(s);
      wynik.ruchy.push(`propozycja asystenta: ${n} zawodników (${RK.planRezerw(s).map((id) => `${s.zawodnicy[id].nazwisko} ${s.sezon + 1 - rocznikZawodnika(s, s.zawodnicy[id])} l.`).join(", ")})`);
      // 3) ponad limit klubu — odmowa
      const reszta = kand.filter((w) => !w.blokada && !w.wPlanie);
      let odm: string | null = null; for (const w of reszta) { odm = RK.kierujDoRezerw(s, w.z.id); if (odm) break; }
      wynik.ruchy.push(`ponad zasadę klubu: ${odm ? "odmowa ✓ (" + odm.slice(0, 60) + ")" : "brak odmowy (za mało kandydatów)"}`);
      if (RK.planRezerw(s).length > RK.POLITYKA_KLUBU.maksZPierwszej) wynik.bledy.push(`plan przekracza zasadę klubu: ${RK.planRezerw(s).length}`);
      // 4) stałe przesunięcia: najmłodszy z rezerw w górę, potem z powrotem
      const najm = RK.kadryNizszych(s)[0]?.zawodnicy.filter((z) => z.wiek >= 17).sort((a, b) => a.wiek - b.wiek)[0];
      if (najm) {
        const r = RK.przesunDoPierwszej(s, najm.id);
        wynik.ruchy.push(`rezerwy → pierwszy zespół (${najm.nazwisko}, ${najm.wiek} l.): ${r ?? "OK"}`);
        if (!r) { if (s.zawodnicy[najm.id].klubId !== s.mojKlub) wynik.bledy.push("przesunDoPierwszej: zawodnik nie trafił do kadry"); const r2 = RK.przesunNaStaleDoRezerw(s, najm.id); wynik.ruchy.push(`i z powrotem do rezerw: ${r2 ?? "OK"}`); if (!r2 && s.zawodnicy[najm.id].klubId !== rez.id) wynik.bledy.push("przesunNaStaleDoRezerw: nie trafił do rezerw"); }
      }
    }
  };

  // ——— sezony ———
  let ostatniaKol = -1; let planSprawdz: { kol: number; ids: string[] } | null = null;
  for (let sez = 0; sez < sezony; sez++) {
    for (let d = 0; d < 520 && !s.koniecSezonu; d++) {
      if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (!w.length) break; przejmijKlub(s, w[0]); }
      if (s.kolejka !== ostatniaKol) {
        // sprawdzenie planu z poprzedniej kolejki: czy planowani zagrali w rezerwach (albo zablokowała ich zasada 48 h)
        if (planSprawdz && planSprawdz.ids.length) {
          const ost = (s.rezerwyKlubu?.mecze ?? []).filter((x) => x.kolejka === planSprawdz!.kol && x.sezon === s.sezon);
          if (ost.length) { const zagrali = planSprawdz.ids.filter((id) => ost.some((x) => x.zGory.includes(id))).length; wynik.ruchy.push(`kolejka ${planSprawdz.kol + 1}: z planu (${planSprawdz.ids.length}) zagrało w rezerwach ${zagrali}`); }
          planSprawdz = null;
        }
        ostatniaKol = s.kolejka;
        if ((tryb === "E" || tryb === "III" || tryb === "POM") && s.kolejka === 3 && sez === 0) { ruchyGracza(); planSprawdz = { kol: s.kolejka, ids: RK.planRezerw(s) }; }
      }
      dalejDzien(s);
    }
    // ——— koniec sezonu: rozkład wyników rezerw i klubów samodzielnych ———
    for (const l of s.ligi) {
      if (!l.kluby.length || !l.wyniki.some(Boolean)) continue;
      const tab = tabelaLigi(s, l);
      const seria = (id: string) => { let mx = 0, c = 0; for (const kol of l.wyniki) for (const w of kol ?? []) { if (w.dom !== id && w.gosc !== id) continue; const my = w.dom === id ? w.gd : w.gg, oni = w.dom === id ? w.gg : w.gd; c = my > oni ? c + 1 : 0; mx = Math.max(mx, c); } return mx; };
      tab.forEach((w, i) => {
        const k = s.kluby[w.klubId]; if (!k) return;
        if (k.rezerwaDla && s.kluby[k.rezerwaDla]) wynik.rezerwy.push({ nazwa: k.nazwa, liga: l.nazwa, poziom: k.poziom, matkaPoziom: s.kluby[k.rezerwaDla].poziom, m: w.m, w: w.w, r: w.r, p: w.p, miejsce: i + 1, n: tab.length, seria: seria(k.id) });
        else if (l.kluby.some((id) => s.kluby[id]?.rezerwaDla)) wynik.samodzielne.push({ seria: seria(k.id), procW: w.m ? w.w / w.m : 0, miejsce: i + 1, n: tab.length });
      });
    }
    sekcjaKontrola(`koniec sezonu ${s.sezon}`);
    wynik.sezony++;
    if (sez < sezony - 1) { nowySezon(s); sekcjaKontrola(`start ${s.sezon}`); ostatniaKol = -1; }
  }
  if (tryb === "REZ" && RK.klubMatki(s, s.kluby[s.mojKlub])) { const m = RK.klubMatki(s, s.kluby[s.mojKlub])!; wynik.sekcja.push(`kasa klubu-matki: ${Math.round(kasaMatkiStart)} → ${Math.round(m.kasa)} zł (płaci przydział sekcji)`); }
  console.log = log;
  return wynik;
}

async function main() {
  if (process.argv.includes("--jedna")) {
    const i = process.argv.indexOf("--jedna");
    const w = await jedna(Number(process.argv[i + 1]), process.argv[i + 2], Number(process.argv[i + 3] ?? 2));
    process.stdout.write("@@" + JSON.stringify(w) + "\n");
    return;
  }
  const ziarna = arg("--ziarna", "2026,7").split(",").map(Number);
  const sezony = Number(arg("--sezony", "2"));
  const kariery = arg("--kariery", "E,III,B,REZ").split(",");
  const wyniki: Wynik[] = [];
  for (const z of ziarna) for (const t of kariery) {
    const t0 = Date.now();
    const r = spawnSync(process.execPath, [...process.execArgv, path.join(__dirname, "tester.ts"), "--jedna", String(z), t, String(sezony)], { encoding: "utf8", maxBuffer: 1 << 28, env: { ...process.env, NODE_OPTIONS: "--max-old-space-size=3000" } });
    const linia = (r.stdout ?? "").split("\n").find((x) => x.startsWith("@@"));
    if (!linia) { console.log(`✗ ${t}/${z}: kariera nie zakończyła się (${(r.stderr ?? "").split("\n").slice(-6).join(" | ")})`); wyniki.push({ tryb: t, ziarno: z, bledy: ["awaria procesu"] } as Wynik); continue; }
    const w = JSON.parse(linia.slice(2)) as Wynik; wyniki.push(w);
    console.log(`• ${t} / ziarno ${z}: ${w.klub}, sezony ${w.sezony}, ${Math.round((Date.now() - t0) / 1000)} s`);
  }
  // ——— raport ———
  let bledy = 0;
  const rez = wyniki.flatMap((w) => w.rezerwy ?? []); const sam = wyniki.flatMap((w) => w.samodzielne ?? []);
  const pct = (a: number, b: number) => (b ? `${Math.round((a / b) * 100)}%` : "–");
  const procW = rez.map((r) => (r.m ? r.w / r.m : 0));
  const sr = (a: number[]) => (a.length ? a.reduce((x, y) => x + y, 0) / a.length : 0);
  console.log(`\n=== Rezerwy w świecie: ${rez.length} sezono-drużyn (porównanie: ${sam.length} klubów samodzielnych z tych samych lig) ===`);
  const percentyl = rez.map((r) => (r.miejsce - 1) / Math.max(1, r.n - 1));
  console.log(`miejsce (0 = 1., 1 = ostatnie): rezerwy średnio ${sr(percentyl).toFixed(2)}, samodzielne ${sr(sam.map((x) => (x.miejsce - 1) / Math.max(1, x.n - 1))).toFixed(2)}`);
  console.log(`mistrzostwa: rezerwy ${rez.filter((r) => r.miejsce === 1).length}/${rez.length} (${pct(rez.filter((r) => r.miejsce === 1).length, rez.length)}), oczekiwane przy losowym rozkładzie ≈ ${pct(rez.reduce((a, r) => a + 1 / r.n, 0), rez.length)}`);
  console.log(`podium: ${pct(rez.filter((r) => r.miejsce <= 3).length, rez.length)}, dolna połowa: ${pct(rez.filter((r) => r.miejsce > r.n / 2).length, rez.length)}`);
  console.log(`% zwycięstw: rezerwy śr. ${(sr(procW) * 100).toFixed(0)}% (max ${(Math.max(0, ...procW) * 100).toFixed(0)}%), samodzielne śr. ${(sr(sam.map((x) => x.procW)) * 100).toFixed(0)}% (max ${(Math.max(0, ...sam.map((x) => x.procW)) * 100).toFixed(0)}%)`);
  console.log(`najdłuższa seria wygranych: rezerwy ${Math.max(0, ...rez.map((r) => r.seria))}, samodzielne ${Math.max(0, ...sam.map((x) => x.seria))}`);
  const topR = [...rez].sort((a, b) => b.w / Math.max(1, b.m) - a.w / Math.max(1, a.m)).slice(0, 6);
  for (const r of topR) console.log(`   ${r.nazwa.padEnd(30)} ${r.liga.slice(0, 34).padEnd(34)} ${r.miejsce}/${r.n}  ${r.w}-${r.r}-${r.p}  seria ${r.seria}  (1. zespół: poziom ${r.matkaPoziom})`);
  // Błąd: rezerwy poza zakresem klubów samodzielnych tych samych lig (≥ 85% zwycięstw i więcej niż najlepszy samodzielny,
  // seria ≥ 15 dłuższa niż najdłuższa samodzielnych) albo seria ≥ 20 (objaw z audytu: 33 z rzędu). W zakresie — ostrzeżenie.
  const maxW = Math.max(0, ...sam.map((x) => x.procW)), maxS = Math.max(0, ...sam.map((x) => x.seria));
  const skrajne = rez.filter((r) => r.m >= 10 && (r.w / r.m >= 0.85 || r.seria >= 15));
  const dominacja = skrajne.filter((r) => (r.w / r.m >= 0.85 && r.w / r.m > maxW) || (r.seria >= 15 && r.seria > maxS) || r.seria >= 20);
  if (dominacja.length) { bledy++; console.log(`✗ DOMINACJA rezerw: ${dominacja.map((r) => `${r.nazwa} ${r.w}/${r.m}, seria ${r.seria}`).join("; ")}`); }
  else if (skrajne.length) console.log(`⚠ skrajne, ale w zakresie klubów samodzielnych (max ${(maxW * 100).toFixed(0)}%, seria ${maxS}): ${skrajne.map((r) => `${r.nazwa} ${r.w}/${r.m}, seria ${r.seria}`).join("; ")}`);
  else console.log("✓ żadna drużyna rezerw nie wygrywa ≥ 85% meczów ani 15 z rzędu");
  if (rez.length >= 10 && rez.filter((r) => r.miejsce === 1).length / rez.length > 0.25) { bledy++; console.log("✗ rezerwy wygrywają ponad 25% lig"); }

  console.log(`\n=== Przepisy (niezależna kontrola każdego występu z wyższej drużyny) ===`);
  const wyst = wyniki.reduce((a, w) => a + (w.wystepyZGory ?? 0), 0);
  const nar = wyniki.flatMap((w) => w.naruszenia ?? []);
  const naMecz = wyniki.flatMap((w) => w.zGoryNaMecz ?? []);
  console.log(`występy zawodników z wyższej drużyny w meczach rezerw: ${wyst} (młodzi ${wyniki.reduce((a, w) => a + (w.mlodziZGory ?? 0), 0)}, starsi ${wyniki.reduce((a, w) => a + (w.starsiZGory ?? 0), 0)}); średnio ${sr(naMecz).toFixed(1)} na mecz z „zejściami”, max ${Math.max(0, ...wyniki.map((w) => w.politykaMax ?? 0))} (starszych max ${Math.max(0, ...wyniki.map((w) => w.politykaStarsiMax ?? 0))})`);
  if (nar.length) { bledy++; console.log(`✗ naruszenia: ${nar.length}`); for (const n of nar.slice(0, 12)) console.log(`   ${n}`); } else console.log("✓ 0 naruszeń (48 h, 450 min, 2/3, zasada klubu)");

  console.log(`\n=== Sekcja rezerw (trener rezerw) ===`);
  for (const w of wyniki.filter((x) => x.tryb === "REZ")) for (const l of w.sekcja ?? []) console.log(`   [${w.ziarno}] ${l}`);
  console.log(`\n=== Przesunięcia gracza ===`);
  for (const w of wyniki.filter((x) => (x.ruchy ?? []).length)) for (const l of w.ruchy) console.log(`   [${w.tryb}/${w.ziarno}] ${l}`);
  const bl = wyniki.flatMap((w) => (w.bledy ?? []).map((b) => `[${w.tryb}/${w.ziarno}] ${b}`));
  if (bl.length) { bledy += bl.length; console.log(`\n✗ błędy:`); for (const b of bl) console.log(`   ${b}`); }
  console.log(`\n${bledy ? `✗ BŁĘDY: ${bledy}` : "✓ wszystko w porządku"}`);
  process.exit(bledy ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(2); });
