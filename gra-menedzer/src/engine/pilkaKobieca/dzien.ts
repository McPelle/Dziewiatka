// Dzienny hak piłki kobiecej (osobny plik — import świata reprezentacji tylko tutaj, bez cykli z szablonami reżysera).
import type { StanGry } from "../types";
import { Los } from "../generatorSwiata/los";
import { dodajWiadomosc } from "../skrzynka";
// wpłata/wydatek klubu — do czasu wejścia księgi finansów (ksiegaFinansow/ksiega.wplac, ta sama sygnatura)
const wplac = (s: StanGry, klubId: string, kwota: number, _kat: string): void => { const k = s.kluby[klubId]; if (k && kwota && Number.isFinite(kwota)) k.kasa += kwota; };
import { rankingSwiata } from "../generatorSwiataReprezentacji";
import { KOSZT_SEZONU, nazwaLigiKobiet, sezonSekcji, stanKobiecy } from "./index";

/** Okna FIFA reprezentacji kobiet (orientacyjnie: luty, kwiecień, czerwiec, październik, koniec listopada). */
const OKNA_K: [number, number][] = [[2, 16], [4, 6], [6, 1], [10, 19], [11, 23]];
const iso = (d: Date) => d.toISOString().slice(0, 10);

/** Dzienny hak: koszty i wyniki sekcji (niedziela → wiadomość w poniedziałek), awans/spadek na nowy sezon,
 *  dziewczęta w naborze (wrzesień), okna FIFA reprezentacji kobiet. */
export function dzienKobiecy(s: StanGry, dzis: Date): void {
  const st = stanKobiecy(s); const t = iso(dzis);
  if (st.ost === t) return; const poprz = st.ost; st.ost = t;
  const sk = st.sekcja;
  // nowy sezon: rozliczenie poprzedniego (miejsce → awans/spadek)
  if (sk && st.sezon != null && st.sezon !== s.sezon && sk.od < s.sezon) {
    const kon = sezonSekcji(s, new Date(st.sezon + 1, 6, 30), st.sezon);
    if (kon) {
      const m = kon.tabela.findIndex((w) => w.nazwa === (s.kluby[s.mojKlub]?.nazwa ?? "")) + 1;
      sk.historia = [...(sk.historia ?? []), { sezon: st.sezon, poziom: sk.poziom, miejsce: m }].slice(-12);
      const stary = sk.poziom;
      if (m === 1 && sk.poziom > 1) sk.poziom--; else if (m === kon.tabela.length && sk.poziom < 4) sk.poziom++;
      dodajWiadomosc(s, `👩 Sekcja kobieca: sezon ${st.sezon}/${String((st.sezon + 1) % 100).padStart(2, "0")} zakończony na ${m}. miejscu (${kon.liga}).${sk.poziom < stary ? ` Awans — od nowego sezonu ${nazwaLigiKobiet(s, sk.poziom)}!` : sk.poziom > stary ? ` Spadek — teraz ${nazwaLigiKobiet(s, sk.poziom)}.` : ""}`);
    }
  }
  st.sezon = s.sezon;
  if (sk && poprz) {
    // koszt sekcji w tygodniu (poniedziałek): roczny budżet / 44 tygodnie
    if (dzis.getDay() === 1) wplac(s, s.mojKlub, -Math.round(KOSZT_SEZONU[sk.poziom - 1] / 44), "akademia");
    // wynik wczorajszej kolejki
    if (dzis.getDay() === 1) {
      const wczoraj = new Date(dzis); wczoraj.setDate(wczoraj.getDate() - 1);
      const sz = sezonSekcji(s, wczoraj); const m = sz?.mecze.find((x) => x.data === iso(wczoraj));
      if (sz && m) {
        const moja = s.kluby[s.mojKlub]?.nazwa ?? ""; const miejsce = sz.tabela.findIndex((w) => w.nazwa === moja) + 1;
        const my = m.dom === moja ? m.gd : m.gg, one = m.dom === moja ? m.gg : m.gd;
        const l = new Los("kobiety-opis", s.mojKlub, s.sezon, m.kolejka);
        const strzelczyni = my > 0 ? ` Gole: ${l.z(["kapitanka", "nastoletnia napastniczka z akademii", "środkowa pomocniczka", "obrończyni po rzucie rożnym", "zawodniczka wprowadzona z ławki"])}${my > 1 ? ` (${my > 2 ? "hat-trick" : "dublet"})` : ""}.` : "";
        dodajWiadomosc(s, `👩 ${sz.liga}, ${m.kolejka}. kolejka: ${m.dom} – ${m.gosc} ${m.gd}:${m.gg}${my > one ? " — wygrana" : my < one ? " — porażka" : " — remis"}.${strzelczyni} W tabeli: ${miejsce}. miejsce.`);
      }
    }
  }
  // dziewczęta w naborze akademii (wrzesień, raz na sezon)
  if (dzis.getMonth() === 8 && dzis.getDate() >= 7 && st.dziewczeta?.sezon !== s.sezon) {
    const k = s.kluby[s.mojKlub]; const l = new Los("kobiety-nabor", s.mojKlub, s.sezon);
    const ile = Math.max(2, Math.round(l.int(3, 9) * (1 + (k?.akademia ?? 1) * 0.25) * (sk ? 1.6 : 1)));
    st.dziewczeta = { sezon: s.sezon, ile };
    dodajWiadomosc(s, `👧 Nabór do akademii: zapisało się ${ile} dziewcząt. Najmłodsze trenują w grupach mieszanych z chłopcami, starsze ${sk ? "trafią do drużyn młodziczek i trampkarek sekcji kobiecej" : "szukają ligi dziewcząt — rodzice pytają, czy klub założy sekcję kobiecą"}.`);
  }
  // reprezentacja kobiet: okno FIFA
  for (const [mies, d] of OKNA_K) if (dzis.getMonth() + 1 === mies && dzis.getDate() === d) {
    let rank = "";
    try { const r = rankingSwiata(s, true).find((x) => x[0] === "POL" || x[0] === "Polska"); if (r) rank = ` W rankingu FIFA kobiet Polska jest ${r[2]}.`; } catch { /* świat reprezentacji niedostępny */ }
    const powolanie = sk && sk.poziom === 1 && new Los("kobiety-kadra", s.mojKlub, s.sezon, mies).szansa(0.4);
    dodajWiadomosc(s, `🇵🇱 Okno FIFA kobiet: reprezentacja Polski kobiet zbiera się na zgrupowaniu.${rank}${powolanie ? " Powołanie dostała też nasza zawodniczka — pierwsza kadrowiczka w historii sekcji!" : ""}`);
  }
}

