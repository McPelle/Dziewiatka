// Tester łatki 1.11.3 — piłki zimowe 2026/27 i zasada „kiedy gramy piłką zimową”. Bez przeglądarki:
//  1. POKRYCIE: każda rozgrywka klubowa (ligi wszystkich ścieżek, STS PP każda runda, Superpuchar, puchary i superpuchary
//     16 ZPN, okręgi, LM/LE/LK × fazy, sparing) i każdy rodzaj meczu kadr — piłka ma wersję zimową widoczną na śniegu,
//     barwyNaMecz(p, decyzja) daje ją tylko przy decyzji sędziego; determinizm;
//  2. BADANIE: zimowe piłki producentów (LM, LK, LN, MŚ) — barwy z badania; reszta — zimowa wersja gry + luka w README;
//  3. ZASADA: tabela przypadków decyzjaPilkiZimowej (boisko pod śniegiem / śnieg na zielonej płycie / mróz / odwołany /
//     zastępcza sztuczna / bez danych boiska);
//  4. GENERATOR POGODY: zimowe dni w wielu miastach × murawy — decyzja ⇔ płyta pod śniegiem; determinizm;
//  5. SILNIK MECZU (scenariusze z gry): pogodaLive zapisuje decyzję = decyzjaPilkiZimowej(warunki dnia); relacja zgodna;
//     PARYTET: menedżer gospodarza / gościa / kariera zawodnika — ta sama decyzja i piłka;
//  6. bez źródeł/URL i prawdziwych producentów w tekstach dla gracza.
//   npx tsx scripts/latka1113/tester.ts [--szybko]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native)
import fs from "node:fs";
import path from "node:path";
import { SCIEZKI } from "../../src/data/sciezki";
import { ZPN } from "../../src/engine/zpn";
import { PP_ZPN } from "../../src/engine/ppZpn";
import { zpnLigi, tozsamoscLigi, tozsamoscPucharuOkregowego, tozsamoscPucharuPolski, tozsamoscPucharuZpn, tozsamoscSuperpucharu, tozsamoscUefa, tozsamoscSparingu, type TozsamoscRozgrywek } from "../../src/engine/realizmMeczu/oprawaRozgrywek";
import { tozsamoscReprezentacji } from "../../src/engine/realizmMeczu/oprawaRozgrywek/reprezentacje";
import type { RundaPPOprawy } from "../../src/engine/realizmMeczu/oprawaRozgrywek/tozsamosc";
import { PILKI, barwyNaMecz, decyzjaPilkiZimowej, pilkaRozgrywek, type PilkaMeczu, type WarunkiPilkiZimowej } from "../../src/engine/pilkaRozgrywek";
import { lokalizacja, warunkiMeczu, ziarnoPogody } from "../../src/engine/generatorPogody";
import { pogodaWDniuMeczu, zarejestrujGeneratorPogody, type Pogoda } from "../../src/engine/pogoda";
import { pilkaDlaMeczu } from "../../src/engine/pilki";
import { pilkaZimowaMeczu, realizmMinuty } from "../../src/engine/realizmMeczu";
import type { ReprRodzaj } from "../../src/engine/generatorNaszywek/typy";
import { umowyKlubu } from "../../src/engine/generatorReklamStroju/sponsorzyKlubu";
import type { StanGry } from "../../src/engine/types";
import type { MeczLive } from "../../src/engine/meczNaZywo";
import { tozsamoscMeczu } from "../../src/engine/realizmMeczu/oprawaRozgrywek";
// Parytet trybów: piłka gospodarza („gospodarz:<marka>”) bierze markę z umowy producenta strojów gospodarza — dla klubu gracza
// prawdziwa umowa (s.sponsorzy, 1.6.3), dla AI przetarg okresowy (P2, 17.12). Przełączenie s.mojKlub zmienia więc ŹRÓDŁO marki
// (zamierzone); odcisk parytetu liczy piłkę gospodarza zawsze z jednego źródła (umowa jak dla klubu AI w bieżącym sezonie).
const pilkaParytet = (s: StanGry, m: MeczLive): PilkaMeczu => {
  const kd = s.kluby[m.dom.klubId];
  const producent = kd ? umowyKlubu({ mojKlub: "", sezon: s.sezon }, kd).find((x) => x.typ === "producent")?.nazwa : undefined;
  return pilkaRozgrywek(tozsamoscMeczu(s, m), { nazwa: kd?.nazwa, producent });
};


ustawZiarno(1113);
const SZYBKO = process.argv.includes("--szybko");
const GRA = path.resolve(__dirname, "../..");
const log = console.log; const cisza = () => { console.log = () => {}; console.warn = () => {}; }; const glos = () => { console.log = log; };
let bledy = 0, ok = 0;
const spr = (w: boolean, t: string) => { if (w) ok++; else { bledy++; log(`✘ ${t}`); } };
type T = TozsamoscRozgrywek;
const rgb = (c: string) => [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
const odl = (a: string, b: string) => { const x = rgb(a), y = rgb(b); return Math.hypot(x[0] - y[0], x[1] - y[1], x[2] - y[2]); };
const nasycenie = (c: string) => { const [r, g, b] = rgb(c).map((x) => x / 255); const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2; return mx === mn ? 0 : (mx - mn) / (1 - Math.abs(2 * l - 1)); };
const ton = (c: string) => { const [r, g, b] = rgb(c).map((x) => x / 255); const mx = Math.max(r, g, b), d = mx - Math.min(r, g, b); if (!d) return 0; const h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4; return (h * 60 + 360) % 360; };
const SNIEG = "#f2f5fa", TRAWA = "#3f7d3a";
/** Wersja zimowa widoczna na śniegu: wyraźnie inna niż biel śniegu i barwna (nie biała/szara). */
const widocznaNaSniegu = (c: string) => odl(c, SNIEG) > 110 && nasycenie(c) > 0.5;

// ══ 1. POKRYCIE: każda rozgrywka ══
log("══ 1. POKRYCIE: piłka zimowa w każdej rozgrywce ══");
const katalog: T[] = [];
{
  const ligi = new Map<string, number>();
  for (const sc of SCIEZKI) sc.ligi.forEach((l, i) => { if (!ligi.has(l.nazwa)) ligi.set(l.nazwa, i + 1); });
  for (const [n, p] of ligi) for (const t of zpnLigi(n) || p <= 4 ? [tozsamoscLigi(n, p)] : Object.values(ZPN).map((z) => tozsamoscLigi(n, p, false, z))) katalog.push(t);
  for (const r of ["wstepna", "1/32", "1/16", "1/8", "1/4", "1/2", "final"] as RundaPPOprawy[]) katalog.push(tozsamoscPucharuPolski(r));
  katalog.push(tozsamoscSuperpucharu());
  for (const z of Object.values(ZPN)) {
    const reg = PP_ZPN[z.kod];
    for (const r of reg?.rundyII ?? ["Finał"]) katalog.push(tozsamoscPucharuZpn(z, r));
    const okregi = Object.keys(reg?.kwoty ?? {}).length ? Object.keys(reg!.kwoty!) : z.okregi;
    for (const o of okregi) katalog.push(tozsamoscPucharuOkregowego(z, o, reg?.nazwaEtapuI ?? "etap podokręgowy"));
    katalog.push(tozsamoscSuperpucharu(z));
  }
  for (const u of ["LM", "LE", "LK"] as const) for (const f of ["eliminacje", "playoff", "ligowa", "pucharowa", "final"] as const) katalog.push(tozsamoscUefa(u, f));
  katalog.push(tozsamoscSparingu());
  const KADRY: [ReprRodzaj, string, string, string[]][] = [
    ["towarzyski", "UEFA", "A", ["towarzyski"]], ["ligaNarodow", "UEFA", "A", ["Dywizja A — 3. kolejka", "Ćwierćfinał"]], ["ligaNarodowFinaly", "UEFA", "A", ["Półfinał", "Finał"]],
    ["eliminacjeME", "UEFA", "A", ["Grupa G — 5. kolejka", "Baraże — finał"]], ["turniejME", "UEFA", "A", ["Grupa A — 1. kolejka", "Finał"]], ["turniej", "UEFA", "A", ["Grupa B — 2. kolejka", "Finał"]],
    ["eliminacjeMS", "UEFA", "A", ["Grupa G — 5. kolejka"]], ["eliminacjeMS", "CONMEBOL", "A", ["10. kolejka"]], ["eliminacjeMS", "OFC", "A", ["Finał OFC"]], ["turniejMS", "FIFA", "A", ["1/8 finału", "Finał"]],
    ["eliminacjeU21", "UEFA", "U21", ["Grupa D — 6. kolejka"]], ["turniejU21", "UEFA", "U21", ["Finał"]], ["eliminacjeU19", "UEFA", "U19", ["Runda elitarna"]], ["turniejU19", "UEFA", "U19", ["Finał"]],
    ["eliminacjeU17", "UEFA", "U17", ["Runda 2"]], ["turniejU17", "UEFA", "U17", ["Finał"]], ["msU20", "FIFA", "U20", ["Finał"]], ["msU17", "FIFA", "U17", ["Finał"]],
    ["kontynentalny", "CAF", "A", ["Finał"]], ["kontynentalny", "AFC", "A", ["Półfinał"]], ["kontynentalny", "CONCACAF", "A", ["Finał"]], ["eliminacjeKontynentalne", "CAF", "A", ["Grupa C — 4. kolejka"]], ["olimpijski", "FIFA", "U23", ["Finał"]],
  ];
  const WSZYSTKIE: ReprRodzaj[] = ["towarzyski", "ligaNarodow", "ligaNarodowFinaly", "eliminacjeME", "turniejME", "eliminacjeMS", "turniejMS", "turniej", "eliminacjeU21", "turniejU21", "eliminacjeU19", "turniejU19", "eliminacjeU17", "turniejU17", "msU20", "msU17", "kontynentalny", "eliminacjeKontynentalne", "olimpijski"];
  spr(WSZYSTKIE.every((r) => KADRY.some((k) => k[0] === r)), "tester obejmuje każdy rodzaj meczu kadr");
  for (const [repr, konf, kat, fazy] of KADRY) for (const f of fazy)
    katalog.push(tozsamoscReprezentacji({ repr, kat, rok: 2027, skrot: repr, konf, nazwa: `${repr} ${konf}`, organizator: konf } as never, null, f));
}
const rodzaje = new Set<string>(), idy = new Set<string>();
for (const t of katalog) {
  const p = pilkaRozgrywek(t, { nazwa: "Gospodarz testowy" }), p2 = pilkaRozgrywek(t, { nazwa: "Gospodarz testowy" });
  rodzaje.add(t.rodzaj); idy.add(p.id.startsWith("gospodarz") ? "gospodarz" : p.id);
  spr(JSON.stringify(p) === JSON.stringify(p2), `${t.klucz}: determinizm piłki`);
  spr(/^#[0-9a-f]{6}$/i.test(p.zimowa.baza) && widocznaNaSniegu(p.zimowa.baza), `${t.klucz}: wersja zimowa widoczna na śniegu (${p.zimowa.baza})`);
  spr(odl(p.zimowa.baza, TRAWA) > 120, `${t.klucz}: wersja zimowa odróżnia się od trawy (${p.zimowa.baza})`);
  spr(barwyNaMecz(p, true) === p.zimowa && barwyNaMecz(p, false) === p.barwy, `${t.klucz}: barwyNaMecz wg decyzji sędziego`);
  spr(p.zimowaProducenta || p.zimowa.baza === "#ff7a1a", `${t.klucz}: bez barw producenta — zimowa wersja gry`);
}
log(`  rozgrywek: ${katalog.length} · rodzaje: ${[...rodzaje].join(", ")} · piłek: ${idy.size}`);
spr(["liga", "pucharPolski", "superpuchar", "pucharZPN", "superpucharZPN", "pucharOkregowy", "uefa", "reprezentacja", "sparing"].every((r) => rodzaje.has(r)), `pokrycie rodzajów rozgrywek (${[...rodzaje].join(", ")})`);
spr(Object.keys(PILKI).every((id) => idy.has(id) || /^(futsal|plaza|zpn):/.test(id) || ["pp", "ppfinal", "sp", "spuefa", "wiatrak", "odlamkiNieb", "cyklonMaz", "euroF", "msF", "LMF", "msP", "bsww", "odlamkiKp", "odlamki", "LMfinal", "EUROfinal", "MSfinal", "CONMEBOL", "CAF", "AFC", "CONCACAF", "LNel"].includes(id)), "katalog piłek pokryty rozgrywkami");

// ══ 2. BADANIE: zimowe piłki producentów ══
log("══ 2. BADANIE: zimowe piłki 2026/27 ══");
{
  const prod = Object.values(PILKI).filter((d) => d.zimowaProducenta).map((d) => d.id).sort();
  spr(JSON.stringify(prod) === JSON.stringify(["LK", "LM", "LN", "LNel", "MS"]), `zimowe wersje producentów tylko z badania (${prod.join(", ")})`);
  const lm = PILKI.LM.zimowa, lk = PILKI.LK.zimowa;
  spr(ton(lm.baza) >= 55 && ton(lm.baza) <= 85 && nasycenie(lm.baza) > 0.7, `LM: Pro Winter — fluorescencyjna cytrynowa baza (${lm.baza}, ton ${Math.round(ton(lm.baza))}°)`);
  spr(ton(lm.p1) >= 250 && ton(lm.p1) <= 290 && ton(lm.p2) >= 120 && ton(lm.p2) <= 150 && ton(lm.p3) >= 210 && ton(lm.p3) <= 240, "LM: gwiazdy w fiolecie, neonowej zieleni i błękicie");
  spr(PILKI.LM.wzor === "gwiazdy", "LM: wersja zimowa zachowuje wzór gwiazd");
  spr(ton(lk.baza) >= 10 && ton(lk.baza) <= 30 && nasycenie(lk.baza) > 0.9 && nasycenie(lk.p1) < 0.15 && nasycenie(lk.p2) < 0.15, `LK: fluo pomarańcz + przydymiona czerń + grafit (${lk.baza}/${lk.p1}/${lk.p2})`);
  const readme = fs.readFileSync(path.join(GRA, "scripts/latka1113/README.md"), "utf8");
  for (const [id, wzor] of [["ekstraklasa", /PKO BP Ekstraklasa/], ["1liga", /Betclic 1\. Liga/], ["2liga", /Betclic 2\. Liga/], ["3liga", /Betclic 3\. Liga/], ["LE", /Liga Europy/], ["zpn:ZZPN:liga", /ZPN/], ["EURO", /EURO/]] as [string, RegExp][])
    spr(!PILKI[id].zimowaProducenta && wzor.test(readme.split("## Luki")[1] ?? ""), `${id}: brak zimowej wersji z badania — zastępcza gry i luka opisana w README`);
  spr(/STS Puchar Polski/.test(readme.split("## Luki")[1] ?? ""), "STS PP / puchary ZPN — luka opisana w README");
}

// ══ 3. ZASADA ══
log("══ 3. ZASADA: kiedy piłka zimowa ══");
{
  const P: [WarunkiPilkiZimowej, boolean, string][] = [
    [{ kod: "snieg", kodBoiska: "zasniezona", odbywa: true }, true, "boisko-pod-sniegiem"],
    [{ kod: "pochmurno", kodBoiska: "zasniezona", odbywa: true }, true, "boisko-pod-sniegiem"],
    [{ kod: "mroz", kodBoiska: "zasniezona" }, true, "boisko-pod-sniegiem"],
    [{ kod: "snieg", kodBoiska: "dobra", odbywa: true }, false, "sniezy-zielona-murawa"],
    [{ kod: "snieg", kodBoiska: "idealna" }, false, "sniezy-zielona-murawa"],
    [{ kod: "mroz", kodBoiska: "zmrozona" }, false, "bez-sniegu"],
    [{ kod: "mroz", kodBoiska: "oblodzona" }, false, "bez-sniegu"],
    [{ kod: "slonce", kodBoiska: "dobra" }, false, "bez-sniegu"],
    [{ kod: "snieg", kodBoiska: "zasniezona", odbywa: false }, false, "mecz-nie-odbyl-sie"],
    [{ kod: "snieg", kodBoiska: "zasniezona", naSztucznej: true }, false, "sniezy-zielona-murawa"],
    [{ kod: "snieg" }, true, "bez-danych-boiska"],
    [{ widok3d: "snieg" }, true, "bez-danych-boiska"],
    [{ widok3d: "slonce" }, false, "bez-sniegu"],
    [{}, false, "bez-sniegu"],
  ];
  for (const [w, z, pw] of P) { const d = decyzjaPilkiZimowej(w); spr(d.zimowa === z && d.powod === pw && !!d.opis, `zasada: ${JSON.stringify(w)} → ${z ? "zimowa" : "zwykła"} (${d.powod})`); }
  spr(decyzjaPilkiZimowej({ kod: "mroz", kodBoiska: "dobra" }).zimowa === false, "sama temperatura (mróz) nie zmienia piłki");
}

// ══ 4. GENERATOR POGODY ══
log("══ 4. GENERATOR POGODY: zimowe dni ══");
{
  const MIASTA: [string, string][] = [["Zakopane", "małopolskie"], ["Białystok", "podlaskie"], ["Suwałki", "podlaskie"], ["Olsztyn", "warmińsko-mazurskie"], ["Rzeszów", "podkarpackie"], ["Warszawa", "mazowieckie"], ["Szczecin", "zachodniopomorskie"], ["Wrocław", "dolnośląskie"], ["Nowy Targ", "małopolskie"], ["Kielce", "świętokrzyskie"]];
  const MURAWY = ["naturalna", "podgrzewana", "sztuczna"] as const;
  const s0 = { ziarnoPogody: "latka1113" } as never;
  const ziarno = ziarnoPogody(s0);
  const nr0 = Math.floor(Date.UTC(2026, 11, 1) / 86400000);
  let n = 0, zim = 0, ziel = 0, niezg = 0, niedet = 0;
  for (const [miasto, woj] of MIASTA) for (const murawa of MURAWY) for (let d = 0; d < 100; d += 2) {
    const nr = nr0 + d;
    const arg = { ziarno, lok: lokalizacja(miasto, woj), nr, godz: "15:00", klubId: `${miasto}|${murawa}`, poziom: murawa === "podgrzewana" ? 1 : 5, murawa, zTerminem: false };
    const w = warunkiMeczu(arg), w2 = warunkiMeczu(arg);
    const war: WarunkiPilkiZimowej = { kod: w.kod, kodBoiska: w.boisko.kod, odbywa: w.decyzja.odbywa, naSztucznej: w.decyzja.naSztucznej, widok3d: w.widok3d };
    const dz = decyzjaPilkiZimowej(war); n++;
    if (JSON.stringify(dz) !== JSON.stringify(decyzjaPilkiZimowej({ kod: w2.kod, kodBoiska: w2.boisko.kod, odbywa: w2.decyzja.odbywa, naSztucznej: w2.decyzja.naSztucznej, widok3d: w2.widok3d }))) niedet++;
    if (dz.zimowa) zim++; if (dz.powod === "sniezy-zielona-murawa") ziel++;
    if (dz.zimowa !== (w.boisko.kod === "zasniezona" && w.decyzja.odbywa !== false && !w.decyzja.naSztucznej)) niezg++;
  }
  log(`  ${n} zimowych meczów: ${zim} piłką zimową, ${ziel} × śnieg na zielonej płycie`);
  spr(niedet === 0, "generator: determinizm decyzji (dwa wywołania)");
  spr(niezg === 0, "generator: piłka zimowa ⇔ płyta pod śniegiem i mecz się odbywa");
  spr(zim > 0, `generator: zimą zdarzają się mecze piłką zimową (${zim})`);
}

// ══ 5. SILNIK MECZU I PARYTET ══
async function mecze() {
  log("\n══ 5. SILNIK MECZU (scenariusze z gry) I PARYTET TRYBÓW ══");
  const { SCENARIUSZE, przygotujScen } = await import("../oprawa-tv/scenariusze");
  let zimowych = 0, sprawdzonych = 0;
  for (const sc of SCENARIUSZE.filter((x) => !x.kadra)) {
    cisza(); let d; try { d = await przygotujScen(sc); } catch (e) { glos(); spr(false, `${sc.id}: scenariusz (${(e as Error).message})`); continue; } glos();
    const { s, m } = d;
    const kd = s.kluby[m.dom.klubId]; if (!kd) continue;
    const n = s.ligi[kd.poziom - 1]?.terminarz.length ?? 30;
    // kolejki rundy jesiennej i wiosennej — z zimą w środku sezonu
    for (const k of [Math.floor(n / 2) - 2, Math.floor(n / 2) - 1, Math.floor(n / 2), Math.floor(n / 2) + 1]) {
      if (k < 0) continue;
      const kol0 = s.kolejka; s.kolejka = k; const realizm0 = m.realizm; m.realizm = undefined;
      const p = pogodaWDniuMeczu(s, kd.miasto, k, n);
      const ocz = decyzjaPilkiZimowej(p);
      const odcisk = () => { const r = m.realizm; m.realizm = undefined; const z = pilkaZimowaMeczu(s, m); const pw = m.realizm?.pogoda; m.realizm = r; return JSON.stringify([z, pw?.zimowa, pw?.zimowaPowod, pw?.pilkaZimowa ?? null, pilkaParytet(s, m).id]); };
      const zim = pilkaZimowaMeczu(s, m); const pw = m.realizm?.pogoda;
      spr(zim === ocz.zimowa && pw?.zimowaPowod === ocz.powod, `${sc.id} k${k}: silnik meczu = decyzja z warunków dnia (${ocz.powod})`);
      spr(!!pw?.pilkaZimowa === ocz.zimowa, `${sc.id} k${k}: nazwa piłki zimowej w relacji tylko przy decyzji`);
      if (zim) {
        zimowych++;
        const pm: PilkaMeczu = pilkaDlaMeczu(s, m);
        spr(!!pw?.pilkaZimowa?.includes(pm.model) || !!pw?.pilkaZimowa?.includes(pm.marka.nazwa), `${sc.id} k${k}: relacja nazywa piłkę meczu (${pw?.pilkaZimowa})`);
      }
      // relacja pierwszej minuty: tekst o śniegu zgodny z decyzją
      const m1 = { pol: m.polowa, min: m.min }; m.polowa = 1; m.min = 1;
      cisza(); const wp = realizmMinuty(s, m, "1'"); glos(); m.polowa = m1.pol; m.min = m1.min;
      const sniegTxt = wp.map((x) => x.tekst).filter((x) => /❄️/.test(x)).join(" ");
      if (ocz.powod === "sniezy-zielona-murawa") spr(/zwykłą piłkę/.test(sniegTxt), `${sc.id} k${k}: relacja — śnieg na zielonej płycie, zwykła piłka`);
      if (ocz.zimowa) spr(/zimow/.test(sniegTxt), `${sc.id} k${k}: relacja — piłka zimowa (${sniegTxt.slice(0, 90)})`);
      // parytet: menedżer gospodarza → gościa → kariera zawodnika
      const o0 = odcisk(); const moj = s.mojKlub; const st = s as unknown as Record<string, unknown>;
      s.mojKlub = m.gosc.klubId; const o1 = odcisk();
      st.karieraZawodnika = { zawodnikId: m.dom.klubId }; st.trybKariery = "zawodnik"; const o2 = odcisk();
      s.mojKlub = moj; delete st.karieraZawodnika; delete st.trybKariery;
      spr(o0 === odcisk() && o1 === o0 && o2 === o0, `${sc.id} k${k}: ta sama decyzja i piłka w obu karierach (determinizm)`);
      sprawdzonych++;
      m.realizm = realizm0; s.kolejka = kol0;
    }
  }
  log(`  sprawdzonych meczów: ${sprawdzonych}, w tym piłką zimową: ${zimowych}`);
  spr(sprawdzonych > 0, "silnik: sprawdzono mecze z gry");
  // wymuszone warunki dnia (generator pogody podmieniony NA KOŃCU testu): płyta pod śniegiem / śnieg na zielonej płycie
  let wymuszone: Pogoda = { nazwa: "Śnieg", ikona: "❄️", gole: 0.9, frek: 0.8, atut: 1, kod: "snieg", temp: -2, kodBoiska: "zasniezona", odbywa: true };
  zarejestrujGeneratorPogody({ prognoza: () => { throw new Error("prognoza"); }, wDniu: () => ({ ...wymuszone }) } as never);
  for (const id of ["ekstraklasa", "3liga", "pp_116", "lm_liga", "lk_po", "le_puchar", "4liga", "sparing"]) {
    const sc = SCENARIUSZE.find((x) => x.id === id); if (!sc) { spr(false, `scenariusz ${id}`); continue; }
    cisza(); let d; try { d = await przygotujScen(sc); } catch (e) { glos(); spr(false, `${id}: scenariusz (${(e as Error).message})`); continue; } glos();
    const { s, m } = d; const pm = pilkaDlaMeczu(s, m);
    for (const [kodBoiska, zim] of [["zasniezona", true], ["dobra", false]] as [string, boolean][]) {
      wymuszone = { ...wymuszone, kodBoiska }; m.realizm = undefined;
      const st = s as unknown as Record<string, unknown>; const moj = s.mojKlub;
      const z0 = pilkaZimowaMeczu(s, m); const pw = m.realizm?.pogoda;
      m.polowa = 1; m.min = 1; cisza(); const txt = realizmMinuty(s, m, "1'").map((x) => x.tekst).join(" "); glos();
      spr(z0 === zim, `${id} (${kodBoiska}): decyzja silnika ${z0} (oczekiwana ${zim})`);
      spr(zim ? !!pw?.pilkaZimowa && (pw.pilkaZimowa.includes(pm.model)) : !pw?.pilkaZimowa, `${id} (${kodBoiska}): relacja nazywa piłkę zimową meczu (${pw?.pilkaZimowa ?? "—"})`);
      spr(zim ? /zimow|zaśnieżonej/.test(txt) : /zwykłą piłkę/.test(txt), `${id} (${kodBoiska}): relacja 1. minuty zgodna z decyzją`);
      spr(!/pomarańczow/.test(txt) || !pm.zimowaProducenta, `${id}: relacja nie nazywa barwnej piłki producenta pomarańczową`);
      if (zim) spr(barwyNaMecz(pm, z0!).baza === pm.zimowa.baza, `${id}: scena/podgląd biorą wersję zimową (${pm.zimowa.baza})`);
      const odc = () => { m.realizm = undefined; return JSON.stringify([pilkaZimowaMeczu(s, m), m.realizm?.pogoda?.pilkaZimowa ?? null, pilkaDlaMeczu(s, m).id]); };
      const o0 = odc(); s.mojKlub = m.gosc.klubId; const o1 = odc(); st.karieraZawodnika = { zawodnikId: m.dom.klubId }; st.trybKariery = "zawodnik"; const o2 = odc();
      s.mojKlub = moj; delete st.karieraZawodnika; delete st.trybKariery;
      spr(o0 === o1 && o0 === o2, `${id} (${kodBoiska}): parytet — menedżer gospodarza/gościa i kariera zawodnika`);
      if (zim) log(`  ${id.padEnd(12)} ${pm.marka.nazwa} ${pm.model} → zimą ${pm.zimowa.baza}${pm.zimowaProducenta ? " (producent)" : " (wersja gry)"}`);
    }
  }
}

// ══ 6. TEKSTY ══
log("══ 6. TEKSTY DLA GRACZA ══");
{
  const ZRODLA = /źródł|https?:|www\.|\bbrak źród/i;
  for (const f of ["src/engine/pilkaRozgrywek/zima.ts", "src/engine/realizmMeczu/pogodaLive.ts", "src/ui/PodgladPilki.tsx"]) {
    const kod = fs.readFileSync(path.join(GRA, f), "utf8").replace(/\/\/.*$|\/\*[\s\S]*?\*\//gm, "");
    const napisy = [...kod.matchAll(/(["'`])((?:\\.|(?!\1).)*)\1/g)].map((x) => x[2]);
    spr(!napisy.some((s) => ZRODLA.test(s)), `${f}: teksty bez źródeł i adresów`);
    spr(!napisy.some((s) => /\b(adidas|kipsta|decathlon|select|nike|puma)\b/i.test(s) && !/^(adidas|kipsta|select|nike|puma)$/.test(s)), `${f}: teksty bez prawdziwych producentów`);
  }
  for (const d of Object.values(decyzjaPilkiZimowej({ kod: "snieg", kodBoiska: "zasniezona" }))) spr(typeof d !== "string" || !ZRODLA.test(d), "opis decyzji bez źródeł");
}

(async () => {
  if (!SZYBKO) await mecze();
  log(`\n${bledy ? "✘" : "✔"} łatka 1.11.3: ${ok} sprawdzeń OK, ${bledy} błędów`);
  process.exit(bledy ? 1 : 0);
})();
