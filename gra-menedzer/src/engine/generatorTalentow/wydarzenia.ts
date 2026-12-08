// Wydarzenia talentów w trakcie gry: turnieje młodzieżowe (halowe zimą, gminne i szkolne wiosną, kadry jesienią),
// plotki o perełkach z regionu (cel dla skautów), debiuty wychowanków w seniorach, przekwalifikowania pozycji,
// powołania do kadry wojewódzkiej, skoki wzrostowe, koniec statusu młodzieżowca. Zapis: krótkie wpisy w `z.tal.e`.
import { haszDna } from "../dna";
import { dataGry } from "../extranet";
import { jestMlodziezowcem } from "../swiat";
import { wojKlubu } from "../regiony";
import { zpnGracza } from "../zpn";
import { ETYKIETA_POZ } from "../../data/pozycje";
import { wMiejscowosci } from "../generatorKarier/miejsca";
import type { Klub, StanGry, Zawodnik } from "../types";
import { indeksTalentow, losT, miejscowoscBlisko, rozmiarMiejscowosci, wez, zakres, type R } from "./pochodzenie";
import { rocznikKlubu, widocznosc, zuzyciZRocznika } from "./roczniki";
import { kategoriaRocznika, etykietaKategorii, uRocznika } from "./kategorie";
import type { KotwicaTalentu, WpisTalentu } from "./typy";
import { um } from "../umiejetnosci";
import { bierOsoby, imieINazwisko, dopKlubu, zKlubu } from "../odmiana";

const MAX_WPISOW = 10;
function wpisz(t: KotwicaTalentu, w: WpisTalentu) { (t.e ??= []).push(w); if (t.e.length > MAX_WPISOW) t.e = t.e.slice(-MAX_WPISOW); }
const ma = (t: KotwicaTalentu, kod: string) => !!t.e?.some((w) => w[1] === kod);
function wiadomosc(s: StanGry, tekst: string) { s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst }); }

/** Gospodarz turnieju w nazwie: wójt (wieś), burmistrz (miasto), prezydent (duże miasto). */
function gospodarz(s: StanGry, miejsce: string): string {
  const ix = indeksTalentow(s); const roz = rozmiarMiejscowosci(ix, ix.poNazwie.get(miejsce));
  return roz === "wies" ? `Wójta Gminy ${miejsce}` : roz === "duze" ? `Prezydenta Miasta ${miejsce}` : `Burmistrza Miasta ${miejsce}`;
}
const NAZWISKA_MEMORIAL = ["Kowalczyka", "Nowaka", "Wróbla", "Mazura", "Pawlaka", "Kubiaka", "Sobczaka", "Zająca", "Kaczmarka", "Grabowskiego", "Lisa", "Wilczka"];
const IMIONA_MEMORIAL = ["Henryka", "Stanisława", "Józefa", "Zbigniewa", "Tadeusza", "Ryszarda", "Edwarda", "Mieczysława", "Jerzego", "Kazimierza"];
/** Nazwa turnieju młodzieżowego wg miesiąca (kompozycyjnie). */
export function nazwaTurnieju(s: StanGry, miesiac: number, miejsce: string, r: R): string {
  const hala = miesiac === 12 || miesiac <= 2;
  if (hala) return wez(r, [`Halowy Turniej Mikołajkowy ${wMiejscowosci(miejsce)}`, `Zimowy Turniej Halowy o Puchar ${gospodarz(s, miejsce)}`, `Halowy Turniej Noworoczny ${wMiejscowosci(miejsce)}`, `Turniej Halowy „Zimowa Liga Talentów” ${wMiejscowosci(miejsce)}`]);
  if (miesiac >= 5 && miesiac <= 6) return wez(r, [`Turniej o Puchar ${gospodarz(s, miejsce)}`, `Turniej z okazji Dnia Dziecka ${wMiejscowosci(miejsce)}`, `Memoriał im. ${wez(r, IMIONA_MEMORIAL)} ${wez(r, NAZWISKA_MEMORIAL)} ${wMiejscowosci(miejsce)}`, `finał gminny turnieju szkół podstawowych ${wMiejscowosci(miejsce)}`]);
  return wez(r, [`Jesienny Turniej Rocznikowy ${wMiejscowosci(miejsce)}`, `Turniej o Puchar ${gospodarz(s, miejsce)}`, `Memoriał im. ${wez(r, IMIONA_MEMORIAL)} ${wez(r, NAZWISKA_MEMORIAL)} ${wMiejscowosci(miejsce)}`]);
}
const MIEJSCA_TURNIEJ = ["1.", "2.", "3.", "4.", "1.", "2.", "3.", "5."];

/** Raz w tygodniu (wołane z naboru „z ulicy”): turnieje młodszych roczników, debiuty, plotki o perełkach. */
export function tydzienTalentow(s: StanGry): void {
  const k = s.kluby[s.mojKlub]; if (!k) return;
  const st = (s.talenty ??= { w: {} });
  const d = dataGry(s);
  const miesiac = d.getMonth() + 1;
  const tydz = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000 / 7);
  const r = losT(haszDna(`${s.mojKlub}|${tydz}`), "tydz");
  // debiut wychowanka w seniorach (klub gracza)
  for (const id of k.zawodnicy) {
    const z = s.zawodnicy[id]; const t = z?.tal;
    if (!z || !t || z.wiek > 21 || (z.mecze ?? 0) <= 0 || ma(t, "deb")) continue;
    wpisz(t, [s.sezon, "deb", String(z.wiek)]);
    wiadomosc(s, `🎉 Debiut w seniorach! ${imieINazwisko(z)} (${z.wiek} l.) zagrał pierwszy mecz w pierwszym zespole — ${t.sz === k.nazwa ? `wychowanek ${dopKlubu(k.nazwa)}, od grup dziecięcych do seniorów` : `droga od ${t.sz ? dopKlubu(t.sz) : "podwórka"}${t.m && !(t.sz ?? "").includes(t.m) ? ` (${t.m})` : ""} do seniorów ${dopKlubu(k.nazwa)}`}.`);
  }
  if (st.t != null && tydz - st.t < 3) return; // najwyżej jeden komunikat „młodzieżowy” na 3 tygodnie
  // turniej młodszych roczników (U-9 … U-13) — zimą hala, wiosną i jesienią turnieje gminne/szkolne
  const sezonTurniejow = miesiac === 12 || miesiac <= 2 || (miesiac >= 5 && miesiac <= 6) || (miesiac >= 9 && miesiac <= 10);
  if (sezonTurniejow && r() < 0.22) {
    const u = zakres(r, 9, 13);
    const rocznik = s.sezon + 1 - u;
    const rok = rocznikKlubu(s, k, rocznik);
    const gwiazda = [...rok].sort((a, b) => widocznosc(b, u) - widocznosc(a, u))[r() < 0.7 ? 0 : Math.min(rok.length - 1, 1 + Math.floor(r() * 3))];
    const ix = indeksTalentow(s);
    const miejsce = miejscowoscBlisko(ix, k, 7, r, 40)?.nazwa ?? k.miasto;
    const kat = kategoriaRocznika(s.sezon, rocznik);
    const msc = wez(r, MIEJSCA_TURNIEJ);
    const nagroda = gwiazda.poz === "BR" ? "najlepszym bramkarzem" : r() < 0.5 ? "królem strzelców" : "najlepszym zawodnikiem";
    wiadomosc(s, `🏟 Akademia: ${kat.grupa} (rocznik ${rocznik}) — ${msc} miejsce w turnieju „${nazwaTurnieju(s, miesiac, miejsce, r)}”. ${nagroda[0].toUpperCase() + nagroda.slice(1)} turnieju wybrano ${bierOsoby({ imie: gwiazda.imie, nazwisko: gwiazda.nazwisko })}${gwiazda.m !== k.miasto ? ` (${gwiazda.m})` : ""}.${gwiazda.pr ? " Trenerzy rocznika mówią o nim „perełka”." : ""}`);
    st.t = tydz;
    return;
  }
  // plotka o perełce z regionu (raz na sezon, jesień/wiosna) — cel dla skautów i rywalizacja o talent
  if (st.pl !== s.sezon && (miesiac >= 9 || miesiac <= 5) && r() < 0.15) {
    const woj = wojKlubu(k);
    const kandydaci = Object.values(s.zawodnicy).filter((z) => z.tal?.pr && z.wiek <= 18 && z.klubId && z.klubId !== s.mojKlub && (!woj || wojKlubu(s.kluby[z.klubId] ?? { nazwa: "", miasto: "" }) === woj));
    if (kandydaci.length) {
      const z = wez(r, kandydaci); const kz = s.kluby[z.klubId!];
      wiadomosc(s, `💬 W regionie głośno o ${z.wiek}-latku ${kz ? zKlubu(kz.nazwa) : "z małego klubu"}: ${imieINazwisko(z)}${z.tal?.m ? ` (pochodzi z miejscowości ${z.tal.m})` : ""} — ${z.poz === "BR" ? "bramkarz" : "chłopak"}, który ${wez(r, ["podobno ogrywa seniorów na treningach", "strzelił w rundzie ponad dwadzieścia goli w juniorach", "był już na testach w dużej akademii", "trenuje z rocznikiem starszym o dwa lata"])}. Skauci dużych klubów już jeżdżą na jego mecze.`);
      st.pl = s.sezon; st.t = tydz;
    }
  }
}

/** Komunikat o adepcie, który trafił do akademii w trakcie sezonu — opis kanału (turniej, polecenie trenera szkolnego, orlik…). */
export function komunikatOdkrycia(s: StanGry, z: Zawodnik): string {
  const t = z.tal;
  const ocena = t?.pr ? ". Trener akademii: „Takiego chłopaka nie mieliśmy od lat.” 💎" : z.potencjal - z.umiej >= 22 && z.potencjal >= 60 ? " — wygląda na duży talent! 🌟" : z.potencjal - z.umiej >= 14 && z.potencjal >= 45 ? " — obiecujący." : ".";
  const kto = `${imieINazwisko(z)} (${z.wiek} l., ${z.pozS ? ETYKIETA_POZ[z.pozS].toLowerCase() : z.poz}, pot. ${Math.floor(z.potencjal)})`;
  const koniec = (x: string) => `⚽ ${x}${ocena}${/[.!💎🌟]$/.test(ocena) ? "" : "."} Dołącza do akademii.`;
  if (!t) return koniec(`Skaut akademii wypatrzył na okolicznych boiskach ${kto}`);
  const r = losT(t.x, "odkrycie");
  const skad = t.m ? ` z miejscowości ${t.m}` : "";
  const zrodlo: Record<string, string> = {
    turniej: `Trenerzy akademii wypatrzyli na turnieju ${wez(r, ["gminnym", "szkolnym", "halowym", "rocznikowym"])} ${kto}${skad}`,
    polecenie: `${wez(r, ["Nauczyciel WF", "Trener szkolnej drużyny", "Trener z zaprzyjaźnionego UKS-u", "Były zawodnik klubu, dziś trener orlików"])} polecił akademii ${kto}${skad}`,
    orlik: `Na orliku${t.m ? ` ${wMiejscowosci(t.m)}` : ""} skaut akademii zobaczył ${kto}`,
    uks: `Z klubu ${t.sz ?? "szkolnego"} przechodzi ${kto}`,
    szkola: `Z klasy sportowej${t.m ? ` ${wMiejscowosci(t.m)}` : ""} trafia do nas ${kto}`,
    wies: `Z klubu ${t.sz ?? "z sąsiedniej wsi"} przechodzi ${kto}`,
    brat: `Śladem starszego brata zgłosił się ${kto}${skad}`,
    nabor: `Na dniu otwartym akademii najlepiej wypadł ${kto}${skad}`,
    skaut: `Sieć skautów akademii wypatrzyła ${kto}${skad}`,
  };
  return koniec(zrodlo[t.k] ?? zrodlo.skaut);
}

/**
 * Przegląd roczny (start sezonu, po starzeniu): przekwalifikowania pozycji, kadra wojewódzka, skoki wzrostowe,
 * koniec statusu młodzieżowca, podsumowanie roczników akademii klubu gracza. Wszystkie kluby — komunikaty tylko dla gracza.
 */
export function rocznyPrzegladTalentow(s: StanGry): void {
  const moj = s.mojKlub;
  const zpn = zpnGracza(s);
  for (const z of Object.values(s.zawodnicy)) {
    const t = z?.tal; if (!t || z.wiek > 22) continue;
    const mojZaw = z.klubId === moj;
    const r = losT(t.x, `rok${s.sezon}`);
    // przekwalifikowanie pozycji (nowa pozycja wyuczona — gra na niej z pełną siłą)
    if (t.zp && z.wiek >= t.zp[1] && !ma(t, "zp")) {
      const [cel] = t.zp;
      if (cel !== z.pozS && !(z.pozycjeDodatkowe ?? []).includes(cel) && (z.pozycjeDodatkowe?.length ?? 0) < 3) z.pozycjeDodatkowe = [...(z.pozycjeDodatkowe ?? []), cel];
      wpisz(t, [s.sezon, "zp", cel]);
      if (mojZaw) wiadomosc(s, `🔄 ${imieINazwisko(z)} (${z.wiek} l.) przez lato przyuczał się do nowej roli: ${ETYKIETA_POZ[cel].toLowerCase()}. Trener: „Tam może dać nam więcej.”`);
    }
    // kadra wojewódzka (U-14…U-16) — dla wyróżniających się w roczniku
    if (z.wiek >= 13 && z.wiek <= 16 && z.potencjal >= 56 && !ma(t, "kw") && r() < (t.pr ? 0.8 : 0.35)) {
      const u = uRocznika(s.sezon, t.r);
      const swoj = z.klubId && wojKlubu(s.kluby[z.klubId] ?? { nazwa: "", miasto: "" }) === zpn.woj;
      wpisz(t, [s.sezon, "kw", `U-${u}`]);
      if (mojZaw) wiadomosc(s, `🎽 ${imieINazwisko(z)} powołany do kadry ${swoj ? zpn.dop : "wojewódzkiej"} U-${u} na turniej kadr wojewódzkich.`);
    }
    // skok wzrostowy późno dojrzewających (16–17 lat)
    if (t.rw === "p" && z.wiek >= 16 && z.wiek <= 17 && !ma(t, "skok") && r() < 0.5) {
      const cm = zakres(r, 7, 13);
      wpisz(t, [s.sezon, "skok", String(cm)]);
      if (mojZaw) wiadomosc(s, `📏 ${imieINazwisko(z)} wrócił z wakacji wyższy o ${cm} cm — „wreszcie przestał przegrywać pojedynki z rówieśnikami”.`);
    }
    // koniec statusu młodzieżowca (zawodnik pierwszego zespołu)
    if (mojZaw && !jestMlodziezowcem(z) && z.wiek <= 21 && !ma(t, "km") && s.kluby[moj]?.zawodnicy.includes(z.id)) {
      wpisz(t, [s.sezon, "km"]);
      wiadomosc(s, `🧾 ${imieINazwisko(z)} nie jest już młodzieżowcem — od tego sezonu walczy o skład bez taryfy ulgowej.`);
    }
    // kryzys juniora (rzadko; słaba ambicja) — wątek fabularny
    if (mojZaw && z.wiek >= 15 && z.wiek <= 17 && !ma(t, "kryz") && um(z, "ambic") <= 38 && r() < 0.12) {
      wpisz(t, [s.sezon, "kryz"]);
      wiadomosc(s, `😕 ${imieINazwisko(z)} (${z.wiek} l.) rozmawiał z trenerem akademii o rzuceniu piłki — szkoła, koledzy, praca na wakacje. Warto dać mu minuty i trochę uwagi.`);
    }
  }
  // podsumowanie roczników akademii (klub gracza)
  const k = s.kluby[moj];
  if (k) {
    const wejscia: string[] = [];
    for (const u of [19, 17, 15]) wejscia.push(`rocznik ${s.sezon + 1 - u} — ${kategoriaRocznika(s.sezon, s.sezon + 1 - u).grupa}`);
    const rokN = s.sezon + 1 - 7;
    const dzieci = rocznikKlubu(s, k, rokN).length;
    wiadomosc(s, `🎒 Nowy sezon w akademii: ${wejscia.join(", ")}. Na pierwszy trening skrzatów (rocznik ${rokN}) przyszło ${dzieci} dzieci.`);
  }
}

/** Opis wydarzenia z gry (do biografii/UI). */
export function opisWpisu(z: Zawodnik, w: WpisTalentu): string {
  const [sez, kod, arg] = w;
  const lata = `${sez}/${String((sez + 1) % 100).padStart(2, "0")}`;
  switch (kod) {
    case "deb": return `${lata} — debiut w seniorach (${arg} l.).`;
    case "zp": return `${lata} — przekwalifikowany: ${arg ? ETYKIETA_POZ[arg as keyof typeof ETYKIETA_POZ]?.toLowerCase() ?? arg : "nowa pozycja"}.`;
    case "kw": return `${lata} — powołanie do kadry wojewódzkiej ${arg ?? ""}.`.replace(" .", ".");
    case "skok": return `${lata} — skok wzrostowy: +${arg} cm w jedno lato.`;
    case "km": return `${lata} — koniec statusu młodzieżowca.`;
    case "kryz": return `${lata} — kryzys: myślał o rzuceniu piłki.`;
    default: return `${lata} — ${kod}`;
  }
}

/** Zawodnicy klubu z wirtualnego rocznika, którzy już są w świecie gry (do UI roczników). */
export function materializowaniZRocznika(s: StanGry, k: Klub, rocznik: number): number { return zuzyciZRocznika(s, k, rocznik).size; }
export { etykietaKategorii };
