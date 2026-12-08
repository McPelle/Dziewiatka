// Tester generatorów: naszywki rozgrywek (src/engine/generatorNaszywek), reklamy na strojach (src/engine/generatorReklamStroju),
// branding lig (src/engine/generatorBrandinguLig).
//   npx tsx scripts/naszywki/tester.ts [ligi|puchary|kariera|tydzien|reklamy|smaczki|determinizm|wszystko] [--sciezek N] [--pelny]
// • ligi        — KAŻDA liga ze ścieżek gry: naszywka z emblematem (rozwiązywalnym w zasobach gry) lub udokumentowany brak
// • puchary     — STS PP (w tym od 1/4), PP ZPN, Superpuchar, LM/LE/LK każda faza, reprezentacja, sparing
// • kariera     — klasa B → … → Ekstraklasa → spadek: naszywka i sponsor tytularny zmieniają się z każdym sezonem + komunikat
// • tydzien     — wtorek el. LM → sobota Ekstraklasa → środa STS PP: inna naszywka i inne reklamy w każdym meczu
// • reklamy     — klub z 17 umowami na każdym szczeblu i w każdych rozgrywkach: liczba reklam ≤ regulamin, nadmiar na stadionie
// • smaczki     — mistrz Polski, jubileusz, 11 listopada, niepełnoletni (bez śliniaka Betclic), konflikty branżowe, prawo (alkohol)
// • determinizm — identyczny wynik dla kopii stanu
// • rekawy      — CAŁA gra: wszystkie kluby (każda liga, województwo, rezerwy), kluby europejskie, Polska U-15→A i kadry zagraniczne,
//                 wszystkie komplety (z pola i bramkarskie) × rozgrywki: duplikaty, opaska widoczna (≥3:1), napisy ≥ 14 px, nachodzenie
import { readFileSync } from "node:fs";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { naszywkaMeczu, rozgrywkiMeczu, ZRODLA, type NaszywkiMeczu } from "../../src/engine/generatorNaszywek";
import { reklamyStroju, zasadyReklam, NAZWA_MIEJSCA, mnoznikOferty, rozmiescUmowy } from "../../src/engine/generatorReklamStroju";
import { komunikatNaszywek, sponsorTytularnyLigi, opaski, zasadyNapisow, brakiOznaczen, edycjeMeczu, edycjaMeczu, katalogEdycji, opaskaKapitana, opaskaZalobna, nazwiskoNaKoszulce, numerNaSpodenkach, fairPlay } from "../../src/engine/generatorBrandinguLig";
import { kluczLogoLigi } from "../../src/ui/logoKlucz";
import { nazwaLigi } from "../../src/data/nazwyLigOficjalne";
import { Los } from "../../src/engine/generatorSwiata/los";
import type { SponsorTyp, StanGry } from "../../src/engine/types";

const argv = process.argv.slice(2);
const tryb = argv.find((a) => !a.startsWith("--")) ?? "wszystko";
const opt = (n: string, d: number) => { const i = argv.indexOf(`--${n}`); return i >= 0 ? Number(argv[i + 1]) : d; };
const PELNY = argv.includes("--pelny");
console.warn = () => {};
const linia = (t = "") => console.log(t);
let bledy = 0, testy = 0;
const ok = (w: boolean, t: string) => { testy++; if (!w) { bledy++; console.log(`  ✗ BŁĄD: ${t}`); } };

// emblematy lig z generatora (pliki .png — require nie działa w node: czytamy klucze i wzory jako tekst)
const GEN = readFileSync(new URL("../../src/ui/logaLigGen.ts", import.meta.url), "utf8");
const GEN_NAZWY = new Set([...GEN.matchAll(/^\s*"([^"]+)": \{ src:/gm)].map((m) => m[1]));
const GEN_WZORY = [...GEN.matchAll(/^\s*\[\/(.+)\/, \{ src:/gm)].map((m) => new RegExp(m[1]));
const emblematJest = (nazwa: string, poziom: number, zpn?: boolean) => (!zpn && (GEN_NAZWY.has(nazwa) || GEN_WZORY.some((w) => w.test(nazwa)))) || !!kluczLogoLigi(nazwa, zpn ? undefined : poziom);
const opisNaszywek = (nm: NaszywkiMeczu) => nm.naszywki.length ? nm.naszywki.map((n) => `${n.nazwa} [${n.miejsce}, ${n.pewnosc}${n.maxCm2 ? `, ≤${n.maxCm2} cm²` : ""}]`).join(" · ") : `— ${nm.brak}`;

function swiat(sc?: (typeof SCIEZKI)[number]): StanGry { const s = nowaGra("Tester", sc); rozpocznijKariere(s, s.ligi[0].kluby[0]); return s; }

// ——————————————————————————— ligi ———————————————————————————
function ligi() {
  linia("════════ LIGI: każda liga ma naszywkę (emblemat w zasobach) albo udokumentowany brak ════════");
  const ile = PELNY ? SCIEZKI.length : opt("sciezek", 24);
  const wyb = PELNY ? SCIEZKI : [SCIEZKI[SCIEZKI.length - 1], ...new Los("tester-naszywki").kilka(SCIEZKI.slice(0, -1), ile - 1)];
  const widz = new Map<string, string>(); let bezEmb = 0;
  for (const sc of wyb) {
    const s = nowaGra("Tester", sc);
    for (const l of s.ligi) {
      if (widz.has(l.nazwa)) continue;
      const klub = l.kluby[0]; if (!klub) continue;
      const nm = naszywkaMeczu(s, null, klub);
      const gl = nm.naszywki.find((n) => n.miejsce === "rekawPrawy");
      ok(!!gl || !!nm.brak, `${l.nazwa}: brak naszywki i brak opisu`);
      if (gl?.emblemat.typ === "liga" && !emblematJest(gl.emblemat.nazwaLigi, gl.emblemat.poziom)) bezEmb++; // UI: naszywka tekstowa (naszywkiObraz.skrotLigi)
      ok(l.poziom > 4 || (gl?.pewnosc === "V" || gl?.pewnosc === "V2"), `${l.nazwa}: liga centralna bez potwierdzonej naszywki`);
      const st = sponsorTytularnyLigi(l.nazwa);
      widz.set(l.nazwa, `${String(l.poziom).padStart(2)} | ${nazwaLigi(l.nazwa).padEnd(52)} | sponsor: ${(st.sponsor ?? "—").padEnd(12)} | ${opisNaszywek(nm)}`);
    }
  }
  const lista = [...widz.values()].sort();
  for (const t of lista.slice(0, PELNY ? 9999 : 60)) linia("  " + t);
  if (lista.length > 60 && !PELNY) linia(`  … (${lista.length - 60} kolejnych lig; --pelny = wszystkie)`);
  linia(`  lig: ${lista.length} ze ${wyb.length} ścieżek, bez emblematu w zasobach (naszywka tekstowa): ${bezEmb}`);
}

// ——————————————————————————— puchary ———————————————————————————
function puchary() {
  linia("\n════════ PUCHARY I MECZE MIĘDZYNARODOWE ════════");
  const s = swiat();
  const ekstra = s.ligi[0].kluby[0], nizsza = s.ligi[Math.min(6, s.ligi.length - 1)].kluby[0];
  const przypadki: [string, string, string][] = [
    ["STS PP — 1/16", ekstra, "STS Puchar Polski — 1/16 STS Pucharu Polski"],
    ["STS PP — ćwierćfinał", ekstra, "STS Puchar Polski — Ćwierćfinał STS Pucharu Polski"],
    ["PP ZPN (klasa niższa)", nizsza, "Puchar Polski (ZPN) — I runda"],
    ["Superpuchar Polski", ekstra, "Superpuchar Polski"],
    ["Superpuchar ZPN", nizsza, "Superpuchar Dolnego Śląska"],
    ["LM 2. runda el.", ekstra, "Liga Mistrzów — 2. runda eliminacji"],
    ["LM play-off", ekstra, "Liga Mistrzów — Runda play-off eliminacji"],
    ["LM faza ligowa", ekstra, "Liga Mistrzów — Faza ligowa"],
    ["LE 1/8", ekstra, "Liga Europy — 1/8 finału"],
    ["LK finał", ekstra, "Liga Konferencji — Finał"],
    ["Reprezentacja — Liga Narodów", ekstra, "Reprezentacja: Liga Narodów"],
    ["Reprezentacja — el. MŚ", ekstra, "Reprezentacja: eliminacje MŚ"],
    ["Sparing", nizsza, "Sparing — Orzeł"],
    ["Baraż o Ekstraklasę", s.ligi[1].kluby[0], "Baraż o Ekstraklasę — finał"],
  ];
  for (const [opis, klub, nazwa] of przypadki) {
    const nm = naszywkaMeczu(s, { puchar: { nazwa } }, klub); const rk = reklamyStroju(s, { puchar: { nazwa } }, klub);
    linia(`  ${opis.padEnd(30)} → ${nm.rozgrywki.rodzaj}/${nm.wersja}: ${opisNaszywek(nm)}`);
    linia(`  ${"".padEnd(30)}   reklamy: ${Object.keys(rk.naKoszulce).filter((m) => m !== "producent").map((m) => NAZWA_MIEJSCA[m as keyof typeof NAZWA_MIEJSCA]).join(", ") || "brak"}${rk.zasady.stadion.czysty ? ` · stadion: ${rk.zasady.stadion.czysty}` : ""}`);
    ok(nm.naszywki.length > 0 || !!nm.brak, `${opis}: brak naszywki bez opisu`);
  }
  // Regulaminy LM/LE/LK 2026/27 art. 43: LM — odznaka od play-offów (eliminacje bez odznak UEFA), LE/LK — od fazy ligowej
  const lmEl = naszywkaMeczu(s, "Liga Mistrzów — 2. runda eliminacji", ekstra);
  ok(lmEl.naszywki.length === 0 && !!lmEl.brak, "LM: eliminacje bez odznak UEFA (art. 43.01 — od play-offów)");
  const lm = naszywkaMeczu(s, { rodzaj: "uefa", uefa: "LM", fazaUefa: "playoff", nazwa: "Liga Mistrzów — play-off" }, ekstra);
  ok(lm.naszywki[0]?.emblemat.typ === "odznaka" && (lm.naszywki[0].emblemat as { wzor: string }).wzor === "lm", "LM: odznaka rozgrywek od play-offów");
  ok(lm.naszywki[0]?.maxCm2 === 50, "LM: odznaka ≤50 cm² (art. 37.01)");
  ok(lm.naszywki.some((n) => n.miejsce === "rekawPrawyPod" && n.emblemat.typ === "odznaka" && n.emblemat.wzor === "uefaFundacja"), "LM: kampania UEFA Foundation pod odznaką (art. 43.04)");
  const le = naszywkaMeczu(s, { rodzaj: "uefa", uefa: "LE", fazaUefa: "playoff", nazwa: "Liga Europy — play-off" }, ekstra);
  ok(le.naszywki.length === 0, "LE: play-off bez odznak UEFA (od fazy ligowej)");
  // STS Puchar Polski (PZPN 19.08.2025): logo rozgrywek na rękawku + logo STS na śliniaku
  const pp = naszywkaMeczu(s, "STS Puchar Polski — 1/8 STS Pucharu Polski", ekstra);
  ok(pp.naszywki.some((n) => n.miejsce === "rekawPrawy") && pp.naszywki.some((n) => n.miejsce === "sliniak" && n.emblemat.typ === "sponsor" && n.emblemat.nazwa === "STS"), "STS PP: logo na rękawie i STS na śliniaku");
  const uefaR = reklamyStroju(s, "Liga Mistrzów — Faza ligowa", ekstra);
  ok(Object.keys(uefaR.naKoszulce).filter((m) => m !== "producent").every((m) => m === "piers" || m === "rekaw"), "UEFA: tylko pierś i lewy rękaw");
  ok(!!uefaR.zasady.stadion.czysty, "UEFA faza ligowa: stadion czysty");
  ok(!reklamyStroju(s, "STS Puchar Polski — 1/8 STS Pucharu Polski", ekstra).naKoszulce.rekaw, "STS PP: brak klubowego sponsora rękawa (logo PP)");
  ok(reklamyStroju(s, "STS Puchar Polski — Ćwierćfinał STS Pucharu Polski", ekstra).ekspozycja.filter((e) => !e.naStroju).every((e) => e.miejsce === "program"), "STS PP od 1/4: klubowi sponsorzy stadionowi tylko w programie");
  ok(Object.keys(reklamyStroju(s, "Reprezentacja: Liga Narodów", ekstra).naKoszulce).filter((m) => m !== "producent").length === 0, "Reprezentacja: bez reklam");
}

// ——————————————————————————— kariera ———————————————————————————
function przenies(s: StanGry, klubId: string, poziom: number) {
  for (const l of s.ligi) l.kluby = l.kluby.filter((x) => x !== klubId);
  s.ligi[poziom - 1].kluby.push(klubId); s.kluby[klubId].poziom = poziom;
}
function kariera() {
  linia("\n════════ KARIERA: klasa B → Ekstraklasa → spadek (zmiana naszywki z każdym sezonem) ════════");
  for (const sc of [SCIEZKI[SCIEZKI.length - 1], ...new Los("kariera-naszywki").kilka(SCIEZKI.slice(0, -1), 3)]) {
    const s = nowaGra("Tester", sc);
    const najnizsza = s.ligi.findIndex((l) => /klasa B|B klasa|B Klasa/i.test(l.nazwa)) + 1 || s.ligi.length;
    const id = s.ligi[najnizsza - 1].kluby[0]; rozpocznijKariere(s, id);
    linia(`  ścieżka: ${sc.nazwa} — ${s.kluby[id].nazwa}`);
    komunikatNaszywek(s); // zapamiętanie startowego zestawu (bez komunikatu)
    const droga = [...Array.from({ length: najnizsza }, (_, i) => najnizsza - i), 2, 3, 2, 1];
    let poprz = ""; const kluczePoziomow = new Map<number, string>();
    for (const [i, p] of droga.entries()) {
      if (i > 0) { s.sezon++; przenies(s, id, p); }
      const kom = i > 0 ? komunikatNaszywek(s) : null;
      const nm = naszywkaMeczu(s, { poziom: p }, id);
      const gl = nm.naszywki.find((n) => n.miejsce === "rekawPrawy"); const sl = nm.naszywki.find((n) => n.miejsce === "sliniak");
      linia(`    ${s.sezon}/${String(s.sezon + 1).slice(2)} ${String(p).padStart(2)} ${nm.rozgrywki.nazwa.padEnd(46)} rękaw: ${(gl?.nazwa ?? "—").padEnd(52)} śliniak: ${sl ? sl.nazwa : "—"}${kom ? "  📨" : ""}`);
      // zestaw ligi bez naszywek okolicznościowych (jubileusz klubu przypada w jednym konkretnym sezonie)
      const kl = nm.klucz.split("|").filter((x) => !/^(jubileusz|11listopada)/.test(x)).join("|");
      if (kluczePoziomow.has(p)) ok(kluczePoziomow.get(p) === kl, `poziom ${p}: inny zestaw po powrocie`); else kluczePoziomow.set(p, kl);
      if (i > 0) ok((nm.klucz !== poprz) === !!kom, `sezon ${s.sezon}: komunikat ${kom ? "bez zmiany" : "brak mimo zmiany"} (${poprz} → ${nm.klucz})`);
      if (i > 0 && p <= 4) ok(nm.klucz !== poprz, `poziom ${p}: naszywka nie zmieniła się po awansie/spadku`);
      poprz = nm.klucz;
    }
    const w = s.wiadomosci.find((x) => /Nowe naszywki ligowe/.test(x.tekst)); ok(!!w, "komunikat „Nowe naszywki ligowe na koszulkach” w wiadomościach");
    if (w) linia(`    📨 ${w.tekst}`);
  }
}

// ——————————————————————————— tydzień ———————————————————————————
function tydzien() {
  linia("\n════════ JEDEN TYDZIEŃ: wtorek el. LM → sobota Ekstraklasa → środa STS PP ════════");
  const s = swiat(); const id = s.mojKlub;
  const mecze: [string, Parameters<typeof naszywkaMeczu>[1]][] = [
    ["wt 14.07 — Liga Mistrzów, 2. runda el.", { poziom: 1, puchar: { nazwa: "Liga Mistrzów — 2. runda eliminacji" } }],
    ["sb 18.07 — PKO BP Ekstraklasa", { poziom: 1 }],
    ["śr 22.07 — STS Puchar Polski 1/16", { poziom: 1, puchar: { nazwa: "STS Puchar Polski — 1/16 STS Pucharu Polski" } }],
  ];
  const klucze = new Set<string>(), rek = new Set<string>();
  for (const [opis, m] of mecze) {
    const nm = naszywkaMeczu(s, m, id), r = reklamyStroju(s, m, id);
    linia(`  ${opis.padEnd(42)} ${nm.wersja.padEnd(9)} ${opisNaszywek(nm)}`);
    linia(`  ${"".padEnd(42)} koszulka: ${Object.entries(r.naKoszulce).filter(([k]) => k !== "producent").map(([k, v]) => `${v} (${NAZWA_MIEJSCA[k as keyof typeof NAZWA_MIEJSCA]})`).join(", ")}${r.utraceni.length ? ` · bez koszulki: ${r.utraceni.map((e) => e.nazwa).join(", ")}` : ""}`);
    klucze.add(nm.klucz); rek.add(JSON.stringify(r.naKoszulce));
  }
  ok(klucze.size === 3, "trzy mecze tygodnia — trzy różne zestawy naszywek");
  ok(rek.size >= 2, "UEFA/liga/PP — różne reklamy na koszulce");
  // z rozgrywek MeczLive (pole poziom 1 + puchar) — także dla rywala z niższej ligi w PP
  const rywal = s.ligi[2].kluby[0];
  const nr = naszywkaMeczu(s, { poziom: 1, puchar: { nazwa: "STS Puchar Polski — 1/16 STS Pucharu Polski" } }, rywal);
  ok(nr.rozgrywki.rodzaj === "pucharPolski", "rywal z 2. Ligi w PP — też naszywka PP");
}

// ——————————————————————————— reklamy ———————————————————————————
const TYPY: SponsorTyp[] = ["glowny", "techniczny", "stadionowy", "producent", "rekaw", "plecy", "spodenki", "bandy", "telebim", "trybuna", "napoje", "medyczny", "motoryzacyjny", "finansowy", "bukmacher", "medialny", "akademia"];
function reklamy() {
  linia("\n════════ REKLAMY: 17 sponsorów klubu — koszulka wg regulaminu, reszta na stadionie ════════");
  const s = swiat(); const id = s.mojKlub; const k = s.kluby[id];
  s.sponsorzy = TYPY.map((t, i) => ({ nazwa: `Firma ${String.fromCharCode(65 + i)}${t === "napoje" ? " Browar" : ""}`, typ: t, wartosc: 1_000_000 - i * 40_000, sezonDo: s.sezon + 2 }));
  ok(s.sponsorzy.length === 17, "17 umów");
  k.obiekty = { ...k.obiekty, telebim: 2 }; k.pojemnosc = Math.max(k.pojemnosc, 5000);
  for (const p of [1, 2, 3, 4, 5, 7, 9].filter((x) => x <= s.ligi.length)) {
    przenies(s, id, p);
    for (const m of [null, "STS Puchar Polski — 1/8 STS Pucharu Polski", "Liga Mistrzów — Faza ligowa", "Liga Mistrzów — 2. runda eliminacji"] as const) {
      if (m?.startsWith("Liga") && p !== 1) continue;
      const r = reklamyStroju(s, m, id); const z = r.zasady;
      const na = r.ekspozycja.filter((e) => e.naStroju); const poza = r.ekspozycja.filter((e) => !e.naStroju);
      const przod = na.filter((e) => e.miejsce === "piers").length, tyl = na.filter((e) => ["plecyGora", "plecyDol", "kark"].includes(e.miejsce)).length;
      linia(`  poziom ${p} · ${(r.rozgrywki.nazwa).slice(0, 44).padEnd(44)} koszulka ${na.length} (${na.map((e) => e.miejsce).join(",")}) · stadion/program ${poza.length} · zablokowani ${r.zablokowani.length} · prod. ${r.naKoszulce.producent ? "tak" : "nie"}`);
      ok(na.length <= z.miejsca.length, `poziom ${p} ${m}: więcej reklam niż miejsc`);
      ok(na.every((e) => z.miejsca.includes(e.miejsce as never)), `poziom ${p} ${m}: reklama w niedozwolonym miejscu`);
      ok(przod <= z.maxPrzod && tyl <= z.maxTyl, `poziom ${p} ${m}: limit przód/tył`);
      ok(na.length + poza.length + r.zablokowani.length === 16, `poziom ${p} ${m}: każda umowa (poza producentem) ma miejsce ekspozycji`);
      ok(poza.length >= 16 - z.miejsca.length - r.zablokowani.length, `poziom ${p} ${m}: nadmiarowi sponsorzy na stadionie`);
      if (p === 2 && !m) ok(!r.naKoszulce.plecyGora, "1. Liga: pole nad nazwiskiem — sponsor rozgrywek (nie klubowy)");
      if (!m && p === 1) ok(r.naKoszulce.piers === "Firma A", "pierś = sponsor główny (najcenniejsza umowa)");
    }
  }
  const r1 = reklamyStroju(s, null, id);
  linia("  ekspozycja w lidze (poziom ostatni):"); for (const e of r1.ekspozycja) linia(`    ${e.napis.padEnd(20)} ${e.typ.padEnd(13)} → ${NAZWA_MIEJSCA[e.miejsce].padEnd(26)} ${e.dodatkowe.length ? "+ " + e.dodatkowe.map((m) => NAZWA_MIEJSCA[m]).join(", ") : ""}  (${e.powod})`);
  przenies(s, id, 2);
  linia("  wycena ofert (1. Liga): " + (["plecy", "rekaw", "bukmacher", "finansowy"] as SponsorTyp[]).map((t) => `${t} ×${mnoznikOferty(s, t).mnoznik}`).join(", "));
  ok(mnoznikOferty(s, "bukmacher").mnoznik < 1, "konflikt z Betclic → niższa wycena bukmachera");
  ok(mnoznikOferty(s, "medyczny").mnoznik === 1, "brak konfliktu → wycena bez zmian");
  ok(rozmiescUmowy([{ nazwa: "Gorzelnia Polna", typ: "glowny", wartosc: 9 }], zasadyReklam(rozgrywkiMeczu(s, null, id))).zablokowani.length === 1, "mocny alkohol — zablokowany");
}

// ——————————————————————————— smaczki ———————————————————————————
function smaczki() {
  linia("\n════════ SMACZKI: mistrz, jubileusz, 11 listopada, niepełnoletni, napisy, opaski ════════");
  const s = swiat(); const id = s.mojKlub; const k = s.kluby[id];
  (s.trofeaKlubow ??= {})[id] = [{ sezon: s.sezon - 1, kod: "ekstraklasa-1", nazwa: "Mistrz", rozgrywki: "PKO BP Ekstraklasa", klub: k.nazwa }];
  const nm = naszywkaMeczu(s, null, id);
  linia(`  mistrz Polski: ${opisNaszywek(nm)}`);
  ok(nm.naszywki.some((n) => n.id === "mistrz") && !nm.naszywki.some((n) => n.id === "ekstraklasa"), "mistrz: złota naszywka zamiast zwykłej");
  ok(!naszywkaMeczu(s, "Liga Mistrzów — Faza ligowa", id).naszywki.some((n) => n.id === "mistrz"), "mistrz: w LM tylko odznaki UEFA");
  k.zalozony = s.sezon - 100;
  const j = naszywkaMeczu(s, null, id); linia(`  jubileusz 100 lat: ${opisNaszywek(j)}`); ok(j.naszywki.some((n) => n.id.startsWith("jubileusz")), "jubileusz 100 lat");
  const so = edycjaMeczu(s, rozgrywkiMeczu(s, null, id), id); linia(`  strój okolicznościowy: ${so?.opis} — ${so?.zgoda.kto}`); ok(so?.rodzaj === "jubileusz", "strój jubileuszowy");
  const ju = edycjaMeczu(s, rozgrywkiMeczu(s, "Liga Mistrzów — Faza ligowa", id), id); ok(ju?.rodzaj === "jubileusz" && !ju.projekt.kolnierz && !!ju.projekt.herbJubileuszowy, "UEFA: tylko herb jubileuszowy (art. 14.04), bez koszulki okolicznościowej");
  const lis = naszywkaMeczu(s, null, id, { data: new Date(s.sezon, 10, 11) }); ok(lis.naszywki.some((n) => n.id === "11listopada"), "11 listopada");
  k.zalozony = s.sezon - 37;
  const der = edycjaMeczu(s, rozgrywkiMeczu(s, null, id), id, { derby: "Derby miasta" }); linia(`  derby: ${der?.opis} — ${der?.zgoda.kto}`); ok(der?.rodzaj === "derby", "strój derbowy");
  k.zalozony = s.sezon - 100;
  przenies(s, id, 2);
  const dor = naszywkaMeczu(s, null, id), mal = naszywkaMeczu(s, null, id, { niepelnoletni: true });
  linia(`  1. Liga (dorosły):       ${opisNaszywek(dor)}`); linia(`  1. Liga (niepełnoletni): ${opisNaszywek(mal)}`);
  ok(dor.naszywki.some((n) => n.miejsce === "sliniak") && !mal.naszywki.some((n) => n.miejsce === "sliniak"), "niepełnoletni: bez logotypu sponsora tytularnego (2025/26 art. 6 ust. 22)");
  s.sponsorzy = [{ nazwa: "GrandBet", typ: "bukmacher", wartosc: 50000, sezonDo: s.sezon + 1 }];
  const r = reklamyStroju(s, null, id); for (const kf of r.konflikty) linia(`  konflikt: ${kf.sponsor} vs ${kf.sponsorLigi} — ${kf.skutek}`);
  ok(r.konflikty.length === 1 && !r.konflikty[0].zakazNaStroju, "konflikt branżowy: bez zakazu na stroju (brak zapisu w Podręczniku)");
  for (const p of [1, 2, 6]) { const rz = rozgrywkiMeczu(s, null, s.ligi[p - 1].kluby[0]); const n = zasadyNapisow(rz), o = opaski(rz); linia(`  napisy p.${p}: ${n.numery}; ${n.nazwisko}; ${n.czcionka} | opaska: ${o.kapitan.opis}`); }
  for (const b of brakiOznaczen({ ...s, trofeaKlubow: { [id]: [1, 2, 3].map((x) => ({ sezon: s.sezon - x, kod: "ekstraklasa-1", nazwa: "", rozgrywki: "", klub: "" })) } }, id)) linia(`  brak: ${b}`);
}

// ——————————————————————————— edycje specjalne, opaski, napisy ———————————————————————————
function edycje() {
  linia("\n════════ EDYCJE SPECJALNE · OPASKI · NAPISY ════════");
  const s = swiat(); const id = s.mojKlub; const k = s.kluby[id];
  k.zalozony = s.sezon - 100; (s.trofeaKlubow ??= {})[id] = [{ sezon: s.sezon - 25, kod: "ekstraklasa-1", nazwa: "", rozgrywki: "", klub: k.nazwa }];
  const barwyT: [string, string] = ["#1d4fa0", "#ffffff"];
  for (const p of [1, 2, 4, 6]) {
    przenies(s, id, p); const r = rozgrywkiMeczu(s, null, id);
    const kat = katalogEdycji(s, r, id, { barwy: barwyT, wzor: "pasy", derby: "Derby miasta" });
    linia(`  poziom ${p} · ${r.nazwa}`);
    for (const { edycja: e, kiedy } of kat) {
      linia(`    ${e.nazwa.padEnd(36)} ${kiedy.padEnd(42)} kolorów ${e.kolorow} · zgoda: ${e.zgoda.wymagana ? e.zgoda.kto : "—"} (${e.zgoda.pewnosc})`);
      ok(!!e.zgoda.zrodlo, `${e.rodzaj}: zgoda bez źródła`);
      if (p <= 4 && e.rodzaj !== "jubileusz") ok(e.kolorow <= 3, `poziom ${p} ${e.rodzaj}: więcej niż 3 kolory (art. 6 ust. 5)`);
      ok(p >= 5 ? !e.zgoda.wymagana : e.zgoda.wymagana, `poziom ${p} ${e.rodzaj}: warunek zgody`);
      if (e.projekt.napisKark) ok(!/tęcz|rainbow|lgbt|polit|relig/i.test(e.projekt.napisKark), `${e.rodzaj}: hasło niedozwolone (IFAB 4)`);
    }
    ok(["jubileusz", "derby", "niepodlegla", "retro", "charytatywna"].every((x) => kat.some((y) => y.edycja.rodzaj === x)), `poziom ${p}: katalog niepełny (${kat.map((x) => x.edycja.rodzaj)})`);
  }
  przenies(s, id, 1);
  const roz = s.ligi.slice(0, 3).flatMap((l) => l.kluby).filter((kid) => katalogEdycji(s, rozgrywkiMeczu(s, null, kid), kid, { barwy: ["#1d4fa0", "#ffffff"] }).some((x) => x.edycja.rodzaj === "rozowa")).length;
  linia(`  edycja „różowa” (październik): ${roz} klubów z 3 najwyższych lig`); ok(roz > 0, "edycja profilaktyczna u części klubów");
  // 11.11 przy barwach bez bieli i czerwieni — w lidze PZPN/Ekstraklasie tylko flaga (limit 3 kolorów)
  const n4 = edycjeMeczu(s, rozgrywkiMeczu(s, null, id), id, { data: new Date(s.sezon, 10, 11), barwy: ["#1f7a43", "#f1c40f"] }).find((e) => e.rodzaj === "niepodlegla");
  ok(!!n4 && !n4.projekt.mankiety && !!n4.projekt.flagaKark, "11.11 przy zielono-żółtych barwach: tylko flaga (bez biało-czerwonych mankietów)");
  const n5 = edycjeMeczu(s, rozgrywkiMeczu(s, null, id), id, { data: new Date(s.sezon, 10, 11), barwy: ["#ffffff", "#d4213d"] }).find((e) => e.rodzaj === "niepodlegla");
  ok(!!n5?.projekt.mankiety, "11.11 przy biało-czerwonych barwach: pełne mankiety");
  ok(!edycjeMeczu(s, rozgrywkiMeczu(s, null, id), id, { derby: "Derby", u_siebie: false }).some((e) => e.rodzaj === "derby" || e.rodzaj === "jubileusz"), "wyjazd: bez edycji derbowej i jubileuszowej");
  ok(edycjeMeczu(s, rozgrywkiMeczu(s, "Sparing — X", id), id).length === 0, "sparing: bez edycji");
  ok(!edycjeMeczu(s, rozgrywkiMeczu(s, "Liga Mistrzów — Faza ligowa", id), id, { derby: "Derby" }).some((e) => e.rodzaj === "derby"), "UEFA: bez koszulki derbowej (tylko zgłoszone stroje)");
  // opaski
  const ok1 = opaskaKapitana(rozgrywkiMeczu(s, "Liga Mistrzów — Faza ligowa", id)), ok2 = opaskaKapitana(rozgrywkiMeczu(s, "Liga Mistrzów — 2. runda eliminacji", id));
  const ok3 = opaskaKapitana(rozgrywkiMeczu(s, null, id), { data: new Date(s.sezon, 10, 10) }), ok4 = opaskaKapitana(rozgrywkiMeczu(s, null, id));
  for (const [n, o] of [["UEFA faza ligowa", ok1], ["UEFA eliminacje", ok2], ["11.11", ok3], ["Ekstraklasa", ok4]] as const) linia(`  opaska kapitana — ${n.padEnd(17)} ${o.kolor} ${o.opis} (${o.pewnosc})`);
  ok(/kampanii UEFA/.test(ok1.opis) && !/kampanii/.test(ok2.opis), "opaska UEFA: kampania od fazy ligowej, w eliminacjach klubowa");
  ok(ok3.obwodka === "#d4213d", "opaska 11.11 biało-czerwona");
  ok([ok1, ok2, ok3, ok4].every((o) => !/tęcz|rainbow/i.test(o.opis)), "opaski bez symboli politycznych/światopoglądowych");
  const zal = opaskaZalobna("pamięć zmarłego kibica"); linia(`  żałoba: ${zal?.opis}`); ok(zal?.kolor === "#111111" && opaskaZalobna(null) === null, "czarna opaska żałobna");
  // napisy i numery
  for (const [we, wy] of [["Żółkiewski", "ŻÓŁKIEWSKI"], ["Łęczna-Ćwik", "ŁĘCZNA-ĆWIK"], ["Kowalski", "KOWALSKI"]]) ok(nazwiskoNaKoszulce(we) === wy, `nazwisko ${we} → ${nazwiskoNaKoszulce(we)}`);
  ok(nazwiskoNaKoszulce("Nowak", { pseudonim: "Kuba" }) === "KUBA", "pseudonim zamiast nazwiska (art. 6 ust. 13, UEFA 11.01)");
  linia(`  nazwiska: ${["Żółkiewski", "Łęczna-Ćwik", "Ślązak", "Źrebiec"].map((x) => nazwiskoNaKoszulce(x)).join(", ")}`);
  const nu = numerNaSpodenkach(rozgrywkiMeczu(s, "Liga Mistrzów — Faza ligowa", id)), nl = numerNaSpodenkach(rozgrywkiMeczu(s, null, id)), nz = numerNaSpodenkach(rozgrywkiMeczu(s, null, s.ligi[6].kluby[0]));
  linia(`  numer na spodenkach: UEFA ${nu.nogawka} ${nu.wysCm.join("–")} cm · liga ${nl.nogawka} ${nl.wysCm.join("–")} cm · ZPN obowiązkowy: ${nz.obowiazkowy}`);
  ok(nu.nogawka === "dowolna" && nu.wysCm[1] === 15 && nl.nogawka === "prawa" && nl.wysCm[1] === 12 && !nz.obowiazkowy, "numery na spodenkach wg UEFA 10.05 / Podręcznika art. 6 ust. 11");
  const fl = fairPlay(rozgrywkiMeczu(s, null, id)), fu = fairPlay(rozgrywkiMeczu(s, "Liga Mistrzów — Faza ligowa", id));
  linia(`  Fair Play — liga: ${fl.opis} · UEFA: ${fu.opis}`); ok(!fl.naszywka && fu.naszywka, "Fair Play: w lidze brak naszywki, w UEFA RESPECT");
}

// ——————————————————————————— determinizm ———————————————————————————
function determinizm() {
  linia("\n════════ DETERMINIZM ════════");
  const s = swiat(); const kopia = JSON.parse(JSON.stringify(s)) as StanGry;
  for (const m of [null, "Liga Mistrzów — Faza ligowa", "STS Puchar Polski — Finał STS Pucharu Polski"]) for (const id of s.ligi.slice(0, 5).map((l) => l.kluby[1])) {
    ok(JSON.stringify(naszywkaMeczu(s, m, id)) === JSON.stringify(naszywkaMeczu(kopia, m, id)), `naszywki ${m} ${id}`);
    ok(JSON.stringify(reklamyStroju(s, m, id)) === JSON.stringify(reklamyStroju(kopia, m, id)), `reklamy ${m} ${id}`);
  }
  linia(`  źródeł w tabeli: ${Object.keys(ZRODLA).length}`);
}


// ——————————————————————————— rękawy: CAŁA gra ———————————————————————————
async function rekawy() {
  linia("\n════════ RĘKAWY, NASZYWKI, OPASKI — cała gra ════════");
  const { planRekawow, sprawdzPlan, wejscieZNaszywek, kluczObrazuNaszywki, POJEMNOSC_MIEJSC, naszywkiDlaRozgrywek } = await import("../../src/engine/generatorNaszywek/index");
  const { naszywkiDlaRozgrywek: nDR } = await import("../../src/engine/generatorNaszywek/naszywki");
  const { kity } = await import("../../src/ui/strojeDane");
  const { reklamyDlaRozgrywek } = await import("../../src/engine/generatorReklamStroju/rozmieszczenie") as any;
  const { KOMPLETY_2026 } = await import("../../src/engine/generatorReprezentacji/stroje");
  const { KATEGORIE } = await import("../../src/engine/generatorReprezentacji/typy");
  const { STROJE_RYWALI } = await import("../../src/data/reprezentacje-zagraniczne/stroje");
  const { klubyEuropejskie } = await import("../../src/data/kluby-europejskie");
  void naszywkiDlaRozgrywek;
  const s = swiat(); const sezon = s.sezon;
  const R = 1024, MIN_PX = 14; // rozdzielczość tekstury rękawów w podglądzie strojów; najmniejsza czytelna wysokość napisu
  let komb = 0, bl = 0; const przyklady: string[] = []; const typyBl = new Map<string, number>();
  const DLUGI_SPONSOR = "Przedsiębiorstwo Usług Komunalnych Wąchock";
  const sprawdz = (opis: string, nm: any, kit: { baza: string; dodatek: string; wzor?: string }, br: boolean, kap: { kolor: string; napis: string; obwodka?: string } | undefined, sponsor: string | undefined, zaloba: boolean) => {
    komb++;
    // duplikaty i pojemność miejsc w samym generatorze
    const ids = nm.naszywki.map((n: any) => n.id); if (new Set(ids).size !== ids.length) { bl++; typyBl.set("duplikat id", (typyBl.get("duplikat id") ?? 0) + 1); if (przyklady.length < 12) przyklady.push(`${opis}: duplikat id`); }
    const ile = new Map<string, number>(); for (const n of nm.naszywki) ile.set(n.miejsce, (ile.get(n.miejsce) ?? 0) + 1);
    for (const [m, k] of ile) if (k > (POJEMNOSC_MIEJSC as any)[m]) { bl++; typyBl.set("pojemność miejsca", (typyBl.get("pojemność miejsca") ?? 0) + 1); if (przyklady.length < 12) przyklady.push(`${opis}: ${m} ×${k}`); }
    const kolorRekawa = kit.wzor === "rekaw" || kit.wzor === "rekawy" || kit.wzor === "polowki" ? kit.dodatek : kit.baza;
    const w = wejscieZNaszywek(nm, { bramkarz: br, kolorRekawa, sponsorRekawa: sponsor, kapitan: kap, zaloba }, kluczObrazuNaszywki as never);
    const e = sprawdzPlan(planRekawow(w), w, { R, minPx: MIN_PX });
    for (const x of e) { bl++; const t = x.opis.replace(/[0-9.,:#a-f]+/g, "").trim(); typyBl.set(t, (typyBl.get(t) ?? 0) + 1); if (przyklady.length < 12) przyklady.push(`${opis}: ${x.strona} — ${x.opis}`); }
  };
  const rozgrywkiKlubu = (poziom: number, nazwaLigi: string) => [
    { rodzaj: "liga", nazwa: nazwaLigi, poziom, nazwaLigi, organizator: poziom === 1 ? "Ekstraklasa S.A." : poziom <= 4 ? "PZPN" : "ZPN", sezon },
    { rodzaj: "pucharPolski", nazwa: "STS Puchar Polski", poziom, nazwaLigi, cwiercfinalPlus: false, organizator: "PZPN", sezon },
    { rodzaj: "pucharZPN", nazwa: "Puchar Polski ZPN", poziom, nazwaLigi, organizator: "ZPN", sezon },
    ...(poziom <= 2 ? (["LM", "LE", "LK"] as const).flatMap((u) => (["eliminacje", "ligowa"] as const).map((f) => ({ rodzaj: "uefa", uefa: u, fazaUefa: f, nazwa: u, poziom, nazwaLigi, organizator: "UEFA", sezon }))) : []),
  ];
  // 1) wszystkie kluby polskie: każdy komplet × rozgrywki × (kapitan / żałoba)
  // świat każdej ścieżki (wszystkie województwa i regiony, także generowane) — klub×liga sprawdzany raz
  let kluby = 0, rezerwy = 0; const widziane = new Set<string>(), wojew = new Set<string>();
  const sciezki = opt("sciezek", SCIEZKI.length);
  const swiaty = function* () { yield s; for (const sc of SCIEZKI.slice(0, sciezki)) { wojew.add(sc.nazwa.split(/\s+[—–-]\s+/)[0]); try { yield nowaGra("Tester", sc); } catch { /* ścieżka bez świata */ } } };
  for (const sw of swiaty()) for (const l of sw.ligi) for (const id of l.kluby) {
    const k = sw.kluby[id]; if (!k) continue;
    const klucz = `${k.nazwa}|${l.nazwa}`; if (widziane.has(klucz)) continue; widziane.add(klucz); kluby++;
    if (/\bII\b|rezerw/i.test(k.nazwa)) rezerwy++;
    const kk = kity(k);
    for (const r of rozgrywkiKlubu(l.poziom, l.nazwa)) {
      const nm = nDR(sw, r as any, id);
      let sp: string | undefined; try { sp = reklamyDlaRozgrywek(sw, r, id)?.naKoszulce?.rekaw; } catch { sp = undefined; }
      const op = opaskaKapitana(r as any, { barwy: [kk.pole[0].baza, kk.pole[0].dodatek] });
      for (const [i, kit] of [...kk.pole.map((x) => [0, x] as const), ...kk.bramkarz.map((x) => [1, x] as const)]) {
        const br = i === 1, w = (kit as any).wzorSvg ?? kit.wzor;
        sprawdz(`${k.nazwa} ${r.nazwa} ${kit.nazwa}`, nm, { baza: kit.baza, dodatek: kit.dodatek, wzor: w }, br, op, sp ?? (komb % 7 === 0 ? DLUGI_SPONSOR : undefined), komb % 5 === 0);
      }
    }
  }
  // 2) kluby europejskie (każdy komplet) w LM/LE/LK
  let euro = 0;
  for (const ke of klubyEuropejskie()) {
    const st = (ke as any).stroje; if (!st) continue; euro++;
    const komplety = [st.domowy, st.wyjazdowy, st.trzeci, ...(st.bramkarz ?? [])].filter(Boolean);
    for (const u of ["LM", "LE", "LK"] as const) {
      const r = { rodzaj: "uefa", uefa: u, fazaUefa: "ligowa", nazwa: u, poziom: 1, organizator: "UEFA", sezon };
      const nm = nDR(s, r as any, `euro:${ke.id}`);
      komplety.forEach((kp: any, i: number) => sprawdz(`${ke.nazwa} ${u}`, nm, { baza: kp.koszulka, dodatek: kp.kolor2 ?? kp.spodenki, wzor: kp.wzor }, i >= 3, opaskaKapitana(r as any, { barwy: [kp.koszulka, kp.kolor2 ?? kp.spodenki] }), "Fikcyjna Marka", false));
    }
  }
  // 3) reprezentacje: Polska U-15→A i kadry zagraniczne × rodzaje meczów
  const reprR = (["eliminacjeME", "eliminacjeMS", "ligaNarodow", "turniej", "towarzyski"] as const).map((x) => ({ rodzaj: "reprezentacja", repr: x, nazwa: x, poziom: 1, organizator: "UEFA", sezon }));
  let kadry = 0;
  for (const kat of KATEGORIE) { kadry++; for (const r of reprR) { const nm = nDR(s, r as any, "repr:POL"); for (const kp of KOMPLETY_2026) sprawdz(`Polska ${kat} ${r.repr} ${kp.nazwa}`, nm, { baza: kp.baza, dodatek: kp.dodatek, wzor: kp.wzor }, kp.bramkarz, opaskaKapitana(r as any, {}), undefined, false); } }
  for (const [kraj, kat] of Object.entries(STROJE_RYWALI)) for (const [kt, lista] of Object.entries(kat as any)) { kadry++; for (const r of reprR) { const nm = nDR(s, r as any, `repr:${kraj}`); (lista as any[]).forEach((kp, i) => sprawdz(`${kraj} ${kt} ${r.repr}`, nm, { baza: kp.koszulka, dodatek: kp.kolor2 ?? kp.spodenki, wzor: kp.wzor }, i >= 3, { kolor: kp.kolor2 ?? "#ffffff", napis: "C" }, undefined, false)); } }
  linia(`  sprawdzone: ${kluby} par klub×liga (${sciezki} ścieżek, ${wojew.size} województw/regionów, ${rezerwy} rezerw),  ${euro} europejskich, ${kadry} kadr (Polska ${KATEGORIE.length} kategorii + zagraniczne) — kombinacji strój × rozgrywki: ${komb}`);
  for (const [t, n] of typyBl) linia(`  ✗ ${t}: ${n}`);
  for (const p of przyklady) linia(`    np. ${p}`);
  testy += komb; bledy += bl;
  linia(`  ${bl ? "✗" : "✓"} błędów: ${bl}`);
}

const T: Record<string, () => void | Promise<void>> = { ligi, puchary, kariera, tydzien, reklamy, smaczki, edycje, determinizm, rekawy };
(async () => {
  for (const [n, f] of Object.entries(T)) if (tryb === "wszystko" || tryb === n) await f();
  linia(`\n${bledy ? "✗" : "✓"} testów: ${testy}, błędów: ${bledy}`);
  process.exit(bledy ? 1 : 0);
})();
