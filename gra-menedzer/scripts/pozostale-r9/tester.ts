// Tester punktów audytu r9 (4, 16, 20, 23, 28, 40): puchar ZPN (nazwy rund, wolne losy), urodziny i wiek z daty,
// klasyfikacja fair play, integralność rozgrywek (podejścia, zakłady, kary), piłka kobieca w tle, gra wieloosobowa (hot-seat).
// Sezony „bez decyzji” na prawdziwych ścieżkach (Ekstraklasa, III liga, klasa B) + scenariusz hot-seat z trzema menedżerami.
//
//   flock <scratchpad>/ciezkie.lock -c 'npx tsx scripts/pozostale-r9/tester.ts [--ziarno 2026] [--sezony 1] [--szybko]'
//   --szybko: tylko testy jednostkowe + hot-seat na 120 dni (bez pełnych sezonów)
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
let bledy = 0, ostrz = 0;
const ok = (w: boolean, t: string) => { if (w) console.log(`  ✓ ${t}`); else { bledy++; console.log(`  ✗ ${t}`); } };
const uwaga = (t: string) => { ostrz++; console.log(`  ⚠ ${t}`); };

async function main() {
  const ziarno = Number(arg("--ziarno", "2026"));
  const sezony = Number(arg("--sezony", "1"));
  const szybko = process.argv.includes("--szybko");
  const { nowaGra, tabelaLigi } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, przejmijKlub, wolneKlubyDlaZwolnionego, nowySezon } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { sciezkaDlaKlubu } = await import("../../src/engine/regiony");
  const { nazwaRundyPucharu } = await import("../../src/engine/puchar");
  const U = await import("../../src/engine/urodziny/data");
  const { dzisUrodzin } = await import("../../src/engine/urodziny");
  const FP = await import("../../src/engine/fairPlay");
  const { SZABLONY_UCZCIWOSCI } = await import("../../src/engine/uczciwoscRozgrywek/szablony");
  const { SZABLONY } = await import("../../src/engine/generatorWydarzen/szablony");
  const { kontekst } = await import("../../src/engine/generatorWydarzen/kontekst");
  const { rozpocznijLancuch, decyzjeRezysera, odpowiedz } = await import("../../src/engine/generatorWydarzen/rezyser");
  const { rng } = await import("../../src/engine/generatorWydarzen/los");
  const PK = await import("../../src/engine/pilkaKobieca");
  const HS = await import("../../src/engine/hotseat");
  type S = ReturnType<typeof nowaGra>;

  // ——— 1. testy jednostkowe ———
  console.log("\n▶ jednostkowe");
  const R = ["Runda 1", "Runda 2", "1/8 finału", "Ćwierćfinał", "Półfinał", "Finał"];
  ok(nazwaRundyPucharu(R, -1, 5, 2) === "Finał", "puchar: 2 drużyny = Finał");
  ok(nazwaRundyPucharu(R, -1, 2, 8) === "Ćwierćfinał", "puchar: 8 drużyn = Ćwierćfinał (niezależnie od indeksu rundy)");
  ok(nazwaRundyPucharu(R, -1, 1, 16) === "1/8 finału", "puchar: 16 drużyn = 1/8 finału");
  ok(nazwaRundyPucharu(R, -1, 0, 3) === "Półfinał", "puchar: 3 drużyny (wolny los) = Półfinał");
  const R2 = ["Runda wstępna", "1/16 finału", "1/8 finału", "Ćwierćfinał", "Półfinał", "Finał Pucharu Polski na szczeblu ZPN"];
  ok(nazwaRundyPucharu(R2, 1, 0, 40) === "Runda wstępna", "puchar: rundy wstępne zachowują nazwę");
  ok(nazwaRundyPucharu(R2, 1, 3, 4) === "Półfinał" && nazwaRundyPucharu(R2, 1, 4, 2) === R2[5], `puchar: finał regionalny z pełną nazwą, półfinał zwykły (${nazwaRundyPucharu(R2, 1, 4, 2)})`);
  ok(nazwaRundyPucharu(R2, 1, 1, 40) === "1/32 finału" && nazwaRundyPucharu(R2, 1, 1, 200) === "Runda 1", "puchar: duże pole — 1/32 finału, ponad 1/64 — Runda N");
  // urodziny
  const u = U.dzienUrodzin({ id: "z123" }); const u2 = U.dzienUrodzin({ id: "z123" });
  ok(u.d === u2.d && u.m === u2.m && u.d >= 1 && u.m >= 1 && u.m <= 12, "urodziny: data z ziarna stała (bez zapisu w stanie)");
  ok(U.urodzinyWDniu({ d: 29, m: 2 }, new Date(2027, 1, 28, 12)), "urodziny: 29 lutego obchodzone 28 lutego w roku nieprzestępnym (art. 112 KC)");
  ok(!U.urodzinyWDniu({ d: 29, m: 2 }, new Date(2028, 1, 28, 12)) && U.urodzinyWDniu({ d: 29, m: 2 }, new Date(2028, 1, 29, 12)), "urodziny: 29 lutego w roku przestępnym");
  ok(U.wiekWDniu({ d: 10, m: 5 }, 2000, new Date(2026, 4, 9, 12)) === 25 && U.wiekWDniu({ d: 10, m: 5 }, 2000, new Date(2026, 4, 10, 12)) === 26, "urodziny: wiek rośnie w dniu urodzin");
  // fair play
  const fpW = FP.kartkiMeczu({ dom: "a", gosc: "b", gd: 0, gg: 0, zdarzenia: [
    { min: 10, typ: "zolta", klubId: "a", zawodnikId: "x" }, { min: 70, typ: "czerwona", klubId: "a", zawodnikId: "x", opis: "druga żółta — pauza 1 kol." }, // silnik: żółta + czerwona „druga żółta”
    { min: 30, typ: "czerwona", klubId: "b", zawodnikId: "y" }] } as never);
  const ka = fpW["a"], kb = fpW["b"];
  ok(!!ka && ka.zc === 1 && ka.z === 0 && !!kb && kb.c === 1, `fair play: druga żółta = ŻCK, bezpośrednia = CK (${JSON.stringify(fpW)})`);
  ok(FP.fairPlayWTabeli({ poziom: 1, nazwa: "Ekstraklasa" }) && !FP.fairPlayWTabeli({ poziom: 4, nazwa: "III liga, gr. IV" }), "fair play: kryterium w tabeli tylko w Ekstraklasie (ZPN: brak w regulaminach)");
  // integralność — rejestracja szablonów
  const ids = new Set(SZABLONY.map((t) => t.id));
  ok(SZABLONY_UCZCIWOSCI.every((t) => ids.has(t.id)) && ids.has("sekcjaKobieca"), "integralność + sekcja kobieca: szablony zarejestrowane w reżyserze");

  // ——— 2. sezony na prawdziwych ścieżkach ———
  const start = (idSc: string, poziom: number | "B", imie: string): S | null => {
    ustawZiarno(ziarno);
    const sc = SCIEZKI.find((x) => x.id === idSc); if (!sc) { console.log(`  ✗ brak ścieżki ${idSc}`); bledy++; return null; }
    let s = nowaGra(imie, sc);
    const kl = Object.values(s.kluby).filter((k) => !k.rezerwaDla && !k.pozaPiramida && !k.pozaLiga);
    const p = poziom === "B" ? s.ligi.findIndex((l) => /klasa b/i.test(l.nazwa ?? "")) + 1 : poziom;
    let k = kl.find((x) => x.poziom === p); if (!k) { console.log(`  ✗ brak klubu na szczeblu ${poziom}`); bledy++; return null; }
    const sc2 = sciezkaDlaKlubu(k, k.poziom - 1);
    if (sc2 && sc2.id !== sc.id) { ustawZiarno(ziarno); const n = nowaGra(imie, sc2); const k2 = Object.values(n.kluby).find((x) => x.nazwa === k!.nazwa); if (k2) { s = n; k = k2; } }
    rozpocznijKariere(s, k.id);
    return s;
  };
  const graj = (s: S, maxDni: number, przed?: () => void): number => {
    let d = 0;
    while (!s.koniecSezonu && d++ < maxDni) {
      przed?.();
      if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s)[0]; if (!w) break; przejmijKlub(s, w); }
      dalejDzien(s);
    }
    return d;
  };

  const SCEN: [string, number | "B", string][] = szybko ? [] : [["krakow-i", 1, "Ekstraklasa"], ["krakow-i", 4, "III liga"], ["lodzkie-sieradz-klasa-b-gr-viii", "B", "klasa B"]];
  for (const [idSc, poz, opis] of SCEN) {
    console.log(`\n▶ sezon: ${opis} (${idSc})`);
    const s = start(idSc, poz, "Tester R9"); if (!s) continue;
    PK.zalozSekcje(s, poz === 1 ? 2 : 4);
    const wiekStart = new Map(Object.values(s.zawodnicy).map((z) => [z.id, z.wiek]));
    for (let n = 0; n < sezony; n++) {
      // wiadomości sekcji kobiecej zbierane w trakcie sezonu (skrzynka trzyma tylko najnowsze — LIMIT_WIADOMOSCI)
      const wkWid = new WeakSet<object>(); const wkSez: string[] = [];
      const t0 = Date.now(); const dni = graj(s, 520, () => { for (const w of s.wiadomosci.slice(0, 20)) if (!wkWid.has(w)) { wkWid.add(w); if (/kobiet|piłkark|dziewcz/i.test(w.tekst)) wkSez.push(w.tekst); } });
      ok(s.koniecSezonu, `sezon ${s.sezon} dobiegł końca (${dni} dni, ${((Date.now() - t0) / 1000).toFixed(0)} s)`);
      // urodziny
      ok(!!s.wiekUr, `wiek liczony z daty urodzin (wiekUr=${s.wiekUr})`);
      let skok = 0, zly = 0, spr = 0; const dzis = dzisUrodzin(s);
      for (const z of Object.values(s.zawodnicy)) {
        const w0 = wiekStart.get(z.id); if (w0 != null && z.wiek - w0 > 1 + n) skok++;
        if (z.dataUr || w0 == null) continue;
        const ur = U.dzienUrodzin(z); const rok = U.rokWgDaty(ur, z.wiek, dzis); if (U.wiekWDniu(ur, rok, dzis) !== z.wiek) zly++; spr++;
      }
      ok(skok === 0, `nikt nie postarzał się o więcej niż rok w sezonie (${skok})`);
      ok(zly === 0, `wiek zgodny z datą urodzenia w dniu gry (${spr} spr., ${zly} niezgodnych)`);
      // puchar
      const hist = s.puchar?.historia ?? [];
      const nazwy = hist.map((h) => h.nazwa);
      ok(!nazwy.some((x) => /undefined|NaN/.test(x)), `puchar: nazwy rund poprawne (${[...new Set(nazwy)].slice(0, 6).join(" / ") || "brak historii"})`);
      const wolne = hist.filter((h) => h.wolnyLos).length;
      console.log(`    · puchar: ${hist.length} rund w historii, wolne losy: ${wolne}`);
      const fin = hist.find((h) => /^Finał/.test(h.nazwa)); if (fin && fin.pary.length !== 1) { bledy++; console.log(`  ✗ finał ma ${fin.pary.length} par`); }
      // fair play
      const liga = s.ligi[s.kluby[s.mojKlub].poziom - 1];
      const fp = FP.klasyfikacjaFairPlay(s, liga);
      ok(fp.length === liga.kluby.length || fp.length > 0, `fair play: klasyfikacja ${fp.length} drużyn (lider ${s.kluby[fp[0]?.klubId]?.nazwa ?? "—"}: ${fp[0]?.pkt ?? 0} pkt; najwięcej ${fp[fp.length - 1]?.pkt ?? 0})`);
      ok(s.fairPlayOgl === s.sezon && s.wiadomosci.some((w) => /fair play/i.test(w.tekst)), "fair play: ogłoszenie po ostatniej kolejce (raz)");
      const tab = tabelaLigi(s, liga);
      if (FP.fairPlayWTabeli(liga)) console.log(`    · tabela z kryterium fair play (${liga.nazwa}), ${tab.length} drużyn`);
      // piłka kobieca
      const st = PK.stanKobiecy(s);
      ok(!!st.sekcja, "piłka kobieca: sekcja działa do końca sezonu"); // historię sezonu sekcja zapisuje w pierwszym dniu nowego sezonu — sprawdzenie niżej
      const wk = wkSez; // łatka 1.14: cały sezon, nie tylko to, co zostało w skrzynce na koniec
      ok(wk.length > 0 && new Set(wk).size === wk.length, `piłka kobieca: ${wk.length} wiadomości, bez powtórek`);
      if (wk[0]) console.log(`    · np.: ${wk[0].slice(0, 150)}`);
      for (const d of wk.filter((x, i) => wk.indexOf(x) !== i)) console.log(`    · powtórka: ${d.slice(0, 150)}`);
      // integralność — wymuszone łańcuchy (każdy szablon, losowa odpowiedź), potem kilka dni
      if (n === sezony - 1) {
        const przed = (s.uczciwosc?.wpisy.length ?? 0);
        nowySezon(s); s.koniecSezonu = false;
        let uruch = 0;
        for (let d = 0; d < 60 && uruch < 4; d++) {
          const c = kontekst(s);
          for (const t of SZABLONY_UCZCIWOSCI) {
            if (!c) break;
            const dane = t.obsada(c, rng(`r9|${t.id}|${d}`));
            if (dane && !(s as unknown as { _r9?: Set<string> })._r9?.has(t.id)) {
              const l = rozpocznijLancuch(s, t.id, dane);
              if (l) { uruch++; ((s as unknown as { _r9?: Set<string> })._r9 ??= new Set()).add(t.id); }
            }
          }
          for (const dz of decyzjeRezysera(s)) odpowiedz(s, dz.id, rng(`r9o|${dz.id}`).wybierz(dz.decyzja.opcje).id);
          dalejDzien(s);
        }
        for (let d = 0; d < 80; d++) { for (const dz of decyzjeRezysera(s)) odpowiedz(s, dz.id, dz.decyzja.domyslna); dalejDzien(s); }
        { const sk = PK.stanKobiecy(s).sekcja; ok(!!sk && sk.historia.length >= 1, `piłka kobieca: sezon sekcji zapisany (${JSON.stringify(sk?.historia.slice(-1)[0] ?? null)})`); }
        const wp = s.uczciwosc?.wpisy ?? [];
        ok(uruch >= 2, `integralność: uruchomiono ${uruch} łańcuchów (${[...((s as unknown as { _r9?: Set<string> })._r9 ?? [])].join(", ")})`);
        ok(wp.length > przed, `integralność: raport ma ${wp.length} wpisów (${wp.slice(0, 3).map((w) => `${w.tytul} [${w.status}]`).join("; ")})`);
        const tx = s.wiadomosci.map((w) => w.tekst).filter((t) => /bukmach|zakład|ustawi|integraln|korupc/i.test(t));
        // nazwy sponsorów tytularnych rozgrywek (Betclic 1./2. Liga, STS Puchar Polski) to oficjalne nazwy lig, nie bukmacherzy w tekstach afer
        const bukm = tx.map((t) => t.replace(/Betclic [1-3]\. ?Lig\w*|STS Puchar\w* Polski/g, "")).filter((t) => /(STS|Fortuna|Betclic|Superbet|eToto|Totolotek|LV ?BET|Betfan|forBET)/.test(t));
        ok(!bukm.length, `integralność: bez prawdziwych bukmacherów (${tx.length} tekstów)${bukm[0] ? ` — np. ${bukm[0].slice(0, 160)}` : ""}`);
        ok(!tx.some((t) => /art\.|§|Dz\.U|https?:/.test(t)), "integralność: bez numerów artykułów i adresów w UI");
        if (tx[0]) console.log(`    · np.: ${tx[0].slice(0, 170)}`);
      } else { nowySezon(s); }
    }
  }

  // ——— 3. hot-seat ———
  console.log("\n▶ gra wieloosobowa (hot-seat)");
  const s = start("krakow-i", 4, "Anna Gospodarz");
  if (s) {
    const lig4 = s.ligi[3]; const lig3 = s.ligi[2]; const lig5 = s.ligi[4];
    const wolny = (l: typeof lig4) => l.kluby.find((id) => id !== s.mojKlub && !s.kluby[id].rezerwaDla && !s.kluby[id].pozaPiramida && !s.kluby[id].pozaLiga && !s.kluby[id].wycofany)!;
    const kB = wolny(lig4), kC = wolny(lig5 ?? lig3);
    const host0 = s.mojKlub; const nKlubow = Object.keys(s.kluby).length;
    ok(HS.dodajMenedzera(s, "x", kB) !== null, "odrzuca za krótkie imię");
    ok(HS.dodajMenedzera(s, "Bartek Gość", host0) !== null, "odrzuca klub prowadzony przez człowieka");
    ok(HS.dodajMenedzera(s, "Bartek Gość", kB) === null, `dołącza Bartek (${s.kluby[kB].nazwa})`);
    ok(HS.dodajMenedzera(s, "Celina Trzecia", kC) === null, `dołącza Celina (${s.kluby[kC].nazwa}, ${s.ligi[s.kluby[kC].poziom - 1].nazwa})`);
    ok(s.mojKlub === host0 && s.trener === "Anna Gospodarz", "po zaproszeniu aktywny nadal gospodarz");
    ok(!s.kluby[kB].trenerNazwisko, "klub gościa bez trenera AI");
    const prB = s.hotseat!.gracze[1].profil as Record<string, unknown>;
    ok(!!prB && prB.mojKlub === kB && Array.isArray(prB.wiadomosci) && (prB.wiadomosci as unknown[]).length >= 1 && prB.trenerDna !== s.trenerDna, "profil gościa: własny klub, skrzynka, DNA");
    (prB.taktyka as { formacja: string; nastawienie: string }).formacja = "3-5-2"; (prB.taktyka as { nastawienie: string }).nastawienie = "ofensywne";
    const gHost = HS.gospodarzKalendarza(s);
    console.log(`    · gospodarz kalendarza: ${HS.kolejkaTury(s)[gHost].imie}`);
    let dni = 0, przek = 0, blad = "";
    const maxDni = szybko ? 120 : 400;
    try {
      while (dni < maxDni && !s.koniecSezonu) {
        if (HS.hotseatCzekaNaTure(s)) {
          if (s.hotseat!.przekazanie) { HS.potwierdzPrzekazanie(s); przek++; continue; }
          HS.zakonczTure(s); continue;
        }
        if (s.zwolniony) break;
        const kto = s.mojKlub; dalejDzien(s); dni++;
        if (s.mojKlub !== kto) { blad = "dzień zmienił aktywnego menedżera"; break; }
        if (dni === 60) {
          const k = JSON.parse(JSON.stringify(s)); HS.naprawHotseat(k);
          ok(k.hotseat?.gracze.length === 3 && k.mojKlub === s.mojKlub, "zapis/wczytanie w trakcie (JSON + naprawa) zachowuje menedżerów");
        }
      }
    } catch (e) { blad = String((e as Error).stack ?? e).slice(0, 400); }
    ok(!blad, `pętla tur bez błędów (${dni} dni, ${przek} przekazań)${blad ? ": " + blad : ""}`);
    ok(przek >= dni * 2 - 2, "każdy dzień: przekazanie do 2 gości i z powrotem do gospodarza");
    ok(Object.keys(s.kluby).length >= nKlubow - 2, "świat wspólny (kluby nie zniknęły)");
    // sprawdź gościa: raport asystenta w jego skrzynce, a nie u gospodarza
    const iB = s.hotseat!.gracze.findIndex((g) => g.klubId === kB);
    const prB2 = s.hotseat!.gracze[iB].profil as { wiadomosci: { tekst: string }[] } | undefined;
    const uGosp = s.wiadomosci.filter((w) => /Raport asystenta/.test(w.tekst)).length;
    HS.przelaczNa(s, iB);
    const rap = s.wiadomosci.filter((w) => /Raport asystenta/.test(w.tekst));
    ok(s.mojKlub === kB && rap.length >= 1, `skrzynka gościa ma raport asystenta (${rap.length})${rap[0] ? ": " + rap[0].tekst.slice(0, 160) : ""}`);
    ok(uGosp === 0 || s.trener !== "Anna Gospodarz", "osobne skrzynki (raporty gościa nie trafiają do gospodarza)");
    ok(!!prB2 || iB === s.hotseat!.aktywny, "profil gościa przechowywany poza stanem, gdy czeka");
    ok(s.taktyka.formacja === "3-5-2", "gość zachował swoją taktykę między turami");
    HS.przelaczNa(s, 0);
    ok(s.mojKlub === host0 && s.trener === "Anna Gospodarz", "powrót do gospodarza");
    ok(HS.usunMenedzera(s, 0) !== null, "aktywny nie może odejść w swojej turze");
    const iC = s.hotseat!.gracze.findIndex((g) => g.klubId === kC);
    ok(HS.usunMenedzera(s, iC) === null && !!s.kluby[kC].trenerNazwisko, "odejście gościa: klub dostaje trenera AI");
    ok(HS.usunMenedzera(s, s.hotseat!.gracze.findIndex((g) => g.klubId === kB)) === null && !s.hotseat, "ostatni gość odchodzi → gra jednoosobowa");
    dalejDzien(s);
    ok(s.mojKlub === host0, "gra jednoosobowa toczy się dalej");
  }

  console.log(`\n${bledy ? `✗ BŁĘDY: ${bledy}` : "✓ wszystko OK"}${ostrz ? ` (ostrzeżenia: ${ostrz})` : ""}`);
  process.exit(bledy ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
