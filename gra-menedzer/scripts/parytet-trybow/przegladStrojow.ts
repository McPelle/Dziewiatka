// Przegląd strojów WSZYSTKICH drużyn gry (łatka 2.1.11, zgłoszenie gracza: „Podhale to przykład, takich błędów może być multum”).
// Iteruje po faktycznym rejestrze drużyn (generatorKolnierzy/rejestr.klubyKanonicznie: Ekstraklasa → klasa C we wszystkich
// województwach, rezerwy II/III, juniorzy U-19/U-17/U-15 — także CLJ, kluby UEFA) + kluby wylosowane przy nowej grze + reprezentacje
// (wszystkie federacje × kategorie A…U-15, ta sama droga co mecz 3D kadr: swiat3d → STROJE_KLUBOW/STROJE_BRAMKARZY → kity).
// Dla KAŻDEGO kompletu (3 z pola + 3 bramkarskie) w lecie, zimie i upale, dla zawodnika z pola, bramkarza, rezerwowych i rozgrzewki
// liczy ubiór TYM SAMYM generatorem co mecz 3D (ui/ubior3d.strojUbioru → engine/generatorUbioru.ubiorZawodnika) i sprawdza:
//   S01 lajkry = kolor spodenek, spodnie bramkarza = kolor spodenek, termo = kolor koszulki (zasada gracza 16.12, IFAB 4);
//   S02 taśma na getrze i widoczna skarpeta antypoślizgowa (lub taśma na niej) w kolorze getra (IFAB 4.2, UEFA 42.01c);
//   S03 komin nigdy na boisku, tylko na ławce; czapka zimowa czarna albo w kolorze koszulki; czapka z daszkiem tylko bramkarz;
//       rękawice bramkarskie tylko u bramkarza; termo nigdy pod długim rękawem (zgodnoscZPrzepisami — lista pusta);
//   S04 getry: dokładnie jeden pas (opaska albo taśma) i tylko POD ochraniaczem, płytka cała pod getrem (Przepis 4, kompletMeczowy);
//   S05 rezerwowi: kurtka/parka/bluza w chłodzie (wierzch w barwach kompletu), znacznik na rozgrzewce;
//   S06 komplety: 3+3, każdy bramkarski wyraźnie inny niż każdy z pola (PZPN IX/140 § 13 ust. 3 — ten sam próg co stroje-komplet K02);
//   S07 mecz (każda drużyna z kilkoma rywalami ze swojej ligi): dobierzStroje — drużyny się nie zlewają (albo kolizja zgłoszona
//       i rozstrzygnięta przez sędziego), bramkarze ≠ obie drużyny i ≠ siebie, sędzia ≠ wszyscy; znaczniki ≠ koszulki obu drużyn,
//       bramkarzy i sędziów; sztab (lawkaDruzyny/kolorSztabu) ≠ zawodnicy i sędziowie; czapka/rękawiczki sztabu tylko w chłodzie;
//   S08 marka (2.11.1, zasada 1:1): termo, lajkry, spodnie bramkarza, rękawiczki zimowe, kurtki/bluzy/znaczniki ławki i rozgrzewki,
//       odzież sztabu — ZAWSZE aktualny producent z umowy klubu (producentKlubu → producentOdziezy), każdy szczebel, juniorzy, kadry, UEFA.
//   S10 (2.1.14): skarpeta antypoślizgowa w marce butów z osobistej umowy (sędziowie — marka ich butów); bandaż bez marki, kolor termo.
//   2.1.12 (jeden organizm — sędziowie jak zawodnicy i sztab): w KAŻDYM meczu rejestru (seniorzy z rywalami ligowymi i w pucharach,
//   juniorzy, kluby UEFA w LM/LE/LK, kadry w meczach UEFA/FIFA; kolegia wszystkich ZPN) zespół sędziowski — główny, dwaj asystenci
//   związkowi, techniczny — w komplecie rozgrywek (kompletDlaStrojow, jak Mecz3D) i w każdej pogodzie, z ubioru TEGO SAMEGO
//   generatora (engine/generatorUbioru/sedzia.ubiorSedziego): S01–S04 jak u zawodnika, S08 marka termo/lajkr/rękawiczek = partner
//   kolegium (komplet.producent), S07 komplet ≠ obie drużyny i obaj bramkarze; do tego zasady sędziów: ta sama długość rękawa w
//   zespole, getry klasyczne ze stopą (nigdy zrolowane), bez czapki i rękawic bramkarskich (kod S09).
import { klubyKanonicznie } from "../../src/engine/generatorKolnierzy/rejestr";
import { kity, dobierzStroje, podobienstwo, roznicaKolorow, zlewaSie, zlewaSieBr, type Kit } from "../../src/ui/strojeDane";
import { strojUbioru } from "../../src/ui/ubior3d";
import { ubiorZawodnika, zgodnoscZPrzepisami, lawkaDruzyny, producentOdziezy, CZAPKA_ZIMOWA_ZAWODNIKA, type RolaUbioru, type WarunkiUbioru, type StrojUbioru } from "../../src/engine/generatorUbioru";
import { bandazOsoby } from "../../src/engine/generatorKorkow/akcesoria";
import { roznica } from "../../src/engine/generatorUbioru/wspolne";
import { zakresOchraniacza, pozycjeOpasek, uchybieniaPrzepisu4, PODPARCIE_OPASKI } from "../../src/engine/kompletMeczowy/getry";
import type { Klub } from "../../src/engine/types";
import { producentKlubu } from "../../src/engine/generatorReklamStroju/sponsorzyKlubu";
import { ubiorSedziego } from "../../src/engine/generatorUbioru/sedzia";
import type { Ubior } from "../../src/engine/generatorUbioru";
import { sedziowieMeczu, kitSedziego } from "../../src/ui/three/strojSedziego3d";
import { kontekstMeczu, KOLEGIA_ZPN, type KontekstStroju } from "../../src/engine/generatorSedziow/stroje";

export interface WynikPrzegladu { druzyn: Record<string, number>; kompletow: number; ubiorow: number; meczow: number; /** 2.1.12: mecze z kontrolą zespołu sędziowskiego, ubiory sędziów, organy (kolegia) i rozgrywki */ sedziowie: { meczow: number; ubiorow: number; organy: Set<string>; rozgrywki: Set<string> }; bledy: Record<string, string[]>; zKolizja: Set<string> }

const POGODY: [string, WarunkiUbioru][] = [["lato", { temp: 22, organizator: "PZPN", poziom: 3 }], ["zima", { temp: -5, opad: "snieg", organizator: "PZPN", poziom: 3 }], ["upal", { temp: 31, organizator: "UEFA", poziom: 1, slonceNisko: true }], ["chlod", { temp: 6, opad: "deszcz", organizator: "ZPN", poziom: 7 }]];
const ROLE_POLE: RolaUbioru[] = ["pole", "rezerwowy", "rozgrzewka"], ROLE_BR: RolaUbioru[] = ["bramkarz", "rezerwowyBramkarz"];
const lc = (x: string | null | undefined) => (x ?? "").toLowerCase();

/** Sprawdza ubiór jednej osoby w danym komplecie i warunkach; błędy → `bl`. */
function sprawdzUbior(bl: (kod: string, t: string) => void, kto: string, st: StrojUbioru, w: WarunkiUbioru, rola: RolaUbioru, osoba: { id: string; dna: number; wiek: number }, gotowy?: Ubior): void {
  const ub = gotowy ?? ubiorZawodnika(osoba, w, st, rola);
  const br = rola === "bramkarz" || rola === "rezerwowyBramkarz", lawka = rola === "rezerwowy" || rola === "rezerwowyBramkarz";
  if (ub.lajkry && lc(ub.lajkry.kolor) !== lc(st.spodenki)) bl("S01", `${kto}: lajkry ${ub.lajkry.kolor} ≠ spodenki ${st.spodenki}`);
  if (ub.spodnieBramkarza && lc(ub.spodnieBramkarza.kolor) !== lc(st.spodenki)) bl("S01", `${kto}: spodnie bramkarza ${ub.spodnieBramkarza.kolor} ≠ spodenki ${st.spodenki}`);
  if (ub.termo && lc(ub.termo.kolor) !== lc(st.koszulka)) bl("S01", `${kto}: termo ${ub.termo.kolor} ≠ koszulka ${st.koszulka}`);
  if (lc(ub.getry.kolor) !== lc(st.getry)) bl("S02", `${kto}: getry ${ub.getry.kolor} ≠ komplet ${st.getry}`);
  if (ub.getry.tasma && lc(ub.getry.tasma) !== lc(st.getry)) bl("S02", `${kto}: taśma ${ub.getry.tasma} na getrze ${st.getry}`);
  const dolGetra = lc(st.getryDol ?? st.getry);
  if (ub.skarpety.widoczne && lc(ub.skarpety.kolor) !== dolGetra) bl("S02", `${kto}: widoczna skarpeta ${ub.skarpety.kolor} ≠ getr ${dolGetra}`);
  if (ub.komin) bl("S03", `${kto}: komin na boisku`);
  if (ub.kominNaLawce && !lawka) bl("S03", `${kto}: komin poza ławką (${rola})`);
  if (ub.czapka?.rodzaj === "zimowa" && lc(ub.czapka.kolor) !== CZAPKA_ZIMOWA_ZAWODNIKA && lc(ub.czapka.kolor) !== lc(st.koszulka)) bl("S03", `${kto}: czapka zimowa ${ub.czapka.kolor}`);
  if (ub.czapka?.rodzaj === "daszek" && rola !== "bramkarz") bl("S03", `${kto}: czapka z daszkiem u ${rola}`);
  if (ub.rekawiczki?.bramkarskie && !br) bl("S03", `${kto}: rękawice bramkarskie u ${rola}`);
  if (ub.czapka && w.temp >= 30 && ub.czapka.rodzaj === "zimowa") bl("S03", `${kto}: czapka zimowa w upale`);
  for (const n of zgodnoscZPrzepisami(ub, st, w)) bl("S03", `${kto}: ${n.czesc} — ${n.opis}`);
  const nz = ub.nogi;
  if (!nz) bl("S04", `${kto}: brak getrów/ochraniaczy`);
  else {
    const z = zakresOchraniacza(nz), poz = pozycjeOpasek(nz), ks = nz.opaski.kostka, gK = ks.y + ks.szerCm / 100;
    const zr = nz.getry.wariant === "zrolowane", dol = nz.nagolenniki.rodzaj === "zKostka" && !zr ? z.do - nz.nagolenniki.wysokoscCm / 100 : z.od;
    if (nz.opaski.kolano || poz.kolano != null || nz.tasma) bl("S04", `${kto}: drugi pas nad/na ochraniaczu`);
    if (gK > dol + PODPARCIE_OPASKI + 0.001 || ks.y >= dol) bl("S04", `${kto}: pas nie pod ochraniaczem`);
    if (nz.nagolenniki.wystajeCm !== 0 || nz.nagolenniki.widoczne || z.krawedz) bl("S04", `${kto}: ochraniacz wystaje spod getra`);
    if (zr && z.do > nz.getry.gora - 0.01) bl("S04", `${kto}: płytka sięga wałka zrolowanego getra`);
    if (uchybieniaPrzepisu4(nz, st.getry, st.getryDol).length) bl("S04", `${kto}: Przepis 4 — ${uchybieniaPrzepisu4(nz, st.getry, st.getryDol).join("; ")}`);
  }
  if (lawka && w.temp < 4 && !ub.wierzch) bl("S05", `${kto}: rezerwowy bez kurtki w ${w.temp}°C`);
  if (lawka && w.temp >= 24 && ub.wierzch) bl("S05", `${kto}: rezerwowy w kurtce w upale`);
  if (rola === "rozgrzewka" && !ub.wierzch) bl("S05", `${kto}: rozgrzewka bez znacznika/bluzy`);
  // S10 (2.1.14): jedna osobista umowa na buty — skarpeta antypoślizgowa w marce butów (nie producenta strojów klubu; sędzia —
  // marka jego butów); bandaż na rękach bez marki, w kolorze warstwy termo (= kolor główny koszulki)
  if (!ub.skarpety.marka || ub.skarpety.marka !== ub.nogi?.buty.marka) bl("S10", `${kto}: skarpety w marce ${ub.skarpety.marka ?? "—"} ≠ buty ${ub.nogi?.buty.marka ?? "—"}`);
  // 2.3.0: taśma z nawyku ma własną barwę (biała, cielista, czarna), bandaż wybrany w kreatorze — kolor termo
  const kolB = ub.bandaz ? bandazOsoby(osoba)?.kolor ?? st.koszulka : "";
  if (ub.bandaz && (ub.bandaz.marka !== null || lc(ub.bandaz.kolor) !== lc(kolB))) bl("S10", `${kto}: bandaż ${ub.bandaz.kolor} / marka ${ub.bandaz.marka} (oczekiwany kolor ${kolB}, bez marki)`);
  const P = producentOdziezy(st);
  for (const [n, x] of [["termo", ub.termo], ["lajkry", ub.lajkry], ["spodnie bramkarza", ub.spodnieBramkarza], ["rękawiczki", ub.rekawiczki?.bramkarskie ? null : ub.rekawiczki], ["wierzch", ub.wierzch]] as const)
    if (x && (x as { marka?: string }).marka !== P) bl("S08", `${kto}: ${n} w marce ${(x as { marka?: string }).marka ?? "—"} ≠ producent ${P}`);
}

type StrojeDoSedziego = { dom: { pole: Kit; br: Kit }; gosc: { pole: Kit; br: Kit } };
const ROLE_SEDZIOW = ["główny", "asystent 1", "asystent 2", "techniczny"] as const;
/** 2.1.12: zespół sędziowski meczu — komplet z rozgrywek (jak Mecz3D: kompletDlaStrojow) i ubiór każdego sędziego z jednego generatora
 *  (ubiorSedziego) sprawdzony TĄ SAMĄ listą co zawodnik (sprawdzUbior: S01–S04, S08) + zasady sędziów (S09) i kontrast (S07). */
function sprawdzSedziow(bl: (kod: string, t: string) => void, m: string, st0: StrojeDoSedziego, kontekst: KontekstStroju, seed: number, licz: WynikPrzegladu["sedziowie"], pogody: [string, WarunkiUbioru][]): void {
  const wyb = sedziowieMeczu(st0, kontekst), st = wyb.stroje, k = wyb.komplet, kit = kitSedziego(k);
  // bramkarz, który zmienił koszulkę dla sędziów: nadal odmienny od obu drużyn i drugiego bramkarza
  for (const sd of wyb.zmienilBramkarz) { const b = st[sd].br; for (const x of [st.dom.pole, st.gosc.pole, st[sd === "dom" ? "gosc" : "dom"].br]) if (zlewaSieBr(b, x)) bl("S07", `${m}: zapasowa koszulka bramkarza ${b.baza} (zmiana dla sędziów) zlewa się z ${x.baza}`); }
  licz.meczow++; licz.organy.add(k.organ ?? "—"); licz.rozgrywki.add(kontekst.typ === "pzpn" ? `${kontekst.szczebel}${kontekst.puchar ? `/${kontekst.puchar}` : ""}` : kontekst.typ === "uefa" ? kontekst.rozgrywki : `repr ${kontekst.organizator}`);
  if (!k.producent) bl("S08", `${m}: komplet sędziów ${k.nazwa} bez partnera technicznego kolegium`);
  for (const [n, x] of [["gosp.", st.dom.pole], ["gości", st.gosc.pole], ["BR gosp.", st.dom.br], ["BR gości", st.gosc.br]] as const)
    if (zlewaSie(kit, x)) bl("S07", `${m}: komplet sędziów ${k.nazwa} (${k.baza}) zlewa się z ${n} ${x.baza}`);
  const su: StrojUbioru = { ...strojUbioru(kit), producent: k.producent };
  const osoby = ROLE_SEDZIOW.map((r, j) => ({ id: `sedz:${seed}:${j}`, dna: (seed * 2654435761 + j * 40503) >>> 0, wiek: 26 + ((seed + j * 7) % 22) }));
  for (const [pn, w0] of pogody) {
    const w = { ...w0, organizator: kontekst.typ === "pzpn" ? w0.organizator : "UEFA", klucz: `${m}|${pn}` } as WarunkiUbioru;
    const ubiory = osoby.map((o) => ubiorSedziego(o, w, su, osoby[0]));
    ubiory.forEach((ub, j) => {
      const kto = `${m} · sędzia ${ROLE_SEDZIOW[j]} (${k.nazwa}) · ${pn}`; licz.ubiorow++;
      sprawdzUbior(bl, kto, su, w, "pole", osoby[j], ub);
      if (ub.rekawiczki && ub.rekawiczki.marka !== k.producent) bl("S08", `${kto}: rękawiczki w marce ${ub.rekawiczki.marka} ≠ partner ${k.producent}`);
      if (ub.koszulka.rekaw !== ubiory[0].koszulka.rekaw) bl("S09", `${kto}: inna długość rękawa niż sędzia główny`);
      if (ub.skarpety.styl !== "klasyczne" || ub.getry.bezStopy || ub.skarpety.widoczne) bl("S09", `${kto}: getry sędziego nie są klasyczne ze stopą`);
      if (ub.nogi?.getry.wariant === "zrolowane") bl("S09", `${kto}: getry zrolowane`);
      if (ub.lajkry && ub.lajkry.dlugosc === "krotkie") bl("S09", `${kto}: krótkie lajkry (sędzia — wyłącznie długie)`);
      if (ub.czapka || ub.rekawiczki?.bramkarskie || ub.wierzch) bl("S09", `${kto}: czapka / rękawice bramkarskie / wierzch na boisku`);
      if (!ub.nogi?.buty.kolor) bl("S09", `${kto}: brak butów sędziego`);
    });
  }
}

/** Bramkarski wyraźnie inny niż komplet z pola (ten sam próg co stroje-komplet K02). */
const kontrastBr = (b: Kit, p: Kit) => roznicaKolorow(b.baza, p.baza) >= 60 || podobienstwo(b, p) < 0.6;

/** Pełny przegląd. `krok` > 1 — co n-ta drużyna (deterministyczny podzbiór, każdy typ drużyny), `rywali` — mecze na drużynę. */
export async function przegladStrojow(o: { krok?: number; rywali?: number; pelnyUbior?: boolean; /** [która, z ilu]: część rejestru do liczenia równolegle — razem wszystkie drużyny */ czesc?: [number, number] } = {}): Promise<WynikPrzegladu> {
  const krok = Math.max(1, o.krok ?? 1), rywali = o.rywali ?? 2;
  const bledy: Record<string, string[]> = {}; const zKolizja = new Set<string>();
  const widz = new Set<string>();
  const bl = (kod: string, t: string) => { if (widz.has(t)) return; widz.add(t); const l = (bledy[kod] ??= []); if (l.length < 4000) l.push(t); };
  const druzyn: Record<string, number> = {}; let kompletow = 0, ubiorow = 0, meczow = 0;
  const sedziowie: WynikPrzegladu["sedziowie"] = { meczow: 0, ubiorow: 0, organy: new Set(), rozgrywki: new Set() };
  // ——— rejestr drużyn: kluby (seniorzy, rezerwy, juniorzy, UEFA) + reprezentacje ———
  type D = { nazwa: string; typ: string; kategoria?: string; poziom: number; liga?: string };
  const lista: D[] = klubyKanonicznie().map((k) => ({ nazwa: k.nazwa, kategoria: k.kategoria, poziom: k.poziom, typ: k.euro ? "UEFA" : k.kategoria ? `junior ${k.kategoria}` : /\s(II|III|IV)(\s|$)/.test(k.nazwa) ? "rezerwy" : k.poziom <= 4 ? "seniorzy szczebel centralny" : "seniorzy ZPN (IV liga – klasa C)" }));
  { // kluby wylosowane przy nowej grze (spoza rejestru) — tak jak w grze: nowaGra na kilku ścieżkach
    const { nowaGra } = await import("../../src/engine/swiat"); const { SCIEZKI } = await import("../../src/data/sciezki");
    const znane = new Set(lista.map((x) => x.nazwa)); const l0 = console.log, w0 = console.warn; console.log = () => {}; console.warn = () => {};
    try { for (const sc of SCIEZKI.filter((_, i) => i % Math.max(1, Math.floor(SCIEZKI.length / 4)) === 0).slice(0, 4)) { const s = nowaGra("Przegląd", sc); for (const k of Object.values(s.kluby)) if (!znane.has(k.nazwa)) { znane.add(k.nazwa); lista.push({ nazwa: k.nazwa, poziom: k.poziom, typ: "wylosowane przy nowej grze" }); } } }
    finally { console.log = l0; console.warn = w0; }
  }
  // reprezentacje: ta sama droga co mecz 3D (swiat3d: STROJE_KLUBOW/STROJE_BRAMKARZY po nazwie kraju)
  const { krajeZ, reprezentacjaZ, kompletyZ, KATEGORIE_Z, wczytajReprezentacjeZ } = await import("../../src/engine/reprezentacjeZagraniczne");
  const { bramkarzeZ } = await import("../../src/ui/reprezentacje/strojeReprezentacji");
  const { STROJE_KLUBOW } = await import("../../src/data/stroje"); const { STROJE_BRAMKARZY } = await import("../../src/data/strojeBramkarzy");
  const { wyczyscPamiecKitow } = await import("../../src/ui/strojeDane");
  try { await (wczytajReprezentacjeZ as unknown as () => Promise<void>)?.(); } catch { /* starsze API */ }
  const kadry: { nazwa: string; kraj: string; kat: string }[] = [];
  for (const kraj of await krajeZ()) { const r = await reprezentacjaZ(kraj); if (!r) continue; for (const kat of KATEGORIE_Z) kadry.push({ nazwa: kraj, kraj, kat }); }
  // ——— przegląd drużyn ———
  const wszystkie = [...lista.map((d) => ({ ...d, kadra: undefined as undefined | { kraj: string; kat: string } })), ...kadry.map((k) => ({ nazwa: k.nazwa, typ: `reprezentacja ${k.kat}`, poziom: 0, kadra: { kraj: k.kraj, kat: k.kat } }))];
  const poLidze = new Map<number, string[]>(); for (const d of lista) if (!d.kategoria) { const l = poLidze.get(d.poziom) ?? []; l.push(d.nazwa); poLidze.set(d.poziom, l); }
  const kopiaKl = new Map<string, unknown>(), kopiaBr = new Map<string, unknown>();
  let i = -1;
  for (const d of wszystkie) {
    i++; if (i % krok) continue; if (o.czesc && i % o.czesc[1] !== o.czesc[0]) continue;
    let kt: { pole: Kit[]; bramkarz: Kit[] };
    if (d.kadra) { // jak swiat3d.przygotujMeczSwiata3D
      const r = await reprezentacjaZ(d.kadra.kraj); const pole = r ? kompletyZ(r, d.kadra.kat as never) : []; if (!pole.length) continue;
      if (!kopiaKl.has(d.nazwa)) { kopiaKl.set(d.nazwa, STROJE_KLUBOW[d.nazwa]); kopiaBr.set(d.nazwa, STROJE_BRAMKARZY[d.nazwa]); }
      STROJE_KLUBOW[d.nazwa] = pole.slice(0, 3).map((x) => ({ nazwa: x.nazwa, baza: x.baza, dodatek: x.dodatek, wzor: (["jednolity", "pasy", "rekaw"].includes(x.wzor) ? x.wzor : "jednolity") as "jednolity", spodenki: x.spodenki, getry: x.getry }));
      const br = bramkarzeZ(d.nazwa, pole, d.kadra.kat); STROJE_BRAMKARZY[d.nazwa] = br.map((x) => ({ nazwa: x.nazwa, baza: x.baza, dodatek: x.dodatek, wzor: "jednolity" as const }));
      wyczyscPamiecKitow(); kt = kity({ nazwa: d.nazwa });
    } else kt = kity({ nazwa: d.nazwa }, d.kategoria);
    druzyn[d.typ] = (druzyn[d.typ] ?? 0) + 1;
    const kto0 = `${d.nazwa}${d.kategoria ? ` ${d.kategoria}` : d.kadra ? ` (kadra ${d.kadra.kat})` : ""}`;
    if (kt.pole.length !== 3 || kt.bramkarz.length !== 3) bl("S06", `${kto0}: ${kt.pole.length}+${kt.bramkarz.length} kompletów`);
    for (const b of kt.bramkarz) for (const p of kt.pole) if (!kontrastBr(b, p) && !(b.prawdziwy && p.prawdziwy)) bl("S06", `${kto0}: ${b.nazwa} (${b.baza}) ≈ ${p.nazwa} (${p.baza})`);
    // ubiór: każdy komplet, każda pogoda, role; osoba zmienia się z drużyną i kompletem (różne DNA w całym rejestrze)
    const komplety: [Kit, RolaUbioru[]][] = [...kt.pole.map((k) => [k, ROLE_POLE] as [Kit, RolaUbioru[]]), ...kt.bramkarz.map((k) => [k, ROLE_BR] as [Kit, RolaUbioru[]])];
    komplety.forEach(([k, role], ki) => {
      kompletow++;
      const st = { ...strojUbioru(k), producent: d.kadra ? undefined : producentKlubu(null, { id: d.nazwa, nazwa: d.nazwa, poziom: d.poziom }) };
      const pogody = o.pelnyUbior === false ? [POGODY[(i + ki) % POGODY.length]] : POGODY;
      for (const [pn, w] of pogody) for (const rola of role) {
        const osoba = { id: `prz:${i}:${ki}:${rola}`, dna: (i * 7919 + ki * 104729 + rola.length * 31) >>> 0, wiek: d.kategoria === "U15" ? 14 : d.kategoria === "U17" ? 16 : d.kategoria === "U19" ? 18 : [19, 24, 29, 33][(i + ki) % 4] };
        sprawdzUbior(bl, `${kto0} · ${k.nazwa} · ${pn} · ${rola}`, st, { ...w, klucz: `${d.nazwa}|${pn}` }, rola, osoba); ubiorow++;
      }
    });
    // ——— 2.1.12: sędziowie w meczach juniorów, klubów UEFA i kadr (komplet domowy vs wyjazdowy + bramkarze; rozgrywki drużyny) ———
    const pogS = o.pelnyUbior === false ? [POGODY[i % POGODY.length]] : POGODY;
    if (d.kategoria || d.kadra || d.typ === "UEFA") {
      // komplet domowy przeciw wyjazdowemu, bramkarze dobrani jak w dobierzStroje (koszulka odmienna od obu drużyn i drugiego bramkarza)
      const pD = kt.pole[0], pG = kt.pole[1] ?? kt.pole[0], wolny = (inne: Kit[]) => kt.bramkarz.find((b) => !inne.some((x) => zlewaSieBr(b, x))) ?? kt.bramkarz[0];
      const bD = wolny([pD, pG]), stS: StrojeDoSedziego = { dom: { pole: pD, br: bD }, gosc: { pole: pG, br: wolny([pD, pG, bD]) } };
      const ktx: KontekstStroju = d.kadra ? { typ: "reprezentacje", organizator: i % 2 ? "FIFA" : "UEFA" } : d.typ === "UEFA" ? { typ: "uefa", rozgrywki: (["LM", "LE", "LK"] as const)[i % 3] } : kontekstMeczu("", d.poziom, undefined, false, KOLEGIA_ZPN[i % KOLEGIA_ZPN.length], 2026);
      sprawdzSedziow(bl, `${kto0} (mecz ${ktx.typ === "pzpn" ? "ligi juniorów" : ktx.typ === "uefa" ? ktx.rozgrywki : "reprezentacji"})`, stS, ktx, i, sedziowie, pogS);
    }
    // ——— mecze z rywalami z tej samej ligi (kluby polskie, seniorzy i rezerwy; kadry — z kolejnymi krajami) ———
    if (d.kategoria || rywali <= 0) continue;
    const pula = d.kadra ? null : poLidze.get(d.poziom) ?? [];
    for (let r = 1; r <= rywali; r++) {
      let gosc: string;
      if (pula) { const j = pula.indexOf(d.nazwa); if (pula.length < 2) break; gosc = pula[(j + r * 7) % pula.length]; if (gosc === d.nazwa) continue; }
      else break; // kadry: kontrast w meczu sprawdza strojeMeczuZ / kompletNaMecz (sekcja wyżej) — tu tylko komplety
      const st = dobierzStroje({ nazwa: d.nazwa } as Klub, { nazwa: gosc } as Klub, "dom"); meczow++;
      const m = `${d.nazwa} – ${gosc}`;
      if (st.kolizja) zKolizja.add(m);
      if (!st.kolizja && zlewaSie(st.dom.pole, st.gosc.pole)) bl("S07", `${m}: drużyny się zlewają (${st.dom.pole.baza} / ${st.gosc.pole.baza})`);
      for (const [n, b] of [["BR gosp.", st.dom.br], ["BR gości", st.gosc.br]] as const) for (const p of [st.dom.pole, st.gosc.pole]) if (zlewaSieBr(b, p)) bl("S07", `${m}: ${n} ${b.baza} zlewa się z ${p.baza}`);
      if (zlewaSieBr(st.gosc.br, st.dom.br)) bl("S07", `${m}: bramkarze ${st.dom.br.baza} / ${st.gosc.br.baza}`);
      for (const x of [st.dom.pole, st.gosc.pole, st.dom.br, st.gosc.br]) if (zlewaSie(st.sedzia, x)) bl("S07", `${m}: sędzia ${st.sedzia.baza} zlewa się z ${x.baza}`);
      // 2.1.12: zespół sędziowski — liga (kolegium ZPN wg drużyny), co drugi mecz puchar (Puchar Polski / puchar ZPN)
      sprawdzSedziow(bl, m, st, kontekstMeczu("", d.poziom, r % 2 ? undefined : d.poziom <= 4 ? "Puchar Polski" : "Puchar Wojewódzki ZPN", false, KOLEGIA_ZPN[(i + r) % KOLEGIA_ZPN.length], 2026), i * 31 + r, sedziowie, pogS);
      // ławka: znaczniki i sztab obu drużyn (ta sama funkcja co mecz 3D — lawkaDruzyny)
      const sd = { ...strojUbioru(st.dom.pole), producent: producentKlubu(null, { id: d.nazwa, nazwa: d.nazwa, poziom: d.poziom }) }, sg = { ...strojUbioru(st.gosc.pole), producent: producentKlubu(null, { id: gosc, nazwa: gosc, poziom: d.poziom }) };
      for (const [strona, kl, mojS, rywS] of [["dom", d.nazwa, sd, sg], ["gosc", gosc, sg, sd]] as const) {
        for (const [pn, w] of [POGODY[0], POGODY[1]]) {
          const lw = lawkaDruzyny({ klubId: kl, barwy: [mojS.koszulka, mojS.dodatek], stroj: mojS, rywal: rywS, sedziowie: [st.sedzia.baza], bramkarze: [st.dom.br.baza, st.gosc.br.baza], warunki: { ...w, klucz: m }, szczebel: d.poziom <= 1 ? "ekstraklasa" : d.poziom <= 4 ? ["", "1liga", "2liga", "3liga"][d.poziom - 1] || "3liga" : "zpn", uSiebie: strona === "dom" });
          if (lw.marka !== producentOdziezy(mojS)) bl("S08", `${m} (${strona}): odzież ławki/sztabu w marce ${lw.marka} ≠ producent ${producentOdziezy(mojS)}`);
          const widac = [sd.koszulka, sg.koszulka, st.dom.br.baza, st.gosc.br.baza, st.sedzia.baza];
          const zn = Math.min(...widac.map((x) => roznica(lw.znacznik, x)));
          if (zn < 90) bl("S07", `${m} (${strona}): znacznik ${lw.znacznik} za bliski stroju na boisku (różnica ${zn})`);
          const ks = Math.min(...widac.map((x) => roznica(lw.kolorSztabu.kolor, x)));
          // 2.2.0: ciemna odzież klubowa (granat, grafit, ciemny odcień barwy) wystarczy wyraźnie inna od koszulki własnej drużyny (≥ 140) i co najmniej o odcień od reszty (≥ 55) —
          // wymóg 120 od wszystkich ubierał sztaby w róż i błękit, gdy rywal albo sędzia grał w czerni
          if (ks < 120 && !(roznica(lw.kolorSztabu.kolor, mojS.koszulka) >= 140 && ks >= 55)) bl("S07", `${m} (${strona}): sztab ${lw.kolorSztabu.kolor} za bliski stroju na boisku (różnica ${ks})`);
          for (const os of lw.sztab) {
            const u = os.ubior;
            if (w.temp >= 20 && (u.czapka === "zimowa" || u.rekawiczki || u.szalik)) bl("S07", `${m} (${strona}): ${os.rola} w czapce/rękawiczkach/szaliku w ${w.temp}°C`);
            if (u.gora === "garnitur" && os.rola !== "trener") bl("S07", `${m} (${strona}): garnitur u ${os.rola}`);
            if ((u.gora === "kamizelkaMedyczna" || u.gora === "kurtkaMedyczna") && !u.napis) bl("S07", `${m} (${strona}): odzież medyczna bez napisu`);
          }
          ubiorow += lw.sztab.length;
        }
      }
    }
  }
  // przywrócenie danych po kadrach (test nie zostawia śladów w procesie)
  for (const [n, v] of kopiaKl) { if (v === undefined) delete STROJE_KLUBOW[n]; else STROJE_KLUBOW[n] = v as never; }
  for (const [n, v] of kopiaBr) { if (v === undefined) delete STROJE_BRAMKARZY[n]; else STROJE_BRAMKARZY[n] = v as never; }
  wyczyscPamiecKitow();
  return { druzyn, kompletow, ubiorow, meczow, sedziowie, bledy, zKolizja };
}

/** Cały rejestr w kilku procesach naraz (2.2.0: jeden proces nie mieścił się w godzinie); suma jak z jednego przebiegu, żadna drużyna nie odpada. */
export async function przegladRownolegle(czesci: number, o: { krok?: number; rywali?: number } = {}): Promise<WynikPrzegladu> {
  const { spawn } = await import("node:child_process"), fs = await import("node:fs"), os = await import("node:os"), path = await import("node:path"), kat = fs.mkdtempSync(path.join(os.tmpdir(), "przeglad-"));
  try {
    const L = await Promise.all(Array.from({ length: czesci }, (_, c) => new Promise<Omit<WynikPrzegladu, "sedziowie" | "zKolizja"> & { sedziowie: { meczow: number; ubiorow: number; organy: string[]; rozgrywki: string[] }; zKolizja: string[] }>((tak, nie) => {
      const plik = path.join(kat, `${c}.json`), p = spawn("npx", ["tsx", "scripts/parytet-trybow/przegladStrojow.ts", "--krok", String(o.krok ?? 1), "--rywali", String(o.rywali ?? 2), "--czesc", String(c), "--z", String(czesci)], { env: { ...process.env, PRZEGLAD_JSON: plik }, stdio: ["ignore", "ignore", "pipe"] }); let err = ""; p.stderr.on("data", (d) => { err = (err + d).slice(-2000); });
      p.on("error", nie); p.on("close", () => { if (fs.existsSync(plik)) tak(JSON.parse(fs.readFileSync(plik, "utf8"))); else nie(new Error(`przegląd strojów, część ${c + 1}/${czesci}: brak wyniku\n${err}`)); }); })));
    const w: WynikPrzegladu = { druzyn: {}, kompletow: 0, ubiorow: 0, meczow: 0, sedziowie: { meczow: 0, ubiorow: 0, organy: new Set(), rozgrywki: new Set() }, bledy: {}, zKolizja: new Set() };
    for (const x of L) { for (const [t, n] of Object.entries(x.druzyn)) w.druzyn[t] = (w.druzyn[t] ?? 0) + n; w.kompletow += x.kompletow; w.ubiorow += x.ubiorow; w.meczow += x.meczow; w.sedziowie.meczow += x.sedziowie.meczow; w.sedziowie.ubiorow += x.sedziowie.ubiorow; for (const q of x.sedziowie.organy) w.sedziowie.organy.add(q); for (const q of x.sedziowie.rozgrywki) w.sedziowie.rozgrywki.add(q); for (const [k, l] of Object.entries(x.bledy)) (w.bledy[k] ??= []).push(...l); for (const q of x.zKolizja) w.zKolizja.add(q); }
    return w;
  } finally { fs.rmSync(kat, { recursive: true, force: true }); }
}

// uruchomienie samodzielne: npx tsx scripts/parytet-trybow/przegladStrojow.ts [--krok N] [--rywali N]
if (process.argv[1]?.endsWith("przegladStrojow.ts")) {
  const a = process.argv.slice(2), arg = (n: string, dd: number) => { const j = a.indexOf(n); return j >= 0 ? Number(a[j + 1]) : dd; };
  void (async () => {
    const t0 = Date.now();
    const w = await przegladStrojow({ krok: arg("--krok", 1), rywali: arg("--rywali", 2), ...(arg("--z", 0) > 1 ? { czesc: [arg("--czesc", 0), arg("--z", 1)] as [number, number] } : {}) });
    if (process.env.PRZEGLAD_JSON) { (await import("node:fs")).writeFileSync(process.env.PRZEGLAD_JSON, JSON.stringify({ ...w, zKolizja: [...w.zKolizja], sedziowie: { ...w.sedziowie, organy: [...w.sedziowie.organy], rozgrywki: [...w.sedziowie.rozgrywki] } })); process.exit(0); }
    console.log(`drużyn: ${Object.values(w.druzyn).reduce((x, y) => x + y, 0)}`); for (const [t, n] of Object.entries(w.druzyn)) console.log(`  ${t}: ${n}`);
    console.log(`kompletów: ${w.kompletow}, ubiorów: ${w.ubiorow}, meczów: ${w.meczow} (kolizje rozstrzygnięte przez sędziego: ${w.zKolizja.size}), ${((Date.now() - t0) / 1000).toFixed(0)} s`);
    console.log(`sędziowie: ${w.sedziowie.meczow} meczów, ${w.sedziowie.ubiorow} ubiorów, kolegia ${w.sedziowie.organy.size} (${[...w.sedziowie.organy].join(", ")}), rozgrywki ${[...w.sedziowie.rozgrywki].sort().join(", ")}`);
    let n = 0; for (const [k, l] of Object.entries(w.bledy)) { n += l.length; console.log(`✗ ${k}: ${l.length}`); for (const t of l.slice(0, 12)) console.log(`    ${t}`); }
    console.log(n ? `✗ błędów: ${n}` : "✓ bez błędów"); process.exit(n ? 1 : 0);
  })();
}
