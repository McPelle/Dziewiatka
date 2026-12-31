// Tester generatorów: naszywki rozgrywek (src/engine/generatorNaszywek), reklamy na strojach (src/engine/generatorReklamStroju),
// branding lig (src/engine/generatorBrandinguLig).
//   npx tsx scripts/naszywki/tester.ts [ligi|puchary|kariera|tydzien|reklamy|smaczki|determinizm|wszystko] [--sciezek N] [--pelny]
// • ligi        — KAŻDA liga ze ścieżek gry: naszywka z emblematem (rozwiązywalnym w zasobach gry) lub udokumentowany brak
// • puchary     — STS PP (w tym od 1/4), PP ZPN, Superpuchar, LM/LE/LK każda faza, reprezentacja, sparing
// • fazy        — LM/LE/LK: eliminacje → play-off → faza ligowa → pucharowa → finał (art. 43, Eq. 34), obrońcy trofeum, kampania
// • kariera     — klasa B → … → Ekstraklasa → spadek: naszywka i sponsor tytularny zmieniają się z każdym sezonem + komunikat
// • tydzien     — wtorek el. LM → sobota Ekstraklasa → środa STS PP: inna naszywka i inne reklamy w każdym meczu
// • reklamy     — klub z 17 umowami na każdym szczeblu i w każdych rozgrywkach: liczba reklam ≤ regulamin, nadmiar na stadionie
// • smaczki     — mistrz Polski, jubileusz, 11 listopada, niepełnoletni (bez śliniaka Betclic), konflikty branżowe, prawo (alkohol)
// • determinizm — identyczny wynik dla kopii stanu
// • rekawy      — CAŁA gra: wszystkie kluby (każda liga, województwo, rezerwy), kluby europejskie, Polska U-15→A i kadry zagraniczne,
//                 wszystkie komplety (z pola i bramkarskie) × rozgrywki: duplikaty, opaska widoczna (≥3:1), napisy ≥ 14 px, nachodzenie,
//                 znak/napis szerszy niż 8 cm (zawija się za rękaw — ucięty)
// • uklad       — przód koszulki (ui/three/ukladPiersi): herb, producent, sponsor, śliniak Betclic/STS, znaki nad herbem, kołnierz
//                 (5 krojów) × każdy klub, komplet i rozgrywki (liga, baraż, STS PP, Superpuchar, PP ZPN, LM/LE/LK), herb jubileuszowy: 0 kolizji
import { readFileSync } from "node:fs";
import { nowaGra } from "../../src/engine/swiat";
import { SCIEZKI } from "../../src/data/sciezki";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { naszywkaMeczu, rozgrywkiMeczu, ZRODLA, type NaszywkiMeczu } from "../../src/engine/generatorNaszywek";
import { reklamyStroju, zasadyReklam, NAZWA_MIEJSCA, mnoznikOferty, rozmiescUmowy } from "../../src/engine/generatorReklamStroju";
import { komunikatNaszywek, sponsorTytularnyLigi, opaski, zasadyNapisow, brakiOznaczen, edycjeMeczu, edycjaMeczu, katalogEdycji, opaskaKapitana, opaskaZalobna, nazwiskoNaKoszulce, numerNaSpodenkach, fairPlay } from "../../src/engine/generatorBrandinguLig";
import { kluczLogoLigi } from "../../src/ui/logoKlucz";
import { NASZYWKA_MISTRZA_NA_REKAWIE } from "../../src/engine/generatorBrandinguLig/smaczki";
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
  // STS Puchar Polski (PZPN 19.08.2025: „updated logos … on the sleeve and front of the shirt”): logo rozgrywek na rękawku
  // i to samo logo rozgrywek na przodzie (śliniak) — nie sam znak bukmachera (zgłoszenie gracza 1.6)
  const pp = naszywkaMeczu(s, "STS Puchar Polski — 1/8 STS Pucharu Polski", ekstra);
  ok(pp.naszywki.some((n) => n.miejsce === "rekawPrawy" && n.emblemat.typ === "odznaka" && n.emblemat.wzor === "pp") && pp.naszywki.some((n) => n.miejsce === "sliniak" && n.emblemat.typ === "odznaka" && n.emblemat.wzor === "pp"), "STS PP: logo rozgrywek na rękawie i na przodzie (śliniak)");
  const sp = naszywkaMeczu(s, "Superpuchar Polski", ekstra);
  ok((sp.naszywki.some((n) => n.miejsce === "sliniak" && n.emblemat.typ === "odznaka" && n.emblemat.wzor === "superpuchar") && !sp.naszywki.some((n) => n.emblemat.typ === "odznaka" && n.emblemat.wzor === "pp")), "Superpuchar: własne logo na przodzie, bez logo STS PP");
  const uefaR = reklamyStroju(s, "Liga Mistrzów — Faza ligowa", ekstra);
  ok(Object.keys(uefaR.naKoszulce).filter((m) => m !== "producent").every((m) => m === "piers" || m === "rekaw"), "UEFA: tylko pierś i lewy rękaw");
  ok(!!uefaR.zasady.stadion.czysty, "UEFA faza ligowa: stadion czysty");
  // PZPN 19.08.2025: logotyp STS PP na JEDNYM rękawku (prawym — miejsce naszywki ligi) + STS na śliniaku; lewy rękaw zostaje
  // dla sponsora klubu (dawne „oba rękawy” — dokument PP 2012/13 — już nie obowiązują)
  const ppR = reklamyStroju(s, "STS Puchar Polski — 1/8 STS Pucharu Polski", ekstra), ligaR = reklamyStroju(s, null, ekstra);
  ok(!pp.naszywki.some((n) => n.miejsce === "rekawLewy"), "STS PP: logo rozgrywek tylko na prawym rękawie (lewy wolny)");
  ok(!!ligaR.naKoszulce.rekaw, "Liga: klub ma sponsora lewego rękawa (próbka do testu PP)");
  ok(ppR.naKoszulce.rekaw === ligaR.naKoszulce.rekaw && !ppR.utraceni.some((e) => e.napis === ligaR.naKoszulce.rekaw), "STS PP: klubowy sponsor lewego rękawa zostaje (jak w lidze)");
  ok(reklamyStroju(s, "STS Puchar Polski — Ćwierćfinał STS Pucharu Polski", ekstra).ekspozycja.filter((e) => !e.naStroju).every((e) => e.miejsce === "program"), "STS PP od 1/4: klubowi sponsorzy stadionowi tylko w programie");
  ok(Object.keys(reklamyStroju(s, "Reprezentacja: Liga Narodów", ekstra).naKoszulce).filter((m) => m !== "producent").length === 0, "Reprezentacja: bez reklam");
}

// ——————————————————————————— fazy LM/LE/LK ———————————————————————————
// Regulaminy LM/LE/LK 2026/27 art. 43 + UEFA Equipment Regulations 2026 art. 34/36/37: czy naszywka zmienia się z fazą.
//  LM: I–III runda el. — brak; play-off → odznaka LM + kampania; faza ligowa i pucharowa — to samo; finał — + opis meczu na piersi.
//  LE/LK: eliminacje i play-off — brak; od fazy ligowej odznaka + kampania; finał — + opis meczu. Obrońca: LM — odznaka obrońcy;
//  LE/LK — brak odznaki obrońcy własnych rozgrywek; obrońca LE w LM i LK w LE — odznaka obrońcy niższych rozgrywek (wydanie wyższych).
function fazy() {
  linia("\n════════ NASZYWKI FAZ LM / LE / LK (regulaminy 2026/27 art. 43, Equipment Reg. 2026 art. 34) ════════");
  const s = swiat(); const klub = s.ligi[0].kluby[0];
  const F = ["eliminacje", "playoff", "ligowa", "pucharowa", "final"] as const;
  const NAZWY: Record<(typeof F)[number], string> = { eliminacje: "2. runda eliminacji", playoff: "Runda play-off", ligowa: "Faza ligowa", pucharowa: "1/8 finału", final: "Finał" };
  for (const u of ["LM", "LE", "LK"] as const) {
    const klucze: string[] = [];
    for (const f of F) {
      const nm = naszywkaMeczu(s, { rodzaj: "uefa", uefa: u, fazaUefa: f, nazwa: `${u} — ${NAZWY[f]}`, obiekt: "Stadion, Madryt", data: "2027-06-05" } as never, klub);
      klucze.push(nm.klucz);
      linia(`  ${u} ${f.padEnd(10)} → ${opisNaszywek(nm)}`);
      const odznaka = nm.naszywki.find((n) => n.miejsce === "rekawPrawy"), kamp = nm.naszywki.find((n) => n.id === "uefa:kampania"), fin = nm.naszywki.find((n) => n.id === "uefa:final");
      const ma = u === "LM" ? f !== "eliminacje" : f !== "eliminacje" && f !== "playoff";
      ok(!!odznaka === ma, `${u} ${f}: odznaka rozgrywek ${ma ? "wymagana" : "zakazana"} (art. 43.01)`);
      ok(!!kamp === ma, `${u} ${f}: kampania UEFA ${ma ? "wymagana" : "zakazana"} (art. 43)`);
      ok(!!fin === (f === "final"), `${u} ${f}: opis meczu na piersi tylko w finale (art. 34)`);
      if (fin) ok(fin.emblemat.typ === "tekst" && /MADRYT/.test(fin.emblemat.tekst) && /05\.06\.2027/.test(fin.emblemat.tekst) && (fin.maxCm2 ?? 99) <= 50, `${u} finał: data i miasto w opisie, ≤50 cm²`);
      ok(!nm.naszywki.some((n) => ["ekstraklasa", "l1", "l2", "l3", "mistrz"].includes(n.id)), `${u} ${f}: bez naszywki ligi krajowej (Eq. 7.01c)`);
      const fp = fairPlay(nm.rozgrywki); ok(fp.naszywka === ma, `${u} ${f}: fairPlay/kampania spójne z generatorem naszywek`);
    }
    const [el, po, lg, ko, fi] = klucze;
    ok(u === "LM" ? el !== po && po === lg : el === po && po !== lg, `${u}: zmiana naszywki ${u === "LM" ? "eliminacje → play-off" : "play-off → faza ligowa"}`);
    ok(lg === ko, `${u}: faza ligowa = faza pucharowa (ta sama odznaka)`);
    ok(ko !== fi, `${u}: finał różni się od wcześniejszych faz (opis meczu)`);
  }
  // obrońcy trofeum
  const ob = (u: "LM" | "LE" | "LK") => naszywkaMeczu(s, { rodzaj: "uefa", uefa: u, fazaUefa: "ligowa", nazwa: `${u} — Faza ligowa` }, klub, { obroncaUefa: true });
  const wariant = (nm: NaszywkiMeczu) => (nm.naszywki.find((n) => n.miejsce === "rekawPrawy")?.emblemat as { wariant?: string } | undefined)?.wariant;
  ok(wariant(ob("LM")) === "obronca", "LM: obrońca nosi odznakę obrońcy (43.02)");
  ok(wariant(ob("LE")) !== "obronca", "LE: regulamin nie przewiduje odznaki obrońcy LE w LE");
  ok(wariant(ob("LK")) !== "obronca", "LK: regulamin nie przewiduje odznaki obrońcy LK w LK");
  linia(`  obrońca: LM=${wariant(ob("LM")) ?? "—"}, LE=${wariant(ob("LE")) ?? "—"}, LK=${wariant(ob("LK")) ?? "—"}`);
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
  // sesja 7 (gracz 25.12): jedne rozgrywki = jedna naszywka rękawa (i znak na opasce) u wszystkich — złota naszywka mistrza za przełącznikiem
  if (NASZYWKA_MISTRZA_NA_REKAWIE) ok(nm.naszywki.some((n) => n.id === "mistrz") && !nm.naszywki.some((n) => n.id === "ekstraklasa"), "mistrz: złota naszywka zamiast zwykłej");
  else ok(!nm.naszywki.some((n) => n.id === "mistrz") && nm.naszywki.some((n) => n.id === "ekstraklasa"), "mistrz: ta sama naszywka Ekstraklasy co pozostałe kluby (NASZYWKA_MISTRZA_NA_REKAWIE = false)");
  ok(!naszywkaMeczu(s, "Liga Mistrzów — Faza ligowa", id).naszywki.some((n) => n.id === "mistrz"), "mistrz: w LM tylko odznaki UEFA");
  k.zalozony = s.sezon - 100;
  const j = naszywkaMeczu(s, null, id); linia(`  jubileusz 100 lat: ${opisNaszywek(j)}`); ok(j.naszywki.some((n) => n.id.startsWith("jubileusz")), "jubileusz 100 lat");
  const so = edycjaMeczu(s, rozgrywkiMeczu(s, null, id), id); linia(`  strój okolicznościowy: ${so?.opis} — ${so?.zgoda.kto}`); ok(so?.rodzaj === "jubileusz", "strój jubileuszowy");
  const ju = edycjaMeczu(s, rozgrywkiMeczu(s, "Liga Mistrzów — Faza ligowa", id), id); ok(ju?.rodzaj === "jubileusz" && !ju.projekt.kolnierz && !!ju.projekt.herbJubileuszowy, "UEFA: tylko herb jubileuszowy (art. 14.04), bez koszulki okolicznościowej");
  const lis = naszywkaMeczu(s, null, id, { data: new Date(s.sezon, 10, 11) }); ok(lis.naszywki.some((n) => n.id === "11listopada"), "11 listopada");
  k.zalozony = s.sezon - 37;
  // 2.3.0: prawdziwy klub gra derby w prawdziwym stroju; koszulkę derbową ma tylko klub stworzony w grze
  ok(k.prawdziwy && !edycjaMeczu(s, rozgrywkiMeczu(s, null, id), id, { derby: "Derby miasta" })?.projekt.wzor, "prawdziwy klub: derby w zmienionym wzorze");
  k.wlasny = true;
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
  // 2.3.0: prawdziwe kluby — żadna edycja nie zmienia wzoru, kołnierza, mankietów ani numerów; dalej projekty klubu stworzonego w grze
  { let ile = 0; const pr = s.ligi.flatMap((l) => l.kluby).filter((x) => s.kluby[x]?.prawdziwy); for (const x of pr) for (const { edycja: e } of katalogEdycji(s, rozgrywkiMeczu(s, null, x), x, { barwy: barwyT, wzor: "pasy", derby: "Derby miasta" })) { ile++; const q = e.projekt; ok(!q.wzor && !q.kolnierz && !q.kolorKolnierza && !q.mankiety && !q.kolorNapisow && e.rodzaj !== "derby", `${s.kluby[x].nazwa}: ${e.rodzaj} zmienia prawdziwy strój`); } linia(`  prawdziwe kluby: ${pr.length}, edycje bez zmiany stroju: ${ile}`); ok(pr.length > 20 && ile > 20, "za mało prawdziwych klubów w teście"); }
  for (const l of s.ligi) for (const x of l.kluby) if (s.kluby[x]) s.kluby[x].wlasny = true;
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
    for (const u of ["LM", "LE", "LK", "liga"] as const) { // + liga krajowa klubu (naszywka ligi zagranicznej, #84, 1.7)
      const r = u === "liga" ? { rodzaj: "liga", nazwa: "Liga krajowa", poziom: 1, organizator: "klub", sezon, krajKlubu: ke.kraj } : { rodzaj: "uefa", uefa: u, fazaUefa: "ligowa", nazwa: u, poziom: 1, organizator: "UEFA", sezon };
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

// ——— uklad: przód koszulki — herb, producent, sponsor, śliniak (Betclic/STS), znaki nad herbem, kołnierz: 0 kolizji ———
async function uklad() {
  linia("\n════════ UKŁAD PRZODU KOSZULKI — kolizje i regulaminy (cała gra, wszystkie rozgrywki świata) ════════");
  const { ukladPiersi, kolizjePiersi } = await import("../../src/ui/three/ukladPiersi");
  const { kolnierzStroju: kolnierzStrojuDawny, normalizujKolnierz } = await import("../../src/ui/three/wzorStroju");
  // kołnierz z kodu generatora kołnierzy (#1155: Kit.kolnierz „K1.…” → krój bazowy, w którym mieści się cały kołnierz), inaczej dawny dobór
  const kolnierzStroju = (b: string, d: string, br?: boolean, kod?: string) => normalizujKolnierz(kod) ?? kolnierzStrojuDawny(b, d, br);
  const { naszywkiDlaRozgrywek: nDR } = await import("../../src/engine/generatorNaszywek/naszywki");
  const { zasadyReklam } = await import("../../src/engine/generatorReklamStroju/zasady");
  const { kity } = await import("../../src/ui/strojeDane");
  const { klubyEuropejskie } = await import("../../src/data/kluby-europejskie");
  const { KOMPLETY_2026 } = await import("../../src/engine/generatorReprezentacji/stroje");
  const { KATEGORIE } = await import("../../src/engine/generatorReprezentacji/typy");
  const { STROJE_RYWALI } = await import("../../src/data/reprezentacje-zagraniczne/stroje");
  const { kodKraju, PO_KODZIE } = await import("../../src/engine/generatorSwiataReprezentacji/kraje");
  // samokontrola: stary układ ze zgłoszeń (śliniak między producentem a herbem / pod ich linią, Wikęd i Busko) MUSI zostać złapany
  { const stary = { elementy: [{ id: "herb", cx: 0.088, cy: 1.455, w: 0.085, h: 0.085 }, { id: "producent", cx: -0.088, cy: 1.465, w: 0.045, h: 0.045 }, { id: "sliniak", cx: 0, cy: 1.432, w: 0.094, h: 0.032 }, { id: "sponsor", cx: 0, cy: 1.325, w: 0.27, h: 0.105 }] };
    const k = kolizjePiersi(stary, "V"); ok(k.some((x) => x.startsWith("kolejność")) && k.some((x) => x.includes("×")), `samokontrola: stary układ niezłapany (${k.join("; ")})`); linia(`  samokontrola (stary układ Wikęd/Busko): ${k.join("; ")}`); }
  const s = swiat(); const sezon = s.sezon;
  const KROJE = ["okragly", "V", "polo", "guzik", "stojka"] as const;
  const PROP_NAD = [0.5, 1, 2.6, 4.2]; // proporcje znaków nad herbem: od pionowej odznaki po szeroki napis (opis finału UEFA)
  // mistrzostwa świata FIFA (gwiazdki nad herbem, FIFA Equipment Regulations art. 9.3/13.7.3; UEFA ER 2026 art. 33.04) — niezależna lista;
  // Urugwaj: 2 MŚ + 2 turnieje olimpijskie uznane przez FIFA = 4 gwiazdki; Hiszpania: 2010 + 2026 w świecie gry
  const GWIAZDKI: Record<string, number> = { BRA: 5, GER: 4, ITA: 4, URU: 4, ARG: 3, FRA: 2, ESP: 2, ENG: 1 };
  let komb = 0, bl = 0; const typy = new Map<string, number>(), przyklady: string[] = [];
  const blad = (t: string, opis: string) => { bl++; typy.set(t, (typy.get(t) ?? 0) + 1); if (przyklady.length < 14) przyklady.push(`${opis}: ${t}`); };
  // jak ui/naszywkiObraz.naszywkiProjektu: limit sponsora na piersi i numer z przodu wg rozgrywek
  const piersMax = (r: any) => { try { const z = zasadyReklam(r); return z.miejsca.includes("piers") ? (z.limity.piers ?? 350) : r.rodzaj === "reprezentacja" ? 0 : 350; } catch { return 350; } };
  const sprawdz = (opis: string, nm: any, kroj: (typeof KROJE)[number], o: { sponsor?: boolean } = {}) => {
    const r = nm.rozgrywki, sl = nm.naszywki.find((n: any) => n.miejsce === "sliniak"), nh = nm.naszywki.filter((n: any) => n.miejsce === "piersNadHerbem");
    const propSl = sl ? (/betclic/i.test(sl.emblemat?.nazwa ?? "") ? 2.9 : /^sts$/i.test(sl.emblemat?.nazwa ?? "") ? 1 : 2.6) : 0, max = piersMax(r), repr = r.rodzaj === "reprezentacja";
    for (const jub of repr ? [false] : [false, true]) for (const pn of nh.length ? PROP_NAD : [1]) {
      komb++;
      const naszywki = { prawy: [], lewy: [], nadHerbem: nh.map(() => ({ prop: pn })), ...(sl ? { sliniak: { prop: propSl } } : {}), piersMaxCm2: max, numerPrzod: repr } as any;
      const u = ukladPiersi({ kolnierz: kroj, herb: "herb", sponsorzy: { producent: "P", ...(o.sponsor === false ? {} : { piers: "S" }) } as any, naszywki, edycja: jub ? { herbJubileuszowy: { kolor: "#c9a227", od: 1925, do: 2025 } } as any : {} });
      for (const k of kolizjePiersi(u, kroj)) blad(k.replace(/\d/g, ""), `${opis} [${kroj}${jub ? ", jubileusz" : ""}, nad herbem ${nh.length}×${pn}]`);
      // regulaminy: pole sponsora ≤ limit rozgrywek (UEFA 200 cm², PZPN 350 cm²); reprezentacje bez sponsora (FIFA 12.1), numer z przodu 10–15 cm (FIFA 13.4.2, UEFA 10.10)
      if (u.sponsor && u.sponsor.w * u.sponsor.h * 1e4 > max + 0.5) blad(`sponsor ${Math.round(u.sponsor.w * u.sponsor.h * 1e4)} cm² > ${max} cm²`, opis);
      if (repr && u.sponsor) blad("reprezentacja ze sponsorem na piersi", opis);
      if (repr && (!u.numer || u.numer.h < 0.1 || u.numer.h > 0.15)) blad("reprezentacja bez numeru z przodu 10–15 cm", opis);
      if (!repr && u.numer) blad("klub z numerem z przodu", opis);
    }
    // sparing: bez naszywek rozgrywek i śliniaka
    if (r.rodzaj === "sparing" && nm.naszywki.some((n: any) => n.miejsce === "rekawPrawy" || n.miejsce === "sliniak")) blad("sparing z naszywką rozgrywek", opis);
    // śliniak tylko w lidze/barażu Betclic 1.–3. Liga (poziom 2–4) i w STS PP / Superpucharze
    if (sl && !((r.rodzaj === "liga" || r.rodzaj === "baraz") && r.poziom >= 2 && r.poziom <= 4) && r.rodzaj !== "pucharPolski" && r.rodzaj !== "superpuchar") blad(`śliniak poza Betclic/STS (${r.rodzaj} ${r.poziom})`, opis);
    // gwiazdki mistrza świata tylko realnie
    const gw = nm.naszywki.find((n: any) => n.emblemat?.wzor === "gwiazdki");
    if (gw) { const kod = r.kraj; if (!repr || !kod || (GWIAZDKI[kod] ?? 0) !== gw.emblemat.liczba) blad(`gwiazdki ${gw.emblemat.liczba} u ${kod ?? r.rodzaj}`, opis); }
    else if (repr && r.kraj && GWIAZDKI[r.kraj]) blad(`brak gwiazdek mistrza świata (${r.kraj})`, opis);
  };
  const UEFA_FAZY = ["eliminacje", "playoff", "ligowa", "pucharowa", "final"] as const;
  const fin = { miastoFinalu: "Budapeszt", druzynyFinalu: ["LEC", "RMA"] as [string, string], data: new Date(sezon + 1, 4, 29) };
  const rozgrywkiKlubu = (poziom: number, nazwaLigi: string) => [
    { rodzaj: "liga", nazwa: nazwaLigi, poziom, nazwaLigi, organizator: poziom === 1 ? "Ekstraklasa S.A." : poziom <= 4 ? "PZPN" : "ZPN", sezon },
    { rodzaj: "baraz", nazwa: nazwaLigi, poziom, nazwaLigi, organizator: "PZPN", sezon },
    { rodzaj: "pucharPolski", nazwa: "STS Puchar Polski", poziom, nazwaLigi, cwiercfinalPlus: false, organizator: "PZPN", sezon },
    { rodzaj: "superpuchar", nazwa: "STS Superpuchar Polski", poziom, nazwaLigi, organizator: "PZPN", sezon },
    { rodzaj: "pucharZPN", nazwa: "Puchar Polski ZPN", poziom, nazwaLigi, organizator: "ZPN", sezon },
    { rodzaj: "sparing", nazwa: "Sparing", poziom, nazwaLigi, organizator: "klub", sezon },
    ...(poziom <= 2 ? (["LM", "LE", "LK"] as const).flatMap((u) => UEFA_FAZY.map((f) => ({ rodzaj: "uefa", uefa: u, fazaUefa: f, nazwa: u, poziom, nazwaLigi, organizator: "UEFA", sezon }))) : []),
  ];
  let kluby = 0, ze = 0; const widziane = new Set<string>();
  const sciezki = opt("sciezek", SCIEZKI.length);
  const swiaty = function* () { yield s; for (const sc of SCIEZKI.slice(0, sciezki)) { try { yield nowaGra("Tester", sc); } catch { /* ścieżka bez świata */ } } };
  for (const sw of swiaty()) for (const l of sw.ligi) for (const id of l.kluby) {
    const k = sw.kluby[id]; if (!k) continue;
    const klucz = `${k.nazwa}|${l.nazwa}`; if (widziane.has(klucz)) continue; widziane.add(klucz); kluby++;
    const kk = kity(k);
    for (const r of rozgrywkiKlubu(l.poziom, l.nazwa)) {
      const nm = nDR(sw, r as any, id, r.fazaUefa === "final" ? fin : {}); if (nm.naszywki.some((n: any) => n.miejsce === "sliniak")) ze++;
      for (const [i, kit] of [...kk.pole.map((x) => [0, x] as const), ...kk.bramkarz.map((x) => [1, x] as const)]) sprawdz(`${k.nazwa} — ${r.nazwa}${r.fazaUefa ? ` ${r.fazaUefa}` : ""} — ${kit.nazwa}`, nm, kolnierzStroju(kit.baza, kit.dodatek, i === 1, kit.kolnierz));
      for (const kroj of KROJE) sprawdz(`${k.nazwa} — ${r.nazwa}${r.fazaUefa ? ` ${r.fazaUefa}` : ""} — krój ${kroj}`, nm, kroj); // każdy krój (edycje, komplety z danych)
    }
  }
  // kluby zagraniczne: LM/LE/LK każda faza (finał z opisem meczu), sparing, ich liga krajowa (bez polskich znaków: śliniak/odznaki PZPN)
  let euro = 0;
  for (const ke of klubyEuropejskie()) {
    euro++;
    const lista = [...(["LM", "LE", "LK"] as const).flatMap((u) => UEFA_FAZY.map((f) => ({ rodzaj: "uefa", uefa: u, fazaUefa: f, nazwa: u, poziom: 1, organizator: "UEFA", sezon }))),
      { rodzaj: "sparing", nazwa: "Sparing", poziom: 1, organizator: "klub", sezon },
      { rodzaj: "liga", nazwa: "Liga krajowa", poziom: 1, organizator: "klub", sezon, krajKlubu: ke.kraj }]; // naszywka ligi zagranicznej (#84, 1.7)
    for (const r of lista) { const nm = nDR(s, r as any, `euro:${ke.id}`, (r as any).fazaUefa === "final" ? fin : {}); for (const kroj of KROJE) sprawdz(`${ke.nazwa} ${r.nazwa} ${(r as any).fazaUefa ?? ""}`, nm, kroj); }
  }
  // reprezentacje: Polska (wszystkie kategorie) i WSZYSTKIE kadry zagraniczne (STROJE_RYWALI) × każdy rodzaj meczu, także towarzyskie
  const RODZAJE = ["towarzyski", "ligaNarodow", "ligaNarodowFinaly", "eliminacjeME", "turniejME", "eliminacjeMS", "turniejMS", "eliminacjeU21", "turniejU21", "eliminacjeU19", "turniejU19", "eliminacjeU17", "turniejU17", "msU20", "msU17", "kontynentalny", "eliminacjeKontynentalne", "olimpijski"];
  let kadry = 0; const konfy = new Set<string>();
  const reprR = (kod: string | undefined, kat: string, x: string) => ({ rodzaj: "reprezentacja", repr: x, nazwa: x, poziom: 1, organizator: "UEFA", sezon, kraj: kod, kat, konf: kod ? (PO_KODZIE as any)[kod]?.konf : undefined });
  for (const kat of KATEGORIE) { kadry++; for (const x of RODZAJE) { const r = reprR("POL", kat, x); const nm = nDR(s, r as any, "repr:POL"); for (const kp of KOMPLETY_2026) sprawdz(`Polska ${kat} ${x} ${kp.nazwa}`, nm, kolnierzStroju(kp.baza, kp.dodatek, kp.bramkarz)); } }
  for (const [kraj, kat] of Object.entries(STROJE_RYWALI)) {
    const kod = kodKraju(kraj); if (kod) konfy.add((PO_KODZIE as any)[kod]?.konf ?? "?");
    for (const [kt, lista] of Object.entries(kat as any)) { kadry++; for (const x of RODZAJE) { const r = reprR(kod, kt, x); const nm = nDR(s, r as any, `repr:${kraj}`); (lista as any[]).forEach((kp, i) => sprawdz(`${kraj} ${kt} ${x}`, nm, kolnierzStroju(kp.koszulka, kp.kolor2 ?? kp.spodenki, i >= 3))); } }
  }
  linia(`  sprawdzone: ${kluby} par klub×liga (${sciezki} ścieżek; liga, baraż, STS PP, Superpuchar, PP ZPN, sparing, LM/LE/LK × 5 faz), ${ze} klub×rozgrywki ze śliniakiem,`);
  linia(`              ${euro} klubów zagranicznych (LM/LE/LK × 5 faz, finał z opisem meczu, sparing, liga krajowa), ${kadry} kadr (Polska ${KATEGORIE.length} kategorii + ${Object.keys(STROJE_RYWALI).length} krajów; konfederacje: ${[...konfy].sort().join(", ")}) × ${RODZAJE.length} rodzajów meczów — układów: ${komb}`);
  for (const [t, n] of typy) linia(`  ✗ ${t}: ${n}`);
  for (const p of przyklady) linia(`    np. ${p}`);
  testy += komb; bledy += bl;
  linia(`  ${bl ? "✗" : "✓"} kolizji i naruszeń regulaminu: ${bl}`);
}

const T: Record<string, () => void | Promise<void>> = { ligi, puchary, fazy, kariera, tydzien, reklamy, smaczki, edycje, determinizm, rekawy, uklad };
(async () => {
  for (const [n, f] of Object.entries(T)) if (tryb === "wszystko" || tryb === n) await f();
  linia(`\n${bledy ? "✗" : "✓"} testów: ${testy}, błędów: ${bledy}`);
  process.exit(bledy ? 1 : 0);
})();
