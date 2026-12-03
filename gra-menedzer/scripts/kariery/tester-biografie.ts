// Tester generatora biografii i karier: npx tsx scripts/kariery/tester-biografie.ts [liczba=6] [ziarnoRegionu=0] [--sezony=1] [--realni]
// Tworzy nową grę, zakotwicza biografie, pokazuje przykłady z różnych szczebli, symuluje dni (wydarzenia z życia)
// i sprawdza: determinizm, brak treści prywatnych u prawdziwych zawodników, odległość miejscowości od klubu, rozmiar zapisu.
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { biografiaZawodnika, indeksMiejsc, wydarzeniaZycia, zapewnijBiografie, wydarzenieZawodnika, OPIS_ZYCIA } from "../../src/engine/generatorKarier";
import { km, polozenieKlubu } from "../../src/engine/generatorKarier/miejsca";
import { fikcyjnyKlub, uregulujKarieryFikcyjne } from "../../src/engine/generatorKarier/klubyKariery";
import type { Zawodnik } from "../../src/engine/types";

const arg = process.argv.slice(2);
const ile = Number(arg.find((a) => /^\d+$/.test(a)) ?? 6);
const reg = Number(arg.filter((a) => /^\d+$/.test(a))[1] ?? 0);
const pokazRealnych = arg.includes("--realni");
const sezony = Number(arg.find((a) => a.startsWith("--sezony="))?.split("=")[1] ?? 1);

const sc = SCIEZKI[reg % SCIEZKI.length];
console.log(`Region: ${sc.nazwa}`);
const s = nowaGra("Tester", sc);
s.mojKlub = s.ligi[s.ligi.length - 1].kluby[0];
let t = Date.now();
const n = zapewnijBiografie(s);
console.log(`Kotwice: ${n} zawodników w ${Date.now() - t} ms; ponowne wywołanie: ${zapewnijBiografie(s)}`);
const rozmiar = Object.values(s.zawodnicy).reduce((a, z) => a + JSON.stringify(z.bio ?? {}).length, 0);
console.log(`Rozmiar kotwic w zapisie: ${(rozmiar / 1024).toFixed(0)} KB (cały stan: ${(JSON.stringify(s).length / 1024 / 1024).toFixed(1)} MB)`);

const ix = indeksMiejsc(s);
const wszyscy = Object.values(s.zawodnicy);
// odległość miejscowości rodzinnej od klubu wg szczebla
const odl: Record<number, number[]> = {};
for (const z of wszyscy) {
  if (!z.bio?.m || !z.klubId) continue;
  const k = s.kluby[z.klubId]; const a = ix.poNazwie.get(z.bio.m), b = polozenieKlubu(ix, k);
  if (a?.lat && b) (odl[k.poziom] ??= []).push(km(a, b));
}
console.log("Mediana odległości dom–klub [km] wg szczebla: " + Object.entries(odl).map(([p, t]) => { t.sort((x, y) => x - y); return `${p}: ${Math.round(t[Math.floor(t.length / 2)])}`; }).join(" · "));

// wcześniejsze kluby: ile fikcyjnych, jak daleko od obecnego klubu, różnica szczebla
{
  const poNazwie = new Map(Object.values(s.kluby).map((k) => [k.nazwa, k]));
  let fik = 0, wsz = 0; const d: Record<number, number[]> = {}; const dp: number[] = [];
  for (const z of wszyscy) {
    if (z.realny || !z.klubId) continue; const k = s.kluby[z.klubId]; const pk = polozenieKlubu(ix, k);
    for (const w of z.kariera.filter((w) => w.do !== null)) {
      wsz++; if (fikcyjnyKlub(s, w.klub)) { fik++; continue; }
      const c = poNazwie.get(w.klub); const pc = polozenieKlubu(ix, c);
      if (c && pc && pk) { (d[k.poziom] ??= []).push(km(pk, pc)); dp.push(c.poziom - k.poziom); }
    }
  }
  const med = (t: number[]) => { t.sort((a, b) => a - b); return Math.round(t[Math.floor(t.length / 2)] ?? 0); };
  console.log(`Wcześniejsze kluby: ${wsz}, fikcyjnych ${fik}; mediana odległości od obecnego klubu wg szczebla: ${Object.entries(d).map(([p, t]) => `${p}: ${med(t)} km`).join(" · ")}; śr. różnica szczebla ${(dp.reduce((a, b) => a + b, 0) / Math.max(1, dp.length)).toFixed(2)}`);
  // migracja: wstrzyknij stary fikcyjny klub spoza regionu i sprawdź podmianę
  const ofiary = wszyscy.filter((z) => !z.realny && z.kariera.length >= 2).slice(0, 50);
  for (const z of ofiary) z.kariera[0].klub = "Piast Pcim";
  const zm = uregulujKarieryFikcyjne(s);
  console.log(`Migracja: podmieniono ${zm} wpisów (wstrzyknięto 50 × „Piast Pcim”; w Małopolsce część zostaje jako regionalna); przykład: ${ofiary[0]?.kariera.map((w) => w.klub).join(" → ")}`);
  console.log(`Migracja ponownie (idempotencja): ${uregulujKarieryFikcyjne(s)}`);
}
// determinizm
const zx = wszyscy.find((z) => !z.realny)!;
const b1 = JSON.stringify(biografiaZawodnika(s, zx, ix)), b2 = JSON.stringify(biografiaZawodnika(s, zx, ix));
console.log(`Determinizm: ${b1 === b2 ? "OK" : "BŁĄD"}`);
// prawdziwi: żadnych sekcji prywatnych
const ZAKAZANE = ["pochodzenie", "rodzina", "zdrowie", "plotki", "poza", "zycie", "agent", "juniorzy", "charakter"];
const zleReal = wszyscy.filter((z) => z.realny).filter((z) => biografiaZawodnika(s, z, ix).sekcje.some((x) => ZAKAZANE.includes(x.klucz)));
console.log(`Prawdziwi z prywatnymi sekcjami: ${zleReal.length} (oczekiwane 0)`);

function pokaz(z: Zawodnik) {
  const k = z.klubId ? s.kluby[z.klubId] : undefined;
  const b = biografiaZawodnika(s, z, ix);
  console.log(`\n══ ${z.imie} ${z.nazwisko} · ${z.wiek} l. · ${z.poz}${z.kraj ? ` · ${z.kraj}` : ""} · OVR ${Math.round(z.umiej)}/${Math.round(z.potencjal)} · ${k ? `${k.nazwa} (poz. ${k.poziom})` : "bez klubu"} · ${z.kontraktTyp}${z.realny ? " · REALNY" : ""}`);
  console.log(`   ${b.zajawka}`);
  for (const x of b.sekcje) console.log(`   ${x.ikona} ${x.tytul}: ${x.tekst.join(" ")}`);
}
const poziomy = [...new Set(s.ligi.map((l) => l.poziom))];
const r = (i: number) => (i * 2654435761) >>> 0;
for (let i = 0; i < ile; i++) {
  const p = poziomy[i % poziomy.length];
  const pula = wszyscy.filter((z) => !z.realny && z.klubId && s.kluby[z.klubId]?.poziom === p);
  if (pula.length) pokaz(pula[r(i + 1) % pula.length]);
}
const obcy = wszyscy.filter((z) => !z.realny && z.kraj && z.kraj !== "Polska");
if (obcy.length) pokaz(obcy[r(77) % obcy.length]);
const wolny = s.wolni.map((id) => s.zawodnicy[id]).find((z) => z && !z.realny);
if (wolny) pokaz(wolny);
if (pokazRealnych) { const re = wszyscy.filter((z) => z.realny); for (let i = 0; i < 2 && re.length; i++) pokaz(re[r(i + 5) % re.length]); }

// wydarzenia z życia: symulacja dni (bez rozgrywania meczów) — licznik dni i kalendarz przesuwane ręcznie
t = Date.now();
let zd = 0;
const licz: Record<string, number> = {};
for (let d = 0; d < 300 * sezony; d++) {
  s.licznikDni = (s.licznikDni ?? 0) + 1; s.dzien = d % 7; if (d % 7 === 6) s.kolejka = Math.min(s.kolejka + 1, 29);
  const przed = new Map(wszyscy.map((z) => [z.id, z.bio?.z?.length ?? 0]));
  zd += wydarzeniaZycia(s);
  for (const z of wszyscy) if ((z.bio?.z?.length ?? 0) > (przed.get(z.id) ?? 0)) { const k = z.bio!.z![z.bio!.z!.length - 1][1]; licz[k] = (licz[k] ?? 0) + 1; }
}
console.log(`\nWydarzenia z życia: ${zd} w ${300 * sezony} dniach (${Date.now() - t} ms, ${(zd / wszyscy.filter((z) => !z.realny).length).toFixed(2)} na zawodnika)`);
console.log("Rozkład: " + Object.entries(licz).sort((a, b) => b[1] - a[1]).map(([k, v]) => `${k} ${v}`).join(", "));
console.log("Wiadomości (Twój klub):"); for (const w of s.wiadomosci.filter((w) => w.tekst.startsWith("👪")).slice(0, 8)) console.log("   " + w.tekst);
const zz = wszyscy.find((z) => (z.bio?.z?.length ?? 0) >= 2);
if (zz) pokaz(zz);
// próbka wymuszonych wydarzeń (różnorodność)
const pr = wszyscy.filter((z) => !z.realny).slice(0, 40).map((z, i) => wydarzenieZawodnika(s, z, 9000 + i, "2027-06-12", true)).filter(Boolean);
console.log("\nPróbka wymuszonych (czerwiec): " + pr.map((w) => OPIS_ZYCIA[w!.kod]({} as Zawodnik, w!.arg)).slice(0, 12).join(" | "));
