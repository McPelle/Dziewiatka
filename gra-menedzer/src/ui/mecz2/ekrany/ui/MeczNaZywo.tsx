// KOPIA dla nowego meczu — powstaje z src/ui/MeczNaZywo.tsx (public3d/mecz3d-nowy/narzedzia/wloz-do-gry.mjs). Zmieniaj źródło, nie ten plik.
import { wycisz as wyciszMuzyke } from "../../../muzyka";
import { koloryDruzyn, przeczytajKomentarz } from "../../../dostepnosc"; // P118: tryb dla daltonistów i czytnik komentarza
import { oznaczEkran } from "../../../stabilnosc/czarnaSkrzynka";
import { TekstZIkona } from "../../../Ikona";
import { dopKlubu, narzKlubu, zKlubem, imieINazwisko } from "../../../../engine/odmiana";
import { useEffect, useMemo, useRef, useState } from "react";
import { PlanszaPrzerwy, powodPauzy, type EtapPlanszy } from "../../silnik/obraz/PlanszaPrzerwy";
import { PrzyciskEkranu } from "../../silnik/obraz/PrzyciskEkranu";
import { Modal, Platform, Pressable, ScrollView, Text, View } from "react-native";
import Svg, { Circle, Line, Rect } from "react-native-svg";
import { dzisiaj } from "../../../../engine/dzien";
import { FORMACJE } from "../../../../engine/mecz";
import { formacjeGry } from "../../../../engine/taktykaZespolu/formacje"; // sesja 6: P30
import { urazGlowyNaBoisku } from "../../../../engine/lista2Reszta/naZywo";
import { sledzZawodnika, wybierzDecyzje, wejscieZLawki } from "../../../../engine/meczNaZywo"; // 2.0.3: mecz z oczu zawodnika (oba tryby)
import { HudOczu, DecyzjaOczu, DziennikOczu, OstatniGlos } from "../../../mecz/PanelOczu";
import { decydujeGracz, dograjDoKonca, krokMinuty, mowaTreneraAI, mowaWPrzerwie, NAZWA_NAST, okrzyk, OKRZYKI, podpowiedzi, przerwa, rozpocznijMeczNaZywo, tekstMinuty, wynikKarnych, zmianaGracza, zmianaWstrzasnieniaGracza, zmienTaktyke, type MeczLive, type OpcjeStartu, type Mowa, type Okrzyk } from "../../../../engine/meczNaZywo";
import { maOswietlenie } from "../../../../engine/sezon";
import { pilkaDlaMeczu } from "../../../../engine/pilki";
import { PodgladPilki } from "../../../PodgladPilki";
import { jestDerby } from "../../../../engine/derby";
import { godzinaMeczu } from "../../../../engine/zywySwiat";
import type { Klub, Nastawienie, StanGry } from "../../../../engine/types";
import { Herb, kluczHerbu, uriHerbu } from "../../../Herb";
import { strojMeczu } from "../../../naszywkiObraz";
import { HERBY } from "../../../../data/herby";
import { LogoLigi } from "../../../LogoLigi";
import { CZCIONKA, K, st, G, web } from "../../../styl";
import { dobierzStroje, dostepneStroje, kity, type Kit } from "../../../strojeDane";
import { strojeTegoMeczu } from "../../silnik/obraz/PortretMeczowy";
import { pogodaZapasowaMeczu, zKompletemSedziow, zZimaSedziow } from "../../../three/strojSedziego3d";
import { kolegiumZWoj } from "../../../../engine/generatorSedziow/stroje";
import { StrojSvg } from "../../../StrojSvg";
import { Dotknij360 } from "../../../stroj360/Stroj360";
import { M, akcentA } from "../../../motyw";
import type { Kamera, MeczZewn3D, PowtorkaAkcji, Ustawienia3D } from "../../../three/Mecz3D";
import { Mecz3D, MeczGrany3D, Szatnia3D } from "./leniwe/trojwymiar";
import { MostOprawy3D } from "../../../transmisja/most3d";
import { PowlokaPozioma } from "../../../mecz3d/PowlokaPozioma";
import { przedmeczNadaPowitanie } from "../../../mecz3d/przedmecz/flaga";
import { ustawPorePowitania } from "../../../komentarz3d/poraPowitania";
import { poraMeczu } from "../../../mecz3d/poraMeczu"; // silnik 3D ładowany przy pierwszym meczu
import { CeremoniaPucharu3D } from "../../../leniwe/ceremonia";
import { grajMotywPrzedmeczu, maMotywPrzedmeczu } from "../../../hymnPrzedmeczu"; // motyw przy wyjściu drużyn (wspólny z mecz3d/przedmecz) // wręczenie trofeum po finale (3D, osobny kawałek)
import { PrzedMeczem } from "./PrzedMeczem";
import { meczPodwyzszonegoRyzyka, planZabezpieczenia, polewaczkaNaMeczu, ryzykoIncydentow } from "../../../../engine/bezpieczenstwo";
import { akcjeKibicow, dojazdKibicow, pozdrowieniaZgod, sektorGosci } from "../../../../engine/kibice";
import { barwyKlubu } from "../../../../data/barwy";
import { NowyMecz3D, nowyMecz3DMozliwy } from "../../../NowyMecz3D"; // nowy mecz 3D do grania (public3d/mecz3d-nowy)
import { nazwaWyswietlana, tekstZAliasami } from "../../../../data/aliasyNazwKlubow"; // aliasy nazw: tylko ekran i głos (m.komentarz, m.transmisja w zapisie — z kluczem)
import { kulturaTrybun } from "../../../../engine/flagi";
import { kontekstReprezentacji } from "../../../../engine/generatorNaszywek/reprezentacje"; import { druzynaKibicow } from "../../../../engine/kibiceRelacje/druzyna"; import { barwyZagraniczne } from "../../../../data/ekipyZagraniczne"; import { flagiZgodNaMecz, wsparcieMeczu } from "../../../../engine/kibiceRelacje/wsparcie"; import { flagiMiejscowosci, flagiNaWyjazd } from "../../../../engine/mapaKibicow";
import { PlotFlag2D, PlotFlag2DGosci } from "../../../FlagaSvg";
import { doGlosu } from "../../../../engine/przyspiewki";
import { pogodaWDniuMeczu } from "../../../../engine/pogoda";
import { reakcjaKlubu } from "../../../../engine/zadyma";
import { przerwaPokazu } from "../../../../engine/generatorKibicow/pokazPiro";
import { planOpraw } from "../../../../engine/oprawy";
import { zgodaKibicow } from "../../../../engine/kibice";
import { grafika3D, lekkaGrafika } from "../../../leniwe/grafika";
import { MenuPauzy, WstepnePortrety } from "../../../mecz/MenuPauzy"; // 2.1.22
import { EkranRozgrzewki, pierwszaKlatkaSceny } from "../../../magazyn/Rozgrzewka";
import { AnalizaPrzerwy } from "../../../mecz/AnalizaPrzerwy"; // P48
import { zapiszPowtorke } from "../../../../engine/powtorkaMeczu"; // P50
import { kluczSceny, przygotujWznowienie, przySchowaniuKarty, usunZapisSceny, zapiszScene, zarejestrujScene } from "../../../magazyn/zapisMeczuKrok"; // 2.1.22 (sesja 2)
import { czyWyciszony, gwizdek, startDzwieku, stopDzwieku, wycisz } from "../../../three/dzwiek";
import { dzwiekMeczu, ustawWyciszenieMeczu, wyciszonyMecz } from "../../../dzwiek/dzwiekMeczu";
import { dzwiekMinuty, startZMeczu } from "../../../dzwiek/relacja";
import { dzwiek3DNowy } from "../../../dzwiek/zgodnosc";
import { duetZMeczu } from "../../../komentarz3d/duetZMeczu";
import { NAZWY_TRYBOW, komentarzGlos, subskrybujKomentarz, trybKomentarza, ustawTrybKomentarza, type TrybKomentarza } from "../../../komentarz3d/ustawienia";
import { wlaczDzwiekPrzestrzenny } from "../../../leniwe/dzwiekPrzestrzenny";
import { glosWlaczony, mow, plecZImienia, ustawGlos, zamilknij } from "../../../three/glos";
import { glosyAktywne, osobaGlosu, silnikGlosow, wlasnyGlos } from "../../../glosy/stan";
import { profilGlosu, rozsunGlos, type RolaGlosu } from "../../../glosy/generator";
import { liczba, dec, zl } from "../../../format";
import { potwierdz } from "../../../okna";
import { TwarzZawodnika } from "../../../Twarz"; // plansze transmisji: portrety przez Twarz (zdjęcie gracza — generator wizerunku)
import { grafikaStacji, krokTransmisji, podpisGlosu, startTransmisji } from "../../../../engine/generatorTransmisji";
import type { OprawaMeczu } from "../../../../engine/generatorPucharow/oprawa";
import { analizaMeczu, oprawaMeczuLive, opisOprawy, pilkaZimowaMeczu, profilGrafikiTV, zapiszAnalize } from "../../../../engine/realizmMeczu"; // realizm meczu i transmisji
import { BelkaTV, KartaOprawy, PlanszaSkladow } from "../../../realizm/GrafikaTV";
import { oprawaRozgrywek } from "../../../../engine/realizmMeczu/oprawaRozgrywek"; // oprawa transmisji wg rozgrywek (liga / runda PP / faza UEFA)
import { PasekKolejkiTV, PlanszaOtwarciaTV, PlanszaSkladowLigi, PlanszaWynikuTV, PrzerywnikPowtorki, TabelaNaZywoTV } from "../../../realizm/OprawaTV";
import { sedziaNaZywo } from "../../../../engine/generatorSedziow/obsada";
import { kwestieGola, spikerMeczu } from "../../../../engine/spiker";
import { opcjeGlosuSpikera, powiedzSpiker } from "../../../spiker";
import { oprawaTVAktywna, WarstwaOprawyTV } from "../../../realizm/oprawaTV/WarstwaOprawyTV"; // grafiki TV meczu: belki zdarzeń, VAR, tablica sędziego, stinger
import { WarstwaPlanszTV } from "../../../transmisja/plansze/WarstwaPlanszTV"; // sesja 7: plansze transmisji + API pokazPlansze dla sceny 3D
import { SekwencjaPrzedmeczowaTV } from "./realizm/oprawaTV/SekwencjaPrzedmeczowaTV";
import { StartZeSkladow } from "../../silnik/obraz/EkranSkladow"; // plansze składów przed pierwszym gwizdkiem
import { sedziaGlownyTV } from "../../../../engine/realizmMeczu/oprawaTV";
import { AnalizaMeczu } from "./realizm/AnalizaMeczu";
import { etykietaFormacji } from "../../../../engine/generatorTaktyki/formacje";
import { useUklad } from "../../../ds/responsywnosc";
import { odm, ziarnoZ, zLosem } from "../../../../engine/losuj";
import { ziarnoMeczuNaZywo } from "../../../../engine/ziarnoMeczuGracza"; // P43 (sesja 2): ziarno meczu ze stanu gry
import { ukaranyKlub } from "../../../../engine/audyt2026/rodzaj";
import { webglJakikolwiek } from "../../../sondaWebgl";

type Zakl = "relacja" | "transmisja" | "staty" | "sklady" | "taktyka" | "zmiany" | "oczy";
const KAMERY: [Kamera, string][] = [["auto", "🎬 Reżyser"], ["tv", "📺 TV"], ["bramka", "🥅 Zza bramki"], ["gora", "🛰 Z góry"], ["blisko", "🔍 Zbliżenie"], ["zawodnik", "👁 Kamera zawodnika"], ["zawodnikGora", "🛰 Nad zawodnikiem"], ["obrot", "🔄 Obrotowa (przeciągnij)"], ["trybuna", "🚩 Trybuna kibiców"]];

/** Warunki meczu: pora (wieczór pod reflektorami), pogoda wg miesiąca, frekwencja wg renomy. */
function warunki(s: StanGry, domId: string, goscId: string, puchar?: boolean, op?: OprawaMeczu): Ustawienia3D {
  const k = s.kluby[domId];
  const d = dzisiaj(s).data, mies = d.getMonth() + 1;
  const h = (s.sezon * 31 + s.kolejka * 7 + domId.length) % 100;
  const gm = godzinaMeczu(s, domId, s.kolejka, d);
  const godzM = op?.godz ?? gm.godz; // puchar: godzina z oprawy rundy (TV wieczorem pod światłami / bez świateł przed zmrokiem)
  // jedno źródło pory dnia (mecz3d/poraMeczu: data gry + godzina + miasto → słońce): noc — słońce < −6° i obiekt ma światła
  const pm = poraMeczu(s, k, { data: d, godz: godzM });
  const noc = op ? op.noc : maOswietlenie(k) && pm.noc;
  const zima = mies === 12 || mies <= 2, jesien = mies >= 10 && mies <= 11;
  const pr = (domId === s.mojKlub || goscId === s.mojKlub) ? pogodaWDniuMeczu(s, k.miasto, s.kolejka, s.ligi[k.poziom - 1]?.terminarz.length ?? 30) : undefined; // ta sama pogoda co w prognozie i w wyniku
  const zPrognozy: Ustawienia3D["pogoda"] | undefined = pr?.widok3d ?? (pr?.kod ? (pr.kod === "snieg" || pr.kod === "mroz" ? "snieg" : pr.kod === "deszcz" || pr.kod === "sztorm" ? "deszcz" : pr.kod === "mgla" ? "mgla" : "slonce") : undefined);
  const pogoda: Ustawienia3D["pogoda"] = zPrognozy ?? (zima && h % 3 === 0 ? "snieg" : (jesien || mies === 3 || mies === 4) && h % 4 === 1 ? "deszcz" : jesien && h % 9 === 2 ? "mgla" : h % 11 === 3 ? "deszcz" : "slonce");
  const pusto = domId === s.mojKlub && (s.zakazTrybun ?? 0) > 0; // kara ZPN: mecz przy pustych trybunach
  const wielkiPuchar = !!puchar && s.kluby[goscId].poziom < k.poziom; // gość z wyższej ligi w pucharze — komplet
  const widzowie = pusto ? 0 : op?.widzowie ? op.widzowie : wielkiPuchar ? Math.round(k.pojemnosc * 0.97) : Math.round(k.pojemnosc * Math.min(0.95, 0.3 + k.renoma * 0.55));
  const lekka = lekkaGrafika();
  // „złota godzina”: ok. 2,5 h przed zachodem słońca w danym miesiącu (Polska, z czasem letnim) — niskie słońce, długie cienie
  const ZACHOD = [15.9, 16.8, 17.7, 19.6, 20.4, 21.0, 20.9, 20.1, 19.0, 17.9, 16.0, 15.5];
  const hm = godzM.split(":").map(Number), godzF = (hm[0] || 0) + (hm[1] || 0) / 60, zach = ZACHOD[mies - 1];
  const wieczor = !noc && (op ? godzF >= zach - 2.5 : pm.wieczor || pm.noc); // noc bez świateł na obiekcie — co najmniej zmierzch
  const w: Ustawienia3D = { noc, wieczor, pogoda, widzowie, lekka, derby: !!jestDerby(s, domId, goscId), pusto, godz: godzM };
  // kontrola wizualna (scripts/zrzuty): localStorage „dz_zrzuty_warunki” = {"noc":true,"pogoda":"deszcz",...} nadpisuje porę i pogodę
  try { const t = typeof window !== "undefined" ? window.localStorage?.getItem("dz_zrzuty_warunki") : null; if (t) Object.assign(w, JSON.parse(t)); } catch { /* brak */ }
  return w;
}

const KLUCZ_LIVE = "dz_mecz_live";
/** Zapisany mecz w trakcie (ta sama kariera, sezon, kolejka i para) — do wznowienia po zamknięciu przeglądarki. */
export function zapisanyMecz(s: StanGry, para: [string, string]): { m: MeczLive; kond: Record<string, number> } | null {
  try {
    const raw = typeof window !== "undefined" ? window.localStorage.getItem(KLUCZ_LIVE) : null; if (!raw) return null;
    const z = JSON.parse(raw);
    if (z.kariera !== (s.slotId ?? s.mojKlub) || z.sezon !== s.sezon || z.kolejka !== s.kolejka || z.para[0] !== para[0] || z.para[1] !== para[1]) return null;
    return { m: z.m, kond: z.kond };
  } catch { return null; }
}
let zapisT: ReturnType<typeof setTimeout> | undefined;
function anulujOdroczenie() {
  if (zapisT !== undefined) clearTimeout(zapisT);
  zapisT = undefined;
}
export const usunZapisMeczu = () => {
  anulujOdroczenie();
  try { window.localStorage.removeItem(KLUCZ_LIVE); } catch { /* brak magazynu */ }
  usunZapisSceny();
};
/** Zapis meczu w trakcie: okrojony (ostatnie 40 komentarzy, tylko skróty z golami) i odroczony — bez przycięcia obrazu po golu. */
function zapiszMecz(s: StanGry, para: [string, string], m: MeczLive) {
  anulujOdroczenie();
  zapisT = setTimeout(() => { zapisT = undefined; zapiszTeraz(s, para, m); }, 400);
}
function zapiszTeraz(s: StanGry, para: [string, string], m0: MeczLive) {
  const m: MeczLive = { ...m0, komentarz: m0.komentarz.slice(0, 40), skroty: (m0.skroty ?? []).filter((k) => k.gol).slice(-8) };
  try {
    const kond: Record<string, number> = {};
    for (const id of [...m.dom.zagrali, ...m.dom.lawka, ...m.gosc.zagrali, ...m.gosc.lawka]) kond[id] = s.zawodnicy[id]?.kondycja ?? 0;
    window.localStorage.setItem(KLUCZ_LIVE, JSON.stringify({ kariera: s.slotId ?? s.mojKlub, sezon: s.sezon, kolejka: s.kolejka, para, m, kond }));
    zapiszScene(kluczSceny(s, m0), m0.min); // 2.1.22 (sesja 2): stan sceny 3D w środku minuty (magazyn/zapisMeczuKrok)
    return true;
  } catch { return false; }
}

/** Przywracamy kondycję poza meczem dopiero po zapisaniu stanu na boisku. */
function zapiszPrzedWyjsciem(s: StanGry, para: [string, string], m: MeczLive) {
  anulujOdroczenie();
  if (!zapiszTeraz(s, para, m)) return false;
  for (const [id, k] of Object.entries(m.kondStart)) if (s.zawodnicy[id]) s.zawodnicy[id].kondycja = k;
  return true;
}

/** Mecz spoza świata klubowego (reprezentacje świata, „Obejrzyj”): pora i pogoda z miejsca meczu, obsada sędziowska (neutralna),
 *  komplet sędziów UEFA/FIFA. Opcjonalne — bez tego ekran zakłada mecz klubowy. */
export interface MeczZewn extends MeczZewn3D { ust?: Partial<Ustawienia3D>; kitSedziow?: "uefa" | "fifa" }

export function MeczNaZywo({ s, para, puchar, zewn, onKoniec, onAnuluj, zawodnikId, opcje: opcjeStartu }: { /** 2.0.3: kariera zawodnika — mecz z oczu tego zawodnika (gracz jest piłkarzem: bez taktyki i zmian menedżera) */ zawodnikId?: string;
  /** składy podane z góry (kariera zawodnika: mecz juniorów — kadry akademii obu klubów) */ opcje?: OpcjeStartu; s: StanGry; para: [string, string]; puchar?: { nazwa: string; dogrywka: boolean; neutralny: boolean; remis?: boolean; bilans?: { d: number; g: number }; oprawa?: OprawaMeczu }; zewn?: MeczZewn; onKoniec: (m: MeczLive) => void; onAnuluj: () => void }) {
  useEffect(() => oznaczEkran("mecz"), []); // czarna skrzynka + pasek nowej wersji czeka
  useEffect(() => { wyciszMuzyke(true); return () => wyciszMuzyke(false); }, []); // soundtrack cichnie na czas transmisji
  const [m] = useState<MeczLive>(() => {
    const z = zapisanyMecz(s, para);
    if (z) { for (const [id, k] of Object.entries(z.kond)) if (s.zawodnicy[id]) s.zawodnicy[id].kondycja = k; z.m.komentarz.unshift({ min: `${z.m.min}'`, typ: "info", tekst: "▶ Wznowiono zapisany mecz." }); przygotujWznowienie(kluczSceny(s, z.m), z.m.min); return z.m; }
    // P43 (sesja 2): ziarno meczu ustalone ze stanu gry przed startem (engine/ziarnoMeczuGracza) — zapis przed „GRAJ” i wczytanie
    // dają ten sam mecz co gra bez przerwy (obie kariery). Mecz spoza świata klubowego (zewn) i podane ziarno — jak dotąd.
    const nm = rozpocznijMeczNaZywo(s, para[0], para[1], zewn || opcjeStartu?.ziarno != null ? opcjeStartu : { ...opcjeStartu, ziarno: ziarnoMeczuNaZywo(s, para[0], para[1]) });
    const oprawaStartu = () => { // bezpieczeństwo meczu: plan ochrony (u siebie płaci klub), ryzyko incydentów, oprawa na start
      const u = warunki(s, para[0], para[1], !!puchar, puchar?.oprawa), kd0 = s.kluby[para[0]], kg0 = s.kluby[para[1]];
      const pr = !!kd0 && meczPodwyzszonegoRyzyka(s, kd0, kg0, !!u.derby), polewaczka = polewaczkaNaMeczu(kd0, u.widzowie, pr); // kosa też: ten sam plan co w rozliczeniu po meczu
      const plan = para[0] === s.mojKlub ? planZabezpieczenia(s, kd0, u.widzowie, pr, kg0) : undefined;
      nm.bezp = { ryzyko: ryzykoIncydentow(s, kd0, kg0, u.widzowie, !!u.derby, plan), plan, derby: !!u.derby, widzowie: u.widzowie, poziom: kd0?.poziom, polewaczka }; // poziom → skala zadymy (engine/zadyma.ts)
      // oprawy — kilka w meczu (derby, zgody, wielkie mecze), każda inna, nigdy się nie powtarza
      const dn = jestDerby(s, para[0], para[1]), zg = zgodaKibicow(s, kd0, kg0);
      const sg0 = sektorGosci(s, kd0, !!u.derby);
      const planOp = u.widzowie > 0 ? planOpraw(s, kd0, kg0, { derby: dn, zgoda: zg, puchar: !!puchar, final: !!puchar && /(^|\s)finał/i.test(puchar.nazwa) && !/finału/i.test(puchar.nazwa), gosci: sg0.zamkniety ? 0 : sg0.miejsca, silaD: kulturaTrybun(s, kd0).pirotechnika, silaG: kulturaTrybun(s, kg0).pirotechnika }) : [];
      nm.oprawyPlan = planOp; nm.incydenty = [];
      if (zg) {
        nm.zgodaMecz = true; nm.bezp.ryzyko *= 0.08; // przyjaciele nie robią sobie zadym
        nm.komentarz.unshift({ min: "0'", typ: "kibice", tekst: `🤝 ${zg} — mecz przyjaźni! Kibice ${dopKlubu(kd0.nazwa)} i ${kg0.nazwa} siedzą razem, przemieszani w swoich barwach: szaliki obu klubów, flagi obok siebie na jednym płocie, klatka gości otwarta i pusta.` });
        nm.komentarz.unshift({ min: "0'", typ: "kibice", tekst: `🎵 Wspólny okrzyk przed gwizdkiem: „${kd0.nazwa.split(" ")[0]} i ${kg0.nazwa.split(" ")[0]} — zgoda na wieki!”` });
      }
      for (const p of planOp) {
        nm.incydenty.push({ typ: "oprawa", min: p.min, sektor: p.sektor, opis: `Oprawa ${p.sektor === "gosci" ? "gości" : "gospodarzy"}: ${p.o.opis}`, opanowany: true });
        if (p.o.obrazliwa) { nm.incydenty.push({ typ: "transparent", min: p.min + 1, sektor: p.sektor, opis: "Obraźliwa oprawa wobec rywala — delegat w protokole.", opanowany: true }); nm.bezp.ryzyko = Math.min(0.95, nm.bezp.ryzyko * 1.3); }
        if (p.o.pirotechnika) nm.incydenty.push({ typ: "race", min: p.min + 1, sektor: p.sektor, opis: "Pirotechnika podczas oprawy — zamaskowani odpalają race i stroboskopy.", opanowany: true, ...(przerwaPokazu(p.o) ? { przerwa: przerwaPokazu(p.o) } : {}) });
      }
      nm.oprawa = planOp.find((p) => p.sektor === "gospodarzy" && p.min === 0)?.o; nm.oprawaGosci = planOp.find((p) => p.sektor === "gosci" && p.min <= 1)?.o;
      for (const p of planOp.filter((x) => x.min <= 1)) nm.komentarz.unshift({ min: "0'", typ: "kibice", tekst: `🎆 ${p.sektor === "gosci" ? "Klatka gości" : "Trybuna gospodarzy"}: ${p.o.opis}` });
      const sg = sektorGosci(s, kd0, !!u.derby);
      const gosci = u.widzowie > 0 && !sg.zamkniety ? Math.min(sg.miejsca, Math.round(sg.miejsca * (u.derby ? 0.95 : 0.35 + kg0.renoma * 0.5))) : 0;
      nm.kultura = { dom: kulturaTrybun(s, kd0), gosc: kulturaTrybun(s, kg0) }; nm.kultura.dom.flagi = flagiZgodNaMecz(s, nm.kultura.dom.flagi, kg0); nm.kultura.gosc.flagi = flagiZgodNaMecz(s, nm.kultura.gosc.flagi, kd0);
      if (!kontekstReprezentacji(s)) { const zi = `${s.sezon}|${s.kolejka}`, D = druzynaKibicow(s, kd0).nazwa, G = druzynaKibicow(s, kg0).nazwa, kd1 = nm.kultura.dom, kg1 = nm.kultura.gosc; kg1.flagi = flagiNaWyjazd(kg1.flagi, kd0.miasto, kd0.woj); kd1.flagi = [...kd1.flagi, ...flagiMiejscowosci(D, kd1.flagi, kd0.miasto, kd0.woj, zi)]; kg1.flagi = [...kg1.flagi.slice(0, 2), ...flagiMiejscowosci(G, kg1.flagi, kd0.miasto, kd0.woj, zi, 4), ...kg1.flagi.slice(2)]; } // KM1
      { const nf = u.widzowie > 0 ? nm.kultura.dom.flagi.filter((f) => f.nowa) : []; if (nf.length) nm.komentarz.unshift({ min: "0'", typ: "kibice", tekst: `🚩 Na płocie młyna nowa flaga: ${nf.map((f) => `„${f.tekst}”`).join(", ")}.` }); }
      nm.akcjeKibicow = akcjeKibicow(s, kd0, kg0, !!u.derby, pr, gosci); nm.akcjeIdx = 0; { const gr = nm.akcjeKibicow.find((x) => x.graffiti); if (gr) nm.graffitiSektora = gr.graffiti; }
      for (const a of nm.akcjeKibicow.filter((x) => x.min === 0)) nm.komentarz.unshift({ min: "0'", typ: "kibice", tekst: a.tekst });
      const a0 = nm.akcjeKibicow.find((x) => x.min === 0 && x.transparent); if (a0) nm.transparentTeraz = { tekst: a0.transparent!, sektor: a0.sektor, min: 0 };
      nm.akcjeIdx = nm.akcjeKibicow.filter((x) => x.min === 0).length;
      // zgody, układy i obóz przyjeżdżają wesprzeć (na derby tłumnie, na zwykłe mecze — zgody z okolicy)
      if (u.widzowie > 0) {
        const ob = /,\s*([^,(]+?)\s*(?:\(|$)/.exec(puchar?.oprawa?.obiekt ?? "")?.[1], { dom: wd, gosc: wg } = wsparcieMeczu(s, kd0, kg0, { derby: !!u.derby, goscie: gosci, ...(ob ? { miejsce: { miasto: ob } } : {}) }) /* finał na neutralnym stadionie: odległości do tego miasta */, op = (l: typeof wd) => l.slice(0, 6).map((x) => `${x.klub.nazwa} (${x.osob} os.)`).join(", "), doT = (l: typeof wd) => l.map((x) => ({ nazwa: x.klub.nazwa, kolory: barwyZagraniczne[x.klub.nazwa] ?? barwyKlubu(x.klub.nazwa), osob: x.osob })); // ZG2: kto i ilu — ta sama lista w relacji, na trybunie 3D i w komunikatach
        nm.wsparcie = { dom: doT(wd), gosc: doT(wg) };
        if (wd.length) nm.komentarz.unshift({ min: "0'", typ: "kibice", tekst: `🤝 W młynie gospodarzy także kibice: ${op(wd)}${wd.length > 6 ? ` i inni (${wd.length})` : ""}.` });
        if (wg.length) nm.komentarz.unshift({ min: "0'", typ: "kibice", tekst: `🤝 W sektorze gości obok kibiców ${dopKlubu(kg0.nazwa)} stoją: ${op(wg)}.` });
        if (wg.length) nm.komentarz.unshift({ min: "0'", typ: "kibice", tekst: `🧣 W klatce szaliki zgodowe pół na pół (${kg0.nazwa.split(" ")[0]} – ${wg[0].klub.nazwa.split(" ")[0]}), bluzy z herbami obu klubów, wspólna flaga „ZGODA” na płocie.` });
        if (wd.length) nm.komentarz.unshift({ min: "0'", typ: "kibice", tekst: `🧣 Na trybunie gospodarzy obok barw ${kd0.nazwa} widać też szaliki i koszulki ${wd.slice(0, 3).map((k) => k.klub.nazwa).join(", ")} — przed meczem wymiana szali na znak przyjaźni.` });
        if (u.derby && wd.length + wg.length > 3) nm.bezp.ryzyko = Math.min(0.95, nm.bezp.ryzyko * 1.2);
        if (wg.length) nm.momentum -= 0.05 * Math.min(4, wg.length); if (wd.length) nm.momentum += 0.05 * Math.min(4, wd.length);
      }
      { const t = dojazdKibicow(s, kg0, kd0, gosci, !!u.derby); if (t) nm.komentarz.unshift({ min: "0'", typ: "kibice", tekst: t }); }
      { const pz = pozdrowieniaZgod(s, kd0, s.kolejka, kg0); if (pz && u.widzowie > 0) (nm.akcjeKibicow ??= []).push({ min: 20 + (ziarnoZ(`pozdrowienia|${nm.dom.klubId}|${nm.gosc.klubId}|${s.sezon}|${s.kolejka}`) % 50), sektor: "gospodarzy", tekst: pz }); }
      const kd0Poz = s.kluby[s.mojKlub]?.poziom ?? 9;
      if (gosci > 0) nm.sektorGosci = gosci; // jawne pole zamiast wykrywania z tekstu komentarza (B58)
      if (gosci > 0) nm.komentarz.unshift({ min: "0'", typ: "kibice", tekst: (kd0Poz <= 4) ? `🧱 Sektor gości („klatka”, ogrodzenie 2,2 m): ${liczba(gosci)} kibiców ${dopKlubu(kg0.nazwa)} na ${odm(sg.miejsca, "miejsce", "miejsca", "miejsc")} (${Math.round(sg.procent * 100)}% stadionu; wymóg licencyjny min. 5%).` : `🧱 Kibice gości: ${liczba(gosci)} ${zKlubem(kg0.nazwa)} w wydzielonej części trybuny.` });
      if (plan) nm.komentarz.unshift({ min: "0'", typ: "info", tekst: plan.masowa ? `🛡 Zabezpieczenie: ${plan.ochroniarze} stewardów, ${plan.koordynatorzy} koordynatorów${plan.zgodne ? "" : " (PONIŻEJ minimum z ustawy!)"} · policja z urzędu: ${plan.policja} funkcjonariuszy${plan.podwyzszoneRyzyko ? " — mecz podwyższonego ryzyka" : ""}${polewaczka ? ", polewaczka w gotowości przy stadionie" : ""} · karetka na stadionie.` : `🛡 Porządek zapewnia ${plan.ochroniarze} porządkowych klubu (to nie jest impreza masowa).` });
    }; nm.los ? zLosem(nm.los, oprawaStartu) : oprawaStartu(); // P43 (sesja 2): oprawa i ryzyko z ziarna meczu (po wczytaniu te same)
    if (puchar) {
      nm.puchar = { nazwa: puchar.nazwa, dogrywka: puchar.dogrywka, remis: puchar.remis, bilans: puchar.bilans, transmisja: puchar.oprawa?.transmisja, obiekt: puchar.oprawa?.obiekt }; // m.puchar → Mecz3D (naszywki, piłka) + stacja rundy
      if (puchar.neutralny) nm.atut = 1;
      if (puchar.oprawa?.opis.length) nm.komentarz.unshift({ min: "0'", typ: "info", tekst: `${puchar.oprawa.obiekt ? `🏟 ${puchar.oprawa.obiekt}. ` : ""}${puchar.oprawa.opis.filter((x) => !x.startsWith("🏟")).join(" ")}`.trim() }); // oprawa rundy: TV, premia, światła, przeniesienie
      nm.komentarz.unshift({ min: "0'", typ: "info", tekst: `🏆 ${puchar.nazwa}. ${puchar.remis ? "Pierwszy mecz dwumeczu — remis możliwy, rozstrzygnięcie w rewanżu." : puchar.bilans ? `Rewanż — pierwszy mecz ${puchar.bilans.g}:${puchar.bilans.d} dla gości; przy remisie w dwumeczu dogrywka 2×15 min i rzuty karne.` : `Mecz o wszystko — przy remisie ${puchar.dogrywka ? "dogrywka 2×15 min, a potem rzuty karne" : "od razu rzuty karne (regulamin związku)"}.`}${puchar.neutralny ? " Neutralny obiekt — bez atutu własnego boiska." : ""}` });
    }
    return nm;
  });
  const kz = !!zawodnikId; // kariera zawodnika: gracz jest piłkarzem
  // zawodnik poza kadrą meczową ogląda mecz drużyny (z trybun) — bez oczu i decyzji, ale też bez taktyki menedżera
  const wKadrze = !!zawodnikId && [...m.dom.naBoisku, ...m.dom.lawka, ...m.dom.zagrali, ...m.gosc.naBoisku, ...m.gosc.lawka, ...m.gosc.zagrali].includes(zawodnikId);
  useState(() => { if (zawodnikId && wKadrze && m.oczy?.id !== zawodnikId) sledzZawodnika(m, zawodnikId, "zawodnik", true); return 0; }); // raz, przed pierwszym renderem (wznowiony mecz ma oczy w zapisie)
  const [pauzaDecyzji, setPauzaDecyzji] = useState(true); // pauza w kluczowym momencie (wybór decyzji)
  const [listaSledz, setListaSledz] = useState(false);
  const ust = useMemo(() => ({ ...warunki(s, para[0], para[1], !!puchar, puchar?.oprawa), ...zewn?.ust }), []);
  useMemo(() => { try { ustawPorePowitania(para[0], para[1], ust); } catch { /* — */ } }, [ust]); // 2.1.27: pora powitania komentatora = pora sceny
  const [wersja, setWersja] = useState(0);
  const [nowy3D, setNowy3D] = useState(false); // nowy mecz 3D: ramka na cały ekran, wynik wraca do `m`
  const uk = useUklad(); // ds/responsywnosc
  const [opcje, setOpcje] = useState(false);
  const [predkosc, setPredkosc] = useState(0);
  const [ostatniaPr, setOstatniaPr] = useState(1);
  useEffect(() => przySchowaniuKarty(() => { if (!m.koniec) { anulujOdroczenie(); zapiszTeraz(s, para, m); } }), []); // eslint-disable-line react-hooks/exhaustive-deps -- 2.1.22: iOS ubija karty w tle — zapis od razu
  const [rozgrzany, setRozgrzany] = useState(false); // 2.1.22 (sesja 2): ekran wczytywania przed obrazem meczu (scena 3D + portrety, maks. 1 s)
  useEffect(() => { if (!bez3D) void Mecz3D.wczytaj().catch(() => undefined); }, []); // eslint-disable-line react-hooks/exhaustive-deps -- kawałek sceny 3D pobierany już w przedmeczu
  const tempoSpikera = useRef(0); // 2.1.24: spiker zawodów nad nową sceną — milknie przy tempie > 2× i w menu pauzy (jak Mecz3D)
  const [menuPauzy, setMenuPauzy] = useState(false); // 2.1.22: menu pauzy (statystyki, skład, formacja, dźwięk) — mecz/MenuPauzy
  tempoSpikera.current = menuPauzy ? 99 : predkosc;
  const [kamera, setKamera] = useState<Kamera>(wKadrze ? "zawodnik" : "auto");
  const [zakl, setZakl] = useState<Zakl>(wKadrze ? "oczy" : "relacja");
  const [tylkoAkcje, setTylkoAkcje] = useState(false);
  const [autoPauza, setAutoPauza] = useState(true);
  const [powt, setPowt] = useState(false);
  const [ceremonia, setCeremonia] = useState(false); // finał STS PP / Superpuchar — wręczenie trofeum w 3D
  const [powtAkcji, setPowtAkcji] = useState<PowtorkaAkcji | null>(null); // powtórka na żądanie (bez rozgrywania minuty)
  // mecz zawsze w 3D (każdy szczebel, sparingi, puchary, skróty); 2D wyłącznie awaryjnie — brak WebGL albo awaria kontekstu/kawałka 3D.
  // Słabsze telefony: auto-jakość w Mecz3D obniża poziom obrazu (cienie, efekty, rozdzielczość), zamiast przełączać na 2D.
  const [bez3D, setBez3D] = useState(() => Platform.OS !== "web" || !webglDostepny());
  // nowa scena meczu (mecz3d/MeczGrany3D) — domyślna; stara three/Mecz3D tylko jako zapas po błędzie WebGL / utracie kontekstu
  const [staraScena, setStaraScena] = useState(() => { try { return localStorage.getItem("dz_scena_meczu") === "stara"; } catch { return false; } });
  const nowaScena = !bez3D && !staraScena; const [scenkaM, setScenkaM] = useState<"przerwa" | "koniec" | null>(null), [planszaM, setPlanszaM] = useState<EtapPlanszy | null>(null), [powodM, setPowodM] = useState<string | null>(null), [skrotN, setSkrotN] = useState<number | null>(null), zakonczRef = useRef<(() => void) | null>(null), wyjdzRef = useRef<(() => void) | null>(null); // [mecz3d] 2.1.24 (e): powtórki i skróty w nowej scenie (MeczGrany3D)
  const [panelMeczu, setPanelMeczu] = useState(false);
  // strona meczu (komentarz, statystyki, zmiany — pod nową sceną, widoczna w „☰”) montowana chwilę po GRAJ: osobne zadanie,
  // nie w tej samej klatce co zdjęcie ekranu przedmeczowego (długie zadanie po GRAJ na słabym telefonie)
  const [stronaGotowa, setStronaGotowa] = useState(false);
  // zapis krok po kroku (sesja 2, magazyn/zapisMeczuKrok): scena podpina migawkę rdzenia i siatek; zapis i wznowienie wywołuje zapis silnika
  const odpnijScene = useRef<(() => void) | null>(null); useEffect(() => () => { odpnijScene.current?.(); odpnijScene.current = null; }, []); // 2.3.0 (pamięć): po wyjściu puste, inaczej każdy zapamiętany przycisk tego ekranu trzyma cały mecz
  const [schodzi, setSchodzi] = useState<string | null>(null);
  const [kom, setKom] = useState<string | null>(null);
  const [glosno, setGlosno] = useState(!czyWyciszony() && !wyciszonyMecz());
  const [trybKom, setTrybKom] = useState<TrybKomentarza>(trybKomentarza()); // łatka 1.8: komentarz meczu 3D — głos / wył. (2.3.0: bez napisów)
  useEffect(() => subskrybujKomentarz(() => setTrybKom(trybKomentarza())), []);
  const [startTxt, setStartTxt] = useState(() => m.min === 0);
  useEffect(() => { // motyw przedmeczowy UEFA (własna kompozycja gry, ui/hymnUefa.ts — leniwie) przy wyjściu drużyn; cichnie z pierwszym gwizdkiem
    if (!startTxt || !puchar || !maMotywPrzedmeczu(puchar.nazwa)) return;
    return grajMotywPrzedmeczu(puchar.nazwa); // 2.1.25: wspólne z przedmeczem nowej sceny (ui/hymnPrzedmeczu)
  }, [startTxt]);
  const [przed, setPrzed] = useState(() => !zawodnikId && m.min === 0 && !m.przedmecz?.gotowe); // kariera zawodnika: odprawę robi trener AI
  useEffect(() => { if (przed || stronaGotowa) return; const t = setTimeout(() => setStronaGotowa(true), 450); return () => clearTimeout(t); }, [przed, stronaGotowa]);
  const [wyborStroju, setWyborStroju] = useState<[number, number]>(() => { const st0 = dobierzStroje(s.kluby[para[0]], s.kluby[para[1]], para[0] === s.mojKlub ? "dom" : "gosc"); return para[0] === s.mojKlub ? st0.wyborDom : st0.wyborGosc; });
  const stroje = useMemo(() => zZimaSedziow(zKompletemSedziow(dobierzStroje(s.kluby[para[0]], s.kluby[para[1]], para[0] === s.mojKlub ? "dom" : "gosc", wyborStroju), s.ligi[m.poziom - 1]?.nazwa ?? "", m.poziom, zewn?.kitSedziow === "uefa" ? "Liga Mistrzów" : puchar?.nazwa, zewn?.kitSedziow === "fifa", kolegiumZWoj(s.kluby[para[0]]?.woj), s.sezon),
    // 2.1.24 [stroje]: ubiór zimowy sędziów (długi rękaw, w mrozie rękawiczki) — ta sama reguła i miesiąc gry co bluzy przedmeczowe zawodników
    { ...pogodaZapasowaMeczu(dzisiaj(s).data.getMonth() + 1, ust.pogoda), klucz: `${para[0]}-${para[1]}` }, { id: `sedzia-${para[0]}-${para[1]}`, dna: (() => { try { return sedziaNaZywo(s, m).obsada.glowny.dna; } catch { return undefined; } })() }), [wyborStroju]); /* świat reprezentacji: komplet UEFA (jeden zestaw dla rozgrywek UEFA) albo z odznaką FIFA */ // studio sędziów: komplet z rozgrywek
  // klucz budowy sceny 3D: składy i stroje z chwili montażu; po odprawie (GRAJ) — raz, jeśli się zmieniły (zmiany w meczu nie przebudowują)
  strojeTegoMeczu(stroje, m);
  const podpisSceny = () => `${m.dom.naBoisku.join(",")}|${m.gosc.naBoisku.join(",")}|${JSON.stringify(stroje)}`;
  const [kluczSceny3d, setKluczSceny3d] = useState(podpisSceny);
  useEffect(() => { if (!przed) setKluczSceny3d((k) => { const p = podpisSceny(); return k === p ? k : p; }); }, [przed]); // eslint-disable-line react-hooks/exhaustive-deps
  const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId];
  // głosy neuronowe: przed meczem przygotowujemy w tle zapowiedzi spikera (strzelcy gospodarzy — te same teksty i parametry co w mow()),
  // żeby pierwsze kwestie grały bez czekania na syntezę (glosy/silnik.przygotuj → pamięć wypowiedzi)
  useEffect(() => { // 2.1.18: spiker stadionu gospodarza (engine/spiker) — te same osoba i parametry co w ui/spiker/powiedzSpiker
    if (!glosyAktywne() || !glosWlaczony()) return;
    let sp: ReturnType<typeof spikerMeczu>; try { sp = spikerMeczu(s, m); } catch { return; }
    const rola: RolaGlosu = "spiker", og = opcjeGlosuSpikera(sp, 0.9);
    const profil = rozsunGlos(profilGlosu(rola, { kto: sp.kto, dna: sp.dna, plec: sp.plec, wiek: sp.wiek, region: sp.region, wlasny: wlasnyGlos(sp.kto) }));
    const teksty = [...m.dom.naBoisku, ...m.dom.lawka].map((id) => s.zawodnicy[id]).filter((z) => !!z && z.poz !== "BR")
      .flatMap((z) => [`Bramkę dla ${dopKlubu(kd.nazwa)} zdobył zawodnik z numerem ${z.numer ?? ""}…`, `${z.imie}…`]).map((tekst) => ({ tekst: tekst.replace(/\s+/g, " ").trim(), rola, profil, e: { emocje: og.emocje, intonacja: og.intonacja } }));
    void silnikGlosow().then((g) => g.przygotuj(teksty)).catch(() => undefined);
  }, []);
  // transmisja i komentarz (dwa głosy, studio przed/po) — engine/generatorTransmisji
  useMemo(() => { const pr = s.prognoza && s.prognoza.miasto === kd.miasto ? (s.prognoza.final ?? s.prognoza.p).kod : undefined; startTransmisji(s, m, { pogoda: pr ?? ust.pogoda, widzowie: ust.pusto ? 0 : ust.widzowie, derby: jestDerby(s, m.dom.klubId, m.gosc.klubId), godz: ust.godz, noc: ust.noc, puchar: puchar?.nazwa, stacja: puchar?.oprawa?.transmisja && puchar.oprawa.medium ? { medium: puchar.oprawa.medium, stacja: puchar.oprawa.transmisja, format: puchar.oprawa.format ?? "transmisja na żywo" } : undefined }); }, []);
  const op = useMemo(() => oprawaMeczuLive(s, m), []); // oprawa wg szczebla (boisko, media, sędziowie) — engine/realizmMeczu
  const prof = useMemo(() => profilGrafikiTV(op?.grafika ?? (m.transmisja?.ekipa.medium === "tv" ? "pelna" : "stream"), m.transmisja?.ekipa.stacja, !!op?.var), []);
  const opr = useMemo(() => { try { return oprawaRozgrywek(s, m); } catch { return undefined; } }, []); // belka, plansze i przerywniki w stylu rozgrywek
  const tvOpr = useMemo(() => oprawaTVAktywna(opr, s.sezon), []); // oprawa TV rysuje belki gola/kartki/zmiany (realizm/oprawaTV)
  const sedziaOpr = useMemo(() => { try { const tv = opr && sedziaGlownyTV(s, m, opr); if (tv) return tv; const g = sedziaNaZywo(s, m).obsada.glowny; return `${imieINazwisko(g)}`; } catch { return undefined; } }, []); // UEFA/kadry: ten sam sędzia co na planszy sędziów TV
  const moj = m.moja === "dom" ? m.dom : m.gosc;
  // kariera zawodnika: drużynę gracza prowadzi trener AI (zmiany, taktyka, mowa w przerwie — decydujeGracz w silniku); gracz ogląda
  const trenerAI = !decydujeGracz(s, moj.klubId);
  useEffect(() => {
    if (!trenerAI || !przerwa(m) || m.mowa) return;
    const t = mowaTreneraAI(s, m); const reakcja = mowaWPrzerwie(s, m, t);
    mow(m.mowaTekst ?? reakcja, "trener", { przerwij: true, kto: s.trener, plec: plecZImienia(s.trener) }); setKom(`🗣 ${s.trener}: ${m.mowaTekst ?? reakcja}`); odswiez();
  }); // eslint-disable-line react-hooks/exhaustive-deps -- sprawdzane po każdej minucie
  const odswiez = () => setWersja((v) => v + 1);
  // B18: wynik, „GOOOL!”, komentarz i lektor dopiero, gdy piłka wpadnie do siatki w 3D (sygnał onGol z Mecz3D)
  const [odslon, setOdslon] = useState<{ gd: number; gg: number; ukryj: number } | null>(null);
  const [golNapis, setGolNapis] = useState(false);
  // lektor 2D mówi głosem sprawozdawcy z duetu meczu (DNA osoby) — ten sam człowiek co w widoku 3D
  const sprawozdawca = useMemo(() => { try { return duetZMeczu(s, m, { uefa: zewn?.kitSedziow === "uefa" }).sprawozdawca; } catch { return undefined; } }, []);
  const glosSprawozdawcy = () => sprawozdawca
    ? { kto: sprawozdawca.id, dna: sprawozdawca.dna, wiek: sprawozdawca.wiek, plec: sprawozdawca.plec, intonacja: { tempo: (sprawozdawca.mowa.tempo - 1) * 0.5 } }
    : { kto: "komentator", plec: "M" as const };
  const zalegle = useRef<(() => void)[]>([]), czekaGol = useRef(false);
  const timery = useRef<ReturnType<typeof setTimeout>[]>([]); // B68: timery spikera/napisów czyszczone przy wyjściu
  useEffect(() => () => { timery.current.forEach(clearTimeout); }, []);
  const pozniej = (f: () => void, ms: number) => { timery.current.push(setTimeout(f, ms)); };
  const odslonGol = () => { if (!czekaGol.current) return; czekaGol.current = false; setOdslon(null); const z = zalegle.current; zalegle.current = []; z.forEach((f) => f()); setGolNapis(true); pozniej(() => setGolNapis(false), 3200); };

  const krok = () => {
    if (m.koniec) return;
    if (czekaGol.current) odslonGol(); // sygnał z 3D nie przyszedł — odsłoń przed kolejną minutą
    const przed = m.komentarz.length, gdP = m.gd, ggP = m.gg;
    krokMinuty(s, m);
    if (m.min % 3 === 0 || m.wazne) zapiszMecz(s, para, m); // zapis w trakcie meczu
    if (tylkoAkcje) { let n = 0; while (!m.koniec && !m.wazne && n++ < 12 && !m.sekwencja.some((p) => p.zdarzenie && p.zdarzenie !== "aut")) krokMinuty(s, m); }
    krokTransmisji(s, m);
    // komentator na głos: gole, karne, czerwone, VAR, przerwa i koniec; przy wolnym tempie także groźne akcje
    const nowe = m.komentarz.slice(0, Math.max(0, m.komentarz.length - przed)).reverse();
    const czekajNa3D = !bez3D && predkosc > 0 && (m.gd !== gdP || m.gg !== ggP);
    if (czekajNa3D) { czekaGol.current = true; setOdslon({ gd: gdP, gg: ggP, ukryj: nowe.length }); pozniej(() => odslonGol(), 15000); } // awaryjnie po 15 s
    else if (m.gd !== gdP || m.gg !== ggP) { setGolNapis(true); pozniej(() => setGolNapis(false), 3200); }
    const mowNa = (f: () => void) => { if (czekajNa3D) zalegle.current.push(f); else f(); };
    for (const c of nowe) {
      if ((c.tekst.startsWith("🎵") || c.tekst.startsWith("🎤")) && predkosc <= 2) { if (/\p{L}\*{2,}/u.test(c.tekst)) dzwiekMeczu.zdarzenie("gwizdy"); /* przekleństwo zagłuszone gwizdami, lektor go nie czyta */ mow(doGlosu(c.tekst.replace(/^(🎵|🎤)[^„]*„|”$/gu, "")), "kibice", { kto: "kibice-trybuna", plec: "M", emocje: 0.6 }); continue; }
      const wazny = c.typ === "gol" || c.typ === "karny" || c.typ === "var" || (c.typ === "kartka" && c.tekst.includes("🟥")) || (c.typ === "info" && /Koniec|Przerwa/.test(c.tekst));
      if (wazny || c.typ === "kartka" || predkosc <= 1) mowNa(() => przeczytajKomentarz(`${c.min} ${c.tekst}`)); // P118: czytnik ekranu — komentarz tekstowy (po bramce w 3D, nie przed)
      // łatka 1.8: w widoku 3D komentuje komentarz3d (zdarzenia 3D, w chwili akcji); stary lektor minut tylko w widoku 2D i tylko z głosem w ustawieniach
      if (bez3D && komentarzGlos() && glosWlaczony() && (wazny || (predkosc <= 2 && (c.typ === "akcja" || c.typ === "kartka") && Math.random() < 0.5))) mowNa(() => mow(c.tekst.replace(/\d+:\d+.*$/, ""), "komentator", { emocje: c.typ === "gol" ? 1 : c.typ === "karny" ? 0.6 : 0, przerwij: c.typ === "gol", ...glosSprawozdawcy() }));
    }
    if (m.wazne?.typ === "gol" && m.wazne.strona === "dom" && m.wazne.id) {
      const z = s.zawodnicy[m.wazne.id];
      if (z && m.gole[m.gole.length - 1]?.typ !== "samoboj" && !ust.pusto && ust.widzowie > 0) {
        // 2.1.18 (S2): spiker stadionu gospodarza (engine/spiker) — numer i imię, trybuny odkrzykują nazwisko; stan meczu (głos + napisy: ui/spiker)
        const g = m.gole[m.gole.length - 1];
        mowNa(() => pozniej(() => { try { powiedzSpiker(spikerMeczu(s, m), kwestieGola(s, m, g), { timery: timery.current }); } catch { /* bez spikera */ } }, 3500));
      }
    }
    const w = m.wazne;
    if (w) {
      if (w.typ === "przerwa" || w.typ === "koniec") { if (!nowaScena) gwizdek(true, w.typ === "koniec" ? 3 : 2); setPredkosc(0); if (nowaScena) setScenkaM(w.typ); }
      else if (autoPauza && (w.typ === "czerwona" || (w.typ === "uraz" && (w.strona === m.moja)))) { if (nowaScena) pozniej(() => { if (m.koniec) return; setPredkosc(0); setScenkaM(null); setPowodM(powodPauzy(s, m, w)); setPlanszaM("pauza"); }, 6500); else setPredkosc(0); if (w.typ === "uraz" && !trenerAI) { setZakl("zmiany"); setSchodzi(w.id ?? null); } }
    }
    dzwiekMinuty(s, m, 1400 / Math.max(0.25, predkosc || 1), { boisko: bez3D, pozniej }); // nowy dźwięk (widok 2D; w 3D gdy dzwiek3DNowy())
    if (m.oczy?.moment && pauzaDecyzji && m.oczy.decyzje) setPredkosc(0); // 2.0.3: kluczowy moment — czekamy na decyzję gracza
    odswiez();
  };
  const decyduj = (r: Parameters<typeof wybierzDecyzje>[1]) => { const b = wybierzDecyzje(m, r); if (b) setKom(b); else { zapiszMecz(s, para, m); graj(ostatniaPr || 1); } odswiez(); };
  const sledz = (id: string | null, decyzje = m.oczy?.decyzje ?? true) => { sledzZawodnika(m, id, kz ? "zawodnik" : "menedzer", decyzje); if (id) { setKamera("zawodnik"); setZakl("oczy"); } else setKamera("auto"); setListaSledz(false); zapiszMecz(s, para, m); odswiez(); };
  const jaNaLawce = kz && !!zawodnikId && (m.dom.lawka.includes(zawodnikId) || m.gosc.lawka.includes(zawodnikId));
  // dźwięk meczu: widok 2D (i 3D po podpięciu nakładki) — nowy silnik src/ui/dzwiek; przy zmianie widoku przełączenie silników
  const startNowego = () => {
    stopDzwieku(); dzwiekMeczu.start(startZMeczu(s, para[0], para[1], ust.pusto ? 0 : ust.widzowie, ust.pogoda, ust.noc, { uefa: !!puchar && /^Liga (Mistrzów|Europy|Konferencji)/.test(puchar.nazwa), derby: !!ust.derby }));
    wlaczDzwiekPrzestrzenny(s, m, { widzow: ust.pusto ? 0 : ust.widzowie, pogoda: ust.pogoda, godz: ust.godz, noc: ust.noc, wid3D: !bez3D }); // dźwięk przestrzenny (leniwie)
  };
  useEffect(() => { if (startTxt) return; if ((bez3D || dzwiek3DNowy()) && !dzwiekMeczu.aktywny) startNowego(); else if (!bez3D && !dzwiek3DNowy() && dzwiekMeczu.aktywny) { dzwiekMeczu.stop(); startDzwieku(ust.widzowie / Math.max(1, kd.pojemnosc)); } }, [bez3D]);
  useEffect(() => () => dzwiekMeczu.stop(), []);
  // widok 2D: zegar meczu bez silnika 3D
  useEffect(() => {
    if (!bez3D || predkosc <= 0 || m.koniec) return;
    const t = setInterval(krok, 1400 / predkosc);
    return () => clearInterval(t);
  });
  const graj = (v: number) => {
    setPredkosc(v); if (v > 0) { setOstatniaPr(v); setPlanszaM(null); setScenkaM(null); }
    if (startTxt) {
      setStartTxt(false); if (bez3D || dzwiek3DNowy()) startNowego(); else startDzwieku(ust.widzowie / Math.max(1, kd.pojemnosc));
      for (const u of stroje.uwagi) m.komentarz.unshift({ min: "0'", typ: "info", tekst: u });
      if (stroje.kolizja) { const kara = [5000, 3000, 2000, 1000, 500, 300, 200, 150, 100][Math.min(8, kg.poziom - 1)]; kg.kasa -= kara; s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: `⚖️ Kolizja strojów — ${kg.nazwa} ${ukaranyKlub(kg.nazwa)} kwotą ${zl(kara)} — gość musiał zagrać w stroju zlewającym się z gospodarzem.` }); }
      m.komentarz.unshift({ min: "0'", typ: "info", tekst: `👕 Stroje: ${kd.nazwa} — ${stroje.dom.pole.nazwa.toLowerCase()}, ${kg.nazwa} — ${stroje.gosc.pole.nazwa.toLowerCase()}. Sędzia w kolorze: ${stroje.sedzia.nazwa}.` });
    }
  };
  const dograj = (doPrzerwy: boolean) => { czekaGol.current = false; setOdslon(null); zalegle.current = []; dograjDoKonca(s, m, doPrzerwy); krokTransmisji(s, m); setPredkosc(0); zapiszMecz(s, para, m); odswiez(); };
  const karneW = wynikKarnych(m);
  const minuta = m.koniec ? (karneW ? `KONIEC · karne ${karneW[0]}:${karneW[1]}` : m.polowa >= 3 ? "KONIEC PO DOGRYWCE" : "KONIEC") : karneW ? `🎯 RZUTY KARNE ${karneW[0]}:${karneW[1]}` : przerwa(m) ? "PRZERWA" : m.polowa >= 3 ? `${tekstMinuty(m)} DOGRYWKA` : tekstMinuty(m);
  const posD = m.staty.posN ? Math.round((m.staty.posD / m.staty.posN) * 100) : 50;
  const nz = (id: string) => { const z = s.zawodnicy[id]; return z ? `${z.nazwisko}` : "?"; };

  const Btn = ({ t, on, akt, kol }: { t: string; on: () => void; akt?: boolean; kol?: string }) => (
    <Pressable onPress={on} style={[st.chip, { marginBottom: 6, paddingVertical: 6, paddingHorizontal: 11 }, akt && st.chipAktywny, kol ? { borderColor: kol } : null]}>
      <Text style={{ color: akt ? K.naZlocie : kol ?? K.tekst, fontSize: 12.5, fontWeight: "700", fontFamily: CZCIONKA }}>{t}</Text>
    </Pressable>
  );
  const Stat = ({ et, a, b, proc, fmt }: { et: string; a: number; b: number; proc?: boolean; fmt?: (n: number) => string }) => {
    const sum = a + b || 1;
    return (
      <View style={{ marginVertical: 4 }}>
        <View style={[st.wiersz, { justifyContent: "space-between" }]}><Text style={[st.tekst, { fontWeight: "800" }]}>{proc ? `${a}%` : fmt ? fmt(a) : a}</Text><Text style={st.maly}>{et}</Text><Text style={[st.tekst, { fontWeight: "800" }]}>{proc ? `${b}%` : fmt ? fmt(b) : b}</Text></View>
        <View style={{ flexDirection: "row", height: 5, borderRadius: 3, overflow: "hidden", backgroundColor: K.karta2 }}><View style={{ flex: a / sum, backgroundColor: koloryDruzyn(M.akcent, K.niebieski)[0] }} /><View style={{ flex: b / sum, backgroundColor: koloryDruzyn(M.akcent, K.niebieski)[1] }} /></View>
      </View>
    );
  };
  const Sklad = ({ z, nazwa }: { z: typeof m.dom; nazwa: string }) => (
    <View style={{ flex: 1 }}>
      <Text style={[st.naglowek, { fontSize: 10 }]}>{nazwaWyswietlana(nazwa)} · {etykietaFormacji(z.formacja).krotka}</Text>
      {[...z.naBoisku, ...z.czerwoni].map((id) => { const p = s.zawodnicy[id]; if (!p) return null; const oc = m.oceny[id] ?? 6; const cz = z.czerwoni.includes(id);
        return (
          <View key={id} style={{ paddingVertical: 2.5, opacity: cz ? 0.5 : 1 }}>
            <View style={{ flexDirection: "row", alignItems: "center", gap: 4 }}><TwarzZawodnika s={s} z={p} rozmiar={20} />
            <Text style={{ color: K.tekst, fontSize: 12, fontFamily: CZCIONKA, flex: 1 }} numberOfLines={1}>
              <Text style={{ color: K.szary }}>{p.numer} </Text>{p.nazwisko}{z.zolte.includes(id) ? " 🟨" : ""}{cz ? " 🟥" : ""}{m.gole.filter((g) => g.strzelec === id && g.typ !== "samoboj").map(() => " ⚽").join("")}{m.urazy.some((u) => u.id === id) ? " 🚑" : ""}
              <Text style={{ color: oc >= 7.5 ? K.zielony : oc < 5.5 ? K.czerwony : M.akcent, fontWeight: "800" }}>  {dec(oc, 1)}</Text>
            </Text></View>
            <View style={{ height: 3, backgroundColor: K.karta2, borderRadius: 2, marginTop: 1 }}><View style={{ width: `${Math.round(p.kondycja)}%`, height: 3, borderRadius: 2, backgroundColor: p.kondycja < 55 ? K.czerwony : p.kondycja < 70 ? M.akcent : K.zielony }} /></View>
          </View>
        ); })}
    </View>
  );

  return (
    <Modal visible animationType="slide" onRequestClose={() => {}}>
      {/* D10 (WSPOLNE_ZASADY §7): mecz zawsze poziomo — na pionowym telefonie cały ekran meczu obrócony o 90° (sesja 4: PowlokaPozioma) */}
      <PowlokaPozioma>
      <View style={[{ flex: 1, backgroundColor: K.tlo }, web({ backgroundImage: G.tlo })]}>
        {/* nowa scena: pełny ekran poziomo (Gra B); strona meczu (komentarz, zmiany, taktyka, statystyki) jako panel nad sceną */}
        {!bez3D && !staraScena ? (
          // scena budowana już pod ekranem przedmeczowym (kurtyna): ukryta, bez dźwięku, rysowanie wstrzymane po rozgrzaniu shaderów —
          // po GRAJ obraz jest od razu; inny skład / stroje po odprawie → jedna przebudowa (klucz)
          <View pointerEvents={przed ? "none" : "auto"} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, zIndex: przed ? 0 : panelMeczu ? 0 : 5, opacity: przed ? 0 : 1 }}>
            <MeczGrany3D key={kluczSceny3d} ukryta={przed} kurtynaBezNapisu={startTxt} bezPowloki s={s} m={m} stroje={stroje} tempo={scenkaM && !panelMeczu && !menuPauzy && !powtAkcji ? 1 : predkosc} silnik={{ poKoncuMinuty: () => { if (scenkaM === "przerwa") { setScenkaM(null); setPlanszaM("przerwa"); return; } krok(); } }} onKoniec={() => { setScenkaM(null); setPlanszaM("koniec"); }} onGol={odslonGol}
              onBlad={() => { setStaraScena(true); setPanelMeczu(false); }} sterowany={m.oczy?.id ?? undefined} wstrzymajRender={panelMeczu || !!powtAkcji}
              onDecyzja={decyduj} onWznow={planszaM || scenkaM || m.koniec ? undefined : () => graj(ostatniaPr || 1)} /* 2.1.24: przycisk sceny = panel decyzji (z wznowieniem); wyraźne wznowienie w scenie */
              onGotowe={(g) => { odpnijScene.current?.(); odpnijScene.current = zarejestrujScene(kluczSceny(s, m), { migawka: () => g.migawka(), przywroc: (x) => g.przywroc(x as Parameters<typeof g.przywroc>[0]) }); }}
              pogoda={ust.pogoda as "slonce" | "deszcz" | "snieg" | "mgla"} godz={ust.godz} noc={ust.noc ? true : undefined} widzowie={ust.pusto ? 0 : ust.widzowie} />
            {/* [mecz3d] 2.1.24 (e): „Powtórka gola” i „Skróty” w nowej scenie — ten sam gotowy tryb powtórki akcji MeczGrany3D co Analiza
                meczu (PowtorkaSkrotu3D); mecz na żywo stoi pod spodem (tempo 0, bez rysowania), „Wróć do meczu” wznawia */}
            {powtAkcji && !przed ? <View testID="powtorka-akcji-3d" style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, zIndex: 45, backgroundColor: "#0b1622" }}>
              <MeczGrany3D key={`powt-${powtAkcji.id}`} bezPowloki s={s} m={m} stroje={stroje} tempo={1} powtorkaAkcji={powtAkcji} onBlad={() => setPowtAkcji(null)}
                pogoda={ust.pogoda as "slonce" | "deszcz" | "snieg" | "mgla"} godz={ust.godz} noc={ust.noc ? true : undefined} widzowie={ust.pusto ? 0 : ust.widzowie} />
              <View pointerEvents="box-none" style={{ position: "absolute", left: 10, bottom: 12, flexDirection: "row", gap: 8 }}>
                <Pressable testID="powtorka-jeszcze-raz" onPress={() => setPowtAkcji({ sek: powtAkcji.sek.map((p) => ({ ...p })), id: Date.now() })} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, backgroundColor: "rgba(36,50,74,0.92)" }}><Text style={{ color: "#fff", fontWeight: "800" }}>↻ Jeszcze raz</Text></Pressable>
                {skrotN !== null && skrotN + 1 < (m.skroty ?? []).length ? <Pressable testID="nastepny-skrot" onPress={() => { const n = skrotN + 1, k = m.skroty![n]; setSkrotN(n); setPowtAkcji({ sek: k.sek.map((p) => ({ ...p })), id: Date.now() }); }} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, backgroundColor: "rgba(36,50,74,0.92)" }}><Text style={{ color: "#fff", fontWeight: "800" }}>Następna akcja ▸</Text></Pressable> : null}
                <Pressable testID="zamknij-powtorke-3d" onPress={() => { setPowtAkcji(null); setSkrotN(null); if (!m.koniec && !planszaM) graj(ostatniaPr || 1); }} style={{ paddingHorizontal: 12, paddingVertical: 7, borderRadius: 8, backgroundColor: M.akcent }}><Text style={{ color: "#fff", fontWeight: "800" }}>{m.koniec ? "✕ Zamknij powtórkę" : "▶ Wróć do meczu"}</Text></Pressable>
              </View></View> : null}
            {/* grafiki transmisji nad nową sceną (sesja 7: napisy sytuacji, GOL! ze strzelcem, kontuzje, kartki; oprawa: zmiany, VAR, statystyki) */}
            {!przed && !startTxt && opr && tvOpr ? <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, zIndex: 40 }}><WarstwaOprawyTV s={s} m={m} o={opr} powt={powt} ukryjWynik={!!odslon} wersja={wersja} /></View> : null}
            {!przed && !startTxt && opr ? <View pointerEvents="box-none" style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, zIndex: 41 }}><WarstwaPlanszTV s={s} m={m} o={opr} powt={powt} wersja={wersja} gol={golNapis} /></View> : null}
            {/* sesja 7 (807952951): belka rozgrywek zamiast tabelki HUD, napisy SPALONY / RZUT KARNY, belka strzału ze zdarzeń 3D; wynik jak w scenie (odsłonięty po golu) */}
            {!przed && !startTxt && opr ? <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, zIndex: 42 }}><MostOprawy3D s={s} m={m} o={opr} wynik={odslon ? [odslon.gd, odslon.gg] : [m.gd, m.gg]} powt={powt}
              spiker={{ wlaczony: !zewn && !ust.pusto, widzowie: ust.pusto ? 0 : ust.widzowie, tempo: () => tempoSpikera.current, duzySektorGosci: kd.pojemnosc >= 3000, bezPowitania: przedmeczNadaPowitanie(m) /* powitanie mówi wyjście drużyn w scenie 3D */ }} /></View> : null}
            {startTxt && !przed ? <StartZeSkladow graj={() => graj(1)}><Pressable testID="start-meczu" onPress={() => graj(1)} style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, zIndex: 60, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.35)" }}><Text style={{ color: "#fff", fontWeight: "900", fontSize: 20 }}>▶ Rozpocznij mecz</Text><Text style={[st.maly, { color: "#ddd" }]}>{m.zasady.opis}</Text></Pressable></StartZeSkladow> : null}
            {nowaScena && planszaM && !przed && !powtAkcji && !panelMeczu && !menuPauzy && predkosc === 0 ? <View style={{ position: "absolute", left: 0, top: 0, right: 0, bottom: 0, zIndex: 58 }}><PlanszaPrzerwy s={s} m={m} etap={m.koniec ? "koniec" : planszaM} powod={planszaM === "pauza" ? powodM : null} stroje={[[stroje.dom.pole.baza, stroje.dom.pole.dodatek], [stroje.gosc.pole.baza, stroje.gosc.pole.dodatek]] as never}
              dalej={() => { if (m.koniec) { if (zakonczRef.current) zakonczRef.current(); else setPanelMeczu(true); return; } const polowa = planszaM === "przerwa"; setPowodM(null); graj(ostatniaPr || 1); if (polowa) krok(); }}
              przyciski={m.koniec ? [...((m.skroty ?? []).length ? [{ klucz: "skrot", napis: "Skrót meczu", akcja: () => { setSkrotN(0); setPowtAkcji({ sek: m.skroty![0].sek.map((p) => ({ ...p })), id: Date.now() }); } }] : []), { klucz: "wiecej", napis: "Analiza i oceny", akcja: () => setPanelMeczu(true) }]
                : [{ klucz: "sklad", napis: trenerAI ? "Składy" : powodM?.startsWith("🚑") ? "Zrób zmianę" : "Skład i zmiany", akcja: () => setMenuPauzy(true) }, { klucz: "wiecej", napis: planszaM === "przerwa" ? "Szatnia" : "Taktyka i kamery", akcja: () => setPanelMeczu(true) }, ...((m.skroty ?? []).some((k) => k.gol) ? [{ klucz: "powtorka", napis: "Powtórka gola", akcja: () => { const g = [...(m.skroty ?? [])].reverse().find((k) => k.gol)!; setPowtAkcji({ sek: g.sek.map((p) => ({ ...p })), id: Date.now() }); } }] : []), { klucz: "wyjdz", napis: "Zapisz i wyjdź", akcja: () => (wyjdzRef.current ? wyjdzRef.current() : setPanelMeczu(true)) }]} /></View> : null}
            {przed || powtAkcji || (nowaScena && planszaM && predkosc === 0) ? null : <PrzyciskEkranu id="panel-meczu" opis="Menu pauzy" znak="pauza" onPress={() => { setPredkosc(0); if (startTxt) setPanelMeczu(true); else { setScenkaM(null); setPlanszaM(m.koniec ? "koniec" : przerwa(m) ? "przerwa" : "pauza"); } }} />}
          </View>
        ) : null}
        {!przed && !bez3D && !staraScena && panelMeczu ? (
          <Pressable testID="wroc-do-meczu" onPress={() => { setPanelMeczu(false); if (m.koniec) setPlanszaM("koniec"); else if (!planszaM) graj(ostatniaPr || 1); }} style={{ position: "absolute", right: 10, top: 8, zIndex: 6, paddingHorizontal: 12, paddingVertical: 6, borderRadius: 8, backgroundColor: M.akcent }}>
            <Text style={{ color: "#111", fontWeight: "900", fontSize: 12 }}>▶ Wróć do meczu</Text>
          </Pressable>
        ) : null}
        {/* grafika wyniku jak w TV — szklana belka 3D w barwach drużyn */}
        <View style={[st.wiersz, { padding: 10, paddingTop: 14, gap: 8, backgroundColor: K.pas, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.12)" },
          web({ backgroundImage: `linear-gradient(90deg, ${barwyKlubu(kd.nazwa)[0]}99 0%, rgba(11,20,32,0.9) 32%, rgba(11,20,32,0.9) 68%, ${barwyKlubu(kg.nazwa)[0]}99 100%)`, boxShadow: "0 8px 22px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.18)" })]}>
          <Herb klub={kd} rozmiar={34} />
          <Text style={{ flex: 1, color: K.tekst, fontWeight: "800", fontSize: kd.nazwa.length > 16 ? 11.5 : 13, lineHeight: kd.nazwa.length > 16 ? 14 : undefined, fontFamily: CZCIONKA }} numberOfLines={2}>{nazwaWyswietlana(kd.nazwa)}</Text>
          <View style={[{ backgroundColor: "#000", borderRadius: 10, paddingHorizontal: 12, paddingVertical: 4, borderWidth: 1, borderColor: "rgba(255,255,255,0.25)" }, web({ backgroundImage: "linear-gradient(180deg, #2a2f36 0%, #07090c 55%, #000 100%)", boxShadow: "0 4px 0 #000, 0 8px 16px rgba(0,0,0,0.6), inset 0 1px 0 rgba(255,255,255,0.25)" })]}><Text style={[{ color: "#fff", fontWeight: "900", fontSize: 24, fontFamily: CZCIONKA, letterSpacing: 1 }, web({ textShadow: "0 0 10px rgba(255,255,255,0.35)" })]}>{odslon ? odslon.gd : m.gd}:{odslon ? odslon.gg : m.gg}</Text></View>
          <Text style={{ flex: 1, color: K.tekst, fontWeight: "800", fontSize: kg.nazwa.length > 16 ? 11.5 : 13, lineHeight: kg.nazwa.length > 16 ? 14 : undefined, textAlign: "right", fontFamily: CZCIONKA }} numberOfLines={2}>{nazwaWyswietlana(kg.nazwa)}</Text>
          <Herb klub={kg} rozmiar={34} />
        </View>
        <View style={[st.wiersz, { justifyContent: "center", gap: 10, paddingVertical: 4, backgroundColor: K.tlo }]}>
          {m.puchar ? <>{/Puchar/.test(m.puchar.nazwa) && <LogoLigi nazwa={m.puchar.nazwa} rozmiar={15} plakietka cien={false} />}<Text style={{ color: M.akcent, fontSize: 11, fontWeight: "800" }}>🏆 {m.puchar.nazwa}</Text>{puchar?.oprawa?.transmisja && <Text style={[st.maly, { fontWeight: "800" }]}>{puchar.oprawa.medium === "stream" ? "💻" : "📺"} {puchar.oprawa.transmisja}</Text>}</> : <LogoLigi nazwa={s.ligi[kd.poziom - 1]?.nazwa ?? ""} poziom={kd.poziom} rozmiar={15} plakietka cien={false} />}
          <Text style={{ color: M.akcent, fontWeight: "900", fontFamily: CZCIONKA }}>{minuta}</Text>
          <Text style={st.maly}>🕒 {ust.godz} · {ust.noc ? "🌙 pod reflektorami" : ust.wieczor ? "🌇 zachód słońca" : ust.pogoda === "slonce" ? "☀️ dzień" : "🌥 dzień"} · {{ slonce: "pogodnie", deszcz: "🌧 deszcz", snieg: "❄️ śnieg", mgla: "🌫 mgła" }[ust.pogoda]} · {ust.pusto ? "🚷 puste trybuny (kara ZPN)" : `${liczba(ust.widzowie)} widzów`}{ust.derby ? (/derb/i.test(jestDerby(s, m.dom.klubId, m.gosc.klubId) ?? "") ? " · ⚔ DERBY" : " · ⚠ mecz podwyższonego ryzyka") : ""}</Text>
        </View>
        {/* pasek przewagi */}
        <View style={{ flexDirection: "row", height: 4 }}><View style={{ flex: Math.max(0.05, 0.5 + m.momentum * 0.5), backgroundColor: M.akcent }} /><View style={{ flex: Math.max(0.05, 0.5 - m.momentum * 0.5), backgroundColor: K.niebieski }} /></View>

        <ScrollView contentContainerStyle={{ padding: 10, paddingBottom: 40 }}>
          {!nowy3D && nowyMecz3DMozliwy(m, zawodnikId) ? (
            <Pressable accessibilityRole="button" style={[st.przycisk, { marginBottom: 10 }]} onPress={() => setNowy3D(true)}><Text style={st.przyciskTekst}>Zagraj w nowym meczu 3D</Text></Pressable>
          ) : null}
          {nowy3D ? <NowyMecz3D s={s} m={m} stroje={stroje} zawodnikId={zawodnikId} puchar={!!puchar} pogoda={ust.pogoda} onWynik={() => { setNowy3D(false); setPrzed(false); setStartTxt(false); usunZapisMeczu(); odswiez(); }} onZamknij={() => setNowy3D(false)} onBlad={() => setNowy3D(false)} /> : null}
          {przed ? (<>
            <PrzedMeczem s={s} m={m} stroje={stroje} ust={ust} onGotowe={() => { setPrzed(false); zapiszMecz(s, para, m); odswiez(); }}
              wyborStrojow={<WyborStrojow s={s} m={m} para={para} wybor={wyborStroju} setWybor={setWyborStroju} stroje={stroje} />} />
            <Pressable onPress={() => potwierdz("Wrócić bez oglądania? Mecz zostanie zasymulowany bez Twojego udziału.", () => { for (const [id, k] of Object.entries(m.kondStart)) if (s.zawodnicy[id]) s.zawodnicy[id].kondycja = k; stopDzwieku(); dzwiekMeczu.stop(); zamilknij(); onAnuluj(); }, "Wróć")} style={[st.przyciskMaly, { alignItems: "center", justifyContent: "center", minHeight: 44, marginTop: 12, borderColor: K.czerwony }]}><Text style={[st.przyciskMalyTekst, { color: K.czerwony, fontSize: 13 }]}>Wróć bez oglądania (mecz zostanie zasymulowany)</Text></Pressable>
          </>) : !stronaGotowa && !staraScena && !bez3D ? null : (<>
          {/* obraz meczu — na szerokim ekranie (komputer, tablet poziomo) boisko 16:10 mieści się w wysokości okna: pełny ekran bez przewijania */}
          <View style={uk.typ !== "telefon" && uk.poziomo ? { width: "100%", maxWidth: Math.max(480, Math.round((uk.wys - 150) * 1.6)), alignSelf: "center" } : undefined}>
            {!bez3D && !staraScena ? null : !bez3D ? (
              <Mecz3D s={s} m={m} stroje={stroje} wersja={wersja} predkosc={predkosc} kamera={kamera} ust={ust} onKoniecSekwencji={krok} onPowtorka={setPowt} onBlad={() => setBez3D(true)} onGol={odslonGol} aktywny={!(przerwa(m) && grafika3D()) && !menuPauzy /* 2.1.22: menu pauzy — scena stoi (ostatnia klatka pod rozmyciem), bez kosztu co klatkę */} powtorkaAkcji={powtAkcji} zewn={zewn} sledz={m.oczy?.id ?? null} />
            ) : <View>
              <Text style={[st.maly, { color: K.czerwony, marginBottom: 4 }]}>⚠ Grafika 3D niedostępna na tym urządzeniu (brak WebGL lub awaria karty graficznej) — awaryjny podgląd 2D.</Text>
              {!ust.pusto && ust.widzowie > 0 ? <PlotFlag2D kultura={m.kultura} herb={kd ? HERBY[kluczHerbu(kd) ?? ""] : undefined} /> : null}
              <Boisko2D s={s} m={m} />
              {!ust.pusto && ust.widzowie > 0 ? <PlotFlag2DGosci kultura={m.kultura} herb={kg ? HERBY[kluczHerbu(kg) ?? ""] : undefined} /> : null}
            </View>}
            {opr?.elementy.pasekKolejki && !bez3D && !powt && !startTxt && !m.koniec && m.min % 20 >= 10 && <PasekKolejkiTV s={s} m={m} o={opr} />}
            {(() => {
              const k = m.kartki[m.kartki.length - 1], z = m.zmianyLog[m.zmianyLog.length - 1];
              const swiezaK = k && m.min - k.min <= 1 && !m.koniec, swiezaZ = z && m.min - z.min <= 1 && !m.koniec;
              if ((!swiezaK && !swiezaZ) || tvOpr) return null;
              const pokazZmiane = swiezaZ && (!swiezaK || z.min >= k.min);
              const klub = s.kluby[pokazZmiane ? z.klubId : k.klubId];
              return (
                <View style={{ position: "absolute", left: 8, bottom: 10, flexDirection: "row", alignItems: "center", backgroundColor: "rgba(8,14,30,0.88)", borderRadius: 6, overflow: "hidden" }}>
                  <View style={{ width: 6, alignSelf: "stretch", backgroundColor: pokazZmiane ? "#2fb5e8" : k.typ === "czerwona" ? "#e01010" : "#ffd600" }} />
                  <Herb klub={klub} rozmiar={22} />
                  {(() => { const zp = s.zawodnicy[pokazZmiane ? z.wchodzi : k.id]; return zp ? <View style={{ marginLeft: 6 }}><TwarzZawodnika s={s} z={zp} rozmiar={30} /></View> : null; })()}
                  {pokazZmiane ? (
                    <View style={{ paddingHorizontal: 8, paddingVertical: 4 }}>
                      <Text style={{ color: "#3fd47f", fontSize: 12, fontWeight: "900" }}>▲ {s.zawodnicy[z.wchodzi]?.numer} {s.zawodnicy[z.wchodzi]?.nazwisko?.toUpperCase()}</Text>
                      <Text style={{ color: "#ff6470", fontSize: 12, fontWeight: "900" }}>▼ {s.zawodnicy[z.schodzi]?.numer} {s.zawodnicy[z.schodzi]?.nazwisko?.toUpperCase()}</Text>
                    </View>
                  ) : (
                    <Text style={{ color: "#fff", fontSize: 13, fontWeight: "900", paddingHorizontal: 8, paddingVertical: 6 }}>{k.typ === "czerwona" ? "🟥" : "🟨"} {s.zawodnicy[k.id]?.nazwisko?.toUpperCase()} <Text style={{ color: "#bbb", fontWeight: "600", fontSize: 11 }}>{k.opis}</Text></Text>
                  )}
                </View>
              );
            })()}
            {(() => { // grafika stacji (generatorTransmisji.grafikaStacji): logo w prawym górnym rogu obrazu + belka rozgrywek/rundy
              const g = m.transmisja?.ekipa ? grafikaStacji(m.transmisja.ekipa, m.puchar && !/sparing/i.test(m.puchar.nazwa) ? m.puchar.nazwa : undefined) : null; if (!g || bez3D || op?.grafika === "amatorska" || op?.grafika === "brak") return null; // amatorski stream / brak transmisji — bez znaczka stacji (belkę i REC rysuje BelkaTV)
              return (
                <View pointerEvents="none" style={{ position: "absolute", top: 8, right: 8, alignItems: "flex-end" }}>
                  <View style={{ flexDirection: "row", alignItems: "center", backgroundColor: g.tlo, borderRadius: 4, paddingHorizontal: 6, paddingVertical: 2, borderWidth: 1, borderColor: g.akcent, opacity: 0.92 }}>
                    <Text style={{ color: g.akcent, fontWeight: "900", fontSize: 11, letterSpacing: 0.5 }}>{g.skrot}</Text>
                    <Text style={{ color: "#fff", fontWeight: "800", fontSize: 9 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, marginLeft: 5 }}>● NA ŻYWO</Text>
                  </View>
                  {g.belka && <View style={{ marginTop: 3, backgroundColor: "rgba(0,0,0,0.65)", borderLeftWidth: 3, borderLeftColor: g.akcent, paddingHorizontal: 6, paddingVertical: 2 }}><Text style={{ color: "#fff", fontSize: 9.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, fontWeight: "800" }}>{g.belka}</Text></View>}
                </View>
              );
            })()}
            {!bez3D && !powt && !startTxt && <BelkaTV s={s} m={m} prof={prof} opr={opr} wynik={odslon ? [odslon.gd, odslon.gg] : undefined} />}
            {/* mechanizm pogody: temperatura na belce transmisji (jak w TV — na początku każdej połowy) */}
            {!bez3D && !powt && !startTxt && prof.poziom !== "brak" && prof.poziom !== "amatorska" && m.realizm?.pogoda?.temp != null && ((m.polowa === 1 && m.min <= 4) || (m.polowa === 2 && m.min >= 46 && m.min <= 49)) && (
              <View pointerEvents="none" style={{ position: "absolute", top: 34, alignSelf: "center", flexDirection: "row", alignItems: "center", backgroundColor: "rgba(8,14,24,0.78)", borderRadius: 3, paddingHorizontal: 6, paddingVertical: 2, borderLeftWidth: 3, borderLeftColor: m.realizm.pogoda.temp <= 0 ? "#8fc1ff" : m.realizm.pogoda.temp >= 28 ? "#ffa25a" : "#e8eef5" }}>
                <Text style={{ color: "#fff", fontSize: 10.5, fontWeight: "900", fontFamily: CZCIONKA }}>{m.realizm.pogoda.temp}°C</Text>
                <Text style={{ color: "#c9d4e2", fontSize: 9.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, fontWeight: "700", marginLeft: 5, fontFamily: CZCIONKA }}>{(s.kluby[m.dom.klubId]?.miasto ?? "").toUpperCase()} · {m.realizm.pogoda.nazwa.toLowerCase()}</Text>
              </View>
            )}
            {powt && opr?.elementy.przerywnikPowtorki && <PrzerywnikPowtorki o={opr} s={s} />}
            {!bez3D && (staraScena || przed) && !startTxt && opr && tvOpr && <WarstwaOprawyTV s={s} m={m} o={opr} powt={powt} ukryjWynik={!!odslon} wersja={wersja} />}
            {!bez3D && (staraScena || przed) && !startTxt && opr && <WarstwaPlanszTV s={s} m={m} o={opr} powt={powt} wersja={wersja} gol={golNapis} />}{/* sesja 7: napisy sytuacji, kontuzja, ostrzeżenie kartki, API pokazPlansze */}
            {powt && !opr?.elementy.przerywnikPowtorki && <View style={{ position: "absolute", top: 8, left: 8, backgroundColor: "#c8102e", paddingHorizontal: 8, paddingVertical: 3, borderRadius: 4 }}><Text style={{ color: "#fff", fontWeight: "900", fontSize: 11 }}>⟲ POWTÓRKA</Text></View>}
            {golNapis && predkosc > 0 && !tvOpr && <View style={{ position: "absolute", top: "38%", alignSelf: "center", backgroundColor: "rgba(0,0,0,0.6)", paddingHorizontal: 18, paddingVertical: 6, borderRadius: 8 }}><Text style={{ color: M.akcent, fontWeight: "900", fontSize: 28, fontFamily: CZCIONKA }}>GOOOL!</Text>{(() => { const g = m.gole[m.gole.length - 1], z = g && s.zawodnicy[g.strzelec]; return z ? <View style={{ alignItems: "center" }}><View style={{ marginVertical: 3 }}><TwarzZawodnika s={s} z={z} rozmiar={54} /></View><Text style={{ color: "#fff", fontWeight: "800", fontSize: 12, textAlign: "center", fontFamily: CZCIONKA }}>⚽ {z.numer} {z.nazwisko.toUpperCase()}{g.typ === "samoboj" ? " (sam.)" : ""} · {g.min}'</Text></View> : null; })()}</View>}
            {startTxt && <Pressable onPress={() => graj(1)} style={{ position: "absolute", inset: 0, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(0,0,0,0.35)" } as any}><Text style={{ color: "#fff", fontWeight: "900", fontSize: 20 }}>▶ Rozpocznij mecz</Text><Text style={[st.maly, { color: "#ddd" }]}>{m.zasady.opis}</Text>{(() => { try { return <PodgladPilki p={pilkaDlaMeczu(s, m)} zima={!!pilkaZimowaMeczu(s, m)} />; } catch { return null; } })()}</Pressable>}
          </View>
          {startTxt && !bez3D && opr && <SekwencjaPrzedmeczowaTV s={s} m={m} o={opr} stroje={stroje} sedzia={sedziaOpr} />}
          {m.min === 0 && opr && <PlanszaOtwarciaTV s={s} m={m} o={opr} sedzia={sedziaOpr} />}
          {m.min === 0 && op && <KartaOprawy op={op} pogoda={{ slonce: "☀️ pogodnie", deszcz: "🌧 deszcz", snieg: "❄️ śnieg", mgla: "🌫 mgła" }[ust.pogoda]} />}
          {m.min === 0 && (opr?.elementy.skladyGraficzne ? <PlanszaSkladowLigi s={s} m={m} o={opr} /> : <PlanszaSkladow s={s} m={m} prof={prof} />)}
          {startTxt && !m.przedmecz?.gotowe && <WyborStrojow s={s} m={m} para={para} wybor={wyborStroju} setWybor={setWyborStroju} stroje={stroje} />}
          {/* 2.0.3: oczy zawodnika — nota na żywo, kondycja, minuty, decyzja w kluczowym momencie, głosy z ławki */}
          {m.oczy && !startTxt && <HudOczu s={s} m={m} />}
          {m.oczy && !startTxt && <DecyzjaOczu s={s} m={m} onWybor={decyduj} />}
          {m.oczy && !startTxt && !m.oczy.moment && <OstatniGlos m={m} />}
          {jaNaLawce && !m.koniec && !m.karne && !startTxt && (
            <Pressable testID="ostatnie-15" onPress={() => { const w = wejscieZLawki(s, m, zawodnikId!, 75); krokTransmisji(s, m); setKom(w.tekst); zapiszMecz(s, para, m); setPredkosc(0); odswiez(); }} style={[st.przycisk, { marginTop: 6, backgroundColor: "#1d5a2c" }]}>
              <Text style={[st.przyciskTekst, { color: "#fff" }]}>⏱ Ostatnie 15 min — szybko do wejścia z ławki</Text>
            </Pressable>)}
          {/* sterowanie — pasek jak w grach TV: odtwarzanie + prędkość w jednym segmencie, kamery przewijane, opcje pod ⚙ */}
          <View style={[st.wiersz, { marginTop: 8, gap: 6 }]}>
            {!m.koniec && !startTxt ? <Pressable onPress={() => { setPredkosc(0); setMenuPauzy(true); zapiszMecz(s, para, m); }} accessibilityRole="button" accessibilityLabel="Menu pauzy" style={{ minWidth: 44, minHeight: 44, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(10,16,30,0.75)", borderRadius: 12, borderWidth: 1, borderColor: K.linia }}><Text style={{ color: K.tekst, fontSize: 18, fontWeight: "900" }}>☰</Text></Pressable> : null}
            <View style={{ flexDirection: "row", flex: 1, minHeight: 44, backgroundColor: "rgba(10,16,30,0.75)", borderRadius: 12, borderWidth: 1, borderColor: K.linia, overflow: "hidden" }}>
              <Pressable onPress={() => (predkosc > 0 ? setPredkosc(0) : graj(ostatniaPr))} style={{ paddingHorizontal: 14, minWidth: 44, alignItems: "center", justifyContent: "center", backgroundColor: predkosc === 0 ? M.akcent : "transparent" }}>
                <Text style={{ color: predkosc === 0 ? K.naZlocie : K.tekst, fontWeight: "900", fontSize: 14 }}>{predkosc > 0 ? "❚❚" : "▶"}</Text>
              </Pressable>
              {[0.25, 1, 2, 4, 8].map((v) => (
                <Pressable key={v} onPress={() => graj(v)} style={{ flex: 1, alignItems: "center", justifyContent: "center", borderLeftWidth: 1, borderLeftColor: K.linia, backgroundColor: predkosc === v ? akcentA(0.18) : "transparent" }}>
                  <Text style={{ color: predkosc === v ? M.akcent : K.szary, fontWeight: "800", fontSize: 13, fontFamily: CZCIONKA }}>{v < 1 ? "¼×" : `${v}×`}</Text>
                </Pressable>
              ))}
            </View>
            <Pressable onPress={() => { wycisz(glosno); ustawWyciszenieMeczu(glosno); setGlosno(!glosno); if (glosno) zamilknij(); }} style={[st.chip, { paddingVertical: 8, paddingHorizontal: 10 }]}><Text style={{ fontSize: 14 }}>{glosno ? "🔊" : "🔇"}</Text></Pressable>
            <Pressable onPress={() => setOpcje(!opcje)} style={[st.chip, { paddingVertical: 8, paddingHorizontal: 10 }, opcje && st.chipAktywny]}><Text style={{ fontSize: 14 }}>⚙</Text></Pressable>
          </View>
          {opcje && (
            <View style={[st.wiersz, { flexWrap: "wrap", marginTop: 6 }]}>
              <Btn t={tylkoAkcje ? "⚡ Tylko akcje ✓" : "⚡ Tylko akcje"} on={() => setTylkoAkcje(!tylkoAkcje)} akt={tylkoAkcje} />
              <Btn t={autoPauza ? "⏯ Auto-pauza ✓" : "⏯ Auto-pauza"} on={() => setAutoPauza(!autoPauza)} akt={autoPauza} />
              {m.oczy && <Btn t={pauzaDecyzji ? "⚡ Pauza przy decyzji ✓" : "⚡ Pauza przy decyzji"} on={() => setPauzaDecyzji(!pauzaDecyzji)} akt={pauzaDecyzji} />}
              <Btn t={`🎙 Komentarz: ${NAZWY_TRYBOW.find(([t]) => t === trybKom)?.[1] ?? "Włączony"}`} on={() => { const i = NAZWY_TRYBOW.findIndex(([t]) => t === trybKom); const nast = NAZWY_TRYBOW[(i + 1) % NAZWY_TRYBOW.length][0]; ustawTrybKomentarza(nast); if (nast === "glos" && !glosWlaczony()) ustawGlos(true); }} akt={trybKom !== "wyl"} />
              {bez3D && Platform.OS === "web" && webglDostepny() && <Btn t="🏟 Spróbuj ponownie 3D" on={() => setBez3D(false)} />}
            </View>
          )}
          <View style={[st.wiersz, { flexWrap: "wrap", marginTop: 6 }]}>
            {!bez3D && !m.koniec && (m.skroty ?? []).some((k) => k.gol) && <Btn t="🔁 Powtórka gola" on={() => { const g = [...(m.skroty ?? [])].reverse().find((k) => k.gol)!; setPowtAkcji({ sek: g.sek.map((p) => ({ ...p })), id: Date.now() }); setKamera("obrot"); setKom(`🔁 Powtórka (${g.min}) — przeciągnij obraz, by obrócić kamerę. ${g.tekst}`); if (nowaScena) { setPanelMeczu(false); graj(0); } else graj(0.25); }} />}
          </View>
          {!bez3D && <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 2 }} contentContainerStyle={{ gap: 6, paddingRight: 10 }}>{KAMERY.map(([k, t]) => <Btn key={k} t={t} on={() => setKamera(k)} akt={kamera === k} />)}</ScrollView>}
          {!kz && !m.koniec && (
            <View style={[st.wiersz, { flexWrap: "wrap" }]}>
              <Btn t={m.oczy ? `👁 Śledzisz: ${nz(m.oczy.id)}` : "👁 Śledź zawodnika"} akt={!!m.oczy || listaSledz} on={() => setListaSledz(!listaSledz)} />
              {m.oczy && <Btn t={m.oczy.decyzje ? "🎮 Decyzje: wł." : "🎮 Decyzje: wył."} akt={m.oczy.decyzje} on={() => sledz(m.oczy!.id, !m.oczy!.decyzje)} />}
              {m.oczy && <Btn t="✕ Nie śledź" on={() => sledz(null)} />}
            </View>)}
          {!kz && listaSledz && !m.koniec && (
            <View style={[st.wiersz, { flexWrap: "wrap" }]}>{moj.naBoisku.map((id) => <Btn key={id} t={`${s.zawodnicy[id]?.numer ?? ""} ${nz(id)}`} akt={m.oczy?.id === id} on={() => sledz(id)} />)}</View>)}
          <View style={[st.wiersz, { flexWrap: "wrap" }]}>
            {m.polowa === 1 && !m.koniec && <Btn t="⏭ Do przerwy" on={() => dograj(true)} />}
            {m.zadyma && !m.zadyma.koniec && !trenerAI && (<>
              <Btn t="📢 Apel spikera" kol={K.czerwony} on={() => { setKom(reakcjaKlubu(m, "spiker")); odswiez(); }} />
              <Btn t="🧢 Kapitan pod sektor" kol={K.czerwony} on={() => { setKom(reakcjaKlubu(m, "kapitan")); odswiez(); }} />
              <Btn t="⏸ Poproś o przerwę" kol={K.czerwony} on={() => { setKom(reakcjaKlubu(m, "przerwa")); odswiez(); }} />
            </>)}
            {!m.koniec && <Btn t="⏭⏭ Dograj do końca" on={() => dograj(false)} />}
          </View>

          {/* przerwa: mowa w szatni — jedna scena 3D przez całą przerwę (przed i po mowie), mowa zmienia gesty trenera i reakcje drużyny */}
          {przerwa(m) && Platform.OS === "web" && grafika3D() && !bez3D && <View style={{ marginVertical: 8 }}><Szatnia3D s={s} klub={s.kluby[s.mojKlub]} zawodnicy={[...moj.naBoisku, ...moj.lawka]} kit={m.moja === "dom" ? stroje.dom.pole : stroje.gosc.pole} kitBr={m.moja === "dom" ? stroje.dom.br : stroje.gosc.br} nastroj={m.mowa ? (m.motMoj - 1) * 18 : (m.moja === "dom" ? m.gd - m.gg : m.gg - m.gd) * 0.3} mowi={!!m.mowa} przerwa mowa={m.mowa ?? null} /></View>}
          {przerwa(m) && opr?.elementy.planszaWyniku && <PlanszaWynikuTV s={s} m={m} o={opr} etap="przerwa" />}
          {przerwa(m) && opr?.elementy.tabelaNaZywo && <TabelaNaZywoTV s={s} m={m} o={opr} />}
          {przerwa(m) ? <AnalizaPrzerwy s={s} m={m} decyduje={!trenerAI && !kz} bezStatystyk={!!opr?.elementy.planszaWyniku} /> : null /* P48: analiza 1. połowy i zalecenie asystenta (obie kariery) */}
          {przerwa(m) && !m.mowa && !trenerAI && !kz && (
            <View style={[st.karta, { marginHorizontal: 0, borderColor: M.akcent, borderWidth: 1 }]}>
              <Text style={st.naglowek}>🗣 Szatnia — przerwa ({m.gd}:{m.gg})</Text>
              <Text style={st.maly}>Co powiesz drużynie? Efekt zależy od wyniku i charakteru zespołu.</Text>
              <View style={[st.wiersz, { flexWrap: "wrap", marginTop: 6 }]}>
                {([["pochwala", "👏 Pochwała"], ["spokoj", "🧘 Spokojne wskazówki"], ["wiara", "💪 „Wierzę w was!”"], ["ochrzan", "😡 Ostra reprymenda"]] as [Mowa, string][]).map(([t, n]) => <Btn key={t} t={n} on={() => { const kom = mowaWPrzerwie(s, m, t); /* 2.0.1: słowa trenera z generatora rozmów (unikalne) */ mow(m.mowaTekst ?? { pochwala: "Panowie, świetna robota. Tak trzymać!", spokoj: "Spokojnie. Trzymamy się planu, róbmy swoje.", wiara: "Wierzę w was! Wychodzimy i odwracamy ten mecz!", ochrzan: "Co to było?! Tak się nie gra! Chcę widzieć walkę!" }[t], "trener", { przerwij: true, kto: s.trener, plec: plecZImienia(s.trener) }); setKom(kom); odswiez(); }} />)}
              </View>
            </View>
          )}
          {kom && <Text style={[st.maly, { color: M.akcent, marginVertical: 4 }]}>{tekstZAliasami(kom)}</Text>}

          {/* zakładki */}
          <View style={[st.wiersz, { flexWrap: "wrap", marginTop: 6 }]}>
            {([...(m.oczy ? [["oczy", kz ? "👁 Mój mecz" : "👁 Śledzony"]] : []), ["relacja", "📝 Relacja"], ["transmisja", "🎙 Transmisja"], ["staty", "📊 Statystyki"], ["sklady", "👥 Składy"], ...(kz ? [] : [["taktyka", "📋 Taktyka"], ["zmiany", `🔄 Zmiany ${moj.zmiany}/${m.zasady.limit >= 99 ? "∞" : m.zasady.limit}`]])] as [Zakl, string][]).filter(([z]) => !trenerAI || (z !== "taktyka" && z !== "zmiany")).map(([z, t]) => <Btn key={z} t={t} on={() => setZakl(z)} akt={zakl === z} />)}
          </View>
          <View style={[st.karta, { marginHorizontal: 0 }]} accessibilityLiveRegion={zakl === "relacja" ? "polite" : "none"} {...({ "aria-live": zakl === "relacja" ? "polite" : "off" } as object)}>
            {zakl === "relacja" && m.komentarz.slice(odslon?.ukryj ?? 0, 40 + (odslon?.ukryj ?? 0)).map((c, i) => (
              <Text key={i} style={{ color: c.typ === "gol" ? M.akcent : c.typ === "kartka" ? "#ffd84d" : c.typ === "var" ? K.niebieski : K.tekst, fontSize: 12.5, marginVertical: 2.5, fontWeight: c.typ === "gol" ? "800" : "400", fontFamily: CZCIONKA }}>
                <Text style={{ color: K.szary, fontWeight: "800" }}>{c.min} </Text>{tekstZAliasami(c.tekst)}
              </Text>))}
            {zakl === "oczy" && <DziennikOczu s={s} m={m} ile={10} />}
            {zakl === "transmisja" && m.transmisja && <Transmisja m={m} ukryj={odslon ? 1 : 0} />}
            {zakl === "staty" && (<>
              <Stat et="Posiadanie" a={posD} b={100 - posD} proc />
              <Stat et="Strzały" a={m.staty.strz[0]} b={m.staty.strz[1]} />
              <Stat et="Celne" a={m.staty.celne[0]} b={m.staty.celne[1]} />
              <Stat et="xG (oczekiwane gole)" a={m.staty.xg[0]} b={m.staty.xg[1]} fmt={(x) => dec(x, 1)} />
              <Stat et="Rzuty rożne" a={m.staty.rozne[0]} b={m.staty.rozne[1]} />
              <Stat et="Faule" a={m.staty.faule[0]} b={m.staty.faule[1]} />
              <Stat et="Spalone" a={m.staty.spalone[0]} b={m.staty.spalone[1]} />
              <Stat et="Słupki / poprzeczki" a={m.staty.slupki[0]} b={m.staty.slupki[1]} />
              <Stat et="Obrony bramkarza" a={m.staty.obrony[0]} b={m.staty.obrony[1]} />
              <Text style={[st.naglowek, { marginTop: 8 }]}>Analiza: strzały, xG, heatmapy, skróty</Text>
              <AnalizaMeczu s={s} a={analizaMeczu(s, m)} on3D={bez3D ? undefined : (k) => { if (!k.sek) return; setPowtAkcji({ sek: k.sek.map((p) => ({ ...p })), id: Date.now() }); setKamera("bramka"); setKom(`📽 ${k.min} ${k.tytul}: ${k.tekst}`); if (nowaScena) { setPanelMeczu(false); if (!m.koniec) graj(0); } else if (predkosc <= 0) setPredkosc(1); }} />
              <Text style={[st.naglowek, { marginTop: 8 }]}>Aktywność zawodników (kontakty z piłką)</Text>
              {[m.dom, m.gosc].map((z, j) => (
                <View key={j} style={{ marginTop: 4 }}>
                  <Text style={st.maly}>{nazwaWyswietlana(s.kluby[z.klubId].nazwa)}</Text>
                  {z.zagrali.map((id) => ({ id, n: m.dotkniecia[id] ?? 0 })).sort((a, b) => b.n - a.n).slice(0, 5).map(({ id, n }) => {
                    const max = Math.max(1, ...Object.values(m.dotkniecia));
                    return (<View key={id} style={[st.wiersz, { gap: 6, marginVertical: 1.5 }]}>
                      <Text style={[st.maly, { width: 110 }]} numberOfLines={1}>{s.zawodnicy[id]?.nazwisko}</Text>
                      <View style={{ flex: 1, height: 7, borderRadius: 4, backgroundColor: K.karta2 }}><View style={{ width: `${(n / max) * 100}%`, height: 7, borderRadius: 4, backgroundColor: j ? K.niebieski : M.akcent }} /></View>
                      <Text style={[st.maly, { width: 26, textAlign: "right" }]}>{n}</Text>
                    </View>);
                  })}
                </View>
              ))}
            </>)}
            {zakl === "sklady" && <View style={[st.wiersz, { alignItems: "flex-start", gap: 10 }]}><Sklad z={m.dom} nazwa={kd.nazwa} /><Sklad z={m.gosc} nazwa={kg.nazwa} /></View>}
            {zakl === "taktyka" && !kz && (<>
              <Text style={st.naglowek}>Asystent podpowiada</Text>
              {podpowiedzi(s, m).map((p, i) => <Text key={i} style={[st.maly, { marginVertical: 2 }]}>{p}</Text>)}
              <Text style={[st.naglowek, { marginTop: 10 }]}>Nastawienie</Text>
              <View style={[st.wiersz, { flexWrap: "wrap" }]}>{(Object.keys(NAZWA_NAST) as Nastawienie[]).map((n) => <Btn key={n} t={NAZWA_NAST[n].charAt(0).toUpperCase() + NAZWA_NAST[n].slice(1)} akt={moj.nastawienie === n} on={() => { zmienTaktyke(s, m, { nastawienie: n }); odswiez(); }} />)}</View>
              <Text style={[st.naglowek, { marginTop: 6 }]}>Ustawienie</Text>
              <View style={[st.wiersz, { flexWrap: "wrap" }]}>{formacjeGry(Object.keys(FORMACJE)).map((f) => <Btn key={f} t={f} akt={moj.formacja === f} on={() => { zmienTaktyke(s, m, { formacja: f }); odswiez(); }} />)}</View>
              <Text style={[st.naglowek, { marginTop: 6 }]}>Tempo i pressing</Text>
              <View style={[st.wiersz, { flexWrap: "wrap" }]}>
                {(["wolne", "normalne", "szybkie"] as const).map((t) => <Btn key={t} t={`Tempo ${t}`} akt={(s.taktyka.tempo ?? "normalne") === t} on={() => { s.taktyka.tempo = t; odswiez(); }} />)}
                {(["niski", "sredni", "wysoki"] as const).map((t) => <Btn key={t} t={`Pressing ${t === "sredni" ? "średni" : t}`} akt={(s.taktyka.pressing ?? "sredni") === t} on={() => { s.taktyka.pressing = t; odswiez(); }} />)}
              </View>
              <Text style={[st.naglowek, { marginTop: 6 }]}>Okrzyk z ławki (~10 min)</Text>
              {(Object.keys(OKRZYKI) as Okrzyk[]).map((o) => (
                <Pressable key={o} onPress={() => { const b = okrzyk(s, m, o); setKom(b ?? `${OKRZYKI[o].nazwa} — ${OKRZYKI[o].opis}`); odswiez(); }} style={{ paddingVertical: 5, borderTopWidth: 1, borderTopColor: K.linia }}>
                  <Text style={[st.tekst, { fontSize: 13, color: m.okrzyk?.typ === o ? M.akcent : K.tekst }]}>{OKRZYKI[o].nazwa} <Text style={st.maly}>— {OKRZYKI[o].opis}</Text></Text>
                </Pressable>))}
            </>)}
            {zakl === "zmiany" && !kz && (<>
              <Text style={st.maly}>{m.zasady.opis}. {m.zasady.okna !== null ? `Przerwy na zmiany: ${moj.oknaZmian.length}/${m.zasady.okna}.` : ""}</Text>
              <Text style={[st.naglowek, { marginTop: 8 }]}>1. Kto schodzi?</Text>
              <View style={[st.wiersz, { flexWrap: "wrap" }]}>{moj.naBoisku.map((id) => { const p = s.zawodnicy[id]; return <Btn key={id} t={`${p?.poz ?? ""} ${nz(id)} · ${Math.round(p?.kondycja ?? 0)}%${m.urazy.some((u) => u.id === id) ? " 🚑" : ""}${urazGlowyNaBoisku(m).includes(id) ? " 🤕" : ""}`} akt={schodzi === id} on={() => setSchodzi(id)} />; })}</View>
              <Text style={[st.naglowek, { marginTop: 8 }]}>2. Kto wchodzi?</Text>
              <View style={[st.wiersz, { flexWrap: "wrap" }]}>{moj.lawka.map((id) => { const p = s.zawodnicy[id]; return <Btn key={id} t={`${p?.poz} ${nz(id)} (${Math.floor(p?.umiej ?? 0)})`} on={() => { if (!schodzi) { setKom("Najpierw wybierz, kto schodzi."); return; } const wst = !!m.zasady.wstrzasnienie && urazGlowyNaBoisku(m).includes(schodzi); const b = wst ? zmianaWstrzasnieniaGracza(s, m, schodzi, id) : zmianaGracza(s, m, schodzi, id); setKom(b ?? `🔄 ${nz(id)} za ${nz(schodzi)}${wst ? " (dodatkowa zmiana — wstrząśnienie mózgu)" : ""}`); setSchodzi(null); odswiez(); }} />; })}</View>
              {!moj.lawka.length && <Text style={st.maly}>Ławka pusta.</Text>}
              {urazGlowyNaBoisku(m).length > 0 && <Text style={[st.maly, { marginTop: 4 }]}>🤕 Podejrzenie wstrząśnienia mózgu — zawodnik nie może grać dalej. {m.zasady.wstrzasnienie ? "W tych rozgrywkach przysługuje dodatkowa zmiana (poza limitem; rywal też dostaje jedną)." : "W tych rozgrywkach nie ma dodatkowej zmiany — zmiana z limitu."}</Text>}
            </>)}
          </View>

          {m.koniec && opr?.elementy.planszaWyniku && <PlanszaWynikuTV s={s} m={m} o={opr} etap="koniec" />}
          {m.koniec && opr?.elementy.tabelaNaZywo && <TabelaNaZywoTV s={s} m={m} o={opr} />}
          {m.koniec && !bez3D && (m.skroty ?? []).length > 0 && (
            <View style={{ marginTop: 6 }}>
              <Text style={[st.maly, { fontWeight: "800" }]}>📽 Skróty meczu — odtwórz w 3D (kamera zza bramki)</Text>
              <View style={[st.wiersz, { flexWrap: "wrap" }]}>{(m.skroty ?? []).map((k, i) => <Btn key={i} t={`${k.gol ? "⚽" : "🔥"} ${k.min}`} on={() => { setPowtAkcji({ sek: k.sek.map((p) => ({ ...p })), id: Date.now() }); setKamera(i % 2 ? "blisko" : "bramka"); setKom(k.tekst); if (nowaScena) setPanelMeczu(false); else if (predkosc <= 0) setPredkosc(1); }} />)}</View>
            </View>)}
          {m.koniec && m.puchar && (/PGE Narodowy/.test(m.puchar.obiekt ?? "") || /superpuchar/i.test(m.puchar.nazwa)) && (
            <Pressable style={[st.przycisk, { backgroundColor: "#9c0d22" }]} onPress={() => setCeremonia(true)}><TekstZIkona tekst={`🏆 Ceremonia wręczenia trofeum (3D)`} styl={[st.przyciskTekst, { color: "#fff" }]} kolorIkony={"#fff"} /></Pressable>)}
          {ceremonia && m.puchar && (() => { const wD = m.karne?.zwyciezca ? m.karne.zwyciezca === "dom" : m.gd > m.gg; const zw = wD ? m.dom.klubId : m.gosc.klubId, fi = wD ? m.gosc.klubId : m.dom.klubId;
            return <Modal visible animationType="fade" onRequestClose={() => setCeremonia(false)}><CeremoniaPucharu3D s={s} zwyciezca={zw} finalista={fi} rodzaj={/Superpuchar UEFA/i.test(m.puchar.nazwa) ? "superpucharUefa" : /superpuchar/i.test(m.puchar.nazwa) ? "superpuchar" : "pp"} obiektNazwa={m.puchar.obiekt} wynik={`${m.gd}:${m.gg}${m.karne ? ` k. ${(m.karne.d.filter(Boolean).length)}:${m.karne.g.filter(Boolean).length}` : ""}`} onZamknij={() => setCeremonia(false)} /></Modal>; })()}
          {m.koniec ? (
            <Pressable style={st.przycisk} onPress={zakonczRef.current = () => { stopDzwieku(); dzwiekMeczu.stop(); zamilknij(); usunZapisMeczu(); if (!zewn) { try { zapiszPowtorke(s, m); } catch { /* P50: powtórka nie blokuje końca meczu */ } } if (!zewn) zapiszAnalize(s, m, op ? opisOprawy(op) : undefined); onKoniec(m); }}><TekstZIkona tekst={`✅ Zakończ i zapisz wynik (${m.gd}:${m.gg})`} styl={st.przyciskTekst} kolorIkony={K.naZlocie} /></Pressable>
          ) : m.min > 0 ? (
            <Pressable onPress={wyjdzRef.current = () => {
              if (!zapiszPrzedWyjsciem(s, para, m)) {
                potwierdz("Nie udało się zapisać meczu. Możesz zostać i spróbować ponownie albo wyjść bez zapisu ostatnich minut.", () => {
                  for (const [id, k] of Object.entries(m.kondStart)) if (s.zawodnicy[id]) s.zawodnicy[id].kondycja = k;
                  stopDzwieku(); dzwiekMeczu.stop(); onAnuluj();
                }, "Wyjdź bez zapisu", { zniszcz: true });
                return;
              }
              stopDzwieku(); dzwiekMeczu.stop(); onAnuluj(); }} style={[st.przyciskMaly, { alignItems: "center", justifyContent: "center", minHeight: 44, marginTop: 10, borderColor: K.niebieski }]}>
              <Text style={[st.przyciskMalyTekst, { color: K.niebieski, fontSize: 13 }]}>⏏ Zapisz mecz i wyjdź</Text>
            </Pressable>
          ) : m.min === 0 ? (
            <Pressable onPress={() => potwierdz("Wrócić bez oglądania? Mecz zostanie zasymulowany bez Twojego udziału.", () => { for (const [id, k] of Object.entries(m.kondStart)) if (s.zawodnicy[id]) s.zawodnicy[id].kondycja = k; stopDzwieku(); dzwiekMeczu.stop(); onAnuluj(); }, "Wróć")} style={[st.przyciskMaly, { alignItems: "center", justifyContent: "center", minHeight: 44, marginTop: 10, borderColor: K.czerwony }]}><Text style={[st.przyciskMalyTekst, { color: K.czerwony, fontSize: 13 }]}>Wróć bez oglądania (mecz zostanie zasymulowany)</Text></Pressable>
          ) : null}
          </>)}
        </ScrollView>
        {!przed && !rozgrzany && !m.koniec ? <EkranRozgrzewki s={s} ids={[] /* portrety składu pieką się od przedmeczu (WstepnePortrety niżej) */} zadania={bez3D ? [] : [() => Mecz3D.wczytaj(), pierwszaKlatkaSceny]} kiedy="mecz" opis="Wychodzimy na boisko…" onGotowe={() => setRozgrzany(true)} /> : null}
        {!m.koniec ? <WstepnePortrety s={s} ids={[...(m.moja === "gosc" ? m.gosc : m.dom).naBoisku, ...(m.moja === "gosc" ? m.gosc : m.dom).lawka]} /> : null /* 2.1.22: portrety do menu pauzy */}
        {menuPauzy && !m.koniec ? <MenuPauzy s={s} m={m} decyduje={!trenerAI} odswiez={odswiez} onWznow={() => { setMenuPauzy(false); if (planszaM !== "przerwa") graj(ostatniaPr || 1); }} /> : null}
      </View>
      </PowlokaPozioma>
    </Modal>
  );
}

/** Czy przeglądarka da kontekst WebGL (sprawdzane raz). Bez niego mecz pokazuje awaryjny podgląd 2D. */
let _webgl: boolean | null = null;
function webglDostepny(): boolean {
  if (_webgl != null) return _webgl;
  _webgl = webglJakikolwiek(); // wspólna próba na całą grę (sondaWebgl.ts), kontekst od razu zwalniany
  return _webgl;
}

/** Awaryjny widok 2D (tylko bez WebGL / po awarii 3D): boisko z kropkami w miejscu akcji. */
function Boisko2D({ s, m }: { s: StanGry; m: MeczLive }) {
  const b = m.pilka;
  // G2-C: kropki w barwach koszulek meczu (dobór strojów wg uchwały PZPN — kolizja rozstrzygnięta), w trybie dla daltonistów
  // skorygowane (koloryDruzyn → paleta Okabe–Ito, gdy pary nie da się rozróżnić); bez danych — dotychczasowa para
  const [kD, kG] = (() => { try { const kd = s.kluby[m.dom.klubId], kg = s.kluby[m.gosc.klubId]; if (!kd || !kg) throw 0; const st = dobierzStroje(kd, kg, m.dom.klubId === s.mojKlub ? "dom" : "gosc"); return koloryDruzyn(st.dom.pole.baza, st.gosc.pole.baza); } catch { return koloryDruzyn("#ffce47", "#5aa9ff"); } })();
  return (
    <Svg width="100%" viewBox="0 0 105 68" style={{ aspectRatio: 105 / 68, backgroundColor: "#2f9a4c", borderRadius: 8 }}>
      <Rect x={0.5} y={0.5} width={104} height={67} fill="none" stroke="#e9f5ea" strokeWidth={0.4} />
      <Line x1={52.5} y1={0.5} x2={52.5} y2={67.5} stroke="#e9f5ea" strokeWidth={0.4} />
      <Circle cx={52.5} cy={34} r={9.15} fill="none" stroke="#e9f5ea" strokeWidth={0.4} />
      <Rect x={0.5} y={13.8} width={16.5} height={40.3} fill="none" stroke="#e9f5ea" strokeWidth={0.4} />
      <Rect x={88} y={13.8} width={16.5} height={40.3} fill="none" stroke="#e9f5ea" strokeWidth={0.4} />
      {m.sekwencja.map((p, i) => i > 0 ? <Line key={i} x1={m.sekwencja[i - 1].x * 1.05} y1={m.sekwencja[i - 1].y * 0.68} x2={p.x * 1.05} y2={p.y * 0.68} stroke="#fff" strokeWidth={0.3} strokeDasharray="1,1" opacity={0.7} /> : null)}
      {[m.dom, m.gosc].map((z, j) => z.naBoisku.map((id, i) => {
        const x = j === 0 ? 8 + (i / 11) * 40 + (b.x - 50) * 0.3 : 97 - (i / 11) * 40 + (b.x - 50) * 0.3;
        const y = 8 + ((i * 37) % 52);
        return <Circle key={id} cx={Math.max(2, Math.min(103, x))} cy={y} r={1.6} fill={j === 0 ? kD : kG} stroke="#000" strokeWidth={0.2} />;
      }))}
      <Circle cx={b.x * 1.05} cy={b.y * 0.68} r={1} fill="#fff" stroke="#000" strokeWidth={0.2} />
    </Svg>
  );
}
function MapaStrzalow({ m }: { m: MeczLive }) {
  const [tryb, setTryb] = useState<"strzaly" | "dom" | "gosc">("strzaly");
  const c = m.cieplo; const arr = c ? (tryb === "dom" ? c.dom : c.gosc) : []; const mx = Math.max(1, ...arr);
  return (
    <View>
      <View style={{ flexDirection: "row", flexWrap: "wrap", marginBottom: 4 }}>
        {([["strzaly", "🎯 Strzały"], ["dom", "🔥 Heatmapa gosp."], ["gosc", "🔥 Heatmapa gości"]] as const).map(([k, n]) => (
          <Pressable key={k} onPress={() => setTryb(k)} style={[st.chip, { paddingHorizontal: 10, marginBottom: 6 }, tryb === k && { borderColor: M.akcent }]}><Text style={{ color: tryb === k ? M.akcent : K.szary, fontSize: 12.5, fontWeight: "700" }}>{n}</Text></Pressable>))}
      </View>
      <Svg width="100%" viewBox="0 0 105 68" style={{ aspectRatio: 105 / 68, backgroundColor: "#245f37", borderRadius: 6 }}>
        {tryb !== "strzaly" && arr.map((v, i) => v > 0 ? <Rect key={`h${i}`} x={(i % 12) * 8.75} y={Math.floor(i / 12) * 8.5} width={8.75} height={8.5} fill={v / mx > 0.66 ? "#ff3b30" : v / mx > 0.33 ? "#ff9500" : "#ffd60a"} opacity={0.15 + 0.6 * (v / mx)} /> : null)}
        <Rect x={0.5} y={0.5} width={104} height={67} fill="none" stroke="#cfe" strokeWidth={0.3} />
        <Line x1={52.5} y1={0.5} x2={52.5} y2={67.5} stroke="#cfe" strokeWidth={0.3} />
        <Rect x={0.5} y={13.85} width={16.5} height={40.3} fill="none" stroke="#cfe" strokeWidth={0.3} />
        <Rect x={88} y={13.85} width={16.5} height={40.3} fill="none" stroke="#cfe" strokeWidth={0.3} />
        {tryb === "strzaly" && m.staty.strzaly.map((p, i) => <Circle key={i} cx={p.x * 1.05} cy={p.y * 0.68} r={0.8 + p.xg * 4} fill={p.gol ? "#ffce47" : "none"} stroke={koloryDruzyn("#ffce47", "#5aa9ff")[p.strona === "dom" ? 0 : 1]} strokeWidth={0.4} />)}
      </Svg>
    </View>
  );
}

/** Podgląd 360° kompletu na TEN mecz: naszywki rozgrywek meczu (liga / PP / UEFA), herb i reklamy wg regulaminu tych rozgrywek. */
type Opcje360Meczu = Pick<import("../../../stroj360/typy").Opcje360, "naszywki" | "herb" | "sponsorzy">;
function opcje360Meczu(s: StanGry, m: MeczLive | undefined, klub: Klub | undefined): Opcje360Meczu | undefined {
  if (!klub) return undefined;
  try { const sm = strojMeczu(s, m ?? null, klub.id, { bezEdycji: true }); return { naszywki: sm.projekt, herb: uriHerbu(klub), sponsorzy: sm.reklamy.naKoszulce }; } catch { return { herb: uriHerbu(klub) }; }
}
const Probka = ({ k, wybrany, blokada, on, bramkarz, o360 }: { k: Kit; wybrany: boolean; blokada: string | null; on: () => void; bramkarz?: boolean; o360?: Opcje360Meczu }) => (
  <Pressable onPress={blokada ? undefined : on} style={{ alignItems: "center", marginRight: 8, marginBottom: 6, opacity: blokada ? 0.35 : 1 }}>
    <View style={{ width: 58, paddingVertical: 4, alignItems: "center", borderRadius: 10, borderWidth: wybrany ? 2 : 1, borderColor: wybrany ? M.akcent : K.linia, backgroundColor: wybrany ? M.akcentMiekki : "rgba(255,255,255,0.03)" }}>
      <StrojSvg kit={k} szer={42} bramkarz={bramkarz} />
      {/* stuknięcie w kartę wybiera komplet; plakietka 360° otwiera obrót całego stroju */}
      <Dotknij360 opcje={{ ...o360, komplety: [{ etykieta: k.nazwa, kit: k, bramkarz }], tytul: `Komplet: ${k.nazwa}` }} style={{ position: "absolute", top: 2, right: 2, paddingHorizontal: 3, borderRadius: 6, backgroundColor: "rgba(5,8,13,0.7)" }}>
        <Text style={{ color: K.tekst, fontSize: 8.5 /* ds: drobny druk — grafika TV/mapa/karta/boisko */, fontWeight: "800" }}>360°</Text>
      </Dotknij360>
    </View>
    <Text style={{ color: wybrany ? M.akcent : K.szary, fontSize: 10, marginTop: 2, fontFamily: CZCIONKA }}>{k.nazwa}{blokada ? " 🚫" : ""}</Text>
  </Pressable>
);
/** Wybór strojów przed meczem — z blokadą kompletów zlewających się z rywalem (PZPN IX/140 § 13). */
function WyborStrojow({ s, m, para, wybor, setWybor, stroje }: { s: StanGry; m?: MeczLive; para: [string, string]; wybor: [number, number]; setWybor: (w: [number, number]) => void; stroje: ReturnType<typeof dobierzStroje> }) {
  const dom = s.kluby[para[0]], gosc = s.kluby[para[1]];
  const strona = para[0] === s.mojKlub ? "dom" : "gosc";
  const moj = strona === "dom" ? dom : gosc, rywal = strona === "dom" ? gosc : dom;
  const k = kity(moj);
  const dost = dostepneStroje(dom, gosc, strona, wybor[0]);
  const rw = strona === "dom" ? stroje.gosc : stroje.dom;
  const o360 = opcje360Meczu(s, m, moj), o360R = opcje360Meczu(s, m, rywal); // naszywki rozgrywek TEGO meczu
  return (
    <View style={[st.karta, { marginHorizontal: 0, marginTop: 8 }]}>
      <Text style={st.naglowek}>👕 Stroje na mecz</Text>
      <Text style={[st.maly, { marginBottom: 6 }]}>{strona === "dom" ? "Jesteś gospodarzem — grasz w wybranych barwach, gość musi się dostosować." : `Grasz na wyjeździe — gospodarz (${rywal.nazwa}) wystąpi w stroju „${rw.pole.nazwa.toLowerCase()}”. Komplety zlewające się z nim są zablokowane.`}</Text>
      <Text style={[st.maly, { fontWeight: "800", color: K.tekst }]}>Zawodnicy z pola</Text>
      <View style={[st.wiersz, { flexWrap: "wrap", marginTop: 4 }]}>{k.pole.map((kit, i) => <Probka key={i} k={kit} wybrany={wybor[0] === i} blokada={dost.pole[i]} on={() => setWybor([i, wybor[1]])} o360={o360} />)}</View>
      <Text style={[st.maly, { fontWeight: "800", color: K.tekst }]}>Bramkarz</Text>
      <View style={[st.wiersz, { flexWrap: "wrap", marginTop: 4 }]}>{k.bramkarz.map((kit, i) => <Probka key={i} k={kit} wybrany={(strona === "dom" ? stroje.wyborDom : stroje.wyborGosc)[1] === i} blokada={dost.br[i]} on={() => setWybor([wybor[0], i])} bramkarz o360={o360} />)}</View>
      {[...dost.pole, ...dost.br].some(Boolean) && <Text style={[st.maly, { fontSize: 10.5 }]}>🚫 {[...dost.pole, ...dost.br].find(Boolean)}</Text>}
      <View style={[st.wiersz, { marginTop: 6, gap: 8, flexWrap: "wrap" }]}>
        <Text style={st.maly}>Rywal ({rywal.nazwa}):</Text>
        <Probka k={rw.pole} wybrany={false} blokada={null} on={() => {}} o360={o360R} /><Probka k={rw.br} wybrany={false} blokada={null} on={() => {}} bramkarz o360={o360R} />
      </View>
      <Text style={[st.maly, { marginTop: 4 }]}>Sędzia: {stroje.sedzia.nazwa}</Text>
      {stroje.uwagi.map((u, i) => <Text key={i} style={[st.maly, { color: M.akcent }]}>{u}</Text>)}
    </View>
  );
}

/** Zakładka „Transmisja”: stacja i komentatorzy, studio przed meczem, relacja dwóch głosów, studio po meczu i nagłówki. */
function Transmisja({ m, ukryj }: { m: MeczLive; ukryj: number }) {
  const t = m.transmisja!; const ek = t.ekipa;
  const linie = ukryj ? t.linie.filter((l) => l.typ !== "gol" || l.min !== t.linie[0]?.min) : t.linie;
  return (<>
    <Text style={[st.maly, { fontWeight: "800" }]}>{{ tv: "📺", region: "📺", stream: "💻", radio: "📻", tekst: "📱", kibic: "📹" }[ek.medium]} {tekstZAliasami(ek.stacja)} · {ek.format}</Text>
    <Text style={[st.maly, { marginBottom: 4 }]}>{ek.medium === "tekst" ? `Relację prowadzi ${ek.s.imie} (admin profilu), pod spodem komentarze kibiców.` : ek.medium === "kibic" ? `Nagrywa ${imieINazwisko(ek.s)}, obok szwagier ${ek.e.imie}.` : `${imieINazwisko(ek.s)} (${ek.s.rola}) i ${imieINazwisko(ek.e)} (${ek.e.rola}).`}</Text>
    {t.po && m.koniec && (<View style={{ marginVertical: 4 }}>
      <Text style={st.naglowek}>📰 Nagłówki</Text>
      {t.po.naglowki.map((h, i) => <Text key={i} style={[st.tekst, { fontSize: 13, fontWeight: i === 0 ? "800" : "400" }]}>{tekstZAliasami(h)}</Text>)}
      <Text style={[st.naglowek, { marginTop: 6 }]}>🎙 Studio po meczu</Text>
      {t.po.zawodnikMeczu && <Text style={[st.tekst, { fontSize: 13, color: M.akcent }]}>⭐ {tekstZAliasami(t.po.zawodnikMeczu.tekst)}</Text>}
      {t.po.analiza.map((a, i) => <Text key={i} style={st.maly}>• {tekstZAliasami(a)}</Text>)}
      <Text style={[st.maly, { marginTop: 4 }]}>Oceny: {t.po.oceny.slice(0, 6).map((o) => `${o.nazwisko} ${o.ocena.toFixed(1).replace(".", ",")}`).join(" · ")}</Text>
    </View>)}
    {m.min === 0 && t.przed && (<View style={{ marginVertical: 4 }}>
      <Text style={st.naglowek}>🎙 Studio przed meczem</Text>
      {t.przed.zapowiedz.map((z, i) => <Text key={i} style={st.maly}>{tekstZAliasami(z)}</Text>)}
      <Text style={[st.naglowek, { marginTop: 6 }]}>Przewidywane składy</Text>
      {t.przed.sklady.map((sk, i) => <Text key={i} style={st.maly}><Text style={{ fontWeight: "800" }}>{nazwaWyswietlana(sk.klub)} ({sk.formacja}): </Text>{sk.xi.join(", ")}{sk.uwagi.length ? ` — ${tekstZAliasami(sk.uwagi.join("; "))}` : ""}</Text>)}
      <Text style={[st.naglowek, { marginTop: 6 }]}>Klucz do meczu</Text>
      {t.przed.klucz.map((k, i) => <Text key={i} style={st.maly}>• {tekstZAliasami(k)}</Text>)}
      <Text style={[st.maly, { fontStyle: "italic" }]}>{ek.e.nazwisko}: „{tekstZAliasami(t.przed.typ)}”</Text>
    </View>)}
    {linie.slice(0, 60).map((l, i) => (
      <Text key={i} style={{ color: l.typ === "gol" ? M.akcent : l.typ === "kartka" ? "#ffd84d" : l.kto === "e" ? K.niebieski : K.tekst, fontSize: 12.5, marginVertical: 2.5, fontWeight: l.typ === "gol" ? "800" : "400", fontStyle: l.kto === "e" ? "italic" : "normal", fontFamily: CZCIONKA }}>
        <Text style={{ color: K.szary, fontWeight: "800" }}>{l.min} {podpisGlosu(ek, l.kto)}: </Text>{tekstZAliasami(l.tekst)}
      </Text>))}
  </>);
}
