// Tester generatora sędziów (npx tsx scripts/sedziowie/test.ts [opcje])
//   --region <fragment nazwy ścieżki>   (domyślnie: po jednej ścieżce z każdego województwa)
//   --sezony <n>                        ile rozliczeń sezonu kolegium (awanse/spadki) wykonać (domyślnie 3)
//   --pokaz <n>                         ile województw wypisać szczegółowo (domyślnie 2)
//   --cicho                             tylko kontrole i statystyki
//   --ziarno <n>                        ziarno losowania świata (domyślnie 1; test jest powtarzalny)
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { PAUZA } from "../../src/engine/swiat";
import { zapewnijDna } from "../../src/engine/dna";
import type { StanGry, Wynik } from "../../src/engine/types";
import {
  aktywni, kadraSedziow, obsadaNaMecz, ocenaObserwatora, rozliczSezonSedziow, sedziowiePoKolejce, zapowiedzObsady, wstepNaZywo,
  kartaSedziego, wygladSedziego, NAZWA_KLASY, KLASY, profilMeczowy, osobaRealna, stylZDna,
} from "../../src/engine/generatorSedziow";
import { KS_PZPN } from "../../src/data/sedziowieKs";
import { wczytajRealnychZpn } from "../../src/engine/generatorSedziow/realniZpn";
import { wczytajSedziowUefa } from "../../src/engine/generatorSedziow/uefa";

console.warn = () => {};
// Świat gry (nowaGra) losuje przez Math.random — test ma być powtarzalny: ziarno z --ziarno (domyślnie 1), mulberry32.
{ const i = process.argv.indexOf("--ziarno"); let z = (i >= 0 ? Number(process.argv[i + 1]) : 1) >>> 0;
  Math.random = () => { z = (z + 0x6d2b79f5) >>> 0; let t = z; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
void (async () => { await wczytajRealnychZpn(); await wczytajSedziowUefa(); // listy kolegiów ZPN i UEFA (leniwe kawałki)
const arg = (n: string, d?: string) => { const i = process.argv.indexOf(`--${n}`); return i >= 0 ? process.argv[i + 1] ?? "" : d; };
const cicho = process.argv.includes("--cicho");
const ileSez = Number(arg("sezony", "3")), ilePokaz = Number(arg("pokaz", "2"));
const filtr = arg("region");
const sciezki = filtr ? SCIEZKI.filter((s) => s.nazwa.toLowerCase().includes(filtr.toLowerCase()))
  : [...new Map(SCIEZKI.map((s) => [s.nazwa.split(" — ")[0], s])).values()];

const bledy: string[] = [];
const ZAKAZ_REAL = /(błąd|pomył|niekonsekw|uległ|presj|słab|chaos|spóźnion|brak)/i; // realnym — żadnych sugestii błędów
const log = (...a: unknown[]) => { if (!cicho) console.log(...a); };

/** Wynik „na niby” do testu ocen i cyklu. */
function sztucznyWynik(s: StanGry, dom: string, gosc: string, ziarno: number): Wynik {
  const o = obsadaNaMecz(s, dom, gosc);
  const zd: Wynik["zdarzenia"] = [];
  for (let i = 0; i < (ziarno % 6); i++) zd.push({ min: 10 + i * 9, klubId: i % 2 ? dom : gosc, typ: "zolta", zawodnikId: "x", opis: "" });
  if (ziarno % 7 === 0) zd.push({ min: 77, klubId: gosc, typ: "czerwona", zawodnikId: "x", opis: "" });
  return { dom, gosc, gd: ziarno % 3, gg: (ziarno >> 2) % 3, zdarzenia: zd, sedzia: o.wynik } as Wynik;
}

let pokazane = 0;
for (const sc of sciezki) {
  const s = nowaGra("Tester", sc);
  const dol = s.ligi[s.ligi.length - 1];
  rozpocznijKariere(s, dol.kluby[1] ?? dol.kluby[0]);
  const k = kadraSedziow(s);
  const pokaz = !cicho && pokazane++ < ilePokaz;
  // ——— kontrole kadry ———
  const n = aktywni(k);
  const nazwy = new Set<string>(); const dna = new Set<number>();
  const realne = new Set(Object.values(KS_PZPN).flatMap((l) => Object.values(l).flat()).map((x) => `${x.imie} ${x.nazwisko}`));
  for (const o of n) {
    const nz = `${o.imie} ${o.nazwisko}`;
    if (nazwy.has(nz)) bledy.push(`${sc.nazwa}: powtórzone nazwisko w kadrze: ${nz}`);
    if (o.real == null && realne.has(nz)) bledy.push(`${sc.nazwa}: generowany sędzia nosi nazwisko realnego: ${nz}`);
    if (dna.has(o.dna)) bledy.push(`${sc.nazwa}: powtórzone DNA ${nz}`);
    nazwy.add(nz); dna.add(o.dna);
  }
  // DNA: zapewnijDna obejmuje kadrę (nic nie nadpisuje — wszyscy już mają unikalne DNA)
  const przed = JSON.stringify(n.map((o) => o.dna)); zapewnijDna(s as never);
  if (przed !== JSON.stringify(aktywni(kadraSedziow(s)).map((o) => o.dna))) bledy.push(`${sc.nazwa}: zapewnijDna zmieniło DNA sędziów (duplikaty z innymi osobami?)`);
  // determinizm: ta sama kariera → ta sama kadra; ta sama kolejka → ta sama obsada
  const s2 = JSON.parse(JSON.stringify(s)) as StanGry; delete (s2 as { kadraSedziow?: unknown }).kadraSedziow;
  if (JSON.stringify(aktywni(kadraSedziow(s2)).map((o) => o.imie + o.nazwisko)) !== JSON.stringify(n.map((o) => o.imie + o.nazwisko))) bledy.push(`${sc.nazwa}: kadra niedeterministyczna`);

  if (pokaz) {
    console.log(`\n━━━━━━━━ ${sc.nazwa} — kadra ${k.zpn}: ${n.length} sędziów ━━━━━━━━`);
    for (const kl of KLASY) {
      const g = n.filter((o) => o.klasa === kl && o.rola === "glowny").length, a = n.filter((o) => o.klasa === kl && o.rola === "asystent").length;
      console.log(`  ${NAZWA_KLASY[kl].padEnd(16)} główni: ${String(g).padStart(3)}  asystenci: ${String(a).padStart(3)}  kobiet: ${n.filter((o) => o.klasa === kl && o.plec === "K").length}`);
    }
  }
  // ——— obsady wszystkich szczebli ———
  for (const liga of s.ligi) {
    const para = liga.terminarz[0]?.find(([d, g]) => d !== PAUZA && g !== PAUZA);
    if (!para) continue;
    const ob = obsadaNaMecz(s, para[0], para[1]);
    const ob2 = obsadaNaMecz(JSON.parse(JSON.stringify(s)), para[0], para[1]);
    if (ob.wynik.glowny !== ob2.wynik.glowny || ob.asystenci.length !== ob2.asystenci.length) bledy.push(`${sc.nazwa}: obsada niedeterministyczna (${liga.nazwa})`);
    if (liga.poziom <= 3 && !ob.glowny.real) bledy.push(`${liga.nazwa}: szczebel centralny bez realnego sędziego`);
    // realni poniżej II ligi: III liga — TopAmator C z list KS PZPN; IV liga i niżej — tylko z publicznych list kolegiów ZPN (gen.real)
    if (liga.poziom >= 4 && ob.glowny.real && ob.szczebel !== "3liga" && ob.glowny.gen?.real == null) bledy.push(`${liga.nazwa}: realny sędzia KS PZPN poniżej III ligi`);
    const wszyscy = [ob.glowny, ...ob.asystenci, ...(ob.techniczny ? [ob.techniczny] : [])].map((o) => `${o.imie} ${o.nazwisko}`);
    if (new Set(wszyscy).size !== wszyscy.length) bledy.push(`${liga.nazwa}: ta sama osoba dwa razy w obsadzie`);
    const karta = kartaSedziego(s, ob.glowny);
    if (ob.glowny.real && ZAKAZ_REAL.test(karta.opis)) bledy.push(`${karta.nazwa} (realny): negatywny opis „${karta.opis}”`);
    if (/undefined|NaN/.test(JSON.stringify(ob.wynik) + karta.wizytowka + karta.opis)) bledy.push(`${liga.nazwa}: niewypełnione pole w obsadzie`);
    if (pokaz) {
      console.log(`\n  ▶ ${liga.nazwa}: ${s.kluby[para[0]].nazwa} – ${s.kluby[para[1]].nazwa}`);
      console.log(`    ${ob.wynik.glowny} [${ob.wynik.styl}] · ${ob.wynik.klasa}`);
      console.log(`    asystenci: ${ob.wynik.asystenci.join(", ") || (ob.spoleczni ? "— (asystenci społeczni z klubów)" : "—")}${ob.wynik.techniczny ? ` · techniczny: ${ob.wynik.techniczny}` : ""}${ob.wynik.var ? ` · VAR: ${ob.wynik.varSedzia}` : ""}${ob.wynik.avar ? ` · AVAR: ${ob.wynik.avarSedzia}` : ""}`);
      console.log(`    karta: ${karta.wizytowka} — „${karta.etykieta}”. ${karta.opis}`);
      const p = ob.profil;
      console.log(`    profil: kartki ×${p.kartki.toFixed(2)} (gosp. ×${p.dom.toFixed(2)}, goście ×${p.gosc.toFixed(2)}), karne ×${p.karne.toFixed(2)}, faule ×${p.faule.toFixed(2)}, korzyść ${Math.round(p.korzysc * 100)}%, forma ${p.forma.toFixed(2)}`);
      const wy = wygladSedziego(ob.glowny, s.sezon);
      console.log(`    ruch: dystans ${wy.ruch.dystans} m, bieg tyłem ${Math.round(wy.ruch.biegTylem * 100)}%, sprint ×${wy.ruch.sprint}, korzyść ${wy.ruch.korzysc.amplituda.toFixed(2)}/${wy.ruch.korzysc.czas}s, kartka energia ${wy.ruch.kartka.energia.toFixed(2)}, gwizdek ${wy.ruch.gwizdek.dlugosc}s; twarz[0..3] ${wy.profil.twarz.slice(0, 4).map((x) => x.toFixed(2)).join("/")}`);
      const w = sztucznyWynik(s, para[0], para[1], liga.poziom * 5 + 3);
      const oc = ocenaObserwatora(s, w, s.kolejka);
      console.log(`    obserwator${oc.obserwator ? ` ${oc.obserwator}` : ""}: ${oc.ocena.toFixed(1).replace(".", ",")} (${oc.etykieta}) — ${oc.uwagi.join("; ")}`);
    }
  }
  // ——— mecz gracza: zapowiedź, wstęp, rotacja ———
  const moja = s.ligi[s.kluby[s.mojKlub].poziom - 1];
  const glowni: string[] = [];
  for (let r = 0; r < Math.min(8, moja.terminarz.length); r++) {
    s.kolejka = r;
    const p = moja.terminarz[r].find(([d, g]) => d === s.mojKlub || g === s.mojKlub);
    if (!p || p.includes(PAUZA)) continue;
    const ob = obsadaNaMecz(s, p[0], p[1]);
    if (pokaz && r < 3) { console.log(`\n  📋 K${r + 1}: ${zapowiedzObsady(s, p[0], p[1])}`); console.log(`  🎙 ${wstepNaZywo(s, ob)}`); }
    // reguła rotacji liczy KOLEJKI (pauza drużyny też jest kolejką), nie mecze
    const ost = glowni.lastIndexOf(ob.wynik.glowny);
    if (ost >= 0 && r - ost < 4) bledy.push(`${sc.nazwa}: ten sam sędzia ${ob.wynik.glowny} co ${r - ost} kolejki`);
    glowni[r] = ob.wynik.glowny;
    sedziowiePoKolejce(s, sztucznyWynik(s, p[0], p[1], r * 13 + 1), r);
  }
  // ——— rozliczenia sezonów: awanse/spadki ———
  const liczbyPrzed = KLASY.map((kl) => aktywni(k).filter((o) => o.klasa === kl).length);
  for (let i = 0; i < ileSez; i++) {
    const kom = rozliczSezonSedziow(s);
    if (pokaz && kom) {
      console.log(`\n  🧑‍⚖️ Sezon ${s.sezon}: awanse ${kom.awanse.length}, spadki ${kom.spadki.length}, koniec kariery ${kom.koniec.length}, nowi z kursu ${kom.nowi}`);
      for (const t of kom.awanse.slice(0, 3)) console.log(`     ↑ ${t}`);
      for (const t of kom.spadki.slice(0, 3)) console.log(`     ↓ ${t}`);
      for (const t of kom.koniec.slice(0, 2)) console.log(`     ✕ ${t}`);
    }
    s.sezon++;
  }
  const liczbyPo = KLASY.map((kl) => aktywni(k).filter((o) => o.klasa === kl).length);
  for (let i = 0; i < KLASY.length; i++) if (Math.abs(liczbyPo[i] - liczbyPrzed[i]) > Math.max(3, liczbyPrzed[i] * 0.25)) bledy.push(`${sc.nazwa}: liczebność ${NAZWA_KLASY[KLASY[i]]} rozjechała się ${liczbyPrzed[i]} → ${liczbyPo[i]}`);
  const rozmiar = JSON.stringify(k).length;
  if (rozmiar > 120000) bledy.push(`${sc.nazwa}: kadra w zapisie za duża (${rozmiar} B)`);
  log(`  ${sc.nazwa.split(" — ")[0].padEnd(22)} kadra ${String(aktywni(k).length).padStart(3)} (po ${ileSez} sez.), zapis ${(rozmiar / 1024).toFixed(1)} KB, klasy ${liczbyPrzed.join("/")} → ${liczbyPo.join("/")}`);
}

// ——— kalibracja populacji: średnie mnożniki ≈ 1 ———
{
  const N = 20000; let kart = 0, kar = 0, fau = 0, dom = 0, gosc = 0;
  for (let i = 0; i < N; i++) {
    const st = stylZDna(i * 2654435761 >>> 0);
    const p = profilMeczowy(i * 2654435761 >>> 0, st, { poziom: 1 + (i % 9), derby: i % 10 === 0, ziarno: `t${i}`, sezon: 2026, kolejka: i % 30 });
    kart += p.kartki; kar += p.karne; fau += p.faule; dom += p.kartki * p.dom; gosc += p.kartki * p.gosc;
  }
  const r = (x: number) => (x / N).toFixed(3);
  console.log(`\nKalibracja populacji (${N} profili): kartki ×${r(kart)}, karne ×${r(kar)}, faule ×${r(fau)}, kartki gosp. ×${r(dom)}, gości ×${r(gosc)}`);
  for (const [n, v] of [["kartki", kart], ["karne", kar], ["faule", fau]] as const) if (Math.abs(v / N - 1) > 0.02) bledy.push(`średni mnożnik ${n} = ${(v / N).toFixed(3)} (rozjazd > 2%)`);
  const real = osobaRealna({ imie: "Szymon", nazwisko: "Marciniak" });
  console.log(`Przykład realnego (styl neutralny, generowany): ${kartaSedziego(nowaGra("T"), real).opis}`);
}

console.log(bledy.length ? `\n❌ BŁĘDY (${bledy.length}):\n${[...new Set(bledy)].slice(0, 40).map((b) => "  • " + b).join("\n")}` : "\n✅ Kontrole OK");
process.exit(bledy.length ? 1 : 0);
})();
