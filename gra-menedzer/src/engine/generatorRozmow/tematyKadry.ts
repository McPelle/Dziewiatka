// Tematy rozmów o reprezentacji (hak generatora reprezentacji: generatorReprezentacji/selekcjoner.ts → tematyKadry).
// Zawodnik, który dostał powołanie (przed zgrupowaniem, w trakcie, tuż po), został pominięty w kadrze, w której już był,
// albo gra w kadrze wojewódzkiej (junior akademii, wpis „kw” w generatorTalentow) — może o tym porozmawiać z trenerem.
// Realia: okna FIFA zwalniają zawodnika z klubu z mocy przepisów (zał. 1 RSTP FIFA), klub nie może go zatrzymać; trener
// klubowy nie wpływa na powołania, ale może podesłać sztabowi kadry materiał wideo i raport — tak to wygląda w PZPN.
// Czyta stan reprezentacji bez tworzenia go (rozmowa nie zakłada stanu generatora — robi to dzień gry).
import { dataGry } from "../extranet";
import { KADRY } from "../generatorReprezentacji/dane";
import { zKrajem } from "../generatorReprezentacji/kraje";
import { dataSlownie } from "../generatorReprezentacji/rozgrywki";
import { tematyKadry } from "../generatorReprezentacji/selekcjoner";
import type { Kat, StanReprezentacji, ZgrupowanieR } from "../generatorReprezentacji/typy";
import type { StanGry, Zawodnik } from "../types";
import type { Ctx, DefTematu } from "./definicje";

const DNI_PO = 21; // ile dni po zgrupowaniu temat jest jeszcze świeży
const iso = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
const minusDni = (d: Date, n: number) => { const x = new Date(d); x.setDate(x.getDate() - n); return x; };
const bezRoku = (t: string) => dataSlownie(t).replace(/ \d{4}$/, "");

function stanR(s: StanGry): StanReprezentacji | undefined {
  const st = (s as StanGry & { reprezentacjePZPN?: StanReprezentacji }).reprezentacjePZPN;
  return st?.wersja === 1 && Array.isArray(st.zgrupowania) ? st : undefined;
}

/** Nazwa kadry w dopełniaczu („powołanie do …”) — z wariantami gramatyki generatora. */
function kadraD(kat: Kat): string {
  if (kat === "A") return "[reprezentacji|pierwszej reprezentacji|kadry]";
  if (kat === "U21") return "[młodzieżówki|kadry U-21|reprezentacji U-21]";
  const u = kat.replace("U", "U-");
  return `[kadry ${u}|reprezentacji ${u}]`;
}
function kadraN(kat: Kat): string { return kat === "A" ? "Polska" : KADRY[kat].nazwa; }

export type SprawaKadry =
  | { typ: "powolany"; zg: ZgrupowanieR; etap: "przed" | "trwa" | "po"; rez: boolean }
  | { typ: "pominiety"; zg: ZgrupowanieR; byl: string }
  | { typ: "wojewodzka"; kat: string };

const ogloszone = (zg: ZgrupowanieR, dzis: string, od: string) => !!zg.powolani && zg.ogloszenie <= dzis && zg.do >= od;

/** Sprawa kadrowa zawodnika (najważniejsza) — gdy jest o czym rozmawiać. Bramka: tematyKadry (generator reprezentacji). */
export function sprawaKadry(s: StanGry, z: Zawodnik | undefined): SprawaKadry | null {
  if (!z) return null;
  const st = stanR(s); if (!st) return null;
  const tematy = tematyKadry(s, st, z.id);
  const d = dataGry(s); const dzis = iso(d); const granica = iso(minusDni(d, DNI_PO));
  const swieze = st.zgrupowania.filter((zg) => ogloszone(zg, dzis, granica));
  // 1) powołany (generator: „powołanie do kadry …”)
  if (tematy.some((t) => t.startsWith("powołanie"))) {
    const zg = swieze.filter((x) => x.powolani!.some((p) => p.id === z.id) && !x.zwolnieni?.some((w) => w.id === z.id)).sort((a, b) => b.od.localeCompare(a.od))[0];
    if (zg) {
      const etap = dzis < zg.od ? "przed" : dzis <= zg.do ? "trwa" : "po";
      return { typ: "powolany", zg, etap, rez: !!zg.powolani!.find((p) => p.id === z.id)?.rez };
    }
  }
  // 2) pominięty: był już w tej kadrze (zgrupowanie w grze albo prawdziwe występy), a na najświeższe nie dostał powołania
  if (!z.kraj || z.kraj === "Polska") {
    const byleKat = new Set<Kat>(st.zgrupowania.filter((x) => x.powolani?.some((p) => p.id === z.id)).map((x) => x.kat));
    if (tematy.some((t) => t.startsWith("powrót do kadry")) && (z.kadry ?? []).some((k) => k.druzyna === "Polska")) byleKat.add("A");
    if (z.reprezentant === "Polska") byleKat.add("A");
    const zg = swieze.filter((x) => byleKat.has(x.kat) && !x.powolani!.some((p) => p.id === z.id)).sort((a, b) => b.od.localeCompare(a.od))[0];
    if (zg) return { typ: "pominiety", zg, byl: kadraN(zg.kat) };
  }
  // 3) kadra wojewódzka (junior akademii)
  if (tematy.some((t) => t.startsWith("kadra wojewódzka"))) {
    const w = [...(z.tal?.e ?? [])].reverse().find((x) => x[1] === "kw");
    return { typ: "wojewodzka", kat: String(w?.[2] ?? "") };
  }
  return null;
}

function rywale(s: StanGry, zg: ZgrupowanieR): string[] {
  const st = stanR(s); if (!st) return [];
  return zg.mecze.map((id) => st.mecze[id]).filter(Boolean).map((m) => (m.dom === "Polska" ? m.gosc : m.dom)).filter((n) => n && n !== "Polska");
}

/** Wypełnia sloty s_kd_* (patrz silnik.ts: cel s_* → sloty) i zwraca sprawę. */
function ustaw(c: Ctx, typ: SprawaKadry["typ"]): SprawaKadry | null {
  const sp = sprawaKadry(c.s, c.r.z);
  if (!sp || sp.typ !== typ) return null;
  if (sp.typ === "wojewodzka") {
    const u = sp.kat ? ` ${sp.kat}` : "";
    c.cel.s_kd_kadraD = `[kadry wojewódzkiej${u}|wojewódzkiej kadry${u}]`;
    c.cel.s_kd_kadraKr = "[kadrze wojewódzkiej|wojewódzkiej]";
    return sp;
  }
  const zg = sp.zg;
  c.cel.s_kd_kadraD = kadraD(zg.kat);
  c.cel.s_kd_od = bezRoku(zg.od);
  c.cel.s_kd_do = bezRoku(zg.do);
  const r = [...new Set(rywale(c.s, zg))];
  const lista = r.length > 1 ? `${r.slice(0, -1).map(zKrajem).join(", ")} i ${zKrajem(r[r.length - 1])}` : r.map(zKrajem).join("");
  c.cel.s_kd_rywal = r.length ? `[Gramy ${lista}.|${r.length > 1 ? "Mecze" : "Mecz"} ${lista}.]` : "";
  c.cel.s_kd_rywalKr = r.length ? ` — ${lista}` : "";
  if (sp.typ === "powolany") {
    const e = sp.etap === "po" ? "Po" : "Przed";
    c.cel.s_kd_npc = `#kdPowNpc${e}#`; c.cel.s_kd_tr = `#kdPowTrener${e}#`; c.cel.s_kd_odp = `#kdPowOdp${e}#`;
  }
  c.cel.s_kd_miejsce = zg.miejsce ? `[Zbiórka ${zg.miejsce.includes(",") ? "— " + zg.miejsce : "w " + zg.miejsce}.|]` : "";
  return sp;
}

const etapPow = (c: Ctx) => { const sp = sprawaKadry(c.s, c.r.z); return sp?.typ === "powolany" ? sp : null; };

export const TEMATY_KADRA: DefTematu[] = [
  // ——— powołanie: przed zgrupowaniem / w trakcie / po powrocie ———
  {
    id: "kadraPowolanie", etykieta: "Powołanie do kadry", ikona: "🦅", role: ["zawodnik"], grupa: "sport",
    etykietaF: (c) => { const sp = etapPow(c); if (!sp) return "Powołanie do kadry"; const n = KADRY[sp.zg.kat].nazwa; return sp.etap === "po" ? `Powrót ze zgrupowania · ${n}` : `Powołanie · ${n}${sp.rez ? " (rezerwa)" : ""}`; },
    // w trakcie zgrupowania zawodnik jest poza klubem (naKadrzePrzedSkladem) — rozmowa przed wyjazdem albo po powrocie
    dostepny: (c) => { const sp = ustaw(c, "powolany"); return !!sp && sp.typ === "powolany" && sp.etap !== "trwa"; },
    pilnosc: (c) => (etapPow(c)?.etap === "przed" ? 0.65 : 0.45),
    powaga: 0.3,
    emocja: (c) => (etapPow(c)?.etap === "po" ? "ulga" : c.r.os.ego > 0.6 ? "duma" : "radosc"),
    npcZaczyna: [
      "[{zwrot}, |]{s_kd_npc}",
      "[{zwrot}, ma <a:pan|pani> chwilę?|{zwrot}, na słówko.] {s_kd_npc}",
    ],
    trenerZaczyna: [
      "[{zdrob}, |]{s_kd_tr}",
      "[Chodź tu na moment.|Siadaj.|Słuchaj, {zdrob}.] {s_kd_tr}",
    ],
    npcOdp: ["{s_kd_odp}"],
    opcje: [
      { id: "gratulacje", ton: "wspierajacy", sk: { morale: 5, relacja: 3, sympatia: 3, szatnia: 0.5 }, warunek: (c) => etapPow(c)?.etap !== "po", t: ["#kdGratulacje#"] },
      { id: "doceniam", ton: "wspierajacy", sk: { morale: 4, relacja: 3, sympatia: 2 }, warunek: (c) => etapPow(c)?.etap === "po", t: ["#kdPoPowrocie#"] },
      { id: "wizytowka", ton: "stanowczy", sk: { morale: 2, relacja: 2 }, t: ["#kdWizytowka#"] },
      { id: "oszczedzanie", ton: "obietnica", sk: { morale: 3, relacja: 2 }, akcja: "wolne", uwaga: "lżejszy tydzień przed wyjazdem", warunek: (c) => etapPow(c)?.etap === "przed", t: ["#kdOszczedzanie#"] },
      { id: "liga", ton: "krytyczny", sk: { morale: -2, relacja: -1 }, t: ["#kdLiga#"] },
      { id: "zart", ton: "zartobliwy", sk: { morale: 2, sympatia: 3 }, t: ["#kdPowZart#"] },
    ],
    reakcje: {
      "wspierajacy.przyjal": ["[Dzięki, {zwrot}!|Dziękuję. Naprawdę.] [Bez tego, co tu robimy, nie byłoby powołania.|To też zasługa całej drużyny.|Rodzice nie mogą uwierzyć.]"],
      "stanowczy.przyjal": ["[Jasne. Nie zawiodę.|Wiem, wiem — klub to podstawa.|Głowa na ziemi, obiecuję.]"],
      "stanowczy.chlodno": ["[No… jasne.|Okej.] [Myślałem, że <a:pan|pani> się bardziej ucieszy.|Mogłoby być trochę cieplej, ale rozumiem.]"],
      "obietnica.przyjal": ["[O, to by mi pomogło.|Super, dzięki.] [Pojadę świeży.|Nogi mi podziękują.]"],
      "krytyczny.przyjal": ["[Rozumiem. Liga jest najważniejsza.|Spokojnie, nie odlecę.]"],
      "krytyczny.odrzucil": ["[Serio? Nawet z tego nie można się cieszyć?|No pięknie. Dostaję powołanie, a słyszę kazanie.] #krotkiZal#"],
      "zartobliwy.przyjal": ["#reakcjaZart#"],
      przyjal: ["#krotkaZgoda#"], chlodno: ["#krotkiChlod#"], odrzucil: ["#krotkiZal#"],
    },
    odbior: (c, ton) => (ton === "krytyczny" ? -0.3 - c.r.os.ego * 0.2 : ton === "wspierajacy" ? 0.2 : 0),
  },
  // ——— pominięty w kadrze, w której już był ———
  {
    id: "kadraPominiety", etykieta: "Brak powołania", ikona: "📋", role: ["zawodnik"], grupa: "sport",
    etykietaF: (c) => { const sp = sprawaKadry(c.s, c.r.z); return sp?.typ === "pominiety" ? `Brak powołania · ${KADRY[sp.zg.kat].nazwa}` : "Brak powołania"; },
    dostepny: (c) => !!ustaw(c, "pominiety"),
    pilnosc: (c) => 0.3 + c.r.os.ambicja * 0.35,
    powaga: 0.6,
    emocja: (c) => (c.r.os.temperament > 0.65 ? "frustracja" : c.r.os.ego > 0.6 ? "rozczarowanie" : "smutek"),
    npcZaczyna: [
      "[{zwrot}, |]#kdPomNpc#",
      "[{zwrot}, mogę na słowo?|{zwrot}, muszę to z siebie wyrzucić.] #kdPomNpc#",
    ],
    trenerZaczyna: ["[{zdrob}, |]#kdPomTrener#"],
    npcOdp: ["#kdPomOdp#"],
    opcje: [
      { id: "wroci", ton: "wspierajacy", sk: { morale: 4, relacja: 3, sympatia: 2 }, t: ["#kdPomWsparcie#"] },
      { id: "boisko", ton: "stanowczy", sk: { morale: 2, relacja: 1 }, t: ["#kdPomBoisko#"] },
      { id: "wideo", ton: "obietnica", sk: { morale: 4, relacja: 3 }, fakt: "kadra_wideo", uwaga: "zawodnik zapamięta", t: ["#kdPomWideo#"] },
      { id: "forma", ton: "krytyczny", sk: { morale: -4, relacja: -2, sympatia: -2 }, t: ["#kdPomForma#"] },
      { id: "odpoczynek", ton: "zartobliwy", sk: { morale: 1, sympatia: 2 }, t: ["#kdPomZart#"] },
    ],
    reakcje: {
      "wspierajacy.przyjal": ["[Dzięki. Potrzebowałem to usłyszeć.|Dobrze wiedzieć, że <a:pan|pani> we mnie wierzy.|Okej. Nie poddaję się.]"],
      "stanowczy.przyjal": ["[Ma <a:pan|pani> rację. Najlepsza odpowiedź to gole.|Dobra. Pokażę to w sobotę.]"],
      "stanowczy.chlodno": ["#krotkiChlod#"],
      "obietnica.przyjal": ["[Serio? To by dużo dało.|Dzięki, {zwrot}. Trzymam za słowo.]"],
      "krytyczny.przyjal": ["~smutek~[Może i tak.|Wiem, że ostatnio nie błyszczę.] [Popracuję.|Biorę to na klatę.]"],
      "krytyczny.odrzucil": ["[Czyli <a:pan|pani> też uważa, że się nie nadaję?|Super. Dobił mnie jeszcze trener.|Zapamiętam to sobie.]"],
      "zartobliwy.przyjal": ["#reakcjaZart#"],
      "zartobliwy.chlodno": ["[Hehe… no.|Mnie akurat nie jest do śmiechu.]"],
      przyjal: ["#krotkaZgoda#"], chlodno: ["#krotkiChlod#"], odrzucil: ["#krotkiZal#"],
    },
    odbior: (c, ton) => (ton === "krytyczny" ? -0.3 - c.r.os.ambicja * 0.2 : ton === "zartobliwy" ? -0.1 : ton === "obietnica" ? 0.15 : 0),
  },
  // ——— kadra wojewódzka (junior) ———
  {
    id: "kadraWojewodzka", etykieta: "Kadra wojewódzka", ikona: "🎽", role: ["zawodnik"], grupa: "sport",
    dostepny: (c) => !!ustaw(c, "wojewodzka") && (c.r.z)!.wiek <= 19,
    pilnosc: () => 0.25, powaga: 0.3,
    emocja: (c) => (c.r.os.ego > 0.6 ? "duma" : "niepewnosc"),
    npcZaczyna: ["[{zwrot}, |]#kdWojNpc#"],
    trenerZaczyna: ["[{zdrob}, |]#kdWojTrener#"],
    npcOdp: ["#kdWojOdp#"],
    opcje: [
      { id: "szansa", ton: "wspierajacy", sk: { morale: 4, relacja: 2, sympatia: 3 }, t: ["#kdWojWsparcie#"] },
      { id: "szkola", ton: "stanowczy", sk: { morale: 1, relacja: 2 }, t: ["#kdWojSzkola#"] },
      { id: "pokora", ton: "krytyczny", sk: { morale: -2 }, t: ["#kdWojPokora#"] },
    ],
    reakcje: { "wspierajacy.przyjal": ["[Dzięki, {zwrot}!|Postaram się.|Super, że <a:pan|pani> to mówi.]"], "krytyczny.odrzucil": ["#krotkiZal#"], przyjal: ["#krotkaZgoda#"], chlodno: ["#krotkiChlod#"], odrzucil: ["#krotkiZal#"] },
    poboczny: true,
  },
];

/** Gramatyka tematów kadrowych (dopinana w silniku do wspólnej). */
export const GRAM_KADRA: Record<string, readonly string[]> = {
  kdPowNpcPrzed: [
    "[Dostałem powołanie do {s_kd_kadraD}!|Jest powołanie — do {s_kd_kadraD}!|Zadzwonili ze związku: jadę na zgrupowanie {s_kd_kadraD}.] [Zbiórka {s_kd_od}.|Od {s_kd_od}.] {s_kd_rywal} [Jeszcze nie dowierzam.|Musiałem komuś powiedzieć.|Mama płakała przez telefon.]",
    "[Jestem na liście {s_kd_kadraD}.|Selekcjoner mnie powołał, do {s_kd_kadraD}.] {s_kd_miejsce} [Tylko… nie wiem, jak to pogodzić z ligą.|Boję się trochę, że wypadnę ze składu, jak mnie nie będzie.|Chciałem, żeby <a:pan|pani> wiedział<a:|a> ode mnie.]",
  ],
  kdPowNpcPo: [
    "[Wróciłem z {s_kd_kadraD}.|Jestem już po zgrupowaniu {s_kd_kadraD}.] [Inny świat, mówię <a:panu|pani>.|Intensywność jak w meczu na każdym treningu.] [Ale chcę od razu wskoczyć do składu tutaj.|Nogi trochę ciężkie po podróży, ale jestem gotowy.]",
  ],
  kdPowTrenerPrzed: [
    "[gratulacje — powołanie do {s_kd_kadraD}!|widziałem listę {s_kd_kadraD}. Jesteś na niej.] [Należało ci się.|Zapracowałeś na to tutaj, w klubie.] [Jak się czujesz?|I co, nerwy są?]",
  ],
  kdPowTrenerPo: [
    "[jak tam po zgrupowaniu {s_kd_kadraD}?|wróciłeś z kadry — opowiadaj.] [Ile minut?|Jak cię przyjęli?] [Nogi całe?|Nic nie boli po podróży?]",
  ],
  kdPowOdpPrzed: [
    "[Dziękuję!|No właśnie!] [Nie mogę się doczekać.|Jestem podjarany jak dzieciak.] {s_kd_rywal}",
  ],
  kdPowOdpPo: [
    "[Było super.|Fajne doświadczenie.] [Inny poziom, wszystko szybciej.|Na treningach intensywność jak w meczu.] [Dużo się nauczyłem.|Chcę tam wrócić.]",
  ],
  kdGratulacje: ["[Gratuluję, {zdrob}. Cały klub jest z ciebie dumny.|To nagroda za twoją pracę. Ciesz się tym.|Brawo. Takie powołanie to wizytówka i dla ciebie, i dla nas.] [Jedź i pokaż się z najlepszej strony.|Graj swoje, bez kombinowania.|Bierz z tego, ile się da.]"],
  kdPoPowrocie: ["[Dobrze, że wróciłeś zdrowy.|Cieszę się, że cię tam docenili.|Słyszałem dobre opinie ze sztabu kadry.] [To, czego się tam nauczyłeś, przenieś na nasz trening.|Pokaż chłopakom, jak się tam pracuje.|Graj dalej tak, a powołania będą regularne.]"],
  kdWizytowka: ["[Pamiętaj, że jedziesz tam jako nasz zawodnik.|Reprezentujesz też ten klub.] [Zachowanie, trening, wszystko na sto procent.|Wróć zdrowy — w sobotę cię potrzebuję.|Po powrocie od razu łapiesz rytm, bez taryfy ulgowej.]"],
  kdOszczedzanie: ["[Przed wyjazdem trochę cię odciążę na treningach.|W tym tygodniu lżej — pojedziesz świeży.|Dostaniesz dzień oddechu przed zgrupowaniem.] [Ze sztabem kadry się dogadamy.|Fizjo cię jeszcze przejrzy.]"],
  kdLiga: ["[Fajnie, ale liga się nie zatrzymuje.|Kadra kadrą, ale tutaj nikt ci miejsca nie trzyma.] [Po powrocie walczysz o skład jak każdy.|Nie odlatuj.]"],
  kdPowZart: ["[Tylko nie zapomnij nas, jak będziesz sławny 😄|Przywieź mi koszulkę z orzełkiem 😄|Teraz to już autograf drożeje 😄]", "[I nie wymieniaj się koszulką po pierwszym meczu, bo ci jej szkoda będzie 😄|Tylko nie wracaj z fryzurą jak z reklamy 😄]"],
  kdPomNpc: [
    "[Nie ma mnie na liście {s_kd_kadraD}.|Nie dostałem powołania do {s_kd_kadraD}.|Lista {s_kd_kadraD} wyszła. Beze mnie.] [Nikt nawet nie zadzwonił.|Dowiedziałem się z internetu.|Myślałem, że po ostatnich meczach będę.] [Nie wiem, co jeszcze mam zrobić.|To boli, nie powiem.|Może <a:pan|pani> coś wie?]",
    "[Kadra zbiera się bez mnie{s_kd_rywalKr}.|Na zgrupowaniu {s_kd_kadraD} mnie nie ma.] [A byłem tam ostatnio.|A przecież grałem w tej kadrze.] [Co się stało?|Coś zrobiłem nie tak?]",
  ],
  kdPomTrener: ["[widziałem listę {s_kd_kadraD}. Wiem, że cię nie ma.|słyszałem o powołaniach do {s_kd_kadraD}.] [Jak to przyjąłeś?|Chcesz pogadać?|Nie zwieszaj głowy.]"],
  kdPomOdp: ["[Szczerze? Kiepsko.|Źle.|Wkurzyłem się, nie ukrywam.] [Myślałem, że jestem w planach.|Byłem tam, a teraz nic.]"],
  kdPomWsparcie: ["[Selekcjoner ma swoje plany, ale to się szybko zmienia.|Lista na jedno zgrupowanie to nie wyrok.|Drzwi do kadry nie są zamknięte.] [Wrócisz tam, jeśli będziesz grał tak jak jesienią.|Ja w ciebie wierzę.]"],
  kdPomBoisko: ["[Najlepsza odpowiedź to boisko.|Nie gadaj — graj.] [Gol w sobotę zrobi więcej niż wywiad.|Sztab kadry ogląda ligę co tydzień.]"],
  kdPomWideo: ["[Zadzwonię do sztabu kadry i wyślę im twoje klipy z ostatnich meczów.|Przygotujemy dla sztabu reprezentacji montaż i raport — niech widzą liczby.] [Więcej nie obiecam, ale tyle zrobię.|Decyzja jest ich, ale niech mają materiał.]"],
  kdPomForma: ["[Powiem szczerze: forma ostatnio nie była na kadrę.|Patrząc na ostatnie mecze — rozumiem selekcjonera.] [Najpierw musisz być najlepszy tutaj.|Popraw to, to wrócisz.]"],
  kdPomZart: ["[Patrz na to z dobrej strony — wreszcie odpoczniesz w przerwie 😄|Przynajmniej nie będziesz tłukł się samolotem 😄]"],
  kdWojNpc: ["[Jadę na konsultację {s_kd_kadraD}.|Znowu mam powołanie do {s_kd_kadraD}.] [Mówią, że patrzą stamtąd na kadrę centralną.|Podobno na turnieju będą obserwatorzy z PZPN.] [Trochę się stresuję.|Nie wiem, czy dam radę.]"],
  kdWojTrener: ["[słyszałem, że jedziesz z {s_kd_kadraD}.|gratulacje — {s_kd_kadraD} to dobry krok.] [Jak tam?|Jak cię tam traktują?]"],
  kdWojOdp: ["[Fajnie jest!|Dobrze.] [Grają tam najlepsi z województwa.|Trener kadry dużo tłumaczy.] [Chcę się pokazać.|Mam nadzieję, że ktoś z centrali mnie zauważy.]"],
  kdWojWsparcie: ["[To jest droga do młodzieżowych reprezentacji.|Z wojewódzkiej wychodzi większość reprezentantów młodzieżowych.|Turnieje kadr wojewódzkich oglądają trenerzy z PZPN.] [Graj odważnie.|Bądź sobą, nie kombinuj.]"],
  kdWojSzkola: ["[Tylko szkoła i treningi w klubie mają się nie sypać.|Pamiętaj o ocenach — bez tego nic.] [Pogodzimy to.|Rozpiszemy ci tydzień.]"],
  kdWojPokora: ["[Wojewódzka to dopiero początek.|Nie myśl jeszcze o kadrze centralnej.] [Spokojnie, krok po kroku.|Pokora i robota.]"],
};
