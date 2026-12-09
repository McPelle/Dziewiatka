// Test równowagi szczebli: średnia siła (top 14 kadry) każdej ligi ścieżki przez wiele sezonów samym „Dalej”.
// Rozkład siły szczebli ma być stabilny (dawniej 2. Liga, III liga i klasa B rosły o +2…+4 OVR w 5 sezonów).
// Opcjonalnie rozkład przepływów zawodników (kto wnosi / wynosi siłę z ligi): trening, starzenie, nabór, wolni,
// wypożyczenia, weterani schodzący z góry, awanse i spadki klubów.
//   npx tsx scripts/rownowaga-szczebli/tester.ts [--ziarna 2026,7,42] [--sezony 10] [--sciezka krakow-i] [--przeplywy] [--szybko]
//   --szybko: bez dni (tylko nowySezon, który dogrywa mecze) — bez rozwoju treningowego, tylko do diagnozy przełomu sezonu.
// Błąd: |średnia z 3 ostatnich sezonów − start| > 1,5 OVR albo |koniec − start| > 2,5 OVR na którymkolwiek szczeblu.
import "../testy-gry/srodowisko"; // zaślepki natywne — przed silnikiem
import { ustawZiarno } from "../testy-gry/srodowisko";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const log = console.log; console.log = () => {}; console.warn = () => {};
let bledy = 0;

async function main() {
  const G = "../../src";
  const { SCIEZKI } = await import(G + "/data/sciezki");
  const { nowaGra } = await import(G + "/engine/swiat");
  const { nowySezon, rozpocznijKariere, przejmijKlub, wolneKlubyDlaZwolnionego } = await import(G + "/engine/sezon");
  const { dalejDzien } = await import(G + "/engine/dzien");
  type S = ReturnType<typeof nowaGra>;
  const ziarna = arg("--ziarna", "2026,7,42").split(",").map(Number);
  const sezony = Number(arg("--sezony", "10"));
  const przeplywy = process.argv.includes("--przeplywy");
  const szybko = process.argv.includes("--szybko");
  const sc = arg("--sciezka", "krakow-i");
  const poz = [1, 2, 3, 4, 5, 6, 7, 8, 9];
  // migawka: zawodnik → [poziom, klub, umiej]
  const migawka = (s: S) => {
    const m = new Map<string, { p: number; k: string; u: number; w: number }>();
    s.ligi.forEach((l, i) => { for (const kid of l.kluby) { const k = s.kluby[kid]; if (!k || k.rezerwaDla) continue; for (const id of k.zawodnicy) { const z = s.zawodnicy[id]; if (z) m.set(id, { p: i + 1, k: kid, u: z.umiej, w: z.wiek }); } } });
    return m;
  };
  const top14 = (s: S, i: number) => {
    const l = s.ligi[i]; if (!l) return NaN;
    const v = l.kluby.map((id) => s.kluby[id]).filter((k) => k && !k.rezerwaDla).map((k) => { const u = k.zawodnicy.map((id) => s.zawodnicy[id]?.umiej ?? 0).sort((a, b) => b - a).slice(0, 14); return u.reduce((a, x) => a + x, 0) / Math.max(1, u.length); });
    return v.reduce((a, x) => a + x, 0) / Math.max(1, v.length);
  };
  const srKadry = (s: S, i: number) => { const kl = s.ligi[i]?.kluby.map((id) => s.kluby[id]).filter((k) => k && !k.rezerwaDla) ?? []; return kl.reduce((a, k) => a + k.zawodnicy.length, 0) / Math.max(1, kl.length); };
  const wklad: Record<string, Record<string, number>> = {}; // poziom → kategoria → suma wkładu w Δ średniej
  let istnieli = new Set<string>(), wolni0 = new Set<string>();
  const dodaj = (p: number, kat: string, v: number) => { const r = (wklad[p] ??= {}); r[kat] = (r[kat] ?? 0) + v; };
  const porownaj = (s: S, a: Map<string, { p: number; k: string; u: number; w: number }>, b: Map<string, { p: number; k: string; u: number; w: number }>, etap: string) => {
    for (const p of poz) {
      if (!s.ligi[p - 1]) continue;
      const przed = [...a.entries()].filter(([, v]) => v.p === p), po = [...b.entries()].filter(([, v]) => v.p === p);
      const sr = (x: number[]) => x.length ? x.reduce((q, y) => q + y, 0) / x.length : NaN;
      const srP = sr(przed.map(([, v]) => v.u)), srPo = sr(po.map(([, v]) => v.u));
      const zostali = po.filter(([id, v]) => a.get(id)?.p === p);
      const dZost = sr(zostali.map(([id, v]) => v.u - a.get(id)!.u));
      // odpływ
      const odp: Record<string, number[]> = {};
      for (const [id, v] of przed) { const n = b.get(id); const kat = !s.zawodnicy[id] ? "usunięty" : !n ? "wolny/poza" : n.p < p ? "w górę" : n.p > p ? "w dół" : null; if (kat) (odp[kat] ??= []).push(v.u); }
      const dop: Record<string, number[]> = {};
      for (const [id, v] of po) { const o = a.get(id); if (o && o.p === p) continue; const kat = !o ? (v.w <= 18 ? "nowy≤18" : "nowy/wolny") : o.p < p ? "z góry" : "z dołu"; (dop[kat] ??= []).push(v.u); }
      { const N = po.length || 1;
        dodaj(p, `${etap}:zostali`, zostali.reduce((q, [id, v]) => q + v.u - a.get(id)!.u, 0) / N);
        for (const [id, v] of po) { const o = a.get(id); if (o && o.p === p) continue; const kat = !o ? (!istnieli.has(id) ? (v.w <= 18 ? "nowy-junior" : "nowy-gen") : wolni0.has(id) ? ((s.zawodnicy[id]?.wiek ?? 0) >= 31 ? "z-wolnych-31+" : "z-wolnych") : "spoza") : o.p < p ? (s.zawodnicy[id]?.macierzysty ? "z-góry-wyp" : (s.zawodnicy[id]?.wiek ?? 0) >= 31 ? "z-góry-31+" : "z-góry") : "z-dołu"; dodaj(p, `${etap}:+${kat}`, (v.u - srP) / N); }
        for (const [id, v] of przed) { const n = b.get(id); if (n && n.p === p) continue; const kat = !s.zawodnicy[id] ? "usunięty" : !n ? "do-wolnych/poza" : n.p < p ? "w-górę" : "w-dół"; dodaj(p, `${etap}:-${kat}`, -(v.u - srP) / N); }
        dodaj(p, `${etap}:rozmiar`, 0); }
      const f = (r: Record<string, number[]>) => Object.entries(r).map(([k, x]) => `${k} ${x.length}×${(sr(x) - srP).toFixed(1)}`).join(", ");
      if (przeplywy) log(`  ${etap} p${p}: śr ${srP.toFixed(2)}→${srPo.toFixed(2)} (Δ${(srPo - srP).toFixed(2)}), n ${przed.length}→${po.length}; zostali ${zostali.length} Δ${dZost.toFixed(2)} | odpływ: ${f(odp)} | dopływ: ${f(dop)}`);
    }
  };
  for (const zr of ziarna) {
    ustawZiarno(zr);
    const s = nowaGra("Pomiar", SCIEZKI.find((x) => x.id === sc)!);
    const liga = s.ligi[1]; const id = [...liga.kluby].sort()[zr % liga.kluby.length]; rozpocznijKariere(s, id);
    const t0 = performance.now();
    log(`=== ziarno ${zr} ścieżka ${sc}: ${s.ligi.map((l, i) => `${i + 1}:${l.nazwa}`).join(" | ")}`);
    const seria: number[][] = [];
    const linia = () => (seria.push(poz.map((p) => top14(s, p - 1))), log(`s${s.sezon} top14: ` + poz.filter((p) => s.ligi[p - 1]).map((p) => `${p}:${top14(s, p - 1).toFixed(2)}`).join(" ") + ` | kadra: ` + poz.filter((p) => s.ligi[p - 1]).map((p) => srKadry(s, p - 1).toFixed(1)).join(" ") + ` | wolni ${s.wolni.length}`));
    linia();
    for (let sez = 0; sez < sezony; sez++) {
      const m0 = migawka(s); istnieli = new Set(Object.keys(s.zawodnicy)); wolni0 = new Set(s.wolni);
      if (!szybko) {
        let d = 0;
        while (!s.koniecSezonu && d < 520) { dalejDzien(s); d++; if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (!w.length) break; przejmijKlub(s, w[0]); } }
      }
      const m1 = migawka(s); const ist1 = new Set(Object.keys(s.zawodnicy)), wol1 = new Set(s.wolni);
      if (!szybko) porownaj(s, m0, m1, "sezon");
      istnieli = ist1; wolni0 = wol1;
      nowySezon(s);
      const m2 = migawka(s);
      porownaj(s, m1, m2, "przerwa");
      linia();
    }
    for (const p of poz) {
      if (!s.ligi[p - 1] || seria.length < 2) continue;
      const st = seria[0][p - 1], kon = seria[seria.length - 1][p - 1];
      const ost = seria.slice(-3).map((x) => x[p - 1]); const srO = ost.reduce((a, x) => a + x, 0) / ost.length;
      const zle = Math.abs(srO - st) > 1.5 || Math.abs(kon - st) > 2.5;
      if (zle) bledy++;
      log(`  ${zle ? "✗" : "✓"} p${p} ${s.ligi[p - 1].nazwa}: start ${st.toFixed(2)}, koniec ${kon.toFixed(2)} (${kon - st >= 0 ? "+" : ""}${(kon - st).toFixed(2)}), średnio 3 ost. ${srO - st >= 0 ? "+" : ""}${(srO - st).toFixed(2)}`);
    }
    if (przeplywy) for (const [p, r] of Object.entries(wklad)) log(`  WKŁAD p${p} (suma ${Object.values(r).reduce((a, x) => a + x, 0).toFixed(2)}): ` + Object.entries(r).filter(([, v]) => Math.abs(v) >= 0.05).sort((x, y) => Math.abs(y[1]) - Math.abs(x[1])).map(([k, v]) => `${k} ${v >= 0 ? "+" : ""}${v.toFixed(2)}`).join(", "));
    for (const k of Object.keys(wklad)) delete wklad[k];
    log(`  (czas ${((performance.now() - t0) / 1000).toFixed(0)} s)`);
  }
}
main().then(() => { log(bledy ? `✗ równowaga szczebli: ${bledy} odchyleń` : "✓ równowaga szczebli: rozkład siły stabilny"); process.exit(bledy ? 1 : 0); });
