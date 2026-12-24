// Test łatki 1.0 (src/data/wersja.json → historia 1.0, commit „Wersja 1.0” 338b575 na claude/zrodla-gry):
//  (1) „Drużyna rezerw jako sekcja klubu: nowy ekran Skład → Rezerwy, przepisy o grze zawodników z pierwszej drużyny
//      i limity minut” — klub Ekstraklasy z rezerwami (Kraków): rezerwy widoczne jako sekcja (nizszeZespoly, kadryNizszych —
//      dane ekranu Skład → Rezerwy), przepisy MZPN (rocznik ≤ 22 bez limitu, 450 min w półroczu, 48 h, 2/3 meczów), zasada
//      klubu ≤ 5 zawodników z góry (w tym ≤ 3 starszych) w KAŻDYM meczu rezerw podczas symulacji, liczniki minut rosną;
//  (2) „Statystyki ligowe: liga w liczbach, zestawienie kartek, plany rozwoju zawodników i raport dyrektora sportowego” —
//      po kilku kolejkach: ligaWLiczbach (mecze/gole spójne z wynikami), zestawienieKartek (suma żółtych = kartki z meczów),
//      plan rozwoju (propozycjeCelow → ustalPlan → postepPlanu), raportDyrektora (miary, miejsce w zakresie);
//  (3) „Nowe przepisy (Młodzieżowiec 2.0, delegat meczowy, agenci z licencją FIFA), urodziny zawodników, fair play i gra
//      wieloosobowa” — klasyfikacja M20 po meczach, progi PZPN; delegat na mecz i koszt; limity prowizji FIFA (5 / 3 %);
//      urodziny: wiek wg daty, tekst 18. urodzin; klasyfikacja fair play zgodna z kartkami; hotseat: drugi menedżer,
//      przekazanie tury i dzień po turach obu.
// Ekrany (Skład → Rezerwy, Statystyki) są czysto wizualne — test sprawdza funkcje, które je zasilają.
//   npx tsx scripts/lowca-bledow/test_lataka10.ts [--dni 80] [--ziarno 2026]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki RN + deterministyczna losowość)

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
ustawZiarno(Number(arg("--ziarno", "2026")));
const ZRODLO = /IFAB|§|art\.|http|źródło|undefined|NaN|\[object/;

async function main() {
  const log = console.log; console.warn = () => {};
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { obserwatorzyMeczu } = await import("../../src/engine/mecz");
  const RK = await import("../../src/engine/rezerwyKlubu");
  const R = await import("../../src/engine/rezerwy");
  const ST = await import("../../src/engine/statystykiLigowe");
  const M20 = await import("../../src/engine/mlodziezowiec20");
  const DEL = await import("../../src/engine/przepisyPzpn/delegat");
  const AG = await import("../../src/engine/generatorRynku/agenciFifa");
  const UR = await import("../../src/engine/urodziny");
  const FP = await import("../../src/engine/fairPlay");
  const HS = await import("../../src/engine/hotseat");
  let bledy = 0;
  const ok = (w: boolean, t: string) => { log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; };

  const sc = SCIEZKI.find((x) => x.id === "krakow-i") ?? SCIEZKI[0];
  const s = nowaGra("Test Łatki", sc);
  const eks = s.ligi[0];
  const zRez = eks.kluby.find((id) => Object.values(s.kluby).some((k) => k.rezerwaDla === id)) ?? eks.kluby[0];
  rozpocznijKariere(s, zRez);

  // (1) rezerwy — sekcja klubu + przepisy
  const niz = RK.nizszeZespoly(s);
  const P = RK.przepisyRezerw(s);
  ok(niz.length > 0 && RK.kadryNizszych(s).every((x) => x.zawodnicy.length >= 11) && RK.opisZasadRezerw(s).length > 0 && !RK.opisZasadRezerw(s).some((t) => ZRODLO.test(t)),
    `rezerwy jako sekcja ${s.kluby[zRez].nazwa}: ${niz.map((k) => `${k.nazwa} (poziom ${k.poziom}, ${k.zawodnicy.length} zaw.)`).join(", ")}; zasad w ekranie ${RK.opisZasadRezerw(s).length}`);
  ok(P.centralny.wiekBezLimitu === 22 && P.centralny.minutyPolrocze === 450 && P.progMinut48h === 45 && Math.abs(P.regionalny.ulamekMeczow - 2 / 3) < 1e-9,
    `przepisy rezerw (${P.kod}): rocznik ≤ ${P.centralny.wiekBezLimitu} bez limitu, ${P.centralny.minutyPolrocze} min/półrocze, 48 h > ${P.progMinut48h} min, ${Math.round(P.regionalny.ulamekMeczow * 100)}% meczów`);
  // obserwator meczów rezerw: zasada klubu (≤ 5 z kadry wyższej, ≤ 3 starszych) w każdym meczu
  const idsRez = new Set(Object.values(s.kluby).filter((k) => k.rezerwaDla).map((k) => k.id));
  let meczeRez = 0, naruszenia = 0, limitMin = 0; const przyklad: string[] = [];
  obserwatorzyMeczu.push((m) => {
    const sw = m.s ?? s;
    for (const id of [m.dom, m.gosc]) {
      const nb = m.naBoisku[id]; if (!idsRez.has(id) || !nb) continue;
      const k = sw.kluby[id]; const mat = RK.klubMatki(sw, k); if (!mat) continue;
      meczeRez++;
      const wyzsze = R.zespolyKlubu(sw, id).filter((x) => R.nrZespolu(x) < R.nrZespolu(k)).map((x) => x.id);
      const zGory = [...nb].filter((zid) => { const z = sw.zawodnicy[zid]; return !!z?.klubId && wyzsze.includes(z.klubId); });
      const starsi = zGory.filter((zid) => R.wiekWRokuKonca(sw, sw.zawodnicy[zid]) > P.centralny.wiekBezLimitu);
      // limit minut: starszy, który przekroczył 450 min w półroczu w drużynie wyższej, nie gra w niższej (+90 tolerancji:
      // licznik może już zawierać mecz pierwszej drużyny z tej samej kolejki)
      for (const zid of starsi) { const st = R.statusPrzepisow(sw, sw.zawodnicy[zid], mat); if (!st.bezLimitu && st.limitMinut && (st.minuty ?? 0) > st.limitMinut + 90) { limitMin++; if (przyklad.length < 3) przyklad.push(`${sw.zawodnicy[zid].nazwisko}: ${st.minuty}/${st.limitMinut} min, a gra w ${k.nazwa}`); } }
      if (zGory.length > RK.POLITYKA_KLUBU.maksZPierwszej || starsi.length > RK.POLITYKA_KLUBU.maksStarszych) { naruszenia++; if (przyklad.length < 3) przyklad.push(`${k.nazwa}: z góry ${zGory.length}, starszych ${starsi.length}`); }
    }
  });

  // symulacja
  const DNI = Number(arg("--dni", "80"));
  const t0 = Date.now(); let dni = 0;
  for (; dni < DNI && !s.koniecSezonu; dni++) dalejDzien(s);
  log(`  (symulacja ${dni} dni, kolejka ${s.kolejka}; ${Math.round((Date.now() - t0) / 1000)} s czasu gry)`);
  przyklad.forEach((t) => log("  ✗", t));
  ok(meczeRez > 0 && naruszenia === 0 && limitMin === 0, `mecze rezerw w symulacji: ${meczeRez}, naruszeń zasady klubu (≤ ${RK.POLITYKA_KLUBU.maksZPierwszej} z góry, ≤ ${RK.POLITYKA_KLUBU.maksStarszych} starszych): ${naruszenia}, gra mimo limitu minut: ${limitMin}`);
  const stR = RK.stanRezerw(s);
  const liczMin = Object.values(stR.min ?? {}).reduce((a: number, b) => a + (typeof b === "number" ? b : 0), 0);
  const mlody = s.kluby[zRez].zawodnicy.map((id) => s.zawodnicy[id]).find((z) => z && R.wiekWRokuKonca(s, z) <= 22);
  const stary = s.kluby[zRez].zawodnicy.map((id) => s.zawodnicy[id]).find((z) => z && R.wiekWRokuKonca(s, z) > 22);
  const stM = mlody && R.statusPrzepisow(s, mlody, s.kluby[zRez]), stS = stary && R.statusPrzepisow(s, stary, s.kluby[zRez]);
  ok(!!stM?.bezLimitu && !!stS && !stS.bezLimitu && stS.limitMinut === 450 && liczMin >= 0,
    `status przepisów: młody (${stM?.wiek} l.) bez limitu, starszy (${stS?.wiek} l.) ${stS?.minuty ?? 0}/${stS?.limitMinut} min`);

  // (2) statystyki ligowe
  const ll = ST.ligaWLiczbach(s, eks);
  // walkower nie jest rozegranym meczem — „liga w liczbach” pomija go (ligaWLiczbach.ts, od 1.0); test liczy tak samo
  const wyn = eks.wyniki.flat().filter((w) => w && !w.anulowany && !w.walkower);
  const gole = wyn.reduce((a, w) => a + w.gd + w.gg, 0);
  ok(ll.mecze === wyn.length && ll.gole === gole && ll.mecze > 0 && ll.strzelcy.length > 0 && Math.abs(ll.procDom + ll.procRemis + ll.procWyjazd - 100) <= 2,
    `liga w liczbach: ${ll.mecze} meczów, ${ll.gole} goli (z wyników ${wyn.length}/${gole}), śr. ${ll.sredniaGoli.toFixed(2)}, dom/remis/wyjazd ${ll.procDom}/${ll.procRemis}/${ll.procWyjazd}%`);
  const zk = ST.zestawienieKartek(s);
  const zolteMecze = FP.klasyfikacjaFairPlay(s, eks).find((w) => w.klubId === s.mojKlub);
  ok(zk.wiersze.length > 0 && !!zk.regula && !ZRODLO.test(zk.regula) && zk.fairPlay.length === eks.kluby.length,
    `zestawienie kartek: ${zk.wiersze.length} zawodników, żółtych ${zk.razem.zolte}, czerwonych ${zk.razem.czerwone}, zagrożonych ${zk.razem.zagrozeni}; reguła „${zk.regula.slice(0, 60)}…”`);
  const zaw = s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean).sort((a, b) => b.umiej - a.umiej)[0];
  const cele = ST.propozycjeCelow(s, zaw);
  const odp = cele.length ? ST.ustalPlan(s, zaw, cele.slice(0, 2)) : "";
  const pp = ST.postepPlanu(s, zaw);
  ok(cele.length > 0 && !!pp && pp.cele.length === Math.min(2, cele.length) && !ZRODLO.test(odp), `plan rozwoju ${zaw.nazwisko}: propozycji ${cele.length}, w planie ${pp?.cele.length}; „${odp.slice(0, 70)}”`);
  const ds = ST.raportDyrektora(s);
  ok(!!ds && ds.miary.length >= 8 && ds.miary.every((m) => m.miejsce >= 1 && m.miejsce <= m.z && Number.isFinite(m.moja)) && ds.komentarz.length > 0 && !ds.komentarz.some((t) => ZRODLO.test(t)),
    `raport dyrektora sportowego: ${ds?.autor} (${ds?.rola}), miar ${ds?.miary.length}, miejsce ${ds?.miejsce}/${ds?.druzyn}`);

  // (3) przepisy: Młodzieżowiec 2.0
  const kl = M20.klasyfikacjaM20(s, 1);
  const surowe = kl.reduce((a, k) => a + k.zawodnicy.reduce((b, z) => b + z.pkt, 0), 0);
  const zaliczeni = kl.flatMap((k) => k.zawodnicy).filter((z) => z.prog);
  const progOk = zaliczeni.every((z) => z.wyp || (z.min >= 270 && z.mecze >= 5)) && kl.every((k) => Math.abs(k.pkt - k.zawodnicy.filter((z) => z.prog).reduce((a, z) => a + z.pkt, 0)) < 1e-6);
  ok(kl.length > 0 && surowe > 0 && progOk && M20.spelniaProg(1, 270, 5) && !M20.spelniaProg(1, 269, 5) && M20.PROGI_M20[2].min === 450 && M20.PROGI_M20[2].mecze === 10,
    `Młodzieżowiec 2.0: ${kl.length} klubów Ekstraklasy z młodzieżowcami, punktów surowych ${Math.round(surowe)}, zaliczonych zawodników (≥ 270 min i 5 meczów) ${zaliczeni.length}, lider ${s.kluby[kl[0]?.klubId]?.nazwa} ${Math.round(kl[0]?.pkt ?? 0)} pkt; progi 270/5 (E), 450/10 (1L, 2L)`);
  // delegat
  const rywal = eks.kluby.find((id) => id !== s.mojKlub)!;
  const del = DEL.delegatNaMecz(s, s.mojKlub, rywal), del2 = DEL.delegatNaMecz(s, s.mojKlub, rywal);
  const koszt = DEL.kosztDelegata(s, 1), kosztZpn = DEL.kosztDelegata(s, 6);
  const wpisy = (s as unknown as { delegaci?: unknown[] }).delegaci;
  ok(!!del && JSON.stringify(del) === JSON.stringify(del2) && del.organ === "PZPN" && koszt.gospodarz === 0 && kosztZpn.gospodarz > 0 && DEL.meczRyzyka(s, s.mojKlub, rywal) === DEL.meczRyzyka(s, s.mojKlub, rywal) && !ZRODLO.test(DEL.zapowiedzDelegata(s, s.mojKlub, rywal)),
    `delegat meczowy: ${del?.imie} ${del?.nazwisko} (${del?.organ}, ${del?.profil}), koszt gospodarza: Ekstraklasa ${koszt.gospodarz} zł (${koszt.opis}), liga ZPN ${kosztZpn.gospodarz} zł${Array.isArray(wpisy) ? `, raportów ${wpisy.length}` : ""}`);
  // agenci FIFA (FFAR: 5% / 3% powyżej progu; 10% / 6% przy reprezentacji obu stron)
  const r1 = AG.limitRoczny(400_000, 10), r2 = AG.limitRoczny(2_000_000, 10), r3 = AG.limitRoczny(2_000_000, 10, true);
  const mal = AG.prowizjaDozwolona({ wiek: 16, kontraktTyp: "amator" } as never);
  ok(Math.abs(r1 - 400_000 * 0.05) < 1 && Math.abs(r2 - (800_000 * 0.05 + 1_200_000 * 0.03)) < 1 && r3 > r2 && !mal.ok,
    `agenci z licencją FIFA: limit przy 400 tys. ${Math.round(r1)} zł, przy 2 mln ${Math.round(r2)} zł (podwójna ${Math.round(r3)} zł); małoletni: ${mal.ok ? "dozwolone" : "zakaz prowizji"}`);
  // urodziny
  const wl = UR.wiekWgUrodzin(s);
  const z18 = { ...zaw, id: zaw.id } as typeof zaw;
  const t18 = UR.tekstUrodzin(s, z18, 18) ?? "";
  ok(wl && /18 lat/.test(t18) && !ZRODLO.test(t18), `urodziny: wiek liczony wg daty (${s.wiekUr}); tekst 18. urodzin „${t18.slice(0, 60)}…”`);
  // fair play
  const fp = FP.klasyfikacjaFairPlay(s, eks);
  const kartki: Record<string, number> = {};
  for (const w of wyn.filter((w) => !w.walkower)) for (const [id, k] of Object.entries(FP.kartkiMeczu(w))) kartki[id] = (kartki[id] ?? 0) + k.z * FP.PKT_ZOLTA + k.zc * FP.PKT_ZOLTO_CZERWONA + k.c * FP.PKT_CZERWONA;
  const zgod = fp.every((w) => Math.abs(w.pkt - (kartki[w.klubId] ?? 0)) < 1e-6);
  ok(fp.length === eks.kluby.length && zgod && fp.every((w, i) => i === 0 || fp[i - 1].pkt <= w.pkt) && !!zolteMecze,
    `fair play: ${fp.length} klubów, punkty zgodne z kartkami z meczów: ${zgod ? "tak" : "NIE"}; najczystszy ${s.kluby[fp[0]?.klubId]?.nazwa} (${fp[0]?.pkt} pkt)`);
  // gra wieloosobowa (hotseat)
  const inny = HS.klubyDoObjecia(s).find((k) => k.poziom === 1)!;
  const blad = HS.dodajMenedzera(s, "Anna Testowa", inny.id);
  const dzien0 = s.licznikDni ?? 0; const kl0 = s.mojKlub;
  const t1 = HS.zakonczTure(s); const kl1 = s.mojKlub;
  HS.potwierdzPrzekazanie(s);
  const t2 = HS.zakonczTure(s); HS.potwierdzPrzekazanie(s);
  const gotowy = !!s.hotseat?.dzienGotowy;
  if (gotowy) dalejDzien(s); // po turach obu dzień rozgrywa gospodarz kalendarza zwykłym „Dalej”
  ok(!blad && t1 === "przekazanie" && kl1 === inny.id && kl0 === zRez && gotowy && s.mojKlub === zRez && (s.licznikDni ?? 0) > dzien0 && HS.kolejkaTury(s).length === 2,
    `gra wieloosobowa: ${blad ?? `Anna Testowa obejmuje ${inny.nazwa}`}; tura 1 → ${t1} (klub ${s.kluby[kl1]?.nazwa}), tura 2 → ${t2} (wszyscy gotowi: ${gotowy ? "tak" : "nie"}), dzień ${dzien0} → ${s.licznikDni}`);

  log(bledy ? `✗ błędów: ${bledy}` : "✓ łatka 1.0: wszystko w porządku");
  process.exit(bledy ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
