// Edytor wyglądu zawodnika (2.0.0) — schemat pól (zakładki Głowa / Twarz / Włosy / Ciało / Detale / Sprzęt), wartości bazowe z DNA
// i gotowe ustawienia (losuj, losuj twarz, losuj ciało, podobny do rodzica). Wartości trafiają do engine/wygladOsoby (nadpisania na DNA),
// a liczą je wspólne moduły: twarzParametry (twarz), generatorStarzenia (geny starzenia), dna.profilWygladu (postura, ruch, zwyczaje).
import type { PoleKreatora } from "../../engine/tworzenieKlubu";
import { haszDna, losDna, profilWygladu } from "../../engine/dna";
import { budowaOsoby } from "../../engine/budowa";
import { genyStarzenia, FRYZURY_M } from "../../engine/generatorStarzenia";
import { KLUCZ_WERSJI_SPRZETU, KOLORY_OPASKI_WLOSOW, WERSJA_SPRZETU, ustawWygladOsoby, wygladOsoby, type WygladOsoby } from "../../engine/wygladOsoby";
import { MARKI } from "../../engine/generatorKorkow/marki";
import { indeksyZDna } from "../../engine/wygladDodatki";
import { FRYZURY_EDYTORA, KOLORY_OCZU_EDYTOR, KOLORY_SKORY, KOLORY_WLOSOW_EDYTOR, KSZTALTY_GLOWY, parametryTwarzy, zakresMorfu } from "../three/twarzParametry";

export type ZakladkaWygladu = "glowa" | "twarz" | "wlosy" | "cialo" | "detale" | "sprzet";
export const ZAKLADKI_WYGLADU: [ZakladkaWygladu, string][] = [["glowa", "Głowa"], ["twarz", "Twarz"], ["wlosy", "Włosy"], ["cialo", "Ciało"], ["detale", "Detale"], ["sprzet", "Sprzęt"]];

/** Pole edytora wyglądu — wspólny typ schematu kreatorów (engine/tworzenieKlubu: PoleKreatora, ui/kreator/Ramka). */
export type PoleWygladu = PoleKreatora<ZakladkaWygladu>;

const m = (morf: string, zak: ZakladkaWygladu, sek: string, et: string, lewa: string, prawa: string): PoleWygladu => {
  const [a, b] = zakresMorfu(morf) ?? [-0.6, 0.8];
  return { id: "m_" + morf, zak, sek, et, min: Math.min(a, 0), max: b, krok: 0.02, lewa, prawa };
};
const pl = (x: number, d = 0) => x.toFixed(d).replace(".", ",");

export const POLA_WYGLADU: PoleWygladu[] = [
  // ——— GŁOWA ———
  { id: "ksztaltGlowy", zak: "glowa", sek: "Kształt", et: "Kształt głowy", opcje: KSZTALTY_GLOWY.map((k) => k.et) },
  m("glowa_szer", "glowa", "Kształt", "Szerokość głowy", "wąska", "szeroka"),
  m("glowa_dl", "glowa", "Kształt", "Długość głowy", "krótka", "długa"),
  m("glowa_kwadr", "glowa", "Kształt", "Kanciastość", "miękka", "kanciasta"),
  m("glowa_okr", "glowa", "Kształt", "Okrągłość", "płaska", "okrągła"),
  m("czolo_wys", "glowa", "Czoło", "Wysokość czoła", "niskie", "wysokie"),
  m("czolo_poch", "glowa", "Czoło", "Pochylenie czoła", "proste", "cofnięte"),
  m("skronie", "glowa", "Czoło", "Skronie", "wąskie", "szerokie"),
  m("kosci_pol", "glowa", "Kości", "Kości policzkowe", "płaskie", "wydatne"),
  m("szczeka", "glowa", "Żuchwa i broda", "Żuchwa", "wąska", "mocna"),
  m("broda_wysun", "glowa", "Żuchwa i broda", "Broda — wysunięcie", "cofnięta", "wysunięta"),
  m("broda_dl", "glowa", "Żuchwa i broda", "Broda — długość", "krótka", "długa"),
  m("broda_szer", "glowa", "Żuchwa i broda", "Broda — szerokość", "wąska", "szeroka"),
  m("broda_dolek", "glowa", "Żuchwa i broda", "Dołek w brodzie", "brak", "wyraźny"),
  m("uszy_wiel", "glowa", "Uszy i szyja", "Uszy — wielkość", "małe", "duże"),
  m("uszy_odst", "glowa", "Uszy i szyja", "Uszy — odstawanie", "przylegające", "odstające"),
  m("szyja", "glowa", "Uszy i szyja", "Szyja", "smukła", "gruba"),
  // ——— TWARZ ———
  m("oczy_rozstaw", "twarz", "Oczy", "Rozstaw oczu", "blisko", "szeroko"),
  m("oczy_wiel", "twarz", "Oczy", "Wielkość oczu", "małe", "duże"),
  m("oczy_kat", "twarz", "Oczy", "Kształt (kąt)", "opadające", "skośne"),
  m("oczy_powieka", "twarz", "Oczy", "Powieka", "odsłonięta", "ciężka"),
  m("oczy_glab", "twarz", "Oczy", "Osadzenie", "płytko", "głęboko"),
  m("oczy_wory", "twarz", "Oczy", "Cienie pod oczami", "brak", "wyraźne"),
  { id: "kolorOczu", zak: "twarz", sek: "Oczy", et: "Kolor tęczówki", opcje: ["piwne", "ciemnobrązowe", "brązowe", "orzechowe", "zielone", "szarozielone", "szare", "niebieskie", "jasnoniebieskie", "bursztynowe"], kolory: KOLORY_OCZU_EDYTOR },
  { id: "brwiGrub", zak: "twarz", sek: "Brwi", et: "Grubość brwi", min: 0.25, max: 1.35, krok: 0.02, lewa: "cienkie", prawa: "krzaczaste" },
  { id: "brwiLuk", zak: "twarz", sek: "Brwi", et: "Łuk brwi", min: -0.4, max: 0.6, krok: 0.02, lewa: "proste", prawa: "łukowate" },
  { id: "brwiKat", zak: "twarz", sek: "Brwi", et: "Kąt brwi", min: -0.3, max: 0.3, krok: 0.02, lewa: "opadające", prawa: "uniesione" },
  m("brwi_wys", "twarz", "Brwi", "Wysokość brwi", "nisko", "wysoko"),
  { id: "brwiGest", zak: "twarz", sek: "Brwi", et: "Gęstość brwi", min: 0.4, max: 1, krok: 0.02, lewa: "rzadkie", prawa: "gęste" },
  m("nos_dl", "twarz", "Nos", "Długość nosa", "krótki", "długi"),
  m("nos_szer", "twarz", "Nos", "Szerokość nosa", "wąski", "szeroki"),
  m("nos_garb", "twarz", "Nos", "Garb", "prosty", "garbaty"),
  m("nos_czubek", "twarz", "Nos", "Czubek", "opadający", "zadarty"),
  m("nos_wysun", "twarz", "Nos", "Wysunięcie", "płaski", "wydatny"),
  m("nos_skrzydla", "twarz", "Nos", "Skrzydełka", "wąskie", "szerokie"),
  m("nos_luk", "twarz", "Nos", "Grzbiet", "wklęsły", "wypukły"),
  m("nos_dol", "twarz", "Nos", "Podstawa nosa", "wysoko", "nisko"),
  m("usta_szer", "twarz", "Usta i uśmiech", "Szerokość ust", "wąskie", "szerokie"),
  m("usta_gorna", "twarz", "Usta i uśmiech", "Górna warga", "cienka", "pełna"),
  m("usta_dolna", "twarz", "Usta i uśmiech", "Dolna warga", "cienka", "pełna"),
  m("usta_kaciki", "twarz", "Usta i uśmiech", "Kąciki ust", "w dół", "w górę"),
  { id: "usmiech", zak: "twarz", sek: "Usta i uśmiech", et: "Uśmiech", opcje: ["zamknięty", "lekki", "szeroki, z zębami"] },
  m("policzki", "twarz", "Policzki", "Policzki", "szczupłe", "pełne"),
  m("pol_zapad", "twarz", "Policzki", "Zapadnięcie", "brak", "zapadnięte"),
  { id: "karnacja", zak: "twarz", sek: "Skóra", et: "Karnacja", min: 0, max: 7.4, krok: 0.1, lewa: "jasna", prawa: "ciemna", kolory: KOLORY_SKORY },
  { id: "odcien", zak: "twarz", sek: "Skóra", et: "Odcień", opcje: ["neutralny", "ciepły", "oliwkowy"] },
  { id: "piegi", zak: "twarz", sek: "Skóra", et: "Piegi", min: 0, max: 1, krok: 0.05, lewa: "brak", prawa: "dużo" },
  { id: "pieprzyki", zak: "twarz", sek: "Skóra", et: "Pieprzyki", min: 0, max: 8, krok: 1, fmt: (v) => pl(v) },
  { id: "tradzik", zak: "twarz", sek: "Skóra", et: "Trądzik (mija z wiekiem)", min: 0, max: 1, krok: 0.05, lewa: "brak", prawa: "wyraźny" },
  { id: "rumieniec", zak: "twarz", sek: "Skóra", et: "Rumieńce", min: 0, max: 1, krok: 0.05, lewa: "blade", prawa: "rumiane" },
  { id: "opalenizna", zak: "twarz", sek: "Skóra", et: "Opalenizna", min: -0.3, max: 0.5, krok: 0.02, lewa: "blady", prawa: "opalony" },
  { id: "zmarszczkiGeny", zak: "twarz", sek: "Skóra", et: "Skłonność do zmarszczek", min: 0.55, max: 1.45, krok: 0.05, lewa: "mała", prawa: "duża", opis: "Gen starzenia skóry: zmarszczki pojawią się z wiekiem wcześniej albo później." },
  // ——— WŁOSY ———
  { id: "fryzura", zak: "wlosy", sek: "Fryzura", et: "Fryzura", opcje: FRYZURY_EDYTORA.map((f) => f.et) },
  { id: "dlugosc", zak: "wlosy", sek: "Fryzura", et: "Długość", min: 0, max: 3, krok: 0.1, lewa: "krótko", prawa: "długo" },
  { id: "kolorWlosow", zak: "wlosy", sek: "Kolor", et: "Kolor włosów", opcje: ["czarne", "kruczoczarne", "ciemnobrązowe", "brązowe", "kasztanowe", "ciemny blond", "blond", "popielate", "jasnosiwe", "platynowe", "rude"], kolory: KOLORY_WLOSOW_EDYTOR },
  { id: "pasemka", zak: "wlosy", sek: "Kolor", et: "Rozjaśnienia (pasemka)", min: 0, max: 1, krok: 0.05, lewa: "brak", prawa: "mocne" },
  { id: "linia", zak: "wlosy", sek: "Linia włosów i łysienie", et: "Linia włosów", min: -0.03, max: 0.08, krok: 0.005, lewa: "nisko", prawa: "wysoko" },
  { id: "lysienie", zak: "wlosy", sek: "Linia włosów i łysienie", et: "Skłonność do łysienia", min: 0, max: 1, krok: 0.05, lewa: "nigdy", prawa: "mocna", fmt: (v) => `Norwood do ${pl(1 + v * 6, 1)}`, opis: "Gen łysienia (skala Norwooda): jak daleko i jak szybko cofną się włosy." },
  { id: "lysienieOd", zak: "wlosy", sek: "Linia włosów i łysienie", et: "Łysienie od wieku", min: 16, max: 55, krok: 1, fmt: (v) => `${pl(v)} l.` },
  { id: "odCzubka", zak: "wlosy", sek: "Linia włosów i łysienie", et: "Typ łysienia", opcje: ["od czoła (zakola)", "od czubka"] },
  { id: "gestoscWlosow", zak: "wlosy", sek: "Linia włosów i łysienie", et: "Gęstość włosów z wiekiem", min: 0, max: 1, krok: 0.05, lewa: "przerzedzają się", prawa: "gęste do końca" },
  { id: "siwienieOd", zak: "wlosy", sek: "Siwienie", et: "Pierwsze siwe włosy", min: 18, max: 70, krok: 1, fmt: (v) => `${pl(v)} l.` },
  { id: "tempoSiwienia", zak: "wlosy", sek: "Siwienie", et: "Tempo siwienia", min: 12, max: 50, krok: 1, fmt: (v) => `całkiem siwy po ~${pl(v)} latach` },
  { id: "wzorSiwienia", zak: "wlosy", sek: "Siwienie", et: "Wzór siwienia", opcje: ["skronie najpierw", "pasmo nad czołem", "sól i pieprz"] },
  { id: "zarost", zak: "wlosy", sek: "Zarost", et: "Zarost", opcje: ["gładko", "kilkudniowy", "krótka broda", "pełna broda", "kozia bródka", "wąsy + zarost", "wąsy"], opis: "Pojawi się z dojrzewaniem (zwykle 16–21 l.)." },
  { id: "zarostGest", zak: "wlosy", sek: "Zarost", et: "Gęstość zarostu", min: 0, max: 1, krok: 0.05, lewa: "rzadki", prawa: "gęsty" },
  { id: "brodaWczesniej", zak: "wlosy", sek: "Zarost", et: "Broda siwieje wcześniej o", min: 0, max: 10, krok: 0.5, fmt: (v) => `${pl(v, 1)} l.` },
  { id: "fryzuraMecz", zak: "wlosy", sek: "Na mecz", et: "Fryzura meczowa", opcje: ["jak na co dzień", "opaska", "gumka (kucyk)", "kok", "warkoczyki"], opis: "Na krótkich włosach gumka, kok i warkoczyki się nie trzymają — wtedy grasz jak na co dzień." },
  // ——— CIAŁO ———
  { id: "waga", zak: "cialo", sek: "Budowa", et: "Waga", min: 50, max: 110, krok: 0.5, fmt: (v) => `${pl(v, 1)} kg` },
  { id: "somatotyp", zak: "cialo", sek: "Budowa", et: "Somatotyp", opcje: ["ektomorfik (smukły)", "mezomorfik (atletyczny)", "endomorfik (masywny)"] },
  { id: "miesnie", zak: "cialo", sek: "Budowa", et: "Mięśnie", min: 0, max: 1, krok: 0.05, lewa: "szczupłe", prawa: "masywne" },
  { id: "tycieGeny", zak: "cialo", sek: "Budowa", et: "Skłonność do tycia po karierze", min: 0, max: 1, krok: 0.05, lewa: "mała", prawa: "duża" },
  { id: "barki", zak: "cialo", sek: "Proporcje", et: "Barki", min: 0.9, max: 1.12, krok: 0.01, lewa: "wąskie", prawa: "szerokie" },
  { id: "tulow", zak: "cialo", sek: "Proporcje", et: "Tułów", min: 0.95, max: 1.05, krok: 0.01, lewa: "krótki", prawa: "długi" },
  { id: "talia", zak: "cialo", sek: "Proporcje", et: "Talia", min: 0.9, max: 1.12, krok: 0.01, lewa: "wąska", prawa: "szeroka" },
  { id: "rece", zak: "cialo", sek: "Proporcje", et: "Długość rąk", min: 0.94, max: 1.06, krok: 0.01, lewa: "krótkie", prawa: "długie" },
  { id: "nogi", zak: "cialo", sek: "Proporcje", et: "Długość nóg", min: 0.95, max: 1.05, krok: 0.01, lewa: "krótkie", prawa: "długie" },
  { id: "dlonie", zak: "cialo", sek: "Dłonie i stopy", et: "Dłonie", min: 0.92, max: 1.08, krok: 0.01, lewa: "małe", prawa: "duże" },
  { id: "stopa", zak: "cialo", sek: "Dłonie i stopy", et: "Rozmiar buta", min: 38, max: 48, krok: 0.5, fmt: (v) => `${pl(v, v % 1 ? 1 : 0)} EU` },
  // ——— DETALE ———
  { id: "tatuaze", zak: "detale", sek: "Tatuaże", et: "Tatuaże", opcje: ["brak", "lewe przedramię", "prawe przedramię", "oba przedramiona"], opis: "Własne, abstrakcyjne wzory — bez symboli politycznych i obraźliwych. Z wiekiem lekko blakną." },
  { id: "tatuazMiejsce", zak: "detale", sek: "Tatuaże", et: "Tatuaż w innym miejscu", opcje: ["brak", "lewe ramię", "prawe ramię", "łydka", "szyja"], opis: "Widać go tylko na odsłoniętej skórze — długi rękaw, rękaw termo i getry go zakrywają." },
  { id: "tatuazWielkosc", zak: "detale", sek: "Tatuaże", et: "Wielkość", opcje: ["mały", "średni", "duży"] },
  { id: "tatuazMotyw", zak: "detale", sek: "Tatuaże", et: "Motyw", opcje: ["mieszany (własny wzór)", "geometryczny", "napis", "gwiazda", "róża"] },
  { id: "tatuazWzor", zak: "detale", sek: "Tatuaże", et: "Wariant wzoru", opcje: ["wzór A", "wzór B", "wzór C", "wzór D", "wzór E", "wzór F"] },
  { id: "tatuazWiek", zak: "detale", sek: "Tatuaże", et: "Zrobiony w wieku", min: 18, max: 30, krok: 1, fmt: (v) => `${pl(v)} l.` },
  { id: "bizuteria", zak: "detale", sek: "Biżuteria (zdejmowana na mecz)", et: "Biżuteria", opcje: ["brak", "kolczyk w lewym uchu", "kolczyki w obu uszach", "łańcuszek"] },
  { id: "opaskaNadgarstek", zak: "detale", sek: "Biżuteria (zdejmowana na mecz)", et: "Opaska na nadgarstek", opcje: ["brak", "silikonowa", "materiałowa"] },
  { id: "okulary", zak: "detale", sek: "Wzrok", et: "Okulary poza boiskiem", opcje: ["z genów (zwykle od ok. 45 l.)", "soczewki", "cienkie metalowe", "grube oprawki", "prostokątne"] },
  { id: "blizna", zak: "detale", sek: "Znaki szczególne", et: "Blizna", opcje: ["brak", "łuk brwiowy", "policzek", "broda"] },
  { id: "nosLamany", zak: "detale", sek: "Znaki szczególne", et: "Złamany nos", opcje: ["nie", "tak"] },
  { id: "kartaPoza", zak: "detale", sek: "Karta zawodnika", et: "Poza na portrecie", opcje: ["spokojna", "z uśmiechem", "zadziorna", "skupiona"] },
  { id: "kartaTlo", zak: "detale", sek: "Karta zawodnika", et: "Tło portretu", opcje: ["barwy klubu", "stadion", "murawa", "ciemne studio"] },
  { id: "znamie", zak: "detale", sek: "Znaki szczególne", et: "Znamię", opcje: ["brak", "policzek", "skroń", "szyja"] },
  // ——— SPRZĘT I STYL ———
  { id: "korki", zak: "sprzet", sek: "Korki", et: "Ulubiona marka korków", opcje: ["wg kontraktu i sklepu", ...MARKI.map((x) => x.nazwa)], opis: "Kontrakt butowy ma pierwszeństwo — bez kontraktu grasz w ulubionej marce." },
  { id: "podeszwa", zak: "sprzet", sek: "Korki", et: "Podeszwa", opcje: ["wg nawierzchni i pogody", "lanki (FG)", "wkręty (SG)", "turfy (TF)"], opis: "Wkręty tylko na naturalnej trawie; gdy wybór nie pasuje do boiska (np. turfy w błocie), zakładasz parę dobraną do warunków." },
  { id: "cholewka", zak: "sprzet", sek: "Korki", et: "Cholewka", opcje: ["z modelu", "z kołnierzem (skarpetą)", "bez kołnierza"] },
  { id: "korkiKolor", zak: "sprzet", sek: "Korki", et: "Kolorystyka korków", opcje: ["z nawyku", "klasyczna czarna", "biała", "jaskrawa", "w barwach klubu"], opis: "Marka zostaje z kontraktu — zmieniasz tylko kolorystykę modelu." },
  { id: "getry", zak: "sprzet", sek: "Strój", et: "Getry", opcje: ["z nawyku", "nad kolano (nad rzepką)", "do kolana (tuż pod rzepką)", "opuszczone"], opis: "Opuszczone: mały ochraniacz cały pod zrolowanym getrem — przepisy każą go zakryć." },
  { id: "rekaw", zak: "sprzet", sek: "Strój", et: "Rękaw", opcje: ["z nawyku i pogody", "krótki zawsze", "długi", "termo pod krótkim"] },
  { id: "rekawiczki", zak: "sprzet", sek: "Strój", et: "Rękawiczki", opcje: ["z nawyku (w chłodzie)", "nigdy", "od jesieni"] },
  { id: "rekawiceKolor", zak: "sprzet", sek: "Strój", et: "Rękawice bramkarskie", opcje: ["z nawyku", "jaskrawe", "czarne", "białe", "w barwach klubu"], tylkoBramkarz: true, opis: "Kolor rękawic musi odróżniać się od rękawów koszulki — w razie kolizji dobierany jest najbliższy dozwolony." },
  { id: "rekawiceKroj", zak: "sprzet", sek: "Strój", et: "Krój rękawic", opcje: ["z modelu", "płaski", "negatyw", "roll finger"], tylkoBramkarz: true },
  { id: "krojNapisu", zak: "sprzet", sek: "Strój", et: "Krój napisu na plecach", opcje: ["blokowy", "zaokrąglony", "wąski", "szeryfowy klasyczny"], opis: "Od Ekstraklasy do 3. Ligi i w pucharach cała drużyna ma jeden krój nadruku — Twój wybór działa w ligach ZPN i u juniorów." },
  { id: "koszulka", zak: "sprzet", sek: "Strój", et: "Koszulka", opcje: ["z nawyku", "w spodenkach", "na wierzchu"] },
  { id: "opaskaRamie", zak: "sprzet", sek: "Strój", et: "Opaska na ramię", opcje: ["brak", "czarna (żałoba)", "w barwach klubu"], opis: "Na drugim ramieniu niż opaska kapitana. W pucharach europejskich — tylko strój bez dodatków." },
  { id: "tejpy", zak: "sprzet", sek: "Ochrona", et: "Tejpy", opcje: ["brak", "kostki", "nadgarstki", "palce", "łydka", "udo"] },
  { id: "bandaz", zak: "sprzet", sek: "Ochrona", et: "Bandaż na rękach", opcje: ["z nawyku", "brak", "nadgarstek i dłoń do kostek", "od połowy przedramienia do kostek"], opis: "Taśma elastyczna bez marki, w kolorze koszulki termo (kolor główny koszulki), owinięta i dociśnięta do ręki — zawsze do samych kostek dłoni. Bramkarz nosi go pod rękawicą — spod mankietu widać pas na nadgarstku; długi rękaw zakrywa część na przedramieniu." },
  { id: "bandazStrona", zak: "sprzet", sek: "Ochrona", et: "Bandaż — która ręka", opcje: ["z nawyku", "obie ręce", "lewa ręka", "prawa ręka"] },
  { id: "ochraniacze", zak: "sprzet", sek: "Ochrona", et: "Ochraniacze", opcje: ["z nawyku", "małe", "duże"] },
  { id: "podtrzymanie", zak: "sprzet", sek: "Ochrona", et: "Podtrzymanie ochraniaczy", opcje: ["z nawyku", "opaska na rzep (z marką)", "taśma"], opis: "Zawsze jeden pas na każdej nodze, pod ochraniaczem — w kolorze getra." },
  { id: "plasterNos", zak: "sprzet", sek: "Ochrona", et: "Plaster na nosie", opcje: ["brak", "beżowy", "czarny", "przezroczysty"] },
  { id: "opaskaWlosy", zak: "sprzet", sek: "Umowa na buty", et: "Opaska na włosy", opcje: ["brak", "frotka", "opaska"], opis: "Materiał opina głowę, włosy wychodzą spod opaski — ta sama opaska na portrecie, w zbliżeniu i w meczu. Logo: marka Twoich butów (osobista umowa)." },
  { id: "opaskaWlosyKolor", zak: "sprzet", sek: "Umowa na buty", et: "Kolor opaski na włosy", opcje: ["z nawyku", ...KOLORY_OPASKI_WLOSOW.map((k) => k.nazwa)] },
  { id: "opaskaReka", zak: "sprzet", sek: "Umowa na buty", et: "Frotka na nadgarstek", opcje: ["z nawyku", "brak", "lewy nadgarstek", "oba nadgarstki", "prawy nadgarstek"], opis: "Frotka nosi markę Twoich butów (osobista umowa) — zmiana butów zmienia też markę frotek. Pod długim rękawem jej nie widać." },
  { id: "opaskaRekaKolor", zak: "sprzet", sek: "Umowa na buty", et: "Kolor frotek", opcje: ["z nawyku", ...KOLORY_OPASKI_WLOSOW.map((k) => k.nazwa)] },
  { id: "skarpetyKolor", zak: "sprzet", sek: "Umowa na buty", et: "Skarpety antypoślizgowe (zawsze)", opcje: ["z nawyku", "w kolorze getrów", "białe", "czarne"], opis: "Nosi je każdy zawodnik — wybierasz tylko kolor; marka z umowy na buty. Przepis 4: widoczna skarpeta w kolorze dołu getra — białe lub czarne kierownik owija w meczu taśmą w kolorze getrów." },
  { id: "postawa", zak: "sprzet", sek: "Styl", et: "Postawa", opcje: ["wyprostowana", "swobodna", "pochylona do przodu", "lekko zgarbiona"] },
  { id: "chod", zak: "sprzet", sek: "Styl", et: "Chód", opcje: ["z DNA", "sprężysty", "długi krok", "kołyszący", "drobny, szybki"] },
  { id: "cieszynka", zak: "sprzet", sek: "Styl", et: "Cieszynka po golu", opcje: ["radość z drużyną", "wyskok", "pięść w górę", "ręce w górę", "samolot", "ślizg na kolanach"] },
];
export const POLE = Object.fromEntries(POLA_WYGLADU.map((p) => [p.id, p])) as Record<string, PoleWygladu>;

const najblizszy = (kol: number[], lista: string[]) => {
  const h = (c: string) => { const n = parseInt(c.slice(1), 16); return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255]; };
  let b = 0, bd = 1e9; lista.forEach((c, i) => { const x = h(c); const d = (x[0] - kol[0]) ** 2 + (x[1] - kol[1]) ** 2 + (x[2] - kol[2]) ** 2; if (d < bd) { bd = d; b = i; } });
  return b;
};

/** 2.1.12: domyślny wiek zrobienia tatuażu — nie później niż obecny wiek dorosłego (19 l. tylko gdy ma ≥ 19), a junior (< 18)
 *  tatuażu jeszcze nie ma: pojawi się najwcześniej w 18. urodziny (pole od 18 l.). */
export const domyslnyWiekTatuazu = (wiek: number): number => Math.max(18, Math.min(19, Math.round(wiek)));
/** Wartości z samego DNA (bez nadpisań) — punkt startowy suwaków. Liczy wspólnymi funkcjami (twarz, geny, budowa). */
export function wartosciBazowe(dna: number, wzrost: number, wiek = 18): Record<string, number> {
  const stare = wygladOsoby(dna);
  if (stare) ustawWygladOsoby(dna, null);
  try {
    const p = parametryTwarzy({ dna, seed: `kz${dna}`, wiek, rola: "zawodnik" });
    const g = genyStarzenia(dna, { plec: "M" });
    const prof = profilWygladu(dna, "zawodnik");
    const b = budowaOsoby({ id: `kz${dna}`, dna, wzrost }, "zawodnik", { wiek: Math.max(18, wiek) });
    const v: Record<string, number> = {};
    for (const pole of POLA_WYGLADU) if (pole.id.startsWith("m_")) v[pole.id] = Math.round((p.morfy[pole.id.slice(2)] ?? 0) * 100) / 100;
    Object.assign(v, {
      ksztaltGlowy: 0, kolorOczu: najblizszy(p.oczy, KOLORY_OCZU_EDYTOR), brwiGrub: p.brwiGrub, brwiLuk: p.brwiLuk, brwiKat: p.brwiKat, brwiGest: p.brwiGest,
      usmiech: p.mimika.zebyUsmiech < 0.33 ? 0 : p.mimika.zebyUsmiech < 0.7 ? 1 : 2, karnacja: najblizszy(p.skora, KOLORY_SKORY), odcien: 0,
      piegi: Math.min(1, p.piegi), pieprzyki: Math.min(8, Math.round(p.pieprzyki)), tradzik: 0, rumieniec: Math.min(1, p.rumieniec), opalenizna: p.opalenizna, zmarszczkiGeny: g.zmarszczki,
      fryzura: Math.max(0, FRYZURY_EDYTORA.findIndex((f) => (p.fryzura3d ? f.k === p.fryzura3d : f.f === p.fryzura))), dlugosc: p.dlugosc,
      kolorWlosow: najblizszy(p.wlosy, KOLORY_WLOSOW_EDYTOR), pasemka: 0, linia: 0, lysienie: (g.norwoodMaks - 1) / 6, lysienieOd: g.startLysienia, odCzubka: g.odCzubka ? 1 : 0,
      gestoscWlosow: 1 - g.przerzedzenie / 0.6, siwienieOd: g.startSiwienia, tempoSiwienia: g.czasSiwienia, wzorSiwienia: g.wzorSiwienia, zarost: p.zarost, zarostGest: p.zarostDl || 0.6, brodaWczesniej: g.brodaWczesniej,
      waga: b.waga, somatotyp: b.somatotyp === "ektomorfik" ? 0 : b.somatotyp === "endomorfik" ? 2 : 1, miesnie: 0.5, tycieGeny: g.tycie,
      barki: prof.postura.barki, tulow: 1, talia: 1, rece: 1, nogi: prof.postura.nogi, dlonie: 1, stopa: Math.max(38, Math.min(48, Math.round(((wzrost - 178) / 4.5 + 43) * 2) / 2)),
      tatuaze: 0, tatuazWzor: 0, tatuazWiek: domyslnyWiekTatuazu(wiek), bizuteria: prof.detale.kolczyk ? 1 : 0, opaskaNadgarstek: 0, okulary: 0, blizna: 0, nosLamany: prof.detale.nosLamany ? 1 : 0, znamie: 0,
      ...indeksyZDna(dna), // 2.1.10: krój napisu, podeszwa, cholewka, rękawice, plaster, tatuaże, fryzura meczowa, karta — z DNA
      korki: 0, korkiKolor: 0, getry: 0, rekaw: 0, rekawiczki: 0, rekawiceKolor: 0, koszulka: 0, opaskaRamie: 0, tejpy: 0, ochraniacze: 0, podtrzymanie: 0, opaskaWlosy: prof.detale.opaska ? 1 : 0, opaskaWlosyKolor: 0, opaskaReka: 0, opaskaRekaKolor: 0, skarpetyKolor: 0, bandaz: 0, bandazStrona: 0, postawa: 1, chod: 0, cieszynka: prof.zwyczaje.cieszynka % 6,
    });
    for (const k of Object.keys(v)) v[k] = Math.round(v[k] * 1000) / 1000;
    return v;
  } finally { if (stare) ustawWygladOsoby(dna, stare); }
}

const losRng = (dna: number, ziarno: number) => losDna(haszDna(`wyglad:${dna}:${ziarno}`));
/** Losowa wartość pola (suwaki: rozkład zbliżony do normalnego wokół środka, wybory: rzadkie opcje rzadziej). */
function losujPole(p: PoleWygladu, r: () => number): number {
  if (p.opcje) {
    const n = p.opcje.length;
    if (["tatuaze", "bizuteria", "okulary", "blizna", "nosLamany", "znamie", "opaskaNadgarstek", "tejpy", "opaskaWlosy", "opaskaRamie", "bandaz", "plasterNos", "tatuazMiejsce", "fryzuraMecz"].includes(p.id)) return r() < 0.75 ? 0 : 1 + Math.floor(r() * (n - 1));
    if (["korki", "korkiKolor", "getry", "rekaw", "rekawiczki", "rekawiceKolor", "koszulka", "ochraniacze", "podtrzymanie", "opaskaReka", "opaskaRekaKolor", "skarpetyKolor", "bandazStrona", "opaskaWlosyKolor", "chod", "ksztaltGlowy", "podeszwa", "cholewka", "rekawiceKroj", "tatuazMotyw"].includes(p.id)) return r() < 0.5 ? 0 : Math.floor(r() * n);
    if (p.id === "kolorWlosow") return [0, 1, 2, 2, 3, 3, 4, 5, 5, 6, 10][Math.floor(r() * 11)];
    if (p.id === "kolorOczu") return Math.floor(r() * n);
    return Math.floor(r() * n);
  }
  const g = (r() + r() + r()) / 3;
  const v = p.min! + (p.max! - p.min!) * (p.id.startsWith("m_") ? 0.15 + 0.7 * g : g);
  const k = p.krok ?? 0.01;
  return Math.round(Math.round(v / k) * k * 1000) / 1000;
}

export type GotoweUstawienie = "losuj" | "twarz" | "cialo" | "rodzic" | "sprzet";
/** Gotowe ustawienia: losuj wszystko, losuj tylko twarz (Głowa + Twarz), losuj ciało, podobny do rodzica (twarz i geny po „ojcu”). */
export function gotoweUstawienie(rodzaj: GotoweUstawienie, dna: number, v: Record<string, number>, ziarno: number, wzrost: number): Record<string, number> {
  const r = losRng(dna, ziarno * 7 + rodzaj.length);
  const out = { ...v };
  const zak = rodzaj === "losuj" ? null : rodzaj === "twarz" ? ["glowa", "twarz"] : rodzaj === "cialo" ? ["cialo"] : rodzaj === "sprzet" ? ["sprzet"] : null; // P21: „Losuj sprzęt” — tylko zakładka „Sprzęt”
  if (rodzaj !== "rodzic") {
    for (const p of POLA_WYGLADU) if (!zak || zak.includes(p.zak)) out[p.id] = losujPole(p, r);
    if (rodzaj === "sprzet") return out;
    if (rodzaj !== "cialo" && out.karnacja != null && (rodzaj === "losuj" || rodzaj === "twarz")) out.karnacja = Math.round((r() < 0.92 ? r() * 2.6 : 2.6 + r() * 3) * 10) / 10; // Polacy zwykle jaśni
    if (out.waga != null && (rodzaj === "losuj" || rodzaj === "cialo")) { const bmi = 20.5 + (r() + r() + r()) / 3 * 5; out.waga = Math.round(bmi * (wzrost / 100) ** 2 * 2) / 2; }
    return out;
  }
  // podobny do rodzica: „ojciec” ~45 l. z DNA pokrewnym — rysy w 65%, karnacja, oczy i włosy po nim, geny siwienia i łysienia odziedziczone
  const ojciec = haszDna(`rodzic:${dna}:${ziarno}`);
  const b = wartosciBazowe(ojciec, wzrost, 45);
  for (const p of POLA_WYGLADU) {
    if (p.id.startsWith("m_")) out[p.id] = Math.round(((b[p.id] ?? 0) * 0.65 + (v[p.id] ?? 0) * 0.35 + (r() - 0.5) * 0.12) * 100) / 100;
  }
  for (const k of ["karnacja", "kolorOczu", "kolorWlosow", "siwienieOd", "tempoSiwienia", "wzorSiwienia", "lysienie", "lysienieOd", "odCzubka", "gestoscWlosow", "zmarszczkiGeny", "tycieGeny", "brwiGrub", "brwiLuk"]) if (b[k] != null && (r() < 0.75 || k === "karnacja")) out[k] = b[k];
  return out;
}

/** Tylko pola różne od wartości bazowych (zapis trzyma nadpisania, reszta zostaje z DNA). */
export function tylkoZmiany(v: Record<string, number>, baza: Record<string, number>): WygladOsoby {
  const o: Record<string, number> = {};
  for (const [k, x] of Object.entries(v)) if (Number.isFinite(x) && Math.abs(x - (baza[k] ?? NaN)) > 1e-6 || (baza[k] == null && Number.isFinite(x))) o[k] = x;
  if (Object.keys(o).length) o[KLUCZ_WERSJI_SPRZETU] = WERSJA_SPRZETU; // P21: zapis w schemacie pól „Sprzęt” P21 (bez ponownej migracji)
  return { wersja: 1, v: o };
}

export function wartoscTekst(p: PoleWygladu, v: number): string {
  if (p.opcje) return p.opcje[Math.max(0, Math.min(p.opcje.length - 1, Math.round(v)))] ?? "";
  if (p.fmt) return p.fmt(v);
  const t = (v - p.min!) / (p.max! - p.min!);
  return t < 0.2 ? (p.lewa ?? "") : t > 0.8 ? (p.prawa ?? "") : t < 0.4 ? `raczej ${p.lewa ?? ""}` : t > 0.6 ? `raczej ${p.prawa ?? ""}` : "przeciętnie";
}

export { FRYZURY_M };
