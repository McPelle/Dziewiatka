// Hala i plaża (2.0.6 B) — futsal i piłka plażowa czynnego piłkarza. Wspólny panel obu trybów: zakładka w karierze
// zawodnika (gracz przyjmuje oferty, prosi klub o zgodę) i sekcja w profilu zawodnika u menedżera (menedżer jako klub
// macierzysty wydaje albo odmawia zgody, może ją cofnąć). Dane wyłącznie z engine/futsalPlaza (widokFP).
import { kompletyKlubuFP } from "./strojeFP";
import { TozsamoscKlucza } from "../reprezentacje/TozsamoscEdycjiR";
import { useEffect, useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { wyborOboz, zakazOboz, punktyFairPlay, ustawStroj, odpowiedzFP, wybierzProgram, zapiszNaKurs, przejdzDoDyscypliny, widokFP, historiaFP, przyjmijOferteFP, odrzucOferteFP, zakonczUdzial, poprosOZgode, zgodaJuniora, stanJuniora, poprosOAneks, rozpatrzAneks, rozpatrzWniosek, cofnijZgode, type Dyscyplina, type WidokFP } from "../../engine/futsalPlaza";
import { aneksHalaPlaza, NAZWA_HP } from "../../engine/kontrakty/zapisy";
import { decydujeGracz } from "../../engine/smaczkiB/stan";
import { zl } from "../../engine/losuj";
import { PustyStan, Sekcja, SiatkaKafli, WierszDanych, Zakladki } from "../komponenty";
import { komunikat, potwierdz } from "../okna";
import { Obiekt3DFP } from "./Obiekt3DFP";
import { Mecz3DFP, ScenaFP } from "../mecz2/ekrany/ui/futsalPlaza/Mecz3DFP";
import { ostatniMeczFP } from "../../engine/futsalPlaza";
import { MeczeRozgrywekFP } from "../mecz2/MeczeRozgrywekFP";
import { HerbFP, herbBelki } from "./HerbFP";
import { BelkaHalowaTV, type TablicaHalowa } from "../transmisja/hala/BelkaHalowaTV";
import { profilOprawyFP } from "../../engine/futsalPlaza/oprawaTV";
import { K, st } from "../styl";
import { leniwy } from "../leniwe/leniwy";
import { kity } from "../strojeDane";
import { wybraneStopyFP } from "../../engine/futsalPlaza/stroje";
import type { Opcje360 } from "../stroj360/typy";
import { TaktykaHaliPlazy } from "../taktyka/TaktykaHaliPlazy";

type Props = { s: StanGry; zid: string; odswiez?: () => void; styl?: object };
type Zak = "futsal" | "plaza" | "swiat" | "kadry" | "historia" | "zasady";
const ZAK: [Zak, string][] = [["futsal", "Futsal"], ["plaza", "Plaża"], ["swiat", "Świat"], ["kadry", "Kadry"], ["historia", "Historia"], ["zasady", "Zasady"]];
const STATUS: Record<string, string> = { niepotrzebna: "niepotrzebna", wniosek: "wniosek czeka", udzielona: "zgoda wydana", odmowa: "odmowa", cofnieta: "zgoda cofnięta", wygasla: "wygasła" };
const KOLOR_STREFY: Record<string, string> = { awans: "#3fd47f", playoff: "#3fd47f", mp: "#3fd47f", baraz: "#ffd166", spadek: "#ff6470" };
const PL = (x: number, m = 1) => x.toFixed(m).replace(".", ",");

const Okno360 = leniwy<{ widoczny: boolean; onZamknij: () => void; opcje: Opcje360 }>(() => import("../stroj360/Stroj360").then((m) => m.Okno360), { ladujGdy: (x) => x.widoczny });
/** 2.2.0 (H49): wybrany strój do hali / na plażę na tym zawodniku w oknie 360°, w komplecie jego drużyny (bez drużyny — klubu). */
function Stroj3DFP({ s, zid, d, druzyna }: { s: StanGry; zid: string; d: "futsal" | "plaza"; druzyna?: string }) {
  const [okno, setOkno] = useState(false); const z = s.zawodnicy[zid], k = z && s.kluby[z.klubId ?? ""]; if (!z) return null;
  const ki = druzyna ? kompletyKlubuFP(druzyna, d) : kity((k ?? { nazwa: druzyna ?? "Klub" }) as never), br = z.poz === "BR";
  return (<>
    <View style={{ flexDirection: "row", marginTop: 6 }}><Przycisk t="Zobacz w 3D" na={() => setOkno(true)} /></View>
    {okno ? <Okno360 widoczny onZamknij={() => setOkno(false)} opcje={{ komplety: (br ? ki.bramkarz : ki.pole).map((x) => ({ etykieta: x.nazwa, kit: x, bramkarz: br })), numer: z.numer, nazwisko: z.nazwisko, zawodnik: z, poziom: k?.poziom, tryb: "postac", pogoda: "lato", rekaw: d === "plaza" && !br ? "krotki" : undefined, stopy: wybraneStopyFP(s, zid, d) ?? (d === "plaza" ? { boso: true } : { korki: "IC" }), tytul: `${z.nazwisko} — ${d === "futsal" ? "strój do futsalu" : "strój na plażę"}` }} /> : null}
  </>);
}

function Przycisk({ t, na, kolor }: { t: string; na: () => void; kolor?: string }) {
  return <Pressable onPress={na} accessibilityRole="button" style={[st.przyciskMaly, { alignItems: "center", marginTop: 6 }, kolor ? { borderColor: kolor } : null]}><Text style={st.przyciskMalyTekst}>{t}</Text></Pressable>;
}

function Dysc({ s, zid, d, w, gracz, akcja, odsw, styl }: { s: StanGry; zid: string; d: Dyscyplina; w: WidokFP; gracz: boolean; akcja: (t: string) => void; odsw: () => void; styl?: object }) {
  const x = w[d]; const u = x.udzial;
  const oferty = w.oferty.filter((o) => o.dysc === d);
  return (
    <>
      <Sekcja tytul={d === "futsal" ? "Futsal — prawo gry" : "Piłka plażowa — prawo gry"} ikona={d === "futsal" ? "🏟" : "🏖"} styl={styl}>
        <Text style={[st.tekst, { color: x.uprawnienie.moze ? "#3fd47f" : "#ff9f43" }]}>{x.uprawnienie.moze ? "Możesz grać" : "Nie możesz grać"}: {x.uprawnienie.powod}</Text>
        <WierszDanych pierwszy etyk="Zapis w umowie z klubem" wart={`${w.klauzula}${w.maKontrakt && !w.zapisZUmowy ? " (zasady klubu — umowa bez osobnego zapisu)" : ""}`} />
        {w.menedzerDecyduje && w.maKontrakt && w.zalezy ? <Text style={[st.maly, { marginTop: 4 }]}>Zawodnikowi zależy na grze w hali i na plaży — odmowa obniży morale i zaufanie do trenera.</Text> : null}
        {d === "futsal" && w.sekcjaFutsalu ? <WierszDanych etyk="Klub macierzysty" wart="ma sekcję futsalu" /> : null}
        <WierszDanych etyk="Okres przygotowawczy w klubie" wart={`${w.oboz.okresy.map((o) => `${o.od}–${o.do}`).join(", ")}${w.oboz.wybor === "oboz" ? " · jedziesz na obóz" : ""}${w.oboz.zakaz ? " · klub nie puszcza" : ""}`} />
        {gracz ? <Przycisk t={w.oboz.wybor === "oboz" ? "W okresie przygotowawczym: graj w drużynie" : "W okresie przygotowawczym: jedź na obóz z klubem"} na={() => akcja(wyborOboz(s, zid, w.oboz.wybor === "oboz" ? "druzyna" : "oboz"))} /> : null}
        {w.menedzerDecyduje ? <Przycisk t={w.oboz.zakaz ? "Pozwól grać w okresie przygotowawczym" : "Nie puszczaj w okresie przygotowawczym"} na={() => akcja(zakazOboz(s, zid, !w.oboz.zakaz))} /> : null}
        {w.glowna === d ? <WierszDanych etyk="Dyscyplina główna" wart={`${d === "futsal" ? "futsal" : "piłka plażowa"} — klub tej dyscypliny jest klubem macierzystym`} kolor="#3fd47f" /> : null}
        {gracz && w.bezKlubu && w.glowna !== d ? <Przycisk t={`Przejdź na stałe: ${d === "futsal" ? "futsal" : "piłka plażowa"} jako dyscyplina główna`} na={() => potwierdz("Wybrać tę dyscyplinę jako główną? Wrócisz do piłki 11-osobowej, podpisując umowę z klubem.", () => akcja(przejdzDoDyscypliny(s, zid, d)), "Przechodzę")} /> : null}
        {x.zgoda ? <WierszDanych etyk="Zgoda klubu (Extranet)" wart={`${STATUS[x.zgoda.status]}${x.zgoda.powod ? ` — ${x.zgoda.powod}` : ""}`} /> : null}
        <SiatkaKafli kolumny={2} styl={{ marginTop: 6 }} kafle={[{ etykieta: d === "futsal" ? "Ocena halowa" : "Ocena plażowa", wartosc: x.ocena }, { etykieta: "Forma w drużynie", wartosc: x.rating || "—" }]} />
        {gracz && !x.uprawnienie.moze && x.uprawnienie.potrzebnaZgoda && w.kodKlauzuli !== "zakaz" && x.zgoda?.status !== "wniosek" ? <Przycisk t="Poproś klub o zgodę" na={() => akcja(poprosOZgode(s, zid, d))} /> : null}
        {(() => { const j = stanJuniora(s, zid); if (!j?.potrzebna) return null; // P126: 15-latek w seniorach — zgoda rodziców i opinia lekarza
          return (<View style={{ marginTop: 6 }}>
            <WierszDanych etyk="Gra z seniorami w wieku 15 lat" wart={`zgoda rodziców: ${j.rodzice ? "jest" : j.rodzice === false ? "odmowa w tym sezonie" : "brak"} · opinia lekarza: ${j.lekarz ? "jest" : "brak"}`} kolor={j.rodzice && j.lekarz ? "#3fd47f" : "#ff9f43"} />
            {gracz && j.rodzice === undefined ? <Przycisk t="Poproś rodziców o pisemną zgodę" na={() => akcja(zgodaJuniora(s, zid, "rodzice"))} /> : null}
            {gracz && !j.lekarz ? <Przycisk t="Idź po opinię do lekarza medycyny sportowej" na={() => akcja(zgodaJuniora(s, zid, "lekarz"))} /> : null}
          </View>); })()}
        {w.menedzerDecyduje && x.zgoda?.status === "wniosek" ? (
          <View style={{ flexDirection: "row", gap: 8 }}>
            <Przycisk t="Wyraź zgodę" kolor="#3fd47f" na={() => akcja(rozpatrzWniosek(s, zid, d, true))} />
            <Przycisk t="Odmów" kolor="#ff6470" na={() => akcja(rozpatrzWniosek(s, zid, d, false))} />
          </View>
        ) : null}
        {gracz && w.maKontrakt && w.kodKlauzuli === "zakaz" ? (w.aneksWSezonie ? <Text style={[st.maly, { marginTop: 6 }]}>W tym sezonie prośba o aneks była już złożona.</Text> : <Przycisk t="Poproś klub o aneks (za zgodą zamiast zakazu)" na={() => akcja(poprosOAneks(s, zid))} />) : null}
        {w.menedzerDecyduje && w.aneksCzeka ? (
          <View style={{ marginTop: 6 }}>
            <Text style={st.maly}>Zawodnik prosi o aneks: gra w hali i na plaży za zgodą klubu zamiast zakazu.</Text>
            <View style={{ flexDirection: "row", gap: 8 }}>
              <Przycisk t="Podpisz aneks" kolor="#3fd47f" na={() => akcja(rozpatrzAneks(s, zid, true))} />
              <Przycisk t="Odmów" kolor="#ff6470" na={() => akcja(rozpatrzAneks(s, zid, false))} />
            </View>
          </View>
        ) : null}
        {w.menedzerDecyduje && w.maKontrakt && !w.aneksCzeka ? (
          <View style={{ marginTop: 6 }}>
            <Text style={[st.maly, { fontWeight: "800", color: K.tekst }]}>Aneks do umowy (zapis o hali i plaży)</Text>
            <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
              {(["zakaz", "zaZgoda", "dozwolone"] as const).filter((h) => h !== w.kodKlauzuli).map((h) => <Przycisk key={h} t={`Zmień na: ${NAZWA_HP[h]}`} na={() => potwierdz(`Zaproponować aneks: hala i plaża — ${NAZWA_HP[h]}? Zaostrzenie zapisu wymaga zgody zawodnika.`, () => akcja(aneksHalaPlaza(s, zid, h)), "Proponuję")} />)}
            </View>
          </View>
        ) : null}
        {w.menedzerDecyduje && x.zgoda?.status === "udzielona" ? <Przycisk t="Cofnij zgodę (utrata prawa gry po 7 dniach)" kolor="#ff9f43" na={() => potwierdz("Cofnąć zgodę? Zawodnik straci prawo gry po 7 dniach i spadnie mu morale.", () => akcja(cofnijZgode(s, zid, d)), "Cofnij")} /> : null}
      </Sekcja>
      {u ? (
        <Sekcja tytul={`${u.druzyna} · ${u.ligaNazwa}`} ikona="📊" styl={styl}>
          <SiatkaKafli kolumny={4} kafle={[{ etykieta: "Mecze", wartosc: u.mecze }, { etykieta: "Gole", wartosc: u.gole }, { etykieta: "Asysty", wartosc: u.asysty }, { etykieta: "Śr. ocena", wartosc: u.mecze ? PL(u.oceny / u.mecze) : "—" }]} />
          <WierszDanych pierwszy etyk="Kartki" wart={`${u.zolte} ż. · ${u.czerwone} cz.${u.pauza ? ` · pauza ${u.pauza}` : ""} · Fair Play ${punktyFairPlay(u.zolte, u.czerwone)} pkt karnych`} />
          <WierszDanych etyk="Opuszczone mecze" wart={u.opuszczone} />
          {x.obiekt && x.obiekt.dysc === "futsal" ? <WierszDanych etyk="Licencja hali" wart={(x.obiekt as { poziom?: number }).poziom !== undefined && ((x.obiekt as { poziom?: number }).poziom ?? 9) <= 2 ? (x.obiekt.licencjaOK ? "boisko co najmniej 38 × 18 m — wymóg licencyjny Futsal Ekstraklasy i I ligi spełniony" : "boisko poniżej 38 × 18 m — hala nie spełnia wymogu licencyjnego") : "wymóg 38 × 18 m dotyczy Futsal Ekstraklasy i I ligi — tu boisko wg Przepisu 1 (25–42 × 16–25 m)"} /> : null}
          {x.obiekt ? <WierszDanych etyk="Bezpieczeństwo" wart={x.obiekt.impreza.masowa ? "masowa impreza sportowa — wymogi ustawy (służby, zezwolenie)" : "poniżej progu imprezy masowej"} /> : null}
          {x.frekwencja?.mecze ? <WierszDanych etyk="Frekwencja u siebie" wart={`śr. ${x.frekwencja.srednia} · rekord ${x.frekwencja.rekord} · ${x.frekwencja.mecze} meczów · transmisje ${x.frekwencja.transmisje}`} /> : null}
          {u.wypozyczenie ? <WierszDanych etyk="Wypożyczenie" wart={`z drużyny ${u.wypozyczenie.z} do ${u.wypozyczenie.do}`} kolor="#ffd166" /> : null}
          {u.uprawnionyOd ? <WierszDanych etyk="Uprawnienie w Extranecie" wart={`od ${u.uprawnionyOd} (okno rejestracyjne)`} kolor="#ffd166" /> : null}
          {x.okna?.length ? <Text style={[st.maly, { marginTop: 4 }]}>Okna rejestracyjne: {x.okna.map((o) => `${o.nazwa} ${o.od.slice(5)}–${o.do.slice(5)}`).join(" · ")}</Text> : null}
          {x.obiekt ? <WierszDanych etyk={x.obiekt.nazwa} wart={`${x.obiekt.dl} × ${x.obiekt.szer} m · ${x.obiekt.pojemnosc} miejsc${x.obiekt.sektorGosci ? ` (goście ${x.obiekt.sektorGosci})` : ""}${x.obiekt.piasekCm ? ` · piasek ${x.obiekt.piasekCm} cm` : ""}${x.obiekt.sezonowy ? (x.obiekt.stoi ? " · arena rozstawiona" : " · arena rozebrana (poza sezonem)") : ""} · ${x.obiekt.kosztOpis}: ${zl(x.obiekt.koszt)}`} /> : null}
          <WierszDanych etyk="Zwrot kosztów" wart={`${zl(u.zwrot)} / mecz · razem ${zl(u.zarobek)}`} />
          {x.liga?.nastepny ? <WierszDanych etyk="Następny mecz" wart={`${x.liga.nastepny.data} · ${x.liga.nastepny.rywal}`} /> : null}
          {x.liga?.nastepny?.sedziowie ? <WierszDanych etyk="Sędziowie (obsada)" wart={`${x.liga.nastepny.sedziowie.sedzia}, ${x.liga.nastepny.sedziowie.drugi}${x.liga.nastepny.sedziowie.trzeci ? ` · trzeci: ${x.liga.nastepny.sedziowie.trzeci}` : ""}${x.liga.nastepny.sedziowie.czas ? ` · czas: ${x.liga.nastepny.sedziowie.czas}` : ""}`} /> : null}
          {x.sedziowie ? <Text style={[st.maly, { marginTop: 4 }]}>Sędziowie {d === "futsal" ? "szczebla centralnego" : "piłki plażowej"}: {x.sedziowie.map((k) => `${k.klasa} ${k.liczba}${k.fifa ? ` (FIFA ${k.fifa})` : ""}`).join(" · ")}</Text> : null}
          {x.liga ? (
            <View style={{ marginTop: 8 }}>
              <Text style={[st.maly, { fontWeight: "800", color: K.tekst }]}>Tabela ({x.liga.rozegrane}/{x.liga.kolejek} kolejek)</Text>
              {x.liga.tabela.map((r) => <View key={r.i} style={{ flexDirection: "row", alignItems: "center", gap: 6, marginTop: 2 }}><HerbFP nazwa={r.nazwa} rozmiar={16} /><Text style={[st.maly, { flex: 1 }, r.moja ? { color: K.akcent, fontWeight: "800" } : null]}>{r.poz}. {r.nazwa} — {r.pkt} pkt{r.ujemne ? ` (w tym −${r.ujemne} — licencja)` : ""} ({r.m} m., {r.bz}:{r.bs}){r.strefa ? <Text style={{ color: KOLOR_STREFY[r.kodStrefy ?? ""] ?? K.szary }}>{`  · ${r.strefa}`}</Text> : null}</Text></View>)}
            </View>
          ) : null}
          {gracz ? <Przycisk t="Zakończ grę w tej drużynie" kolor="#ff6470" na={() => potwierdz("Odejść z drużyny? W tym sezonie nie zagrasz już w innym klubie tej dyscypliny.", () => akcja(zakonczUdzial(s, zid, d)), "Odejdź")} /> : null}
        </Sekcja>
      ) : null}
      {u ? <TaktykaHaliPlazy s={s} d={d} druzyna={u.druzyna} odswiez={odsw} styl={styl} /> : null}
      {x.budzet ? (
        <Sekcja tytul={`Budżet drużyny · sezon ${x.budzet.sezon}`} ikona="💰" styl={styl}>
          {x.budzet.przychody.map((p, i) => <WierszDanych key={`p${i}`} pierwszy={i === 0} etyk={`+ ${p.tytul}`} wart={zl(p.kwota)} kolor="#3fd47f" />)}
          {x.budzet.koszty.map((p, i) => <WierszDanych key={`k${i}`} etyk={`− ${p.tytul}`} wart={zl(p.kwota)} />)}
          <WierszDanych etyk="Saldo sezonu" wart={zl(x.budzet.saldo)} kolor={x.budzet.saldo >= 0 ? "#3fd47f" : "#ff6470"} />
        </Sekcja>
      ) : null}
      {x.obiekt ? <Obiekt3D obiekt={x.obiekt} styl={styl} /> : null}
      {x.zarzad ? <Text style={[st.maly, { marginVertical: 4 }]}>🏛 Cel zarządu sekcji: {x.zarzad.cel.toLowerCase()} (miejsce {x.zarzad.prog}. lub wyżej){x.zarzad.miejsce ? ` · teraz ${x.zarzad.miejsce}. miejsce` : ""} · {x.zarzad.stan}</Text> : null}
      {x.komplety ? <Text style={[st.maly, { marginVertical: 4 }]}>🎽 Komplety: {x.komplety.pole} z pola + {x.komplety.bramkarz} bramkarskie na mecz · przy podobnych barwach zmienia {x.komplety.zmienia === "gospodarz" ? "gospodarz" : "drużyna gości"}{x.komplety.zgloszenie ? ` · ${x.komplety.zgloszenie}` : ""}{x.komplety.sprzet ? ` · ${x.komplety.sprzet.producent}: ${x.komplety.sprzet.komplety} kompletów w sezonie (sprzęt ${zl(x.komplety.sprzet.wartosc)})` : ""}</Text> : null}
      {x.umowy ? <Text style={[st.maly, { marginVertical: 4 }]}>👕 Stroje: {x.umowy.producent ?? "—"}{x.umowy.sponsorzy.length ? ` · sponsorzy: ${x.umowy.sponsorzy.slice(0, 3).map((q) => q.nazwa).join(", ")}` : ""}{x.umowy.buty ? ` · Twoje buty: ${x.umowy.buty}` : ""}</Text> : null}
      <MeczeRozgrywekFP s={s} zid={zid} d={d} Scena={ScenaFP as never} />
      {x.relacja ? <Mecz3DFP s={s} mecz={ostatniMeczFP(s, zid, d)} /> : null /* 2.1.20: mecz w nowej scenie 3D w prawdziwej hali / na arenie */}
      {x.relacja ? <Relacja wpisy={x.relacja} styl={styl} tablica={x.tv?.tablica} prof={x.liga ? profilOprawyFP({ dysc: d, poziom: x.liga.poziom ?? 1, nazwa: x.liga.nazwa, faza: "liga" }) : undefined} /> : null}
      {x.tv ? <PlanszaTabeli wiersze={x.tv.tabela} nazwa={x.liga?.nazwa ?? ""} styl={styl} /> : null}
      {x.protokolZawodow && x.meczeProtokolu.length ? <ProtokolZawodow mecze={x.meczeProtokolu} protokol={x.protokolZawodow} styl={styl} /> : null}
      {x.fairPlay?.length ? <KlasyfikacjaFairPlay wiersze={x.fairPlay} moja={u?.druzyna} styl={styl} /> : null}
      <Sekcja tytul={x.dlaczego.gra ? "Asystent przepisów: może grać" : "Asystent przepisów: dlaczego nie gra?"} ikona="❓" styl={styl}>
        {x.dlaczego.powody.map((p) => <Text key={p.kod} style={[st.maly, { marginTop: 2, color: p.ok ? undefined : "#ff9f43" }]}>{p.ok ? "✓" : "✗"} {p.tekst}</Text>)}
      </Sekcja>
      {x.licencja ? (
        <Sekcja tytul={`Licencja klubowa ${x.licencja.sezon}/${String(x.licencja.sezon + 1).slice(2)}`} ikona="📄" styl={styl}>
          <WierszDanych pierwszy etyk="Decyzja" wart={`${x.licencja.decyzja}${x.licencja.sankcja ? ` · ${x.licencja.sankcja}${/pkt/.test(x.licencja.sankcja) ? " (odjęte w tabeli)" : " (w kosztach budżetu)"}` : ""} (${x.licencja.data})`} kolor={x.licencja.decyzja === "przyznana" ? "#3fd47f" : "#ffd166"} />
          {w.katalog.kryteriaLicencji.map((k) => <Text key={k.kod} style={[st.maly, { marginTop: 2, color: x.licencja!.niespelnione.includes(k.kod) ? "#ff9f43" : undefined }]}>{x.licencja!.niespelnione.includes(k.kod) ? "✗" : "✓"} {k.kod} ({k.grupa}): {k.opis}</Text>)}
        </Sekcja>
      ) : null}
      {x.nastepny ? (
        <Sekcja tytul="Następny sezon" ikona={x.nastepny.ruch === "awans" ? "⬆️" : x.nastepny.ruch === "spadek" ? "⬇️" : "📅"} styl={styl}>
          <WierszDanych pierwszy etyk={x.nastepny.druzyna} wart={`${x.nastepny.liga}${x.nastepny.ruch === "awans" ? " · awans" : x.nastepny.ruch === "spadek" ? " · spadek" : ""}`} kolor={x.nastepny.ruch === "awans" ? "#3fd47f" : x.nastepny.ruch === "spadek" ? "#ff6470" : undefined} />
          <Text style={[st.maly, { marginTop: 4 }]}>Drużyna odezwie się z propozycją przed nowym sezonem.</Text>
        </Sekcja>
      ) : null}
      {w.finaly.filter((f) => f.dysc === d).map((f) => (
        <Sekcja key={f.key} tytul={f.nazwa} ikona={f.typ === "baraz" ? "⚔️" : f.typ === "superpuchar" ? "⭐" : "🏆"} styl={styl}>
          <WierszDanych pierwszy etyk="Etap" wart={f.rozliczone ? `zakończone${f.zwyciezca ? ` · ${f.typ === "baraz" ? "awans" : "zwycięzca"}: ${f.zwyciezca}` : ""}` : f.etap || "wkrótce"} />
          {f.druzyna ? <WierszDanych etyk={f.druzyna} wart={f.miejsce ? (f.typ === "baraz" ? (f.miejsce === 1 ? "awans" : "bez awansu") : `${f.miejsce}. miejsce`) : "w grze"} kolor={f.miejsce === 1 ? "#3fd47f" : undefined} /> : null}
          {f.grupy?.map((g) => <Text key={g.nazwa} style={[st.maly, { marginTop: 3 }]}>{g.nazwa}: {g.tabela.map((r) => `${r.moja ? "▶ " : ""}${r.nazwa} ${r.pkt}`).join(" · ")}</Text>)}
          {f.sciezka.map((m, i) => <Text key={i} style={[st.maly, { marginTop: 3 }]}>• {m.etap}: {m.rywal} {m.wynik}</Text>)}
        </Sekcja>
      ))}
      {w.puchary.filter((p) => p.dysc === d).map((p) => (
        <Sekcja key={p.nazwa} tytul={`${p.nazwa} ${p.sezon}`} ikona="🏆" styl={styl}>
          <WierszDanych pierwszy etyk="Etap" wart={p.zwyciezca ? `zakończony · zdobywca: ${p.zwyciezca}` : `${p.etap} · rozegrane rundy ${p.rozegrane}/${p.rund}`} />
          <WierszDanych etyk="Drużyny" wart={String(p.druzyn)} />
          {p.druzyna ? <WierszDanych etyk={p.druzyna} wart={p.wGrze ? (p.zwyciezca ? "zdobywca pucharu" : "w grze") : "odpadła"} kolor={p.wGrze ? "#3fd47f" : undefined} /> : null}
          {p.sciezka.map((m, i) => <Text key={i} style={[st.maly, { marginTop: 3 }]}>• {m.runda}: {m.rywal} {m.wynik}</Text>)}
          {p.final.map((f) => <Text key={f} style={[st.maly, { marginTop: 3 }]}>Finał: {f}</Text>)}
          {p.zpn.length ? <Text style={[st.maly, { marginTop: 6, fontWeight: "800", color: K.tekst }]}>Etap wojewódzki — zdobywcy pucharów ZPN ({p.zpn.length})</Text> : null}
          {p.zpn.map((x) => <Text key={x.woj} style={[st.maly, { marginTop: 2 }, x.zdobywca === p.druzyna || x.finalista === p.druzyna ? { color: K.akcent, fontWeight: "800" } : null]}>• {x.woj}: {x.zdobywca} ({x.wynik} z {x.finalista})</Text>)}
        </Sekcja>
      ))}
      {d === "futsal" && w.mlodziez?.mmp.length ? (
        <Sekcja tytul="Młodzieżowe Mistrzostwa Polski" ikona="🧒" styl={styl}>
          {w.mlodziez.mmp.map((m, i) => (
            <View key={m.kat} style={{ marginTop: i ? 8 : 0 }}>
              <WierszDanych pierwszy etyk={m.nazwa} wart={m.etap} />
              {m.druzyna ? <WierszDanych etyk={m.druzyna} wart={m.status ?? ""} kolor={m.status === "1. miejsce" ? "#3fd47f" : undefined} /> : null}
              {m.podium.length ? <Text style={[st.maly, { marginTop: 3 }]}>Podium: {m.podium.map((n, j) => `${j + 1}. ${n}`).join(" · ")}</Text> : null}
              {m.sciezka.map((x, j) => <Text key={j} style={[st.maly, { marginTop: 3 }]}>• {x.etap}: {x.rywal} {x.wynik}</Text>)}
            </View>
          ))}
        </Sekcja>
      ) : null}
      {d === "futsal" && w.akademia ? (
        <Sekcja tytul={`Sekcja futsalu juniorów · ${w.akademia.klub}`} ikona="🎒" styl={styl}>
          {w.akademia.druzyny.length ? w.akademia.druzyny.map((x, i) => <WierszDanych key={x.kat} pierwszy={i === 0} etyk={x.nazwa} wart={`${x.kadra.length} zawodników · najlepszy: ${x.kadra[0]?.imie ?? "—"}`} />) : <Text style={st.maly}>Brak juniorów w kategoriach młodzieżowych mistrzostw.</Text>}
          <Text style={[st.maly, { marginTop: 4, color: w.akademia.spelniaS01 ? "#3fd47f" : "#ff9f43" }]}>{w.akademia.spelniaS01 ? "Drużyny w co najmniej dwóch kategoriach (w tym U-19 lub U-17) — wymóg licencyjny spełniony." : "Licencja wymaga drużyn w co najmniej dwóch kategoriach młodzieżowych, w tym U-19 lub U-17."}</Text>
        </Sekcja>
      ) : null}
      {d === "futsal" && w.mlodziez?.clj ? (
        <Sekcja tytul={w.mlodziez.clj.nazwa} ikona="🎓" styl={styl}>
          <WierszDanych pierwszy etyk="Etap" wart={w.mlodziez.clj.koniec ? "zakończona" : `rozegrane kolejki ${w.mlodziez.clj.rozegrane}/${w.mlodziez.clj.kolejek}`} />
          {w.mlodziez.clj.grupy.map((g) => <Text key={g.nazwa} style={[st.maly, { marginTop: 3 }]}>{g.nazwa}: {g.tabela.map((r) => `${r.poz}. ${r.nazwa} ${r.pkt}`).join(" · ")}</Text>)}
          <Text style={[st.maly, { marginTop: 4 }]}>Miejsca 1–2 — turniej finałowy MMP U-19, 3–6 — III faza eliminacji, 6. miejsce — spadek.</Text>
        </Sekcja>
      ) : null}
      <Sekcja tytul="Propozycje" ikona="📨" styl={styl}>
        {oferty.length ? oferty.map((o) => (
          <View key={o.id} style={{ marginTop: 6 }}>
            <Text style={st.tekst}>{o.druzyna} ({o.miasto}) · {o.ligaNazwa}{o.wlasnaSekcja ? " · sekcja Twojego klubu" : ""}</Text>
            <Text style={st.maly}>Zwrot kosztów {zl(o.zwrot)} za mecz{o.przejscie ? (o.wypozyczenie ? ` · wypożyczenie z drużyny ${o.przejscie} ${o.wypozyczenie.naRunde ? "na rundę" : "do końca sezonu"} (tylko w otwartym oknie)` : ` · przejście z drużyny ${o.przejscie} (tylko w otwartym oknie)`) : ""}</Text>
            {o.agent ? <Text style={st.maly}>🕴 Negocjował agent {o.agent}{o.prowizja ? ` · wynagrodzenie agenta ${zl(o.prowizja)} za sezon` : " · bez wynagrodzenia agenta"}</Text> : null}
            {gracz ? <View style={{ flexDirection: "row", gap: 8 }}><Przycisk t="Przyjmij" na={() => akcja(przyjmijOferteFP(s, zid, o.id))} /><Przycisk t="Odrzuć" na={() => akcja(odrzucOferteFP(s, zid, o.id))} /></View> : null}
          </View>
        )) : <PustyStan maly ikona={d === "futsal" ? "🏟" : "🏖"} tytul="Brak propozycji" podpowiedz={d === "futsal" ? "Drużyny halowe szukają zawodników w sierpniu i wrześniu, letnie turnieje — w czerwcu." : "Drużyny plażowe szukają zawodników od kwietnia do lipca."} />}
      </Sekcja>
      <Sekcja tytul={d === "futsal" ? "Piramida futsalu" : "Rozgrywki plażowe"} ikona="🔺" styl={styl}>
        {x.piramida.map((p) => (
          <View key={p.nazwa} style={{ marginTop: p.szczebel > 1 ? 6 : 0 }}>
            <Text style={[st.tekst, { fontWeight: "800" }]}>{p.szczebel}. {p.nazwa}</Text>
            <Text style={st.maly}>{p.opis}</Text>
          </View>
        ))}
      </Sekcja>
      {u ? (
        <Sekcja tytul="Trening w drużynie" ikona="🏋️" styl={styl}>
          <Text style={st.maly}>Treningi: {x.trening.dni.map((n) => ["nd", "pn", "wt", "śr", "cz", "pt", "sb"][n]).join(", ")}{d === "plaza" ? " (czerwiec–sierpień)" : ""} — wspólny limit przyrostu z meczami.</Text>
          {x.trening.programy.map((p) => <WierszDanych key={p.kod} etyk={p.nazwa} wart={x.trening.wybrany === p.kod ? "wybrany" : ""} kolor={x.trening.wybrany === p.kod ? "#3fd47f" : undefined} />)}
          {gracz ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>{x.trening.programy.filter((p) => p.kod !== x.trening.wybrany).map((p) => <Przycisk key={p.kod} t={`Wybierz: ${p.nazwa}`} na={() => akcja(wybierzProgram(s, zid, d, p.kod))} />)}</View> : null}
        </Sekcja>
      ) : null}
      <Sekcja tytul={d === "futsal" ? "Strój do futsalu" : "Strój na plażę"} ikona={d === "futsal" ? "👟" : "🦶"} styl={styl}>
        <WierszDanych pierwszy etyk="Obuwie" wart={`${w.stroj.opcje[d].obuwie.find((o) => o.kod === w.stroj.wybrany[d].obuwie)?.nazwa ?? ""} · ${w.stroj.wybrany[d].kolor}`} />
        <Text style={st.maly}>{d === "futsal" ? `Obowiązkowo: ${w.stroj.opcje.futsal.obowiazkowe.join(", ")}.` : `Niedozwolone: ${w.stroj.opcje.plaza.niedozwolone.join(", ")}. Dozwolone: ${w.stroj.opcje.plaza.dodatki.join(", ")}.`}</Text>
        {gracz ? <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6 }}>
          {w.stroj.opcje[d].obuwie.map((o) => <Przycisk key={o.kod} t={o.nazwa} na={() => akcja(ustawStroj(s, zid, d, o.kod, w.stroj.wybrany[d].kolor))} />)}
          {w.stroj.kolory.map((k) => <Przycisk key={k} t={k} na={() => akcja(ustawStroj(s, zid, d, w.stroj.wybrany[d].obuwie, k))} />)}
        </View> : null}
        <Stroj3DFP s={s} zid={zid} d={d} druzyna={u?.druzyna} />
      </Sekcja>
      <Sekcja tytul="Nawyki z gry" ikona="✨" styl={styl}>
        {x.nawyki.map((n) => <WierszDanych key={n.nazwa} etyk={n.nazwa} wart={n.ma ? "nabyty" : `${Math.min(n.licz, n.prog)}/${n.prog} meczów`} kolor={n.ma ? "#3fd47f" : undefined} />)}
        {Object.keys(w.boost).length ? <Text style={[st.maly, { marginTop: 6 }]}>Przyrost umiejętności w sezonie: {Object.entries(w.boost).map(([k, v]) => `${k} +${PL(v, 2)}`).join(", ")} (limit {PL(w.limitBoost)})</Text> : null}
      </Sekcja>
    </>
  );
}

/** 2.1.19 (H46): relacja tekstowa „na żywo” ostatniego meczu — wpisy odsłaniane co sekundę (albo od razu całość). */
/** 2.1.19 (H48): obiekt drużyny w 3D (wspólny renderer) — na żądanie. */
function Obiekt3D({ obiekt, styl }: { obiekt: { nazwa: string; dysc: "futsal" | "plaza"; dl: number; szer: number; pojemnosc: number }; styl?: object }) {
  const [pokaz, setPokaz] = useState(false);
  return (
    <Sekcja tytul={`${obiekt.nazwa} — 3D`} ikona="🏟" styl={styl}>
      {pokaz ? <Obiekt3DFP obiekt={obiekt} /> : <Przycisk t="Pokaż obiekt w 3D" na={() => setPokaz(true)} />}
    </Sekcja>
  );
}
type TablicaUI = { dysc: string; a: string; b: string; nazwaA?: string; nazwaB?: string; ga: number; gb: number; okres: string; czas: string; faule?: [number, number]; timeout?: [boolean, boolean] };
/** P122 / P140: protokół zawodów meczu drużyny (ostatni albo wybrany) — dane z silnika (protokolZawodowFP), bez źródeł w UI. */
function ProtokolZawodow({ mecze, protokol, styl }: { mecze: WidokFP["futsal"]["meczeProtokolu"]; protokol: NonNullable<WidokFP["futsal"]["protokolZawodow"]>; styl?: object }) {
  const [n, ustawN] = useState(0); const wyb = mecze[Math.min(n, mecze.length - 1)]; const p = wyb ? protokol(wyb.kol, wyb.a, wyb.b) : undefined;
  if (!p) return null; const fut = p.dysc === "futsal";
  const osoba = (z: { nazwisko: string; numer?: number; bramkarz?: boolean }) => `${z.numer ? `${z.numer}. ` : ""}${z.nazwisko}${z.bramkarz ? " (bramkarz)" : ""}`;
  return (
    <Sekcja tytul="Protokół zawodów" ikona="📋" styl={styl}>
      <View style={{ flexDirection: "row", gap: 6, alignItems: "center" }}>
        <Przycisk t="◀ wcześniejszy" na={() => ustawN(Math.min(mecze.length - 1, n + 1))} />
        <Text style={[st.maly, { flex: 1, textAlign: "center" }]}>{wyb.opis}</Text>
        <Przycisk t="późniejszy ▶" na={() => ustawN(Math.max(0, n - 1))} />
      </View>
      <WierszDanych pierwszy etyk="Rozgrywki" wart={`${p.liga} · ${p.kolejka}. kolejka · ${p.data}`} />
      <WierszDanych etyk="Wynik" wart={`${p.druzyny[0].nazwa} — ${p.druzyny[1].nazwa} ${p.wynik}${p.rozstrzygniecie ? ` (${p.rozstrzygniecie}${p.karne ? `, karne ${p.karne}` : ""})` : ""}`} />
      {p.walkower ? <WierszDanych etyk="Walkower" wart={`${p.walkower}${p.boisko ? ` · na boisku ${p.boisko}` : ""}`} kolor="#ffd166" /> : null}
      {p.sedziowie ? <WierszDanych etyk="Sędziowie" wart={`${p.sedziowie.sedzia}, ${p.sedziowie.drugi}${p.sedziowie.trzeci ? ` · trzeci sędzia: ${p.sedziowie.trzeci}` : ""}${p.sedziowie.czas ? ` · mierzący czas: ${p.sedziowie.czas}` : ""} · ${p.sedziowie.organ}`} /> : null}
      {p.strzelcy.length ? <WierszDanych etyk="Strzelcy" wart={p.strzelcy.join(", ")} /> : null}
      {p.druzyny.map((dr) => (
        <View key={dr.nazwa} style={{ marginTop: 8 }}>
          <Text style={[st.maly, { fontWeight: "800", color: K.tekst }]}>{dr.nazwa} · bramki: {dr.gole} · {dr.piatka.length + dr.lawka.length} w protokole</Text>
          <Text style={[st.maly, { marginTop: 2 }]}>Pierwsza piątka: {dr.piatka.map(osoba).join(", ") || "—"}</Text>
          <Text style={[st.maly, { marginTop: 2 }]}>Rezerwowi: {dr.lawka.map(osoba).join(", ") || "—"}</Text>
          <Text style={[st.maly, { marginTop: 2 }]}>Kartki: żółte {dr.zolte}, czerwone {dr.czerwone}{fut && dr.faule ? ` · faule akumulowane: I połowa ${dr.faule[0]}, II połowa ${dr.faule[1]}` : ""}{fut && dr.rzuty10m !== undefined ? ` · rzuty z 10 m: ${dr.rzuty10m}${dr.gole10m !== undefined ? `, gole ${dr.gole10m}` : ""}` : ""}</Text>
          {dr.karne?.length ? <Text style={[st.maly, { marginTop: 2 }]}>Seria rzutów karnych (kolejność): {dr.karne.join(", ")}</Text> : null}
        </View>
      ))}
      <Text style={[st.maly, { marginTop: 6, color: K.szary }]}>Protokół: {fut ? `do ${p.limit.max} zawodników` : `od ${p.limit.min} do ${p.limit.max} zawodników`}, {p.limit.naBoisku} rozpoczyna mecz. {p.skladyBiezace ? "Skład orientacyjny (według obecnej kadry drużyny)." : "Skład z dnia meczu."}{fut ? "" : " Wynik końcowy bez podziału na tercje."}</Text>
    </Sekcja>
  );
}

/** P128: klasyfikacja Fair Play drużyn ligi (żółta 1 pkt, czerwona 3 pkt) — tylko informacja, tabela ligi bez zmian. */
function KlasyfikacjaFairPlay({ wiersze, moja, styl }: { wiersze: NonNullable<WidokFP["futsal"]["fairPlay"]>; moja?: string; styl?: object }) {
  return (
    <Sekcja tytul="Klasyfikacja Fair Play" ikona="🤝" styl={styl}>
      {wiersze.map((r) => <Text key={r.i} style={[st.maly, { marginTop: 2 }, r.nazwa === moja ? { color: K.akcent, fontWeight: "800" } : null]}>{r.poz}. {r.nazwa} — {r.pkt} pkt karnych (żółte {r.zolte}, czerwone {r.czerwone}, {r.mecze} meczów)</Text>)}
      <Text style={[st.maly, { marginTop: 4, color: K.szary }]}>Mniej punktów — wyżej. Klasyfikacja nie wpływa na tabelę ligi.</Text>
    </Sekcja>
  );
}

function PlanszaTabeli({ wiersze, nazwa, styl }: { wiersze: { poz: number; skrot: string; nazwa: string; pkt: number; strefa?: string }[]; nazwa: string; styl?: object }) {
  return (
    <Sekcja tytul={`Plansza TV · ${nazwa}`} ikona="📺" styl={styl}>
      {wiersze.map((w) => <View key={w.poz} style={{ flexDirection: "row", backgroundColor: w.poz % 2 ? "#0d1b2a" : "#13263b", paddingHorizontal: 6, paddingVertical: 2 }}>
        <Text style={{ color: "#9fb3c8", width: 24 }}>{w.poz}</Text><Text style={{ color: "#fff", fontWeight: "800", width: 44 }}>{w.skrot}</Text>
        <HerbFP nazwa={w.nazwa} rozmiar={16} /><Text style={{ color: "#fff", flex: 1, marginLeft: 4 }} numberOfLines={1}>{w.nazwa}</Text><Text style={{ color: w.strefa ? "#3fd47f" : "#fff", fontWeight: "800" }}>{w.pkt}</Text></View>)}
    </Sekcja>
  );
}
function Relacja({ wpisy, styl, tablica, prof }: { wpisy: { min: string; tekst: string; gol?: boolean }[]; styl?: object; tablica?: (n: number, w: { min: string; tekst: string; gol?: boolean }[]) => TablicaUI; prof?: { faule?: boolean; timeout?: boolean } }) {
  const [n, setN] = useState(0); const [gra, setGra] = useState(false);
  useEffect(() => { if (!gra) return; if (n >= wpisy.length) { setGra(false); return; } const t = setTimeout(() => setN((x) => x + 1), 900); return () => clearTimeout(t); }, [gra, n, wpisy.length]);
  return (
    <Sekcja tytul="Relacja z ostatniego meczu" ikona="🎙" styl={styl}>
      {tablica && n ? <View style={{ marginVertical: 6 }}><BelkaHalowaTV t={tablica(n, wpisy) as TablicaHalowa} prof={prof} herb={herbBelki(tablica(n, wpisy))} /></View> : null /* belka TV hali i plaży — wspólna oprawa transmisji (sesja 7), profil z oprawaTV */}
      {wpisy.slice(0, n).map((w, i) => <Text key={i} style={[st.maly, { marginTop: 2 }, w.gol ? { color: K.akcent, fontWeight: "800" } : null]}>{w.min} — {w.tekst}</Text>)}
      <View style={{ flexDirection: "row", gap: 8 }}>
        {n < wpisy.length ? <Przycisk t={gra ? "Pauza" : n ? "Dalej na żywo" : "Słuchaj na żywo"} na={() => setGra((g) => !g)} /> : null}
        {n < wpisy.length ? <Przycisk t="Pokaż całość" na={() => { setGra(false); setN(wpisy.length); }} /> : <Przycisk t="Od początku" na={() => setN(0)} />}
      </View>
    </Sekcja>
  );
}

export function PanelHaliPlazy({ s, zid, odswiez, styl }: Props) {
  const [zak, setZak] = useState<Zak>("futsal");
  const w = widokFP(s, zid);
  if (!w) return null;
  const gracz = decydujeGracz(s, zid);
  const akcja = (t: string) => { komunikat(t); odswiez?.(); };
  return (
    <View>
      <Zakladki opcje={ZAK} wartosc={zak} na={setZak} />
      {zak === "futsal" && w.tydzien.wpisow ? (
        <Sekcja tytul="Ten tydzień w hali i na plaży" ikona="🗞" styl={styl}>
          <Text style={st.maly}>{Object.entries(w.tydzien.kategorie).map(([k, v]) => `${k}: ${v}`).join(" · ")}</Text>
          {w.tydzien.druzyny.map((d) => <View key={d.dysc}>
            <WierszDanych etyk={d.druzyna} wart={`${d.miejsce}. miejsce · ${d.liga} · ${d.mecze} m., ${d.gole} g.`} />
            {/* P148 (2.1.27): wyniki tygodnia, kartki drużyny, kartki i pauza osoby, najbliższe mecze */}
            {d.wyniki.length ? <Text style={st.maly}>Wyniki tygodnia: {d.wyniki.map((m) => `${m.data.slice(8, 10)}.${m.data.slice(5, 7)} ${m.dom ? "z" : "u"} ${m.rywal} ${m.wynik}`).join(" · ")}</Text> : null}
            {d.kartki.zolte || d.kartki.czerwone ? <Text style={st.maly}>Kartki drużyny w tym tygodniu: żółte {d.kartki.zolte}, czerwone {d.kartki.czerwone}</Text> : null}
            {d.osoba.zolte || d.osoba.czerwone || d.osoba.pauza ? <Text style={st.maly}>Twoje kartki w sezonie: żółte {d.osoba.zolte}, czerwone {d.osoba.czerwone}{d.osoba.pauza ? ` · pauza: ${d.osoba.pauza} ${d.osoba.pauza === 1 ? "mecz" : "mecze"}` : ""}</Text> : null}
            {d.nastepne.length ? <Text style={st.maly}>Najbliższe mecze: {d.nastepne.map((m) => `${m.data.slice(8, 10)}.${m.data.slice(5, 7)} ${m.dom ? "z" : "u"} ${m.rywal}`).join(" · ")}</Text> : null}
          </View>)}
          {w.tydzien.najwazniejsze.map((t, i) => <Text key={i} style={[st.maly, { marginTop: 2 }]}>• {t}</Text>)}
        </Sekcja>
      ) : null}
      {zak === "futsal" || zak === "plaza" ? <Dysc s={s} zid={zid} d={zak} w={w} gracz={gracz} akcja={akcja} odsw={() => odswiez?.()} styl={styl} /> : null}
      {zak === "kadry" ? (
        <>
          <Sekcja tytul="Powołania" ikona="🇵🇱" styl={styl}>
            {w.kadry.length ? w.kadry.slice(0, 12).map((k, i) => <WierszDanych key={i} pierwszy={i === 0} etyk={`${k.data} · ${k.kadra}`} wart={`${k.rywal}${k.wynik ? ` ${k.wynik}` : ""}${k.zagral ? (k.gole ? ` · ⚽×${k.gole}` : " · zagrał") : " · ławka"}`} />) : <Text style={st.maly}>Selekcjonerzy patrzą na najlepszych w Futsal Ekstraklasie, I lidze futsalu i Ekstraklasie piłki plażowej; kadra U-19 w futsalu — także niższe ligi.</Text>}
          </Sekcja>
          <Sekcja tytul="Reprezentacje" ikona="🏳" styl={styl}>
            {[...w.katalog.kadry.futsal, ...w.katalog.kadry.plaza].map((k, i) => <Text key={k.kod} style={[st.maly, { marginTop: i ? 3 : 0 }]}>• {k.nazwa}</Text>)}
            {w.katalog.historiaRepr.map((h) => <Text key={h.nazwa} style={[st.maly, { marginTop: 6 }]}>{h.nazwa}: {h.wynik}. Polska — {h.polska}.</Text>)}
          </Sekcja>
          {w.statKadry.length ? (
            <Sekcja tytul="Statystyki reprezentacyjne" ikona="🧢" styl={styl}>
              {w.statKadry.map((k, i) => <View key={k.kadra} style={{ marginTop: i ? 6 : 0 }}>
                <WierszDanych pierwszy etyk={k.kadra} wart={`${k.powolania} powołań · ${k.mecze} meczów · ${k.gole} goli`} />
                {k.debiut ? <Text style={st.maly}>Debiut: {k.debiut}</Text> : null}
                {k.turnieje.length ? <Text style={st.maly}>Turnieje: {k.turnieje.join(" · ")}</Text> : null}
              </View>)}
            </Sekcja>
          ) : null}
          <Sekcja tytul="Ranking reprezentacji" ikona="📈" styl={styl}>
            {w.ranking.map((r) => (
              <View key={r.dysc} style={{ marginTop: r.dysc === "plaza" ? 8 : 0 }}>
                <Text style={[st.maly, { fontWeight: "800", color: K.tekst }]}>{r.dysc === "futsal" ? "Futsal" : "Piłka plażowa"}{r.polska ? ` · Polska: ${r.polska.poz}. miejsce (${r.polska.pkt} pkt)` : ""}</Text>
                <Text style={st.maly}>{r.top.map((x) => `${x.poz}. ${x.kraj} ${x.pkt}`).join(" · ")}</Text>
              </View>
            ))}
          </Sekcja>
          <Sekcja tytul="Sezony i turnieje" ikona="🏆" styl={styl}>
            {w.turnieje.length ? w.turnieje.map((t, i) => <WierszDanych key={i} pierwszy={i === 0} etyk={t.nazwa} wart={`${t.miejsce}. miejsce`} />) : <Text style={st.maly}>Jeszcze żadnych.</Text>}
            {w.historia.map((h, i) => <Text key={i} style={[st.maly, { marginTop: 3 }]}>• {h.druzyna} ({h.ligaNazwa}): {h.mecze} m., {h.gole} g., {h.asysty} as.</Text>)}
          </Sekcja>
        </>
      ) : null}
      {zak === "swiat" ? <Swiat s={s} w={w} styl={styl} /> : null}
      {zak === "historia" ? <Historia w={w} styl={styl} s={s} zid={zid} akcja={akcja} /> : null}
      {zak === "zasady" ? (
        <>
          <Sekcja tytul="Łączenie z piłką 11-osobową" ikona="📘" styl={styl}>
            {w.zasady.map((z, i) => <Text key={z.kod} style={[st.maly, { marginTop: i ? 6 : 0 }]}>• {z.tresc}{z.model ? " (uproszczenie gry)" : ""}</Text>)}
          </Sekcja>
          {gracz || w.kluczTrenera === "menedzer" ? (
            <Sekcja tytul="Licencje trenerskie w futsalu (UEFA)" ikona="🎓" styl={styl}>
              <WierszDanych pierwszy etyk="Posiadane" wart={w.trener.licencje.length ? w.trener.licencje.join(", ") : "brak"} />
              {w.trener.kurs ? <WierszDanych etyk={`Kurs ${w.trener.kurs.kod}`} wart={`${w.trener.kurs.godziny}/${w.trener.kurs.z} godzin`} /> : null}
              <WierszDanych etyk="Sezony pracy w futsalu" wart={String(w.trener.sezonyPracy)} />
              {w.trener.kursy.map((k) => k.moze ? <Przycisk key={k.kod} t={`Zapisz się: ${k.kod} (${k.powod})`} na={() => akcja(zapiszNaKurs(s, w.kluczTrenera, k.kod))} /> : <Text key={k.kod} style={[st.maly, { marginTop: 3 }]}>• {k.kod}: {k.powod}</Text>)}
              <Text style={[st.maly, { marginTop: 4 }]}>W piłce plażowej UEFA nie prowadzi kursów trenerskich.</Text>
            </Sekcja>
          ) : null}
          <Sekcja tytul="Przepisy meczu — futsal i plaża" ikona="📏" styl={styl}>
            {w.katalog.przepisyMeczu.map((p, i) => <Text key={p.kod} style={[st.maly, { marginTop: i ? 6 : 0 }]}>• {p.dysc === "futsal" ? "Futsal" : p.dysc === "plaza" ? "Plaża" : "Futsal i plaża"}: {p.tresc}</Text>)}
          </Sekcja>
          <Sekcja tytul="Rozgrywki" ikona="🗓" styl={styl}>
            {w.katalog.rozgrywki.map((r, i) => <WierszDanych key={r.nazwa} pierwszy={i === 0} etyk={`${r.nazwa} (${r.dysc})`} wart={r.opis} />)}
            {[...w.katalog.inne.futsal, ...w.katalog.inne.plaza].map((n) => <Text key={n} style={[st.maly, { marginTop: 3 }]}>• {n}</Text>)}
            <Text style={[st.maly, { marginTop: 6 }]}>Młodzieżowe mistrzostwa w futsalu: kadra do {w.katalog.mlodziez.kadraMax} zawodników, mecze {w.katalog.mlodziez.czasEliminacje} (finał {w.katalog.mlodziez.czasFinal}).</Text>
          </Sekcja>
        </>
      ) : null}
    </View>
  );
}

/** 2.1.19 (sesja 3): rozgrywki w tle — turnieje zimowe, kobiety, młodzież, puchary europejskie, reprezentacje (dane z silnika). */
const RODZAJ: Record<string, string> = { zimowe: "Turnieje zimowe", kobiety: "Rozgrywki kobiet", mlodziez: "Młodzież", klubowe: "Puchary europejskie", reprezentacje: "Reprezentacje" };
/** Rozgrywki reprezentacji hali i plaży → klucz katalogu naszywek (logo, piłka i maskotka edycji). */
const KLUCZ_EDYCJI: Record<string, string> = { euroFutsal: "uefa:euroF", euroU19Futsal: "uefa:u19F", euroKFutsal: "uefa:euroFK", msFutsal: "fifa:msF", msPlaza: "fifa:msP", ebsl: "uefa:ebsl" };
function Swiat({ w, s, styl }: { w: WidokFP; s: StanGry; styl?: object }) {
  if (!w.swiat.length) return <PustyStan maly ikona="🌍" tytul="Jeszcze nic się nie toczy" podpowiedz="Turnieje zimowe, rozgrywki kobiet, puchary europejskie i turnieje reprezentacji pojawią się tu, gdy ruszą." />;
  return (
    <>
      {Object.keys(RODZAJ).map((r) => w.swiat.filter((x) => x.rodzaj === r)).filter((l) => l.length).map((l) => (
        <View key={l[0].rodzaj}>
          <Text style={[st.maly, { fontWeight: "800", color: K.tekst, marginTop: 8 }]}>{RODZAJ[l[0].rodzaj]}</Text>
          {l.map((x) => (
            <Sekcja key={x.kod} tytul={x.nazwa} ikona={x.ikona} styl={styl}>
              {KLUCZ_EDYCJI[x.kod] ? <TozsamoscKlucza s={s} klucz={KLUCZ_EDYCJI[x.kod]} rok={x.sezon} /> : null}
              <WierszDanych pierwszy etyk="Etap" wart={x.etap || "—"} />
              <WierszDanych etyk="Drużyny" wart={String(x.druzyn)} />
              {x.druzyna ? <WierszDanych etyk={x.druzyna} wart={x.miejsce ? `${x.miejsce}. miejsce` : x.sciezka.length ? "w grze" : "czeka na start"} kolor={x.miejsce === 1 ? "#3fd47f" : undefined} /> : null}
              {x.podium.length ? <Text style={[st.maly, { marginTop: 3 }]}>Podium: {x.podium.map((n, j) => `${j + 1}. ${n}`).join(" · ")}</Text> : null}
              {x.tabelaLigi ? x.tabelaLigi.map((r) => <Text key={r.poz} style={[st.maly, { marginTop: 2 }, r.moja ? { color: K.akcent, fontWeight: "800" } : null]}>{r.poz}. {r.nazwa} — {r.pkt} pkt ({r.m} m., {r.bz}:{r.bs})</Text>)
                : x.tabele.map((g) => <Text key={g.nazwa} style={[st.maly, { marginTop: 3 }]}>{g.nazwa}: {g.wiersze.map((r) => `${r.moja ? "▶ " : ""}${r.nazwa} ${r.pkt}`).join(" · ")}</Text>)}
              {x.sciezka.slice(-8).map((m, i) => <Text key={i} style={[st.maly, { marginTop: 3 }]}>• {m.etap}: {m.rywal} {m.wynik}</Text>)}
            </Sekcja>
          ))}
        </View>
      ))}
    </>
  );
}

/** 2.1.14: historia i trofea w hali i na plaży — gablota (miejsca 1–3), kariera w liczbach osobno dla obu dyscyplin, sezony. */
function Historia({ w, styl, s, zid, akcja }: { w: WidokFP; styl?: object; s: StanGry; zid: string; akcja: (t: string) => void }) {
  const h = historiaFP(w);
  const liczby = (d: Dyscyplina) => { const b = h[d]; return b.sezony || b.powolania ? (
    <Sekcja key={d} tytul={d === "futsal" ? "Futsal w liczbach" : "Piłka plażowa w liczbach"} ikona={d === "futsal" ? "🏟" : "🏖"} styl={styl}>
      <SiatkaKafli kolumny={3} kafle={[{ etykieta: "Sezony", wartosc: b.sezony }, { etykieta: "Mecze", wartosc: b.mecze }, { etykieta: "Gole", wartosc: b.gole },
        { etykieta: "Asysty", wartosc: b.asysty }, { etykieta: "Zawodnik meczu", wartosc: b.mvp }, { etykieta: "Śr. ocena", wartosc: b.mecze ? PL(b.srOcena) : "—" }]} />
      <WierszDanych pierwszy etyk="Drużyny" wart={String(b.druzyny)} />
      <WierszDanych etyk="Kartki" wart={String(b.kartki)} />
      <WierszDanych etyk="Nagrody" wart={b.nagrody ? String(b.nagrody) : "—"} />
      <WierszDanych etyk="Minuty" wart={`${w.profil[d].minuty} (śr. ${w.profil[d].naMecz} na mecz)`} />
      <WierszDanych etyk={`Na ${w.profil[d].okresMin} minut gry`} wart={`${PL(w.profil[d].golePerOkres, 2)} gola · ${PL(w.profil[d].asystyPerOkres, 2)} asysty`} />
      {d === "futsal" ? <WierszDanych etyk="Gole z rzutów z 10 metrów" wart={`${w.profil.futsal.z10m} z ${w.profil.futsal.gole}`} /> : null}
      {d === "plaza" ? <WierszDanych etyk="Gole z przewrotki i nożyc" wart={`${w.profil.plaza.przewrotki} z ${w.profil.plaza.gole}`} /> : null}
      {w.profil[d].najlepszySezon ? <WierszDanych etyk="Najlepszy sezon" wart={`${w.profil[d].najlepszySezon!.druzyna} (${w.profil[d].najlepszySezon!.liga} ${w.profil[d].najlepszySezon!.sezon}) — ${w.profil[d].najlepszySezon!.gole} goli w ${w.profil[d].najlepszySezon!.mecze} meczach`} /> : null}
      <WierszDanych etyk="Reprezentacja" wart={b.powolania ? `${b.powolania} powołań · ${b.wKadrze} meczów · ${b.goleKadra} goli` : "bez powołań"} />
    </Sekcja>) : null; };
  return (
    <>
      <Sekcja tytul={`Gablota${h.tytuly ? ` · tytuły: ${h.tytuly}` : ""}`} ikona="🏆" styl={styl}>
        {h.gablota.length ? h.gablota.map((g, i) => <WierszDanych key={i} pierwszy={i === 0} etyk={`${g.znak} ${g.nazwa}`} wart={`${g.miejsce}. miejsce`} />) : <Text style={st.maly}>Jeszcze bez medali — miejsca 1–3 w lidze lub turnieju trafiają tutaj.</Text>}
      </Sekcja>
      <Sekcja tytul={`Nagrody indywidualne${h.nagrody.length ? ` · ${h.nagrody.length}` : ""}`} ikona="🏅" styl={styl}>
        {h.nagrody.length ? h.nagrody.map((n, i) => <WierszDanych key={i} pierwszy={i === 0} etyk={`${n.znak} ${n.nazwa}`} wart={`${n.opis}${n.wart ? ` · ${n.wart}` : ""}`} />) : <Text style={st.maly}>Król strzelców, najlepszy zawodnik rozgrywek i drużyna sezonu — przyznawane po zakończonych rozgrywkach (trzeba zagrać co najmniej połowę meczów).</Text>}
      </Sekcja>
      {/* 2.1.23 (c): historia mistrzów, królowie strzelców, najlepsi zawodnicy rozgrywek (wspólny kod statystyk) */}
      <Sekcja tytul={`Mistrzowie i strzelcy${w.kronika.length ? ` · ${w.kronika.length}` : ""}`} ikona="📚" styl={styl}>
        {w.kronika.length ? w.kronika.slice(0, 24).map((k, i) => (
          <View key={i} style={{ paddingVertical: 4, borderTopWidth: i ? 1 : 0, borderTopColor: "#ffffff22" }}>
            <WierszDanych pierwszy etyk={`${k.dysc === "futsal" ? "🏟" : "🏖"} ${k.tytul}`} wart={`🏆 ${k.mistrz}`} />
            {k.podium.length > 1 ? <Text style={st.maly}>Podium: {k.podium.map((p, j) => `${j + 1}. ${p}`).join(" · ")}</Text> : null}
            <Text style={[st.maly, k.moja ? { color: "#3fd47f" } : null]}>Król strzelców: {k.krol}</Text>
            {k.strzelcy ? <Text style={st.maly}>Gole obserwowanych zawodników: {k.strzelcy}</Text> : null}
            <Text style={st.maly}>Najlepszy zawodnik: {k.najlepszy}</Text>
          </View>)) : <Text style={st.maly}>Po zakończonych ligach, pucharach i turniejach pojawią się tu mistrzowie, królowie strzelców i najlepsi zawodnicy.</Text>}
      </Sekcja>
      <Sekcja tytul={`Prasa${w.prasa.artykuly ? ` · ${w.prasa.artykuly} artykułów` : ""}`} ikona="📰" styl={styl}>
        <WierszDanych pierwszy etyk="Rozpoznawalność w środowisku" wart={String(w.prasa.rozglos)} />
        {w.prasa.wywiad ? <View style={{ marginTop: 4 }}>
          <Text style={st.maly}>{w.prasa.wywiad.media} pyta: „{w.prasa.wywiad.pytanie}”</Text>
          {w.prasa.odpowiedzi.map((a) => <Przycisk key={a.kod} t={a.tekst} na={() => akcja(odpowiedzFP(s, zid, a.kod))} />)}
        </View> : <Text style={[st.maly, { marginTop: 4 }]}>Artykuły i wywiady pojawiają się po medalach, nagrodach i meczach kadry.</Text>}
      </Sekcja>
      {w.przeniesienie.cechy.length ? (
        <Sekcja tytul={`Na boisko 11-osobowe · pozycja ${w.przeniesienie.pozycja} (OVR ${w.przeniesienie.ovr})`} ikona="➡️" styl={styl}>
          {w.przeniesienie.cechy.map((c, i) => <WierszDanych key={c.klucz} pierwszy={i === 0} etyk={`${c.nazwa} (teraz ${c.wartosc})`} wart={`+${PL(c.przyrost, 2)} · na pozycji ${c.wklad > 0 ? `+${PL(c.wklad, 2)} OVR` : "bez znaczenia"}`} />)}
          <Text style={[st.maly, { marginTop: 4 }]}>Razem w tym sezonie: około +{PL(w.przeniesienie.wkladOVR, 2)} OVR na Twojej pozycji — hala i plaża rozwijają te same umiejętności, z których korzystasz na boisku.</Text>
        </Sekcja>
      ) : null}
      <Sekcja tytul="Zdrowie — hala i plaża" ikona="🩺" styl={styl}>
        <WierszDanych pierwszy etyk="Teraz" wart={w.uraz ? `${w.uraz.typ} — wyklucza też z gry w piłkę 11-osobową` : "zdrowy"} kolor={w.uraz ? "#ff6470" : "#3fd47f"} />
        {w.urazy.slice(0, 8).map((u, i) => <Text key={i} style={[st.maly, { marginTop: 2 }]}>• {u.dysc === "futsal" ? "Hala" : "Plaża"}: {u.typ} (ok. {u.dni} dni)</Text>)}
        <Text style={[st.maly, { marginTop: 4 }]}>Na plaży zgłoszenie do drużyny obejmuje ubezpieczenie NNW — bez niego i bez dokumentu nie zagrasz w turnieju.</Text>
      </Sekcja>
      {w.wycena.skladniki.length ? (
        <Sekcja tytul={`Hala i plaża a wycena · +${PL(w.wycena.premiaProc)}%`} ikona="💶" styl={styl}>
          {w.wycena.skladniki.map((x, i) => <WierszDanych key={i} pierwszy={i === 0} etyk={x.co} wart={`+${PL(x.proc * 100)}%`} />)}
          <WierszDanych etyk="Szacunek (do odczytu)" wart={`${zl(w.wycena.baza)} → ${zl(w.wycena.szacunek)}`} />
          <Text style={[st.maly, { marginTop: 4 }]}>To szacunek wpływu sukcesów w hali i na plaży — wycenę w transferach liczy rynek.</Text>
        </Sekcja>
      ) : null}
      <Sekcja tytul="Kariera dwutorowa" ikona="🔀" styl={styl}>
        <WierszDanych pierwszy etyk="Piłka 11-osobowa" wart={`${w.kariera11.mecze} meczów · ${w.kariera11.gole} goli`} />
        <WierszDanych etyk="Futsal" wart={`${h.futsal.mecze} meczów · ${h.futsal.gole} goli${w.glowna === "futsal" ? " · dyscyplina główna" : ""}`} />
        <WierszDanych etyk="Piłka plażowa" wart={`${h.plaza.mecze} meczów · ${h.plaza.gole} goli${w.glowna === "plaza" ? " · dyscyplina główna" : ""}`} />
      </Sekcja>
      {liczby("futsal")}{liczby("plaza")}
      {!h.futsal.sezony && !h.plaza.sezony && !h.futsal.powolania && !h.plaza.powolania ? <PustyStan maly ikona="🏟" tytul="Jeszcze bez gry w hali i na plaży" podpowiedz="Oferty z drużyn futsalu i piłki plażowej znajdziesz w zakładkach Futsal i Plaża." /> : null}
      <Sekcja tytul="Sezony" ikona="📜" styl={styl}>
        {h.sezony.length ? h.sezony.map((x, i) => <WierszDanych key={i} pierwszy={i === 0} etyk={`${x.dysc === "futsal" ? "Futsal" : "Plaża"} · ${x.tekst}`} wart={x.wart} />) : <Text style={st.maly}>Zakończone sezony pojawią się tutaj.</Text>}
      </Sekcja>
    </>
  );
}
