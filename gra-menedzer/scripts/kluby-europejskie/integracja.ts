// Integracja prawdziwych klubów europejskich z KARIERĄ: Lech Poznań (mistrz 2025/26) w LM, dni gry przez dalejDzien (bot),
// a dla każdego rywala-gościa (klubGoscia) sprawdzamy, że gra wystawia PRAWDZIWE dane: kadra = zgłoszenie z data/kluby-europejskie
// (imię, nazwisko, data ur., numer, pozycja i pozycja szczegółowa, wzrost, waga, kariera), prawdziwy trener, herb (data/herbyObce),
// stroje (ui/strojeDane.kity → komplety prawdziwe z pola i bramkarskie, gdy źródło je ma), stadion (nazwa, pojemność) i otoczenie OSM.
//   npx tsx scripts/kluby-europejskie/integracja.ts [--do 2026-09-30] [--rywal "Real Madryt"]
import "../testy-gry/srodowisko"; // zaślepki react-native / AsyncStorage
import "../herby-brakujace/png";
const argv = process.argv.slice(2);
const DO = argv.includes("--do") ? argv[argv.indexOf("--do") + 1] : "2026-08-31";
const RYWAL = argv.includes("--rywal") ? argv[argv.indexOf("--rywal") + 1] : null;
let bledy = 0;
const sprawdz = (ok: boolean, opis: string, det?: unknown) => { if (!ok) bledy++; console.log(`${ok ? "✓" : "✗"} ${opis}${!ok && det !== undefined ? " — " + JSON.stringify(det).slice(0, 400) : ""}`); };

(async () => {
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { zaladujUefa, meczUefaDnia } = await import("../../src/engine/generatorPucharowEuropejskich/most");
  const { ustawZiarno } = await import("../testy-gry/srodowisko");
  const { Bot } = await import("../testy-gry/bot");
  const { dataGry } = await import("../../src/engine/extranet");
  const { dataOkresu } = await import("../../src/engine/okres");
  const gra = await import("../../src/engine/generatorPucharowEuropejskich/gra");
  const { klubPoId } = await import("../../src/engine/generatorPucharowEuropejskich/obsada");
  const { KADRY } = await import("../../src/data/kluby-europejskie/kadry");
  const { ALIASY_DANYCH } = await import("../../src/data/kluby-europejskie");
  const { OTOCZENIE_EURO } = await import("../../src/data/kluby-europejskie/otoczenie");
  const { kity, dobierzStroje } = await import("../../src/ui/strojeDane");
  const { STROJE_KLUBOW } = await import("../../src/data/stroje");
  const { HERBY_OBCE } = await import("../../src/data/herbyObce");
  ustawZiarno(4242);
  await zaladujUefa();
  const sc = SCIEZKI.find((x) => /wielkopol/i.test(x.nazwa)) ?? SCIEZKI[0];
  const s = nowaGra("Tester klubów europejskich", sc);
  const lech = Object.values(s.kluby).find((k) => k.nazwa === "Lech Poznań")!;
  rozpocznijKariere(s, lech.id);
  const bot = new Bot(4242);
  const dzis = () => (s.okres ? dataOkresu(s) : dataGry(s));
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  let mecze = 0; const wyj: string[] = [];
  for (let i = 0; i < 400 && iso(dzis()) < DO && !s.koniecSezonu; i++) {
    if (meczUefaDnia(s, dzis())) mecze++;
    bot.dzien(s); bot.bledy.splice(0);
    try { dalejDzien(s); } catch (e) { wyj.push(String((e as Error).stack).split("\n").slice(0, 3).join(" | ")); if (wyj.length > 5) break; }
    if (i % 3 === 0) await new Promise((r) => setTimeout(r, 0)); // leniwe wczytanie kadr w tle (jak w UI)
  }
  sprawdz(wyj.length === 0, "dalejDzien bez wyjątków", wyj);
  const sz = s.uefa!;
  sprawdz(!!sz?.mojKlub, "Lech w sezonie UEFA", sz?.mojKlub);
  if (RYWAL) { // dodatkowy rywal (np. Real Madryt) — klub-gość tak jak przed meczem
    const k = Object.keys(sz.uczestnicy).find((x) => sz.uczestnicy[x].nazwa === RYWAL);
    if (k) { await gra.wczytajKadre(k); (gra as unknown as { klubGoscia: typeof gra.klubGoscia }).klubGoscia(s, sz, k); }
  }
  const goscie = Object.entries(sz.goscie ?? {}).filter(([, id]) => s.kluby[id]);
  console.log(`dni do ${DO}, dni z meczem UEFA: ${mecze}, rywale-goście: ${goscie.map(([k]) => sz.uczestnicy[k]?.nazwa).join(", ")}`);
  sprawdz(goscie.length > 0, "są rywale-goście");
  for (const [k, gid] of goscie) {
    const g = s.kluby[gid]; const kl = klubPoId(k); const dane = KADRY[ALIASY_DANYCH[k] ?? k] ?? KADRY[k] ?? [];
    const zaw = g.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
    const zn = new Map(dane.map((w) => [`${w[0]} ${w[1]}`, w]));
    const realni = zaw.filter((z) => zn.has(`${z.imie} ${z.nazwisko}`));
    console.log(`\n— ${g.nazwa} (${k}) — ${zaw.length} zgłoszonych, w danych ${dane.length}`);
    sprawdz(!!dane.length && realni.length === zaw.length && !(g as { kadraGenerowana?: boolean }).kadraGenerowana, "kadra = prawdziwi zawodnicy", zaw.filter((z) => !zn.has(`${z.imie} ${z.nazwisko}`)).map((z) => `${z.imie} ${z.nazwisko}`).slice(0, 5));
    const zleNr = realni.filter((z) => { const w = zn.get(`${z.imie} ${z.nazwisko}`)!; return w[6] ? z.numer !== w[6] : false; });
    sprawdz(zleNr.length === 0, "numery jak w zgłoszeniu", zleNr.map((z) => `${z.nazwisko} ${z.numer}`).slice(0, 5));
    const zlePoz = realni.filter((z) => z.poz !== zn.get(`${z.imie} ${z.nazwisko}`)![4]);
    sprawdz(zlePoz.length === 0, "pozycje jak w danych", zlePoz.map((z) => z.nazwisko).slice(0, 5));
    const ur = realni.filter((z) => { const w = zn.get(`${z.imie} ${z.nazwisko}`)!; return !w[2] || z.dataUr === w[2].split("-").reverse().join("."); });
    sprawdz(ur.length === realni.length, "daty urodzenia jak w danych");
    const wz = realni.filter((z) => { const w = zn.get(`${z.imie} ${z.nazwisko}`)!; return !w[7] || z.wzrost === w[7]; });
    sprawdz(wz.length === realni.length, "wzrost jak w danych (gdzie znany)");
    const pozS = realni.filter((z) => z.pozS).length, karR = realni.filter((z) => (z.kariera ?? []).some((w) => w.do !== null)).length;
    const pocz = Object.fromEntries(["BR", "OBR", "POM", "NAP"].map((p) => [p, zaw.filter((z) => z.poz === p).length]));
    sprawdz(pocz.BR >= 2 && pocz.OBR >= 5 && pocz.POM >= 5 && pocz.NAP >= 3, "układ kadry (BR/OBR/POM/NAP) bez obcięcia napastników", pocz);
    console.log(`  pozycje szczegółowe ${pozS}/${realni.length} · kariera z wcześniejszymi klubami ${karR}/${realni.length} · realny=${realni.every((z) => z.realny)}`);
    sprawdz(!kl?.trener || (g.trenerNazwisko === kl.trener.nazwisko && !!g.trenerReal), "prawdziwy trener", [g.trenerImie, g.trenerNazwisko]);
    sprawdz(!kl?.stadion || (g.stadion === kl.stadion && g.pojemnosc === (kl.pojemnosc ?? 20000)), "prawdziwy stadion", [g.stadion, g.pojemnosc]);
    console.log(`  otoczenie OSM stadionu (scena 3D): ${OTOCZENIE_EURO[ALIASY_DANYCH[k] ?? k] ?? OTOCZENIE_EURO[k] ? "jest" : "BRAK"}`);
    const hk = g.herb; // Herb.tsx: kluczHerbu → klub.herb (obcy-*) z HERBY_OBCE
    sprawdz(!kl?.herb || (hk === kl.herb && !!HERBY_OBCE[kl.herb]), "oryginalny herb (data/herbyObce)", [kl?.herb, hk]);
    const kt = kity(g);
    const realneP = kt.pole.filter((x) => x.prawdziwy).length, realneB = kt.bramkarz.filter((x) => x.prawdziwy).length;
    const ileDanych = [kl?.stroje?.domowy, kl?.stroje?.wyjazdowy, kl?.stroje?.trzeci].filter(Boolean).length;
    sprawdz(realneP === ileDanych && !!STROJE_KLUBOW[g.nazwa], "stroje z pola = prawdziwe komplety z danych", { realneP, ileDanych });
    sprawdz(realneB === Math.min(3, kl?.stroje?.bramkarz?.length ?? 0), "stroje bramkarskie prawdziwe, gdy źródło je podaje", { realneB, dane: kl?.stroje?.bramkarz?.length ?? 0 });
    console.log(`  stroje: ${kt.pole.map((x) => `${x.nazwa}${x.prawdziwy ? "*" : ""} ${x.baza}/${x.dodatek} ${x.wzorSvg ?? x.wzor}`).join(" · ")} | BR: ${kt.bramkarz.map((x) => `${x.baza}${x.prawdziwy ? "*" : ""}`).join(", ")}`);
    const ms = dobierzStroje(s.kluby[lech.id], g, "dom");
    console.log(`  mecz z Lechem (u siebie): Lech ${ms.dom.pole.nazwa} vs ${g.nazwa} ${ms.gosc.pole.nazwa}${ms.gosc.pole.prawdziwy ? " (prawdziwy)" : ""}`);
    const z0 = realni.find((z) => z.numer === 1) ?? realni[0];
    if (z0) console.log(`  np. ${z0.numer} ${z0.imie} ${z0.nazwisko} · ${z0.poz}/${z0.pozS ?? "-"} · ${z0.dataUr} · ${z0.wzrost ?? "?"} cm · ${z0.kraj} · kariera: ${(z0.kariera ?? []).map((w) => `${w.klub} ${w.od}–${w.do ?? ""}`).join("; ")}`);
  }
  // zapis → wczytanie: stroje gości rejestrowane ponownie (słownik w pamięci)
  for (const [, gid] of goscie) delete STROJE_KLUBOW[s.kluby[gid].nazwa];
  meczUefaDnia(s, dzis()); gra.zarejestrujStrojeGosci(s);
  sprawdz(goscie.every(([k, gid]) => !klubPoId(k)?.stroje || !!STROJE_KLUBOW[s.kluby[gid].nazwa]), "po wczytaniu zapisu stroje gości znów prawdziwe");
  console.log(bledy ? `\n✗ błędów: ${bledy}` : "\n✓ integracja bez błędów");
  process.exit(bledy ? 1 : 0);
})();
