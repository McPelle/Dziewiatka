// Łatka 1.15 — „Sztab, konferencje 3D, napisy na strojach”. Sprawdza na prawdziwym silniku:
//  1. sztab: karta sztabu (każdy pracownik osobno — tytuł, licencja, jakość, wpływ z modelu wpływu) dla klubów wszystkich
//     szczebli; wpływ = efekt całego sztabu minus efekt bez osoby (malejące zwroty); tylko odczyt (stan bez zmian);
//     determinizm; ludzie na ławce meczu 3D = osoby z karty (DNA); pauza trenera → I asystent; trener grupy młodzieżowej;
//  2. kalendarz: terminy sztabu (egzamin kursu, staż, koniec umowy, decyzja) trafiają do wspólnego kalendarza (zdarzeniaKalendarza);
//  3. auto-jakość scen rozmów 3D: słaby telefon schodzi poziomami, mocny wraca w górę z blokadą, pojedyncze przycięcia nic nie zmieniają;
//  4. stroje we wszystkich klubach świata: nazwiska i numery wg szczebla (Ekstraklasa / Betclic — nazwiska i stałe numery,
//     ligi ZPN — wg klubu; numery meczowe 1–18 wg protokołu bez dubli), UEFA — napis zawsze; śliniak STS PP/SP nie
//     u niepełnoletnich; lajkry w kolorze spodenek i termo w kolorze koszulki w modelu 3D przy każdej pogodzie;
//  5. statycznie: sceny 3D z osłoną dla aplikacji Android/iOS (bez WebGL — tekst), auto-jakość w obu scenach, wspólne komponenty
//     w obu karierach, plik dla gracza bez źródeł.
//   npx tsx scripts/latka115/tester.ts
import { swiat, swiatKariery } from "../latka19/scenariusz"; // (ładuje środowisko testów jako pierwsze)
import fs from "node:fs"; import path from "node:path";
import { kartaSztabu, terminySztabu, osobaSztabuMeczu, prowadzacyLawke, trenerGrupyZawodnika, licencjaOsobno } from "../../src/engine/generatorSztabu/sztabWGrze";
import { stanPersonelu, personelKlubu, zespol } from "../../src/engine/generatorSztabu";
import { numeryMeczowe, nadrukiDruzyny, sliniakUZawodnika } from "../../src/engine/kompletMeczowy/nadruki";
import { napisNaKoszulce } from "../../src/engine/napisKoszulki";
import { ubiorZawodnika } from "../../src/engine/generatorUbioru";
import { strojUbioru, warunkiUbioru, opcjeModeluUbioru } from "../../src/ui/ubior3d";
import { kity } from "../../src/ui/strojeDane";
import { zdarzeniaKalendarza } from "../../src/ui/kalendarzZdarzenia";
import { nowaAutoJakosc, krokAutoJakosci, czasNaKlatke, POZIOMY_JAKOSCI } from "../../src/ui/three/zywePostacie/autoJakosc";
import type { StanGry } from "../../src/engine/types";

const GRA = path.resolve(__dirname, "../..");
let bledy = 0, testy = 0;
const ok = (w: boolean, t: string) => { testy++; console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; };
const czytaj = (rel: string) => fs.readFileSync(path.join(GRA, rel), "utf8");
const kopia = <T,>(x: T): T => JSON.parse(JSON.stringify(x));

// ——— 1. sztab ———
console.log("1. Sztab szkoleniowy — każdy pracownik osobno, licencja, wpływ, ławka, akademia");
const s = swiat(1151);
stanPersonelu(s);
const kid = s.mojKlub;
const przed = JSON.stringify(s.personel);
const moja = kartaSztabu(s, kid);
ok(moja.length >= 3 && moja.every((w) => w.tytul && w.licencja && w.wplyw && w.jakosc >= 1 && w.jakosc <= 5), `klub gracza: ${moja.length} osób — każda z tytułem, licencją/kwalifikacją, gwiazdkami i opisem wpływu`);
ok(moja.some((w) => w.kanal === "trening") && moja.some((w) => w.kanal === "urazy" || w.kanal === "regeneracja"), "wpływ liczony z modelu wpływu: są osoby z wpływem na trening i na urazy/regenerację");
ok(JSON.stringify(s.personel) === przed, "karta sztabu tylko czyta stan (personel bez zmian)");
ok(JSON.stringify(kartaSztabu(s, kid)) === JSON.stringify(moja), "karta sztabu deterministyczna");
ok(!licencjaOsobno("trener przygotowania motorycznego", "Trenerka przygotowania motorycznego") && !licencjaOsobno("—", "Kierownik drużyny")
  && licencjaOsobno("UEFA A", "I asystent trenera") && licencjaOsobno("psycholog sportu (certyfikat)", "Fizjoterapeuta"), "karta sztabu: licencja nie powtarza nazwy roli (także w formie żeńskiej)");
ok(zespol([4, 4]) < 2 * zespol([4]) && zespol([4, 4, 4]) - zespol([4, 4]) < zespol([4, 4]) - zespol([4]), "malejące zwroty: każda kolejna osoba w tej samej roli daje mniej");
const poPoziomach: Record<number, number> = {}; let zleAI = 0, lawkaZgodna = 0, lawkaRazem = 0;
for (const k of Object.values(s.kluby)) {
  const p = k.poziom ?? 9; if ((poPoziomach[p] ?? 0) >= 4 || k.id === kid) continue;
  const w = kartaSztabu(s, k.id); poPoziomach[p] = (poPoziomach[p] ?? 0) + 1;
  if (w.some((x) => !x.tytul || !x.wplyw) || JSON.stringify(w) !== JSON.stringify(kartaSztabu(s, k.id))) zleAI++;
  for (const r of ["asystent", "kierownik", "fizjo", "lekarz"] as const) { const o = osobaSztabuMeczu(s, k.id, r); if (!o) continue; lawkaRazem++; if (personelKlubu(s, k.id).some((x) => x.id === o.id && x.dna === o.dna) && w.some((x) => x.id === o.id && x.dna === o.dna)) lawkaZgodna++; }
}
ok(zleAI === 0 && Object.keys(poPoziomach).length >= 5, `kluby AI wszystkich szczebli (${Object.entries(poPoziomach).map(([p, n]) => `${p}:${n}`).join(" ")}): pełne i deterministyczne karty sztabu`);
ok(lawkaRazem > 20 && lawkaZgodna === lawkaRazem, `ławka meczu 3D: ${lawkaZgodna}/${lawkaRazem} osób (asystent, kierownik, fizjo, lekarz) to ci sami ludzie (id, DNA) co na karcie sztabu`);
const ekstr = Object.values(s.kluby).find((k) => k.poziom === 1)!;
ok(kartaSztabu(s, ekstr.id).length > kartaSztabu(s, Object.values(s.kluby).find((k) => (k.poziom ?? 9) >= 8)?.id ?? ekstr.id).length, "Ekstraklasa ma liczniejszy sztab niż klasa A/B (widełki etatów)");
{ const s2 = kopia(s); stanPersonelu(s2); s2.personel!.pamiec.pauzaTrenera = 1; const pl = prowadzacyLawke(s2, kid); const as = osobaSztabuMeczu(s2, kid, "asystent");
  ok(prowadzacyLawke(s, kid).kto === "trener" && (as ? pl.kto === "asystent" && pl.osoba?.id === as.id : pl.kto === "kierownik"), `pauza trenera za czerwoną kartkę → z ławki prowadzi ${pl.kto}`); }
{ const z = swiatKariery(1152, "zawodnik"); stanPersonelu(z); const gracz = Object.values(z.zawodnicy).find((x) => x.id === z.karieraZawodnika?.zawodnikId) ?? Object.values(z.zawodnicy).find((x) => x.klubId === z.mojKlub && x.wiek <= 19);
  const tg = gracz ? trenerGrupyZawodnika(z, gracz) : undefined;
  ok(!!tg?.trener && tg.mnoznik >= 0.9 && tg.mnoznik <= 1.12, `kariera zawodnika (akademia): trener grupy ${tg?.grupa ?? "?"} — ${tg?.trener ? `${tg.trener.imie} ${tg.trener.nazwisko}, ${tg.trener.licencja}` : "brak"}, rozwój ×${tg?.mnoznik.toFixed(3)}`); }

// ——— 2. kalendarz ———
console.log("\n2. Terminy sztabu w kalendarzu (wspólnym dla obu karier)");
{ const s3 = kopia(s); stanPersonelu(s3); const o = s3.personel!.osoby.find((x) => x.rola === "asystent" || x.rola === "bramkarzy") ?? s3.personel!.osoby[0];
  o.kurs = { cel: o.kw + 1, nazwa: "Kurs testowy", dniZostalo: 20, koszt: 1, zjazdyDni: 14, zaplacono: true }; o.umowaDo = s3.sezon;
  const dzis = new Date(s3.sezon, 7, 1);
  const t = terminySztabu(s3, dzis);
  const kurs = t.find((x) => x.tekst.includes("Kurs testowy")), um = t.find((x) => x.tekst.includes(o.nazwisko) && x.tekst.includes("koniec umowy"));
  ok(!!kurs && +kurs.data === +new Date(s3.sezon, 7, 21), "egzamin kursu: wpis w dniu dziś + dni do egzaminu");
  ok(!!um && um.data.getMonth() === 5 && um.data.getDate() === 30, "koniec umowy: 30 czerwca kończącego się sezonu");
  ok(t.every((x, i) => i === 0 || +t[i - 1].data <= +x.data), "terminy posortowane");
  const kal = zdarzeniaKalendarza(s3, dzis, { zielony: "z", czerwony: "c", akcent: "a", szary: "s" });
  ok([...kal.values()].flat().some((w) => w.tekst.includes("Kurs testowy")), "wpis kursu widoczny we wspólnym kalendarzu miesiąca (zdarzeniaKalendarza)"); }

// ——— 3. auto-jakość ———
console.log("\n3. Auto-jakość scen rozmów 3D (słabsze telefony)");
{ const a = nowaAutoJakosc({ telefon: true, lekka: false }, 0); let t = 0;
  for (let i = 0; i < 400; i++) { t += 70; krokAutoJakosci(a, 70, t); }
  ok(a.poziom === POZIOMY_JAKOSCI.length - 1, `słaby telefon (70 ms/klatkę): zejście do najniższego poziomu (${a.poziom})`);
  for (let i = 0; i < 12000; i++) { t += 8; krokAutoJakosci(a, 8, t); }
  ok(a.poziom === a.min, `zapas mocy: powrót do poziomu startowego telefonu (${a.poziom}), nigdy wyżej`);
  const b = nowaAutoJakosc({ telefon: true, lekka: false }, 0); let tb = 0;
  for (let i = 0; i < 600; i++) { const ms = i % 10 === 0 ? 120 : 16; tb += ms; krokAutoJakosci(b, ms, tb); }
  ok(b.poziom === 1, "pojedyncze przycięcia (co 10. klatka) nie obniżają jakości (mediana)");
  ok(nowaAutoJakosc({ telefon: true, lekka: true }).poziom === 3 && nowaAutoJakosc({ telefon: false, lekka: false }).poziom === 0, "poziom startowy: komputer 0, telefon 1, lekka grafika 3");
  const c = nowaAutoJakosc({ telefon: false, lekka: false }); c.poziom = 3; ok(!czasNaKlatke(c, 20) && czasNaKlatke(c, 30), "limit 30 kl./s na niższych poziomach"); }

// ——— 4. stroje ———
console.log("\n4. Napisy, numery, śliniak i ubiór we wszystkich klubach świata");
{ let kluby = 0, zleN = 0, zleNum = 0, zleNap = 0, zleUefa = 0, zleUb = 0, ubiory = 0; const szczeble = new Set<number>();
  for (const k of Object.values(s.kluby)) {
    const poz = k.poziom ?? 9; const lg = s.ligi[poz - 1]?.nazwa; kluby++; szczeble.add(poz);
    const n = nadrukiDruzyny(k.id, s.sezon, poz, lg);
    if (poz <= 4 && (!n.nazwiska || n.numery !== "stale")) zleN++;
    if (n.numery === "meczowe" && (n.zakres[0] !== 1 || n.zakres[1] !== 18)) zleN++;
    const ids = (k.zawodnicy ?? []).filter((x) => s.zawodnicy[x]); if (ids.length < 12) continue;
    const start = [...ids.filter((x) => s.zawodnicy[x].poz === "BR").slice(0, 1), ...ids.filter((x) => s.zawodnicy[x].poz !== "BR").slice(0, 10)], lawka = ids.filter((x) => !start.includes(x)).slice(0, 7);
    const nr = numeryMeczowe(n, start, lawka, (x) => s.zawodnicy[x]); const w = [...nr.values()];
    if (new Set(w).size !== w.length || w.length !== start.length + lawka.length || w.some((x) => x < 1 || x > n.zakres[1])) zleNum++;
    if (n.numery === "meczowe" && (nr.get(start[0]) !== 1 || lawka.some((x) => (nr.get(x) ?? 0) < 12))) zleNum++;
    const z = s.zawodnicy[start[1]];
    const nap = napisNaKoszulce(z, { poziom: poz, sezon: s.sezon, nazwaLigi: lg });
    if (poz <= 4 ? !nap || nap !== nap.toUpperCase() : (!!nap) !== n.nazwiska) zleNap++;
    if (!napisNaKoszulce(z, { poziom: poz, uefa: true, sezon: s.sezon })) zleUefa++;
    if (kluby % 25 === 0) for (const temp of [29, 12, 3, -6]) for (const br of [false, true]) {
      const kt = kity(k); const kit = br ? kt.bramkarz[0] : kt.pole[0]; const st = strojUbioru(kit);
      for (const id of start.slice(0, 3)) { const zz = s.zawodnicy[id]; ubiory++;
        const ub = ubiorZawodnika({ id, wiek: zz.wiek, dna: zz.dna, kraj: zz.kraj, wzrost: zz.wzrost }, warunkiUbioru({ temp }, "PZPN", `${k.id}:${temp}`), st, br ? "bramkarz" : "pole");
        const o = opcjeModeluUbioru(ub);
        if ((o.termo && o.termo.toLowerCase() !== st.koszulka.toLowerCase() && o.termo.toLowerCase() !== (st.rekaw ?? st.koszulka).toLowerCase()) || (o.lajkry && o.lajkry.toLowerCase() !== st.spodenki.toLowerCase())) zleUb++; }
    }
  }
  ok(zleN === 0 && szczeble.size >= 8, `nadruki wg szczebla w ${kluby} klubach (szczeble ${[...szczeble].sort().join(",")}): Ekstraklasa i Betclic — nazwiska i stałe numery, ligi ZPN — wg klubu, komplet 1–18`);
  ok(zleNum === 0, "numery w meczu bez dubli; ligi ZPN bez stałych numerów — bramkarz 1, jedenastka 2–11, rezerwowi od 12 (protokół)");
  ok(zleNap === 0, "napis nad numerem: obowiązkowy na szczeblu centralnym (WIELKIE litery), w ligach ZPN — tylko gdy klub drukuje nazwiska");
  ok(zleUefa === 0, "puchary UEFA: napis zawsze (art. 11)");
  ok(ubiory > 100 && zleUb === 0, `model 3D (${ubiory} ubiorów, upał → mróz, z pola i bramkarze): termo w kolorze koszulki, lajkry w kolorze spodenek`);
  ok(!sliniakUZawodnika("pucharPolski", 17) && !sliniakUZawodnika("superpuchar", 16) && sliniakUZawodnika("pucharPolski", 19) && sliniakUZawodnika("liga", 17) && sliniakUZawodnika("uefa", 17), "śliniak STS PP/Superpuchar nie u niepełnoletnich, w lidze — wg podręcznika sezonu"); }

// ——— 5. statycznie ———
console.log("\n5. Integracja w grze (Android/iOS, oba tryby)");
for (const f of ["src/ui/rozglos/Wywiad3D.tsx", "src/ui/szatnia/Rozmowa3DScena.tsx"]) ok(/Platform\.OS !== "web" \|\| !grafika3D\(\)/.test(czytaj(f)), `${path.basename(f)}: w aplikacji Android/iOS bez WebGL — rozmowa tekstem, bez błędu`);
for (const f of ["src/ui/three/Konferencja3D.tsx", "src/ui/three/Rozmowa3D.tsx"]) ok(/krokAutoJakosci\(/.test(czytaj(f)) && /zastosujJakosc\(/.test(czytaj(f)), `${path.basename(f)}: auto-jakość (pomiar klatek → poziom)`);
ok(/zawodnik\?: Zawodnik/.test(czytaj("src/ui/three/Konferencja3D.tsx")) && /e\.rola === \(zawodnik \? "zawodnik" : "trener"\)/.test(czytaj("src/ui/three/Konferencja3D.tsx")), "konferencja 3D z zawodnikiem przy stole — usta w rytm głosu roli „zawodnik”");
ok(/terminySztabu\(s, dzis\)/.test(czytaj("src/ui/kalendarzZdarzenia.ts")), "kalendarz (jedna funkcja obu karier) zawiera terminy sztabu");
ok(/osobaSztabuMeczu\(s, klubId, i \? "asystent" : "kierownik"\)/.test(czytaj("src/ui/three/Mecz3D.tsx")) && /osobaSztabuMeczu\(s, klubId, rola === "lekarz"/.test(czytaj("src/ui/three/Mecz3D.tsx")), "mecz 3D: asystent, kierownik, fizjoterapeuta i lekarz z karty sztabu");
ok(/numerySd\[sd\]\?\.get\(id\)/.test(czytaj("src/ui/three/Mecz3D.tsx")) && /sliniakUZawodnika\(rodzajSd\[sd\]/.test(czytaj("src/ui/three/Mecz3D.tsx")), "mecz 3D: numery wg protokołu i śliniak wg wieku zawodnika");
ok(/tyl \|\| !naszywki \|\| naszywki\.numerPrzod/.test(czytaj("src/ui/StrojSvg.tsx")), "podgląd stroju 2D: numer z przodu tylko przy numerPrzod (reprezentacje)");
// doszkalanie trenerów: 15 h w okresie ważności licencji (3 lata), konferencja = 5 h, najwyżej jedna w kolejce i 5 h liczone z jednego
// roku (P9 r2: wymóg ZPN — minimum 15 h z trzech lat, maksimum 5 h w roku); przedłużenie w ostatnim roku
{
  const D = require("../../src/engine/trenerProfil") as typeof import("../../src/engine/trenerProfil");
  const d = kopia(s); d.trenerLicencja = "B"; d.trenerLicencjaOd = d.sezon - 2; d.kluby[d.mojKlub].kasa = 1e6;
  d.trenerDoszkalanie = [{ sezon: d.sezon - 2, kolejka: 3, h: 5 }, { sezon: d.sezon - 1, kolejka: 5, h: 5 }];
  const od0 = d.trenerLicencjaOd, wyn: (string | null)[] = [];
  wyn.push(D.doszkalanie(d)); // trzeci rok: 15 h → przedłużenie
  ok(wyn[0] === null && d.trenerLicencjaOd === d.sezon && od0 !== d.sezon && !(d.trenerDoszkalanie ?? []).length,
    `doszkalanie: po ${D.GODZINY_KONFERENCJI} h w każdym z 3 lat (${D.GODZINY_DOSZKALANIA} h) w ostatnim roku → licencja przedłużona o 3 lata`);
  const e = kopia(s); e.trenerLicencjaOd = e.sezon; e.trenerDoszkalanie = []; e.kluby[e.mojKlub].kasa = 1e6;
  const w1 = D.doszkalanie(e), w2 = D.doszkalanie(e); e.kolejka++; const w3 = D.doszkalanie(e);
  ok(w1 === null && /już zaliczona/.test(w2 ?? "") && /najwyżej 5 h z jednego roku/.test(w3 ?? "") && D.godzinyDoszkalania(e) === 5, "doszkalanie: druga konferencja w tej samej kolejce i ponad 5 h w jednym roku odrzucone");
  const f = kopia(s); f.trenerLicencjaOd = f.sezon - 1; f.trenerDoszkalanie = [{ sezon: f.sezon - 1, kolejka: 1, h: 5 }, { sezon: f.sezon - 1, kolejka: 2, h: 5 }, { sezon: f.sezon - 1, kolejka: 3, h: 5 }];
  ok(D.godzinyDoszkalania(f) === 5, "doszkalanie: stare zapisy (15 h w jednym roku) liczą się jako 5 h");
}
// pula mediów (redakcje dziennikarzy, wywiady, radio i TV transmisji): wyłącznie wymyślone tytuły — żadnych prawdziwych redakcji i stacji
const PRAWDZIWE_MEDIA = /Gazeta Krakowska|Dziennik Polski|Przegląd Sportowy|Gazeta Wyborcza|Super Express|\bFakt\b(?! )|Sport\.pl|SportoweFakty|Meczyki|Weszło|Piłka Nożna|Echo Dnia|Dziennik Bałtycki|Głos Wielkopolski|Dziennik Zachodni|Gazeta Wrocławska|Kurier Lubelski|Kurier Poranny|Gazeta Pomorska|Express Bydgoski|Dziennik Łódzki|Głos Szczeciński|Kurier Szczeciński|Gazeta Lubuska|Nowa Trybuna Opolska|Gazeta Olsztyńska|Gazeta Współczesna|Tygodnik Podhalański|Radio (Pogoda|ZET|Maryja|Kraków|Gdańsk|Eska|Złote Przeboje|Plus)\b|RMF|Polskie Radio|TVP|Polsat|Canal\+|Eleven Sports|Viaplay|Kanał Sportowy|Interia|Onet|Eurosport|Sky Sports|ESPN|DAZN|beIN|Kicker|Marca|Gazzetta/;
const PLIKI_MEDIOW = ["src/engine/generatorRozmow/konferencja.ts", "src/engine/rozglos/media.ts", "src/engine/generatorRozmow/meczZawodnika.ts", "src/engine/generatorTransmisji/media.ts", "src/engine/generatorZywegoSwiata/prasa.ts", "src/engine/generatorWydarzen/teksty.ts", "src/engine/generatorSwiataReprezentacji/smaczki.ts", "scripts/latka115/podglad.tsx", "scripts/latka115/zrzuty.mjs"];
const zleMedia = PLIKI_MEDIOW.flatMap((f) => [...czytaj(f).matchAll(/"[^"\n]*"|`[^`]*`/g)].map((m) => m[0]).filter((x) => PRAWDZIWE_MEDIA.test(x)).map((x) => `${path.basename(f)}: ${x.slice(0, 40)}`));
const slowaRadia = (/SLOWA_RADIA = \[([^\]]+)\]/.exec(czytaj("src/engine/generatorTransmisji/media.ts"))?.[1] ?? "").match(/"[^"]+"/g) ?? [];
for (const sl of slowaRadia) if (PRAWDZIWE_MEDIA.test(`Radio ${sl.slice(1, -1)}`)) zleMedia.push(`stacja radiowa: Radio ${sl.slice(1, -1)}`);
ok(!zleMedia.length, `pula mediów: tylko wymyślone redakcje i stacje (${PLIKI_MEDIOW.length} plików)${zleMedia.length ? ` — ${zleMedia.join(" | ")}` : ""}`);
const co = path.join(GRA, "docs/CO_NOWEGO_115.txt");
ok(fs.existsSync(co) && !/https?:|źródł|regulamin|uchwał|IFAB|art\./i.test(fs.readFileSync(co, "utf8")), "docs/CO_NOWEGO_115.txt — linie dla gracza bez źródeł");

console.log(`\n${bledy ? "BŁĘDY" : "OK"}: ${testy - bledy}/${testy}`);
process.exit(bledy ? 1 : 0);
