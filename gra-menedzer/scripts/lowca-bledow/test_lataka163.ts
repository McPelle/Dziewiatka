// Test łatki 1.6.3 (zgłoszenia gracza do 1.6.2 i punkty 5–8 sprzętu):
//  (0) rękawice: 100% rękawic ma znak marki (bramkarskie — marka prywatna, zimowe — producent strojów klubu); napis na rzepie
//      tylko u bramkarzy, wyłącznie imię ALBO nazwisko (wielkie litery), ~20% bez napisu (częściej w niższych ligach), stały z DNA;
//      rękawice bramkarskie kolorowe (nie domyślna czerń przy kolorowym stroju) z lateksem wnętrza i paskiem w innym kolorze.
//  (6) rękawice bramkarskie: ≥ 50 marek, ≥ 30 wyłącznie rękawicowych (spoza marek butów i producentów strojów), nazwy dalekie od
//      prawdziwych; bramkarz z umową „jedna marka” ma korki i rękawice tej samej marki (100%), oba warianty umów na górze i na dole,
//      marka rękawic niezależna od producenta strojów klubu, pary unikalne; rękawiczki zimowe — warianty w linii producenta.
//   npx tsx scripts/lowca-bledow/test_lataka163.ts
import { ubiorZawodnika, napisRzepu, rodzajRzepu, zasadaZnacznika, type StrojUbioru } from "../../src/engine/generatorUbioru";
import { MARKI, MARKI_REKAWIC, PRAWDZIWE_MARKI, rekawiceBramkarskie, rekawiceDruzyny, butyZawodnika } from "../../src/engine/generatorKorkow";
import { PRODUCENCI } from "../../src/engine/sezon";
import { migrujNazwyMarek } from "../../src/engine/migracjaMarek";
import { kompletyRozgrywek, wybierzKomplet, partnerSedziow, roznica, PROG_KONTRASTU, KOLEGIA_ZPN, MARKI_SEDZIOWSKIE, kontekstMeczu, type KontekstStroju } from "../../src/engine/generatorSedziow/stroje";
import { opcjeSedziego3d } from "../../src/ui/ubior3d";
import { umowyKlubu, producentKlubu } from "../../src/engine/generatorReklamStroju/sponsorzyKlubu";
import { znacznikiMeczu, lawkaDruzyny } from "../../src/engine/generatorUbioru/lawka";
import { butySedziego } from "../../src/engine/generatorKorkow";

let bledy = 0;
const ok = (w: boolean, opis: string) => { console.log(`${w ? "✓" : "✗"} ${opis}`); if (!w) bledy++; };
const ST: StrojUbioru[] = [
  { koszulka: "#b9a3e3", dodatek: "#ffffff", spodenki: "#b9a3e3", getry: "#b9a3e3" }, { koszulka: "#111111", dodatek: "#ff7a00", spodenki: "#111111", getry: "#111111" },
  { koszulka: "#00a651", dodatek: "#111111", spodenki: "#111111", getry: "#00a651" }, { koszulka: "#ffffff", dodatek: "#c8102e", spodenki: "#ffffff", getry: "#ffffff", producent: "Kadar" },
];
const IM = ["Łukasz", "Bartłomiej", "Kacper", "Ørjan", "José", "Mateusz"], NZ = ["Żółkiewski", "Nowak", "Grabara", "Søndergaard", "Muñoz", "Ćwik"];
// (0) rękawice
{
  let rek = 0, bezMarki = 0, br = 0, napisy = 0, zle = 0, czarne = 0, bezLateksu = 0, prodZgodny = 0, prodN = 0; const brakPoz = [0, 0], nPoz = [0, 0];
  for (let i = 0; i < 12000; i++) {
    const os = { id: `r${i}`, dna: i * 7919, imie: IM[i % 6], nazwisko: NZ[(i >> 3) % 6] }, st = ST[i % 4], poz = 1 + (i % 9);
    for (const rola of ["bramkarz", "pole"] as const) {
      const u = ubiorZawodnika(os, { temp: -8 + (i % 12), poziom: poz }, st, rola); const r = u.rekawiczki; if (!r) continue;
      rek++; if (!r.marka) bezMarki++;
      if (!r.bramkarskie) { if (r.napis) zle++; if (st.producent) { prodN++; if (r.marka === st.producent) prodZgodny++; } continue; }
      br++; if (!r.dlon || r.dlon === r.kolor) bezLateksu++; if (r.kolor === "#111111" && st.koszulka !== "#111111") czarne++;
      const g = poz <= 1 ? 0 : poz >= 5 ? 1 : -1; if (g >= 0) { nPoz[g]++; if (!r.napis) brakPoz[g]++; }
      if (r.napis) { napisy++; const rz = rodzajRzepu(os); // 1.19 C: także inicjały (z kropkami albo z numerem) — max 13 znaków
        if (rz === "imie" || rz === "nazwisko" ? r.napis !== (rz === "imie" ? os.imie : os.nazwisko).toLocaleUpperCase("pl") : !/^[\p{Lu}.\- 0-9]{2,13}$/u.test(r.napis)) zle++; }
      if (napisRzepu(os, poz) !== (r.napis ?? null)) zle++;
    }
  }
  const bez = 1 - napisy / br;
  ok(rek > 10000 && bezMarki === 0, `rękawice ze znakiem marki: ${rek - bezMarki}/${rek} (100%)`);
  ok(prodN > 0 && prodZgodny === prodN, `rękawiczki zimowe w marce producenta stroju: ${prodZgodny}/${prodN}`);
  ok(zle === 0 && bez > 0.12 && bez < 0.3, `napisy na rzepie: imię, nazwisko albo inicjały, deterministyczne (błędów ${zle}); bez napisu ${(bez * 100).toFixed(0)}% bramkarzy`);
  ok(brakPoz[1] / nPoz[1] > brakPoz[0] / nPoz[0], `bez napisu: Ekstraklasa ${(brakPoz[0] / nPoz[0] * 100).toFixed(0)}%, IV liga i niżej ${(brakPoz[1] / nPoz[1] * 100).toFixed(0)}%`);
  ok(bezLateksu === 0 && czarne / br < 0.2, `rękawice bramkarskie: lateks wnętrza inny niż wierzch (bez ${bezLateksu}), czarne przy kolorowym stroju ${(czarne / br * 100).toFixed(0)}%`);
}
// (6) rękawice bramkarskie i umowy
{
  const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").replace(/ł/g, "l").replace(/[^a-z]/g, "");
  const nB = new Set(MARKI.map((m) => norm(m.nazwa))), nP = new Set(PRODUCENCI.map(norm));
  const spec = MARKI_REKAWIC.filter((m) => m.specjalista && !nB.has(norm(m.nazwa)) && !nP.has(norm(m.nazwa)));
  const blisko = MARKI_REKAWIC.filter((m) => PRAWDZIWE_MARKI.some((p) => norm(p) === norm(m.nazwa) || (norm(p).length >= 4 && norm(m.nazwa).includes(norm(p)))));
  ok(MARKI_REKAWIC.length >= 50 && spec.length >= 30 && new Set(MARKI_REKAWIC.map((m) => m.id)).size === MARKI_REKAWIC.length && !blisko.length,
    `marki rękawic: ${MARKI_REKAWIC.length} (wyłącznie rękawicowych ${spec.length}, polskich ${MARKI_REKAWIC.filter((m) => m.pochodzenie === "PL").length})${blisko.length ? " — za blisko prawdziwych: " + blisko.map((m) => m.nazwa).join(", ") : ""}`);
  const st = { gora: [0, 0], dol: [0, 0] }; let zgodne = 0, jedna = 0; const gkAll: any[] = [];
  for (let i = 0; i < 20000; i++) {
    const p = i % 2 ? 1 : 6, o = { id: `gk${i}`, dna: i * 2654435761 >>> 0, poziom: p, bramkarz: true, wiek: 20 + (i % 15), kraj: i % 3 ? "POL" : "ESP" };
    const r = rekawiceBramkarskie(o, { sezon: 2026 }); gkAll.push(o);
    const g = p <= 1 ? st.gora : st.dol; g[r.jednaMarka ? 0 : 1]++;
    if (r.jednaMarka) { jedna++; if (butyZawodnika(o, { sezon: 2026 }).marka.id === r.marka.id) zgodne++; }
  }
  const ug = st.gora[0] / (st.gora[0] + st.gora[1]), ud = st.dol[0] / (st.dol[0] + st.dol[1]);
  ok(jedna > 0 && zgodne === jedna, `umowa „jedna marka”: korki = rękawice u ${zgodne}/${jedna} bramkarzy`);
  ok(st.gora[0] && st.gora[1] && st.dol[0] && st.dol[1] && ug >= 0.45 && ug <= 0.65 && ud < ug, `oba warianty umów: Ekstraklasa jedna marka ${(ug * 100).toFixed(0)}%, niższe ligi ${(ud * 100).toFixed(0)}%`);
  // rejestr świata (jak rejestr butów): wariant podbijany przy powtórce
  const rej = rekawiceDruzyny(gkAll, { sezon: 2026 }), ods = new Set([...rej.values()].map((r) => r.odcisk)); let zgR = 0, jR = 0;
  for (const o of gkAll) { const r = rej.get(o.id)!; if (r.jednaMarka) { jR++; if (butyZawodnika(o, { sezon: 2026 }).marka.id === r.marka.id) zgR++; } }
  ok(ods.size === gkAll.length && zgR === jR, `unikalne pary rękawic bramkarskich (rejestr świata): ${ods.size}/${gkAll.length}, umowa po wariancie ${zgR}/${jR}`);
  // niezależność od producenta strojów klubu
  let rozne = 0; for (let i = 0; i < 2000; i++) { const os = { id: `np${i}`, dna: i * 31 }; const a = ubiorZawodnika(os, { temp: 5, poziom: 1 }, { ...ST[0], producent: "Strefa" }, "bramkarz").rekawiczki?.marka, b = ubiorZawodnika(os, { temp: 5, poziom: 1 }, { ...ST[0], producent: "Kadar" }, "bramkarz").rekawiczki?.marka; if (a !== b) rozne++; }
  ok(rozne === 0, `marka rękawic bramkarza niezależna od producenta strojów klubu (różnic ${rozne})`);
  // zimowe: warianty w linii producenta — duplikaty w 25-osobowej kadrze
  let dupl = 0, kadry = 0; for (let k = 0; k < 400; k++) { const s2 = new Set<string>(); let m = 0; for (let j = 0; j < 25; j++) { const r = ubiorZawodnika({ id: `k${k}z${j}`, dna: (k * 977 + j) * 2246822519 >>> 0 }, { temp: -5, poziom: 3 }, { ...ST[3] }, "pole").rekawiczki; if (!r) continue; m++; s2.add(r.odcisk ?? ""); } dupl += m - s2.size; kadry++; }
  ok(dupl / kadry < 0.6, `rękawiczki zimowe: średnio ${(dupl / kadry).toFixed(2)} powtórzonej pary na kadrę (warianty w linii producenta)`);
}
// (7) opaska/taśma podtrzymująca ochraniacz: nad kostką 100% (opaska ~65% / taśma ~35%), pod kolanem nawyk (opaska 55–65%,
//     taśma 15–20%), kolor = getr w tym miejscu (100%)
{
  let n = 0, zlyKolor = 0, brakK = 0; const c = { ko: 0, kt: 0, no: 0, nt: 0 };
  for (let i = 0; i < 20000; i++) {
    const st = { ...ST[i % ST.length], ...(i % 5 === 0 ? { getryDol: "#123456" } : {}) };
    const ub = ubiorZawodnika({ id: `op${i}`, dna: i * 2246822519 >>> 0 }, { temp: 4 + (i % 25), poziom: 1 + (i % 9) }, st, i % 11 ? "pole" : "bramkarz");
    const op = ub.nogi?.opaski; if (!op) continue; n++;
    if (!op.kostka) { brakK++; continue; }
    if (op.kostka.kolor.toLowerCase() !== (st.getryDol ?? st.getry).toLowerCase() || (op.kolano && op.kolano.kolor.toLowerCase() !== st.getry.toLowerCase())) zlyKolor++;
    op.kostka.rodzaj === "opaska" ? c.ko++ : c.kt++;
    if (op.kolano) op.kolano.rodzaj === "opaska" ? c.no++ : c.nt++;
  }
  const P = (x: number) => x / n;
  ok(n > 19000 && brakK === 0 && zlyKolor === 0, `opaska/taśma nad kostką: ${n - brakK}/${n}, kolor ≠ getr: ${zlyKolor}`);
  ok(c.ko && c.kt && P(c.ko) >= 0.58 && P(c.ko) <= 0.72, `nad kostką: opaska ${(P(c.ko) * 100).toFixed(0)}%, taśma ${(P(c.kt) * 100).toFixed(0)}%`);
  ok(c.no === 0 && c.nt === 0, `P20c: pod kolanem nic (jeden pas na dole): opaska ${c.no}, taśma ${c.nt}`);
}
// (8) sędziowie: komplet w każdych rozgrywkach, partner techniczny organu (wieloletnia umowa), zespół w jednym kolorze i z tą
//     samą długością rękawa, getry ze stopą, lajkry tylko długie, kolor różny od obu drużyn i bramkarzy, buty ciemne i unikalne
{
  const SZ = ["ekstraklasa", "1liga", "2liga", "3liga", "4liga", "5liga", "okregowa", "A", "B", "C"] as const;
  const PU = [undefined, "polski", "woj", "superpuchar", "superpuchar-woj", "podokreg"] as const;
  const ctxs: KontekstStroju[] = [{ typ: "uefa", rozgrywki: "LM" }, { typ: "uefa", rozgrywki: "LE" }, { typ: "uefa", rozgrywki: "LK" }, { typ: "reprezentacje", organizator: "UEFA" }, { typ: "reprezentacje", organizator: "FIFA" }];
  for (const sz of SZ) for (const pu of PU) for (const zpn of KOLEGIA_ZPN) ctxs.push({ typ: "pzpn", szczebel: sz, puchar: pu, zpn });
  let brak = 0, zlyPartner = 0, starsze = 0, nisko = 0;
  for (const sezon of [2026, 2027, 2029]) for (const c of ctxs) {
    const l = kompletyRozgrywek({ ...c, sezon });
    if (!l.length || l.some((k) => !k.producent || !MARKI_SEDZIOWSKIE.includes(k.producent))) { brak++; continue; }
    for (const k of l) { const p = partnerSedziow(k.organ!, k.sezonKompletu!); if (p.marka !== k.producent || p.do - p.od < 2) zlyPartner++; }
    if (c.typ === "pzpn" && ["A", "B", "C"].includes(c.szczebel) && !c.puchar) { nisko++; if (l[0].sezonKompletu! !== sezon) starsze++; }
  }
  ok(brak === 0, `komplet sędziów w każdych rozgrywkach (Ekstraklasa–klasa C, PP, Superpuchar, puchary ZPN, UEFA, FIFA): ${ctxs.length * 3 - brak}/${ctxs.length * 3}`);
  ok(zlyPartner === 0 && starsze === 0 && nisko > 0, `marka kompletu = AKTUALNY partner organu (umowy 3–4 sezony), błędów ${zlyPartner}; klasa A–C w starszych kompletach ${starsze}/${nisko} (1:1 — bez wyjątków)`);
  const kontekstyNazw = [["Ekstraklasa", 1, undefined], ["Klasa B", 9, undefined], ["", 1, "STS Puchar Polski"], ["", 1, "Superpuchar Polski"], ["", 6, "Puchar Polski — Mazowiecki ZPN"], ["", 1, "Liga Narodów"], ["", 1, "Eliminacje Mistrzostw Świata"]] as const;
  const typy = kontekstyNazw.map(([n, p, pu]) => kontekstMeczu(n, p, pu).typ);
  ok(typy.includes("reprezentacje") && typy.filter((t) => t === "reprezentacje").length === 2, `mecze reprezentacji rozpoznane (UEFA/FIFA): ${typy.join(", ")}`);
  // kolor zespołu vs drużyny i bramkarze
  let zly = 0, prob = 0; const hue = (h: number, l: number) => { const f = (n: number) => { const k = (n + h / 30) % 12, a = 0.8 * Math.min(l, 1 - l); return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, "0"); }; return `#${f(0)}${f(8)}${f(4)}`; };
  for (let i = 0; i < 3000; i++) { const kol = [hue((i * 37) % 360, 0.45), hue((i * 91 + 120) % 360, 0.5), hue((i * 53 + 200) % 360, 0.55), hue((i * 13 + 60) % 360, 0.4)];
    const k = wybierzKomplet({ typ: "pzpn", szczebel: SZ[i % 10], sezon: 2026 }, kol); prob++; if (Math.min(...kol.map((c) => roznica(k.baza, c))) < PROG_KONTRASTU * 0.6) zly++; }
  ok(zly / prob < 0.01, `kolor sędziów różny od obu drużyn i obu bramkarzy: ${prob - zly}/${prob}`);
  // zespół: ten sam rękaw; getry ze stopą; lajkry długie; rękawiczki w marce partnera
  let rekaw = 0, skarp = 0, laj = 0, rek = 0, nRek = 0; const syg = new Set<string>(); let ciemne = 0, n = 0;
  for (let i = 0; i < 1500; i++) {
    const kit = { koszulka: "#141414", spodenki: "#111111", getry: "#111111", producent: MARKI_SEDZIOWSKIE[i % MARKI_SEDZIOWSKIE.length] }, w = { temp: -8 + (i % 30), poziom: 1 + (i % 9) } as never;
    const g = { id: `sg${i}`, dna: i * 2654435761 >>> 0 }, t = [g, { id: `sa${i}`, dna: i * 97 + 1 }, { id: `sb${i}`, dna: i * 89 + 3 }].map((o) => opcjeSedziego3d(o, w, kit, g));
    if (new Set(t.map((x) => x.dlugiRekaw)).size > 1) rekaw++;
    for (const x of t) { if (x.skarpetyStyl !== "klasyczne") skarp++; if (x.lajkry && !x.lajkryDlugie) laj++; if (x.rekawiczki) { nRek++; if (x.rekawiceMarka !== kit.producent) rek++; } if (x.dlugiRekaw && x.termo) laj++; }
    const b = butySedziego(g); syg.add(b.sygnatura); n++; if (/^#[0-2][0-9a-f][0-2][0-9a-f][0-2][0-9a-f]$/i.test(b.kolor) && b.wzor.znakKolor !== b.kolor) ciemne++;
  }
  ok(rekaw === 0 && skarp === 0 && laj === 0, `zespół sędziowski: inna długość rękawa ${rekaw}, getry cięte/antypoślizgowe ${skarp}, krótkie lajkry albo termo pod długim ${laj}`);
  ok(nRek > 0 && rek === 0, `rękawiczki zimowe sędziów w marce partnera kolegium: ${nRek - rek}/${nRek}`);
  ok(syg.size === n && ciemne === n, `buty sędziów: ciemne ze znakiem marki ${ciemne}/${n}, unikalne pary ${syg.size}/${n}`);
}
// (9) odzież klubowa: jedno źródło marki (producent z umowy), PRODUCENCI 46→50 (dopisane na końcu), umowy AI okresowe,
//     znaczniki różne od obu drużyn i sędziów, niższe ligi — mieszanka kolekcji
{
  const DAWNE = ["Kolos", "Sportivo", "Vigor", "Aero", "Pulsar", "Atleta", "Rexon", "Volt", "Kadar", "Orkan", "Rapid", "Zenit", "Primo", "Falcon", "Olimp", "Strefa", "Taurus", "Nord", "Legio", "Victor", "Arena", "Kondor", "Spark", "Furia", "Impuls", "Dynamo", "Tytan", "Grom", "Fenix", "Kometa", "Sprinter", "Maraton", "Gladiator", "Atom", "Lider", "Mistral", "Wulkan", "Huragan", "Lawina", "Szpada", "Rekin", "Wichura", "Sfera", "Kobra", "Tarcza", "Oszczep"];
  const norm = (t: string) => t.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
  const nowe = [...PRODUCENCI.slice(46, 50), PRODUCENCI[41]], blisko = nowe.filter((n) => PRAWDZIWE_MARKI.some((p) => norm(p) === norm(n) || (norm(p).length >= 4 && norm(n).includes(norm(p)))));
  ok(PRODUCENCI.length === 100 /* paczka P2: +50 */ && DAWNE.every((n, i) => PRODUCENCI[i] === n) && new Set(PRODUCENCI).size === 100 && !blisko.length, `PRODUCENCI: ${PRODUCENCI.length} (dawne 46 bez zmian i w tej samej kolejności; nowe: ${nowe.join(", ")})`);
  let zle = 0, n = 0, nN = 0, brakMarki = 0;
  for (let i = 0; i < 4000; i++) {
    const P = PRODUCENCI[i % 50], st = { ...ST[i % ST.length], producent: P }, poz = 1 + (i % 9), os = { id: `oz${i}`, dna: i * 2246822519 >>> 0 };
    const w = { temp: -6 + (i % 20), poziom: poz };
    const a = ubiorZawodnika(os, w, st, "pole"), r = ubiorZawodnika(os, w, st, "rezerwowy"), z = ubiorZawodnika(os, w, st, "rozgrzewka");
    const marki = [a.termo?.marka, a.lajkry?.marka, a.rekawiczki?.marka, z.wierzch?.marka].filter((x) => x !== undefined); n++;
    const b = ubiorZawodnika(os, w, st, "bramkarz");
    for (const x of [a.termo, a.lajkry, b.termo, b.lajkry, b.spodnieBramkarza, a.rekawiczki, r.wierzch, z.wierzch]) if (x && !(x as { marka?: string }).marka) brakMarki++;
    for (const x of [b.termo?.marka, b.lajkry?.marka, b.spodnieBramkarza?.marka]) if (x !== undefined && x !== P) zle++;
    if (marki.some((m) => m !== P)) zle++;
    if (r.wierzch) { if (poz >= 5) nN++; if (r.wierzch.marka !== P) zle++; }
    const l = lawkaDruzyny({ klubId: `k${i}`, barwy: [st.koszulka, st.dodatek], stroj: st, rywal: ST[(i + 1) % ST.length], sedziowie: ["#141414"], warunki: w, szczebel: "ekstraklasa" } as never);
    if (l.marka !== P) zle++;
  }
  ok(zle === 0 && brakMarki === 0 && nN > 0, `odzież klubowa ZAWSZE w marce aktualnego producenta z umowy (termo, lajkry, spodnie bramkarza, rękawiczki, znaczniki, kurtki ławki, sztab; także IV liga i niżej: ${nN}): błędów ${zle}/${n}, bez marki ${brakMarki}`);
  // znaczniki: różne od obu drużyn i sędziów
  let zz = 0; const SED = ["#141414", "#e6f52a", "#16b6b0", "#ff7a1a"];
  for (let i = 0; i < ST.length; i++) for (let j = 0; j < ST.length; j++) { if (i === j) continue; const sd = SED[(i + j) % 4]; const zn = znacznikiMeczu(ST[i], ST[j], [sd], undefined);
    for (const c of [zn.dom, zn.gosc]) if ([ST[i].koszulka, ST[j].koszulka, sd].some((k) => roznica(c, k) < 100)) zz++; }
  ok(zz === 0, `znaczniki różne od koszulek obu drużyn i sędziów: kolizji ${zz}`);
  // umowy AI: zmiana producenta po końcu umowy (3–5 sezonów), stała w trakcie
  let zmiany = 0, kluby = 0, zaCzesto = 0;
  for (let i = 0; i < 300; i++) { const kl = { id: `ai${i}`, nazwa: `Klub Testowy ${i}`, poziom: 1 + (i % 8) }; let prev = ""; let zm = 0;
    for (let sz = 2026; sz <= 2041; sz++) { const p = producentKlubu({ mojKlub: "x", sezon: sz } as never, kl)!; if (prev && p !== prev) zm++; prev = p; }
    kluby++; if (zm > 0) zmiany++; if (zm > 6) zaCzesto++; }
  ok(zmiany / kluby > 0.8 && zaCzesto === 0, `kluby AI zmieniają producenta po końcu umowy: ${zmiany}/${kluby} w 16 sezonach (za często: ${zaCzesto})`);
  void umowyKlubu;
}
// (10) znaczniki rozgrzewki: cały rok (nie tylko latem) — w chłodzie NA bluzie/kurtce; UEFA/FIFA i PZPN 1–4 zawsze,
//      ZPN — 2.11.1: każdy klub ma komplet (zasada 1:1)
{
  let cent = 0, nC = 0, chlod = 0, nCh = 0, upal = 0; const zpn: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0], zpnN: number[] = [0, 0, 0, 0, 0, 0, 0, 0, 0, 0];
  for (let i = 0; i < 3000; i++) {
    const poz = 1 + (i % 9), temp = -8 + (i % 38), org = i % 7 === 0 ? "UEFA" as const : poz <= 4 ? "PZPN" as const : "ZPN" as const;
    const z = zasadaZnacznika({ temp, opad: null, organizator: org, poziom: poz }, `klub${i}`);
    if (org !== "ZPN") { nC++; if (z.znacznik) cent++; } else { zpnN[poz]++; if (z.znacznik) zpn[poz]++; }
    if (z.znacznik && temp < 10) { nCh++; if (z.pod && z.pod.rodzaj !== "bluza") chlod++; }
    if (temp >= 20 && z.pod) upal++;
    if (zasadaZnacznika({ temp: 30 - temp, organizator: org, poziom: poz }, `klub${i}`).znacznik !== z.znacznik) upal++; // stałe dla klubu, niezależne od pogody
  }
  ok(cent === nC && nCh > 0 && chlod === nCh && upal === 0 && zpn.slice(5, 10).every((x, i) => x === zpnN[5 + i]) && zpn[5] > 0, `znaczniki (1:1 — każdy klub): UEFA/PZPN ${cent}/${nC}, w chłodzie na kurtce ${chlod}/${nCh}, ZPN IV liga…klasa B: ${zpn.slice(5, 10).map((x, i) => `${x}/${zpnN[5 + i]}`).join(", ")}`);
  const os = { id: "rz1", dna: 77 }, st0 = { ...ST[0], producent: "Kolos" };
  const zima = ubiorZawodnika(os, { temp: -3, organizator: "PZPN", poziom: 2 }, st0, "rozgrzewka").wierzch, lato = ubiorZawodnika(os, { temp: 26, organizator: "PZPN", poziom: 2 }, st0, "rozgrzewka").wierzch;
  ok(zima?.rodzaj === "znacznik" && zima.pod?.rodzaj === "kurtka" && zima.rekaw === "dlugi" && lato?.rodzaj === "znacznik" && !lato.pod && lato.rekaw === "brak", `ubiór rozgrzewki: zima ${zima?.rodzaj}+${zima?.pod?.rodzaj}, lato ${lato?.rodzaj}`);
}
// (11) zmiana nazwy producenta „Pumax” → „Wichura” (ten sam indeks 41) — migracja starych zapisów
{
  const zapis = { sponsorzy: [{ typ: "techniczny", nazwa: "Pumax", umowa: { branza: "odziezSportowa" } }], wiadomosci: [{ tekst: "Nowa umowa z firmą Pumax na 3 sezony." }],
    oferty: [["Pumax", 120000]], cennik: { Pumax: 5, Kolos: 3 }, klub: { producent: "Pumax", inny: "Pumaxowy" } } as Record<string, unknown>;
  const n = migrujNazwyMarek(zapis), j = JSON.stringify(zapis), n2 = migrujNazwyMarek(zapis);
  ok(PRODUCENCI[41] === "Wichura" && !PRODUCENCI.includes("Pumax") && n === 5 && n2 === 0 && !/\bPumax\b/.test(j) && j.includes("Pumaxowy") && (zapis.cennik as Record<string, number>).Wichura === 5,
    `migracja „Pumax” → „Wichura”: zmienionych ${n}, ponownie ${n2}; zapis po migracji: ${j.slice(0, 120)}…`);
}
console.log(bledy ? `✗ łatka 1.6.3: błędów ${bledy}` : "✓ łatka 1.6.3: wszystko w porządku");
process.exit(bledy ? 1 : 0);
