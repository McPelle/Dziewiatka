// Tester poprawek gracza (src/engine/poprawkiGracza/): numery na koszulkach, trwały skład i zasada bramkarza,
// negocjacje przedłużeń, sparingi w sezonie (zaproszenia do wielu klubów, odpowiedzi, rywal zagraniczny), sponsorzy
// (realne wpływy, nazwy bez podobieństwa do prawdziwych firm), sieć skautów i pozycje szczegółowe, testy zawodników
// z klubów (zgoda, raport sztabu, status prawny), migracja starego zapisu i DNA nowych osób.
// Uruchom: npx tsx scripts/poprawki-gracza/tester.ts [szczebel=4]
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere, SPONSORZY_NAZWY, PRODUCENCI } from "../../src/engine/sezon";
import { dalejDzien, dataBiezaca } from "../../src/engine/dzien";
import { zapewnijDna } from "../../src/engine/dna";
import { FORMACJE_SLOTY } from "../../src/engine/mecz";
import { zlozPrzedluzenie } from "../../src/engine/transfery";
import { wyslijMisje, FILTR_DOMYSLNY, limitMisji } from "../../src/engine/skauting";
import { szczebelNumeracji, siatkaNumerow, zmienNumerGracza, oknoZmianyNumerow } from "../../src/engine/poprawkiGracza/numery";
import { kontrolaBramkarza } from "../../src/engine/poprawkiGracza/bramkarz";
import { straznikPlanu, pilnujBramkarza } from "../../src/engine/poprawkiGracza/sklad";
import { nastawienieDoRozmow } from "../../src/engine/poprawkiGracza/przedluzenie";
import { ocenaTerminu, wolneTerminy, rozeslijZaproszenia, odpowiedziWidoczne, przyjmijOdpowiedz, zaproszeniaOtwarte, opisDaty } from "../../src/engine/poprawkiGracza/sparingi";
import { nazwaSponsoraGen, nazwaPodejrzana } from "../../src/engine/poprawkiGracza/nazwySponsorow";
import { wplywySezonu } from "../../src/engine/poprawkiGracza/sponsorzy";
import { rynekSkautow, zatrudnijSkauta, siecSkautow, kosztSieciNaKolejke, limitSieci } from "../../src/engine/poprawkiGracza/siecSkautow";
import { zaprosNaTestyZKlubu, raportSztabuTestu, statusPrawny } from "../../src/engine/poprawkiGracza/testy";
import { migrujPoprawkiGracza, dawneNazwyDoPodmiany } from "../../src/engine/poprawkiGracza/migracja";
import { stanPoprawek } from "../../src/engine/poprawkiGracza/stan";
import { SKROT_POZ } from "../../src/data/pozycje";
import type { StanGry } from "../../src/engine/types";

console.log = ((orig) => (...a: unknown[]) => { if (typeof a[0] === "string" && a[0].startsWith("§")) orig(String(a[0]).slice(1), ...a.slice(1)); })(console.log);
console.warn = () => {};
const out = (t = "") => console.log("§" + t);
let bledy = 0; const sprawdz = (ok: boolean, t: string) => { out(`${ok ? "  ✔" : "  ✘"} ${t}`); if (!ok) bledy++; };

const POZ = Number(process.argv[2] ?? 4);
const s: StanGry = nowaGra("Tester");
rozpocznijKariere(s, s.ligi[Math.min(POZ, s.ligi.length) - 1].kluby[4]);
const moj = s.kluby[s.mojKlub];
out(`Klub: ${moj.nazwa} (${s.ligi[moj.poziom - 1].nazwa}, poziom ${moj.poziom})`);
const dni = (n: number) => { for (let i = 0; i < n; i++) dalejDzien(s); };
let guard = 0; while ((s.okres || s.kolejka < 2) && guard++ < 400) dalejDzien(s);
out(`Start testów: sezon ${s.sezon}, kolejka ${s.kolejka}, data ${opisDaty(dataBiezaca(s))}`);

// 1) numery
out("\n=== 1. NUMERY NA KOSZULKACH ===");
for (const p of [1, 3, 4, 7, 9]) out(`poziom ${p}: ${szczebelNumeracji(p)}`);
const kadra = moj.zawodnicy.map((id) => s.zawodnicy[id]);
const nr = kadra.map((z) => z.numer).filter((n) => n > 0);
sprawdz(new Set(nr).size === nr.length, `brak duplikatów numerów w kadrze (${nr.length} numerów)`);
const [a, b] = kadra.filter((z) => z.numer > 0);
const okno = oknoZmianyNumerow(s, moj);
out(`okno zmiany numerów: ${okno.ok ? "otwarte" : okno.powod}`);
const proba = zmienNumerGracza(s, a.id, b.numer);
out(`zmiana ${a.nazwisko} → ${b.numer} (zajęty przez ${b.nazwisko}) bez zamiany: ${proba.tekst}`);
sprawdz(!proba.ok || a.numer !== b.numer, "zajęty numer nie dubluje się");
out(`siatka numerów (wolne): ${siatkaNumerow(s, a).filter((x) => x.wolny).slice(0, 12).map((x) => x.n).join(", ")}`);

// 2) skład i bramkarz
out("\n=== 2. SKŁAD I BRAMKARZ ===");
const sloty = FORMACJE_SLOTY[s.taktyka.formacja] ?? FORMACJE_SLOTY["4-4-2"];
const br = kadra.find((z) => z.poz === "BR")!, pole = kadra.find((z) => z.poz !== "BR")!;
const ids = sloty.map(() => null as string | null); const iPole = sloty.findIndex((x) => x !== "BR"); ids[iPole] = br.id;
out(`bramkarz w polu: ${kontrolaBramkarza(s, sloty, ids)}`);
const ids2 = sloty.map(() => null as string | null); ids2[sloty.indexOf("BR")] = pole.id;
out(`zawodnik z pola w bramce: ${kontrolaBramkarza(s, sloty, ids2)}`);
sprawdz((kontrolaBramkarza(s, sloty, ids2, true) ?? "") === "" && s.taktyka.awaryjnyBR === pole.id, "świadoma decyzja (awaryjnie) zapisana");
s.taktyka.awaryjnyBR = undefined;
s.taktyka.auto = false; s.taktyka.plan = { formacja: s.taktyka.formacja, sklad: [...s.taktyka.sklad], reczneSloty: false } as never;
const odchodzi = s.taktyka.plan!.sklad.find((id) => s.zawodnicy[id].poz !== "BR")!;
moj.zawodnicy = moj.zawodnicy.filter((x) => x !== odchodzi);
straznikPlanu(s);
sprawdz(!s.taktyka.plan!.sklad.includes(odchodzi) && s.taktyka.plan!.sklad.length === 11, `plan: odszedł ${s.zawodnicy[odchodzi].nazwisko} — trwałe zastępstwo, nadal 11`);
moj.zawodnicy.push(odchodzi);
pilnujBramkarza(s);
sprawdz(s.taktyka.sklad.filter((id) => s.zawodnicy[id]?.poz === "BR").length <= 1, "maks. jeden bramkarz w XI");

// 3) przedłużenie
out("\n=== 3. PRZEDŁUŻENIE KONTRAKTU ===");
for (const z of kadra.slice(0, 5)) { const n = nastawienieDoRozmow(s, z); out(`${z.nazwisko} (${z.wiek} l., ${Math.floor(z.umiej)}): ${n.odmowa ?? `mn ${n.mn.toFixed(2)}${n.lata ? `, chce ${n.lata} l.` : ""} · ${n.uwagi.join(" ") || "—"}`}`); }
const kand = kadra.find((z) => !nastawienieDoRozmow(s, z).odmowa)!;
out(`zlozPrzedluzenie(${kand.nazwisko}): ${zlozPrzedluzenie(s, kand.id) ?? "rozmowy otwarte"}`);
dni(3);
const neg = (s.negocjacje ?? []).find((n) => n.zawodnikId === kand.id && n.przedluzenie);
sprawdz(!!neg, "negocjacje przedłużenia w toku (etap: " + (neg?.etap ?? "—") + ")");
for (const d of neg?.dziennik.slice(-4) ?? []) out(`   ${d}`);

// 5) sponsorzy (przed sparingami — zbieramy wpływy z kilku kolejek)
out("\n=== 5. SPONSORZY ===");
const uz = new Set<string>(); const nazwy = Array.from({ length: 40 }, (_, i) => nazwaSponsoraGen((["glowny", "producent", "napoje", "bukmacher", "medialny", "finansowy"] as const)[i % 6], uz, `t|${i}`));
out(`próbka nazw: ${nazwy.slice(0, 14).join(" · ")}`);
sprawdz(nazwy.every((n) => !nazwaPodejrzana(n)), "żadna wygenerowana nazwa nie przypomina prawdziwej firmy");
out(`dawne pule — podejrzane nazwy do podmiany w zapisach: ${[...dawneNazwyDoPodmiany()].filter((n) => [...SPONSORZY_NAZWY, ...PRODUCENCI].includes(n)).slice(0, 12).join(", ")}`);
const kasa0 = moj.kasa; const w0 = wplywySezonu(s).razem; const kol0 = s.kolejka;
dni(14);
const w1 = wplywySezonu(s);
out(`aktywni sponsorzy: ${(s.sponsorzy ?? []).filter((x) => x.sezonDo >= s.sezon).map((x) => x.nazwa).join(", ") || "—"}`);
out(`wpływy od sponsorów w sezonie: ${w1.razem} zł (raty ${w1.raty}, zaliczki ${w1.zaliczki}, premie ${w1.premie}) · kolejki ${kol0}→${s.kolejka} · kasa ${kasa0}→${moj.kasa}`);
sprawdz(w1.razem > w0 || !(s.sponsorzy ?? []).length, "raty sponsorów wpływają do kasy i księgi");

// 4) sparingi
out("\n=== 4. SPARINGI W SEZONIE ===");
const dzis = dataBiezaca(s);
const terminy = wolneTerminy(s, dzis);
out(`wolne terminy: ${terminy.slice(0, 6).map((t) => `${opisDaty(t.data)} (${t.ocena.etykieta.split(" —")[0]})`).join("; ")}`);
const weekend = new Date(dzis); while (weekend.getDay() !== 6) weekend.setDate(weekend.getDate() + 1); weekend.setDate(weekend.getDate() + 7);
out(`sobota ${opisDaty(weekend)}: ${ocenaTerminu(s, weekend, dzis).etykieta}`);
const t0 = terminy[0];
if (t0) {
  const blad = rozeslijZaproszenia(s, t0.data, dzis, { uSiebie: true, graja: "mieszany", zasieg: "kraj", zagraniczni: true });
  sprawdz(!blad, `zaproszenie rozesłane (${blad ?? opisDaty(t0.data)})`);
  const zap = zaproszeniaOtwarte(s)[0];
  out(`rozesłano do ${zap?.rozeslano} klubów · odpowiedzi zapisane: ${zap?.odpowiedzi.length} · bez odpowiedzi: ${zap?.bezOdpowiedzi}`);
  dni(1); out(`po 1 dniu widoczne: ${zap ? odpowiedziWidoczne(s, zap).length : 0}`);
  dni(1);
  const widoczne = zap ? odpowiedziWidoczne(s, zap) : [];
  for (const o of widoczne.slice(0, 8)) out(`   ${o.ok ? "✅" : "❌"} ${o.nazwa}${o.kraj ? ` (${o.kraj})` : ""}: ${o.powod}${o.oplata ? ` [${o.oplata} zł]` : ""}`);
  const zgoda = widoczne.find((o) => o.ok && o.kraj) ?? widoczne.find((o) => o.ok);
  if (zgoda && zap) {
    const p = przyjmijOdpowiedz(s, zap.id, zgoda.nazwa, dataBiezaca(s));
    sprawdz(!p, `umówiony sparing z ${zgoda.nazwa}${zgoda.kraj ? " (zagraniczny)" : ""} ${p ?? ""}`);
    let g = 0; while (dataBiezaca(s) <= t0.data && g++ < 20) dalejDzien(s);
    const rap = (s.raportyDni ?? []).find((r) => r.wpisy.some((w) => w.includes(zgoda.nazwa)));
    sprawdz(!!rap, "sparing rozegrany: " + (rap?.wpisy.find((w) => w.includes(zgoda.nazwa)) ?? "brak raportu"));
  } else out("   (brak zgód — zbyt mało klubów chętnych w tym terminie)");
}

// 6) sieć skautów
out("\n=== 6. SIEĆ SKAUTÓW ===");
moj.kasa += 500_000;
const ryn = rynekSkautow(s);
for (const sk of ryn.slice(0, 4)) out(`• ${sk.imie} ${sk.nazwisko} (${sk.kraj}) · ${sk.region} · ${sk.specjalizacja} · oko ${sk.oko} nos ${sk.nos} kontakty ${sk.kontakty} · ${sk.pensja} zł/kol.`);
for (const sk of ryn.slice(0, 2)) out(`zatrudnij ${sk.nazwisko}: ${zatrudnijSkauta(s, sk.id) ?? "OK"}`);
out(`sieć: ${siecSkautow(s).length}/${limitSieci(s)} · koszt ${kosztSieciNaKolejke(s)} zł/kol. · limit misji ${limitMisji(s)}`);
const f = { ...FILTR_DOMYSLNY, cel: "kluby" as const, wiekOd: 18, wiekDo: 30, pozycje: ["SO", "LO"] as never, pozycja: "dowolna" as const };
const m1 = wyslijMisje(s, "Polska", f, siecSkautow(s)[0]?.id);
sprawdz(!m1, `misja skauta sieci (ŚO+LO): ${m1 ?? "wysłana"}`);
const mis = (s.misjeSkautow ?? []).find((m) => m.skautId);
g2: { let g = 0; while ((s.misjeSkautow ?? []).some((m) => m.id === mis?.id) && g++ < 60) dalejDzien(s); }
const rap = Object.values(s.raportySkauta ?? {}).filter((r) => r.sezon === s.sezon).map((r) => s.zawodnicy[r.zId]).filter(Boolean);
const zMisji = rap.filter((z) => ["SO", "LO"].some((p) => z.pozS === p || (z.pozycjeDodatkowe ?? []).includes(p as never)));
out(`raporty: ${zMisji.slice(0, 6).map((z) => `${z.nazwisko} (${SKROT_POZ[z.pozS!] ?? z.poz})`).join(", ")}`);
sprawdz(zMisji.length > 0, "skaut przywiózł zawodników na pozycje ŚO/LO");
sprawdz(siecSkautow(s).every((x) => typeof x.dna === "number"), "skauci sieci mają DNA");

// 7) testy
out("\n=== 7. TESTY ZAWODNIKÓW Z KLUBÓW ===");
const nizej = Object.values(s.kluby).filter((k) => k.poziom === Math.min(s.ligi.length, moj.poziom + 1) && !k.pozaLiga).slice(0, 6);
const kandydaci = nizej.flatMap((k) => k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.wiek >= 18).sort((x, y) => y.umiej - x.umiej).slice(11, 13));
for (const z of kandydaci.slice(0, 4)) { const sp = statusPrawny(s, z); out(`${z.nazwisko} (${s.kluby[z.klubId!].nazwa}): ${sp.etykieta} · ${sp.punkty[0]}`); }
for (const z of kandydaci.slice(0, 3)) out(`prośba o testy ${z.nazwisko}: ${zaprosNaTestyZKlubu(s, z.id) ?? "wysłana"}`);
dni(4);
const test = (moj.testowani ?? []).map((id) => s.zawodnicy[id]).filter((z) => z?.test?.zKlubu);
out(`na testach z klubów: ${test.map((z) => z.nazwisko).join(", ") || "— (kluby odmówiły)"}`);
for (const z of test.slice(0, 1)) { dni(7); for (const r of raportSztabuTestu(s, z)) out(`   ${r.rola}: ${r.ocena}`); }

// 8) migracja + DNA
out("\n=== 8. MIGRACJA STAREGO ZAPISU I DNA ===");
const stary = JSON.parse(JSON.stringify(s)) as StanGry;
delete stary.poprawki;
(stary.sponsorzy ??= []).push({ typ: "bukmacher", nazwa: "Fortuna Typu", wartosc: 10000, sezonDo: stary.sezon } as never);
migrujPoprawkiGracza(stary);
sprawdz(!!stary.poprawki && !stary.sponsorzy!.some((x) => x.nazwa === "Fortuna Typu"), `stary zapis: pusty stan poprawek, „Fortuna Typu” → „${stary.sponsorzy!.at(-1)!.nazwa}”`);
const ileDna = zapewnijDna(s as never);
const dnaSieci = stanPoprawek(s).siecSkautow.map((x) => x.dna);
sprawdz(new Set(dnaSieci).size === dnaSieci.length, `DNA skautów unikalne (zapewnijDna zmieniło: ${ileDna})`);

out(`\nWynik: ${bledy ? `${bledy} błędów` : "wszystko OK"}`);
process.exit(bledy ? 1 : 0);
