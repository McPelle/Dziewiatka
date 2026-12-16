// Punkt 5 — plebiscyty (fikcyjne). Lokalna gazeta (14. media) organizuje coroczny plebiscyt: nominacje na początku stycznia,
// głosowanie kuponami i przez internet, gala pod koniec stycznia. Obszar: kluby z województwa (Ekstraklasa–II liga) albo
// z okolicy klubu (III liga i niżej, do ok. 45 km). Kategorie: Piłkarz Roku, Junior Roku (do 19 l.), Odkrycie Roku (do 21 l.),
// Trener Roku. Głosy = dorobek sezonu + popularność (rozgłos 2.0.4) + los z ziarna. Wynik liczony dla całego obszaru
// (ten sam w obu trybach), skutki — dla śledzonych osób: wyróżnienie w profilu (wspólne nagrody: przyznajNagrode),
// morale, popularność. Nagroda główna trafia do Galerii Sław świata gry jako nagroda indywidualna.
import type { Klub, StanGry, Zawodnik } from "../types";
import { logS, losS, stanSmaczkow } from "./stan";
import { zastosujSkutki } from "./wplyw";
import { slotyOsoby, tekstS } from "./rozmowy";
import { zarejestrujSmaczek, type KontekstDnia } from "./rejestr";
import { mediaKlubu, nazwaPlebiscytu } from "./nazwy";
import type { KlubS, WynikPlebiscytu } from "./typy";
import { wojKlubu } from "../regiony";
import { odlegloscMiast } from "../../data/miasta";
import { popBazowa } from "../rozglos/stan";
import { przyznajNagrode } from "../nagrody";
import { tabelaLigi } from "../swiat";

export const KATEGORIE_PLEB = ["Piłkarz Roku", "Junior Roku", "Odkrycie Roku", "Trener Roku"] as const;

/** Kluby obszaru plebiscytu. */
export function obszarPlebiscytu(s: StanGry, k: Klub): Klub[] {
  const woj = wojKlubu(k);
  return Object.values(s.kluby).filter((x) => x && !x.pozaLiga && !x.rezerwaDla && wojKlubu(x) === woj && s.ligi.some((l) => l.kluby.includes(x.id))
    && (k.poziom <= 3 ? x.poziom <= 6 : x.poziom >= 4 && (x.id === k.id || odlegloscMiast(x.miasto, k.miasto, woj, woj) <= 45)));
}
function punktyZawodnika(s: StanGry, z: Zawodnik, k: Klub, rok: number): number {
  const r = losS(s, "pleb-glos", z.id, rok);
  const pop = popBazowa(s, z); // czysta funkcja (bez stanu trybu) — ten sam wynik w obu trybach
  return z.gole * 3 + z.asysty * 2 + Math.min(z.mecze, 30) * 0.6 + z.czysteKonta * (z.poz === "BR" ? 1.5 : 0) + (z.umiej - 30) * 0.4 + (10 - k.poziom) * 1.5 + pop * 0.5 + r.f() * 6;
}

export function policzPlebiscyt(s: StanGry, k: Klub, rok: number): WynikPlebiscytu {
  const obszar = obszarPlebiscytu(s, k);
  const n = nazwaPlebiscytu(k, rok);
  const media = mediaKlubu(k);
  const zaw: { z: Zawodnik; k: Klub; p: number }[] = [];
  for (const kl of obszar) for (const id of kl.zawodnicy) { const z = s.zawodnicy[id]; if (z && z.mecze > 0) zaw.push({ z, k: kl, p: punktyZawodnika(s, z, kl, rok) }); }
  const lista = (f: (x: { z: Zawodnik }) => boolean) => zaw.filter(f).sort((a, b) => b.p - a.p || (a.z.id < b.z.id ? -1 : 1)).slice(0, 10)
    .map((x) => ({ zid: x.z.id, kto: `${x.z.imie} ${x.z.nazwisko}`, klub: x.k.nazwa, glosy: Math.round(x.p * 37 + 40) }));
  // trener: miejsce w tabeli względem liczby drużyn + szczebel
  const trenerzy = obszar.map((kl) => {
    const l = s.ligi.find((x) => x.kluby.includes(kl.id));
    let poz = 0.5; try { if (l) { const t = tabelaLigi(s, l); poz = 1 - t.findIndex((w) => w.klubId === kl.id) / Math.max(1, t.length); } } catch { poz = 0.5; }
    const kto = kl.id === s.mojKlub ? s.trener : [kl.trenerImie, kl.trenerNazwisko].filter(Boolean).join(" ");
    return { zid: `trener:${kl.id}`, kto: kto || "trener", klub: kl.nazwa, glosy: Math.round((poz * 60 + (10 - kl.poziom) * 4 + losS(s, "pleb-tr", kl.id, rok).f() * 15) * 37) };
  }).filter((x) => x.kto && x.kto !== "trener").sort((a, b) => b.glosy - a.glosy).slice(0, 6);
  return {
    rok, nazwa: n.nazwa, organizator: media.gazeta, obszar: k.poziom <= 3 ? `województwo` : `okolice — ${obszar.length} klubów`, klubId: k.id,
    kategorie: [
      { kategoria: "Piłkarz Roku", lista: lista(() => true) },
      { kategoria: "Junior Roku", lista: lista((x) => x.z.wiek <= 19) },
      { kategoria: "Odkrycie Roku", lista: lista((x) => x.z.wiek <= 21 && x.z.wiek > 19) },
      { kategoria: "Trener Roku", lista: trenerzy },
    ],
  };
}

function klubPlebiscyt(s: StanGry, klubId: string, ks: KlubS, c: KontekstDnia) {
  if (c.mmdd !== "01-08" && c.mmdd !== "01-31") return;
  const k = s.kluby[klubId]; if (!k) return;
  const st = stanSmaczkow(s); const rok = c.rok - 1;
  const n = nazwaPlebiscytu(k, rok); const media = mediaKlubu(k);
  if (c.mmdd === "01-08") {
    if (st.plebiscyty.some((p) => p.rok === rok && p.klubId === klubId)) return;
    const w = policzPlebiscyt(s, k, rok);
    st.plebiscyty.push(w); if (st.plebiscyty.length > 12) st.plebiscyty.shift();
    for (const kat of w.kategorie) for (const p of kat.lista) {
      const o = st.osoby[p.zid]; const z = s.zawodnicy[p.zid]; if (!o || !z) continue;
      logS(s, o, "plebiscyty", "🗳", tekstS(s, "pleb_nominacja", `${p.zid}|${rok}|${kat.kategoria}`, slotyOsoby(z, { gazeta: media.gazeta, plebiscyt: n.nazwa, kategoria: kat.kategoria, gala: `${n.gala} pod koniec stycznia` })), 2);
      zastosujSkutki(s, z, o, { pop: 1, morale: 1 }, c.iso, "plebiscyty");
    }
    return;
  }
  const w = st.plebiscyty.find((p) => p.rok === rok && p.klubId === klubId); if (!w) return;
  for (const kat of w.kategorie) kat.lista.forEach((p, i) => {
    const z = s.zawodnicy[p.zid]; const o = st.osoby[p.zid];
    if (i === 0 && z) { try { przyznajNagrode(s, "smaczki-plebiscyt", `${w.nazwa} — ${kat.kategoria}`, z, { opis: `Plebiscyt lokalnej gazety: ${w.organizator}` }); } catch { /* nagrody */ } }
    if (!o || !z) return;
    const miejsce = i + 1;
    o.wyroznienia.unshift({ sezon: s.sezon, nazwa: w.nazwa, miejsce, organizator: w.organizator, kategoria: kat.kategoria });
    const komentarz = miejsce === 1 ? "Owacja na stojąco, statuetka i bukiet od sponsora gali." : miejsce <= 3 ? "Podium! Dyplom i pamiątkowa piłka." : "Wyróżnienie i miejsce w pierwszej dziesiątce.";
    logS(s, o, "plebiscyty", miejsce === 1 ? "🏆" : "🎖", tekstS(s, "pleb_wynik", `${p.zid}|${rok}|${kat.kategoria}|w`, slotyOsoby(z, { plebiscyt: w.nazwa, gala: n.gala, miejsce, kategoria: kat.kategoria, glosy: `${p.glosy} głosów`, komentarz })), miejsce <= 3 ? 3 : 2);
    zastosujSkutki(s, z, o, miejsce === 1 ? { morale: 8, pop: 8 } : miejsce <= 3 ? { morale: 4, pop: 4 } : { morale: 1, pop: 1 }, c.iso, "plebiscyty");
  });
  void ks;
}

zarejestrujSmaczek({ kod: "plebiscyty", nazwa: "Plebiscyty", ikona: "🗳", punkt: 5, klub: klubPlebiscyt });
