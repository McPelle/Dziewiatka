// Tester reżysera wydarzeń: symulacja kilku sezonów dzień po dniu (jak w grze) na różnych szczeblach.
// Sprawdza częstość (nie spam, nie pustka), rozkład kategorii, łańcuchy i decyzje; drukuje próbkę tekstów.
// Uruchom: npx tsx scripts/wydarzenia/symulacja.ts [sezony=3] [szczeble=1,4,6,8] [polityka=losowo|domyslna] [probka=12]
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
// SCIEZKA=<indeks> — region z prawdziwymi klubami (domyślnie świat z generowanymi klubami niższych lig)
const sciezka = process.env.SCIEZKA != null ? SCIEZKI[Number(process.env.SCIEZKA)] : undefined;
import { rozpocznijKariere, nowySezon } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { ustawAutoBadania } from "../../src/engine/extranet";
import { decyzjeRezysera, podejmijDecyzje, stanRezysera, sluchaczeWiadomosci } from "../../src/engine/generatorWydarzen";
import { rng } from "../../src/engine/generatorWydarzen/los";
import type { StanGry } from "../../src/engine/types";

const [, , sez = "3", szcz = "1,4,6,8", polityka = "losowo", prob = "12"] = process.argv;
const SEZONY = Number(sez), PROBKA = Number(prob);
let biezace: string[] = [];
sluchaczeWiadomosci.push((t) => biezace.push(t));

for (const poz of szcz.split(",").map(Number)) {
  const s: StanGry = (sciezka ? nowaGra("Tester", sciezka) : nowaGra("Tester"));
  const klub = s.ligi[poz - 1].kluby[5]; rozpocznijKariere(s, klub);
  const st = stanRezysera(s);
  const probki: string[] = []; let decyzje = 0; const widziane = new Set<string>();
  const tygodnie: number[] = [];
  const wSezonie: { sezon: number; dni: number; starty: number; swiat: number; wiad: number; decyzje: number; maxPrzerwa: number; kat: Record<string, number> }[] = [];
  for (let n = 0; n < SEZONY && !s.zwolniony; n++) {
    const h0 = st.historia.length; let dni = 0; let wiad = 0; let dec = 0; let tydz = 0, dzTyg = 0;
    const dniWyd: number[] = [];
    while (!s.koniecSezonu && !s.zwolniony && dni++ < 700) {
      ustawAutoBadania(s, true);
      const hPrzed = st.historia[0];
      dalejDzien(s);
      if (st.historia[0] !== hPrzed) dniWyd.push(dni);
      // gracz odpowiada (albo nie — polityka „domyslna” czeka na termin)
      for (const d of decyzjeRezysera(s)) if (!widziane.has(d.id)) { widziane.add(d.id); probki.push(`[${s.sezon} k${s.kolejka + 1}] 📌 ${d.decyzja.tytul}: ${d.decyzja.tekst} [${d.decyzja.opcje.map((o) => o.etykieta).join(" | ")}]`); }
      if (polityka === "losowo") for (const d of decyzjeRezysera(s)) { const r = rng(`test|${d.id}`); if (r.szansa(0.85)) { podejmijDecyzje(s, d.id, r.wybierz(d.decyzja.opcje).id); dec++; } }
      for (const w of biezace) { wiad++; tydz++; if (!/czeka na Twoją decyzję/.test(w)) probki.push(`[${s.sezon} k${s.kolejka + 1}] ${w}`); }
      biezace = [];
      if (++dzTyg === 7) { tygodnie.push(tydz); tydz = 0; dzTyg = 0; }
    }
    const nowe = st.historia.slice(0, st.historia.length - h0);
    const kat: Record<string, number> = {}; for (const h of nowe) kat[h.szablon] = (kat[h.szablon] ?? 0) + 1;
    let maxPrzerwa = 0; for (let i = 1; i < dniWyd.length; i++) maxPrzerwa = Math.max(maxPrzerwa, dniWyd[i] - dniWyd[i - 1]);
    wSezonie.push({ sezon: s.sezon, dni, starty: nowe.filter((h) => h.kategoria !== "swiat").length, swiat: nowe.filter((h) => h.kategoria === "swiat").length, wiad, decyzje: dec, maxPrzerwa, kat });
    decyzje += dec;
    if (s.zwolniony) break;
    nowySezon(s);
  }
  console.log(`\n══════ ${s.ligi[poz - 1].nazwa} (poziom ${poz}) — ${s.kluby[s.mojKlub]?.nazwa ?? klub} ══════`);
  for (const x of wSezonie) console.log(`sezon ${x.sezon}: ${x.dni} dni · wydarzeń klubu ${x.starty} (co ${(x.dni / Math.max(1, x.starty)).toFixed(1)} dni) · świat ${x.swiat} · wiadomości reżysera ${x.wiad} (${(x.wiad / (x.dni / 7)).toFixed(2)}/tydz.) · decyzje gracza ${x.decyzje} · najdłuższa cisza ${x.maxPrzerwa} dni\n   ${Object.entries(x.kat).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k}:${v}`).join(" ")}`);
  const hist = new Map<number, number>(); for (const t of tygodnie) hist.set(Math.min(5, t), (hist.get(Math.min(5, t)) ?? 0) + 1);
  console.log(`rozkład wiadomości reżysera na tydzień: ${[0, 1, 2, 3, 4, 5].map((k) => `${k}${k === 5 ? "+" : ""}:${hist.get(k) ?? 0}`).join(" ")} · napięcie teraz ${st.napiecie.toFixed(0)} · aktywne łańcuchy ${st.aktywne.length}`);
  if (s.zwolniony) console.log("(trener zwolniony — symulacja przerwana)");
  const r = rng(`probka|${poz}`);
  for (const p of r.tasuj(probki).slice(0, PROBKA)) console.log("  • " + p.replace(/\n/g, " "));
}
