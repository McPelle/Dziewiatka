// Tester naszywek w REALNYCH meczach kariery: dla wybranych klubów gra dzień po dniu (dalejDzien), a w dniu meczu gracza
// (liga, baraż, STS PP / PP ZPN, Superpuchar, LM/LE/LK — eliminacje i faza ligowa) buduje mecz DOKŁADNIE tak jak ekran
// MeczNaZywo (rozpocznijMeczNaZywo + m.puchar z meczPucharuGracza / meczUefaDnia) i przepuszcza go przez łańcuch Mecz3D:
// strojMeczu(s, m, klubId) → naszywkiProjektu → prawy / lewy rękaw. Sprawdza oczekiwaną naszywkę dla rodzaju rozgrywek i
// czy obraz na prawym rękawie zmienia się między rozgrywkami (wyjątek: liga bez własnego logo i PP ZPN — oba z logo ZPN). Mistrz Polski — złota naszywka w lidze.
//   npx tsx scripts/naszywki-meczu/tester.ts [--kluby "A;B"] [--dni 330] [--szczegoly]
import "../testy-gry/srodowisko";
import "./atrapaRN";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { sciezkaDlaKlubu } from "../../src/engine/regiony";
import { dalejDzien, dzisiaj } from "../../src/engine/dzien";
import { paraMojegoMeczu, rozpocznijMeczNaZywo } from "../../src/engine/meczNaZywo";
import { meczPucharuGracza } from "../../src/engine/puchar";
import { meczUefaDnia, zaladujUefa } from "../../src/engine/generatorPucharowEuropejskich/most";
import { dataGry } from "../../src/engine/extranet";
import { strojMeczu } from "../../src/ui/naszywkiObraz";
import type { StanGry } from "../../src/engine/types";
import { sprawdzSzybkiMecz } from "./szybkiMecz";

const arg = (n: string) => { const i = process.argv.indexOf(n); return i >= 0 ? process.argv[i + 1] : undefined; };
const SZCZ = process.argv.includes("--szczegoly");
const DNI = Number(arg("--dni") ?? 330);
const KLUBY = (arg("--kluby") ?? "Lech Poznań;Jagiellonia Białystok;Legia Warszawa;Wisła Kraków;Polonia Bytom;Sparta Katowice;Prokocim Kraków").split(";").map((x) => x.trim()).filter(Boolean);
console.warn = () => {}; const log0 = console.log; let cisza = false; console.log = (...a: unknown[]) => { if (!cisza) log0(...a); };

let bledy = 0, testy = 0;
const ok = (w: boolean, opis: string) => { testy++; if (!w) { bledy++; log0(`    ✗ ${opis}`); } };

/** Oczekiwane id naszywki na prawym rękawie (null = rękaw bez naszywki rozgrywek). */
function oczekiwane(rodzaj: string, poziom: number, uefa?: string, mistrz?: boolean, faza?: string): RegExp | null {
  if (rodzaj === "liga" || rodzaj === "baraz") return poziom === 1 ? (mistrz ? /^mistrz$/ : /^ekstraklasa$/) : poziom <= 4 ? new RegExp(`^l${poziom - 1}$`) : /^zpn:/;
  if (rodzaj === "pucharPolski") return /^pp:sts$/;
  if (rodzaj === "pucharZPN") return /^ppzpn:/;
  if (rodzaj === "superpuchar") return /^(superpuchar|mistrz)$/;
  // art. 43 regulaminów 2026/27: LM od play-offów, LE/LK od fazy ligowej — wcześniej rękaw bez odznak UEFA
  if (rodzaj === "uefa") return faza === "eliminacje" || (faza === "playoff" && uefa !== "LM") ? null : new RegExp(`^uefa:(${(uefa ?? "LM").toLowerCase()}|lm|le|lk)`);
  return null;
}

function stan(nazwa: string): StanGry | null {
  ustawZiarno(9090);
  for (const sc of SCIEZKI) {
    const i = sc.ligi.findIndex((l) => l.kluby.some((k) => k.nazwa === nazwa)); if (i < 0) continue;
    const k0 = sc.ligi[i].kluby.find((k) => k.nazwa === nazwa)!;
    const s = nowaGra("Tester Naszywek", sciezkaDlaKlubu(k0, i) ?? sc);
    const id = Object.values(s.kluby).find((x) => x.nazwa === nazwa)?.id; if (!id) continue;
    rozpocznijKariere(s, id); return s;
  }
  return null;
}

(async () => {
  log0(sprawdzSzybkiMecz(ok));
  await zaladujUefa().catch(() => null);
  const t0 = performance.now();
  for (const nazwa of KLUBY) {
    const s = stan(nazwa); if (!s) { log0(`✗ ${nazwa}: brak klubu`); bledy++; continue; }
    log0(`\n■ ${nazwa} (${s.ligi[s.kluby[s.mojKlub].poziom - 1]?.nazwa})`);
    const widziane = new Map<string, { opis: string; uri: string }>();
    for (let d = 0; d < DNI; d++) {
      const data = dataGry(s);
      const mecze: { para: [string, string]; puchar?: { nazwa: string; dogrywka: boolean; remis?: boolean }; zrodlo: string; uefa?: string }[] = [];
      const dz = s.okres ? null : dzisiaj(s);
      if (dz?.typ === "mecz") { const p = paraMojegoMeczu(s); if (p) mecze.push({ para: p, zrodlo: "liga" }); }
      if (dz?.typ === "puchar") { const p = meczPucharuGracza(s); if (p) mecze.push({ para: p.para, puchar: p, zrodlo: "puchar" }); }
      try { const u = meczUefaDnia(s, data); if (u?.para) mecze.push({ para: u.para, puchar: u.puchar, zrodlo: "uefa", uefa: u.m.r }); } catch { /* silnik UEFA niezaładowany */ }
      for (const mc of mecze) {
        cisza = true; const m = rozpocznijMeczNaZywo(s, mc.para[0], mc.para[1]); cisza = false;
        if (mc.puchar) m.puchar = { nazwa: mc.puchar.nazwa, dogrywka: mc.puchar.dogrywka, remis: mc.puchar.remis }; // jak MeczNaZywo
        for (const strona of [mc.para[0], mc.para[1]]) {
          const moj = strona === s.mojKlub;
          const sm = strojMeczu(s, m, strona, { data });
          const r = sm.naszywki.rozgrywki;
          const klucz = `${r.rodzaj}|${r.fazaUefa ?? ""}|${moj ? "moj" : "rywal"}`;
          const prawy = sm.naszywki.naszywki.filter((n) => n.miejsce === "rekawPrawy" || n.miejsce === "rekawPrawyPod");
          const lewy = sm.naszywki.naszywki.filter((n) => n.miejsce === "rekawLewy");
          const uri = sm.projekt.prawy[0]?.uri ?? "";
          if (moj || r.rodzaj === "uefa") {
            const mistrz = sm.naszywki.naszywki.some((n) => n.id === "mistrz");
            const oc = oczekiwane(r.rodzaj, r.poziom, r.uefa, mistrz, r.fazaUefa);
            const nazwaKl = s.kluby[strona]?.nazwa ?? strona;
            if (r.rodzaj === "uefa" && !oc) ok(prawy.length === 0 && !!sm.naszywki.brak, `${nazwaKl} · ${r.nazwa}: odznaka UEFA przed etapem, od którego obowiązuje`);
            if (oc) { ok(!!prawy[0] && oc.test(prawy[0].id), `${nazwaKl} · ${m.puchar?.nazwa ?? r.nazwa}: prawy rękaw ${prawy[0]?.id ?? "—"} (oczekiwano ${oc})`); ok(!!sm.projekt.prawy[0], `${nazwaKl} · ${r.nazwa}: brak obrazu naszywki w projekcie 3D`); }
            if (r.rodzaj === "pucharPolski") ok(!!sm.projekt.sliniak, `${nazwaKl} · STS PP: brak śliniaka STS (PZPN 19.08.2025: rękawek + śliniak)`);
            if (r.rodzaj === "uefa" && r.fazaUefa === "ligowa") ok(prawy.some((n) => n.id === "uefa:kampania"), `${nazwaKl} · faza ligowa UEFA: brak odznaki kampanii pod naszywką`);
            if (r.rodzaj === "uefa") ok(!sm.naszywki.naszywki.some((n) => n.miejsce === "sliniak"), `${nazwaKl} · UEFA: śliniak sponsora ligi w meczu UEFA`);
          }
          if (!widziane.has(klucz)) {
            widziane.set(klucz, { opis: m.puchar?.nazwa ?? r.nazwa, uri });
            log0(`  ${data.toISOString().slice(0, 10)} ${moj ? "gracz " : "rywal "} ${(m.puchar?.nazwa ?? r.nazwa).padEnd(44)} [${r.rodzaj}${r.fazaUefa ? `/${r.fazaUefa}` : ""}]`);
            log0(`      prawy: ${prawy.map((n) => n.nazwa).join(" + ") || "—"}${sm.naszywki.brak ? ` (${sm.naszywki.brak})` : ""}`);
            log0(`      lewy:  ${lewy.map((n) => n.nazwa).join(" + ") || "—"}${SZCZ ? `   śliniak: ${sm.naszywki.naszywki.find((n) => n.miejsce === "sliniak")?.nazwa ?? "—"}` : ""}`);
          }
        }
      }
      cisza = true; try { dalejDzien(s); } catch (e) { cisza = false; log0(`  ! dalejDzien: ${(e as Error).message}`); break; } cisza = false;
      if (s.sezon > 2026 && d > 30) break;
    }
    // obraz na prawym rękawie gracza: inny w każdym rodzaju rozgrywek
    const moje = [...widziane.entries()].filter(([k]) => k.endsWith("|moj"));
    const rodzaje = new Map<string, string>(); for (const [k, v] of moje) { const r = k.split("|")[0]; if (r !== "sparing") rodzaje.set(`${r}|${k.split("|")[1]}`, v.uri); }
    const uris = [...rodzaje.entries()];
    for (let i = 0; i < uris.length; i++) for (let j = i + 1; j < uris.length; j++) if (uris[i][0].split("|")[0] !== uris[j][0].split("|")[0] && !(/^(liga|pucharZPN)\|/.test(uris[i][0]) && /^(liga|pucharZPN)\|/.test(uris[j][0]))) ok(!uris[i][1] || uris[i][1] !== uris[j][1], `${nazwa}: ten sam obraz na prawym rękawie w ${uris[i][0]} i ${uris[j][0]}`);
    log0(`  rozgrywki gracza: ${[...new Set(moje.map(([k]) => k.split("|").slice(0, 2).filter(Boolean).join("/")))].join(", ")}`);
  }
  log0(`\n${bledy ? "✗" : "✓"} testy: ${testy}, błędy: ${bledy} · ${Math.round((performance.now() - t0) / 1000)} s`);
  process.exit(bledy ? 1 : 0);
})();
