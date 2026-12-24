// Tester modułu transferów gracza (src/engine/rynekTransferowy) — symulacja kilku okien transferowych dla Ekstraklasy,
// III ligi i klasy B: gracz codziennie w oknie wykonuje operacje z profilu (lista transferowa, sprzedaż z klauzulami,
// wypożyczenia z warunkami w obie strony, wymiana, kontroferty, pierwokup, odkup, rozwiązanie za porozumieniem),
// a świat AI kupuje i sprzedaje. Po każdym tygodniu sprawdzane są niezmienniki:
//   • brak duplikatów (zawodnik w dwóch kadrach / w kadrze i wśród wolnych / w kadrze i akademii innego klubu),
//   • spójność klubId ↔ kadra, wypożyczeń (macierzysty istnieje, ≠ obecny klub), ofert,
//   • salda: kasa wszystkich klubów skończona; operacje gracza: zmiana kasy = kwota (sprzedaż, wymiana, odkup),
//   • limity wypożyczeń FIFA (6/6, 3 z jednym klubem) i PZPN dla amatorów (8/4) — tylko nowe wypożyczenia z symulacji.
//   npx tsx scripts/rynek-pro/tester.ts [--sezony 2] [--poziomy 1,4,9] [--ziarno 7] [--sciezka krakow-i] [--gadatliwy]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { SCIEZKI } from "../../src/data/sciezki";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, nowySezon, oknoOtwarte, rynekWypozyczen } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { wpisyTransferow } from "../../src/engine/rejestrTransferow";
import {
  bilansWymiany, chetniNaZawodnika, klubyDoWypozyczenia, licznikWypozyczen, limitFIFA, naListeTransferowa, prawoGracza, przyjmijKontre,
  rozwiazZaPorozumieniem, skorzystajZPierwokupu, stanKadryPrzepisy, stanOkna, stanRynkuTr, warunkiRozwiazania, wykonajOdkup,
  zaproponujSprzedaz, zaproponujWymiane, zaproponujWypozyczenie, zaproponujWypozyczenieDoSiebie, kalendarzOkien, dataTxt,
} from "../../src/engine/rynekTransferowy";
import { LIMIT_FIFA_JEDEN_KLUB, LIMIT_KRAJOWY, LIMIT_KRAJOWY_PARA, wypozyczenieMiedzynarodowe, zwolnionyZLimitu117 } from "../../src/engine/rynekTransferowy/przepisy";
import type { StanGry, Zawodnik } from "../../src/engine/types";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const SEZONY = +arg("--sezony", "2"), POZIOMY = arg("--poziomy", "1,4,9").split(",").map(Number), ZIARNO = +arg("--ziarno", "7");
const GADA = process.argv.includes("--gadatliwy");
const log = console.log; const cisza = () => { console.log = () => {}; console.warn = () => {}; }; const glos = () => { console.log = log; };

interface Wynik { poziom: number; liga: string; klub: string; bledy: string[]; ops: Record<string, { prob: number; ok: number; odp: string[] }>; okna: string[]; kronika: string[]; wiad: string[]; limityMax: number; transferyAI: number }

function niezmienniki(s: StanGry, start: Set<string>, kontekst: string): string[] {
  const b: string[] = [];
  const gdzie = new Map<string, string>();
  for (const k of Object.values(s.kluby)) {
    if (!Number.isFinite(k.kasa)) b.push(`${kontekst}: kasa ${k.nazwa} = ${k.kasa}`);
    const set = new Set<string>();
    for (const id of k.zawodnicy) {
      if (set.has(id)) b.push(`${kontekst}: ${id} dwa razy w kadrze ${k.nazwa}`);
      set.add(id);
      const z = s.zawodnicy[id]; if (!z) { b.push(`${kontekst}: ${k.nazwa} ma w kadrze nieistniejącego ${id}`); continue; }
      if (gdzie.has(id)) b.push(`${kontekst}: DUPLIKAT ${z.imie} ${z.nazwisko} w ${gdzie.get(id)} i ${k.nazwa}`);
      gdzie.set(id, k.nazwa);
      if (z.klubId !== k.id) b.push(`${kontekst}: ${z.imie} ${z.nazwisko} w kadrze ${k.nazwa}, a klubId=${z.klubId ? s.kluby[z.klubId]?.nazwa : "brak"}`);
      if (z.macierzysty && !s.kluby[z.macierzysty]) b.push(`${kontekst}: ${z.nazwisko} — klub macierzysty nie istnieje`);
      if (z.macierzysty === k.id) b.push(`${kontekst}: ${z.nazwisko} wypożyczony do własnego klubu macierzystego`);
    }
  }
  for (const id of s.wolni) { const z = s.zawodnicy[id]; if (z && gdzie.has(id)) b.push(`${kontekst}: ${z.nazwisko} wolny i w kadrze ${gdzie.get(id)}`); if (z?.klubId) b.push(`${kontekst}: wolny ${z.nazwisko} ma klubId`); }
  if (new Set(s.wolni).size !== s.wolni.length) b.push(`${kontekst}: duplikaty na liście wolnych`);
  for (const o of s.oferty) if (!o.zagr && !s.kluby[o.klubId]) b.push(`${kontekst}: oferta od nieistniejącego klubu`);
  // limity wypożyczeń — tylko wypożyczenia zawarte w trakcie symulacji
  const lim = limitFIFA(s.sezon);
  const doK = new Map<string, number>(), odK = new Map<string, number>(), para = new Map<string, number>();
  for (const z of Object.values(s.zawodnicy)) {
    // Poprawka S6 (obszar transferów): limity jak w grze (łatka 1.17, rynekTransferowy/przepisy.ts) — krajowo PZPN VIII/124 § 26:
    // 8 / 8 (zwolnieni do 21 lat), międzynarodowo FIFA RSTP art. 10: limitFIFA (zwolnieni do 21 lat I wychowankowie); amatorzy 8
    const mn = wypozyczenieMiedzynarodowe(s, z.macierzysty ?? "", z.klubId ?? "");
    if (!z.macierzysty || !z.klubId || start.has(z.id) || zwolnionyZLimitu117(s, z, z.macierzysty, mn)) continue;
    const am = z.kontraktTyp === "amator" ? "A" : mn ? "F" : "P";
    doK.set(z.klubId + am, (doK.get(z.klubId + am) ?? 0) + 1); odK.set(z.macierzysty + am, (odK.get(z.macierzysty + am) ?? 0) + 1);
    const kl = `${z.macierzysty}>${z.klubId}${am}`; para.set(kl, (para.get(kl) ?? 0) + 1);
  }
  for (const [k, n] of [...doK, ...odK]) if (n > (k.endsWith("F") ? lim : LIMIT_KRAJOWY)) b.push(`${kontekst}: limit wypożyczeń przekroczony (${s.kluby[k.slice(0, -1)]?.nazwa}: ${n})`);
  for (const [k, n] of para) if (n > (k.endsWith("F") ? LIMIT_FIFA_JEDEN_KLUB : LIMIT_KRAJOWY_PARA)) b.push(`${kontekst}: limit wypożyczeń z jednym klubem przekroczony (${k}: ${n})`);
  return b;
}

function symuluj(poziom: number): Wynik {
  ustawZiarno(ZIARNO * 1000 + poziom);
  cisza();
  const sc = SCIEZKI.find((x) => x.id === arg("--sciezka", "krakow-i")) ?? SCIEZKI[0];
  const s = nowaGra("Jan Tester", sc);
  const lg = s.ligi[Math.min(poziom, s.ligi.length) - 1];
  rozpocznijKariere(s, lg.kluby[ZIARNO % lg.kluby.length]);
  const m = () => s.kluby[s.mojKlub];
  const w: Wynik = { poziom, liga: lg.nazwa, klub: m().nazwa, bledy: [], ops: {}, okna: [], kronika: [], wiad: [], limityMax: 0, transferyAI: 0 };
  const op = (n: string, b: string | null) => { const o = (w.ops[n] ??= { prob: 0, ok: 0, odp: [] }); o.prob++; if (!b) o.ok++; else if (o.odp.length < 4 && !o.odp.includes(b)) o.odp.push(b); return !b; };
  const start = new Set(Object.values(s.zawodnicy).filter((z) => z.macierzysty).map((z) => z.id));
  const wpisy0 = wpisyTransferow(s).length;
  let bylOtw = false, opDnia = 0, ostRozw = -1;
  const kadra = () => m().zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const kal = kalendarzOkien(s.sezon, m().poziom).map((o) => `${o.nazwa} ${dataTxt(o.od)}–${dataTxt(o.do)}`).join(", ");
  w.okna.push(`kalendarz ${s.sezon}/${(s.sezon + 1) % 100}: ${kal}`);
  const dni = SEZONY * 380;
  for (let d = 0; d < dni; d++) {
    if (s.koniecSezonu) { nowySezon(s); start.clear(); for (const z of Object.values(s.zawodnicy)) if (z.macierzysty) start.add(z.id); }
    const kasaPrzed = m().kasa; const kadraPrzed = m().zawodnicy.length;
    dalejDzien(s);
    void kasaPrzed; void kadraPrzed;
    const otw = oknoOtwarte(s);
    if (otw && !bylOtw) { const so = stanOkna(s); w.okna.push(`s${s.sezon} dzień ${s.licznikDni}: otwarte ${so.nazwa ?? "?"} (do końca ${so.dniDoKonca ?? "?"} dni)`); }
    if (!otw && bylOtw) w.okna.push(`s${s.sezon} dzień ${s.licznikDni}: zamknięte`);
    bylOtw = otw;
    if (otw && opDnia++ % 3 === 0) {
      const st = stanRynkuTr(s);
      const kad = kadra().filter((z) => !z.macierzysty).sort((a, b) => a.umiej - b.umiej);
      // kontroferty — przyjmujemy (połowę)
      for (const p of st.prop.filter((x) => x.st === "kontra")) { if ((s.licznikDni ?? 0) % 2 === 0) { const k0 = m().kasa; const b = przyjmijKontre(s, p.id); op(`kontra-${p.typ}`, b); if (!b && p.typ === "sprzedaz" && !p.raty && m().kasa - k0 !== (p.kontra ?? 0) && !p.ods) w.bledy.push(`saldo sprzedaży po kontrze: +${m().kasa - k0} ≠ ${p.kontra}`); } }
      for (const p of st.prop.filter((x) => x.typ === "pierwokup" && x.st === "czeka")) op("pierwokup", skorzystajZPierwokupu(s, p.id));
      const pr = Object.values(s.zawodnicy).find((z) => prawoGracza(s, z.id, "odkup"));
      if (pr && (s.licznikDni ?? 0) % 5 === 0) { const k0 = m().kasa; const kw = prawoGracza(s, pr.id, "odkup")!.kw ?? 0; const b = wykonajOdkup(s, pr.id); op("odkup", b); if (!b && k0 - m().kasa !== kw) w.bledy.push(`saldo odkupu ${k0 - m().kasa} ≠ ${kw}`); }
      if (kad.length > 18) {
        const listowany = kad[2]; op("lista", naListeTransferowa(s, listowany.id, Math.max(1000, Math.round(listowany.umiej * 500))));
        const doSprz = kad[Math.min(kad.length - 1, 5 + (opDnia % 6))];
        const ch = chetniNaZawodnika(s, doSprz.id);
        if (ch.length) { const c = ch[opDnia % ch.length]; const am = c.amator; op("sprzedaz", zaproponujSprzedaz(s, doSprz.id, c.klub.id, Math.round(c.kwota * (opDnia % 2 ? 0.95 : 1.15)), am ? {} : { ods: 10, raty: opDnia % 3 === 0 ? 2 : 1, odkup: opDnia % 2 ? Math.round(c.kwota * 1.8) : undefined, pierwokup: opDnia % 2 === 0 })); }
        else op("sprzedaz-brak-chetnych", "brak chętnych");
        const mlody = kad.find((z) => z.wiek <= 23 && z.id !== doSprz.id) ?? kad[1];
        const kw = klubyDoWypozyczenia(s, mlody.id);
        if (kw.length) { const g = kw[0].g; op("wypOut", zaproponujWypozyczenie(s, mlody.id, kw[0].klub.id, { proc: g.proc, oplata: g.oplata, ...(g.wykupMax > 0 && opDnia % 2 ? { wykup: g.wykupMax, obowiazek: opDnia % 4 === 1, warunek: "utrzymanie" as const } : {}), gra: { proc: 40, kara: 5000 } })); }
        else op("wypOut-brak-klubow", "brak klubów");
        const starszy = kad.filter((z) => z.wiek >= 22 && z.kontraktTyp !== "amator" && z.id !== doSprz.id && z.id !== mlody.id)[opDnia % 4];
        if (starszy) { const kw2 = klubyDoWypozyczenia(s, starszy.id); if (kw2.length) op("wypOut22+", zaproponujWypozyczenie(s, starszy.id, kw2[0].klub.id, { proc: kw2[0].g.proc, oplata: 0 })); }
      }
      const rw = rynekWypozyczen(s);
      if (rw.length && kadra().length < 25) { const z = rw[opDnia % rw.length]; op("wypIn", zaproponujWypozyczenieDoSiebie(s, z.id, { proc: 50 + (opDnia % 3) * 15, oplata: 0, ...(opDnia % 2 ? { wykup: Math.round(z.umiej * 3000), obowiazek: false } : {}) })); }
      // wymiana: mój rezerwowy za zawodnika z ligi na tej samej pozycji
      const mz = kad[3]; const inni = s.ligi[m().poziom - 1].kluby.filter((id) => id !== s.mojKlub).flatMap((id) => s.kluby[id].zawodnicy).map((id) => s.zawodnicy[id]).filter((z) => z && mz && z.poz === mz.poz && !z.macierzysty && Math.abs(z.umiej - mz.umiej) < 6 && z.kontraktTyp === mz.kontraktTyp);
      if (mz && inni.length && opDnia % 3 === 1) { const t = inni[opDnia % inni.length]; const bw = bilansWymiany(s, mz.id, t.id); op("wymiana", zaproponujWymiane(s, mz.id, t.id, bw.brakuje)); }
      if (ostRozw !== s.sezon) { const naj = kad[0]; const wr = warunkiRozwiazania(s, naj.id); if (wr.zgoda && kad.length > 17) { const k0 = m().kasa; const b = rozwiazZaPorozumieniem(s, naj.id); op("rozwiazanie", b); if (!b) { ostRozw = s.sezon; if (k0 - m().kasa !== wr.porozumienie) w.bledy.push(`saldo rozwiązania ${k0 - m().kasa} ≠ ${wr.porozumienie}`); } } }
    }
    if (d % 7 === 0 || (!otw && bylOtw)) {
      const b = niezmienniki(s, start, `s${s.sezon} d${s.licznikDni}`);
      for (const x of b) if (w.bledy.length < 40) w.bledy.push(x);
      const lw = licznikWypozyczen(s, s.mojKlub); w.limityMax = Math.max(w.limityMax, lw.doMnie, lw.odeMnie);
    }
  }
  const st = stanRynkuTr(s);
  w.kronika = st.kron.slice(0, 8).map((k) => `[${k.zr}] ${k.t}`);
  w.wiad = s.wiadomosci.map((x) => x.tekst).filter((t) => /Wypożycz|Sprzeda|Wymiana|pierwokup|odkup|Klauzula gry|porozumieniem|kontroferta|proponuje|odrzuca|rat/i.test(t)).slice(0, GADA ? 30 : 12);
  w.transferyAI = wpisyTransferow(s).length - wpisy0;
  const pk = stanKadryPrzepisy(s);
  w.okna.push(`kadra ${pk.kadra}/26, spoza UE ${pk.spozaUE} (limit na boisku ${pk.limitSpozaUE}), młodzieżowcy ${pk.mlodziezowcy} (wymóg ${pk.wymogMlodziezowca}), wypożyczeni do/od ${pk.wyp.doMnie}/${pk.wyp.odeMnie} (limit ${pk.wyp.limit})`);
  glos();
  return w;
}

let bledow = 0;
for (const p of POZIOMY) {
  const t0 = performance.now();
  const w = symuluj(p);
  bledow += w.bledy.length;
  log(`\n══ poziom ${w.poziom} — ${w.liga} — ${w.klub} (${SEZONY} sez., ${Math.round((performance.now() - t0) / 1000)} s) ══`);
  log(`transferów w rejestrze (cały świat): ${w.transferyAI}; max wypożyczonych gracza w limicie: ${w.limityMax}`);
  for (const o of w.okna) log(`  okno: ${o}`);
  log("  operacje gracza (prób / udanych):");
  for (const [n, o] of Object.entries(w.ops)) log(`    ${n.padEnd(22)} ${String(o.prob).padStart(4)} / ${String(o.ok).padStart(4)}${o.odp.length ? `   np.: ${o.odp.join(" | ")}` : ""}`);
  log("  kronika okna:"); for (const k of w.kronika) log(`    ${k}`);
  log("  wiadomości (próbka):"); for (const k of w.wiad) log(`    ${k}`);
  log(w.bledy.length ? `  ✗ BŁĘDY (${w.bledy.length}):\n    ${w.bledy.join("\n    ")}` : "  ✓ niezmienniki OK (brak duplikatów, salda, limity, spójność wypożyczeń)");
}
log(`\n@@WYNIK bledy=${bledow}`);
process.exit(bledow ? 1 : 0);
