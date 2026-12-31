// Karta meczu — dane zapowiedzi (mecz przyszły) z żywego stanu gry: forma, tabela, bezpośrednie mecze, kontuzje i pauzy,
// przewidywane składy, stadion i obsada sędziowska. Wszystko liczone na żądanie (nic nie trafia do zapisu).
// Relacja z meczu rozegranego: UI src/ui/mecz/Relacja.tsx (+ engine/zdarzeniaKompakt.ts dla meczów tła Twojej ligi).
import type { Liga, StanGry, Wynik, Zawodnik } from "./types";
import { autoSklad } from "./mecz";
import { formacjaAI } from "./sezon";
import { tabelaLigi } from "./swiat";
import { przydzialKolejki } from "./generatorSedziow/obsada";
import { etapUrazu } from "./urazy";
import { statyKlubowe } from "./statyKlubowe";

export type ZnakFormy = "W" | "R" | "P";
export interface MeczH2H { sezon: number; kolejka?: number; dom: string; gosc: string; gd: number; gg: number }
export interface AbsencjaZ { id: string; powod: string }
export interface ZapowiedzMeczu {
  forma: [ZnakFormy[], ZnakFormy[]];
  tabela: [{ m: number; pkt: number; bz: number; bs: number; z: number } | null, { m: number; pkt: number; bz: number; bs: number; z: number } | null];
  h2h: MeczH2H[];
  bilans?: { w: number; r: number; p: number; mecze: number }; // z perspektywy gospodarza (mecze w karierze gracza / sezonie)
  absencje: [AbsencjaZ[], AbsencjaZ[]];
  sklady: [{ formacja: string; ids: string[] }, { formacja: string; ids: string[] }];
  stadion: { nazwa: string; miasto: string; pojemnosc: number; murawa?: string; zastepczy?: string };
  sedzia: { glowny: string; asystenci: string[]; techniczny?: string; klasa?: string; var?: string } | null;
  strzelcy: [{ id: string; gole: number }[], { id: string; gole: number }[]];
}

const wynikZnak = (moje: number, ich: number): ZnakFormy => (moje > ich ? "W" : moje === ich ? "R" : "P");

/** Forma drużyny: ostatnie n wyników w lidze (od najnowszego), do kolejki `doKolejki` (wyłącznie). */
export function formaWLidze(liga: Liga | undefined, id: string, n = 5, doKolejki = Infinity): ZnakFormy[] {
  if (!liga) return [];
  const out: ZnakFormy[] = [];
  for (let k = Math.min(liga.wyniki.length, doKolejki) - 1; k >= 0 && out.length < n; k--) {
    const w = liga.wyniki[k]?.find((x) => x && (x.dom === id || x.gosc === id)); if (!w || w.anulowany) continue;
    out.push(wynikZnak(w.dom === id ? w.gd : w.gg, w.dom === id ? w.gg : w.gd));
  }
  return out;
}

/** Nieobecni na mecz: kontuzje (z etapem i terminem powrotu), pauzy za kartki, inne (praca, studia, kadra). */
export function absencjeKlubu(s: StanGry, klubId: string): AbsencjaZ[] {
  const k = s.kluby[klubId]; if (!k) return [];
  const out: AbsencjaZ[] = [];
  for (const id of k.zawodnicy) {
    const z = s.zawodnicy[id]; if (!z) continue;
    if (z.kontuzja > 0) {
      let p = z.uraz?.typ ? z.uraz.typ : "kontuzja";
      try { const e = etapUrazu(s, z); if (e) p += ` · ${e.etap}, powrót ${e.data}`; } catch { /* stare zapisy bez dat urazu */ }
      out.push({ id, powod: p });
    } else if (z.zawieszenie > 0) out.push({ id, powod: `pauza za kartki (${z.zawieszenie} ${z.zawieszenie === 1 ? "mecz" : "mecze"})` });
    else if (s.niedostepni?.[id]) out.push({ id, powod: s.niedostepni[id] });
  }
  return out;
}

/** Przewidywany skład: Twój — z taktyki (asystent/ręczny), rywala — tak, jak ustawiłby go trener AI. */
export function przewidywanySklad(s: StanGry, klubId: string): { formacja: string; ids: string[] } {
  if (klubId === s.mojKlub) {
    const ids = s.taktyka.sklad.filter((id) => s.zawodnicy[id]?.klubId === klubId);
    if (ids.length >= 11) return { formacja: s.taktyka.formacja, ids };
    try { return { formacja: s.taktyka.formacja, ids: autoSklad(s, klubId, s.taktyka.formacja) }; } catch { return { formacja: s.taktyka.formacja, ids }; }
  }
  const formacja = formacjaAI(klubId, s, s.mojKlub);
  try { return { formacja, ids: autoSklad(s, klubId, formacja) }; } catch { return { formacja, ids: [] }; }
}

function strzelcyKlubu(s: StanGry, klubId: string, n = 3): { id: string; gole: number }[] {
  const k = s.kluby[klubId]; if (!k) return [];
  return k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z): z is Zawodnik => !!z && statyKlubowe(s, z).gole > 0)
    .sort((a, b) => statyKlubowe(s, b).gole - statyKlubowe(s, a).gole).slice(0, n).map((z) => ({ id: z.id, gole: statyKlubowe(s, z).gole }));
}

/** Bezpośrednie mecze: w bieżącym sezonie (liga) + archiwum meczów Twojej kariery (gdy grasz Ty). */
export function meczeBezposrednie(s: StanGry, dom: string, gosc: string, liga?: Liga): { lista: MeczH2H[]; bilans?: ZapowiedzMeczu["bilans"] } {
  const lista: MeczH2H[] = [];
  if (liga) liga.wyniki.forEach((kol, k) => { for (const w of kol ?? []) if (w && !w.anulowany && ((w.dom === dom && w.gosc === gosc) || (w.dom === gosc && w.gosc === dom))) lista.push({ sezon: s.sezon, kolejka: k + 1, dom: w.dom, gosc: w.gosc, gd: w.gd, gg: w.gg }); });
  const ja = dom === s.mojKlub ? dom : gosc === s.mojKlub ? gosc : null;
  if (!ja) return { lista };
  const ryw = ja === dom ? gosc : dom; const nazwa = s.kluby[ryw]?.nazwa;
  const arch = (s.archiwumMeczow ?? []).filter((x) => x.rywal === nazwa && !(x.sezon === s.sezon && lista.some((l) => l.kolejka === x.kolejka + 1 || l.kolejka === x.kolejka)));
  for (const x of arch) lista.push({ sezon: x.sezon, kolejka: x.kolejka, dom: x.dom ? ja : ryw, gosc: x.dom ? ryw : ja, gd: x.dom ? x.my : x.oni, gg: x.dom ? x.oni : x.my });
  lista.sort((a, b) => b.sezon - a.sezon || (b.kolejka ?? 0) - (a.kolejka ?? 0));
  const b = { w: 0, r: 0, p: 0, mecze: lista.length };
  for (const m of lista) { const z = wynikZnak(m.dom === dom ? m.gd : m.gg, m.dom === dom ? m.gg : m.gd); if (z === "W") b.w++; else if (z === "R") b.r++; else b.p++; }
  return { lista, bilans: b };
}

/** Obsada sędziowska — znana (ogłoszona) tylko dla meczów najbliższej kolejki ligowej. */
export function obsadaZapowiedzi(s: StanGry, dom: string, gosc: string, kolejka?: number): ZapowiedzMeczu["sedzia"] {
  if (kolejka == null || kolejka !== s.kolejka) return null;
  try {
    const o = przydzialKolejki(s, kolejka).get(`${dom}|${gosc}`); if (!o) return null;
    const n = (x?: { imie: string; nazwisko: string }) => (x ? `${x.imie} ${x.nazwisko}` : undefined);
    return { glowny: n(o.glowny)!, asystenci: o.spoleczni ? [] : o.asystenci.map((a) => n(a)!), techniczny: n(o.techniczny), klasa: o.wynik?.klasa, var: n(o.varSedzia) };
  } catch { return null; }
}

/** Pełna zapowiedź meczu (dom–gość) z żywego stanu gry. `liga` — rozgrywki ligowe (tabela, forma, h2h), `kolejka` — indeks kolejki. */
export function zapowiedzMeczu(s: StanGry, dom: string, gosc: string, o: { liga?: Liga; kolejka?: number } = {}): ZapowiedzMeczu {
  const liga = o.liga;
  const tab = liga ? tabelaLigi(s, liga) : [];
  const poz = (id: string) => { const i = tab.findIndex((w) => w.klubId === id); return i < 0 ? null : { m: i + 1, pkt: tab[i].pkt, bz: tab[i].bz, bs: tab[i].bs, z: tab.length }; };
  const kd = s.kluby[dom];
  const zast = kd?.stadionZastepczy ? s.kluby[kd.stadionZastepczy.klubId] : undefined;
  const obiekt = zast ?? kd;
  const h = meczeBezposrednie(s, dom, gosc, liga);
  return {
    forma: [formaWLidze(liga ?? s.ligi[(s.kluby[dom]?.poziom ?? 1) - 1], dom, 5, o.kolejka), formaWLidze(liga ?? s.ligi[(s.kluby[gosc]?.poziom ?? 1) - 1], gosc, 5, o.kolejka)],
    tabela: [poz(dom), poz(gosc)],
    h2h: h.lista.slice(0, 8), bilans: h.bilans,
    absencje: [absencjeKlubu(s, dom), absencjeKlubu(s, gosc)],
    sklady: [przewidywanySklad(s, dom), przewidywanySklad(s, gosc)],
    stadion: { nazwa: obiekt?.stadion ?? `Stadion w ${obiekt?.miasto ?? "?"}`, miasto: obiekt?.miasto ?? "", pojemnosc: obiekt?.pojemnoscObiektu ?? obiekt?.pojemnosc ?? 0, murawa: obiekt?.murawa, zastepczy: zast ? `obiekt zastępczy (${zast.nazwa})` : undefined },
    sedzia: obsadaZapowiedzi(s, dom, gosc, o.kolejka),
    strzelcy: [strzelcyKlubu(s, dom), strzelcyKlubu(s, gosc)],
  };
}

/** Czy wynik ma szczegóły do relacji (pełne zdarzenia albo krótki zapis meczu tła). */
export const maRelacje = (w: Wynik) => !!(w.zdarzenia || w.zt || w.staty || w.sedzia);
