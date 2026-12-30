// Kontrakt z grą (src/ui/NowyMecz3D.tsx): strona otwarta w ramce jako „…#most” wysyła dz3d:gotowy, dostaje dz3d:mecz, po meczu oddaje dz3d:wynik
// i dz3d:zamknij (albo dz3d:blad). Pola i ich znaczenie jak dotąd. Nowe, nieobowiązkowe pole: `stan` (zapis gry — pełne dane klubów i zawodników).
// Bez niego świat strony jest uzupełniany tym, co przyszło: nazwy klubów, składy, numery, umiejętności, wygląd (id → DNA), ustawienie, stadion.
import type { ReactElement } from "react";
import { nowaGra } from "../../../src/engine/swiat";
import type { MeczLive, OpcjeStartu } from "../../../src/engine/meczNaZywo";
import type { Klub, StanGry, Zawodnik } from "../../../src/engine/types";
import { MeczNaZywo } from "../../../src/ui/MeczNaZywo";
import { ustawieniaGry } from "../podlaczenie/most2";

/** [nazwisko, linia 0–3, numer, wzrost, atrybuty, id, wygląd] — pierwszych 11 wychodzi na boisko */
type Wpis = [string, number, number, number, Record<string, number>, string, { dna?: number }?];
interface Druzyna { nazwa: string; skrot?: string; form?: string; ovr?: number; sklad: Wpis[] }
export interface ZlecenieMeczu { typ: "dz3d:mecz"; id?: string; druzyny: [Druzyna, Druzyna]; strona: 0 | 1; szczebel?: number; liga?: string; puchar?: boolean; slot?: number | null; poziom?: number; minuty?: number; pogoda?: number; stadion?: { nazwa?: string; pojemnosc?: number }; stan?: StanGry }

const POZ = ["BR", "OBR", "POM", "NAP"] as const, SEKUNDY_POLOWY = [2, 3, 4, 6]; // minuty prawdziwego czasu na połowę wg wyboru w grze
/** Zawodnik z wiadomości w świecie strony: ten sam id (więc ta sama twarz i sylwetka), podane umiejętności. */
function zawodnik(s: StanGry, w: Wpis, klub: Klub, wzor: Zawodnik): Zawodnik {
  const [nazwisko, linia, numer, wzrost, a, id, wyglad] = w, b = s.zawodnicy[id] ?? wzor, sr = (...k: string[]) => Math.round(k.reduce((q, x) => q + (a[x] ?? 50), 0) / k.length), poz = POZ[linia] ?? "POM";
  const umiej = poz === "BR" ? sr("bram") : poz === "OBR" ? sr("obr", "obr", "szyb", "sila", "pod") : poz === "NAP" ? sr("strz", "strz", "drb", "szyb", "pod") : sr("pod", "pod", "drb", "obr", "strz");
  return { ...b, id, nazwisko, numer, wzrost, poz, umiej, klubId: klub.id, kondycja: Math.max(60, a.wytrz ?? 90), dna: wyglad?.dna ?? (s.zawodnicy[id] ? b.dna : undefined), atrybuty: { ...(b.atrybuty ?? {}), szy: a.szyb, prz: a.przysp, dry: a.drb, fiz: a.sila, str: a.strz, pod: a.pod, obr: a.obr, br: a.bram } as Zawodnik["atrybuty"] };
}
/** Świat i ustawienia meczu z wiadomości gry. */
function przygotuj(d: ZlecenieMeczu): { s: StanGry; para: [string, string]; opcje: OpcjeStartu; zawodnikId?: string } {
  const s = d.stan ?? (nowaGra("Mecz 3D") as StanGry), kl = Object.values(s.kluby), zajete = new Set<string>();
  const kluby = d.druzyny.map((q) => { const k = kl.find((x) => x.nazwa === q.nazwa) ?? kl.filter((x) => !zajete.has(x.id)).sort((x, y) => Math.abs(x.poziom - (d.szczebel ?? 1)) - Math.abs(y.poziom - (d.szczebel ?? 1)))[0]; if (!k) throw new Error(`nieznany klub: ${q.nazwa}`); zajete.add(k.id); if (k.nazwa !== q.nazwa) { k.nazwa = q.nazwa; if (q.skrot) k.skrot = q.skrot; } return k; });
  if (d.szczebel && !d.stan) for (const k of kluby) k.poziom = d.szczebel; if (d.stadion?.nazwa) { kluby[0].stadion = d.stadion.nazwa; if (d.stadion.pojemnosc) kluby[0].pojemnosc = d.stadion.pojemnosc; }
  const wzor = Object.values(s.zawodnicy)[0], skl = d.druzyny.map((q, i) => { if (!d.stan) for (const w of q.sklad) s.zawodnicy[w[5]] = zawodnik(s, w, kluby[i], Object.values(s.zawodnicy).find((z) => z.poz === POZ[w[1]]) ?? wzor); const id = q.sklad.map((w) => w[5]); return { sklad: id.slice(0, 11), lawka: id.slice(11), formacja: q.form ?? "4-4-2", nastawienie: "zrownowazone" as never }; });
  for (const q of skl) if (q.sklad.length < 7) throw new Error("za mały skład"); s.mojKlub = kluby[d.strona].id; s.taktyka = { ...s.taktyka, formacja: skl[d.strona].formacja as never, sklad: skl[d.strona].sklad };
  if (Number.isInteger(d.poziom)) ustawieniaGry.poziom = Math.max(0, Math.min(3, d.poziom!)); if (Number.isInteger(d.minuty)) ustawieniaGry.minuty = SEKUNDY_POLOWY[Math.max(0, Math.min(3, d.minuty!))];
  return { s, para: [kluby[0].id, kluby[1].id], opcje: { dom: skl[0], gosc: skl[1], moja: d.strona ? "gosc" : "dom" } as OpcjeStartu, zawodnikId: d.slot ? d.druzyny[d.strona].sklad[d.slot]?.[5] : undefined };
}
/** Wynik w dotychczasowym kształcie: gole, strzelcy, bramki, kartki, zmiany, karne, zawodnicy, statystyki. */
export function wynikDlaGry(s: StanGry, m: MeczLive, id?: string) {
  const L = [m.dom, m.gosc] as const, str = (k: string) => (k === m.dom.klubId ? 0 : 1) as 0 | 1, S = m.staty, naz = (x?: string) => (x ? s.zawodnicy[x]?.nazwisko : undefined), kto = [...new Set([...L.flatMap((q) => q.zagrali)])], pos = S.posN ? S.posD / S.posN : 0.5;
  return { typ: "dz3d:wynik", id, gole: [m.gd, m.gg], strzelcy: [0, 1].map((i) => m.gole.filter((g) => str(g.klubId) === i).map((g) => ({ nazwisko: naz(g.strzelec), minuta: g.min, samobojcza: g.typ === "samoboj" }))),
    bramki: m.gole.map((g) => ({ strona: str(g.klubId), id: g.strzelec, asysta: g.asysta, min: g.min, typ: g.typ === "karny" || g.typ === "samoboj" ? g.typ : "gol" })), kartki: m.kartki.map((k) => ({ strona: str(k.klubId), id: k.id, min: k.min, typ: k.typ })), zmiany: m.zmianyLog.map((z) => ({ strona: str(z.klubId), wchodzi: z.wchodzi, schodzi: z.schodzi, min: z.min })),
    karne: m.karne ? [m.karne.d, m.karne.g] : undefined, zawodnicy: kto.map((x) => ({ strona: L[0].zagrali.includes(x) ? 0 : 1, id: x, nazwisko: naz(x), numer: s.zawodnicy[x]?.numer, ocena: Math.round((m.oceny[x] ?? 6) * 10) / 10, gole: m.gole.filter((g) => g.strzelec === x && g.typ !== "samoboj").length, asysty: m.gole.filter((g) => g.asysta === x).length, kartki: m.kartki.filter((k) => k.id === x).length, wylot: L.some((q) => q.czerwoni.includes(x)) })),
    statystyki: [0, 1].map((i) => { const pod = (globalThis as unknown as { __boisko?: { g: { dr: { st: { pod: number; podC: number; odb: number } }[] } } }).__boisko?.g.dr[i].st; return { strz: S.strz[i], cel: S.celne[i], pos: i ? S.posN * (1 - pos) : S.posN * pos, rozne: S.rozne[i], faule: S.faule[i], spal: S.spalone[i], xg: S.xg[i], pod: pod?.pod ?? 0, podC: pod?.podC ?? 0, odb: pod?.odb ?? 0 }; }) };
}
/** Tryb ramki: czeka na zlecenie meczu i pokazuje go; `pokaz` rysuje ekran. */
export function trybRamki(pokaz: (e: ReactElement) => void) {
  const gra = window.parent, wyslij = (w: object) => gra.postMessage(w, location.origin); let trwa = false;
  window.addEventListener("message", (e: MessageEvent) => {
    const d = e.data as ZlecenieMeczu; if (e.origin !== location.origin || e.source !== gra || d?.typ !== "dz3d:mecz" || trwa) return; trwa = true;
    try { const p = przygotuj(d); (window as unknown as { __gra: unknown }).__gra = p; pokaz(<div style={{ position: "absolute", inset: 0 }}><MeczNaZywo s={p.s} para={p.para} opcje={p.opcje} zawodnikId={p.zawodnikId} puchar={d.puchar ? { nazwa: d.liga ?? "Puchar", dogrywka: true, neutralny: false } : undefined} onKoniec={(m) => { wyslij(wynikDlaGry(p.s, m, d.id)); wyslij({ typ: "dz3d:zamknij" }); }} onAnuluj={() => wyslij({ typ: "dz3d:zamknij" })} /></div>); }
    catch (b) { trwa = false; console.error("mecz 3D:", b); wyslij({ typ: "dz3d:blad", id: d.id, powod: String((b as Error)?.message ?? b) }); }
  });
  wyslij({ typ: "dz3d:gotowy" });
}
