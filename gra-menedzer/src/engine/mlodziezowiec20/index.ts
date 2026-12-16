// Młodzieżowiec 2.0 — liczenie PRAWDZIWYCH minut (audyt r9 #12) w lidze, Pucharze Polski, pucharach UEFA i reprezentacjach (#30)
// oraz rozliczenie puli na koniec sezonu. Zasady: ./zasady.ts.
//  • mecze klubowe: słuchacz statystyk ligowych (engine/statystykiLigowe → sluchaczeStatystyk) — każdy mecz gry, także tła;
//    minuty z przebiegu (zmiany, czerwone kartki, urazy bez zmiany) liczone tą samą funkcją co statystyki (minutyDruzyny);
//  • puchary UEFA klubu gracza: kontekst rozgrywek ustawiany przez generator pucharów (zRozgrywkamiUefa);
//    polskie kluby AI w pucharach (symulacja bez składów): szacunek z udziału zawodnika w minutach ligowych;
//  • reprezentacje: hak w generatorze reprezentacji (m20MeczKadry) — minuty jedenastki i zmienników.
import type { StanGry, Zawodnik } from "../types";
import { jestMlodziezowcem } from "../swiat";
import { maObywatelstwoPolskie } from "../lista2Reszta/obywatelstwo";
import { minutyDruzyny, sluchaczeStatystyk } from "../statystykiLigowe/rejestr"; // wprost z rejestru — bez cyklu przez indeks statystyk
import { przepisyStan, hasz } from "../przepisyPzpn/typy";
import { rocznikZawodnika } from "../generatorTalentow/kategorie";
import {
  BONUS_WYPOZYCZENIA, PJS, mnoznikPJS, nagrodyPJS, rocznikPJS, spelniaProgPJS, type KlubPJS, PROGI_M20, PULE_M20, kwotaZPuli, mnoznikKadry, mnoznikKlubowy, mnoznikWychowanka, spelniaProg, wypozyczenieZPremia,
  type KlubM20, type KodM20, type StanM20, type WierszM20,
} from "./zasady";

export * from "./zasady";

const NAZWA_LIGI: Record<number, string> = { 1: "Ekstraklasy", 2: "1. Ligi", 3: "2. Ligi" };

/** Stan programu bieżącego sezonu (leniwie; nowy sezon — od zera). */
export function stanM20(s: StanGry): StanM20 {
  const st = przepisyStan(s);
  if (!st.m20 || st.m20.sezon !== s.sezon) st.m20 = { sezon: s.sezon, k: {} };
  return st.m20;
}
const odczyt = (s: StanGry): StanM20 | undefined => { const m = przepisyStan(s).m20; return m && m.sezon === s.sezon ? m : undefined; };

/** Uprawniony do programu: młodzieżowiec (rocznik) z polskim obywatelstwem. */
export function uprawnionyM20(z: Zawodnik): boolean { return jestMlodziezowcem(z) && maObywatelstwoPolskie(z); }

/** Pełne sezony szkolenia w klubie (wychowanek) — z historii kariery. */
function sezonySzkolenia(s: StanGry, z: Zawodnik, klubNazwa: string): number {
  return (z.kariera ?? []).filter((w) => w.klub === klubNazwa).reduce((a, w) => a + ((w.do ?? s.sezon) - w.od + 1), 0);
}
/** Klub programu: drużyna rezerw liczy się pod własnym szczeblem (przy wypłacie — 50% dla klubu macierzystego). */
const poziomKlubu = (s: StanGry, id: string) => s.kluby[id]?.poziom ?? 99;

function wiersz(st: StanM20, klubId: string, lv: number, zid: string): WierszM20 {
  const k: KlubM20 = (st.k[klubId] ??= { lv, z: {} });
  return (k.z[zid] ??= { p: 0, m: 0, n: 0 });
}

/** Zapis występu zawodnika: punkty klubu + premia klubu wypożyczającego. `kadra` — mecz reprezentacji (bez progu meczów). */
export function zapiszWystepM20(s: StanGry, z: Zawodnik, klubId: string, min: number, kod: KodM20 | "KADRA", mn: number, kadra = false): number {
  const st = stanM20(s); if (st.rozl) return 0;
  const lv = poziomKlubu(s, klubId);
  const maci = z.macierzysty && z.macierzysty !== klubId ? z.macierzysty : undefined;
  const premia = !!maci && wypozyczenieZPremia(poziomKlubu(s, maci), lv);
  if (lv > 3 && !premia) return 0;
  let mnoz = mn;
  if (kod === "L" || kod === "PP") {
    const k = s.kluby[klubId]; const naz = k?.rezerwaDla ? s.kluby[k.rezerwaDla]?.nazwa : k?.nazwa;
    if (naz && z.wychowanek === naz) mnoz = mnoznikWychowanka(sezonySzkolenia(s, z, naz));
  }
  const pkt = min * mnoz;
  const w = wiersz(st, klubId, lv, z.id);
  w.p += pkt;
  if (kadra) w.kad = (w.kad ?? 0) + min; else { w.m += min; w.n++; }
  if (premia) { const wp = wiersz(st, maci!, poziomKlubu(s, maci!), z.id); wp.w = klubId; wp.p += pkt * BONUS_WYPOZYCZENIA; }
  return pkt;
}

// ——— mecze klubowe (słuchacz statystyk) ———
let kontekstUefa: { r: "LM" | "LE" | "LK"; elim: boolean } | null = null;
/** Hak generatora pucharów europejskich: mecz klubu gracza w danych rozgrywkach (eliminacje / faza zasadnicza). */
export function zRozgrywkamiUefa<T>(r: "LM" | "LE" | "LK", elim: boolean, f: () => T): T {
  const p = kontekstUefa; kontekstUefa = { r, elim };
  try { return f(); } finally { kontekstUefa = p; }
}

/** Łatka 1.17 — Pro Junior System: uprawniony = obywatel polski z rocznika PJS (w roku zakończenia sezonu najwyżej 19 lat). */
export function uprawnionyPJS(s: StanGry, z: Zawodnik): boolean { return maObywatelstwoPolskie(z) && rocznikZawodnika(s, z) >= rocznikPJS(s.sezon); }
/** Zapis występu w 3. Lidze do PJS (te same minuty co Młodzieżowiec 2.0 — minutyDruzyny). */
export function zapiszWystepPJS(s: StanGry, z: Zawodnik, klubId: string, min: number): number {
  const st = stanM20(s); if (st.rozl) return 0;
  const k = s.kluby[klubId]; const naz = k?.rezerwaDla ? s.kluby[k.rezerwaDla]?.nazwa : k?.nazwa;
  const pkt = min * mnoznikPJS(!!naz && z.wychowanek === naz);
  const w = ((st.pjs ??= {})[klubId] ??= { lv: PJS.poziom, z: {} }).z[z.id] ??= { p: 0, m: 0, n: 0 };
  w.p += pkt; w.m += min; w.n++;
  return pkt;
}
/** Klasyfikacja PJS (3. Liga): punkty zawodników po progu 270 min i 5 meczów. */
export function klasyfikacjaPJS(s: StanGry): KlubPJS[] {
  const st = odczyt(s); if (!st?.pjs) return [];
  return Object.entries(st.pjs).map(([klubId, k]) => {
    const kl = s.kluby[klubId]; const wyzsza = !!kl?.rezerwaDla && (s.kluby[kl.rezerwaDla]?.poziom ?? 99) <= 3;
    const pkt = Object.values(k.z).filter((w) => spelniaProgPJS(w.m, w.n)).reduce((a, w) => a + w.p, 0);
    return { klubId, pkt, tylkoProporcjonalna: wyzsza, spadl: (kl?.poziom ?? PJS.poziom) > PJS.poziom };
  }).sort((a, b) => b.pkt - a.pkt);
}

sluchaczeStatystyk.push((m, kod, _min, s) => {
  if (!s || (kod !== "L" && kod !== "PP" && kod !== "UE")) return;
  if (kod === "UE" && !kontekstUefa) return;
  for (const d of m.druzyny) {
    const lv = poziomKlubu(s, d.klubId); if (lv > 4) continue;
    if (kod === "L" && lv === PJS.poziom) { // łatka 1.17: Pro Junior System — ta sama funkcja minut
      const zm0 = (m.zmiany ?? m.zdarzenia.filter((e) => e.typ === "zmiana" && e.za).map((e) => ({ min: e.min, klubId: e.klubId, wchodzi: e.zawodnikId, schodzi: e.za! }))).filter((x) => x.klubId === d.klubId);
      const kandPJS = d.zagrali.filter((id) => { const z = s.zawodnicy[id]; return !!z && uprawnionyPJS(s, z); });
      if (kandPJS.length) { const mm = minutyDruzyny(d, zm0, m.zdarzenia, 90); for (const id of kandPJS) { const v = mm.get(id); const z = s.zawodnicy[id]; if (v && z) zapiszWystepPJS(s, z, d.klubId, v.min); } }
    }
    const kandydaci = d.zagrali.filter((id) => { const z = s.zawodnicy[id]; return !!z && uprawnionyM20(z); });
    if (!kandydaci.length) continue;
    const zm = (m.zmiany ?? m.zdarzenia.filter((e) => e.typ === "zmiana" && e.za).map((e) => ({ min: e.min, klubId: e.klubId, wchodzi: e.zawodnikId, schodzi: e.za! }))).filter((x) => x.klubId === d.klubId);
    const minuty = minutyDruzyny(d, zm, m.zdarzenia, 90); // czas regulaminowy: wejście w doliczonym / dogrywce = 1 minuta
    const kodM: KodM20 = kod === "UE" ? kontekstUefa!.r : kod;
    for (const id of kandydaci) {
      const v = minuty.get(id); const z = s.zawodnicy[id]; if (!v || !z) continue;
      zapiszWystepM20(s, z, d.klubId, v.min, kodM, mnoznikKlubowy(kodM, kontekstUefa?.elim));
    }
  }
});

/** Polskie kluby AI w pucharach UEFA (mecze bez składów): szacunek z udziału młodzieżowców w meczach ligowych. */
export function m20MeczUefaTla(s: StanGry, kluby: (string | undefined)[], r: "LM" | "LE" | "LK", elim: boolean, meczId: string) {
  const st = odczyt(s); if (!st || st.rozl) return;
  for (const kid of kluby) {
    if (!kid || kid === s.mojKlub || !s.kluby[kid]) continue;
    const k = st.k[kid]; if (!k) continue;
    const wiersze = Object.entries(k.z).filter(([, w]) => !w.w && w.n > 0);
    const maxN = Math.max(1, ...wiersze.map(([, w]) => w.n));
    for (const [zid, w] of wiersze) {
      const z = s.zawodnicy[zid]; if (!z || z.klubId !== kid || z.kontuzja > 0 || !uprawnionyM20(z)) continue;
      if (hasz("m20uefa", meczId, zid) >= w.n / maxN) continue;
      const min = Math.max(1, Math.min(90, Math.round(w.m / w.n)));
      zapiszWystepM20(s, z, kid, min, r, mnoznikKlubowy(r, elim));
    }
  }
}

/** Mecz reprezentacji Polski: minuty jedenastki i zmienników (wejście 55.–89. minuta, schodzą gracze z pola wg ziarna meczu). */
export function m20MeczKadry(s: StanGry, kat: string, rodzaj: string, xi: string[], zmiennicy: string[], meczId: string) {
  const mn = mnoznikKadry(kat, rodzaj); if (!mn) return;
  const min = new Map<string, number>(xi.map((id) => [id, 90]));
  const schodza = xi.filter((id) => s.zawodnicy[id]?.poz !== "BR").sort((a, b) => hasz("m20k", meczId, a) - hasz("m20k", meczId, b));
  zmiennicy.forEach((id, i) => {
    const wej = 55 + Math.floor(hasz("m20w", meczId, id) * 35);
    min.set(id, Math.max(1, 90 - wej));
    const sch = schodza[i]; if (sch) min.set(sch, wej);
  });
  for (const [id, mi] of min) {
    const z = s.zawodnicy[id]; if (!z?.klubId || !uprawnionyM20(z)) continue;
    zapiszWystepM20(s, z, z.klubId, mi, "KADRA", mn, true);
  }
}

// ——— odczyt (UI, wiadomości) i rozliczenie ———
export interface KlubKlasyfikacjiM20 { klubId: string; pkt: number; zawodnicy: { zid: string; pkt: number; min: number; mecze: number; prog: boolean; wyp?: string }[] }

function progWiersza(st: StanM20, lv: number, zid: string, w: WierszM20): boolean {
  if (w.w) { const b = st.k[w.w]; const wb = b?.z[zid]; return !!wb && spelniaProg(Math.min(3, b.lv), wb.m, wb.n); }
  return spelniaProg(lv, w.m, w.n);
}

/** Klasyfikacja szczebla (1–3): punkty zaliczone (po progu) klubów, malejąco. */
export function klasyfikacjaM20(s: StanGry, lv: number): KlubKlasyfikacjiM20[] {
  const st = odczyt(s); if (!st) return [];
  const out: KlubKlasyfikacjiM20[] = [];
  for (const [kid, k] of Object.entries(st.k)) {
    if (k.lv !== lv) continue;
    const zaw = Object.entries(k.z).map(([zid, w]) => ({ zid, pkt: w.p, min: w.m, mecze: w.n, prog: progWiersza(st, k.lv, zid, w), ...(w.w ? { wyp: w.w } : {}) }));
    out.push({ klubId: kid, pkt: zaw.filter((x) => x.prog).reduce((a, x) => a + x.pkt, 0), zawodnicy: zaw.sort((a, b) => b.pkt - a.pkt) });
  }
  return out.sort((a, b) => b.pkt - a.pkt);
}

/** Postęp zawodnika w programie w klubie, w którym gra (UI). */
export function postepM20(s: StanGry, z: Zawodnik): { pkt: number; min: number; mecze: number; prog: { min: number; mecze: number }; spelnia: boolean } | null {
  const st = odczyt(s); const kid = z.klubId; if (!st || !kid) return null;
  const k = st.k[kid]; const w = k?.z[z.id]; if (!k || !w || w.w || k.lv > 3) return null;
  return { pkt: Math.round(w.p), min: w.m, mecze: w.n, prog: PROGI_M20[k.lv], spelnia: spelniaProg(k.lv, w.m, w.n) };
}

const imieNazw = (s: StanGry, zid: string) => { const z = s.zawodnicy[zid]; return z ? `${z.imie[0]}. ${z.nazwisko}` : "—"; };
const zlote = (n: number) => `${Math.round(n).toLocaleString("pl")} zł`;

/** Śródsezonowa informacja dla klubu gracza (półmetek i 5 kolejek przed końcem): miejsce w klasyfikacji i kto nie ma progu. */
export function m20PoKolejce(s: StanGry, r: number, n: number): string[] {
  const k = s.kluby[s.mojKlub]; if (!k || k.poziom > 3 || n < 10) return [];
  if (r !== Math.floor(n / 2) - 1 && r !== n - 6) return [];
  const st = stanM20(s); const znak = s.sezon * 100 + r;
  if ((st.info ??= []).includes(znak)) return [];
  st.info.push(znak);
  const kl = klasyfikacjaM20(s, k.poziom); const i = kl.findIndex((x) => x.klubId === k.id);
  const moj = kl[i];
  const prog = PROGI_M20[k.poziom];
  const ponizej = (moj?.zawodnicy ?? []).filter((x) => !x.wyp && !x.prog && x.min > 0).slice(0, 4)
    .map((x) => `${imieNazw(s, x.zid)} ${x.min}/${prog.min} min, ${x.mecze}/${prog.mecze} meczów`);
  const suma = kl.reduce((a, x) => a + x.pkt, 0);
  const szac = moj ? kwotaZPuli(PULE_M20[k.poziom], moj.pkt, suma, false) : 0;
  const etap = r === n - 6 ? "pięć kolejek przed końcem" : "półmetek";
  if (!moj || !moj.pkt) return [`🧒 Młodzieżowiec 2.0 (${etap}): klub nie ma jeszcze punktów zaliczonych w programie — liczą się realne minuty młodzieżowców w lidze, Pucharze Polski i pucharach europejskich (próg: ${prog.min} minut i ${prog.mecze} meczów zawodnika).${ponizej.length ? ` Blisko progu: ${ponizej.join("; ")}.` : ""}`];
  return [`🧒 Młodzieżowiec 2.0 (${etap}): ${Math.round(moj.pkt).toLocaleString("pl")} pkt — ${i + 1}. miejsce w klasyfikacji ${NAZWA_LIGI[k.poziom]}, dziś to ok. ${zlote(szac)} z puli ${zlote(PULE_M20[k.poziom])}.${ponizej.length ? ` Poniżej progu (minuty się nie liczą, dopóki go nie przekroczą): ${ponizej.join("; ")}.` : ""}`];
}

/** Rozliczenie sezonu (wołane z engine/sezon.ts na koniec sezonu, po awansach i spadkach). */
export function rozliczM20(s: StanGry, wiad: (t: string) => void): void {
  const st = odczyt(s); if (!st || st.rozl) return;
  // łatka 1.17: Pro Junior System (3. Liga) — przed zamknięciem stanu
  { const kl = klasyfikacjaPJS(s); const nagr = nagrodyPJS(kl);
    for (const [kid, kw] of Object.entries(nagr)) { const k = s.kluby[kid]; if (!k || !kw) continue; const odb = k.rezerwaDla && s.kluby[k.rezerwaDla] ? s.kluby[k.rezerwaDla] : k; odb.kasa += kw;
      if (odb.id === s.mojKlub) { const x = kl.find((y) => y.klubId === kid)!; wiad(`⚽ Pro Junior System — rozliczenie 3. Ligi: ${Math.round(x.pkt).toLocaleString("pl")} pkt za minuty młodzieżowców (rocznik ${rocznikPJS(s.sezon)} i młodsi), ${kl.findIndex((y) => y.klubId === kid) + 1}. miejsce — klub otrzymuje ${zlote(kw)}${x.spadl ? " (50% — spadek)" : ""}.`); } } }
  st.rozl = true;
  for (const lv of [1, 2, 3]) {
    const kl = klasyfikacjaM20(s, lv); const suma = kl.reduce((a, x) => a + x.pkt, 0); if (!suma) continue;
    for (const x of kl) {
      const k = s.kluby[x.klubId]; if (!k || x.pkt <= 0) continue;
      const druga = !!k.rezerwaDla && !!s.kluby[k.rezerwaDla];
      const spadl = k.poziom > lv;
      const kw = kwotaZPuli(PULE_M20[lv], x.pkt, suma, spadl, druga);
      const odbiorca = druga ? s.kluby[k.rezerwaDla!] : k;
      odbiorca.kasa += kw;
      if (odbiorca.id !== s.mojKlub) continue;
      const najl = x.zawodnicy.filter((z) => z.prog).slice(0, 3).map((z) => `${imieNazw(s, z.zid)} ${Math.round(z.pkt).toLocaleString("pl")} pkt${z.wyp ? " (premia za wypożyczenie)" : ""}`);
      const odpadli = x.zawodnicy.filter((z) => !z.prog && !z.wyp && z.min > 0).length;
      wiad(`⚽ Młodzieżowiec 2.0 — rozliczenie ${NAZWA_LIGI[lv]}: ${Math.round(x.pkt).toLocaleString("pl")} pkt za realne minuty młodzieżowców (${Math.round(100 * x.pkt / suma)}% puli ${zlote(PULE_M20[lv])}, ${kl.findIndex((y) => y.klubId === x.klubId) + 1}. miejsce) — klub otrzymuje ${zlote(kw)}${spadl ? " (spadkowicz: 50%, reszta trafia do fundacji PZPN)" : ""}${druga ? " (druga drużyna: 50%)" : ""}.${najl.length ? ` Najwięcej punktów: ${najl.join(", ")}.` : ""}${odpadli ? ` ${odpadli} zawodn. nie przekroczyło progu minut i meczów — ich minuty przepadły.` : ""}`);
    }
  }
}
