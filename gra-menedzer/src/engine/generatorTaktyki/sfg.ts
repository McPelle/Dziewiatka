// Generator taktyki — stałe fragmenty gry: wykonawcy (karne w kolejności, wolne bezpośrednie i z boku, rożne z każdej
// strony wg lepszej nogi — dokręcane/wykręcane), ustawienie w obronie rożnych (strefa / krycie indywidualne / mieszane,
// zawodnicy przy słupkach wg zwyczaju szczebla, kto zostaje do kontry), atak rożnych (kto idzie na główki, kto asekuruje),
// mur i długi wyrzut z autu.
import { detale, IDX, type KluczUm } from "../umiejetnosci";
import type { StanGry, Zawodnik } from "../types";
import type { AnalizaRywala, ObsadaSfg } from "./typy";

const A = (z: Zawodnik, k: KluczUm) => detale(z)[IDX[k]];
const sr = (x: number[]) => (x.length ? x.reduce((a, b) => a + b, 0) / x.length : 0);
const glowa = (z: Zawodnik) => A(z, "glow") * 0.6 + A(z, "skocz") * 0.4 + ((z.wzrost ?? 180) - 180) * 0.35;
const szybkosc = (z: Zawodnik) => (A(z, "szyb") + A(z, "przysp")) / 2;

export const ocenaKarnego = (z: Zawodnik) => A(z, "karne") * 0.6 + A(z, "opan") * 0.25 + A(z, "presja") * 0.15 + (z.cechy?.includes("egzekutor") ? 6 : 0);
export const ocenaWolnego = (z: Zawodnik) => A(z, "wolne") * 0.7 + A(z, "dyst") * 0.3;
export const ocenaDosrWolnego = (z: Zawodnik) => A(z, "wolne") * 0.4 + A(z, "dosr") * 0.6;
export const ocenaRoznego = (z: Zawodnik) => A(z, "rozne") * 0.7 + A(z, "dosr") * 0.3;

/** Obsada SFG dla jedenastki `xi` (bez bramkarza w roli wykonawcy) przeciw rywalowi. */
export function obsadaSfg(s: StanGry, xi: Zawodnik[], rywalXi: Zawodnik[], r: AnalizaRywala | undefined, poziom: number): ObsadaSfg {
  const pole = xi.filter((z) => z.poz !== "BR");
  const po = <T>(zs: T[], f: (x: T) => number) => [...zs].sort((a, b) => f(b) - f(a));
  const karne = po(pole, ocenaKarnego).slice(0, 3).map((z) => z.id);
  const wolneStrzal = po(pole, ocenaWolnego)[0]?.id;
  const wolneDosr = po(pole.filter((z) => z.id !== wolneStrzal || pole.length < 2), ocenaDosrWolnego)[0]?.id;
  // rożne: styl — dokręcane (do bramki) gdy bramkarz rywala słaby na przedpolu albo nasi nie wygrywają główek; wykręcane
  // (od bramki), gdy mamy mocnych w powietrzu — wbiegają na piłkę
  const naszeGlowy = sr(po(pole, glowa).slice(0, 3).map(glowa)), ichGlowy = sr(po(rywalXi.filter((z) => z.poz !== "BR"), glowa).slice(0, 3).map(glowa));
  const brR = rywalXi.find((z) => z.poz === "BR");
  const slabyBrNaPrzedpolu = !!brR && (A(brR, "przed") + A(brR, "chwyt")) / 2 < brR.umiej - 3;
  const rozneStyl: ObsadaSfg["rozneStyl"] = slabyBrNaPrzedpolu || naszeGlowy < ichGlowy - 3 ? "dokrecane" : naszeGlowy > ichGlowy + 4 ? "wykrecane" : "mieszane";
  // z lewego narożnika piłkę „do bramki” dokręca prawonożny, „od bramki” — lewonożny (i odwrotnie z prawej)
  const nogaPasuje = (z: Zawodnik, strona: "lewa" | "prawa") => {
    if (rozneStyl === "mieszane" || z.noga === "obie") return 1;
    const doBramki = rozneStyl === "dokrecane";
    const chce = strona === "lewa" ? (doBramki ? "prawa" : "lewa") : (doBramki ? "lewa" : "prawa");
    return z.noga === chce ? 1.06 : 0.94;
  };
  // stoperzy i najlepsi w powietrzu idą w pole karne — rożne bije pomocnik/skrzydłowy (napastnik i stoper tylko w ostateczności)
  const powietrze = new Set(po(pole, glowa).slice(0, 3).map((z) => z.id));
  const doRoznych = (z: Zawodnik) => ocenaRoznego(z) * (powietrze.has(z.id) ? 0.85 : 1) * (z.pozS === "SO" || z.pozS === "NAP" ? 0.88 : 1);
  const rozneLewa = po(pole, (z) => doRoznych(z) * nogaPasuje(z, "lewa"))[0]?.id;
  const rozneP = po(pole, (z) => doRoznych(z) * nogaPasuje(z, "prawa"))[0]?.id;
  // obrona rożnych: strefa przy mocnych w powietrzu, krycie indywidualne przy dobrze kryjących, inaczej mieszane
  const kryjacy = sr(pole.filter((z) => z.poz === "OBR").map((z) => (A(z, "kryc") + A(z, "konc")) / 2));
  const ovr = sr(pole.map((z) => z.umiej));
  const obronaRoznych: ObsadaSfg["obronaRoznych"] = naszeGlowy >= ichGlowy + 2 ? "strefowe" : kryjacy >= ovr + 3 ? "indywidualne" : "mieszane";
  const strefa = po(pole, glowa).slice(0, obronaRoznych === "indywidualne" ? 2 : 4).map((z) => z.id);
  // słupki: w Ekstraklasie i 1. lidze przy strefie zwykle nikt albo jeden przy bliższym; niżej — tradycyjnie obaj
  const naSlupek = po(pole.filter((z) => !strefa.includes(z.id) && z.poz !== "NAP"), (z) => A(z, "konc") + A(z, "ust") - glowa(z) * 0.5 + (z.wzrost ? (185 - z.wzrost) * 0.2 : 0));
  const dwaSlupki = poziom >= 5 || obronaRoznych === "indywidualne";
  const zadenSlupek = poziom <= 2 && obronaRoznych === "strefowe";
  const slupekBliski = zadenSlupek ? undefined : naSlupek[0]?.id;
  const slupekDaleki = dwaSlupki ? naSlupek[1]?.id : undefined;
  // kontra: najszybszy napastnik zostaje na połowie rywala (przy bardzo silnym rywalu — wszyscy wracają)
  const silny = (r?.silaWzgl ?? 0) < -8;
  const naKontre = silny ? undefined : po(pole.filter((z) => z.poz === "NAP" || z.pozS === "LS" || z.pozS === "PS"), szybkosc)[0]?.id;
  // atak rożnych: 4 najlepszych w powietrzu do pola karnego, 2 asekurujących (najszybsi z obrony/DP), wykonawca nie wchodzi
  const wyk = new Set([rozneLewa, rozneP].filter(Boolean) as string[]);
  const doPolaKarnego = po(pole.filter((z) => !wyk.has(z.id)), glowa).slice(0, 4).map((z) => z.id);
  const asekuracja = po(pole.filter((z) => !doPolaKarnego.includes(z.id) && !wyk.has(z.id) && (z.poz === "OBR" || z.pozS === "DP")), (z) => szybkosc(z) + A(z, "ust"))
    .slice(0, 2).map((z) => z.id);
  // mur: duży przy groźnym wykonawcy rywala, mały przy słabym (więcej ludzi do krycia w polu karnym)
  const ichWolne = Math.max(0, ...rywalXi.filter((z) => z.poz !== "BR").map(ocenaWolnego));
  const sredniaRyw = sr(rywalXi.map((z) => z.umiej));
  const mur: ObsadaSfg["mur"] = ichWolne >= sredniaRyw + 10 ? "duzy" : ichWolne < sredniaRyw - 2 ? "maly" : "normalny";
  // długi wyrzut z autu — gdy ktoś ma wyraźnie ponadprzeciętną siłę ramion (siła + równowaga)
  const wrz = po(pole, (z) => A(z, "sila") * 0.6 + A(z, "rown") * 0.2 + A(z, "dosr") * 0.2)[0];
  const wrzutAutu = wrz && A(wrz, "sila") >= ovr + 12 ? wrz.id : undefined;
  return { karne, wolneStrzal, wolneDosr, rozneLewa, rozneP, rozneStyl, obronaRoznych, slupekBliski, slupekDaleki, strefa, naKontre, doPolaKarnego, asekuracja, mur, wrzutAutu };
}

/** Wariant rożnych dla silnika (engine/taktyka.ts: sfg.rozne). */
export function wariantRoznych(o: ObsadaSfg, xi: Zawodnik[]): "mieszane" | "bliski" | "daleki" | "krotko" {
  const glowy = sr(xi.filter((z) => o.doPolaKarnego.includes(z.id)).map(glowa));
  const ovr = sr(xi.map((z) => z.umiej));
  if (glowy >= ovr + 6) return "daleki";
  if (o.rozneStyl === "dokrecane") return "bliski";
  if (glowy < ovr - 6) return "krotko";
  return "mieszane";
}
