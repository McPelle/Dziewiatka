// Generator taktyki — analiza najbliższego rywala: jego ustawienie (to samo, którym zagra w silniku — formacjaAI),
// przewidywana jedenastka, mocne i słabe strony (flanki, gra w powietrzu, szybkość obrońców, bramkarz, pressing),
// najgroźniejszy zawodnik oraz instrukcje „pod rywala” w języku odprawy przedmeczowej.
import { autoSklad, przydzielSloty } from "../mecz";
import { formacjaAI, stylRywala } from "../sezon";
import { jestDerby } from "../derby";
import { najgrozniejszy } from "../taktyka";
import { detale, IDX, type KluczUm } from "../umiejetnosci";
import { imieINazwisko } from "../odmiana";
import { profilFormacji } from "./formacje";
import type { StanGry, Zawodnik } from "../types";
import type { AnalizaRywala } from "./typy";

const A = (z: Zawodnik, k: KluczUm) => detale(z)[IDX[k]];
const sr = (x: number[]) => (x.length ? x.reduce((a, b) => a + b, 0) / x.length : 0);

/** Najbliższy rywal: puchar w tej kolejce (gdy zaplanowany), inaczej mecz ligowy kolejki. */
export function najblizszyRywal(s: StanGry): { klubId: string; uSiebie: boolean; puchar: boolean } | null {
  const pn = s.puchar?.najblizszy;
  if (pn && pn.sezon === s.sezon && pn.kolejka === s.kolejka && s.kluby[pn.rywal]) return { klubId: pn.rywal, uSiebie: pn.uSiebie, puchar: true };
  const liga = s.ligi.find((l) => l.kluby.includes(s.mojKlub));
  const para = liga?.terminarz?.[s.kolejka]?.find(([a, b]) => a === s.mojKlub || b === s.mojKlub);
  if (!para) return null;
  return { klubId: para[0] === s.mojKlub ? para[1] : para[0], uSiebie: para[0] === s.mojKlub, puchar: false };
}

/** Przewidywana jedenastka rywala (ten sam dobór, którego używa silnik dla klubów AI). */
export function przewidywanaXI(s: StanGry, klubId: string): { formacja: string; xi: Zawodnik[]; sloty: ReturnType<typeof przydzielSloty> } {
  const formacja = formacjaAI(klubId, s, s.mojKlub); // N33: AI dobiera ustawienie pod nas (to samo zagra w silniku)
  const sklad = autoSklad(s, klubId, formacja);
  const sloty = przydzielSloty(s, sklad, formacja, true);
  return { formacja, xi: sklad.map((id) => s.zawodnicy[id]).filter(Boolean), sloty };
}

/** Analiza rywala względem naszej przewidywanej jedenastki (`nasi`). */
export function analizujRywala(s: StanGry, r: { klubId: string; uSiebie: boolean; puchar: boolean }, nasi: Zawodnik[]): AnalizaRywala {
  const k = s.kluby[r.klubId];
  const { formacja, xi, sloty } = przewidywanaXI(s, r.klubId);
  const ovr = sr(xi.map((z) => z.umiej));
  // 6.1g: rywal (albo my) bez kadry w świecie gry (np. klub niższej ligi, którego kadra powstaje dopiero na mecz pucharowy) —
  // średnia z pustej listy to 0, więc różnica sił wychodziła jak cała nasza średnia („słabszy o 76 pkt”); bez danych: siły wyrównane
  const bezKadry = !xi.length || !nasi.length;
  const naszOvr = sr(nasi.map((z) => z.umiej));
  const naSlocie = (p: string[]) => sloty.filter((x) => x.id && p.includes(x.slot)).map((x) => s.zawodnicy[x.id!]).filter(Boolean);
  const lewa = naSlocie(["LO", "LWA", "LP", "LS"]), prawa = naSlocie(["PO", "PWA", "PP", "PS"]);
  const oc = (zs: Zawodnik[]) => sr(zs.map((z) => z.umiej * 0.6 + (A(z, "szyb") + A(z, "odb") + A(z, "kryc")) / 3 * 0.4));
  const dl = oc(lewa), dp = oc(prawa);
  const slabaStrona = lewa.length && prawa.length && Math.abs(dl - dp) >= 2.5 ? (dl < dp ? "lewa" : "prawa") : undefined;
  const top3 = (zs: Zawodnik[]) => sr(zs.filter((z) => z.poz !== "BR").map((z) => A(z, "glow") * 0.6 + A(z, "skocz") * 0.4).sort((a, b) => b - a).slice(0, 3));
  const obr = xi.filter((z) => z.poz === "OBR");
  const naszNap = nasi.filter((z) => z.poz === "NAP" || z.pozS === "OP");
  const szybkosc = (zs: Zawodnik[]) => sr(zs.map((z) => (A(z, "szyb") + A(z, "przysp")) / 2));
  const br = xi.find((z) => z.poz === "BR");
  const pf = profilFormacji(formacja);
  const gw = najgrozniejszy(xi);
  const derby = s.kluby[s.mojKlub] && k ? jestDerby(s, r.uSiebie ? s.mojKlub : r.klubId, r.uSiebie ? r.klubId : s.mojKlub) : null;
  return {
    klubId: r.klubId, nazwa: k?.nazwa ?? "rywal", formacja, uSiebie: r.uSiebie, derby, puchar: r.puchar,
    silaWzgl: bezKadry ? 0 : Math.round((naszOvr - ovr) * 10) / 10,
    ...(bezKadry ? { bezKadry: true } : {}),
    gwiazda: gw?.id,
    slabaStrona,
    slabyWPowietrzu: !bezKadry && top3(xi) < top3(nasi) - 4,
    wolniObroncy: obr.length > 0 && naszNap.length > 0 && szybkosc(obr) < szybkosc(naszNap) - 5,
    slabyBramkarz: !!br && br.umiej < ovr - 4,
    wysokiPressing: pf.nap >= 3 || (pf.nap + pf.skrzydla >= 4 && pf.stoperzy <= 2),
    styl: stylRywala(s, r.klubId),
  };
}

/** Opis starcia ustawień (zdanie do raportu). */
export function opisStarcia(nasza: string, jego: string): string | null {
  const a = profilFormacji(nasza), b = profilFormacji(jego);
  const zd: string[] = [];
  if (b.stoperzy >= 3 && b.wahadla + b.boki <= 2) zd.push("za plecami jego wahadłowych zostaje miejsce — tam szukamy przewagi");
  if (b.nap >= 2 && a.stoperzy >= 3) zd.push("trójka stoperów na jego dwóch napastników daje nam przewagę w obronie");
  if (b.nap >= 2 && a.stoperzy === 2 && a.srodek >= 3) zd.push("na jego dwóch napastników defensywny pomocnik schodzi między stoperów");
  if (a.srodek > b.srodek) zd.push(`w środku pola mamy przewagę ${a.srodek} na ${b.srodek}`);
  else if (a.srodek < b.srodek) zd.push(`w środku pola jest nas mniej (${a.srodek} na ${b.srodek}) — skrzydłowi muszą się zawężać bez piłki`);
  if (b.nap === 1 && a.stoperzy >= 3) zd.push("trzech stoperów na jednego napastnika to za dużo — jeden z nich wyprowadza piłkę");
  return zd.length ? zd.slice(0, 2).join(", ") : null;
}

export const imieGwiazdy = (s: StanGry, id?: string) => (id && s.zawodnicy[id] ? imieINazwisko(s.zawodnicy[id]) : "");
