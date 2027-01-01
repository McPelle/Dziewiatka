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
import { markaUmowyButow, markaUmowyButowDna } from "./index"; // 2.1.14: jedna osobista umowa na buty (wywołanie tylko w funkcjach — cykl modułów bezpieczny)

export type KrojRekawic = "negatyw" | "plaski" | "rolowany" | "hybryda";
export const NAZWA_KROJU_REKAWIC: Record<KrojRekawic, string> = { negatyw: "krój negatywowy (szwy do środka)", plaski: "krój płaski (klasyczny)", rolowany: "palce rolowane", hybryda: "hybryda: negatyw + rolowany kciuk" };
export interface Rekawice {
  marka: MarkaRekawic; model: string; kroj: KrojRekawic; lateks: "meczowyMiekki" | "twardy"; usztywniacze: boolean; mankiet: "dlugiBandaz" | "krotkiRzep";
  kolor: string; akcent: string; dlon: string; cena: number; parNaSezon: number; nawyk: string; odcisk: string;
  /** 2.2.0: detale widoczne z bliska i z kamery — każda para inna (rejestr globalny), marka może się powtarzać */ detale: DetaleRekawic;
  /** 1.6.3: umowa „jedna marka” (korki i rękawice tego samego giganta) */ jednaMarka: boolean; /** wzór grzbietu (0–7) */ wzor: number;
}
/** 2.2.0: detale pary bramkarskiej (wierzch, mankiet, piąstka, palce, przeszycia) — z DNA i sezonu, wspólne dla meczu 3D, 360° i karty. */
export interface DetaleRekawic {
  /** wzór wierzchu: 0 pas środkiem, 1 skośne pasy, 2 jodełka, 3 plaster miodu, 4 boczne bloki, 5 przejście ku palcom, 6 nakrapianie, 7 poprzeczki na palcach */ wzor: number;
  /** strefa piąstkowania: 0 gładka, 1 poprzeczne żebra, 2 wypustki, 3 jednolity blok, 4 owale na kostkach, 5 romby */ piastka: number;
  mankiet: string; pasek: string; czubki: string; szew: string;
  /** długość mankietu: 0 krótki, 1 średni, 2 długi */ dlMankietu: number; /** kształt brzegu: 0 prosty, 1 w szpic, 2 skośny, 3 zaokrąglony */ ksztalt: number; /** widoczne usztywnienia palców */ usztywnienia: boolean }
export const NAZWA_WZORU_REKAWIC = ["pas środkiem", "skośne pasy", "jodełka", "plaster miodu", "boczne bloki", "przejście kolorów", "nakrapianie", "poprzeczki na palcach"] as const;
export const NAZWA_PIASTKI = ["gładka", "z żebrami", "z wypustkami", "z jednolitym blokiem", "z owalami na kostkach", "w romby"] as const;
/** Ile widocznych cech różni dwie pary (0–10): kolory z progiem odległości RGB, reszta — inna wartość. */
export function roznicaRekawic(a: Rekawice, b: Rekawice): number {
  const kol = (x: string, y: string) => { const n = [x, y].map((h) => parseInt(h.slice(1), 16)); return Math.abs((n[0] >> 16) - (n[1] >> 16)) + Math.abs((n[0] >> 8 & 255) - (n[1] >> 8 & 255)) + Math.abs((n[0] & 255) - (n[1] & 255)) > 90 ? 1 : 0; }, A = a.detale, B = b.detale;
  return kol(a.kolor, b.kolor) + kol(a.akcent, b.akcent) + kol(a.dlon, b.dlon) + kol(A.mankiet, B.mankiet) + kol(A.czubki, B.czubki) + +(a.kroj !== b.kroj) + +(A.wzor !== B.wzor) + +(A.piastka !== B.piastka) + +(A.dlMankietu !== B.dlMankietu || A.ksztalt !== B.ksztalt) + +(a.marka.id !== b.marka.id);
}
/** Czy bramkarz hali / plaży gra w rękawicach (stały nawyk osoby; dozwolone, nieobowiązkowe: FIFA Futsal Laws 2025-26 i Beach Soccer Laws 2024/25, Law 4
 *  „Other equipment”). Udziały MODEL: futsal 45%, plaża 80%. */
export function graWRekawicachFP(o: { id: string; dna?: number }, d: "futsal" | "plaza"): boolean { return u01(`${o.dna ?? ""}:${o.id}|rkFP`) < (d === "futsal" ? 0.45 : 0.8); }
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
  const dlon = lateks === "twardy" ? "#6d6d6d" : u01(k + "|rdl") < 0.45 ? "#e9e4d6" : u01(k + "|rdl") < 0.65 ? "#1c1c1c" : hsl([48, 90, 165, 200, 18, 330][h32(k + "|rdk") % 6] + (hh % 21) - 10, 0.75, 0.62); // 2.2.0: też kolorowy lateks
  // 2.2.0: detale — kolory z tej samej rodziny barw co para (trzeci kolor pod kątem do głównego), biel i czerń dla spokojnych par
  const d = (n: string, ile: number) => h32(`${k}|rd${n}|${sez}`) % ile, paleta = [akcent, kolor, "#f4f4f4", "#141414", hsl((hh + 60 + d("t", 90)) % 360, 0.85, 0.5), hsl((hh + 200 + d("t2", 60)) % 360, 0.75, 0.38)], inny = (n: string, od: string) => { const L = paleta.filter((c) => c !== od); return L[d(n, L.length)]; };
  const mank = inny("m", kolor), detale: DetaleRekawic = { wzor: d("w", 8), piastka: d("p", 6), mankiet: mank, pasek: inny("ps", mank), czubki: inny("c", kolor), szew: inny("s", kolor), dlMankietu: d("dl", 3), ksztalt: d("ks", 4), usztywnienia: d("u", 3) === 0 };
  return {
    detale, marka, model, kroj, lateks, usztywniacze: u01(k + "|rusz") < (p >= 6 ? 0.35 : 0.15), mankiet: u01(k + "|rman") < 0.7 ? "dlugiBandaz" : "krotkiRzep",
    kolor, akcent, dlon, cena,
    parNaSezon: p <= 1 ? 20 + (h32(k) % 15) : p <= 3 ? 6 + (h32(k) % 5) : 1 + (h32(k) % 2), nawyk: wybierz(NAWYKI_R, k + "|rnaw"),
    jednaMarka: !!gk, wzor: h32(`${k}|rwz|${sez}`) % 8,
    odcisk: `${marka.id}|${kroj}|${kolor}|${akcent}|${dlon}|${h32(`${k}|rwz|${sez}`) % 8}|${u01(k + "|rman") < 0.7 ? "b" : "r"}|${Object.values(detale).join("|")}`,
  };
}

/** 2.1.14: bandaż na rękach — wariant (nadgarstek / nadgarstek z dłonią / do połowy przedramienia) i strona. */
/** 2.1.12: bandaż z kreatora owija dłoń do samych kostek; `dlon` — od nadgarstka, `przedramie` — od połowy przedramienia.
 *  2.3.0: `nadgarstek` — wąska taśma (ok. 5 cm) nad samym stawem; `kolor` — barwa taśmy z nawyku (biała, cielista, czarna). */
export interface BandazRak { wariant: "nadgarstek" | "dlon" | "przedramie"; strona: "lewa" | "prawa" | "obie"; kolor?: string }
/** 2.3.0: taśmy zawodników — goal.com „Why do footballers wear wrist tape?” (powody: uraz, stabilizacja, przesąd, wygląd; z wyniku
 *  wyszukiwania, drugie źródło soccerblade.com „Why Do Soccer Players Tape Their Wrists?”). Przepisy gry nie podają barwy taśmy na ręce
 *  (barwę ma tylko taśma na getrze). Jak często, która ręka i udział barw: brak liczb w źródłach — MODEL. */
const TASMY_RAK = ["#f1efe8", "#f1efe8", "#f1efe8", "#d9b795", "#17181a"] as const, UDZIAL_TASM = 0.06;
/** 2.1.14: bandaż osoby — wybór z kreatora (zakładka „Sprzęt”) ma pierwszeństwo, bez wyboru nawyk z DNA (stały: ten sam w każdej
 *  scenie i każdym meczu, ~6% zawodników; 2.3.0: prawie zawsze wąska taśma na jednym nadgarstku). Jedno źródło dla meczu, 360°, karty i kreatora. */
export function bandazOsoby(o: { id: string; dna?: number; bramkarz?: boolean }): BandazRak | null {
  // klucz nawyku: samo DNA (osoba ma to samo DNA w meczu, 360°, kreatorze i na karcie — id sceny bywa różne); bez DNA — id
  const w = wyborSprzetu(o.dna), k = o.dna != null ? `dna:${o.dna >>> 0}` : `id:${o.id}`;
  const strona = (x: BandazRak["strona"] | undefined): BandazRak["strona"] => x ?? wybierz(["lewa", "lewa", "prawa", "prawa", "obie"] as const, k + "|bdS");
  if ("bandaz" in w && w.bandaz === null) return null;
  if (w.bandaz) return { wariant: w.bandaz, strona: strona(w.bandazStrona) };
  // nawyk zależy TYLKO od osoby (id + DNA), nie od roli w danej scenie — ten sam zawodnik w bramce, w polu, w kadrze i w 360° ma to samo
  if (u01(k + "|bd") >= UDZIAL_TASM) return null;
  return { wariant: wybierz(["nadgarstek", "nadgarstek", "nadgarstek", "nadgarstek", "nadgarstek", "nadgarstek", "nadgarstek", "dlon", "dlon", "przedramie"] as const, k + "|bdW"), strona: strona(w.bandazStrona), kolor: wybierz(TASMY_RAK, k + "|bdK") };
}
/** 2.1.14: opis bandaża na kartę (Profil → Sprzęt) i do kreatora — to samo źródło co model 3D. */
export function opisBandaza(b: BandazRak | null | undefined): string {
  if (!b) return "brak";
  return `${b.wariant === "nadgarstek" ? "wąska taśma na nadgarstku" : b.wariant === "dlon" ? "nadgarstek i dłoń do kostek" : "od połowy przedramienia do kostek"}, ${b.strona === "obie" ? "obie ręce" : b.strona === "lewa" ? "lewa ręka" : "prawa ręka"} — bez marki, ${b.kolor === TASMY_RAK[0] ? "biała" : b.kolor === TASMY_RAK[3] ? "cielista" : b.kolor === TASMY_RAK[4] ? "czarna" : "w kolorze koszulki termo"}`;
}
/** 2.1.14: co z bandaża WIDAĆ — jedna reguła dla ubioru meczowego (Ubior.bandaz.widoczny), modelu 3D i karty:
 *  długi rękaw zakrywa część na nadgarstku/przedramieniu, rękawice (bramkarskie i zimowe) zakrywają dłoń — bandaż jest POD nimi,
 *  więc rękawica bramkarza zachodzi na niego, a spod mankietu widać tylko pas na nadgarstku. */
export function zakresBandaza(b: BandazRak | null | undefined, o: { dlugiRekaw?: boolean; rekawiczki?: boolean }): { reka: "tasma" | "nadgarstek" | "polowa" | null; dlon: boolean } | null {
  if (!b) return null; if (b.wariant === "nadgarstek") return o.dlugiRekaw ? null : { reka: "tasma", dlon: false };
  const reka = o.dlugiRekaw ? null : b.wariant === "przedramie" ? "polowa" as const : "nadgarstek" as const, dlon = !o.rekawiczki; // 2.1.12: dłoń zawsze do kostek (pod rękawicą — zakryta)
  return reka || dlon ? { reka, dlon } : null;
}
export interface Akcesoria {
  /** 2.1.14: `marka` — marka butów z osobistej umowy (frotka/silikon); taśma (tejp) bez marki */
  opaskaNadgarstek: { rodzaj: "frotka" | "tasma" | "silikon"; kolor: string; reka: "lewa" | "prawa" | "obie"; marka: string | null } | null;
  /** 2.1.14: `marka` — marka butów z osobistej umowy (logo na opasce) */
  opaskaWlosy: { rodzaj: "opaska" | "gumka" | "przepaska"; kolor: string; marka: string | null } | null;
  tasmaKinezjo: { miejsce: "lydka" | "udo" | "bark" | "kolano"; kolor: string } | null;
  /** 2.1.14: bandaż (taśma elastyczna) na rękach — nawyk z DNA albo wybór z kreatora; BEZ marki, kolor nadaje ubiór meczowy
   *  (kolor warstwy termo = kolor główny koszulki, generatorUbioru.kolorBielizny) */ bandaz: BandazRak | null;
  tasmaPalce: boolean; getryNaciete: boolean; okularySportowe: boolean;
  /** biżuteria, którą sędzia każe zdjąć (IFAB 4.1) — kolczyk z twarzy DNA, obrączka, łańcuszek */ bizuteria: string[];
  nawyki: string[];
}
const NAWYKI = ["zawiązuje sznurówki dwa razy, zawsze od lewego buta", "wkłada wkładki z własnym profilem od fizjoterapeuty", "przed wyjściem stuka korkami o próg szatni", "nosi pod getrami dwie pary skarpet antypoślizgowych", "przycina getry tuż nad kostką", "rozcina getry na łydkach, żeby nie uciskały", "czyści korki sam, nie daje kierownikowi", "na rozgrzewce w starych butach, na mecz zmienia", "sznurówki tylko płaskie, zawsze białe", "zakleja sznurówki taśmą, żeby się nie rozwiązały", "smaruje buty wazeliną przed deszczowym meczem", "trzyma buty w gazetach, żeby szybciej wyschły"];

/** 2.1.13: opaska na włosy osoby — JEDNO źródło dla portretu 3D (twarzParametry), modeli w scenach (sprzet3d) i karty sprzętu:
 *  wybór z kreatora (rodzaj, kolor) ma pierwszeństwo, bez wyboru — nawyk z DNA (profil wyglądu). null — bez opaski. */
export function opaskaWlosowOsoby(dna: number | undefined, osoba?: Pick<OsobaSprzetu, "id" | "dna" | "wiek" | "bramkarz" | "poziom">): { rodzaj: "frotka" | "opaska"; kolor: string; /** 2.1.14: marka butów z osobistej umowy (logo na opasce) */ marka: string | null } | null {
  if (dna == null) return null;
  const w = wyborSprzetu(dna), k = `${dna >>> 0}|opw`;
  // 2.1.14: jedna osobista umowa na buty — logo na opasce = marka butów (osoba znana scenie albo rejestr DNA dla portretu)
  const marka = () => { try { return osoba ? markaUmowyButow(osoba) : markaUmowyButowDna(dna); } catch { return null; } };
  const rodzaj = "opaskaWlosy" in w ? w.opaskaWlosy ?? null : profilWygladu(dna >>> 0, "zawodnik").detale.opaska ? (u01(k + "r") < 0.5 ? "opaska" as const : "frotka" as const) : null;
  if (!rodzaj) return !("opaskaWlosy" in w) && cechyWygladu(dna).fryzuraMecz === "opaska" ? { rodzaj: "opaska", kolor: w.opaskaWlosyKolor ?? "#141414", marka: marka() } : null; // fryzura meczowa „opaska”
  return { rodzaj, kolor: w.opaskaWlosyKolor ?? (u01(k + "k") < 0.6 ? "#111111" : "#f4f4f4"), marka: marka() };
}

/** Osobiste akcesoria zawodnika — z DNA (stałe), bez pogody. */
export function akcesoriaZawodnika(o: OsobaSprzetu, ctx: KontekstSprzetu, barwy?: [string, string]): Akcesoria {
  const k = `${o.dna ?? ""}:${o.id}`, p = o.poziom ?? 4, wiek = o.wiek ?? 24;
  const pw = o.dna != null ? profilWygladu(o.dna >>> 0, "zawodnik") : null;
  const x = u01(k + "|nad");
  const kolBarw = barwy?.[0] ?? "#111111";
  // 2.1.14: jedna osobista umowa na buty — frotki i opaska na włosy noszą markę BUTÓW zawodnika (nie producenta strojów klubu)
  const mb = markaUmowyButow({ id: o.id, dna: o.dna, wiek: o.wiek, bramkarz: o.bramkarz, poziom: o.poziom });
  let opaskaNadgarstek: Akcesoria["opaskaNadgarstek"] = x < 0.1 ? { rodzaj: "frotka" as const, kolor: u01(k + "|nk") < 0.5 ? "#f4f4f4" : "#111111", reka: wybierz(["lewa", "prawa", "obie"] as const, k + "|nr"), marka: mb } : x < 0.2 ? { rodzaj: "tasma" as const, kolor: u01(k + "|nk2") < 0.6 ? "#f4f4f4" : kolBarw, reka: wybierz(["lewa", "prawa", "obie"] as const, k + "|nr2"), marka: null } : x < 0.24 ? { rodzaj: "silikon" as const, kolor: hsl(h32(k + "|sil") % 360, 0.8, 0.5), reka: "lewa" as const, marka: mb } : null;
  // P21 / 2.1.14: wybory z kreatora (zakładka „Sprzęt”): frotka na nadgarstek (brak / lewy / prawy / oba) i jej kolor; rodzaj
  // z „Detale” (silikonowa / materiałowa); marka zawsze z umowy na buty
  const wyb = wyborSprzetu(o.dna), wDet = wygladOsoby(o.dna)?.v.opaskaNadgarstek;
  if (wyb.opaskaReka === "brak") opaskaNadgarstek = null;
  else if (wyb.opaskaReka) {
    const rodzaj = wDet === 1 ? "silikon" as const : wDet === 2 ? "frotka" as const : opaskaNadgarstek?.rodzaj === "silikon" ? "silikon" as const : "frotka" as const;
    const kolor = wyb.opaskaRekaKolor ?? (opaskaNadgarstek && opaskaNadgarstek.rodzaj !== "tasma" ? opaskaNadgarstek.kolor : u01(k + "|nk") < 0.5 ? "#f4f4f4" : "#111111");
    opaskaNadgarstek = { rodzaj, kolor, reka: wyb.opaskaReka, marka: mb };
  } else if (opaskaNadgarstek && opaskaNadgarstek.rodzaj !== "tasma" && wyb.opaskaRekaKolor) opaskaNadgarstek = { ...opaskaNadgarstek, kolor: wyb.opaskaRekaKolor };
  // P21: tejpy na nadgarstkach — biała taśma na obu (pod nią opaski nie widać); taśma bez marki
  if (wyb.tejpy === "nadgarstki") opaskaNadgarstek = { rodzaj: "tasma", kolor: "#f1efe8", reka: "obie", marka: null };
  const ow = opaskaWlosowOsoby(o.dna, o); // 2.1.13: jedno źródło (kreator → nawyk z DNA) — portret, model 3D, karta sprzętu
  const opaskaWlosy = ow ? { rodzaj: ow.rodzaj === "frotka" ? "gumka" as const : "opaska" as const, kolor: ow.kolor, marka: ow.marka } : null;
  const t = u01(k + "|kin");
  const kinKol = wybierz(["#e8c9a8", "#111111", "#1e88e5"], k + "|kink2"); // P21: tejp z kreatora — czarny / beżowy / niebieski z nawyku
  const tasmaKinezjo = wyb.tejpy === "lydka" || wyb.tejpy === "udo" ? { miejsce: wyb.tejpy, kolor: kinKol } : t < (p <= 3 ? 0.07 : 0.035) ? /* rzadko i w spokojnych barwach (decyzja 1.01.2027: bez jaskrawego różu) — MODEL */ { miejsce: wybierz(["lydka", "udo", "bark", "kolano"] as const, k + "|kinm"), kolor: wybierz(["#e8c9a8", "#111111", "#2f4f78", "#d8b48f"], k + "|kink") } : null;
  const getryNaciete = u01(k + "|naciete") < (p <= 2 ? 0.14 : p <= 5 ? 0.07 : 0.03) && wiek < 34;
  const bizuteria: string[] = [];
  if (pw?.detale.kolczyk) bizuteria.push("kolczyk");
  if (wiek >= 25 && u01(k + "|obr") < 0.25) bizuteria.push("obrączka");
  if (u01(k + "|lan") < 0.08) bizuteria.push("łańcuszek");
  const nawyki = [wybierz(NAWYKI, k + "|naw1")];
  if (u01(k + "|naw2p") < 0.4) { const n2 = wybierz(NAWYKI, k + "|naw2"); if (n2 !== nawyki[0]) nawyki.push(n2); }
  if (getryNaciete && !nawyki.some((n) => n.includes("rozcina"))) nawyki.push("rozcina getry na łydkach, żeby nie uciskały");
  return { opaskaNadgarstek, opaskaWlosy, tasmaKinezjo, bandaz: bandazOsoby({ id: o.id, dna: o.dna, bramkarz: o.bramkarz }), tasmaPalce: wyb.tejpy === "palce" || (!!o.bramkarz && u01(k + "|tp") < 0.5), getryNaciete, okularySportowe: u01(k + "|oku") < 0.003, bizuteria, nawyki };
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
