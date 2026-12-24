// [rozgrywki] Tester kalendarza w grze (dynamiczny): kariera menedżera „Dalej” dzień po dniu przez N sezonów (domyślnie 4:
// 2026/27 + 3 sezony po przejściach), z planu tygodnia (dzien.ts: dzisiaj) zbiera dni meczowe klubu gracza — liga, puchar,
// puchary europejskie — i sprawdza:
//  • brak dwóch meczów klubu tego samego dnia i odstęp ≥ 2 dni między meczami (dzień przerwy);
//  • Ekstraklasa: żadna kolejka ligowa w oknie FIFA (kalendarz.oknaFifa — okna z kalendarza FIFA 2023-2030);
//  • po przejściu sezonu pierwsza kolejka nowego sezonu wypada w tygodniu z kalendarza szczebla (dateKolejki) — nowe daty;
//  • liczba meczów ligowych w sezonie = liczba kolejek ligi.
//   npx tsx scripts/rozgrywki/kalendarzGry.ts [--sezony 4] [--poziom 1] [--sciezka krakow-i] [--ziarno 2026]
import "../testy-gry/srodowisko";
import { ustawZiarno } from "../testy-gry/srodowisko";
const arg = (n: string, d: string) => { const i = process.argv.indexOf(n); return i > 0 && process.argv[i + 1] ? process.argv[i + 1] : d; };
async function main() {
  const { nowaGra } = await import("../../src/engine/swiat");
  const { SCIEZKI } = await import("../../src/data/sciezki");
  const { rozpocznijKariere, nowySezon, przejmijKlub, wolneKlubyDlaZwolnionego } = await import("../../src/engine/sezon");
  const { dalejDzien, dzisiaj } = await import("../../src/engine/dzien");
  const K = await import("../../src/engine/kalendarz");
  const N = Number(arg("--sezony", "4")), poziom = Number(arg("--poziom", "1"));
  ustawZiarno(Number(arg("--ziarno", "2026")));
  const s = nowaGra("Kalendarz w grze", SCIEZKI.find((x) => x.id === arg("--sciezka", "krakow-i"))!);
  const kl = Object.values(s.kluby).find((k) => k.poziom === poziom && !k.rezerwaDla && !k.pozaPiramida)!; rozpocznijKariere(s, kl.id);
  // --stary: kariera ze starego zapisu (wersja kalendarza 2 — migracja jak przy wczytaniu: trwający sezon na starym podziale i datach)
  const stary = process.argv.includes("--stary"); if (stary) { (s as { wersjaKalendarza?: number }).wersjaKalendarza = 2; K.migrujKalendarz(s); }
  const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  const tydz = (d: Date) => iso(K.poniedzialekTygodnia(d));
  const bledy: string[] = []; const wiersze: Record<string, string | number>[] = [];
  for (let n = 0; n < N; n++) {
    const sezon = s.sezon, p = s.kluby[s.mojKlub].poziom, liga = s.ligi[p - 1], nK = liga.terminarz.length, kal = K.kalendarzSzczebla(liga.nazwa, liga.poziom);
    const mecze: { d: string; t: Date; typ: string; liga: string; poz: number; nK: number; kol: number }[] = []; let ostatni = "";
    const pol = K.polowaLigi(s); let zima: Date | null = null; // podział rund z kalendarza szczebla (stary zapis: stary podział w trwającym sezonie)
    for (let i = 0; i < 800 && !s.koniecSezonu; i++) {
      if (s.zwolniony) { const w = wolneKlubyDlaZwolnionego(s)[0]; if (w) przejmijKlub(s, w); else break; }
      const dz = dzisiaj(s); const k = iso(dz.data);
      if ((dz.typ === "mecz" || dz.typ === "puchar" || dz.typ === "europa") && k !== ostatni) { const pz = s.kluby[s.mojKlub].poziom, lg = s.ligi[pz - 1]; mecze.push({ d: k, t: new Date(dz.data), typ: dz.typ, liga: lg?.nazwa ?? "", poz: pz, nK: lg?.terminarz.length ?? 0, kol: s.kolejka }); ostatni = k; } // liga z dnia meczu (zmiana klubu w trakcie sezonu)
      dalejDzien(s);
      if (!zima && s.okres?.rodzaj === "zima") zima = new Date(dzisiaj(s).data);
    }
    if (!s.koniecSezonu) { bledy.push(`sezon ${sezon}: nie doszedł do końca`); break; }
    const lig = mecze.filter((m) => m.typ === "mecz");
    const dzien = new Map<string, number>(); for (const m of mecze) dzien.set(m.d, (dzien.get(m.d) ?? 0) + 1);
    const tenSamDzien = [...dzien.values()].filter((x) => x > 1).length;
    const blisko = mecze.slice(1).filter((m, i) => (m.t.getTime() - mecze[i].t.getTime()) / 864e5 < 2).map((m) => m.d);
    const okna = K.oknaFifa(K.rokJesieni(sezon));
    const wOknie = p === 1 ? lig.filter((m) => okna.some(([a, b]) => m.t >= a && m.t <= b)).map((m) => m.d) : [];
    const pierwsza = lig[0] ? tydz(lig[0].t) === tydz(K.dateKolejki(sezon, lig[0].nK, 0, K.kalendarzSzczebla(lig[0].liga, lig[0].poz))) : false;
    const zmiana = new Set(lig.map((m) => m.liga)).size > 1 || (lig[0] && lig[0].liga !== liga.nazwa);
    // jesień → zima → wiosna: kolejki 0…pol−1 przed przerwą zimową, od pol po niej; pierwsza po przerwie = pol
    const jzw = !zima || zmiana ? true : lig.every((m) => (m.kol < pol) === (m.t < zima!)) && lig.find((m) => m.t >= zima!)?.kol === pol;
    if (!jzw) bledy.push(`sezon ${sezon}: kolejność jesień → zima → wiosna złamana (przerwa od ${zima ? iso(zima) : "—"}, jesień ${pol} kolejek; po przerwie: ${lig.filter((m) => m.t >= zima!).slice(0, 2).map((m) => `${m.kol + 1}. ${m.d}`).join(", ")}; przed: ${lig.filter((m) => m.t < zima!).slice(-2).map((m) => `${m.kol + 1}. ${m.d}`).join(", ")})`);
    const ok = jzw && !tenSamDzien && !blisko.length && !wOknie.length && pierwsza && (zmiana || lig.length === nK); // zmiana klubu w trakcie sezonu: liczba meczów może się różnić
    wiersze.push({ sezon: `${K.rokJesieni(sezon)}/${(K.rokJesieni(sezon) + 1) % 100}`, liga: (lig[0]?.liga ?? liga.nazwa).slice(0, 28) + (zmiana ? " *" : ""), ligowe: `${lig.length}/${nK}`, puchar: mecze.filter((m) => m.typ === "puchar").length, uefa: mecze.filter((m) => m.typ === "europa").length,
      "1. kolejka": lig[0]?.d ?? "—", jesień: pol, zima: zima ? iso(zima) : "—", ostatnia: lig[lig.length - 1]?.d ?? "—", "ten sam dzień": tenSamDzien, "<2 dni": blisko.length, "w oknie FIFA": p === 1 ? wOknie.length : "—", ok: ok ? "✓" : "✗" });
    if (!ok) bledy.push(`sezon ${sezon} (${liga.nazwa}): ligowe ${lig.length}/${nK}${pierwsza ? "" : ", 1. kolejka poza tygodniem z kalendarza"}${tenSamDzien ? `, ${tenSamDzien}× dwa mecze jednego dnia` : ""}${blisko.length ? `, odstęp < 2 dni: ${blisko.join(", ")}` : ""}${wOknie.length ? `, w oknie FIFA: ${wOknie.join(", ")}` : ""}`);
    if (n < N - 1) nowySezon(s);
  }
  console.table(wiersze);
  if (bledy.length) { console.log(`\n✗ ${bledy.length}:\n  ` + bledy.join("\n  ")); process.exit(1); }
  console.log(`\n✓ kalendarz w grze: ${N} sezonów, przejścia sezonu na nowe daty bez kolizji`);
}
main();
