// Kontekst transmisji z żywego stanu gry: odmienione nazwiska i nazwy drużyn, tabela, seria, historia zawodników, fakty.
import { dopKlubu, dopOsoby, narzKlubu, narzOsoby } from "../odmiana";
import { przydomek, przydomekGlowny } from "../../data/przydomki";
import { tabelaLigi } from "../swiat";
import type { MeczLive } from "../meczNaZywo";
import type { StanGry, Zawodnik } from "../types";
import { ileGoli, ileMeczow, lp } from "./los";
import type { Ekipa } from "./typy";
import { wMiejscowosci } from "../audyt2026/miejsce";
import { odm } from "../losuj";

export interface Formy { M: string; D: string; N: string }

/** Nazwisko zawodnika w trzech przypadkach (cudzoziemcy i niepewne wzorce — bez odmiany). */
export function nazwisko(z: Zawodnik | undefined): Formy {
  if (!z) return { M: "zawodnik", D: "zawodnika", N: "zawodnikiem" };
  const nz = (z.nazwisko || z.imie || "?").trim();
  if (!z.nazwisko) return { M: nz, D: nz, N: nz }; // pseudonim (np. brazylijski) — nieodmienny
  const o = { imie: "", nazwisko: nz, kraj: z.kraj };
  return { M: nz, D: dopOsoby(o).trim(), N: narzOsoby(o).trim() };
}

/** Krótka nazwa drużyny, jak mówi się na trybunach: „Wisła”, „Olimpia”; skróty i nazwy nieodmienne — pełne. */
export function krotkaNazwa(nazwa: string, rywal?: string): string {
  const pelne = nazwa.split(" ");
  let k = 0; while (k < pelne.length - 1 && /^[A-ZŁŚŻ0-9.\-]{2,}$/.test(pelne[k])) k++; // skróty: LKS, GLKS, MKS…
  const sl = pelne.slice(k);
  const bez = sl.join(" ");
  if (dopKlubu(sl[0]) === sl[0]) return nazwa; // „LKS Wińsko”, „GKS Katowice” — zostaje pełna nazwa
  if (sl.length > 1 && (!rywal || krotkaNazwa(rywal) !== sl[0])) return sl[0];
  return bez; // dwie „Pogonie” w meczu — „Pogoń Limanowa” kontra „Pogoń Sokolniki”
}
/** Krótka nazwa drużyny w danym meczu (rozróżnia imienników). */
export function krotka(s: StanGry, m: MeczLive, klubId: string): string {
  const inny = klubId === m.dom.klubId ? m.gosc.klubId : m.dom.klubId;
  return krotkaNazwa(s.kluby[klubId].nazwa, s.kluby[inny]?.nazwa);
}

/** Odniesienie do drużyny — losowo: krótka nazwa, „gospodarze/goście”, „nasi” (media klubowe), przydomek. */
export function druzyna(s: StanGry, m: MeczLive, ek: Ekipa, klubId: string, los: () => number): Formy {
  const k = s.kluby[klubId];
  const kr = krotka(s, m, klubId);
  const dom = m.dom.klubId === klubId;
  const r = los();
  if (ek.nasz && ek.nasz === klubId && r < 0.55) return { M: "nasi", D: "naszych", N: "naszymi" };
  if (r < 0.22) return dom ? { M: "gospodarze", D: "gospodarzy", N: "gospodarzami" } : { M: "goście", D: "gości", N: "gośćmi" };
  if (r < 0.3) { const p = przydomekGlowny(przydomek(k.nazwa)); if (p) return { M: p, D: kr === k.nazwa ? dopKlubu(k.nazwa) : dopKlubu(kr), N: narzKlubu(kr) }; }
  return { M: kr, D: dopKlubu(kr), N: narzKlubu(kr) };
}

/** Wynik z perspektywy gospodarza („2:1”) i pełny („Wisła 2:1 Lech”). */
export const wynik = (m: MeczLive) => `${m.gd}:${m.gg}`;
export const wynikPelny = (s: StanGry, m: MeczLive) => `${krotka(s, m, m.dom.klubId)} ${m.gd}:${m.gg} ${krotka(s, m, m.gosc.klubId)}`;

/** Liczba z odstępami tysięcy (12 345). */
export function liczbaPl(n: number): string {
  const t = String(Math.round(n));
  return t.length > 4 ? t.replace(/\B(?=(\d{3})+(?!\d))/g, " ") : t;
}

/** Zawodnik wymieniony w tekście silnika („J. Kowalski …”) — szukany wśród grających. */
export function zawodnikZTekstu(s: StanGry, m: MeczLive, tekst: string): Zawodnik | undefined {
  for (const id of [...m.dom.naBoisku, ...m.gosc.naBoisku, ...m.dom.zagrali, ...m.gosc.zagrali]) {
    const z = s.zawodnicy[id]; if (!z) continue;
    const sk = `${z.imie?.[0] ?? ""}. ${z.nazwisko}`;
    if (z.nazwisko && tekst.includes(sk)) return z;
  }
  return undefined;
}

export interface WierszT { miejsce: number; pkt: number; m: number; forma: string[]; z: number }
/** Miejsce w tabeli (tylko gdy obie drużyny grają w tej samej lidze, a liga ma rozegrane kolejki). */
export function wTabeli(s: StanGry, klubId: string): WierszT | null {
  const k = s.kluby[klubId]; const l = s.ligi[(k?.poziom ?? 0) - 1];
  if (!l || !l.kluby.includes(klubId)) return null;
  try {
    const t = tabelaLigi(s, l); const i = t.findIndex((w) => w.klubId === klubId);
    if (i < 0 || t[i].m === 0) return null;
    return { miejsce: i + 1, pkt: t[i].pkt, m: t[i].m, forma: t[i].forma.slice(-5), z: t[i].w };
  } catch { return null; }
}

export const golePilkarzaWMeczu = (m: MeczLive, id: string) => m.gole.filter((g) => g.strzelec === id && g.typ !== "samoboj").length;

export interface Fakt { id: string; tekst: string; waga: number }

/** Fakty do ciekawostek i studia (z obu drużyn) — każda ciekawostka ma stałe id (nie powtarza się w meczu). */
export function fakty(s: StanGry, m: MeczLive): Fakt[] {
  const out: Fakt[] = [];
  for (const zesp of [m.dom, m.gosc]) {
    const k = s.kluby[zesp.klubId]; const kr = krotka(s, m, k.id); const krD = dopKlubu(kr);
    const xi = zesp.naBoisku.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
    if (k.seria && Math.abs(k.seria) >= 2) out.push({ id: `seria:${k.id}`, waga: 3, tekst: k.seria > 0 ? `${kr} — ${k.seria} ${lp(k.seria, "zwycięstwo", "zwycięstwa", "zwycięstw")} z rzędu przed tym meczem.` : `${kr} — ${-k.seria} ${lp(-k.seria, "porażka", "porażki", "porażek")} z rzędu przed tym meczem. Czas przełamać złą passę.` });
    const t = wTabeli(s, k.id);
    if (t) out.push({ id: `tab:${k.id}`, waga: 2, tekst: `${kr} w tabeli: ${t.miejsce}. miejsce, ${t.pkt} pkt po ${ileMeczow(t.m)}${t.forma.length ? ` (ostatnio: ${t.forma.join("-")})` : ""}.` });
    const strz = [...xi].sort((a, b) => b.gole - a.gole)[0];
    if (strz && strz.gole >= 2) out.push({ id: `strz:${strz.id}`, waga: 3, tekst: `Najlepszy strzelec ${krD} na boisku: ${strz.imie ?? ""} ${strz.nazwisko} — ${ileGoli(strz.gole)} w sezonie.`.replace("  ", " ") });
    const mlody = [...xi].sort((a, b) => a.wiek - b.wiek)[0];
    if (mlody && mlody.wiek <= 19) out.push({ id: `mlody:${mlody.id}`, waga: 2, tekst: `Najmłodszy w składzie ${krD}: ${mlody.nazwisko}, ${mlody.wiek} ${lp(mlody.wiek, "rok", "lata", "lat")}.` });
    const stary = [...xi].sort((a, b) => b.wiek - a.wiek)[0];
    if (stary && stary.wiek >= 34) out.push({ id: `stary:${stary.id}`, waga: 2, tekst: `Weteran w składzie ${krD}: ${stary.nazwisko} ma ${stary.wiek} ${lp(stary.wiek, "rok", "lata", "lat")}, a wciąż gra pełne mecze.` });
    const wych = xi.filter((z) => z.wychowanek === k.nazwa || z.wychowanek === k.id);
    if (wych.length >= 2) out.push({ id: `wych:${k.id}`, waga: 2, tekst: `W wyjściowym składzie ${krD} aż ${wych.length} ${lp(wych.length, "wychowanek", "wychowanków", "wychowanków")} klubu.` });
    const repr = xi.find((z) => z.reprezentant);
    if (repr) out.push({ id: `repr:${repr.id}`, waga: 2, tekst: `${repr.nazwisko} — ostatnio z powołaniem do kadry (${repr.reprezentant}).` });
    const wet = xi.find((z) => (z.meczeKariera ?? 0) >= 300);
    if (wet) out.push({ id: `kar:${wet.id}`, waga: 1, tekst: `${wet.nazwisko} ma za sobą już ${wet.meczeKariera} ${lp(wet.meczeKariera ?? 0, "mecz", "mecze", "meczów")} w karierze.` });
    const obcy = xi.filter((z) => z.kraj && z.kraj !== "Polska");
    if (obcy.length >= 3) out.push({ id: `obcy:${k.id}`, waga: 1, tekst: `${kr} wystawia ${obcy.length} ${lp(obcy.length, "obcokrajowca", "obcokrajowców", "obcokrajowców")} w pierwszej jedenastce.` });
    if (k.zalozony && k.zalozony < 1950) out.push({ id: `zal:${k.id}`, waga: 1, tekst: `${kr} to klub z tradycjami — założony w ${k.zalozony} roku.` });
    if (k.trenerNazwisko && k.id !== s.mojKlub && k.trenerOd) out.push({ id: `tr:${k.id}`, waga: 1, tekst: `Na ławce ${krD} trener ${k.trenerImie ?? ""} ${k.trenerNazwisko}, w klubie od ${k.trenerOd} roku.`.replace("  ", " ") });
  }
  const kd = s.kluby[m.dom.klubId];
  if (kd.pojemnosc) out.push({ id: "stadion", waga: 1, tekst: `${kd.stadion ?? `Stadion ${wMiejscowosci(kd.miasto)}`} — ${odm(kd.pojemnoscObiektu ?? kd.pojemnosc, "miejsce", "miejsca", "miejsc")}${kd.murawa === "sztuczna" ? ", sztuczna nawierzchnia" : kd.murawa === "podgrzewana" ? ", podgrzewana murawa" : ""}.` });
  // bilans z rywalem (archiwum meczów Twojej kariery)
  const rywal = m.dom.klubId === s.mojKlub ? m.gosc.klubId : m.gosc.klubId === s.mojKlub ? m.dom.klubId : null;
  if (rywal) {
    const a = (s.archiwumMeczow ?? []).filter((x) => x.rywal === rywal || x.rywal === s.kluby[rywal].nazwa);
    if (a.length) {
      const w = a.filter((x) => x.my > x.oni).length, r = a.filter((x) => x.my === x.oni).length, p = a.length - w - r;
      const ost = a[a.length - 1];
      out.push({ id: "h2h", waga: 3, tekst: `Bilans ${dopKlubu(krotkaNazwa(s.kluby[s.mojKlub].nazwa))} z tym rywalem: ${w} ${lp(w, "zwycięstwo", "zwycięstwa", "zwycięstw")}, ${r} ${lp(r, "remis", "remisy", "remisów")}, ${p} ${lp(p, "porażka", "porażki", "porażek")}. Ostatnio ${ost.my}:${ost.oni}.` });
    }
  }
  return out;
}
