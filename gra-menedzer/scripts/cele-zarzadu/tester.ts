// Test regresji: cele zarządu (krótko- i długofalowe) po awansie, spadku, zmianie klubu i zwolnieniu — na każdym szczeblu.
// Cel długofalowy ma dotyczyć OBECNEJ ligi klubu (po spadku z Ekstraklasy nie może zostać „górna połowa Ekstraklasy”),
// po spadku — powrót (mocny / renomowany spadkowicz: natychmiastowy, cel sezonu „Awans”), po awansie — utrzymanie
// albo kolejny awans, w Ekstraklasie — puchary / górna połowa / stabilizacja wg siły kadry, budżetu i renomy.
//   npx tsx scripts/cele-zarzadu/tester.ts [--ziarna 2026,7,42] [-v]
import "../testy-gry/srodowisko"; // zaślepki natywne — przed silnikiem
import { ustawZiarno } from "../testy-gry/srodowisko";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const log = console.log; console.log = () => {}; console.warn = () => {};
const gadatliwy = process.argv.includes("-v");

async function main() {
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, nowySezon, przejmijKlub, wolneKlubyDlaZwolnionego } = await import("../../src/engine/sezon");
  const { wyznaczCelDlugo, poprawCelDlugo, rangaKlubuWLidze } = await import("../../src/engine/celeZarzadu");
  const { rozwinAtrybuty } = await import("../../src/engine/atrybuty");
  type S = ReturnType<typeof nowaGra>;
  const ziarna = arg("--ziarna", "2026,7,42").split(",").map(Number);
  let bledy = 0, testy = 0;
  const sprawdz = (ok: boolean, opis: string) => { testy++; if (!ok) { bledy++; log(`  ✗ ${opis}`); } else if (gadatliwy) log(`  ✓ ${opis}`); };
  const kluby = (s: S, p: number) => (s.ligi[p - 1]?.kluby ?? []).map((id) => s.kluby[id]).filter((k) => k && !k.rezerwaDla && !k.pozaPiramida);
  /** Siła kadry ±: wymusza wynik sezonu (spadek / awans) bez grania dniami. */
  const zmienSile = (s: S, klubId: string, d: number) => { for (const id of s.kluby[klubId].zawodnicy) { const z = s.zawodnicy[id]; if (z) { z.potencjal = Math.max(z.potencjal, z.umiej + d + 1); rozwinAtrybuty(z, d); } } };
  const opisCelu = (s: S) => `${s.ligi[s.kluby[s.mojKlub].poziom - 1]?.nazwa}: „${s.cel}” / „${s.celDlugo?.opis}” (${s.celDlugo?.typ}, start ${s.celDlugo?.startPoziom}, do ${s.celDlugo?.doSezonu}, sezon ${s.sezon})`;
  const zgodny = (s: S, kontekst: string) => {
    const k = s.kluby[s.mojKlub];
    sprawdz(!!s.celDlugo, `${kontekst}: jest cel długofalowy`);
    if (!s.celDlugo) return;
    sprawdz(s.celDlugo.startPoziom === k.poziom, `${kontekst}: cel długofalowy dotyczy obecnego szczebla (${opisCelu(s)})`);
    sprawdz(s.celDlugo.doSezonu >= s.sezon, `${kontekst}: termin celu nie minął (${opisCelu(s)})`);
    if (k.poziom > 1) sprawdz(!/Ekstraklas/.test(s.celDlugo.opis) || (k.poziom === 2 && /powrót|awans|Ekstraklasy/.test(s.celDlugo.opis)), `${kontekst}: poza Ekstraklasą cel nie dotyczy miejsca w Ekstraklasie (${opisCelu(s)})`);
    if (k.poziom === 1) sprawdz(s.cel !== "Awans" && s.celDlugo.typ !== "awans", `${kontekst}: w Ekstraklasie nie ma awansu (${opisCelu(s)})`);
    if (k.poziom > 1) sprawdz(s.cel !== "Europejskie puchary", `${kontekst}: poza Ekstraklasą cel sezonu nie dotyczy pucharów (${opisCelu(s)})`);
    if (k.poziom >= s.ligi.length) sprawdz(s.celDlugo.typ === "awans", `${kontekst}: w najniższej klasie celem jest awans (${opisCelu(s)})`);
  };
  for (const zr of ziarna) {
    // 1) Spadek na każdym szczeblu (1 → 2, 2 → 3, 4 → 5, przedostatni → ostatni): po spadku cel = powrót
    for (const p of [1, 2, 4, 7]) {
      ustawZiarno(zr * 31 + p);
      const s = nowaGra("Tester Celów");
      if (!s.ligi[p]) continue;
      const k = kluby(s, p).sort((a, b) => b.renoma - a.renoma)[0];
      rozpocznijKariere(s, k.id);
      zgodny(s, `[${zr}] start ${s.ligi[p - 1].nazwa}`);
      zmienSile(s, k.id, -25);
      nowySezon(s);
      const kk = s.kluby[s.mojKlub];
      if (s.zwolniony) { // zwolnienie po fatalnym sezonie — nowy klub, nowy cel
        const w = wolneKlubyDlaZwolnionego(s); if (w.length) { przejmijKlub(s, w[0]); zgodny(s, `[${zr}] po zwolnieniu (spadek z poziomu ${p})`); }
        continue;
      }
      if (kk.poziom !== p + 1) { if (gadatliwy) log(`  · [${zr}] poziom ${p}: brak spadku (${kk.poziom}) — pomijam`); continue; }
      zgodny(s, `[${zr}] spadek ${s.ligi[p - 1].nazwa} → ${s.ligi[p].nazwa}`);
      sprawdz(s.celDlugo?.typ === "awans" && /powrót/.test(s.celDlugo.opis), `[${zr}] po spadku z poziomu ${p} cel: powrót (${opisCelu(s)})`);
      if (s.celDlugo?.doSezonu === s.sezon) sprawdz(s.cel === "Awans", `[${zr}] „natychmiastowy powrót” = cel sezonu „Awans” (${opisCelu(s)})`);
      if (gadatliwy) log(`    ${opisCelu(s)}`);
    }
    // 2) Awans na każdym szczeblu (2 → 1, 3 → 2, 5 → 4, najniższa → wyżej): po awansie cel dla nowej ligi
    for (const p of [2, 3, 5, 0]) {
      ustawZiarno(zr * 37 + p);
      const s = nowaGra("Tester Celów");
      const pp = p === 0 ? s.ligi.length : p;
      const k = kluby(s, pp).sort((a, b) => a.renoma - b.renoma)[0];
      if (!k) continue;
      rozpocznijKariere(s, k.id);
      zgodny(s, `[${zr}] start ${s.ligi[pp - 1].nazwa}`);
      zmienSile(s, k.id, +30);
      nowySezon(s);
      const kk = s.kluby[s.mojKlub];
      if (kk.poziom >= pp) { if (gadatliwy) log(`  · [${zr}] poziom ${pp}: brak awansu — pomijam`); continue; }
      zgodny(s, `[${zr}] awans ${s.ligi[pp - 1].nazwa} → ${s.ligi[kk.poziom - 1].nazwa}`);
      if (gadatliwy) log(`    ${opisCelu(s)}`);
    }
    // 3) Zmiana klubu (inny szczebel) i zwolnienie w trakcie sezonu: cel nowego klubu, dla jego ligi
    {
      ustawZiarno(zr * 41);
      const s = nowaGra("Tester Celów");
      rozpocznijKariere(s, kluby(s, 1)[0].id);
      const nowy = kluby(s, 3)[0];
      przejmijKlub(s, nowy.id);
      zgodny(s, `[${zr}] zmiana klubu Ekstraklasa → ${s.ligi[2].nazwa}`);
      s.zwolniony = true;
      const w = wolneKlubyDlaZwolnionego(s);
      if (w.length) { przejmijKlub(s, w[w.length - 1]); zgodny(s, `[${zr}] po zwolnieniu → ${s.kluby[s.mojKlub].nazwa}`); }
    }
    // 4) Wyznaczanie celu wprost: każdy klub każdego szczebla, każdy kontekst — spójność z ligą, siłą i renomą
    {
      ustawZiarno(zr * 43);
      const s = nowaGra("Tester Celów");
      rozpocznijKariere(s, kluby(s, 1)[0].id);
      const licz: Record<string, number> = {};
      for (let p = 1; p <= s.ligi.length; p++) { // ranga liczona po klubach szczebla (k.poziom) = skład ligi
        const wgPoziomu = Object.values(s.kluby).filter((x) => x.poziom === p && !x.rezerwaDla && !x.pozaPiramida && !x.pozaLiga && !x.wycofany).length;
        sprawdz(wgPoziomu === kluby(s, p).length, `[${zr}] poziom ${p}: kluby wg poziomu (${wgPoziomu}) = skład ligi (${kluby(s, p).length})`);
      }
      for (let p = 1; p <= s.ligi.length; p++) for (const k of kluby(s, p)) {
        s.mojKlub = k.id;
        for (const kon of ["start", "awans", "spadek"] as const) {
          if (kon === "spadek" && p === 1) continue;
          if (kon === "awans" && p >= s.ligi.length) continue;
          const c = wyznaczCelDlugo(s, k.id, kon, true)!;
          testy++;
          const r = rangaKlubuWLidze(s, k.id);
          const zle = c.startPoziom !== p ? "zły szczebel"
            : p === 1 && c.typ === "awans" ? "awans z Ekstraklasy"
            : kon === "spadek" && !(c.typ === "awans" && /powrót/.test(c.opis)) ? "po spadku bez powrotu"
            : kon === "awans" && c.typ === "puchary" && r.ranga > 0.3 ? "beniaminek-średniak z celem pucharów"
            : kon === "start" && p > 1 && p < s.ligi.length && r.ranga >= 0.85 && c.typ === "awans" && k.renoma < 0.5 ? "najsłabszy klub z celem awansu"
            : kon === "start" && r.ranga <= 0.1 && c.typ === "stabilizacja" && p > 1 ? "najmocniejszy z celem stabilizacji"
            : /undefined|NaN/.test(c.opis) ? "pusty opis" : "";
          if (zle) { bledy++; log(`  ✗ [${zr}] ${k.nazwa} (${s.ligi[p - 1].nazwa}, ${kon}, ranga ${r.ranga.toFixed(2)}, renoma ${k.renoma.toFixed(2)}): ${zle} — „${c.opis}”`); }
          licz[`${p}:${kon}:${c.typ}`] = (licz[`${p}:${kon}:${c.typ}`] ?? 0) + 1;
        }
      }
      if (gadatliwy) log(`  rozkład celów [${zr}]: ${Object.entries(licz).map(([a, b]) => `${a}=${b}`).join(" ")}`);
      // stary zapis: spadek z Ekstraklasy z celem „górna połowa Ekstraklasy” — migracja liczy cel od nowa
      const k2 = kluby(s, 2)[0]; s.mojKlub = k2.id; s.zwolniony = false;
      s.celDlugo = { opis: "utrzymać klub w górnej połowie Ekstraklasy przez 3 sezony", typ: "gornapolowa", doSezonu: s.sezon + 2, startPoziom: 1 }; s.cel = "Europejskie puchary";
      poprawCelDlugo(s);
      zgodny(s, `[${zr}] migracja starego zapisu (spadek z celem Ekstraklasy)`);
      sprawdz(s.celDlugo?.typ === "awans", `[${zr}] migracja: po spadku cel = powrót (${opisCelu(s)})`);
    }
  }
  log(`${bledy ? "✗" : "✓"} cele zarządu: ${testy} sprawdzeń, błędów ${bledy}`);
  process.exit(bledy ? 1 : 0);
}
main();
