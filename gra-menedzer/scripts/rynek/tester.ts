// Tester generatora rynku transferowego (src/engine/generatorRynku/): symulacja sezonu dzień po dniu (jak w grze).
// Pokazuje: agentów (agencja, osobowość, prowizja), plotki (prawdziwe/fałszywe, potwierdzenia, dementi), licytacje,
// klauzule w umowach AI, wypożyczenia z opcją wykupu, wyjazdy za granicę i emigrację zarobkową, zgodę na zmianę klubu
// amatora (PZPN), kwoty wg szczebla (mediany), budżet wiadomości (spam) i migrację starego zapisu.
// Uruchom: npx tsx scripts/rynek/tester.ts [szczebel=1] [sezony=1] [probka=14]   (SCIEZKA=<indeks> — inny region)
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { ustawAutoBadania } from "../../src/engine/extranet";
import { wpisyTransferow } from "../../src/engine/rejestrTransferow";
import { migrujRynek, profilAgenta, stanRynku, zgodaNaZmiane, deklaracjaWazna, nowyAgent, agencjaAgenta } from "../../src/engine/generatorRynku";
import { rng } from "../../src/engine/generatorRynku/los";
import { AGENCI_REAL } from "../../src/data/agenci";
import { wojKlubu } from "../../src/engine/regiony";
import type { Licytacja } from "../../src/engine/generatorRynku";
import type { StanGry } from "../../src/engine/types";

console.log = ((orig) => (...a: unknown[]) => { if (typeof a[0] === "string" && a[0].startsWith("§")) orig(String(a[0]).slice(1), ...a.slice(1)); })(console.log);
console.warn = () => {};
const out = (t = "") => console.log("§" + t);

const [, , szcz = "1", sez = "1", prob = "14"] = process.argv;
const POZ = Number(szcz), SEZONY = Number(sez), PROBKA = Number(prob);
const sciezka = process.env.SCIEZKA != null ? SCIEZKI[Number(process.env.SCIEZKA)] : undefined;
const s: StanGry = sciezka ? nowaGra("Tester", sciezka) : nowaGra("Tester");
rozpocznijKariere(s, s.ligi[Math.min(POZ, s.ligi.length) - 1].kluby[4]);
const moj = s.kluby[s.mojKlub];
out(`Klub: ${moj.nazwa} (${s.ligi[moj.poziom - 1].nazwa}) · województwa w grze: ${new Set(Object.values(s.kluby).map((k) => wojKlubu(k)).filter(Boolean)).size}`);

// ——— Agenci ———
out("\n=== AGENCI (próbka) ===");
const agenci = [...new Set(Object.values(s.zawodnicy).map((z) => z.agent).filter(Boolean) as string[])];
out(`Agentów w świecie: ${agenci.length} · prawdziwych nazwisk: ${agenci.filter((a) => AGENCI_REAL.includes(a)).length}`);
const klienci = new Map<string, number>(); for (const z of Object.values(s.zawodnicy)) if (z.agent) klienci.set(z.agent, (klienci.get(z.agent) ?? 0) + 1);
for (const a of agenci.slice(0, 6)) { const p = profilAgenta(a); out(`• ${a} — ${p.agencja} · ${p.os}: ${p.opis} · pilnuje: ${p.interes}${p.kraj ? ` (kontakty: ${p.kraj})` : ""} · prowizja ${p.prowizja}% (od klubu ${p.prowizjaKlub}%) · klientów: ${klienci.get(a)}`); }

// ——— Zgoda amatora (PZPN) ———
out("\n=== AMATOR: ZGODA NA ZMIANĘ KLUBU ===");
{
  const kl = Object.values(s.kluby).filter((k) => k.poziom >= 6 && k.zawodnicy.length > 15).slice(0, 40);
  let n = 0;
  for (const k of kl) {
    const z = s.zawodnicy[k.zawodnicy[n % k.zawodnicy.length]]; if (!z || !deklaracjaWazna(s, z)) continue;
    const nowy = kl.find((x) => x.id !== k.id && x.poziom <= k.poziom)!;
    const d = zgodaNaZmiane(s, z, nowy, rng(`test|${z.id}`));
    out(`• ${z.imie} ${z.nazwisko} (${z.wiek} l., ${k.nazwa} → ${nowy.nazwa}): ${d.zgoda ? "ZGODA" : "ODMOWA"} — ${d.powod}${d.ekwiwalent ? ` · ekwiwalent ${d.ekwiwalent} zł` : ""}`);
    if (++n >= 5) break;
  }
}

// ——— Symulacja ———
const rej0 = wpisyTransferow(s).length;
const wiadRynku: string[] = []; const tygodnie: number[] = []; let tydz = 0, dzT = 0, dni = 0;
const RYNEK = /^(🔨|🗞|🌍|🛬|✈️ .* wyjeżdża|💬 Transfer|🚫|📨|💰 Bonus|💸 Bonus|🔁 .* (wykup|opcj))/u;
const archiwum = new Map<string, Licytacja & { opis: string }>();
for (let n = 0; n < SEZONY; n++) {
  const t0 = Date.now();
  while (!s.koniecSezonu && !s.zwolniony && dni++ < 900) {
    ustawAutoBadania(s, true); s.zarzad = Math.max(s.zarzad, 70);
    const w0 = s.wiadomosci[0];
    dalejDzien(s);
    const nowe: string[] = []; for (const w of s.wiadomosci) { if (w === w0) break; nowe.push(w.tekst); }
    for (const t of nowe.reverse()) if (RYNEK.test(t)) { wiadRynku.push(t); tydz++; }
    if (++dzT === 7) { tygodnie.push(tydz); tydz = 0; dzT = 0; }
    for (const l of stanRynku(s).lic) if (l.faza === "koniec" && !archiwum.has(l.id)) { const z = s.zawodnicy[l.z]; archiwum.set(l.id, { ...l, of: [...l.of], opis: z ? `${z.imie} ${z.nazwisko} (${Math.floor(z.umiej)}, ${z.wiek} l., ${z.kontraktTyp})` : l.z }); }
  }
  out(`\nSezon ${s.sezon}: ${dni} dni, ${((Date.now() - t0) / 1000).toFixed(0)} s`);
  if (n < SEZONY - 1) nowySezon(s);
}
const st = stanRynku(s);

out("\n=== PLOTKI ===");
const pl = st.pl;
out(`Plotek: ${pl.length} · prawdziwych ${pl.filter((p) => p.p).length} · potwierdzonych ${pl.filter((p) => p.st === "potw").length} · zdementowanych ${pl.filter((p) => p.st === "dem").length} · o Twoich: ${pl.filter((p) => p.moj).length}`);
for (const p of pl.slice(-PROBKA)) out(`• [${p.p ? "PRAWDA" : "kaczka"}${p.st ? `/${p.st}` : ""} · ${"★".repeat(p.w ?? 1)}] ${p.zr}: ${p.t}`);

out("\n=== LICYTACJE (ostatnie) ===");
const arch = [...archiwum.values()];
out(`Licytacji: ${arch.length} · z ≥2 ofertami: ${arch.filter((l) => l.of.length >= 2).length} · transfer doszedł: ${arch.filter((l) => l.wyn && s.kluby[l.wyn]).length} · zostaje: ${arch.filter((l) => l.wyn === "zostaje").length} · o Twoich: ${arch.filter((l) => l.gr).length}`);
for (const l of arch.filter((x) => x.of.length).slice(-10)) {
  out(`• ${l.opis} (${s.kluby[l.sprz]?.nazwa}) — chętni: ${l.kl.map((k) => s.kluby[k]?.nazwa).join(", ")} · oferty: ${l.of.map((o) => `${s.kluby[o.k]?.nazwa} ${o.kw} zł${o.ods ? ` +${o.ods}%` : ""}${o.bon ? ` +bonus ${o.bon}` : ""}${o.raty ? ` (${o.raty} raty)` : ""}`).join("; ") || "brak"} → ${l.wyn ? (s.kluby[l.wyn]?.nazwa ?? l.wyn) : l.faza}`);
}

out("\n=== ZAGRANICA ===");
const zg = st.zagr;
out(`Wyjazdów ${zg.filter((x) => x.t === "wyjazd").length} · przyjazdów ${zg.filter((x) => x.t === "przyjazd").length} · emigracja ${zg.filter((x) => x.t === "emigracja").length} · powroty ${zg.filter((x) => x.t === "powrot").length}`);
for (const x of zg.slice(-PROBKA)) out(`• ${x.t}: ${x.n} · ${x.od} → ${x.do}${x.kw ? ` (${x.kw.toLocaleString("pl-PL")} zł)` : ""}`);

out("\n=== KWOTY TRANSFERÓW (kupno) WG SZCZEBLA KUPUJĄCEGO — mediana ===");
const poNazwie = new Map(Object.values(s.kluby).map((k) => [k.nazwa, k.poziom]));
const wp = wpisyTransferow(s).slice(rej0);
const kw: Record<number, number[]> = {}; const typy: Record<string, number> = {};
for (const w of wp) { typy[w.t] = (typy[w.t] ?? 0) + 1; const p = w.do ? poNazwie.get(w.do) : undefined; if (p && (w.t === "kupno" || w.t === "klauzula") && w.k) (kw[p] ??= []).push(w.k); }
for (const [p, t] of Object.entries(kw)) { t.sort((a, b) => a - b); out(`  poziom ${p}: n=${t.length}, mediana ${t[Math.floor(t.length / 2)].toLocaleString("pl-PL")} zł`); }
out(`Typy ruchów: ${Object.entries(typy).map(([k, v]) => `${k} ${v}`).join(", ")}`);
const zKl = Object.values(s.zawodnicy).filter((z) => z.odsprzedaz).length, zWyk = Object.values(s.zawodnicy).filter((z) => z.wykup).length;
out(`Zawodnicy z klauzulą sell-on: ${zKl} · z opcją wykupu: ${zWyk} · bonusy czekające: ${st.bon.length}`);

out("\n=== WIADOMOŚCI RYNKU (spam?) ===");
tygodnie.sort((a, b) => a - b);
out(`Wiadomości rynku: ${wiadRynku.length} w ${tygodnie.length} tyg. · mediana/tydz. ${tygodnie[Math.floor(tygodnie.length / 2)] ?? 0} · max ${tygodnie[tygodnie.length - 1] ?? 0}`);
for (const t of wiadRynku.slice(-PROBKA)) out(`• ${t}`);

out("\n=== DETERMINIZM I MIGRACJA ===");
out(`Agencja „Jan Kowal” ×2: ${agencjaAgenta("Jan Kowal") === agencjaAgenta("Jan Kowal") ? "stała" : "RÓŻNA!"} → ${agencjaAgenta("Jan Kowal")}`);
{
  const z = Object.values(s.zawodnicy).find((x) => x.agent)!; const z2 = Object.values(s.zawodnicy).filter((x) => x.agent)[1]!;
  z.agent = AGENCI_REAL[0]; z2.agent = AGENCI_REAL[0]; delete (s as { rynekGen?: unknown }).rynekGen;
  const n = migrujRynek(s);
  out(`Migracja: zamieniono ${n} prawdziwych agentów → ${z.agent} / ${z2.agent} (${z.agent === z2.agent ? "ten sam" : "RÓŻNI"}), stan rynku: ${s.rynekGen ? "jest" : "BRAK"}`);
  out(`Nowy agent (II liga / okręgówka): ${nowyAgent(3)} · ${nowyAgent(6, "małopolskie")}`);
}
out(`Rozmiar stanu rynku w zapisie: ${(JSON.stringify(s.rynekGen).length / 1024).toFixed(1)} KB`);
