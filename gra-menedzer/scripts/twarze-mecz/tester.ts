// Twarze w meczu — tester CLI (bez WebGL): kilka sezonów Ekstraklasy, III ligi i klasy B.
//  1. spójność portret ↔ model meczowy: dla każdego zawodnika kadr parametry twarzy portretu (jak Twarz.tsx → TwarzZawodnika)
//     i modelu meczowego (zawodnik3d.wyglad3D) są identyczne (DNA, karnacja, włosy, zarost, fryzura, wiek, kształt) — po każdym sezonie;
//  2. czytelność emocji: każda emocja meczowa po rzucie na 12 morfów modelu + farbę skóry różni się od pozostałych (minimalna
//     odległość wektorów) dla każdego stylu mimiki z kadr (intensywność, asymetria) — także u „pokerowych twarzy”;
//  3. mruganie: tempo w normie (8–30/min), wpatrzenie przed karnym rzadsze, zmęczenie częstsze; wzrok: sakkady i śledzenie;
//  4. LOD: progi w pikselach dla kamer meczu (TV 18–40°, zbliżenie 28°), histereza bez migotania.
//   npx tsx scripts/twarze-mecz/tester.ts [--sezony 2] [--swiaty E,III,B]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { dnaOsoby, zapewnijDna } from "../../src/engine/dna";
import { morfyMimiki, parametryTwarzy, type OsobaTwarzy, type ParametryTwarzy } from "../../src/ui/three/twarzParametry";
import { wyglad3D } from "../../src/ui/three/zawodnik3d";
import { EMOCJE_MECZU, krokMrugania, krokWzroku, nowyMruganie, nowyWzrok, pikseleGlowy, poziomLod, rzutMimiki, MORFY_MIMIKI_MODELU, type LodTwarzy } from "../../src/ui/three/twarzMeczu/emocjeMeczu";
import type { StanGry, Zawodnik } from "../../src/engine/types";
import { ODL_MIN_TWARZY } from "../../src/ui/three/twarzMeczu/zblizeniaTwarzy";

const argv = process.argv.slice(2);
const opc = (n: string, d: string) => { const i = argv.indexOf(n); return i >= 0 ? argv[i + 1] : d; };
const SEZONY = Number(opc("--sezony", "2"));
const SWIATY = opc("--swiaty", "E,III,B").split(",");
const cisza = <T>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
let bledy = 0, uwagi = 0;
const blad = (t: string) => { bledy++; if (bledy <= 25) console.log("  ✗ " + t); };
const uwaga = (t: string) => { uwagi++; if (uwagi <= 10) console.log("  ! " + t); };

/** Osoba portretu zawodnika — dokładnie jak TwarzZawodnika (ui/Twarz.tsx), bez nastroju (model meczowy ma minę z emocji). */
const osobaPortretu = (z: Zawodnik): OsobaTwarzy => ({ dna: z.dna ?? dnaOsoby("zawodnik", z.id), seed: z.imie + z.nazwisko, wiek: z.wiek, kraj: z.kraj, cechy: z.twarz,
  rola: z.poz === "BR" ? "bramkarz" : z.wiek < 19 ? "junior" : "zawodnik", realna: !!z.realny });
const POLA: (keyof ParametryTwarzy)[] = ["plec", "fryzura3d", "skora", "wlosy", "siwizna", "fryzura", "dlugosc", "zakola", "lysina", "zarost", "zarostDl", "oczy", "brwiGrub", "okulary", "tatuaze", "pieprzyki", "blizna", "piegi"];
function porownaj(a: ParametryTwarzy, b: ParametryTwarzy): string | null {
  for (const k of POLA) if (JSON.stringify(a[k]) !== JSON.stringify(b[k])) return `${String(k)}: portret ${JSON.stringify(a[k])} ≠ mecz ${JSON.stringify(b[k])}`;
  if (Math.abs(a.wiek - b.wiek) > 0.01) return `wiek ${a.wiek} ≠ ${b.wiek}`;
  for (const m of ["nos_dl", "szczeka", "broda_wysun", "kosci_pol", "glowa_szer", "tusza", "stary", "afryka", "azja"]) if (Math.abs((a.morfy[m] ?? 0) - (b.morfy[m] ?? 0)) > 1e-6) return `morf ${m}`;
  return null;
}

// ——— 1. spójność w kilku sezonach ———
for (const sw of SWIATY) {
  ustawZiarno(910 + sw.length);
  const s: StanGry = cisza(() => nowaGra("Tester twarzy meczowych"));
  const lg = sw === "E" ? s.ligi.find((l) => l.poziom === 1)! : sw === "III" ? s.ligi.find((l) => l.poziom === 4)!
    : (s.ligi.find((l) => /klasa b/i.test(l.nazwa)) ?? [...s.ligi].sort((a, b) => b.poziom - a.poziom)[0]);
  cisza(() => rozpocznijKariere(s, lg.kluby[1]));
  let spr = 0, nies = 0, juniorow = 0; const t0 = performance.now();
  const kontrola = () => {
    const kluby = new Set(s.ligi.find((l) => l.id === lg.id)?.kluby ?? lg.kluby);
    for (const z of Object.values(s.zawodnicy)) {
      if (!z.klubId || !kluby.has(z.klubId)) continue;
      const w = wyglad3D(z, { poziom: lg.poziom }); if (!w.twarzOs) { blad(`${z.imie} ${z.nazwisko}: brak twarzy modelu meczowego`); continue; }
      spr++; if (z.wiek < 19) juniorow++;
      const e = porownaj(parametryTwarzy(osobaPortretu(z)), parametryTwarzy(w.twarzOs));
      if (e) { nies++; if (nies <= 5) blad(`${lg.nazwa}: ${z.imie} ${z.nazwisko} (${z.wiek} l., ${z.poz}) — portret ≠ model meczowy: ${e}`); }
    }
  };
  kontrola();
  for (let sz = 0; sz < SEZONY; sz++) {
    let n = 0; while (!s.koniecSezonu && n++ < 800) { s.zarzad = Math.max(s.zarzad, 70); s.zwolniony = false; cisza(() => dalejDzien(s)); }
    cisza(() => { nowySezon(s); zapewnijDna(s); }); kontrola();
  }
  console.log(`── ${lg.nazwa} (poziom ${lg.poziom}), ${SEZONY} sez. (${((performance.now() - t0) / 1000).toFixed(0)} s): sprawdzeń portret↔mecz ${spr} (w tym juniorów < 19 l.: ${juniorow}), niespójnych ${nies}`);
}

// ——— 2. czytelność emocji (style mimiki z prawdziwych twarzy) ———
{
  const style = Array.from({ length: 400 }, (_, i) => parametryTwarzy({ dna: dnaOsoby("zawodnik", "mimika-" + i), seed: "M" + i, wiek: 18 + (i % 20), kraj: "Polska", rola: "zawodnik" }).mimika);
  const nazwy = Object.keys(EMOCJE_MECZU).filter((n) => n !== "neutralna" && n !== "porazka" && n !== "zlosc");
  let minD = 9, para = "", sumaD = 0, ile = 0;
  const wektor = (st: typeof style[0], n: string) => { const w = morfyMimiki(st, EMOCJE_MECZU[n]); const sk = rzutMimiki(w, 1); const e = EMOCJE_MECZU[n];
    return [...MORFY_MIMIKI_MODELU.map((k) => w[k] ?? 0), sk.czolo, sk.lwia, sk.kurze, sk.bruzdy, sk.mruz, sk.szer, (e.bol ?? 0), (e.wzrokDol ?? 0) * 0.6, (e.rumieniec ?? 0) * 0.5]; };
  for (const st of style) {
    const v = nazwy.map((n) => wektor(st, n));
    for (let a = 0; a < v.length; a++) for (let b = a + 1; b < v.length; b++) {
      const d = Math.hypot(...v[a].map((x, i) => x - v[b][i])); sumaD += d; ile++;
      if (d < minD) { minD = d; para = `${nazwy[a]} ↔ ${nazwy[b]} (intensywność ${st.intensywnosc.toFixed(2)})`; }
    }
  }
  console.log(`── czytelność ${nazwy.length} emocji × ${style.length} stylów mimiki: min. odległość ${minD.toFixed(3)} (${para}), średnia ${(sumaD / ile).toFixed(3)}`);
  if (minD < 0.2) blad(`emocje zlewają się: ${para} — odległość ${minD.toFixed(3)}`);
  // radość mruży oczy, ból zaciska, złość marszczy (składowe, których model nie ma w morfach — muszą trafić na skórę)
  const st0 = style[0];
  const r = rzutMimiki(morfyMimiki(st0, EMOCJE_MECZU.gol), 1), z = rzutMimiki(morfyMimiki(st0, EMOCJE_MECZU.kartka), 1), sk = rzutMimiki(morfyMimiki(st0, EMOCJE_MECZU.skupienie), 1);
  if (r.mruz < 0.3 || r.kurze < 0.3) blad(`gol: brak mrużenia oczu (mruz ${r.mruz.toFixed(2)}, kurze ${r.kurze.toFixed(2)})`);
  if (z.lwia < 0.4) blad(`kartka: brak lwiej zmarszczki (${z.lwia.toFixed(2)})`);
  if (sk.mruz < 0.15) blad(`skupienie: brak zmrużenia (${sk.mruz.toFixed(2)})`);
}

// ——— 3. mruganie i wzrok ———
{
  const mrugNaMin = (tempo: number, e: Parameters<typeof krokMrugania>[3], ziarno: number) => {
    const m = nowyMruganie(ziarno); let n = 0, pop = 0; const dt = 1 / 60;
    for (let t = 0; t < 600; t += dt) { const z = krokMrugania(m, dt, tempo, e); if (z > 0.95 && pop <= 0.95) n++; pop = z; }
    return n / 10;
  };
  const sp = mrugNaMin(17, {}, 0.31), kar = mrugNaMin(17, { wpatrzenie: 1 }, 0.31), zm = mrugNaMin(17, { zmeczenie: 1 }, 0.31);
  console.log(`── mruganie (osoba 17/min): spokój ${sp.toFixed(1)}/min, przed karnym ${kar.toFixed(1)}/min, zmęczenie ${zm.toFixed(1)}/min`);
  if (sp < 8 || sp > 30) blad(`mruganie w spokoju poza normą: ${sp}`);
  if (!(kar < sp * 0.7)) blad(`wpatrzenie przed karnym nie zmniejsza mrugania (${kar} vs ${sp})`);
  if (!(zm > sp * 1.2)) blad(`zmęczenie nie zwiększa mrugania (${zm} vs ${sp})`);
  // wzrok: piłka przelatuje z lewa na prawo — oczy nadążają (błąd < 0,05 rad po 0,3 s), skok > 0,3 rad to sakkada (szybko)
  const w = nowyWzrok(0.5); let maxBlad = 0;
  for (let t = 0; t < 3; t += 1 / 60) { const yaw = -0.4 + 0.8 * (t / 3); krokWzroku(w, 1 / 60, { yaw, pitch: -0.1 }, {}); if (t > 0.3) maxBlad = Math.max(maxBlad, Math.abs(w.yaw - yaw)); }
  const w2 = nowyWzrok(0.5); krokWzroku(w2, 1 / 60, { yaw: 0, pitch: 0 }, {}); let tSak = 0; for (; tSak < 1 && Math.abs(w2.yaw - 0.45) > 0.05; tSak += 1 / 60) krokWzroku(w2, 1 / 60, { yaw: 0.45, pitch: 0 }, {});
  console.log(`── wzrok: śledzenie piłki — maks. błąd ${maxBlad.toFixed(3)} rad; sakkada 0,45 rad w ${(tSak * 1000).toFixed(0)} ms`);
  if (maxBlad > 0.08) blad(`oczy nie nadążają za piłką (${maxBlad.toFixed(3)} rad)`);
  if (tSak > 0.12) blad(`sakkada za wolna (${(tSak * 1000).toFixed(0)} ms)`);
}

// ——— 4. LOD ———
{
  const H = 844 * 2; // iPhone pion @2x (kanwa meczu bywa niższa — progi z histerezą)
  const przyp: [string, number, number][] = [["kamera TV (46 m, 18°)", 46, 18], ["TV zbliżenie operatora (30 m, 12°)", 30, 12], ["kamera przy akcji (11 m, 34°)", 11, 34], ["przebitka trenera (3 m, 34°)", 3.3, 34], [`półzbliżenie twarzy w meczu (${ODL_MIN_TWARZY} m, 28°)`, ODL_MIN_TWARZY, 28]];
  for (const [n, d, f] of przyp) console.log(`── LOD ${n}: głowa ${pikseleGlowy(d, f, H).toFixed(0)} px → poziom ${poziomLod(pikseleGlowy(d, f, H), 0)}`);
  if (poziomLod(pikseleGlowy(46, 18, H), 0) !== 0) blad("plan ogólny TV nie jest tani (LOD ≠ 0)");
  if (poziomLod(pikseleGlowy(ODL_MIN_TWARZY, 28, H), 0) !== 2) blad("półzbliżenie twarzy bez pełnego detalu (LOD ≠ 2)");
  if (ODL_MIN_TWARZY < 2.5) blad(`kamera twarzy bliżej niż 2,5 m (${ODL_MIN_TWARZY} m) — model meczowy z bliska gorszy niż portret (arkusz_osoby)`);
  // histereza: odległość drgająca wokół progu nie zmienia poziomu co klatkę
  let l: LodTwarzy = 1, zmian = 0; for (let i = 0; i < 200; i++) { const px = 90 + Math.sin(i) * 9; const n2 = poziomLod(px, l); if (n2 !== l) zmian++; l = n2; }
  if (zmian > 2) blad(`LOD migocze przy progu (${zmian} zmian)`); else console.log(`── LOD: histereza OK (${zmian} zmian przy drganiu ±10% wokół progu)`);
}

console.log(`\nWYNIK: ${bledy ? `${bledy} błędów` : "OK"}${uwagi ? `, ${uwagi} uwag` : ""}`);
void uwaga;
process.exit(bledy ? 1 : 0);
