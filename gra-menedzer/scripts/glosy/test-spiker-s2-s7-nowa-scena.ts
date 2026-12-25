// Plan spikerów stadionowych S2–S7 (blok S1–S8, 21.12) — czy NOWA scena (MeczGrany3D → MostOprawy3D → ui/spiker/spikerZawodow)
// mówi to samo co stara Mecz3D. Zdarzenia wstrzykiwane w stan meczu (m), bo hak czyta wyłącznie m; kwestie z engine/spiker.
//   npx tsx scripts/glosy/test-spiker-s2-s7-nowa-scena.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { startKariery } from "../testy-gry/kariera";
import { rozpocznijMeczNaZywo, krokMinuty, type MeczLive } from "../../src/engine/meczNaZywo";
import { krokSpikeraZawodow, stanSpikeraZawodow } from "../../src/ui/spiker/spikerZawodow";
import { kwestieZyciaKlubu, kwestieDerby, kwestiePrzerwy, spikerMeczu, JEZYK_KRAJU, JEZYKI } from "../../src/engine/spiker";
import type { StanGry } from "../../src/engine/types";

ustawZiarno(2125);
const log = console.log; console.log = () => {}; console.warn = () => {};
let bledy = 0; const ok = (w: boolean, t: string) => { log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; };
const s: StanGry = startKariery({ nr: 0, ziarno: 2125, woj: "", sciezkaId: "krakow-i", poziom: 1, typ: "istniejacy", tryb: "kariera", klubIdx: 7 });
const liga = s.ligi[(s.kluby[s.mojKlub]?.poziom ?? 1) - 1]; const gosc = (liga?.kluby ?? []).find((id: string) => id !== s.mojKlub)!;
type K = { tekst: string; kto: string; jezyk?: string; pl?: string };
const zbierz = (m: MeczLive, spk: ReturnType<typeof stanSpikeraZawodow>, o: Parameters<typeof krokSpikeraZawodow>[3] = { widzowie: 8000, duzySektorGosci: true }): K[] =>
  krokSpikeraZawodow(s, m, spk, o).flatMap((p) => p.kw as K[]);
const teksty = (k: K[]) => k.filter((x) => x.kto === "spiker").map((x) => x.tekst).join(" | ");

// S2 — frekwencja, pożegnanie (cały mecz z silnika)
{ const m = rozpocznijMeczNaZywo(s, s.mojKlub, gosc), spk = stanSpikeraZawodow(s, m); const all: K[] = [...zbierz(m, spk)];
  let g = 0; while (!m.koniec && g++ < 400) { krokMinuty(s, m); all.push(...zbierz(m, spk)); }
  const t = teksty(all);
  ok(/widz|frekwencj/i.test(t), "S2 frekwencja w 2. połowie");
  ok(/dziękuj|do zobaczenia|bezpieczn/i.test(t), "S2 pożegnanie po meczu");
  // S5 — przerwa: partnerzy / konkurs / sklep (te same kwestie co Mecz3D, gdy klub je ma)
  const prz = kwestiePrzerwy(s, m).map((k) => k.tekst);
  ok(prz.every((x) => t.includes(x)), `S5 przerwa: kwestie partnerów/konkursu z engine (${prz.length}) powiedziane w nowej scenie`); }

// S3 / S4 — komunikaty bezpieczeństwa (race, przedmioty, wtargnięcie, zadyma, rasizm) z przepisów
{ const m = rozpocznijMeczNaZywo(s, s.mojKlub, gosc); for (let i = 0; i < 20; i++) krokMinuty(s, m);
  const spk = stanSpikeraZawodow(s, m); zbierz(m, spk);
  const typy = [["race", /pirotechn/i], ["przedmioty", /przedmiot/i], ["wtargniecie", /płyt|boisk/i], ["bojka", /spok/i]] as const;
  for (const [typ, re] of typy) { (m.incydenty ??= []).push({ typ: typ as never, min: m.min, sektor: "gospodarzy", opis: "test", opanowany: false });
    const spk2 = { ...spk, piro: 0 }; spk2.inc = m.incydenty.length - 1; ok(re.test(teksty(zbierz(m, spk2))), `S3 ${typ}: komunikat spikera`); }
  (m.incydenty ??= []).push({ typ: "transparent" as never, min: m.min, sektor: "gosci", opis: "test", opanowany: true, dyskryminacja: true } as never);
  const spk3 = { ...spk, piro: 0, inc: m.incydenty.length - 1 }; const t = teksty(zbierz(m, spk3));
  ok(/rasistowsk/i.test(t), "S4 rasizm: krok 1 procedury — komunikat spikera");
  log("ℹ S3 ewakuacja: luka — silnik nie ma zdarzenia ewakuacji, a engine/spiker nie ma komunikatu (ani w Mecz3D)"); }

// S5 / S6 — okazje klubu (minuta ciszy, aplauz, jubileusz), derby i doping w powitaniu i 2. połowie
{ const m = rozpocznijMeczNaZywo(s, s.mojKlub, gosc); m.derby = true; const spk = stanSpikeraZawodow(s, m), t = teksty(zbierz(m, spk));
  const zyc = kwestieZyciaKlubu(s, m).map((k) => k.tekst), der = kwestieDerby(s, m).map((k) => k.tekst);
  ok(zyc.every((x) => t.includes(x)), `S5 okazje klubu w powitaniu (${zyc.length} kwestii)`);
  ok(der.length > 0 && der.every((x) => t.includes(x)), `S6 ton derbów przed meczem (${der.length})`);
  let g = 0, dop = ""; while (!m.koniec && g++ < 400) { krokMinuty(s, m); dop += teksty(zbierz(m, spk)); }
  ok(/sportow|szanujemy/i.test(dop), "S6 derby: doping bez obrażania rywala w 2. połowie"); }
{ const m = rozpocznijMeczNaZywo(s, s.mojKlub, gosc); for (let i = 0; i < 10; i++) krokMinuty(s, m);
  const spk = stanSpikeraZawodow(s, m); zbierz(m, spk);
  m.oprawyPlan = [{ min: m.min, sektor: "gospodarzy", o: { id: "test", rodzaj: "sektorowka", haslo: "" } } as never];
  ok(/sektorówk/i.test(teksty(zbierz(m, spk))), "S6 zapowiedź sektorówki"); }

// Seria rzutów karnych — zapowiedź wykonawcy (jak Mecz3D, przed strzałem)
{ const m = rozpocznijMeczNaZywo(s, s.mojKlub, gosc), spk = stanSpikeraZawodow(s, m); zbierz(m, spk);
  m.karne = { d: [], g: [], wykD: m.dom.naBoisku.slice(0, 5), wykG: m.gosc.naBoisku.slice(0, 5), pierwszy: "dom" };
  const a = teksty(zbierz(m, spk)); m.karne.d.push(true); const b = teksty(zbierz(m, spk)), c = teksty(zbierz(m, spk));
  ok(/^Rzuty karne/.test(a) && b.length > 0 && c === "", "seria karnych: zapowiedź każdego wykonawcy raz, przed strzałem"); }

// S7 — za granicą: spiker gospodarza w języku kraju, polskie napisy (pl) przy każdej kwestii
{ const kd = s.kluby[s.mojKlub] as { krajUefa?: string }, dawny = kd.krajUefa; kd.krajUefa = "Niemcy";
  try { const m = rozpocznijMeczNaZywo(s, s.mojKlub, gosc), sp = spikerMeczu(s, m), spk = stanSpikeraZawodow(s, m);
    const kw = zbierz(m, spk, { widzowie: 8000, jezyk: sp.jezyk }).filter((k) => k.kto === "spiker");
    ok(sp.jezyk === "de" && kw.length > 0 && kw.every((k) => k.jezyk && k.pl), `S7 Niemcy: ${kw.length} kwestii po niemiecku, każda z polskim napisem`);
    (m.incydenty ??= []).push({ typ: "race" as never, min: 0, sektor: "gosci", opis: "test", opanowany: true });
    const kb = zbierz(m, spk, { widzowie: 8000, jezyk: sp.jezyk });
    ok(kb.length > 0 && kb.every((k) => k.jezyk && k.pl), "S7 komunikat porządkowy za granicą: język gospodarza + napis PL"); }
  finally { kd.krajUefa = dawny; } }
// 2.1.26: każdy zestaw języka (także dodany później) ma komplet pól wzorca polskiego (napisy PL biorą to samo pole z „pl”),
// funkcje zwracają niepusty tekst, a każdy kraj z JEZYK_KRAJU wskazuje istniejący zestaw
{ const wz = JEZYKI.pl as unknown as Record<string, unknown>, klucze = Object.keys(wz); const zle: string[] = [];
  for (const [kod, z] of Object.entries(JEZYKI) as [string, Record<string, unknown>][]) for (const k of klucze) {
    const v = z[k], w = wz[k]; if (typeof v !== typeof w) { zle.push(`${kod}.${k}`); continue; }
    const t = typeof v === "function" ? String((v as (...a: unknown[]) => unknown)(...(k === "doliczony" || k === "frekwencja" ? [3] : ["Ab", "Cd", "Ef"]))) : String(v);
    if (!t.trim()) zle.push(`${kod}.${k} (pusty)`); }
  const bezZestawu = Object.entries(JEZYK_KRAJU).filter(([, j]) => !JEZYKI[j]).map(([k]) => k);
  ok(!zle.length && !bezZestawu.length, `S7 zestawy języków: ${Object.keys(JEZYKI).length} × ${klucze.length} pól — komplet${zle.length ? `; braki: ${zle.slice(0, 6).join(", ")}` : ""}${bezZestawu.length ? `; kraje bez zestawu: ${bezZestawu.join(", ")}` : ""}`); }
const bez = ["Litwa", "Łotwa", "Estonia", "Gruzja", "Armenia", "Azerbejdżan", "Islandia", "Wyspy Owcze", "Albania", "Macedonia Północna", "Kosowo", "Czarnogóra", "Bośnia i Hercegowina", "Izrael", "Andora"].filter((k) => !JEZYK_KRAJU[k]);
log(`ℹ S7 luka: ${bez.length} krajów UEFA bez zestawu języka (spiker mówi po angielsku; powody — engine/spiker/README.md, S7): ${bez.join(", ")}`);
log(bledy ? `BŁĘDY: ${bledy}` : "OK — S2–S7 w nowej scenie");
process.exit(bledy ? 1 : 0);
