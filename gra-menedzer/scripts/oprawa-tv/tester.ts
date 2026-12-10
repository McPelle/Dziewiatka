// Tester oprawy TV meczu (engine/realizmMeczu/oprawaTV): każde rozgrywki dostają KOMPLET grafik zgodny z profilem realizacji,
// bez pustych pól i z poprawnymi oznaczeniami. Na prawdziwych meczach (scenariusze.ts, mecz z silnika do końca):
//  • plansza składu: 11 w XI, numery unikalne, imię i nazwisko, dokładnie jeden bramkarz (BR) i jeden kapitan (K / „C”),
//    (M) tylko tam, gdzie regulamin wymaga młodzieżowca, i tylko przy zawodnikach, którzy nim są; trener/selekcjoner, formacja,
//    pozycje na boisku w polu 0–100, bez nakładania się koszulek;
//  • sędziowie: komplet ról, bez powtórzeń nazwisk; statystyki: wiersze z wartościami; zdarzenia: nazwiska, minuty, wynik;
//  • profil: TV → plansza na pół / pełny ekran, stream → lista, telefon → brak; jubileusz tylko Ekstraklasa 2026;
//  • żadnych prawdziwych nadawców, „undefined”, „NaN”, „?” w tekstach.
// Kilka sezonów (Ekstraklasa, III liga, klasa B): powtórzenia na nowych grach z sezonem 2026/2027/2028.
//   npx tsx scripts/oprawa-tv/tester.ts [--szybko]
import { SCENARIUSZE, dograj, przygotujScen, type Scen } from "./scenariusze";
import { zestawGrafikTV, type ZestawGrafikTV } from "../../src/engine/realizmMeczu/oprawaTV";
import { mlodziezowiecWSkladzie } from "../../src/engine/realizmMeczu/oprawaRozgrywek";
import { wczytajPrzynaleznosc } from "../../src/data/przynaleznosc";
import { wczytajSedziowUefa } from "../../src/engine/generatorSedziow/uefa";

let bledy = 0, ok = 0;
const spr = (w: boolean, t: string) => { if (w) ok++; else { bledy++; console.log(`✘ ${t}`); } };
const NADAWCY = /(canal\s*\+|polsat|\btvp\b|eleven|viaplay|\btvn\b|dazn|\bsky\b|\bbbc\b|\bespn\b|\bitv\b|\bzdf\b|\bard\b|rai sport|bein|youtube|facebook|https?:|www\.)/i;
const PUSTE = /\bundefined\b|\bNaN\b|\bnull\b|^\s*\?\s*$|^\s*$/;

function teksty(z: ZestawGrafikTV): string[] {
  const t: string[] = [];
  for (const pl of z.sklady ?? []) { t.push(pl.nazwa, pl.trener, pl.formacja); for (const x of [...pl.xi, ...pl.rezerwowi]) t.push(x.imie + " " + x.nazwisko, x.pelne); }
  for (const o of z.sedziowie?.osoby ?? []) t.push(o.rola, `${o.imie} ${o.nazwisko}`);
  for (const w of z.statystyki?.wiersze ?? []) t.push(w.etykieta, w.dom, w.gosc);
  for (const g of z.zdarzenia) if (g.typ === "gol" || g.typ === "kartka") t.push(`${g.imie} ${g.nazwisko}`, g.min); else if (g.typ === "zmiana") t.push(`${g.wchodzi.imie} ${g.wchodzi.nazwisko}`, `${g.schodzi.imie} ${g.schodzi.nazwisko}`); else if (g.typ === "var") t.push(g.incydent, g.decyzja ?? "");
  return t;
}

async function sprawdz(sc: Scen, sezon?: number) {
  const d = await przygotujScen(sc); if (sezon) d.s.sezon = sezon;
  const gdzie = `${sc.id}${sezon ? `@${sezon}` : ""}`;
  dograj(d, "koniec");
  const z = zestawGrafikTV(d.s, d.m, d.o, "koniec"); const p = z.profil;
  const tel = d.o.realizacja === "telefon";
  // profil wg realizacji (spec. 2)
  if (tel) spr(p.planszaSkladu === "brak" && p.gol === "brak" && p.otwarcie === "brak", `${gdzie}: telefon bez grafik TV`);
  else if (d.o.realizacja === "tv" || d.o.realizacja === "tv_lekka") spr(p.planszaSkladu === "polEkranu" || p.planszaSkladu === "pelnyEkran", `${gdzie}: TV → plansza składu (${p.planszaSkladu})`);
  else if (d.o.realizacja === "stream_zpn") spr(p.planszaSkladu === "lista", `${gdzie}: stream ZPN → lista składów`);
  spr(!!p.jubileusz === (sc.id === "ekstraklasa" && d.s.sezon === 2026), `${gdzie}: jubileusz 100. sezonu tylko w Ekstraklasie 2026/27 (${p.jubileusz ?? "brak"})`);
  spr(!NADAWCY.test(`${d.o.realizator} ${d.o.znak ?? ""}`), `${gdzie}: prawdziwy nadawca w „${d.o.realizator}”`);
  if (p.planszaSkladu !== "brak") {
    spr(!!z.sklady, `${gdzie}: brak planszy składów`);
    const wymog = d.o.zasady.mlodziezowcy > 0 && !!p.oznaczenia.m;
    for (const pl of z.sklady ?? []) {
      const g = `${gdzie}/${pl.strona}`;
      spr(pl.xi.length === 11, `${g}: XI ma ${pl.xi.length}`);
      spr(new Set(pl.xi.map((x) => x.nr)).size === pl.xi.length && pl.xi.every((x) => x.nr > 0 && x.nr < 100), `${g}: numery XI nieunikalne lub spoza 1–99`);
      // imię może być puste (zawodnicy znani z jednego imienia, np. Brazylijczycy) — wtedy plansza pokazuje samo nazwisko
      const zle = pl.xi.filter((x) => !x.nazwisko || x.nazwisko === "?" || !x.pelne || !x.slot);
      spr(zle.length === 0, `${g}: puste nazwisko/slot: ${zle.map((x) => `${x.nr}:${x.imie}|${x.nazwisko}|${x.slot}`).join(", ")}`);
      const bezImienia = pl.xi.filter((x) => !x.imie); if (bezImienia.length) console.log(`  · ${g}: bez imienia (jedno imię): ${bezImienia.map((x) => x.nazwisko).join(", ")}`);
      spr(pl.xi.filter((x) => x.br).length === 1, `${g}: bramkarzy (BR) ${pl.xi.filter((x) => x.br).length}`);
      spr(pl.xi.filter((x) => x.k).length === 1, `${g}: kapitanów ${pl.xi.filter((x) => x.k).length}`);
      const m = pl.xi.filter((x) => x.m);
      if (!wymog) spr(m.length === 0, `${g}: (M) bez wymogu młodzieżowca (${m.length})`);
      else spr(m.every((x) => mlodziezowiecWSkladzie(d.s, d.o, x.id)), `${g}: (M) przy zawodniku, który nie jest młodzieżowcem`);
      spr(pl.xi.every((x) => x.x >= 0 && x.x <= 100 && x.y >= 0 && x.y <= 100), `${g}: pozycja poza boiskiem`);
      const kol = pl.xi.some((a, i) => pl.xi.some((b, j) => j > i && Math.hypot(a.x - b.x, a.y - b.y) < 6));
      spr(!kol, `${g}: koszulki na siebie (formacja ${pl.formacja})`);
      spr(!!pl.trener && !/^trener$/i.test(pl.trener), `${g}: trener „${pl.trener}”`);
      spr(!!pl.formacja && !!pl.formacjaKrotka, `${g}: formacja`);
      spr(pl.rezerwowi.every((x) => x.nazwisko && x.nr > 0), `${g}: rezerwowi bez nazwiska/numeru`);
      spr(!!pl.nazwa && pl.nazwa.length >= pl.skrot.length, `${g}: pełna nazwa klubu`);
    }
    if (p.oznaczenia.kolkoKapitana) spr(!p.oznaczenia.br && !p.oznaczenia.m, `${gdzie}: pakiet UEFA/Ekstraklasa — bez (BR)/(M)`);
  }
  if (p.planszaSedziow) {
    const o = z.sedziowie?.osoby ?? [];
    spr(o.length >= 3, `${gdzie}: sędziów ${o.length}`);
    spr(o.every((x) => x.imie && x.nazwisko && x.rola), `${gdzie}: sędzia bez imienia/nazwiska/roli`);
    spr(new Set(o.map((x) => `${x.imie} ${x.nazwisko}`)).size === o.length, `${gdzie}: powtórzone nazwisko w obsadzie`);
    if (p.var) spr(o.some((x) => /^VAR$/i.test(x.rola)), `${gdzie}: VAR w obsadzie przy meczu z VAR`);
  }
  if (p.statystyki !== "brak") {
    spr(!!z.statystyki && z.statystyki.wiersze.length >= 4, `${gdzie}: statystyki (${z.statystyki?.wiersze.length ?? 0} wierszy)`);
    spr((z.statystyki?.wiersze ?? []).every((w) => w.udzial >= 0 && w.udzial <= 1), `${gdzie}: udział paska poza 0–1`);
    if (p.zawodnikMeczu) spr(!!z.statystyki?.zawodnikMeczu?.nazwisko, `${gdzie}: zawodnik meczu`);
  }
  const gole = z.zdarzenia.filter((g) => g.typ === "gol");
  if (p.gol !== "brak") spr(gole.length === d.m.gole.length, `${gdzie}: belek gola ${gole.length} ≠ goli ${d.m.gole.length}`);
  const ost = gole[gole.length - 1]; if (ost && ost.typ === "gol") spr(ost.wynik[0] === d.m.gd && ost.wynik[1] === d.m.gg, `${gdzie}: wynik na ostatniej belce gola`);
  spr(new Set(z.zdarzenia.map((g) => g.klucz)).size === z.zdarzenia.length, `${gdzie}: klucze zdarzeń nieunikalne`);
  const puste = teksty(z).filter((t) => PUSTE.test(t) && t !== "");
  spr(puste.length === 0, `${gdzie}: puste/„undefined” w tekstach: ${puste.slice(0, 3).join(" | ")}`);
  spr(!teksty(z).some((t) => NADAWCY.test(t)), `${gdzie}: nazwa prawdziwego nadawcy w tekstach`);
  console.log(`  ${gdzie.padEnd(22)} ${d.o.realizacja.padEnd(11)} ${p.opis.padEnd(20)} skład:${p.planszaSkladu.padEnd(10)} zdarzeń:${String(z.zdarzenia.length).padStart(3)} sędz:${z.sedziowie?.osoby.length ?? 0} stat:${z.statystyki?.wiersze.length ?? 0}`);
}

(async () => {
  await wczytajPrzynaleznosc().catch(() => undefined); await wczytajSedziowUefa().catch(() => undefined);
  const szybko = process.argv.includes("--szybko");
  for (const sc of SCENARIUSZE) { try { await sprawdz(sc); } catch (e) { spr(false, `${sc.id}: wyjątek ${String((e as Error)?.stack ?? e).slice(0, 300)}`); } }
  if (!szybko) for (const id of ["ekstraklasa", "3liga", "klasaB"]) for (const sezon of [2026, 2027, 2028]) {
    const sc = SCENARIUSZE.find((x) => x.id === id)!; try { await sprawdz(sc, sezon); } catch (e) { spr(false, `${id}@${sezon}: wyjątek ${String(e).slice(0, 200)}`); }
  }
  console.log(`\n${bledy ? "✘" : "✔"} oprawa TV: ${ok} sprawdzeń OK, ${bledy} błędów`);
  process.exit(bledy ? 1 : 0);
})();
