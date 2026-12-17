// Tester paczki P9 „3D wszędzie + żywe rozmowy + ocalone moduły” (łatka 2.1.6):
//   A. Ocalone moduły (pkt 43) — zespoły sędziowskie UEFA wpięte w obsadę, rejestr strojów i testery, odrzucone duplikaty
//   B. 3D wszędzie (pkt 61) — jedna fabryka (uruchomScene → WebGPU/WebGL), prerender (kadr sceny), statyczny kadr bez WebGL,
//      bateria i widoczność, placeholdery leniwych scen z kadrem
//   C. Żywe konferencje i rozmowy — jeden moduł (rozmowaZywa): głos→usta, mimika wg odpowiedzi, mruganie i oddech na frazach,
//      ścianka sponsorów z logotypami naszych marek, prezentacja z życiem postaci
//   D. Dokumentacja — docs/CO_NOWEGO_P9.txt
//   npx tsx scripts/paczka-p9/tester.ts
import "../testy-gry/srodowisko"; // MUSI być pierwsze (zaślepki react-native / AsyncStorage)
import fs from "node:fs"; import path from "node:path";
import * as THREE from "three";

const GRA = path.resolve(__dirname, "../..");
const czytaj = (rel: string) => fs.readFileSync(path.join(GRA, rel), "utf8");
const istnieje = (rel: string) => fs.existsSync(path.join(GRA, rel));
const bledy: string[] = []; let n = 0;
const ok = (w: boolean, opis: string) => { n++; if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };

// ——— A. Ocalone moduły ———
async function czescA() {
  console.log("\nA. Ocalone moduły (gałąź ocalenie-nieśledzone)");
  for (const f of ["src/data/sedziowieUefaZespoly.ts", "src/data/strojeWeryfikacja.ts", "scripts/sedziowie/zrodla/surowe/uefa_zespoly.json", "scripts/stroje-komplet/tester.ts",
    "scripts/stroje-komplet/nadruki.ts", "scripts/zgodnosc-zapisow/uruchom.ts", "scripts/zgodnosc-zapisow/nowy.ts", "scripts/zgodnosc-zapisow/stary.ts", "scripts/wydajnosc/bramka.mjs",
    "scripts/wydajnosc/przegladarka3.mjs", "scripts/wydajnosc/buduj.sh", "scripts/stroje3d/mecz.mjs", "scripts/stadiony-dane/przyblizone.py"]) ok(istnieje(f), `ocalony: ${f}`);
  for (const f of ["src/fp.html", "src/ui/three/oprawaStadionu/index.ts", "src/engine/oprawaStadionu/typy.ts", "scripts/oprawa-stadionu/tester.ts", "assets/herby/obce/sdb-133878.png"])
    ok(!istnieje(f), `odrzucony (zdublowany/przestarzały): ${f}`);
  for (const f of ["scripts/stroje-komplet/tester.ts", "scripts/stroje-komplet/nadruki.ts"]) ok(/void \(async \(\) =>/.test(czytaj(f)), `${path.basename(f)}: bez top-level await (uruchamia się przez tsx)`);
  const u = await import("../../src/engine/generatorSedziow/uefa");
  await u.wczytajSedziowUefa();
  ok(u.zespolyUefaWczytane(), "zespoły UEFA wczytane leniwie razem z listami");
  const { ZESPOLY_UEFA, PULE_UEFA } = await import("../../src/data/sedziowieUefaZespoly");
  const { SEDZIOWIE_UEFA } = await import("../../src/data/sedziowieUefa");
  const lista = new Set(SEDZIOWIE_UEFA.map((x) => `${x.imie}|${x.nazwisko}|${x.kraj}`));
  const kl = Object.keys(ZESPOLY_UEFA);
  ok(kl.length >= 250 && kl.every((k) => lista.has(k)), `zespoły: ${kl.length} sędziów, każdy z listy UEFA 2026/27`);
  ok(Object.keys(PULE_UEFA).length >= 50, `pule ról wg federacji: ${Object.keys(PULE_UEFA).length}`);
  // obsada: prawdziwy zespół sędziego (najczęstszy asystent z obsad), jedna federacja, neutralność
  const klucz = kl.find((k) => k.endsWith("|BEL"))!; const [im, nz] = klucz.split("|");
  let trafiony = false, gen = 0, os = 0, zla = 0;
  for (let i = 0; i < 300; i++) {
    const dom = i % 2 ? "Polska" : "Anglia", gosc = "Niemcy";
    const o = u.obsadaUefa({ rozgrywki: (["LM", "LE", "LK"] as const)[i % 3], etap: ["Faza ligowa", "1/8 finału", "2. runda eliminacji", "FINAŁ"][i % 4], krajDom: dom, krajGosc: gosc, klucz: `t9:${i}` })!;
    const czl = [o.glowny, ...o.asystenci, o.czwarty, o.varSedzia, o.avarSedzia].filter(Boolean) as typeof o.glowny[];
    for (const x of czl) { os++; if (!x.real) gen++; if (x.kraj !== o.kraj || x.kraj === dom || x.kraj === gosc) zla++; }
    if (o.glowny.imie === im && o.glowny.nazwisko === nz) { const z = ZESPOLY_UEFA[klucz]; trafiony = o.asystenci.some((a) => z.as.some((w) => w.includes(`|${a.nazwisko}|`))); }
  }
  ok(gen / os < 0.05, `obsady UEFA: osoby prawdziwe ${os - gen}/${os} (dawniej asystenci spoza MŚ 2026 — „gen.”)`);
  ok(zla === 0, "zespół z jednej federacji (sędzia, asystenci, 4., VAR, AVAR) i neutralny wobec drużyn");
  ok(trafiony || !kl.length, `sędzia ${im} ${nz}: asystenci z jego prawdziwego zespołu`);
  ok(/zZespolu\("as"/.test(czytaj("src/engine/generatorSedziow/uefa.ts")) && /if \(x\.kod !== g\.kraj\) continue/.test(czytaj("src/engine/generatorSedziow/uefa.ts")), "obsadaUefa: zespół → pula federacji → dotychczasowe źródła (kolejność)");
  ok(!/uefa\.com|thesportsdb|footyheadlines/i.test(czytaj("src/engine/generatorSedziow/uefa.ts").split("\n").filter((l) => !/^\s*(\/\/|\*|\/\*\*)/.test(l)).join("\n")), "źródła danych tylko w komentarzach (nie w tekstach gry)");
}

// ——— B. 3D wszędzie ———
async function czescB() {
  console.log("\nB. 3D wszędzie — fabryka WebGPU/WebGL, prerender, bez WebGL");
  const sz = czytaj("src/ui/three/renderer/scenaZywa.ts");
  ok(/await utworzRenderer\(/.test(sz) && /zywyRenderer\(u\)/.test(sz) && /naZmianePlotna/.test(sz), "scenaZywa: renderer z fabryki, pośrednik bieżącego renderera (przejście WebGPU → WebGL w trakcie)");
  ok(/IntersectionObserver/.test(sz) && /document\.hidden/.test(sz) && /getBattery/.test(sz) && /1000 \/ 20/.test(sz), "scenaZywa: pauza poza ekranem i w tle, limit klatek przy oszczędzaniu baterii");
  ok(/zapiszKadrSceny\(u\.domElement/.test(sz) && /backgroundImage/.test(sz) && /opacity/.test(sz), "scenaZywa: prerender — kadr w ramce do pierwszej klatki, przenikanie, zapis kadru");
  const SCENY: [string, string][] = [["src/ui/three/Konferencja3D.tsx", "konferencja"], ["src/ui/three/Rozmowa3D.tsx", "rozmowa"], ["src/ui/three/Szatnia3D.tsx", "szatnia"],
    ["src/ui/three/Prezentacja3D.tsx", "prezentacja"], ["src/ui/menu/BiuroTrenera3D.tsx", "menu-biuro"]];
  for (const [f, nazwa] of SCENY) {
    const t = czytaj(f);
    ok(new RegExp(`uruchomScene\\(el, \\{ nazwa: "${nazwa}"`).test(t) && !/new THREE\.WebGLRenderer\(/.test(t) && !/podepnijDiagnostyke\(/.test(t), `${path.basename(f)}: renderer z fabryki (WebGPU/WebGL), bez własnego WebGLRenderer`);
    ok(/sz\.klatka\(|sz\.poKlatce\(/.test(t) && !/renderer\.render\(/.test(t), `${path.basename(f)}: rysowanie przez fabrykę (zgodność WebGPU, awarie, kadr)`);
    ok(/kluczKadruSceny\(/.test(t) && (/KadrSceny klucz=\{klKadru\}.*statyczny/.test(t) || /TloMenuZKadru klucz=\{klKadru\}/.test(t)), `${path.basename(f)}: bez WebGL — statyczny kadr sceny zamiast pustej ramki`);
  }
  ok(/EffectComposer\(/.test(czytaj("src/ui/three/Konferencja3D.tsx")) && /tylkoWebGL: zComposerem \|\| lekka/.test(czytaj("src/ui/three/Konferencja3D.tsx")), "konferencja: post-processing tylko na WebGL (bez próby WebGPU, gdy jest composer)");
  ok(!/postprocessing\/EffectComposer/.test(czytaj("src/ui/three/Szatnia3D.tsx")) && !/postprocessing\/EffectComposer/.test(czytaj("src/ui/three/Rozmowa3D.tsx")), "szatnia i rozmowa: bez zbędnego EffectComposer (WebGPU możliwe)");
  const tw = czytaj("src/ui/leniwe/trojwymiar.tsx");
  for (const k of ["szatnia", "prezentacja", "konferencja", "rozmowa", "menu-biuro"]) ok(new RegExp(`kluczKadruSceny\\((p\\.przerwa \\? "szatnia-przerwa" : )?"${k}"`).test(tw), `leniwa scena „${k}”: do wczytania three.js widać kadr sceny`);
  ok(/zapiszKadrSceny\(renderer\.domElement, klKadru\)/.test(czytaj("src/ui/three/Stadion3DWidok.tsx")), "stadion klubu: kadr zapisywany i pokazywany przed pierwszą klatką");
  const kt = czytaj("src/ui/leniwe/kadrTla.tsx");
  ok(/MAKS_KADROW = 12/.test(kt) && /idx\.shift\(\)/.test(kt) && /export function KadrSceny/.test(kt) && !/from "three"/.test(kt), "kadry scen: localStorage z limitem (najstarsze usuwane), komponent bez three.js (paczka startowa)");
  // bateria: wybór gracza (dz_bateria=1) albo Battery Status API (≤ 20% bez ładowania); moduł z three/react-native — sprawdzenie źródła
  ok(/getItem\("dz_bateria"\) === "1"/.test(sz) && /!b\.charging && b\.level <= 0\.2/.test(sz), "oszczędzanie baterii: wybór gracza albo ≤ 20% bez ładowania");
}

// ——— C. Żywe rozmowy ———
async function czescC() {
  console.log("\nC. Konferencje i rozmowy — jeden moduł, głos, mimika, mruganie");
  const { emocjaRozmowy, nastrojZReakcji, podepnijMowcow, temperament } = await import("../../src/ui/three/zywePostacie/rozmowaZywa");
  const { zycie, krokZycia } = await import("../../src/ui/three/zywePostacie/zycie3d");
  const { nadajMowe } = await import("../../src/ui/three/zywePostacie/sygnalMowy");
  const { Mowca } = await import("../../src/ui/three/zywePostacie/mowa3d");
  ok(emocjaRozmowy({ emo: nastrojZReakcji(1) }) === "radosc" && emocjaRozmowy({ emo: nastrojZReakcji(-1) }) === "kartka" && emocjaRozmowy({ emo: nastrojZReakcji(-1), sluchacz: true }) === "zdziwienie", "mimika z odpowiedzi: przychylna → radość, kontrowersyjna → złość (słuchacz — zdziwienie)");
  ok(emocjaRozmowy({ porazka: true }) === "porazka" && emocjaRozmowy({ porazka: true, mowi: true }) === "skupienie" && emocjaRozmowy({ unik: true }) === "skupienie" && emocjaRozmowy({ mina: "zdziwienie", emo: 1 }) === "zdziwienie", "po porażce przygaszony, mówiąc — skupiony, unik, etykieta generatora ma pierwszeństwo");
  ok(temperament(7) === temperament(7) && temperament(0) >= 0.85 && temperament(34) <= 1.2, "temperament z DNA: stały dla osoby (siła gestów i ust)");
  // mówca: granice fraz
  const m = new Mowca(); m.start("Dobrze, grali dobrze. Dziękuję.", 1, 0);
  let fr = 0; for (let t = 0; t < 4000; t += 16) { m.klatka(t); fr = m.frazy; }
  ok(fr >= 2, `mowa: granice fraz wykryte (przecinek, kropki: ${fr})`);
  // życie: mrugnięcie na granicy frazy (postać proceduralna z twarzą)
  let mrug = 0; const g = new THREE.Group(), tulow = new THREE.Group(); g.add(tulow);
  const p = { g, tulow, faza: 1.3, rig: null, twarzM: { mrugnij: () => { mrug++; }, ustawMowe: () => {} } } as unknown as Parameters<typeof zycie>[0];
  const z = zycie(p, 1);
  // podpięcie mówców: start dla trenera przerywa zawodnika
  const z2 = zycie({ ...(p as object), g: new THREE.Group(), tulow: new THREE.Group() } as unknown as Parameters<typeof zycie>[0], 1);
  z2.mowca.start("Ja też mówię.", 1, 0);
  const wyp = podepnijMowcow((e) => (e.rola === "trener" ? z : e.rola === "zawodnik" ? z2 : null), () => [z, z2]);
  nadajMowe({ typ: "start", rola: "trener", tekst: "Jestem zadowolony, ale. Mogło być lepiej.", tempo: 1, dzwiek: false, t: 0 });
  ok(!!z.mowca && !z2.mowca.mowi && z2.mowca.klatka(10).szczeka === 0, "sygnał mowy: mówiący zaczyna, rozmówca milknie (jeden moduł dla konferencji i rozmów)");
  for (let t = 0; t < 5000; t += 16) krokZycia(z, 0.016, t / 1000, t);
  ok(mrug >= 2, `mruganie na granicach fraz (${mrug}) i oddech — jak żywy mówca`);
  wyp();
  nadajMowe({ typ: "start", rola: "zawodnik", tekst: "Po wypisaniu.", tempo: 1, dzwiek: false, t: 0 });
  ok(!z2.mowca.mowi || z2.mowca.klatka(0).szczeka === 0, "wypisanie ze sceny: zdarzenia mowy nie trafiają do zwolnionych postaci");
  // użycie w scenach
  const kf = czytaj("src/ui/three/Konferencja3D.tsx"), rz = czytaj("src/ui/three/Rozmowa3D.tsx"), pr = czytaj("src/ui/three/Prezentacja3D.tsx");
  ok(/podepnijMowcow\(/.test(kf) && /podepnijMowcow\(/.test(rz) && /podepnijMowcow\(/.test(pr), "konferencja, rozmowa i prezentacja: ten sam moduł mówców");
  ok((kf.match(/emocjaRozmowy\(/g) ?? []).length >= 3 && (rz.match(/emocjaRozmowy\(/g) ?? []).length >= 2, "konferencja i rozmowa: ta sama tabela mimiki (trener, rzecznik, sala, zawodnik)");
  ok(/krokZycia\(x, dt, t, n\)/.test(pr) && /x\.cel = mowca && mowca !== x \? _gl : _ob/.test(pr), "prezentacja: wzrok na mówiącego lub w obiektywy, usta w rytm głosu");
  ok(/export function scianka/.test(kf) && /uriLogo\(m\)/.test(kf) && /sciankaSponsorow\(klub/.test(pr), "ścianka sponsorów: logotypy naszych marek (konferencja i prezentacja — ta sama ścianka)");
  const zy = czytaj("src/ui/three/zywePostacie/zycie3d.ts");
  ok(/twarzM\?\.mrugnij\(\)/.test(zy) && /z\.oddech/.test(zy), "życie postaci: mrugnięcie i oddech na frazach (wszystkie sceny z krokZycia)");
  ok(/dna: dnaTreneraGracza\(s\), wiek: wiekTreneraGracza\(s\)/.test(czytaj("src/ui/Konferencja.tsx")) && /kto: k\.dziennikarz \?/.test(czytaj("src/ui/Konferencja.tsx")), "głos: trener z DNA i wiekiem (jak wygląd), dziennikarz — własny stały głos osoby");
}

function czescD() {
  console.log("\nD. Dokumentacja");
  ok(istnieje("docs/CO_NOWEGO_P9.txt") && czytaj("docs/CO_NOWEGO_P9.txt").split("\n").filter((l) => l.trim()).length <= 12, "docs/CO_NOWEGO_P9.txt (zdania dla gracza, ≤ 10)");
}

async function main() {
  await czescA(); await czescB(); await czescC(); czescD();
  if (bledy.length) { console.log(`\nBŁĘDY (${bledy.length}/${n}):\n  ${bledy.join("\n  ")}`); process.exit(1); }
  console.log(`\nOK — paczka P9: ${n} sprawdzeń`); process.exit(0);
}
void main();
