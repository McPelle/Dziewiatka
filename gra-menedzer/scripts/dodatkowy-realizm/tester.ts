// Tester „Dodatkowy realizm” (Mecz3D): spiker zawodów (engine/spiker), styl gry zawodników i charakter bramkarzy
// (ui/three/realizm3d/stylGry — czysty moduł, bez three.js), wymiary boiska z oprawy szczebla. Uruchom:
//   npx tsx scripts/dodatkowy-realizm/tester.ts [spiker|styl|bramkarze|boisko|wszystko]
import { nowaGra } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { rozpocznijMeczNaZywo, krokMinuty } from "../../src/engine/meczNaZywo";
import { jestSpiker, spikerDoliczony, spikerFrekwencja, spikerKarny, spikerKoniec, spikerPirotechnika, spikerPowitanie, spikerPrzerwa, spikerZmiana } from "../../src/engine/spiker";
import { oprawaSzczebla } from "../../src/engine/realizmMeczu";
import { charakterBramkarza, stylGry, type TypStylu } from "../../src/ui/three/realizm3d/stylGry";
import type { StanGry } from "../../src/engine/types";
import { zaslonyUefa } from "../../src/engine/generatorSponsorow";
import { umowaS } from "../../src/engine/generatorSponsorow/obsluga";
import { reklamyStroju } from "../../src/engine/generatorReklamStroju";
import { zaslonNaKoszulce, zaslonyDotycza } from "../../src/ui/three/realizm3d/zaslonySponsorow";
import { zestawUjec } from "../../src/ui/three/realizm3d/ujeciaTV";
import { profilLod, wykryjTelefon } from "../../src/ui/three/realizm3d/profilLod";
import { planCieszynki } from "../../src/ui/three/realizm3d/cieszynki";

const tryb = process.argv[2] ?? "wszystko";
const s: StanGry = nowaGra("Test");
rozpocznijKariere(s, s.ligi[0].kluby[0]);
const ok = (w: boolean, t: string) => { console.log(`${w ? "✔" : "✘"} ${t}`); if (!w) process.exitCode = 1; };
// wulgaryzmy, polityka, prawdziwe media i firmy, źródła — nie mogą trafić do kwestii spikera
const ZAKAZANE = /(kurw|chuj|pierdol|jeb|cwel|pedał|żyd|ciot|canal\+|polsat|tvp|eleven|viaplay|https?:|www\.|źródło|pis\b|platforma obywatelska)/i;

if (tryb === "spiker" || tryb === "wszystko") {
  console.log("\n══ SPIKER ZAWODÓW ══");
  const teksty: string[] = [];
  for (let p = 1; p <= Math.min(8, s.ligi.length); p++) {
    const l = s.ligi[p - 1]; const [d, g] = l.terminarz[0][0];
    const m = rozpocznijMeczNaZywo(s, d, g);
    const pow = spikerPowitanie(s, m); teksty.push(pow);
    if (p <= 3) console.log(`\n— ${l.nazwa}: ${pow}`);
    ok(pow === spikerPowitanie(s, m), `${l.nazwa}: powitanie deterministyczne`);
    let k = 0; while (!m.koniec && k++ < 400) krokMinuty(s, m);
    const zm = m.zmianyLog[0];
    if (zm) { const t = spikerZmiana(s, m, zm.klubId, zm.schodzi, zm.wchodzi, 1); teksty.push(t); if (p <= 3) console.log("  zmiana: " + t); ok(t.length > 20 && t.includes(s.zawodnicy[zm.wchodzi].nazwisko), "zmiana: nazwisko wchodzącego"); }
    teksty.push(spikerDoliczony(s, m, 3, 2), spikerFrekwencja(s, m, 12345), spikerPirotechnika(s, m, 0), spikerPrzerwa(s, m), spikerKoniec(s, m, { sektorGosci: p <= 2 }));
    const strz = m.dom.zagrali[1]; if (strz) teksty.push(spikerKarny(s, m, strz, 0));
    if (p <= 3) { console.log("  " + teksty.slice(-6).join("\n  ")); }
    ok(/1 minutę|2 minuty|3 minuty|[5-9] minut/.test(spikerDoliczony(s, m, 3, 2)), "doliczony: odmiana liczebnika");
    ok(spikerFrekwencja(s, m, 12345).includes("12 345"), "frekwencja: separator tysięcy");
  }
  ok(teksty.every((t) => !ZAKAZANE.test(t)), `${teksty.length} kwestii — bez wulgaryzmów, polityki, prawdziwych mediów i źródeł`);
  ok(new Set(teksty.filter((t) => t.startsWith("Dzień") || t.startsWith("Witamy") || t.startsWith("Szanowni") || t.startsWith("Drodzy"))).size >= 4, "powitania różne dla różnych meczów");
  ok(jestSpiker(undefined, 3) && !jestSpiker(undefined, 8) && jestSpiker(true, 9) && !jestSpiker(false, 1), "jestSpiker: oprawa szczebla > domyślne progi");
}

if (tryb === "styl" || tryb === "wszystko") {
  console.log("\n══ STYL GRY (3D) ══");
  const licz: Record<TypStylu, number> = { drybler: 0, rozgrywajacy: 0, silowy: 0, szybkosciowiec: 0, egzekutor: 0, destruktor: 0, uniwersalny: 0 };
  const pola = Object.values(s.zawodnicy).filter((z) => z.poz !== "BR").slice(0, 4000);
  for (const z of pola) { const sg = stylGry(z); licz[sg.typ]++;
    if (!(sg.zwod >= 0 && sg.zwod <= 0.75 && sg.dotyk > 0.5 && sg.dotyk < 1.5 && sg.masa >= 0.85 && sg.masa <= 1.36 && sg.skan >= 0 && sg.skan <= 1)) { ok(false, `zakresy: ${z.imie} ${z.nazwisko}`); break; } }
  console.log("  rozkład:", Object.entries(licz).map(([k, v]) => `${k} ${Math.round((v / pola.length) * 100)}%`).join(", "));
  ok(licz.uniwersalny < pola.length * 0.8 && licz.uniwersalny > pola.length * 0.1, "nie wszyscy uniwersalni, nie wszyscy wyraziści");
  ok((["drybler", "rozgrywajacy", "silowy", "szybkosciowiec"] as TypStylu[]).every((t) => licz[t] > 0), "występują dryblerzy, rozgrywający, siłowi, szybkościowcy");
  const z0 = pola[0]; ok(JSON.stringify(stylGry(z0)) === JSON.stringify(stylGry(z0)), "deterministyczny");
}

if (tryb === "bramkarze" || tryb === "wszystko") {
  console.log("\n══ CHARAKTER BRAMKARZA ══");
  const br = Object.values(s.zawodnicy).filter((z) => z.poz === "BR");
  const t = { wychodzacy: 0, liniowy: 0, zrownowazony: 0 };
  for (const z of br) { const c = charakterBramkarza(z); t[c.typ]++; if (c.wyjscie < 4 || c.wyjscie > 23) ok(false, "wyjście w metrach poza zakresem"); }
  console.log(`  ${br.length} bramkarzy:`, t);
  ok(t.wychodzacy > 0 && t.liniowy > 0, "są bramkarze wychodzący i liniowi");
}

if (tryb === "boisko" || tryb === "wszystko") {
  console.log("\n══ WYMIARY BOISKA (oprawa → Mecz3D) ══");
  for (let p = 1; p <= s.ligi.length; p++) {
    const [d, g] = s.ligi[p - 1].terminarz[0][0]; const o = oprawaSzczebla(s, { domId: d, goscId: g, poziom: p });
    const dl = Math.max(90, Math.min(120, o.boisko.dl)), sz = Math.max(45, Math.min(90, o.boisko.szer)); // jak ustawWymiaryBoiska (Przepis 1 IFAB)
    console.log(`  ${s.ligi[p - 1].nazwa}: ${o.boisko.dl}×${o.boisko.szer} → scena ${dl}×${sz}, tablica: ${o.tablica}, podający: ${o.podajacy}, foto: ${o.fotoreporterzy}, spiker: ${o.spiker ? "tak" : "nie"}`);
    ok(dl >= 90 && sz >= 45 && dl > sz, `${s.ligi[p - 1].nazwa}: wymiary w granicach IFAB`);
  }
}

if (tryb === "zaslony" || tryb === "wszystko") {
  console.log("\n══ ZASŁONY SPONSORÓW W MECZU UEFA (wyjazd do kraju z zakazem branży) ══");
  const moj = s.mojKlub!;
  // sponsor główny = bukmacher; wyjazd LM do Hiszpanii (zakaz sponsoringu bukmacherów) — logo zasłonięte, w lidze i u siebie nie
  const gl = (s.sponsorzy ?? []).find((x) => x.typ === "glowny") ?? (s.sponsorzy = [...(s.sponsorzy ?? []), { nazwa: "Typer Plus", wartosc: 2e6, typ: "glowny", sezonDo: s.sezon + 2 }]).slice(-1)[0];
  gl.sezonDo = Math.max(gl.sezonDo, s.sezon); umowaS(s, gl).branza = "bukmacher";
  const rywal = { nazwa: "Club Atlético Ficticio", kraj: "Hiszpania", miasto: "Sewilla", stadion: "Estadio Ficticio", pojemnosc: 40000, zalozony: 1905, kolor: "#ffffff", kolor2: "#c8102e" };
  s.europa = { rozgrywki: "LM", faza: "w_toku", runda: 0, przeciwnik: rywal.nazwa, przeciwnikDane: rywal as never, nazwaRundy: "faza ligowa", harmonogram: [] };
  const r = reklamyStroju(s, "Liga Mistrzów", moj);
  const z = zaslonyUefa(s);
  console.log(`  rozgrywki: ${r.rozgrywki.rodzaj} · na koszulce: ${JSON.stringify(r.naKoszulce)}`);
  console.log(`  zasłony: ${JSON.stringify(z)}`);
  ok(r.rozgrywki.rodzaj === "uefa", "mecz LM rozpoznany jako UEFA");
  ok(!!z && z.kraj === "Hiszpania" && z.sponsorzy.includes(gl.nazwa), "Hiszpania: bukmacher na liście zasłon");
  ok(zaslonyDotycza(r.rozgrywki.rodzaj, moj, moj) && !zaslonyDotycza(r.rozgrywki.rodzaj, "rywal", moj) && !zaslonyDotycza("liga", moj, moj), "zasłony tylko na wyjeździe w UEFA");
  const po = zaslonNaKoszulce(r.naKoszulce, r.ekspozycja, z?.sponsorzy ?? []);
  const nap = r.ekspozycja.find((e) => e.nazwa === gl.nazwa && e.naStroju)?.napis;
  console.log(`  po zasłonięciu: ${JSON.stringify(po)}`);
  ok(!!nap && !Object.values(po).includes(nap), "logo bukmachera zniknęło z koszulki");
  ok(po.producent === r.naKoszulce.producent, "producent stroju zostaje");
  umowaS(s, gl).branza = "budownictwo"; const z2 = zaslonyUefa(s);
  ok(!z2 || !z2.sponsorzy.includes(gl.nazwa), "inna branża: bez zasłony");
}

if (tryb === "ujecia" || tryb === "wszystko") {
  console.log("\n══ GENERATOR UJĘĆ TV (powtórka gola) ══");
  const pokaz = (n: string, u: ReturnType<typeof zestawUjec>) => console.log(`  ${n.padEnd(26)} ${u.map((x) => `${x.kam}@${x.od.toFixed(1)}s×${x.tempo}`).join(" → ")}`);
  for (let g = 0; g < 3; g++) pokaz(`gol nr ${g + 1}`, zestawUjec({ tPocz: 0, tKon: 3.2, nrGola: g }));
  pokaz("strzał z 25 m", zestawUjec({ tPocz: 0, tKon: 3.2, nrGola: 0, dystans: 25 })); pokaz("główka", zestawUjec({ tPocz: 0, tKon: 3.2, nrGola: 1, glowka: true }));
  pokaz("karny", zestawUjec({ tPocz: 0, tKon: 3.2, nrGola: 0, karny: true })); pokaz("krótka akcja (1,2 s)", zestawUjec({ tPocz: 0, tKon: 1.2, nrGola: 2 }));
  let dobre = true;
  for (let g = 0; g < 30; g++) for (const d of [5, 15, 30]) for (const gl of [false, true]) for (const dl of [1, 2.5, 3.2]) {
    const u = zestawUjec({ tPocz: 10, tKon: 10 + dl, nrGola: g, dystans: d, glowka: gl });
    if (u.length < 2 || u.length > 3 || u.some((x, i) => x.od < 10 || x.od > 10 + dl || (i && x.od < u[i - 1].od) || x.tempo <= 0 || x.tempo > 0.7) || new Set(u.map((x) => x.kam)).size !== u.length) dobre = false;
  }
  ok(dobre, "każdy zestaw: 2–3 różne kamery, w czasie nagrania, w kolejności, zwolnione tempo");
  ok(new Set([0, 1, 2].map((g) => zestawUjec({ tPocz: 0, tKon: 3, nrGola: g }).map((x) => x.kam).join())).size === 3, "zestaw zmienia się z kolejnym golem");
  ok(zestawUjec({ tPocz: 0, tKon: 3, nrGola: 0, dystans: 28 }).some((x) => x.kam === "odwrotna"), "strzał z dystansu — ujęcie odwrotne (tor piłki)");
  ok(zestawUjec({ tPocz: 0, tKon: 3, nrGola: 0, glowka: true }).some((x) => x.kam === "pajak"), "główka — kamera na linach");
}

if (tryb === "lod" || tryb === "wszystko") {
  console.log("\n══ GENERATOR PROFILU LOD (urządzenia) ══");
  const UA = { iPhone: "Mozilla/5.0 (iPhone; CPU iPhone OS 17_4 like Mac OS X) AppleWebKit/605.1.15 Mobile/15E148 Safari/604.1", Android: "Mozilla/5.0 (Linux; Android 14; Pixel 7) AppleWebKit/537.36 Chrome/124 Mobile Safari/537.36", "iPad (iPadOS)": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/605.1.15 Version/17.4 Safari/605.1.15", Komputer: "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 Chrome/124 Safari/537.36" };
  const dotyk: Record<string, number> = { iPhone: 5, Android: 5, "iPad (iPadOS)": 5, Komputer: 0 };
  for (const [n, ua] of Object.entries(UA)) {
    const tel = wykryjTelefon(ua, dotyk[n]);
    console.log(`  ${n.padEnd(14)} telefon=${tel} ` + [3, 2, 1, 0].map((j) => { const p = profilLod({ telefon: tel, lekka: false, jakosc: j }); return `j${j}: oszcz ${p.oszczednosc}, syl ×${p.mnSylwetek.toFixed(2)}/${p.mnZawodnikow.toFixed(2)}${p.limit30 ? ", 30 kl./s" : ""}`; }).join(" | "));
  }
  ok(wykryjTelefon(UA.iPhone, 5) && wykryjTelefon(UA.Android, 5) && wykryjTelefon(UA["iPad (iPadOS)"], 5) && !wykryjTelefon(UA.Komputer, 0) && !wykryjTelefon(UA["iPad (iPadOS)"], 0), "wykrycie: iPhone, Android, iPadOS (dotyk); Mac bez dotyku i PC — komputer");
  ok(!profilLod({ telefon: false, lekka: false, jakosc: 0 }).limit30 && profilLod({ telefon: true, lekka: false, jakosc: 0 }).limit30 && !profilLod({ telefon: true, lekka: false, jakosc: 1 }).limit30 && !profilLod({ telefon: true, lekka: false, jakosc: 0, wymuszona: true }).limit30, "limit 30 kl./s tylko telefon na poziomie 0 (nie w pomiarze z wymuszoną jakością)");
  { const t2 = profilLod({ telefon: true, lekka: false, jakosc: 2 }); ok(t2.fpsNizej >= 48 && t2.fpsWyzej > t2.fpsNizej + 5 && t2.msWyzej <= 8.5, "telefon: cel 60 kl./s z histerezą (w dół < 50, w górę ≥ 57 i zapas wątku)"); }
  let mon = true; for (const tel of [false, true]) for (let j = 1; j <= 3; j++) { const a = profilLod({ telefon: tel, lekka: false, jakosc: j - 1 }), b = profilLod({ telefon: tel, lekka: false, jakosc: j }); if (a.oszczednosc < b.oszczednosc || a.mnSylwetek > b.mnSylwetek) mon = false; }
  ok(mon, "niższa jakość nigdy nie podnosi szczegółów (monotoniczność)");
  ok(profilLod({ telefon: true, lekka: true, jakosc: 0 }).mnZawodnikow >= 0.8, "zawodnicy nie przechodzą na sylwetkę bliżej niż 76 m (kadr TV)");
}

if (tryb === "cieszynki" || tryb === "wszystko") {
  console.log("\n══ GENERATOR CIESZYNEK (10 000 goli) ══");
  const licz: Record<string, number> = {}; const ids = Object.keys(s.zawodnicy).slice(0, 2000);
  for (let i = 0; i < 10000; i++) {
    const id = ids[i % ids.length], min = (i * 37) % 95, bil = [1, 1, 1, 2, 0, 0, 1, -1, 2, 3, 4, 1][(i * 7) % 12]; // bilans po golu jak w lidze (najczęściej 1:0, 2:0, 1:1)
    const p = planCieszynki({ klucz: id, wyjazd: i % 2 === 0, derby: i % 11 === 0, minuta: min, bilans: bil });
    const k = `typ ${p.typ}${p.wariant !== "brak" ? " / " + p.wariant : ""}`; licz[k] = (licz[k] ?? 0) + 1;
  }
  for (const [k, v] of Object.entries(licz).sort((a, b) => b[1] - a[1])) console.log(`  ${k.padEnd(22)} ${(v / 100).toFixed(1)}%`);
  ok(Object.keys(licz).length >= 8, "różnorodność: co najmniej 8 rodzajów cieszynek");
  ok(planCieszynki({ klucz: "x", wyjazd: false, derby: false, minuta: 50, bilans: -2 }).typ === 6, "kontaktowy przy przegranej: piłka z siatki na środek");
  ok(planCieszynki({ klucz: "x", wyjazd: false, derby: false, minuta: 50, bilans: -2 }).koledzy === false, "kontaktowy: koledzy bez radości");
  ok([...Array(200)].every((_, i) => planCieszynki({ klucz: "z" + i, wyjazd: false, derby: true, minuta: 30, bilans: 1 }).wariant !== "cisza"), "„cisza” (palec na ustach) tylko na wyjeździe");
  ok([...Array(200)].every((_, i) => [1, 3].includes(planCieszynki({ klucz: "z" + i, wyjazd: false, derby: false, minuta: 89, bilans: 1 }).typ)), "zwycięski gol w końcówce: narożnik albo ślizg");
  ok(planCieszynki({ klucz: "a", wyjazd: true, derby: false, minuta: 30, bilans: 1 }).typ === planCieszynki({ klucz: "a", wyjazd: true, derby: false, minuta: 30, bilans: 1 }).typ, "deterministyczny (DNA strzelca)");
}
