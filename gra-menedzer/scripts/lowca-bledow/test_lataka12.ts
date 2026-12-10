// Test łatki 1.2 (src/data/wersja.json → historia 1.2, commit „Wersja 1.2” 23eb9bb na claude/zrodla-gry):
//  (1) „Pięć poziomów trudności przy nowej grze, od Łatwego do Legendarnego z jednym zapisem; poziom można później tylko
//      obniżyć” — 5 poziomów, parametry rosną z poziomem, „jeden zapis” tylko na Legendarnym (strażnik ui/trudnosc/jedenZapis.ts
//      z atrapą localStorage), podwyższenie odrzucone, obniżenie z adnotacją i utratą „jednego zapisu”; ta sama kariera na
//      Łatwym i Legendarnym (to samo ziarno, 40 dni) — Łatwy ma więcej pieniędzy;
//  (2) „Rozbudowany sztab: etaty, wpływ ludzi na drużynę i zlecenia dla skautów (kraj, status zawodnika, dopasowanie do
//      taktyki)” — sztab sportowy w widełkach szczebla, zarząd odmawia etatu ponad pułap płac, zwolnienie trenera obniża efekty
//      (wpływ ludzi), zlecenie obserwacji → raport z dopasowaniem do taktyki; filtry wyszukiwania: kraj, status (wolny,
//      wypożyczenie), minimalne dopasowanie;
//  (3) „Wygodniejszy interfejs: dolny pasek chowa się przy przewijaniu, jeden przycisk zamykania okien i poprawne nazwy lig” —
//      pasek i przycisk to czysty wygląd: sprawdzamy czystą logikę gestu (ui/ds/chowanyPasek.decyzjaGestu: histereza, góra
//      listy, odbicie gumki iOS, blokada po przełączeniu) i w kodzie okien (src/ui) — przycisk zamknięcia „Zamknij” rysowany
//      wspólnym PrzyciskZamknij zamiast znaku „✕” (pozostałe miejsca: ostrzeżenie, --scisle = błąd); nazwy lig: w skrzynce
//      wiadomości po symulacji brak wewnętrznych nazw lig (jak scripts/interfejs, uwaga 307);
//  (4) „Nowe naszywki oficjalne: STS Puchar Polski, Superpuchar, PZPN i kampania UEFA” — naszywki rozgrywek (generatorNaszywek):
//      STS PP i Superpuchar na rękawie + logo rozgrywek na przodzie/śliniaku (od 1.6; nie u niepełnoletnich), kampania UEFA Foundation w pucharach UEFA;
//      pliki PNG logotypów istnieją, są poprawnymi PNG, a proporcje zgadzają się z deklarowanymi w ui/odznakiOficjalne.ts;
//  (5) „Reprezentacje: wiek kadr młodzieżowych według konfederacji, debiuty w historii zawodnika i zgrupowania widoczne
//      w profilu” — kategorie UEFA (U-17/U-19/U-21) i pozostałych konfederacji (U-17/U-20/U-23), rocznik → kategoria;
//      zapiszDorobek zapisuje debiut (data, rywal) raz; w symulacji (okno FIFA we wrześniu) zgrupowania zawodników klubu
//      widoczne w profilu (zgrupowanieTeraz) i zgodne z listą powołań klubu.
//   npx tsx scripts/lowca-bledow/test_lataka12.ts [--ziarno 2026] [--scisle]
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import { readFileSync, readdirSync, statSync } from "node:fs";
import path from "node:path";

const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 ? process.argv[i + 1] : d; };
const ZIARNO = Number(arg("--ziarno", "2026"));
ustawZiarno(ZIARNO);
// atrapa localStorage dla strażnika „jednego zapisu” (ui/trudnosc/jedenZapis.ts działa tylko z localStorage)
const pamiec = new Map<string, string>();
(globalThis as unknown as { window: unknown }).window = { localStorage: { getItem: (k: string) => pamiec.get(k) ?? null, setItem: (k: string, v: string) => void pamiec.set(k, v), removeItem: (k: string) => void pamiec.delete(k) } };
const KORZEN = path.join(__dirname, "..", "..");
// ui/ds/chowanyPasek.tsx ciągnie przez style ds obrazy i react-native-web — w Node bierzemy z pliku tylko czystą logikę gestu
// (PROGI_PASKA, StanGestu, decyzjaGestu), transpilujemy esbuildem (zależność tsx) i wykonujemy: testujemy dokładnie kod gry.
function logikaPaska() {
  const zrodlo = readFileSync(path.join(KORZEN, "src", "ui", "ds", "chowanyPasek.tsx"), "utf8");
  const od = zrodlo.indexOf("export const PROGI_PASKA"), odK = zrodlo.indexOf("as const;", od) + 9;
  const fn = zrodlo.indexOf("export interface StanGestu"), doK = zrodlo.indexOf("\n}\n", zrodlo.indexOf("export function decyzjaGestu")) + 3;
  if (od < 0 || odK < 9 || fn < 0 || doK < 3) throw new Error("chowanyPasek.tsx: nie znaleziono decyzjaGestu/PROGI_PASKA");
  const kod = (zrodlo.slice(od, odK) + "\n" + zrodlo.slice(fn, doK)).replace(/export /g, "") + "\nreturn { PROGI_PASKA, decyzjaGestu };";
  // eslint-disable-next-line @typescript-eslint/no-require-imports
  const js = (require("esbuild") as { transformSync: (c: string, o: object) => { code: string } }).transformSync(kod, { loader: "ts" }).code;
  return new Function(js)() as { PROGI_PASKA: { ukryj: number; pokaz: number }; decyzjaGestu: (g: { suma: number; blokadaDo: number }, o: { y: number; dy: number; zapas: number; wysPaska: number; schowany: boolean; teraz: number }) => "ukryj" | "pokaz" | null };
}

async function main() {
  const log = console.log; console.warn = () => {};
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { nowaGra } = await import("../../src/engine/swiat");
  const { rozpocznijKariere } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const TP = await import("../../src/engine/trudnosc/poziomy");
  const TS = await import("../../src/engine/trudnosc/stan");
  const JZ = await import("../../src/ui/trudnosc/jedenZapis");
  const SZ = await import("../../src/engine/generatorSztabu");
  const ET = await import("../../src/engine/generatorSztabu/etaty");
  const { efektyPersonelu } = await import("../../src/engine/generatorSztabu/wplyw");
  const SK = await import("../../src/engine/skautingZlecenia");
  const { FILTR_DOMYSLNY } = await import("../../src/engine/skauting");
  const { decyzjaGestu, PROGI_PASKA } = logikaPaska();
  const { nazwaLigi } = await import("../../src/data/nazwyLigOficjalne");
  const { naszywkiDlaRozgrywek } = await import("../../src/engine/generatorNaszywek/naszywki");
  const PW = await import("../../src/engine/generatorSwiataReprezentacji/powolania");
  const RK = await import("../../src/engine/reprezentacjeKlubu");
  let bledy = 0;
  const ok = (w: boolean, t: string) => { log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; };
  const sc = SCIEZKI.find((x) => x.id === "krakow-i") ?? SCIEZKI[0];
  const nowaKariera = (poziom: Parameters<typeof TS.ustawPoziomStart>[1], jedenZapis = false) => {
    ustawZiarno(ZIARNO);
    const s = nowaGra("Test Łatki", sc);
    const top = [...s.ligi[0].kluby].sort((a, b) => (s.kluby[b].renoma ?? 0) - (s.kluby[a].renoma ?? 0))[0];
    rozpocznijKariere(s, top); TS.ustawPoziomStart(s, poziom, { jedenZapis });
    return s;
  };

  // (1) poziomy trudności
  const P = TP.PARAMETRY;
  const rosnie = TP.POZIOMY.every((p, i) => i === 0 || (P[p].budzetStart <= P[TP.POZIOMY[i - 1]].budzetStart && P[p].zarzadKary >= P[TP.POZIOMY[i - 1]].zarzadKary && P[p].cenaAI >= P[TP.POZIOMY[i - 1]].cenaAI));
  const tylkoLeg = TP.POZIOMY.filter((p) => P[p].jedenZapisMozliwy);
  ok(TP.POZIOMY.length === 5 && TP.POZIOMY[0] === "latwy" && TP.POZIOMY[4] === "legendarny" && rosnie && tylkoLeg.join() === "legendarny" && TP.tabelaRoznic().length > 5,
    `poziomy: ${TP.POZIOMY.map((p) => TP.nazwaPoziomu(p)).join(" → ")}; budżet startowy ×${TP.POZIOMY.map((p) => P[p].budzetStart).join("/")}; „jeden zapis” tylko: ${tylkoLeg.map((p) => TP.nazwaPoziomu(p)).join()}`);
  const sL = nowaKariera("legendarny", true), sE = nowaKariera("latwy");
  const jz0 = TS.jedenZapisAktywny(sL);
  for (let d = 0; d < 40; d++) { dalejDzien(sL); dalejDzien(sE); }
  // strażnik jednego zapisu: zapamiętuje najdalszy dzień i odrzuca wcześniejszy stan tej samej kariery
  JZ.oznaczJedenZapis(sL);
  const starszy = { ...sL, licznikDni: (sL.licznikDni ?? 0) - 5 } as typeof sL;
  const odmowa = JZ.odmowaJednegoZapisu(starszy), bezOdmowy = JZ.odmowaJednegoZapisu(sL);
  const wyzej = TS.obnizPoziom(sE, "trudny");
  const nizej = TS.obnizPoziom(sL, "bardzoTrudny", "test");
  const kasaE = sE.kluby[sE.mojKlub].kasa, kasaL = sL.kluby[sL.mojKlub].kasa;
  ok(jz0 && !!odmowa && !bezOdmowy && !!JZ.slotJednegoZapisu(sE) === false && !!wyzej && !nizej && TP.poziomTrudnosci(sL) === "bardzoTrudny" && !TS.jedenZapisAktywny(sL) && TS.stanTrudnosci(sL).zmiany.length === 1 && TS.poziomBezObnizenia(sL) === "bardzoTrudny",
    `jeden zapis: aktywny ${jz0 ? "tak" : "nie"}, starszy stan odrzucony ${odmowa ? "tak" : "NIE"}; podwyższenie: „${wyzej ?? "PRZESZŁO"}”; obniżenie Legendarny → ${TP.nazwaPoziomu(TP.poziomTrudnosci(sL))} (jeden zapis wyłączony, adnotacji ${TS.stanTrudnosci(sL).zmiany.length})`);
  ok(kasaE > kasaL, `ta sama kariera po 40 dniach: Łatwy ${Math.round(kasaE / 1e3)} tys. zł, Legendarny ${Math.round(kasaL / 1e3)} tys. zł`);

  // (2) sztab: etaty, wpływ, zlecenia skautów — kariera Łatwa (sE)
  const s = sE; const moj = s.kluby[s.mojKlub];
  const st = SZ.stanPersonelu(s); const ef = efektyPersonelu(s, st);
  const [wMin, wMax] = ET.widelki(moj.poziom);
  const odmowaEtatu = ET.zgodaNaEtat(s, st, "trenerIndywidualny" as never, ET.pulapPlac(s) * 10);
  const trener = st.osoby.find((c) => ET.sportowy(c) && !c.rdzen);
  // wpływ ludzi: bez etatów spoza rdzenia (asystenci SFG, skauci, trenerzy rozwoju…) efekty liczone z osób spadają
  const bez = { ...st, osoby: st.osoby.filter((c) => c.rdzen) };
  const ef0 = efektyPersonelu(s, bez);
  ok(ef.sportowy >= wMin && ef.sportowy <= wMax + 2 && !!odmowaEtatu && !!trener && (ef0.sfg < ef.sfg || ef0.raporty < ef.raporty || ef0.mlodziez < ef.mlodziez),
    `sztab: sportowy ${ef.sportowy} os. (widełki ${wMin}–${wMax}), etat ponad pułap: „${(odmowaEtatu ?? "PRZESZŁO").slice(0, 60)}”; wpływ ludzi (pełny sztab → sam rdzeń): SFG +${Math.round(ef.sfg * 1000) / 10}% → +${Math.round(ef0.sfg * 1000) / 10}%, raporty skautów ${ef.raporty} → ${ef0.raporty}/tydz., akademia +${Math.round(ef.mlodziez * 1000) / 10}% → +${Math.round(ef0.mlodziez * 1000) / 10}%`);
  const obcy = Object.values(s.zawodnicy).filter((z) => z.klubId && z.klubId !== moj.id && s.kluby[z.klubId]?.poziom === 1);
  const cel = obcy.sort((a, b) => b.umiej - a.umiej)[5];
  const ez = SK.zlecObserwacje(s, cel.id);
  for (let i = 0; i < 45 && (s.personel?.obserwacje?.length ?? 0) > 0; i++) dalejDzien(s);
  const rap = s.raportySkauta?.[cel.id];
  ok(!ez && !!rap?.zl && rap.zl.zrodlo === "obserwacja" && !!rap.zl.dopasowanie && rap.zl.dopasowanie.proc >= 5 && rap.zl.dopasowanie.proc <= 99,
    `zlecenie obserwacji ${cel.nazwisko}: ${ez ?? "przyjęte"}; raport: ${rap?.zl ? `dopasowanie ${rap.zl.dopasowanie?.slot} ${rap.zl.dopasowanie?.proc}%, ${rap.zl.mecze} meczów` : "BRAK"}`);
  const fx = { ...FILTR_DOMYSLNY, cel: "kluby" as const, wiekOd: 16, wiekDo: 40 };
  const pula = Object.values(s.zawodnicy).filter((z) => z.klubId !== moj.id).slice(0, 3000);
  const kraj = pula.find((z) => z.kraj && z.kraj !== "Polska")?.kraj ?? "Słowacja";
  const fKraj = pula.filter((z) => SK.pasujeZlecenie(s, z, { ...fx, kraj }));
  const fWolni = pula.filter((z) => SK.pasujeZlecenie(s, z, { ...fx, status: "wolny" }));
  const fWyp = pula.filter((z) => SK.pasujeZlecenie(s, z, { ...fx, status: "wypozyczenie" }));
  const fDop = pula.slice(0, 400).filter((z) => SK.pasujeZlecenie(s, z, { ...fx, minDopasowanie: 70 }));
  ok(fKraj.length > 0 && fKraj.every((z) => z.kraj === kraj) && fWolni.every((z) => !z.klubId) && fWyp.every((z) => SK.dostepnyNaWypozyczenie(s, z)) && fDop.every((z) => SK.dopasowanieProc(s, z) >= 70),
    `filtry zleceń: kraj ${kraj} ${fKraj.length}, wolni ${fWolni.length}, do wypożyczenia ${fWyp.length}, dopasowanie ≥ 70%: ${fDop.length}/400`);

  // (3) interfejs: chowany pasek (czysta logika gestu)
  const g = { suma: 0, blokadaDo: 0 }; const baza = { zapas: 3000, wysPaska: 64, teraz: 1000 };
  const d1 = decyzjaGestu(g, { ...baza, y: 400, dy: 10, schowany: false }), d2 = decyzjaGestu(g, { ...baza, y: 420, dy: 25, schowany: false });
  const d3 = decyzjaGestu({ suma: 0, blokadaDo: 0 }, { ...baza, y: 400, dy: -25, schowany: true });
  const d4 = decyzjaGestu({ suma: 0, blokadaDo: 0 }, { ...baza, y: 10, dy: -3, schowany: true });
  const d5 = decyzjaGestu({ suma: 0, blokadaDo: 0 }, { ...baza, y: 2998, dy: 60, schowany: false });
  const d6 = decyzjaGestu({ suma: 0, blokadaDo: 5000 }, { ...baza, y: 400, dy: 80, schowany: false });
  const d7 = decyzjaGestu({ suma: 0, blokadaDo: 0 }, { ...baza, zapas: 120, y: 50, dy: 80, schowany: false });
  ok(d1 === null && d2 === "ukryj" && d3 === "pokaz" && d4 === "pokaz" && d5 === null && d6 === null && d7 === null,
    `chowany pasek: histereza ${PROGI_PASKA.ukryj}/${PROGI_PASKA.pokaz} px (${d1}/${d2}), w górę → ${d3}, góra listy → ${d4}, gumka iOS → ${d5}, blokada → ${d6}, krótka lista → ${d7}`);
  // jeden przycisk zamykania okien: Pressable z etykietą „Zamknij…” i znakiem „✕” zamiast wspólnego PrzyciskZamknij
  const pliki: string[] = []; const zbierz = (d: string) => { for (const f of readdirSync(d)) { const p = path.join(d, f); if (statSync(p).isDirectory()) zbierz(p); else if (f.endsWith(".tsx")) pliki.push(p); } };
  zbierz(path.join(KORZEN, "src", "ui"));
  const zPrzyciskiem = pliki.filter((p) => /PrzyciskZamknij/.test(readFileSync(p, "utf8")));
  const glify: string[] = [];
  for (const p of pliki) { const t = readFileSync(p, "utf8").split("\n"); t.forEach((l, i) => { if (/✕/.test(l) && /accessibilityLabel=["{`]*Zamknij/.test(t.slice(Math.max(0, i - 3), i + 1).join(" "))) glify.push(`${path.relative(KORZEN, p)}:${i + 1}`); }); }
  ok(zPrzyciskiem.length >= 5, `wspólny przycisk zamknięcia (ds/zamknij.tsx) w ${zPrzyciskiem.length} plikach UI (nagłówki okien i arkuszy ds)`);
  if (glify.length) { log(`  ⚠ okna zamykane jeszcze znakiem „✕” zamiast PrzyciskZamknij: ${glify.join(", ")}`); if (process.argv.includes("--scisle")) bledy++; }

  // (4) naszywki oficjalne
  const lg = s.ligi[0];
  const R = (rodzaj: string, x: Record<string, unknown> = {}) => ({ rodzaj, nazwa: rodzaj, poziom: 1, nazwaLigi: lg.nazwa, organizator: "PZPN", sezon: s.sezon, ...x });
  const pp = naszywkiDlaRozgrywek(s, R("pucharPolski", { nazwa: "STS Puchar Polski" }) as never, moj.id);
  const ppJ = naszywkiDlaRozgrywek(s, R("pucharPolski", { nazwa: "STS Puchar Polski" }) as never, moj.id, { niepelnoletni: true });
  const sp = naszywkiDlaRozgrywek(s, R("superpuchar", { nazwa: "STS Superpuchar Polski" }) as never, moj.id);
  const ue = naszywkiDlaRozgrywek(s, R("uefa", { uefa: "LE", fazaUefa: "ligowa", nazwa: "LE", organizator: "UEFA" }) as never, moj.id);
  const wz = (nm: typeof pp, w: string) => nm.naszywki.some((n) => (n.emblemat as { wzor?: string }).wzor === w);
  // od łatki 1.6: na przodzie (śliniak) logo ROZGRYWEK (STS PP / Superpuchar — PZPN: „updated logos … on the sleeve and front”),
  // a nie sam znak STS; niepełnoletni nadal bez (logo zawiera znak bukmachera)
  const sl = (nm: typeof pp) => nm.naszywki.some((n) => n.miejsce === "sliniak" && /^(pp|superpuchar)$/.test((n.emblemat as { wzor?: string }).wzor ?? ""));
  ok(wz(pp, "pp") && sl(pp) && !sl(ppJ) && wz(sp, "superpuchar") && sl(sp) && wz(ue, "uefaFundacja"),
    `naszywki: STS PP (rękaw ${wz(pp, "pp") ? "tak" : "NIE"}, śliniak ${sl(pp) ? "tak" : "NIE"}, junior bez śliniaka ${!sl(ppJ) ? "tak" : "NIE"}), Superpuchar ${wz(sp, "superpuchar") ? "tak" : "NIE"}, kampania UEFA ${wz(ue, "uefaFundacja") ? "tak" : "NIE"}`);
  // logotypy PNG: istnieją, nagłówek PNG, proporcje jak w ui/odznakiOficjalne.ts (PNG_OFICJALNE)
  const odz = readFileSync(path.join(KORZEN, "src", "ui", "odznakiOficjalne.ts"), "utf8");
  const wpisy = [...odz.matchAll(/require\("\.\.\/\.\.\/assets\/naszywki\/([\w.]+\.png)"\),\s*([\d.]+)\s*(?:\/\s*([\d.]+))?\]/g)];
  const zle: string[] = [];
  for (const [, plik, a, b] of wpisy) {
    let buf: Buffer; try { buf = readFileSync(path.join(KORZEN, "assets", "naszywki", plik)); } catch { zle.push(`${plik}: brak pliku`); continue; }
    if (buf.readUInt32BE(0) !== 0x89504e47) { zle.push(`${plik}: nie PNG`); continue; }
    const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20), prop = b ? Number(a) / Number(b) : Number(a);
    if (Math.abs(w / h - prop) / prop > 0.03) zle.push(`${plik}: ${w}×${h} (${(w / h).toFixed(3)}) ≠ ${prop.toFixed(3)}`);
  }
  zle.forEach((t) => log("  ✗", t));
  ok(wpisy.length >= 5 && zle.length === 0, `logotypy oficjalne (STS PP, Superpuchar, STS, PZPN, UEFA Foundation): ${wpisy.length} plików, niezgodnych ${zle.length}`);

  // (5) reprezentacje — kategorie wg konfederacji, debiut, zgrupowania w profilu
  const kU = PW.kategorieMlodziezowe("UEFA"), kC = PW.kategorieMlodziezowe("CAF"), kS = PW.kategorieMlodziezowe("CONMEBOL");
  const data = `${s.sezon}-09-05`;
  const kat = (rok: number, konf?: string) => PW.katMlodziezowa({ dataUr: `01.03.${rok}`, wiek: s.sezon - rok }, data, konf);
  const kolejnosc = (konf: string | undefined, lista: string[]) => { let i = 0; for (let rok = s.sezon - 15; rok >= s.sezon - 26; rok--) { const k = kat(rok, konf); if (k === null) { i = lista.length; continue; } const j = lista.indexOf(k); if (j < i || i === lista.length) return false; i = j; } return true; };
  ok(kU.join() === "U17,U19,U21" && kC.join() === "U17,U20,U23" && kS.join() === "U17,U20,U23" && kat(s.sezon - 16, "UEFA") === "U17" && kat(s.sezon - 30, "UEFA") === null && kolejnosc("UEFA", kU) && kolejnosc("CAF", kC) && kat(s.sezon - 22, "CAF") !== kat(s.sezon - 22, "UEFA"),
    `wiek kadr młodzieżowych: UEFA ${kU.join("/")}, CAF/CONMEBOL ${kC.join("/")}; rocznik ${s.sezon - 22}: UEFA ${kat(s.sezon - 22, "UEFA") ?? "—"}, CAF ${kat(s.sezon - 22, "CAF") ?? "—"}`);
  const zaw = { ...s.zawodnicy[moj.zawodnicy[0]], kadry: [] } as unknown as Parameters<typeof PW.zapiszDorobek>[0];
  const pow = { kraj: "POL", kat: "U21", od: `${s.sezon}-09-01` } as never;
  const mecze = [{ e: { def: "eliminacje", nazwa: "El. ME U-21" } as never, m: { d: `${s.sezon}-09-05`, a: "POL", b: "GER" } }, { e: { def: "eliminacje", nazwa: "El. ME U-21" } as never, m: { d: `${s.sezon}-09-09`, a: "ITA", b: "POL" } }];
  const deb1 = PW.zapiszDorobek(zaw, pow, mecze, 2, 1), deb2 = PW.zapiszDorobek(zaw, pow, mecze.slice(1), 1, 0);
  const wpis = zaw.kadry?.[0];
  ok(deb1 && !deb2 && !!wpis && /^05\.09\.\d{4} vs /.test(wpis.debiut ?? "") && wpis.mecze === 3 && wpis.gole === 1,
    `debiut w historii zawodnika: ${wpis?.druzyna}, debiut „${wpis?.debiut}”, ${wpis?.mecze} mecze, ${wpis?.gole} gol; drugi raz debiutu nie nadpisuje`);
  // zgrupowania w profilu — symulacja (kariera Legendarna sL, najsilniejszy klub) przez wrzesień (okno FIFA)
  const mk = sL.kluby[sL.mojKlub]; let dniZgr = 0; const kto = new Set<string>(); let niespojne = 0;
  for (let d = 0; d < 60; d++) {
    dalejDzien(sL);
    for (const id of mk.zawodnicy) { const z = sL.zawodnicy[id]; if (!z) continue; const t = RK.zgrupowanieTeraz(sL, z); if (t) { kto.add(id); dniZgr++; if (/undefined|NaN/.test(t)) niespojne++; } }
  }
  const pk = RK.powolaniaKlubu(sL, `${sL.sezon}-07-01`, `${sL.sezon + 1}-06-30`);
  const wPowolaniach = new Set(pk.map((x) => x.z.id));
  const poza = [...kto].filter((id) => !wPowolaniach.has(id)).length;
  ok(kto.size > 0 && niespojne === 0 && poza === 0, `zgrupowania w profilu (${mk.nazwa}, do ${sL.licznikDni}. dnia): ${kto.size} zawodników, ${dniZgr} dni na zgrupowaniu; powołań klubu w sezonie ${pk.length}, spoza listy ${poza}`);

  // (3c) poprawne nazwy lig w skrzynce (po obu symulacjach)
  let zleNazwy = 0; const prz: string[] = [];
  for (const sx of [sE, sL]) {
    const ligi = sx.ligi.filter((l) => nazwaLigi(l.nazwa) !== l.nazwa);
    for (const w of sx.wiadomosci) for (const l of ligi) {
      const i = w.tekst.indexOf(l.nazwa); if (i < 0) continue;
      const o = nazwaLigi(l.nazwa), off = o.indexOf(l.nazwa);
      if (off >= 0 && w.tekst.slice(i - off, i - off + o.length) === o) continue;
      zleNazwy++; if (prz.length < 3) prz.push(w.tekst.slice(0, 120));
    }
  }
  prz.forEach((t) => log("  ✗ nazwa ligi:", t));
  ok(zleNazwy === 0, `nazwy lig w wiadomościach (${sE.wiadomosci.length + sL.wiadomosci.length} wiadomości): wewnętrznych nazw ${zleNazwy}`);

  log(bledy ? `✗ błędów: ${bledy}` : "✓ łatka 1.2: wszystko w porządku");
  process.exit(bledy ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
