// Ludzie wokół boiska w hali i na plaży (11 na 11 ma ich z otoczenieNowejSceny): rezerwowi i sztab na ławkach, trenerzy, sędziowie przy stoliku,
// ratownik, porządkowi, fotoreporterzy, podający. Te same postacie z generatora gry, upieczone w pozach (pieczone.ts). Miejsca — z profilu dyscypliny (hala3d / arena3d).
import { dnaTla } from "../../../../src/engine/dna";
import { szczegolyDyscypliny3d } from "../../../../src/ui/futsalPlaza/profilDyscypliny3d";
import { aparatFoto, OBNIZENIE_KLECZACEGO, rodzajStanowiska, stanowiskoFotoreportera } from "../../../../src/ui/three/otoczenieMeczu/sceneria3d";
import type { WpisSylwetki } from "../../../../src/ui/three/otoczenieMeczu/sylwetkiOsob";
import { postacOsoby } from "../../../../src/ui/three/osoby3d";
import { stworzPostac, wDloni, type Postac } from "../../../../src/ui/three/zawodnik3d";
import type { RolaOsobyTla, WarunkiOsoby } from "../../../../src/ui/ubiorOsob";
import { postacOsobyKroki, stworzPostacKroki } from "./osobyKroki";
import { OsobyPieczone, type DoPieczenia } from "./pieczone";
import { zKrokami } from "./szybkieWczytanie";

type OpcjePostaci = Parameters<typeof stworzPostac>[0];
const PI = Math.PI;
/** `kos` — koszulka i spodenki drużyn z meczu; układ obrazu: ławki zawsze po stronie kamery (z > 0). */
export function obsadaHali(o: { dysc: "futsal" | "plaza"; dl: number; szer: number; kos: [[string, string], [string, string]]; klucz: string; lekka: boolean; /** false — ławki i sztab ma już scena gry (futsalPlaza/lawkaFP), nikt nie powstaje drugi raz */ lawki: boolean; /** false — porządkowi, fotoreporterzy i operator są już w scenie gry (otoczenieNowejSceny/ludzieHali) */ media: boolean }): OsobyPieczone {
  const d = szczegolyDyscypliny3d(o.dysc, o.dl, o.szer), plaza = o.dysc === "plaza", X = o.dl / 2, Z = o.szer / 2, wpisy: WpisSylwetki[] = [], lista: DoPieczenia[] = [], cieplo: WarunkiOsoby = { temp: plaza ? 26 : 19, opad: null };
  const dodaj = (w: Omit<WpisSylwetki, "gora" | "dol" | "nogi"> & { kolor: string }, p: () => Postac | undefined, x: DoPieczenia["o"] = {}) => { const { kolor, ...r } = w, q: WpisSylwetki = { ...r, gora: kolor, dol: "-", nogi: "-" }; lista.push({ i: wpisy.length, w: q, p, o: x }); wpisy.push(q); };
  const osoba = (q: OpcjePostaci) => zKrokami(() => stworzPostac(q), () => stworzPostacKroki(q)), zTla = (a: Parameters<typeof postacOsoby>, potem?: (p: Postac) => void) => zKrokami(() => { const p = postacOsoby(...a); potem?.(p); return p; }, async () => { const p = await postacOsobyKroki(...a); potem?.(p); return p; });
  const h = (q: string) => { let n = 7; for (const z of o.klucz + q) n = (n * 31 + z.charCodeAt(0)) >>> 0; return n; }, tlo = (rola: RolaOsobyTla, id: string, w: WarunkiOsoby = {}, potem?: (p: Postac) => void) => zTla([rola, `${o.klucz}|${id}`, { ...cieplo, ...w }, { dna: dnaTla("inna", o.klucz, h(id) % 9000), seed: h(id) % 999, lekka: o.lekka, lod: 2 } as never, false], potem);
  const zawodnik = (sd: 0 | 1, i: number) => osoba({ dna: dnaTla("inna", o.klucz, 100 + sd * 50 + i), osoba: `${o.klucz}|rez${sd}${i}`, rola: "zawodnik", koszulka: o.kos[sd][0], spodenki: o.kos[sd][1], getry: o.kos[sd][0], nr: 12 + i, seed: 60 + sd * 20 + i, model: true, lekka: o.lekka, lod: 2, ...(plaza ? { boso: true } : {}) } as unknown as OpcjePostaci);
  const sztab = (sd: 0 | 1, i: number, rola: string) => osoba({ dna: dnaTla("inna", o.klucz, 300 + sd * 50 + i), osoba: `${o.klucz}|sztab${sd}${i}`, rola, koszulka: i ? "#26303f" : "#1d2536", dodatek: "#ffffff", spodenki: "#1b2130", getry: "#1b2130", nr: 0, seed: 200 + sd * 20 + i, model: true, cywil: true, lekka: o.lekka, lod: 2 } as unknown as OpcjePostaci);
  const sedzia = (i: number) => osoba({ dna: dnaTla("inna", o.klucz, 500 + i), osoba: `${o.klucz}|stolik${i}`, rola: "sedzia", sedzia: true, koszulka: "#17181b", dodatek: "#ffffff", spodenki: "#101114", getry: "#101114", nr: 0, seed: 400 + i, model: true, lekka: o.lekka, lod: 2 } as unknown as OpcjePostaci);
  const stF = [0, 1].map((i) => rodzajStanowiska(i * 2, dnaTla("inna", o.klucz, 900))); // dwaj za bramkami pracują inaczej (stołek, klęczki, walizka, odpoczynek)
  for (const sd of [0, 1] as const) {
    const l = sd ? d.lawki.gosc : d.lawki.dom, co = 0.578, n = Math.min(9, Math.floor((l.x1 - l.x0) / co) + 1), ileR = Math.min(5, n - 2), s = sd ? 1 : -1, x = (i: number) => (sd ? l.x0 + i * co : l.x1 - i * co); // miejsce 0 — bliżej środka boiska
    if (o.lawki) { for (let i = 0; i < ileR; i++) dodaj({ x: x(i), z: l.z - 0.05, ry: PI, siedzi: true, kolor: `${o.kos[sd][0]}|rez` }, zawodnik(sd, i), { siedzi: true });
    dodaj({ x: x(ileR + 0), z: l.z - 0.05, ry: PI, siedzi: true, kolor: `sztab${sd}` }, sztab(sd, 1, "sztab"), { siedzi: true }); if (n > ileR + 1) dodaj({ x: x(ileR + 1), z: l.z - 0.05, ry: PI, siedzi: true, kolor: `sztab${sd}` }, sztab(sd, 2, "sztab"), { siedzi: true });
    dodaj({ x: s * (Math.abs(sd ? l.x0 : l.x1) + 1.4), z: Math.max(Z + 0.75, l.z - 1.15), ry: PI + s * 0.25, kolor: `trener${sd}` }, sztab(sd, 0, "trener")); }
    if (o.media) { dodaj({ x: s * (X + 1.5), z: Z + 1.3, ry: s > 0 ? -PI * 0.75 : PI * 0.75, kolor: "porzadkowy" }, tlo("porzadkowy", `por${sd}`)); dodaj({ x: s * (X + 1.7), z: -Z - 1.1, ry: s > 0 ? -PI / 4 : PI / 4, kolor: "porzadkowy" }, tlo("porzadkowy", `por${sd + 2}`));
    dodaj({ x: s * (X + 1.75), z: s * 4.4, ry: s > 0 ? -PI / 2 : PI / 2, siedzi: true, kolor: "foto" }, tlo("fotoreporter", `foto${sd}`, {}, (p) => stanowiskoFotoreportera(p, stF[sd])), { siedzi: true, foto: true, ...(stF[sd] === "kleczy" ? { y0: -OBNIZENIE_KLECZACEGO } : {}) }); }
    dodaj({ x: s * X * 0.55, z: -Z - 1.25, ry: 0, skala: 0.78, kolor: "podajacy" }, zTla(["podajacy", `${o.klucz}|pod${sd}`, { ...cieplo, barwy: ["#f2c230", "#1d2536"] }, { dna: dnaTla("inna", o.klucz, 800 + sd), seed: 70 + sd, lekka: o.lekka, lod: 2, twarzOs: { seed: `podajacy:${o.klucz}${sd}`, dna: dnaTla("inna", o.klucz, 800 + sd), rola: "junior", wiek: 14, cechy: { stylWlosow: sd ? 2 : 0, zarost: 0 } } } as never, false]));
    dodaj({ x: s * 0.6, z: d.stolik[2] + 0.5, ry: PI, siedzi: true, kolor: "stolik" }, sedzia(sd), { siedzi: true });
  }
  dodaj({ x: X - 3, z: Z + 1.6, ry: PI, kolor: "ratownik" }, tlo("ratownik", "rat")); if (!plaza && o.media) dodaj({ x: -X * 0.2, z: -Z - 1.5, ry: 0, kolor: "foto-stoi" }, tlo("fotoreporter", "foto9", {}, (p) => wDloni(p, 0, aparatFoto(true), 0.05)));
  return new OsobyPieczone(wpisy, lista, { lekki: o.lekka, podajacy: 0 });
}
