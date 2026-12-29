// G21 (2.1.26): głosy i zdania w scenach rozmów — szatnia przed meczem (PrzedMeczem: przebranie, wyjście, reakcje na mowę),
// konferencja (przed/po), rozmowa 1:1. Głos liczony jak mow() (ui/three/glos): profilGlosu(rola, { kto, dna, plec, wiek, … })
// z osobami ze stanu (zarejestrujGlosyZeStanu), potem rozsunGlos (rejestr sesji).
// Warunki (kilka karier, kilka ziaren):
//  — w każdej scenie liczba osób = liczba różnych głosów (wektor) i żadna para osób bliżej niż 1 JND,
//  — ta sama osoba w różnych scenach (trener gracza: szatnia, konferencja, rozmowa; zawodnik: szatnia, rozmowa) = ten sam głos,
//  — to samo zdanie u dwóch osób w jednej scenie: 0; ta sama osoba to samo zdanie w dwóch kolejnych meczach: ≤ 12 (przed: 361).
//   npx tsx scripts/glosy/glosy_scen.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import type { StanGry } from "../../src/engine/types";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijMeczNaZywo } from "../../src/engine/meczNaZywo";
import { mowaPrzedMeczem, rozmowySzatni, type MowaPrzed } from "../../src/engine/przedmecz";
import { konferencjaPrzed } from "../../src/engine/konferencje";
import { rozpocznijRozmowe } from "../../src/engine/generatorRozmow/silnik";
import { rozmowcaZawodnik } from "../../src/engine/generatorRozmow/osobowosc";
import { profilGlosu, rozsunGlos, odlegloscGlosow, type ProfilGlosu, type RolaGlosu } from "../../src/ui/glosy/generator";
import { osobaGlosu, wlasnyGlos, zarejestrujGlosyZeStanu } from "../../src/ui/glosy/stan";
import { ROLA_GLOSU_ROZMOWCY } from "../../src/ui/glosy/rolaRozmowcy";
import { dnaTreneraGracza, wiekTreneraGracza } from "../../src/ui/wiekOsoby";
import { plecZImienia } from "../../src/ui/three/glos";

let bl = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bl++; };
type O = { kto?: string; dna?: number; plec?: "M" | "K"; wiek?: number };
/** Jak mow(): ten sam profil, ten sam rejestr rozsuwania. */
const glos = (rola: RolaGlosu, o: O): ProfilGlosu => { const os = osobaGlosu(o.kto); return rozsunGlos(profilGlosu(rola, { kto: o.kto ?? rola, dna: o.dna ?? os?.dna, plec: o.plec, wiek: o.wiek ?? os?.wiek, region: os?.region, wlasny: wlasnyGlos(o.kto) })); };
const wektor = (p: ProfilGlosu) => [p.model, p.f0, p.formant, p.tempo, p.intonacja, p.chrypka, p.oddech, p.nosowosc, p.cialo, p.jasnosc, p.obecnosc, p.rytm, p.ekspresja, p.drzenie, p.akcent].map((x) => typeof x === "number" ? x.toFixed(6) : String(x)).join("|");
const zdania = (t: string) => t.split(/(?<=[.!?…])\s+/).map((z) => z.replace(/[„”"]/g, "").trim()).filter((z) => z.length >= 12 && !z.startsWith("("));
type Kw = { osoba: string; glos: ProfilGlosu; tekst: string };
interface Wynik { scen: number; osob: number; glosow: number; blisko: number; wspolneZd: string[] }
const W: Record<string, Wynik> = {};
const tozsamosc = new Map<string, Set<string>>(); // osoba → wektory głosu we wszystkich scenach
function scena(nazwa: string, kw: Kw[]) {
  const w = (W[nazwa] ??= { scen: 0, osob: 0, glosow: 0, blisko: 0, wspolneZd: [] }); w.scen++;
  const os = new Map<string, ProfilGlosu>(); for (const k of kw) { os.set(k.osoba, k.glos); (tozsamosc.get(k.osoba) ?? tozsamosc.set(k.osoba, new Set()).get(k.osoba)!).add(wektor(k.glos)); }
  w.osob += os.size; w.glosow += new Set([...os.values()].map(wektor)).size;
  const l = [...os.values()]; for (let i = 0; i < l.length; i++) for (let j = i + 1; j < l.length; j++) if (odlegloscGlosow(l[i], l[j]) < 1) w.blisko++;
  // wyjątki: rytuał „Na trzy! Raz, dwa, trzy — <miasto>!” (okrzyk kapitana) i przedstawienie się redakcją („Kurier X.”)
  const kto = new Map<string, string>(); for (const k of kw) for (const z of zdania(k.tekst)) { if (/^Raz, dwa, trzy — /.test(z) || REDAKCJE.has(z.replace(/\.$/, ""))) continue; const b = kto.get(z); if (b && b !== k.osoba) w.wspolneZd.push(z); else kto.set(z, k.osoba); }
}
const REDAKCJE = new Set<string>();
const powtOsoby: string[] = []; // ta sama osoba, to samo zdanie, dwa kolejne mecze
let iloscMeczy = 0;

for (const [zi, klubNr] of [[1919, 0], [2024, 3], [77, 7], [5150, 11]] as const) {
  ustawZiarno(zi);
  const s: StanGry = nowaGra("Robert Szatniowy", SCIEZKI.find((x) => x.id === "krakow-i")!);
  rozpocznijKariere(s, s.ligi[0].kluby[klubNr % s.ligi[0].kluby.length]); s.taktyka.auto = true;
  zarejestrujGlosyZeStanu(s as never);
  const klub = s.mojKlub, rywale = s.ligi[0].kluby.filter((k) => k !== klub), kadra = s.kluby[klub].zawodnicy.filter((id) => s.zawodnicy[id]);
  const trener = s.trener ?? "Trener";
  // szatnia (PrzedMeczem.tsx): kto = id kwestii; trener — imię i nazwisko gracza; zawodnicy — plec "M"
  const gSzatni = (id: string) => glos(id === "trener" ? "trener" : "zawodnik", { kto: id === "trener" ? trener : id, plec: id === "trener" ? plecZImienia(trener) : "M" });
  const osobaSzatni = (id: string) => (id === "trener" ? "trener" : id);
  let poprzedni = new Map<string, Set<string>>();
  for (let i = 0; i < 6; i++) {
    s.kolejka = i + 1; s.licznikDni = (s.licznikDni ?? 0) + 7;
    const m = rozpocznijMeczNaZywo(s, klub, rywale[i % rywale.length]); iloscMeczy++;
    const kwe = [...rozmowySzatni(s, m, "przebranie"), ...rozmowySzatni(s, m, "wyjscie")];
    const r = mowaPrzedMeczem(s, m, (["motywacja", "spokoj", "taktyka", "kibice", "presja", "kapitan"] as MowaPrzed[])[i % 6]);
    kwe.push({ id: "trener", tekst: r.tekst }, ...r.reakcje);
    const kw = kwe.filter((q) => !q.tekst.startsWith("(")).map((q) => ({ osoba: osobaSzatni(q.id), glos: gSzatni(q.id), tekst: q.tekst }));
    scena("szatnia przed meczem", kw);
    const teraz = new Map<string, Set<string>>(); for (const k of kw) for (const z of zdania(k.tekst)) (teraz.get(k.osoba) ?? teraz.set(k.osoba, new Set()).get(k.osoba)!).add(z);
    for (const [o, zs] of teraz) for (const z of zs) if (!/^Raz, dwa, trzy — /.test(z) && poprzedni.get(o)?.has(z)) powtOsoby.push(`${o === "trener" ? "trener" : o}: ${z}`);
    poprzedni = teraz;
    // konferencja przed meczem (Konferencja.tsx)
    const k = konferencjaPrzed(s, rywale[i % rywale.length], false);
    if (k) {
      const kwk: Kw[] = [];
      for (const [n, p] of k.pytania.entries()) {
        const d = p.dziennikarz as { imie: string; nazwisko: string; redakcja?: string; dna?: number; plec?: "M" | "K" } | undefined; if (d?.redakcja) REDAKCJE.add(d.redakcja);
        const kto = d ? `${d.imie} ${d.nazwisko}` : `${k.media ?? "media"}-${n}`;
        kwk.push({ osoba: kto, glos: glos("dziennikarz", { kto, dna: d?.dna, plec: d?.plec }), tekst: p.pytanie });
        kwk.push({ osoba: "trener", glos: glos("trener", { kto: trener, plec: plecZImienia(trener), dna: dnaTreneraGracza(s), wiek: wiekTreneraGracza(s) }), tekst: p.opcje[0]?.tekst ?? "" });
      }
      scena("konferencja", kwk);
    }
    // rozmowa 1:1 (Rozmowa.tsx)
    try {
      const z = s.zawodnicy[kadra[(i * 7) % kadra.length]]; const rz = rozmowcaZawodnik(s, z); const ses = rozpocznijRozmowe(s, rz);
      const kwr: Kw[] = ses.wezel.kwestie.filter((q) => q.kto !== "narrator").map((q) => q.kto === "trener"
        ? { osoba: "trener", glos: glos("trener", { kto: trener, plec: plecZImienia(trener), dna: dnaTreneraGracza(s), wiek: wiekTreneraGracza(s) }), tekst: q.tekst }
        : { osoba: z.id, glos: glos((ROLA_GLOSU_ROZMOWCY[rz.rola] ?? "zawodnik") as RolaGlosu, { kto: `${rz.imie} ${rz.nazwisko}`, dna: rz.dna, wiek: rz.wiek, plec: rz.plec }), tekst: q.tekst });
      scena("rozmowa 1:1", kwr);
    } catch { /* brak tematu */ }
  }
  // tożsamość: trener tej kariery i jego zawodnicy — jeden głos we wszystkich scenach
  for (const [o, v] of tozsamosc) if (v.size > 1) { ok(false, `ziarno ${zi}: osoba ${o === "trener" ? `trener (${trener})` : s.zawodnicy[o] ? `${s.zawodnicy[o].imie} ${s.zawodnicy[o].nazwisko}` : o} ma ${v.size} różne głosy w scenach`); }
  tozsamosc.clear();
}
for (const [n, w] of Object.entries(W)) {
  console.log(`${n}: scen ${w.scen}, osób ${w.osob}, różnych głosów ${w.glosow}, par < 1 JND ${w.blisko}, to samo zdanie u dwóch osób: ${w.wspolneZd.length}${w.wspolneZd.length ? " — " + [...new Set(w.wspolneZd)].slice(0, 4).join(" | ") : ""}`);
  ok(w.osob === w.glosow, `${n}: każda osoba ma własny głos (${w.glosow}/${w.osob})`);
  ok(w.blisko === 0, `${n}: żadna para osób w scenie bliżej niż 1 JND (${w.blisko})`);
  ok(w.wspolneZd.length === 0, `${n}: żadne zdanie u dwóch osób w jednej scenie (${w.wspolneZd.length})`);
}
{ const ile = new Map<string, number>(); for (const p of powtOsoby) { const z = p.replace(/^[^:]+: /, ""); ile.set(z, (ile.get(z) ?? 0) + 1); } if (process.env.PELNY) console.log([...ile].sort((a, b) => b[1] - a[1]).map(([z, n]) => `  ${n}× ${z}`).join("\n")); }
console.log(`szatnia: ta sama osoba to samo zdanie w dwóch kolejnych meczach: ${powtOsoby.length} na ${iloscMeczy} meczów${powtOsoby.length ? " — " + [...new Set(powtOsoby)].slice(0, 6).join(" | ") : ""}`);
// przed 2.1.26: 361 powtórek (stałe zdania kitmana, asystenta, kapitana…); reszta (≤ 12) to zdania generatora przemów
// (przemowaTrenera, reakcjaSzatni) i kontroli ochraniaczy — inne moduły, krótkie frazy taktyczne
// 2.1.27: także mowa trenera, reakcje szatni i kontrola ochraniaczy (ślad zdań osoby z poprzedniego meczu, warianty z numeru meczu)
ok(powtOsoby.length === 0, `szatnia: powtórki tej samej osoby w kolejnych meczach = 0 (${powtOsoby.length}; przed 2.1.26: 361, 2.1.26: 10)`);
console.log(bl ? `\nBŁĘDY: ${bl}` : "\nOK");
process.exit(bl ? 1 : 0);
