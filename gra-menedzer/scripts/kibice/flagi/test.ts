// Kontrola prawdziwych flag kibiców: treść (filtr), kolory, układy, kształty, rezerwy, brak flag wymyślonych, determinizm.
// npx tsx scripts/kibice/flagi/test.ts [Klub;Klub…]   (bez argumentu: wszystkie kluby z danymi + przykłady)
import { readFileSync } from "fs";
import { join } from "path";
import { FLAGI_KIBICOW } from "../../../src/data/flagiKibicow";
import { kulturaTrybun, NAZWA_PEWNA } from "../../../src/engine/flagi";
import { wczytajFlagiKibicow, pierwszaDruzyna } from "../../../src/engine/flagiRealne";
import { flagiKadry } from "../../../src/engine/flagiKadry"; import { ustawKontekstReprezentacji } from "../../../src/engine/generatorNaszywek"; import { PLOTNA_KADRY } from "../../../src/data/flagiKadry";
import { SCIEZKI } from "../../../src/data/sciezki";
import { polaFlagi, kolorNapisu } from "../../../src/ui/flagaRysunek";

const ZAKAZANE = /\b(88|1488|ss|ns|white|aryan|jude|juden|żyd|zyd|jew|ciot|pedał|pedal|lgbt|antifa|acab|hwdp|1312|jeb|kurw|chuj|huj|pizd|pierdol|fuck|cwel|kutas|zabij|śmierć|smierc|kill|banderow|wołyń|smoleńsk|katyń|wyklęt|niepodleg|marsz|ojczyzn|swastyk|policj|pamięci|\[\*\]|tusk|kaczyń|sejm|islam|murzyn|cygan|honorem jest wierność|basta biała|do bitki)\b/i;
const UKLADY = new Set(["gladka", "pasy_poziom", "pasy_pion", "obszycie", "ramka", "pol_pion", "ukos", "krzyz", "szachownica", "pol_ukos", "krzyz_ukos", "pasy_dwa"]);
const KSZ = new Set(["plot", "sektorowka", "transparent", "kij"]);
const HEX = /^#[0-9a-f]{6}$/i;

(async () => {
  await wczytajFlagiKibicow();
  const bledy: string[] = [];
  const zr = JSON.parse(readFileSync(join(__dirname, "..", "flagi_zrodla.json"), "utf8")).kluby as Record<string, { t: string; zrodlo: string; odczyt: string; wyglad: string }[]>;
  const kluby = new Map<string, { miasto: string; poziom: number }>();
  for (const sc of SCIEZKI) sc.ligi.forEach((l, i) => l.kluby.forEach((k) => { const st = kluby.get(k.nazwa); if (!st || st.poziom > i + 1) kluby.set(k.nazwa, { miasto: k.miasto, poziom: i + 1 }); }));
  let flag = 0, zObr = 0;
  for (const [n, fl] of Object.entries(FLAGI_KIBICOW)) {
    if (!kluby.has(n)) bledy.push(`${n}: brak klubu w grze`);
    if (pierwszaDruzyna(n)) bledy.push(`${n}: wpis dla rezerw (mają dziedziczyć)`);
    for (const f of fl) {
      flag++;
      if (/(^|\s)(z|ze|bez) (herbem|logo|logiem|godłem|orłem|napisem|flagą|krzyżem|trupią)|\b(w barwach|sektorówka|transparent|płótno|biało-czerwona flaga|najstarsz[aą] flag|flaga (z|w|klubu))\b/i.test(f.t)) bledy.push(`${n}: opis zamiast napisu „${f.t}”`);
      for (const w of [f.g, f.d]) if (w && ZAKAZANE.test(w)) bledy.push(`${n}: treść „${w}”`);
      if (ZAKAZANE.test(f.t.replace(/\bwhite(?=[\s-]+(red|blue|green|black)\b)/gi, "biało"))) bledy.push(`${n}: treść „${f.t}”`);
      if (f.k?.some((c) => !HEX.test(c))) bledy.push(`${n}: kolor ${f.k}`);
      if (f.n && !HEX.test(f.n)) bledy.push(`${n}: kolor napisu ${f.n}`);
      if (f.u && !UKLADY.has(f.u)) bledy.push(`${n}: układ ${f.u}`);
      if (f.ks && !KSZ.has(f.ks)) bledy.push(`${n}: kształt ${f.ks}`);
      if (f.font && !["gotyk", "pedzel", "skrypt"].includes(f.font)) bledy.push(`${n}: font ${f.font}`);
      const z = zr[n]?.find((x) => x.t === f.t);
      if (!z?.zrodlo?.startsWith("http") || !z.odczyt) bledy.push(`${n}: „${f.t}” bez źródła/daty`);
      else if (z.wyglad.startsWith("odczyt ze zdj")) zObr++;
    }
    // w grze: prawdziwe flagi, żadnych wymyślonych dzielnic / fanklubów z okolicy
    const k = { nazwa: n, miasto: kluby.get(n)?.miasto ?? "", poziom: kluby.get(n)?.poziom ?? 5, renoma: 0.5 } as any;
    const kt = kulturaTrybun({ kluby: {} } as any, k), kt2 = kulturaTrybun({ kluby: {} } as any, k);
    if (JSON.stringify(kt) !== JSON.stringify(kt2)) bledy.push(`${n}: niedeterministyczne`);
    if (!kt.realne) bledy.push(`${n}: kulturaTrybun bez realne`);
    const realne = new Set(fl.map((f) => f.t));
    /* wieszamy tylko płótna odczytane ze zdjęcia */ for (const f of fl) if (f.st && !kt.flagi.some((x) => x.tekst === f.t) && kt.flagi.length < 46) bledy.push(`${n}: brak flagi „${f.t}” na płocie`);
    for (const f of kt.flagi) if (f.typ === "dzielnica" && !realne.has(f.tekst) && !f.realna) bledy.push(`${n}: wymyślona flaga dzielnicy „${f.tekst}”`);
    for (const f of kt.flagi) if (f.wyglad) { if (!polaFlagi(f.wyglad).length || !HEX.test(kolorNapisu(f.wyglad))) bledy.push(`${n}: rysunek „${f.tekst}”`); }
  }
  // rezerwy dziedziczą
  let rez = 0;
  for (const [n, k] of kluby) { const p = pierwszaDruzyna(n); if (p && FLAGI_KIBICOW[p]) { rez++; const kt = kulturaTrybun({ kluby: {} } as any, { nazwa: n, miasto: k.miasto, poziom: k.poziom, renoma: 0.5 } as any); const pz = FLAGI_KIBICOW[p].find((f) => f.st); if (pz && !kt.flagi.some((f) => f.tekst === pz.t)) bledy.push(`${n}: rezerwa nie dziedziczy flag ${p}`); } }
  console.log(`klubów z prawdziwymi flagami: ${Object.keys(FLAGI_KIBICOW).length}, flag: ${flag}, z wyglądem odczytanym ze zdjęć: ${zObr}, rezerw dziedziczących: ${rez}`);
  for (const n of (process.argv[2] ?? "").split(";").filter(Boolean)) {
    const k = kluby.get(n); const kt = kulturaTrybun({ kluby: {} } as any, { nazwa: n, miasto: k?.miasto ?? "", poziom: k?.poziom ?? 5, renoma: 0.5 } as any);
    console.log(`\n${n} (poziom ${k?.poziom}) — ${kt.mlyn}${kt.realne ? ", prawdziwe" : ""}:`);
    for (const f of kt.flagi) console.log(`  [${f.typ}] ${f.tekst}${f.wyglad ? `  ${f.wyglad.u} ${f.wyglad.k.join("/")}${f.wyglad.n ? " napis " + f.wyglad.n : ""}${f.wyglad.ks ? " " + f.wyglad.ks : ""}${f.wyglad.sym ? " +" + f.wyglad.sym : ""}` : ""}`);
  }
  // 2.2.0 FL1: nic zmyślonego — każda flaga ma źródło albo jest płótnem z nazwą klubu / flagą zgody; główna flaga grupy pierwsza na każdym meczu; licznik wg szczebla i stanu
  { const L: Record<number, { kl: number; fl: number; z: number; n: number; m: number }> = {}; let bezGl = 0; for (const [n, k] of kluby) { const kt = kulturaTrybun({ kluby: {} } as any, { nazwa: n, miasto: k.miasto, poziom: k.poziom, renoma: 0.5 } as any), w = (L[k.poziom] ??= { kl: 0, fl: 0, z: 0, n: 0, m: 0 }); w.kl++;
    for (const f of kt.flagi) { if (f.typ === "zgoda") continue; w.fl++; if (f.wyglad?.st) w.z++; else if (f.realna) { w.n++; /* poza płótnami wskazanymi przez gracza */ if (!NAZWA_PEWNA.has(f.tekst)) bledy.push(`${n}: wisi „${f.tekst}” bez zdjęcia płótna`); } else { w.m++; if (f.typ !== "klub" || ![n.toUpperCase(), (k.miasto ?? "").toUpperCase()].includes(f.tekst) && !n.toUpperCase().includes(f.tekst)) bledy.push(`${n}: napis bez źródła „${f.tekst}”`); } }
    const zz = FLAGI_KIBICOW[n]?.filter((f) => f.st) ?? [], gl = zz.find((f) => f.typ === "ekipa") ?? zz[0]; if (gl && !kt.flagi.slice(0, 8).some((f) => f.tekst === gl.t)) { bezGl++; bledy.push(`${n}: główna flaga „${gl.t}” nie wisi na każdym meczu`); }
    { const juz = new Set<string>(); for (const f of kt.flagi) { if (/\s[-–—]\s/.test(f.tekst) && f.typ !== "zgoda" && f.typ !== "klub") bledy.push(`${n}: opis zamiast napisu „${f.tekst}”`); if (!f.wyglad?.st) continue; const x = [f.tekst.toLowerCase().replace(/[^0-9a-ząćęłńóśźż]/g, ""), f.wyglad.k, f.wyglad.u, f.wyglad.font, f.wyglad.g, f.wyglad.d].join("|"); if (juz.has(x)) bledy.push(`${n}: dwa razy to samo płótno „${f.tekst}”`); juz.add(x); } }
    if (!kt.realne && kt.flagi.filter((f) => f.typ !== "zgoda").length > (k.poziom >= 9 ? 2 : 3)) bledy.push(`${n}: za dużo płócien bez źródła`); }
    console.log("szczebel: kluby / flagi / ze zdjęcia / nazwa pewna, wygląd niepewny / płótno klubu (model)"); for (const [p, w] of Object.entries(L)) console.log(`  ${p}: ${w.kl} / ${w.fl} / ${w.z} / ${w.n} / ${w.m}`); }
  // napis na płótnie bez objaśnień ze źródła: bez nawiasu i bez „skrót – rozwinięcie” (dotyczy wszystkich klubów, także flag, które nie wiszą)
  for (const [n, l] of Object.entries(FLAGI_KIBICOW)) for (const f of l) if (/[()]/.test(f.t) || /\s[-–—]\s/.test(f.t)) bledy.push(`${n}: objaśnienie w napisie „${f.t}”`);
  // napis widoczny: litery w kolorze tła (bez obwódki) nie mogą zniknąć; herb między literami stoi na przerwie między słowami (gdy napis ma kilka słów i herb wypada w środku słowa dłuższego napisu)
  { const j = (h: string) => { const v = parseInt(h.slice(1), 16); return (((v >> 16) & 255) * 0.3 + ((v >> 8) & 255) * 0.59 + (v & 255) * 0.11) / 255; }, rgb = (a: string, b: string) => { const x = parseInt(a.slice(1), 16), y = parseInt(b.slice(1), 16); return Math.max(Math.abs((x >> 16) - (y >> 16)), Math.abs(((x >> 8) & 255) - ((y >> 8) & 255)), Math.abs((x & 255) - (y & 255))); };
    for (const [n, l] of Object.entries(FLAGI_KIBICOW)) for (const f of l) { if (!f.st || !f.n || !f.k?.length) continue;
      if ((f.u === "gladka" || f.u === "ramka" || f.u === "obszycie") && !f.o && f.t && rgb(f.n, f.k[0]) < 60 && Math.abs(j(f.n) - j(f.k[0])) < 0.12) bledy.push(`${n}: napis „${f.t}” zlewa się z tłem`);
      const q = /^S(\d+)$/.exec(f.hp ?? ""), m = q ? Number(q[1]) : 0; if (m > 0 && f.t.split(" ").length > 1 && f.t.length > 12 && f.t[m] !== " " && f.t[m - 1] !== " ") bledy.push(`${n}: herb w środku słowa „${f.t.slice(0, m)}|${f.t.slice(m)}”`); } }
  // 2.2.0 FL2: flagi na meczach reprezentacji — każdy napis z danych ze zdjęć (data/flagiKadry) albo nazwa prawdziwego klubu / miasta; 60 meczów u siebie i 60 na wyjeździe bez powtórki zestawu
  { const { BARWY_KLUBOW } = await import("../../../src/data/barwy"), pula = [...kluby].map(([nazwa, k]) => ({ nazwa, miasto: k.miasto, poziom: k.poziom })), nazwy = new Set(pula.flatMap((k) => [k.nazwa.toUpperCase(), (k.miasto ?? "").toUpperCase()]).concat(Object.keys(BARWY_KLUBOW).map((n) => n.toUpperCase()))), zdj = new Set(PLOTNA_KADRY.POL.map((p) => p.t)); let mn = 99, mx = 0, nizsze = 0, zeZdj = 0, razem = 0;
    for (const rodzaj of ["stadion", "hala", "plaza", "mlodziez"] as const) { const zest = new Set<string>(); for (let i = 0; i < 60; i++) for (const gosc of [false, true]) { const l = flagiKadry({ kod: "POL", mecz: i, gosc, rodzaj, kluby: pula }), kl = l.map((f) => f.tekst).sort().join("|"); if (zest.has(kl)) bledy.push(`kadra ${rodzaj}: powtórzony zestaw ${i}`); zest.add(kl);
      if (new Set(l.map((f) => f.tekst)).size !== l.length) bledy.push(`kadra ${rodzaj} ${i}: dwa razy to samo płótno`);
      for (const f of l) { if (!zdj.has(f.tekst) && !nazwy.has(f.tekst)) bledy.push(`kadra: napis bez źródła „${f.tekst}”`); if (!nazwy.has(f.tekst) && ZAKAZANE.test(f.tekst)) bledy.push(`kadra: treść „${f.tekst}”`); if (f.wyglad?.k.some((c) => !["#ffffff", "#d01c1f"].includes(c)) && !zdj.has(f.tekst)) bledy.push(`kadra: płótno „${f.tekst}” nie jest biało-czerwone`); }
      if (rodzaj === "stadion") { mn = Math.min(mn, l.length); mx = Math.max(mx, l.length); razem += l.length; zeZdj += l.filter((f) => zdj.has(f.tekst)).length; nizsze += l.filter((f) => pula.some((k) => k.poziom >= 5 && k.nazwa.toUpperCase() === f.tekst)).length; } } }
    // droga z gry: pierwszy mecz nowej kariery (numer 0) z różnymi rywalami — inne płótna; ten sam mecz oglądany drugi raz — te same
    { const zestaw = (rywal: string, nr: number) => { const q = { kluby: {} } as any, k = { id: "p", nazwa: "Polska", miasto: "", poziom: 1, renoma: 1 } as any; ustawKontekstReprezentacji(q, { repr: "POL", kat: "A", rok: 2028, nazwa: "Grupa A", kraje: { p: "POL", r: rywal }, nrOpraw: nr } as any); return kulturaTrybun(q, k).flagi.map((f) => f.tekst).sort().join("|"); };
      const z3 = ["CZE", "GER", "AUT"].map((r) => zestaw(r, 0)); if (new Set(z3).size !== 3) bledy.push("kadra: pierwszy mecz kariery ma ten sam zestaw płócien z każdym rywalem"); if (zestaw("CZE", 0) !== z3[0]) bledy.push("kadra: ten sam mecz dostał inne płótna"); if (zestaw("CZE", 1) === z3[0]) bledy.push("kadra: rewanż z tymi samymi płótnami"); }
    for (const kod of ["ENG", "GER", "AUT", "CZE", "BRA"]) for (const f of flagiKadry({ kod, mecz: 1 })) if (f.tekst && !(PLOTNA_KADRY[kod] ?? []).some((p) => p.t === f.tekst)) bledy.push(`${kod}: napis bez źródła „${f.tekst}”`);
    if (mn < 20) bledy.push(`kadra: tylko ${mn} płócien`); if (!nizsze) bledy.push("kadra: brak klubów z niższych lig"); console.log(`kadra: ${mn}–${mx} płócien na meczu, ze zdjęć ${Math.round((zeZdj / razem) * 100)}%, nazw klubów V liga i niżej ${nizsze} w 120 zestawach`); }
  // PK37: flagi dzielnic i miejscowości odsłaniają się z czasem — tylko one; główne płótna wiszą od początku; raz odsłonięta zostaje; stary zapis bez pola — wszystkie
  { const { odslonieteFlagi } = await import("../../../src/engine/flagi"); let zCzasem = 0, najd = 0, nowych = 0;
    for (const [n, fl] of Object.entries(FLAGI_KIBICOW)) { const k = { nazwa: n, miasto: kluby.get(n)?.miasto ?? "", poziom: kluby.get(n)?.poziom ?? 5, renoma: 0.5 } as any, st = (kolejka: number, sezon = 2026) => ({ kluby: {}, sezon, kolejka, flagiOd: { sezon: 2026, kolejka: 0 } }) as any;
      const wsz = new Set(kulturaTrybun({ kluby: {} } as any, k).flagi.map((f) => f.tekst)); const duzy = kulturaTrybun({ kluby: {} } as any, k).flagi.length >= 46, kiedys = new Set<string>(), zawsze = duzy ? new Map<string, number>() : null; /* więcej płócien niż miejsca na płocie: zmieniają się co kolejkę */ let bylo = new Set<string>(); const lok = fl.filter((f) => f.st && (f.typ === "dzielnica" || f.typ === "fanklub")), s: any = st(0); let kom = 0;
      for (let t = 0; t < 160; t++) { s.sezon = 2026 + Math.floor(t / 40); s.kolejka = t % 40; const kt = kulturaTrybun(s, k), te = new Set(kt.flagi.map((f) => f.tekst));
        for (const x of te) { kiedys.add(x); zawsze?.set(x, (zawsze.get(x) ?? 0) + 1); }
        if (t === 0) { for (const x of duzy ? [] : wsz) if (!te.has(x)) { zCzasem++; if (!lok.some((f) => f.t === x)) bledy.push(`${n}: „${x}” ukryta, a to nie dzielnica ani miejscowość`); } if (lok.length && !lok.some((f) => te.has(f.t))) bledy.push(`${n}: na starcie żadnej flagi dzielnicy ani miejscowości`); if (kt.flagi.some((f) => f.nowa)) bledy.push(`${n}: nowa flaga w pierwszej kolejce`); }
        for (const x of duzy ? [] : bylo) if (!te.has(x)) bledy.push(`${n}: „${x}” zniknęła w kolejce ${t}`); for (const x of te) if (!bylo.has(x) && t) najd = Math.max(najd, t); bylo = te;
        for (const f of kt.flagi) if (f.nowa) { nowych++; if (kt.flagi.slice(0, 2 + kt.flagi.filter((x) => x.nowa).length).indexOf(f) < 0) bledy.push(`${n}: nowa flaga „${f.tekst}” poza widokiem`); }
        if (odslonieteFlagi(s, k)) kom++; }
      if (!duzy && bylo.size !== wsz.size) bledy.push(`${n}: po 4 sezonach wisi ${bylo.size} z ${wsz.size}`);
      if (duzy) { for (const f of fl) if (f.st && f.t && !kiedys.has(f.t)) bledy.push(`${n}: flaga ze zdjęcia „${f.t}” nie wisiała ani razu przez 4 sezony`); const st160 = [...zawsze!.values()].filter((x) => x === 160).length; if (st160 < 12) bledy.push(`${n}: tylko ${st160} głównych płócien wisi na każdym meczu`); console.log(`${n}: ${kiedys.size} płócien na zmianę, ${st160} zawsze`); }
      if ((s.noweFlagi?.[n] ?? []).some((x: any) => !fl.some((f) => f.t === x.tekst)) || (lok.length > 2 && lok.length * 0.4 < lok.length - 1 && !kom)) bledy.push(`${n}: komunikat o nowej fladze`); }
    if (zCzasem < 40 || !nowych) bledy.push(`odsłanianie: tylko ${zCzasem} flag`); console.log(`odsłaniane z czasem: ${zCzasem} flag, ostatnia w kolejce ${najd} od startu kariery`); }
  console.log(bledy.length ? `\nBŁĘDY (${bledy.length}):\n` + bledy.slice(0, 60).join("\n") : "\nOK — brak błędów");
  process.exit(bledy.length ? 1 : 0);
})();
