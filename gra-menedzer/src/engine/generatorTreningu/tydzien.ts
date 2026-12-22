// Tydzień treningowy: codzienne zamknięcie obciążeń + w poniedziałek raport asystenta z minionego tygodnia
// (co trenowaliśmy, frekwencja, obciążenia i ACWR, wellness, postępy w umiejętnościach, zawodnik tygodnia, urazy,
// kary i koszty, przygotowanie do meczu, rekomendacje sztabu), historia do wykresów, migawka umiejętności.
import type { StanGry, Zawodnik } from "../types";
import { DEF_UM, KLUCZE_UM, detale, type KluczUm } from "../umiejetnosci";
import { poziomSztabu } from "../sztab";
import { dzienObciazen, podsumowanieObciazen, poziomMonitoringu } from "./obciazenia";
import { fazaMezo } from "./metodyka";
import { bazaPrzygotowania } from "./przygotowanie";
import { pl } from "./los";
import { kosztPsychologa } from "./indywidualne";
import { zapiszMigawkeTygodnia } from "./blizniak";
import { zapiszTydzienNauki } from "./planNauki"; // P57
import { tydzienMentoringu } from "./mentoring"; // P59
import { nazwaCelu, opisCelu } from "./katalogUm";
import { acwr, nowyLicznik, sprzatnijTrening, stanTreningu, type StanTreningu } from "./stan";
import { imieINazwisko } from "../odmiana";
import { ksieguj } from "../ksiegaFinansow/ksiega"; // łatka 1.6: kategorie księgi (wcześniej „Pozostałe”)

const kluczTyg = (s: StanGry, data: Date) => { const d = new Date(data); d.setDate(d.getDate() - ((d.getDay() + 6) % 7)); return `${s.sezon}-${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`; };
const fmt = (d: Date) => `${d.getDate()}.${String(d.getMonth() + 1).padStart(2, "0")}`;
const skr = (z: Zawodnik) => (z.imie ? `${z.imie[0]}. ${z.nazwisko}` : z.nazwisko);
let wylaczony = false;
/** Laboratorium: wyłącza rozbudowę (monitoring, raporty) — porównanie przed/po. */
export function ustawRozbudoweTreningu(on: boolean) { wylaczony = !on; }
export const rozbudowaTreninguAktywna = () => !wylaczony;

/** Wołane raz dziennie z dzien.ts (na początku dnia). Zwraca wiadomości. */
export function dzienTreningu(s: StanGry, data: Date): string[] {
  if (wylaczony || !s.kluby[s.mojKlub]) return [];
  const st = stanTreningu(s);
  const wpisy = dzienObciazen(s, data);
  const kt = kluczTyg(s, data);
  if (!st.tydz.k) { st.tydz.k = kt; migawka(s, st, kt); }
  else if (st.tydz.k !== kt) {
    const r = raportTygodnia(s, st, data);
    if (r) wpisy.push(r);
    st.tydz = nowyLicznik(kt);
    migawka(s, st, kt);
    sprzatnijTrening(s);
  }
  return wpisy;
}

function migawka(s: StanGry, st: StanTreningu, k: string) {
  const at: Record<string, string> = {}, u: Record<string, number> = {};
  for (const id of s.kluby[s.mojKlub]?.zawodnicy ?? []) { const z = s.zawodnicy[id]; if (z?.at) { at[id] = z.at; u[id] = z.umiej; } }
  st.snap = { k, at, u };
  for (const id of s.kluby[s.mojKlub]?.zawodnicy ?? []) { const z = s.zawodnicy[id]; if (z) zapiszTydzienNauki(z, k); } // P57: postęp nauki tydzień po tygodniu
  for (const w of tydzienMentoringu(s)) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: w }); // P59: mentoring zmienia charakter
  zapiszMigawkeTygodnia(s, k); // historia kilku tygodni → strzałki zmian na karcie zawodnika
}

/** Raport asystenta za miniony tydzień (zapisany w st.raporty) + krótka wiadomość. */
function raportTygodnia(s: StanGry, st: StanTreningu, data: Date): string | null {
  const t = st.tydz;
  const k = s.kluby[s.mojKlub];
  const kadra = k.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const pod = podsumowanieObciazen(s);
  const pocz = new Date(data); pocz.setDate(pocz.getDate() - 7); const kon = new Date(data); kon.setDate(kon.getDate() - 1);
  // postęp umiejętności (migawka → teraz)
  const sumUm = new Map<KluczUm, number>();
  const prog: { z: Zawodnik; du: number; naj?: { k: KluczUm; d: number } }[] = [];
  const snap = st.snap;
  if (snap) for (const z of kadra) {
    const at0 = snap.at[z.id]; if (!at0 || !z.at) continue;
    const a0 = detale({ at: at0 } as Zawodnik), a1 = detale(z);
    let naj: { k: KluczUm; d: number } | undefined;
    for (let i = 0; i < KLUCZE_UM.length; i++) {
      const kk = KLUCZE_UM[i]; if (DEF_UM[kk].grupa === "ukr" && kk !== "slabN") continue;
      const d = a1[i] - a0[i];
      if (d > 0) { sumUm.set(kk, (sumUm.get(kk) ?? 0) + d); if (!naj || d > naj.d) naj = { k: kk, d }; }
    }
    prog.push({ z, du: z.umiej - (snap.u[z.id] ?? z.umiej), naj });
  }
  prog.sort((a, b) => b.du - a.du);
  const frek = t.zdrowi ? t.obecni / t.zdrowi : 0;
  const srOvr = kadra.length ? kadra.reduce((a, z) => a + z.umiej, 0) / kadra.length : 0;
  st.hist.push({ k: t.k, data: fmt(pocz), au: Math.round(t.au), acwr: Math.round((pod?.acwr ?? 1) * 100) / 100, well: Math.round(pod?.well ?? 70), frek: Math.round(frek * 100), urazy: t.urazy, ovr: Math.round(srOvr * 10) / 10, sfg: Math.round(t.sfg), rywal: Math.round(t.rywal) });
  if (st.hist.length > 40) st.hist.splice(0, st.hist.length - 40);
  for (const z of kadra) { const h = (st.ovrHist[z.id] ??= []); h.push(Math.round(z.umiej * 10) / 10); if (h.length > 26) h.splice(0, h.length - 26); }
  // psycholog: koszt tygodnia
  if (st.psycholog) { const c = kosztPsychologa(k.poziom); k.kasa -= c; ksieguj(s, k.id, -c, "sztab"); t.koszt += c; }
  if (!t.sesje) return null;
  const w: string[] = [];
  const mon = poziomMonitoringu(s);
  w.push(`🗓 ${t.sesje} ${t.sesje === 1 ? "jednostka treningowa" : t.sesje % 10 >= 2 && t.sesje % 10 <= 4 && (t.sesje % 100 < 12 || t.sesje % 100 > 14) ? "jednostki treningowe" : "jednostek treningowych"} · ${t.min} min zajęć · frekwencja ${Math.round(frek * 100)}%`);
  const um = [...Object.entries(t.um)].sort((a, b) => b[1] - a[1]).slice(0, 6).map(([kk]) => DEF_UM[kk as KluczUm]?.nazwa.toLowerCase()).filter(Boolean);
  if (um.length) w.push(`🎯 Najwięcej pracowaliśmy nad: ${um.join(", ")}.`);
  if (st.fokusUm) w.push(`🔎 Fokus drużyny na umiejętność: ${nazwaCelu(st.fokusUm).toLowerCase()} (${opisCelu(st.fokusUm)}).`);
  w.push(`⚽ Stałe fragmenty: ${Math.round(t.sfg)} min · przygotowanie pod rywala: ${Math.round(t.rywal)} min · taktyka: ${Math.round(t.takt)} min${t.mental ? ` · trening mentalny: ${Math.round(t.mental)} min` : ""}.`);
  if (pod) {
    if (mon >= 1) w.push(`📊 Obciążenie: śr. ${Math.round(t.au).toLocaleString("pl")} j.u. na zawodnika · stosunek obciążeń ostrych do przewlekłych ${pl(pod.acwr, 2)} · wellness ${Math.round(pod.well)}/100 · sen ${pl(pod.sen)} h (${["ocena trenera", "ankieta RPE", "pulsometry", "GPS i pulsometry"][mon]}).`);
    else w.push(`📊 Trener: „${pod.acwr > 1.25 ? "Chłopaki ledwo nogami ruszają — trzeba odpuścić." : pod.acwr < 0.85 ? "Za lekko trenujemy, brakuje nam biegania." : "Siły w porządku, biegamy na miarę możliwości."}”`);
    if (pod.przeciazeni.length && mon >= 1) w.push(`⚠ Przeciążeni: ${pod.przeciazeni.slice(0, 4).map((x) => `${skr(x.z)} (${pl(x.x, 2)})`).join(", ")} — proponuję lżejsze zajęcia i dłuższą regenerację.`);
    if (pod.niedotrenowani.length && mon >= 2) w.push(`🔋 Za mało bodźców: ${pod.niedotrenowani.slice(0, 3).map((x) => skr(x.z)).join(", ")} — po powrocie do gry ryzyko urazu; potrzebny trening uzupełniający.`);
  }
  if (prog.length && prog[0].du > 0.02) w.push(`📈 Postępy: ${prog.slice(0, 3).filter((x) => x.du > 0.01).map((x) => `${skr(x.z)} +${pl(x.du, 2)}${x.naj ? ` (${DEF_UM[x.naj.k].nazwa.toLowerCase()})` : ""}`).join(", ")}.`);
  const naj = [...sumUm.entries()].sort((a, b) => b[1] - a[1]).slice(0, 3);
  if (naj.length) w.push(`🔬 Drużyna najbardziej poprawiła: ${naj.map(([kk, d]) => `${DEF_UM[kk].nazwa.toLowerCase()} (+${pl(d, 1)} łącznie)`).join(", ")}.`);
  const wyr = Object.entries(t.wyr).sort((a, b) => b[1] - a[1])[0];
  if (wyr && s.zawodnicy[wyr[0]]) w.push(`⭐ Zawodnik tygodnia na treningach: ${imieINazwisko(s.zawodnicy[wyr[0]])}${wyr[1] > 1 ? ` (${wyr[1]} wyróżnienia)` : ""}.`);
  if (t.urazy) w.push(`🤕 Urazy na treningu: ${t.urazy}.`);
  if (t.kary) w.push(`📕 Kary z regulaminu: ${t.kary.toLocaleString("pl")} zł.`);
  if (t.koszt) w.push(`💸 Koszty treningu (obiekty${st.psycholog ? ", psycholog" : ""}): ${t.koszt.toLocaleString("pl")} zł.`);
  // rekomendacje
  const b = bazaPrzygotowania(k.poziom);
  const rek: string[] = [];
  if (t.sfg < b.sfg * 0.5) rek.push("więcej stałych fragmentów (rożne i wolne to w naszej lidze co trzeci gol)");
  if (k.poziom <= 5 && t.rywal < b.rywal * 0.5) rek.push("odprawa wideo i trening pod najbliższego rywala");
  if (pod && pod.acwr > 1.3) rek.push("tydzień rozładowania — mniej objętości, ta sama intensywność");
  if (pod && pod.acwr < 0.85 && !s.okres) rek.push("mocniejszy tydzień — drużyna traci przygotowanie");
  if (!st.prewencja && t.urazy >= 2) rek.push("program prewencyjny „11+” w rozgrzewce każdego treningu");
  const mz = fazaMezo(s, st); if (mz) rek.push(`mezocykl: teraz faza „${mz}”`);
  const mlodzi = kadra.filter((z) => z.wiek <= 21 && !st.mentor[z.id] && z.potencjal - z.umiej >= 8).length;
  if (mlodzi >= 2 && Object.keys(st.mentor).length < 2) rek.push(`${mlodzi} młodych bez mentora — warto przydzielić doświadczonych opiekunów`);
  if (rek.length) w.push(`💡 Sugestie ${poziomSztabu(s, "asystent") > 0 ? "asystenta" : "sztabu"}: ${rek.slice(0, 4).join("; ")}.`);
  const tytul = `Raport z treningu ${fmt(pocz)}–${fmt(kon)}`;
  st.raporty.unshift({ k: t.k, data: fmt(pocz), tytul, wpisy: w });
  if (st.raporty.length > 8) st.raporty.length = 8;
  const pP = pod?.przeciazeni.length ?? 0;
  return `📋 ${tytul}: ${t.sesje} jedn., frekwencja ${Math.round(frek * 100)}%${pod && mon >= 1 ? `, ACWR ${pl(pod.acwr, 2)}` : ""}${pP && mon >= 1 ? `, przeciążeni: ${pP}` : ""}${wyr && s.zawodnicy[wyr[0]] ? `, wyróżniony: ${s.zawodnicy[wyr[0]].nazwisko}` : ""}. Pełny raport — Centrum treningowe › Raporty.`;
}

/** Wykres: obciążenie drużyny dzień po dniu (ostatnie 28 dni, średnia kadry zdrowej). */
export function obciazenieDruzynyDni(s: StanGry): number[] {
  const st = s.planTreningu; if (!st) return [];
  const rek = Object.values(st.obc).filter((r) => r.h.length);
  if (!rek.length) return [];
  const n = Math.max(...rek.map((r) => r.h.length));
  const out: number[] = [];
  for (let i = 0; i < n; i++) { let a = 0, c = 0; for (const r of rek) { const v = r.h[r.h.length - n + i]; if (v != null) { a += v * 10; c++; } } out.push(c ? a / c : 0); }
  return out;
}
export { acwr };
