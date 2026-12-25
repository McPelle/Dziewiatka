// 5.2 (sesja 2): co rośnie w zapisie co sezon — pomiar rozmiaru zapisu (JSON po doZapisu, jak autozapis) po 1, 3 i 5 sezonach
// z podziałem na pola najwyższego poziomu i największe podpola. Dwa kroki:
//   npx tsx scripts/zapis-migracje/coRosnie.ts gen <menedzer|zawodnik> <katalog> [sezony=5] [ziarno=4242]
//       gra karierę (menedżer: jak sezonyZTrenerem — po zwolnieniu przejmuje wolny klub) i zapisuje migawki <tryb>-s1/s3/s5.json.gz
//   npx tsx scripts/zapis-migracje/coRosnie.ts tabela <katalog> [tryb=menedzer] [--wczytaj]
//       tabela KB: pola najwyższego poziomu i największe podpola po każdej migawce; --wczytaj: migawka przez wczytanie zapisu
//       (ui/zapis.zapisZTekstu → doZapisu — migracje i przycinanie starych zapisów) — rozmiar „po” na tych samych stanach
//   npx tsx scripts/zapis-migracje/coRosnie.ts porownaj <katalog przed> <katalog po> [tryb=menedzer]
//       ta sama gra przed i po przycinaniu (5.2): stan równy poza przyciętym — smaczkiB.osoby (osoby spoza świata) i edycje świata
//       reprezentacji (zakończone, starsze niż sezon: tylko faza pucharowa i mecze Polski / kraju zawodnika kariery). KOD 0 = równe.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import fs from "node:fs"; import path from "node:path"; import zlib from "node:zlib";
import * as Z from "../../src/ui/zapis";
import { swiatKariery } from "../latka19/scenariusz";
import { dalejDzien } from "../../src/engine/dzien";
import { dalejDzienZawodnika } from "../../src/engine/karieraZawodnika";
import { nowySezon, przejmijKlub, wolneKlubyDlaZwolnionego } from "../../src/engine/sezon";
import { wyczyscPamiecModulow } from "../../src/engine/resetModulow";

const cisza = <T,>(f: () => T): T => { const l = console.log, w = console.warn; console.log = () => {}; console.warn = () => {}; try { return f(); } finally { console.log = l; console.warn = w; } };
const MIGAWKI = [1, 3, 5];
const [cmd, a1, a2, a3, a4] = process.argv.slice(2);

/** KB pól najwyższego poziomu i podpól (obiekty: klucze, tablice: suma elementów — pole „[]”). */
export function rozklad(st: Record<string, unknown>) {
  const kb = (o: unknown) => (o === undefined ? 0 : (JSON.stringify(o)?.length ?? 0) / 1024);
  const out: Record<string, { kb: number; pod: Record<string, number> }> = {};
  for (const [k, v] of Object.entries(st)) {
    const pod: Record<string, number> = {};
    if (v && typeof v === "object" && !Array.isArray(v)) for (const [k2, v2] of Object.entries(v as Record<string, unknown>)) pod[k2] = kb(v2);
    out[k] = { kb: kb(v), pod };
  }
  return { razem: kb(st), pola: out };
}

(async () => {
  await Z.wczytajDaneGry();
  if (cmd === "gen") {
    const tryb = (a1 ?? "menedzer") as "menedzer" | "zawodnik", kat = a2, SEZ = Number(a3 ?? 5), ZI = Number(a4 ?? 4242);
    fs.mkdirSync(kat, { recursive: true });
    const s = cisza(() => swiatKariery(ZI, tryb)); let sez = 0, d = 0; const t0 = Date.now();
    while (sez < SEZ && d < SEZ * 420) {
      ustawZiarno(ZI * 1000 + d);
      if (tryb === "menedzer" && s.zwolniony) { const w = cisza(() => wolneKlubyDlaZwolnionego(s)); if (!w.length) break; cisza(() => przejmijKlub(s, w[0])); }
      if (s.koniecSezonu) {
        sez++; const t = JSON.stringify(cisza(() => Z.doZapisu(s)));
        if (MIGAWKI.includes(sez)) { fs.writeFileSync(path.join(kat, `${tryb}-s${sez}.json.gz`), zlib.gzipSync(t)); console.log(`${tryb}: po sezonie ${sez} (${d} dni, ${Math.round((Date.now() - t0) / 1000)} s) — ${(t.length / 1024).toFixed(0)} KB`); }
        if (sez >= SEZ) break;
        cisza(() => (tryb === "zawodnik" ? dalejDzienZawodnika(s) : nowySezon(s))); if (tryb === "menedzer") s.koniecSezonu = false;
      } else cisza(() => (tryb === "zawodnik" ? dalejDzienZawodnika(s) : dalejDzien(s)));
      d++;
    }
    return;
  }
  if (cmd === "tabela") {
    const kat = a1, tryb = a2 && !a2.startsWith("--") ? a2 : "menedzer", wcz = process.argv.includes("--wczytaj");
    const R = MIGAWKI.filter((n) => fs.existsSync(path.join(kat, `${tryb}-s${n}.json.gz`))).map((n) => {
      let t = zlib.gunzipSync(fs.readFileSync(path.join(kat, `${tryb}-s${n}.json.gz`))).toString("utf8");
      if (wcz) { wyczyscPamiecModulow(); t = JSON.stringify(cisza(() => Z.doZapisu(Z.zapisZTekstu(t)))); }
      return { n, r: rozklad(JSON.parse(t)) };
    });
    const pola = Object.keys(R[R.length - 1].r.pola).sort((x, y) => R[R.length - 1].r.pola[y].kb - R[R.length - 1].r.pola[x].kb).slice(0, 18);
    const f = (x: number) => x.toFixed(0).padStart(7);
    console.log(`${tryb}${wcz ? " (po wczytaniu)" : ""} — KB | ${R.map((x) => `s${x.n}`.padStart(7)).join(" ")} | przyrost s1→s${R[R.length - 1].n}`);
    console.log(`RAZEM      | ${R.map((x) => f(x.r.razem)).join(" ")} | ${f(R[R.length - 1].r.razem - R[0].r.razem)}`);
    for (const p of pola) {
      const v = R.map((x) => x.r.pola[p]?.kb ?? 0); console.log(`${p.padEnd(22)} | ${v.map(f).join(" ")} | ${f(v[v.length - 1] - v[0])}`);
      const pod = Object.keys(R[R.length - 1].r.pola[p].pod).map((k2) => ({ k2, v: R.map((x) => x.r.pola[p]?.pod[k2] ?? 0) })).filter((q) => q.v[q.v.length - 1] > 40).sort((x, y) => (y.v[y.v.length - 1] - y.v[0]) - (x.v[x.v.length - 1] - x.v[0])).slice(0, 4);
      for (const q of pod) console.log(`   .${q.k2.padEnd(19)} | ${q.v.map(f).join(" ")} | ${f(q.v[q.v.length - 1] - q.v[0])}`);
    }
    return;
  }
  if (cmd === "porownaj") {
    const [kp, kq, tryb = "menedzer"] = [a1, a2, a3]; let zle = 0;
    const kanon = (x: unknown): string => JSON.stringify(x, (_k, v) => v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.keys(v).sort().map((k) => [k, v[k]])) : v);
    for (const n of MIGAWKI) {
      const f = (k: string) => path.join(k, `${tryb}-s${n}.json.gz`); if (!fs.existsSync(f(kp)) || !fs.existsSync(f(kq))) continue;
      const P = JSON.parse(zlib.gunzipSync(fs.readFileSync(f(kp))).toString("utf8")), Q = JSON.parse(zlib.gunzipSync(fs.readFileSync(f(kq))).toString("utf8"));
      const oP = P.smaczkiB?.osoby ?? {}, oQ = Q.smaczkiB?.osoby ?? {}; const kz = P.karieraZawodnika?.zawodnikId;
      const usun = Object.keys(oP).filter((id) => !(id in oQ)); const zleUsun = usun.filter((id) => P.zawodnicy[id] || id === kz);
      const tychSamych = Object.keys(oQ).every((id) => kanon(oQ[id]) === kanon(oP[id]));
      const eP = P.swiatReprezentacji?.edycje ?? {}, eQ = Q.swiatReprezentacji?.edycje ?? {}; let przyc = 0, zleE = 0;
      for (const id of new Set([...Object.keys(eP), ...Object.keys(eQ)])) {
        const a = eP[id], b = eQ[id]; if (!a || !b) { if (!(a && !b && a.def === "tow")) zleE++; continue; }
        if (kanon(a) === kanon(b)) continue; przyc++;
        const bez = (e: Record<string, unknown>) => kanon({ ...e, mecze: undefined, grupy: undefined });
        const podz = (x: unknown[], y: unknown[]) => { const sy = new Set(x.map(kanon)); return y.every((q) => sy.has(kanon(q))); };
        if (bez(a) !== bez(b) || !podz(a.mecze, b.mecze) || !podz(a.grupy, b.grupy) || a.stan !== "koniec") zleE++;
      }
      for (const X of [P, Q]) { delete X.smaczkiB?.osoby; delete X.swiatReprezentacji?.edycje; }
      const reszta = kanon(P) === kanon(Q);
      const ok = reszta && !zleUsun.length && tychSamych && !zleE; if (!ok) zle++;
      console.log(`${ok ? "✓" : "✗"} ${tryb} s${n}: reszta stanu ${reszta ? "równa" : "RÓŻNA"}; smaczkiB: usunięto ${usun.length} osób spoza świata (błędnie: ${zleUsun.length}), pozostałe ${tychSamych ? "bez zmian" : "ZMIENIONE"}; edycje: przycięte ${przyc}, niezgodne ${zleE}`);
    }
    process.exit(zle ? 1 : 0);
  }
  console.log("użycie: gen <menedzer|zawodnik> <katalog> [sezony] [ziarno] | tabela <katalog> [tryb] [--wczytaj]");
})();
