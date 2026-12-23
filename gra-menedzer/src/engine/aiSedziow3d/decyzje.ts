// AI zespołu sędziowskiego — decyzje na tick (czysta funkcja migawki: ten sam stan → te same intencje; bez Math.random).
// Zdarzenia (faul, kartka, spalony, aut, rożny, gol, VAR) przychodzą z silnika przez odgrywacz — tu tylko sposób ich pokazania.
// Źródła: ustawienie.ts (pozycje IFAB), sygnaly.ts (sygnały IFAB), var.ts (protokół VAR). Czasy reakcji i trwania gestów — MODEL
// (README, „Luki”): reakcja sędziego 0,3 s, gest 2–3 s, „kilka sekund” korzyści (Przepis 5.3) = 3 s.
import { h01 } from "../aiZawodnika3d/model";
import { RZUT_WOLNY_ODLEGLOSC_M } from "../przepisyIfab/odleglosci";
import { PRZEPIS_1 } from "../przepisyIfab/wymiary";
import { stronaSpalonego, wKierunkuAtaku, zastepczy } from "./sygnaly";
import type { DecyzjeSedziow, Gest, IntencjaSedziego, KlipSedziego, MigawkaSedziow, RolaSedziego, Strona, V2, ZdarzenieMeczu, ZdarzenieVar, ZespolSedziow3D } from "./typy";
import { asystentPolowy, bladUstawienia, geom, liniaSpalonego, POZYCJE_IFAB, pozycjaSedziegoWGrze, ruchKu, RUCH, wPolowie, type Geom } from "./ustawienie";
import { stanVar } from "./var";

/** MODEL czasów (s) — tryb „skrot” mnoży przez SKROT. */
export const CZASY = { reakcja: 0.3, gest: 2.4, kartkaPo: 3.5, kartkaTrwa: 2.5, korzysc: 3, flagaDoGwizdka: 0.6, spalonyTrzyma: 6, posredniTrzyma: 8, golBiegA: 6, tablica: 8, okno: 14 } as const;
export const SKROT = 0.35;

const sgn = (v: number): 1 | -1 => (v >= 0 ? 1 : -1);
const kl = (v: number, a: number, b: number) => (v < a ? a : v > b ? b : v);

interface Kand { gest?: Gest; gwizdek?: IntencjaSedziego["gwizdek"]; cel?: V2; patrz?: V2; stoi?: boolean; zadanie: string; od: number }

function druzynaZawodnika(m: MigawkaSedziow, id?: string): Strona | undefined {
  if (!id) return undefined;
  for (const d of m.druzyny) if (d.zawodnicy.some((z) => z.id === id)) return d.sd;
  return undefined;
}
const kierDruzyny = (m: MigawkaSedziow, sd: Strona): 1 | -1 => m.druzyny.find((d) => d.sd === sd)?.kier ?? (sd === 0 ? 1 : -1);
const pozZawodnika = (m: MigawkaSedziow, id?: string): V2 | undefined => {
  for (const d of m.druzyny) for (const z of d.zawodnicy) if (z.id === id) return z.p;
  return undefined;
};

/** Drużyna, która dostaje rzut wolny po faulu: drużyna ofiary; bez ofiary — rywal sprawcy (`kto`); ostatecznie e.sd. */
function poszkodowani(m: MigawkaSedziow, e: ZdarzenieMeczu): Strona {
  const o = druzynaZawodnika(m, e.ofiara); if (o != null) return o;
  const k = druzynaZawodnika(m, e.kto); if (k != null) return (1 - k) as Strona;
  return e.sd ?? 0;
}

/** Ustawienie przy przerwie w grze (stały fragment) — z grafik IFAB; undefined = zwykła gra. */
function ustawienieSfg(m: MigawkaSedziow, z: ZespolSedziow3D, g: Geom, rola: RolaSedziego, faza?: "przed" | "po"): V2 | undefined {
  const p = m.przepis; if (!p) return undefined;
  const [mx, mz] = p.miejsce;
  const kierW = p.sd != null ? kierDruzyny(m, p.sd) : sgn(mx);
  const zaLinia = g.W2 + RUCH.zaLinia;
  switch (p.rodzaj) {
    case "rozny": {
      const h = sgn(mx);
      if (rola === "S") return wPolowie(g, h, ...POZYCJE_IFAB.rozny.S);
      if (rola === asystentPolowy(h)) return [h * g.L2, h * (zaLinia + 0.5)]; // za chorągiewką, w linii bramkowej
      return undefined;
    }
    case "karny": {
      const h = sgn(mx);
      if (rola === "S") return wPolowie(g, h, ...POZYCJE_IFAB.karny.S);
      if (rola === asystentPolowy(h)) return z.var || z.glt ? [h * (g.L2 - POZYCJE_IFAB.karny.AzVar), h * zaLinia] : wPolowie(g, h, 0, POZYCJE_IFAB.karny.A[1]);
      return undefined;
    }
    case "rzutOdBramki": {
      const h = sgn(mx);
      if (rola === "S") return wPolowie(g, h, ...POZYCJE_IFAB.odBramki.S);
      if (rola === asystentPolowy(h) && faza !== "po") return [h * (g.L2 - POZYCJE_IFAB.odBramki.Akontrola), h * zaLinia];
      return undefined;
    }
    case "wznowienie": {
      if (rola !== "S") return undefined;
      const h = kierW; // drużyna rozpoczynająca atakuje ku h → sędzia 6 m na połowie broniącej (h), po stronie jej asystenta
      return [h * -POZYCJE_IFAB.wznowienie.S[0], h * POZYCJE_IFAB.wznowienie.S[1]];
    }
    case "wolny": {
      if (rola !== "S") return undefined;
      const h = kierW, d = g.L2 - h * mx, l = h * mz;
      if (d > POZYCJE_IFAB.wolnyStrefa) return undefined;
      const W = POZYCJE_IFAB;
      if (l > 16) return wPolowie(g, h, Math.min(W.wolnySzerokoBlizej.S[0], d - 1.4), W.wolnySzerokoBlizej.S[1]);
      if (l < -16) return wPolowie(g, h, W.wolnySzerokoDalej.Sd, l + W.wolnySzerokoDalej.Sl);
      if (d >= 19) return wPolowie(g, h, d - 1.2, W.wolnyCentralnie.S[1]);
      return wPolowie(g, h, d + W.wolnyBlisko.Sd, Math.min(l, 0) + W.wolnyBlisko.Sl);
    }
    default: return undefined;
  }
}

/** IFAB Przepis 13 (rzut wolny pośredni): ręka w górze „is maintained until the kick has been taken and the ball touches another
 *  player, goes out of play or it is clear that a goal cannot be scored directly”. Bez pamięci (czysta funkcja migawki): najmniej
 *  koniec = pierwsze zdarzenie po wykonaniu (wolny / podanie / strzał): dotknięcie innego zawodnika (przyjęcie, odbiór, obrona,
 *  mur, zagranie innego) albo wyjście z gry / gwizdek; do tego czasu ręka w górze (co najmniej CZASY.posredniTrzyma). Limit 20 s — MODEL. */
export function trzymajPosredni(m: Pick<MigawkaSedziow, "t" | "zdarzenia">, od: number): number {
  const KOPN = new Set(["wolny", "podanie", "strzal"]), KONIEC = new Set(["przyjecie", "odbior", "obrona", "mur", "wslizg", "aut", "rozny", "obok", "rzutOdBramki", "gol", "gwizdek", "spalony", "faul", "koniecPolowy"]);
  const kop = m.zdarzenia.find((e) => e.t > od && KOPN.has(e.typ));
  const kon = kop && m.zdarzenia.find((e) => e.t > kop.t && (KONIEC.has(e.typ) || (KOPN.has(e.typ) && e.kto !== kop.kto)));
  const d = kon ? kon.t - od + 0.3 : Math.max(CZASY.posredniTrzyma, m.t - od + 0.5);
  return Math.min(20, Math.max(0.5, d));
}

/** Ustawienie przy serii rzutów karnych (grafika IFAB „Kicks from the penalty mark”, bez AAR): sędzia 10,3 m od linii, 13,7 m
 *  w poprzek; asystent na przecięciu linii bramkowej z linią pola bramkowego; drugi asystent w kole środkowym. */
export function ustawienieSeriiKarnych(h: 1 | -1, b?: { dl: number; sz: number }): Record<"S" | "A1" | "A2", V2> {
  const g = geom(b);
  const przyBramce = asystentPolowy(h) as "A1" | "A2";
  const s = wPolowie(g, h, 10.3, -13.7), a = wPolowie(g, h, 0, PRZEPIS_1.szerPolaBramkowego / 2), kolo: V2 = [h * PRZEPIS_1.kolo, 0];
  return przyBramce === "A1" ? { S: s, A1: a, A2: kolo } : { S: s, A2: a, A1: kolo };
}

/** Gesty, gwizdki i krótkie zadania z ostatnich zdarzeń — kandydaci dla każdego z sędziów. */
function kandydaci(m: MigawkaSedziow, z: ZespolSedziow3D, g: Geom, k: number): Map<RolaSedziego, Kand[]> {
  const out = new Map<RolaSedziego, Kand[]>([["S", []], ["A1", []], ["A2", []], ["T", []]]);
  const dodaj = (r: RolaSedziego, c: Kand) => out.get(r)!.push(c);
  const gest = (klip: KlipSedziego, od: number, dl: number, o: Partial<Gest> = {}): Gest => ({ klip, ...(zastepczy(klip) ? { zastepczy: zastepczy(klip) } : {}), od, do: od + dl * k, ...o });
  const S = m.sedziowie.find((x) => x.id === "S")?.p ?? [0, 0];
  const zw = z.asystenci === "zwiazkowi";
  const ev = m.zdarzenia.filter((e) => e.t <= m.t && m.t - e.t <= CZASY.okno * Math.max(k, 0.5) + 10 * k);
  for (let i = 0; i < ev.length; i++) {
    const e = ev[i], t0 = e.t, R = CZASY.reakcja;
    const p: V2 = [e.x, e.z];
    switch (e.typ) {
      case "faul": {
        const sd = poszkodowani(m, e), kier = kierDruzyny(m, sd), h = sgn(e.x);
        const ar = asystentPolowy(h), arP = m.sedziowie.find((x) => x.id === ar)?.p;
        // asystent sygnalizuje faul w swoim pobliżu i poza zasięgiem wzroku sędziego (IFAB „Fouls”) — tylko związkowy
        const arSygn = zw && !!arP && Math.hypot(arP[0] - e.x, arP[1] - e.z) < 15 && Math.hypot(S[0] - e.x, S[1] - e.z) > 25; // MODEL progów
        if (arSygn) dodaj(ar, { od: t0, gest: gest("asystentFaul", t0 + 0.2, CZASY.gest, { kierunek: wKierunkuAtaku(arP!, kier), reka: kier * h > 0 ? "prawa" : "lewa" }), stoi: true, zadanie: "sygnalizuje faul" });
        const tg = t0 + (arSygn ? 0.8 : R);
        const wKarnym = Math.abs(e.x) > g.XD && Math.abs(e.z) < g.ZD && h === kier;
        const kartka = e.kartka;
        dodaj("S", { od: t0, gwizdek: { t: tg, rodzaj: kartka ? "mocny" : "krotki" }, zadanie: "gwiżdże faul",
          gest: wKarnym ? gest("sedziaKarny", tg + 0.3, CZASY.gest, { kierunek: [h * (g.L2 - PRZEPIS_1.punktKarny), 0] })
            : gest("sedziaWskazanie", tg + 0.3, CZASY.gest, { kierunek: wKierunkuAtaku(S, kier) }) });
        if (kartka) {
          const sprawca = e.kto && druzynaZawodnika(m, e.kto) !== sd ? e.kto : undefined;
          const pp = pozZawodnika(m, sprawca) ?? p;
          dodaj("S", { od: t0 + 0.01, cel: pp, patrz: pp, zadanie: kartka === "czerwona" ? "pokazuje czerwoną kartkę" : "pokazuje żółtą kartkę",
            gest: gest("sedziaKartka", tg + CZASY.kartkaPo * k, CZASY.kartkaTrwa, { kartka, kierunek: pp }) });
        }
        break;
      }
      case "spalony": {
        const h = sgn(e.spal?.nap != null ? e.spal.nap : e.x), ar = asystentPolowy(h);
        const opozniona = z.var && Math.abs(e.x) >= g.L2 - 2; // spalony przy golu — chorągiewka opóźniona do końca akcji (VAR protocol)
        const tk = t0 + (opozniona ? 0.3 : 0);
        if (zw) {
          dodaj(ar, { od: t0, stoi: true, zadanie: opozniona ? "opóźniona chorągiewka (spalony przy golu)" : "sygnalizuje spalonego",
            gest: gest("asystentChoragiewka", tk, CZASY.flagaDoGwizdka + 0.4, { reka: "prawa" }) });
          dodaj(ar, { od: t0 + 0.01, stoi: true, zadanie: "wskazuje miejsce spalonego",
            gest: gest("asystentSpalony", tk + CZASY.flagaDoGwizdka + 0.4, CZASY.spalonyTrzyma, { reka: "prawa", spalony: stronaSpalonego(e.z, h, g.sz), kierunek: [e.x, e.z] }) });
        }
        const tg = zw ? tk + CZASY.flagaDoGwizdka : t0 + R;
        dodaj("S", { od: t0, gwizdek: { t: tg, rodzaj: "krotki" }, zadanie: zw ? "gwiżdże spalonego po sygnale asystenta" : "sam odgwizduje spalonego",
          gest: gest("sedziaPosredni", tg + 0.5, trzymajPosredni(m, tg + 0.5)) });
        break;
      }
      case "aut": {
        const h = sgn(e.x), strona = sgn(e.z), ar = asystentPolowy(h);
        const sd = druzynaZawodnika(m, e.kto) ?? e.sd ?? 0, kier = kierDruzyny(m, sd);
        const blisko = strona === h; // wyjście po stronie asystenta tej połowy
        if (blisko) dodaj(ar, { od: t0, stoi: true, zadanie: "wskazuje kierunek wrzutu", gest: gest("asystentWrzut", t0 + R, CZASY.gest, { kierunek: wKierunkuAtaku(p, kier) }) });
        dodaj("S", { od: t0, zadanie: "wskazuje wrzut", gest: gest("sedziaAut", t0 + (blisko ? 0.8 : 0.4), CZASY.gest, { kierunek: wKierunkuAtaku(S, kier) }) });
        break;
      }
      case "rozny": {
        const h = sgn(e.x), strona = sgn(e.z), ar = asystentPolowy(h), flaga: V2 = [h * g.L2, strona * g.W2];
        if (strona === h) dodaj(ar, { od: t0, stoi: true, zadanie: "wskazuje rzut rożny", gest: gest("asystentRozny", t0 + R, CZASY.gest, { kierunek: flaga }) });
        dodaj("S", { od: t0, zadanie: "wskazuje rzut rożny", gest: gest("sedziaRozny", t0 + 0.4, CZASY.gest, { kierunek: flaga }) });
        break;
      }
      case "obok": case "rzutOdBramki": {
        const h = sgn(e.x), strona = sgn(e.z), ar = asystentPolowy(h), pole: V2 = [h * (g.L2 - PRZEPIS_1.poleBramkowe.glebokosc / 2), 0];
        if (strona === h) dodaj(ar, { od: t0, stoi: true, zadanie: "wskazuje rzut od bramki", gest: gest("asystentOdBramki", t0 + 0.6, CZASY.gest, { kierunek: pole }) });
        dodaj("S", { od: t0, zadanie: "wskazuje rzut od bramki", gest: gest("sedziaOdBramki", t0 + 1.0, CZASY.gest, { kierunek: pole }) });
        break;
      }
      case "gol": {
        const h = sgn(e.x), ar = asystentPolowy(h), arP = m.sedziowie.find((x) => x.id === ar)?.p;
        // IFAB: przy oczywistym golu asystent biegnie 25–30 m wzdłuż linii ku środkowej, bez chorągiewki; sędzia bez gwizdka
        if (arP && m.t - t0 < CZASY.golBiegA * k + 0.5) dodaj(ar, { od: t0, cel: [h * Math.max(0, h * arP[0] - POZYCJE_IFAB.gol.biegA), arP[1]], patrz: [arP[0], 0], zadanie: "potwierdza gola biegiem ku linii środkowej" });
        break;
      }
      case "karny": {
        // gwizdek do wykonania karnego: przy pierwszym strzale po ustawieniu (wznowienie z gwizdkiem — IFAB)
        const st = ev.slice(i + 1).find((x) => x.typ === "strzal");
        if (st) dodaj("S", { od: st.t, gwizdek: { t: st.t - 0.05, rodzaj: "krotki" }, zadanie: "gwizdek do rzutu karnego" });
        const ar = asystentPolowy(sgn(e.x));
        if (zw) dodaj(ar, { od: t0, zadanie: "obserwuje linię bramkową przy karnym", gest: gest("asystentKarny", (st?.t ?? t0) + 0.6, 0.01) });
        break;
      }
      case "wolny": {
        const kier = e.sd != null ? kierDruzyny(m, e.sd) : sgn(e.x);
        const d = g.L2 - kier * e.x;
        const st = ev.slice(i + 1).find((x) => x.typ === "strzal" || x.typ === "podanie");
        if (st && d <= POZYCJE_IFAB.wolnyStrefa) dodaj("S", { od: st.t, gwizdek: { t: st.t - 0.05, rodzaj: "krotki" }, zadanie: `gwizdek do rzutu wolnego (mur ${RZUT_WOLNY_ODLEGLOSC_M} m)` });
        break;
      }
      case "wznowienie": dodaj("S", { od: t0, gwizdek: { t: t0, rodzaj: "krotki" }, zadanie: "gwizdek rozpoczęcia gry" }); break;
      case "gwizdek": case "koniecPolowy": dodaj("S", { od: t0, gwizdek: { t: t0, rodzaj: "dlugi" }, zadanie: "koniec połowy" }); break;
      default: break;
    }
  }
  if (m.korzysc && m.korzysc.t <= m.t) {
    const kier = kierDruzyny(m, m.korzysc.sd);
    dodaj("S", { od: m.korzysc.t, zadanie: "korzyść — gra toczy się dalej", gest: gest("sedziaKorzysc", m.korzysc.t + CZASY.reakcja, CZASY.korzysc, { kierunek: wKierunkuAtaku(S, kier) }) });
  }
  for (const zm of m.zmiany ?? []) {
    if (zm.t > m.t) continue;
    const tekst = `${zm.wchodzi} ↑  ${zm.schodzi} ↓`;
    if (z.techniczny) dodaj("T", { od: zm.t, cel: [0, z.stronaLawek * (g.W2 + 1.5)], patrz: [0, 0], zadanie: "tablica zmian", gest: gest("technicznyTablica", zm.t, CZASY.tablica, { tablica: tekst }) });
    else if (zw) { // IFAB: bez sędziego technicznego asystent przechodzi do linii środkowej i sygnalizuje zmianę
      const ar: RolaSedziego = z.stronaLawek > 0 ? "A1" : "A2";
      dodaj(ar, { od: zm.t, cel: [0, z.stronaLawek * (g.W2 + RUCH.zaLinia)], patrz: [0, 0], zadanie: "zmiana przy linii środkowej", gest: gest("asystentZmiana", zm.t + 2 * k, CZASY.gest, { tablica: tekst }) });
    }
  }
  if (m.doliczony && m.doliczony.t <= m.t && z.techniczny)
    dodaj("T", { od: m.doliczony.t, cel: [0, z.stronaLawek * (g.W2 + 1.5)], patrz: [0, 0], zadanie: "tablica doliczonego czasu", gest: gest("technicznyTablica", m.doliczony.t, CZASY.tablica, { tablica: `+${m.doliczony.min}` }) });
  // IFAB Przepis 12.3: bramkarz kontroluje piłkę rękami — sędzia „will visually count down the last five seconds with a raised hand”
  // (8 s, potem rzut rożny — decyzja silnika); Przepis 15.2 / 16.2: przy celowym opóźnianiu wrzutu / rzutu od bramki gwizdek
  // i odliczanie 5 s uniesioną ręką. Licznik palców 5 → 1 co sekundę.
  const odlicz = (od: number, zadanie: string, gw: boolean) => {
    const n = 5 - Math.floor(m.t - od); if (m.t < od || n < 1) return;
    dodaj("S", { od, stoi: true, zadanie, ...(gw ? { gwizdek: { t: od, rodzaj: "krotki" as const } } : {}), gest: gest("sedziaOdliczanie", od, 5.2, { licznik: n }) });
  };
  if (m.bramkarzZPilka) odlicz(m.bramkarzZPilka.od + 3, "odlicza ostatnie 5 s bramkarza (Przepis 12.3)", false);
  if (m.opoznienie) odlicz(m.opoznienie.od, m.opoznienie.rodzaj === "wrzut" ? "odlicza 5 s przy wrzucie (Przepis 15.2)" : "odlicza 5 s przy rzucie od bramki (Przepis 16.2)", true);
  return out;
}

/** VAR w intencjach sędziego głównego (sygnał „Check”, „TV signal”, przejście do strefy przeglądu, decyzja). */
function varSedziego(m: MigawkaSedziow, z: ZespolSedziow3D, g: Geom, k: number, zd: ZdarzenieVar[]): { sv?: ReturnType<typeof stanVar>; kand?: Kand } {
  if (!z.var) return {};
  const sv = stanVar(zd, m.t, m.tryb ?? "pelny"); if (!sv) return {};
  const strefa: V2 = [0, z.stronaLawek * (g.W2 + 4)]; // MODEL: strefa przeglądu (RRA) przy linii środkowej po stronie ławek
  const g0 = (klip: KlipSedziego, od: number, d: number, o: Partial<Gest> = {}): Gest => ({ klip, od, do: od + d, ...o });
  if (sv.faza === "sprawdzenie") return { sv };
  if (sv.faza === "wstrzymanie" || sv.faza === "przeglad") return { sv, kand: { od: sv.od, stoi: true, zadanie: sv.faza === "wstrzymanie" ? "wstrzymuje wznowienie — VAR sprawdza" : "VAR przegląda powtórki", gest: g0("sedziaVarSluchawka", sv.od, sv.do - sv.od) } };
  if (sv.faza === "ofr") {
    const tv = Math.min(2 * k + 0.5, (sv.do - sv.od) * 0.2);
    return { sv, kand: { od: sv.od, cel: strefa, patrz: [0, z.stronaLawek * (g.W2 + 8)], zadanie: "przegląd na monitorze przy boisku (OFR)", gest: g0("sedziaVarEkran", sv.od, tv) } };
  }
  // decyzja: najpierw sygnał TV, zaraz potem decyzja końcowa
  const dl = sv.do - sv.od, tv = dl * 0.4;
  const z0 = zd.find((x) => x.rodzaj === sv.rodzaj);
  const S = m.sedziowie.find((x) => x.id === "S")?.p ?? [0, 0];
  let dec: Gest | undefined;
  if (sv.rodzaj === "spalonyGol") dec = g0("sedziaPosredni", sv.od + tv, dl - tv);
  else if (sv.rodzaj === "karny" && !z0?.zmiana) dec = g0("sedziaKarny", sv.od + tv, dl - tv, { kierunek: [sgn(S[0]) * (g.L2 - PRZEPIS_1.punktKarny), 0] });
  else if (sv.rodzaj === "czerwona") dec = g0("sedziaKartka", sv.od + tv, dl - tv, { kartka: "czerwona" });
  else if (sv.rodzaj === "tozsamosc") dec = g0("sedziaKartka", sv.od + tv, dl - tv, { kartka: "zolta" });
  const gest = m.t < sv.od + tv || !dec ? g0("sedziaVarEkran", sv.od, tv) : dec;
  return { sv, kand: { od: sv.od, stoi: true, zadanie: "sygnał TV i decyzja po VAR", gest } };
}

/** Decyzje zespołu sędziowskiego na tick. */
export function decyzjeSedziow(m: MigawkaSedziow, z: ZespolSedziow3D): DecyzjeSedziow {
  const g = geom(m.boisko), k = m.tryb === "skrot" ? SKROT : 1;
  const ball: V2 = [m.pilka.p[0], m.pilka.p[2]];
  const kand = kandydaci(m, z, g, k);
  // VAR: z silnika + opóźniona chorągiewka przy spalonym-golu (gdy silnik nie podał wpisu)
  const zd: ZdarzenieVar[] = [...(m.var ?? [])];
  if (z.var && !zd.some((x) => x.rodzaj === "spalonyGol"))
    for (const e of m.zdarzenia) if (e.typ === "spalony" && Math.abs(e.x) >= g.L2 - 2 && e.t <= m.t) zd.push({ t: e.t + 1, rodzaj: "spalonyGol", przeglad: "var", zmiana: false });
  const { sv, kand: kVar } = varSedziego(m, z, g, k, zd);
  const pref = (h01(`${m.ziarno}|sedzia|pref`) - 0.5) * 3; // osobista skłonność ±1,5 m (MODEL)
  const wynik: IntencjaSedziego[] = [];
  const role: RolaSedziego[] = z.techniczny ? ["S", "A1", "A2", "T"] : ["S", "A1", "A2"];
  for (const id of role) {
    const me = m.sedziowie.find((x) => x.id === id);
    const p: V2 = me?.p ?? (id === "S" ? [0, 0] : id === "T" ? [0, z.stronaLawek * (g.W2 + 3)] : [0, (id === "A1" ? 1 : -1) * (g.W2 + RUCH.zaLinia)]);
    const kond = me?.kondycja ?? 1;
    let cel: V2, patrz: V2, vMax: number, bokiem = 0, zadanie: string;
    if (id === "S") {
      const sfg = ustawienieSfg(m, z, g, "S");
      cel = sfg ?? pozycjaSedziegoWGrze(m, g, pref); patrz = ball; vMax = RUCH.vMaxS;
      zadanie = sfg ? `ustawienie przy: ${m.przepis!.rodzaj}` : "przekątna, 11–20 m od piłki";
    } else if (id === "T") {
      cel = [0, z.stronaLawek * (g.W2 + 3)]; patrz = ball; vMax = 2; zadanie = "strefa techniczna";
    } else {
      const h: 1 | -1 = id === "A1" ? 1 : -1;
      const sfg = ustawienieSfg(m, z, g, id);
      if (z.asystenci === "klubowi") {
        // klubowy asystent: tylko wyjście piłki — idzie za piłką w swojej połowie, bez linii spalonego (MODEL)
        cel = sfg ?? [h * kl(h * ball[0], 0, g.L2), h * (g.W2 + RUCH.zaLinia)]; vMax = RUCH.vMaxKlubowy; zadanie = "asystent klubowy: wyjście piłki";
      } else {
        cel = sfg ?? [liniaSpalonego(m, h, g), h * (g.W2 + RUCH.zaLinia)]; vMax = RUCH.vMaxA; bokiem = Math.abs(cel[0] - p[0]) < RUCH.bokiemDo ? RUCH.vBokiem : 0;
        zadanie = sfg ? `ustawienie przy: ${m.przepis!.rodzaj}` : "w linii przedostatniego obrońcy";
      }
      patrz = [cel[0], 0]; // zawsze przodem do boiska (IFAB)
    }
    // najnowszy aktywny kandydat (gest/gwizdek/cel z ostatniego zdarzenia)
    const lista = [...(kand.get(id) ?? []), ...(id === "S" && kVar ? [kVar] : [])].sort((a, b) => a.od - b.od);
    let gest: Gest | undefined, gwizdek: IntencjaSedziego["gwizdek"], stoi = false;
    for (const c of lista) {
      if (c.gest && m.t >= c.gest.od && m.t < c.gest.do) { gest = c.gest; zadanie = c.zadanie; if (c.stoi) stoi = true; }
      if (c.gwizdek && m.t >= c.gwizdek.t && m.t - c.gwizdek.t < 0.5) { gwizdek = c.gwizdek; zadanie = c.zadanie; }
      const aktywny = c.gest ? m.t < c.gest.do : m.t - c.od < CZASY.golBiegA * k + 0.5;
      if (c.cel && aktywny) { cel = c.cel; zadanie = c.zadanie; if (c.patrz) patrz = c.patrz; }
      if (c === kVar && kVar.cel) { cel = kVar.cel; if (kVar.patrz) patrz = kVar.patrz; }
    }
    if (id === "S" && sv && (sv.faza === "wstrzymanie" || sv.faza === "przeglad" || sv.faza === "decyzja")) stoi = true;
    if (stoi && !(id === "S" && sv?.faza === "ofr")) cel = p;
    // przy kartce: zatrzymaj się ~3 m od zawodnika (MODEL), nie na nim
    if (gest?.klip === "sedziaKartka" && gest.kierunek) { const dx = p[0] - gest.kierunek[0], dz = p[1] - gest.kierunek[1], d = Math.hypot(dx, dz) || 1; cel = d > 3 ? [gest.kierunek[0] + dx / d * 3, gest.kierunek[1] + dz / d * 3] : p; }
    const r = ruchKu(p, cel, patrz, vMax, kond, bokiem, id === "S" && !gest && !m.przepis && !sv ? bladUstawienia(m, p) : undefined);
    wynik.push({ id, ruch: { cel, v: r.v, patrz, chod: r.chod }, ...(gest ? { gest } : {}), ...(gwizdek ? { gwizdek } : {}), zadanie });
  }
  return { intencje: wynik, ...(sv ? { var: sv } : {}) };
}
