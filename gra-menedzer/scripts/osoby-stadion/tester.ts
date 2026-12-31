// OSOBY NA STADIONIE I W CAŁEJ GRZE (łatka 2.1.12): stały tester zasady gracza „nikt nie może mieć mniej” dla KAŻDEJ osoby spoza
// drużyn — służby, policja, ratownicy, media, podający, działacze, greenkeeper, robotnicy, oficjele, goście, kibice (bliscy i tłum),
// rodzina, agent, skaut, portrety. Bez przeglądarki: te same funkcje co gra (ui/ubiorOsob, three/osoby3d, plan otoczenia meczu,
// ubiór tłumu) i model postaci na atrapie DOM.
//   npx tsx scripts/osoby-stadion/tester.ts            pełny przebieg (wszystkie role × rozgrywki × pogoda, wszystkie kluby, 3D)
//   npx tsx scripts/osoby-stadion/tester.ts --szybko   skrót (sekcja 61 testera parytetu): mniej klubów, 3D tylko w mrozie
// Części: A. inwentaryzacja kodu (każde wywołanie modelu osoby z jednego źródła, brak „brył z pudełek”), B. ubiór każdej roli ×
// każdej grupy rozgrywek × pogody (komplet warstw, długi rękaw/kurtka/czapka wg pogody, napis i kolor zgodny z rolą, buty bez
// neonu korków, różnorodność, determinizm), C. plan otoczenia meczu 100% szczebli (służby, policja, ratownicy, media, podający),
// D. tłum: każdy klub wszystkich lig (barwy, różnorodność, kurtki i czapki wg pogody), E. portrety, F. model 3D każdej roli
// (części ciała i ubioru, stopy na ziemi, skala, nakrycie głowy, napis, przestrzeń barw).
import { planSprzetuRealizacji } from "../../src/ui/three/sprzetRealizacji3d";
import "../testy-gry/srodowisko";
import "../studio-grafiki/generatory/stadiony/atrapaDom";
import * as THREE from "three";
import { readFileSync, readdirSync, statSync } from "fs";
import path from "path";
{ const d = (globalThis as unknown as { document: Record<string, unknown> }).document; d.addEventListener ??= () => {}; d.removeEventListener ??= () => {}; d.visibilityState ??= "visible";
  (globalThis as unknown as { ImageData: unknown }).ImageData ??= class { constructor(public data: Uint8ClampedArray, public width: number, public height: number) {} }; }

const SZYBKO = process.argv.includes("--szybko");
const KORZEN = path.join(__dirname, "../..");
const bledy: string[] = []; let testy = 0;
const ok = (w: boolean, opis: string) => { testy++; if (!w) bledy.push(opis); return w; };
const cisza = async <W>(f: () => W | Promise<W>): Promise<W> => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return await f(); } finally { console.log = l; console.warn = w; } };
const HEX = /^#[0-9a-fA-F]{6}$/;
const rgb = (h: string) => { const n = parseInt(h.slice(1), 16); return [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((x) => x / 255); };
const chroma = (h: string) => { const [r, g, b] = rgb(h); return Math.max(r, g, b) - Math.min(r, g, b); };

async function main() {
  const UO = await import("../../src/ui/ubiorOsob");
  const { ROLE_OSOB, GRUPY_ROZGRYWEK, ubiorOsoby, opcjePostaciOsoby, jasnoscHex, KAMIZELKI, MUNDUR_POLICJI, portretOsoby } = UO;

  // ——— A. inwentaryzacja kodu ———
  console.log("\nA. Inwentaryzacja: wszystkie postacie w src/ui (stworzPostac / postacOsoby) i źródło ich ubioru");
  const pliki: string[] = []; const chodz = (d: string) => { for (const f of readdirSync(d)) { const p = path.join(d, f); if (statSync(p).isDirectory()) chodz(p); else if (/\.(ts|tsx)$/.test(f)) pliki.push(p); } };
  chodz(path.join(KORZEN, "src/ui"));
  const role = new Map<string, Set<string>>(); let wywolan = 0;
  // źródła ubioru dopuszczone dla osób spoza drużyn (cywil): ubiór osoby, ubiór sztabu (generator ubioru), komplet sędziego
  const ZRODLO = /parametryKlubowegoAsystenta3d|opcjePostaciOsoby|opcjeSztabuSceny|opcjePostaciSztabu|\.\.\.ub[A-Z]?\b|\.\.\.ub\b|\.\.\.w\b|\.\.\.o\b|ubiorSedziego|strojSedziego|\.\.\.opcje/;
  for (const p of pliki) {
    const rel = path.relative(KORZEN, p), tekst = readFileSync(p, "utf8");
    if (rel.endsWith("zawodnik3d.ts") || rel.endsWith("osoby3d.ts")) continue;
    for (const m of tekst.matchAll(/postac(?:Osoby|ZUbioru)\(\s*"?([a-zA-Z]+|[^,]+)/g)) { const r = m[1]; if (!role.has(r)) role.set(r, new Set()); role.get(r)!.add(path.basename(rel)); }
    for (const m of tekst.matchAll(/(?:ubiorOsoby)\(\s*([^,]+)/g)) { const r = m[1].trim(); if (!role.has(r)) role.set(r, new Set()); role.get(r)!.add(path.basename(rel)); }
    for (const lin of tekst.split("\n")) {
      if (!/stworzPostac\(\{/.test(lin)) continue; wywolan++;
      const cywil = /cywil: true/.test(lin) || /rola: "(kibic|steward|policjant|dziennikarz|prezes|inna)"/.test(lin);
      if (!cywil) continue;
      ok(ZRODLO.test(lin), `${rel}: osoba spoza drużyny z kolorami wpisanymi na sztywno (bez ubioru z jednego źródła): ${lin.trim().slice(0, 150)}`);
      ok(!/getry: "#111111"/.test(lin) || /spodenki: "#111111"/.test(lin), `${rel}: spodnie garnituru w dwóch kolorach (góra/dół nogawki): ${lin.trim().slice(0, 120)}`);
    }
  }
  // dawne bryły z pudełek i walców zamiast ludzi (robotnik, greenkeeper, kibice w menu)
  const st = readFileSync(path.join(KORZEN, "src/ui/three/stadion3d.ts"), "utf8"), menu = readFileSync(path.join(KORZEN, "src/ui/menu/plenerMenu.ts"), "utf8");
  ok(/postacOsoby\("robotnik"/.test(st) && !/BoxGeometry\(0\.5, 0\.7, 0\.3\)/.test(st), "robotnicy na budowie stadionu — pełna postać z ubiorem roli (nie bryła z pudełek)");
  ok(!/robotnicy\) x\.position\.y =/.test(st), "robotnicy stoją na ziemi (bez podskoków nad placem budowy)");
  ok(/postacOsoby\("greenkeeper"/.test(menu) && !/CylinderGeometry\(0\.2, 0\.22, 0\.62/.test(menu), "greenkeeper w menu — pełna postać (kamizelka, spodnie, buty, czapka), nie walec z kulą");
  ok(/geometriaKibica3D\(\)/.test(menu) && !/CylinderGeometry\(0\.2, 0\.24, 1\.15/.test(menu) && /PODLOGA_KIBICA/.test(menu), "kibice idący do bram w menu — bryła kibica z trybun (nogi, ręce, ubiór z DNA) stojąca na ziemi");
  const mecz = readFileSync(path.join(KORZEN, "src/ui/three/Mecz3D.tsx"), "utf8");
  for (const r of ["steward", "policjant", "ratownik", "fotoreporter", "gniazdowy", "pirotechnik", "kibic"]) ok(new RegExp(`postacOsoby\\((?:otoP\\.sluzby\\.rodzaj|"${r}")`).test(mecz) || (r === "steward" && /postacOsoby\(otoP\.sluzby\.rodzaj/.test(mecz)), `Mecz3D: ${r} z jednego źródła (postacOsoby)`);
  ok(/ubiorOsoby\(dzial \? "dzialacz" : "podajacy"/.test(mecz), "Mecz3D: podający piłki / działacz z jednego źródła");
  ok(/sylwetkaOsoby\(/.test(mecz) && /ratownicy\.forEach\(\(p\) => sylwetkaOsoby/.test(mecz), "LOD (sylwetka z daleka) w kolorach ubioru osoby — ten sam dla wszystkich ról");
  const tw = readFileSync(path.join(KORZEN, "src/ui/Twarz.tsx"), "utf8");
  ok(/portretOsoby\(rola, seed, ubior\)/.test(tw), "portret osoby bez stroju klubu — ubiór roli (nie zielona koszulka piłkarska)");
  console.log(`   ${wywolan} wywołań modelu postaci; role z jednego źródła: ${[...role.keys()].map((r) => r.replace(/"/g, "")).join(", ")}`);

  // ——— B. ubiór: każda rola × każda grupa rozgrywek × pogoda ———
  console.log("\nB. Ubiór każdej roli × rozgrywki (UEFA, kadra, centralne, regionalne, amatorskie, juniorzy) × pogoda");
  const POGODA: { nazwa: string; w: Parameters<typeof ubiorOsoby>[2] }[] = [
    { nazwa: "upał 29°C", w: { temp: 29 } }, { nazwa: "lato 18°C", w: { temp: 18 } }, { nazwa: "jesień 11°C", w: { temp: 11 } }, { nazwa: "chłód 5°C", w: { temp: 5 } },
    { nazwa: "deszcz 13°C", w: { temp: 13, opad: "deszcz" } }, { nazwa: "mróz −7°C", w: { temp: -7 } }, { nazwa: "śnieg 0°C", w: { temp: 0, opad: "snieg" } }, { nazwa: "wnętrze", w: { wnetrze: true, temp: -7 } },
  ];
  const ID = SZYBKO ? 12 : 40; let kombinacji = 0;
  const NEON = ["#d4ff1e", "#ff5a1f", "#ff3d8b", "#14c8c0", "#ffe600", "#6a2cd8"];
  for (const rola of ROLE_OSOB) for (const grupa of GRUPY_ROZGRYWEK) for (const pg of POGODA) {
    const combos = new Set<string>(); let blad = "";
    for (let i = 0; i < ID; i++) {
      kombinacji++;
      const id = `${grupa}-${i}`, w = { ...pg.w, grupa, barwy: i % 2 ? ["#c8102e", "#ffffff"] as [string, string] : ["#0a3d91", "#ffd400"] as [string, string] };
      const u = ubiorOsoby(rola, id, w), u2 = ubiorOsoby(rola, id, w);
      const e = (c: boolean, t: string) => { if (!c && !blad) blad = `${rola} / ${grupa} / ${pg.nazwa}: ${t} (${u.opis})`; };
      e(JSON.stringify(u) === JSON.stringify(u2), "niedeterministyczny ubiór");
      for (const [k, v] of Object.entries({ koszulka: u.koszulka, dodatek: u.dodatek, spodnie: u.spodnie, buty: u.buty, skarpety: u.skarpety, czapka: u.kolorCzapki })) e(HEX.test(v), `kolor ${k} „${v}” nie jest kolorem sRGB #rrggbb`);
      e(["buty", "skarpety", "spodnie", "gora"].every((x) => u.warstwy.includes(x as never)), `brak warstwy ubioru (${u.warstwy.join(",")})`);
      const op = opcjePostaciOsoby(u);
      e(op.cywil && op.korki === null && op.spodenki === op.getry && !!op.buty, "opcje modelu: cywil bez korków, jednolite spodnie, buty z ubioru");
      e(!NEON.includes(u.buty.toLowerCase()), `buty w neonowym kolorze korków (${u.buty})`);
      const zewn = !pg.w?.wnetrze, t = pg.w?.temp ?? 12, opad = pg.w?.opad;
      if (zewn && (t <= 14 || opad)) e(u.dlugiRekaw, "w chłodzie / deszczu goła ręka (brak długiego rękawa)");
      if (zewn && (t <= 7 || opad)) e(u.kurtka && u.warstwy.includes("wierzchnia"), "brak kurtki w zimnie / deszczu");
      if (zewn && (t <= 2 || opad === "snieg")) e(!!u.czapka, "brak nakrycia głowy w mróz / śnieg");
      if (!zewn) e(!u.kurtka && u.czapka !== "zimowa", "we wnętrzu kurtka albo czapka zimowa");
      if (t >= 25 && zewn && !["policjant", "pirotechnik", "gospodarz", "prezes", "vip", "dyrektor", "ambasador", "agent", "prowadzacy"].includes(rola) && !(rola === "dziennikarz" || rola === "rzecznik")) e(!u.kurtka, "kurtka w upale");
      // kolor i napis zgodny z rolą
      if (rola === "steward" || rola === "ochrona" || rola === "porzadkowy") {
        const k = KAMIZELKI[rola]; e(u.napis === k.napis && k.kolory.includes(u.koszulka), `kamizelka ${rola}: napis „${u.napis}” / kolor ${u.koszulka}`);
        e(jasnoscHex(u.koszulka) > 0.45 && Math.abs(jasnoscHex(u.koszulka) - jasnoscHex(u.napisKolor ?? "#ffffff")) > 0.4, "kamizelka nieodblaskowa albo nieczytelny napis");
        e(u.warstwy.includes("kamizelka"), "osoba służb bez kamizelki");
      }
      if (rola === "policjant") { e(u.napis === MUNDUR_POLICJI.napis && u.koszulka === MUNDUR_POLICJI.kolor && u.spodnie === MUNDUR_POLICJI.spodnie && (u.czapka === "kask" || u.czapka === "czapkaPolicyjna"), "mundur policji niekompletny / zły kolor"); }
      if (rola === "ratownik") e(u.napis === "RATOWNIK" && chroma(u.koszulka) > 0.4, "ratownik bez czerwonej kurtki z napisem");
      if (rola === "fotoreporter") e(grupa === "amatorska" || grupa === "junior" ? !u.napis && u.akcesoria.includes("telefon") : (u.napis === (grupa === "uefa" || grupa === "kadra" ? "PHOTO" : "FOTO") && u.akcesoria.includes("aparat")), "fotoreporter: kamizelka/akredytacja niezgodna z rozgrywkami");
      if (rola === "robotnik") e(u.czapka === "kaskBudowlany" && u.warstwy.includes("kamizelka"), "robotnik bez kasku / kamizelki");
      if (rola === "greenkeeper") e(!!u.czapka && u.warstwy.includes("kamizelka"), "greenkeeper bez czapki / kamizelki");
      if (rola === "pirotechnik") e(u.czapka === "kominiarka" && jasnoscHex(u.koszulka) < 0.1, "pirotechnik bez kominiarki / czarnego ubioru");
      if (rola === "podajacy") e(u.dziecko && u.skala < 0.95 && u.koszulka === w.barwy[0] && u.akcesoria.includes("pilka"), "podający piłki: nie w barwach klubu, bez piłki albo w skali dorosłego");
      if (rola === "kibic" || rola === "gniazdowy") e(!!u.barwyKlubu && u.barwyKlubu[0] === w.barwy[0] && (u.kurtka || [u.koszulka, u.dodatek].includes(w.barwy[0])), "kibic bez barw klubu");
      if (rola === "gniazdowy") e(u.szalik && u.akcesoria.includes("megafon"), "gniazdowy bez szalika / megafonu");
      if (["prezes", "vip", "dyrektor", "agent", "prowadzacy", "gospodarz"].includes(rola)) e(u.dlugiRekaw && BUTY_ELEG(u.buty), "oficjel bez marynarki / eleganckich butów");
      combos.add(`${u.koszulka}|${u.spodnie}|${u.buty}|${u.dodatek}`);
    }
    ok(!blad, blad);
    const minRoz = ["steward", "ochrona", "porzadkowy", "policjant", "ratownik", "robotnik", "greenkeeper", "pirotechnik"].includes(rola) ? 1 : ["podajacy", "eskorta", "kibic", "gniazdowy"].includes(rola) ? 2 : 5; // eskorta: jednolity komplet akademii gospodarzy (jak podający) — różnią się buty i dzieci
    ok(combos.size >= minRoz, `${rola} / ${grupa} / ${pg.nazwa}: ${combos.size} różnych ubiorów na ${ID} osób (klony; oczekiwane ≥ ${minRoz})`);
  }
  console.log(`   ${ROLE_OSOB.length} ról × ${GRUPY_ROZGRYWEK.length} grup rozgrywek × ${POGODA.length} warunków × ${ID} osób = ${kombinacji} ubiorów`);

  // ——— C. plan otoczenia meczu: 100% szczebli ———
  console.log("\nC. Otoczenie meczu — wszystkie szczeble (Ekstraklasa … klasa C), frekwencje, derby, tryb lekki");
  const { planOtoczeniaMeczu } = await import("../../src/ui/three/otoczenieMeczu/plan");
  const SZ = ["ekstraklasa", "1liga", "2liga", "3liga", "4liga", "5liga", "okregowa", "A", "B", "C"] as const;
  let planow = 0;
  for (const sz of SZ) for (const [widz, poj] of [[0, 500], [60, 150], [800, 2500], [4000, 9000], [25000, 42000]]) for (const derby of [false, true]) for (const lekka of [false, true]) {
    const p = planOtoczeniaMeczu({ szczebel: sz, widzowie: widz, pojemnosc: poj, derby, lekka, sektorGosci: widz > 1500 ? 300 : 0, klucz: `${sz}-${widz}-${derby}` }); planow++;
    const tag = `${sz} ${widz}/${poj}${derby ? " derby" : ""}${lekka ? " lekka" : ""}`;
    if (p.sluzby.ile) { const u = ubiorOsoby(p.sluzby.rodzaj, "x", { kamizelka: p.sluzby.kolory[0] }); ok(u.napis === p.sluzby.napis && u.koszulka === p.sluzby.kolory[0], `${tag}: kamizelka służb z planu ≠ ubiór osoby (${u.napis}/${p.sluzby.napis})`); }
    ok(p.ratownicy > 0 === (widz > 0 && poj >= 1000), `${tag}: zabezpieczenie medyczne imprezy masowej (ratownicy: ${p.ratownicy})`);
    if (p.policja.ile) ok(ubiorOsoby("policjant", "x", { tarcze: p.policja.tarcze }).czapka === (p.policja.tarcze ? "kask" : "czapkaPolicyjna"), `${tag}: policja z tarczami bez kasku`);
    ok(p.podajacy.ile === 0 || (p.podajacy.skala > 0.7 && p.podajacy.skala <= 1), `${tag}: skala podających ${p.podajacy.skala}`);
  }
  console.log(`   ${planow} planów otoczenia`);

  // ——— D. tłum: każdy klub wszystkich lig ———
  console.log("\nD. Kibice na trybunach — każdy klub wszystkich lig (barwy, różnorodność, pogoda), sektor gości, młyn");
  const UK = await import("../../src/ui/three/zasoby/ubiorKibicow");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { barwyKlubu } = await import("../../src/data/barwy");
  const kluby = new Map<string, string>();
  for (const sc of SCIEZKI) for (const l of sc.ligi) for (const k of l.kluby) kluby.set(k.nazwa, k.miasto);
  const lista = [...kluby.keys()].filter((_, i) => !SZYBKO || i % 12 === 0); let zlych = 0; const przyklady: string[] = [];
  for (const nazwa of lista) {
    const [k1, k2] = barwyKlubu(nazwa); const kom = new Set<string>(); let wBarwach = 0; const N = 240;
    for (let i = 0; i < N; i++) { const dna = (Math.imul(i + 1, 2654435761) ^ (i << 7)) >>> 0; const u = UK.ubiorKibica(dna, k1, k2, { mlyn: i % 5 === 0, gosc: i % 7 === 0 }); kom.add(`${u.koszulka}|${u.kurtka}`); if (u.koszulka === k1 || u.koszulka === k2) wBarwach++;
      if (!HEX.test(u.koszulka) && !/^#[0-9a-f]{6}$/i.test(u.koszulka)) { zlych++; } }
    if (wBarwach / N < 0.3 || kom.size < 20) { zlych++; if (przyklady.length < 5) przyklady.push(`${nazwa}: ${Math.round(wBarwach / N * 100)}% w barwach, ${kom.size} ubiorów`); }
  }
  ok(zlych === 0, `tłum bez barw klubu albo sklonowany: ${przyklady.join("; ")}`);
  ok(UK.zimaZTemperatury(23) === 0 && UK.zimaZTemperatury(3) === 1 && UK.zimaZTemperatury(12) > 0.4 && UK.zimaZTemperatury(12) < 0.6, "kurtki w tłumie wg temperatury (≥ 22°C nikt, ≤ 3°C wszyscy)");
  ok(UK.czapkiZDaty(new Date(2026, 0, 15)) > 0.5 && UK.czapkiZDaty(new Date(2026, 6, 15)) === 0, "czapki zimowe w tłumie: styczeń tak, lipiec nie");
  ok(/kurtkaKibica|szalikKibica|czapkaKibica/.test(UK.GLSL_UBIOR) && /kurtkaKibica/.test(readFileSync(path.join(KORZEN, "src/ui/three/zasoby/kibic3d.ts"), "utf8")), "bliski LOD (kibic 3D) i atlas — te same reguły ubioru (kurtka, szalik, czapka)");
  console.log(`   ${lista.length} klubów × 240 kibiców`);

  // ——— E. portrety ———
  console.log("\nE. Portrety osób spoza drużyn (rozmowy, agent, dziennikarz, rodzina, prezes, kibic, służby)");
  for (const r of ["prezes", "dziennikarz", "kibic", "steward", "policjant", "inna", "sztab", "trener"] as const) {
    const po = portretOsoby(r, `test-${r}`); ok(!!po && HEX.test(po.jersey) && po.jersey !== "#1f7a43", `portret „${r}” bez stroju klubu — ${po ? po.jersey : "brak ubioru"} (zielona koszulka piłkarska?)`);
  }
  ok(portretOsoby("zawodnik", "x") === null && portretOsoby("junior", "x") === null, "zawodnik i junior na portrecie — strój drużyny (nie ubiór osoby)");
  // 2.1.13: rozmowy — każda rola rozmówcy ma swój portret i swój ubiór (jedno mapowanie PORTRET_ROZMOWCY; Rozmowa.tsx bez własnej mapy)
  {
    const { PORTRET_ROZMOWCY } = UO; const roz = readFileSync(path.join(KORZEN, "src/ui/Rozmowa.tsx"), "utf8");
    ok(/PORTRET_ROZMOWCY\[r\.rola\]/.test(roz) && !/ROLA_TWARZY/.test(roz) && /<PortretRozmowcy s=\{s\} r=\{r\} rozmiar=\{32\}/.test(roz) && /<PortretRozmowcy s=\{s\} r=\{r\} rozmiar=\{44\}/.test(roz), "Rozmowa: portret rozmówcy (dymek i nagłówek) z jednego mapowania ról — bez własnej mapy w ekranie");
    const ocz: Record<string, (po: NonNullable<ReturnType<typeof portretOsoby>>) => boolean> = {
      agent: (po) => po.rola === "agent" && po.garnitur, skaut: (po) => po.rola === "skaut" && !po.garnitur, dziennikarz: (po) => po.rola === "dziennikarz",
      kibic: (po) => po.rola === "kibic", sedzia: (po) => po.garnitur, rywalTrener: (po) => po.rola === "dzialacz",
    };
    for (const [rola, p] of Object.entries(PORTRET_ROZMOWCY)) {
      if (p.ubior === "druzyna") { ok(rola === "zawodnik", `rozmówca ${rola}: strój drużyny zamiast ubioru roli`); continue; }
      if (p.ubior === "sztabKlubu" || p.ubior === "prezesKlubu") { ok(["asystent", "bramkarzy", "fizjo", "kondycja", "analityk", "lekarz", "kierownik", "prezes"].includes(rola), `rozmówca ${rola}: odzież klubu, choć nie pracuje w klubie`); continue; }
      for (let i = 0; i < 12; i++) {
        const po = portretOsoby(p.twarz, `rozmowa-${rola}-${i}`, p.ubior);
        ok(!!po && po.rola === p.ubior && HEX.test(po.jersey) && (ocz[rola]?.(po) ?? true), `rozmówca ${rola}: portret w ubiorze ${po?.rola ?? "brak"}${po?.garnitur ? " (garnitur)" : ""} — oczekiwany ${p.ubior}`);
      }
    }
    // agent: garnitur zawsze (każda osoba, wnętrze) — dawny sweter z roli „inna” (rodzina) nie wraca
    ok(Array.from({ length: 40 }, (_, i) => portretOsoby("inna", `ag${i}`, "agent")).every((po) => !!po?.garnitur), "agent na portrecie zawsze w garniturze (40 osób)");
    ok(Array.from({ length: 40 }, (_, i) => portretOsoby("inna", `rd${i}`)).every((po) => po?.rola === "rodzina"), "rodzina (rola „inna”) — ubiór cywilny rodziny");
    const prez = (await import("../../src/ui/strojOsoby")).strojSztabu;
    const sw = { kluby: { k1: { id: "k1", nazwa: "Testowy KS", poziom: 3, zawodnicy: [] } }, sezon: 2026 } as unknown as Parameters<typeof prez>[0];
    let pz: ReturnType<typeof prez> | null = null; try { pz = prez(sw, "k1", "prezes-1", "prezes"); } catch { pz = null; }
    ok(!!pz && pz.kit.baza === "#22283a" && !pz.herbKlubu, `prezes klubu w rozmowie — garnitur klubowy (strojSztabu), ${pz ? pz.kit.baza : "?"}`);
  }

  // ——— F. model 3D każdej roli ———
  console.log("\nF. Model 3D każdej roli (części ciała i ubioru, stopy na ziemi, skala, nakrycie głowy, napis, sRGB)");
  const PM = await import("../../src/ui/three/pilkarzModel");
  const O3 = await import("../../src/ui/three/osoby3d");
  const gotowy = await cisza(async () => { const r = await PM.ladujModelPilkarza(); for (let i = 0; i < 40 && !PM.modeleGotowe(); i++) await new Promise((x) => setTimeout(x, 50)); return r; });
  if (!ok(!!gotowy, "model postaci (GLB) nie wczytał się headless")) return koniec();
  const warunki3d: [string, Parameters<typeof ubiorOsoby>[2]][] = SZYBKO ? [["mróz", { temp: -6, opad: "snieg" }]] : [["mróz", { temp: -6, opad: "snieg" }], ["upał", { temp: 28 }]];
  let postaci = 0;
  for (const rola of ROLE_OSOB) for (const [nw, w] of warunki3d) {
    const u = ubiorOsoby(rola, `3d-${rola}`, { ...w, barwy: ["#c8102e", "#ffffff"], grupa: "centralna" });
    const p = await cisza(() => O3.postacZUbioru(u, { osoba: `3d-${rola}`, seed: 7 }));
    postaci++;
    const tag = `${rola} (${nw})`;
    if (!ok(!!p.rig, `${tag}: postać bez szkieletu (zapas proceduralny)`)) continue;
    const sc = new THREE.Scene(); sc.add(p.g); sc.updateMatrixWorld(true);
    const czesci = new Set<string>(); let napis = false; const zlyKolor: string[] = [];
    p.g.traverse((o) => {
      const c = o.userData?.czesc as string | undefined; if (c && o.visible) czesci.add(c);
      const m = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      const g = (o as THREE.Mesh).geometry as THREE.PlaneGeometry | undefined;
      // sesja 7 (26.12): szerokość napisu na plecach dopasowana do pleców (≤ 0,36 m) — rozpoznanie po nazwie siatki, nie po stałej szerokości
      if ((o.name === "napisRoliPlecy" || (g?.type === "PlaneGeometry" && Math.abs((g.parameters?.width ?? 0) - 0.36) < 1e-3)) && m?.map) napis = true;
      if (m?.map && (m.map as THREE.Texture).isTexture && (m.map as THREE.CanvasTexture).isCanvasTexture && m.map.colorSpace !== THREE.SRGBColorSpace) zlyKolor.push(o.name || c || "?");
    });
    const brak = ["Buty", "Skora", "Dlonie", "Koszulka"].filter((c) => !czesci.has(c));
    ok(!brak.length, `${tag}: brak części postaci: ${brak.join(", ")}`);
    if (u.napis) ok(napis, `${tag}: brak napisu ${u.napis} na plecach`);
    // 2.1.13: napis roli także z przodu — mniejszy, na piersi (jak na prawdziwych kamizelkach i mundurach), ta sama tekstura co na plecach
    if (u.napis) {
      const pl = p.g.getObjectByName("napisRoliPlecy") as THREE.Mesh | undefined, pr = p.g.getObjectByName("napisRoliPrzod") as THREE.Mesh | undefined;
      if (ok(!!pl && !!pr, `${tag}: napis ${u.napis} — brak ${!pl ? "na plecach" : "na piersi (z przodu)"}`)) {
        // napis leży na tkaninie (siatka ze skinowaniem) albo jest płaszczyzną na kości — rozmiar z obwiedni siatki, położenie i kierunek ze środkowego wierzchołka
        const miary = (m: THREE.Mesh) => { const g = m.geometry; g.computeBoundingBox(); const b = g.boundingBox!, N = g.getAttribute("normal"), sr = new THREE.Vector3(), v = new THREE.Vector3(), n = new THREE.Vector3(); m.updateWorldMatrix(true, false); for (let i = 0; i < N.count; i++) { m.getVertexPosition(i, v); sr.add(m.localToWorld(v)); n.add(new THREE.Vector3().fromBufferAttribute(N, i)); } sr.divideScalar(N.count);
          if (!(m as THREE.SkinnedMesh).isSkinnedMesh) n.applyQuaternion(m.getWorldQuaternion(new THREE.Quaternion())); return { w: b.max.x - b.min.x, h: b.max.y - b.min.y, sr, n: n.normalize() }; };
        const gp = miary(pl!), gq = miary(pr!), wp = gp.sr, wq = gq.sr, nq = gq.n;
        const sk = p.g.getWorldScale(new THREE.Vector3()).y;
        ok(gq.w < gp.w * 0.7 && gq.h < gp.h * 0.7, `${tag}: napis na piersi nie jest mniejszy od napisu na plecach (${gq.w.toFixed(3)}×${gq.h.toFixed(3)} vs ${gp.w.toFixed(3)}×${gp.h.toFixed(3)})`);
        ok(gp.n.z < -0.85, `${tag}: napis na plecach nie jest zwrócony do tyłu (${gp.n.z.toFixed(2)})`);
        ok(wq.z - wp.z > 0.2 * sk && nq.z > 0.9, `${tag}: napis „przód” nie leży z przodu tułowia, przodem do patrzącego (z przód ${wq.z.toFixed(3)}, plecy ${wp.z.toFixed(3)}, normalna ${nq.z.toFixed(2)})`);
        ok(Math.abs(wq.y - wp.y) < 0.15 * sk && wq.y > wp.y - 0.02 * sk, `${tag}: napis na piersi poza klatką piersiową (y ${wq.y.toFixed(3)} vs plecy ${wp.y.toFixed(3)})`);
        ok((pr!.material as THREE.MeshBasicMaterial).map === (pl!.material as THREE.MeshBasicMaterial).map, `${tag}: napis z przodu z innej tekstury niż na plecach (inny tekst/kolor)`);
      }
    } else ok(!p.g.getObjectByName("napisRoliPrzod") && !p.g.getObjectByName("napisRoliPlecy"), `${tag}: napis roli na ubiorze bez napisu`);
    ok(!zlyKolor.length, `${tag}: tekstura koloru nie w sRGB (${zlyKolor.join(",")})`);
    const nakr = ["czapkaZimowa", "czapkaBramkarza", "czapkaDaszek4k", `nakrycie-${u.czapka}`]; let maNakrycie = false, maSzalik = false;
    p.g.traverse((o) => { if (nakr.includes(o.name) && (o.children.length || (o as THREE.Mesh).isMesh)) maNakrycie = true; if (o.name === "szalikSztabu" || o.name === "odziez-szalik") maSzalik = true; });
    if (u.czapka) ok(maNakrycie, `${tag}: ubiór ma nakrycie głowy (${u.czapka}), model — nie`);
    if (u.szalik) ok(maSzalik, `${tag}: ubiór ma szalik, model — nie`);
    for (const a of u.akcesoria.filter((x) => ["aparat", "telefon", "megafon", "raca", "pilka", "mikrofon", "notes", "torba"].includes(x))) { let jest = false; p.g.traverse((o) => { if (o.name === `rekwizyt-${a}`) jest = true; }); ok(jest, `${tag}: brak rekwizytu roli (${a})`); }
    // stopy na ziemi i wzrost
    const b = new THREE.Box3(), v = new THREE.Vector3();
    p.g.traverse((o) => { const sm = o as THREE.SkinnedMesh; if (!sm.isSkinnedMesh || !sm.visible || !sm.skeleton) return; sm.skeleton.update(); const pos = sm.geometry.attributes.position; for (let q = 0; q < pos.count; q += 3) { sm.getVertexPosition(q, v); v.applyMatrix4(sm.matrixWorld); b.expandByPoint(v); } });
    if (ok(!b.isEmpty(), `${tag}: brak siatek ze szkieletem`)) {
      ok(Math.abs(b.min.y) < 0.05, `${tag}: stopy na wysokości ${b.min.y.toFixed(3)} m (pod ziemią / w powietrzu)`);
      const h = b.max.y - b.min.y;
      ok(u.dziecko ? h > 1.1 && h < 1.7 : h > 1.5 && h < 2.1, `${tag}: wysokość ${h.toFixed(2)} m (zła skala${u.dziecko ? " dziecka" : ""})`);
    }
    sc.clear();
  }
  // 2.1.13: koszulki zawodników bez zmian — numer i nazwisko na plecach, żadnego napisu roli (napis tylko z ubioru osoby)
  { const Z = await import("../../src/ui/three/zawodnik3d"); const z = await cisza(() => Z.stworzPostac({ koszulka: "#c8102e", dodatek: "#ffffff", spodenki: "#ffffff", getry: "#c8102e", nr: 9, nazwisko: "TEST", seed: 3, model: true, rola: "zawodnik" } as Parameters<typeof Z.stworzPostac>[0]));
    ok(!!z.rig && !z.g.getObjectByName("napisRoliPrzod") && !z.g.getObjectByName("napisRoliPlecy"), "zawodnik: koszulka meczowa bez napisu roli (z przodu i z tyłu) — wygląd koszulek zawodników bez zmian"); }
  console.log(`   ${postaci} postaci 3D`);
  await wzorLawki();
  await nogiBoso();
  koniec();
}
/** H. 2.1.26 [postac] (plaża — zgłoszenie S3/koordynatora: szaro-białe łydki i stopy u jasnej skóry): boso łydka i stopa mają TEN SAM
 *  materiał i kolor co przedramię — jasna, średnia i ciemna karnacja, zawodnik i sędzia (G56), LOD 0, 1 i 2. Bez przeglądarki:
 *  LOD 0 — siatka „Stopy” widoczna, w materiale skóry przedramienia, bez butów i getrów; LOD 1/2 — siatka stroju bez trójkątów getrów,
 *  skarpet i butów (6–8), skóra nóg (część 0, y < 0,6) w tym samym kolorze wierzchołka co przedramię (część 1 lub 2). */
async function nogiBoso() {
  console.log("\nH. Plaża boso: łydka i stopa jak przedramię (karnacje × zawodnik/sędzia × LOD 0/1/2)");
  const Z = await import("../../src/ui/three/zawodnik3d");
  const { odcienSkory, ustawLod } = await import("../../src/ui/three/pilkarzModel");
  /** Czy siatka (i każdy jej rodzic) jest widoczna po przełączeniu postaci na dany plan — jak w meczu (ustawLod), potem powrót do planu 0. */
  const widocznaNaLod = (p: { g: THREE.Object3D }, m: THREE.Object3D, lod: number) => { ustawLod(p.g, lod as 0 | 1 | 2); let w = true;
    for (let o: THREE.Object3D | null = m; o; o = o.parent) { if (!o.visible) w = false; if (o === p.g) break; } ustawLod(p.g, 0); return w && ((m as THREE.Mesh).geometry.index?.count ?? 0) > 0; };
  let n = 0;
  for (const skora of ["#f1c9a5", "#b07a52", "#4e3220"]) for (const rola of ["zawodnik", "sedzia"] as const) {
    const tag = `boso ${rola} ${skora}`;
    const p = await cisza(() => Z.stworzPostac({ koszulka: "#ffd200", dodatek: "#ffffff", spodenki: "#ffffff", getry: "#ffd200", nr: 9, seed: 7, model: true, rola, boso: true, skora } as Parameters<typeof Z.stworzPostac>[0]));
    let stopy: THREE.Mesh | undefined, przedr: THREE.Material | undefined, widoczneButy = 0;
    p.g.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh || m.userData?.lod) return; const cz = m.userData?.czesc as string | undefined;
      if (cz === "Stopy") stopy = m; if (/^(Buty|Getry|Skarpety|KolnierzButa|Sznurowki|Korki)$/.test(cz ?? "") && m.visible) widoczneButy++;
      if (cz === "Skora") przedr ??= m.material as THREE.Material; });
    ok(!!stopy && stopy.visible, `${tag}: LOD 0 — brak widocznych bosych stóp`);
    ok(widoczneButy === 0, `${tag}: LOD 0 — widoczne buty/getry (${widoczneButy})`);
    // LOD 0: stopa = ten sam materiał co skóra ciała i nóg (skoraJednolita.ujednolicSkore); dłonie mają osobny materiał z mnożnikiem
    // wyrównanym do średniej skóry nóg — jedna skóra, więc wystarczy, że stopa nie ma własnego materiału
    ok(!!stopy && !!przedr && stopy.material === przedr, `${tag}: LOD 0 — stopa w innym materiale niż skóra nóg (szew tonu przy kostce)`);
    p.g.traverse((o) => { const m = o as THREE.Mesh; const lod = m.userData?.lod; if (!m.isMesh || !lod) return; const g = m.geometry, nr = g.getAttribute("_czesc"), ix = g.getIndex(), kol = g.getAttribute("color"), P = g.getAttribute("position"); if (!nr || !ix) return;
      if (m.userData.czesc === "SkoraLod") {
        let noga: string | null = null, reka: string | null = null; const c = new THREE.Color();
        for (let t = 0; t < ix.count; t++) { const v = ix.getX(t), k = Math.round(nr.getX(v)); if (!kol) break; c.fromBufferAttribute(kol as THREE.BufferAttribute, v);
          if (k === 0 && P.getY(v) < 0.6 && noga === null) noga = c.getHexString(); if ((k === 1 || k === 2) && reka === null) reka = c.getHexString(); }
        ok(noga !== null && noga === reka, `${tag}: LOD ${lod} — łydka (${noga}) w innym kolorze wierzchołka niż przedramię (${reka})`); n++;
      } else { let getr = 0, stopa = 0; const kSt = new Set<string>(), c = new THREE.Color(), pal = new THREE.Color(odcienSkory(skora)).multiplyScalar(0.85).getHexString();
        for (let t = 0; t < ix.count; t++) { const v = ix.getX(t), k = Math.round(nr.getX(v)); if (k === 6) getr++; if (k === 8 || k === 7) { stopa++; if (kol) kSt.add(c.fromBufferAttribute(kol as THREE.BufferAttribute, v).getHexString()); } }
        ok(getr === 0, `${tag}: LOD ${lod} — siatka stroju ma ${getr} wierzchołków getra (przykrywa skórę łydki)`);
// 2.2.0: stopa na KAŻDYM planie to siatka „Stopy” (userData.wszystkieLod), a nie but w kolorze skóry — w siatce stroju nie może być
        // drugiej stopy (kSt/pal: dawny kolor z palety portretu), a „Stopy” muszą być widoczne na tym LOD i mieć materiał skóry nóg
        ok(stopa === 0 && !kSt.has(pal), `${tag}: LOD ${lod} — druga stopa (${stopa} wierzchołków buta) pod bosą stopą`);
        ok(!!stopy && widocznaNaLod(p, stopy, lod as number), `${tag}: LOD ${lod} — bosa stopa niewidoczna na tym planie`);
        ok(!!stopy && !!przedr && stopy.material === przedr, `${tag}: LOD ${lod} — stopa w innym materiale niż skóra nóg`); }
    });
  }
  console.log(`   ${n} porównań łydka–przedramię na LOD 1/2`);
}
/** G. 2.1.26 [stroje] (regresja: Lech na ławce bez pasów): wzór koszulki rezerwowego na ławce nowej sceny = wzór zawodnika z pola
 *  tej samej drużyny na boisku — kluby Ekstraklasy, 1. i 2. ligi. Bez przeglądarki: opcje stworzPostac rezerwowego (otoczenieNowejSceny/
 *  ludzie: kompletRezerwowego + ubiorPostaci.strojRezerwowegoMeczu) i zawodnika (jak MeczGrany3D.dodajPostac: komplet z doboru,
 *  wzór kompletu + hak opcji ubiorPostaci.opcjePostaciMeczu) — ten sam wzór i ten sam projekt kompletu (tekstura z pasami). */
async function wzorLawki() {
  console.log("\nG. Ławka rezerwowych = boisko: wzór koszulki i projekt kompletu (Ekstraklasa, 1. i 2. liga)");
  { const d = (globalThis as unknown as { document: Record<string, unknown> }).document; d.getElementById ??= () => null; d.querySelector ??= () => null; d.head ??= { appendChild: () => {} }; }
  await import("../naszywki-meczu/atrapaRN"); // moduły UI ławki (herb, logo ligi) sięgają po react-native
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijMeczNaZywo } = await import("../../src/engine/meczNaZywo");
  const { dobierzStroje } = await import("../../src/ui/strojeDane");
  const { kompletRezerwowego } = await import("../../src/ui/three/otoczenieNowejSceny/ludzie");
  const UP = await import("../../src/ui/mecz3d/ubiorPostaci");
  const s = await cisza(() => nowaGra("Tester"));
  const wzory = new Map<string, number>(); let pary = 0, zProjektem = 0;
  for (const poz of [1, 2, 3]) {
    const kl = Object.values(s.kluby).filter((k) => k.poziom === poz && !/\s(II|III)\b/.test(k.nazwa)).slice(0, SZYBKO ? 4 : 18);
    for (let i = 0; i < kl.length; i++) {
      const a = kl[i], b = kl[(i + 1) % kl.length]; if (a.id === b.id) continue;
      const m = await cisza(() => rozpocznijMeczNaZywo(s, a.id, b.id)); const st = dobierzStroje(a, b, "dom");
      for (const sd of ["dom", "gosc"] as const) {
        const zesp = m[sd], pole = st[sd].pole, polowy = zesp.naBoisku.find((id) => s.zawodnicy[id]?.poz !== "BR"), rez = zesp.lawka.find((id) => s.zawodnicy[id]?.poz !== "BR");
        if (!polowy || !rez) continue;
        const kontekst = (id: string, kit: { baza: string; dodatek: string; wzor?: string; spodenki?: string; getry?: string }) => ({ id, sd: (sd === "dom" ? 0 : 1) as 0 | 1, bramkarz: false, zawodnik: s.zawodnicy[id], s, m, lekka: false, hala: false, noc: false, wieczor: false,
          kit: { baza: kit.baza, dodatek: kit.dodatek, wzor: kit.wzor, spodenki: kit.spodenki ?? kit.dodatek, getry: kit.getry ?? kit.baza } });
        // boisko (MeczGrany3D.dodajPostac): opcje haka, potem wzór kompletu z doboru
        const naB = { ...(UP.opcjePostaciMeczu(kontekst(polowy, pole)) ?? {}), wzor: pole.wzor };
        // ławka (otoczenieNowejSceny/ludzie): komplet rezerwowego, strój z generatora i projekt, potem wzór kompletu
        const kb = kompletRezerwowego(st, sd, false, pole), r = UP.strojRezerwowegoMeczu(kontekst(rez, kb));
        const naL = { ...(r?.opcje ?? {}), wzor: kb.wzor };
        pary++; if (naL.projekt) zProjektem++; wzory.set(String(pole.wzor), (wzory.get(String(pole.wzor)) ?? 0) + 1);
        ok(naL.wzor === naB.wzor, `${a.nazwa}–${b.nazwa} (${sd}): wzór na ławce „${naL.wzor}” ≠ na boisku „${naB.wzor}”`);
        ok(!!naL.projekt === !!naB.projekt && (!naB.projekt || naL.projekt === naB.projekt), `${a.nazwa}–${b.nazwa} (${sd}): projekt kompletu na ławce ≠ na boisku (pasy/sponsorzy w teksturze)`);
        ok(kb.baza === pole.baza && kb.dodatek === pole.dodatek, `${a.nazwa}–${b.nazwa} (${sd}): kolory kompletu na ławce ≠ na boisku`);
      }
    }
  }
  console.log(`   ${pary} par ławka/boisko (z projektem kompletu: ${zProjektem}), wzory: ${[...wzory].map(([w, n]) => `${w} ${n}`).join(", ")}`);
  ok(pary >= (SZYBKO ? 12 : 60), `za mało par ławka/boisko: ${pary}`);
}
const BUTY_ELEG = (b: string) => ["#16181c", "#2a1d14", "#3a2a1e"].includes(b);
function koniec() {
  // 2.2.0: każda kamera TV przy boisku patrzy na murawę (obiektyw ku lokalnemu −z), nie w trybuny
  { for (const n of [2, 4, 8, 12, 16, 24]) for (const k of planSprzetuRealizacji(n, 105, 68).kamery) {
      const wx = -Math.sin(k.rotY), wz = -Math.cos(k.rotY), d = Math.hypot(k.x, k.z);
      ok((wx * -k.x + wz * -k.z) / d > 0.8, `kamera ${k.rodzaj} (${n} kamer) nie patrzy na boisko: x=${k.x} z=${k.z} rotY=${k.rotY.toFixed(2)}`);
    } }
  if (bledy.length) { console.log(`\nOSOBY: ${bledy.length} błędów na ${testy} sprawdzeń:`); for (const b of bledy.slice(0, 60)) console.log(`  ✗ ${b}`); process.exit(1); }
  console.log(`\nOSOBY${SZYBKO ? " (skrót)" : ""}: OK — ${testy} sprawdzeń, każda osoba w komplecie`); process.exit(0);
}
void main().catch((e) => { console.log("✗ wyjątek:", e?.stack ?? e); process.exit(1); });
