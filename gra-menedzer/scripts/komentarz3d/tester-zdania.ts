// Tester słownika komentarza (K6): tysiące zdań z odmianą, bez powtórzeń; KROK 0 (źródła przepisów).
//  • liczba zdań (słownik ogólny + duet) w tysiącach, każda kategoria wypełnialna;
//  • odmiana: nowe zdania nie stawiają klubu jako podmiotu (kluby w liczbie mnogiej), pola tylko znane, z/ze przed narzędnikiem;
//  • bez liczb spoza silnika (cyfry tylko z pól {w}, {min}…), bez pustych pól i zdań dłuższych niż 70 znaków;
//  • powtórzenia: w meczu prawie każde zdanie inne, części zdań (rdzeń, dopowiedzenie) nie wracają w oknie;
//  • każda osoba ma własny wybór zdań — dwóch komentatorów nie mówi identycznie;
//  • zdanie z twierdzeniem o przepisie należy do kategorii ze źródłem (zrodla.ts), inaczej czerwony.
// Uruchom: npx tsx scripts/komentarz3d/tester-zdania.ts
import "../../src/engine/osobyGenerowane/realne";
import { DOPOWIEDZENIA, LICZBA_ZDAN, LICZBA_ZDAN_DUETU, MAKS_ZDANIA, RDZENIE, ZDANIA, ZDANIA_DUETU } from "../../src/ui/komentarz3d/frazyOdmiana";
import { FRAZY } from "../../src/ui/komentarz3d/frazy";
import { FRAZY_DUETU } from "../../src/ui/komentarz3d/frazyDuetu";
import { Komentator, pulaOsoby, type Wypowiedz } from "../../src/ui/komentarz3d/komentator";
import { czesci, losZ, wypelnij } from "../../src/ui/komentarz3d/bezPowtorzen";
import { duetMeczu } from "../../src/ui/komentarz3d/duet";
import { TWIERDZENIE_O_PRZEPISIE, ZRODLA_ZDAN } from "../../src/ui/komentarz3d/zrodla";
import { dopKlubu, narzKlubu, zKlubem } from "../../src/engine/odmiana";

let bledy = 0, testy = 0;
const ok = (w: boolean, opis: string) => { testy++; if (!w) { bledy++; console.log("  ✗", opis); } else if (process.env.GADAJ) console.log("  ✓", opis); };

console.log("• słownik: tysiące zdań");
{
  ok(LICZBA_ZDAN + LICZBA_ZDAN_DUETU >= 2500, `słownik komentarza: ${LICZBA_ZDAN} zdań ogólnych + ${LICZBA_ZDAN_DUETU} duetu = ${LICZBA_ZDAN + LICZBA_ZDAN_DUETU}`);
  const bazowe = Object.values(FRAZY).reduce((a, b) => a + b.length, 0);
  ok(LICZBA_ZDAN >= bazowe * 8, `słownik ogólny ${Math.round(LICZBA_ZDAN / bazowe)}× większy niż przed K6 (${bazowe})`);
  ok(Object.keys(FRAZY).every((k) => (ZDANIA as Record<string, readonly string[]>)[k]?.length >= (FRAZY as Record<string, readonly string[]>)[k].length), "każda kategoria zachowuje zdania bazowe");
  const glowne = ["podanie", "okazja", "strzal", "obrona", "gol", "faul", "prowadzenie", "odbior", "seria"] as const;
  ok(glowne.every((k) => ZDANIA[k].length >= 90), `najczęstsze zdarzenia mają ≥ 90 zdań (${glowne.map((k) => `${k} ${ZDANIA[k].length}`).join(", ")})`);
  const wszystkie = [...Object.values(ZDANIA), ...Object.values(ZDANIA_DUETU)].flat();
  ok(new Set(wszystkie).size >= wszystkie.length * 0.97, "zdania w słowniku się nie dublują");
}

console.log("• odmiana i pola");
{
  const POLA = new Set(["k", "kD", "kN", "kB", "c", "cD", "cN", "cB", "gk", "gkD", "gkN", "gkB", "a", "aD", "aN", "aB", "we", "weD", "weN", "weB", "wy", "wyD", "wyN", "wyB",
    "d", "dD", "dN", "r", "rD", "rN", "rS", "zR", "zD", "w", "min", "wp", "n", "t", "m", "f", "wd", "sd", "sg", "cd", "cg", "rd", "rg", "pw"]);
  const k6 = [...Object.values(RDZENIE).flat(), ...Object.values(DOPOWIEDZENIA).flat()] as string[];
  const nieznane = [...Object.values(ZDANIA), ...Object.values(ZDANIA_DUETU)].flat().flatMap((t) => [...t.matchAll(/\{([a-zA-Z]+)\}/g)].map((m) => m[1])).filter((p) => !POLA.has(p));
  ok(!nieznane.length, `tylko znane pola w zdaniach${nieznane.length ? ": " + [...new Set(nieznane)].join(",") : ""}`);
  const podmiot = k6.filter((t) => /\{[dr]\}/.test(t));
  ok(!podmiot.length, `nowe zdania K6 bez klubu jako podmiotu (liczba mnoga, np. „Błękitni”)${podmiot.length ? ": " + podmiot.slice(0, 3).join(" | ") : ""}`);
  ok(!k6.some((t) => /\d/.test(t)), "nowe zdania K6 bez liczb (cyfry tylko z pól silnika)");
  ok(!Object.values(DOPOWIEDZENIA).flat().some((t) => /\{/.test(t!) || /\p{L}(łem|łam|ł|ła)(?!\p{L})/u.test(t!.replace(/strzał/gi, ""))), "dopowiedzenia bez pól i bez czasowników w rodzaju");
  // odmiana nazw z modułu gry (kluby rodzaju męskiego, żeńskiego, nijakiego i w liczbie mnogiej)
  const kluby: [string, string, string, string][] = [["Lech", "Lecha", "Lechem", "z Lechem"], ["Stal", "Stali", "Stalą", "ze Stalą"], ["Wisła", "Wisły", "Wisłą", "z Wisłą"],
    ["Zagłębie", "Zagłębia", "Zagłębiem", "z Zagłębiem"], ["Błękitni", "Błękitnych", "Błękitnymi", "z Błękitnymi"], ["Słomniczanka", "Słomniczanki", "Słomniczanką", "ze Słomniczanką"]];
  ok(kluby.every(([n, d, nn, z]) => dopKlubu(n) === d && narzKlubu(n) === nn && zKlubem(n) === z), "odmiana klubów: dopełniacz, narzędnik, z/ze");
  const p = { dD: "Błękitnych", rD: "Stali", dN: "Błękitnymi", rN: "Stalą", zR: "ze Stalą", zD: "z Błękitnymi", k: "Kowalczyk", kD: "Kowalczyka", kN: "Kowalczykiem", kB: "Kowalczyka",
    c: "Nowak", cD: "Nowaka", gk: "Wróbel", gkD: "Wróbla", we: "Lis", wy: "Sowa", wyB: "Sowę", a: "Bąk", aD: "Bąka", w: "2:1", min: "57" };
  const wyp = Object.values(RDZENIE).flat().map((t) => wypelnij(t!, p)).filter((x): x is string => !!x);
  ok(wyp.length > 150 && wyp.every((t) => !/[{}]|undefined/.test(t) && !/\bz Stal|\bze Błęk|\bz Słomn/.test(t)), `rdzenie po wstawieniu nazw poprawne (${wyp.length})`);
  const za = [...Object.values(ZDANIA), ...Object.values(ZDANIA_DUETU)].flat().map((t) => wypelnij(t, p)).filter((x): x is string => !!x);
  ok(za.filter((t) => t.length > MAKS_ZDANIA).length / za.length < 0.03, `zdania mieszczą się w napisie (≤ ${MAKS_ZDANIA} znaków; dłuższe odpadają przy wyborze: ${za.filter((t) => t.length > MAKS_ZDANIA).length})`);
}

console.log("• KROK 0: twierdzenia o przepisach tylko w kategoriach ze źródłem");
{
  const kat = { ...ZDANIA, ...ZDANIA_DUETU } as Record<string, readonly string[]>;
  const bez = Object.entries(kat).flatMap(([k, v]) => v.filter((t) => TWIERDZENIE_O_PRZEPISIE.test(t)).map((t) => `${k}: ${t}`)).filter((x) => !ZRODLA_ZDAN[x.split(":")[0]]);
  ok(!bez.length, `zdania o przepisach mają organ i źródło${bez.length ? " — bez źródła: " + bez.slice(0, 4).join(" | ") : ""}`);
  ok(Object.entries(ZRODLA_ZDAN).every(([k, z]) => !!kat[k] && !!z.organ && z.zrodlo.length > 10), `lista źródeł: ${Object.keys(ZRODLA_ZDAN).length} kategorii, każda z organem i źródłem`);
  ok(Object.keys(FRAZY_DUETU).filter((k) => /^cisza_(uefa|futsal|plaza)$/.test(k)).every((k) => !!ZRODLA_ZDAN[k]), "fakty z profili (UEFA, futsal, plaża) mają źródła");
}

console.log("• powtórzenia w meczu i własny słownik osoby");
{
  const mecz = (ziarno: number, duet = duetMeczu({ dom: `d${ziarno}`, gosc: "g", poziom: 1 })) => {
    const wyp: Wypowiedz[] = [];
    const ids = ["d1", "d2", "d3", "d4", "g1", "g2", "g3", "g4"];
    const kom = new Komentator({ osoba: (id) => ({ imie: "Jan", nazwisko: { d1: "Kowalczyk", d2: "Wróbel", d3: "Sikora", d4: "Bąk", g1: "Nowak", g2: "Lis", g3: "Sowa", g4: "Pietrzak" }[id] ?? "Kubiak", strona: id[0] === "d" ? "dom" : "gosc", bramkarz: id.endsWith("4") }),
      bramkarz: (s) => (s === "dom" ? "d4" : "g4"), druzyny: { dom: "Stal Mielec", gosc: "Błękitni Modlnica" }, poziom: 1, widzow: 9000, pojemnosc: 10000, ziarno, duet }, (w) => wyp.push(w));
    const L = losZ(ziarno); let t = 0, gd = 0, gg = 0;
    kom.przyjmij({ typ: "gwizdek", rodzaj: "start" }, t);
    for (let min = 1; min <= 90; min++) {
      t += 4000; kom.przyjmij({ typ: "minuta", min, polowa: min > 45 ? 2 : 1, gd, gg, dom: "", gosc: "" }, t);
      if (min === 45) { t += 1000; kom.przyjmij({ typ: "minuta", min, polowa: 1, gd, gg, dom: "", gosc: "", wazne: "przerwa" }, t); }
      for (let i = 0; i < 10; i++) {
        t += 1500 + L() * 2500; const s = L() < 0.5 ? "dom" : "gosc", p = s === "dom" ? "d" : "g", kto = `${p}${1 + Math.floor(L() * 3)}`;
        const r = L();
        if (r < 0.7) kom.przyjmij({ typ: "kopniecie", rodzaj: L() < 0.3 ? "prowadzenie" : L() < 0.2 ? "dlugie" : "podanie", kto, doKogo: `${p}${1 + Math.floor(L() * 3)}`, strona: s }, t);
        else if (r < 0.8) kom.przyjmij({ typ: "okazja", kto, strona: s }, t);
        else if (r < 0.88) kom.przyjmij({ typ: "faul", kto, strona: s }, t);
        else if (r < 0.93) kom.przyjmij({ typ: "rozny", strona: s }, t);
        else { kom.przyjmij({ typ: "kopniecie", rodzaj: "strzal", kto, doKogo: kto, strona: s }, t); t += 600; kom.przyjmij({ typ: "obrona", kto: s === "dom" ? "g4" : "d4" }, t); }
        for (let k = 0; k < 6; k++) { t += 250; kom.tik(t); }
      }
      if (min % 23 === 0) { if (L() < 0.5) gd++; else gg++; t += 500; kom.przyjmij({ typ: "gol", strona: gd + gg > 0 && L() < 0.5 ? "dom" : "gosc", kto: "d1", karny: false, glowka: L() < 0.3, dystans: 10, gd, gg, min }, t); }
    }
    t += 1000; kom.przyjmij({ typ: "minuta", min: 90, polowa: 2, gd, gg, dom: "", gosc: "" , wazne: "koniec" }, t);
    for (let k = 0; k < 40; k++) { t += 250; kom.tik(t); }
    return wyp;
  };
  let zdan = 0, roznych = 0, czesciPowt = 0, liczby = 0, puste = 0;
  for (let z = 1; z <= 6; z++) {
    const w = mecz(z); zdan += w.length; roznych += new Set(w.map((x) => x.tekst)).size;
    for (let i = 0; i < w.length; i++) { const cz = czesci(w[i].tekst); if (cz.length > 1) for (let j = Math.max(0, i - 10); j < i; j++) if (czesci(w[j].tekst).some((c) => cz.includes(c))) { czesciPowt++; break; } }
    liczby += w.filter((x) => !ZRODLA_ZDAN[x.kat]).filter((x) => (x.tekst.match(/\d+/g) ?? []).some((n) => !/\d+:\d+/.test(x.tekst) && !/minut/.test(x.tekst) && !["1", "2", "3", "0", "90", "45"].includes(n))).length;
    puste += w.filter((x) => /[{}]|undefined|null|NaN/.test(x.tekst) || x.tekst.length > MAKS_ZDANIA).length;
  }
  if (process.env.GADAJ) { const w = mecz(1), c = new Map<string, number>(); for (const x of w) c.set(x.tekst, (c.get(x.tekst) ?? 0) + 1); console.log([...c].filter(([, n]) => n > 1).map(([k, n]) => `${n}× ${w.find((x) => x.tekst === k)!.kat}: ${k}`).slice(0, 30).join("\n")); }
  ok(zdan > 600 && roznych / zdan >= 0.97, `6 meczów: ${zdan} zdań, ${roznych} różnych w obrębie meczu (${Math.round((roznych / zdan) * 100)}%)`);
  ok(czesciPowt <= zdan * 0.01, `części zdań (rdzeń, dopowiedzenie) nie wracają w oknie 10 wypowiedzi (${czesciPowt})`);
  ok(!puste, "zdania pełne i krótkie");
  ok(!liczby, "w zdaniach tylko liczby z silnika (wynik, minuta)");
  // własny słownik osoby
  const a = duetMeczu({ dom: "x1", gosc: "y", poziom: 1 }).sprawozdawca, b = duetMeczu({ dom: "x2", gosc: "y", poziom: 1 }).sprawozdawca;
  const pa = pulaOsoby("podanie", a.dna, ZDANIA.podanie), pb = pulaOsoby("podanie", b.dna, ZDANIA.podanie);
  const wspolne = pa.filter((x) => pb.includes(x)).length;
  ok(pa.length >= ZDANIA.podanie.length * 0.6 && pa.length <= ZDANIA.podanie.length * 0.8 && wspolne < pa.length * 0.85 && pa.join() !== pb.join(), `własny wybór zdań osoby (${pa.length} i ${pb.length} z ${ZDANIA.podanie.length}, wspólnych ${wspolne})`);
  ok(pulaOsoby("podanie", a.dna, ZDANIA.podanie) === pa, "wybór zdań osoby stały (z DNA)");
  const m1 = mecz(9, duetMeczu({ dom: "x1", gosc: "y", poziom: 1 })).map((w) => w.tekst), m2 = mecz(9, duetMeczu({ dom: "x2", gosc: "y", poziom: 1 })).map((w) => w.tekst);
  const ws = m1.filter((x) => m2.includes(x)).length;
  ok(ws < m1.length * 0.35, `ten sam mecz, inny duet: inne zdania (wspólnych ${ws} z ${m1.length})`);
}

console.log(`\n${testy - bledy}/${testy} ${bledy ? "BŁĘDY" : "OK"}`);
process.exit(bledy ? 1 : 0);
