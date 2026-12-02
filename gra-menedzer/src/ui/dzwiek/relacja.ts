// Most między silnikiem meczu na żywo (engine/meczNaZywo) a dźwiękiem: z toru piłki minuty (sekwencja punktów
// akcji) i ważnych zdarzeń (gol, kartka, przerwa, koniec) układa dźwięki na osi czasu minuty — podania, strzały,
// słupek, siatka, gwizdki, reakcje trybun, wołanie zawodników (głos z DNA zawodnika, wołają nazwisko kolegi)
// i trenera. Bez dźwięków z boiska (gdy dźwięk piłki daje widok 3D) — tylko trybuny i sędzia przy ważnych chwilach.
import type { MeczLive } from "../../engine/meczNaZywo";
import type { StanGry } from "../../engine/types";
import { Los } from "./dsp";
import { dzwiekMeczu } from "./dzwiekMeczu";
import type { StartDzwieku } from "./dzwiekMeczu";
import type { KodPogody } from "./profil";

/** Parametry startu dźwięku z klubu gospodarza i warunków meczu. */
export function startZMeczu(s: StanGry, domId: string, goscId: string, widzow: number, pogoda?: KodPogody | string, noc?: boolean): StartDzwieku {
  const k = s.kluby[domId], g = s.kluby[goscId];
  const tr = k.trybuny ?? [];
  const zad = tr.length ? (tr.some((t) => t.zadaszenie === "pelne") ? "pelne" : tr.some((t) => t.zadaszenie !== "brak") ? "czesciowe" : "brak") : undefined;
  const kon = tr.length ? tr[tr.length - 1].konstrukcja : undefined;
  const kp = ["slonce", "pochmurno", "wiatr", "deszcz", "sztorm", "snieg", "mroz", "mgla", "upal"].includes(String(pogoda)) ? (pogoda as KodPogody) : undefined;
  return {
    klucz: `${k.id}:${k.stadion ?? k.nazwa}`, pojemnosc: k.pojemnosc, poziom: k.poziom, zadaszenie: zad, konstrukcja: kon,
    nazwaKlubu: k.nazwa, miasto: k.miasto, noc, miesiac: undefined, widzow, pogoda: kp,
    gospodarz: k.nazwa, gosc: g?.nazwa, sedzia: `sedzia:${s.sezon}:${s.kolejka}:${domId}`,
    mlyn: k.poziom <= 5 || undefined,
  };
}

/** Dźwięki jednej minuty meczu (wołać po krokMinuty). `czasMs` — ile trwa minuta na ekranie. */
export function dzwiekMinuty(s: StanGry, m: MeczLive, czasMs: number, o: { boisko: boolean; pozniej: (f: () => void, ms: number) => void }) {
  if (!dzwiekMeczu.aktywny) return;
  const sek = m.sekwencja ?? [], los = new Los(`${m.dom.klubId}|${m.min}|${m.polowa}|${m.gd}:${m.gg}`);
  const krok = sek.length > 1 ? Math.min(900, (czasMs * 0.85) / (sek.length - 1)) : 0;
  const pan = (x: number) => Math.max(-0.9, Math.min(0.9, (x - 50) / 55));
  const domZaw = new Set([...m.dom.naBoisku, ...m.dom.zagrali]);
  const nazw = (id?: string) => (id && s.zawodnicy[id]?.nazwisko) || "";
  let napiecie = 0.15;
  sek.forEach((p, i) => {
    const t = i * krok, x = pan(p.x), blisko = Math.abs(p.x - 50) / 50;
    napiecie = Math.max(napiecie, blisko > 0.6 ? (blisko - 0.6) * 2 : 0);
    const z = p.zdarzenie;
    o.pozniej(() => {
      if (o.boisko) {
        if (i > 0 && (!z || z === "aut")) dzwiekMeczu.zdarzenie("kopniecie", { rodzaj: (p.h ?? 0) > 1.6 ? "glowka" : los.szansa(0.15) ? "wybicie" : "podanie", sila: 0.35 + los.f() * 0.4, x, odleglosc: 18 + los.f() * 20 });
        if ((p.hk ?? 0) > 1 && !z && los.szansa(0.5)) o.pozniej(() => dzwiekMeczu.zdarzenie("odbicie", { powierzchnia: "murawa", sila: 0.4, x }), krok * 0.6);
        // wołanie o piłkę: zawodnik (głos z DNA) woła nazwisko kolegi z piłką lub krótkie „graj!”
        if (i > 0 && !z && los.szansa(0.12)) dzwiekMeczu.zdarzenie("okrzykZawodnika", { klucz: sek[i + 1]?.nosnik ?? p.nosnik, tekst: los.szansa(0.4) && nazw(p.nosnik) ? nazw(p.nosnik) : undefined, x });
      }
      switch (z) {
        case "strzal": if (o.boisko) dzwiekMeczu.zdarzenie("kopniecie", { rodzaj: "strzal", sila: 0.9 + los.f() * 0.3, x }); o.pozniej(() => dzwiekMeczu.zdarzenie("pudlo", { sila: 0.8 }), 450); break;
        case "obrona": if (o.boisko) { dzwiekMeczu.zdarzenie("kopniecie", { rodzaj: "strzal", sila: 1, x }); o.pozniej(() => dzwiekMeczu.zdarzenie("odbicie", { powierzchnia: "rekawice", sila: 0.9, x, odleglosc: 45 }), 260); } o.pozniej(() => dzwiekMeczu.zdarzenie("obrona"), 300); break;
        case "slupek": if (o.boisko) { dzwiekMeczu.zdarzenie("kopniecie", { rodzaj: "strzal", sila: 1, x }); o.pozniej(() => dzwiekMeczu.zdarzenie("odbicie", { powierzchnia: los.szansa(0.3) ? "poprzeczka" : "slupek", sila: 1, x, odleglosc: 45 }), 280); } o.pozniej(() => dzwiekMeczu.zdarzenie("pudlo", { sila: 1 }), 450); break;
        case "gol": if (o.boisko) { dzwiekMeczu.zdarzenie("kopniecie", { rodzaj: "strzal", sila: 1.1, x }); o.pozniej(() => dzwiekMeczu.zdarzenie("odbicie", { powierzchnia: "siatka", sila: 1, x, odleglosc: 45 }), 300); } break;
        case "faul": dzwiekMeczu.zdarzenie("gwizdek", { rodzaj: "przewinienie" }); if (p.nosnik && domZaw.has(p.nosnik)) o.pozniej(() => dzwiekMeczu.zdarzenie("gwizdy", { sila: 0.6 }), 300); break;
        case "spalony": dzwiekMeczu.zdarzenie("gwizdek", { rodzaj: "krotki" }); break;
        case "rozny": case "wolny": dzwiekMeczu.zdarzenie("gwizdek", { rodzaj: "krotki" }); break;
        case "karny": dzwiekMeczu.zdarzenie("gwizdek", { rodzaj: "karny" }); o.pozniej(() => dzwiekMeczu.zdarzenie("uuu", { sila: 1 }), 900); break;
      }
    }, t);
  });
  if (o.boisko && los.szansa(0.08)) o.pozniej(() => dzwiekMeczu.zdarzenie("okrzykTrenera", { klucz: `trener:${m.moja === "dom" ? m.dom.klubId : m.gosc.klubId}`, x: -0.6 }), los.f() * czasMs);
  const w = m.wazne, tKon = Math.max(0, (sek.length - 1) * krok);
  if (w) o.pozniej(() => {
    switch (w.typ) {
      case "gol": dzwiekMeczu.zdarzenie(w.strona === "dom" ? "gol" : "golGosci"); dzwiekMeczu.zdarzenie("gwizdek", { rodzaj: "krotki" }); break;
      case "przerwa": dzwiekMeczu.zdarzenie("gwizdek", { rodzaj: "podwojny" }); o.pozniej(() => dzwiekMeczu.zdarzenie("oklaski", { sek: 4 }), 2200); break;
      case "koniec": dzwiekMeczu.zdarzenie("gwizdek", { rodzaj: "potrojny" }); o.pozniej(() => dzwiekMeczu.zdarzenie(m.gd >= m.gg ? "oklaski" : "gwizdy", { sek: 6 }), 2600); break;
      case "czerwona": dzwiekMeczu.zdarzenie("gwizdek", { rodzaj: "przewinienie" }); if (w.strona === "dom") o.pozniej(() => dzwiekMeczu.zdarzenie("gwizdy", { sila: 1 }), 400); break;
      case "karny": dzwiekMeczu.zdarzenie("uuu"); break;
    }
  }, tKon + 200);
  // emocja trybun: wynik gospodarzy, napięcie pod bramką, końcówka
  const roznica = m.gd - m.gg, koncowka = m.min >= 80 ? 0.15 : 0;
  dzwiekMeczu.napiecie(Math.min(1, napiecie * 0.6 + koncowka + (roznica === 0 ? 0.1 : roznica > 0 ? 0.05 : -0.05)));
  // komentarz kibicowski z przyśpiewką/bębnem → doping młyna
  if (m.komentarz.slice(0, 3).some((c) => c.typ === "kibice" && /🎵|🥁|📣/u.test(c.tekst))) dzwiekMeczu.zdarzenie("doping");
}
