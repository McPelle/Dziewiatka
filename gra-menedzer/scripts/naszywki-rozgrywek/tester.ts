// Tester naszywek ROZGRYWEK (podgląd strojów: chipy rozgrywek klubu i reprezentacji, 360°, mecz 3D świata reprezentacji).
// Sprawdza: każde rozgrywki dają INNY zestaw naszywek i INNY obraz odznaki na prawym rękawie; towarzyskie i sparingi — bez odznaki
// rozgrywek; reprezentacje: Polska i zagraniczne (gwiazdki, mistrz świata, obrońca LN) we wszystkich kategoriach; kluby wszystkich
// szczebli (Ekstraklasa → klasa B, różne województwa); obrazy odznak unikalne (także końcówka uri — klucz pamięci strojów 3D);
// kontekst meczu „Obejrzyj” (świat 3D: kluby podmienione na kadry — naszywki reprezentacji, bez reklam).
// Uruchomienie: npx tsx scripts/naszywki-rozgrywek/tester.ts [--szczegoly]
import { nowaGra } from "../../src/engine/swiat";
import { obrazNaszywkiReprezentacji } from "../../src/engine/naszywkiReprezentacji";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { SCIEZKI } from "../../src/data/sciezki";
import {
  naszywkaMeczu, rozgrywkiKadry, rozgrywkiKlubu, reprZEdycji, reprZRodzajuR, ustawKontekstReprezentacji, gwiazdkiMistrza, mistrzSwiata, rokTurnieju,
  type Emblemat, type NaszywkiMeczu,
} from "../../src/engine/generatorNaszywek";
import { reklamyStroju } from "../../src/engine/generatorReklamStroju";
import { uriOdznakiRozgrywek, uriOdznakiTekstowej } from "../../src/ui/odznakaRekawa";
import type { StanGry } from "../../src/engine/types";

const SZCZ = process.argv.includes("--szczegoly");
let testy = 0, bledy = 0;
const ok = (w: boolean, opis: string) => { testy++; if (!w) { bledy++; console.log("  ✗ " + opis); } };
const opis = (nm: NaszywkiMeczu) => nm.naszywki.length ? nm.naszywki.map((n) => `${n.nazwa} [${n.miejsce}]`).join(" · ") : `— (${nm.brak ?? "brak"})`;
/** Obraz emblematu bez warstwy React (odznaki własne i tekstowe; loga lig — klucz zasobu). */
// obraz jak w grze: naszywki reprezentacji z engine/naszywkiReprezentacji (naszywkiObraz.obrazEmblematu), reszta — odznaki gry
const obraz = (e: Emblemat): string => obrazNaszywkiReprezentacji(e)?.uri ?? (e.typ === "odznaka" ? uriOdznakiRozgrywek(e).uri : e.typ === "tekst" ? uriOdznakiTekstowej(e.tekst, e.tlo, e.kolor).uri : e.typ === "zasob" ? `zasob:${e.klucz}` : e.typ === "liga" ? `liga:${e.nazwaLigi}` : `sponsor:${e.nazwa}`);
const prawa = (nm: NaszywkiMeczu) => nm.naszywki.find((n) => n.miejsce === "rekawPrawy");
const ogon = (u: string) => `${u.length}:${u.slice(-24)}`; // jak kluczNaszywek w stroj3d.ts

function swiat(sc?: (typeof SCIEZKI)[number]): StanGry { const s = nowaGra("Tester", sc); rozpocznijKariere(s, s.ligi[0].kluby[0]); return s; }
const data = new Date(2026, 8, 15); // wrzesień (poza tygodniami 11.11 i FARE)

// ——— 1. obrazy odznak: wszystkie wzory różne ———
function odznaki() {
  console.log("════════ ODZNAKI: wzory własne — każdy obraz inny ════════");
  const wzory: Extract<Emblemat, { typ: "odznaka" }>[] = (["pp", "superpuchar", "lm", "le", "lk", "klubowyMS", "ln", "lnFinaly", "elEuro", "euro", "elMs", "ms", "elU21", "u21", "elU19", "u19", "elU17", "u17", "msU20", "msU17", "olimpijski", "mistrzSwiata"] as const)
    .map((w) => ({ typ: "odznaka" as const, wzor: w, rok: 2028 }));
  wzory.push({ typ: "odznaka", wzor: "ppZpn", podpis: "WZPN" }, { typ: "odznaka", wzor: "ppZpn", podpis: "MZPN" }, { typ: "odznaka", wzor: "lm", wariant: "obronca", liczba: 1 }, { typ: "odznaka", wzor: "lm", wariant: "honor", liczba: 15 },
    { typ: "odznaka", wzor: "ln", wariant: "obronca", rok: 2025 }, { typ: "odznaka", wzor: "kontynentalny", podpis: "Copa América", konf: "CONMEBOL" }, { typ: "odznaka", wzor: "elKontynentalny", podpis: "PNA", konf: "CAF" }, { typ: "odznaka", wzor: "gwiazdki", liczba: 5 }, { typ: "odznaka", wzor: "gwiazdki", liczba: 2 });
  const uri = wzory.map((e) => uriOdznakiRozgrywek(e).uri);
  const kamp = ["RESPECT", "NO TO RACISM", "#EQUALGAME", "NO DISCRIMINATION", "FAIR PLAY", "EL. ME", "11.11", "100 LAT"].map((t) => uriOdznakiTekstowej(t, "#ffffff", "#0b1d4f").uri);
  const wszystkie = [...uri, ...kamp];
  ok(new Set(wszystkie).size === wszystkie.length, "odznaki: zdublowany obraz");
  ok(new Set(wszystkie.map(ogon)).size === wszystkie.length, "odznaki: ta sama końcówka uri (kolizja pamięci strojów 3D)");
  for (const u of wszystkie) ok(/^data:image\/svg\+xml;charset=utf-8,/.test(u) && decodeURIComponent(u).includes("</svg>"), "odznaka: niepoprawny SVG");
  // bez chronionych znaków/marek w napisach
  for (const u of wszystkie) ok(!/UEFA|FIFA|STS|Betclic|CHAMPIONS|EUROPA LEAGUE/i.test(decodeURIComponent(u).replace(/<!--.*?-->/g, "")), "odznaka: napis chronionej marki");
  console.log(`  wzorów: ${wszystkie.length}, unikalnych obrazów: ${new Set(wszystkie).size}, unikalnych końcówek uri: ${new Set(wszystkie.map(ogon)).size}`);
}

// ——— 2. kluby: każdy szczebel, każde rozgrywki inny zestaw ———
function kluby() {
  console.log("\n════════ KLUBY: chipy rozgrywek (liga / PP / PP ZPN / Superpuchar / LM el. / LM / LE / LK / sparing) ════════");
  const scieżki = [SCIEZKI[SCIEZKI.length - 1], ...SCIEZKI.filter((_, i) => i % Math.max(1, Math.floor(SCIEZKI.length / 5)) === 0).slice(0, 5)];
  const widz = new Set<number>();
  for (const sc of scieżki) {
    const s = swiat(sc);
    for (const l of s.ligi) {
      if (widz.has(l.poziom) && l.poziom < 5) continue; widz.add(l.poziom);
      const id = l.kluby[0]; if (!id) continue;
      const lista = rozgrywkiKlubu(s, id);
      const zest = lista.map((r) => ({ r, nm: naszywkaMeczu(s, r.mecz, id, { data }) }));
      const klucze = zest.map((z) => z.nm.klucz);
      ok(new Set(klucze).size === klucze.length, `${l.nazwa}: dwa chipy dają ten sam zestaw (${klucze.join(" / ")})`);
      // obraz całego zestawu (prawy rękaw + pod nim + lewy + pierś) — eliminacje LM i faza ligowa: ta sama odznaka, ale w fazie ligowej + RESPECT
      // PP ZPN: znak związku-organizatora (decyzja gracza 4.12) — w lidze bez własnego logo liga też ma logo ZPN, więc obraz może
      // być ten sam co w lidze; pozostałe rozgrywki muszą się różnić
      const zpnJakLiga = (z: (typeof zest)[number]) => z.r.klucz === "ppzpn" && prawa(z.nm) && prawa(zest[0].nm) && obraz(prawa(z.nm)!.emblemat) === obraz(prawa(zest[0].nm)!.emblemat);
      // obraz stroju = naszywki + miejsca reklam (eliminacje LM i sparing są bez naszywek, ale w UEFA zostają tylko pierś i lewy rękaw)
      const reklamy = (z: (typeof zest)[number]) => Object.keys(reklamyStroju(s, z.r.mecz, id).naKoszulce).sort().join(",");
      const obrazy = zest.filter((z) => !zpnJakLiga(z)).map((z) => (z.nm.naszywki.map((n) => `${n.miejsce}=${obraz(n.emblemat)}`).join("|") || "—") + "#" + reklamy(z));
      ok(new Set(obrazy).size === obrazy.length, `${l.nazwa}: dwa chipy dają ten sam obraz stroju`);
      const glowne = zest.filter((z) => z.r.klucz !== "lmel" && !zpnJakLiga(z)).map((z) => { const p = prawa(z.nm); return p ? obraz(p.emblemat) : "—"; });
      ok(new Set(glowne).size === glowne.length, `${l.nazwa}: dwa RÓŻNE rozgrywki mają ten sam obraz na prawym rękawie`);
      for (const z of zest) {
        if (z.r.klucz === "sparing") ok(!z.nm.naszywki.some((n) => n.miejsce.startsWith("rekaw")), `${l.nazwa}: sparing z naszywką rozgrywek`);
        else if (z.r.klucz === "lmel") {
          // UEFA Equipment Regulations 2026 art. 7.01c: w pucharach klubowych prawy rękaw tylko na odznaki UEFA, a te w eliminacjach LM
          // (do III rundy) nie obowiązują (regulamin LM 2026/27 art. 43.01) — naszywka ligi krajowej też nie wolno; rękaw zostaje pusty
          ok(!z.nm.naszywki.some((n) => n.miejsce.startsWith("rekawPrawy")), `${l.nazwa}: eliminacje LM z naszywką na prawym rękawie`);
          ok(!z.nm.naszywki.some((n) => n.emblemat.typ === "liga" || n.id === "ekstraklasa" || n.id === "mistrz"), `${l.nazwa}: eliminacje LM z naszywką ligi krajowej`);
          ok(!!z.nm.brak, `${l.nazwa}: eliminacje LM bez wyjaśnienia braku naszywek`);
        }
        else if (z.r.klucz !== "liga" || l.poziom <= 4) ok(!!prawa(z.nm), `${l.nazwa} / ${z.r.etykieta}: brak naszywki rozgrywek`);
        if (/^(lm|le|lk)$/.test(z.r.klucz)) ok(z.nm.naszywki.some((n) => n.miejsce === "rekawPrawyPod"), `${l.nazwa} / ${z.r.etykieta}: faza ligowa bez RESPECT`);
        if (z.r.klucz === "lmel") ok(!z.nm.naszywki.some((n) => n.miejsce === "rekawPrawyPod"), `${l.nazwa}: eliminacje LM z RESPECT`);
        // STS Puchar Polski od 2025/26: logotyp na JEDNYM rękawku (prawym) + STS na śliniaku (PZPN 19.08.2025); lewy rękaw — sponsor klubu
        if (z.r.klucz === "pp") {
          ok(prawa(z.nm)?.id === "pp:sts" && z.nm.naszywki.some((n) => n.miejsce === "sliniak"), `${l.nazwa}: PP bez logotypu na prawym rękawie / śliniaka STS`);
          ok(!z.nm.naszywki.some((n) => n.miejsce === "rekawLewy"), `${l.nazwa}: PP z naszywką na lewym rękawie (miejsce sponsora klubu)`);
        }
        const p = prawa(z.nm); if (p && z.r.klucz !== "liga") ok(p.emblemat.typ === "odznaka" || (z.r.klucz === "ppzpn" && p.emblemat.typ === "liga" && !!p.emblemat.zpn), `${l.nazwa} / ${z.r.etykieta}: puchar z chronionym logo (zasób) zamiast odznaki`);
      }
      if (!SZCZ && l.poziom > 2 && l.poziom !== 6 && l.poziom !== 8) continue;
      console.log(`  ${l.poziom} | ${l.nazwa} — ${s.kluby[id].nazwa}`);
      for (const z of zest) console.log(`      ${z.r.etykieta.padEnd(28)} ${opis(z.nm)}`);
    }
  }
  // Puchar Polski ZPN: skrót związku z województwa klubu
  const s = swiat(SCIEZKI[0]); const id = s.ligi[s.ligi.length - 1].kluby[0];
  const zpn = naszywkaMeczu(s, { rodzaj: "pucharZPN", nazwa: "Puchar Polski (ZPN) — I runda" }, id);
  const e = prawa(zpn)?.emblemat; ok((e?.typ === "liga" && !!e.zpn && !!e.woj && !!e.podpis && e.podpis !== "ZPN") || (e?.typ === "odznaka" && !!e.podpis && e.podpis !== "ZPN"), "PP ZPN: brak województwa / skrótu związku (znak ZPN)");
  console.log(`  PP ZPN (${s.kluby[id].nazwa}): ${opis(zpn)}`);
}

// ——— 3. reprezentacje: Polska i zagraniczne, wszystkie kategorie ———
function reprezentacje() {
  console.log("\n════════ REPREZENTACJE: chipy rozgrywek, kraje, kategorie ════════");
  const s = swiat();
  const kraje: [string, string][] = [["POL", "UEFA"], ["GER", "UEFA"], ["ESP", "UEFA"], ["POR", "UEFA"], ["ENG", "UEFA"], ["SWE", "UEFA"], ["FRA", "UEFA"],
    ["BRA", "CONMEBOL"], ["ARG", "CONMEBOL"], ["URU", "CONMEBOL"], ["JPN", "AFC"], ["SEN", "CAF"], ["USA", "CONCACAF"], ["NZL", "OFC"]];
  for (const kat of ["A", "U21", "U20", "U19", "U18", "U17", "U16", "U15"]) {
    for (const [kraj, konf] of kraje) {
      const lista = rozgrywkiKadry(kat, konf);
      const zest = lista.map((r) => ({ r, nm: naszywkaMeczu(s, { rodzaj: "reprezentacja", repr: r.klucz, nazwa: r.nazwa, kraj, kat, skrot: r.skrot, konf: r.konf }, s.mojKlub, { data }) }));
      if (konf !== "UEFA") ok(!zest.some((z) => /^ligaNarodow|^eliminacjeME|^turniejME|U21|U19/.test(z.r.klucz)) && !zest.some((z) => z.nm.naszywki.some((n) => n.id.startsWith("repr:kampania") && n.id !== "repr:kampania:FUTW")), `${kraj} ${kat}: rozgrywki/kampania UEFA u drużyny spoza UEFA`);
      // #1162 C: towarzyskie i eliminacje młodzieżowe UEFA — BEZ odznaki rozgrywek (regulaminy: odznaki tylko na rozgrywki
      // UEFA/FIFA, w młodzieżowych tylko w turnieju finałowym); pozostałe chipy — każdy inny zestaw i inny obraz
      const bezOdz = (z: (typeof zest)[number]) => z.r.klucz === "towarzyski" && !/FIFA Series/i.test(z.r.skrot ?? "") || /^eliminacjeU(21|19|17)$/.test(z.r.klucz);
      const zo = zest.filter((z) => !bezOdz(z));
      const k = zo.map((z) => z.nm.klucz); ok(new Set(k).size === k.length, `${kraj} ${kat}: dwa chipy, ten sam zestaw`);
      const ob = zo.map((z) => { const p = prawa(z.nm); return p ? obraz(p.emblemat) : "—"; }); ok(new Set(ob).size === ob.length, `${kraj} ${kat}: dwa chipy, ten sam obraz`);
      for (const z of zest) {
        if (bezOdz(z)) ok(!prawa(z.nm) && !z.nm.naszywki.some((n) => n.id.startsWith("repr:kampania")), `${kraj} ${kat} ${z.r.etykieta}: odznaka rozgrywek/kampanii tam, gdzie regulamin jej nie przewiduje`);
        else ok(!!prawa(z.nm), `${kraj} ${kat} ${z.r.etykieta}: brak odznaki`);
        ok(Object.keys(reklamyStroju(s, { rodzaj: "reprezentacja", repr: z.r.klucz, kraj, kat }, s.mojKlub).naKoszulce).filter((m) => m !== "producent").length === 0, `${kraj} ${kat}: reklama na stroju reprezentacji`);
        const gw = z.nm.naszywki.find((n) => n.emblemat.typ === "odznaka" && n.emblemat.wzor === "gwiazdki");
        ok((gw?.emblemat as { liczba?: number } | undefined)?.liczba === (gwiazdkiMistrza(kraj, s) || undefined), `${kraj}: gwiazdki niezgodne`);
        const zl = z.nm.naszywki.some((n) => n.id === "repr:mistrzSwiata");
        ok(zl === (kat === "A" && mistrzSwiata(s).kod === kraj), `${kraj} ${kat}: złota odznaka mistrza świata ${zl ? "u nie-mistrza / w młodzieżówce" : "brak u mistrza"}`);
      }
      if (kraj === "POL" || (kat === "A" && ["BRA", "ESP", "POR", "SEN", "USA"].includes(kraj)) || (kat === "U20" && kraj === "ARG") || SZCZ) {
        console.log(`  ${kraj} ${kat}`);
        for (const z of zest) console.log(`      ${z.r.etykieta.padEnd(20)} ${opis(z.nm)}`);
      }
    }
  }
  ok(gwiazdkiMistrza("POL", s) === 0 && gwiazdkiMistrza("BRA", s) === 5 && gwiazdkiMistrza("FRG", s) === 4, "gwiazdki: PL 0, BRA 5, RFN=Niemcy 4");
  // obrońca LN: Portugalia (2025) — odznaka obrońcy zamiast zwykłej, tylko w LN
  const por = naszywkaMeczu(s, { rodzaj: "reprezentacja", repr: "ligaNarodow", kraj: "POR", kat: "A" }, s.mojKlub, { data });
  ok(prawa(por)?.id === "repr:ln:obronca", "LN: Portugalia bez odznaki obrońcy");
  // kampanie: październik (tygodnie akcji) — NO TO RACISM; sezon 2019 — #EQUALGAME
  const paz = naszywkaMeczu(s, { rodzaj: "reprezentacja", repr: "eliminacjeME", kraj: "POL", kat: "A" }, s.mojKlub, { data: new Date(2026, 9, 12) });
  ok(paz.naszywki.some((n) => n.id === "repr:kampania:NO TO RACISM"), "październik: brak NO TO RACISM");
  // 11.11 — towarzyski Polski: okolicznościowa
  const nl = naszywkaMeczu(s, { rodzaj: "reprezentacja", repr: "towarzyski", kraj: "POL", kat: "A" }, s.mojKlub, { data: new Date(2026, 10, 14) });
  ok(nl.naszywki.some((n) => n.id === "repr:11listopada") && !prawa(nl), "towarzyski 11.11: brak naszywki okolicznościowej / odznaka rozgrywek w meczu towarzyskim");
  // rok na odznakach
  ok(rokTurnieju("eliminacjeME", new Date(2027, 2, 25)) === 2028 && rokTurnieju("eliminacjeMS", new Date(2026, 9, 1)) === 2030 && rokTurnieju("turniejU21", new Date(2027, 5, 20)) === 2027, "rok turnieju");
  // mapowanie generatora reprezentacji (RodzajR) i świata (edycje)
  ok(reprZRodzajuR("LN") === "ligaNarodow" && reprZRodzajuR("EL_EURO") === "eliminacjeME" && reprZRodzajuR("ME_U21") === "turniejU21" && reprZRodzajuR("TOW") === "towarzyski" && reprZRodzajuR("EL_U20") === "towarzyski", "RodzajR → rodzaj");
  ok(reprZEdycji({ id: "copa2028", skrot: "Copa América", konf: "CONMEBOL" }).repr === "kontynentalny" && reprZEdycji({ id: "elms2030x", skrot: "el. MŚ 2030", konf: "UEFA" }).repr === "eliminacjeMS" && reprZEdycji({ id: "x", def: "tow", skrot: "", konf: "UEFA" }).repr === "towarzyski", "edycja świata → rodzaj");
}

// ——— 4. mecz 3D świata reprezentacji (kontekst) ———
function swiat3d() {
  console.log("\n════════ MECZ 3D „Obejrzyj”: kluby podmienione na kadry ════════");
  const w = swiat(); const [a, b] = w.ligi[0].kluby;
  const przyp: [string, Parameters<typeof reprZEdycji>[0], string][] = [["Liga Narodów (grupa)", { id: "ln2026", skrot: "Liga Narodów", konf: "UEFA" }, "Dywizja A, grupa 1 — 3. kolejka"], ["towarzyski", { id: "tow2026", def: "tow", skrot: "", konf: "UEFA" }, "towarzyski"], ["Copa América", { id: "copa2028", skrot: "Copa América", konf: "CONMEBOL" }, "grupa A"]];
  const wyn: string[] = [];
  for (const [n, e, f] of przyp) {
    const r = reprZEdycji(e, f); ustawKontekstReprezentacji(w, { repr: r.repr, skrot: r.skrot, konf: r.konf, kat: "A", nazwa: n, kraje: { [a]: "BRA", [b]: "POL" } });
    const puchar = /grupa/.test(f) ? null : { puchar: { nazwa: `${n} — ${f}` } }; // mecz grupowy/towarzyski — MeczLive bez pucharu
    const da = naszywkaMeczu(w, puchar, a, { data }), db = naszywkaMeczu(w, puchar, b, { data });
    ok(da.rozgrywki.rodzaj === "reprezentacja" && db.rozgrywki.rodzaj === "reprezentacja", `${n}: rozpoznane jako liga klubu, nie reprezentacja`);
    ok(!da.naszywki.some((x) => x.id === "ekstraklasa"), `${n}: naszywka Ekstraklasy na kadrze`);
    ok(da.naszywki.some((x) => x.id.startsWith("repr:gwiazdki")) && !db.naszywki.some((x) => x.id.startsWith("repr:gwiazdki")), `${n}: gwiazdki BRA / brak PL`);
    ok(Object.keys(reklamyStroju(w, puchar, a).naKoszulce).filter((m) => m !== "producent").length === 0, `${n}: reklamy na kadrze w 3D`);
    wyn.push(da.klucz);
    console.log(`  ${n.padEnd(22)} BRA: ${opis(da)}\n  ${"".padEnd(22)} POL: ${opis(db)}`);
  }
  ok(new Set(wyn).size === wyn.length, "3D: różne rozgrywki — ten sam zestaw");
}

odznaki(); kluby(); reprezentacje(); swiat3d();
console.log(`\n${bledy ? "✗" : "✓"} testów: ${testy}, błędów: ${bledy}`);
process.exit(bledy ? 1 : 0);
