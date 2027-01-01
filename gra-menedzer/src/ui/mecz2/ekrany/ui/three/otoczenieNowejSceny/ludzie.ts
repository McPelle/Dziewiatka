// KOPIA dla nowego meczu — powstaje z src/ui/three/otoczenieNowejSceny/ludzie.ts (public3d/mecz3d-nowy/narzedzia/wloz-do-gry.mjs). Zmieniaj źródło, nie ten plik.
// OTOCZENIE NOWEJ SCENY — ludzie poza boiskiem (ławki, sztab, służby, media, podający, gniazdowy) i wspólne dane meczu dla haka
// (index.ts). Moduły starej sceny podłączone bez kopii: realizm3d/lawkaMeczu3d, otoczenieMeczu (plan, sceneria3d, lawka),
// osoby3d, ubiorSztabu3d, ubior3d, engine/ludzieSwiata (trwałe osoby świata), engine/generatorUbioru (wierzch rezerwowego).
// Opis zasad i budżetu — nagłówek index.ts.
import { pora, oddechKroku, poraP, miejsce, zKrokami } from "../../../../silnik/obraz/szybkieWczytanie";
const kL0_ = miejsce(), kL1_ = miejsce(), kL2_ = miejsce(), kL3_ = miejsce(), kL4_ = miejsce(), kL5_ = miejsce(), kL6_ = miejsce(), kL7_ = miejsce(), kL8_ = miejsce(), kL9_ = miejsce(), kL10_ = miejsce(), kL11_ = miejsce();
import * as THREE from "three";
import type { KontekstOtoczenia, KontekstPostaci } from "../../../../../mecz3d/haki";
import { strojRezerwowegoMeczu } from "../../mecz3d/ubiorPostaci";
import type { Klub } from "../../../../../../engine/types";
import { szczebelPoziomu } from "../../../../../../engine/obsadaSedziowska";
import { oprawaMeczuLive } from "../../../../../../engine/realizmMeczu";
import { stadionNeutralny } from "../../../../../../engine/generatorPucharow/stadionFinalu";
import { dnaOsoby, dnaTla } from "../../../../../../engine/dna";
import { budowaTreneraKlubu, postacMeczu, postacSwiata } from "../../../../../../engine/budowaGra";
import { osobaSwiata, zapewnijLudziKlubu } from "../../../../../../engine/ludzieSwiata";
import { dnaTreneraKlubu } from "../../../../../../engine/generatorAkcji/trenerAI";
import { osobaSztabuMeczu } from "../../../../../../engine/generatorSztabu/sztabWGrze";
import { producentKlubu } from "../../../../../../engine/generatorReklamStroju/sponsorzyKlubu";
import { producentOdziezy, temperaturaOdczuwalna, wierzchRezerwowego, zasadaZnacznika, znacznikiMeczu, type Wierzch } from "../../../../../../engine/generatorUbioru";
import { dzisiaj } from "../../../../../../engine/dzien";
import { jestDerby } from "../../../../../../engine/derby";
import { HERBY } from "../../../../../../data/herby";
import { kluczHerbu } from "../../../../../Herb";
import { uriObrazka } from "../../../../../three/Konferencja3D";
import { dobierzStroje } from "../../../../../strojeDane";
import { ubiorOsoby, type RolaOsobyTla, type WarunkiOsoby } from "../../../../../ubiorOsob";
import { ulozSiedzace } from "../../../../../three/odziezSiedzaca";
import { receRezerwowego, type ReceLawki } from "../../../../../three/receNaLawce";
import { spodenkiSiedzacego } from "../../../../../three/strojGladki4k"; import { lodPostaci } from "../../../../../three/lodPostaci"; export { lodPostaci };
import { nalozWierzch, nalozWierzchKroki, rekawiczkiRezerwowego, strojUbioru, warunkiUbioru, zimaRezerwowego } from "../../../../../ubior3d";
import { budowaOsoby } from "../../../../../../engine/budowa";
import { dodajAkcesoriaSztabu, dodajCzapkeISzalik, opcjePostaciSztabu, ubierzSztab, ubierzSztabKroki, ubiorSztabuKlubu } from "../../../../../ubiorSztabu3d";
import { hasz } from "../../../../../../engine/generatorKibicow/los";
import { potezny } from "../../../../../../engine/budowa";
import { animuj, stworzPostac, stworzPostacKroki, wDloni, wyglad3D, type Postac, gestZgiety, naGlowie } from "../../../../../three/zawodnik3d";
import { parametryTwarzy } from "../../../../../three/twarzParametry";
import { podobni, ulozParami } from "../../../../../three/otoczenieNowejSceny/ulozParami";
import { haszOsoby, klatkaRig } from "../../../../../three/pilkarzModel";
import { wypalKsztaltLod } from "../../../../../three/lodKsztalt";
import { postacOsoby, postacOsobyKroki, postacZUbioru, postacZUbioruKroki } from "../../../../../three/osoby3d";
import { wypalKsztaltBlisko } from "../../../../../three/lodKsztalt";
import { zawolaj, zawolajKroki } from "../../../../silnik/obraz/szybkieWczytanie";
import { rzadSektora } from "../../../../../three/otoczenieMeczu/plotnaMlyna";
import { uniformyTlumu, uproscMaterialy } from "../../../../../three/stadion3d";
import { pogodaUbioruMeczu } from "../../../../../three/pogodaSwiatlo/plan";
import { schowajKrzeslaWiaty, siedziskaLawki, wyposazenieLawkiMeczu } from "../../../../../three/realizm3d/lawkaMeczu3d";
import { planOtoczeniaMeczu, miejscePodajacego, wierzchLawki, celRozgrzewki } from "../../../../../three/otoczenieMeczu";
import { aparatFoto, OBNIZENIE_KLECZACEGO, rekwizytyPrzyBoisku, rodzajStanowiska, stanowiskoFotoreportera, rekiFotoreportera, sluchawkiInterkomu, tablicaReczna } from "../../../../../three/otoczenieMeczu/sceneria3d";
import { sylwetkiOsob, type WpisSylwetki } from "../../../../../three/otoczenieMeczu/sylwetkiOsob";
import type { Obrys } from "../../../../../three/zasoby/naTrybunie";
import { krokMapySkory } from "../../../../../three/postac4k/skora4k";
import { akredytacjaMediowSluzb, akredytacjaOsoby, nosiAkredytacje, type Akredytacja, type RolaAkredytacji } from "../../../../../../engine/generatorUbioru/akredytacje";
import type { OprawaStadionu3D } from "../../../../../three/oprawaStadionu3d";
import { barwyKlubu } from "../../../../../../data/barwy";
import { BLIZEJ_KAMERY, planSprzetuRealizacji, ZA_KAMERA } from "../../../../../three/sprzetRealizacji3d";
import { OsobyPieczone, osobaSilnika, type DoPieczenia } from "../../../../silnik/obraz/pieczone";
import { poLudziach, tloTrwa } from "../../../../silnik/obraz/dobudowa";

type Sd = "dom" | "gosc";
/** 2.1.26 [stroje]: komplet rezerwowego na ławce — ten sam komplet z doboru co zawodnik tej drużyny na boisku (wzór z danych klubu:
 *  pasy, połówki, obręcze…), bramkarz w komplecie bramkarskim; spodenki i getry jak w 2D. Tester: scripts/osoby-stadion (G). */
export function kompletRezerwowego(stroje: { dom: { pole: KitLawki; br: KitLawki }; gosc: { pole: KitLawki; br: KitLawki } } | undefined, sd: Sd, br: boolean, zapas: KitLawki) {
  const kz = (br ? stroje?.[sd].br : stroje?.[sd].pole) ?? zapas;
  return { baza: kz.baza, dodatek: kz.dodatek, wzor: kz.wzor, wzorSvg: (kz as { wzorSvg?: string }).wzorSvg /* pełny wzór: ławka maluje komplet pierwsza */, wyglad: (kz as { wyglad?: unknown }).wyglad, spodenki: kz.spodenki ?? (br ? kz.baza : kz.dodatek), getry: kz.getry ?? kz.baza, ...(kz.kolnierz ? { kolnierz: kz.kolnierz } : {}) }; // 2.2.0: ławka maluje komplet pierwsza — bez kodu cała drużyna traciła swój kołnierz
}
type KitLawki = { baza: string; dodatek: string; wzor?: string; spodenki?: string; getry?: string; /** kod kołnierza kompletu */ kolnierz?: string };
/** 2.1.26 [postac] G39 (3): jak siedzi osoba na ławce — gotowe klipy siedzenia modelu (te same co szatnia i rozmowy): dłonie na
 *  udach („siedzi”), przedramiona na kolanach z dłońmi splecionymi między kolanami („sluchaSiedzi”), ręce skrzyżowane
 *  („siedziRekeSkrzyz”). Wybór stały z hasza osoby (DNA rezerwowego: id zawodnika) — bez losowania w meczu. */
type PozaLawki = "siedzi" | "sluchaSiedzi" | "siedziRekeSkrzyz";
const POZY_LAWKI: PozaLawki[] = ["siedzi", "siedzi", "sluchaSiedzi", "sluchaSiedzi", "siedziRekeSkrzyz"];
const pozaLawki = (id: string): PozaLawki => POZY_LAWKI[haszOsoby(`lawka|${id}`) % POZY_LAWKI.length];
export const herbKlubu = (k: Klub) => (k as { herbWlasny?: string }).herbWlasny ?? uriObrazka(HERBY[kluczHerbu(k) ?? ""]);
/** odległość od kamery, od której postać ławki / mediów rysowana jest jako sylwetka (jak Mecz3D: 45 m; niższa jakość — bliżej) */
const LOD_SYLWETKI = [25, 35, 45, 45];

/** Osoba poza boiskiem: indeks sylwetki (zawsze) i — na profilu pełnym — postać w LOD 2. */
interface Osoba { i: number; p?: Postac; siedzi?: boolean; /** 2.1.26 G39 (3): wariant siedzenia z DNA osoby (dłonie na udach, przedramiona na kolanach, ręce skrzyżowane) */ pozaS?: PozaLawki; /** rezerwowy w bluzie / kurtce / znaczniku (nalozWierzch — tylko siatki planu bliskiego) */ wierzch?: boolean; /** gdzie siedzący trzyma dłonie */ rece?: ReceLawki; sd?: Sd; idZaw?: string; akum: number; widoczna: boolean; dal: boolean;
  /** rozgrzewka (jak Mecz3D): siedzący rezerwowy ma stojącego „bliźniaka”, który truchta przy linii — siedzący wtedy znika */ rozgrzewa?: boolean; blizniak?: Osoba; nr?: number;
  /** bębniarz: pałki biją w takt dopingu */ bebni?: boolean;
  /** PK43: prowadzący doping gospodarzy na podeście */ prowadzi?: boolean; /** prowadzący doping gości przy ich sektorze */ prowadziGosci?: boolean;
  /** fotoreporter na stołku: po pozie ręce do aparatu na monopodzie */ foto?: boolean;
  /** wysokość stóp (podest gniazdowego) — animuj() modelu zeruje g.position.y, więc po każdej pozie wraca */ y0?: number;
  /** 2.1.26: imienna akredytacja na smyczy (UEFA, kadry — plan oprawy stadionu; jak Mecz3D) — karta z silnika po zbudowaniu postaci */ karta?: (roz: { napis: string; kolor: string; klucz?: string }) => Akredytacja }

/** Wspólne dane meczu dla otoczenia: kluby, stadion, widzowie, plan otoczenia wg szczebla, młyn gospodarzy. */
export function daneMeczu(k: KontekstOtoczenia) {
  const { s, m, stadion } = k, DL = k.boisko.dl, SZ = k.boisko.sz;
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId]; if (!kd || !kg) return null;
  const lekki = k.profil === "lekki";
  const idM = `${m.dom.klubId}-${m.gosc.klubId}`;
  const kdS = stadionNeutralny(m, kd, s.kluby) ?? kd;
  const widzowie = m.bezp?.widzowie ?? Math.round((kdS.pojemnosc ?? 0) * 0.5), pusto = widzowie <= 0;
  let derbyN: string | null = null; try { derbyN = jestDerby(s, m.dom.klubId, m.gosc.klubId); } catch { derbyN = null; }
  const derby = !!derbyN; // jak Mecz3D (Ustawienia3D.derby z MeczNaZywo: jestDerby)
  const uefa = /Liga (Mistrzów|Europy|Konferencji)/.test(m.puchar?.nazwa ?? "");
  let op: ReturnType<typeof oprawaMeczuLive>; try { op = oprawaMeczuLive(s, m); } catch { op = undefined; }
  const otoP = planOtoczeniaMeczu({ szczebel: szczebelPoziomu(s, m.poziom), op, widzowie, pojemnosc: kdS.pojemnosc ?? 0, plan: m.bezp?.plan, derby, puchar: !!m.puchar, sektorGosci: m.sektorGosci, lekka: lekki, wieczor: k.noc, klucz: idM });
  const obrysy = (stadion.userData.obrysy as Obrys[] | undefined) ?? [];
  /** młyn gospodarzy: trybuna za bramką (x < 0), inaczej trybuna naprzeciw kamery (N), inaczej największa — jak Mecz3D */
  const obrysMlyna = () => obrysy.find((b) => Math.abs(b.srX) > DL / 2 && b.srX < 0) ?? obrysy.find((b) => b.srZ < -SZ / 2) ?? obrysy[0];
  const sektorGosci = (m.sektorGosci ?? 0) > 0 || m.komentarz.some((c) => c.tekst.startsWith("🧱")); // stare zapisy: z komentarza
  return { kd, kg, kdS, idM, widzowie, pusto, derby, uefa, otoP, obrysMlyna, sektorGosci, herbDom: herbKlubu(kd), herbGosc: herbKlubu(kg), lekki, DL, SZ, /** liczba kamer realizacji (oprawa szczebla) — operatorzy przy sprzęcie */ kamery: op?.kamery ?? 0 };
}
export type DaneMeczu = NonNullable<ReturnType<typeof daneMeczu>>;

export interface LudzieOtoczenia {
  klatka: (dt: number, kam: THREE.Vector3, /** 2.1.26: kamera sceny (fov — plan szczegółu postaci) */ kamera?: THREE.Camera, /** miejsce piłki: kamery TV obracają się za grą */ pilka?: THREE.Vector3) => void;
  /** studio / tester: rozgrzewka rezerwowych od razu */ wymusRozgrzewke: () => void;
  /** kordon przy incydencie / zadymie: policja przed sektorem gości, stewardzi przed trybuną gospodarzy; null — powrót na miejsca */
  kordon: (cel: THREE.Vector3 | null, dt: number) => void;
  /** ręczna tabliczka zmian u kierownika drużyny (niższe ligi, jak Mecz3D: 5 s nad głową) */ tabliczka: (sd: Sd, schodzi: string, wchodzi: string) => void;
  /** wtargnięcie na murawę: trzech stewardów dobiega do intruza i wyprowadza go (jak Mecz3D); null — wracają na miejsca */ gonitwa: (cel: THREE.Vector3 | null, dt: number) => void;
  ustawJakosc: (j: number, lekka: boolean) => void;
  /** przed sprzątaniem: odpięte (schowane) postacie wracają do drzewa otoczenia, żeby zwolnić ich zasoby razem z nim */
  dopnijWszystko: () => void;
  /** 2.1.25 (start sceny porcjami): postacie z bliska budowane w krokach — ile jeszcze czeka (do tego czasu widać sylwetkę) */
  doZbudowania: () => number; /** po jednej osobie z rodzaju przed pierwszą klatką; następna osoba w krokach */ wzorce: () => boolean; wzorceKroki: () => Promise<boolean>; nastepnaKroki: () => Promise<boolean>;
  /** zbuduj kolejne postacie, aż minie `ms` milisekund (co najmniej jedną); Infinity — wszystkie */
  zbudujPostacie: (ms: number) => void;
  /** diagnostyka (window.__otoczenieNowejSceny): osoby, postacie, sylwetki, błędy budowy postaci */
  stan: () => { kam: number[]; dal: number; osoby: number; postacie: number; widocznePostacie: number; tylkoSylwetki: boolean; bledy: string[]; kroki: number[]; karty: { oprawa: boolean; plan: string | null; n: number; w: number; y: number } };
}

/** Ludzie poza boiskiem — dodaje do `root`. */
export function ludzieOtoczenia(k: KontekstOtoczenia, root: THREE.Object3D, d: DaneMeczu): LudzieOtoczenia {
  const { s, m, stadion } = k, { DL, SZ, kd, kg, kdS, idM, pusto, derby, uefa, otoP } = d;
  const lekki = d.lekki;
  const stroje = (() => { try { return dobierzStroje(kd, kg, m.moja === "gosc" ? "gosc" : "dom"); } catch { return undefined; } })();
  const kit = (sd: Sd) => stroje?.[sd].pole ?? { baza: sd === "dom" ? "#c8102e" : "#1d4ed8", dodatek: "#ffffff", wzor: "jednolity" as const, spodenki: undefined, getry: undefined };
  const prodKl: Record<Sd, string | undefined> = { dom: producentKlubu(s, kd), gosc: producentKlubu(s, kg) };
  const data = k.data ?? ( // k.data: data sceny z haka S4 (dataSceny = data studia zrzutów albo data gry)
    () => { try { return dzisiaj(s).data; } catch { return new Date(2026, 8, 12); } })();
  const pogoda = typeof k.pogoda === "string" ? k.pogoda : undefined;
  let temp: number | undefined; try { temp = pogodaUbioruMeczu(s, kdS, data, undefined, pogoda as never)?.temp; } catch { temp = undefined; }
  const mies = data.getMonth() + 1, zimno = pogoda === "snieg" || (temp != null ? temp < 4 : [11, 12, 1, 2, 3].includes(mies)), chlodno = (temp != null ? temp < 10 : [10, 4].includes(mies)) || pogoda === "deszcz";
  const opad = pogoda === "snieg" || pogoda === "deszcz" ? pogoda : null;
  const warUb = warunkiUbioru(temp != null ? { temp, opad } : undefined, uefa ? "UEFA" : m.poziom >= 5 ? "ZPN" : "PZPN", idM, { temp: zimno ? 2 : chlodno ? 8 : 16, opad });
  const wOs: WarunkiOsoby = { temp, opad, grupa: uefa ? "uefa" : otoP.grupa };
  try { zapewnijLudziKlubu(s, m.dom.klubId); zapewnijLudziKlubu(s, m.gosc.klubId); } catch { /* rejestr ludzi świata — osoby tła */ }

  // —— osoby: wpisy sylwetek + (pełny profil) postacie ——
  // postacie: w scenie tylko widoczne (z bliska) — schowana postać jest odpinana od sceny, więc scena nie liczy macierzy jej
  // szkieletu co klatkę (updateMatrixWorld nie patrzy na widoczność); mikser animacji i tak rusza tylko przy rysowaniu
  const rigi = new THREE.Group(); rigi.name = "otoczenie-postacie"; root.add(rigi);
  const wpisy: WpisSylwetki[] = [], osoby: Osoba[] = [], postacie: Osoba[] = [], bledyPostaci: string[] = [], fotoreporterzy: Osoba[] = [];
  // postacie (pełny profil) nie powstają od razu: kolejka budowana w krokach startu sceny (zbudujPostacie) — do tego czasu sylwetka
  const piecz: DoPieczenia[] = [];
  /** pełna postać dopiero, gdy kamera podejdzie: 70 osób na zapas zajmowało ok. 60 MB, a z kamery TV widać tylko upieczone */ const naZadanie: { os: Osoba; w: WpisSylwetki; p: () => Postac | undefined }[] = [];
  const kolejkaPostaci: { os: Osoba; w: WpisSylwetki; p: () => Postac | undefined }[] = [];
  const dodaj = (w: WpisSylwetki, p?: () => Postac | undefined, o: Partial<Osoba> = {}): Osoba => {
    const os: Osoba = { i: wpisy.length, akum: 0, widoczna: true, dal: false, ...(w.y ? { y0: w.y } : {}), ...o }; wpisy.push(w); osoby.push(os);
    if (os.siedzi && !os.foto && !os.pozaS) os.pozaS = pozaLawki(os.idZaw ?? `${idM}|${wpisy.length}`); if (os.siedzi && !os.foto && os.pozaS === "siedzi") os.rece ??= receRezerwowego(wpisy.length, 0, lekki); // 2.2.0: także sztab i służby — nikt nie trzyma dłoni w powietrzu
    if (p) { piecz.push({ i: os.i, w, p, o }); if (!lekki && !osobaSilnika(o, w)) (Math.hypot(w.x, w.z - SZ / 2 - 2) < 17 /* przy wyjściu drużyn */ ? kolejkaPostaci : naZadanie).push({ os, w, p }); }
    return os;
  };
  const kolUbioru = (rola: RolaOsobyTla, id: string, w: WarunkiOsoby) => { try { const u = ubiorOsoby(rola, id, w); return { gora: u.koszulka, dol: u.spodnie, nogi: u.spodnie }; } catch { return { gora: "#2b3038", dol: "#1d2536", nogi: "#1d2536" }; } };

  // ławki rezerwowych: fotele z generatora ubioru pod siedzącymi (jak Mecz3D), rezerwowi siedzą, trenerzy stoją w strefie technicznej
  const krzeslaWiaty = schowajKrzeslaWiaty(stadion), ROZ = krzeslaWiaty ? 0.62 : 0.85, zLaw = SZ / 2 + 2.6;
  const x0 = (sd: Sd) => (sd === "dom" ? -12 : 6);
  if (krzeslaWiaty) for (const sd of ["dom", "gosc"] as const) {
    const kl = s.kluby[m[sd].klubId]; if (!kl) continue;
    try { const wyp = wyposazenieLawkiMeczu(s, kl, { temp, uefa }); const g = siedziskaLawki(wyp, kl, 9, ROZ, x0(sd), SZ / 2 + 2.66); if (lekki) uproscMaterialy(g); root.add(g); } catch { /* bez siedzisk */ }
  }
  const lawka: Osoba[] = [];
  const Todcz = temperaturaOdczuwalna(warUb); // 2.2.0: czapki, rękawiczki, koce i długie spodnie na ławce
  const znak = (() => { const kd = kit("dom"), kg = kit("gosc"), st = stroje as { dom?: { br?: { baza: string } }; gosc?: { br?: { baza: string } }; sedzia?: { baza: string } } | undefined;
    const zn = znacznikiMeczu(strojUbioru(kd, prodKl.dom), strojUbioru(kg, prodKl.gosc), [st?.dom?.br?.baza, st?.gosc?.br?.baza, st?.sedzia?.baza].filter((x): x is string => !!x), warUb.organizator);
    const w = (sd: Sd): Wierzch => { const kt = kit(sd), zz = zasadaZnacznika({ ...warUb, poziom: s.kluby[m[sd].klubId]?.poziom }, m[sd].klubId, kt.dodatek ?? kt.baza);
      return { rodzaj: "znacznik", kolor: zn[sd], dodatek: "#ffffff", herb: false, dlugi: false, rekaw: zz.pod ? "dlugi" : "brak", pod: zz.pod, ...(prodKl[sd] ? { marka: prodKl[sd] } : {}) }; };
    return { dom: w("dom"), gosc: w("gosc") }; })();
  for (const sd of ["dom", "gosc"] as const) {
    const kl = s.kluby[m[sd].klubId], kt = kit(sd);
    m[sd].lawka.slice(0, 7).forEach((id, i) => {
      const z = s.zawodnicy[id];
      // 2.1.26 [stroje] (G9): rezerwowy bramkarz w komplecie bramkarskim (dotąd w koszulce z pola), a ubiór (długi rękaw, termo,
      // lajkry, getry, rękawiczki) z generatora ubioru — ta sama ścieżka co na boisku (ubiorPostaci.ubiorPostaciMeczu, bez zapisu w pamięci meczu)
      const br = z?.poz === "BR", kb = kompletRezerwowego(stroje, sd, br, kt), kz = kb;
      const kpu: KontekstPostaci = { id, sd: sd === "dom" ? 0 : 1, bramkarz: br, zawodnik: z, s, m, lekka: lekki, hala: false, pogoda, data, noc: !!k.noc, wieczor: false, kit: kb };
      let ub: ReturnType<typeof strojRezerwowegoMeczu>; try { ub = strojRezerwowegoMeczu(kpu); } catch { ub = undefined; }
      let wz: ReturnType<typeof wierzchRezerwowego> = null; try { wz = wierzchLawki(wierzchRezerwowego({ id, wiek: z?.wiek }, warUb, strojUbioru({ baza: kz.baza, dodatek: kz.dodatek, wzor: kz.wzor }, prodKl[sd])), otoP, id, temp ?? 12, [kz.baza, kz.dodatek ?? kz.baza]); } catch { wz = null; }
      const fab = zKrokami((wr = wz) => { const p = stworzPostac({ ...wyglad3D(z, { poziom: m.poziom }), ...(ub ? ub.opcje : {}), ...(rekawiczkiRezerwowego(id, Todcz) ? { rekawiczki: "#15171b" } : {}), koszulka: kb.baza, dodatek: kb.dodatek, spodenki: kb.spodenki, getry: kb.getry, wzor: kb.wzor as never, nr: z?.numer ?? 0, nazwisko: z?.nazwisko, seed: [...id].reduce((a, ch) => a + ch.charCodeAt(0) * 7, 0), model: true, lekka: lekki, lod: 2 });
          zawolaj(ub?.poBudowie, p);
          if (p.rig) { nalozWierzch(p.rig, wr && kl ? { ...wr, nazwa: kl.nazwa } : wr, lekki, kl ? herbKlubu(kl) : undefined, wr === wz); if (!lekki) zimaRezerwowego(p.rig, id, Todcz, { kolor: wz?.kolor ?? kb.baza, dodatek: wz?.dodatek ?? kb.dodatek }); } return p; }, async (wr = wz) => { const p = (await stworzPostacKroki({ ...wyglad3D(z, { poziom: m.poziom }), ...(ub ? ub.opcje : {}), ...(rekawiczkiRezerwowego(id, Todcz) ? { rekawiczki: "#15171b" } : {}), koszulka: kb.baza, dodatek: kb.dodatek, spodenki: kb.spodenki, getry: kb.getry, wzor: kb.wzor as never, nr: z?.numer ?? 0, nazwisko: z?.nazwisko, seed: [...id].reduce((a, ch) => a + ch.charCodeAt(0) * 7, 0), model: true, lekka: lekki, lod: 2 }));
          if (pora()) await oddechKroku(); (await zawolajKroki(ub?.poBudowie, p));
          if (pora()) await oddechKroku(); if (p.rig) { if (pora()) await oddechKroku(); (await nalozWierzchKroki(p.rig, wr && kl ? { ...wr, nazwa: kl.nazwa } : wr, lekki, kl ? herbKlubu(kl) : undefined, wr === wz)); if (pora()) await oddechKroku(); if (!lekki) zimaRezerwowego(p.rig, id, Todcz, { kolor: wz?.kolor ?? kb.baza, dodatek: wz?.dodatek ?? kb.dodatek }); } if (pora()) await oddechKroku(); return p; });
      const os = dodaj({ x: x0(sd) + i * ROZ, z: zLaw, ry: Math.PI, siedzi: true, gora: wz?.kolor ?? kt.baza, dol: kt.spodenki ?? kt.dodatek, nogi: kt.getry ?? kt.baza }, fab, { siedzi: true, sd, idZaw: id, ...(wz ? { wierzch: true } : {}), /* 2.2.0: klip „siedzi” i własne ułożenie rąk — na udach, kolanach, splecione, sąsiedzi różnie (receNaLawce) */ pozaS: "siedzi", rece: receRezerwowego(i, haszOsoby(`rece|${m[sd].klubId}`), lekki) });
      // rozgrzewka (otoczenieMeczu/plan: rozgrzewka.ile, odMin, miejsce) — stojący bliźniak, ukryty do startu rozgrzewki
      // 2.2.0: rozgrzewka ZAWSZE w znaczniku (jak stara scena Mecz3D: znacznikiMeczu + zasadaZnacznika — kolor inny niż obie drużyny, bramkarze
      // i sędziowie; w chłodzie na bluzie / kurtce). Dotąd bliźniak truchtał w kurtce z ławki albo w samej koszulce meczowej.
      if (!pusto && i < (otoP.rozgrzewka.ile ?? 0)) os.blizniak = dodaj({ x: x0(sd) + i * ROZ, z: zLaw + 0.6, ry: Math.PI, gora: znak[sd].kolor, dol: kt.spodenki ?? kt.dodatek, nogi: kt.getry ?? kt.baza }, zKrokami(() => { const zn = znak[sd], p = fab(zn.pod ? { ...zn, pod: { ...zn.pod, kolor: kb.baza } } : zn); /* bluza pod znacznikiem w kolorze koszulki (zasada gracza: rękaw spod koszulki jak koszulka) */ p.g.name = "rozgrzewka"; return p; }, async () => { const zn = znak[sd], p = (await fab.kroki(zn.pod ? { ...zn, pod: { ...zn.pod, kolor: kb.baza } } : zn)); /* bluza pod znacznikiem w kolorze koszulki (zasada gracza: rękaw spod koszulki jak koszulka) */ if (pora()) await oddechKroku(); p.g.name = "rozgrzewka"; if (pora()) await oddechKroku(); return p; }), { sd, idZaw: id, widoczna: false, nr: i + 1, wierzch: true });
      lawka.push(os);
    });
  }
  // ubiór sztabu (generator ubioru → ubiorSztabu3d): barwy klubu, pogoda i data meczu, regulamin ławki rozgrywek
  const opUbSztabu = { data, uefa, ...(temp != null ? { temp } : {}) };
  const odzSd = (sd: Sd) => { const kl = s.kluby[m[sd].klubId]; return kl ? { marka: prodKl[sd], herb: herbKlubu(kl), nazwa: kl.nazwa } : undefined; };
  const ubiorSztabuSd = (sd: Sd, rola: Parameters<typeof ubiorSztabuKlubu>[2], osobaId: string) => { const kl = s.kluby[m[sd].klubId]; try { return kl ? ubiorSztabuKlubu(s, kl, rola, osobaId, { ...opUbSztabu, ...(stroje ? { mecz: { stroj: stroje[sd].pole, zawodnicy: [stroje.dom.pole.baza, stroje.gosc.pole.baza, stroje.dom.br.baza, stroje.gosc.br.baza], sedziowie: [stroje.sedzia.baza] } } : {}) }) : undefined; } catch { return undefined; } };
  const kolSztabu = (ub: ReturnType<typeof ubiorSztabuSd>) => { if (!ub) return { gora: "#1d2536", dol: "#1d2536", nogi: "#1d2536" }; const o = opcjePostaciSztabu(ub); return { gora: o.koszulka, dol: o.spodenki, nogi: o.spodenki }; };
  // 2.2.0: sylwetka z osoby (wiek, wzrost, waga z DNA) — dotąd lekarz i fizjoterapeuta mieli to samo ciało
  const budowaSd = (kId: string, rola: Parameters<typeof osobaSztabuMeczu>[2], zapas: string) => { try { const o = osobaSztabuMeczu(s, kId, rola); return { budowa: budowaOsoby({ id: o?.id ?? zapas, dna: o?.dna ?? dnaOsoby("sztab", zapas) }, rola === "fizjo" || rola === "asystent" ? "trener" : "sztab", { wiek: o?.wiek ?? 45, plec: o?.plec === "K" ? "k" : "m" }) }; } catch { return {}; } };
  // osoba na karcie akredytacji (jak Mecz3D: trener klubu / menedżer gracza, kierownik i asystent ze sztabu w grze)
  const osobaKarty = (sd: Sd, rola: RolaAkredytacji) => { const kId = m[sd].klubId, kl = s.kluby[kId];
    if (rola === "trener") return kId === s.mojKlub && !s.karieraZawodnika ? { id: "trener-moj", nazwisko: s.trener } : { id: `trener-${kId}`, imie: kl?.trenerImie, nazwisko: kl?.trenerNazwisko };
    const o = osobaSztabuMeczu(s, kId, rola === "kierownik" ? "kierownik" : "asystent"); return { id: o?.id ?? `sztab-${kId}-${rola}`, imie: o?.imie, nazwisko: o?.nazwisko }; };
  for (const sd of ["dom", "gosc"] as const) { // trenerzy (DNA trenera klubu / menedżera gracza)
    const kTr = m[sd].klubId, idT = kTr === s.mojKlub ? "trener-moj" : `trener-${kTr}`, ubT = ubiorSztabuSd(sd, "trener", idT);
    dodaj({ x: sd === "dom" ? -9 : 9, z: SZ / 2 + 1.2, ry: Math.PI, ...kolSztabu(ubT) }, zKrokami(() => {
      const t = stworzPostac({ dna: dnaTreneraKlubu(s, kTr), budowa: kTr !== s.mojKlub && s.kluby[kTr] ? budowaTreneraKlubu(s.kluby[kTr]) : undefined, rola: "trener", osoba: idT, koszulka: "#1d2536", spodenki: "#1d2536", getry: "#1d2536", nr: 0, seed: sd === "dom" ? 21 : 44, model: true, cywil: true, lekka: lekki, lod: 2, ...(ubT ? opcjePostaciSztabu(ubT, odzSd(sd)) : {}) });
      if (ubT) { ubierzSztab(t, ubT, { ...odzSd(sd), lekka: false, mroz: Todcz < 1 }); dodajAkcesoriaSztabu(t, ubT); dodajCzapkeISzalik(t, ubT); } return t; }, async () => {
      const t = (await stworzPostacKroki({ dna: dnaTreneraKlubu(s, kTr), budowa: kTr !== s.mojKlub && s.kluby[kTr] ? budowaTreneraKlubu(s.kluby[kTr]) : undefined, rola: "trener", osoba: idT, koszulka: "#1d2536", spodenki: "#1d2536", getry: "#1d2536", nr: 0, seed: sd === "dom" ? 21 : 44, model: true, cywil: true, lekka: lekki, lod: 2, ...(ubT ? opcjePostaciSztabu(ubT, odzSd(sd)) : {}) }));
      if (pora()) await oddechKroku(); if (ubT) { if (pora()) await oddechKroku(); (await ubierzSztabKroki(t, ubT, { ...odzSd(sd), lekka: false, mroz: Todcz < 1 })); if (pora()) await oddechKroku(); dodajAkcesoriaSztabu(t, ubT); if (pora()) await oddechKroku(); dodajCzapkeISzalik(t, ubT); } if (pora()) await oddechKroku(); return t; }), { sd, karta: (roz) => akredytacjaOsoby({ ...osobaKarty(sd, "trener"), rola: "trener" }, roz) });
  }
  const kierownicy: Partial<Record<Sd, Osoba>> = {}, tabR = tablicaReczna(); let tabT = 0, tabO: Osoba | undefined; root.add(tabR.obj);
  for (const sd of ["dom", "gosc"] as const) { // służba medyczna na skraju ławki, kierownik i asystent przy ławce (jak Mecz3D: nie na lekkiej)
    const klubId = m[sd].klubId;
    (["fizjoterapeuta", "lekarz"] as const).forEach((rola, i) => {
      const id = `${rola === "lekarz" ? "lekarz" : "fizjo"}-${klubId}`, ub = ubiorSztabuSd(sd, rola, id);
      dodaj({ x: x0(sd) + (7 + i) * ROZ, z: zLaw, ry: Math.PI, siedzi: true, ...kolSztabu(ub) }, zKrokami(() => {
        const p = stworzPostac({ dna: osobaSztabuMeczu(s, klubId, rola === "lekarz" ? "lekarz" : "fizjo")?.dna ?? dnaOsoby("sztab", id), ...budowaSd(klubId, rola === "lekarz" ? "lekarz" : "fizjo", id), rola: "sztab", osoba: id, koszulka: "#1f8f4a", spodenki: "#1d2536", getry: "#1d2536", nr: 0, seed: 33 + i + (sd === "dom" ? 0 : 7), model: true, cywil: true, lekka: lekki, lod: 2, ...(ub ? opcjePostaciSztabu(ub, odzSd(sd)) : {}) });
        if (ub) { ubierzSztab(p, ub, { ...odzSd(sd), lekka: false, mroz: Todcz < 2, koc: Todcz < -2 }); dodajAkcesoriaSztabu(p, ub); dodajCzapkeISzalik(p, ub); } return p; }, async () => {
        const p = (await stworzPostacKroki({ dna: osobaSztabuMeczu(s, klubId, rola === "lekarz" ? "lekarz" : "fizjo")?.dna ?? dnaOsoby("sztab", id), ...budowaSd(klubId, rola === "lekarz" ? "lekarz" : "fizjo", id), rola: "sztab", osoba: id, koszulka: "#1f8f4a", spodenki: "#1d2536", getry: "#1d2536", nr: 0, seed: 33 + i + (sd === "dom" ? 0 : 7), model: true, cywil: true, lekka: lekki, lod: 2, ...(ub ? opcjePostaciSztabu(ub, odzSd(sd)) : {}) }));
        if (pora()) await oddechKroku(); if (ub) { if (pora()) await oddechKroku(); (await ubierzSztabKroki(p, ub, { ...odzSd(sd), lekka: false, mroz: Todcz < 2, koc: Todcz < -2 })); if (pora()) await oddechKroku(); dodajAkcesoriaSztabu(p, ub); if (pora()) await oddechKroku(); dodajCzapkeISzalik(p, ub); } if (pora()) await oddechKroku(); return p; }), { siedzi: true, sd, karta: (roz) => { const os = osobaSztabuMeczu(s, klubId, rola === "lekarz" ? "lekarz" : "fizjo"); return akredytacjaOsoby({ id: os?.id ?? `${rola}-${klubId}`, imie: os?.imie, nazwisko: os?.nazwisko, rola }, roz); } });
    });
    for (let i = 0; i < 2; i++) {
      const rola = i ? "asystent" : "kierownik", ub = ubiorSztabuSd(sd, rola, `sztab-${klubId}-${i}`);
      const osSz = dodaj({ x: sd === "dom" ? -14.9 + i * 0.95 : 13.2 + i * 0.95, z: SZ / 2 + 2.0, ry: Math.PI, ...kolSztabu(ub) }, zKrokami(() => {
        const p = stworzPostac({ dna: osobaSztabuMeczu(s, klubId, rola)?.dna ?? dnaOsoby("sztab", `${klubId}-${rola}`), ...budowaSd(klubId, rola, `sztab-${klubId}-${i}`), rola: "sztab", osoba: `sztab-${klubId}-${i}`, koszulka: i ? "#2b3448" : "#3a3f47", spodenki: "#1d2536", getry: "#1d2536", nr: 0, seed: 1500 + i + (sd === "dom" ? 0 : 9), model: true, cywil: true, lekka: lekki, lod: 2, ...(ub ? opcjePostaciSztabu(ub, odzSd(sd)) : {}) });
        if (ub) { ubierzSztab(p, ub, { ...odzSd(sd), lekka: false, mroz: Todcz < -1 }); dodajAkcesoriaSztabu(p, ub); dodajCzapkeISzalik(p, ub); } return p; }, async () => {
        const p = (await stworzPostacKroki({ dna: osobaSztabuMeczu(s, klubId, rola)?.dna ?? dnaOsoby("sztab", `${klubId}-${rola}`), ...budowaSd(klubId, rola, `sztab-${klubId}-${i}`), rola: "sztab", osoba: `sztab-${klubId}-${i}`, koszulka: i ? "#2b3448" : "#3a3f47", spodenki: "#1d2536", getry: "#1d2536", nr: 0, seed: 1500 + i + (sd === "dom" ? 0 : 9), model: true, cywil: true, lekka: lekki, lod: 2, ...(ub ? opcjePostaciSztabu(ub, odzSd(sd)) : {}) }));
        if (pora()) await oddechKroku(); if (ub) { if (pora()) await oddechKroku(); (await ubierzSztabKroki(p, ub, { ...odzSd(sd), lekka: false, mroz: Todcz < -1 })); if (pora()) await oddechKroku(); dodajAkcesoriaSztabu(p, ub); if (pora()) await oddechKroku(); dodajCzapkeISzalik(p, ub); } if (pora()) await oddechKroku(); return p; }), { sd, ...(nosiAkredytacje(rola, { organizator: "UEFA" }) ? { karta: (roz: Parameters<NonNullable<Osoba["karta"]>>[0]) => akredytacjaOsoby({ ...osobaKarty(sd, rola), rola }, roz) } : {}) }); if (!i) kierownicy[sd] = osSz;
    }
  }

  // służby: stewardzi parami wzdłuż czterech stron boiska (kierownik ochrony i stewardzi z etatu klubu — trwałe osoby)
  const stewardzi: { o: Osoba; baza: THREE.Vector3; ry: number }[] = [];
  const ileSt = otoP.sluzby.ile;
  const obsada = Array.from({ length: ileSt }, (_, i) => postacSwiata(s, m.dom.klubId, i === 0 ? "kierownikOchrony" : "steward", i === 0 ? 0 : i - 1, { rola: "porzadkowy", kontekst: m.dom.klubId, nr: i, osoba: `steward-${m.dom.klubId}-${i}` }));
  const kolejnosc = (() => { try { const t = obsada.map((o) => parametryTwarzy({ dna: o.dna, seed: o.osoba, rola: "steward" })); return ulozParami(ileSt, (a, b) => podobni(t[a], t[b])); } catch { return obsada.map((_, i) => i); } })(); // para obok siebie nie wygląda jak bliźniacy
  for (let i = 0; i < ileSt; i++) {
    const os = obsada[kolejnosc[i]];
    const para = i >> 1, strona = para % 4, nPar = Math.max(1, Math.ceil(ileSt / 2) / 4), obok = (i & 1) * 1.2; let x = 0, z = 0, ry = 0;
    if (strona < 2) { x = -DL / 2 + 6 + ((para >> 2) / nPar) * (DL - 12) + obok; z = (strona ? -1 : 1) * (SZ / 2 + 5.2); ry = strona ? Math.PI : 0; }
    else { z = -SZ / 2 + 6 + ((para >> 2) / nPar) * (SZ - 12) + obok; x = (strona === 2 ? -1 : 1) * (DL / 2 + 5.5); ry = strona === 2 ? -Math.PI / 2 : Math.PI / 2; }
    const idS = os.osoba ?? `steward-${m.dom.klubId}-${i}`, wS = { ...wOs, kamizelka: otoP.sluzby.kolory[i % 2] } as WarunkiOsoby;
    // pełny profil: z bliska postać (głowa, twarz, kamizelka z ubioru osoby — jak Mecz3D), z daleka sylwetka; lekki — sama sylwetka
    const o = dodaj({ x, z, ry, ...kolUbioru(otoP.sluzby.rodzaj, idS, wS) }, zKrokami(() => postacOsoby(otoP.sluzby.rodzaj, idS, wS, { dna: os.dna, budowa: os.budowa, seed: 300 + kolejnosc[i], lekka: lekki, lod: 2 } as never, false), async () => (await postacOsobyKroki(otoP.sluzby.rodzaj, idS, wS, { dna: os.dna, budowa: os.budowa, seed: 300 + kolejnosc[i], lekka: lekki, lod: 2 } as never, false))), { karta: (roz) => akredytacjaMediowSluzb(idS, "steward", roz) });
    stewardzi.push({ o, baza: new THREE.Vector3(x, 0, z), ry });
  }
  // PK35: gdzie naprawdę siedzą goście (sektor w stadionie 3D) — tam stoi policja i prowadzący gości
  const rzG = !pusto && d.sektorGosci && !m.zgodaMecz ? rzadSektora(stadion, true, DL, SZ) : null;
  const policja: { o: Osoba; baza: THREE.Vector3; ry: number }[] = [];
  for (let i = 0; i < otoP.policja.ile; i++) { // policjanci z komendy miasta gospodarza — stali, reszta oddziału — osoby tła
    const swP = postacSwiata(s, m.dom.klubId, "policjant", i, { rola: "policja", kontekst: idM, nr: i, osoba: `policja-${idM}-${i}` }), os = swP.trwala ? swP : postacMeczu(s, m.dom.klubId, "policjant", i); // LMC1: cały oddział z miasta gospodarza stały
    let x = DL / 2 - 4 - (i % 6) * 1.1, z = -SZ / 2 - 5.2 - Math.floor(i / 6) * 1.1, ryP = Math.PI;
    if (rzG) { const wRzedzie = Math.max(2, Math.floor((rzG.do - rzG.od - 5) / 1.15)), q = i % wRzedzie, t = (rzG.od + rzG.do) / 2 + (q % 2 ? -1 : 1) * (2.4 + (q >> 1) * 1.15), wys = rzG.linia - 1.5 - Math.floor(i / wRzedzie) * 0.95; [x, z] = rzG.osX ? [rzG.zn * wys, t] : [t, rzG.zn * wys]; ryP = rzG.osX ? (rzG.zn * Math.PI) / 2 : rzG.zn > 0 ? 0 : Math.PI; }
    const hP = hasz(`kordon|${idM}|${i}`), uP = (k: number) => ((hP >>> k) & 255) / 255; ryP += uP(0) < 0.16 ? Math.PI + (uP(8) - 0.5) * 0.5 /* patrzy na boisko */ : uP(0) < 0.36 ? (uP(8) < 0.5 ? -1 : 1) * (0.7 + uP(16) * 0.4) /* ku sąsiadowi */ : (uP(8) - 0.5) * 0.45; x += (uP(16) - 0.5) * 0.22; z += (uP(4) - 0.5) * 0.22; const postawa = (["rekeZaPlecami", "stoi", "rekeSkrzyz", "rekeNaBiodrach", "stoi"] as const)[Math.floor(uP(20) * 4.99)] // szpaler wzdłuż płotu sektora gości, twarzą do niego, po obu stronach podestu
    const idP = os.osoba ?? `policja-${idM}-${i}`, wP = { ...wOs, tarcze: otoP.policja.tarcze } as WarunkiOsoby;
    // 2.2.0: z bliska postać w pełnym rynsztunku (rynsztunek3d), z daleka sylwetka
    policja.push({ o: dodaj({ x, z, ry: ryP, ...kolUbioru("policjant", idP, wP) }, zKrokami(() => { const p = postacOsoby("policjant", idP, wP, { dna: os.dna, budowa: os.budowa, seed: 500 + i, lekka: lekki, lod: 2 } as never, false);
      p.g.userData.postawa = postawa; return p; }, async () => { const p = (await postacOsobyKroki("policjant", idP, wP, { dna: os.dna, budowa: os.budowa, seed: 500 + i, lekka: lekki, lod: 2 } as never, false));
      if (pora()) await oddechKroku(); p.g.userData.postawa = postawa; if (pora()) await oddechKroku(); return p; }), { karta: (roz) => akredytacjaMediowSluzb(idP, "policja", roz) }), baza: new THREE.Vector3(x, 0, z), ry: ryP });
  }
  for (let i = 0; i < otoP.ratownicy; i++) { const x = (i % 2 ? 1 : -1) * (DL / 2 + 3.2), z = (i < 2 ? 1 : -1) * (SZ / 2 + 3.4); dodaj({ x, z, ry: Math.atan2(-x, -z), ...kolUbioru("ratownik", `ratownik-${m.dom.klubId}-${i}`, wOs) }, zKrokami(() => postacOsoby("ratownik", `ratownik-${m.dom.klubId}-${i}`, wOs, { dna: postacMeczu(s, m.dom.klubId, "ratownik", i).dna, seed: 600 + i, lekka: lekki, lod: 2 } as never, false), async () => (await postacOsobyKroki("ratownik", `ratownik-${m.dom.klubId}-${i}`, wOs, { dna: postacMeczu(s, m.dom.klubId, "ratownik", i).dna, seed: 600 + i, lekka: lekki, lod: 2 } as never, false))), { karta: (roz) => akredytacjaMediowSluzb(`ratownik-${m.dom.klubId}-${i}`, "ratownik", roz) }); } // 2.2.0: z bliska postać
  // fotoreporterzy za bramkami (fotoreporter lokalnej gazety — ta sama osoba co sezon), podający piłki wg szczebla
  for (const sx of [-1, 1]) for (let i = 0; i < otoP.foto.naBramke; i++) {
    const fr0 = sx === -1 && i === 0 ? osobaSwiata(s, m.dom.klubId, "fotoreporter", 0) : undefined, frM = postacMeczu(s, m.dom.klubId, "fotoreporter", (sx > 0 ? 10 : 0) + i), fr = fr0 ?? { id: frM.osoba, dna: frM.dna }, id = fr.id;
    const wF = { ...wOs, amator: otoP.foto.amator || !otoP.foto.napis } as WarunkiOsoby;
    const z = (i % 2 ? 1 : -1) * (6 + Math.floor(i / 2) * 10.5); // drugi za stojakiem z piłkami (z = 9) i za kamerą telewizyjną (z ≈ 12)
    // zawodowy fotoreporter siedzi na stołku za linią końcową z teleobiektywem na monopodzie (sceneria3d: stanowiskoFotoreportera);
    // amator (działacz z telefonem) stoi z telefonem w dłoni
    const zaw = !otoP.foto.amator, st = rodzajStanowiska(i + (sx > 0 ? 2 : 0), haszOsoby(idM)), skret = ((haszOsoby(`${id}|skret`) % 1000) / 1000 - 0.5) * 0.5; // 2.2.0: skrót to liczba całkowita — bez dzielenia fotoreporter patrzył w dowolną stronę, także w trybuny // każdy celuje trochę gdzie indziej
    dodaj({ x: sx * (DL / 2 + 2.4), z, ry: (sx > 0 ? -Math.PI / 2 : Math.PI / 2) + (zaw ? skret : 0), siedzi: zaw, ...kolUbioru("fotoreporter", id, wF) }, zKrokami(() => {
      const p = postacOsoby("fotoreporter", id, wF, { dna: fr.dna, seed: 1100 + i * 7 + sx, lekka: lekki, lod: 2 } as never, false);
      if (zaw) stanowiskoFotoreportera(p, st); else wDloni(p, 0, aparatFoto(true), 0.05); return p; }, async () => {
      const p = (await postacOsobyKroki("fotoreporter", id, wF, { dna: fr.dna, seed: 1100 + i * 7 + sx, lekka: lekki, lod: 2 } as never, false));
      if (pora()) await oddechKroku(); if (zaw) stanowiskoFotoreportera(p, st); else wDloni(p, 0, aparatFoto(true), 0.05); if (pora()) await oddechKroku(); return p; }), { ...(zaw ? { siedzi: true, foto: true, ...(st === "kleczy" ? { y0: -OBNIZENIE_KLECZACEGO } : {}) } : {}), karta: (roz) => akredytacjaMediowSluzb(id, "fotoreporter", roz) });
  }
  // sesja 7 (26.12): operatorzy kamer — za każdą kamerą na statywie stoi człowiek (sprzęt: ubiorStadionuMeczu → ten sam plan
  // planSprzetuRealizacji z liczbą kamer szczebla; dotąd statywy przy boisku stały puste). Kamera patrzy lokalnie ku −z, operator
  // ok. 1 m za nią (lokalne +z), twarzą w stronę obiektywu; na rusztowaniu streamu — na pomoście.
  // Kamera obraca się za piłką, operator trzyma drążki, patrzy w wizjer i przestawia się razem z nią; trzy sposoby pracy (MODEL).
  const operatorzy: { os: Osoba; x: number; z: number; rotY: number; kat: number; nr: number; i: number }[] = [];
  try { // także mecz bez widzów (kara) — realizacja i tak jest
    planSprzetuRealizacji(d.kamery, DL, SZ).kamery.forEach((kq, i) => {
      const opM = postacMeczu(s, m.dom.klubId, "operator", i), id = opM.osoba, sn = Math.sin(kq.rotY), cs = Math.cos(kq.rotY), y = kq.rodzaj === "rusztowanie" ? kq.y + 0.05 : 0;
      const os = dodaj({ x: kq.x + sn * ZA_KAMERA, z: kq.z + cs * ZA_KAMERA, ry: kq.rotY + Math.PI, ...(y ? { y } : {}), ...kolUbioru("operator", id, wOs) },
        zKrokami(() => { const p = postacOsoby("operator", id, wOs, { dna: opM.dna, budowa: opM.budowa, seed: 1500 + i * 5, lekka: lekki, lod: 2 } as never, false); naGlowie(p, sluchawkiInterkomu()); return p; }, async () => { const p = (await postacOsobyKroki("operator", id, wOs, { dna: opM.dna, budowa: opM.budowa, seed: 1500 + i * 5, lekka: lekki, lod: 2 } as never, false)); if (pora()) await oddechKroku(); naGlowie(p, sluchawkiInterkomu()); if (pora()) await oddechKroku(); return p; })); operatorzy.push({ os, x: kq.x, z: kq.z, rotY: kq.rotY, kat: kq.rotY, nr: (i + Math.floor(haszOsoby(idM) * 97)) % 3, i });
    });
  } catch { /* bez operatorów */ }
  const barwyDom = [kit("dom").baza, kit("dom").dodatek] as [string, string];
  // 2.1.26 [stroje] (G10): komplet treningowy podającego z logo producenta strojów gospodarzy (ten sam co na bluzach i kurtkach)
  const markaDom = (() => { try { return producentOdziezy(strojUbioru({ baza: barwyDom[0], dodatek: barwyDom[1] }, prodKl.dom)); } catch { return undefined; } })();
  for (let i = 0; i < otoP.podajacy.ile; i++) {
    const dzial = otoP.podajacy.kto === "dzialacz", pdM = postacMeczu(s, m.dom.klubId, dzial ? "dzialacz" : "podajacy", i), id = pdM.osoba;
    const ubP = (() => { try { const u = ubiorOsoby(dzial ? "dzialacz" : "podajacy", id, { ...wOs, barwy: barwyDom, marka: markaDom }); u.skala = otoP.podajacy.skala; return u; } catch { return undefined; } })();
    const [px, pz, ry] = miejscePodajacego(otoP, i, DL, SZ);
    dodaj({ x: px, z: pz, ry, skala: otoP.podajacy.skala, gora: ubP?.koszulka ?? barwyDom[0], dol: ubP?.spodnie ?? "#1d2536", nogi: ubP?.spodnie ?? "#1d2536" }, ubP ? zKrokami(() => {
      const p = postacZUbioru(ubP, { dna: pdM.dna, osoba: id, seed: 1300 + i, lekka: lekki, lod: 2 } as never, false);
      const zap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), new THREE.MeshLambertMaterial({ color: pogoda === "snieg" ? 0xff7a1a : 0xf2f2f2 })); wDloni(p, 1, zap, 0.05); return p; }, async () => {
      const p = (await postacZUbioruKroki(ubP, { dna: pdM.dna, osoba: id, seed: 1300 + i, lekka: lekki, lod: 2 } as never, false));
      if (pora()) await oddechKroku(); const zap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 14, 10), new THREE.MeshLambertMaterial({ color: pogoda === "snieg" ? 0xff7a1a : 0xf2f2f2 })); if (pora()) await oddechKroku(); wDloni(p, 1, zap, 0.05); if (pora()) await oddechKroku(); return p; }) : undefined);
  }
  // gniazdowy (prowadzący doping) na podeście przodem do młyna — ten sam co sezon (ludzieSwiata), tylko pełny profil
  if (!lekki && !pusto && (m.kultura?.dom.gniazdowy || derby)) {
    const pod = podestGniazdowego(); pod.position.set(-DL / 2 - 5.2, 0, 0); root.add(pod);
    const gD = prowadzacyOs(s, m.dom.klubId, { rola: "kibic", kontekst: m.dom.klubId, nr: 0, osoba: `gniazdowy-${m.dom.klubId}` }), idG = gD.osoba ?? `gniazdowy-${m.dom.klubId}`;
    const wG = { ...wOs, barwy: barwyDom }, sprzet = sprzetProwadzacego(d.kd.poziom, m.dom.klubId);
    dodaj({ x: -DL / 2 - 5.2, y: 0.8, z: 0, ry: -Math.PI / 2, ...kolUbioru("gniazdowy", idG, wG) }, zKrokami(() => zeSprzetem(postacOsoby("gniazdowy", idG, wG, { dna: gD.dna, budowa: gD.budowa, twarzOs: gD.twarzOs, seed: 401, lekka: lekki, lod: 2 } as never), sprzet), async () => zeSprzetem((await postacOsobyKroki("gniazdowy", idG, wG, { dna: gD.dna, budowa: gD.budowa, twarzOs: gD.twarzOs, seed: 401, lekka: lekki, lod: 2 } as never)), sprzet)), { prowadzi: true });
    if (sprzet === "mikrofon") for (const sz of [-1, 1]) { const gl = kolumna(); gl.position.set(-DL / 2 - 5.3, 0, sz * 1.0); gl.rotation.y = -Math.PI / 2; root.add(gl); } // nagłośnienie młyna obok podestu
    // bębniarze po obu stronach podestu, przodem do młyna (2.2.0; bęben na pasie, pałki w dłoniach)
    for (const sz of [-1, 1]) { const idB = `bebniarz-${m.dom.klubId}-${sz}`; dodaj({ x: -DL / 2 - 5.1, z: sz * 2.1, ry: -Math.PI / 2, ...kolUbioru("gniazdowy", idB, wG) }, zKrokami(() => { const p = postacOsoby("kibic", idB, wG, { dna: postacMeczu(s, m.dom.klubId, "bebniarz", sz > 0 ? 1 : 0).dna, seed: 410 + sz, lekka: lekki, lod: 2 } as never, false); const b = beben(barwyDom); b.position.set(0, 1.02, 0.36); p.g.add(b); zPalkami(p); return p; }, async () => { const p = (await postacOsobyKroki("kibic", idB, wG, { dna: postacMeczu(s, m.dom.klubId, "bebniarz", sz > 0 ? 1 : 0).dna, seed: 410 + sz, lekka: lekki, lod: 2 } as never, false)); if (pora()) await oddechKroku(); const b = beben(barwyDom); if (pora()) await oddechKroku(); b.position.set(0, 1.02, 0.36); if (pora()) await oddechKroku(); p.g.add(b); if (pora()) await oddechKroku(); zPalkami(p); if (pora()) await oddechKroku(); return p; }), { bebni: true }); }
  }
  // mecz zgody: doping prowadzą dwaj prowadzący, każdy na swoim podeście (WZÓR: legionisci.com/news/106401, mecz przyjaźni Zagłębie Sosnowiec – Legia)
  if (!lekki && !pusto && m.zgodaMecz) { const pod = podestGniazdowego(); pod.position.set(-DL / 2 - 5.2, 0, 4.6); root.add(pod); const g2 = prowadzacyOs(s, m.gosc.klubId, { rola: "kibic", kontekst: m.gosc.klubId, nr: 0, osoba: `gniazdowy-${m.gosc.klubId}` }), id2 = g2.osoba ?? `gniazdowy-${m.gosc.klubId}`, w2 = { ...wOs, barwy: barwyKlubu(s.kluby[m.gosc.klubId].nazwa) };
    dodaj({ x: -DL / 2 - 5.2, y: 0.8, z: 4.6, ry: -Math.PI / 2, ...kolUbioru("gniazdowy", id2, w2) }, zKrokami(() => zeSprzetem(postacOsoby("gniazdowy", id2, w2, { dna: g2.dna, budowa: g2.budowa, twarzOs: g2.twarzOs, seed: 403, lekka: lekki, lod: 2 } as never), sprzetProwadzacego(Math.max(3, d.kg.poziom), m.gosc.klubId)), async () => zeSprzetem((await postacOsobyKroki("gniazdowy", id2, w2, { dna: g2.dna, budowa: g2.budowa, twarzOs: g2.twarzOs, seed: 403, lekka: lekki, lod: 2 } as never)), sprzetProwadzacego(Math.max(3, d.kg.poziom), m.gosc.klubId))), { prowadzi: true }); }
  if (!lekki && !pusto && d.sektorGosci && !m.zgodaMecz && m.kultura?.gosc.gniazdowy) { // gniazdowy gości przy klatce (jak Mecz3D), przodem do swoich
    const gG = prowadzacyOs(s, m.gosc.klubId, { rola: "kibic", kontekst: m.gosc.klubId, nr: 0, osoba: `gniazdowy-${m.gosc.klubId}` }), idG = gG.osoba ?? `gniazdowy-${m.gosc.klubId}`, wG = { ...wOs, barwy: [kit("gosc").baza, kit("gosc").dodatek] as [string, string] };
    // stoi tam, gdzie naprawdę siedzą goście: na podeście przed środkiem ich płotu (dawniej zawsze przy trybunie bocznej)
    const rz = rzG, sr = rz ? (rz.od + rz.do) / 2 : 0, od = rz ? rz.zn * (rz.linia - 1.9) : 0, gdzie = rz ? { x: rz.osX ? od : sr, y: 0.8, z: rz.osX ? sr : od, ry: rz.osX ? (rz.zn * Math.PI) / 2 : rz.zn > 0 ? 0 : Math.PI } : { x: DL / 2 - 7, z: -SZ / 2 - 4.4, ry: Math.PI };
    if (rz) { const pod = podestGniazdowego(); pod.position.set(gdzie.x, 0, gdzie.z); pod.rotation.y = gdzie.ry + Math.PI / 2; root.add(pod); }
    dodaj({ ...gdzie, ...kolUbioru("gniazdowy", idG, wG) }, zKrokami(() => zeSprzetem(postacOsoby("gniazdowy", idG, wG, { dna: gG.dna, budowa: gG.budowa, twarzOs: gG.twarzOs, seed: 402, lekka: lekki, lod: 2 } as never), sprzetProwadzacego(Math.max(3, d.kg.poziom), m.gosc.klubId)), async () => zeSprzetem((await postacOsobyKroki("gniazdowy", idG, wG, { dna: gG.dna, budowa: gG.budowa, twarzOs: gG.twarzOs, seed: 402, lekka: lekki, lod: 2 } as never)), sprzetProwadzacego(Math.max(3, d.kg.poziom), m.gosc.klubId))), { prowadziGosci: true }); // na wyjazd nagłośnienia nie zabierają
  }
  const sylw = new OsobyPieczone(wpisy, piecz, { lekki, podajacy: otoP.podajacy.ile, dzieci: { kto: otoP.podajacy.kto, skala: otoP.podajacy.skala, klucz: idM, warunki: { ...wOs, barwy: barwyDom, marka: markaDom } } }); void sylwetkiOsob; root.add(sylw.obiekt); // z bliska — postać (po zbudowaniu); sylwetka z daleka i do tego czasu
  sylw.odswiez();
  // radiowozy za trybuną gości, rekwizyty przy boisku (system wielu piłek, strefa rozgrzewki) — pełny profil
  const pelne = new THREE.Group(); pelne.name = "otoczenie-pelne"; root.add(pelne); // dodatki pełnego profilu (chowane przy spadku jakości)
  if (!lekki && otoP.policja.ile) for (let i = 0; i < otoP.policja.radiowozy; i++) {
    const v = new THREE.Group(); const kar = new THREE.Mesh(new THREE.BoxGeometry(4.6, 2, 1.9), new THREE.MeshLambertMaterial({ color: 0xf2f2f2 })); kar.position.y = 1.1; v.add(kar);
    const pas = new THREE.Mesh(new THREE.BoxGeometry(4.62, 0.35, 1.92), new THREE.MeshLambertMaterial({ color: 0x1846b8 })); pas.position.y = 0.9; v.add(pas);
    const kog = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.15, 0.3), new THREE.MeshBasicMaterial({ color: 0x3a7bff })); kog.position.y = 2.2; v.add(kog);
    v.position.set(DL / 2 + 16 + i * 5.5, 0, -SZ / 2 - 26); pelne.add(v);
  }
  if (!lekki && (otoP.podajacy.stojaki || otoP.rozgrzewka.trener)) pelne.add(rekwizytyPrzyBoisku({ ...otoP, podajacy: { ...otoP.podajacy, stojaki: 0 } }, DL, SZ, pogoda === "snieg" ? "#ff7a1a" : "#f2f2f2"));

  // —— animacja postaci: poza ustawiana po kolei kilku postaciom na klatkę (zgromadzony czas); mikser rusza przy rysowaniu ——
  let ostProw = "", prowT = 0, ostProwG = "", prowTG = 0;
  let obrocKam: ((i: number, kat: number) => void) | undefined;
  /** operator: 0 — obie dłonie na drążkach, 1 — prawa na drążku, lewa przy obiektywie (ostrość), 2 — lewa na drążku, prawa przy słuchawkach interkomu */
  const rekiOperatora = (p: Postac, nr: number) => { const P0: [number, number, number] = [-0.12, -0.92, 0.32], P1: [number, number, number] = [0.12, 0.3, 1];
    if (nr === 2) gestZgiety(p, 0, [-0.65, -0.35, 0.35], [0.45, 0.95, -0.15]); else if (nr === 1) gestZgiety(p, 0, [-0.4, -0.85, -0.3], [0.3, 0.28, 0.9]); else gestZgiety(p, 0, P0, P1);
    if (nr === 1) gestZgiety(p, 1, [0.18, -0.5, 0.85], [-0.12, 0.52, 0.85]); else gestZgiety(p, 1, [-P0[0], P0[1], P0[2]], [-P1[0], P1[1], P1[2]]); };
  /** fotoreporter: prawa dłoń na gripie aparatu, lewa pod obiektywem (gesty sceny trwają do następnej pozy — po każdym animuj) */
  const rekiFoto = (o: Osoba) => { if (o.foto && o.p) rekiFotoreportera(o.p); };
  /** jedna postać z kolejki: model, poza startowa, w miejsce sylwetki (pokazOsobe) */
  const zbudujJedna = zKrokami(() => { const x = kolejkaPostaci.shift(); if (!x) return; const { os, w } = x;
    try { const q = zawolaj(x.p); if (!q) return;
      q.g.position.set(w.x, w.y ?? 0, w.z); q.g.rotation.y = w.ry; q.g.traverse((c) => { c.castShadow = false; });
      if (q.rig) q.rig.maniera = !os.siedzi; if (os.siedzi && os.idZaw) spodenkiSiedzacego(q.rig?.korzen); if (q.rig && os.rece) { q.rig.receLawki = os.rece; q.rig.receLawkiWyzej = q.rig.korzen.getObjectByName("odziez-spodnie") ? 0.03 : 0; }
      rigi.add(q.g); os.p = q; postacie.push(os); if (os.foto) fotoreporterzy.push(os);
      if (os.siedzi) { q.poza = os.pozaS ?? "siedzi"; q.pozaT = 1; } animuj(q, 0, 0.5); if (os.y0) q.g.position.y = os.y0; rekiFoto(os);
      // 2.2.0: kurtka i spodnie rezerwowego układają się w jego prawdziwej pozie siedzącej (barki, pas, dwa kolana)
      if (os.siedzi && os.idZaw && q.rig) { for (let i = 0; i < 10; i++) { q.poza = os.pozaS ?? "siedzi"; q.pozaT = 1; animuj(q, 0, 0.09); q.rig.ost = performance.now() / 1000 - 0.09; klatkaRig(q.rig); } ulozSiedzace(q.rig, `${os.pozaS ?? "siedzi"}:${os.rece ?? ""}`); if (os.y0) q.g.position.y = os.y0; }
      if (os.karta) { const opSt = k.stadion.userData.oprawaStadionu as OprawaStadionu3D | undefined, ak = opSt?.plan.akredytacje; // ubiór stadionu (zaloz) przed hakiem
        // 2.2.0: siedzący — najpierw prawdziwa poza (mikser rusza dopiero przy rysowaniu), inaczej karta wisiała na wysokości szyi stojącego, nad głową
        const szyja = q.rig?.kosci.neck_01; if (ak && os.siedzi && q.rig) for (let i = 0; i < 10; i++) { q.poza = os.pozaS ?? "siedzi"; q.pozaT = 1; animuj(q, 0, 0.09); q.rig.ost = performance.now() / 1000 - 0.09; klatkaRig(q.rig); }
        if (opSt && ak) opSt.akredytacja(q.g, q.rig?.kosci.neck_01, os.karta({ napis: ak.napis, kolor: ak.kolor, klucz: `${s.sezon}|${ak.napis}` }));
        if (os.siedzi && szyja) { const kr = q.g.getObjectByName("akredytacja"); if (kr) kr.position.z = q.g.worldToLocal(szyja.getWorldPosition(new THREE.Vector3())).z; } }
      wypalKsztaltLod(q.g); wypalKsztaltBlisko(q.g); pokazOsobe(os); ostKam.set(0, -999, 0); // następna klatka — podział LOD także dla nowej postaci
    } catch (e) { bledyPostaci.push(String((e as Error)?.message ?? e).slice(0, 120)); /* zostaje sylwetka */ }
  }, async () => { const x = kolejkaPostaci.shift(); if (pora()) await oddechKroku(); if (!x) return; if (pora()) await oddechKroku(); const { os, w } = x;
    if (pora()) await oddechKroku(); try { if (pora()) await oddechKroku(); const q = (await zawolajKroki(x.p)); if (pora()) await oddechKroku(); if (!q) return;
      if (pora()) await oddechKroku(); q.g.position.set(w.x, w.y ?? 0, w.z); if (pora()) await oddechKroku(); q.g.rotation.y = w.ry; if (pora()) await oddechKroku(); q.g.traverse((c) => { c.castShadow = false; });
      if (pora()) await oddechKroku(); if (q.rig) q.rig.maniera = !os.siedzi; if (pora()) await oddechKroku(); if (os.siedzi && os.idZaw) spodenkiSiedzacego(q.rig?.korzen); if (pora()) await oddechKroku(); if (q.rig && os.rece) { if (pora()) await oddechKroku(); q.rig.receLawki = os.rece; if (pora()) await oddechKroku(); q.rig.receLawkiWyzej = q.rig.korzen.getObjectByName("odziez-spodnie") ? 0.03 : 0; }
      if (pora()) await oddechKroku(); rigi.add(q.g); if (pora()) await oddechKroku(); os.p = q; if (pora()) await oddechKroku(); postacie.push(os); if (pora()) await oddechKroku(); if (os.foto) fotoreporterzy.push(os);
      if (pora()) await oddechKroku(); if (os.siedzi) { if (pora()) await oddechKroku(); q.poza = os.pozaS ?? "siedzi"; if (pora()) await oddechKroku(); q.pozaT = 1; } if (pora()) await oddechKroku(); animuj(q, 0, 0.5); if (pora()) await oddechKroku(); if (os.y0) q.g.position.y = os.y0; if (pora()) await oddechKroku(); rekiFoto(os);
      // 2.2.0: kurtka i spodnie rezerwowego układają się w jego prawdziwej pozie siedzącej (barki, pas, dwa kolana)
      if (pora()) await oddechKroku(); if (os.siedzi && os.idZaw && q.rig) { if (pora()) await oddechKroku(); for (let i = 0; i < 10; i++) { q.poza = os.pozaS ?? "siedzi"; q.pozaT = 1; if (poraP(kL6_)) await oddechKroku(); animuj(q, 0, 0.09); if (poraP(kL7_)) await oddechKroku(); q.rig.ost = performance.now() / 1000 - 0.09; if (poraP(kL8_)) await oddechKroku(); klatkaRig(q.rig); } if (pora()) await oddechKroku(); ulozSiedzace(q.rig, `${os.pozaS ?? "siedzi"}:${os.rece ?? ""}`); if (pora()) await oddechKroku(); if (os.y0) q.g.position.y = os.y0; }
      if (pora()) await oddechKroku(); if (os.karta) { if (pora()) await oddechKroku(); const opSt = k.stadion.userData.oprawaStadionu as OprawaStadionu3D | undefined, ak = opSt?.plan.akredytacje; // ubiór stadionu (zaloz) przed hakiem
        // 2.2.0: siedzący — najpierw prawdziwa poza (mikser rusza dopiero przy rysowaniu), inaczej karta wisiała na wysokości szyi stojącego, nad głową
        if (pora()) await oddechKroku(); const szyja = q.rig?.kosci.neck_01; if (pora()) await oddechKroku(); if (ak && os.siedzi && q.rig) for (let i = 0; i < 10; i++) { q.poza = os.pozaS ?? "siedzi"; q.pozaT = 1; if (poraP(kL9_)) await oddechKroku(); animuj(q, 0, 0.09); if (poraP(kL10_)) await oddechKroku(); q.rig.ost = performance.now() / 1000 - 0.09; if (poraP(kL11_)) await oddechKroku(); klatkaRig(q.rig); }
        if (pora()) await oddechKroku(); if (opSt && ak) opSt.akredytacja(q.g, q.rig?.kosci.neck_01, os.karta({ napis: ak.napis, kolor: ak.kolor, klucz: `${s.sezon}|${ak.napis}` }));
        if (pora()) await oddechKroku(); if (os.siedzi && szyja) { if (pora()) await oddechKroku(); const kr = q.g.getObjectByName("akredytacja"); if (pora()) await oddechKroku(); if (kr) kr.position.z = q.g.worldToLocal(szyja.getWorldPosition(new THREE.Vector3())).z; } }
      if (pora()) await oddechKroku(); wypalKsztaltLod(q.g); if (pora()) await oddechKroku(); wypalKsztaltBlisko(q.g); if (pora()) await oddechKroku(); pokazOsobe(os); if (pora()) await oddechKroku(); ostKam.set(0, -999, 0); // następna klatka — podział LOD także dla nowej postaci
    } catch (e) { if (pora()) await oddechKroku(); bledyPostaci.push(String((e as Error)?.message ?? e).slice(0, 120)); /* zostaje sylwetka */ }
  });
/** zbudujJedna w krokach (podlaczenie/kroki.mjs): ta sama treść z oddechem dla ekranu. */
const zbudujJednaKroki = async () => { const x = kolejkaPostaci.shift(); if (pora()) await oddechKroku(); if (!x) return; if (pora()) await oddechKroku(); const { os, w } = x;
    if (pora()) await oddechKroku(); try { if (pora()) await oddechKroku(); const q = (await zawolajKroki(x.p)); if (pora()) await oddechKroku(); if (!q) return;
      if (pora()) await oddechKroku(); q.g.position.set(w.x, w.y ?? 0, w.z); if (pora()) await oddechKroku(); q.g.rotation.y = w.ry; if (pora()) await oddechKroku(); q.g.traverse((c) => { c.castShadow = false; });
      if (pora()) await oddechKroku(); if (q.rig) q.rig.maniera = !os.siedzi; if (pora()) await oddechKroku(); if (os.siedzi && os.idZaw) spodenkiSiedzacego(q.rig?.korzen); if (pora()) await oddechKroku(); if (q.rig && os.rece) { if (pora()) await oddechKroku(); q.rig.receLawki = os.rece; if (pora()) await oddechKroku(); q.rig.receLawkiWyzej = q.rig.korzen.getObjectByName("odziez-spodnie") ? 0.03 : 0; }
      if (pora()) await oddechKroku(); rigi.add(q.g); if (pora()) await oddechKroku(); os.p = q; if (pora()) await oddechKroku(); postacie.push(os); if (pora()) await oddechKroku(); if (os.foto) fotoreporterzy.push(os);
      if (pora()) await oddechKroku(); if (os.siedzi) { if (pora()) await oddechKroku(); q.poza = os.pozaS ?? "siedzi"; if (pora()) await oddechKroku(); q.pozaT = 1; } if (pora()) await oddechKroku(); animuj(q, 0, 0.5); if (pora()) await oddechKroku(); if (os.y0) q.g.position.y = os.y0; if (pora()) await oddechKroku(); rekiFoto(os);
      // 2.2.0: kurtka i spodnie rezerwowego układają się w jego prawdziwej pozie siedzącej (barki, pas, dwa kolana)
      if (pora()) await oddechKroku(); if (os.siedzi && os.idZaw && q.rig) { if (pora()) await oddechKroku(); for (let i = 0; i < 10; i++) { q.poza = os.pozaS ?? "siedzi"; q.pozaT = 1; if (poraP(kL0_)) await oddechKroku(); animuj(q, 0, 0.09); if (poraP(kL1_)) await oddechKroku(); q.rig.ost = performance.now() / 1000 - 0.09; if (poraP(kL2_)) await oddechKroku(); klatkaRig(q.rig); } if (pora()) await oddechKroku(); ulozSiedzace(q.rig, `${os.pozaS ?? "siedzi"}:${os.rece ?? ""}`); if (pora()) await oddechKroku(); if (os.y0) q.g.position.y = os.y0; }
      if (pora()) await oddechKroku(); if (os.karta) { if (pora()) await oddechKroku(); const opSt = k.stadion.userData.oprawaStadionu as OprawaStadionu3D | undefined, ak = opSt?.plan.akredytacje; // ubiór stadionu (zaloz) przed hakiem
        // 2.2.0: siedzący — najpierw prawdziwa poza (mikser rusza dopiero przy rysowaniu), inaczej karta wisiała na wysokości szyi stojącego, nad głową
        if (pora()) await oddechKroku(); const szyja = q.rig?.kosci.neck_01; if (pora()) await oddechKroku(); if (ak && os.siedzi && q.rig) for (let i = 0; i < 10; i++) { q.poza = os.pozaS ?? "siedzi"; q.pozaT = 1; if (poraP(kL3_)) await oddechKroku(); animuj(q, 0, 0.09); if (poraP(kL4_)) await oddechKroku(); q.rig.ost = performance.now() / 1000 - 0.09; if (poraP(kL5_)) await oddechKroku(); klatkaRig(q.rig); }
        if (pora()) await oddechKroku(); if (opSt && ak) opSt.akredytacja(q.g, q.rig?.kosci.neck_01, os.karta({ napis: ak.napis, kolor: ak.kolor, klucz: `${s.sezon}|${ak.napis}` }));
        if (pora()) await oddechKroku(); if (os.siedzi && szyja) { if (pora()) await oddechKroku(); const kr = q.g.getObjectByName("akredytacja"); if (pora()) await oddechKroku(); if (kr) kr.position.z = q.g.worldToLocal(szyja.getWorldPosition(new THREE.Vector3())).z; } }
      if (pora()) await oddechKroku(); wypalKsztaltLod(q.g); if (pora()) await oddechKroku(); wypalKsztaltBlisko(q.g); if (pora()) await oddechKroku(); pokazOsobe(os); if (pora()) await oddechKroku(); ostKam.set(0, -999, 0); // następna klatka — podział LOD także dla nowej postaci
    } catch (e) { if (pora()) await oddechKroku(); bledyPostaci.push(String((e as Error)?.message ?? e).slice(0, 120)); /* zostaje sylwetka */ }
  };
  // 2.1.26 [postac] (arkusz B, „ławka z bliska”): postacie otoczenia powstają na planie dalekim (lod 2: scalona bryła bez twarzy,
  // dłoni i kart włosów) i dotąd na nim zostawały — z bliska rezerwowi z łatami włosów i łysą głową, sztab jako jednolite
  // sylwetki. Ta sama reguła co zawodnicy nowej sceny (MeczGrany3D.lodyPostaci): wysokość postaci w pikselach ekranu, progi
  // 160 / 55 px z histerezą 15% — z bliska pełna postać (twarz, dłonie, włosy), dalej plan średni, potem daleki.
  const czasyKrokow: number[] = []; // diagnostyka startu sceny (stan().kroki)
  const teraz = () => (typeof performance !== "undefined" ? performance.now() : Date.now());
  let kolej = 0, klatkaNr = 0, tylkoSylwetki = lekki, progLod = LOD_SYLWETKI[Math.max(0, Math.min(3, k.jakosc))]; const ostKam = new THREE.Vector3(0, -999, 0);
  const pokazOsobe = (o: Osoba) => { const rig = !!o.p && !tylkoSylwetki && !o.dal; if (o.p) wypalKsztaltLod(o.p.g); // 2.1.26: bez tekstury morfów na osobę
    if (o.p) { const v = o.widoczna && rig; o.p.g.visible = v; if (v && !o.p.g.parent) rigi.add(o.p.g); else if (!v && o.p.g.parent) rigi.remove(o.p.g); }
    sylw.ustaw(o.i, { widoczna: o.widoczna && !rig }); };
  const sluzby = [...policja, ...stewardzi]; let rozproszeni = false, gonia = false; // po kordonie wracają na swoje miejsca
  /** służba w ruchu (kordon / powrót): sylwetka i — jeśli jest — postać w tym samym miejscu */
  const przesun = (o: Osoba, z: { x?: number; z?: number; ry: number }) => { sylw.ustaw(o.i, z); if (!o.p) return; const c = sylw.polozenie(o.i); o.p.g.position.set(c.x, 0, c.z); o.p.g.rotation.y = c.ry; };
  const naLawce = (o: Osoba) => !o.idZaw || (o.sd ? m[o.sd].lawka.includes(o.idZaw) : true);
  for (const o of lawka) if (o.blizniak) pokazOsobe(o.blizniak); // bliźniacy rozgrzewki ukryci do startu
  let czasR = 0, rozgrzewkaStart = false, rozgWymus = false;
  return {
    klatka(dt, kam, kamera, pilka) {
      klatkaNr++; sylw.klatka(dt, kam, kamera);
      // rezerwowy wszedł na boisko — znika z ławki (scena ma go już wśród zawodników)
      if (klatkaNr % 30 === 0) for (const o of lawka) { const w = naLawce(o) && !o.rozgrzewa; if (w !== o.widoczna) { o.widoczna = w; pokazOsobe(o); }
        const b = o.blizniak; if (b && o.rozgrzewa) { const wb = naLawce(o); if (wb !== b.widoczna) { b.widoczna = wb; pokazOsobe(b); } } }
      // rozgrzewka (jak Mecz3D): od rozgrzewka.odMin w 2. połowie po `ile` rezerwowych z każdej drużyny truchta w strefie wg szczebla
      czasR += dt;
      if (!rozgrzewkaStart && ((m.polowa === 2 && m.min >= otoP.rozgrzewka.odMin) || rozgWymus) && !m.koniec) { rozgrzewkaStart = true;
        for (const o of lawka) if (o.blizniak && naLawce(o)) { o.rozgrzewa = true; o.widoczna = false; pokazOsobe(o); o.blizniak.widoczna = true; pokazOsobe(o.blizniak); } }
      if (rozgrzewkaStart) { let zmiana = false; for (const o of lawka) { const b = o.blizniak; if (!b || !o.rozgrzewa || !b.widoczna) continue;
        const [rx, rz] = celRozgrzewki(otoP, b.sd ?? "dom", b.nr ?? 1, czasR, DL, SZ); const c = sylw.polozenie(b.i), d = Math.hypot(rx - c.x, rz - c.z);
        const kr = d > 0.2 ? Math.min(d, 2.6 * dt) / d : 0, nx = c.x + (rx - c.x) * kr, nz = c.z + (rz - c.z) * kr, ry = d > 0.2 ? Math.atan2(rx - c.x, rz - c.z) : c.ry;
        sylw.ustaw(b.i, { x: nx, z: nz, ry }); zmiana = true;
        if (b.p) { b.p.g.position.set(nx, 0, nz); b.p.g.rotation.y = ry; if (b.p.g.visible) animuj(b.p, d > 0.2 ? 2.6 : 0, dt); } }
        if (zmiana) sylw.odswiez(); }
      // LOD: z daleka sylwetka zamiast postaci (co 10. klatkę; po cięciu kamery też wystarcza — postać i sylwetka w tym samym miejscu)
      const skok = kam.distanceToSquared(ostKam) > 64; if (skok) ostKam.copy(kam); // cięcie kamery (> 8 m) — od razu, jak Mecz3D
      if ((klatkaNr % 10 === 0 || skok) && !tylkoSylwetki) for (const o of postacie) { const dal = o.p!.g.position.distanceToSquared(kam) > progLod * progLod; if (dal !== o.dal) { o.dal = dal; pokazOsobe(o); }
        if (!dal && o.p!.g.visible) lodPostaci(o.p!, kam, kamera, o.wierzch); }
      if (naZadanie.length && !tylkoSylwetki && (skok || klatkaNr % 10 === 5) && !tloTrwa()) { const i = sylw.najwiekszy(naZadanie.map((q) => q.os.i), progLod); if (i >= 0) { kolejkaPostaci.push(...naZadanie.splice(naZadanie.findIndex((q) => q.os.i === i), 1)); poLudziach.push(() => undefined); /* budzi kolejkę */ } }
      // animacja: lekki oddech i maniery — po kolei 3 postacie na klatkę (pozostałe stoją w ostatniej pozie)
      for (const o of postacie) o.akum += dt;
      for (let n = 0; n < Math.min(3, postacie.length); n++) {
        const o = postacie[kolej++ % postacie.length], p = o.p!; if (!p.g.visible || (o.nr && rozgrzewkaStart)) { o.akum = 0; continue; } // rozgrzewka animowana wyżej (trucht)
        if (o === tabO) { o.akum = 0; continue; } // kierownik z tabliczką — niżej, co klatkę
        if (o.siedzi) { p.poza = o.pozaS ?? "siedzi"; p.pozaT = 1; } else if (p.g.userData.postawa) { p.poza = p.g.userData.postawa as Postac["poza"]; p.pozaT = 1; } // kordon: każdy stoi inaczej
        animuj(p, 0, Math.min(0.5, o.akum)); o.akum = 0; if (o.y0) p.g.position.y = o.y0; rekiFoto(o);
      }
      if (tabO) { tabT -= dt; const p = tabO.p; tabR.obj.visible = tabT > 0; if (p?.g.visible) { p.poza = tabT > 0 ? "trzymaSzal" : "stoi"; p.pozaT = 0.2; animuj(p, 0, dt); } if (tabT <= 0) tabO = undefined; } // tabliczka nad głową
      for (const o of postacie) if (o.bebni && o.p!.g.visible) { const uT = uniformyTlumu(), fT = 6.28318 * uT.uTakt.value * uT.uCzas.value /* ten sam takt co skoki i klaskanie młyna */, a = Math.max(0, Math.sin(fT)), b = Math.max(0, -Math.sin(fT)); o.p!.g.userData.uderza = [1 - a, 1 - b]; gestZgiety(o.p!, 0, [-0.42, -0.72, 0.4], [0.25, 0.3 + a * 0.65, 0.85]); gestZgiety(o.p!, 1, [0.42, -0.72, 0.4], [-0.25, 0.3 + b * 0.65, 0.85]); }
      for (const o of fotoreporterzy) if (o.p!.g.visible) rekiFotoreportera(o.p!); // gest trwa jedną klatkę
      { // PK43: prowadzący doping — megafon przy ustach, wolna ręka w takt bębna; gdy intonuje: obie ręce w górę po golu, wskazanie sektora gości przy zaczepce, uspokojenie i zryw po stracie
        const pt = m.prowadzacyTeraz, kl = pt ? pt.tekst + pt.min : ""; if (kl !== ostProw) { ostProw = kl; prowT = kl ? 7 : 0; } prowT = Math.max(0, prowT - dt); const ptG = m.prowadzacyGosciTeraz, klG = ptG ? ptG.tekst + ptG.min : ""; if (klG !== ostProwG) { ostProwG = klG; prowTG = klG ? 7 : 0; } prowTG = Math.max(0, prowTG - dt); let t = 0; for (const o of postacie) if ((o.prowadzi || o.prowadziGosci) && o.p!.g.visible) { const p = o.p!, uT = uniformyTlumu(), w = Math.sin(6.28318 * uT.uTakt.value * uT.uCzas.value), ch = o.prowadziGosci ? (prowTG > 0 ? ptG!.chwila : "") : prowT > 0 ? pt!.chwila : ""; t = Math.max(0, w);
          const megafon = () => (p.g.userData.sprzet === "mikrofon" ? gestZgiety(p, 0, [-0.12, -0.75, 0.65], [0.5, 0.85, -0.05]) : gestZgiety(p, 0, [-0.45, -0.25, 0.85], [0.55, 0.75, 0.15]));
          if (ch === "gol" || ch === "wysokie") { gestZgiety(p, 0, [-0.35, 0.85, 0.25], [-0.05 - t * 0.1, 1, 0.1]); gestZgiety(p, 1, [0.35, 0.85, 0.25], [0.05 + t * 0.1, 1, 0.1]); }
          else if (ch === "zaczepka" || ch === "czerwonaRywala") { megafon(); gestZgiety(p, 1, [0.85, 0.3 + t * 0.12, -0.35], [0.8, 0.35 + t * 0.12, -0.5]); } // za siebie, ku trybunie gości
          else if (ch) { megafon(); gestZgiety(p, 1, [0.75, 0.1 + t * 0.55, 0.55], [0.4, 0.75 + t * 0.25, 0.4]); }
          else { megafon(); gestZgiety(p, 1, [0.8, -0.05 + t * 0.5, 0.5], [0.4, 0.65 + t * 0.35, 0.4]); /* wolna ręka z boku, twarz odsłonięta */ } } }
      if (operatorzy.length) { obrocKam ??= k.scena.getObjectByName("sprzetRealizacji")?.userData.obrocKamere as typeof obrocKam;
        for (const o of operatorzy) { if (pilka) { const cel = Math.atan2(o.x - pilka.x, o.z - pilka.z); let r = cel - o.rotY; r = Math.atan2(Math.sin(r), Math.cos(r)); r = o.rotY + Math.max(-1.05, Math.min(1.05, r)) - o.kat; if (Math.abs(r) > 0.004) { o.kat += Math.max(-1.1 * dt, Math.min(1.1 * dt, r * Math.min(1, dt * 3))); obrocKam?.(o.i, o.kat); } } // obiektyw ku −z; najwyżej 60° od ustawienia, płynnie
          const od = o.nr === 1 ? BLIZEJ_KAMERY : ZA_KAMERA; sylw.ustaw(o.os.i, { x: o.x + Math.sin(o.kat) * od, z: o.z + Math.cos(o.kat) * od, ry: o.kat + Math.PI });
          const p = o.os.p; if (!p?.g.visible) continue; p.g.position.x = o.x + Math.sin(o.kat) * od; p.g.position.z = o.z + Math.cos(o.kat) * od; p.g.rotation.y = o.kat + Math.PI; rekiOperatora(p, o.nr); } }
      sylw.odswiez();
    },
    doZbudowania: () => kolejkaPostaci.length + sylw.zostalo(), wzorce: () => sylw.pieczWzorce(), wzorceKroki: () => sylw.pieczWzorceKroki(), nastepnaKroki: async () => { if (await sylw.pieczKroki()) return true; if (!kolejkaPostaci.length) return false; await zbudujJednaKroki(); sylw.odswiez(); return true; },
    zbudujPostacie(ms) { const t0 = teraz(); sylw.piecz(ms); if (sylw.zostalo()) return; if (!kolejkaPostaci.length) return;
      // pierwsza postać w sesji liczyłaby mapę mikrostruktury skóry jednym zadaniem (~1 s, pomiar S4) — najpierw ona, w kawałkach
      if (kolejkaPostaci.length && ms !== Infinity && !krokMapySkory(ms)) { czasyKrokow.push(Math.round(teraz() - t0)); return; }
      do zbudujJedna(); while (kolejkaPostaci.length && teraz() - t0 < ms); sylw.odswiez(); czasyKrokow.push(Math.round(teraz() - t0)); },
    stan: () => ({ kam: ostKam.toArray().map((v) => Math.round(v)), dal: postacie.filter((o) => o.dal).length, osoby: osoby.length, postacie: postacie.length, widocznePostacie: postacie.filter((o) => o.p!.g.visible).length, tylkoSylwetki, bledy: bledyPostaci.slice(0, 5), kroki: czasyKrokow, karty: (() => { const o = k.stadion.userData.oprawaStadionu as OprawaStadionu3D | undefined; let n = 0; let w = 0, y = 0; rigi.traverse((x) => { if (x.name === "akredytacja") { n++; if (x.visible) w++; y = x.position.y; } }); return { oprawa: !!o, plan: o?.plan.akredytacje?.napis ?? null, n, w, y }; })() }),
    wymusRozgrzewke: () => { rozgWymus = true; }, // studio / tester (jak Mecz3D rozgWymus)
    dopnijWszystko: () => { for (const o of postacie) if (!o.p!.g.parent) rigi.add(o.p!.g); },
    tabliczka(sd, a, b) { const o = kierownicy[sd]; if (!o) return; const c = sylw.polozenie(o.i); tabR.pokaz(a, b); tabR.obj.position.set(c.x + Math.sin(c.ry) * 0.2, 2.05, c.z + Math.cos(c.ry) * 0.2); tabR.obj.rotation.y = c.ry; tabO = o; tabT = 5; },
    gonitwa(cel, dt) { gonia = !!cel; if (!cel) return; rozproszeni = true;
      stewardzi.slice(0, 3).forEach(({ o }, i) => { const c = sylw.polozenie(o.i), kr = Math.min(1, dt * 1.1), x = c.x + (cel.x + i - 1 - c.x) * kr, z = c.z + (cel.z + 0.9 - c.z) * kr; przesun(o, { x, z, ry: Math.atan2(cel.x - x, cel.z - z) }); if (o.p?.g.visible) animuj(o.p, 6, dt); });
      sylw.odswiez(); },
    kordon(interwencja, dt) {
      if (interwencja) { rozproszeni = true;
      const grupa = interwencja.z < 0 && policja.length ? policja.map((x) => x.o) : stewardzi.slice(3, 9).map((x) => x.o);
      const pol = interwencja.z < 0 && policja.length > 0;
      grupa.forEach((o, i) => { const c = sylw.polozenie(o.i), tx = interwencja!.x + (i - (grupa.length - 1) / 2) * 1.1, tz = interwencja!.z + (pol ? 0 : Math.floor(i / 6) * 1.1) * Math.sign(interwencja!.z);
        const d = Math.hypot(tx - c.x, tz - c.z); if (d > 0.15) { const kr = Math.min(d, 4.5 * dt) / d; przesun(o, { x: c.x + (tx - c.x) * kr, z: c.z + (tz - c.z) * kr, ry: Math.atan2(tx - c.x, tz - c.z) }); } else przesun(o, { ry: interwencja!.z < 0 ? Math.PI : 0 }); });
      } else if (rozproszeni && klatkaNr % 4 === 0) { rozproszeni = false; for (const x of sluzby) { if (gonia && stewardzi.indexOf(x) >= 0 && stewardzi.indexOf(x) < 3) { rozproszeni = true; continue; } const c = sylw.polozenie(x.o.i), dd = Math.hypot(x.baza.x - c.x, x.baza.z - c.z); if (dd > 0.2) { rozproszeni = true; const kr = Math.min(1, dt * 4 * 0.8); przesun(x.o, { x: c.x + (x.baza.x - c.x) * kr, z: c.z + (x.baza.z - c.z) * kr, ry: dd < 1 ? x.ry : Math.atan2(x.baza.x - c.x, x.baza.z - c.z) }); } } }
      sylw.odswiez();
    },
    ustawJakosc(j) { // spadek jakości w grze: postacie ławki / mediów wcześniej przechodzą w sylwetki, dodatki pełnego profilu znikają
      progLod = LOD_SYLWETKI[Math.max(0, Math.min(3, j))]; pelne.visible = j > 0; ostKam.set(0, -999, 0); // następna klatka — nowy podział LOD
    },
  };
}

/** Bęben kibiców: korpus w barwie klubu, obręcze i jasna membrana (oś pozioma — bije się z góry i z przodu). Też sektor dopingu w hali. */
export function beben(barwy: [string, string]): THREE.Group {
  const g = new THREE.Group(); g.name = "beben"; const os = new THREE.Group(); os.rotation.x = 0.5; g.add(os); const m = (c: string, r = 0.5) => new THREE.MeshStandardMaterial({ color: c, roughness: r });
  os.add(new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.36, 28, 1, true), m(barwy[0]))); for (const y of [-0.18, 0.18]) { const f = new THREE.Mesh(new THREE.CylinderGeometry(0.265, 0.265, 0.008, 28), m("#efe9dc", 0.8)); f.position.y = y; os.add(f); const o = new THREE.Mesh(new THREE.TorusGeometry(0.272, 0.012, 8, 32).rotateX(Math.PI / 2), m(barwy[1])); o.position.y = y; os.add(o); }
  g.traverse((o) => { o.castShadow = false; o.userData.wszystkieLod = true; }); return g;
}

export type SprzetProwadzacego = "mikrofon" | "megafon" | null;
/** PK43: czym prowadzący niesie głos. WZÓR: doping przez głośniki w Ekstraklasie (radiokrakow.pl o meczu Cracovii). MODEL szczebli: Ekstraklasa mikrofon i kolumny, I liga co drugi klub, do IV i V ligi megafon, klasa okręgowa i niżej sam głos. */
export function sprzetProwadzacego(poziom: number, klubId: string): SprzetProwadzacego { return poziom <= 1 || (poziom === 2 && hasz(`sprzet|${klubId}`) % 2 === 0) ? "mikrofon" : poziom <= 6 ? "megafon" : null; }
let _sprzet: { megafon: THREE.BufferGeometry; mikrofon: THREE.BufferGeometry; mat: THREE.Material } | null = null;
function geoSprzetu() {
  if (_sprzet) return _sprzet; const barwa = (g: THREE.BufferGeometry, k: string) => { const c = new THREE.Color(k), n = g.getAttribute("position").count, a = new Float32Array(n * 3); for (let i = 0; i < n; i++) c.toArray(a, i * 3); g.setAttribute("color", new THREE.BufferAttribute(a, 3)); return g.index ? g.toNonIndexed() : g; }, zloz = (l: THREE.BufferGeometry[]) => { const g = new THREE.BufferGeometry(); for (const n of ["position", "normal", "color"]) { const s = l.map((x) => x.getAttribute(n).array as Float32Array), a = new Float32Array(s.reduce((q, x) => q + x.length, 0)); let o = 0; for (const x of s) { a.set(x, o); o += x.length; } g.setAttribute(n, new THREE.BufferAttribute(a, 3)); } return g; }, L = (p: [number, number][], k: string) => barwa(new THREE.LatheGeometry(p.map(([x, y]) => new THREE.Vector2(x, y)), 24).rotateX(Math.PI / 2), k);
  // megafon: oś +z; tuba rozszerza się ku młynowi, z tyłu korpus z ustnikiem, uchwyt pistoletowy w dół
  const megafon = zloz([L([[0.028, 0.02], [0.036, 0.09], [0.055, 0.16], [0.085, 0.22], [0.112, 0.255], [0.118, 0.26], [0.108, 0.257], [0.08, 0.222], [0.05, 0.162], [0.02, 0.1], [0.001, 0.098]], "#f2f2ef"), L([[0.001, -0.075], [0.044, -0.07], [0.05, -0.03], [0.05, 0.02], [0.03, 0.03]], "#c4161c"), barwa(new THREE.BoxGeometry(0.026, 0.1, 0.034).translate(0, -0.075, -0.015), "#1b1b1d")]);
  const mikrofon = zloz([barwa(new THREE.SphereGeometry(0.024, 14, 10).translate(0, 0, -0.03), "#3a3b3e"), L([[0.001, -0.02], [0.016, -0.018], [0.013, 0.05], [0.011, 0.15], [0.001, 0.152]], "#141416")]);
  return (_sprzet = { megafon, mikrofon, mat: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, side: THREE.DoubleSide }) }); }
/** Megafon albo mikrofon w prawej dłoni; megafon zawsze celuje tam, gdzie patrzy prowadzący, mikrofon pionowo pod ustami. */
function zeSprzetem(p: Postac, co: SprzetProwadzacego): Postac {
  { const stare: THREE.Object3D[] = []; p.g.traverse((o) => { const g = (o as THREE.Mesh).geometry as THREE.ConeGeometry | undefined; if (g?.type === "ConeGeometry" && g.parameters.height === 0.32) stare.push(o); }); for (const o of stare) o.removeFromParent(); } // prosty stożek z osoby3d ustępuje temu sprzętowi
  p.g.userData.sprzet = co; if (!co) return p; const G = geoSprzetu(), me = new THREE.Mesh(G[co], G.mat), P = new THREE.Vector3(), Q = new THREE.Quaternion(), S = new THREE.Vector3(1, 1, 1), pr = new THREE.Vector3(), q2 = new THREE.Quaternion().setFromEuler(co === "megafon" ? new THREE.Euler(-0.14, 0, 0) : new THREE.Euler(1.15, 0, 0)); me.name = `sprzet-${co}`; me.userData.wlasciciel = p.g; me.frustumCulled = false;
  me.onBeforeRender = () => { const h = me.parent; if (!h) return; P.setFromMatrixPosition(h.matrixWorld); p.g.getWorldQuaternion(Q); pr.set(0, co === "megafon" ? 0.075 : 0.08, co === "megafon" ? 0.05 : -0.02).applyQuaternion(Q); me.matrixWorld.compose(P.add(pr), Q.multiply(q2), S); };
  wDloni(p, 0, me, 0); return p; }
/** Kolumna głośnikowa na ziemi przy podeście (dwa głośniki w skrzyni), przodem ku +z. */
function kolumna(): THREE.Group { const g = new THREE.Group(), cz = new THREE.MeshLambertMaterial({ color: 0x17181a }), si = new THREE.MeshLambertMaterial({ color: 0x34363a }), sk = new THREE.Mesh(new THREE.BoxGeometry(0.42, 1.15, 0.4), cz); g.name = "kolumna-mlyna"; sk.position.y = 0.6; g.add(sk); for (const [y, r] of [[0.4, 0.16], [0.82, 0.13]]) { const gl = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.02, 24).rotateX(Math.PI / 2), si); gl.position.set(0, y, 0.205); g.add(gl); } return g; }

/** Prowadzący doping: osoba klubu z zapisu; bez zapisu — osoba tła, zawsze mężczyzna. Sylwetka potężna: gruby kark, szerokie barki (MODEL). */
function prowadzacyOs(s: Parameters<typeof postacSwiata>[0], klubId: string, tlo: Parameters<typeof postacSwiata>[4]) {
  let o = postacSwiata(s, klubId, "gniazdowy", 0, tlo); for (let nr = 1; !o.trwala && nr < 40 && (o.wiek < 24 || o.wiek > 48); nr++) o = postacSwiata(s, klubId, "gniazdowy", 0, { ...tlo, nr });
  const K = o.trwala && !!s && osobaSwiata(s, klubId, "gniazdowy")?.plec === "K"; return { ...o, budowa: K ? o.budowa : potezny(o.budowa, o.dna), twarzOs: { dna: o.dna, seed: o.osoba, rola: "kibic" as const, wiek: o.wiek, plec: K ? "K" as const : "M" as const } };
}
/** Bęben ma pas przez ramię, a w dłoniach pałki — koniec pałki trafia w membranę, gdy dłoń idzie w dół. */
function zPalkami(p: Postac): void {
  const pas = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3([[-0.2, 1.06, 0.3], [-0.17, 1.28, 0.195], [-0.14, 1.455, 0.12], [-0.11, 1.52, 0.0], [0.02, 1.42, -0.12], [0.12, 1.22, -0.115], [0.19, 1.08, 0.02], [0.2, 1.04, 0.28]].map(([x, y, z]) => new THREE.Vector3(x, y, z)), true), 48, 0.014, 6, true), new THREE.MeshLambertMaterial({ color: 0x16171a })); pas.castShadow = false; p.g.add(pas);
  const g = new THREE.CylinderGeometry(0.009, 0.011, 0.4, 8).translate(0, 0.16, 0), k = new THREE.SphereGeometry(0.026, 10, 8).translate(0, 0.36, 0), drewno = new THREE.MeshLambertMaterial({ color: 0xc79a5e }), filc = new THREE.MeshLambertMaterial({ color: 0xf0ece2 }), os = new THREE.Vector3(0, 1, 0);
  for (const r of [0, 1] as const) for (const [geo, mat] of [[g, drewno], [k, filc]] as const) { const m = new THREE.Mesh(geo, mat), H = new THREE.Vector3(), C = new THREE.Vector3(), Q = new THREE.Quaternion(), J = new THREE.Vector3(1, 1, 1); m.frustumCulled = false; m.name = "palka"; m.userData.wszystkieLod = true;
    m.onBeforeRender = () => { if (!m.parent) return; H.setFromMatrixPosition(m.parent.matrixWorld); const u = (p.g.userData.uderza as number[] | undefined)?.[r] ?? 0; C.set(r ? 0.07 : -0.07, 1.2 + (1 - u) * 0.2, 0.42).applyMatrix4(p.g.matrixWorld).sub(H).normalize(); Q.setFromUnitVectors(os, C); m.matrixWorld.compose(H, Q, J); }; wDloni(p, r, m, 0); }
}
/** Podest gniazdowego za bramką: stalowa platforma na nogach z rusztowania (pomost ok. 0,8 m), barierka od strony trybuny
 *  (gniazdowy opiera się o nią, przodem do młyna) i schodki od strony boiska — jak podesty capo przed sektorem, nie skrzynia. */
function podestGniazdowego(): THREE.Group {
  const g = new THREE.Group(); g.name = "podest-gniazdowego";
  const stal = new THREE.MeshLambertMaterial({ color: 0x9aa1a8 }), blat = new THREE.MeshLambertMaterial({ color: 0x6f757c });
  const H = 0.8, W = 1.2, D = 1.2, rura = (h: number) => new THREE.CylinderGeometry(0.024, 0.024, h, 8);
  const pomost = new THREE.Mesh(new THREE.BoxGeometry(W, 0.05, D), blat); pomost.position.y = H - 0.025; g.add(pomost);
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) { const n = new THREE.Mesh(rura(H), stal); n.position.set(sx * (W / 2 - 0.04), H / 2, sz * (D / 2 - 0.04)); g.add(n); }
  for (const sz of [-1, 1]) { const st = new THREE.Mesh(rura(Math.hypot(W - 0.08, H - 0.1)), stal); st.position.set(0, H / 2, sz * (D / 2 - 0.04)); st.rotation.z = Math.atan2(W - 0.08, H - 0.1); g.add(st); } // stężenia krzyżowe boków
  // barierka od trybuny (−x lokalnie: gniazdowy patrzy na młyn) i z boków
  const BH = 1.0; for (const sz of [-1, 0, 1]) { const s = new THREE.Mesh(rura(BH), stal); s.position.set(-W / 2 + 0.04, H + BH / 2, sz * (D / 2 - 0.04)); g.add(s); }
  for (const y of [H + BH, H + BH * 0.5]) { const p = new THREE.Mesh(rura(D - 0.08), stal); p.rotation.x = Math.PI / 2; p.position.set(-W / 2 + 0.04, y, 0); g.add(p);
    for (const sz of [-1, 1]) { const b = new THREE.Mesh(rura(W - 0.08), stal); b.rotation.z = Math.PI / 2; b.position.set(0, y, sz * (D / 2 - 0.04)); g.add(b); } }
  for (const sz of [-1, 1]) { const s = new THREE.Mesh(rura(BH), stal); s.position.set(W / 2 - 0.04, H + BH / 2, sz * (D / 2 - 0.04)); g.add(s); }
  // schodki od boiska (+x): trzy stopnie z blachy na policzkach
  for (let k = 0; k < 3; k++) { const st = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.04, 0.7), blat); st.position.set(W / 2 + 0.6 - k * 0.22, 0.2 + k * 0.2, 0); g.add(st); }
  for (const sz of [-1, 1]) { const pl = new THREE.Mesh(new THREE.BoxGeometry(Math.hypot(0.75, 0.8), 0.05, 0.03), stal); pl.position.set(W / 2 + 0.36, 0.38, sz * 0.36); pl.rotation.z = -Math.atan2(0.8, 0.75); g.add(pl); }
  g.traverse((o) => { o.castShadow = false; o.receiveShadow = true; });
  return g;
}
