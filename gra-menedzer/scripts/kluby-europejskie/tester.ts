// Tester danych prawdziwych klubów europejskich: pokrycie uczestników LM/LE/LK 2026/27 (faza ligowa + eliminacje),
// źródła, kadry (kompletność pól, wiek, numery), trenerzy, stadiony (+ OSM), stroje (3 komplety + bramkarze), historia.
// Herby: audyt prawdziwy vs generowany herb KAŻDEGO klubu obcego w danych gry (Polacy za granicą, kadry reprezentacji, LM/LE/LK,
// kluby-goście, zawodnicy klubów europejskich, kariery, wypożyczenia, rynek, transfery, trenerzy, sparingi) — herbyGry.ts.
// Użycie:  npx tsx scripts/kluby-europejskie/tester.ts [--klub "Real Madryt"] [--szczegoly] [--herby] [--herby-lista]
//          (--herby: tylko audyt herbów; zły herb — ta sama nazwa → różne herby, jeden herb u dwóch klubów — to błąd)
import { audytHerbow, wypiszAudyt } from "./herbyGry";
import { kadraKlubuEuro, kompletyPola, rolaPl, pokrycieEuro, wczytajKlubEuro, historiaZawodnikaEuro, wiekNaDzien } from "../../src/engine/klubyEuropejskieRealne";

const arg = (n: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : undefined; };
const proc = (a: number, b: number) => (b ? `${((100 * a) / b).toFixed(1)}%` : "—");

async function main() {
  if (process.argv.includes("--herby")) { if (wypiszAudyt(audytHerbow(), process.argv.includes("--herby-lista"))) process.exitCode = 1; return; }
  const p = await pokrycieEuro();
  const uz = new Map(p.uzupelnienia.map((u) => [u.id, u]));
  const ids = Object.keys(p.szczegoly);
  const fl = ids.filter((id) => p.szczegoly[id].udzial.some((u) => u.etap === "faza ligowa"));
  const bledy: string[] = [], ostrz: string[] = [];
  const st = { kadra: 0, zaw: 0, dob: 0, wzrost: 0, waga: 0, numer: 0, kraj: 0, hist: 0, trener: 0, sztab: 0, stadion: 0, poj: 0, geo: 0, osm: 0, miasto: 0, adresSt: 0, stroje2: 0, stroje3: 0, wzor: 0, kolnierz: 0, sezon2627: 0, zrodla: 0, wsp: 0, bramkarze: 0, mecze: 0, meczeKl: 0, sukcesy: 0, legendy: 0, stSmaczki: 0, frekw: 0 };
  for (const id of ids) {
    const u = uz.get(id), s = p.szczegoly[id];
    if (!u) { bledy.push(`${id}: brak rekordu w uzupelnienia.ts`); continue; }
    if (!(u.zrodla?.length && u.zrodla.every((z) => /^https?:\/\//.test(z)))) bledy.push(`${id}: brak/niepoprawne źródła`); else st.zrodla++;
    const kd = p.kadry[id] ?? [];
    if (kd.length >= 18) st.kadra++; else ostrz.push(`${id}: kadra ${kd.length} zawodników`);
    const numery = new Map<number, number>();
    for (const [im, nz, dob, kraj, poz, , nr, h, w] of kd) {
      st.zaw++;
      if (dob) { st.dob++; const wiek = wiekNaDzien(dob, "2026-12-03")!; if (wiek < 15 || wiek > 50) bledy.push(`${id}: ${im} ${nz} — wiek ${wiek}`); else if (wiek > 42) ostrz.push(`${id}: ${im} ${nz} — wiek ${wiek} (wg zgłoszenia UEFA)`); }
      if (h) st.wzrost++; if (w) st.waga++; if (kraj) st.kraj++;
      if (nr) { st.numer++; numery.set(nr, (numery.get(nr) ?? 0) + 1); }
      if (!["BR", "OBR", "POM", "NAP"].includes(poz)) bledy.push(`${id}: ${nz} — pozycja ${poz}`);
      if (p.historia[`${id}|${nz}|${dob}`]) st.hist++;
    }
    const dubel = [...numery].filter(([, n]) => n > 1).map(([nr]) => nr);
    if (dubel.length) ostrz.push(`${id}: powtórzone numery ${dubel.join(", ")}`);
    if (u.trener?.nazwisko) st.trener++; else ostrz.push(`${id}: brak trenera`);
    if (s.sztab?.length) st.sztab++;
    if (u.stadion) st.stadion++; else ostrz.push(`${id}: brak stadionu`);
    if (u.pojemnosc) st.poj++;
    if (s.lat != null) st.geo++;
    if (u.miasto) st.miasto++; else ostrz.push(`${id}: brak miasta`);
    if (s.adresStadionu) st.adresSt++;
    if (p.otoczenie[id]) st.osm++;
    const k = kompletyPola(u.stroje);
    if (k.length >= 2) st.stroje2++; else ostrz.push(`${id}: stroje ${k.length}/3`);
    if (k.length >= 3) st.stroje3++;
    if (u.stroje?.domowy?.wzor) st.wzor++;
    if (u.stroje?.domowy?.kolnierz) st.kolnierz++;
    if (u.stroje?.sezon === "2026/27") st.sezon2627++;
    if (s.wspUefa != null) st.wsp++;
    if (u.stroje?.bramkarz?.length) st.bramkarze++;
    const sm = s.smaczki;
    if (sm) {
      if (!sm.zrodla.length || !sm.zrodla.every((z) => /^https:\/\//.test(z))) bledy.push(`${id}: smaczki bez źródła`);
      if (sm.meczeZPolska?.length) { st.meczeKl++; st.mecze += sm.meczeZPolska.length; }
      for (const m of sm.meczeZPolska ?? []) if (!m.rywal || !m.wyniki.some((w) => /\d–\d/.test(w))) bledy.push(`${id}: mecz z polskim klubem bez wyniku (${m.sezon} ${m.rywal})`);
      if (sm.sukcesyEuropa?.length) st.sukcesy++;
      if (sm.legendy?.length) st.legendy++;
      if (sm.stadion) st.stSmaczki++;
      if (sm.stadion?.rekordFrekwencji) st.frekw++;
    }
  }
  const n = ids.length;
  console.log(`KLUBY EUROPEJSKIE 2026/27 — ${n} klubów (faza ligowa: ${fl.length}/108), zawodników ${st.zaw}`);
  console.log(`  źródła (URL)          ${st.zrodla}/${n}`);
  console.log(`  kadra ≥18             ${st.kadra}/${n}   data ur. ${proc(st.dob, st.zaw)} · wzrost ${proc(st.wzrost, st.zaw)} · waga ${proc(st.waga, st.zaw)} · numer ${proc(st.numer, st.zaw)} · narodowość ${proc(st.kraj, st.zaw)}`);
  console.log(`  historia kariery      ${proc(st.hist, st.zaw)} zawodników (Wikidane P54 + infoboksy en)`);
  console.log(`  trener                ${st.trener}/${n}   sztab: ${st.sztab}/${n}`);
  console.log(`  stadion               ${st.stadion}/${n}   pojemność ${st.poj}/${n} · współrzędne ${st.geo}/${n} · otoczenie OSM ${st.osm}/${n} · miasto ${st.miasto}/${n} · adres stadionu ${st.adresSt}/${n}`);
  console.log(`  stroje                ≥2 komplety ${st.stroje2}/${n} · 3 komplety ${st.stroje3}/${n} · sezon 2026/27 ${st.sezon2627}/${n} · wzór ${st.wzor} · kołnierz ${st.kolnierz}`);
  console.log(`  bramkarze             ${st.bramkarze}/${n} realnych (artykuły sezonowe 2026/27) · reszta → generator gry (strojeDane.kity)`);
  console.log(`  współczynnik UEFA     ${st.wsp}/${n}`);
  console.log(`  smaczki               mecze z polskimi klubami: ${st.mecze} w ${st.meczeKl} klubach · sukcesy w Europie ${st.sukcesy} · legendy ${st.legendy} · stadion (infoboks) ${st.stSmaczki}, rekord frekwencji ${st.frekw}`);
  const flBez = fl.filter((id) => (p.kadry[id] ?? []).length < 18 || !uz.get(id)?.stroje || !uz.get(id)?.trener);
  console.log(`  faza ligowa z brakami ${flBez.length}: ${flBez.join(", ") || "—"}`);
  if (process.argv.includes("--szczegoly")) { for (const o of ostrz) console.log("  ⚠ " + o); }
  else console.log(`  ostrzeżeń ${ostrz.length} (--szczegoly pokaże)`);
  for (const b of bledy) console.log("  ✗ " + b);
  // próbka: klub
  const nazwa = arg("--klub") ?? "Real Madryt";
  const k = await wczytajKlubEuro(nazwa, "2026-12-03");
  if (!k) { console.log(`✗ nie znaleziono klubu „${nazwa}”`); process.exitCode = 1; return; }
  console.log(`\n${k.nazwa} (${k.kraj}) · ${k.miasto ?? "?"} · zał. ${k.zalozony ?? "?"} · ${k.stadion ?? "?"} (${k.pojemnosc ?? "?"}) · trener ${k.trener?.imie ?? ""} ${k.trener?.nazwisko ?? "?"}`);
  for (const c of kompletyPola(k.stroje)) console.log(`  strój ${c.nazwa}: ${c.baza}/${c.dodatek} ${c.wzor}, spodenki ${c.spodenki}, getry ${c.getry}${c.kolnierz ? `, kołnierz ${c.kolnierz}` : ""}`);
  for (const z of k.zawodnicy.slice(0, 30)) console.log(`  ${String(z.numer ?? "").padStart(2)} ${z.pozycja.padEnd(3)} ${(z.imie + " " + z.nazwisko).padEnd(28)} ${z.kraj ?? "—"} · ${z.wiek ?? "?"} l. · ${z.wzrost ?? "?"} cm · DNA ${z.dna}`);
  const zh = k.zawodnicy.find((z) => z.dataUr);
  if (zh) { const h = await historiaZawodnikaEuro(k.id, zh); console.log(`  kariera ${zh.nazwisko}: ${h ? h.h.map((w) => `${w[0]} ${w[1]}–${w[2] || ""}`).join("; ") : "—"}`); }
  for (const m of k.szczegoly?.smaczki?.meczeZPolska ?? []) console.log(`  vs PL: ${m.sezon} ${m.rozgrywki} ${m.runda} — ${m.rywal}: ${m.wyniki.join(" / ")}`);
  for (const x of k.szczegoly?.smaczki?.sukcesyEuropa ?? []) console.log(`  sukces: ${x}`);
  if (k.szczegoly?.smaczki?.legendy) console.log(`  legendy: ${k.szczegoly.smaczki.legendy.join(", ")}`);
  console.log(`  ludzie: ${k.ludzie.map((o) => `${rolaPl(o.rola)}: ${o.imie} ${o.nazwisko}`).join(" · ")}`);
  const unik = new Set([...k.zawodnicy, ...k.ludzie].map((o) => o.dna));
  if (unik.size !== k.zawodnicy.length + k.ludzie.length) bledy.push(`${k.id}: powtórzone DNA`);
  // zgodność z formatem generatora pucharów
  const kd = await kadraKlubuEuro(k.id);
  if (kd.length !== k.zawodnicy.length) bledy.push("kadraKlubuEuro ≠ wczytajKlubEuro");
  if (wypiszAudyt(audytHerbow(), process.argv.includes("--herby-lista"))) bledy.push("złe herby klubów obcych (wyżej)");
  if (bledy.length) { console.log(`\n✗ błędów: ${bledy.length}`); process.exitCode = 1; } else console.log("\n✓ bez błędów krytycznych");
}
main();
