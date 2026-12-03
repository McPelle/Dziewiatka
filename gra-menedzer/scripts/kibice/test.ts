// Tester generatora kibiców i opraw: dla każdego województwa (wszystkie ścieżki z data/sciezki — nowe dochodzą same)
// buduje świat, bierze kluby z różnych szczebli i drukuje: oprawy (zwykłe, derby, zgoda, jubileusz, awans, pożegnanie
// legendy), wyjazdy, atmosferę, doping (dane + szablony) i relację kibicowską meczu na żywo. Na końcu kontrola treści:
// wulgaryzmy niezamaskowane, słowa zakazane, powtórki opraw, determinizm.
// Uruchom: npx tsx scripts/kibice/test.ts [woj=wszystkie|małopolskie,...] [--krotko] [--mecz] [--filtr]
import { SCIEZKI } from "../../src/data/sciezki";
import { wojSciezki, wojKlubu } from "../../src/engine/regiony";
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { rozpocznijMeczNaZywo, krokMinuty } from "../../src/engine/meczNaZywo";
import { jestDerby, jestPrzyjazn } from "../../src/engine/derby";
import type { Klub, StanGry } from "../../src/engine/types";
import {
  atmosferaMeczu, doping, filtrPrzyspiewek, generujOprawe, kibiceNaMinute, kibicePoMeczu, linijkaKomentatora, okazjeMeczu, planOprawGen, przyspiewkiKlubu,
  relacjaMeczu, tozsamosc, wpisyPrzedmeczowe, wyjazdKibicow, type OprawaGen,
} from "../../src/engine/generatorKibicow";
import { slotyKlubu } from "../../src/engine/generatorKibicow/hasla";
import { Los } from "../../src/engine/generatorKibicow/los";
import { maWulgaryzm } from "../../src/engine/generatorKibicow/tekst";

const arg = process.argv.slice(2);
const krotko = arg.includes("--krotko"), zMeczem = arg.includes("--mecz"), filtr = arg.includes("--filtr");
const wybor = arg.find((a) => !a.startsWith("--"));
const wszystkieTeksty: string[] = [];
const zapisz = (t: string) => { wszystkieTeksty.push(t); return t; };
const druk = (t: string) => { if (!krotko) console.log(t); };

if (filtr) {
  const f = filtrPrzyspiewek();
  console.log(`Przyśpiewki w danych: ${f.wszystkie}, dopuszczone: ${f.dopuszczone}, odrzucone: ${f.odrzucone.length}`);
  for (const t of f.odrzucone) console.log("  ✗ " + t.slice(0, 140));
  process.exit(0);
}

// jedna ścieżka (region) na województwo
const poWoj = new Map<string, (typeof SCIEZKI)[number]>();
for (const sc of SCIEZKI) { const w = wojSciezki(sc.nazwa); if (w && !poWoj.has(w)) poWoj.set(w, sc); }
const lista = [...poWoj.entries()].filter(([w]) => !wybor || wybor === "wszystkie" || wybor.split(",").includes(w));
console.log(`Województwa w danych: ${poWoj.size} — ${[...poWoj.keys()].join(", ")}`);

const pdpisy = new Map<string, number>();
let ileOpraw = 0;
const opis = (o: OprawaGen) => `${o.rodzaj}${o.pirotechnika ? "+pirotechnika" : ""} | ${o.motyw} | „${o.haslo}”${o.pasDolny ? ` / pas „${o.pasDolny}”` : ""} | ${o.kolory.join("/")} ${o.uklad}\n      ${o.opis}`;

for (const [woj, sc] of lista) {
  const s: StanGry = nowaGra("Tester", sc);
  rozpocznijKariere(s, s.ligi[Math.min(4, s.ligi.length - 1)].kluby[0]);
  console.log(`\n████████ ${woj.toUpperCase()} — ścieżka „${sc.nazwa}” (${s.ligi.length} szczebli) ████████`);
  const poziomy = [0, 3, 5, s.ligi.length - 1].filter((p, i, a) => a.indexOf(p) === i && s.ligi[p]);
  for (const p of poziomy) {
    const liga = s.ligi[p];
    const [d, g] = liga.terminarz[2]?.[0] ?? liga.terminarz[0][0];
    const kd = s.kluby[d], kg = s.kluby[g];
    const tz = tozsamosc(s, kd);
    druk(`\n── ${liga.nazwa}: ${kd.nazwa} (${kd.miasto}, woj. ${wojKlubu(kd) ?? "?"}) – ${kg.nazwa} ──`);
    druk(`   tożsamość: ${tz.K} [${tz.rodzaj}] · przydomek: ${tz.przydomek ?? "—"} · rok: ${tz.rok ?? "—"} · barwy: ${tz.barwyNazwa} · scena ${Math.round(tz.sila * 100)}% · motywy: ${tz.motywy.slice(0, 6).map((m) => m.emoji + m.opis).join("; ")}`);
    const rel = relacjaMeczu(s, kd, kg);
    const wy = wyjazdKibicow(s, kg, kd, { miejsca: Math.round(kd.pojemnosc * 0.06) });
    druk(`   relacja: ${rel.typ}${rel.nazwa ? ` (${rel.nazwa})` : ""} · wyjazd: ${wy.liczba} os., ${wy.odleglosc} km, ${wy.transport}${wy.eskorta ? ", eskorta" : ""}`);
    druk(`   ${zapisz(wy.opis)}`);
    for (const [wid, pog] of [[Math.round(kd.pojemnosc * 0.95), "slonce"], [Math.round(kd.pojemnosc * 0.2), "deszcz"]] as [number, string][]) {
      const a = atmosferaMeczu(s, kd, kg, { widzowie: wid, pogoda: pog, wynik: 0, min: 1 });
      druk(`   atmosfera (${wid} widzów, ${pog}): ${a.glosnosc}/100, ${a.nastroj} — ${zapisz(a.opis)}`);
    }
    // plan opraw na zwykły mecz
    const plan = planOprawGen(s, kd, kg, { derby: jestDerby(s, d, g), zgoda: jestPrzyjazn(s, d, g), gosci: Math.round(kd.pojemnosc * 0.06), widzowie: Math.round(kd.pojemnosc * 0.7) });
    druk(`   plan opraw (zwykły mecz): ${plan.length}`);
    for (const x of plan) { druk(`    ${x.min}' [${x.sektor}] ${opis(x.o)}`); zapisz(x.o.haslo); zapisz(x.o.opis); }
    // okazje wymuszone: derby, zgoda, jubileusz, awans, legenda, pamięć
    const okazje = [
      { typ: "derby" as const, opis: `Derby ${kd.miasto}`, waga: 1, rywal: kg.nazwa },
      { typ: "zgoda" as const, opis: `Zgoda ${tz.K} – ${tozsamosc(s, kg).K}`, waga: 1 },
      { typ: "jubileusz" as const, opis: `${tz.wiek ?? 50} lat klubu`, waga: 1, lat: tz.wiek && tz.wiek > 0 ? tz.wiek : 50 },
      { typ: "awans" as const, opis: "świętowanie awansu", waga: 1, liga: liga.nazwa },
      { typ: "pozegnanie_legendy" as const, opis: "pożegnanie legendy", waga: 1, legenda: { imie: "Marek", nazwisko: "Wójcik", numer: 8, mecze: 312, sezony: 14, kapitan: true } },
      { typ: "pamiec" as const, opis: "pamięć zmarłego kibica", waga: 1 },
    ];
    if (!krotko || p === 0) for (const ok of okazje) {
      const o = generujOprawe(s, kd, { sektor: "gospodarzy", kibice: Math.round(kd.pojemnosc * 0.25), rywal: kg, okazja: ok, pogoda: "pochmurno" });
      druk(`    ★ ${ok.typ}: ${opis(o)}`); zapisz(o.haslo); zapisz(o.opis);
    }
    // doping: dane i szablony
    const L = new Los(`test:${kd.id}`); const u = new Set<string>();
    const sl = slotyKlubu(s, kd, tz, kg, tozsamosc(s, kg));
    const zas = [0, 1, -1, -3].map((w) => doping(L.pod(String(w)), kd, kg, sl, tz.rodzaj, { wynik: w, min: 70, derby: rel.typ === "derby" || rel.typ === "kosa", zgoda: rel.typ === "zgoda" }, u));
    druk(`   doping (${przyspiewkiKlubu(kd).length} przyśp. w danych): ${zas.map((z) => `${z.realny ? "[dane] " : ""}„${zapisz(z.tekst)}”`).join(" · ")}`);
    for (const x of okazjeMeczu(s, kd, kg).slice(0, 3)) druk(`   okazja: ${x.typ} — ${x.opis}`);
  }
  // podpisy opraw — unikalność w obrębie województwa
  for (const [kl, l] of Object.entries(s.oprawyUzyte ?? {})) for (const x of l) { pdpisy.set(`${woj}|${kl}|${x}`, (pdpisy.get(`${woj}|${kl}|${x}`) ?? 0) + 1); ileOpraw++; }

  if (zMeczem) {
    const liga = s.ligi[0]; const [d, g] = liga.terminarz[0][0];
    const m = rozpocznijMeczNaZywo(s, d, g); const kd = s.kluby[d], kg = s.kluby[g];
    m.bezp = { ryzyko: 0.1, derby: !!jestDerby(s, d, g), widzowie: Math.round(kd.pojemnosc * 0.8) }; m.sektorGosci = Math.round(kd.pojemnosc * 0.05);
    const pl = planOprawGen(s, kd, kg, { derby: jestDerby(s, d, g), zgoda: jestPrzyjazn(s, d, g), gosci: m.sektorGosci, widzowie: m.bezp.widzowie });
    console.log(`\n   ▶ MECZ NA ŻYWO: ${kd.nazwa} – ${kg.nazwa}`);
    for (const w of wpisyPrzedmeczowe(s, kd, kg, { widzowie: m.bezp.widzowie, oprawy: pl, miejscaGosci: m.sektorGosci })) console.log(`     0' ${zapisz(w.tekst)}`);
    let n = 0; while (!m.koniec && n++ < 200) { krokMinuty(s, m); }
    const kib = m.komentarz.filter((c) => c.typ === "kibice").reverse();
    for (const c of kib) console.log(`     ${c.min} ${zapisz(c.tekst)}`);
    console.log(`     wynik ${m.gd}:${m.gg}; wpisów kibicowskich: ${kib.length}`);
    void kibiceNaMinute; void kibicePoMeczu; void linijkaKomentatora;
  }
}

// ——— województwa bez własnej ścieżki w danych (kluby z lig centralnych) — generator działa dla nich tak samo ———
{
  const brak = (["małopolskie", "pomorskie", "zachodniopomorskie", "kujawsko-pomorskie", "wielkopolskie", "świętokrzyskie", "podkarpackie", "lubelskie", "mazowieckie", "łódzkie", "podlaskie", "warmińsko-mazurskie", "dolnośląskie", "lubuskie", "opolskie", "śląskie"] as const).filter((w) => !poWoj.has(w));
  const s = nowaGra("Tester");
  const kluby = Object.values(s.kluby);
  for (const w of brak) {
    const k = kluby.filter((x) => wojKlubu(x) === w).sort((a, b) => a.poziom - b.poziom)[0];
    if (!k) { console.log(`\n${w}: brak klubu w tym świecie`); continue; }
    const r = kluby.find((x) => x.poziom === k.poziom && x.id !== k.id)!;
    const tz = tozsamosc(s, k);
    console.log(`\n▒▒ ${w.toUpperCase()} (bez ścieżki — klub z ligi centralnej): ${k.nazwa} [${tz.K}, ${tz.barwyNazwa}, rok ${tz.rok ?? "—"}] — motywy regionu: ${tz.motywy.filter((m) => m.zrodlo === "region").map((m) => m.opis).join(", ")}`);
    for (const ok of [{ typ: "prezentacja" as const, opis: "mecz ligowy", waga: 0.1 }, { typ: "jubileusz" as const, opis: "jubileusz", waga: 1, lat: tz.wiek ?? 75 }]) {
      const o = generujOprawe(s, k, { sektor: "gospodarzy", kibice: 3000, rywal: r, okazja: ok });
      console.log(`    ${ok.typ}: ${opis(o)}`); zapisz(o.haslo); zapisz(o.opis);
    }
    console.log(`    ${zapisz(wyjazdKibicow(s, k, r, { miejsca: 900 }).opis)}`);
  }
}

// ——— kontrola treści ———
const ZAKAZANE = /żyd|cygan|pedał|ciot|murzyn|ubek|zomo|milicj|noż|maczet|zabij|spal|faszy|nazi|hitler|tusk|kaczy|\bpis\b/iu;
const zle = wszystkieTeksty.filter((t) => ZAKAZANE.test(t));
const niezam = wszystkieTeksty.filter((t) => maWulgaryzm(t) && !/\*\*\*/.test(t));
const zlaGram = wszystkieTeksty.filter((t) => /\{|\}|undefined|null|NaN|\s\s/.test(t));
const powt = [...pdpisy.values()].filter((v) => v > 1).length;
console.log(`\n════ KONTROLA ════\nTekstów: ${wszystkieTeksty.length}, unikalnych: ${new Set(wszystkieTeksty).size}`);
console.log(`Słowa zakazane: ${zle.length}${zle.length ? "\n  " + zle.slice(0, 10).join("\n  ") : ""}`);
console.log(`Wulgaryzmy niezamaskowane: ${niezam.length}${niezam.length ? "\n  " + niezam.slice(0, 10).join("\n  ") : ""}`);
console.log(`Puste sloty / śmieci w tekście: ${zlaGram.length}${zlaGram.length ? "\n  " + zlaGram.slice(0, 10).join("\n  ") : ""}`);
console.log(`Opraw zapamiętanych: ${ileOpraw}, powtórzonych podpisów w klubie: ${powt}`);
// determinizm: ten sam stan → ta sama oprawa
{
  const sc = lista[0][1]; const a = nowaGra("A", sc), b = nowaGra("A", sc);
  const ka = a.kluby[a.ligi[0].kluby[0]], kb = b.kluby[b.ligi[0].kluby[0]];
  const ga = a.kluby[a.ligi[0].kluby[1]], gb = b.kluby[b.ligi[0].kluby[1]];
  const ok = { typ: "prezentacja" as const, opis: "x", waga: 0.1 };
  const oa = generujOprawe(a, ka, { sektor: "gospodarzy", kibice: 800, rywal: ga, okazja: ok }), ob = generujOprawe(b, kb, { sektor: "gospodarzy", kibice: 800, rywal: gb, okazja: ok });
  const oa2 = generujOprawe(a, ka, { sektor: "gospodarzy", kibice: 800, rywal: ga, okazja: ok });
  console.log(`Determinizm: ${oa.id === ob.id ? "OK" : "BŁĄD"} · kolejna oprawa inna: ${oa2.id !== oa.id ? "OK" : "BŁĄD"}`);
}
