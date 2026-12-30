// Tester paczki 5 „Stadion i baza” (mini-miasto wokół stadionu, sprzęt i siatki ośrodka wg szczebla):
// symulacja kilku sezonów kariery (dalejDzien) dla Ekstraklasy, III ligi i klasy B. Sprawdza:
//  • mini-miasto (src/engine/miniMiasto): determinizm, impreza masowa = ≥ 1000 miejsc i szczebel ≤ IV ligi, kołowroty
//    zdążą wpuścić pełny stadion w ~1,5 h (szczebel centralny), osobna brama i kasa gości, wozy TV / autokary tylko na
//    dniu meczowym, karetka na imprezie masowej, piwo tylko na imprezie masowej szczebla centralnego, otoczenie „niższych
//    lig” tylko od IV ligi w dół, banery bez powtórzeń i bez nazw podobnych do prawdziwych marek, auta na trawie ≤ 60;
//    rozbudowa obiektów (parking, kasy, gastronomia, sklep, toalety, strefa) przez kolejne sezony tylko dokłada elementy;
//  • ośrodek (src/engine/osrodek/plan.ts): sprzęt stały wg szczebla (maszyna do podań i mur mechaniczny tylko w zawodowstwie,
//    kamizelki GPS od I ligi lub baza ≥ 3, malowarka i opony w niższych ligach), sprzęt przy boisku;
//  • siatki treningowe (src/ui/three/siatkaBramki.ts → siatkaTreningowa): pochodzą z siatki klubu (wzór/kolor), bramki z rur
//    na szpilkach, elita ma na boisku nr 1 dokładnie siatkę ze stadionu;
//  • wszystkie kluby świata: plan mini-miasta i ośrodka bez wyjątków.
// Uruchom (pas ciężki kolejki): npx tsx scripts/stadion-baza/tester.ts [--sezony 2] [--szczeble 1,4,8] [--pokaz]
// Szybka próbka bez symulacji sezonów (pas lekki): --probka
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { nazwaPodejrzana } from "../../src/engine/poprawkiGracza/nazwySponsorow";
import { planMiniMiasta, type PlanMiniMiasta } from "../../src/engine/miniMiasto";
import { planOsrodka, poziomBazy } from "../../src/engine/osrodek/plan";
import { siatkaNaStadionie } from "../../src/engine/osrodek/stan";
import { siatkaTreningowa, zeSpecyfikacji } from "../../src/ui/three/siatkaBramki";
import { barwyKlubu } from "../../src/data/barwy";
import type { Klub, StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const arg = (n: string, d: string) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? argv[i + 1] : d; };
const PROBKA = argv.includes("--probka"), SEZONY = PROBKA ? 0 : Number(arg("sezony", "2")), SZCZEBLE = arg("szczeble", "1,4,8").split(",").map(Number), POKAZ = argv.includes("--pokaz");
const log = console.log; console.log = () => {}; console.warn = () => {};
let bledy = 0, testy = 0; const widziane = new Set<string>(); // każdy rodzaj błędu wypisany choć raz
const sprawdz = (ok: boolean, t: string) => { testy++; if (!ok) { bledy++; if (bledy < 60 || !widziane.has(t.replace(/\d+/g, "#"))) { widziane.add(t.replace(/\d+/g, "#")); log(`  ✘ ${t}`); } } else if (POKAZ) log(`  ✔ ${t}`); return ok; };

const elementy = (p: PlanMiniMiasta) => p.legenda.filter((l) => l.jest).length;

function kontrolaMiasta(p: PlanMiniMiasta, k: Klub, widzowie: number, et: string) {
  const poj = k.pojemnosc ?? 0;
  sprawdz(p.masowa === (poj >= 1000 && k.poziom <= 5), `${et}: impreza masowa ⇔ ≥ 1000 miejsc i szczebel ≤ IV ligi (${poj}, poz. ${k.poziom})`);
  if (p.masowa && k.poziom <= 3) sprawdz(p.kolowroty * 660 * 1.5 >= poj * 0.98, `${et}: ${p.kolowroty} kołowrotów wpuszcza ${poj} osób w ~1,5 h`);
  if (p.masowa) { sprawdz(p.bramy.some((b) => b.dla === "goscie"), `${et}: osobna brama gości`); sprawdz(p.kolowroty > 0, `${et}: kołowroty z czytnikiem na imprezie masowej`); }
  else sprawdz(p.kolowroty === 0, `${et}: bez kołowrotów poniżej imprezy masowej`);
  sprawdz(p.meczowy === widzowie > 0, `${et}: dzień meczowy wg frekwencji`);
  if (!p.meczowy) sprawdz(p.sluzby.wozyTV <= (k.poziom <= 2 ? 1 : 0) && !p.sluzby.karetki && !p.sluzby.autokaryKibicowGosci, `${et}: poza meczem bez karetek i autokarów kibiców (wóz TV najwyżej jeden, na stanowisku dzień przed meczem)`);
  if (p.meczowy && p.masowa) sprawdz(p.sluzby.karetki >= 1, `${et}: karetka na imprezie masowej`);
  if (p.meczowy && k.poziom <= 1) sprawdz(p.sluzby.wozyTV >= 1, `${et}: Ekstraklasa — wóz transmisyjny`);
  sprawdz(!p.gastronomia.some((g) => g.rodzaj === "piwo") || (p.masowa && k.poziom <= 3), `${et}: piwo tylko na imprezie masowej szczebla centralnego`);
  sprawdz(!!p.nizsze === k.poziom >= 5, `${et}: otoczenie niższych lig tylko od IV ligi w dół`);
  if (p.nizsze) {
    const b = p.nizsze.banery; sprawdz(new Set(b).size === b.length, `${et}: banery lokalnych firm bez powtórzeń`);
    for (const n of [...b, ...p.nizsze.maty]) sprawdz(!nazwaPodejrzana(n.replace(/^Gmina /, "")) || /^Gmina /.test(n), `${et}: „${n}” nie przypomina prawdziwej marki`);
    sprawdz(b.every((n) => n.length <= 34), `${et}: nazwy banerów mieszczą się na przęśle`);
    sprawdz(p.nizsze.autaNaTrawie <= 60, `${et}: auta na trawie ≤ 60`);
  }
  if (k.poziom <= 2) sprawdz(p.parkingi.some((x) => x.dla === "autokary") && p.parkingi.some((x) => x.dla === "goscie"), `${et}: licencja — parking autokarów i gości`);
  sprawdz(p.parkingi.every((x) => x.miejsc > 0), `${et}: parkingi mają miejsca`);
}

function kontrolaOsrodka(s: StanGry | null, k: Klub, et: string) {
  const p = planOsrodka(s, k, barwyKlubu(k.nazwa)), b = poziomBazy(k), ile = (r: string) => p.sprzet.filter((x) => x.rodzaj === r).length;
  const zawod = p.szczebel === "elita" || p.szczebel === "centralny";
  sprawdz(!ile("maszynaPilek") || zawod, `${et}: maszyna do podań tylko w zawodowstwie`);
  sprawdz(!ile("murMechaniczny") || (zawod && (p.szczebel === "elita" || b >= 4)), `${et}: mur mechaniczny — elita lub baza ≥ 4`);
  sprawdz(!!ile("stojakGPS") === (k.poziom <= 2 || (zawod && b >= 3)), `${et}: kamizelki GPS od I ligi lub baza ≥ 3`);
  sprawdz(!!ile("malowarka") === k.poziom >= 4, `${et}: malowarka do linii od III ligi w dół`);
  sprawdz(!ile("opona") || !zawod, `${et}: opony tylko w niższych ligach`);
  if (k.poziom <= 1) sprawdz(ile("maszynaPilek") === 2 && ile("sanki") === 4, `${et}: Ekstraklasa — 2 maszyny do podań i 4 sanki`);
  const g = p.boiska[0]; for (const x of p.sprzet.filter((x) => ["maszynaPilek", "murMechaniczny", "stojakGPS", "tablicaTaktyczna", "sanki", "opona", "malowarka"].includes(x.rodzaj)))
    sprawdz(Math.abs(x.x - g.x) <= g.dl / 2 + 6 && Math.abs(x.z - g.z) <= g.sz / 2 + 6, `${et}: ${x.rodzaj} przy boisku głównym`);
  return p;
}

const stany: StanGry[] = [];
function kariera(poziom: number) {
  ustawZiarno(5000 + poziom);
  const s = nowaGra("Tester");
  const liga = s.ligi[Math.min(poziom, s.ligi.length) - 1];
  rozpocznijKariere(s, liga.kluby[1]);
  const k = s.kluby[s.mojKlub];
  log(`\n=== ${k.nazwa} — ${liga.nazwa} (poziom ${k.poziom}, ${k.pojemnosc} miejsc) ===`);
  const wej = (widzowie: number) => ({ klub: k, widzowie, goscie: Math.round(widzowie * 0.05) });
  sprawdz(JSON.stringify(planMiniMiasta(wej(0))) === JSON.stringify(planMiniMiasta(wej(0))), "plan mini-miasta deterministyczny");
  // siatki treningowe z siatki klubu
  const sk = zeSpecyfikacji(siatkaNaStadionie(s, k.id));
  const tr = siatkaTreningowa(sk, "boczne"), ru = siatkaTreningowa(sk, "rury"), gl = siatkaTreningowa(sk, "glowne", true);
  sprawdz(tr.kolor === sk.kolor && (tr.wzor === sk.wzor), "siatka treningowa w kolorze i wzorze siatki klubu");
  sprawdz(ru.napiecie === "szpilki" && (ru.sprana ?? 0) >= 0.5, "bramki z rur: siatka na szpilkach, sprana");
  sprawdz(gl.wzor === sk.wzor && gl.napiecie === sk.napiecie && gl.glebDol === sk.glebDol, "elita: boisko nr 1 z siatką identyczną jak na stadionie");
  sprawdz((tr.sprana ?? 0) > (sk.sprana ?? 0), "siatka na bocznym boisku bardziej sprana niż stadionowa");
  const sezon0 = s.sezon; let poprz = -1, poprzPoziom = k.poziom, dniMecz = 0;
  for (let dzien = 0; dzien < 400 * SEZONY && s.sezon < sezon0 + SEZONY; dzien++) {
    if (s.koniecSezonu) { // przerwa między sezonami: gracz rozbudowuje po jednym obiekcie (parking → kasy → gastronomia → sklep → toalety → strefa)
      const przed = { ...k.obiekty };
      const kol = ["parking", "kasy", "gastronomia", "sklep", "toalety", "strefaKibica"] as const;
      for (const o of kol) { const ob = k.obiekty as unknown as Record<string, number | undefined>; if ((ob[o] ?? 0) < 5) { ob[o] = (ob[o] ?? 0) + 2; break; } }
      k.obiekty.baza = Math.min(5, (k.obiekty.baza ?? 0) + 1);
      // po spadku znika to, co wynikało z minimum licencyjnego wyższej ligi (np. strefa kibica) — porównujemy z planem sprzed rozbudowy w NOWEJ lidze
      const kopia = { ...k, obiekty: przed } as Klub; nowySezon(s); kopia.poziom = k.poziom; kopia.pojemnosc = k.pojemnosc;
      const e = elementy(planMiniMiasta(wej(0))), bez = elementy(planMiniMiasta({ klub: kopia, widzowie: 0, goscie: 0 })), spadek = k.poziom > poprzPoziom;
      sprawdz(e >= (spadek ? bez : Math.max(bez, poprz)), `sezon ${s.sezon}: rozbudowa tylko dokłada elementów mini-miasta (${poprz} → ${e}, szczebel ${poprzPoziom} → ${k.poziom}, bez rozbudowy ${bez})`);
      log(`  sezon ${s.sezon}: szczebel ${poprzPoziom} → ${k.poziom}, elementów ${poprz} → ${e} (bez rozbudowy ${bez})`); poprz = e; poprzPoziom = k.poziom; continue;
    }
    dalejDzien(s);
    if (dzien % 20 !== 0) continue;
    const widz = Math.round((k.pojemnosc ?? 500) * (0.3 + (dzien % 7) / 10)); dniMecz++;
    kontrolaMiasta(planMiniMiasta(wej(0)), k, 0, `sezon ${s.sezon} dzień ${dzien} (bez meczu)`);
    kontrolaMiasta(planMiniMiasta(wej(widz)), k, widz, `sezon ${s.sezon} dzień ${dzien} (${widz} widzów)`);
    kontrolaOsrodka(s, k, `sezon ${s.sezon} baza ${poziomBazy(k)}`);
  }
  if (PROBKA) for (const w of [0, Math.round((k.pojemnosc ?? 500) * 0.8)]) { kontrolaMiasta(planMiniMiasta(wej(w)), k, w, `próbka ${w} widzów`); kontrolaOsrodka(s, k, "próbka"); }
  const p = planMiniMiasta(wej(Math.round((k.pojemnosc ?? 500) * 0.7)));
  const o = planOsrodka(s, k, barwyKlubu(k.nazwa));
  log(`  mini-miasto (${p.skala}${p.masowa ? ", impreza masowa" : ""}): bram ${p.bramy.length}, kołowrotów ${p.kolowroty}, kas ${p.kasy}, parkingów ${p.parkingi.map((x) => `${x.nazwa} ${x.miejsc}`).join(" / ")}`);
  log(`    gastronomia: ${p.gastronomia.map((g) => g.nazwa).join(", ") || "—"} · sklep: ${p.sklep?.rodzaj ?? "—"} · służby: karetki ${p.sluzby.karetki}, radiowozy ${p.sluzby.radiowozy}, TV ${p.sluzby.wozyTV}`);
  if (p.nizsze) log(`    niższe ligi: ${p.nizsze.bilet} · banery: ${p.nizsze.banery.slice(0, 5).join(", ")} · toi-toi ${p.nizsze.toiToi}, auta na trawie ${p.nizsze.autaNaTrawie}`);
  log(`  ośrodek „${o.nazwa}” (baza ${poziomBazy(k)}): sprzęt stały ${[...new Set(o.sprzet.map((x) => x.rodzaj))].filter((r) => ["maszynaPilek", "murMechaniczny", "stojakGPS", "tablicaTaktyczna", "sanki", "opona", "malowarka"].includes(r)).join(", ") || "—"}`);
  log(`  kontroli w sezonach: ${dniMecz}`);
  stany.push(s);
}

for (const p of SZCZEBLE) kariera(p);

// wszystkie kluby świata: bez wyjątków, rozkład skali obiektów
const s = stany[0]; const skale = new Map<string, number>(); let n = 0;
for (const k of Object.values(s.kluby)) {
  n++;
  try { const p = planMiniMiasta({ klub: k, widzowie: Math.round((k.pojemnosc ?? 0) * 0.6) }); skale.set(`${k.poziom}:${p.skala}`, (skale.get(`${k.poziom}:${p.skala}`) ?? 0) + 1); if (n % 5 === 0) kontrolaMiasta(p, k, Math.round((k.pojemnosc ?? 0) * 0.6), k.nazwa); }
  catch (e) { sprawdz(false, `${k.nazwa}: planMiniMiasta rzuca ${(e as Error).message}`); }
  try { if (n % 9 === 0) kontrolaOsrodka(null, k, k.nazwa); else planOsrodka(null, k); } catch (e) { sprawdz(false, `${k.nazwa}: planOsrodka rzuca ${(e as Error).message}`); }
}
log(`\nSkala obiektów (${n} klubów): ${[...skale].sort().map(([a, b]) => `${a} ${b}`).join(", ")}`);
log(`\nTESTER STADION I BAZA: ${testy} sprawdzeń, błędów: ${bledy}`);
process.exitCode = bledy ? 1 : 0;
