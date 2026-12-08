// Tester klubów LM / LE / LK w grze (zadanie #70): kompletność danych każdego klubu, który może zagrać w pucharach
// (uczestnicy 2026/27 + kluby z bazy rankingu UEFA, które mogą się zakwalifikować od 2027/28), oraz integracja z grą
// w kilku sezonach kariery: losowania i terminarz UEFA, rywale-goście (karta meczu, podgląd klubu i zawodnika),
// rynek transferowy do i z tych klubów (engine/klubyUefa), w Ekstraklasie, III lidze i klasie B.
//   npx tsx scripts/kluby-uefa/tester.ts                 # audyt + kariery E/III/B po 2 sezony
//   npx tsx scripts/kluby-uefa/tester.ts --audyt [--lista] # tylko kompletność danych (szybko)
//   npx tsx scripts/kluby-uefa/tester.ts --sezony 3 --poziomy E,III,B --ziarno 7
import "../testy-gry/srodowisko"; // zaślepki react-native / AsyncStorage
import "../herby-brakujace/png";

const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const TYLKO_AUDYT = argv.includes("--audyt"), LISTA = argv.includes("--lista");
const SEZONY = Number(arg("sezony", "2")), ZIARNO = Number(arg("ziarno", "2026"));
const POZIOMY = arg("poziomy", "E,III,B").split(",");
let bledy = 0; const uwagi: string[] = [];
const sprawdz = (ok: boolean, opis: string, det?: unknown) => { if (!ok) bledy++; console.log(`  ${ok ? "✓" : "✗"} ${opis}${!ok && det !== undefined ? " — " + JSON.stringify(det).slice(0, 500) : ""}`); return ok; };
const proc = (a: number, b: number) => `${a}/${b}${b ? ` (${((100 * a) / b).toFixed(1).replace(".", ",")}%)` : ""}`;

/** Kryteria „klub kompletny” (zadanie #70): nazwa, miasto, stadion z pojemnością, barwy, ≥ 2 komplety strojów, trener,
 *  kadra pierwszej drużyny ≥ 18 realnych zawodników, każdy z imieniem/nazwiskiem, pozycją, datą ur. (wiek) i narodowością,
 *  oryginalny herb (plik z data/herbyObce, bez tła — test strażnika herb-tlo pilnuje tła). */
async function audyt() {
  const { pokrycieEuro } = await import("../../src/engine/klubyEuropejskieRealne");
  const { herbDlaNazwy } = await import("../../src/ui/herbZNazwy");
  const { KRAJE_UEFA_DANE } = await import("../../src/data/kluby-europejskie/kraje");
  const { OBSADA_2026 } = await import("../../src/data/kluby-europejskie");
  const p = await pokrycieEuro();
  const uczest = new Set(Object.keys(p.szczegoly).filter((id) => (p.szczegoly[id] as { udzial?: unknown[] }).udzial?.length));
  void OBSADA_2026;
  const zaw = new Set(KRAJE_UEFA_DANE.filter((k) => k.zawieszony).map((k) => k.kod));
  type Wiersz = { id: string; nazwa: string; u: boolean; braki: string[]; zaw: number; zawBezWieku: number; mono: number };
  const W: Wiersz[] = [];
  for (const k of p.baza) {
    if (zaw.has(k.kraj)) continue; // Rosja — zawieszona przez UEFA, kluby nie zagrają
    if (k.id === "UKR-sc-dnipro-1") continue; // rozwiązany w 2024 — w pucharach nie zagra (obsada.ts: ROZWIAZANE)
    const kd = p.kadry[k.id] ?? [];
    const b: string[] = [];
    if (!k.miasto) b.push("miasto");
    if (!k.stadion) b.push("stadion"); else if (!k.pojemnosc) b.push("pojemność");
    if (!k.barwy) b.push("barwy");
    if (!k.stroje?.domowy || !k.stroje?.wyjazdowy) b.push("stroje");
    if (!k.trener?.nazwisko) b.push("trener");
    if (kd.length < 18) b.push(kd.length ? `kadra ${kd.length}` : "kadra");
    const bezWieku = kd.filter((z) => !z[2]).length, bezKraju = kd.filter((z) => !z[3]).length;
    if (kd.length >= 18 && bezWieku) b.push(`wiek ×${bezWieku}`);
    if (kd.length >= 18 && bezKraju) b.push(`narodowość ×${bezKraju}`);
    if (kd.some((z) => !z[1] || !z[4])) b.push("nazwisko/pozycja");
    const h = herbDlaNazwy(undefined, k.nazwa, "bezKlubu", k.kraj);
    if (!(k.herb || (h.typ === "plik" && h.klucz.startsWith("obcy-")))) b.push("herb");
    W.push({ id: k.id, nazwa: k.nazwa, u: uczest.has(k.id), braki: b, zaw: kd.length, zawBezWieku: bezWieku, mono: kd.filter((z) => !z[0]).length });
  }
  const grupa = (f: (w: Wiersz) => boolean, tytul: string) => {
    const g = W.filter(f); const kompl = g.filter((w) => !w.braki.length);
    const licz: Record<string, number> = {};
    for (const w of g) for (const x of w.braki) { const k = x.replace(/ (×)?\d+$/, ""); licz[k] = (licz[k] ?? 0) + 1; }
    const z = g.reduce((a, w) => a + w.zaw, 0), zw = g.reduce((a, w) => a + w.zawBezWieku, 0);
    const prawie = g.filter((w) => w.braki.length && w.braki.every((x) => x.startsWith("wiek")) && w.zawBezWieku <= 3).length;
    console.log(`\n${tytul}: ${g.length} klubów — KOMPLETNYCH ${proc(kompl.length, g.length)} · bez wieku tylko 1–3 zawodników (reszta kompletna) ${prawie}`);
    console.log(`  zawodników ${z} · z wiekiem ${proc(z - zw, z)} · znani z jednego imienia (np. „Vinícius Júnior”, „Pedri”) ${g.reduce((a, w) => a + w.mono, 0)}`);
    console.log(`  braki (klubów): ${Object.entries(licz).sort((a, b) => b[1] - a[1]).map(([a, b]) => `${a} ${b}`).join(" · ") || "—"}`);
    if (LISTA) for (const w of g.filter((x) => x.braki.length)) console.log(`   – ${w.nazwa} [${w.id}]: ${w.braki.join(", ")}`);
    return { n: g.length, kompl: kompl.length, licz };
  };
  console.log("═══ KOMPLETNOŚĆ DANYCH KLUBÓW LM / LE / LK ═══");
  const a = grupa((w) => w.u, "Uczestnicy 2026/27 (eliminacje → faza ligowa)");
  const b = grupa((w) => !w.u, "Kluby z rankingu UEFA spoza 2026/27 (mogą wejść od 2027/28)");
  const c = grupa(() => true, "RAZEM");
  return { a, b, c, W };
}

async function kariera(poziomKod: string) {
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, nowySezon } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { zaladujUefa } = await import("../../src/engine/generatorPucharowEuropejskich/most");
  const { ustawZiarno } = await import("../testy-gry/srodowisko");
  const { Bot } = await import("../testy-gry/bot");
  const { KADRY } = await import("../../src/data/kluby-europejskie/kadry");
  const { ALIASY_DANYCH } = await import("../../src/data/kluby-europejskie");
  const { KLUBY_RYNKU_UEFA } = await import("../../src/data/kluby-europejskie/rynek");
  const { stanKlubowUefa, idOsobyUefa, daneRynkuUefaGotowe } = await import("../../src/engine/klubyUefa/rynek");
  const { przyjmijPropozycjeZagr } = await import("../../src/engine/klubyUefa/propozycje");
  const { zwolnijZawodnika } = await import("../../src/engine/sezon");
  const { wczytajKlubEuro } = await import("../../src/engine/klubyEuropejskieRealne");
  const { dnaOsoby } = await import("../../src/engine/dna");
  const { stanRynku } = await import("../../src/engine/generatorRynku/stan");
  const { herbDlaNazwy } = await import("../../src/ui/herbZNazwy");
  const { oknoOtwarte } = await import("../../src/engine/sezon");
  const { klubPoId } = await import("../../src/engine/generatorPucharowEuropejskich/obsada");
  ustawZiarno(ZIARNO);
  await zaladujUefa();
  const poziom = poziomKod === "E" ? 1 : poziomKod === "I" ? 2 : poziomKod === "II" ? 3 : poziomKod === "III" ? 4 : poziomKod === "B" ? 9 : Number(poziomKod);
  const sc = SCIEZKI.find((x) => /wielkopol/i.test(x.nazwa)) ?? SCIEZKI[0];
  const s = nowaGra("Tester klubów UEFA", sc);
  const liga = s.ligi.find((l) => l.poziom === poziom) ?? s.ligi[Math.min(poziom, s.ligi.length) - 1];
  const klub = poziom === 1 ? Object.values(s.kluby).find((k) => k.nazwa === "Lech Poznań")! : s.kluby[[...liga.kluby].sort()[ZIARNO % liga.kluby.length]];
  rozpocznijKariere(s, klub.id);
  console.log(`\n═══ KARIERA: ${klub.nazwa} — ${liga.nazwa} (${SEZONY} sez.) ═══`);
  const bot = new Bot(ZIARNO);
  const wyj: string[] = [];
  const nazwyRynku = new Set(KLUBY_RYNKU_UEFA.map((k) => `${k[1]} (${k[2]})`));
  let propozycji = 0, podpisanych = 0; const widzianeProp = new Set<string>();
  const uczestnicySezonow: { rok: number; obcy: number; zKadra: number; braki: string[] }[] = [];
  const goscieSprawdzeni = new Set<string>(); let gosciRealni = 0, gosciWszyscy = 0, gosciZWiekiem = 0, gosciZWiekiemDane = 0;
  const odeszliSprawdz: string[] = [];
  const bledyPodpisu: string[] = [];
  for (let sez = 0; sez < SEZONY; sez++) {
    let dni = 0;
    while (!s.koniecSezonu && dni < 520) {
      bot.dzien(s); bot.bledy.splice(0);
      try { dalejDzien(s); } catch (e) { wyj.push(String((e as Error).stack).split("\n").slice(0, 4).join(" | ")); if (wyj.length > 10) break; s.dzien = Math.min(6, (s.dzien ?? 0) + 1); }
      dni++;
      if (dni % 3 === 0) await new Promise((r) => setTimeout(r, 0)); // leniwe import() w tle (kadry, kariery) — jak w UI
      // propozycje z zagranicy: gracz podpisuje pierwszą (sprawdzamy całą ścieżkę)
      const st = stanKlubowUefa(s);
      for (const p of st.prop) if (!widzianeProp.has(p.id)) { widzianeProp.add(p.id); propozycji++; }
      const p0 = st.prop[0];
      if (p0 && oknoOtwarte(s) && podpisanych < 2 && s.kluby[s.mojKlub].kasa >= p0.kw) {
        const moj = s.kluby[s.mojKlub];
        if (moj.zawodnicy.length >= 26) { // jak gracz: zwalnia najsłabszego, żeby zrobić miejsce
          const naj = [...moj.zawodnicy].map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => a.umiej - b.umiej)[0];
          if (naj) zwolnijZawodnika(s, naj.id);
        }
        const zid = p0.z.id; const b = przyjmijPropozycjeZagr(s, p0.id);
        if (b) { if (!bledyPodpisu.includes(b)) bledyPodpisu.push(b); }
        else {
          podpisanych++;
          const z = s.zawodnicy[zid]; const w = (KADRY[p0.klubId] ?? []).find((x) => x[1] === z?.nazwisko && x[0] === z?.imie);
          sprawdz(!!z && z.klubId === s.mojKlub && !!w, `propozycja podpisana: ${z?.imie} ${z?.nazwisko} z ${p0.klub} (${p0.kraj}) → ${s.kluby[s.mojKlub].nazwa}`);
          if (z && w) {
            sprawdz(z.dataUr === w[2].split("-").reverse().join(".") && z.poz === w[4] && (z.kraj === (w[3] || p0.kraj)), "  dane osobowe jak w kadrze klubu (data ur., pozycja, narodowość)", [z.dataUr, w[2], z.poz, w[4], z.kraj, w[3]]);
            sprawdz(z.dna === dnaOsoby(z.poz === "BR" ? "bramkarz" : "zawodnik", idOsobyUefa(p0.klubId, { imie: w[0], nazwisko: w[1], dataUr: w[2] })), "  DNA = to samo co w podglądzie klubu");
            sprawdz(z.kariera.some((k) => k.klub === p0.klub), "  kariera z klubem europejskim", z.kariera);
            odeszliSprawdz.push(`${p0.klubId}|${w[1]}|${w[2]}`);
          }
        }
      }
      // rywale-goście w pucharach: prawdziwe kadry (karta meczu / podgląd zawodnika korzystają z tych zawodników)
      const sz = s.uefa;
      for (const [k, gid] of Object.entries(sz?.goscie ?? {})) {
        const g = s.kluby[gid]; if (!g || goscieSprawdzeni.has(`${sz!.rok}|${k}`)) continue;
        goscieSprawdzeni.add(`${sz!.rok}|${k}`);
        const dane = KADRY[ALIASY_DANYCH[k] ?? k] ?? [];
        const zn = new Map(dane.map((w) => [`${w[0]} ${w[1]}`, w]));
        for (const id of g.zawodnicy) {
          const z = s.zawodnicy[id]; if (!z) continue;
          gosciWszyscy++; const w = zn.get(`${z.imie} ${z.nazwisko}`);
          if (w) { gosciRealni++; if (w[2]) { gosciZWiekiemDane++; if (z.dataUr === w[2].split("-").reverse().join(".")) gosciZWiekiem++; } }
        }
        const kl = klubPoId(k); const pod = await wczytajKlubEuro(k, `${sz!.rok}-09-01`);
        console.log(`  rywal ${g.nazwa} (${k}): ${g.zawodnicy.length} zgłoszonych, prawdziwych ${g.zawodnicy.filter((id) => zn.has(`${s.zawodnicy[id]?.imie} ${s.zawodnicy[id]?.nazwisko}`)).length}; trener ${g.trenerImie ?? ""} ${g.trenerNazwisko ?? "—"}; stadion ${g.stadion} (${g.pojemnosc}); podgląd: ${pod?.zawodnicy.length ?? 0} zawodników, ${pod?.ludzie.length ?? 0} osób sztabu${kl?.herb ? "; herb ✓" : "; herb ?"}`);
        if (dane.length >= 18) sprawdz(!(g as { kadraGenerowana?: boolean }).kadraGenerowana, `  ${g.nazwa}: kadra prawdziwa (nie z puli imion)`);
        for (const o of odeszliSprawdz) if (o.startsWith(`${ALIASY_DANYCH[k] ?? k}|`)) {
          const [, nz] = o.split("|"); sprawdz(!g.zawodnicy.some((id) => s.zawodnicy[id]?.nazwisko === nz && s.zawodnicy[id]?.klubId === gid), `  ${nz} (odszedł do Polski) nie gra już w ${g.nazwa}`);
        }
      }
    }
    // uczestnicy UEFA sezonu (losowania): ilu obcych ma prawdziwe dane
    const sz = s.uefa;
    if (sz && !uczestnicySezonow.some((u) => u.rok === sz.rok)) {
      const obcy = Object.entries(sz.uczestnicy).filter(([k]) => !k.startsWith("pl:"));
      const braki = obcy.filter(([k]) => (KADRY[ALIASY_DANYCH[k] ?? k] ?? []).length < 18).map(([, u]) => u.nazwa);
      uczestnicySezonow.push({ rok: sz.rok, obcy: obcy.length, zKadra: obcy.length - braki.length, braki });
    }
    if (s.koniecSezonu && sez < SEZONY - 1) {
      try { bot.koniecSezonu(s); nowySezon(s); } catch (e) { wyj.push("nowySezon: " + String((e as Error).stack).split("\n").slice(0, 4).join(" | ")); break; }
      await new Promise((r) => setTimeout(r, 0));
    }
  }
  sprawdz(wyj.length === 0, "dalejDzien / nowySezon bez wyjątków", wyj);
  for (const u of uczestnicySezonow) {
    console.log(`  UEFA ${u.rok}/${String((u.rok + 1) % 100).padStart(2, "0")}: obcy uczestnicy ${u.obcy}, z prawdziwą kadrą ${proc(u.zKadra, u.obcy)}${u.braki.length ? ` — bez kadry: ${u.braki.slice(0, 12).join(", ")}${u.braki.length > 12 ? "…" : ""}` : ""}`);
    if (u.zKadra < u.obcy) uwagi.push(`UEFA ${u.rok}: ${u.obcy - u.zKadra} uczestników bez prawdziwej kadry (${u.braki.slice(0, 6).join(", ")})`);
  }
  if (gosciWszyscy) {
    console.log(`  rywale-goście (karta meczu, profil zawodnika): prawdziwych ${proc(gosciRealni, gosciWszyscy)}, daty ur. zgodne z danymi ${proc(gosciZWiekiem, gosciZWiekiemDane)}`);
    sprawdz(gosciZWiekiem === gosciZWiekiemDane, "rywale-goście: wiek z prawdziwej daty urodzenia");
  }
  // rynek: wyjazdy do klubów LM/LE/LK i przyjazdy prawdziwych zawodników
  const r = stanRynku(s).zagr;
  const wyjazdy = r.filter((x) => x.t === "wyjazd"), przyjazdy = r.filter((x) => x.t === "przyjazd");
  const wyjUefa = wyjazdy.filter((x) => nazwyRynku.has(x.do)), przUefa = przyjazdy.filter((x) => nazwyRynku.has(x.od));
  console.log(`  rynek: wyjazdy ${wyjazdy.length} (do klubów LM/LE/LK z danymi ${wyjUefa.length}), przyjazdy ${przyjazdy.length} (prawdziwi zawodnicy klubów LM/LE/LK ${przUefa.length}), propozycje dla gracza ${propozycji}, podpisane ${podpisanych}${bledyPodpisu.length ? ` (odmowy: ${bledyPodpisu.slice(0, 3).join(" | ")})` : ""}; dane rynku wczytane: ${daneRynkuUefaGotowe()}`);
  for (const x of [...wyjUefa.slice(-3), ...przUefa.slice(-3)]) console.log(`    · ${x.n}: ${x.od} → ${x.do}${x.kw ? ` (${x.kw.toLocaleString("pl-PL")} zł)` : ""}`);
  const zlyHerb = [...wyjUefa.map((x) => x.do), ...przUefa.map((x) => x.od)].filter((n) => { const h = herbDlaNazwy(s, n); return !((h.typ === "plik" && h.klucz.startsWith("obcy-")) || (h.typ === "klub" && /^obcy-/.test((h.klub as { herb?: string }).herb ?? ""))); }); // klub-gość pucharów w świecie gry ma własny oryginalny herb
  sprawdz(zlyHerb.length === 0, "herby klubów w rejestrze transferów — oryginalne", zlyHerb.slice(0, 5));
  const realniWSwiecie = Object.values(s.zawodnicy).filter((z) => z.realny && z.klubId && s.kluby[z.klubId] && !(s.kluby[z.klubId] as { goscUefa?: number }).goscUefa && z.kariera.some((k) => KLUBY_RYNKU_UEFA.some((x) => x[1] === k.klub)));
  const zaNisko = realniWSwiecie.filter((z) => (s.kluby[z.klubId!].poziom ?? 9) > 4 && przUefa.some((p) => p.z === z.id));
  sprawdz(zaNisko.length === 0, "prawdziwi zawodnicy z zagranicy tylko w ligach centralnych (III liga i niżej — ludzie generowani)", zaNisko.map((z) => `${z.nazwisko} → ${s.kluby[z.klubId!].nazwa}`));
  if (poziom >= 4) sprawdz(propozycji === 0, "III liga i niżej: brak propozycji prawdziwych zawodników dla gracza");
  return { klub: klub.nazwa, wyjUefa: wyjUefa.length, przUefa: przUefa.length, propozycji, podpisanych };
}

(async () => {
  const t0 = performance.now(); // Date bywa podmieniany przez symulację
  const a = await audyt();
  if (!TYLKO_AUDYT) for (const p of POZIOMY) await kariera(p.trim());
  console.log(`\n═══ PODSUMOWANIE ═══\nkompletne kluby: uczestnicy 2026/27 ${a.a.kompl}/${a.a.n}, pozostałe z rankingu ${a.b.kompl}/${a.b.n}, razem ${a.c.kompl}/${a.c.n}`);
  for (const u of uwagi) console.log(`  ⚠ ${u}`);
  console.log(bledy ? `✗ błędów: ${bledy}` : "✓ bez błędów", `(${Math.round((performance.now() - t0) / 1000)} s)`);
  process.exit(bledy ? 1 : 0);
})();
