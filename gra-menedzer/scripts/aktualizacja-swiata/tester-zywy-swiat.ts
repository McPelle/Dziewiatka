// TESTER ŻYWEGO ŚWIATA (#78, łatka 1.8) — kilka sezonów samym „Dalej” (dalejDzien + nowySezon) od 2026/27 do 2029/30,
// dla kilku ziaren i różnych szczebli klubu gracza. Sprawdza transfery w trakcie sezonu (kluby AI kupują, sprzedają,
// wypożyczają, biorą wolnych) i przejście do kolejnych sezonów (2027/28 →).
//   npx tsx scripts/aktualizacja-swiata/tester-zywy-swiat.ts [--ziarna 78,2027,4242] [--sezony 3] [--szczegoly]
//
//  W1 okna: transfer między klubami (kupno, wypożyczenie, klauzula, wymiana…) tylko w oknie szczebla klubu
//     przyjmującego (generatorRynku/okna — zawodowe 1 VII–8 IX i 1–25 II, amatorskie 1 VII–30 IX i 1 II–10 IV) albo
//     na przełomie sezonów; wolni (niezrzeszeni) i nabór z niższych lig — także poza oknem
//  W2 liczba transferów rozsądna: w każdym sezonie ruch w oknie letnim i zimowym, średnio 1–12 przyjść na klub AI
//     w sezonie, kwoty rosną ze szczeblem (mediana kupna Ekstraklasy > I liga > … ; od IV ligi w dół głównie za darmo)
//  W3 jeden zawodnik = jeden klub: brak duplikatów w kadrach, klubId zgodny z kadrą, wolni bez klubu
//  W4 limity kadr PZPN/ZPN klubów AI: minimum 16 (2 bramkarzy), najwyżej limit szczebla; Ekstraklasa — lista A ≥ 16 zgłoszonych
//  W5 przepisy jedenastki AI: młodzieżowcy ≥ wymóg szczebla, zawodnicy spoza UE ≤ limit (gdy kadra pozwala)
//  W6 start sezonu (2027/28 i kolejne): kompletne ligi (liczebność jak na starcie), terminarz każdego klubu,
//     żaden klub w dwóch ligach, kolejka 0, nowy sezon w stanie gry, puchar nowej edycji
//  W8 konfiguracja sezonu (konfig/sezony/RRRR-RR.json programu aktualizacji świata) zgodna z silnikiem gry: okna (granice
//     zawodowe i amatorskie, dzień po zamknięciu), rocznik młodzieżowca, liczebność lig centralnych, limity kadr i lista A
//  W7 cykl życia: emerytury (nikt ponad twardy wiek końca kariery szczebla — 39/42/45, bramkarze +2), juniorzy wchodzą do kadr (ruchy „z akademii”/nowi młodzi), średni wiek stabilny
import { ustawZiarno, przywrocLosowosc } from "../testy-gry/srodowisko"; // MUSI być pierwsze

const arg = (n: string) => { const i = process.argv.indexOf(`--${n}`); return i > 0 ? process.argv[i + 1] : undefined; };
const SZCZEGOLY = process.argv.includes("--szczegoly");
let ok = 0, zle = 0; const ostrz: string[] = [];
const T = (id: string, nazwa: string, w: boolean, sz = "") => { if (w) ok++; else { zle++; console.log(`✗ ${id} ${nazwa}${sz ? " — " + sz : ""}`); } };
const med = (a: number[]) => { if (!a.length) return 0; const b = [...a].sort((x, y) => x - y); return b[Math.floor(b.length / 2)]; };
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;

// typy ruchów między dwoma klubami, które wymagają otwartego okna (rejestracja w nowym klubie)
const W_OKNIE = new Set(["kupno", "wypozyczenie", "klauzula", "transfer", "zgoda", "wymiana", "odkup"]);

async function main() {
  const w0 = console.warn; console.warn = (...a: unknown[]) => { if (process.env.DZ_WARN && /Przełom/.test(String(a[0]))) w0(...a); };
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { nowaGra, liczySieJakoMlodziezowiec } = await import("../../src/engine/swiat");
  const { rozpocznijKariere, nowySezon, przejmijKlub, wolneKlubyDlaZwolnionego, MIN_KADRA_AI, wiekKonca } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { dataGry } = await import("../../src/engine/extranet");
  const { oknoWDniu } = await import("../../src/engine/generatorRynku/okna");
  const { wpisyTransferow } = await import("../../src/engine/rejestrTransferow");
  const { przepisyKadry, listaZgloszen } = await import("../../src/engine/kadryLimity");
  const { wybierzJedenastke, dostepniNaMecz } = await import("../../src/engine/generatorTaktyki/wybor");
  const { czyUE } = await import("../../src/engine/mecz");
  const { WIEK_MLODZIEZOWCA, wymogMlodziezowca } = await import("../../src/engine/swiat");
  const { przepisyKadrySzczebla, LISTA_A_EKSTRAKLASY } = await import("../../src/engine/kadryLimity/przepisy");
  const { konfigSezonu, KAT_KONF, plikSezonu } = await import("./rdzen/konfigSezonu");
  const { existsSync } = await import("fs");
  const { join } = await import("path");

  const ziarna = (arg("ziarna") ?? "78,2027,4242").split(",").map(Number);
  const sezony = Number(arg("sezony") ?? 3);
  const podsumowanie: string[] = [];

  for (const [zi, ziarno] of ziarna.entries()) {
    ustawZiarno(ziarno);
    const sc = SCIEZKI as unknown as { id: string; ligi: unknown[] }[];
    const sciezka = sc[(ziarno * 7 + zi) % sc.length];
    const s = nowaGra("Tester żywego świata", sciezka as never);
    // gracz kolejno: w klasie regionalnej, w 2. Lidze, w Ekstraklasie — kluby AI pozostałych szczebli żyją same
    const poz = [Math.max(0, s.ligi.length - 2), Math.min(2, s.ligi.length - 1), 0][zi % 3];
    rozpocznijKariere(s, s.ligi[poz].kluby[(ziarno >>> 3) % s.ligi[poz].kluby.length]);
    const rozmStart = s.ligi.map((l) => l.kluby.length);
    const tag = `[${ziarno} ${sciezka.id} gracz: ${s.ligi[poz].nazwa}]`;
    const linie: string[] = [];
    konfiguracja(s.sezon);

    for (let sez = 0; sez < sezony; sez++) {
      const sezon = s.sezon;
      const datyWpisow: string[] = []; // data dnia dla każdego wpisu rejestru (indeks = pozycja w rejestrze)
      const n0 = wpisyTransferow(s).length;
      for (let i = 0; i < n0; i++) datyWpisow.push("");
      let dni = 0; let kontrolaPoZimie = false;
      try {
        while (!s.koniecSezonu && dni < 520) {
          if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s); if (!w.length) break; przejmijKlub(s, w[0]); continue; }
          let d0 = ""; try { d0 = iso(dataGry(s)); } catch { /* */ }
          const przed = wpisyTransferow(s).length;
          dalejDzien(s); dni++;
          const po = wpisyTransferow(s).length;
          for (let i = przed; i < po; i++) datyWpisow[i] = d0;
          // kontrola kadr i jedenastek po zamknięciu okna zimowego (kwiecień) — najgęstszy moment sezonu
          if (!kontrolaPoZimie && d0 >= `${sezon + 1}-04-15`) { kontrolaPoZimie = true; kontrolaKadr(`${sezon}/${(sezon + 1) % 100} po oknie zimowym`); }
        }
      } catch (e) { T("W0", `${tag} sezon ${sezon}: przebieg bez wyjątku`, false, (e as Error).stack?.split("\n").slice(0, 5).join(" | ")); break; }
      T("W0", `${tag} sezon ${sezon}: koniec sezonu`, !!s.koniecSezonu, `${dni} dni`);
      if (!kontrolaPoZimie) kontrolaKadr(`${sezon} koniec`);

      // ——— W1/W2 transfery sezonu ———
      const wszystkie = wpisyTransferow(s);
      const klubPoNazwie = new Map(Object.values(s.kluby).map((k) => [k.nazwa, k]));
      const mojaNazwa = s.kluby[s.mojKlub]?.nazwa;
      const sezonu = wszystkie.map((w, i) => ({ w, d: datyWpisow[i] ?? "" })).filter((x) => x.w.s === sezon && x.d);
      let poza = 0; const przyklPoza: string[] = [];
      const lato = { n: 0 }, zima = { n: 0 };
      const kwoty = new Map<number, number[]>();
      const opisy = new Map<number, string[]>();
      const przyjscia = new Map<string, number>();
      for (const { w, d } of sezonu) {
        if (w.do && w.do !== mojaNazwa && w.t !== "powrot" && w.t !== "akademia") przyjscia.set(w.do, (przyjscia.get(w.do) ?? 0) + 1);
        if (!W_OKNIE.has(w.t) || !w.od || !w.do || w.od === mojaNazwa || w.do === mojaNazwa) continue;
        const kup = klubPoNazwie.get(w.do); if (!kup) continue;
        const okno = oknoWDniu(new Date(d + "T12:00:00"), kup.poziom);
        if (okno === "letnie") lato.n++; else if (okno === "zimowe") zima.n++;
        else { poza++; if (przyklPoza.length < 4) przyklPoza.push(`${d} ${w.t} ${w.n} ${w.od} → ${w.do} (poz. ${kup.poziom})`); }
        if (w.t === "kupno" && w.k != null) { const a = kwoty.get(kup.poziom) ?? []; a.push(w.k); kwoty.set(kup.poziom, a); }
        if (w.t === "kupno" && w.k != null) { const a = opisy.get(kup.poziom) ?? []; a.push(`${w.n} (${w.w} l., ${w.u}) ${w.od}[${klubPoNazwie.get(w.od)?.poziom}] → ${w.do} ${w.k}`); opisy.set(kup.poziom, a); }
      }
      T("W1", `${tag} ${sezon}: transfery między klubami tylko w oknach`, poza === 0, `${poza} poza oknem: ${przyklPoza.join("; ")}`);
      T("W2", `${tag} ${sezon}: ruch w oknie letnim`, lato.n > 0, `${lato.n}`);
      T("W2", `${tag} ${sezon}: ruch w oknie zimowym`, zima.n > 0, `${zima.n}`);
      const aiKluby = s.ligi.flatMap((l) => l.kluby).filter((id) => id !== s.mojKlub).map((id) => s.kluby[id]).filter(Boolean);
      const sr = aiKluby.reduce((a, k) => a + (przyjscia.get(k.nazwa) ?? 0), 0) / Math.max(1, aiKluby.length);
      T("W2", `${tag} ${sezon}: średnio 1–12 przyjść na klub AI`, sr >= 1 && sr <= 12, sr.toFixed(1));
      const medPoz = [...kwoty.entries()].sort((a, b) => a[0] - b[0]).map(([p, a]) => [p, med(a), a.length] as const);
      // kwoty rosną ze szczeblem (porównanie sąsiednich szczebli z min. 3 transferami)
      const zProba = medPoz.filter((x) => x[2] >= 3);
      for (let i = 1; i < zProba.length; i++) if (zProba[i][0] <= 3) T("W2", `${tag} ${sezon}: mediana kupna poz. ${zProba[i - 1][0]} ≥ poz. ${zProba[i][0]}`, zProba[i - 1][1] >= zProba[i][1], `${zProba[i - 1][1]} vs ${zProba[i][1]}: ${(opisy.get(zProba[i][0]) ?? []).join("; ")}`);
      const typy = new Map<string, number>(); for (const { w } of sezonu) typy.set(w.t, (typy.get(w.t) ?? 0) + 1);
      linie.push(`  ${sezon}/${(sezon + 1) % 100}: ${dni} dni; okno letnie ${lato.n}, zimowe ${zima.n}, poza ${poza}; przyjść/klub AI ${sr.toFixed(1)}; ` +
        `typy ${[...typy.entries()].sort((a, b) => b[1] - a[1]).map(([t, n]) => `${t} ${n}`).join(", ")}; mediana kupna wg poziomu ${medPoz.map(([p, m, n]) => `${p}: ${m} zł (${n})`).join(" | ")}`);

      // ——— przejście do kolejnego sezonu ———
      const wiekiPrzed = Object.values(s.zawodnicy).filter((z) => z.klubId).map((z) => z.wiek);
      try { nowySezon(s); } catch (e) { T("W6", `${tag} nowySezon ${sezon + 1}: bez wyjątku`, false, (e as Error).stack?.split("\n").slice(0, 5).join(" | ")); break; }
      startSezonu(sezon + 1, wiekiPrzed);
      konfiguracja(sezon + 1);
    }
    podsumowanie.push(`${tag}\n${linie.join("\n")}`);

    // ——— kontrole ———
    function kontrolaKadr(kiedy: string) {
      // W3 jeden zawodnik = jeden klub
      const gdzie = new Map<string, string>(); let dupl = 0, zlyKlub = 0, brak = 0; const pr: string[] = [];
      for (const k of Object.values(s.kluby)) for (const id of k.zawodnicy) {
        const z = s.zawodnicy[id];
        if (!z) { brak++; continue; }
        if (gdzie.has(id)) { dupl++; if (pr.length < 3) pr.push(`${z.imie} ${z.nazwisko}: ${gdzie.get(id)} + ${k.nazwa}`); }
        gdzie.set(id, k.nazwa);
        if (z.klubId !== k.id) zlyKlub++;
      }
      const wolniZKlubem = s.wolni.filter((id) => s.zawodnicy[id]?.klubId).length;
      T("W3", `${tag} ${kiedy}: żaden zawodnik w dwóch klubach`, dupl === 0, `${dupl}: ${pr.join("; ")}`);
      T("W3", `${tag} ${kiedy}: klubId zgodny z kadrą`, zlyKlub === 0, `${zlyKlub}`);
      T("W3", `${tag} ${kiedy}: kadry bez nieistniejących zawodników`, brak === 0, `${brak}`);
      T("W3", `${tag} ${kiedy}: wolni nie mają klubu`, wolniZKlubem === 0, `${wolniZKlubem}`);
      // W4 limity kadr, W5 przepisy jedenastki
      const ponad: string[] = [], ponizej: string[] = [], bezBr: string[] = [], listaA: string[] = [], mlodz: string[] = [], ue: string[] = [];
      for (const [li, l] of s.ligi.entries()) for (const id of l.kluby) {
        if (id === s.mojKlub) continue;
        const k = s.kluby[id]; if (!k) continue;
        const p = przepisyKadry(s, k.poziom); const n = k.zawodnicy.length;
        if (n > p.limit) ponad.push(`${k.nazwa} ${n}/${p.limit}`);
        if (n < MIN_KADRA_AI) ponizej.push(`${k.nazwa} ${n}`);
        if (k.zawodnicy.filter((x) => s.zawodnicy[x]?.poz === "BR").length < 2) { bezBr.push(k.nazwa); if (process.env.DZ_DEBUG) console.log("DEBUG BR", k.nazwa, k.zawodnicy.length, JSON.stringify(wpisyTransferow(s).filter((w) => (w.od === k.nazwa || w.do === k.nazwa) && w.p === "BR").slice(-6))); }
        if (p.listaA) { const w = listaZgloszen(s, id); if (w.zgloszeni.length < 16) listaA.push(`${k.nazwa} ${w.zgloszeni.length}`); }
        if (li >= s.ligi.length) continue;
        const pula = dostepniNaMecz(s, id);
        if (pula.length < 11) continue;
        const wyb = wybierzJedenastke(s, id, "4-4-2", new Map(), pula);
        const mlodzi = pula.filter((z) => liczySieJakoMlodziezowiec(z, k.poziom, s.sciezka)); const mozliwi = mlodzi.filter((z) => z.poz !== "BR").length + (mlodzi.some((z) => z.poz === "BR") ? 1 : 0); // w bramce gra jeden
        if (wyb.mlodziezowcy < wyb.wymog && mozliwi >= wyb.wymog) mlodz.push(`${k.nazwa} ${wyb.mlodziezowcy}/${wyb.wymog}`);
        if (wyb.mlodziezowcy < wyb.wymog && mozliwi < wyb.wymog) ostrz.push(`${tag} ${kiedy}: ${k.nazwa} (${l.nazwa}) — dostępnych tylko ${mozliwi} młodzieżowców (w kadrze ${k.zawodnicy.filter((x) => s.zawodnicy[x] && liczySieJakoMlodziezowiec(s.zawodnicy[x], k.poziom, s.sciezka)).length}/${n}), wymóg ${wyb.wymog}`);
        if (wyb.spozaUE > wyb.limitUE && (pula.length < 14 || mlodzi.filter((z) => czyUE(z)).length < wyb.wymog)) ostrz.push(`${tag} ${kiedy}: ${k.nazwa} — tylko ${pula.length} dostępnych, limit spoza UE nie do pogodzenia z wymogiem młodzieżowca (${wyb.spozaUE}/${wyb.limitUE}, młodzieżowcy z UE ${mlodzi.filter((z) => czyUE(z)).length}/${wyb.wymog})`);
        else if (wyb.spozaUE > wyb.limitUE) ue.push(`${k.nazwa} ${wyb.spozaUE}/${wyb.limitUE} (dostępni: ${pula.length}, z UE ${pula.filter((z) => czyUE(z)).length}, bramkarze z UE ${pula.filter((z) => z.poz === "BR" && czyUE(z)).length})`);
      }
      T("W4", `${tag} ${kiedy}: kadry AI w limicie szczebla`, !ponad.length, ponad.slice(0, 5).join(", "));
      T("W4", `${tag} ${kiedy}: kadry AI ≥ ${MIN_KADRA_AI}`, !ponizej.length, ponizej.slice(0, 5).join(", "));
      T("W4", `${tag} ${kiedy}: kadry AI z 2 bramkarzami`, !bezBr.length, bezBr.slice(0, 5).join(", "));
      T("W4", `${tag} ${kiedy}: Ekstraklasa — co najmniej 16 zgłoszonych (lista A+B)`, !listaA.length, listaA.join(", "));
      T("W5", `${tag} ${kiedy}: jedenastki AI z wymaganymi młodzieżowcami`, !mlodz.length, mlodz.slice(0, 5).join(", "));
      T("W5", `${tag} ${kiedy}: jedenastki AI w limicie spoza UE`, !ue.length, ue.slice(0, 5).join(", "));
    }

    function konfiguracja(rok: number) {
      const t = `${tag} konfig ${rok}/${(rok + 1) % 100}`;
      const k = konfigSezonu(String(rok), false);
      T("W8", `${t}: plik konfiguracji sezonu istnieje`, existsSync(join(KAT_KONF(), `${plikSezonu(String(rok))}.json`)));
      const dzienPo = (d: string) => { const x = new Date(d + "T12:00:00"); x.setDate(x.getDate() + 1); return x; };
      for (const [rodzaj, poziom] of [["zawodowe", 1], ["amatorskie", 6]] as const) for (const okno of ["lato", "zima"] as const) {
        const [od, doD] = k.okna[rodzaj][okno];
        const nazwa = okno === "lato" ? "letnie" : "zimowe";
        T("W8", `${t}: okno ${rodzaj} ${okno} ${od}–${doD} = okno gry`, oknoWDniu(new Date(od + "T12:00:00"), poziom) === nazwa && oknoWDniu(new Date(doD + "T12:00:00"), poziom) === nazwa && oknoWDniu(dzienPo(doD), poziom) == null);
      }
      T("W8", `${t}: rocznik młodzieżowca ${k.przepisy.mlodziezowiec.rocznikOd} = sezon − ${WIEK_MLODZIEZOWCA}`, k.przepisy.mlodziezowiec.rocznikOd === rok - WIEK_MLODZIEZOWCA);
      for (const [klucz, i] of [["E", 0], ["1L", 1], ["2L", 2], ["3L", 3]] as const) if (s.ligi[i]) T("W8", `${t}: liczebność ${klucz} ${k.ligi.liczebnosc[klucz]} = liga w grze (${s.ligi[i].kluby.length})`, k.ligi.liczebnosc[klucz] === s.ligi[i].kluby.length);
      for (const [klucz, sz] of [["ekstraklasa", "ekstraklasa"], ["1liga", "1liga"], ["2liga", "2liga"], ["3liga", "3liga"]] as const) T("W8", `${t}: limit kadry ${klucz} ${k.przepisy.limityKadr[klucz]} = gra`, k.przepisy.limityKadr[klucz] === przepisyKadrySzczebla(sz).limit);
      T("W8", `${t}: lista A Ekstraklasy = gra`, JSON.stringify(k.przepisy.listaA) === JSON.stringify(LISTA_A_EKSTRAKLASY));
      for (const [i, n] of Object.entries(k.przepisy.mlodziezowiec.liczba)) T("W8", `${t}: młodzieżowcy na boisku ${i} ${n} = gra`, wymogMlodziezowca({ E: 1, "1L": 2, "2L": 3, "3L": 4 }[i] ?? 9) === n);
    }

    function startSezonu(oczekiwany: number, wiekiPrzed: number[]) {
      const t = `${tag} start ${oczekiwany}/${(oczekiwany + 1) % 100}`;
      T("W6", `${t}: sezon w stanie gry`, s.sezon === oczekiwany, `${s.sezon}`);
      T("W6", `${t}: kolejka 0, sezon nie zakończony`, s.kolejka === 0 && !s.koniecSezonu, `kolejka ${s.kolejka}`);
      const ids = s.ligi.flatMap((l) => l.kluby);
      T("W6", `${t}: żaden klub w dwóch ligach`, new Set(ids).size === ids.length);
      { const zle6 = ids.filter((id) => !s.kluby[id] || s.kluby[id].pozaPiramida || s.kluby[id].wycofany); T("W6", `${t}: kluby lig istnieją, w piramidzie, nie wycofane`, !zle6.length, zle6.slice(0, 4).map((id) => `${s.kluby[id]?.nazwa ?? id}${s.kluby[id]?.wycofany ? ` (wycofany ${JSON.stringify(s.kluby[id].wycofany)}${s.kluby[id].polaczonyZ ? ", fuzja" : ""}, ${s.ligi.find((l) => l.kluby.includes(id))?.nazwa})` : ""}${s.kluby[id]?.pozaPiramida ? " (poza piramidą)" : ""}`).join(", ")); }
      s.ligi.forEach((l, i) => {
        const oczek = s.rozmiaryStart?.[i] ?? rozmStart[i];
        T("W6", `${t}: ${l.nazwa} kompletna (${l.kluby.length}/${oczek})`, l.kluby.length === oczek);
        const wTerm = new Set(l.terminarz.flat().flatMap((m) => [m[0], m[1]]));
        T("W6", `${t}: ${l.nazwa} terminarz (${l.terminarz.length} kolejek) obejmuje każdy klub`, l.terminarz.length > 0 && l.kluby.every((id) => wTerm.has(id)));
        T("W6", `${t}: ${l.nazwa} kluby na swoim poziomie`, l.kluby.every((id) => s.kluby[id]?.poziom === i + 1), l.kluby.filter((id) => s.kluby[id]?.poziom !== i + 1).map((id) => `${s.kluby[id]?.nazwa}:${s.kluby[id]?.poziom}`).slice(0, 3).join(", "));
      });
      T("W6", `${t}: puchar nowej edycji (bez meczu i rywala)`, !s.puchar || (!s.puchar.ostatniMecz && !s.puchar.przeciwnik && s.puchar.faza !== "odpadl" && s.puchar.faza !== "zdobyty"), `${s.puchar?.faza} r${s.puchar?.runda}`);
      kontrolaKadr(`start ${oczekiwany}`);
      // W7 cykl życia
      const wKadrach = s.ligi.flatMap((l) => l.kluby).filter((id) => !/oldboj|weteran/i.test(s.kluby[id]?.nazwa ?? "")).flatMap((id) => s.kluby[id]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean); // drużyny oldbojów grają poza ligami seniorów
      const najstarszy = Math.max(...wKadrach.map((z) => z.wiek));
      // twardy wiek końca kariery wg szczebla (sezon.ts wiekKonca: Ekstraklasa/1. Liga 39, 2. Liga–IV liga 42, niżej 45 —
      // amatorzy grają realnie do połowy czterdziestki; bramkarze +2); luźniejszy z poziomu klubu i poziomu niżej (świeży awans)
      const zaStarzy = wKadrach.filter((z) => { const p = s.kluby[z.klubId ?? ""]?.poziom ?? 9; return z.wiek > Math.max(wiekKonca(p, z.poz), wiekKonca(p + 1, z.poz)); });
      T("W7", `${t}: emerytury — nikt w kadrze ponad twardy wiek końca kariery szczebla (najstarszy ${najstarszy})`, !zaStarzy.length, zaStarzy.slice(0, 3).map((z) => `${z.imie} ${z.nazwisko} ${z.wiek} l. (${s.kluby[z.klubId ?? ""]?.nazwa}, poz. ${s.kluby[z.klubId ?? ""]?.poziom})`).join(", "));
      const srPrzed = wiekiPrzed.reduce((a, b) => a + b, 0) / Math.max(1, wiekiPrzed.length);
      const srPo = wKadrach.reduce((a, z) => a + z.wiek, 0) / Math.max(1, wKadrach.length);
      T("W7", `${t}: średni wiek kadr stabilny (${srPrzed.toFixed(1)} → ${srPo.toFixed(1)})`, Math.abs(srPo - srPrzed) < 1.2 && srPo > 21 && srPo < 29);
      const mlodzi = wKadrach.filter((z) => z.wiek <= 18).length;
      T("W7", `${t}: juniorzy (≤ 18 l.) w kadrach seniorów`, mlodzi > 0, `${mlodzi}`);
      if (SZCZEGOLY) console.log(`${t}: zawodników w kadrach ${wKadrach.length}, ≤18 l. ${mlodzi}, najstarszy ${najstarszy}, średni wiek ${srPo.toFixed(1)}, wolnych ${s.wolni.length}`);
    }
  }
  przywrocLosowosc();
  console.log("\n" + podsumowanie.join("\n"));
  if (ostrz.length) console.log(`\nUwagi (${ostrz.length}):\n  ` + [...new Set(ostrz)].slice(0, 15).join("\n  "));
  console.log(`\nŻywy świat (#78) — ${ziarna.length} ziarna × ${sezony} sezony: ${ok} OK, ${zle} BŁĘDÓW`);
  process.exit(zle ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
