// Punkt 7 — Galeria Sław klubu. Członkowie: legendy (zakończone kariery z archiwum emerytur świata — engine/koniecKariery,
// status zasłużonego), wychowankowie, snajperzy, zasłużeni czynni zawodnicy (250 meczów albo 90 goli w barwach klubu),
// były zawodnik-gracz po karierze. Wprowadzenie po przełomie sezonu (najwyżej 3 osoby), uroczystość w przerwie meczu.
// Kluby od III ligi w dół mają generowaną historię (2–4 dawne legendy, z rekordami klubu do pobicia); kluby szczebla
// centralnego zaczynają z pustą galerią (bez wymyślania prawdziwych ludzi) — wypełnia się w trakcie gry.
import type { StanGry, Zawodnik, Klub } from "../types";
import { czyKZ, logS, losS, stanSmaczkow } from "./stan";
import { zastosujSkutki } from "./wplyw";
import { slotyOsoby, tekstS } from "./rozmowy";
import { zarejestrujSmaczek, type KontekstDnia } from "./rejestr";
import type { CzlonekGalerii, KlubS } from "./typy";
import { osobaZKlucza } from "../generatorRozmow/osobowosc";
import { dorobekWKlubie } from "../koniecKariery/ceremonia";
import { dodajWiadomosc } from "../skrzynka";
import { odm } from "../losuj";

const POZ = ["BR", "OBR", "POM", "NAP"];
const gl = (g: number) => odm(g, "gol", "gole", "goli");
/** „230 meczów i 94 gole” / „419 meczów bez gola”. */
const mg = (m: number, g: number) => `${odm(m, "mecz", "mecze", "meczów")}${g > 0 ? ` i ${gl(g)}` : " bez gola"}`;
/** Generowana historia klubu (III liga i niżej). Deterministyczna z klubu. */
export function seedGalerii(s: StanGry, k: Klub, ks: KlubS) {
  if (ks.seed) return; ks.seed = true;
  if (k.poziom < 4) return;
  const r = losS(s, "galeria-seed", k.id);
  const ile = r.int(2, 4);
  for (let i = 0; i < ile; i++) {
    const os = osobaZKlucza(`galeria|${k.id}|${i}`, 0);
    const od = r.int(1958, 2004); const lat = r.int(9, 17);
    const poz = r.wybierz(POZ); const mecze = r.int(180, 430); const gole = poz === "NAP" ? r.int(80, 190) : poz === "POM" ? r.int(25, 80) : r.int(2, 25);
    const kategoria: CzlonekGalerii["kategoria"] = poz === "NAP" && gole >= 120 ? "snajper" : r.f() < 0.4 ? "wychowanek" : r.f() < 0.5 ? "kapitan" : "legenda";
    const opis = kategoria === "snajper" ? `${gl(gole)} w barwach klubu — do dziś najlepszy strzelec w historii` : kategoria === "kapitan" ? `wieloletni kapitan, ${odm(mecze, "mecz", "mecze", "meczów")}; opaskę nosił przez ${odm(Math.round(lat * 0.7), "sezon", "sezony", "sezonów")}` : kategoria === "wychowanek" ? `wychowanek, ${mg(mecze, gole)}; całą karierę w jednym klubie` : `${odm(mecze, "mecz", "mecze", "meczów")} w ${lat} sezonach, ${gl(gole)}`;
    ks.galeria.push({ id: `g${k.id}${i}`, imie: os.imie, nazwisko: os.nazwisko, dna: os.dna, poz, lata: `${od}–${od + lat}`, mecze, gole, kategoria, opis, sezon: s.sezon, generowany: true });
  }
  const top = (f: (x: CzlonekGalerii) => number) => [...ks.galeria].sort((a, b) => f(b) - f(a))[0];
  const m = top((x) => x.mecze), g = top((x) => x.gole);
  if (m && !ks.rekordy.some((x) => x.kod === "mecze")) ks.rekordy.push({ kod: "mecze", opis: "Najwięcej meczów w barwach klubu", wartosc: m.mecze, kto: `${m.imie} ${m.nazwisko}`, sezon: s.sezon });
  if (g && !ks.rekordy.some((x) => x.kod === "gole")) ks.rekordy.push({ kod: "gole", opis: "Najwięcej goli w barwach klubu", wartosc: g.gole, kto: `${g.imie} ${g.nazwisko}`, sezon: s.sezon });
}

/** Kandydaci do wprowadzenia po sezonie (z kadry, archiwum emerytur i byłej postaci gracza). */
export function kandydaciGalerii(s: StanGry, k: Klub, ks: KlubS): CzlonekGalerii[] {
  const jest = new Set(ks.galeria.map((x) => x.zid ?? `${x.imie} ${x.nazwisko}`));
  const out: CzlonekGalerii[] = [];
  for (const e of s.emerytury ?? []) {
    if (e.klubId !== k.id || !e.zasluzony || jest.has(e.id) || e.sezon < s.sezon - 1) continue;
    out.push({ id: `e${e.id}`, imie: e.imie, nazwisko: e.nazwisko, zid: e.id, dna: e.dna, poz: e.poz, lata: `do ${e.sezon}`, mecze: e.mecze, gole: 0, kategoria: "legenda", opis: `zakończył karierę w ${e.sezon} r. po ${e.mecze} meczach — zasłużony dla klubu`, sezon: s.sezon });
  }
  for (const id of k.zawodnicy) {
    const z = s.zawodnicy[id]; if (!z || jest.has(id)) continue;
    const d = dorobekWKlubie(z, k, false);
    const wych = z.wychowanek === k.nazwa;
    if (d.mecze >= 250 || d.gole >= 90 || (wych && d.mecze >= 180)) out.push({ id: `z${id}`, imie: z.imie, nazwisko: z.nazwisko, zid: id, dna: z.dna, poz: z.poz, lata: `od ${d.od || s.sezon}`, mecze: d.mecze, gole: d.gole, kategoria: wych ? "wychowanek" : d.gole >= 90 ? "snajper" : "zasluzony", opis: `${mg(d.mecze, d.gole)} w barwach klubu${wych ? " — wychowanek" : ""}, wciąż w kadrze`, sezon: s.sezon });
  }
  const pk = (s as StanGry & { poKarierze?: { zawodnik: Zawodnik; koniecSezon: number; podsumowanie?: { kluby: { klub: string; mecze: number; gole: number }[] } } }).poKarierze;
  if (pk && pk.koniecSezon >= s.sezon - 1 && !jest.has(pk.zawodnik.id)) {
    const kl = pk.podsumowanie?.kluby.find((x) => x.klub === k.nazwa);
    if (kl && kl.mecze >= 150) out.push({ id: `p${pk.zawodnik.id}`, imie: pk.zawodnik.imie, nazwisko: pk.zawodnik.nazwisko, zid: pk.zawodnik.id, dna: pk.zawodnik.dna, poz: pk.zawodnik.poz, lata: `do ${pk.koniecSezon}`, mecze: kl.mecze, gole: kl.gole, kategoria: "legenda", opis: `${mg(kl.mecze, kl.gole)} w barwach klubu`, sezon: s.sezon });
  }
  return out.sort((a, b) => b.mecze + b.gole * 2 - (a.mecze + a.gole * 2) || (a.id < b.id ? -1 : 1)).slice(0, 3);
}

function klubGaleria(s: StanGry, klubId: string, ks: KlubS, c: KontekstDnia) {
  const k = s.kluby[klubId]; if (!k) return;
  seedGalerii(s, k, ks);
  if (!c.nowySezon) return;
  const st = stanSmaczkow(s);
  for (const n of kandydaciGalerii(s, k, ks)) {
    ks.galeria.push(n);
    const kto = `${n.imie} ${n.nazwisko}`;
    const tekstFn = (z: Pick<Zawodnik, "imie" | "nazwisko" | "numer">, ziarno: string) => tekstS(s, "galeria", ziarno, slotyOsoby(z, { klubD: k.nazwa, kto, opis: n.opis }));
    const ow = n.zid ? st.osoby[n.zid] : undefined; const zw = n.zid ? s.zawodnicy[n.zid] : undefined;
    if (ow && zw) { logS(s, ow, "galeria", "🌟", tekstFn(zw, `${n.id}|${s.sezon}`), 3); zastosujSkutki(s, zw, ow, { morale: 10, pop: 8 }, c.iso, "galeria"); }
    // wpis u każdej śledzonej osoby klubu (oba tryby tak samo); menedżer dostaje też wiadomość
    for (const [id, o] of Object.entries(st.osoby)) if (id !== n.zid && s.zawodnicy[id]?.klubId === klubId) logS(s, o, "galeria", "🌟", `Galeria Sław klubu: ${kto} — ${n.opis}.`, 1);
    if (!czyKZ(s)) dodajWiadomosc(s, `🌟 Galeria Sław ${k.nazwa}: ${kto} — ${n.opis}.`);
  }
}

zarejestrujSmaczek({ kod: "galeria", nazwa: "Galeria Sław klubu", ikona: "🌟", punkt: 7, klub: klubGaleria });
