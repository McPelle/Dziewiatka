// Akcesoria osobiste zawodnika (unikalne, z DNA): rękawice bramkarskie (marka, krój, lateks, usztywniacze, kolory),
// opaski na nadgarstek, taśmy (palce bramkarza, kinezjologiczne), opaska na włosy (ta sama co w twarzy 3D — dna.detale.opaska),
// getry nacinane na łydkach, biżuteria do zdjęcia przed meczem (IFAB Prawo 4: zakaz wszelkiej biżuterii, także zaklejonej).
// Pogoda (termo, lajkry, rękawiczki zawodników z pola, czapka bramkarza) i nawyk getrów zostają w generatorUbioru /
// kompletMeczowy/getry.ts — tu tylko osobiste dodatki niezależne od pogody (uzgodnione z agentem strojów).
import { profilWygladu } from "../dna";
import { wyborSprzetu, wygladOsoby } from "../wygladOsoby"; // P21: wybory z kreatora (opaska na nadgarstek, opaska na włosy, tejpy)
import { MARKI_REKAWIC, MARKA_REKAWIC, type MarkaRekawic } from "./marki";
import { umowaBramkarza } from "./buty";
import { cechyWygladu } from "../wygladDodatki";
import { h32, u01, wybierz, hsl, komorkaKoloru } from "./kolory";
import type { OsobaSprzetu, KontekstSprzetu } from "./typy";
import { wolnaSygnatura, zajmijSygnature } from "./rejestrGlobalny";

export type KrojRekawic = "negatyw" | "plaski" | "rolowany" | "hybryda";
export const NAZWA_KROJU_REKAWIC: Record<KrojRekawic, string> = { negatyw: "krój negatywowy (szwy do środka)", plaski: "krój płaski (klasyczny)", rolowany: "palce rolowane", hybryda: "hybryda: negatyw + rolowany kciuk" };
export interface Rekawice {
  marka: MarkaRekawic; model: string; kroj: KrojRekawic; lateks: "meczowyMiekki" | "twardy"; usztywniacze: boolean; mankiet: "dlugiBandaz" | "krotkiRzep";
  kolor: string; akcent: string; dlon: string; cena: number; parNaSezon: number; nawyk: string; odcisk: string;
  /** 1.6.3: umowa „jedna marka” (korki i rękawice tego samego giganta) */ jednaMarka: boolean; /** wzór grzbietu (0–7) */ wzor: number;
}
const wazonyR = <T>(t: [T, number][], x: number): T => { const s = t.reduce((a, [, w]) => a + w, 0); let r = x * s; for (const [v, w] of t) { r -= w; if (r <= 0) return v; } return t[t.length - 1][0]; };
const NAZWY_MODELI_R = ["Pazur", "Pewny Chwyt", "Mur", "Sejf", "Kleszcze", "Klamra", "Twierdza", "Żelazna Ręka", "Magnes", "Ostatnia Linia", "Bastion", "Przyczepność"];
const NAWYKI_R = ["przed meczem zwilża lateks wodą z bidonu", "chucha i klaszcze w rękawice przed każdym rzutem karnym", "zakłada najpierw lewą rękawicę — zawsze", "zmienia rękawice w przerwie, gdy pada", "nosi nowe rękawice tylko na mecz, na trening stare", "okleja palce taśmą pod rękawicami", "rękawice meczowe trzyma w osobnym pokrowcu", "pierwsze 10 minut rozgrzewki w starych rękawicach"];

/** 2.1.10: krój rękawic osoby do modelu 3D (kreator albo DNA — to samo losowanie co rekawiceBramkarskie bez wariantu). */
export function krojRekawicOsoby(o: { id: string; dna?: number }): KrojRekawic {
  return cechyWygladu(o.dna).rekawiceKroj ?? wybierz<KrojRekawic>(["negatyw", "negatyw", "hybryda", "rolowany", "plaski"], `${o.dna ?? ""}:${o.id}|rkroj`);
}
/** Rękawice bramkarskie (marka, krój, kolory) — unikalne z DNA; poziom wpływa na markę i lateks. */
export function rekawiceBramkarskie(o: OsobaSprzetu, ctx: KontekstSprzetu): Rekawice {
  const k = `${o.dna ?? ""}:${o.id}${ctx.wariant ? `#${ctx.wariant}` : ""}`, p = o.poziom ?? 4, sez = ctx.sezon;
  // 1.6.3: umowa „jedna marka” (gigant: te same korki i rękawice) albo osobna umowa rękawicowa — wg udziałów szczebla, częściej
  // specjalista; polscy bramkarze częściej polskie marki. Nigdy z producenta strojów klubu.
  const gk = umowaBramkarza({ ...o, bramkarz: true }, sez), idx = p <= 1 ? 0 : p <= 3 ? 1 : 2, pl = !o.kraj || o.kraj === "POL";
  const marka: MarkaRekawic = gk ? MARKA_REKAWIC[gk] : wazonyR(MARKI_REKAWIC.map((m) => [m, (m.udzial[idx] + 0.03) * (m.specjalista ? 2.2 : 1) * (pl && m.pochodzenie === "PL" ? 3 : 1)] as [MarkaRekawic, number]), u01(`${k}|rmarka|${Math.floor(sez / 2)}`));
  const kroj = cechyWygladu(o.dna).rekawiceKroj ?? wybierz<KrojRekawic>(["negatyw", "negatyw", "hybryda", "rolowany", "plaski"], k + "|rkroj"); // 2.1.10: krój z kreatora
  const hh = h32(`${k}|rkol|${sez}`) % 360, x = u01(`${k}|rkx|${sez}`);
  const kolor = x < 0.18 ? "#f2f2f2" : x < 0.32 ? "#111111" : x < 0.5 ? hsl([60, 75, 15, 320, 190][h32(k + "|rn") % 5] + (hh % 13) - 6, 1, 0.5 + (hh % 7) * 0.016) : hsl(hh, 0.8, 0.45);
  const akcent = x < 0.32 ? hsl((hh + 30) % 360, 0.9, 0.5) : x < 0.5 ? hsl(hh, 0.6, 0.16) : hsl((hh + 180) % 360, 0.25, 0.93); // 1.6.3: odcień z DNA (unikalne pary)
  const lateks = p >= 6 && u01(k + "|rlat") < 0.6 ? "twardy" : "meczowyMiekki";
  const cena = Math.round((p <= 1 ? 450 + u01(k + "|rc") * 350 : p <= 3 ? 250 + u01(k + "|rc") * 200 : 90 + u01(k + "|rc") * 150) / 10) * 10 - 1;
  const model = `${marka.nazwa} ${wybierz(NAZWY_MODELI_R, `${k}|rmod|${marka.id}`)}${p <= 2 ? " Pro" : ""}`;
  const dlon = lateks === "twardy" ? "#6d6d6d" : u01(k + "|rdl") < 0.6 ? "#e9e4d6" : "#1c1c1c";
  return {
    marka, model, kroj, lateks, usztywniacze: u01(k + "|rusz") < (p >= 6 ? 0.35 : 0.15), mankiet: u01(k + "|rman") < 0.7 ? "dlugiBandaz" : "krotkiRzep",
    kolor, akcent, dlon, cena,
    parNaSezon: p <= 1 ? 20 + (h32(k) % 15) : p <= 3 ? 6 + (h32(k) % 5) : 1 + (h32(k) % 2), nawyk: wybierz(NAWYKI_R, k + "|rnaw"),
    jednaMarka: !!gk, wzor: h32(`${k}|rwz|${sez}`) % 8,
    odcisk: `${marka.id}|${kroj}|${kolor}|${akcent}|${dlon}|${h32(`${k}|rwz|${sez}`) % 8}|${u01(k + "|rman") < 0.7 ? "b" : "r"}`,
  };
}

export interface Akcesoria {
  opaskaNadgarstek: { rodzaj: "frotka" | "tasma" | "silikon"; kolor: string; reka: "lewa" | "prawa" | "obie" } | null;
  opaskaWlosy: { rodzaj: "opaska" | "gumka" | "przepaska"; kolor: string } | null;
  tasmaKinezjo: { miejsce: "lydka" | "udo" | "bark" | "kolano"; kolor: string } | null;
  tasmaPalce: boolean; getryNaciete: boolean; okularySportowe: boolean;
  /** biżuteria, którą sędzia każe zdjąć (IFAB 4.1) — kolczyk z twarzy DNA, obrączka, łańcuszek */ bizuteria: string[];
  nawyki: string[];
}
const NAWYKI = ["zawiązuje sznurówki dwa razy, zawsze od lewego buta", "wkłada wkładki z własnym profilem od fizjoterapeuty", "przed wyjściem stuka korkami o próg szatni", "nosi pod getrami dwie pary skarpet antypoślizgowych", "przycina getry tuż nad kostką", "rozcina getry na łydkach, żeby nie uciskały", "czyści korki sam, nie daje kierownikowi", "na rozgrzewce w starych butach, na mecz zmienia", "sznurówki tylko płaskie, zawsze białe", "zakleja sznurówki taśmą, żeby się nie rozwiązały", "smaruje buty wazeliną przed deszczowym meczem", "trzyma buty w gazetach, żeby szybciej wyschły"];

/** 2.1.13: opaska na włosy osoby — JEDNO źródło dla portretu 3D (twarzParametry), modeli w scenach (sprzet3d) i karty sprzętu:
 *  wybór z kreatora (rodzaj, kolor) ma pierwszeństwo, bez wyboru — nawyk z DNA (profil wyglądu). null — bez opaski. */
export function opaskaWlosowOsoby(dna: number | undefined): { rodzaj: "frotka" | "opaska"; kolor: string } | null {
  if (dna == null) return null;
  const w = wyborSprzetu(dna), k = `${dna >>> 0}|opw`;
  const rodzaj = "opaskaWlosy" in w ? w.opaskaWlosy ?? null : profilWygladu(dna >>> 0, "zawodnik").detale.opaska ? (u01(k + "r") < 0.5 ? "opaska" as const : "frotka" as const) : null;
  if (!rodzaj) return !("opaskaWlosy" in w) && cechyWygladu(dna).fryzuraMecz === "opaska" ? { rodzaj: "opaska", kolor: w.opaskaWlosyKolor ?? "#141414" } : null; // fryzura meczowa „opaska”
  return { rodzaj, kolor: w.opaskaWlosyKolor ?? (u01(k + "k") < 0.6 ? "#111111" : "#f4f4f4") };
}

/** Osobiste akcesoria zawodnika — z DNA (stałe), bez pogody. */
export function akcesoriaZawodnika(o: OsobaSprzetu, ctx: KontekstSprzetu, barwy?: [string, string]): Akcesoria {
  const k = `${o.dna ?? ""}:${o.id}`, p = o.poziom ?? 4, wiek = o.wiek ?? 24;
  const pw = o.dna != null ? profilWygladu(o.dna >>> 0, "zawodnik") : null;
  const x = u01(k + "|nad");
  const kolBarw = barwy?.[0] ?? "#111111";
  let opaskaNadgarstek: Akcesoria["opaskaNadgarstek"] = x < 0.1 ? { rodzaj: "frotka" as const, kolor: u01(k + "|nk") < 0.5 ? "#f4f4f4" : "#111111", reka: wybierz(["lewa", "prawa", "obie"] as const, k + "|nr") } : x < 0.2 ? { rodzaj: "tasma" as const, kolor: u01(k + "|nk2") < 0.6 ? "#f4f4f4" : kolBarw, reka: wybierz(["lewa", "prawa", "obie"] as const, k + "|nr2") } : x < 0.24 ? { rodzaj: "silikon" as const, kolor: hsl(h32(k + "|sil") % 360, 0.8, 0.5), reka: "lewa" as const } : null;
  // P21: wybory z kreatora (zakładka „Sprzęt”): opaska na nadgarstek (brak / jedna / obie; rodzaj z „Detale”: silikonowa / materiałowa)
  const wyb = wyborSprzetu(o.dna), wDet = wygladOsoby(o.dna)?.v.opaskaNadgarstek;
  if (wyb.opaskaReka === "brak") opaskaNadgarstek = null;
  else if (wyb.opaskaReka) {
    const rodzaj = wDet === 1 ? "silikon" as const : wDet === 2 ? "frotka" as const : opaskaNadgarstek?.rodzaj ?? "frotka";
    const kolor = opaskaNadgarstek?.kolor ?? (u01(k + "|nk") < 0.5 ? "#f4f4f4" : "#111111");
    opaskaNadgarstek = { rodzaj, kolor, reka: wyb.opaskaReka === "obie" ? "obie" : opaskaNadgarstek?.reka === "prawa" ? "prawa" : "lewa" };
  }
  // P21: tejpy na nadgarstkach — biała taśma na obu (pod nią opaski nie widać)
  if (wyb.tejpy === "nadgarstki") opaskaNadgarstek = { rodzaj: "tasma", kolor: "#f1efe8", reka: "obie" };
  const ow = opaskaWlosowOsoby(o.dna); // 2.1.13: jedno źródło (kreator → nawyk z DNA) — portret, model 3D, karta sprzętu
  const opaskaWlosy = ow ? { rodzaj: ow.rodzaj === "frotka" ? "gumka" as const : "opaska" as const, kolor: ow.kolor } : null;
  const t = u01(k + "|kin");
  const kinKol = wybierz(["#e8c9a8", "#111111", "#1e88e5"], k + "|kink2"); // P21: tejp z kreatora — czarny / beżowy / niebieski z nawyku
  const tasmaKinezjo = wyb.tejpy === "lydka" || wyb.tejpy === "udo" ? { miejsce: wyb.tejpy, kolor: kinKol } : t < (p <= 3 ? 0.16 : 0.08) ? { miejsce: wybierz(["lydka", "udo", "bark", "kolano"] as const, k + "|kinm"), kolor: wybierz(["#e8c9a8", "#111111", "#1e88e5", "#ff4f8b"], k + "|kink") } : null;
  const getryNaciete = u01(k + "|naciete") < (p <= 2 ? 0.14 : p <= 5 ? 0.07 : 0.03) && wiek < 34;
  const bizuteria: string[] = [];
  if (pw?.detale.kolczyk) bizuteria.push("kolczyk");
  if (wiek >= 25 && u01(k + "|obr") < 0.25) bizuteria.push("obrączka");
  if (u01(k + "|lan") < 0.08) bizuteria.push("łańcuszek");
  const nawyki = [wybierz(NAWYKI, k + "|naw1")];
  if (u01(k + "|naw2p") < 0.4) { const n2 = wybierz(NAWYKI, k + "|naw2"); if (n2 !== nawyki[0]) nawyki.push(n2); }
  if (getryNaciete && !nawyki.some((n) => n.includes("rozcina"))) nawyki.push("rozcina getry na łydkach, żeby nie uciskały");
  return { opaskaNadgarstek, opaskaWlosy, tasmaKinezjo, tasmaPalce: wyb.tejpy === "palce" || (!!o.bramkarz && u01(k + "|tp") < 0.5), getryNaciete, okularySportowe: u01(k + "|oku") < 0.003, bizuteria, nawyki };
}

/** Rękawice bramkarzy drużyny — bez powtórek w zespole (wariant podbijany jak w rejestrze butów). */
export function rekawiceDruzyny(bramkarze: OsobaSprzetu[], ctx: KontekstSprzetu): Map<string, Rekawice> {
  const out = new Map<string, Rekawice>(), zaj = new Set<string>();
  for (const o of [...bramkarze].sort((a, b) => (a.id < b.id ? -1 : 1))) {
    let w = 0, r = rekawiceBramkarskie(o, { ...ctx, wariant: 0 });
    // P2: odcisk wolny w drużynie i w całej grze (rejestr globalny rękawic)
    while ((zaj.has(r.odcisk) || !wolnaSygnatura("rekawice", o.id, `${ctx.sezon}|${r.odcisk}`)) && w < 40) r = rekawiceBramkarskie(o, { ...ctx, wariant: ++w });
    zaj.add(r.odcisk); zajmijSygnature("rekawice", o.id, `${ctx.sezon}|${r.odcisk}`); out.set(o.id, r);
  }
  return out;
}
