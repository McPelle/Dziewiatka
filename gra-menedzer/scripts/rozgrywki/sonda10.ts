// [rozgrywki] Sonda 10 sezonów (d): spójność tabel, terminarzy i kartek — cel 0 anomalii.
// Kariera menedżera „Dalej” dzień po dniu przez N sezonów (zwolnienie → przejęcie wolnego klubu). Sprawdza:
//  • DZIEŃ PO DNIU (każdy nowy wynik ligowy): para z terminarza tej kolejki (albo walkower za klub wycofany), bez duplikatu;
//    kartki z protokołu (Wynik.zdarzenia — mecze gracza, Wynik.zt — mecze tła) = przyrost Zawodnik.kartki; zawodnik
//    zawieszony przed meczem nie występuje w protokole (zdarzenia, składy XI/ławka); pauzy: odbyta pauza −1 tylko w meczu
//    rozegranym przez klub, kumulacja żółtych 4./8. → 1 mecz, 12./16. → 2 (RD PZPN art. 58 § 1 — PAUZA_ZA_NAPOMNIENIA),
//    czerwona ≥ 1 mecz; inne zmiany pauz tylko z orzeczeniem Wydziału Dyscypliny (generatorDyscypliny) albo sankcją spoza boiska
//    z komunikatem. Mecz po meczu (zaległy + kolejka, dogranie kilku kolejek jednego dnia). Kartki meczu zweryfikowanego
//    walkowerem zostają w rejestrze; występ w drugim zespole klubu (rezerwy) liczy się do tego samego rejestru zawodnika
//    (model gry: jeden licznik żółtych i jedna pauza we wszystkich ligach).
//  • NA KONIEC SEZONU (każda liga ścieżki): terminarz kompletny (każda para dom/wyjazd raz, klub najwyżej raz w kolejce,
//    2·(n−1) kolejek albo 2·n przy nieparzystej liczbie drużyn — z pauzami; klub wycofany — przycięty od kolejki wycofania),
//    wyniki = terminarz (walkowery, anulowane wyniki klubu wycofanego), brak zaległych meczów (s.zalegle), tabela: punkty
//    3/1/0 (− kara punktowa), bramki strzelone = stracone w sumie ligi, liczba meczów klubu, brak klubów spoza ligi.
//  • MIĘDZY SEZONAMI: brak klubu w dwóch ligach / dwa razy w lidze, liczebność lig (EK–IV liga stała, niżej ±2), awanse
//    i spadki ze stref (strefyTabeli + baraże; poza strefą — tylko z przyczyną w rejestrze AWANSE_SPOZA_STREFY albo wycofanie).
//   npx tsx scripts/rozgrywki/sonda10.ts [--sezony 10] [--ziarno 2026] [--sciezka krakow-i] [--poziom 6]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
import type { Liga, StanGry, Wynik, Zdarzenie } from "../../src/engine/types";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };

async function main() {
  const { nowaGra, tabelaLigi } = await import("../../src/engine/swiat");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { rozpocznijKariere, nowySezon, przejmijKlub, wolneKlubyDlaZwolnionego, strefyTabeli } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { rozkodujZdarzenia } = await import("../../src/engine/zdarzeniaKompakt");
  const { PAUZA_ZA_NAPOMNIENIA } = await import("../../src/engine/generatorDyscypliny/przepisy");
  const { stanDyscypliny } = await import("../../src/engine/generatorDyscypliny");
  const { AWANSE_SPOZA_STREFY } = await import("../../src/engine/generatorAwansowSpadkow/awanseSpozaStrefy");
  const { SLAD_GRANIC, wyzszeZespoly } = await import("../../src/engine/generatorAwansowSpadkow/prognoza");
  SLAD_GRANIC.wlaczony = true; // ślad rozliczenia granic (liczba spadkowiczów po barażach i spadkach zależnych)
  const N = Number(arg("--sezony", "10"));
  ustawZiarno(Number(arg("--ziarno", "2026")));
  const s: StanGry = nowaGra("Sonda", SCIEZKI.find((x) => x.id === arg("--sciezka", "krakow-i"))!);
  const kl = Object.values(s.kluby).find((k) => k.poziom === Number(arg("--poziom", "6")) && !k.rezerwaDla && !k.pozaPiramida)!; rozpocznijKariere(s, kl.id);
  const anomalie: string[] = []; const licz: Record<string, number> = {};
  const A = (sezon: number, liga: string, opis: string, kat: string) => { licz[kat] = (licz[kat] ?? 0) + 1; if (licz[kat] <= 25) anomalie.push(`${sezon}/${(sezon + 1) % 100} | ${liga} | ${opis}`); };
  const rozmiar0 = s.ligi.map((l) => l.kluby.length);
  const stat = { wyniki: 0, kartkiZ: 0, kartkiC: 0, pauzyKumulacja: 0, pauzyOdbyte: 0, zawieszeniSprawdzeni: 0, walkowery: 0, anulowane: 0, wieleKadr: 0, sankcjePozaBoiskiem: 0 };
  const zalegleS = (s as StanGry & { zalegle?: { sezon: number; liga: string; kolejka: number; dom: string; gosc: string }[] });

  /** Żółte/czerwone zawodnika w protokole meczu (jedna reguła dla zapisu pełnego i krótkiego): druga żółta zapisana bywa jako
   *  „żółta + czerwona” (pierwsza żółta + czerwień za drugą — silnik dolicza 2 do rejestru) albo „żółta + żółta + czerwona”. */
  const kartkiProtokolu = (zd: Zdarzenie[], pelny: boolean) => {
    const m = new Map<string, { z: number; c: number; druga: boolean; zap: number }>();
    for (const e of zd) {
      if (!e.zawodnikId) continue;
      const x = m.get(e.zawodnikId) ?? { z: 0, c: 0, druga: false, zap: 0 }; m.set(e.zawodnikId, x);
      if (e.typ === "zolta") x.z++; else if (e.typ === "czerwona") { x.c++; if (/druga żółta/.test(e.opis)) x.druga = true; } else if (e.typ === "zawieszenie") x.zap++;
    }
    const out = new Map<string, { zolte: number; czerw: boolean; druga: boolean }>();
    // pełny zapis (mecz gracza): czerwona za drugą żółtą ma opis „druga żółta”; zapis krótki (zt) bez opisów — żółta + czerwona
    // tego samego zawodnika to druga żółta (w modelu kolejki bezpośrednia czerwona wyklucza żółtą w tym samym meczu)
    for (const [id, x] of m) { const druga = pelny ? x.druga : x.c > 0 && x.z >= 1; out.set(id, { zolte: druga && x.z === 1 ? 2 : x.z, czerw: x.c > 0, druga }); }
    return out;
  };
  const zdarzeniaWyniku = (w: Wynik): Zdarzenie[] => w.zdarzenia ?? (w.zt ? rozkodujZdarzenia(w.zt, w.dom, w.gosc) : []);

  const widziane = new Set<Wynik>();
  const znaneOrz = new Set<string>(stanDyscypliny(s).orzeczenia.map((o) => o.id));
  for (const l of s.ligi) for (const k of l.wyniki) for (const w of k ?? []) widziane.add(w);

  for (let sez = 0; sez < N; sez++) {
    const sezon = s.sezon;
    const walkoweryWycof = new Set<string>(); // pary walkowerów za klub wycofany (poza przyciętym terminarzem)
    for (let d = 0; d < 800 && !s.koniecSezonu; d++) {
      // migawka przed dniem: kartki i pauza każdego zawodnika klubów lig ścieżki
      // (zawodnik bywa w kadrach dwóch klubów naraz — np. wypożyczenie / drugi zespół: pauzę odbywa w meczu któregokolwiek z nich,
      //  bo silnik liczy „zawieszonych przed kolejką” z list kadr klubów kolejki)
      const przed = new Map<string, { k: number; z: number; klub: string; kluby: Set<string> }>();
      for (const l of s.ligi) for (const kid of l.kluby) for (const id of s.kluby[kid]?.zawodnicy ?? []) { const z = s.zawodnicy[id]; if (!z) continue;
        const p = przed.get(id); if (p) { p.kluby.add(kid); if (z.klubId === kid) p.klub = kid; } else przed.set(id, { k: z.kartki, z: z.zawieszenie, klub: kid, kluby: new Set([kid]) }); }
      for (const p of przed.values()) if (p.kluby.size > 1) stat.wieleKadr++;
      const terminarzPrzed = new Map<string, string[]>(); // liga → pary „r|dom|gość” (przed dniem — wycofanie przycina terminarz)
      for (const l of s.ligi) terminarzPrzed.set(l.nazwa, l.terminarz.flatMap((k, r) => k.map(([a, b]) => `${r}|${a}|${b}`)));
      // przejęcie klubu PO migawce dnia: wyrównanie kalendarza do ligi nowego klubu (dzien.ts → wyrownajKalendarzPoZmianieKlubu)
      // rozgrywa kolejki, które w jej terminarzu odbyły się przed dniem przejęcia (zagrajKolejke) — to mecze tego dnia sondy
      // (dotąd przejęcie szło przed migawką: kartki i pauzy z tych meczów były już w „przed”, a wyniki liczone jako nowe)
      if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s)[0]; if (w) przejmijKlub(s, w); else { A(sezon, "—", "zwolniony bez wolnego klubu", "kariera"); break; } }
      dalejDzien(s);
      const D = stanDyscypliny(s); const noweOrz = D.orzeczenia.filter((o) => !znaneOrz.has(o.id)); for (const o of noweOrz) znaneOrz.add(o.id);
      const orzOsoby = new Map<string, typeof noweOrz>(); for (const o of noweOrz) if (o.osobaId) orzOsoby.set(o.osobaId, [...(orzOsoby.get(o.osobaId) ?? []), o]);
      // nowe wyniki dnia (kolejka, zaległy, dogranie dłuższej ligi — kilka kolejek jednego dnia)
      type MeczDnia = { r: number; w: Wynik; l: Liga; kartki: ReturnType<typeof kartkiProtokolu>; wystapili: Set<string> };
      const meczeKlubu = new Map<string, MeczDnia[]>(), meczeZawodnika = new Map<string, MeczDnia[]>();
      for (const l of s.ligi) {
        const tp = new Set(terminarzPrzed.get(l.nazwa));
        l.wyniki.forEach((kol, r) => { for (const w of kol ?? []) {
          if (widziane.has(w)) continue; widziane.add(w); stat.wyniki++;
          const para = `${r}|${w.dom}|${w.gosc}`;
          if (!tp.has(para) && !l.terminarz[r]?.some(([a, b]) => a === w.dom && b === w.gosc)) {
            const wyc = s.kluby[w.dom]?.wycofanaZRozgrywek === sezon || s.kluby[w.gosc]?.wycofanaZRozgrywek === sezon;
            if (wyc && w.walkower) walkoweryWycof.add(para); else A(sezon, l.nazwa, `wynik spoza terminarza: kolejka ${r + 1} ${s.kluby[w.dom]?.nazwa ?? w.dom} – ${s.kluby[w.gosc]?.nazwa ?? w.gosc}${w.walkower ? " (walkower)" : ""}`, "terminarz-wynik");
          }
          // walkower: wynik zweryfikowany przy zielonym stoliku — kartki z meczu rozegranego na boisku (zt) zostają w rejestrze
          // (RD PZPN), a pauza liczy się jako odbyta w meczu kolejki (silnik: para z terminarza kolejki)
          if (w.walkower) stat.walkowery++;
          const zd = zdarzeniaWyniku(w);
          const wystapili = new Set<string>();
          for (const e of zd) if (e.zawodnikId && e.typ !== "zawieszenie" && e.typ !== "var" && e.typ !== "przepis") wystapili.add(e.zawodnikId);
          for (const e of zd) if (e.typ === "zmiana" && e.za) wystapili.add(e.za);
          for (const id of [...(w.sklady?.dom.xi ?? []), ...(w.sklady?.gosc.xi ?? [])]) wystapili.add(id);
          const m: MeczDnia = { r, w, l, kartki: kartkiProtokolu(zd, !!w.zdarzenia), wystapili };
          for (const x of m.kartki.values()) { stat.kartkiZ += x.zolte; stat.kartkiC += x.czerw ? 1 : 0; }
          for (const k of [w.dom, w.gosc]) meczeKlubu.set(k, [...(meczeKlubu.get(k) ?? []), m]);
          for (const id of m.wystapili) meczeZawodnika.set(id, [...(meczeZawodnika.get(id) ?? []), m]); // także w drugim zespole klubu (rezerwy)
        } });
      }
      for (const ms of meczeKlubu.values()) ms.sort((a, b) => a.r - b.r);
      // kartki i pauzy: licznik zawodnika vs protokoły dnia — mecz po meczu (pauza odbyta w meczu klubu, potem nowe kary)
      for (const [id, p] of przed) {
        const z = s.zawodnicy[id]; if (!z) continue;
        // mecze klubu + występy w innym zespole klubu (rezerwy / pierwszy zespół): gra liczy jeden rejestr żółtych i jedną pauzę
        // zawodnika we wszystkich ligach (uproszczenie modelu — RD PZPN: kary w rozgrywkach, w których je nałożono)
        // transfer w ciągu dnia: pauzę odbywa w meczu klubu, w którego kadrze był w chwili kolejki — sprawdzamy oba warianty
        // zwolniony w ciągu dnia (klub null — rynek, kontrakty, przepisy kadrowe w dalejDzien PRZED kolejką): jeśli odszedł przed
        // migawką pauz silnika (zagrajKolejke → zawieszeniPrzed), nie był zawodnikiem klubu w chwili meczu i pauza przechodzi
        // nieodbyta (RD PZPN — kara czeka na mecz nowego klubu); zwolniony po meczu — odbyta. Dopuszczamy oba warianty.
        const warianty = [p.kluby, ...(z.klubId && !p.kluby.has(z.klubId) ? [new Set([z.klubId])] : []), ...(!z.klubId ? [new Set<string>()] : [])];
        const lg = s.ligi.find((l) => l.kluby.includes(p.klub))?.nazwa ?? p.klub;
        const opisM = (m: MeczDnia) => `${m.r + 1}. kolejka ${s.kluby[m.w.dom]?.nazwa} – ${s.kluby[m.w.gosc]?.nazwa}${m.w.walkower ? " (walkower)" : ""}${m.w.zdarzenia ? " (mecz gracza)" : ""}`;
        const symuluj = (kluby: Set<string>, licz: boolean) => {
          const ms = [...new Set([...[...kluby].flatMap((k) => meczeKlubu.get(k) ?? []), ...(meczeZawodnika.get(id) ?? [])])].sort((a, b) => a.r - b.r);
          let lo = p.z, hi = p.z, k = p.k, zolte = 0, niepewne = false; const tok: string[] = [], bl: [string, string][] = [];
          for (const m of ms) {
            const x = m.kartki.get(id);
            const swoj = kluby.has(m.w.dom) || kluby.has(m.w.gosc);
            if (!swoj) { if (lo > 0 && m.wystapili.has(id)) bl.push([m.l.nazwa, `zawieszony ${s.kluby[p.klub]?.nazwa}/${id} (pauza ${lo}) zagrał w innym zespole: ${opisM(m)}`]); }
            else if (lo > 0) { // pauzuje w tym meczu
              if (licz) { stat.zawieszeniSprawdzeni++; stat.pauzyOdbyte++; }
              if (m.wystapili.has(id)) bl.push([m.l.nazwa, `zawieszony ${s.kluby[p.klub]?.nazwa}/${id} (pauza ${lo}) w protokole: ${opisM(m)}`]);
              lo--; hi--; tok.push(`${m.r + 1}: odbyta`);
            } else if (hi > 0) { niepewne = true; tok.push(`${m.r + 1}: pauza niepewna`); } // czerwona z widełkami (1–5) przed kolejnym meczem tego samego dnia — bez ścisłej kontroli
            if (!x) continue;
            zolte += x.zolte;
            if (lo === 0 && hi === 0 || niepewne) { let kum = 0; for (let n = k + 1; n <= k + x.zolte; n++) kum += PAUZA_ZA_NAPOMNIENIA.pauza(n); if (kum && licz) stat.pauzyKumulacja++;
              lo += kum + (x.czerw ? 1 : 0); hi += kum + (x.czerw ? (x.druga ? 1 : 5) : 0);
              tok.push(`${m.r + 1}: żółte ${k}→${k + x.zolte}${kum ? `, kumulacja ${kum}` : ""}${x.czerw ? `, czerwona${x.druga ? " (druga żółta)" : ""}` : ""}`); }
            k += x.zolte;
          }
          const ok = bl.length === 0 && (niepewne || z.zawieszenie >= lo && z.zawieszenie <= hi);
          return { ms, lo, hi, zolte, niepewne, tok, bl, ok };
        };
        const wyn = warianty.map((kl, i) => symuluj(kl, i === 0)); const v = wyn.find((x) => x.ok) ?? wyn[0];
        const { ms, lo, hi, zolte, niepewne, tok } = v;
        for (const [lgB, op] of v.bl) A(sezon, lgB, op, "zawieszony-gra");
        if (z.kartki - p.k !== zolte) A(sezon, lg, `kartki ${s.kluby[p.klub]?.nazwa}/${id}: licznik +${z.kartki - p.k}, protokół +${zolte}${ms.length ? ` [${ms.map((m) => `${opisM(m)}: ${m.w.zdarzenia ? JSON.stringify(m.w.zdarzenia.filter((e) => e.zawodnikId === id).map((e) => `${e.typ}:${e.opis}`)) : m.w.zt ? "zt" : "bez zapisu"}`).join("; ")}]` : " (klub bez meczu ligowego)"}`, ms.length ? "kartki-licznik" : "kartki-bez-meczu");
        if (niepewne || orzOsoby.has(id)) continue; // orzeczenie Wydziału Dyscypliny (kwalifikacja czynu, pomyłka co do osoby, odstąpienie od pauzy) — wymiar z komisji
        const wiad = (s.wiadomosci ?? []).slice(0, 80).map((m) => m.tekst).filter((x) => z.nazwisko && x.includes(z.nazwisko));
        if (z.zawieszenie > hi && wiad.length) { stat.sankcjePozaBoiskiem++; continue; } // sankcja spoza boiska z komunikatem (Izba PZPN — zerwanie umowy, badania, korupcja)
        if (z.zawieszenie < lo || z.zawieszenie > hi)
          A(sezon, lg, `pauza ${s.kluby[p.klub]?.nazwa}/${id}: ${p.z} → ${z.zawieszenie}, oczekiwano ${lo === hi ? lo : `${lo}–${hi}`} (${tok.join("; ") || "bez meczu"}; kolejka gry ${s.kolejka}, zaległe klubu ${(zalegleS.zalegle ?? []).filter((q) => q.dom === p.klub || q.gosc === p.klub).map((q) => q.kolejka + 1).join(",") || "—"}; kadry ${[...p.kluby].map((k) => s.kluby[k]?.nazwa ?? k).join("/")}, klub teraz ${s.kluby[z.klubId ?? ""]?.nazwa ?? z.klubId}; komunikaty: ${wiad.join(" | ").slice(0, 300) || "—"})`, "pauza");
      }
    }
    if (!s.koniecSezonu) { A(sezon, "—", "sezon nie doszedł do końca", "kariera"); break; }

    // ——— koniec sezonu: zaległe, terminarze, wyniki, tabele ———
    for (const z of (zalegleS.zalegle ?? []).filter((x) => x.sezon === sezon)) A(sezon, z.liga, `zaległy mecz nierozegrany na koniec sezonu: ${z.kolejka + 1}. ${z.dom}-${z.gosc}`, "zalegle");
    const tabele: { l: Liga; tab: string[] }[] = [];
    for (const l of s.ligi) {
      const n = l.kluby.length, set = new Set(l.kluby);
      if (set.size !== n) A(sezon, l.nazwa, `klub dwa razy w lidze (${n} wpisów, ${set.size} klubów)`, "duplikat");
      const wycof = l.kluby.filter((id) => s.kluby[id]?.wycofanaZRozgrywek === sezon);
      const kolejek = n % 2 ? 2 * n : 2 * (n - 1);
      if (l.terminarz.length !== kolejek) A(sezon, l.nazwa, `kolejek ${l.terminarz.length}, oczekiwano ${kolejek} (${n} drużyn)`, "terminarz");
      const pary = new Map<string, number>();
      l.terminarz.forEach((k, r) => { const w = new Set<string>();
        for (const [a, b] of k) { if (!set.has(a) || !set.has(b)) A(sezon, l.nazwa, `kolejka ${r + 1}: klub spoza ligi ${set.has(a) ? b : a}`, "terminarz");
          if (a === b) A(sezon, l.nazwa, `kolejka ${r + 1}: ${a} gra sam ze sobą`, "terminarz");
          for (const x of [a, b]) { if (w.has(x)) A(sezon, l.nazwa, `kolejka ${r + 1}: ${s.kluby[x]?.nazwa ?? x} dwa razy`, "terminarz"); w.add(x); }
          pary.set(`${a}|${b}`, (pary.get(`${a}|${b}`) ?? 0) + 1); }
        const pauz = n - w.size; if (!wycof.length && pauz !== n % 2) A(sezon, l.nazwa, `kolejka ${r + 1}: ${pauz} drużyn pauzuje`, "terminarz"); });
      for (const a of l.kluby) for (const b of l.kluby) { if (a === b) continue; const ile = pary.get(`${a}|${b}`) ?? 0;
        if (ile > 1) A(sezon, l.nazwa, `para ${s.kluby[a]?.nazwa} – ${s.kluby[b]?.nazwa} ${ile}× w terminarzu`, "terminarz");
        else if (ile === 0 && !wycof.includes(a) && !wycof.includes(b)) A(sezon, l.nazwa, `brak pary ${s.kluby[a]?.nazwa} – ${s.kluby[b]?.nazwa} w terminarzu`, "terminarz"); }
      // wyniki = terminarz
      const wynikiPar = new Map<string, Wynik[]>();
      l.wyniki.forEach((k, r) => { for (const w of k ?? []) { const kl = `${r}|${w.dom}|${w.gosc}`; wynikiPar.set(kl, [...(wynikiPar.get(kl) ?? []), w]); } });
      for (const [kl, ws] of wynikiPar) if (ws.length > 1) A(sezon, l.nazwa, `wynik meczu ${kl} zapisany ${ws.length}×`, "wyniki");
      l.terminarz.forEach((k, r) => { for (const [a, b] of k) if (!wynikiPar.has(`${r}|${a}|${b}`)) A(sezon, l.nazwa, `brak wyniku: ${r + 1}. ${s.kluby[a]?.nazwa} – ${s.kluby[b]?.nazwa}`, "wyniki"); });
      for (const kl of wynikiPar.keys()) { const [r, a, b] = kl.split("|"); if (!l.terminarz[+r]?.some(([x, y]) => x === a && y === b) && !walkoweryWycof.has(kl) && !wynikiPar.get(kl)!.every((w) => w.anulowany)) {
        if (!(wycof.includes(a) || wycof.includes(b))) A(sezon, l.nazwa, `wynik bez pary w terminarzu: ${+r + 1}. ${s.kluby[a]?.nazwa} – ${s.kluby[b]?.nazwa}`, "wyniki"); } }
      // tabela niezależnie
      const t: Record<string, { m: number; pkt: number; bz: number; bs: number }> = {}; for (const id of l.kluby) t[id] = { m: 0, pkt: 0, bz: 0, bs: 0 };
      let sumaBz = 0, sumaBs = 0;
      for (const k of l.wyniki) for (const w of k ?? []) {
        if (w.anulowany) { stat.anulowane++; continue; }
        // walkower 3:0 albo korzystniejszy wynik z boiska dla drużyny niewinnej (różnica ≥ 3 — modelWyniku.przerwanieMeczu)
        if (w.walkower && Math.abs(w.gd - w.gg) < 3) A(sezon, l.nazwa, `walkower ${w.gd}:${w.gg} (${s.kluby[w.dom]?.nazwa} – ${s.kluby[w.gosc]?.nazwa}) — regulamin: 3:0 albo wynik z boiska różnicą ≥ 3`, "walkower");
        const d = t[w.dom], g = t[w.gosc]; if (!d || !g) { A(sezon, l.nazwa, `wynik z klubem spoza ligi ${t[w.dom] ? w.gosc : w.dom}`, "tabela"); continue; }
        d.m++; g.m++; d.bz += w.gd; d.bs += w.gg; g.bz += w.gg; g.bs += w.gd; sumaBz += w.gd + w.gg; sumaBs += w.gg + w.gd;
        if (w.gd > w.gg) d.pkt += 3; else if (w.gd < w.gg) g.pkt += 3; else { d.pkt++; g.pkt++; }
      }
      const tab = tabelaLigi(s, l);
      if (tab.length !== n || new Set(tab.map((w) => w.klubId)).size !== n || tab.some((w) => !set.has(w.klubId))) A(sezon, l.nazwa, `tabela: ${tab.length} wierszy, ${n} klubów ligi`, "tabela");
      const bz = tab.reduce((a, w) => a + w.bz, 0), bs = tab.reduce((a, w) => a + w.bs, 0);
      if (bz !== bs || sumaBz !== sumaBs) A(sezon, l.nazwa, `bramki strzelone ${bz} ≠ stracone ${bs}`, "tabela");
      for (const w of tab) { const e = t[w.klubId]; if (!e) continue; const kp = s.kluby[w.klubId]?.karaPunktowa ?? 0;
        if (w.pkt !== e.pkt - kp) A(sezon, l.nazwa, `${s.kluby[w.klubId]?.nazwa}: tabela ${w.pkt} pkt, z wyników ${e.pkt}${kp ? ` − kara ${kp}` : ""}`, "tabela");
        if (w.m !== e.m || w.bz !== e.bz || w.bs !== e.bs) A(sezon, l.nazwa, `${s.kluby[w.klubId]?.nazwa}: tabela m${w.m} ${w.bz}:${w.bs}, z wyników m${e.m} ${e.bz}:${e.bs}`, "tabela");
        if (w.w + w.r + w.p !== w.m) A(sezon, l.nazwa, `${s.kluby[w.klubId]?.nazwa}: Z+R+P ≠ M`, "tabela");
        const plan = l.terminarz.reduce((a, k) => a + (k.some(([x, y]) => x === w.klubId || y === w.klubId) ? 1 : 0), 0);
        const anul = l.wyniki.flat().filter((x) => x.anulowany && (x.dom === w.klubId || x.gosc === w.klubId) && l.terminarz.some((k) => k.some(([a, b]) => a === x.dom && b === x.gosc))).length;
        const wkw = l.wyniki.flat().filter((x) => !x.anulowany && (x.dom === w.klubId || x.gosc === w.klubId)).length;
        if (!wycof.includes(w.klubId) && wkw !== plan - anul + [...walkoweryWycof].filter((p) => p.includes(`|${w.klubId}`)).length) A(sezon, l.nazwa, `${s.kluby[w.klubId]?.nazwa}: ${wkw} meczów w tabeli, terminarz ${plan}${anul ? ` (anulowane ${anul})` : ""}`, "tabela");
      }
      tabele.push({ l, tab: tab.map((w) => w.klubId) });
    }
    // ——— przełom sezonu ———
    const str = tabele.map(({ l }) => strefyTabeli(s, l.poziom, l.kluby.length));
    const wycofani = new Set(Object.values(s.kluby).filter((k) => k.wycofanaZRozgrywek === sezon).map((k) => k.id));
    if (sez === N - 1) break;
    SLAD_GRANIC.wpisy.length = 0;
    nowySezon(s);
    const po = s.ligi.map((l) => new Set(l.kluby));
    const gdzie = new Map<string, number>();
    s.ligi.forEach((l, i) => { if (new Set(l.kluby).size !== l.kluby.length) A(sezon, l.nazwa, "po przełomie: klub dwa razy w lidze", "duplikat");
      l.kluby.forEach((id) => { if (gdzie.has(id) && gdzie.get(id) !== i) A(sezon, l.nazwa, `po przełomie: ${s.kluby[id]?.nazwa} także w ${s.ligi[gdzie.get(id)!].nazwa}`, "duplikat"); gdzie.set(id, i); });
      const n = l.kluby.length, okN = l.poziom <= 5 ? n === rozmiar0[i] : Math.abs(n - rozmiar0[i]) <= 2;
      if (!okN) A(sezon, l.nazwa, `liczebność po przełomie ${n}, na starcie ${rozmiar0[i]}`, "liczebnosc"); });
    const rej = AWANSE_SPOZA_STREFY.wpisy.filter((w) => w.sezon === sezon);
    for (let i = 0; i + 1 < tabele.length; i++) {
      const gora = tabele[i], dol = tabele[i + 1], stD = str[i + 1], stG = str[i];
      // awanse: kluby ligi i+1 teraz w lidze i — z miejsc strefy (awans + baraż + dodatkowe) albo z przyczyną w rejestrze
      const maxA = Math.max(stD.awans + (stD.dodatkoweAwanse ?? 0), stD.barazA ? stD.barazA[1] : 0);
      for (const id of dol.tab.filter((x) => po[i].has(x))) { const m = dol.tab.indexOf(id) + 1;
        if (m > maxA && !rej.some((w) => w.id === id)) A(sezon, dol.l.nazwa, `awans ${s.kluby[id]?.nazwa} z ${m}. miejsca do ${gora.l.nazwa} (strefa 1–${maxA}${stD.barazA ? `, baraż ${stD.barazA.join("–")}` : ""}) bez przyczyny w rejestrze`, "awans"); }
      // spadki: kluby ligi i, których nie ma w lidze i ani wyżej (ani w równoległej grupie tego szczebla) — blok z dołu tabeli.
      // Liczba spadkowiczów zależy od rozliczenia granic (spadki zależne po barażach lig wyżej, uzupełnienia) — bierzemy ją ze
      // śladu silnika (SLAD_GRANIC.spadek) i sprawdzamy, że spadają OSTATNIE drużyny tabeli: nad spadkowiczem może zostać tylko
      // zwycięzca barażu o utrzymanie (strefa barażu albo „uratowani” w śladzie) i nikt poza klubem wycofanym / z rejestru.
      const n = gora.tab.length, slad = SLAD_GRANIC.wpisy.find((w) => w.i === i);
      const spadli = gora.tab.filter((x) => !po[i].has(x) && !(i > 0 && po[i - 1].has(x)) && !((s.kluby[x]?.poziom ?? 99) <= gora.l.poziom));
      const zostaliPos = gora.tab.filter((x) => po[i].has(x)).map((x) => gora.tab.indexOf(x) + 1);
      // spadek zależny rezerw (PZPN IX/140 § 2 ust. 6–8; sezon.ts → nowySezonWlasciwy, po SLAD_GRANIC): drużyna rezerw schodzi klasę
      // niżej z dowolnego miejsca, gdy w jej lidze gra teraz zespół tego samego klubu wyższego stopnia (I zespół spadł / II przed III)
      const rezerwyZalezne = new Set(gora.tab.filter((x) => !po[i].has(x) && !!s.kluby[x]?.rezerwaDla && wyzszeZespoly(s, x).some((w) => po[i].has(w))));
      for (const id of spadli) { const m = gora.tab.indexOf(id) + 1; if (wycofani.has(id) || rej.some((w) => w.id === id) || rezerwyZalezne.has(id)) continue;
        const nizej = zostaliPos.filter((q) => q > m && !(stG.barazU && q >= stG.barazU[0] && q <= stG.barazU[1]));
        if (nizej.length && !slad?.uratowani) A(sezon, gora.l.nazwa, `spadek ${s.kluby[id]?.nazwa} z ${m}. miejsca, a niżej w tabeli zostały miejsca ${nizej.join(",")} (strefa ${stG.spadek}${stG.barazU ? `, baraż ${stG.barazU.join("–")}` : ""}; ślad: spadek ${slad?.spadek ?? "?"}, uratowani ${slad?.uratowani ?? "?"})`, "spadek"); }
      if (slad && i + 1 < tabele.length) { const ile = gora.tab.filter((x) => !po[i].has(x) && !(i > 0 && po[i - 1].has(x)) && (s.kluby[x]?.poziom ?? 0) > gora.l.poziom).length;
        const wyc = gora.tab.filter((x) => wycofani.has(x) || rej.some((w) => w.id === x) || rezerwyZalezne.has(x)).length;
        if (ile < slad.spadek || ile > slad.spadek + wyc) A(sezon, gora.l.nazwa, `spadło ${ile}, rozliczenie granicy: ${slad.spadek}${wyc ? ` (+ wycofane/rejestr/rezerwy IX/140 ${wyc})` : ""}`, "spadek"); }
    }
    process.stdout.write(`  sezon ${sezon}/${(sezon + 1) % 100}: anomalii łącznie ${Object.values(licz).reduce((a, b) => a + b, 0)}\n`);
  }
  console.log(`\nSprawdzono: wyników ${stat.wyniki}, żółtych ${stat.kartkiZ}, czerwonych ${stat.kartkiC}, pauz za kumulację ${stat.pauzyKumulacja}, pauz odbytych ${stat.pauzyOdbyte}, występów vs pauza ${stat.zawieszeniSprawdzeni}, walkowerów ${stat.walkowery}, anulowanych ${stat.anulowane}; zawodnik-dni w dwóch kadrach ${stat.wieleKadr}, sankcji spoza boiska (z komunikatem) ${stat.sankcjePozaBoiskiem}`);
  const ile = Object.values(licz).reduce((a, b) => a + b, 0);
  if (ile) { console.log(`\n✗ ${ile} anomalii (${Object.entries(licz).map(([k, v]) => `${k}: ${v}`).join(", ")}):\n  ` + anomalie.join("\n  ")); process.exit(1); }
  console.log(`\n✓ sonda: ${N} sezonów — terminarze, wyniki, tabele, kartki i pauzy, awanse/spadki bez anomalii`);
}
void main();
