// Koniec kariery (2.0.5) — podsumowanie kariery: statystyki, trofea, nagrody, rekordy, oś czasu, galeria (portrety
// z DNA i generatora starzenia — bez prawdziwych zdjęć) i miejsce w historii klubu. Działa dla KAŻDEGO zawodnika
// (z.kariera, z.nagrody, s.trofeaKlubow, muzeum klubu); kariera zawodnika podaje dokładniejsze wiersze sezonów.
import type { StanGry, Zawodnik } from "../types";
import { legendyKlubu } from "../muzeum";
import { odm } from "../losuj";
import type { Ceremonia, PodsumowanieKariery, PowodKonca, WpisOsi } from "./typy";
import { statusZasluzonego } from "./ceremonia";

/** Wiersz sezonu (zgodny z karieraZawodnika/typy: StatySezonu). */
export interface WierszPodsumowania { sezon: number; klubId: string; klub: string; druzyna: string; mecze: number; minuty: number; gole: number; asysty: number; sumaNot: number; ileNot: number }

export function podsumowanieKariery(s: StanGry, z: Zawodnik, o: { powod: PowodKonca; wiersze?: WierszPodsumowania[]; poziomy?: Record<number, number>; ceremonia?: Ceremonia; startSezon?: number; galeria?: PodsumowanieKariery["galeria"]; os?: WpisOsi[] }): PodsumowanieKariery {
  const sen = (o.wiersze ?? []).filter((w) => w.druzyna === "seniorzy");
  const poNazwie = new Map(Object.values(s.kluby).map((k) => [k.nazwa, k]));
  // kluby: z historii kariery (wspólne z menedżerem), uzupełnione wierszami sezonów
  const kluby = new Map<string, PodsumowanieKariery["kluby"][number]>();
  for (const w of z.kariera ?? []) {
    const p = poNazwie.get(w.klub)?.poziom ?? 9;
    const x = kluby.get(w.klub) ?? { klub: w.klub, od: w.od, do: w.do ?? s.sezon, mecze: 0, gole: 0, poziomMax: p };
    x.od = Math.min(x.od, w.od); x.do = Math.max(x.do, w.do ?? s.sezon); x.mecze += w.mecze || 0; x.gole += w.gole || 0; x.poziomMax = Math.min(x.poziomMax, p);
    kluby.set(w.klub, x);
  }
  if (sen.length) for (const x of kluby.values()) { const ws = sen.filter((w) => w.klub === x.klub); if (ws.length) { x.mecze = Math.max(x.mecze, ws.reduce((a, w) => a + w.mecze, 0)); x.gole = Math.max(x.gole, ws.reduce((a, w) => a + w.gole, 0)); } }
  for (const [sez, p] of Object.entries(o.poziomy ?? {})) { const w = sen.find((x) => x.sezon === Number(sez)); const k = w && kluby.get(w.klub); if (k) k.poziomMax = Math.min(k.poziomMax, p); }
  const lista = [...kluby.values()].sort((a, b) => a.od - b.od);
  const mecze = Math.max(lista.reduce((a, x) => a + x.mecze, 0), sen.reduce((a, w) => a + w.mecze, 0));
  const gole = Math.max(lista.reduce((a, x) => a + x.gole, 0), sen.reduce((a, w) => a + w.gole, 0));
  const asysty = sen.reduce((a, w) => a + w.asysty, 0), minuty = sen.reduce((a, w) => a + w.minuty, 0);
  const sumaNot = sen.reduce((a, w) => a + w.sumaNot, 0), ileNot = sen.reduce((a, w) => a + w.ileNot, 0);
  const najwyzszy = lista.reduce((a, x) => Math.min(a, x.poziomMax), 99);
  const ligaNazwa = najwyzszy < 99 ? (s.ligi[najwyzszy - 1]?.nazwa ?? `poziom ${najwyzszy}`) : "—";
  // trofea klubów w sezonach gry zawodnika (s.trofeaKlubow — te same, które widzi menedżer w gablocie klubu)
  const trofea: PodsumowanieKariery["trofea"] = [];
  for (const x of lista) {
    const k = poNazwie.get(x.klub); if (!k) continue;
    for (const t of s.trofeaKlubow?.[k.id] ?? []) if (t.sezon >= x.od && t.sezon <= x.do && (!t.medal || t.medal === "zloty")) trofea.push({ sezon: t.sezon, nazwa: t.nazwa, klub: t.klub });
  }
  const nagrody = (z.nagrody ?? []).map((n) => ({ sezon: n.sezon, nazwa: n.nazwa }));
  // rekordy osobiste
  const rekordy: PodsumowanieKariery["rekordy"] = [];
  if (sen.length) {
    const g = [...sen].sort((a, b) => b.gole - a.gole)[0]; if (g.gole > 0) rekordy.push({ opis: "Najwięcej goli w sezonie", wartosc: `${g.gole} (${g.sezon}/${String((g.sezon + 1) % 100).padStart(2, "0")}, ${g.klub})` });
    const m = [...sen].sort((a, b) => b.mecze - a.mecze)[0]; if (m.mecze > 0) rekordy.push({ opis: "Najwięcej meczów w sezonie", wartosc: `${m.mecze} (${m.sezon}/${String((m.sezon + 1) % 100).padStart(2, "0")})` });
    const n = sen.filter((w) => w.ileNot >= 8).sort((a, b) => b.sumaNot / b.ileNot - a.sumaNot / a.ileNot)[0]; if (n) rekordy.push({ opis: "Najlepsza średnia not w sezonie", wartosc: (n.sumaNot / n.ileNot).toFixed(2).replace(".", ",") });
  }
  const dl = [...lista].sort((a, b) => (b.do - b.od) - (a.do - a.od))[0];
  if (dl) rekordy.push({ opis: "Najdłużej w jednym klubie", wartosc: `${dl.klub}: ${odm(dl.do - dl.od + 1, "sezon", "sezony", "sezonów")}` });
  // miejsce w historii klubu (muzeum: legendy wg meczów i goli) — klub, w którym zagrał najwięcej
  const glowny = [...lista].sort((a, b) => b.mecze - a.mecze)[0];
  const kG = glowny ? poNazwie.get(glowny.klub) : undefined;
  let miejsceMecze: number | null = null, miejsceGole: number | null = null, legenda = false;
  if (kG) {
    try { const L = legendyKlubu(s, kG.id, 50); const im = L.mecze.findIndex((x) => x.id === z.id); const ig = L.gole.findIndex((x) => x.id === z.id); miejsceMecze = im >= 0 ? im + 1 : null; miejsceGole = ig >= 0 ? ig + 1 : null; } catch { /* muzeum puste */ }
    legenda = statusZasluzonego(z, kG).legenda;
  }
  const opisH = !kG ? "—" : legenda ? `Legenda klubu ${kG.nazwa}${o.ceremonia?.zastrzezonyNumer ? ` — numer ${o.ceremonia.zastrzezonyNumer} zastrzeżony` : ""}.`
    : miejsceMecze ? `${miejsceMecze}. miejsce w historii klubu ${kG.nazwa} pod względem liczby meczów.` : `${odm(glowny!.mecze, "mecz", "mecze", "meczów")} w barwach klubu ${kG.nazwa}.`;
  // oś czasu
  const os: WpisOsi[] = [...(o.os ?? [])];
  const start = o.startSezon ?? lista[0]?.od ?? s.sezon;
  if (!os.some((w) => w.rodzaj === "start")) os.push({ sezon: start, ikona: "✍️", tekst: `Początek kariery — ${lista[0]?.klub ?? "klub"}.`, rodzaj: "start" });
  for (const x of lista.slice(1)) os.push({ sezon: x.od, ikona: "🧳", tekst: `Nowy klub: ${x.klub}.`, rodzaj: "klub" });
  for (const t of trofea) os.push({ sezon: t.sezon, ikona: "🏆", tekst: `${t.nazwa} (${t.klub}).`, rodzaj: "trofeum" });
  for (const n of nagrody) os.push({ sezon: n.sezon, ikona: "🏅", tekst: n.nazwa, rodzaj: "nagroda" });
  os.push({ sezon: s.sezon, ikona: "👟", tekst: `Koniec kariery w wieku ${z.wiek} lat.`, rodzaj: "koniec" });
  if (o.ceremonia?.meczPozegnalny) os.push({ sezon: s.sezon, ikona: "🎇", tekst: "Mecz pożegnalny i pożegnanie z kibicami.", rodzaj: "ceremonia" });
  os.sort((a, b) => a.sezon - b.sezon);
  const wiekStart = z.wiek - (s.sezon - start);
  return {
    imie: z.imie, nazwisko: z.nazwisko, poz: z.pozS ?? z.poz, dataUr: z.dataUr, dna: z.dna,
    wiekStart, wiekKoniec: z.wiek, sezonOd: start, sezonDo: s.sezon,
    mecze, gole, asysty, minuty, srNota: ileNot ? Math.round((sumaNot / ileNot) * 100) / 100 : null,
    kluby: lista, najwyzszyPoziom: najwyzszy < 99 ? najwyzszy : 0, najwyzszaLiga: ligaNazwa,
    trofea, nagrody, rekordy, os, galeria: o.galeria ?? [],
    historiaKlubu: { klub: kG?.nazwa ?? "—", miejsceMecze, miejsceGole, legenda, opis: opisH },
    powod: o.powod, ...(o.ceremonia ? { ceremonia: o.ceremonia } : {}),
  };
}
