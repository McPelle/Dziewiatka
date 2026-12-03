// Sytuacje sporne: spalony „na styk”, ręka, faul w ataku, karny po kontakcie, protesty przy decyzji bez gwizdka.
// VAR tylko tam, gdzie realnie jest (profil szczebla); niżej — sędzia z asystentami, a w klasach A/B/C często sam
// z asystentami społecznymi z klubów (sygnalizują wyłącznie auty). Generator OPISUJE decyzję podjętą przez silnik —
// nie zmienia częstotliwości goli ani karnych (statystyki laboratorium bez zmian).
import { Los } from "./los";
import type { Formy } from "./osoby";

export interface KontekstSedziego { L: Los; var: boolean; sedziaSam: boolean; poziom: number }
export type PowodNieuznania = "spalony" | "reka" | "faulWAtaku" | "spalonyZaslona" | "autPrzedAkcja";

const CM = (L: Los) => L.wez(["kilka centymetrów", "pół buta", "ramię", "dosłownie centymetry", "czubek głowy", "piętę"]);

/** Gol anulowany. Tekst zawiera „ANULOWANY” (VAR) albo „nieuznany” — po tym rozpoznaje go transmisja. */
export function golNieuznany(k: KontekstSedziego, strzelec: Formy): { powod: PowodNieuznania; tekst: string; spalony: boolean } {
  const L = k.L;
  const powod: PowodNieuznania = L.wazone<PowodNieuznania>(["spalony", "reka", "faulWAtaku", "spalonyZaslona", "autPrzedAkcja"], (p) =>
    p === "spalony" ? 6 : p === "reka" ? (k.var ? 1.6 : 1) : p === "faulWAtaku" ? 1.6 : p === "spalonyZaslona" ? (k.var ? 1 : 0.4) : k.var ? 0.5 : 0.25);
  const spalony = powod === "spalony" || powod === "spalonyZaslona";
  if (k.var) {
    const wstep = L.wez(["📺 VAR sprawdza…", "📺 Sędzia wstrzymuje wznowienie — sygnał z wozu VAR…", "📺 Długa analiza VAR…", "📺 Weryfikacja VAR, kibice wstrzymują oddech…"]);
    const pow: Record<PowodNieuznania, string[]> = {
      spalony: [`${strzelec.M} był na spalonym o ${CM(L)}.`, `linie na powtórce pokazują spalonego ${strzelec.D} — o ${CM(L)}.`, `przy podaniu ${strzelec.M} wysunął ${L.wez(["kolano", "bark", "stopę"])} przed ostatniego obrońcę.`],
      reka: [`piłka otarła się o rękę ${strzelec.D} przy przyjęciu — przepis nie zostawia wyboru.`, `sędzia przy monitorze widzi zagranie ręką ${strzelec.D} tuż przed strzałem.`],
      faulWAtaku: [`sędzia idzie do monitora i dopatruje się faulu w ataku — ${strzelec.M} odepchnął obrońcę.`, `wcześniej było trzymanie za koszulkę w polu karnym — faul ${strzelec.D}.`],
      spalonyZaslona: [`zawodnik na spalonym zasłaniał bramkarzowi widok — bramka ${strzelec.D} nie może być uznana.`, `spalony kolegi ${strzelec.D}, który wpływał na interwencję bramkarza.`],
      autPrzedAkcja: [`na początku akcji piłka całym obwodem wyszła za linię — gol ${strzelec.D} nie liczy się.`],
    };
    const po = L.wez(["", "", " Gwizdy na trybunach.", " Ławka rezerwowych łapie się za głowy.", " Radość trwała ponad dwie minuty — na darmo."]);
    return { powod, spalony, tekst: `${wstep} GOL ANULOWANY! ${L.wez(pow[powod])}${po}` };
  }
  if (k.sedziaSam) {
    const pow: Record<PowodNieuznania, string[]> = {
      spalony: [`sędzia — sam, ze środka boiska — gwiżdże spalonego. Gol ${strzelec.D} nieuznany, a z ławki krzyczą, że był metr przed obrońcą!`, `arbiter, bez asystentów, „na oko” widzi spalonego. Gol ${strzelec.D} nieuznany — awantura przy ławce!`],
      reka: [`sędzia twierdzi, że ${strzelec.M} pomógł sobie ręką. Gol nieuznany, protestów co niemiara.`],
      faulWAtaku: [`gwizdek: faul w ataku. Gol ${strzelec.D} nieuznany — rywale z ulgą, gospodarze z pretensjami.`],
      spalonyZaslona: [`sędzia uznaje, że ktoś stał na spalonym przed bramkarzem. Gol ${strzelec.D} nieuznany.`],
      autPrzedAkcja: [`sędzia twierdzi, że piłka wcześniej wyszła za linię. Gol ${strzelec.D} nieuznany.`],
    };
    return { powod, spalony, tekst: `🚩 Piłka w siatce, ale ${L.wez(pow[powod])}` };
  }
  const pow: Record<PowodNieuznania, string[]> = {
    spalony: [`chorągiewka asystenta w górze — spalony, gol ${strzelec.D} nieuznany.`, `asystent sygnalizuje spalonego ${strzelec.D}. Gol nieuznany — decyzja na styk.`, `sędzia liniowy podnosi chorągiewkę. Gol ${strzelec.D} nieuznany, choć powtórki z trybuny nic by nie dały.`],
    reka: [`sędzia dopatrzył się zagrania ręką ${strzelec.D}. Gol nieuznany.`],
    faulWAtaku: [`wcześniej faul w ataku — gol ${strzelec.D} nieuznany.`, `sędzia odgwizduje pchnięcie obrońcy przez ${strzelec.D}. Gol nieuznany.`],
    spalonyZaslona: [`asystent wskazuje zawodnika na spalonym przed bramkarzem. Gol ${strzelec.D} nieuznany.`],
    autPrzedAkcja: [`asystent widział, że piłka wyszła za linię. Gol ${strzelec.D} nieuznany.`],
  };
  return { powod, spalony, tekst: `🚩 Piłka w siatce, ale ${L.wez(pow[powod])}` };
}

/** Gol uznany po sprawdzeniu / mimo protestów (null = bez komentarza). */
export function golUznanySporny(k: KontekstSedziego, strzelec: Formy): string | null {
  const L = k.L;
  if (k.var) return L.szansa(0.5) ? `📺 ${L.wez(["Krótka weryfikacja VAR", "Sygnał z wozu VAR", "Sędzia przykłada palec do słuchawki", "Analiza VAR przed wznowieniem"])} — ${L.wez([`sprawdzany spalony ${strzelec.D}`, "sprawdzana możliwa ręka przy przyjęciu", "sprawdzany kontakt z obrońcą przed strzałem", "sprawdzane, czy piłka nie wyszła wcześniej za linię"])}… ${L.wez(["bramka uznana", "wszystko w porządku, gol uznany", "decyzja boiskowa utrzymana — gol", "środek boiska, gol się liczy"])}.` : L.wez([
    "📺 Krótka weryfikacja VAR — bramka uznana.",
    `📺 VAR sprawdza możliwy spalony przy podaniu do ${strzelec.D} — linie pokazują, że był w porządku. Gol uznany.`,
    "📺 Sprawdzają rękę w polu karnym — nic z tego, gol uznany.",
    `📺 Weryfikacja trwa minutę… ${strzelec.M} wychodził z linii obrońców idealnie. Bramka uznana!`,
  ]);
  if (k.sedziaSam) return L.wez([
    "🚩 Protesty! Asystent społeczny rywali macha chorągiewką, ale on sygnalizuje tylko auty — sędzia sam nie widział spalonego i bramkę uznaje.",
    "🚩 Ławka gości krzyczy „spalony!”, ale sędzia sam na boisku i ze środka pola nic nie widział — gol uznany.",
    "🚩 Kierownik drużyny rywali biegnie do sędziego z pretensjami o spalonego — bramka zostaje.",
  ]);
  return L.wez([
    "🚩 Rywale protestują, że był spalony — asystent stał w linii i był pewny. Gol uznany.",
    "🚩 Obrońcy podnoszą ręce, sygnalizując spalonego, ale chorągiewka zostaje w dole.",
  ]);
}

export type RodzajKarnego = "podciecie" | "reka" | "trzymanie" | "wslizg" | "bramkarz" | "pchniecie" | "nadepniecie";
/** Rzut karny podyktowany — tekst zaczyna się od „❗” i wymienia tylko faulującego (rozpoznaje go transmisja). */
export function karnyPodyktowany(k: KontekstSedziego, faulujacy: Formy, druzynaD: string, faulujeBramkarz: boolean): { rodzaj: RodzajKarnego; tekst: string; zVar: boolean; powodKartki: string } {
  const L = k.L;
  const rodzaj: RodzajKarnego = faulujeBramkarz && L.szansa(0.7) ? "bramkarz" : L.wazone<RodzajKarnego>(["podciecie", "reka", "trzymanie", "wslizg", "pchniecie", "nadepniecie"], (r) => ({ podciecie: 4, reka: k.var ? 2.2 : 1.2, trzymanie: 1.5, wslizg: 2, pchniecie: 1.2, nadepniecie: k.var ? 0.8 : 0.3, bramkarz: 0 })[r]);
  const opis: Record<RodzajKarnego, string[]> = {
    podciecie: [`${faulujacy.M} podcina rywala w polu karnym`, `${faulujacy.M} spóźniony, zahacza nogę napastnika`, `${faulujacy.M} kopie po nogach zamiast w piłkę`, `napastnik zakłada ${faulujacy.D} „siatkę” i pada po kontakcie`, `${faulujacy.M} wchodzi od tyłu w nogi rywala tuż przy linii pola karnego`, `${faulujacy.M} zatrzymuje dryblującego rywala kolanem`],
    reka: [`piłka trafia w odstawioną rękę ${faulujacy.D}`, `${faulujacy.M} blokuje strzał ręką powyżej barku`, `zagranie ręką ${faulujacy.D} przy dośrodkowaniu`],
    trzymanie: [`${faulujacy.M} trzyma rywala za koszulkę przy rzucie rożnym`, `${faulujacy.M} obejmuje napastnika jak w zapasach`],
    wslizg: [`${faulujacy.M} wjeżdża wślizgiem i trafia tylko w nogi`, `nieudany wślizg ${faulujacy.D} w polu karnym`, `${faulujacy.M} ratuje się wślizgiem, ale najpierw trafia w kostkę`],
    bramkarz: [`${faulujacy.M} wychodzi z bramki i taranuje napastnika`, `${faulujacy.M} spóźniony przy wyjściu — trafia rywala zamiast piłki`],
    pchniecie: [`${faulujacy.M} wypycha rywala w plecy przy główce`, `${faulujacy.M} oburącz popycha napastnika`],
    nadepniecie: [`${faulujacy.M} nadeptuje rywalowi na stopę przy przyjęciu`],
  };
  const zVar = k.var && L.szansa(0.28);
  const cz = L.wez(opis[rodzaj]);
  const tekst = zVar
    ? `❗ ${L.wez(["Sędzia początkowo każe grać", "Gra toczy się dalej"])}, ale VAR wzywa do monitora: ${cz}. Po analizie — RZUT KARNY dla ${druzynaD}!`
    : k.sedziaSam && L.szansa(0.3)
      ? `❗ ${cz[0].toUpperCase() + cz.slice(1)} — ${L.wez(["sędzia, choć stał daleko, bez wahania wskazuje na wapno", "arbiter biegnie do linii i pokazuje jedenasty metr", "gwizdek z trzydziestu metrów, ale stanowczy"])}. RZUT KARNY dla ${druzynaD}!`
      : `❗ ${L.wez(/pol[ua] karn|szesnast/.test(cz) ? ["Gwizdek! ", "Jest kontakt — ", ""] : ["Faul w polu karnym — ", "Jest kontakt w szesnastce — ", "Gwizdek! ", ""])}${cz}. RZUT KARNY dla ${druzynaD}!`;
  const powodKartki = rodzaj === "reka" ? "zagranie ręką" : rodzaj === "trzymanie" ? "przytrzymywanie" : "faul w polu karnym";
  return { rodzaj, tekst: tekst.replace(/^(❗ (?:Gwizdek! )?)(\p{Ll})/u, (_, p: string, x: string) => p + x.toUpperCase()), zVar, powodKartki };
}

/** Sytuacja sporna bez gwizdka (apel o karnego, ręka, spalony „na styk”) — czysto opisowa. */
export function sytuacjaSporna(k: KontekstSedziego, atakujacy: Formy, druzynaD: string): { tekst: string; typ: "var" | "akcja" } {
  const L = k.L;
  if (k.var) {
    const t = L.wez([
      `📺 VAR sprawdza możliwy rzut karny po upadku ${atakujacy.D} — decyzja: gramy dalej.`,
      `📺 Ręka w polu karnym? Analiza VAR — ręka przy ciele, bez karnego. Ławka ${druzynaD} wściekła.`,
      `📺 Sędzia pokazał na wapno, ale po analizie przy monitorze odwołuje decyzję — wcześniej był spalony ${atakujacy.D}.`,
      `📺 VAR sprawdza, czy piłka nie wyszła za linię przed dośrodkowaniem — wszystko w porządku, gra wznowiona rzutem od bramki.`,
      `📺 Sprawdzają łokieć obrońcy w starciu z ${atakujacy.N} — bez czerwonej kartki, tylko rzut wolny.`,
    ]);
    return { tekst: t, typ: "var" };
  }
  const t = k.sedziaSam ? L.wez([
    `🤔 ${atakujacy.M} pada w polu karnym — sędzia, sam na boisku, z trzydziestu metrów każe grać dalej. Ławka ${druzynaD} szaleje.`,
    `🤔 Spalony czy nie? Asystent społeczny gospodarzy trzyma chorągiewkę nisko, sędzia macha ręką — gramy.`,
    `🤔 Ręka w polu karnym? Sędzia nie widział, protesty kibiców przy barierkach.`,
  ]) : L.wez([
    `🤔 ${atakujacy.M} przewraca się w szesnastce i patrzy na sędziego — ten pokazuje, żeby wstawał. Bez karnego.`,
    `🤔 Spalony na styk — asystent podnosi chorągiewkę, ławka ${druzynaD} protestuje, że było równo.`,
    `🤔 Ręka? Piłka odbiła się od biodra obrońcy — sędzia słusznie każe grać dalej.`,
    `🤔 Kontakt w polu karnym przy rożnym — za mało na karnego, uznaje arbiter.`,
  ]);
  return { tekst: t, typ: "akcja" };
}
