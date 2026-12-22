// Studio reprezentacji: stan w zapisie, przetwarzanie kalendarza kadr dzień po dniu (zadania → powołania → mecze →
// rozstrzygnięcia → koniec zgrupowań), wiadomości z limitem tygodniowym, skutki dla klubu gracza (zmęczenie, morale,
// urazy, prestiż, świadczenia FIFA/UEFA za turnieje), ranking FIFA (formuła SUM), archiwum i migracja starych zapisów.
// Determinizm: wszystkie losowania z ziarna kariery + id meczu / zgrupowania (rozgrywki.ts: losStaly).
import { DNI_OGLOSZENIA_OBSADY, obsadzDzienKadr } from "./sedziowie"; // P5/pkt 57: sędziowie meczów kadr
import { dnaOsoby } from "../dna";
import { nrDnia, dataGry } from "../extranet";
import { stanRynku } from "../generatorRynku/stan";
import { rokJesieni } from "../kalendarz";
import type { StanGry } from "../types";
import { KADRY, RANKING_START, SZTABY } from "./dane";
import { powolaniaZagraniczne, ZRODLA_POWOLAN } from "./rejestrPowolan";
import { kompletNaMecz } from "./stroje";
import { rozstrzygnij, start2026, wykonajZadanie, wynikRealny, zaplanujSezon, zgrupowaniaDla } from "./etapy";
import { KRAJ, silaKraju, zKrajem } from "./kraje";
import { rozegrajMeczInny, rozegrajMeczPolski } from "./mecz";
import { kadraZRecznego, wybierzKadre } from "./powolania";
import { decyzjeKlubowPoPowolaniu, zaplanujKonsultacje } from "./zwolnienia";
import { kopiaCzapek, rozwojPoza, zasiejKadrowiczow } from "./pula";
import { dataSlownie, dataKrotko, losStaly, nrIso, plusDni } from "./rozgrywki";
import { decyzjePZPN, poMeczuSelekcjonera, sezonSelekcjonera } from "./selekcjoner";
import type { Kat, MeczR, RozgrywkiR, StanReprezentacji, ZgrupowanieR } from "./typy";
import { imieINazwisko } from "../odmiana";
import { przytnijSkrzynke } from "../skrzynka";
import { wyplacCPP } from "../rozgrywkiKadry/ochronaKlubow";
import { szansePowolania, tekstSzansy } from "../rozgrywkiKadry/szansePowolania";
import { wiescK } from "../kontrakty/stan";

type SR = StanGry & { reprezentacjePZPN?: StanReprezentacji };
// Laboratorium/tester: REPR_WYL=1 wyłącza generator bez zmian w skryptach (porównanie przed/po).
let _aktywne = !(typeof process !== "undefined" && process.env?.REPR_WYL === "1");
/** Włącz/wyłącz generator (laboratorium: porównanie przed/po; wyłączony → stara ścieżka engine/reprezentacje.ts). */
export function ustawReprezentacje(wl: boolean) { _aktywne = wl; }
export const reprezentacjeAktywne = () => _aktywne;
/** Najwyżej tyle wiadomości o kadrach na tydzień (poza wymuszonymi: mecze kadry A, powołania Twoich zawodników, urazy). */
export const LIMIT_TYG_R = 4;
/** Podsłuch wiadomości (tester). */
export const sluchaczeReprezentacji: ((tekst: string, s: StanGry) => void)[] = [];

const isoZNr = (n: number) => { const d = new Date(n * 86400000); return `${d.getUTCFullYear()}-${String(d.getUTCMonth() + 1).padStart(2, "0")}-${String(d.getUTCDate()).padStart(2, "0")}`; };
const rokSezonu = (t: string) => { const r = Number(t.slice(0, 4)), m = Number(t.slice(5, 7)); return m >= 7 ? r : r - 1; };
/** „z Walią”, „z Bośnią i Hercegowiną, ze Szwecją i z Rumunią” — bez powtórzeń. */
const listaRywali = (r: string[]) => { const u = [...new Set(r)].map((x) => zKrajem(x)); return u.length <= 1 ? u.join("") : `${u.slice(0, -1).join(", ")} i ${u[u.length - 1]}`; };
const selekcjoner = (st: StanReprezentacji, kat: Kat) => st.selekcjonerzy?.[kat] ?? SZTABY[kat].selekcjoner;

export function wiadR(s: StanGry, st: StanReprezentacji, tekst: string, wymus = false): boolean {
  const t = Math.floor((s.licznikDni ?? 0) / 7);
  if (!st.tydzMsg || st.tydzMsg.tydz !== t) st.tydzMsg = { tydz: t, ile: 0 };
  if (!wymus && st.tydzMsg.ile >= LIMIT_TYG_R) return false;
  st.tydzMsg.ile++;
  s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst });
  przytnijSkrzynke(s);
  for (const f of sluchaczeReprezentacji) f(tekst, s);
  return true;
}

/** Stan generatora (tworzony leniwie; stare zapisy — migracja z datą bieżącą). */
export function stanReprezentacji(s: StanGry): StanReprezentacji {
  const x = s as SR;
  if (x.reprezentacjePZPN?.wersja === 1) { const st = x.reprezentacjePZPN; st.zadania ??= []; st.archiwum ??= []; st.poza ??= {}; st.zgrupowania ??= []; return st; }
  const dzis = s.kluby?.[s.mojKlub] ? dataGry(s) : new Date(rokJesieni(s.sezon), 6, 1);
  const rJ = Math.max(2026, rokJesieni(s.sezon));
  const st: StanReprezentacji = { wersja: 1, sezon: rJ, dzien: nrIso(`${rJ}-07-01`) - 1, rozgrywki: {}, mecze: {}, zgrupowania: [], poza: {}, wyjechali: {},
    ranking: { pkt: RANKING_START.pkt, miejsce: RANKING_START.miejsce, data: RANKING_START.data, hist: [{ data: RANKING_START.data, pkt: RANKING_START.pkt, miejsce: RANKING_START.miejsce }] },
    archiwum: [], n: 0, zadania: [], ln: { dywizja: "B" } };
  x.reprezentacjePZPN = st;
  zasiejKadrowiczow(s, st, rJ);
  if (rJ === 2026) start2026(s, st);
  else {
    zaplanujSezon(s, st, rJ);
    // stary zapis w późniejszym sezonie: trwające eliminacje (losowane w grudniu poprzedniego roku)
    if (rJ % 2 === 1) st.zadania.push({ data: `${rJ}-07-01`, typ: rJ % 4 === 3 ? "los-euro" : "los-ms", rok: rJ + 1 });
  }
  zaplanujKonsultacje(st, rJ); // 2.0.4: konsultacje szkoleniowe U-15–U-19 poza oknami FIFA (zwolnienia.ts)
  // dni sprzed migracji przetwarzane po cichu (bez wiadomości i skutków dla klubu)
  const cel = nrDnia(dzis);
  for (let d = st.dzien + 1; d < cel; d++) { dzienR(s, st, d, true); st.dzien = d; }
  return st;
}
export function migrujReprezentacje(s: StanGry): void { if (s.kluby?.[s.mojKlub]) stanReprezentacji(s); }

/** Przetwórz kalendarz kadr do dnia `data` włącznie (idempotentne: każdy dzień raz). */
export function reprezentacjeDo(s: StanGry, data: Date) {
  if (!_aktywne || !s.kluby?.[s.mojKlub]) return;
  const st = stanReprezentacji(s);
  const cel = nrDnia(data);
  for (let d = st.dzien + 1; d <= cel; d++) { dzienR(s, st, d, false); st.dzien = d; }
  // łatka 1.13: mecz kadry zawodnika odłożony do jego dnia (przegląd kolejki sięga dalej) — gra się, gdy dzień nadejdzie
  if (cel <= st.dzien && s.karieraZawodnika) { const t = isoZNr(cel); if (Object.values(st.mecze).some((m) => (m.gd == null || (m.naZywo && !m.naZywo.rozliczony)) && m.data <= t && (m.dom === "Polska" || m.gosc === "Polska"))) dzienR(s, st, cel, false); }
}

/** Łatka 1.13: mecz Polski z powołanym zawodnikiem kariery (lista podstawowa) czeka na swój dzień w kalendarzu zawodnika —
 *  przetwarzanie kadr „do daty kolejki” (sezon.ts) nie może rozegrać go wcześniej, bo zawodnik ma go zagrać na żywo. */
function czekaNaZawodnika(s: StanGry, st: StanReprezentacji, m: MeczR, t: string): boolean {
  const kz = s.karieraZawodnika; if (!kz || kz.koniec || m.gd != null || (m.dom !== "Polska" && m.gosc !== "Polska")) return false;
  const dzis = isoZNr(st.dzisGry ?? nrDnia(dataGry(s))); if (m.data <= dzis || m.data > t) return false;
  const zg = st.zgrupowania.find((x) => x.mecze.includes(m.id));
  return !!zg?.powolani?.some((p) => p.id === kz.zawodnikId && !p.rez);
}
/** Hak dzienny (dalejDzien). */
export function reprezentacjeDnia(s: StanGry) {
  if (s.zwolniony) return;
  if (_aktywne && s.kluby?.[s.mojKlub] && s.karieraZawodnika) stanReprezentacji(s).dzisGry = nrDnia(dataGry(s)); // łatka 1.13: dzień kalendarza zawodnika (przegląd kolejki liczy datę naprzód)
  reprezentacjeDo(s, dataGry(s));
}
/** Hak zmiany sezonu (nowySezon, po s.sezon++): dogrywa czerwiec/lipiec (turnieje finałowe) i planuje nowy sezon kadr. */
export function reprezentacjeNowySezon(s: StanGry) { if (_aktywne) reprezentacjeDo(s, new Date(rokJesieni(s.sezon), 6, 2)); }

/** Przed ustaleniem składu na kolejkę: Twoi zawodnicy na zgrupowaniu są niedostępni (s.niedostepni). */
export function naKadrzePrzedSkladem(s: StanGry, dataMeczu?: Date) {
  if (!_aktywne || !s.kluby?.[s.mojKlub]) return;
  const d = dataMeczu ?? dataGry(s);
  reprezentacjeDo(s, dataGry(s)); // tylko do „dziś” — bez wyprzedzania kalendarza (wyniki kadr nie mogą pojawić się przed meczem)
  const st = stanReprezentacji(s); const t = isoZNr(nrDnia(d));
  for (const zg of st.zgrupowania) {
    if (!zg.powolani || zg.zakonczone || t < zg.od || t > zg.do) continue;
    for (const p of zg.powolani) {
      if (p.rez || (zg.zwolnieni ?? []).some((x) => x.id === p.id)) continue;
      const z = s.zawodnicy[p.id]; if (z && z.klubId === s.mojKlub) s.niedostepni[p.id] = `powołanie: ${KADRY[zg.kat].nazwa} (zgrupowanie ${dataKrotko(zg.od)}–${dataKrotko(zg.do)})`;
    }
  }
  // powołania innych federacji (moduł rywali — rejestrujPowolania): ten sam skutek dla zawodników mojego klubu
  for (const p of powolaniaZagraniczne(s, t)) { if (p.rezerwowy || p.zwolniony) continue; const z = s.zawodnicy[p.zawodnikId]; if (z && z.klubId === s.mojKlub) s.niedostepni[p.zawodnikId] = `powołanie: ${p.kraj} ${p.kat} (zgrupowanie ${dataKrotko(p.od)}–${dataKrotko(p.do)})`; }
}

// ——— jeden dzień ———
function dzienR(s: StanGry, st: StanReprezentacji, d: number, cichy: boolean) {
  const t = isoZNr(d);
  if (rokSezonu(t) > st.sezon) nowySezonR(s, st, rokSezonu(t), cichy);
  // 1) zadania (losowania, nowe rundy, sparingi)
  if (st.zadania.some((z) => z.data <= t)) {
    const due = st.zadania.filter((z) => z.data <= t); st.zadania = st.zadania.filter((z) => z.data > t);
    for (const z of due) { const w = wykonajZadanie(s, st, z); if (w && !cichy) wiadR(s, st, w, z.typ.startsWith("los-euro") || z.typ.startsWith("los-ms")); }
  }
  // 2) powołania
  for (const zg of st.zgrupowania) if (!zg.powolani && !zg.zakonczone && zg.ogloszenie <= t) powolaj(s, st, zg, cichy);
  // 2b) P5/pkt 57: obsada sędziowska ogłaszana na kilka dni przed meczem (dziś … dziś + DNI_OGLOSZENIA_OBSADY)
  for (let k = 0; k <= DNI_OGLOSZENIA_OBSADY; k++) obsadzDzienKadr(st, isoZNr(d + k));
  // 3) mecze dnia
  const dzis = Object.values(st.mecze).filter((m) => (m.gd == null || (m.naZywo && !m.naZywo.rozliczony)) && m.data <= t && !czekaNaZawodnika(s, st, m, t)) /* łatka 1.13: mecz kadry obejrzany na żywo — wynik jest, rozliczenie (występy, tabela) tutaj */.sort((a, b) => a.data.localeCompare(b.data) || a.id.localeCompare(b.id));
  if (dzis.length) {
    const dotkniete = new Set<string>();
    for (const m of dzis) { zagraj(s, st, m, cichy); dotkniete.add(m.roz); }
    for (const id of dotkniete) { const roz = st.rozgrywki[id]; if (!roz) continue; const w = rozstrzygnij(s, st, roz); if (w) poRozstrzygnieciu(s, st, roz, w, cichy); }
  }
  // 4) koniec zgrupowań
  for (const zg of st.zgrupowania) if (zg.powolani && !zg.zakonczone && zg.do < t && !zg.mecze.some((id) => st.mecze[id] && czekaNaZawodnika(s, st, st.mecze[id], t))) zakonczZgrupowanie(s, st, zg, cichy);
}

function nowySezonR(s: StanGry, st: StanReprezentacji, rJ: number, cichy: boolean) {
  while (st.sezon < rJ) {
    st.sezon++;
    rozwojPoza(st, st.sezon);
    zaplanujSezon(s, st, st.sezon);
    zaplanujKonsultacje(st, st.sezon);
    const w = sezonSelekcjonera(s, st); if (w && !cichy) wiadR(s, st, w, true);
  }
  // porządki: mecze i zgrupowania sprzed dwóch sezonów (wyniki zostają w archiwum i w karierach zawodników)
  const granica = `${rJ - 2}-07-01`;
  for (const [id, roz] of Object.entries(st.rozgrywki)) if (roz.stan === "koniec" && roz.mecze.every((m) => !st.mecze[m] || st.mecze[m].data < granica)) { for (const m of roz.mecze) delete st.mecze[m]; delete st.rozgrywki[id]; }
  st.zgrupowania = st.zgrupowania.filter((z) => !z.zakonczone || z.do >= granica);
  st.archiwum = st.archiwum.slice(-120);
}

// ——— powołania ———
function obserwujWyjazdy(s: StanGry, st: StanReprezentacji) {
  const w = (st.wyjechali ??= {});
  for (const r of stanRynku(s).zagr) {
    if (r.t !== "wyjazd" || s.zawodnicy[r.z] || !w[r.z]) continue;
    const id = `rz:wy-${r.z}`; if (st.poza[id]) continue;
    const o = w[r.z];
    st.poza[id] = { id, dna: dnaOsoby("zawodnik", r.z), imie: o.imie, nazwisko: o.nazwisko, dataUr: o.dataUr ?? `01.07.${st.sezon - 24}`, poz: o.poz,
      klub: r.do, kraj: r.kraj, umiej: Math.round((o.umiej + 1) * 10) / 10, realny: true, czapki: kopiaCzapek(o.czapki), zrodlo: "transfer z ligi (rynek gry)" };
  }
}
function zapamietaj(s: StanGry, st: StanReprezentacji, ids: string[]) {
  const w = (st.wyjechali ??= {});
  for (const id of ids) {
    const z = s.zawodnicy[id]; if (!z) continue;
    const czapki: Partial<Record<Kat, [number, number]>> = {};
    for (const k of Object.values(KADRY)) { const x = (z.kadry ?? []).find((y) => y.druzyna === k.nazwa); if (x) czapki[k.kat] = [x.mecze, x.gole]; }
    w[id] = { imie: z.imie, nazwisko: z.nazwisko, dataUr: z.dataUr, poz: z.poz as "BR", umiej: z.umiej, czapki };
  }
  const klucze = Object.keys(w); if (klucze.length > 400) for (const k of klucze.slice(0, klucze.length - 400)) delete w[k];
}

function powolaj(s: StanGry, st: StanReprezentacji, zg: ZgrupowanieR, cichy: boolean) {
  obserwujWyjazdy(s, st);
  const rJ = rokSezonu(zg.od);
  const reczne = st.gracz?.kat === zg.kat ? st.gracz.reczne?.[zg.id] : undefined;
  const auto = wybierzKadre(s, st, zg, rJ);
  const powolani = reczne?.length ? kadraZRecznego(s, st, zg, rJ, reczne) : auto.powolani;
  zg.powolani = powolani; zg.zwolnieni = [];
  if (zg.mecze.some((id) => st.rozgrywki[st.mecze[id]?.roz]?.typ === "turniej")) zg.szeroka = [...new Set([...powolani.map((p) => p.id), ...auto.szeroka])];
  // poza oknem FIFA klub zagraniczny może nie zwolnić zawodnika kadry młodzieżowej (zał. 1 RSTP); polskie kluby — uchwała PZPN
  const r = losStaly(s, `zwolnienia|${zg.id}`);
  if (!zg.obowiazkowe) for (const p of powolani) { const z = s.zawodnicy[p.id]; if (!z && st.poza[p.id]?.realny && st.poza[p.id].kraj && st.poza[p.id].kraj !== "Polska" && r.szansa(0.15)) zg.zwolnieni.push({ id: p.id, powod: "klub nie zwolnił zawodnika (termin poza oknem FIFA)" }); }
  decyzjeKlubowPoPowolaniu(s, st, zg); // 2.0.4: polskie kluby AI mogą zatrzymać juniora poza oknem FIFA (zwolnienia.ts — oba tryby)
  zapamietaj(s, st, powolani.filter((p) => s.zawodnicy[p.id]).map((p) => p.id));
  if (cichy) return;
  // 2.1.21 (P106): zawodnik kariery bez powołania — miejsce w hierarchii sztabu (ta sama ocena, którą wybiera selekcjoner AI)
  const kz = s.karieraZawodnika?.zawodnikId;
  if (kz && !powolani.some((p) => p.id === kz)) { const x = szansePowolania(s, st, zg.kat, rJ, zg.od, kz); if (x && x.miejsce <= x.limit * 2) wiescK(s, kz, "📋", tekstSzansy(x)); }
  const def = KADRY[zg.kat];
  const mecze = zg.mecze.map((id) => st.mecze[id]).filter(Boolean).sort((a, b) => a.data.localeCompare(b.data));
  const rywale = mecze.map((m) => (m.dom === "Polska" ? m.gosc : m.dom));
  const moi = powolani.filter((p) => !p.rez && s.zawodnicy[p.id]?.klubId === s.mojKlub);
  for (const p of moi) { const z = s.zawodnicy[p.id]; z.morale = Math.min(100, z.morale + 6); z.reprezentant = def.nazwa; }
  const nazw = (id: string) => { const z = s.zawodnicy[id]; if (z) return `${z.imie} ${z.nazwisko}`; const p = st.poza[id]; return p ? `${p.imie} ${p.nazwisko}` : id; };
  if (zg.kat === "A") {
    const nowi = powolani.filter((p) => !p.rez && !((s.zawodnicy[p.id]?.kadraStat?.mecze ?? 0) > 0 || (st.poza[p.id]?.czapki.A?.[0] ?? 0) > 0)).map((p) => nazw(p.id));
    wiadR(s, st, `📋 ${selekcjoner(st, "A")} ogłosił powołania na ${rywale.length ? `mecze ${listaRywali(rywale)}` : "zgrupowanie"} (${dataKrotko(zg.od)}–${dataKrotko(zg.do)}): ${powolani.filter((p) => !p.rez).length} zawodników${nowi.length ? `, nowi w kadrze: ${nowi.slice(0, 3).join(", ")}` : ""}.${moi.length ? ` Z Twojego klubu: ${moi.map((p) => nazw(p.id)).join(", ")}!` : ""}`, true);
  } else if (moi.length) {
    wiadR(s, st, `🇵🇱 ${def.nazwa} — powołania (selekcjoner ${selekcjoner(st, zg.kat)}) na ${rywale.length ? `mecze ${listaRywali(rywale)}` : "zgrupowanie"} (${dataKrotko(zg.od)}–${dataKrotko(zg.do)}). Z Twojego klubu: ${moi.map((p) => nazw(p.id)).join(", ")}.${zg.obowiazkowe || s.karieraZawodnika ? "" : " Termin poza oknem FIFA — możesz zatrzymać zawodnika na mecze o punkty (profil zawodnika → Kadra) do startu zgrupowania."}`, true);
  }
  if (moi.length && (zg.kat === "A" || zg.kat === "U21")) { const k = `${zg.kat}|${zg.od.slice(0, 7)}`; const pam = ((st as StanReprezentacji & { zarzadOkna?: string[] }).zarzadOkna ??= []); if (!pam.includes(k)) { pam.push(k); if (pam.length > 30) pam.shift(); s.zarzad = Math.min(100, s.zarzad + 1); } }
}

// ——— mecz ———
function zagraj(s: StanGry, st: StanReprezentacji, m: MeczR, cichy: boolean) {
  const roz = st.rozgrywki[m.roz];
  const real = m.naZywo ? null : wynikRealny(m); if (real) { m.gd = real[0]; m.gg = real[1]; m.realny = !m.orient; delete (m as MeczR & { _real?: unknown })._real; }
  if (!roz) { if (m.gd == null) rozegrajMeczInny(s, m); return; }
  if (m.dom !== "Polska" && m.gosc !== "Polska") { rozegrajMeczInny(s, m); return; }
  let zg = st.zgrupowania.find((z) => z.mecze.includes(m.id));
  if (!zg) { zgrupowaniaDla(st, roz); zg = st.zgrupowania.find((z) => z.mecze.includes(m.id)); }
  if (zg && !zg.powolani) powolaj(s, st, zg, cichy);
  const w = rozegrajMeczPolski(s, st, roz, m, zg);
  if (m.naZywo) m.naZywo.rozliczony = true;
  const plDom = m.dom === "Polska"; const rywal = plDom ? m.gosc : m.dom; const pl = plDom ? m.gd! : m.gg!, ry = plDom ? m.gg! : m.gd!;
  const kw = kompletNaMecz(m.kat, rywal, plDom); m.stroje = { pl: kw.pole.id, gk: kw.bramkarz.id, rywal: kw.rywalKomplet };
  if (m.kat === "A") rankingPoMeczu(st, m, roz, rywal, pl, ry);
  if (m.kat === "A" || m.kat === "U21") {
    const typ = roz.rodzaj === "TOW" ? "mecz towarzyski" : roz.skrot;
    const strz = (plDom ? m.sd : m.sg) ?? [];
    s.kadraMecze = [{ sezon: s.sezon, data: m.data.split("-").reverse().join("."), kadra: KADRY[m.kat].nazwa, rywal, gs: pl, gr: ry, typ, strzelcy: strz, moi: w.moi.map((id) => `${s.zawodnicy[id]?.imie} ${s.zawodnicy[id]?.nazwisko}`) }, ...(s.kadraMecze ?? [])].slice(0, 30);
  }
  poMeczuSelekcjonera(s, st, m, pl, ry);
  for (const u of w.urazy) { const z = s.zawodnicy[u.id]; if (z) wyplacCPP(s, z, u.dni, m.kat); /* 2.1.21 (P99): program ochrony klubów FIFA */ if (z && zg) { (zg.zwolnieni ??= []).push({ id: u.id, powod: `uraz: ${u.typ}` }); if (z.klubId === s.mojKlub && !cichy) wiadR(s, st, `🚑 ${imieINazwisko(z)} wraca ze zgrupowania (${KADRY[m.kat].nazwa}) z urazem — ${u.typ}, przerwa ok. ${u.dni} dni. Lekarz kadry przesłał dokumentację do klubu.`, true); } else if (zg) (zg.zwolnieni ??= []).push({ id: u.id, powod: `uraz: ${u.typ}` }); }
  if (cichy) return;
  const wynik = `${m.dom} – ${m.gosc} ${m.gd}:${m.gg}${m.karne ? ` (k. ${m.karne[0]}:${m.karne[1]})` : ""}`;
  const strz = [...(m.sd ?? []), ...(m.sg ?? [])].length ? ` · gole: ${[...(m.sd ?? []), ...(m.sg ?? [])].join(", ")}` : "";
  const debiutMoi = w.debiuty.filter((id) => s.zawodnicy[id]?.klubId === s.mojKlub);
  const moi = w.moi.map((id) => s.zawodnicy[id]?.nazwisko).filter(Boolean);
  if (m.kat === "A") wiadR(s, st, `🇵🇱 ${roz.skrot === "towarzyski" ? "Mecz towarzyski" : roz.skrot}: ${wynik}${strz}.${moi.length ? ` Twoi: ${moi.join(", ")}.` : ""}`, true);
  else if (moi.length || m.pucharowy) wiadR(s, st, `🇵🇱 ${KADRY[m.kat].nazwa} (${m.faza}): ${wynik}${strz}.${moi.length ? ` Grali Twoi: ${moi.join(", ")}.` : ""}`, moi.length > 0);
  for (const id of debiutMoi) { const z = s.zawodnicy[id]; z.morale = Math.min(100, z.morale + 5); wiadR(s, st, `🎉 Debiut! ${imieINazwisko(z)} zagrał po raz pierwszy w ${m.kat === "A" ? "pierwszej reprezentacji Polski" : `reprezentacji Polski ${KADRY[m.kat].nazwa.replace("Polska ", "")}`} (${wynik}).`, true); }
}

/** Ranking FIFA (SUM): P = P0 + I·(W − We), We = 1/(10^(−dr/600)+1). Waga I: towarzyski w oknie 10, LN grupy 15, LN baraże 25,
 *  eliminacje 25, EURO — do 1/8 35, od ćwierćfinału 40; MŚ — do 1/8 50, od ćwierćfinału 60. W rzutach karnych: zwycięzca 0,75, przegrany 0,5. */
function rankingPoMeczu(st: StanReprezentacji, m: MeczR, roz: RozgrywkiR, rywal: string, pl: number, ry: number) {
  if (m.realny && m.data <= RANKING_START.data) return; // ranking startowy już uwzględnia rozegrane mecze
  const odCwierc = m.pucharowy && !/1\/(8|16|32) finału/.test(m.faza); // FIFA: wyższa waga od ćwierćfinału
  const I = roz.rodzaj === "TOW" ? 10 : roz.rodzaj === "LN" ? 15 : roz.rodzaj === "LN_BARAZ" || roz.rodzaj === "LN_KO" || roz.rodzaj === "BARAZ" || roz.rodzaj.startsWith("EL_") ? 25
    : roz.rodzaj === "MS" ? (odCwierc ? 60 : 50) : (odCwierc ? 40 : 35); // turniej kontynentalny (EURO): 35 / 40
  const pR = KRAJ[rywal]?.fifa ?? 1506.49 + (silaKraju(rywal) - 79) * 40;
  const we = 1 / (10 ** (-(st.ranking.pkt - pR) / 600) + 1);
  let W = pl > ry ? 1 : pl < ry ? 0 : 0.5;
  if (m.karne) W = (plDomWin(m) ? 0.75 : 0.5);
  let dP = I * (W - we); if (m.pucharowy && dP < 0 && roz.rodzaj !== "TOW") dP = 0; // FIFA: porażka w fazie pucharowej turnieju nie odejmuje punktów
  st.ranking.pkt = Math.round((st.ranking.pkt + dP) * 100) / 100;
  st.ranking.miejsce = miejsceRankingu(st.ranking.pkt);
  st.ranking.data = m.data;
}
const plDomWin = (m: MeczR) => (m.dom === "Polska" ? m.karne![0] > m.karne![1] : m.karne![1] > m.karne![0]);
/** Miejsce w rankingu: znane punkty czołówki (kraje.ts) + gęstość pozostałych reprezentacji (~0,118 drużyny na punkt). */
export function miejsceRankingu(pkt: number): number {
  const znane = Object.values(KRAJ).filter((k) => k.fifa && k.n !== "Polska" && k.fifa > pkt).length;
  return Math.max(1, Math.min(210, 1 + znane + Math.max(0, Math.round((1650 - pkt) * 0.118))));
}

// ——— koniec zgrupowania ———
const DZIENNE_SWIADCZENIE_ZL = 20000; // program świadczeń dla klubów (MŚ 2026: min. 5000 USD/dzień ≈ 20 tys. zł) — także EURO (UEFA, w grze ta sama stawka)
function zakonczZgrupowanie(s: StanGry, st: StanReprezentacji, zg: ZgrupowanieR, cichy: boolean) {
  zg.zakonczone = true;
  if (zg.kat === "A" && zg.do > RANKING_START.data) st.ranking.hist = [...st.ranking.hist, { data: zg.do, pkt: st.ranking.pkt, miejsce: st.ranking.miejsce }].sort((a, b) => a.data.localeCompare(b.data)).slice(-40);
  if (cichy) return;
  const roz = zg.mecze.map((id) => st.mecze[id]).filter(Boolean).map((m) => st.rozgrywki[m.roz]).find(Boolean);
  // świadczenia dla klubów za udział zawodników w turnieju finałowym (MŚ/EURO kadry A)
  if (zg.kat === "A" && roz && (roz.rodzaj === "EURO" || roz.rodzaj === "MS")) {
    const moi = (zg.powolani ?? []).filter((p) => !p.rez && s.zawodnicy[p.id]?.klubId === s.mojKlub);
    if (moi.length) {
      const dni = nrIso(zg.do) - nrIso(zg.od) + 1; const kw = dni * DZIENNE_SWIADCZENIE_ZL * moi.length;
      const mk = s.kluby[s.mojKlub]; mk.kasa += kw;
      wiadR(s, st, `💶 Program świadczeń dla klubów (${roz.skrot}): ${moi.length} Twoich zawodników × ${dni} dni na turnieju — na konto klubu wpływa ${Math.round(kw).toLocaleString("pl-PL")} zł.`, true);
    }
  }
  // obcokrajowcy z Twojego klubu w swoich kadrach (okna FIFA kadry A) — uproszczenie; gdy działa generator świata reprezentacji
  // (źródło powołań „swiat”), powołania, mecze, zmęczenie i świadczenia obcokrajowców liczy on (bez dublowania)
  if (zg.kat === "A" && zg.obowiazkowe && !ZRODLA_POWOLAN.has("swiat")) {
    const r = losStaly(s, `obcy|${zg.id}`);
    const lista: string[] = [];
    for (const id of s.kluby[s.mojKlub]?.zawodnicy ?? []) {
      const z = s.zawodnicy[id]; if (!z || !z.kraj || z.kraj === "Polska" || z.kontuzja > 0) continue;
      const kadra = z.umiej >= 74 ? z.kraj : z.wiek <= 21 && z.umiej >= 64 ? `${z.kraj} U-21` : null; if (!kadra) continue;
      z.reprezentant = kadra; z.kondycja = Math.max(45, z.kondycja - 7); z.morale = Math.min(100, z.morale + 4);
      const ile = r.szansa(0.75) ? r.int(1, 2) : 0;
      if (kadra === z.kraj && ile) { const k = (z.kadraStat ??= { kraj: kadra, mecze: 0, gole: 0 }); if (k.kraj === kadra) { k.mecze += ile; if (r.szansa(z.poz === "NAP" ? 0.3 : 0.1)) k.gole++; k.debiut ??= dataSlownie(zg.od); } }
      lista.push(`${z.nazwisko} (${kadra}${ile ? `, ${ile} m.` : ", ławka"})`);
    }
    if (lista.length) wiadR(s, st, `🌍 Obcokrajowcy z Twojego klubu wrócili z kadr narodowych: ${lista.join(", ")}.`);
  }
  void plusDni;
}

// ——— po rozstrzygnięciu ———
function poRozstrzygnieciu(s: StanGry, st: StanReprezentacji, roz: RozgrywkiR, w: string, cichy: boolean) {
  if (roz.stan === "koniec") st.archiwum.push({ sezon: roz.sezon, kat: roz.kat, tekst: `${roz.nazwa}: ${roz.wynik ?? w}` });
  const decyzja = roz.stan === "koniec" ? decyzjePZPN(s, st, roz) : null;
  if (cichy) return;
  if (roz.rodzaj !== "TOW") wiadR(s, st, `🏁 ${KADRY[roz.kat].nazwa} — ${roz.nazwa}: ${w}`, roz.kat === "A" || /awans|MISTRZ|bez awansu/.test(w));
  if (decyzja) wiadR(s, st, decyzja, true);
}
export { isoZNr, rokSezonu, selekcjoner };
