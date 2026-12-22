// Tester K7 + K8 komentarza: kontekst z danych gry (tabela, forma, serie, rewanż, nowi, kariera gracza, taktyka menedżera)
// i przepisy ze źródłem (IFAB / PZPN). Uruchom: npx tsx scripts/komentarz3d/tester-kontekst.ts  (GADAJ=1 — każda kontrola)
import { ustawZiarno } from "../testy-gry/srodowisko";
import "../../src/engine/osobyGenerowane/realne";
import { nowaGra, tabelaLigi } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { SCIEZKI } from "../../src/data/sciezki";
import { duetMeczu, faktyMeczu, type FaktMeczu } from "../../src/ui/komentarz3d/duet";
import { Komentator, type Wypowiedz } from "../../src/ui/komentarz3d/komentator";
import { ZDANIA_DUETU } from "../../src/ui/komentarz3d/frazyOdmiana";
import { ZRODLA_ZDAN, TWIERDZENIE_O_PRZEPISIE } from "../../src/ui/komentarz3d/zrodla";
import type { StanGry } from "../../src/engine/types";
import type { Zdarzenie3D } from "../../src/ui/three/zdarzenia3d";
import * as fs from "node:fs";

let testy = 0, bledy = 0;
const ok = (w: boolean, opis: string) => { testy++; if (!w) { bledy++; console.log("  ✗", opis); } else if (process.env.GADAJ) console.log("  ✓", opis); };

/** Mecz syntetyczny: 90 minut, zdarzenia z listy (minuta → zdarzenie), tik zegara jak w widoku. */
function mecz(o: { poziom?: number; fakty?: FaktMeczu[]; zd?: Record<number, Zdarzenie3D[]>; ziarno?: number; rozgrywki?: "liga" | "uefa"; osoby?: Record<string, "dom" | "gosc"> }) {
  const duet = duetMeczu({ dom: "Lech Poznań", gosc: "Pogoń Szczecin", poziom: o.poziom ?? 1, rozgrywki: o.rozgrywki ?? "liga" });
  const wyp: Wypowiedz[] = [];
  const kom = new Komentator({ osoba: (id) => (o.osoby?.[id] ? { imie: "Jan", nazwisko: id === "z1" ? "Nowak" : "Kowal", strona: o.osoby[id] } : undefined), bramkarz: () => undefined,
    druzyny: { dom: "Lech Poznań", gosc: "Pogoń Szczecin" }, poziom: o.poziom ?? 1, widzow: 5000, pojemnosc: 10000, ziarno: o.ziarno ?? 7, duet, fakty: o.fakty, liniowi: true }, (w) => wyp.push(w));
  let t = 0, gd = 0, gg = 0;
  kom.przyjmij({ typ: "gwizdek", rodzaj: "start" }, t);
  for (let min = 1; min <= 90; min++) {
    t += 9000;
    kom.przyjmij({ typ: "minuta", min, polowa: min > 45 ? 2 : 1, gd, gg, dom: "", gosc: "" }, t);
    for (const z of o.zd?.[min] ?? []) { if (z.typ === "gol") { gd = z.gd; gg = z.gg; } kom.przyjmij(z, t); }
    for (let k = 0; k < 36; k++) { t += 250; kom.tik(t); }
  }
  kom.przyjmij({ typ: "minuta", min: 90, polowa: 2, gd, gg, dom: "", gosc: "", wazne: "koniec" }, t + 1000);
  return wyp;
}

console.log("• K7: fakty z danych gry (świat po 8 kolejkach)");
let s: StanGry;
{
  ustawZiarno(4242);
  s = nowaGra("Tester", SCIEZKI.find((x) => x.id === "krakow-i")!);
  const lg = s.ligi[2];
  rozpocznijKariere(s, lg.kluby[0]);
  for (let i = 0; i < 80 && s.kolejka < 8 && !s.koniecSezonu; i++) dalejDzien(s);
  const liga = s.ligi.find((l) => l.kluby.includes(s.mojKlub))!;
  const tab = tabelaLigi(s, liga);
  const para = liga.terminarz[s.kolejka]?.find(([d, g]) => s.kluby[d] && s.kluby[g])!;
  const [dom, gosc] = para;
  const f = faktyMeczu(s, dom, gosc);
  ok(s.kolejka >= 6 && f.length >= 2, `fakty meczu po ${s.kolejka} kolejkach: ${f.map((x) => x.kat).join(", ")}`);
  ok(JSON.stringify(f) === JSON.stringify(faktyMeczu(s, dom, gosc)), "fakty deterministyczne (bez losowania)");
  // tabela: miejsce = indeks w tabeli silnika
  for (const x of f.filter((x) => x.kat === "kTabela" || x.kat === "kLider" || x.kat === "kOstatni")) {
    const id = x.strona === "dom" ? dom : gosc, i = tab.findIndex((w) => w.klubId === id);
    ok(x.kat === "kLider" ? i === 0 : x.kat === "kOstatni" ? i === tab.length - 1 : x.pola.m === String(i + 1), `tabela z silnika: ${x.kat} ${x.pola.m ?? ""} = miejsce ${i + 1}`);
  }
  // forma i serie z wyników ligi (przeliczone niezależnie)
  const forma = (id: string) => { const out: string[] = []; for (let k = s.kolejka - 1; k >= 0; k--) { const w = liga.wyniki[k]?.find((x) => x && (x.dom === id || x.gosc === id)); if (!w || w.anulowany) continue; const a = w.dom === id ? w.gd : w.gg, b = w.dom === id ? w.gg : w.gd; out.push(a > b ? "W" : a === b ? "R" : "P"); } return out; };
  let serii = 0;
  for (const kl of liga.kluby) {
    const fk = faktyMeczu(s, kl, liga.kluby.find((x) => x !== kl)!), fr = forma(kl);
    const sw = fk.find((x) => x.kat === "kSeriaW" && x.strona === "dom");
    if (sw) { serii++; ok(fr.slice(0, Number(sw.pola.n)).every((x) => x === "W") && fr[Number(sw.pola.n)] !== "W", `seria zwycięstw z wyników (${sw.pola.n})`); }
    const sp = fk.find((x) => x.kat === "kSeriaP" && x.strona === "dom");
    if (sp) { serii++; ok(fr.slice(0, Number(sp.pola.n)).every((x) => x === "P") && fr[Number(sp.pola.n)] !== "P", `seria porażek z wyników (${sp.pola.n})`); }
  }
  ok(serii >= 1, `serie wykryte w lidze (${serii})`);
  // bieżąca kolejka nie zdradza wyniku: fakty liczą tylko mecze przed nią
  const zKolejka = structuredClone(s); for (const l of zKolejka.ligi) l.wyniki = [];
  ok(faktyMeczu(zKolejka, dom, gosc).every((x) => !/^k(Seria|Forma|Rewanz|Lider|Ostatni|Tabela)/.test(x.kat)), "bez rozegranych meczów brak faktów z tabeli i wyników (nic nie zmyślamy)");
  // taktyka menedżera (kariera menedżera) i kariera zawodnika
  const mojRywal = liga.kluby.find((x) => x !== s.mojKlub)!;
  const fm = faktyMeczu(s, s.mojKlub, mojRywal);
  ok(fm.some((x) => x.kat === "kTaktyka" && x.pola.f === s.taktyka.formacja && x.strona === "dom"), `menedżer: ustawienie z taktyki gracza (${s.taktyka.formacja})`);
  const sz = structuredClone(s) as StanGry; const zid = Object.values(sz.zawodnicy).find((z) => z.klubId === sz.mojKlub && z.mecze > 0)!.id;
  sz.karieraZawodnika = { zawodnikId: zid } as never;
  const fz = faktyMeczu(sz, sz.mojKlub, mojRywal);
  const kg = fz.find((x) => x.kat === "kGracz");
  ok(!!kg && kg.osoba === zid && kg.pola.n === String(sz.zawodnicy[zid].mecze) && kg.pola.t === String(sz.zawodnicy[zid].gole) && !fz.some((x) => x.kat === "kTaktyka"), `zawodnik: bilans piłkarza gracza z silnika (mecze ${kg?.pola.n}, gole ${kg?.pola.t}), bez taktyki menedżera`);
  // komentator mówi fakty i nie mówi o zawodniku spoza kadry meczu
  const wyp = mecz({ poziom: 3, fakty: [...f, { kat: "kNowy", strona: "dom", osoba: "spoza", pola: {}, waga: 99 }] });
  const k7 = wyp.filter((w) => /^k[A-Z]/.test(w.kat));
  ok(k7.length >= 2 && k7.length <= f.length, `komentarz używa faktów z gry: ${k7.length} (${k7.map((w) => w.tekst).slice(0, 3).join(" | ")})`);
  ok(!k7.some((w) => w.kat === "kNowy"), "fakt o zawodniku spoza kadry meczu pominięty");
  ok(new Set(k7.map((w) => w.kat + (w.tekst))).size === k7.length, "każdy fakt najwyżej raz w meczu");
  const wypZ = mecz({ poziom: 3, fakty: [{ kat: "kGracz", strona: "dom", osoba: "z1", pola: { n: "7", t: "3" }, waga: 9 }], osoby: { z1: "dom" } });
  const g = wypZ.find((w) => w.kat === "kGracz");
  ok(!!g && /Nowak/.test(g.tekst) && /7/.test(g.tekst) && /3/.test(g.tekst), `kariera zawodnika: komentarz o piłkarzu gracza z liczbami z silnika (${g?.tekst})`);
  const liczbyObce = k7.filter((w) => (w.tekst.match(/\d+/g) ?? []).some((n) => !f.some((x) => Object.values(x.pola).some((v) => v.includes(n)))));
  ok(!liczbyObce.length, `liczby w zdaniach K7 tylko z pól silnika${liczbyObce.length ? ": " + liczbyObce[0].tekst : ""}`);
}

console.log("• K8: przepisy ze źródłem (IFAB / PZPN), raz w meczu, bez hali i plaży");
{
  const k8 = ["ePrzepisSpalony", "ePrzepisMur", "ePrzepisRozny", "ePrzepisAut", "ePrzepisKarny", "eDrugaZolta", "eVar"];
  const zd = ZDANIA_DUETU as Record<string, readonly string[]>;
  ok(k8.every((k) => !!ZRODLA_ZDAN[k] && /IFAB|PZPN/.test(ZRODLA_ZDAN[k].organ) && zd[k]?.length >= 2), "każdy przepis K8: organ, źródło i co najmniej 2 zdania");
  ok(k8.every((k) => zd[k].every((t) => TWIERDZENIE_O_PRZEPISIE.test(t))), "zdania K8 rozpoznawane jako twierdzenia o przepisach (test KROK 0)");
  const readme = fs.readFileSync("src/ui/komentarz3d/README.md", "utf8");
  ok(k8.every((k) => readme.includes(k)), "README: KROK 0 — każdy przepis K8 z organem i źródłem");
  const zdarzenia = (): Record<number, Zdarzenie3D[]> => {
    const o: Record<number, Zdarzenie3D[]> = {};
    for (let m = 5; m <= 85; m += 4) o[m] = [
      { typ: "odcinek", zd: "spalony", kto: "z1", poprzedni: "z1", strona: "dom", x: 0, z: 0 },
      { typ: "odcinek", zd: "wolny", strona: "gosc", x: 0, z: 0, dystans: 22 },
      { typ: "odcinek", zd: "rozny", strona: "dom", x: 0, z: 0 },
    ];
    o[21].push({ typ: "kartka", kolor: "zolta", kto: "z2", strona: "gosc" }); o[61].push({ typ: "kartka", kolor: "czerwona", kto: "z2", strona: "gosc" });
    o[33].push({ typ: "gol", strona: "dom", kto: "z1", karny: false, glowka: false, dystans: 10, gd: 1, gg: 0, min: 33 });
    return o;
  };
  let razy = 0, var1 = 0, var4 = 0, druga = 0, wiele = 0;
  for (let z = 1; z <= 30; z++) {
    const w = mecz({ poziom: 1, zd: zdarzenia(), ziarno: z, osoby: { z1: "dom", z2: "gosc" } });
    const p = w.filter((x) => k8.includes(x.kat)); razy += p.length;
    if (p.some((x) => x.kat === "eVar")) var1++;
    if (p.some((x) => x.kat === "eDrugaZolta")) druga++;
    if (new Set(p.map((x) => x.kat)).size !== p.length) wiele++;
    if (mecz({ poziom: 4, zd: zdarzenia(), ziarno: z, osoby: { z1: "dom", z2: "gosc" } }).some((x) => x.kat === "eVar")) var4++;
  }
  ok(razy >= 30, `ekspert wyjaśnia przepisy po zdarzeniach (${razy} wyjaśnień w 30 meczach)`);
  ok(!wiele, "każdy przepis najwyżej raz w meczu (bez wykładu)");
  ok(var1 >= 5 && var4 === 0, `VAR tylko w lidze na szczeblu 1 (${var1}/30 na szczeblu 1, ${var4} niżej)`);
  ok(druga >= 10, `druga żółta → wyjaśnienie (${druga}/30)`);
  const hala = duetMeczu({ dom: "Lech Poznań", gosc: "Pogoń Szczecin", poziom: 1, rozgrywki: "liga", dyscyplina: "futsal" });
  const wh: Wypowiedz[] = []; const kh = new Komentator({ osoba: () => undefined, bramkarz: () => undefined, druzyny: { dom: "A", gosc: "B" }, poziom: 1, widzow: 1, pojemnosc: 1, ziarno: 1, duet: hala }, (w) => wh.push(w));
  kh.przyjmij({ typ: "gwizdek", rodzaj: "start" }, 0);
  for (let i = 1; i < 200; i++) { kh.przyjmij({ typ: "odcinek", zd: "spalony", kto: "x", strona: "dom", x: 0, z: 0 }, i * 9000); for (let k = 0; k < 36; k++) kh.tik(i * 9000 + k * 250); }
  ok(hala.profil.oprawa.streszczony ? !wh.some((x) => k8.includes(x.kat)) : true, "hala i plaża: bez przepisów piłki 11-osobowej");
}

console.log(`\n${testy - bledy}/${testy} ${bledy ? "BŁĘDY" : "OK"}`);
process.exit(bledy ? 1 : 0);
