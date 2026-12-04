// Tester akademii klubu (engine/akademia):
//   npx tsx scripts/akademia/tester.ts                  # Ekstraklasa, III liga, klasa B — 3 sezony, kronika, karty
//   npx tsx scripts/akademia/tester.ts --sezony=5 --ziarno=11 --pelna   # pełna kronika
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijKariere, nowySezon } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { zapewnijDna } from "../../src/engine/dna";
import {
  stanAkademii, kartaWychowanka, ocenaCertyfikatu, finanseAkademii, druzynyDzieciece, rozkladRae, NAZWA_CERT, podpiszPierwszyKontrakt,
  podpiszUmoweSzkoleniowa, ustawPolitykeAkademii, skladnikiRozwoju, wychowankowieKlubu, profilSzczebla,
} from "../../src/engine/akademia";
import type { StanGry, Zawodnik } from "../../src/engine/types";

const arg = (n: string, d?: string) => process.argv.slice(2).find((a) => a.startsWith(`--${n}=`))?.split("=")[1] ?? d;
const SEZONY = Number(arg("sezony", "3"));
const ZIARNO = arg("ziarno", "7")!;
const PELNA = process.argv.includes("--pelna");
{ let a = [...ZIARNO].reduce((h, c) => Math.imul(h ^ c.charCodeAt(0), 2654435761) >>> 0, 1779033703);
  Math.random = () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
console.log = () => {}; console.warn = () => {};
const out = (t = "") => process.stdout.write(t + "\n");
let bledy = 0;
const blad = (t: string) => { bledy++; out(`  ❌ ${t}`); };

const SZCZEBLE: [string, RegExp][] = [["Ekstraklasa", /^Ekstraklasa|PKO/i], ["III liga", /^(III liga|Betclic 3|3\. Liga)/i], ["klasa B", /klasa B|B klasa/i]];

function znajdz(re: RegExp): { s: StanGry; klubId: string } | undefined {
  for (const sc of SCIEZKI) {
    const s = nowaGra("Tester", sc);
    const l = s.ligi.find((x) => re.test(x.nazwa));
    if (l) return { s, klubId: l.kluby[Math.floor(l.kluby.length / 2)] };
  }
  return undefined;
}

function kontrola(s: StanGry, etap: string) {
  const st = s.akademiaKlubu; const k = s.kluby[s.mojKlub];
  if (!st) { blad(`${etap}: brak stanu akademii`); return; }
  if (!Number.isFinite(k.kasa)) blad(`${etap}: kasa NaN`);
  for (const id of k.juniorzy ?? []) { const z = s.zawodnicy[id]; if (!z) blad(`${etap}: junior ${id} nie istnieje`); else if (z.potencjal > 99 || !Number.isFinite(z.umiej)) blad(`${etap}: zły junior ${z.nazwisko}`); }
  for (const a of st.agenci) if (!s.zawodnicy[a.zid] || a.dna == null) blad(`${etap}: agent bez zawodnika/DNA`);
  for (const o of st.osoby) if (o.dna == null) blad(`${etap}: osoba akademii bez DNA`);
  const kk = st.ksiega[st.ksiega.length - 1]; for (const [n, v] of Object.entries(kk)) if (!Number.isFinite(v as number)) blad(`${etap}: księga ${n} NaN`);
  for (const w of st.kronika) if (/undefined|NaN|\[object/.test(w.tekst)) blad(`${etap}: zły tekst kroniki: ${w.tekst}`);
}

function karta(s: StanGry, z: Zawodnik) {
  const st = s.akademiaKlubu;
  const kw = kartaWychowanka(s, z, st);
  out(`   ▶ ${kw.naglowek} — OVR ${Math.floor(z.umiej)}/${Math.floor(z.potencjal)}, ${z.poz}`);
  out(`     wiek bio.: ${kw.bio.biologiczny.toFixed(1)} (PHV ~${kw.bio.phv.toFixed(1)}; ${kw.bio.faza}) — ${kw.bio.opis}; ur. w ${kw.kwartal}. kwartale`);
  out(`     testy: ${kw.testy.map((t) => `${t.nazwa} ${t.wynik} (c${t.centyl})`).join(" · ")}`);
  out(`     szkoła: ${kw.szkola.nazwa}, ${kw.szkola.klasa}, średnia ${kw.szkola.srednia.toFixed(2)}, zachowanie ${kw.szkola.zachowanie}${kw.szkola.matura ? `, matura ${kw.szkola.matura.rok}: ${kw.szkola.matura.wynik}` : ""} — ${kw.szkola.uwaga}`);
  out(`     rodzina: ${kw.rodzina.ojciec.imie} (${kw.rodzina.ojciec.zawod}) i ${kw.rodzina.matka.imie} ${kw.rodzina.matka.nazwisko} (${kw.rodzina.matka.zawod}) — ${kw.rodzina.typ}: ${kw.rodzina.opis}; ${kw.rodzina.dojazd}`);
  out(`     ścieżka: ${kw.sciezka.map((e) => `${e.stan === "zrobione" ? "✓" : e.stan === "teraz" ? "●" : e.stan === "pominiete" ? "–" : "○"} ${e.tytul} (${e.opis})`).join(" → ")}`);
  out(`     rozwój: ${skladnikiRozwoju(s, z, st, 10).map((x) => `${x.nazwa} ${x.wplyw >= 0 ? "+" : ""}${Math.round(x.wplyw * 100)}%`).join(", ") || "—"}`);
  if (kw.umowa) out(`     umowa: ${kw.umowa.opis}`);
  if (kw.agent) out(`     agent: ${kw.agent.kto} (presja ${kw.agent.presja}${kw.agent.klub ? `, ${kw.agent.klub}` : ""})`);
}

for (const [nazwa, re] of SZCZEBLE) {
  const f = znajdz(re);
  if (!f) { blad(`nie znaleziono ligi: ${nazwa}`); continue; }
  const { s, klubId } = f;
  rozpocznijKariere(s, klubId);
  const k = s.kluby[s.mojKlub];
  const st = stanAkademii(s)!;
  out(`\n══════ ${nazwa.toUpperCase()} — ${k.nazwa} (${k.miasto}, poziom ${k.poziom}, akademia ${k.akademia ?? "auto"}) — ${profilSzczebla(k.poziom).nazwa}: ${profilSzczebla(k.poziom).opis} ══════`);
  const oc = ocenaCertyfikatu(s, st);
  out(`  certyfikat: ${NAZWA_CERT[st.cert.poziom]}; osiągalny ${NAZWA_CERT[oc.osiagalny]} (${oc.druzyny} drużyn, ${oc.kategorie} kat.); braki: ${oc.braki.join("; ") || "—"}`);
  out(`  drużyny dziecięce: ${druzynyDzieciece(k).map((d) => `${d.kod} ${d.u}: ${d.dzieci} dz./${d.druzyny} dr.`).join(", ")}`);
  const fin = finanseAkademii(s, st);
  out(`  finanse: koszt ${fin.koszt.toLocaleString("pl-PL")} zł (${fin.pozycjeKosztow.map((p) => `${p.nazwa} ${p.kwota.toLocaleString("pl-PL")}`).join("; ")})`);
  out(`           przychody: ${fin.przychody.map((p) => `${p.nazwa} ${p.kwota.toLocaleString("pl-PL")} (${p.opis})`).join("; ")}; dzieci ${fin.dzieci}, składka ${fin.skladka} zł (typowa ${fin.skladkaTypowa})`);
  if (st.osoby.length) out(`  legenda: ${st.osoby.map((o) => `${o.imie} ${o.nazwisko}, ${o.wiek} l., od ${o.od}`).join("; ")}`);
  if (k.poziom >= 7) ustawPolitykeAkademii(s, { korektaRae: true });
  const jun0 = (k.juniorzy ?? []).map((id) => s.zawodnicy[id]);
  out(`  akademia: ${jun0.length} juniorów; RAE [I,II,III,IV] = ${rozkladRae(s, jun0).join(", ")}`);
  for (const z of [...jun0].sort((a, b) => b.potencjal - a.potencjal).slice(0, 2)) karta(s, z);
  // decyzje gracza: umowa szkoleniowa najmłodszemu, kontrakt najlepszemu 16+
  const najm = [...jun0].sort((a, b) => a.wiek - b.wiek)[0];
  if (najm) { const b = podpiszUmoweSzkoleniowa(s, st, najm.id); if (b) out(`  (umowa szkoleniowa: ${b})`); }
  const top16 = [...jun0].filter((z) => z.wiek >= 16).sort((a, b) => b.potencjal - a.potencjal)[0];
  if (top16) { const b = podpiszPierwszyKontrakt(s, st, top16.id, 3); out(`  pierwszy kontrakt ${top16.nazwisko}: ${b ?? "podpisany"}`); }
  if (podpiszPierwszyKontrakt(s, st, najm?.id ?? "", 3) == null && najm && najm.wiek < 16) blad("kontrakt dla <16 lat przeszedł");
  const kasa0 = k.kasa; const pot0 = jun0.reduce((a, z) => a + z.umiej, 0) / Math.max(1, jun0.length);
  kontrola(s, "start");
  const widziane = new Set(st.kronika.map((w) => w.tekst));
  for (let sz = 0; sz < SEZONY; sz++) {
    let dni = 0;
    while (!s.koniecSezonu && dni++ < 800) { s.zarzad = Math.max(s.zarzad, 70); s.zwolniony = false; dalejDzien(s); }
    nowySezon(s);
    zapewnijDna(s);
    kontrola(s, `sezon ${s.sezon}`);
    const st2 = s.akademiaKlubu!;
    const nowe = st2.kronika.filter((w) => !widziane.has(w.tekst)).reverse();
    for (const w of nowe) widziane.add(w.tekst);
    const kk = st2.ksiega.find((x) => x.sezon === s.sezon - 1);
    out(`\n  ── po sezonie ${s.sezon - 1}/${String(s.sezon % 100).padStart(2, "0")}: kronika +${nowe.length}, cert ${NAZWA_CERT[st2.cert.poziom]} (ocena ${st2.cert.ocena ?? "—"}), juniorów ${(k.juniorzy ?? []).length}, agenci ${st2.agenci.length}, umowy ${Object.keys(st2.umowy).length}`);
    if (kk) out(`     księga: ${Object.entries(kk).filter(([n]) => n !== "sezon").map(([n, v]) => `${n} ${(v as number).toLocaleString("pl-PL")}`).join(", ")}`);
    const ikony = new Map<string, number>(); for (const w of nowe) ikony.set(w.ikona, (ikony.get(w.ikona) ?? 0) + 1);
    out(`     typy wpisów: ${[...ikony.entries()].map(([i, n]) => `${i}×${n}`).join(" ")}`);
    for (const w of (PELNA ? nowe : nowe.filter((_, i) => i % Math.max(1, Math.ceil(nowe.length / 14)) === 0))) out(`     [${w.sezon}/t${w.tyg}] ${w.ikona} ${w.tekst}`);
  }
  const jun1 = (k.juniorzy ?? []).map((id) => s.zawodnicy[id]);
  const pot1 = jun1.reduce((a, z) => a + z.umiej, 0) / Math.max(1, jun1.length);
  out(`\n  bilans: kasa ${Math.round(kasa0).toLocaleString("pl-PL")} → ${Math.round(k.kasa).toLocaleString("pl-PL")} zł; śr. OVR akademii ${pot0.toFixed(1)} → ${pot1.toFixed(1)}; wychowankowie w świecie: ${wychowankowieKlubu(s, k).length}; odejścia: ${(s.akademiaKlubu!.odejscia ?? []).length}`);
  for (const z of [...jun1].sort((a, b) => b.potencjal - a.potencjal).slice(0, 1)) karta(s, z);
}

// determinizm kart (te same dane → ten sam opis)
{
  const f = znajdz(SZCZEBLE[1][1])!; rozpocznijKariere(f.s, f.klubId);
  const z = f.s.zawodnicy[f.s.kluby[f.s.mojKlub].juniorzy![0]];
  const a = JSON.stringify(kartaWychowanka(f.s, z, stanAkademii(f.s))), b = JSON.stringify(kartaWychowanka(f.s, z, stanAkademii(f.s)));
  if (a !== b) blad("karta wychowanka niedeterministyczna");
}
out(`\nBłędy: ${bledy}`);
process.exit(bledy ? 1 : 0);
