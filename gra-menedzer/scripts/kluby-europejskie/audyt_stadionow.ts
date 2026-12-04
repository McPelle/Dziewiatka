// AUDYT STADIONÓW 3D klubów pucharowych 2026/27 (232 kluby) — dane wejściowe sceny meczu 3D bez WebGL, tymi samymi
// funkcjami, których używa gra (jak scripts/stadiony/audyt_widoku.ts dla polskich klubów):
//   • otoczenie: nazwa klubu-gościa w grze (polska i UEFA) → otoczenieZagraniczne → dane TEGO klubu (nie cudze przez luźne
//     dopasowanie nazw), dekodowanie, plan otoczenia (zbudujPlan) nie jest pustą łąką, boisko z OSM w środku sceny;
//   • polskie kluby: żaden klub świata gry bez własnego OSM nie dostaje otoczenia klubu zagranicznego (przeciek dopasowania);
//   • trybuny: kształt ogólny gry dla PRAWDZIWEJ pojemności (dopasujDoPojemnosci) mieści pojemność, stoi na ziemi, nie jest
//     „klockiem” ani wieżą.
//   npx tsx scripts/kluby-europejskie/audyt_stadionow.ts [--lista] [--json plik]
import "../testy-gry/srodowisko";
import { writeFileSync } from "fs";
import * as THREE from "three";
import { SCIEZKI } from "../../src/data/sciezki";
import { OTOCZENIE_OSM } from "../../src/data/otoczenieOsm";
import { ALIASY_DANYCH, klubyEuropejskie } from "../../src/data/kluby-europejskie";
import { SZCZEGOLY } from "../../src/data/kluby-europejskie/szczegoly";
import { OTOCZENIE_EURO } from "../../src/data/kluby-europejskie/otoczenie";
import { otoczenieZagraniczne, przygotujOtoczenieZagraniczne } from "../../src/ui/three/otoczenieZagraniczne";
import { otoczenieKlubu } from "../../src/ui/three/otoczenieDane";
import { ksztaltStadionu } from "../../src/data/ksztaltyStadionow";
import { ksztaltOgolny, ksztaltZDachami } from "../../src/ui/three/ksztaltTrybun";
import { DL, SZ, dlugoscRzedu, dopasujDoPojemnosci, limitRzedow, planTrybun, zbudujTrybuny } from "../../src/ui/three/trybuny3d";
import { zbudujPlan } from "../../src/ui/three/otoczenie/plan";
import { warunki } from "../../src/ui/three/otoczenie/pora";
import { cechyRegionu } from "../../src/ui/three/regiony3d";
import type { Klub } from "../../src/engine/types";

(globalThis as any).document ??= { createElement: () => ({ width: 0, height: 0, getContext: () => new Proxy({}, { get: () => () => undefined, set: () => true }) }) };
const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const LISTA = process.argv.includes("--lista");

(async () => {
  await przygotujOtoczenieZagraniczne();
  const ids = new Set(Object.keys(SZCZEGOLY));
  const kluby = klubyEuropejskie().filter((k) => ids.has(k.id) || ids.has(ALIASY_DANYCH[k.id] ?? ""));
  const mat = new THREE.MeshBasicMaterial();
  const bledy: { id: string; nazwa: string; typ: string; opis: string }[] = [];
  const wiersze: Record<string, unknown>[] = [];
  const st = { osm: 0, bezOsm: 0, wSrodku: 0, pelne: 0 };
  for (const k of kluby) {
    const id = ids.has(k.id) ? k.id : ALIASY_DANYCH[k.id];
    const b = (typ: string, opis: string) => bledy.push({ id, nazwa: k.nazwa, typ, opis });
    const oczek = OTOCZENIE_EURO[id];
    const info: Record<string, unknown> = { id, nazwa: k.nazwa, poj: k.pojemnosc };
    // ——— otoczenie: właściwe dane pod każdą nazwą klubu w grze ———
    for (const n of [k.nazwa, k.nazwaUefa].filter((x): x is string => !!x)) {
      if (OTOCZENIE_OSM[n]) { b("nazwa_polskiego_klubu", `„${n}” ma polskie dane OSM — gra pokaże cudzy stadion`); continue; }
      const got = otoczenieZagraniczne(n);
      if (oczek && got !== oczek) b("cudze_otoczenie", `„${n}” → ${got ? "dane innego klubu: " + (Object.entries(OTOCZENIE_EURO).find(([, v]) => v === got)?.[0] ?? "?") : "brak"}`);
      if (!oczek && got) b("cudze_otoczenie", `„${n}” (klub bez OSM) → dane ${Object.entries(OTOCZENIE_EURO).find(([, v]) => v === got)?.[0]}`);
    }
    const d = otoczenieKlubu(k.nazwa);
    if (oczek && !d) b("osm_uszkodzone", "dane OSM nie dekodują się");
    let strefa = { hx: DL / 2 + 20, hz: SZ / 2 + 22 };
    // ——— trybuny dla prawdziwej pojemności (kształt jak w Mecz3D dla klubu bez opracowanego kształtu) ———
    const poj = k.pojemnosc ?? 0;
    if (poj >= 150) {
      const [c1, c2] = k.barwy ?? ["#ffffff", "#000000"];
      const klub = { nazwa: k.nazwa, miasto: k.miasto ?? "", poziom: 1, pojemnosc: poj, obiekty: {} } as unknown as Klub;
      const ks0 = ksztaltZDachami(ksztaltStadionu(k.nazwa) ?? ksztaltOgolny(klub, c1, c2), klub);
      const ks = dopasujDoPojemnosci(ks0, poj);
      const lim = ks0.reczny ? 40 : limitRzedow(poj); let miejsca = 0;
      for (const p of planTrybun(ks, poj)) {
        const t = ks.trybuny[p.st]!; const dl = dlugoscRzedu(ks, p.st, p.d);
        if ((t.p ?? 1) !== 2 && p.n1 > lim) b("trybuna_klocek", `${p.st}: ${p.n1} rzędów na ${Math.round(dl)} m (limit ${lim})`);
        miejsca += (p.n1 + p.n2) * dl * 2;
      }
      const naRogi = ks.narozniki && !ks.bieznia ? 0.1 : 0;
      if (miejsca < poj * (1 - naRogi) * 0.8) b("trybuny_za_male", `mieszczą ~${Math.round(miejsca)} z ${poj}`);
      const tr = zbudujTrybuny(ks, poj, mat, { lekka: true, snieg: false, kol1: c1, kol2: c2, y0: 1.2 }, 1);
      const box = new THREE.Box3().setFromObject(tr.grupa);
      if (box.min.y < -0.05) b("trybuna_pod_ziemia", `min Y ${box.min.y.toFixed(2)}`);
      if (box.min.y > 0.3) b("trybuna_wisi", `min Y ${box.min.y.toFixed(2)}`);
      if (box.max.y > 75) b("trybuna_za_wysoka", `${box.max.y.toFixed(0)} m`);
      const mx = Math.max(tr.strony.E ?? 0, tr.strony.W ?? 0), mz = Math.max(tr.strony.S ?? 0, tr.strony.N ?? 0), bz = !!ks.bieznia;
      strefa = { hx: Math.max(DL / 2 + 20, (bz ? 89.6 : DL / 2 + 6) + mx + 8), hz: Math.max(SZ / 2 + 22, (bz ? 47.9 : SZ / 2 + 6) + mz + 8) };
      info.trybuny = { miejsca: Math.round(miejsca), wys: +box.max.y.toFixed(1), boki: Object.keys(tr.strony).join("") };
      tr.grupa.traverse((o) => (o as THREE.Mesh).geometry?.dispose());
    } else b("brak_pojemnosci", "pojemność nieznana — gra użyje widełek");
    // ——— plan otoczenia ———
    if (d) {
      st.osm++;
      const plan = zbudujPlan({ d, strefa, klucz: k.nazwa, w: warunki({ miesiac: 9 }, k.nazwa), lekka: true, region: cechyRegionu({ miasto: k.miasto ?? "", woj: "" }) });
      const R = 230, w = (x: number, z: number) => Math.hypot(x, z) < R;
      const bud = plan.budynki.filter((q) => w(q.o.cx, q.o.cz)).length, drz = plan.drzewa.filter((q) => w(q.x, q.z)).length;
      const drogi = plan.drogi.filter((r) => r.p.some(([x, z]) => w(x, z))).length, pola = plan.pola.length + plan.uzytki.length + plan.lasy.length;
      info.otoczenie = { bud, drz, drogi, pola };
      if (bud + drz + drogi * 3 + pola * 2 < 25) b("otoczenie_puste", `${bud} bud., ${drz} drzew, ${drogi} dróg w ${R} m`); else st.pelne++;
      // stadion w środku sceny: na murawie (plan gry) nie stoi żaden budynek z OSM (dane przesunięte = cudzy obiekt pod trybunami)
      const naBoisku = plan.budynki.filter((q) => q.A > 5 && Math.abs(q.o.cx) < DL / 2 - 5 && Math.abs(q.o.cz) < SZ / 2 - 5).length;
      if (naBoisku) b("budynek_na_boisku", `${naBoisku} budynków OSM na murawie — stadion nie w środku danych`); else st.wSrodku++;
    } else st.bezOsm++;
    wiersze.push(info);
  }
  // ——— przeciek do polskich klubów ———
  const polskie = new Set<string>(); for (const sc of SCIEZKI) for (const l of sc.ligi) for (const k of l.kluby) polskie.add(k.nazwa);
  let przeciek = 0;
  for (const n of polskie) {
    if (OTOCZENIE_OSM[n] || OTOCZENIE_OSM[n.replace(/\s+(II|III)(?=\s|$)/, "")]) continue;
    const got = otoczenieZagraniczne(n);
    if (got) { przeciek++; bledy.push({ id: "POL", nazwa: n, typ: "przeciek_do_polskiego", opis: `polski klub bez OSM → stadion ${Object.entries(OTOCZENIE_EURO).find(([, v]) => v === got)?.[0]}` }); }
  }
  const typy: Record<string, number> = {}; for (const x of bledy) typy[x.typ] = (typy[x.typ] ?? 0) + 1;
  console.log(`klubów ${kluby.length} · otoczenie OSM ${st.osm} (pełne ${st.pelne}, murawa wolna ${st.wSrodku}) · bez OSM ${st.bezOsm} · polskich klubów sprawdzonych ${polskie.size}, przecieków ${przeciek}`);
  console.log("problemy:", Object.keys(typy).length ? typy : "brak");
  for (const x of LISTA ? bledy : bledy.slice(0, 40)) console.log(`  ${x.typ.padEnd(22)} ${x.id.padEnd(28)} ${x.nazwa} — ${x.opis}`);
  const j = arg("--json"); if (j) writeFileSync(j, JSON.stringify({ st, typy, bledy, wiersze }, null, 1));
  const krytyczne = bledy.filter((x) => ["cudze_otoczenie", "przeciek_do_polskiego", "osm_uszkodzone", "nazwa_polskiego_klubu", "trybuna_pod_ziemia", "trybuna_wisi", "budynek_na_boisku"].includes(x.typ));
  console.log(krytyczne.length ? `✗ krytycznych: ${krytyczne.length}` : "✓ bez błędów krytycznych");
  process.exit(krytyczne.length ? 1 : 0);
})();
