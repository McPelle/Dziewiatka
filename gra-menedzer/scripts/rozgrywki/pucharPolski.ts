// [rozgrywki] Tester Pucharu Polski (STS PP 2026/27 wg regulaminu PZPN, uchwała VI/79 + PP na szczeblu ZPN): kariera „Dalej”
// dzień po dniu przez 1–2 sezony dla klubu Ekstraklasy, klubu 2. ligi i amatora (PP ZPN); sprawdza i drukuje ✓/✗:
//  • format STS PP (symulacja kraju, generatorPucharow): rundy wstępna 22 → I runda 54 → 1/16 32 → 1/8 → 1/4 → 1/2 → finał,
//    jeden mecz, przy remisie dogrywka i karne;
//  • wejścia szczebli: wstępna — 2. liga + miejsca 15–18 1. ligi (tabele poprzedniego sezonu), I runda — Ekstraklasa i 1. liga 1–14
//    + 16 zdobywców PP ZPN, 1/16 — 5 drużyn w pucharach UEFA;
//  • gospodarze: wstępna — schemat pkt 4.2 (pierwszy w parze), I runda — zdobywca PP ZPN, dalej — niższa klasa (finał neutralny);
//    to samo w drabince silnika gry (s.puchar.historia) i w meczach klubu gracza;
//  • daty: rundy STS PP w oknach terminarza PZPN (wt–czw), finał 2 maja na PGE Narodowym; mecze klubu gracza w tygodniu rundy;
//    PP ZPN — w środy;
//  • brak kolizji: mecz pucharowy gracza nie w dniu jego meczu ligowego, rundy STS PP nie w dniu kolejki Ekstraklasy, 1. i 2. ligi.
//   npx tsx scripts/rozgrywki/pucharPolski.ts [--sezony 1] [--sciezka krakow-i] [--ziarno 2026] [--tylko 1,3,6]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const zIso = (t: string) => { const [a, b, c] = t.split("-").map(Number); return new Date(a, b - 1, c); };
const dni = (a: Date, b: Date) => Math.round((b.getTime() - a.getTime()) / 864e5);

async function main() {
  const { nowaGra } = await import("../../src/engine/swiat");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { rozpocznijKariere, nowySezon, przejmijKlub, wolneKlubyDlaZwolnionego } = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { dataGry } = await import("../../src/engine/extranet");
  const { sezonPucharow } = await import("../../src/engine/generatorPucharow/kraj");
  const { oknaSts, RUNDY_STS } = await import("../../src/engine/generatorPucharow/terminy");
  const { tabelePoprzednie } = await import("../../src/engine/generatorPucharow/centralny");
  const { dateKolejki, kalendarzSzczebla, rokJesieni } = await import("../../src/engine/kalendarz");
  const N = Number(arg("--sezony", "1"));
  const poziomy = arg("--tylko", "1,3,6").split(",").map(Number);
  let ok = 0; const bledy: string[] = []; const uwagi: string[] = [];
  const spr = (warunek: boolean, opis: string) => { if (warunek) ok++; else bledy.push(opis); return warunek; };
  const wyn: string[] = [];
  const raport = (t: string) => { wyn.push(t); console.log(t); };

  for (const poziom of poziomy) {
    ustawZiarno(Number(arg("--ziarno", "2026")) + poziom);
    const s = nowaGra("Puchar Polski", SCIEZKI.find((x) => x.id === arg("--sciezka", "krakow-i"))!);
    const kl = Object.values(s.kluby).find((k) => k.poziom === poziom && !k.rezerwaDla && !k.pozaPiramida)!; rozpocznijKariere(s, kl.id);
    for (let n = 0; n < N; n++) {
      const sezon = s.sezon, rJ = rokJesieni(sezon), et = `[poziom ${poziom}, ${rJ}/${(rJ + 1) % 100}]`;
      const mojPoziom = s.kluby[s.mojKlub].poziom; const fazaStart = s.puchar?.faza;
      const okna = oknaSts(sezon);
      // ——— 1. Symulacja kraju (generator): format, wejścia, gospodarze, daty STS PP ———
      const pp0 = s.puchar; s.puchar = undefined; const baza = sezonPucharow(s, sezon); s.puchar = pp0; const sts = baza.sts; // baza generatora (bez nakładki kariery)
      const wgNazwy = new Map(sts.rundy.map((r) => [r.nazwa, r]));
      const MECZE = [11, 27, 16, 8, 4, 2, 1];
      // drabinka liczona przez silnik (nakładka kariery) ma tylko część rund — format sprawdzamy na bazie generatora
      const { tabele } = { tabele: tabelePoprzednie(s, sezon) };
      {
        spr(sts.rundy.length === 7, `${et} STS PP: ${sts.rundy.length} rund zamiast 7 (${sts.rundy.map((r) => r.nazwa).join(", ")})`);
        RUNDY_STS.forEach((nazwa, i) => {
          const r = wgNazwy.get(nazwa); if (!spr(!!r, `${et} STS PP: brak rundy ${nazwa}`) || !r) return;
          spr(r.mecze.length === MECZE[i], `${et} ${nazwa}: ${r.mecze.length} meczów zamiast ${MECZE[i]}`);
          spr(r.dogrywka && r.mecze.every((m) => !m.karne || m.dogrywka || m.walkower), `${et} ${nazwa}: karne bez dogrywki (regulamin pkt 12.1: dogrywka 2×15, potem karne)`);
          const [a, b] = okna[i];
          const zle = r.mecze.filter((m) => m.data < iso(a) || m.data > iso(b));
          spr(!zle.length, `${et} ${nazwa}: ${zle.length} meczów poza oknem ${iso(a)}…${iso(b)} (np. ${zle[0]?.data})`);
          if (i === 6) {
            const m = r.mecze[0];
            spr(!!m && m.data === `${rJ + 1}-05-02`, `${et} finał: ${m?.data} zamiast ${rJ + 1}-05-02`);
            spr(!!m && !!m.neutralny && /PGE Narodowy/.test(m.obiekt ?? ""), `${et} finał: nie na PGE Narodowym (${m?.obiekt})`);
            const pf = wgNazwy.get("Półfinał")?.mecze[0]; spr(!!m && !!pf && m.dom.klucz === pf.zwyciezca, `${et} finał: formalny gospodarz nie jest zwycięzcą pierwszej pary półfinałowej (pkt 10.2)`);
          } else if (i === 0) {
            // wejście: 2. liga + 1. liga 15–18 poprzedniego sezonu; gospodarz — pierwszy ze schematu (1. liga z 1. ligi 15–18, w parach 2. ligi wyżej sklasyfikowany)
            const l1 = tabele.l1.map((d) => d.nazwa), l2 = tabele.l2.map((d) => d.nazwa);
            const wst = r.mecze.flatMap((m) => [m.dom.nazwa, m.gosc.nazwa]);
            spr(wst.length === 22 && wst.every((x) => l2.includes(x) || l1.slice(14).includes(x)), `${et} wstępna: skład ≠ 2. liga + 15.–18. 1. ligi (${wst.filter((x) => !l2.includes(x) && !l1.slice(14).includes(x)).join(", ")})`);
            const zly = r.mecze.filter((m) => { const d1 = l1.indexOf(m.dom.nazwa), g2 = l2.indexOf(m.gosc.nazwa), d2 = l2.indexOf(m.dom.nazwa); return !(d1 >= 14 && g2 >= 0) && !(d2 >= 0 && g2 > d2); });
            spr(!zly.length, `${et} wstępna: gospodarz niezgodny ze schematem pkt 4.2 (${zly.map((m) => `${m.dom.nazwa}–${m.gosc.nazwa}`).join(", ")})`);
          } else if (i === 1) {
            const zpn = new Set(r.wchodza.filter((k) => !tabele.e.some((d) => d.klucz === k) && !tabele.l1.some((d) => d.klucz === k)));
            spr(zpn.size === 16, `${et} I runda: ${zpn.size} zdobywców PP ZPN zamiast 16`);
            const wch = r.wchodza.length; spr(wch === 43, `${et} I runda: wchodzi ${wch} drużyn zamiast 43 (13 Ekstraklasy + 14 1. ligi + 16 ZPN)`);
            const l1w = tabele.l1.slice(14).map((d) => d.klucz); spr(!r.wchodza.some((k) => l1w.includes(k)), `${et} I runda: wchodzą drużyny 1. ligi z miejsc 15–18`);
            const zly = r.mecze.filter((m) => zpn.has(m.gosc.klucz)); spr(!zly.length, `${et} I runda: zdobywca PP ZPN na wyjeździe (${zly.map((m) => `${m.dom.nazwa}–${m.gosc.nazwa}`).join(", ")})`);
            const zly2 = r.mecze.filter((m) => !zpn.has(m.dom.klucz) && m.dom.poziom < m.gosc.poziom); spr(!zly2.length, `${et} I runda: gospodarz z wyższej klasy (${zly2.map((m) => `${m.dom.nazwa}–${m.gosc.nazwa}`).join(", ")})`);
          } else {
            if (i === 2) spr(r.wchodza.length === 5, `${et} 1/16: wchodzi ${r.wchodza.length} drużyn UEFA zamiast 5`);
            const zly = r.mecze.filter((m) => m.dom.poziom < m.gosc.poziom); spr(!zly.length, `${et} ${nazwa}: gospodarz z wyższej klasy (${zly.map((m) => `${m.dom.nazwa}(${m.dom.poziom})–${m.gosc.nazwa}(${m.gosc.poziom})`).join(", ")})`);
          }
        });
        // brak kolizji z kolejkami lig centralnych (Ekstraklasa, 1. i 2. liga grają w weekend)
        const kolejki = new Set<string>();
        for (const l of s.ligi.filter((x) => x.poziom <= 3)) for (let k = 0; k < l.terminarz.length; k++) kolejki.add(iso(dateKolejki(sezon, l.terminarz.length, k, kalendarzSzczebla(l.nazwa, l.poziom))));
        const kol = sts.rundy.flatMap((r) => r.mecze.filter((m) => kolejki.has(m.data) && !/Finał/.test(r.nazwa)).map((m) => `${r.nazwa} ${m.data}`));
        spr(!kol.length, `${et} STS PP: mecze w dniu kolejki ligi centralnej (${kol.slice(0, 3).join(", ")})`);
      }
      // ——— 2. Kariera dzień po dniu: mecze pucharowe klubu gracza ———
      const ligowe = new Set<string>(); const mojeMecze: { data: string; nazwa: string; uSiebie: boolean; rywal: string; dom: number; gosc: number }[] = [];
      const DO = arg("--do", ""); // diagnostyka: przerwij sezon po dacie (np. 2026-12-20 — runda zimowa 2. ligi), bez sprawdzeń końca sezonu
      for (let i = 0; i < 800 && !s.koniecSezonu; i++) {
        if (DO && iso(dataGry(s)) > DO) break;
        if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s)[0]; if (w) przejmijKlub(s, w); else break; }
        const d0 = iso(dataGry(s)); const k0 = s.kolejka; const sc0 = s.puchar?.sciezka?.length ?? 0;
        dalejDzien(s);
        if (s.kolejka !== k0) ligowe.add(d0);
        const sc = s.puchar?.sciezka ?? [];
        for (const x of sc.slice(sc0)) { const ja = s.kluby[s.mojKlub]?.poziom ?? 0, on = s.kluby[x.przeciwnik]?.poziom ?? 0; mojeMecze.push({ data: d0, nazwa: x.nazwa, uSiebie: x.uSiebie, rywal: s.kluby[x.przeciwnik]?.nazwa ?? x.przeciwnik, dom: x.uSiebie ? ja : on, gosc: x.uSiebie ? on : ja }); }
      }
      const zima = (s.puchar as { zimaPP?: Record<number, string> } | undefined)?.zimaPP;
      if (zima) raport(`${et} rundy STS PP w przerwie zimowej ligi gracza: ${Object.entries(zima).map(([r, d]) => `${RUNDY_STS[Number(r)]} ${d}`).join(", ")}`);
      if (!DO) {
        spr(!!s.koniecSezonu, `${et} sezon nie doszedł do końca`);
        spr(!["glowny", "regionalny"].includes(s.puchar?.faza ?? ""), `${et} puchar nierozstrzygnięty na koniec sezonu (faza ${s.puchar?.faza}, runda ${s.puchar?.runda})`);
      }
      for (const m of mojeMecze) {
        spr(!ligowe.has(m.data), `${et} ${m.nazwa}: mecz pucharowy ${m.data} w dniu meczu ligowego`);
        const d = zIso(m.data), dzT = d.getDay();
        if (/STS/.test(m.nazwa)) {
          const i = RUNDY_STS.findIndex((x) => m.nazwa.startsWith(x) || m.nazwa.includes(x.replace(" finału", "")) || (x === "I runda" && /^I runda/.test(m.nazwa)));
          const idx = /wstępna/.test(m.nazwa) ? 0 : /^I runda/.test(m.nazwa) ? 1 : /1\/16/.test(m.nazwa) ? 2 : /1\/8/.test(m.nazwa) ? 3 : /Ćwierć/.test(m.nazwa) ? 4 : /Półfinał/.test(m.nazwa) ? 5 : /Finał/.test(m.nazwa) ? 6 : i;
          const [a] = okna[idx] ?? [d];
          const odl = Math.abs(dni(a, d));
          // MODEL: silnik gra mecz pucharowy gracza w dniu pucharowym tygodnia kolejki (pn–śr przed weekendowym meczem ligowym),
          // więc finał gracza wypada w środę tygodnia najbliższego 2 maja (terminy.ts kolejkiDlaDat), a nie w sam 2 maja (PGE Narodowy,
          // neutralny teren — to się zgadza). Ostrzeżenie, nie błąd; tolerancja ±4 dni.
          if (idx === 6) { if (m.data !== `${rJ + 1}-05-02`) uwagi.push(`${et} MODEL: finał gracza ${m.data} (regulamin: ${rJ + 1}-05-02, PGE Narodowy)`); spr(Math.abs(dni(zIso(`${rJ + 1}-05-02`), d)) <= 4, `${et} finał gracza ${m.data} — dalej niż 4 dni od ${rJ + 1}-05-02`); }
          else spr(odl <= 3, `${et} ${m.nazwa}: mecz gracza ${m.data} — ${odl} dni od okna PZPN ${iso(a)}`);
          if (idx === 0) { /* gospodarz wg schematu — sprawdzane w drabince silnika niżej */ }
          else if (idx !== 6 && !(idx === 1 && m.dom >= 4 && m.gosc < 4)) spr(m.dom >= m.gosc, `${et} ${m.nazwa}: gracz ${m.uSiebie ? "u siebie" : "na wyjeździe"} — gospodarz poziom ${m.dom}, gość ${m.gosc} (gospodarzem niższa klasa)`);
        } else {
          spr(dzT === 3 || dzT === 2 || dzT === 4, `${et} ${m.nazwa}: mecz PP ZPN ${m.data} nie w środku tygodnia`);
          spr(m.dom >= m.gosc, `${et} ${m.nazwa}: gospodarz poziom ${m.dom}, gość ${m.gosc} (PP ZPN: gospodarzem niższa klasa)`);
        }
      }
      // drabinka silnika (rundy rozegrane bez gracza i przed jego wejściem)
      if (fazaStart === "glowny" || s.puchar?.fazaGry === "glowny") {
        const hist = (s.puchar?.historia ?? []).filter((h) => h.faza === "glowny");
        const sk = baza.sts.rundy.find((r) => r.nazwa === "Runda wstępna");
        for (const h of hist) {
          const wst = /wstępna/.test(h.nazwa), r1 = /^I runda|1\/32/.test(h.nazwa), fin = /^Finał/.test(h.nazwa);
          for (const p of h.pary) {
            const pd = s.kluby[p.dom]?.poziom ?? 0, pg = s.kluby[p.gosc]?.poziom ?? 0;
            if (wst) { const sch = sk?.mecze.find((m) => m.dom.nazwa === s.kluby[p.dom]?.nazwa || m.gosc.nazwa === s.kluby[p.dom]?.nazwa); spr(!sch || sch.dom.nazwa === s.kluby[p.dom]?.nazwa, `${et} silnik, ${h.nazwa}: ${s.kluby[p.dom]?.nazwa}–${s.kluby[p.gosc]?.nazwa} — gospodarz niezgodny ze schematem pkt 4.2`); }
            else if (fin) continue;
            else if (r1 && pd >= 4 && pg < 4) continue;
            else spr(pd >= pg, `${et} silnik, ${h.nazwa}: ${s.kluby[p.dom]?.nazwa}(${pd})–${s.kluby[p.gosc]?.nazwa}(${pg}) — gospodarzem niższa klasa`);
          }
        }
      }
      raport(`${et} klub ${s.kluby[s.mojKlub]?.nazwa} (poziom ${mojPoziom}), start w pucharze: ${fazaStart}; mecze gracza: ${mojeMecze.map((m) => `${m.data} ${m.nazwa.replace(/ STS Pucharu Polski| Pucharu Polski.*$/, "")} ${m.uSiebie ? "dom" : "wyjazd"} vs ${m.rywal}`).join(" · ") || "brak"}`);
      if (n < N - 1) nowySezon(s);
    }
  }
  if (uwagi.length) console.log(`\n⚠ ${uwagi.length}:\n  ${uwagi.join("\n  ")}`);
  console.log(bledy.length ? `\n✗ ${bledy.length} (✓ ${ok}):\n  ${bledy.slice(0, 40).join("\n  ")}` : `\n✓ Puchar Polski: ${ok} sprawdzeń — format, wejścia, gospodarze, daty, finał, brak kolizji z ligą`);
  process.exit(bledy.length ? 1 : 0);
}
main();
