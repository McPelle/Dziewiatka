// Test łatki 1.1 (src/data/wersja.json → historia 1.1, commit „Wersja 1.1” 787b239 na claude/zrodla-gry):
//  (1) „Każdy klub ma własny kołnierz koszulki: różne kroje i wykończenia, także w strojach reprezentacji” — kody kołnierzy
//      (kity → generatorKolnierzy) wszystkich klubów kilku światów: 0 powtórzeń między klubami, kilka krojów bazowych;
//      kadry Polski (8 kategorii) — różne kołnierze;
//  (2) „Korki i sprzęt: buty różnych marek, nowy ekran sprzętu w profilu zawodnika, a stan butów ma wpływ na ryzyko urazu” —
//      sprzęt kadry (dane ekranu „Sprzęt”: buty, akcesoria, rękawice bramkarzy) — kilka marek, determinizm; mnożnik ryzyka
//      urazu ze sprzętu (ten sam, którego używają mecz.ts i meczNaZywo.ts) w normie i ≠ 1 u części zawodników w sezonie;
//  (3) „Stroje meczowe bliżej realiów: reklama na piersi według przepisów, ubiór na pogodę (termo, czapki, ochraniacze)” —
//      układ przodu koszulki (ui/three/ukladPiersi — czysta geometria, bez DOM) dla każdego klubu, kompletu i rozgrywek
//      (liga, STS PP, sparing): 0 kolizji, sponsor ≤ limit pola, śliniak tylko Betclic 1.–3. Liga i STS PP; ubiór: mróz → warstwy,
//      upał → bez termo i rękawiczek, ochraniacze u każdego;
//  (4) „Nowa ekonomia: rachunek wyników sezonu w Finansach i te same zasady pieniędzy dla Ciebie i klubów AI” — pełny sezon:
//      księga (dane RachunekSezonu.tsx) bilansuje się (start + wynik = kasa) dla gracza i KAŻDEGO klubu AI ligi, kluby AI mają
//      te same główne kategorie (bilety, TV, sponsorzy, pensje), „pozostałe” to mały ułamek obrotu, po sezonie historia z ligaAI;
//  (5) „Asystent trenera w trybie AUTO dobiera taktykę i zmiany, a przed meczem przygotowuje odprawę” — co kilka kolejek
//      każdy tryb daje poprawny plan: XI 11, ławka, plan zmian, odprawa, skład zgodny z przepisami (bledySkladu);
//  (6) „Poprawki: okna transferowe w przerwie zimowej, cele zarządu, siła rezerw i teksty wiadomości” — nazwa okna zimą
//      „zimowe” (latem „letnie”), data gry nie cofa się (także po ostatnim meczu jesieni), cel zarządu ustawiony i zgodny,
//      rezerwy nie dominują lig, wiadomości bez pustych wstawek i błędów odmiany (korektor łowcy błędów).
//   npx tsx scripts/lowca-bledow/test_lataka11.ts [--ziarno 2026] [--sciezek 3] [--scisle] [--diag]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
ustawZiarno(Number(arg("--ziarno", "2026")));

async function main() {
  const log = console.log; console.warn = () => {};
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { nowaGra, tabelaLigi } = await import("../../src/engine/swiat");
  const { rozpocznijKariere } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { dataGry } = await import("../../src/engine/extranet");
  const { kity } = await import("../../src/ui/strojeDane");
  const KOL = await import("../../src/engine/generatorKolnierzy");
  const { kolnierzeKadry } = await import("../../src/engine/generatorKolnierzy/kadry");
  const { klubyKanonicznie } = await import("../../src/engine/generatorKolnierzy/rejestr");
  const { KOMPLETY_2026 } = await import("../../src/engine/generatorReprezentacji/stroje");
  const { KATEGORIE } = await import("../../src/engine/generatorReprezentacji/typy");
  const KOR = await import("../../src/engine/generatorKorkow");
  const { ryzykoUrazuSprzetu } = await import("../../src/engine/generatorKorkow/wplyw");
  const { ukladPiersi, kolizjePiersi } = await import("../../src/ui/three/ukladPiersi");
  const { kolnierzStroju, normalizujKolnierz } = await import("../../src/ui/three/wzorStroju");
  const { naszywkiDlaRozgrywek } = await import("../../src/engine/generatorNaszywek/naszywki");
  const { zasadyReklam } = await import("../../src/engine/generatorReklamStroju/zasady");
  const { ubiorZawodnika } = await import("../../src/engine/generatorUbioru");
  const K = await import("../../src/engine/ksiegaFinansow");
  const { KATEGORIE: KAT_KSIEGI } = await import("../../src/engine/ksiegaFinansow/typy");
  const { planAsystenta, bledySkladu, TRYBY_LISTA } = await import("../../src/engine/generatorTaktyki");
  const { stanOkna } = await import("../../src/engine/rynekTransferowy/przepisy");
  const { sprawdzTekst } = await import("./korektor");
  let bledy = 0;
  const ok = (w: boolean, t: string) => { log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; };

  // (1) kołnierze
  const N = Number(arg("--sciezek", "3"));
  const swiaty = [nowaGra("T"), ...SCIEZKI.filter((_, i) => i % Math.max(1, Math.floor(SCIEZKI.length / N)) === 0).slice(0, N).map((sc) => nowaGra("T", sc))];
  // unikalność liczymy w obrębie jednego świata gry (to widzi gracz); drużyny rezerw dzielą krój z klubem macierzystym
  const kanon = new Set(klubyKanonicznie().map((x) => x.nazwa));
  let klubow = 0, powt = 0, powtPoza = 0; const krojeB = new Map<string, number>(); const przykl: string[] = [], przyklPoza: string[] = [];
  for (const sw of swiaty) {
    const wl = new Map<string, string>();
    for (const k of Object.values(sw.kluby)) {
      if (k.rezerwaDla) continue;
      klubow++;
      const kod = kity(k).pole[0]?.kolnierz ?? "";
      const kb = KOL.jestKodemKolnierza(kod) ? KOL.krojBazowyZKodu(kod) : "?"; krojeB.set(String(kb), (krojeB.get(String(kb)) ?? 0) + 1);
      const inny = wl.get(kod);
      if (!inny) { wl.set(kod, k.nazwa); continue; }
      const opis = `${k.nazwa} = ${inny} (${sw.sciezka})`;
      if (kanon.has(k.nazwa) && kanon.has(inny)) { powt++; if (przykl.length < 4) przykl.push(opis); } else { powtPoza++; if (przyklPoza.length < 4) przyklPoza.push(opis); }
    }
  }
  przykl.forEach((t) => log("  ✗ kołnierz:", t));
  // ZNANA LUKA (raport 9.12): kluby spoza rejestru kołnierzy (generatorKolnierzy/rejestr.ts liczy tylko kluby wpisane w SCIEZKI;
  // kluby województw generowanych przy nowaGra — np. „Losowy region” — nie mają rozwiązań kolizji w rozwiazania.ts) mogą dostać
  // kołnierz zajęty już przez inny klub tego samego świata. Ostrzeżenie; --scisle zamienia je na błąd.
  if (powtPoza) log(`  ⚠ kołnierze spoza rejestru powtarzają się w świecie: ${powtPoza} (${przyklPoza.join("; ")})`);
  if (process.argv.includes("--scisle")) powt += powtPoza;
  const kadry = KATEGORIE.map((kat) => kolnierzeKadry("Polska", kat, KOMPLETY_2026)[0]);
  ok(powt === 0 && krojeB.size >= 3 && !krojeB.has("?") && new Set(kadry).size === kadry.length,
    `kołnierze: ${klubow} klubów w ${swiaty.length} światach, powtórzeń w świecie ${powt}; kroje bazowe ${[...krojeB].map(([k, n]) => `${k} ${n}`).join(", ")}; kadry Polski: ${new Set(kadry).size}/${kadry.length} różnych`);

  // świat kariery: Ekstraklasa (Kraków) — pełny sezon
  const sc = SCIEZKI.find((x) => x.id === "krakow-i") ?? SCIEZKI[0];
  const s = nowaGra("Test Łatki", sc);
  const eks = s.ligi[0];
  rozpocznijKariere(s, eks.kluby[3]);
  const moj = s.kluby[s.mojKlub];

  // (2) korki i sprzęt — dane ekranu „Sprzęt” w profilu zawodnika
  KOR.rejestrujKlubSprzetu(s as never, moj.id);
  const osoby = moj.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).map((z) => ({ id: z.id, dna: z.dna, wiek: z.wiek, poziom: moj.poziom, umiej: z.umiej, kraj: z.kraj, poz: z.poz }));
  const buty = osoby.map((o) => KOR.sprzetZRejestru(o)), buty2 = osoby.map((o) => KOR.sprzetZRejestru(o));
  const marki = new Set(buty.map((b) => b.marka.nazwa));
  const odciski = new Set(buty.map((b) => b.odciskWizualny));
  const rekBr = osoby.filter((o) => o.poz === "BR").map((o) => KOR.rekawiceBramkarskie(o, { poziom: moj.poziom } as never));
  ok(marki.size >= 3 && odciski.size === buty.length && JSON.stringify(buty) === JSON.stringify(buty2) && rekBr.length > 0 && rekBr.every((r) => !!r),
    `korki: ${buty.length} zawodników ${moj.nazwa}, marek ${marki.size} (${[...marki].slice(0, 5).join(", ")}), unikalnych wyglądów ${odciski.size}, rękawice bramkarzy ${rekBr.length}, determinizm tak`);

  // (6) teksty: korektor wiadomości; zbieramy w trakcie sezonu
  const widziane = new Set<string>(); const uwagi: string[] = [];
  const korekta = () => { for (const w of s.wiadomosci.slice(0, 40)) { if (widziane.has(w.tekst)) continue; widziane.add(w.tekst); for (const u of sprawdzTekst(w.tekst)) if (u.waga === "blad") uwagi.push(`${u.kod}: „${u.fragment}” w „${w.tekst.slice(0, 90)}”`); } };

  // symulacja sezonu
  let dzienPop = 0, cofniecia = 0; const okna: Record<string, Set<string>> = { zima: new Set(), lato: new Set() };
  const ryzyka: number[] = []; let planow = 0; const bladPlanu: string[] = []; let dni = 0;
  while (!s.koniecSezonu && dni < 420) {
    dalejDzien(s); dni++; korekta();
    const d = dataGry(s).getTime(); if (d < dzienPop - 86400000 * 0.5) cofniecia++; dzienPop = Math.max(dzienPop, d);
    const so = stanOkna(s); const mies = dataGry(s).getMonth();
    if (so.otwarte && so.nazwa) (mies <= 2 ? okna.zima : mies >= 5 && mies <= 9 ? okna.lato : new Set<string>()).add(so.nazwa);
    if (!s.okres && s.dzien === 4 && s.kolejka % 6 === 2) { // co kilka kolejek: asystent AUTO we wszystkich trybach + ryzyko sprzętu
      // gospodarze: własny stadion, Ekstraklasa i boisko ze sztuczną nawierzchnią (niższe ligi) — niedopasowana podeszwa podnosi ryzyko
      // (wcześniej `kolejka % 2` przy kolejce zawsze parzystej (% 6 === 2) wybierało tylko Ekstraklasę, a tam buty FG zawsze pasują)
      const sztuczna = Object.values(s.kluby).find((k) => k && (k.murawa ?? (k.poziom >= 5 ? "sztuczna" : "")) === "sztuczna");
      for (const gosp of [moj.id, eks.kluby[0], ...(sztuczna ? [sztuczna.id] : [])]) for (const id of moj.zawodnicy) { const z = s.zawodnicy[id]; if (z) ryzyka.push(ryzykoUrazuSprzetu(s, z, gosp)); }
      // kadra klubu ze sztuczną u siebie: w niższych ligach część zawodników ma tylko lanki FG — na sztucznej „słabe” dopasowanie
      if (sztuczna) for (const id of sztuczna.zawodnicy) { const z = s.zawodnicy[id]; if (z) ryzyka.push(ryzykoUrazuSprzetu(s, z, sztuczna.id)); }
      for (const tr of TRYBY_LISTA) {
        planow++;
        try {
          const p = planAsystenta(s, { tryb: tr }); const xi = p.xi.map((m) => m.id);
          const b = [...(p.poprawny ? [] : ["niepoprawny"]), ...(xi.length === 11 ? [] : [`XI ${xi.length}`]), ...(p.lawka.length ? [] : ["pusta ławka"]),
            ...(p.odprawa ? [] : ["brak odprawy"]), ...(Array.isArray(p.planZmian) ? [] : ["brak planu zmian"]), ...bledySkladu(s, s.mojKlub, xi, p.lawka)];
          if (b.length) bladPlanu.push(`kol. ${s.kolejka} ${tr}: ${b.join("; ")}`);
        } catch (e) { bladPlanu.push(`kol. ${s.kolejka} ${tr}: wyjątek ${(e as Error).message}`); }
      }
    }
  }
  log(`  (sezon: ${dni} dni, kolejka ${s.kolejka}, koniec sezonu: ${s.koniecSezonu ? "tak" : "NIE"})`);
  ok(!!s.koniecSezonu, "sezon rozegrany do końca");
  const rz = ryzyka.filter((x) => x !== 1);
  ok(ryzyka.length > 0 && ryzyka.every((x) => x >= 1 && x <= 1.4) && rz.length > 0,
    `stan butów a ryzyko urazu: ${ryzyka.length} pomiarów, mnożnik ${Math.min(...ryzyka).toFixed(2)}–${Math.max(...ryzyka).toFixed(2)}, podwyższony u ${rz.length}`);

  // (3) reklama na piersi + ubiór na pogodę
  let ukl = 0, kol = 0; const bladUkl: string[] = [];
  const widzK = new Set<string>();
  for (const sw of swiaty.slice(0, 2)) for (const l of sw.ligi) for (const id of l.kluby) {
    const k = sw.kluby[id]; if (!k || widzK.has(k.nazwa)) continue; widzK.add(k.nazwa);
    const kk = kity(k);
    const rozg = [
      { rodzaj: "liga", nazwa: l.nazwa, poziom: l.poziom, nazwaLigi: l.nazwa, organizator: l.poziom === 1 ? "Ekstraklasa S.A." : l.poziom <= 4 ? "PZPN" : "ZPN", sezon: sw.sezon },
      { rodzaj: "pucharPolski", nazwa: "STS Puchar Polski", poziom: l.poziom, nazwaLigi: l.nazwa, cwiercfinalPlus: false, organizator: "PZPN", sezon: sw.sezon },
      { rodzaj: "sparing", nazwa: "Sparing", poziom: l.poziom, nazwaLigi: l.nazwa, organizator: "klub", sezon: sw.sezon },
    ];
    for (const r of rozg) {
      const nm = naszywkiDlaRozgrywek(sw, r as never, id);
      const sl = nm.naszywki.find((n) => n.miejsce === "sliniak"); const nh = nm.naszywki.filter((n) => n.miejsce === "piersNadHerbem");
      if (sl && !((r.rodzaj === "liga" && r.poziom >= 2 && r.poziom <= 4) || r.rodzaj === "pucharPolski")) bladUkl.push(`${k.nazwa}: śliniak w ${r.nazwa}`);
      if (r.rodzaj === "sparing" && nm.naszywki.some((n) => n.miejsce === "rekawPrawy" || n.miejsce === "sliniak")) bladUkl.push(`${k.nazwa}: sparing z naszywką rozgrywek`);
      let max = 350; try { const z = zasadyReklam(r as never); max = z.miejsca.includes("piers") ? (z.limity.piers ?? 350) : 350; } catch { /* domyślny limit */ }
      const propSl = sl ? (/betclic/i.test((sl.emblemat as { nazwa?: string })?.nazwa ?? "") ? 2.9 : 1) : 0;
      for (const [br, kit] of [...kk.pole.map((x) => [false, x] as const), ...kk.bramkarz.map((x) => [true, x] as const)]) {
        const kroj = normalizujKolnierz(kit.kolnierz) ?? kolnierzStroju(kit.baza, kit.dodatek, br);
        const u = ukladPiersi({ kolnierz: kroj, herb: "herb", sponsorzy: { producent: "P", piers: "S" }, naszywki: { prawy: [], lewy: [], nadHerbem: nh.map(() => ({ prop: 1 })), ...(sl ? { sliniak: { prop: propSl } } : {}), piersMaxCm2: max }, edycja: {} } as never);
        ukl++;
        const k2 = kolizjePiersi(u, kroj); if (k2.length) { kol++; if (bladUkl.length < 6) bladUkl.push(`${k.nazwa} ${kit.nazwa} ${r.nazwa}: ${k2.join("; ")}`); }
        if (u.sponsor && u.sponsor.w * u.sponsor.h * 1e4 > max + 0.5) bladUkl.push(`${k.nazwa}: sponsor ${Math.round(u.sponsor.w * u.sponsor.h * 1e4)} cm² > ${max} cm²`);
      }
    }
  }
  bladUkl.slice(0, 6).forEach((t) => log("  ✗", t));
  ok(ukl > 0 && bladUkl.length === 0, `reklama na piersi: ${widzK.size} klubów, ${ukl} układów przodu koszulki (liga, STS PP, sparing) — kolizji ${kol}, naruszeń ${bladUkl.length}`);
  const st = { koszulka: "#c8102e", dodatek: "#ffffff", spodenki: "#ffffff", getry: "#c8102e" };
  let mroz = 0, upal = 0, bezOch = 0; const n = 300;
  for (let i = 0; i < n; i++) {
    const o = { id: `u${i}`, dna: (i * 2654435761) >>> 0, wiek: 18 + (i % 17) };
    const um = ubiorZawodnika(o, { temp: -6 }, st, "pole"), uu = ubiorZawodnika(o, { temp: 27 }, st, "pole");
    if (um.termo || um.koszulka.rekaw === "dlugi" || um.rekawiczki || (um.lajkry && um.lajkry.dlugosc !== "krotkie")) mroz++;
    if (uu.termo || uu.rekawiczki) upal++;
    if (!um.nogi?.nagolenniki?.model || !uu.nogi?.nagolenniki?.model) bezOch++;
  }
  ok(mroz / n > 0.6 && upal === 0 && bezOch === 0, `ubiór na pogodę: w mrozie (−6°C) w warstwach ${Math.round((mroz / n) * 100)}%, w upale (27°C) z termo/rękawiczkami ${upal}, bez ochraniaczy ${bezOch}`);

  // (4) ekonomia — księga sezonu (przed przełomem sezonu: bieżące sumy) i te same zasady dla AI
  const ks = K.stanKsiegi(s);
  const bilans = (id: string) => { const kk = ks.kluby[id]; if (!kk) return null; const r = K.razem(kk.sumy); return { r, roz: kk.start + r.wynik - s.kluby[id].kasa, inne: Math.abs((kk.sumy.inne?.[0] ?? 0) - (kk.sumy.inne?.[1] ?? 0)) / Math.max(1, r.przychody + r.koszty) }; };
  const ai = eks.kluby.filter((id) => id !== s.mojKlub);
  const bMoj = bilans(s.mojKlub);
  const bAi = ai.map((id) => ({ id, b: bilans(id) }));
  const GLOWNE = ["bilety", "tv", "sponsorzy", "pensje"] as const;
  const brakKat = bAi.filter(({ id }) => !GLOWNE.every((kat) => { const t = ks.kluby[id]?.sumy[kat]; return t && t[0] + t[1] > 0; }));
  if (process.argv.includes("--diag")) for (const { id, b } of bAi) log(`    ${s.kluby[id].nazwa}: rozbieżność ${Math.round(b?.roz ?? NaN)} zł, obrót ${Math.round(((b?.r.przychody ?? 0) + (b?.r.koszty ?? 0)) / 1e6)} mln, pozostałe ${Math.round((b?.inne ?? 0) * 1000) / 10}%`);
  const zleB = bAi.filter(({ b }) => !b || Math.abs(b.roz) > 100); // zaokrąglenia uzgodnień (Math.round na etapach dnia) — kilka zł na sezon
  const inneMax = Math.max(bMoj?.inne ?? 1, ...bAi.map(({ b }) => b?.inne ?? 1));
  ok(!!bMoj && Math.abs(bMoj.roz) <= 100 && zleB.length === 0 && brakKat.length === 0 && inneMax < 0.15 && KAT_KSIEGI.length >= 15,
    `rachunek wyników: ${moj.nazwa} przychody ${Math.round((bMoj?.r.przychody ?? 0) / 1e6)} mln, koszty ${Math.round((bMoj?.r.koszty ?? 0) / 1e6)} mln, rozbieżność z kasą ${Math.round(bMoj?.roz ?? NaN)} zł; kluby AI w księdze ${bAi.filter((x) => x.b).length}/${ai.length}, niezbilansowane ${zleB.length}, bez głównych kategorii ${brakKat.length}; „Pozostałe” maks. ${Math.round(inneMax * 1000) / 10}% obrotu`);
  K.przelomSezonuKsiegi(s);
  const hist = K.stanKsiegi(s).historia.find((h) => h.klubId === s.mojKlub && h.sezon === s.sezon);
  ok(!!hist && !!hist.ligaAI && hist.ligaAI.n === ai.length && hist.kasa.length >= 8, `historia sezonu w Finansach: ${hist ? `${hist.liga}, start ${Math.round(hist.start / 1e6)} mln → koniec ${Math.round(hist.koniec / 1e6)} mln, porównanie z ${hist.ligaAI?.n} klubami AI, ${hist.kasa.length} miesięcy` : "BRAK"}`);

  // (5) asystent AUTO
  bladPlanu.slice(0, 5).forEach((t) => log("  ✗", t));
  ok(planow >= TRYBY_LISTA.length * 3 && bladPlanu.length === 0, `asystent AUTO: ${planow} planów (${TRYBY_LISTA.length} trybów × kolejki) — błędów ${bladPlanu.length}`);

  // (6) poprawki
  ok([...okna.zima].every((x) => /zim/i.test(x)) && okna.zima.size > 0 && [...okna.lato].every((x) => /let/i.test(x)),
    `okna transferowe: zimą „${[...okna.zima].join("/")}”, latem „${[...okna.lato].join("/")}”`);
  ok(cofniecia === 0, `data gry przez cały sezon nie cofa się (także po ostatnim meczu jesieni): cofnięć ${cofniecia}`);
  ok(!!s.cel && !/undefined|NaN/.test(s.cel) && !(/Awans/i.test(s.cel) && moj.poziom === 1), `cel zarządu: „${s.cel}”`);
  // rezerwy: nie dominują swoich lig (rozkład miejsc po sezonie)
  const miejsca: number[] = []; let mistrz = 0;
  for (const l of s.ligi) { const t = tabelaLigi(s, l).map((w) => w.klubId); t.forEach((id, i) => { if (s.kluby[id]?.rezerwaDla) { miejsca.push(i / Math.max(1, t.length - 1)); if (i === 0) mistrz++; } }); }
  const sr = miejsca.reduce((a, b) => a + b, 0) / Math.max(1, miejsca.length);
  ok(miejsca.length > 0 && sr >= 0.3 && mistrz / miejsca.length <= 0.25, `siła rezerw: ${miejsca.length} drużyn rezerw, średnie miejsce ${Math.round(sr * 100)}% tabeli (0% = lider), mistrzów ${mistrz}`);
  uwagi.slice(0, 6).forEach((t) => log("  ✗", t));
  ok(uwagi.length === 0, `teksty wiadomości: sprawdzonych ${widziane.size}, błędów korektora ${uwagi.length}`);

  log(bledy ? `✗ błędów: ${bledy}` : "✓ łatka 1.1: wszystko w porządku");
  process.exit(bledy ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
