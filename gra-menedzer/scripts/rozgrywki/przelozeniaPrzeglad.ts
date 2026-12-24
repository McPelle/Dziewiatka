// [rozgrywki] 2.1.22 (d2): tester punktów przeglądu kodu przełożeń i kalibracji UEFA (koordynator 24.12). Odwołania wymuszone hakiem
// boiska (zarejestrujKorekteBoiska: każda płyta pod śniegiem, grywalność 0 → sędzia odwołuje każdy mecz).
//  1. mecz obejrzany na żywo przy odbywa === false — zaliczony, nie zaległy (bez drugiego meczu);
//  2. pauza za kartki nie odbywa się w meczu odwołanym, tylko w zaległym;
//  3. zaległy mecz gracza — aura z dnia terminu zastępczego, bez fałszywego „nie odbył się w terminie”;
//  4. przed meczem zaległym — urazy w dniach (synchronizujUrazy), powołania, kontrola składu;
//  5. zagrajKolejke wołane bezpośrednio (tryb bez kalendarza dni) gra zaległe mecze z terminem do dnia kolejki;
//  6. zapis z meczu UEFA na żywo: oryginały w zapisie, nakładka +δ wraca po wczytaniu;
//  7. zaległy mecz gracza bez wolnego dnia — przesunięty o tydzień z wiadomością;
//  8. termin zastępczy AI omija tydzień rundy Pucharu Polski klubu w grze.
//   npx tsx scripts/rozgrywki/przelozeniaPrzeglad.ts
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
async function main() {
  const { nowaGra } = await import("../../src/engine/swiat");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const SZ = await import("../../src/engine/sezon");
  const { dalejDzien, dzisiaj } = await import("../../src/engine/dzien");
  const ZM = await import("../../src/engine/zalegleMecze");
  const { zarejestrujKorekteBoiska } = await import("../../src/engine/generatorPogody/boisko");
  const { rozpocznijMeczNaZywo, dograjDoKonca, paraMojegoMeczu } = await import("../../src/engine/meczNaZywo");
  const KG = await import("../../src/engine/generatorPucharowEuropejskich/kalibracjaGosci");
  const { przesunUmiejetnosci } = await import("../../src/engine/umiejetnosci");
  let bledy = 0; const ok = (w: boolean, t: string) => { console.log(`${w ? "✓" : "✗"} ${t}`); if (!w) bledy++; };
  const odwolaj = (tak: boolean) => zarejestrujKorekteBoiska(tak ? { stan: (_pr, _p, b) => ({ ...b, kod: "zasniezona", nazwa: "boisko pod śniegiem", opis: "40 cm śniegu na murawie", grywalnosc: 0, snieg: 40 }) } : null);
  ustawZiarno(2026);
  const s = nowaGra("Przegląd", SCIEZKI.find((x) => x.id === "krakow-i")!);
  const kl = Object.values(s.kluby).find((k) => k.poziom === 4 && !k.rezerwaDla && !k.pozaPiramida)!; SZ.rozpocznijKariere(s, kl.id);
  const liga = () => s.ligi[s.kluby[s.mojKlub].poziom - 1];
  const doDnia = (typ: string) => { for (let i = 0; i < 400; i++) { if (!s.okres && dzisiaj(s).typ === typ) return true; dalejDzien(s); } return false; };
  // ——— 1 + 2: kolejka z wymuszonym odwołaniem; mecz gracza obejrzany na żywo ———
  ok(doDnia("mecz"), "dzień meczu ligowego osiągnięty");
  const r = s.kolejka, para = paraMojegoMeczu(s)!;
  const parAI = liga().terminarz[r].find(([a, b]) => a !== s.mojKlub && b !== s.mojKlub)!;
  const pauzujacy = s.kluby[parAI[0]].zawodnicy[3]; s.zawodnicy[pauzujacy].zawieszenie = 1;
  const ml = rozpocznijMeczNaZywo(s, para[0], para[1]); dograjDoKonca(s, ml); s.meczLive = ml;
  odwolaj(true); dalejDzien(s); odwolaj(false);
  const wMoj = liga().wyniki[r]?.find((w) => w.dom === para[0] && w.gosc === para[1]);
  ok(!!wMoj && wMoj.gd === ml.gd && wMoj.gg === ml.gg, `1. mecz na żywo przy odwołaniu zaliczony wynikiem transmisji (${ml.gd}:${ml.gg})`);
  ok(!ZM.zalegle(s).some((z) => ZM.meczGracza(s, z) && z.kolejka === r), "1. mecz obejrzany na żywo nie trafił do zaległych (bez drugiego meczu)");
  const zAI = ZM.zalegle(s).find((z) => z.dom === parAI[0] && z.gosc === parAI[1] && z.kolejka === r);
  ok(!!zAI, `mecz AI odwołany → zaległy (${ZM.zalegle(s).length} zaległych po kolejce)`);
  ok(s.zawodnicy[pauzujacy].zawieszenie === 1, "2. pauza za kartki nie odbyła się w meczu odwołanym");
  // ——— 4: uraz w kolejkach bez urazu w dniach — przed meczem zaległym synchronizujUrazy ———
  {
    const z4 = ZM.zalegle(s).find((z) => z !== zAI && !ZM.meczGracza(s, z));
    if (z4) {
      const k4 = s.kluby[z4.gosc].zawodnicy[4]; s.zawodnicy[k4].kontuzja = 2; delete (s.zawodnicy[k4] as { uraz?: unknown }).uraz;
      SZ.rozegrajZalegle(s, null, undefined, z4);
      ok(!!s.zawodnicy[k4].uraz, "4. rozegrajZalegle: przed meczem zaległym uraz przeliczony na dni (synchronizujUrazy)");
    } else ok(false, "4. brak drugiego zaległego meczu do testu");
  }
  // ——— 5: zagrajKolejke bezpośrednio gra zaległe z terminem do dnia kolejki ———
  if (zAI) {
    const przedKolejka = s.kolejka; SZ.zagrajKolejke(s);
    ok(s.kolejka === przedKolejka + 1 && !ZM.zalegle(s).includes(zAI), "5. zagrajKolejke (bez kalendarza dni) rozegrał zaległy mecz z terminem przed kolejką");
    ok(!!liga().wyniki[r]?.some((w) => w.dom === zAI.dom && w.gosc === zAI.gosc), "5. wynik zaległego meczu w kolejce pierwotnej");
    ok(s.zawodnicy[pauzujacy].zawieszenie === 0, "2. pauza odbyta w meczu zaległym");
  }
  // ——— 3: zaległy mecz gracza (bez transmisji) — aura z dnia terminu ———
  ok(doDnia("mecz"), "kolejny dzień meczu");
  const r3 = s.kolejka; odwolaj(true); dalejDzien(s); odwolaj(false);
  const zG = ZM.zalegle(s).find((z) => ZM.meczGracza(s, z) && z.kolejka === r3);
  ok(!!zG, `mecz gracza odwołany → zaległy (termin ${zG?.data})`);
  if (zG) {
    const ileWiad = s.wiadomosci.length; const znak = s.wiadomosci[0];
    const dzien = doDnia("zalegly");
    ok(dzien && dzisiaj(s).zalegly === zG, `zaległy mecz gracza w planie tygodnia (${dzisiaj(s).nazwa})`);
    const w0 = s.wiadomosci[0]; dalejDzien(s); void ileWiad; void znak;
    const nowe = []; for (const w of s.wiadomosci) { if (w === w0) break; nowe.push(w.tekst); }
    ok(!!liga().wyniki[zG.kolejka]?.some((w) => w.dom === zG.dom && w.gosc === zG.gosc), "3. zaległy mecz gracza rozegrany w swoim dniu");
    ok(!nowe.some((t) => /nie odbył się w terminie|Termin rezerwowy/.test(t)), "3. bez fałszywego „nie odbył się w terminie” (aura z dnia terminu zastępczego)");
  }
  // ——— 7: brak wolnego dnia — przesunięcie o tydzień ———
  {
    const z: import("../../src/engine/zalegleMecze").ZaleglyMecz = { liga: liga().nazwa, kolejka: 1, dom: s.mojKlub, gosc: liga().kluby.find((k) => k !== s.mojKlub)!, data: "2027-03-10", powod: "test", sezon: s.sezon };
    const t = ZM.przesunZaleglyGracza(s, z, liga());
    ok(z.data === "2027-03-17" && !!t && /przesunął/.test(t), `7. zaległy mecz bez wolnego dnia → tydzień później z wiadomością (${z.data})`);
  }
  // ——— 8: termin zastępczy omija tydzień rundy Pucharu Polski ———
  {
    const lg = liga(), [a, b] = lg.terminarz[5].find(([x, y]) => x !== s.mojKlub && y !== s.mojKlub)!;
    const bez = ZM.terminZastepczy(s, lg, 5, [a, b]);
    const p0 = s.puchar; s.puchar = { ...(p0 ?? {}), faza: "glowny", runda: 1, harmonogram: [6], pole: [a], przeciwnik: null, ostatniMecz: null, nazwaRundy: "", zdobywcaRegion: null, zdobywcaGlowny: null } as typeof s.puchar;
    const zP = ZM.terminZastepczy(s, lg, 5, [a, b]); s.puchar = p0;
    ok(Math.round((zP.getTime() - bez.getTime()) / 864e5) === 7, `8. klub w Pucharze Polski w tygodniu rundy → termin tydzień później (${bez.toISOString().slice(0, 10)} → ${zP.toISOString().slice(0, 10)})`);
  }
  // ——— 6: kalibracja UEFA — zapis z meczu na żywo i wczytanie ———
  {
    const rywal = Object.values(s.kluby).find((k) => k.id !== s.mojKlub && k.zawodnicy.length > 5)!; const zid = rywal.zawodnicy[0];
    const oryg = JSON.stringify([s.zawodnicy[zid].umiej, s.zawodnicy[zid].atrybuty]);
    const x = s as typeof s & { _kalibracjaUefa?: unknown; _uefaNaZywo?: boolean };
    const n = { klub: rywal.id, d: 6, z: {} as Record<string, unknown> };
    for (const id of rywal.zawodnicy) { const z = s.zawodnicy[id]; n.z[id] = [z.at, z.atrybuty ? { ...z.atrybuty } : undefined, z.umiej]; przesunUmiejetnosci(z, 6); }
    x._kalibracjaUefa = n; x._uefaNaZywo = true;
    const zNakladka = JSON.stringify([s.zawodnicy[zid].umiej, s.zawodnicy[zid].atrybuty]);
    const json = KG.bezNakladki(s, () => JSON.stringify(s));
    const s2 = JSON.parse(json) as typeof s & { _kalibracjaUefa?: unknown };
    ok(JSON.stringify([s2.zawodnicy[zid].umiej, s2.zawodnicy[zid].atrybuty]) === oryg && !s2._kalibracjaUefa, "6. w zapisie oryginalne umiejętności gościa, bez nakładki");
    KG.nakladkaPoWczytaniu(s2);
    ok(!!s2._kalibracjaUefa && JSON.stringify([s2.zawodnicy[zid].umiej, s2.zawodnicy[zid].atrybuty]) === zNakladka, "6. po wczytaniu z meczu UEFA na żywo nakładka +δ wraca (te same umiejętności co przed zapisem)");
    KG.zdejmijKalibracjeRywala(s2);
    ok(JSON.stringify([s2.zawodnicy[zid].umiej, s2.zawodnicy[zid].atrybuty]) === oryg, "6. po meczu nakładka zdjęta — oryginały");
    KG.zdejmijKalibracjeRywala(s); delete x._uefaNaZywo;
  }
  console.log(bledy ? `\n✗ ${bledy} niezgodności` : "\n✓ przegląd przełożeń i kalibracji UEFA: wszystkie punkty");
  process.exit(bledy ? 1 : 0);
}
main();
