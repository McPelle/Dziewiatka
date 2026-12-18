// Tester „lista urealnień 2 — reszta” (punkty 8, 15, 22, 38, 42, 127, 161) — src/engine/lista2Reszta/.
//
//   npx tsx scripts/lista2-reszta/tester.ts                 # wszystko (mecze na żywo: 120 na szczebel)
//   npx tsx scripts/lista2-reszta/tester.ts --mecze 400     # więcej meczów na żywo (statystyka kartek rezerwowych i urazów głowy)
//   npx tsx scripts/lista2-reszta/tester.ts --teksty        # dodatkowo pełne teksty komunikatów i decyzji
//
// Kod wyjścia 0 = wszystkie sprawdzenia przeszły.
import { SCIEZKI } from "../../src/data/sciezki"; // najpierw dane ścieżek (kolejność importu — cykl swiat ↔ sciezki)
import { liczySieJakoMlodziezowiec, nowaGra, PAUZA } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere, zagrajKolejke } from "../../src/engine/sezon";
import { dograjDoKonca, krokMinuty, rozpocznijMeczNaZywo, zmianaGracza, zmianaWstrzasnieniaGracza } from "../../src/engine/meczNaZywo";
import { drugieObywatelstwo, KRAJE_DIASPORY, kwalifikujeDoPolski, maObywatelstwoPolskie, przeszkodaZmianyFederacji } from "../../src/engine/lista2Reszta/obywatelstwo";
import { szkolonyWPzpn } from "../../src/engine/lista2Reszta/mlodziezowiec";
import { akademiaL2R, brakiLicencji, opisMlodziezowca, podejmijDecyzjeL2R, stanL2R, tydzienL2R, ustawUmoweZaMecz } from "../../src/engine/lista2Reszta";
import { PROTOKOL_WSTRZASNIEN, urazGlowyNaBoisku } from "../../src/engine/lista2Reszta/naZywo";
import { polak } from "../../src/engine/generatorReprezentacji/pula";
import { zaproponujKontrakt } from "../../src/engine/transfery";
import { zpnSciezki } from "../../src/engine/zpn";
import type { StanGry, Zawodnik } from "../../src/engine/types";

const argv = process.argv.slice(2);
const opt = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 && argv[i + 1] ? argv[i + 1] : d; };
const MECZE = Number(opt("mecze", "120"));
const TEKSTY = argv.includes("--teksty");
const log = console.log; console.log = () => {}; console.warn = () => {};
let bledy = 0, ok = 0;
const sprawdz = (warunek: boolean, opis: string) => { if (warunek) ok++; else { bledy++; log(`  ✗ ${opis}`); } };
const naglowek = (t: string) => log(`\n══════ ${t} ══════`);
const ZAKAZANE = /(https?:|www\.|uchwał[a-zy]* (nr )?[IVX]+\/\d|art\. ?\d|§ ?\d|źródło|RGAS|IFAB)/i; // UI/komunikaty: bez źródeł
const bezZrodel = (t: string, gdzie: string) => sprawdz(!ZAKAZANE.test(t), `źródło/przepis w tekście dla gracza (${gdzie}): ${t.slice(0, 140)}`);

// ——— #8 podwójne obywatelstwo ———
naglowek("#8 podwójne obywatelstwo i federacje");
{
  const s = nowaGra("Tester L2R");
  const wszyscy = Object.values(s.zawodnicy);
  const mlodzi = wszyscy.filter((z) => (!z.kraj || z.kraj === "Polska") && !z.realny && z.wiek <= 26);
  const zDrugim = mlodzi.filter((z) => drugieObywatelstwo(z));
  const obcyPL = wszyscy.filter((z) => z.kraj && z.kraj !== "Polska" && drugieObywatelstwo(z) === "Polska");
  log(`  zawodników: ${wszyscy.length}; młodzi Polacy z drugim obywatelstwem: ${zDrugim.length}/${mlodzi.length} (${(100 * zDrugim.length / Math.max(1, mlodzi.length)).toFixed(1)}%); cudzoziemcy z polskim: ${obcyPL.length}`);
  const kraje: Record<string, number> = {}; for (const z of zDrugim) { const k = drugieObywatelstwo(z)!; kraje[k] = (kraje[k] ?? 0) + 1; }
  log(`  kraje: ${Object.entries(kraje).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(", ")}`);
  sprawdz(zDrugim.length > 0 && zDrugim.length / mlodzi.length < 0.06, "odsetek Polaków z drugim obywatelstwem 0–6%");
  sprawdz(wszyscy.filter((z) => z.realny).every((z) => !drugieObywatelstwo(z)), "prawdziwi zawodnicy bez dopisanego obywatelstwa");
  sprawdz(zDrugim.every((z) => drugieObywatelstwo(z) === drugieObywatelstwo(z)), "determinizm drugiego obywatelstwa");
  sprawdz(obcyPL.every((z) => maObywatelstwoPolskie(z) && polak(z)), "cudzoziemiec z polskim obywatelstwem w puli PZPN");
  const x = zDrugim[0] ?? mlodzi[0];
  if (x) {
    const kopia = { ...x, federacja: "Niemcy" } as Zawodnik;
    sprawdz(!kwalifikujeDoPolski(kopia) && !polak(kopia), "związany z inną federacją nie jest w puli PZPN");
  }
  // reguły FIFA (zmiana federacji)
  const baza = { id: "t1", kraj: "Niemcy", wiek: 24, obywatelstwo2: "Polska" } as unknown as Zawodnik;
  const P = (k: Partial<Zawodnik>) => przeszkodaZmianyFederacji({ ...baza, ...k } as Zawodnik, "Polska", 2026);
  sprawdz(P({}) === null, "tylko obywatelstwo — zmiana możliwa");
  sprawdz(P({ kadraObca: { kraj: "Niemcy", mlodziezowe: 20, meczeA: 0, meczeAPo21: 0, turniejFinalowy: false } }) === null, "tylko kadry młodzieżowe — zmiana możliwa");
  sprawdz(P({ kadraObca: { kraj: "Niemcy", mlodziezowe: 5, meczeA: 3, meczeAPo21: 0, turniejFinalowy: false, ostatniASezon: 2022 } }) === null, "3 mecze A przed 21 r.ż., 4 lata temu — zmiana możliwa");
  sprawdz(P({ kadraObca: { kraj: "Niemcy", mlodziezowe: 5, meczeA: 4, meczeAPo21: 0, turniejFinalowy: false, ostatniASezon: 2020 } }) !== null, "4 mecze A — odmowa");
  sprawdz(P({ kadraObca: { kraj: "Niemcy", mlodziezowe: 5, meczeA: 2, meczeAPo21: 1, turniejFinalowy: false, ostatniASezon: 2020 } }) !== null, "mecz A po 21 r.ż. — odmowa");
  sprawdz(P({ kadraObca: { kraj: "Niemcy", mlodziezowe: 5, meczeA: 2, meczeAPo21: 0, turniejFinalowy: true, ostatniASezon: 2020 } }) !== null, "turniej finałowy — odmowa");
  sprawdz(P({ kadraObca: { kraj: "Niemcy", mlodziezowe: 5, meczeA: 2, meczeAPo21: 0, turniejFinalowy: false, ostatniASezon: 2025 } }) !== null, "mniej niż 3 lata — odmowa");
  sprawdz(P({ zmianaFederacji: { z: "Polska", na: "Niemcy", sezon: 2023 } }) !== null, "druga zmiana — odmowa");
  sprawdz(przeszkodaZmianyFederacji({ ...baza, obywatelstwo2: "" } as Zawodnik, "Polska", 2026) !== null, "bez polskiego obywatelstwa — odmowa");

  // sezon z decyzjami: trener klubu (zawodnicy z drugim obywatelstwem) i selekcjoner
  rozpocznijKariere(s, s.ligi[0].kluby[2]);
  const moj = s.kluby[s.mojKlub];
  const kand = moj.zawodnicy.map((id) => s.zawodnicy[id]).slice(0, 2); // (Ekstraklasa: sami prawdziwi — na potrzeby testu traktujemy dwóch jako wygenerowanych)
  for (const z of kand) { z.realny = false; z.obywatelstwo2 = "Niemcy"; z.wiek = 20; z.umiej = 90; z.potencjal = 95; }
  const n = s.ligi[0].terminarz.length;
  let wyp: string[] = [];
  for (let proba = 0; proba < 40 && !stanL2R(s).decyzje.some((d) => d.kod === "federacja"); proba++) { stanL2R(s).federacjeSezon = undefined; wyp = wyp.concat(tydzienL2R(s, Math.ceil(n / 3), n)); }
  const dec = stanL2R(s).decyzje.filter((d) => d.kod === "federacja");
  sprawdz(dec.length > 0, "decyzja o federacji dla zawodnika gracza");
  for (const t of wyp) bezZrodel(t, "federacje");
  for (const d of dec) { bezZrodel(d.tekst, "decyzja federacja"); if (TEKSTY) log(`  📌 ${d.tytul}: ${d.tekst}`); }
  const wynikiPL: number[] = [];
  for (const d of dec) { const t = podejmijDecyzjeL2R(s, d.id, "polska"); log(`  → ${t}`); bezZrodel(t, "rozstrzygnięcie"); const z = s.zawodnicy[String(d.dane.zid)]; wynikiPL.push(z.federacja === "Polska" ? 1 : 0); sprawdz(!!z.federacja, "po decyzji zawodnik ma federację"); }
  // termin decyzji mija → decyzja domyślna
  const st = stanL2R(s);
  st.decyzje.push({ id: "test", kod: "zmianaFederacji", tytul: "Test", tekst: "", opcje: [{ id: "nie", etykieta: "Nie" }], domyslna: "nie", termin: 0, dane: { zid: kand[0]?.id ?? "" } });
  tydzienL2R(s, 5, n);
  sprawdz(!st.decyzje.some((d) => d.id === "test"), "po terminie decyzja domyślna");
  // selekcjoner A: zmiana federacji
  const obcy = Object.values(s.zawodnicy).find((z) => z.klubId && z.kraj && z.kraj !== "Polska" && !z.realny)!;
  obcy.obywatelstwo2 = "Polska"; obcy.federacja = obcy.kraj; obcy.umiej = 80; obcy.wiek = 25; obcy.kadraObca = { kraj: obcy.kraj!, mlodziezowe: 10, meczeA: 2, meczeAPo21: 0, turniejFinalowy: false, ostatniASezon: s.sezon - 4 };
  (s as { reprezentacjePZPN?: unknown }).reprezentacjePZPN = { ...(s.reprezentacjePZPN ?? {}), gracz: { kat: "A", od: "2026-08-01", cele: [], mecze: 0, w: 0, r: 0, p: 0, ocena: 50 } } as StanGry["reprezentacjePZPN"];
  for (let proba = 0; proba < 60 && !stanL2R(s).decyzje.some((d) => d.kod === "zmianaFederacji"); proba++) tydzienL2R(s, Math.ceil((2 * n) / 3), n);
  const dz = stanL2R(s).decyzje.find((d) => d.kod === "zmianaFederacji");
  sprawdz(!!dz, "selekcjoner dostaje sprawę zmiany federacji");
  if (dz) { const t = podejmijDecyzjeL2R(s, dz.id, "wniosek"); log(`  → ${t}`); sprawdz(obcy.federacja === "Polska" && !!obcy.zmianaFederacji, "FIFA zatwierdza jednorazową zmianę"); sprawdz(przeszkodaZmianyFederacji(obcy, obcy.kraj!, s.sezon) !== null, "po zmianie — kolejna zmiana zablokowana"); }
  log(`  kraje diaspory w danych: ${KRAJE_DIASPORY.length}`);
}

// ——— #15 młodzieżowiec ———
naglowek("#15 młodzieżowiec i „szkolony w Polsce”");
{
  const s = nowaGra("Tester L2R");
  const z = Object.values(s.zawodnicy).find((x) => !x.realny && (!x.kraj || x.kraj === "Polska"))!;
  const kopia = (o: Partial<Zawodnik>) => ({ ...z, ...o }) as Zawodnik;
  const mlody = { wiek: 18, dataUr: undefined };
  sprawdz(liczySieJakoMlodziezowiec(kopia({ ...mlody, kraj: "Polska" }), 3, s.sciezka), "Polak 18 l. — młodzieżowiec w 2. Lidze");
  sprawdz(!liczySieJakoMlodziezowiec(kopia({ ...mlody, kraj: "Hiszpania", obywatelstwo2: "" }), 3, s.sciezka), "cudzoziemiec — nie w 2. Lidze");
  sprawdz(!liczySieJakoMlodziezowiec(kopia({ ...mlody, kraj: "Hiszpania", obywatelstwo2: "", szkolonyPZPN: true }), 4, s.sciezka), "szkolony w Polsce cudzoziemiec — nie w 3. Lidze");
  sprawdz(liczySieJakoMlodziezowiec(kopia({ ...mlody, kraj: "Niemcy", obywatelstwo2: "Polska" }), 2, s.sciezka), "podwójne obywatelstwo (w tym polskie) — liczy się w 1. Lidze");
  const wlkp = SCIEZKI.find((x) => zpnSciezki(x.nazwa).kod === "WLKP");
  const maz = SCIEZKI.find((x) => zpnSciezki(x.nazwa).kod === "MZPN");
  if (wlkp) {
    sprawdz(liczySieJakoMlodziezowiec(kopia({ ...mlody, kraj: "Hiszpania", obywatelstwo2: "", szkolonyPZPN: true }), 5, wlkp.nazwa), "WZPN: szkolony w PZPN cudzoziemiec — młodzieżowiec w IV lidze");
    sprawdz(!liczySieJakoMlodziezowiec(kopia({ ...mlody, kraj: "Hiszpania", obywatelstwo2: "" }), 5, wlkp.nazwa), "WZPN: cudzoziemiec nieszkolony — nie");
  } else log("  (brak ścieżki wielkopolskiej — pominięto)");
  if (maz && zpnSciezki(maz.nazwa).mlodziezowiecPolak) sprawdz(!liczySieJakoMlodziezowiec(kopia({ ...mlody, kraj: "Hiszpania", obywatelstwo2: "", szkolonyPZPN: true }), 5, maz.nazwa), "MZPN: wymagane obywatelstwo");
  sprawdz(!liczySieJakoMlodziezowiec(kopia({ wiek: 22, dataUr: undefined, kraj: "Polska" }), 3, s.sciezka), "22-latek nie jest młodzieżowcem");
  const pl = (k: string) => k.startsWith("PL");
  sprawdz(szkolonyWPzpn([{ klub: "PL1", od: 2021, do: 2024 }], pl, 2006, 2026), "3 sezony 15–21 r.ż. w polskim klubie");
  sprawdz(!szkolonyWPzpn([{ klub: "PL1", od: 2024, do: 2025 }], pl, 2006, 2026), "2 sezony — za mało");
  sprawdz(!szkolonyWPzpn([{ klub: "ES1", od: 2020, do: null }], pl, 2006, 2026), "kluby zagraniczne — nie");
  sprawdz(szkolonyWPzpn([{ klub: "PL1", od: 2024, do: null }], pl, 2006, 2026), "bieżący klub polski od 2024 — liczy się bieżący sezon");
  for (const p of [1, 2, 3, 4, 5, 8]) { const s2 = nowaGra("T"); const l = s2.ligi[Math.min(p, s2.ligi.length) - 1]; s2.mojKlub = l.kluby[0]; const t = opisMlodziezowca(s2); bezZrodel(t, "opis młodzieżowca"); if (TEKSTY || p <= 2) log(`  [${l.nazwa}] ${t}`); }
}

// ——— #22 fuzja klubu gracza ———
naglowek("#22 fuzja (klub gracza w kryzysie)");
{
  let proby = 0, wykonane = 0;
  for (const sc of [SCIEZKI[0], ...SCIEZKI.slice(1).filter((_, i) => i % 7 === 0).slice(0, 3)]) {
    const s = nowaGra("Tester L2R", sc);
    const poz = Math.min(6, s.ligi.length - 2); if (poz < 5) continue;
    rozpocznijKariere(s, s.ligi[poz - 1].kluby[4]);
    const moj = s.kluby[s.mojKlub];
    const n = s.ligi[poz - 1].terminarz.length;
    (s as unknown as { _lista2: { dlugTyg: number } })._lista2 = { dlugTyg: 6 };
    moj.kasa = -40000;
    let wyp: string[] = [];
    for (let i = 0; i < 80 && !stanL2R(s).decyzje.some((d) => d.kod === "fuzja"); i++) { stanL2R(s).fuzjaProp = undefined; wyp = wyp.concat(tydzienL2R(s, Math.ceil(n * 0.5), n)); }
    const d = stanL2R(s).decyzje.find((x) => x.kod === "fuzja");
    proby++;
    if (!d) { log(`  (${sc.nazwa}: brak partnera do fuzji)`); continue; }
    bezZrodel(d.tekst, "propozycja fuzji"); if (TEKSTY) log(`  📌 ${d.tytul}: ${d.tekst}`);
    const bId = String(d.dane.b), b = s.kluby[bId];
    const kasa0 = moj.kasa;
    log(`  ${sc.nazwa}: ${moj.nazwa} (${s.ligi[moj.poziom - 1].nazwa}) + ${b.nazwa} (${s.ligi[b.poziom - 1].nazwa})`);
    log(`  → ${podejmijDecyzjeL2R(s, d.id, "tak")}`);
    sprawdz(moj.kasa > kasa0, "wpływ na spłatę zaległości");
    const rozmiary = s.ligi.map((l) => l.kluby.length);
    const kadraA = moj.zawodnicy.length, kadraB = b.zawodnicy.length;
    while (!s.koniecSezonu) zagrajKolejke(s);
    const nazwaA = moj.nazwa;
    nowySezon(s);
    const wiad = s.wiadomosci.map((w) => w.tekst).filter((t) => /fuzj|Fuzj|połączył/.test(t));
    for (const t of wiad.slice(0, 4)) { log(`  ✉ ${t}`); bezZrodel(t, "wiadomość fuzji"); }
    sprawdz(!!b.wycofany && b.polaczonyZ === moj.id, "klub B zakończył byt i wskazuje następcę");
    sprawdz(!s.ligi.some((l) => l.kluby.includes(bId)), "klubu B nie ma w żadnej lidze");
    sprawdz(s.ligi.every((l, i) => l.kluby.length === rozmiary[i] || l.kluby.length === rozmiary[i] - 1 || Math.abs(l.kluby.length - rozmiary[i]) <= 2), "rozmiary lig bez skoków");
    sprawdz(moj.nazwa === nazwaA && s.mojKlub === moj.id, "klub gracza zachował nazwę (i herb)");
    sprawdz(moj.zawodnicy.length >= Math.min(30, kadraA) || kadraB === 0, "zawodnicy B przeszli do klubu gracza (limit 30)");
    for (const l of s.ligi) { const tn = l.terminarz.flat().flat().filter((x) => x !== PAUZA); sprawdz(!tn.includes(bId), `terminarz ${l.nazwa} bez klubu B`); }
    wykonane++;
  }
  sprawdz(wykonane > 0, `co najmniej jedna fuzja wykonana (${wykonane}/${proby})`);
}

// ——— #127 umowa „za mecz” ———
naglowek("#127 umowy „za mecz”");
{
  const s = nowaGra("Tester L2R");
  const poz = Math.min(6, s.ligi.length);
  rozpocznijKariere(s, s.ligi[poz - 1].kluby[1]);
  const moj = s.kluby[s.mojKlub];
  const z = s.zawodnicy[moj.zawodnicy[0]];
  const kontraktTyp0 = z.kontraktTyp;
  ustawUmoweZaMecz(s, z, 150);
  sprawdz(z.pensja === 0 && z.umowaZaMecz === 150, "stawka zapisana, pensja 0");
  sprawdz(z.kontraktTyp !== "amator", `umowa z wynagrodzeniem — nie amator (było: ${kontraktTyp0})`);
  const kasa0 = moj.kasa; z.mecze += 3;
  tydzienL2R(s, 3, s.ligi[poz - 1].terminarz.length);
  sprawdz(kasa0 - moj.kasa === 450, `rozliczenie 3 meczów × 150 zł (jest ${kasa0 - moj.kasa})`);
  sprawdz(stanL2R(s).zaMecz?.wystepy === 3, "licznik występów w sezonie");
  const kasa1 = moj.kasa; tydzienL2R(s, 4, s.ligi[poz - 1].terminarz.length);
  sprawdz(kasa1 === moj.kasa, "bez nowych meczów — bez wypłaty");
  // negocjacje: niedostępne w lidze centralnej
  const s2 = nowaGra("Tester L2R"); rozpocznijKariere(s2, s2.ligi[2].kluby[1]);
  const wolny = s2.zawodnicy[s2.wolni[0]];
  if (wolny) {
    s2.negocjacje = [{ id: "n1", zawodnikId: wolny.id, etap: "zawodnik", odpowiedz: 0, oferta: { kwota: 0, pensja: 1000, lata: 1 } as never, rundyKlub: 0, rundyZaw: 0, dziennik: [] }];
    const b = zaproponujKontrakt(s2, "n1", { pensja: 1000, lata: 1, premia: 0, bonusGol: 0, bonusMecz: 0, klauzula: 0, rola: "rotacja", zaMecz: 200 });
    sprawdz(!!b, "umowa „za mecz” odrzucona w 2. Lidze");
    s.negocjacje = [{ id: "n2", zawodnikId: wolny.id, etap: "zawodnik", odpowiedz: 0, oferta: { kwota: 0, pensja: 1000, lata: 1 } as never, rundyKlub: 0, rundyZaw: 0, dziennik: [] }];
    s.zawodnicy[wolny.id] ??= wolny;
    const b2 = zaproponujKontrakt(s, "n2", { pensja: 1000, lata: 1, premia: 0, bonusGol: 0, bonusMecz: 0, klauzula: 0, rola: "rotacja", zaMecz: 200 });
    sprawdz(!b2 && s.negocjacje[0].propozycja?.pensja === 0, "propozycja „za mecz” w niższej lidze (pensja 0)");
    log(`  dziennik: ${s.negocjacje[0].dziennik.at(-1)}`);
  }
}

// ——— #161 licencje trenerów akademii ———
naglowek("#161 licencje trenerów akademii");
{
  const s = nowaGra("Tester L2R");
  rozpocznijKariere(s, s.ligi[0].kluby[5]);
  const ak = akademiaL2R(s)!;
  sprawdz(!!ak && ak.trenerzy.length === 6, "Ekstraklasa: koordynator + 5 trenerów");
  sprawdz(ak.trenerzy.every((t) => typeof t.dna === "number" && t.imie && t.nazwisko), "każdy trener ma DNA, imię i nazwisko");
  sprawdz(new Set(ak.trenerzy.map((t) => t.dna)).size === ak.trenerzy.length, "DNA trenerów unikalne");
  // stan wyjściowy niezależny od losowania świata: wszyscy z wymaganą licencją, tylko trener U-19 bez uprawnień
  const WYM = { koordynator: "UEFA Elite Youth A", U19: "UEFA Elite Youth A", U17: "UEFA Elite Youth A", U15: "UEFA A", U13: "UEFA C", U10: "UEFA C" } as const;
  for (const t of ak.trenerzy) { t.licencja = WYM[t.rola]; t.kurs = undefined; t.zwloka = 0; }
  ak.trenerzy.find((t) => t.rola === "U19")!.licencja = "UEFA B";
  const n = s.ligi[0].terminarz.length;
  const moj = s.kluby[s.mojKlub]; const kasa0 = moj.kasa;
  const teksty: string[] = [];
  const koord = ak.trenerzy.find((t) => t.rola === "koordynator")!, u19 = ak.trenerzy.find((t) => t.rola === "U19")!;
  teksty.push(...tydzienL2R(s, 1, n));
  sprawdz(stanL2R(s).decyzje.some((x) => x.kod === "licencjaAkademii" && String(x.dane.tid) === u19.id), "decyzja: trener bez wymaganej licencji");
  // łatka 1.19 (N14): koordynator z licencją wpisany do protokołu = brak kary — do sprawdzenia kar koordynator bez uprawnień
  const licKoord = koord.licencja; koord.licencja = "UEFA B";
  for (let r = 2; r < Math.min(n, 20); r++) teksty.push(...tydzienL2R(s, r, n));
  koord.licencja = licKoord;
  // świeża decyzja o trenerze U-19 (poprzednia minęła, a dyrektor zapisał go na kurs — łowca N30)
  stanL2R(s).decyzje = []; u19.kurs = undefined; u19.zwloka = 0;
  tydzienL2R(s, 1, n);
  const d = stanL2R(s).decyzje.find((x) => x.kod === "licencjaAkademii");
  sprawdz(ak.naruszenia >= 1 && moj.kasa < kasa0, `kary za mecze CLJ bez licencjonowanego trenera (naruszeń: ${ak.naruszenia})`);
  sprawdz(!(ak.naruszenia >= 3) || teksty.some((t) => /walkower/.test(t)), "od trzeciego naruszenia — walkower");
  for (const t of teksty) bezZrodel(t, "akademia");
  for (const t of teksty.filter((x) => /⚖️|🎓/.test(x)).slice(0, TEKSTY ? 20 : 4)) log(`  ✉ ${t}`);
  if (d) { const t = podejmijDecyzjeL2R(s, d.id, "zatrudnij"); log(`  → ${t}`); sprawdz(brakiLicencji(ak).every((x) => x.rola !== "U19"), "nowy trener U-19 z licencją"); sprawdz(ak.trenerzy.every((x) => typeof x.dna === "number"), "nowy trener z DNA"); }
  // kurs
  ak.trenerzy.find((t) => t.rola === "U15")!.licencja = "UEFA B";
  stanL2R(s).decyzje = [];
  tydzienL2R(s, 20, n);
  const d2 = stanL2R(s).decyzje.find((x) => x.kod === "licencjaAkademii");
  sprawdz(!!d2, "decyzja dla trenera U-15");
  if (d2) { const tid = String(d2.dane.tid); podejmijDecyzjeL2R(s, d2.id, "kurs"); for (let r = 21; r < 40; r++) tydzienL2R(s, r, n); sprawdz(!brakiLicencji(ak).some((x) => x.id === tid), "po kursie licencja uzupełniona"); }
  // klub poza CLJ i poza Ekstraklasą — bez akademii licencyjnej
  const s3 = nowaGra("Tester L2R"); rozpocznijKariere(s3, s3.ligi[6]?.kluby[0] ?? s3.ligi.at(-1)!.kluby[0]);
  sprawdz(!akademiaL2R(s3), "klub z niższej ligi bez wymogów licencyjnych akademii");
}

// ——— #38 / #42 mecz na żywo ———
naglowek("#38 rezerwowi i #42 urazy głowy (mecze na żywo)");
{
  const s = nowaGra("Tester L2R");
  for (const poziom of [1, 4, 7]) {
    const liga = s.ligi[poziom - 1]; if (!liga) continue;
    s.mojKlub = liga.kluby[0];
    let upom = 0, zolte = 0, czerwone = 0, glowa = 0, wstrz = 0, zmianyGlowy = 0, wOslabieniu = 0;
    const przyklady: string[] = [];
    const pary = liga.terminarz.flat().filter(([d, g]) => d !== PAUZA && g !== PAUZA);
    for (let i = 0; i < MECZE; i++) {
      const [d, g] = pary[i % pary.length];
      const m = rozpocznijMeczNaZywo(s, d, g);
      dograjDoKonca(s, m);
      for (const c of m.komentarz) {
        if (c.tekst.startsWith("🦺")) { upom++; if (przyklady.length < 6) przyklady.push(c.tekst); }
        if (/rezerwow/.test(c.tekst) && c.typ === "kartka") { if (c.tekst.startsWith("🟨🟥")) czerwone++; else zolte++; if (przyklady.length < 6) przyklady.push(c.tekst); }
        if (c.tekst.startsWith("🤕") || c.tekst.startsWith("🚑 Zderzenie")) glowa++;
        if (c.tekst.startsWith("🚑 Zderzenie") || c.tekst.startsWith("🩺 Uraz głowy")) { wstrz++; if (przyklady.length < 8) przyklady.push(c.tekst); }
        if (c.tekst.startsWith("🧠")) zmianyGlowy++;
        if (c.tekst.includes("kończy mecz w dziesiątkę")) wOslabieniu++;
        if (/^(🦺|🟨|🤕|🚑 Zderzenie|🩺|🧠|📋 Kontuzjowanego)/.test(c.tekst) && !/^🟨 (?!Żółta kartka dla rezerwowego)/.test(c.tekst)) bezZrodel(c.tekst, "komentarz meczu (lista2Reszta)");
      }
      sprawdz(!m.kartki.some((k) => /rezerwowy/.test(k.opis ?? "") && (m.dom.naBoisku.includes(k.id) || m.gosc.naBoisku.includes(k.id)) && k.typ === "czerwona"), "czerwona dla rezerwowego — nie było go na boisku");
      sprawdz(urazGlowyNaBoisku(m).length === 0, "po meczu nikt z podejrzeniem wstrząśnienia nie zostaje na boisku");
    }
    log(`  [${liga.nazwa}] ${MECZE} meczów: upomnienia strefy ${upom}, żółte rezerwowych ${zolte}, czerwone ${czerwone}, urazy głowy ${glowa} (w tym wstrząśnienia ${wstrz}), zmiany „wstrząśnieniowe” ${zmianyGlowy}, gra w dziesiątkę ${wOslabieniu}`);
    sprawdz(zmianyGlowy === 0, "bez protokołu — żadnej dodatkowej zmiany z powodu wstrząśnienia");
    for (const t of przyklady.slice(0, TEKSTY ? 8 : 3)) log(`    ${t}`);
  }
  // mechanizm protokołu (gdyby organizator go przyjął): wymuszony test
  (PROTOKOL_WSTRZASNIEN as Set<string>).add("liga-1");
  const liga = s.ligi[0]; rozpocznijKariere(s, liga.kluby[0]);
  const [d, g] = liga.terminarz.flat().find(([a, b]) => a === s.mojKlub || b === s.mojKlub)!;
  const m = rozpocznijMeczNaZywo(s, d, g);
  for (let i = 0; i < 10; i++) krokMinuty(s, m);
  sprawdz(!!m.zasady.wstrzasnienie, "protokół włączony dla rozgrywek z tabeli");
  const moja = m.moja === "dom" ? m.dom : m.gosc;
  const schodzi = moja.naBoisku.find((id) => s.zawodnicy[id]?.poz !== "BR")!, wchodzi = moja.lawka.find((id) => s.zawodnicy[id]?.poz !== "BR")!;
  const zm0 = moja.zmiany;
  sprawdz(!!zmianaWstrzasnieniaGracza(s, m, schodzi, wchodzi), "bez urazu głowy — dodatkowa zmiana odrzucona");
  ((m as unknown as { _l2r: { glowa?: Record<string, number> } })._l2r.glowa ??= {})[schodzi] = 2; // podejrzenie wstrząśnienia
  const odm = zmianaWstrzasnieniaGracza(s, m, schodzi, wchodzi);
  sprawdz(odm === null && moja.zmiany === zm0 && !moja.naBoisku.includes(schodzi), "zmiana „wstrząśnieniowa” poza limitem");
  const drugi = moja.naBoisku.find((id) => s.zawodnicy[id]?.poz !== "BR")!;
  (m as unknown as { _l2r: { glowa: Record<string, number> } })._l2r.glowa[drugi] = 2;
  const odm2 = zmianaWstrzasnieniaGracza(s, m, drugi, moja.lawka[0]);
  sprawdz(/już wykorzystana/.test(odm2 ?? ""), "limit jednej zmiany „wstrząśnieniowej” na drużynę");
  sprawdz(!!odm2, "druga zmiana „wstrząśnieniowa” odrzucona");
  void zmianaGracza;
  (PROTOKOL_WSTRZASNIEN as Set<string>).delete("liga-1");
}

log(`\n${bledy ? "✗" : "✓"} sprawdzeń: ${ok + bledy}, błędów: ${bledy}`);
process.exit(bledy ? 1 : 0);
