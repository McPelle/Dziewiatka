// Kontrole nowego meczu 3D (sesja 4) — wołane z parytetu trybów (sekcje 140–159) i samodzielnie:
//   npx tsx scripts/mecz3d/kontrole.ts
// Każda kontrola zwraca listę [warunek, opis]; tester parytetu zamienia je na ✓/✗.
import { PAUZA } from "../../src/engine/swiat";
import { rozpocznijMeczNaZywo } from "../../src/engine/meczNaZywo";
import type { StanGry } from "../../src/engine/types";
import { nastepnaMinuta, odgrywaczMeczu, znani } from "../../src/ui/mecz3d/most";
import { skrot } from "../../src/ui/mecz3d/rdzen/los";
import { MeczFP3D, odgrywaczFP } from "../../src/ui/mecz3d/mostFP";
import { zrodloProbneFP } from "./zrodloProbneFP";
export { zrodloProbneFP };
import { celuj, symuluj, R } from "../../src/ui/mecz3d/rdzen/pilka";
import { BOISKO, nawierzchnia, ustawDyscypline } from "../../src/ui/mecz3d/rdzen/stale";
import { bokMapyCieni, obnizkaPoAwariach, probkiMsaaEkranu, PROFILE, profilPoAwariach, profilWgGracza, RegulatorJakosci, SZCZEBLE, wykryjProfil } from "../../src/ui/mecz3d/wydajnosc";
import { testyNawierzchni } from "./laboratorium";
import { WZORCE_NAWIERZCHNI } from "./wzorce3d";

export type Kontrola = [boolean, string];

/** Mecz ligowy dwóch klubów AI rozegrany przez silnik + rdzeń 3D (tryb skrótu, jak w meczu z grą). */
export function meczRdzenia(s: StanGry, tryb: "skrot" | "pelny" = "skrot", poziom = 1, aiSesji6 = false) {
  const liga = s.ligi[poziom - 1] ?? s.ligi[0];
  if (!s.kluby[s.mojKlub]) s.mojKlub = liga.kluby[0]; // świat z kreatora kariery zawodnika (kopia): klub odniesienia dla zasad zmian
  const [d, g] = liga.terminarz[0].find(([a, b]) => a !== PAUZA && b !== PAUZA && a !== s.mojKlub && b !== s.mojKlub)!;
  const m = rozpocznijMeczNaZywo(s, d, g);
  const o = odgrywaczMeczu(s, m, { tryb, aiSesji6 });
  let bladGoli = 0, bladStrz = 0, zawis = 0, nan = 0;
  while (!m.koniec) {
    const { wejscie } = nastepnaMinuta(s, m, znani(o));
    const e0 = o.zdarzenia.length; o.minuta(wejscie);
    let n = 0; while (!o.gotowa && n < 60 * 240) { o.krok(1 / 60); n++; }
    if (n >= 60 * 240) zawis++;
    // strażnik NaN/nieskończoności: piłka i wszystkie ciała po każdej minucie
    if (![...o.pilka.p, ...o.pilka.v].every(Number.isFinite) || [...o.ciala.values()].some((c) => ![...c.p, ...c.v].every(Number.isFinite))) nan++;
    const nowe = o.zdarzenia.slice(e0);
    if (nowe.filter((z) => z.typ === "gol").length !== wejscie.delta.gole[0] + wejscie.delta.gole[1]) bladGoli++;
    if (nowe.filter((z) => z.typ === "strzal").length !== wejscie.delta.strz[0] + wejscie.delta.strz[1]) bladStrz++;
  }
  const odcisk = skrot(o.zdarzenia.map((z) => `${z.typ}${z.kto ?? ""}${z.x.toFixed(2)}${z.z.toFixed(2)}`).join("|"));
  return { m, o, bladGoli, bladStrz, zawis, nan, odcisk, gole3D: o.zdarzenia.filter((z) => z.typ === "gol").length };
}

/** 140: parytet wyniku — 3D = silnik (gole, strzały co do minuty), bez zawieszeń; ten sam rdzeń w obu karierach. */
export function kontrolaParytetu(swiaty: [string, StanGry][]): Kontrola[] {
  const out: Kontrola[] = [];
  for (const [tryb, s0] of swiaty) {
    const s = JSON.parse(JSON.stringify(s0)) as StanGry;
    for (const poziom of [1, 5]) {
    const r = meczRdzenia(JSON.parse(JSON.stringify(s)) as StanGry, "skrot", poziom);
    out.push([r.bladGoli === 0 && r.gole3D === r.m.gd + r.m.gg, `${tryb}, szczebel ${poziom}: gole w 3D = gole silnika (${r.gole3D} = ${r.m.gd}:${r.m.gg}), zgodność w każdej minucie`]);
    out.push([r.bladStrz === 0, `${tryb}: strzały w 3D = strzały silnika w każdej minucie (${r.m.staty.strz.join("+")})`]);
    out.push([r.zawis === 0, `${tryb}: żadna minuta odgrywacza nie zawisła`]);
    out.push([r.nan === 0, `${tryb}, szczebel ${poziom}: brak NaN/nieskończoności w pozycjach i prędkościach piłki i ciał (każda minuta)`]);
    }
  }
  return out;
}

/** 141: determinizm — ten sam mecz (ziarno) dwa razy = identyczny przebieg 3D (zdarzenia, pozycje). */
export function kontrolaDeterminizmu(s0: StanGry, ustawZiarno: (n: number) => void): Kontrola[] {
  const raz = (ai6: boolean) => { ustawZiarno(9140); const s = JSON.parse(JSON.stringify(s0)) as StanGry; return meczRdzenia(s, "skrot", 1, ai6).odcisk; };
  const a = raz(false), b = raz(false), c = raz(true), d = raz(true);
  // dyscyplina (jeden pipeline 1:1): przełączenie na wymiary futsalu i powrót do 11 × 11 — przebieg bit w bit jak domyślny
  ustawDyscypline({ boisko: { dl: 40, sz: 20 }, bramka: { szer: 3, wys: 2, slupek: 0.08, glebokosc: 1 } }); const futsalDl = BOISKO.dl;
  ustawDyscypline(null); const e = raz(false);
  return [
    [futsalDl === 40 && e === a && BOISKO.dl === 105, `dyscyplina: wymiary futsalu (40 m) → powrót do 11 × 11 → identyczny przebieg (${e.toString(16)} = ${a.toString(16)})`],
    [a === b, `ten sam mecz z tego samego ziarna → identyczny przebieg 3D (odcisk ${a.toString(16)})`],
    [c === d, `AI zawodnika sesji 6: to samo ziarno → te same intencje i przebieg 3D (odcisk ${c.toString(16)})`],
  ];
}

/** 141: migawka stanu (zapis w trakcie meczu): przerwanie w połowie minuty → JSON → nowy odgrywacz → dalej krok w krok
 *  identycznie jak bez przerwy (zdarzenia, położenia piłki i ciał). */
export function kontrolaMigawki(s0: StanGry, ustawZiarno: (n: number) => void): Kontrola[] {
  ustawZiarno(9141);
  const s = JSON.parse(JSON.stringify(s0)) as StanGry, liga = s.ligi[0];
  if (!s.kluby[s.mojKlub]) s.mojKlub = liga.kluby[0];
  const [d, g] = liga.terminarz[0].find(([a, b]) => a !== PAUZA && b !== PAUZA && a !== s.mojKlub && b !== s.mojKlub)!;
  const m = rozpocznijMeczNaZywo(s, d, g);
  const A = odgrywaczMeczu(s, m, { tryb: "skrot", aiSesji6: false });
  const wejscia: ReturnType<typeof nastepnaMinuta>["wejscie"][] = []; let snap = "", zdSnap = 0;
  const odc = (o: typeof A, od: number) => skrot(o.zdarzenia.slice(od).map((z) => `${z.typ}${z.kto ?? ""}${z.x.toFixed(4)}${z.z.toFixed(4)}`).join("|") + "#" + o.pilka.p.map((v) => v.toFixed(5)).join(",") + [...o.ciala.values()].map((c) => c.p.map((v) => v.toFixed(4)).join(",")).join(";"));
  for (let k = 0; k < 6; k++) {
    const { wejscie } = nastepnaMinuta(s, m, znani(A)); wejscia.push(wejscie); A.minuta(wejscie);
    let n = 0; while (!A.gotowa && n < 60 * 240) { A.krok(1 / 60); n++; if (k === 2 && n === 150) { snap = JSON.stringify(A.migawkaStanu()); zdSnap = A.zdarzenia.length; } }
  }
  const B = odgrywaczMeczu(s, m, { tryb: "skrot", aiSesji6: false });
  B.przywrocStan(JSON.parse(snap));
  let n = 150; while (!B.gotowa && n < 60 * 240) { B.krok(1 / 60); n++; }
  for (let k = 3; k < 6; k++) { B.minuta(wejscia[k]); let q = 0; while (!B.gotowa && q < 60 * 240) { B.krok(1 / 60); q++; } }
  const a = odc(A, zdSnap), b = odc(B, zdSnap);
  return [[a === b && snap.length > 0, `migawka stanu w połowie minuty → JSON (${Math.round(snap.length / 1024)} kB) → nowy odgrywacz: dalej krok w krok identycznie (${a.toString(16)} = ${b.toString(16)})`]];
}

/** 142: fizyka piłki — normy FIFA nawierzchni, celowanie trafia w cel, strzał nie przekracza granic testów. */
/** Hala (jeden pipeline z 11 × 11): wymiary futsalu 40 × 20 m, 5 na 5, parkiet z profilu (e = 0,535 z Przepisu 2), AI sesji 6 w trybie
 *  „futsal” — rdzeń gra bez NaN, piłka zostaje w hali, ten sam przebieg z tego samego ziarna. Sekwencje: zastępczo z silnika 11 × 11
 *  (współrzędne 0–100 skalują się do boiska); właściwe minuty futsalu — silnik sesji 3. */
export function kontrolaHali(s0: StanGry, ustawZiarno: (n: number) => void): Kontrola[] {
  const raz = () => {
    ustawZiarno(9150); const s = JSON.parse(JSON.stringify(s0)) as StanGry; const liga = s.ligi[0]; if (!s.kluby[s.mojKlub]) s.mojKlub = liga.kluby[0];
    const [d, g] = liga.terminarz[0].find(([a, b]) => a !== PAUZA && b !== PAUZA && a !== s.mojKlub && b !== s.mojKlub)!;
    const m = rozpocznijMeczNaZywo(s, d, g); m.dom.naBoisku = m.dom.naBoisku.slice(0, 5); m.gosc.naBoisku = m.gosc.naBoisku.slice(0, 5);
    ustawDyscypline({ boisko: { dl: 40, sz: 20 }, bramka: { szer: 3, wys: 2, slupek: 0.08, glebokosc: 1 }, pilka: { obwod: 0.63, masa: 0.42 } });
    const o = odgrywaczMeczu(s, m, { tryb: "skrot", aiSesji6: true, dyscyplina: "futsal", podloze: { e: 0.535, mu: 0.5, crr: 0.02 } });
    let nan = 0, poza = 0, min = 0;
    while (!m.koniec && min++ < 20) { const { wejscie } = nastepnaMinuta(s, m, znani(o)); o.minuta(wejscie); let n = 0; while (!o.gotowa && n < 60 * 240) { o.krok(1 / 60); n++;
        if (n % 30 === 0 && (Math.abs(o.pilka.p[0]) > 20 + 4 || Math.abs(o.pilka.p[2]) > 10 + 4)) poza++; }
      if (![...o.pilka.p, ...o.pilka.v].every(Number.isFinite) || [...o.ciala.values()].some((c) => ![...c.p, ...c.v].every(Number.isFinite))) nan++; }
    const odc = skrot(o.zdarzenia.map((z) => `${z.typ}${z.x.toFixed(2)}${z.z.toFixed(2)}`).join("|")); const nCial = o.ciala.size;
    ustawDyscypline(null); return { nan, poza, odc, nCial };
  };
  const a = raz(), b = raz();
  return [[a.nan === 0 && a.poza === 0 && a.nCial === 10 && a.odc === b.odc, `hala (futsal 40 × 20 m, 5 na 5, parkiet e 0,535): 20 minut bez NaN (${a.nan}), piłka w hali (poza: ${a.poza}), ${a.nCial} zawodników, ten sam przebieg z ziarna (${a.odc.toString(16)} = ${b.odc.toString(16)})`]];
}

/** 141: mecz hali z minut silnika hali (most mostFP): gole 3D = gole silnika, osłabienie po czerwonej (Przepis 3: 2 min), bez NaN. */
export function kontrolaMeczuFP(): Kontrola[] {
  const out: Kontrola[] = [];
  for (const [dysc, wym] of [["futsal", { boisko: { dl: 40, sz: 20 }, bramka: { szer: 3, wys: 2, slupek: 0.08, glebokosc: 1 }, pilka: { obwod: 0.63, masa: 0.42 } }],
    ["plaza", { boisko: { dl: 37, sz: 28 }, bramka: { szer: 5.5, wys: 2.2, slupek: 0.1, glebokosc: 1.5 }, pilka: { obwod: 0.69, masa: 0.42 } }]] as const) {
    const raz = () => {
      ustawDyscypline(wym); const z = zrodloProbneFP(dysc), M = new MeczFP3D(z);
      const o = odgrywaczFP(z, { podloze: dysc === "futsal" ? { e: 0.535, mu: 0.5, crr: 0.02 } : { e: 0.3, mu: 0.8, crr: 0.15 } });
      let nan = 0, poza = 0; const liczba: number[] = [];
      while (!M.koniec) { o.minuta(M.nastepna()); let n = 0; while (!o.gotowa && n < 60 * 240) { o.krok(1 / 60); n++;
          if (n % 30 === 0 && (Math.abs(o.pilka.p[0]) > BOISKO.dl / 2 + 4 || Math.abs(o.pilka.p[2]) > BOISKO.sz / 2 + 4)) poza++; }
        if (![...o.pilka.p, ...o.pilka.v].every(Number.isFinite)) nan++; liczba.push([...o.ciala.values()].filter((c) => c.sd === 1 && !o.sedziowie.has(c.id)).length); }
      const gole = o.zdarzenia.filter((e) => e.typ === "gol").length, odc = skrot(o.zdarzenia.map((e) => `${e.typ}${e.x.toFixed(2)}${e.z.toFixed(2)}`).join("|"));
      ustawDyscypline(null); return { nan, poza, gole, odc, liczba, wynik: M.gole };
    };
    const a = raz(), b = raz();
    out.push([a.nan === 0 && a.poza === 0 && a.gole === a.wynik[0] + a.wynik[1] && a.odc === b.odc,
      `${dysc === "futsal" ? "futsal" : "plaża"} z minut silnika hali (mostFP): ${a.wynik[0]}:${a.wynik[1]} silnika = ${a.gole} goli 3D, bez NaN (${a.nan}), piłka na boisku (poza: ${a.poza}), ten sam przebieg (${a.odc.toString(16)} = ${b.odc.toString(16)})`]);
    out.push([a.liczba[14] === 4 && a.liczba[15] === 4 && a.liczba[16] === 5 && a.liczba[13] === 5,
      `${dysc === "futsal" ? "futsal" : "plaża"}: czerwona w 15′ → goście w 4 do gola drużyny w przewadze (16′) — wtedy rezerwowy (Przepis 3: 2 min albo gol przewagi) — na boisku 14′–17′: ${a.liczba.slice(13, 17).join(", ")}`]);
  }
  return out;
}

export function kontrolaFizyki(): Kontrola[] {
  const out: Kontrola[] = [];
  for (const t of testyNawierzchni()) {
    out.push([t.odbicie >= WZORCE_NAWIERZCHNI.odbicie[0] && t.odbicie <= WZORCE_NAWIERZCHNI.odbicie[1], `murawa ${t.nawierzchnia}: odbicie z 2 m = ${t.odbicie.toFixed(2)} m (FIFA Quality: 0,60–1,00)`]);
    out.push([t.toczenie >= WZORCE_NAWIERZCHNI.toczenie[0] && t.toczenie <= WZORCE_NAWIERZCHNI.toczenie[1], `murawa ${t.nawierzchnia}: toczenie z rampy 1 m = ${t.toczenie.toFixed(1)} m (FIFA Quality: 4–10)`]);
  }
  const naw = nawierzchnia({});
  const c = celuj({ start: [30, R, 5], cel: [52.7, 1.5, 2.6], v: 27, krec: 9 }, { naw });
  const e = symuluj({ p: [30, R, 5], v: c.v, w: c.w, ziemia: false }, c.T, { naw, bramki: false });
  out.push([c.blad < 0.1 && Math.abs(Math.hypot(...c.v) - 27) < 0.5, `strzał podkręcony 27 m/s trafia w cel z silnika (błąd ${(c.blad * 100).toFixed(1)} cm)`]);
  // Magnus: podkręcona piłka (bez celowania) skręca w stronę wynikającą z ω × v
  const s1 = symuluj({ p: [0, 1, 0], v: [25, 3, 0], w: [0, 9, 0], ziemia: false }, 1, { naw, bramki: false });
  out.push([s1.p[2] < -0.5, `efekt Magnusa: rotacja wokół osi pionowej (+) zakrzywia lot w −z (${s1.p[2].toFixed(2)} m po 1 s)`]);
  void e;
  return out;
}

/** 143: regulator jakości — profil iPhone 17 Pro Max startuje w 4K; przy przeciążeniu schodzi płynnie (najpierw rozdzielczość). */
export function kontrolaWydajnosci(): Kontrola[] {
  const out: Kontrola[] = [];
  out.push([wykryjProfil({ ua: "Mozilla/5.0 (iPhone; CPU iPhone OS 26_1 like Mac OS X)", szer: 440, wys: 956, dpr: 3 }) === "iphone17promax", "iPhone 440×956 pt @3× rozpoznany jako „iPhone 17 Pro Max · 4K”"]);
  out.push([wykryjProfil({ ua: "Mozilla/5.0 (Linux; Android 11)", szer: 360, wys: 760, dpr: 2, rdzenie: 4, pamiecGB: 2 }) === "slaby", "Android z 4 rdzeniami i 2 GB → profil „słaby telefon”"]);
  out.push([wykryjProfil({ ua: "Mozilla/5.0 (Linux; Android 12)", szer: 400, wys: 880, dpr: 2.6, rdzenie: 8, pamiecGB: 4, gpu: "Mali-G52 MC2" }) === "slaby", "najsłabszy wspierany Android (Mali-G52, 4 GB) → profil „słaby telefon” (auto: rozdzielczość, LOD, cienie, tłum — mechanika bez zmian)"]);
  const r = new RegulatorJakosci(PROFILE.iphone17promax);
  out.push([r.jakosc.nazwa === "4K" && r.st.skala === 1, "iPhone 17 Pro Max: start na szczeblu 4K, pełna rozdzielczość"]);
  for (let i = 0; i < 60 * 3; i++) r.klatka(16.2); // 3 s w budżecie
  out.push([r.st.zmiany === 0, "60 kl./s w budżecie (16,2 ms) — brak zmian jakości"]);
  const przed = r.st.skala; for (let i = 0; i < 40 * 2; i++) r.klatka(25); // 2 s przeciążenia (40 kl./s)
  out.push([r.st.skala < przed && r.st.skala >= przed - 0.1 && r.jakosc.nazwa === "4K", `przeciążenie: najpierw rozdzielczość w dół małym krokiem (${przed} → ${r.st.skala}), szczebel bez zmian`]);
  const slaby = new RegulatorJakosci(PROFILE.slaby); let ost = slaby.st.skala, skok = 0;
  for (let i = 0; i < 20 * 30; i++) { slaby.klatka(55); skok = Math.max(skok, Math.abs(slaby.st.skala - ost)); ost = slaby.st.skala; }
  out.push([slaby.jakosc.nazwa === "minimalna" && skok <= 0.16, `słaby telefon (18 kl./s): zejście do „minimalnej” bez dużych skoków skali (maks. ${skok.toFixed(2)})`]);
  // 2.1.26 — pamięć na iPhonie (zgłoszenie gracza 25.12: mecz 3D zamykał stronę w Safari)
  const gest = [1, 0.95, 0.8, 0.6].map((k) => probkiMsaaEkranu(3, 3 * k, 4));
  out.push([gest.every((n) => n === 0) && probkiMsaaEkranu(2, 2, 4) === 4 && probkiMsaaEkranu(2, 1.2, 4) === 4, `ekran ×3: spadek rozdzielczości przy przeciążeniu nie włącza MSAA (${gest.join(", ")}); ekran ×2 bez zmian (4)`]);
  out.push([bokMapyCieni(SZCZEBLE[4], true) === 2048 && bokMapyCieni(SZCZEBLE[4], false) === 4096 && bokMapyCieni(SZCZEBLE[3], true) === 2048 && bokMapyCieni(SZCZEBLE[2], true) === 1024, "mapa cieni: iPhone najwyżej 2048 (32 MB zamiast 128 MB), inne urządzenia 4K 4096"]);
  const T = 1_800_000_000_000, D = 86_400_000, aw = (dni: number, wersja: string, ekran = "mecz", przyczyna = "awaria") => ({ kiedy: T - dni * D, przyczyna, poprzednia: { ekran, wersja } });
  const ob = [[], [aw(0, "b")], [aw(0, "b"), aw(1, "b")], [aw(1, "a"), aw(2, "a")], [aw(5, "a"), aw(20, "b")], [aw(0, "b", "konferencja"), aw(0, "b", "mecz", "tlo")]].map((h) => obnizkaPoAwariach(h, "b", T));
  out.push([ob.join() === "0,1,2,1,0,0", `awaria strony w meczu 3D: następny mecz lżejszy o szczebel, dawna wersja najwyżej o jeden, zejście w tło i inne ekrany nie liczą się (${ob.join(", ")})`]);
  const wg = ["slaby", "sredni", "wysoki", "ultra", "auto"].map((u) => new RegulatorJakosci(profilWgGracza(PROFILE.iphone17promax, u, 3))); for (const r of wg) for (let i = 0; i < 60 * 60; i++) r.klatka(9);
  out.push([wg.map((r) => `${r.jakosc.nazwa} ${r.rozmiar(956, 440, 3).w}`).join() === "niska 1672,średnia 2151,wysoka 2868,4K 2868,4K 2868" && profilWgGracza(PROFILE.slaby, "ultra", 2) === PROFILE.slaby && profilWgGracza(PROFILE.iphoneSlaby, "wysoki", 2).szczebelStartowy === 1, `jakość wybrana przez gracza obowiązuje też w meczu (${wg.map((r) => `${r.jakosc.nazwa} ${r.rozmiar(956, 440, 3).w}`).join()})`]);
  const pa = [0, 1, 2, 9].map((o) => new RegulatorJakosci(profilPoAwariach(PROFILE.iphone17promax, o))); for (let i = 0; i < 60 * 60; i++) pa[1].klatka(9);
  out.push([pa.map((x) => x.jakosc.nazwa).join() === "4K,wysoka,średnia,niska" && profilPoAwariach(PROFILE.slaby, 3).szczebelStartowy === 1, `po awarii: start 4K → wysoka → średnia → niska i regulator nie wraca wyżej (${pa.map((x) => x.jakosc.nazwa).join(", ")})`]);
  const roz = r.rozmiar(440, 956, 3);
  out.push([roz.w * roz.h <= PROFILE.iphone17promax.pikseleMax + 1, `bufor renderowania iPhone'a w limicie 4K (${roz.w}×${roz.h})`]);
  return out;
}

if (process.argv[1]?.includes("kontrole")) {
  void (async () => {
    const { ustawZiarno } = await import("../testy-gry/srodowisko");
    const { nowaGra } = await import("../../src/engine/swiat");
    ustawZiarno(4242); const s = nowaGra("Kontrole 3D"); s.mojKlub = s.ligi[0].kluby[0];
    const wszystkie = [...kontrolaParytetu([["menedżer", s]]), ...kontrolaDeterminizmu(s, ustawZiarno), ...kontrolaMigawki(s, ustawZiarno), ...kontrolaHali(s, ustawZiarno), ...kontrolaMeczuFP(), ...kontrolaFizyki(), ...kontrolaWydajnosci()];
    for (const [w, o] of wszystkie) console.log(`${w ? "✓" : "✗"} ${o}`);
    process.exit(wszystkie.every(([w]) => w) ? 0 : 1);
  })();
}
