// AUDYT WIDOKU „STADION Z LOTU PTAKA” dla WSZYSTKICH klubów gry (wszystkie ścieżki: 16 województw + ligi centralne).
// Sprawdza dane wejściowe sceny 3D (bez WebGL — te same funkcje, których używa gra):
//   • otoczenie: dane OSM (src/data/otoczenieOsm.ts) dekodują się, plan otoczenia nie jest pustą łąką; bez OSM → generowane,
//   • trybuny: liczba rzędów realna dla pojemności (żaden „klocek” 40 rzędów na 46 m), miejsca mieszczą pojemność,
//     geometria stoi na ziemi (min Y = 0, nic nie wisi i nie wchodzi pod murawę) — dla pojemności prawdziwej/z widełek ligi
//     i po rozbudowie (×1,6),
//   • murawa: tekstury trawy (lekka i PBR) są w zasobach,
//   • pora roku/pogoda: z daty gry i generatora pogody (src/ui/three/warunkiWidoku.ts), nie z zegara telefonu.
// Wynik „przed” liczony starą logiką (kształt bez dopasowania do pojemności, śnieg „dzień % 3”, plan bez kęp drzew),
// „po” — obecną. Użycie:  npx tsx scripts/stadiony/audyt_widoku.ts [--szybko] [--json plik] [--woj nazwa]
import { writeFileSync } from "fs";
import * as THREE from "three";
import { SCIEZKI } from "../../src/data/sciezki";
import { wojKlubu } from "../../src/engine/regiony";
import { pojemnoscKlubu } from "../../src/data/pojemnosci";
import { barwyKlubu } from "../../src/data/barwy";
import { ksztaltStadionu } from "../../src/data/ksztaltyStadionow";
import { OTOCZENIE_OSM } from "../../src/data/otoczenieOsm";
import { otoczenieKlubu } from "../../src/ui/three/otoczenieDane";
import { ksztaltOgolny, ksztaltZDachami } from "../../src/ui/three/ksztaltTrybun";
import { DL, SZ, dopasujDoPojemnosci, limitRzedow, planTrybun, zbudujTrybuny, dlugoscRzedu } from "../../src/ui/three/trybuny3d";
import { zbudujPlan } from "../../src/ui/three/otoczenie/plan";
import { warunki } from "../../src/ui/three/otoczenie/pora";
import { cechyRegionu } from "../../src/ui/three/regiony3d";
import { warunkiWidokuStadionu } from "../../src/ui/three/warunkiWidoku";
import { TRAWA_TEX } from "../../src/ui/three/zasoby/trawa";
import { MUR_TRAWA_A, MUR_MAPA } from "../../src/ui/three/zasoby/murawaDane";
import { nowaGra } from "../../src/engine/swiat";
import { dataGry } from "../../src/engine/extranet";
import { lokalizacja, nrDaty, pogodaDnia, ziarnoPogody } from "../../src/engine/generatorPogody";
import type { Klub, StanGry } from "../../src/engine/types";
import type { KsztaltStadionu } from "../../src/data/ksztaltyStadionow";

// bieżnia rysuje teksturę na canvasie — w CLI wystarczy atrapa (liczymy tylko geometrię)
(globalThis as any).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => undefined, set: () => true }) }) };

const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const SZYBKO = process.argv.includes("--szybko"), WOJ = arg("--woj"), JSON_OUT = arg("--json");
const POJ_LIGI: [number, number][] = [[12000, 42000], [4000, 16000], [2500, 9000], [1200, 5000], [700, 3000], [400, 1800], [250, 1200], [150, 800], [100, 600]]; // jak engine/swiat.ts (generujStadion)

interface KlubA { nazwa: string; miasto: string; woj: string; poziom: number; sciezka: string; poj: number | undefined }
const kluby = new Map<string, KlubA>();
for (const sc of SCIEZKI) sc.ligi.forEach((l, i) => {
  for (const k of l.kluby) {
    const o = kluby.get(k.nazwa); if (o && o.poziom <= i + 1) continue;
    kluby.set(k.nazwa, { nazwa: k.nazwa, miasto: k.miasto, woj: wojKlubu({ nazwa: k.nazwa, miasto: k.miasto }) ?? "", poziom: i + 1, sciezka: sc.nazwa, poj: pojemnoscKlubu(k.nazwa) });
  }
});
const lista = [...kluby.values()].filter((k) => !WOJ || k.woj === WOJ);

// ——— stan gry do sprawdzenia pogody z daty gry ———
const s: StanGry = nowaGra("Audyt");
const dataPrzy = (kol: number) => { s.kolejka = kol; return dataGry(s); };
const kolWrzesien = (() => { for (let k = 0; k < 30; k++) if (dataPrzy(k).getMonth() === 8) return k; return 4; })();

type Blad = { typ: string; opis: string };
const wyniki: { klub: KlubA; przed: Blad[]; po: Blad[]; info: Record<string, unknown> }[] = [];
const statOsm = { osm: 0, proc: 0 };
const t0 = Date.now();
const matAtrapa = new THREE.MeshBasicMaterial();

const ocenTrybuny = (ks: KsztaltStadionu, poj: number, dopasuj: boolean, b: Blad[], etyk: string) => {
  const k = dopasuj ? dopasujDoPojemnosci(ks, poj) : ks;
  const plan = planTrybun(k, poj), lim = ks.reczny ? 40 : limitRzedow(poj); // ręczny kształt prawdziwego stadionu: rzędy wg opracowania
  const naRogi = k.narozniki && !k.bieznia ? 0.1 : 0;
  let miejsca = 0;
  for (const p of plan) {
    const t = k.trybuny[p.st]!, dwa = (t.p ?? 1) === 2;
    if (!dwa && p.n1 > lim) b.push({ typ: "trybuna_klocek", opis: `${etyk}: ${p.st} ${p.n1} rzędów na ${Math.round(dlugoscRzedu(k, p.st, p.d))} m (limit ${lim})` });
    miejsca += (p.n1 + p.n2) * dlugoscRzedu(k, p.st, p.d) * 2;
  }
  if (poj >= 150 && miejsca < poj * (1 - naRogi) * 0.8) b.push({ typ: "trybuny_za_male", opis: `${etyk}: mieszczą ~${Math.round(miejsca)} z ${poj} miejsc` });
  return k;
};

let n = 0;
for (const kl of lista) {
  n++;
  if (n % 250 === 0) console.error(`… ${n}/${lista.length} (${Math.round((Date.now() - t0) / 1000)} s)`);
  const przed: Blad[] = [], po: Blad[] = [], info: Record<string, unknown> = {};
  const [a, b] = POJ_LIGI[Math.min(kl.poziom, POJ_LIGI.length) - 1];
  // pojemność po rozbudowie (×1,6) — tylko do realnej w Polsce skali (największy stadion ~58 tys.)
  const poRozb = (x: number) => (x * 1.6 <= 45000 ? [Math.round(x * 1.6)] : []);
  const pojemnosci = kl.poj ? [kl.poj, ...poRozb(kl.poj)] : [a, b, ...poRozb(b)];
  const [kol1, kol2] = barwyKlubu(kl.nazwa);
  const ksReal = ksztaltStadionu(kl.nazwa);
  info.ksztalt = ksReal ? (ksReal.opis ?? "OSM") : "typowy";
  let strefa = { hx: DL / 2 + 20, hz: SZ / 2 + 22 };
  for (const poj of SZYBKO ? pojemnosci.slice(0, 1) : pojemnosci) {
    const klub = { nazwa: kl.nazwa, miasto: kl.miasto, woj: kl.woj, poziom: kl.poziom, pojemnosc: poj, obiekty: {} } as unknown as Klub;
    const ks = ksztaltZDachami(ksReal ?? ksztaltOgolny(klub, kol1, kol2), klub);
    if (poj < 150) continue; // ławeczki przy linii (osobna, prosta geometria)
    ocenTrybuny(ks, poj, false, przed, `${poj} miejsc`);
    ocenTrybuny(ks, poj, true, po, `${poj} miejsc`);
    // geometria: stoi na ziemi?
    const tr = zbudujTrybuny(ks, poj, matAtrapa, { lekka: true, snieg: false, kol1, kol2, y0: kl.poziom <= 3 ? 1.2 : kl.poziom >= 7 ? 0.5 : 0.9 }, 1);
    const box = new THREE.Box3().setFromObject(tr.grupa);
    if (box.min.y < -0.05) po.push({ typ: "trybuna_pod_ziemia", opis: `${poj}: min Y ${box.min.y.toFixed(2)}` });
    if (box.min.y > 0.3) po.push({ typ: "trybuna_wisi", opis: `${poj}: min Y ${box.min.y.toFixed(2)}` });
    if (box.max.y > 75) po.push({ typ: "trybuna_za_wysoka", opis: `${poj}: ${box.max.y.toFixed(0)} m` });
    if (poj === pojemnosci[0]) {
      info.wysokosc = +box.max.y.toFixed(1); info.boki = Object.keys(tr.strony).join("");
      const mx = Math.max(tr.strony.E ?? 0, tr.strony.W ?? 0), mz = Math.max(tr.strony.S ?? 0, tr.strony.N ?? 0), bz = !!ks.bieznia;
      strefa = { hx: Math.max(DL / 2 + 20, (bz ? 89.6 : DL / 2 + 6) + mx + 8), hz: Math.max(SZ / 2 + 22, (bz ? 47.9 : SZ / 2 + 6) + mz + 8) };
    }
    tr.grupa.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
  }
  // ——— otoczenie ———
  const maDane = !!(OTOCZENIE_OSM[kl.nazwa] ?? OTOCZENIE_OSM[kl.nazwa.replace(/\s+(II|III)(?=\s|$)/, "")]);
  const d = otoczenieKlubu(kl.nazwa);
  if (maDane && !d) { przed.push({ typ: "osm_uszkodzone", opis: "dane OSM nie dekodują się" }); po.push({ typ: "osm_uszkodzone", opis: "dane OSM nie dekodują się" }); }
  if (d) {
    statOsm.osm++;
    const w = warunki({ miesiac: 9 }, kl.nazwa);
    const plan = zbudujPlan({ d, strefa, klucz: kl.nazwa, w, lekka: true, region: cechyRegionu({ miasto: kl.miasto, woj: kl.woj }) });
    const R = 230, wZasiegu = (x: number, z: number) => Math.hypot(x, z) < R;
    const bud = plan.budynki.filter((q) => wZasiegu(q.o.cx, q.o.cz)).length;
    const drz = plan.drzewa.filter((q) => wZasiegu(q.x, q.z)).length, kepy = plan.stat.drzewa_kepy ?? 0;
    const drogi = plan.drogi.filter((r) => r.p.some(([x, z]) => wZasiegu(x, z))).length;
    const pola = plan.pola.length + plan.uzytki.length + plan.lasy.length;
    info.otoczenie = { bud, drz, kepy, drogi, pola };
    const pusto = (dr: number) => bud + dr + drogi * 3 + pola * 2 < 25;
    if (pusto(Math.max(0, drz - kepy))) przed.push({ typ: "otoczenie_puste", opis: `OSM: ${bud} bud., ${drz - kepy} drzew, ${drogi} dróg w ${R} m` });
    if (pusto(drz)) po.push({ typ: "otoczenie_puste", opis: `OSM: ${bud} bud., ${drz} drzew, ${drogi} dróg w ${R} m` });
  } else statOsm.proc++; // otoczenie generowane (otoczenie3d.ts: zbudujOtoczenie) — zawsze pełne
  // ——— pogoda / pora roku ———
  {
    const klub = { nazwa: kl.nazwa, miasto: kl.miasto, woj: kl.woj } as Klub;
    s.kolejka = kolWrzesien;
    const wrz = warunkiWidokuStadionu(s, klub, { teraz: new Date(2026, 11, 3, 12) });
    if (wrz.snieg) po.push({ typ: "snieg_poza_zima", opis: `śnieg przy dacie gry ${dataGry(s).toISOString().slice(0, 10)}` });
    if (wrz.zrodlo !== "gra" || wrz.miesiac !== dataGry(s).getMonth() + 1) po.push({ typ: "pora_nie_z_gry", opis: `miesiąc ${wrz.miesiac} ≠ data gry` });
    const bez = warunkiWidokuStadionu(null, klub, { teraz: new Date(2026, 11, 3, 12) });
    if (bez.snieg) po.push({ typ: "snieg_z_zegara", opis: "śnieg bez stanu gry (zegar telefonu)" });
    // stara logika: cudzy klub (bez stanu) w grudniu, dzień % 3 === 0 → śnieg wg zegara telefonu (np. 3 grudnia)
    const teraz = new Date(2026, 11, 3); const m = teraz.getMonth() + 1;
    if ((m === 12 || m <= 2) && teraz.getDate() % 3 === 0) przed.push({ typ: "snieg_z_zegara", opis: "śnieg z zegara telefonu (3 grudnia), choć w grze wrzesień" });
    // zgodność z generatorem pogody (dzień zimowy)
    const kz = (() => { for (let k = 0; k < 30; k++) if ([11, 0, 1].includes(dataPrzy(k).getMonth())) return k; return -1; })();
    if (kz >= 0) { s.kolejka = kz; const wz = warunkiWidokuStadionu(s, klub); const pd = pogodaDnia(lokalizacja(kl.miasto, kl.woj), ziarnoPogody({ ...s }), nrDaty(dataGry(s)));
      if (wz.snieg !== (pd.pokrywa >= 2 || (pd.swiezySnieg >= 1 && (pd.rodzaj === "snieg" || pd.rodzaj === "sniezyca")))) po.push({ typ: "pogoda_niezgodna", opis: "śnieg w widoku ≠ generator pogody" }); }
  }
  wyniki.push({ klub: kl, przed, po, info });
}
// ——— murawa (zasoby wspólne dla wszystkich klubów) ———
const murawaOk = TRAWA_TEX.length > 5000 && MUR_TRAWA_A.length > 5000 && MUR_MAPA.length > 5000;

// ——— raport ———
const zlicz = (k: "przed" | "po") => { const typy: Record<string, number> = {}; let zle = 0; for (const w of wyniki) { if (w[k].length) zle++; for (const t of new Set(w[k].map((b) => b.typ))) typy[t] = (typy[t] ?? 0) + 1; } return { zle, typy }; };
const P = zlicz("przed"), T = zlicz("po");
const wgWoj = new Map<string, { n: number; przed: number; po: number }>();
for (const w of wyniki) { const k = w.klub.poziom <= 4 && !w.klub.woj ? "ligi centralne" : w.klub.woj || "?"; const e = wgWoj.get(k) ?? { n: 0, przed: 0, po: 0 }; e.n++; if (w.przed.length) e.przed++; if (w.po.length) e.po++; wgWoj.set(k, e); }
console.log(`AUDYT WIDOKU Z LOTU PTAKA — ${wyniki.length} klubów (${Math.round((Date.now() - t0) / 1000)} s); otoczenie OSM: ${statOsm.osm}, generowane: ${statOsm.proc}; murawa (tekstury): ${murawaOk ? "OK" : "BRAK"}`);
console.log(`PRZED: ${P.zle} klubów z błędami`, P.typy);
console.log(`PO:    ${T.zle} klubów z błędami`, T.typy);
console.log("\nWg województw (klubów / z błędem przed / po):");
for (const [k, e] of [...wgWoj.entries()].sort()) console.log(`  ${k.padEnd(22)} ${String(e.n).padStart(4)}  ${String(e.przed).padStart(4)}  ${String(e.po).padStart(4)}`);
const pokaz = wyniki.filter((w) => w.po.length).slice(0, 40);
if (pokaz.length) { console.log("\nKluby z błędami PO (do 40):"); for (const w of pokaz) console.log(`  ${w.klub.nazwa} [${w.klub.woj || "centr."}, poz. ${w.klub.poziom}]: ${w.po.map((b) => b.opis).join("; ")}`); }
const przyk = wyniki.filter((w) => w.przed.some((b) => b.typ === "trybuna_klocek")).slice(0, 12);
if (przyk.length) { console.log("\nPrzykłady „klocków” PRZED:"); for (const w of przyk) console.log(`  ${w.klub.nazwa}: ${w.przed.filter((b) => b.typ === "trybuna_klocek").map((b) => b.opis)[0]}`); }
if (JSON_OUT) writeFileSync(JSON_OUT, JSON.stringify(wyniki.map((w) => ({ nazwa: w.klub.nazwa, woj: w.klub.woj, poziom: w.klub.poziom, poj: w.klub.poj, przed: w.przed, po: w.po, info: w.info }))));
if (!murawaOk || T.zle) process.exitCode = 1;
