// Taktyka zespołu (sesja 6) — P39: odprawa przedmeczowa z danymi o rywalu: mocne i słabe strony (analiza tymi samymi
// danymi, którymi gra silnik — generatorTaktyki/rywal.ts), wykonawcy stałych fragmentów rywala (te same reguły, którymi
// trener AI ich wyznacza — generatorTaktyki/sfg.ts), ostatnie 5 meczów (wyniki lig), przewidywana jedenastka i formacja
// (formacjaAI — ta sama, którą rywal zagra). Szczegółowość zależy od raportu skauta na ten mecz (skauting.ts:
// bonusRaportuRywala > 1): bez raportu — formacja, forma i wykonawca karnych; z raportem — pełna XI, wszyscy wykonawcy,
// gwiazda i jej słabości. Funkcja nie zna trybu kariery (menedżer / zawodnik — ta sama odprawa trenera).
import { analizujRywala, najblizszyRywal, przewidywanaXI } from "../generatorTaktyki/rywal";
import { obsadaSfg } from "../generatorTaktyki/sfg";
import { bonusRaportuRywala } from "../skauting";
import { imieINazwisko } from "../odmiana";
import { SKROT_POZ } from "../../data/pozycje";
import type { StanGry, Zawodnik } from "../types";
import { groznosc, rel } from "./instrukcje";

export interface MeczOdprawy { przeciwnik: string; uSiebie: boolean; gole: [number, number]; wynik: "W" | "R" | "P" }
export interface Odprawa {
  rywalId: string; nazwa: string; uSiebie: boolean; puchar: boolean;
  raport: boolean;                  // pełny raport skauta na ten mecz
  formacja: string;
  xi: { id: string; nazwisko: string; poz: string; ovr: number }[]; // przewidywana XI (pełna tylko z raportem)
  mocne: string[]; slabe: string[];
  wykonawcy: { rola: string; nazwisko: string }[];
  ostatnie: MeczOdprawy[];
  gwiazda?: { nazwisko: string; opis: string };
  silaWzgl: number;
  bezKadry?: boolean; // rywal bez kadry w świecie gry (6.1g) — bez porównania sił
}

/** Ostatnie mecze ligowe klubu (najnowszy pierwszy). */
export function ostatnieMecze(s: StanGry, klubId: string, ile = 5): MeczOdprawy[] {
  const out: MeczOdprawy[] = [];
  const liga = s.ligi.find((l) => l.kluby.includes(klubId));
  if (!liga) return out;
  for (let k = (liga.wyniki?.length ?? 0) - 1; k >= 0 && out.length < ile; k--) for (const w of liga.wyniki[k] ?? []) {
    if (!w || w.anulowany || (w.dom !== klubId && w.gosc !== klubId)) continue;
    const dom = w.dom === klubId, my = dom ? w.gd : w.gg, oni = dom ? w.gg : w.gd;
    out.push({ przeciwnik: s.kluby[dom ? w.gosc : w.dom]?.nazwa ?? "?", uSiebie: dom, gole: [my, oni], wynik: my > oni ? "W" : my === oni ? "R" : "P" });
    if (out.length >= ile) break;
  }
  return out;
}

const nz = (s: StanGry, id?: string) => (id && s.zawodnicy[id] ? imieINazwisko(s.zawodnicy[id]) : "");

/** Odprawa na najbliższy mecz (albo z podanym rywalem). `nasi` — nasza przewidywana XI (domyślnie s.taktyka.sklad). */
export function odprawaPrzedmeczowa(s: StanGry, rywal?: { klubId: string; uSiebie: boolean; puchar: boolean }): Odprawa | null {
  const r = rywal ?? najblizszyRywal(s); if (!r || !s.kluby[r.klubId]) return null;
  let nasi = (s.taktyka?.sklad ?? []).map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  // pusty skład (przed pierwszym ustawieniem / zmiana klubu): najlepsza jedenastka klubu — inaczej różnica sił liczona od zera
  if (nasi.length < 11) nasi = (s.kluby[s.mojKlub]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean).sort((x, y) => y.umiej - x.umiej).slice(0, 11) as Zawodnik[];
  const a = analizujRywala(s, r, nasi);
  const { formacja, xi } = przewidywanaXI(s, r.klubId);
  const raport = bonusRaportuRywala(s, s.mojKlub, r.klubId) > 1;
  const o = obsadaSfg(s, xi, nasi, undefined, s.kluby[r.klubId].poziom);
  const mocne: string[] = [], slabe: string[] = [];
  if (a.silaWzgl <= -3) mocne.push(`Silniejsza kadra (średnio o ${Math.abs(a.silaWzgl).toFixed(1).replace(".", ",")} pkt).`); else if (a.silaWzgl >= 3) slabe.push(`Słabsza kadra (średnio o ${a.silaWzgl.toFixed(1).replace(".", ",")} pkt).`);
  if (a.slabyWPowietrzu) slabe.push("Przegrywa w powietrzu — rożne i dośrodkowania to nasza szansa."); else if (!a.bezKadry) mocne.push("Mocny w powietrzu — uważać przy stałych fragmentach.");
  if (a.wolniObroncy) slabe.push("Wolni obrońcy — piłki za plecy linii obrony.");
  if (a.slabyBramkarz) slabe.push("Słabszy bramkarz — strzały z dystansu.");
  if (a.slabaStrona) slabe.push(`Słabsza ${a.slabaStrona === "lewa" ? "lewa" : "prawa"} flanka rywala.`);
  if (a.wysokiPressing) mocne.push("Gra wysokim pressingiem — szybkie wyjście spod pressingu.");
  const sr = (zs: Zawodnik[], ks: Parameters<typeof rel>[1]) => (zs.length ? zs.reduce((x, z) => x + rel(z, ks), 0) / zs.length : 0);
  const pom = xi.filter((z) => z.poz === "POM");
  if (sr(pom, ["podK", "przyj", "tech"]) > 0.15) mocne.push("Techniczny środek pola — utrzymuje piłkę."); else if (sr(pom, ["podK", "przyj", "tech"]) < -0.15) slabe.push("Środek pola traci piłkę pod presją.");
  if (sr(xi, ["wytrz"]) < -0.15) slabe.push("Słabsza wytrzymałość — końcówka meczu dla nas.");
  const gw = a.gwiazda ? s.zawodnicy[a.gwiazda] : [...xi].filter((z) => z.poz !== "BR").sort((x, y) => groznosc(y) - groznosc(x))[0];
  const wyk: Odprawa["wykonawcy"] = [];
  if (o.karne[0]) wyk.push({ rola: "Rzuty karne", nazwisko: nz(s, o.karne[0]) });
  if (raport) {
    if (o.wolneStrzal) wyk.push({ rola: "Wolne bezpośrednie", nazwisko: nz(s, o.wolneStrzal) });
    if (o.rozneLewa) wyk.push({ rola: "Rożne z lewej", nazwisko: nz(s, o.rozneLewa) });
    if (o.rozneP) wyk.push({ rola: "Rożne z prawej", nazwisko: nz(s, o.rozneP) });
    if (o.wrzutAutu) wyk.push({ rola: "Długie auty", nazwisko: nz(s, o.wrzutAutu) });
  }
  return {
    rywalId: r.klubId, nazwa: a.nazwa, uSiebie: r.uSiebie, puchar: r.puchar, raport, formacja,
    xi: (raport ? xi : []).map((z) => ({ id: z.id, nazwisko: z.nazwisko, poz: z.pozS ? SKROT_POZ[z.pozS] : z.poz, ovr: Math.round(z.umiej) })),
    mocne, slabe, wykonawcy: wyk, ostatnie: ostatnieMecze(s, r.klubId),
    gwiazda: gw && raport ? { nazwisko: imieINazwisko(gw), opis: rel(gw, ["przysp", "szyb"]) > 0.2 ? "szybki — nie zostawiać mu miejsca za plecami" : rel(gw, ["dryb", "tech"]) > 0.2 ? "drybler — podwajać krycie" : "groźny w polu karnym — krycie blisko" } : undefined,
    silaWzgl: a.silaWzgl,
    ...(a.bezKadry ? { bezKadry: true } : {}),
  };
}
