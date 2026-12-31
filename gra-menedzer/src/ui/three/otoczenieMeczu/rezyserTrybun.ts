// REŻYSER TRYBUN — reakcje publiki na przebieg meczu na żywo (czysty moduł, bez three.js; deterministyczny z ziarna).
// Czyta stan MeczLive (kartki, rzuty karne, VAR i gole nieuznane, wynik, koniec) i zwraca impulsy dla uniformów tłumu
// (stadion3d: emocje gospodarzy/gości, „och”, gwizdy, doping, fala, latarki, wychodzenie) oraz zdarzenia dźwiękowe.
// Skala wg szczebla z planu otoczenia (plan.ts): fala tylko na dużych stadionach, latarki wieczorem na dużych obiektach,
// wychodzenie przy wysokiej porażce gospodarzy (od minuty i straty zależnej od szczebla), garstka przy barierce reaguje słabiej.
// Mecz3D woła `krok` raz na klatkę (tani: porównuje liczniki), wynik łączy z dotychczasowymi reakcjami przez max().
import type { MeczLive } from "../../../engine/meczNaZywo";
import type { PlanOtoczenia } from "./plan";

export type DzwiekTrybun = { typ: "gwizdy" | "oklaski" | "ooo" | "gol" | "zawod"; sila: number; dom?: boolean };

export interface ImpulsTrybun {
  emD: number; emG: number; och: number; gwizdy: number; doping: number; dopingG: number;
  /** fala meksykańska 0..1 (obwiednia startu i końca) */ fala: number;
  latarki: boolean;
  /** ułamek widzów, który już wyszedł (0..1) */ wychodza: number;
}

/** Fragment stanu meczu czytany przez reżysera (testy podają własne obiekty). */
export type MeczTrybun = Pick<MeczLive, "min" | "polowa" | "gd" | "gg" | "koniec" | "kartki" | "komentarz" | "dom" | "gosc"> & Partial<Pick<MeczLive, "prowadzacyTeraz" | "prowadzacyGosciTeraz" | "puchar" | "karne" | "derby">>;

export interface KontekstKroku {
  /** gra toczy się (nie tunel, nie powtórka, nie przerwa) */ gra: boolean;
  /** gospodarze właśnie się cieszą z gola (koniec celebracji — dobry moment na falę) */ celebracjaDom?: boolean;
  /** akcja pod bramką (fala nie startuje w groźnej sytuacji) */ akcjaPodBramka?: boolean;
  wieczor?: boolean;
}

export interface RezyserTrybun {
  krok(dt: number, m: MeczTrybun, k: KontekstKroku): ImpulsTrybun;
  /** zdarzenia dźwiękowe od ostatniego wywołania (Mecz3D przekazuje je do dźwięku trybun) */
  dzwieki(): DzwiekTrybun[];
  /** log reakcji (tester) */
  log: string[];
  /** studio / tester: wymuszenie reakcji (gol, kartkaDom, kartkaGosc, karnyGosc, fala, latarki, wychodza, koniecWygrana, koniecPorazka) */
  wymus(typ: string): void;
}

const mulberry = (a: number) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };

export function nowyRezyserTrybun(plan: PlanOtoczenia, ziarno: number): RezyserTrybun {
  const los = mulberry(ziarno ^ 0x9e3779b9);
  const S = plan.trybuny.sila;
  let falaPrzerwa = 0, nKart = -1, nKom = -1, koniecByl = false, czas = 0, karnyMin = "";
  // stany zanikające (sekundy)
  let ostP: string | null = null, ostPG: string | null = null;
  let gwT = 0, gwS = 0, ochT = 0, emDT = 0, emDS = 0, emGT = 0, emGS = 0, dopT = 0, dopGT = 0, falaT = 0, latT = 0, wychodza = 0, poKoncuT = 0;
  const FALA = 14;
  const out: ImpulsTrybun = { emD: 0, emG: 0, och: 0, gwizdy: 0, doping: 0, dopingG: 0, fala: 0, latarki: false, wychodza: 0 };
  let kolejka: DzwiekTrybun[] = [];
  let wymLat = 0, wymWych = 0;
  const log: string[] = [];
  const zapisz = (t: string, m: MeczTrybun) => { if (log.length < 400) log.push(`${m.min}' ${t}`); };
  const gwizdy = (s: number, t: number) => { gwT = Math.max(gwT, t); gwS = Math.max(gwS, s * S); kolejka.push({ typ: "gwizdy", sila: s * S }); };
  const radoscD = (s: number, t: number) => { emDT = Math.max(emDT, t); emDS = Math.max(emDS, s); };
  const radoscG = (s: number, t: number) => { emGT = Math.max(emGT, t); emGS = Math.max(emGS, s); };

  function krok(dt: number, m: MeczTrybun, k: KontekstKroku): ImpulsTrybun {
    czas += dt;
    const domId = m.dom.klubId;
    // ——— kartki: gwizdy na sędziego przy kartce dla gospodarzy, radość przy kartce dla gości ———
    if (nKart < 0) nKart = m.kartki.length;
    while (nKart < m.kartki.length) {
      const c = m.kartki[nKart++], dlaDom = c.klubId === domId, czerw = c.typ === "czerwona";
      if (dlaDom) { gwizdy(czerw ? 1 : 0.55, czerw ? 7 : 3); radoscG(czerw ? 0.8 : 0.4, 2.5); zapisz(`${czerw ? "czerwona" : "żółta"} dla gospodarzy — gwizdy na sędziego`, m); }
      else { radoscD(czerw ? 0.85 : 0.45, czerw ? 3.5 : 2); if (czerw) { dopT = Math.max(dopT, 10); kolejka.push({ typ: "oklaski", sila: 0.7 * S, dom: true }); } gwT = Math.max(gwT, czerw ? 2 : 0); zapisz(`${czerw ? "czerwona" : "żółta"} dla gości — trybuna gospodarzy się cieszy`, m); }
    }
    // ——— komentarz: karne, VAR, gol nieuznany, decyzje ———
    { // PK43: sektor podchwytuje to, co zaintonował prowadzący
      const p = m.prowadzacyTeraz ? `${m.prowadzacyTeraz.min}${m.prowadzacyTeraz.tekst}` : "", g = m.prowadzacyGosciTeraz ? `${m.prowadzacyGosciTeraz.min}${m.prowadzacyGosciTeraz.tekst}` : "";
      if (p !== ostP) { if (p && ostP !== null) dopT = Math.max(dopT, 9); ostP = p; } if (g !== ostPG) { if (g && ostPG !== null) dopGT = Math.max(dopGT, 9); ostPG = g; } }
    if (nKom < 0) nKom = m.komentarz.length;
    if (m.komentarz.length > nKom) {
      const nowe = m.komentarz.slice(0, m.komentarz.length - nKom); nKom = m.komentarz.length;
      for (const c of nowe.reverse()) {
        const t = c.tekst;
        if (c.typ === "karny" && !m.karne && c.strona && karnyMin !== c.min + c.strona) { karnyMin = c.min + c.strona; // jedna reakcja na rzut karny (podyktowanie + wykonanie to dwa wpisy)
          if (c.strona === "dom") { radoscD(0.75, 3); ochT = Math.max(ochT, 1.4); zapisz("karny dla gospodarzy — trybuna wstaje", m); }
          else { gwizdy(1, 6); radoscG(0.8, 3); zapisz("karny dla gości — gwizdy", m); }
        } else if (c.typ === "var") {
          const nieuzn = /nieuzna|anulow|odwołuje|nie uzna/i.test(t);
          if (nieuzn && c.strona === "dom") { gwizdy(1, 8); emDT = 0; zapisz("gol gospodarzy nieuznany — gwizdy", m); }
          else if (nieuzn && c.strona === "gosc") { radoscD(0.9, 3.5); kolejka.push({ typ: "gol", sila: 0.5 * S, dom: true }); zapisz("gol gości nieuznany — ulga i radość", m); }
          else { ochT = Math.max(ochT, 1.2); zapisz("decyzja sędziego pod lupą — napięcie na trybunach", m); }
        } else if (c.typ === "akcja" && /spalon/i.test(t) && c.strona === "dom") { gwizdy(0.35, 1.5); }
        else if (c.typ === "info" && /doliczon/i.test(t) && m.polowa === 2 && m.gd - m.gg === 0) dopT = Math.max(dopT, 8); // końcówka na remis — doping
      }
    }
    // ——— koniec meczu ———
    if (m.koniec && !koniecByl) {
      koniecByl = true; poKoncuT = 0;
      const r = m.gd - m.gg;
      if (r > 0) { radoscD(1, 9); dopT = 16; kolejka.push({ typ: "oklaski", sila: 1 * S, dom: true }); if (plan.trybuny.latarki.mozliwe && k.wieczor) latT = 20; zapisz("koniec — wygrana, trybuny śpiewają", m); }
      else if (r === 0) { radoscD(0.3, 3); kolejka.push({ typ: "oklaski", sila: 0.45 * S, dom: true }); zapisz("koniec — remis, oklaski", m); }
      else { const ostro = r <= -2 || !!m.derby; if (ostro) gwizdy(1, 12); else kolejka.push({ typ: "oklaski", sila: 0.35 * S, dom: true }); radoscG(1, 10); dopGT = 14; zapisz(`koniec — porażka${ostro ? ", gwizdy" : ", oklaski za walkę"}`, m); }
    }
    if (m.koniec) poKoncuT += dt;
    // ——— fala: tylko duże stadiony, przy prowadzeniu ≥ 2, w spokojnej fazie gry (albo po radości z gola) ———
    const prow = m.gd - m.gg;
    if (plan.trybuny.fala.mozliwa && falaT <= 0 && falaPrzerwa <= 0 && !m.koniec && k.gra && !k.akcjaPodBramka) {
      const p = (prow >= 2 ? plan.trybuny.fala.szansa : prow === 1 && m.min >= 75 ? plan.trybuny.fala.szansa * 0.3 : 0) * dt + (k.celebracjaDom ? 0.08 * dt : 0);
      if (los() < p) { falaT = FALA; falaPrzerwa = 150 + los() * 240; zapisz("fala meksykańska", m); } // kolejna nie wcześniej niż za 3–6 min
    }
    falaT = Math.max(0, falaT - dt); falaPrzerwa -= dt;
    // ——— latarki telefonów: wieczorem na dużym obiekcie — końcówka wygranego/ważnego meczu, fala, koniec ———
    const wazny = !!(m.derby || m.puchar);
    const latTeraz = wymLat > 0 || (plan.trybuny.latarki.mozliwe && !!k.wieczor && (latT > 0 || falaT > 0 || (m.min >= 85 && (prow > 0 || wazny) && !m.koniec)));
    wymLat = Math.max(0, wymLat - dt);
    latT = Math.max(0, latT - dt);
    // ——— wychodzenie: wysoka porażka gospodarzy — najpierw pojedynczy, potem całe rzędy; po końcowym gwizdku szybciej ———
    const strata = m.gg - m.gd, w = plan.trybuny.wychodzenie;
    let cel = 0;
    if (strata >= w.odStraty && (m.polowa ?? 1) >= 2 && m.min >= w.odMin) cel = Math.min(w.maks, ((m.min - w.odMin) / Math.max(8, 92 - w.odMin)) * w.maks * (0.6 + 0.2 * (strata - w.odStraty + 1)));
    if (m.koniec && strata > 0) cel = Math.max(cel, Math.min(0.9, poKoncuT / 40) * (strata >= 2 ? 0.8 : 0.5));
    if (wymWych > 0) { cel = Math.max(cel, w.maks); wymWych = Math.max(0, wymWych - dt); wychodza += (cel - wychodza) * Math.min(1, dt * 0.6); }
    wychodza += (cel - wychodza) * Math.min(1, dt * 0.15); // powoli — ludzie schodzą schodami, nie znikają naraz
    if (cel === 0 && !m.koniec) wychodza = Math.max(0, wychodza - dt * 0.002); // kto wyszedł, nie wraca (bardzo wolny powrót tylko po bramce kontaktowej)

    // ——— zanik i wynik ———
    gwT = Math.max(0, gwT - dt); ochT = Math.max(0, ochT - dt); emDT = Math.max(0, emDT - dt); emGT = Math.max(0, emGT - dt); dopT = Math.max(0, dopT - dt); dopGT = Math.max(0, dopGT - dt);
    out.gwizdy = gwT > 0 ? gwS * Math.min(1, gwT / 1.5) : 0; if (gwT <= 0) gwS = 0;
    out.och = Math.min(1, ochT) * S;
    out.emD = emDT > 0 ? emDS * Math.min(1, emDT / 1.2) * (0.6 + 0.4 * S) : 0; if (emDT <= 0) emDS = 0;
    out.emG = emGT > 0 ? emGS * Math.min(1, emGT / 1.2) : 0; if (emGT <= 0) emGS = 0;
    out.doping = dopT > 0 ? Math.min(1, dopT / 3) * S : 0; out.dopingG = dopGT > 0 ? Math.min(1, dopGT / 3) : 0;
    out.fala = falaT > 0 ? Math.min(1, falaT / 3, (FALA - falaT) / 2) : 0;
    out.latarki = latTeraz; out.wychodza = wychodza;
    return out;
  }
  const wymus = (typ: string) => {
    const S1 = { min: 0 } as unknown as MeczTrybun;
    if (typ === "gol") { radoscD(1, 6); dopT = 12; kolejka.push({ typ: "gol", sila: S, dom: true }); }
    else if (typ === "kartkaDom") { gwizdy(1, 6); radoscG(0.6, 3); }
    else if (typ === "kartkaGosc") radoscD(0.6, 3);
    else if (typ === "karnyGosc") { gwizdy(1, 6); radoscG(0.8, 3); }
    else if (typ === "fala") falaT = FALA;
    else if (typ === "latarki") wymLat = 20;
    else if (typ === "wychodza") wymWych = 30;
    else if (typ === "koniecWygrana") { radoscD(1, 9); dopT = 16; kolejka.push({ typ: "oklaski", sila: S, dom: true }); }
    else if (typ === "koniecPorazka") { gwizdy(1, 10); radoscG(1, 8); }
    zapisz("wymuszone: " + typ, S1);
  };
  return { krok, dzwieki: () => { const k = kolejka; kolejka = []; return k; }, log, wymus };
}
