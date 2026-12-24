// [rozgrywki] Superpuchar Polski i (brak) Pucharu Ekstraklasy — tester przez N sezonów (domyślnie 2).
// Stan faktyczny (sprawdzony 24.12.2026):
//  • STS Superpuchar Polski 2026: czwartek 16.07.2026, Lech Poznań (mistrz 2025/26) – Górnik Zabrze (zdobywca PP 2025/26) 3:1,
//    na stadionie mistrza (Poznań), 8 dni przed 1. kolejką Ekstraklasy 2026/27 (24–27.07.2026) — media (PAP, TVP Info, Flashscore);
//    pzpn.pl z tego środowiska niedostępny (403).
//  • Zasady: mistrz vs zdobywca PP (przy dublecie — finalista PP), jeden mecz u mistrza, remis po 90 min → od razu karne
//    (np. 2021 Raków – Legia 1:1, k. 4:3) — źródło wtórne (pl.wikipedia, relacje meczowe).
//  • Puchar Ekstraklasy: ostatnia edycja 2008/09, w 2026/27 nie istnieje — gra go nie ma (POMINIETE_CENTRALNE).
// MODEL: termin Superpucharu od 2027 (czwartek od 14.07, przed startem ligi) — PZPN nie ogłosił terminu 2027 (stan 12.2026).
// Sprawdza: uczestników (mistrz i zdobywca PP poprzedniego sezonu; dublet → finalista/wicemistrz), gospodarza (mistrz), termin
// względem 1. kolejki i okresu przygotowawczego, format (bez dogrywki, remis → karne), brak kolizji z ligą/UEFA (także Superpuchar
// UEFA vs kolejki Ekstraklasy), brak aktywnego Pucharu Ekstraklasy.
//   npx tsx scripts/rozgrywki/superpuchar.ts [--sezony 2] [--sciezka krakow-i] [--ziarno 2026]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
import type { StanGry } from "../../src/engine/types";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
async function main() {
  const { nowaGra, tabelaLigi } = await import("../../src/engine/swiat");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const SZ = await import("../../src/engine/sezon");
  const { dalejDzien } = await import("../../src/engine/dzien");
  const { dataGry } = await import("../../src/engine/extranet");
  const { autoSklad } = await import("../../src/engine/mecz");
  const K = await import("../../src/engine/kalendarz");
  const SP = await import("../../src/engine/superpucharNaZywo");
  const { dataSuperpucharu } = await import("../../src/engine/generatorPucharow/terminy");
  const { zapisKraju } = await import("../../src/engine/generatorPucharow/kraj");
  const { datyUefaKlubu } = await import("../../src/engine/generatorOkresuPrzygotowawczego/terminy");
  const { dataSuperpucharuUefa } = await import("../../src/engine/superpucharUefa");
  const { rozpocznijMeczNaZywo, dograjDoKonca } = await import("../../src/engine/meczNaZywo");
  const NC = await import("../../src/data/nagrodyCentralne");
  let bledy = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; };
  const klon = (s: StanGry): StanGry => structuredClone(s);
  const N = Number(arg("--sezony", "2"));
  ustawZiarno(Number(arg("--ziarno", "2026")));

  // — Puchar Ekstraklasy: brak aktywnych rozgrywek
  ok(NC.POMINIETE_CENTRALNE.some((p) => p.nazwa === "Puchar Ekstraklasy"), "Puchar Ekstraklasy na liście pominiętych (nie istnieje w 2026/27)");
  ok(!Object.values(NC.TROFEA_CENTRALNE).some((t) => /Puchar Ekstraklasy/i.test(t.nazwa)), "brak trofeum Pucharu Ekstraklasy w katalogu aktywnych trofeów");
  // — termin 2026 (prawdziwy) vs 1. kolejka 2026/27 w grze
  { const d = dataSuperpucharu(2026); ok(iso(d.data) === "2026-07-16" && !d.szacunek && d.data.getDay() === 4, `Superpuchar 2026: ${iso(d.data)} (czwartek, potwierdzony)`); }

  let s = nowaGra("Superpuchar", SCIEZKI.find((x) => x.id === arg("--sciezka", "krakow-i"))!);
  const start = Object.values(s.kluby).find((k) => k.poziom === 1 && !k.rezerwaDla)!; SZ.rozpocznijKariere(s, start.id);
  // zmiana klubu gracza na kopii: stan PP gracza (faza „zdobyty”) należy do poprzedniego klubu — przenosimy go na zdobywcę
  const przejmij = (st: StanGry, id: string) => { const p = st.puchar; if (p && p.faza === "zdobyty" && st.mojKlub !== id) { p.zdobywcaGlowny ??= st.mojKlub; p.faza = "odpadl"; }
    st.mojKlub = id; st.taktyka.sklad = autoSklad(st, id, st.taktyka.formacja); };
  const pierwszaKolejka = (st: StanGry) => { const l = st.ligi[0]; return K.dateKolejki(st.sezon, l.terminarz.length, 0, K.kalendarzSzczebla(l.nazwa, 1)); };
  { const d1 = pierwszaKolejka(s); ok(iso(d1) > "2026-07-16", `1. kolejka Ekstraklasy 2026/27 w grze ${iso(d1)} — po Superpucharze 16.07 (real: 24.07.2026)`); }

  for (let n = 0; n < N; n++) {
    for (let i = 0; i < 80 && !s.koniecSezonu; i++) SZ.zagrajKolejke(s);
    ok(!!s.koniecSezonu, `sezon ${s.sezon} rozegrany`);
    const sezon = s.sezon, rok = K.rokJesieni(sezon);
    const tab = tabelaLigi(s, s.ligi[0]).map((w) => w.klubId); const mistrz = tab[0];
    const nazwa = (id?: string) => (id ? s.kluby[id]?.nazwa : undefined) ?? "—";
    const ppNazwa = s.puchar?.zdobywcaGlowny ? nazwa(s.puchar.zdobywcaGlowny) : zapisKraju(s)[rok]?.sts?.zw;
    console.log(`  ${rok}/${(rok + 1) % 100}: mistrz ${nazwa(mistrz)}, zdobywca PP ${ppNazwa ?? "?"}`);
    const finalPP = () => [...(s.puchar?.historia ?? [])].reverse().find((h) => h.faza === "glowny" && h.pary.length === 1)?.pary[0];
    const oczekGosc = (st: StanGry) => { // zdobywca PP; przy dublecie finalista PP, awaryjnie wicemistrz
      const zw = ppNazwa; if (zw && zw !== nazwa(mistrz)) return [zw];
      const fin = zapisKraju(st)[rok]?.sts?.fin; const f = finalPP();
      return [fin, f ? nazwa(f.dom === mistrz ? f.gosc : f.dom) : undefined, nazwa(tab[1])].filter(Boolean) as string[];
    };
    // A) Superpuchar bez klubu gracza (rozstrzyga silnik przy przejściu sezonu)
    let sA: StanGry | null = null;
    { const s1 = klon(s); if (s1.mojKlub === mistrz || s1.kluby[s1.mojKlub]?.nazwa === ppNazwa) {
        przejmij(s1, tab.slice(6).find((id) => s1.kluby[id]?.nazwa !== ppNazwa)!); }
      SZ.nowySezon(s1); const r = s1.superpuchar;
      ok(!!r && !s1.superpucharMecz, `A. ${rok + 1}: Superpuchar AI rozstrzygnięty przy przejściu sezonu`);
      ok(!!r && [r.zwyciezca, r.przegrany].includes(nazwa(mistrz)), `A. mistrz w Superpucharze (${r?.zwyciezca} – ${r?.przegrany} ${r?.wynik})`);
      const og = oczekGosc(s1); ok(!!r && og.some((x) => [r.zwyciezca, r.przegrany].includes(x)), `A. rywal mistrza = ${og.join(" / ")}`);
      ok(!!r && !/dogr/.test(r.wynik), "A. bez dogrywki");
      sA = s1; }
    // B) klub gracza = mistrz: mecz w swoim terminie, na stadionie mistrza, w okresie przygotowawczym, przed 1. kolejką
    { const s1 = klon(s); przejmij(s1, mistrz); SZ.nowySezon(s1);
      const m = s1.superpucharMecz;
      ok(!!m && m.dom === mistrz, `B. ${rok + 1}: Superpuchar gracza zaplanowany, gospodarz = mistrz (${nazwa(m?.dom)})`);
      ok(!!m && oczekGosc(s1).includes(nazwa(m.gosc)), `B. gość = ${nazwa(m?.gosc)}`);
      const d1 = iso(pierwszaKolejka(s1)); const dSp = m?.data ?? "";
      const dz = dSp ? new Date(dSp + "T12:00:00") : new Date(NaN);
      ok(!!m && dSp < d1 && dz.getDay() === 4 && dSp.slice(0, 4) === String(rok + 1) && dSp.slice(5, 7) === "07", `B. termin ${dSp} (czwartek, lipiec) przed 1. kolejką ${d1}${dataSuperpucharu(s1.sezon).szacunek ? " — MODEL" : ""}`);
      const o = s1.okres; const oStart = o ? iso(new Date(o.start)) : "", oKon = o ? iso(new Date(new Date(o.start).getTime() + (o.dniUrlopu + o.dniPrzygotowan) * 864e5)) : "";
      ok(!!o && dSp >= oStart && dSp <= oKon, `B. termin w okresie przygotowawczym (${oStart} – ${oKon})`);
      const uefa = [...datyUefaKlubu(s1, m?.dom ?? ""), ...datyUefaKlubu(s1, m?.gosc ?? "")];
      ok(!uefa.some((d) => Math.abs(new Date(d + "T12:00:00").getTime() - dz.getTime()) < 2 * 864e5), `B. brak meczu UEFA obu klubów ±1 dzień (${uefa.slice(0, 4).join(", ") || "brak eliminacji w zapisie"})`);
      // B1) na żywo w dniu meczu: przycisk dostępny dopiero w terminie, bez dogrywki
      const s2 = klon(s1); let naZywo = false; let przed = false;
      for (let i = 0; i < 120 && s2.superpucharMecz; i++) {
        const dzis = dataGry(s2); const g = SP.superpucharGracza(s2, dzis);
        if (g && iso(dzis) < dSp && s2.okres) przed = true;
        if (g && iso(dzis) === dSp) { const ml = rozpocznijMeczNaZywo(s2, g.para[0], g.para[1]); ml.puchar = { nazwa: g.nazwa, dogrywka: false, neutralny: false };
          dograjDoKonca(s2, ml); const dom = ml.karne?.zwyciezca ? ml.karne.zwyciezca === "dom" : ml.gd > ml.gg;
          ok(ml.polowa < 3 && (ml.gd !== ml.gg || !!ml.karne?.zwyciezca), `B1. na żywo ${ml.gd}:${ml.gg}${ml.karne ? " (karne)" : ""} — bez dogrywki, zawsze zwycięzca`);
          SP.rozliczSuperpuchar(s2, dom, `${ml.gd}:${ml.gg}`, true); naZywo = true; break; }
        dalejDzien(s2);
      }
      ok(naZywo && !przed, "B1. mecz na żywo dostępny dokładnie w dniu Superpucharu");
      // B2) nierozegrany na żywo → rozstrzyga silnik, najpóźniej przed 1. kolejką; brak meczu ligowego tego dnia
      const s3 = klon(s1); let dzienRozl = "";
      for (let i = 0; i < 150 && s3.superpucharMecz; i++) { dalejDzien(s3); if (!s3.superpucharMecz) dzienRozl = iso(dataGry(s3)); }
      ok(!s3.superpucharMecz && !!s3.superpuchar && dzienRozl >= dSp, `B2. bez meczu na żywo — silnik rozstrzyga po terminie (${dzienRozl}, wynik ${s3.superpuchar?.wynik})`);
      ok((s3.ligi[0].wyniki[0]?.length ?? 0) === 0 || dzienRozl <= d1, `B2. rozstrzygnięty nie później niż 1. kolejka (${d1})`);
      ok(!!s3.superpuchar && !/dogr/.test(s3.superpuchar.wynik), "B2. bez dogrywki"); }
    // C) dublet: mistrz zdobył też PP → rywalem finalista PP (brak danych → wicemistrz)
    { const s1 = klon(s); if (s1.puchar) s1.puchar.zdobywcaGlowny = mistrz; const z = zapisKraju(s1)[rok]; const fin0 = z?.sts && z.sts.zw !== nazwa(mistrz) ? z.sts.zw : z?.sts?.fin;
      if (z?.sts) z.sts = { zw: nazwa(mistrz), fin: fin0 };
      if (s1.mojKlub === mistrz) przejmij(s1, tab[8]); if (s1.puchar) { s1.puchar.zdobywcaGlowny = mistrz; if (s1.puchar.faza === "zdobyty") s1.puchar.faza = "odpadl"; }
      SZ.nowySezon(s1); const r = s1.superpuchar; const m = s1.superpucharMecz;
      const rywal = m ? nazwa(m.gosc) : r ? (r.zwyciezca === nazwa(mistrz) ? r.przegrany : r.zwyciezca) : "—";
      const finHist = [...(s.puchar?.historia ?? [])].reverse().find((h) => h.faza === "glowny" && h.pary.length === 1)?.pary[0];
      const dozw = [fin0, finHist ? nazwa(finHist.dom === mistrz ? finHist.gosc : finHist.dom) : undefined, nazwa(tab[1])].filter(Boolean);
      if (!(rywal !== nazwa(mistrz) && dozw.includes(rywal))) console.log("   debug C:", JSON.stringify({ r, m, sts: zapisKraju(s1)[rok]?.sts, finHist, pp: s1.puchar && { f: s1.puchar.faza, z: s1.puchar.zdobywcaGlowny, zai: (s1.puchar as { zdobywcaAI?: string }).zdobywcaAI } }));
      ok(rywal !== nazwa(mistrz) && dozw.includes(rywal), `C. dublet: rywal mistrza ${rywal} (finalista PP / wicemistrz: ${dozw.join(" / ")})`); }
    // D) Superpuchar UEFA (sierpień, środa) — nie w dniu kolejki Ekstraklasy (weekendowe kolejki)
    { const d = dataSuperpucharuUefa(rok + 1); const dd = new Date(d + "T12:00:00"); ok(dd.getDay() === 3, `D. Superpuchar UEFA ${d} w środę — poza weekendową kolejką ligi`); }
    // E) Pucharu Ekstraklasy nie ma w wiadomościach sezonu
    ok(!s.wiadomosci.some((w) => /Puchar(u|em)? Ekstraklasy/.test(w.tekst)), "E. brak Pucharu Ekstraklasy w wiadomościach sezonu");
    s = sA!; // kolejny sezon z wariantu A
  }
  // F) format: rozstrzygnięcia silnika — remis → od razu karne, nigdy dogrywka
  { const s1 = klon(s); const [a, b] = s1.ligi[0].kluby; let remisy = 0, zle = 0;
    for (let i = 0; i < 300; i++) { s1.superpucharMecz = { sezon: s1.sezon, dom: a, gosc: b, data: "2000-01-01" }; SP.zalegtySuperpuchar(s1, new Date(2030, 0, 1));
      const w = s1.superpuchar?.wynik ?? ""; if (/k\./.test(w)) { remisy++; const [x, y] = w.split(" ")[0].split(":").map(Number); if (x !== y) zle++; } if (/dogr/.test(w)) zle++; }
    ok(remisy > 0 && zle === 0, `F. 300 symulacji: ${remisy} rozstrzygnięć karnymi po remisie w 90 min, 0 dogrywek`); }
  console.log(bledy ? `\n✗ ${bledy} błędów` : "\n✓ Superpuchar Polski / Puchar Ekstraklasy — OK");
  process.exit(bledy ? 1 : 0);
}
main().catch((e) => { console.error(e); process.exit(1); });
