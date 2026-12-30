import { NagrodyZawodnika } from "./Trofea";
import { potencjalWidoczny, tekstPotencjalu } from "../engine/potencjalWidoczny"; // P62: potencjał jako przedział
import { RozwojMinuty } from "./zawodnik/RozwojMinuty"; // P58
import { PlanNauki } from "./zawodnik/PlanNauki"; // P57
import { TestyPrzygotowan } from "./zawodnik/TestyPrzygotowan"; // P65
import { PasekPorownania, PrzyciskPorownania } from "./PorownanieZawodnikow"; // P115
import { numerNaKoszulce } from "../engine/karieraZawodnika/wspolne"; // 2.1.12: numer juniora kariery
import { KartaZapisow } from "./umowa/ZapisyUmowy";
import { bilansSezonu, sezonyJuniorskie } from "../engine/sezonZawodnika"; // 2.1.25 (G23): sezony juniorskie jak w kalendarzu
import { ZycieIHala } from "./smaczki/PanelZycia"; // 2.0.6: „Życie” (A+B) i „Hala i plaża” — te same panele co w karierze zawodnika
import { RozglosZawodnika } from "./rozglos/PanelRozglosu"; // 2.0.4: kadra, media, sponsor — te same panele co w karierze zawodnika
import { ZmianaNapisu } from "./zawodnik/KartaNapisu";
import { PanelSzatni } from "./szatnia/PanelSzatni"; // 2.0.1: szatnia i trener — ten sam panel co w karierze zawodnika
import { ProsbaDoMenedzera } from "./szatnia/ProsbaDoMenedzera";
import { odm } from "../engine/losuj";
import { narzOsoby, imieINazwisko, dopKlubu, zKlubu } from "../engine/odmiana";
import { dorobekSpozaKlubu, statyKlubowe } from "../engine/statyKlubowe";
import { AkcjeTransferowe } from "./rynekTransferowy/AkcjeTransferowe";
import { latDoKonca } from "../engine/sezon";
import { useEffect, useState } from "react";
import { rozgrzejPostacNaEkranie } from "./three/pilkarzModel"; // 2.1.23: rozgrzanie postaci 4K dopiero na ekranie zawodnika (nie w menu)
import { oknoOtwarte } from "./stabilnosc/oknoPrzywrocenia";
import { Pressable, Text, View } from "react-native";
import { liczba, dec, zl, sezonTxt, ovrInt } from "./format";
import { potwierdz } from "./okna";
import { dataKontraktu, dataUrodzenia, NAZWA_KONTRAKTU } from "../engine/swiat";
import { oknoZmianyNumerow, siatkaNumerow, szczebelNumeracji, zasadyNumeracji, zmienNumerGracza } from "../engine/poprawkiGracza/numery";
import type { Cecha, StanGry, Zawodnik } from "../engine/types";
import { ETYKIETA_ATRYB, SKILL } from "../engine/atrybuty";
import { DEF_UM, detale, GRUPY_WIDOCZNE, IDX, KLUCZE_UKRYTE, opisUkrytej, osieRadaru, podatnosc99, pozSZaw, sredniaRadaru, WAGI_POZ, wartosciRadaru, wiedzaOUkrytych, ovrNaPozycjiZ, zapewnijDetale } from "../engine/umiejetnosci";
import { opisPowrotu, etapUrazu } from "../engine/urazy";
import { KATALOG, PODAT, celNiedostepny, nazwaCelu, opisCelu, wartoscCelu, type CelTreningu } from "../engine/generatorTreningu/katalogUm";
import { fokusUmiejetnosci, trenowaneTeraz, ustawFokusUmiejetnosci, zmianyKarty } from "../engine/generatorTreningu/blizniak";
import { stanTreninguOdczyt } from "../engine/generatorTreningu/stan";
import { ustawPlanIndywidualny } from "../engine/generatorTreningu/indywidualne";
import type { KluczUm } from "../engine/umiejetnosci";
import { Ikona } from "./Ikona";
import { OcenaRaportu } from "./Gwiazdki";
import { ocenaGwiazdek, planObserwacji, zlecObserwacje } from "../engine/skautingZlecenia";
import { PierscienOVR, RadarUmiejetnosci } from "./WykresyZawodnika";
import {
  ileIndywidualnych, ileNauki, limitIndywidualnych, limitNauki, pozycjeDoNauki, przerwijNauke,
  tempoNauki, ustawNaukePozycji, ustawTreningIndywidualny, usunTreningIndywidualny,
} from "../engine/trening";
import { etykietaPoz, ETYKIETA_POZ, SKROT_POZ } from "../data/pozycje";
import { dopasowanieRoli, roleDla, rolaZawodnika } from "../data/role";
import type { AtrybutKlucz } from "../engine/types";
import { jezykZawodnika, mowiPoAngielskuZamiastOjczystego, NAZWA_JEZYKA, NAZWA_POZIOMU, polski, poziom } from "../engine/jezyki";
import { narodowoscKraju } from "../data/narodowosci";
import { barwyKlubu } from "./barwy";
import { EdytorZawodnika } from "./EdytorZawodnika";
import { Rozmowa } from "./leniwe/trojwymiar"; // rozmowa 3D ładowana przy pierwszym otwarciu
import { StrojBezNumeru, StrojZawodnika } from "./Stroje";
import { Twarz, TwarzZawodnika } from "./Twarz";
import { klubPoNazwie, pierwszaDruzyna } from "./strojOsoby";
import { kity } from "./strojeDane";
import { StrojSvg } from "./StrojSvg";
import { HerbKlubuNazwa } from "./HerbKlubuNazwa";
import { Herb } from "./Herb";
import { TekstZIkona } from "./Ikona";
import { CZCIONKA, K, KOLOR_POZ, st, G, web } from "./styl";
import { PasekArkusza } from "./ds/ekrany";
import { M, akcentA } from "./motyw";
import { kolorOceny, Sekcja, SiatkaKafli } from "./komponenty";
import { BiografiaZawodnika } from "./BiografiaZawodnika";
import { SprzetZawodnika } from "./SprzetZawodnika"; // korki i sprzęt osobisty (#1156)
import { HistoriaKariery, KarieraReprezentacyjna } from "./HistoriaKariery";
import { zgrupowanieTeraz } from "../engine/reprezentacjeKlubu"; // paczka 3: bieżące powołanie (wszystkie federacje)
import { BudowaInfo, opisSylwetkiDlugi } from "./BudowaInfo";
import { budowaZawodnika, nadwaga } from "../engine/budowaGra";
import { ArkuszEkranu } from "./ds/arkusz";
import { komunikat } from "./okna";

import { StatystykiZawodnika } from "./statystykiLigowe/StatystykiZawodnika"; // punkty 34–35: minuty, oceny, forma
import { PlanRozwojuKarta } from "./statystykiLigowe/PlanRozwoju"; // punkt 42
import { licznikiKartek } from "../engine/dyscyplinaRealia/kasowanie";
import { KartaCeluKariery, KartaOsobowosci } from "./zawodnik/EdytorTozsamosci"; // 2.1.10: osobowość, pochodzenie i cel kariery (oba tryby)
// komunikaty w stylu gry (ui/okna) — bez systemowych okienek
const NOGA_NAZWA: Record<string, string> = { prawa: "prawa", lewa: "lewa", obie: "obie (oburęczny)" };
const CECHA_NAZWA: Record<Cecha, string> = {
  snajper: "⚽ Snajper", egzekutor: "🎯 Egzekutor karnych", lider: "🫅 Lider szatni",
  talent: "🌟 Młody talent", mur: "🧱 Mur obrony", szybki: "⚡ Błyskawiczny", weteran: "🧠 Weteran",
  nerwowy: "🤬 Nerwowy", kontuzjogenny: "🩹 Podatny na kontuzje", bigmecz: "🔥 Gracz na wielkie mecze",
  profesjonalista: "💎 Profesjonalista", lojalny: "🤝 Lojalny klubowi", niespokojny: "✈️ Niespokojny duch",
};

/** Komórka atrybutu (FM): nazwa, kolorowa liczba i cienki pasek; ★ = ważny dla pozycji. */
function Komorka({ et, v, kluczowy, opis, zm, tren, wybrany, onPress }: { et: string; v: number; kluczowy?: boolean; opis?: string; zm?: number; tren?: boolean; wybrany?: boolean; onPress?: () => void }) {
  const kol = kolorOceny(v);
  const Opak = onPress ? Pressable : View;
  return (
    <Opak onPress={onPress} style={{ width: "50%", paddingHorizontal: 4, paddingVertical: 3, borderRadius: 6, backgroundColor: wybrany ? "rgba(255,255,255,0.08)" : "transparent" }} accessibilityLabel={`${et} ${Math.round(v)}${zm ? `, zmiana ${zm > 0 ? "+" : ""}${zm.toFixed(1).replace(".", ",")}` : ""}${tren ? ", trenowane teraz" : ""}${opis ? ` — ${opis}` : ""}`}>
      <View style={[st.wiersz, { justifyContent: "space-between", gap: 4 }]}>
        {tren ? <Ikona nazwa="hantel" rozmiar={11} kolor={M.akcent} /> : null}
        <Text style={{ flex: 1, color: kluczowy ? K.tekst : K.szary, fontSize: 12.5, fontWeight: kluczowy ? "800" : "500", fontFamily: CZCIONKA }} numberOfLines={2}>{kluczowy ? "★ " : ""}{et}</Text>
        {zm ? <Text style={{ color: zm > 0 ? K.zielony : K.czerwony, fontSize: 10.5, fontWeight: "800", fontFamily: CZCIONKA }}>{zm > 0 ? "▲" : "▼"}{Math.abs(zm).toFixed(1).replace(".", ",")}</Text> : null}
        <Text style={{ color: kol, fontSize: 14, fontWeight: "900", fontFamily: CZCIONKA, minWidth: 22, textAlign: "right" }}>{Math.round(v)}</Text>
      </View>
      <View style={{ height: 3, backgroundColor: "rgba(255,255,255,0.07)", borderRadius: 2, marginTop: 2, overflow: "hidden" }}>
        <View style={{ width: `${Math.max(2, Math.min(100, v))}%`, height: 3, backgroundColor: kol, opacity: 0.85 }} />
      </View>
    </Opak>
  );
}

/** Panel wybranej umiejętności (Twój zawodnik): wartość, zmiana, co ją teraz trenuje, ćwiczenia i skróty „trenuj”. */
function PanelCelu({ s, z, k, zm, tyg, zrodla, odswiez }: { s: StanGry; z: Zawodnik; k: CelTreningu; zm?: number; tyg: number; zrodla?: string[]; odswiez: () => void }) {
  const plan = stanTreninguOdczyt(s)?.indyw[z.id];
  const fu = fokusUmiejetnosci(s);
  const nie = celNiedostepny(z, k);
  const v = wartoscCelu(z, k);
  return (
    <View style={{ width: "100%", marginTop: 4, marginBottom: 4, padding: 10, borderRadius: 10, backgroundColor: "rgba(255,255,255,0.05)", borderWidth: 1, borderColor: K.linia }}>
      <Text style={[st.tekst, { fontWeight: "800" }]}>{nazwaCelu(k)} · {k === "slabN" ? `${Math.floor(v)}/5` : Math.round(v)}{zm ? <Text style={{ color: zm > 0 ? K.zielony : K.czerwony }}>  {zm > 0 ? "▲ +" : "▼ "}{zm.toFixed(1).replace(".", ",")} ({tyg} tyg.)</Text> : null}</Text>
      <Text style={[st.maly, { marginTop: 2 }]}>{zrodla?.length ? `Trenowane teraz: ${zrodla.join(", ")}.` : "Teraz nie jest trenowane wprost."}</Text>
      {KATALOG[k].cw.map((c, i) => <Text key={i} style={[st.maly, { marginTop: 2 }]}>• <Text style={{ color: K.tekst }}>{c.nazwa}</Text> — {c.opis}{i === 0 && KATALOG[k].kto ? ` (${KATALOG[k].kto})` : ""}</Text>)}
      {nie ? <Text style={[st.maly, { color: M.akcent, marginTop: 4 }]}>{nie}</Text> : (
        <View style={[st.wiersz, { flexWrap: "wrap", gap: 6, marginTop: 6 }]}>
          <Pressable style={[st.przyciskMaly, plan?.um === k && { borderColor: K.czerwony }]} onPress={() => { const b = ustawPlanIndywidualny(s, z.id, plan?.um === k ? null : k); if (b) komunikat(b); odswiez(); }}>
            <Text style={[st.przyciskMalyTekst, plan?.um === k && { color: K.czerwony }]}>{plan?.um === k ? "Zakończ plan indywidualny" : plan ? "Trenuj tę umiejętność (zamiast obecnego planu)" : "Trenuj tę umiejętność"}</Text>
          </Pressable>
          <Pressable style={st.przyciskMaly} onPress={() => { ustawFokusUmiejetnosci(s, fu === k ? null : k); odswiez(); }}>
            <Text style={st.przyciskMalyTekst}>{fu === k ? "Wyłącz fokus drużyny" : "Fokus drużyny na tę umiejętność"}</Text>
          </Pressable>
        </View>
      )}
    </View>
  );
}

/** Umiejętności szczegółowe w grupach (techniczne, mentalne, fizyczne; bramkarze — bramkarskie na górze),
 *  ★ = najważniejsze dla pozycji szczegółowej; ukryte (osobowość) — tylko w przybliżeniu, wg wiedzy sztabu (jak w FM). */
function Atrybuty({ s, z, odswiez }: { s: StanGry; z: Zawodnik; odswiez: () => void }) {
  const moj = z.klubId === s.mojKlub;
  const zmiany = moj ? zmianyKarty(s, z) : null;
  const tren = moj ? trenowaneTeraz(s, z) : new Map<CelTreningu, string[]>();
  const [wyb, setWyb] = useState<CelTreningu | null>(null);
  const klik = (k: CelTreningu) => (moj ? () => setWyb(wyb === k ? null : k) : undefined);
  const panel = (k: CelTreningu) => (wyb === k ? <PanelCelu s={s} z={z} k={k} zm={zmiany?.d.get(k)} tyg={zmiany?.tyg ?? 0} zrodla={tren.get(k)} odswiez={odswiez} /> : null);
  const a = detale(z);
  const w = WAGI_POZ[pozSZaw(z)];
  const progi = [...w].filter((x) => x > 0).sort((x, y) => y - x);
  const prog = progi[Math.min(5, progi.length - 1)] ?? 1;
  const grupy = z.poz === "BR" ? [GRUPY_WIDOCZNE[3], GRUPY_WIDOCZNE[1], GRUPY_WIDOCZNE[2], GRUPY_WIDOCZNE[0]] : GRUPY_WIDOCZNE.slice(0, 3);
  const [pokazTech, setPokazTech] = useState(false);
  const wiedza = wiedzaOUkrytych(s, z);
  const slabN = Math.round(a[IDX.slabN]);
  return (
    <>
      {moj ? <Text style={[st.maly, { marginTop: 12, fontSize: 11 }]}><Text style={{ color: K.zielony }}>▲</Text>/<Text style={{ color: K.czerwony }}>▼</Text> zmiana z ostatnich {zmiany?.tyg ? `${zmiany.tyg} tyg.` : "tygodni (od najbliższego poniedziałku)"} · <Text style={{ color: M.akcent }}>hantel</Text> = trenowane teraz · dotknij umiejętności, żeby ją trenować</Text> : null}
      {grupy.map((g, gi) => {
        const zwin = z.poz === "BR" && g.grupa === "tech" && !pokazTech;
        return (
          <Sekcja key={g.grupa} tytul={g.tytul} ikona={g.ikona} styl={{ marginHorizontal: 0, marginTop: gi ? 10 : 14 }}
            prawy={gi === 0 ? <Text style={{ color: K.szary, fontSize: 11, fontFamily: CZCIONKA }}>★ ważne na poz. {SKROT_POZ[pozSZaw(z)]}</Text> : z.poz === "BR" && g.grupa === "tech" ? <Pressable onPress={() => setPokazTech(!pokazTech)}><Text style={{ color: K.niebieski, fontSize: 11, fontFamily: CZCIONKA }}>{pokazTech ? "zwiń" : "pokaż"}</Text></Pressable> : undefined}>
            {!zwin && (
              <View style={{ flexDirection: "row", flexWrap: "wrap", marginHorizontal: -4 }}>
                {g.klucze.map((k) => <Komorka key={k} et={DEF_UM[k].nazwa} v={a[IDX[k]]} kluczowy={w[IDX[k]] >= prog} opis={DEF_UM[k].opis} zm={zmiany?.d.get(k)} tren={tren.has(k)} wybrany={wyb === k} onPress={klik(k)} />)}
                {wyb && g.klucze.includes(wyb as KluczUm) ? panel(wyb) : null}
              </View>
            )}
          </Sekcja>
        );
      })}
      <Sekcja tytul="Osobowość i ukryte" ikona="🔒" styl={{ marginHorizontal: 0, marginTop: 10 }}
        prawy={<Text style={{ color: K.szary, fontSize: 11, fontFamily: CZCIONKA }}>{["brak wiedzy", "ogólna ocena", "dość dokładnie", "dokładnie"][wiedza]}</Text>}>
        <Pressable disabled={!moj} onPress={klik("slabN")} style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 4, gap: 6 }]}>
          {tren.has("slabN") ? <Ikona nazwa="hantel" rozmiar={11} kolor={M.akcent} /> : null}
          <Text style={[st.maly, { flex: 1 }]}>Lepsza noga: <Text style={{ color: K.tekst, fontWeight: "800" }}>{NOGA_NAZWA[z.noga]}</Text> · słabsza noga</Text>
          {zmiany?.d.get("slabN") ? <Text style={{ color: K.zielony, fontSize: 10.5, fontWeight: "800" }}>▲{(zmiany.d.get("slabN") ?? 0).toFixed(2).replace(".", ",")}</Text> : null}
          <Text style={{ color: kolorOceny(slabN * 20), fontWeight: "900", letterSpacing: 2 }}>{"●".repeat(slabN)}<Text style={{ color: K.linia }}>{"●".repeat(5 - slabN)}</Text></Text>
        </Pressable>
        {panel("slabN")}
        {[...KLUCZE_UKRYTE.map((k) => [DEF_UM[k].nazwa, a[IDX[k]], DEF_UM[k].opis, k] as const), ["Podatność na kontuzje", podatnosc99(z), "Jak łatwo łapie urazy (wysoka = źle).", PODAT] as const].map(([et, v, op, k]) => {
          const o = opisUkrytej(v, wiedza);
          const zle = k === PODAT;
          const kol = wiedza === 0 ? K.szary : kolorOceny(zle ? 100 - v : v);
          const zm = wiedza >= 2 ? zmiany?.d.get(k) : undefined; // zmianę cechy ukrytej widać, gdy sztab dobrze zna zawodnika
          const dobrze = zm != null && (zle ? zm < 0 : zm > 0);
          return (
            <View key={et}>
              <Pressable disabled={!moj} onPress={klik(k)} style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 4, borderTopWidth: 1, borderTopColor: K.linia, gap: 8, backgroundColor: wyb === k ? "rgba(255,255,255,0.06)" : "transparent" }]} accessibilityLabel={`${et}: ${o.tekst}. ${op}`}>
                {tren.has(k) ? <Ikona nazwa="hantel" rozmiar={11} kolor={M.akcent} /> : null}
                <Text style={[st.maly, { flex: 1 }]} numberOfLines={1}>{et}</Text>
                {zm ? <Text style={{ color: dobrze ? K.zielony : K.czerwony, fontSize: 10.5, fontWeight: "800", fontFamily: CZCIONKA }}>{zm > 0 ? "▲" : "▼"}{Math.abs(zm).toFixed(1).replace(".", ",")}</Text> : null}
                <Text style={{ color: kol, fontSize: 12.5, fontWeight: "800", fontFamily: CZCIONKA }}>{o.v != null ? `${o.v} · ` : o.zakres ? `${o.zakres[0]}–${o.zakres[1]} · ` : ""}{o.tekst}</Text>
              </Pressable>
              {panel(k)}
            </View>
          );
        })}
        {wiedza < 3 && <Text style={[st.maly, { marginTop: 4, fontSize: 11 }]}>{z.klubId === s.mojKlub ? "Lepszy asystent/analityk i czas spędzony w klubie = dokładniejsza wiedza o charakterze zawodnika." : "Skaut (Sztab) i obserwowanie zawodnika odsłaniają jego charakter — jak w FM, cechy ukryte widać tylko w przybliżeniu."}</Text>}
      </Sekcja>
    </>
  );
}

/** Radar grup umiejętności z nakładką: średnia zawodników tej samej pozycji w lidze. */
function RadarProfilu({ s, z }: { s: StanGry; z: Zawodnik }) {
  const [porown, setPorown] = useState(true);
  const [drugi, setDrugi] = useState<string | null>(null); // porównanie z innym zawodnikiem (kadra gracza, ta sama kategoria)
  const osie = osieRadaru(z);
  const v = wartosciRadaru(z, osie);
  const liga = z.klubId ? s.ligi.find((l) => l.kluby.includes(z.klubId!)) : undefined;
  const pula = liga ? liga.kluby.flatMap((id) => s.kluby[id]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter((x) => x && x.id !== z.id && x.poz === z.poz) : [];
  const kolega = drugi ? s.zawodnicy[drugi] : undefined;
  const sr = kolega ? wartosciRadaru(kolega, osie) : porown && pula.length >= 4 ? sredniaRadaru(pula, osie) : null;
  const koledzy = (s.kluby[s.mojKlub]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter((x) => x && x.id !== z.id && x.poz === z.poz).sort((a, b) => b.umiej - a.umiej).slice(0, 8);
  return (
    <Sekcja tytul="Profil umiejętności" ikona="🕸" styl={{ marginHorizontal: 0, marginTop: 12 }}
      prawy={pula.length >= 4 ? <Pressable onPress={() => setPorown(!porown)} accessibilityRole="switch" accessibilityState={{ checked: porown }} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 6 }}><Text style={{ color: porown ? M.akcent : K.szary, fontSize: 11, fontWeight: "800", fontFamily: CZCIONKA }}>{porown ? "◉" : "○"} średnia ligi</Text></Pressable> : undefined}>
      <RadarUmiejetnosci osie={osie.map((o) => o.etykieta)} wartosci={v} porownanie={sr} klucz={`${z.id}${drugi ?? ""}`} rozmiar={250}
        podpisPorownania={kolega ? `${imieINazwisko(kolega)} (OVR ${Math.floor(kolega.umiej)})` : sr && liga ? `średnia: ${{ BR: "bramkarze", OBR: "obrońcy", POM: "pomocnicy", NAP: "napastnicy" }[z.poz]} — ${liga.nazwa} (${pula.length})` : undefined} />
      {(() => { // porównanie budowy ciała: z kolegą albo ze średnią pozycji w lidze (wzrost, waga)
        const ref = kolega ? [kolega] : pula.filter((x) => x.wzrost);
        if (!z.wzrost || !ref.length) return null;
        const sw = ref.reduce((a, x) => a + (x.wzrost ?? 0), 0) / ref.length, sk = ref.reduce((a, x) => a + (x.waga ?? 0), 0) / ref.length;
        const dw = z.wzrost - sw, dk = (z.waga ?? sk) - sk;
        const zn = (d: number) => `${d >= 0 ? "+" : "−"}${Math.abs(d).toFixed(1).replace(".", ",")}`;
        return <Text style={[st.maly, { fontSize: 11, marginTop: 4 }]}>📏 {z.wzrost} cm ({zn(dw)} cm) · ⚖ {Math.round(z.waga ?? 0)} kg ({zn(dk)} kg) względem {kolega ? kolega.nazwisko : "średniej pozycji w lidze"}</Text>;
      })()}
      {koledzy.length > 0 && (
        <View style={[st.wiersz, { flexWrap: "wrap", gap: 4, marginTop: 6 }]}>
          <Text style={[st.maly, { fontSize: 11 }]}>Porównaj z:</Text>
          {koledzy.map((k) => (
            <Pressable key={k.id} onPress={() => setDrugi(drugi === k.id ? null : k.id)} style={[st.chip, drugi === k.id && st.chipAktywny, { paddingVertical: 3 }]}>
              <Text style={{ color: drugi === k.id ? K.naZlocie : K.tekst, fontSize: 11 }}>{k.nazwisko} {Math.floor(k.umiej)}</Text>
            </Pressable>
          ))}
        </View>
      )}
    </Sekcja>
  );
}

function Wiersz({ etyk, wart, kolor }: { etyk: string; wart: string; kolor?: string }) {
  return (
    <View style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 5, borderTopWidth: 1, borderTopColor: K.linia }]}>
      <Text style={[st.maly, { flexShrink: 1, marginRight: 10 }]}>{etyk}</Text>
      <Text style={[st.tekst, { fontSize: 14, fontWeight: "700", color: kolor ?? K.tekst, textAlign: "right", maxWidth: "64%" }]}>{wart}</Text>
    </View>
  );
}

/** Wykres rozwoju umiejętności (słupki co sezon + bieżąca) z linią potencjału. */
function WykresRozwoju({ z, s }: { z: Zawodnik; s: StanGry }) {
  const H = 72;
  const pw = potencjalWidoczny(s, z); const pot = pw?.srodek ?? ovrInt(z.umiej); // P62: ocena, nie prawdziwa liczba
  const dane = [...(z.rozwoj ?? []), Math.round(z.umiej * 10) / 10];
  const min = Math.floor(Math.min(...dane, pot) - 1);
  const max = Math.ceil(Math.max(...dane, pot) + 0.5);
  const zakres = Math.max(1, max - min);
  const wys = (v: number) => Math.max(3, ((v - min) / zakres) * H);
  const start = dane[0], teraz = dane[dane.length - 1];
  const przyrost = Math.round((teraz - start) * 10) / 10;
  const linPot = H - (wys(pot));
  return (
    <View style={{ marginTop: 16 }}>
      <Text style={st.naglowek}>Rozwój umiejętności</Text>
      <View style={{ height: H, flexDirection: "row", alignItems: "flex-end", gap: 3, position: "relative", marginTop: 4 }}>
        {/* linia potencjału */}
        <View style={{ position: "absolute", left: 0, right: 0, top: Math.max(0, linPot), height: 1, backgroundColor: M.akcent, opacity: 0.55 }} />
        {/* 2.1.22: jeden pomiar (start = teraz) — jeden punkt, nie słupek na całą szerokość wykresu („żółty prostokąt”) */}
        {dane.length < 2 ? <View accessibilityLabel={`Umiejętności teraz ${Math.floor(teraz)}`} style={{ position: "absolute", left: 6, bottom: wys(teraz) - 5, width: 10, height: 10, borderRadius: 5, backgroundColor: K.akcent }} /> : dane.map((v, i) => {
          const ostatni = i === dane.length - 1;
          const kolor = ostatni ? K.akcent : v >= start ? K.zielony : K.szary;
          return <View key={i} style={{ flex: 1, height: wys(v), backgroundColor: kolor, borderTopLeftRadius: 3, borderTopRightRadius: 3, opacity: ostatni ? 1 : 0.8 }} />;
        })}
      </View>
      <View style={[st.wiersz, { justifyContent: "space-between", marginTop: 4 }]}>
        <Text style={st.maly}>Start {Math.floor(start)} → teraz {Math.floor(teraz)} {przyrost !== 0 && <Text style={{ color: przyrost > 0 ? K.zielony : K.czerwony, fontWeight: "700" }}>({przyrost > 0 ? "+" : ""}{przyrost})</Text>}</Text>
        <Text style={st.maly}>Potencjał <Text style={{ color: M.akcent, fontWeight: "700" }}>{tekstPotencjalu(s, z)}</Text>{pw ? ` · pewność ${pw.pewnosc}%` : ""}</Text>
      </View>
      {dane.length < 2 && <Text style={[st.maly, { marginTop: 2 }]}>Słupki przybędą po każdym sezonie — tu zobaczysz krzywą rozwoju.</Text>}
    </View>
  );
}

export function ProfilZawodnika({ s, zawodnikId, onClose, odswiez }: { s: StanGry; zawodnikId: string | null; onClose: () => void; odswiez: () => void }) {
  const z: Zawodnik | undefined = zawodnikId ? s.zawodnicy[zawodnikId] : undefined;
  if (z) zapewnijDetale(z); // po edycji dawnych atrybutów (edytor) — umiejętności szczegółowe od razu zsynchronizowane
  const [edycja, setEdycja] = useState(false);
  const [numerOkno, setNumerOkno] = useState(false);
  const [rozmowa, setRozmowa] = useState(false);
  useEffect(() => { const t0 = setTimeout(rozgrzejPostacNaEkranie, 800); return () => clearTimeout(t0); }, []); // 2.1.23: w bezczynności, po wyrenderowaniu ekranu
  useEffect(() => (zawodnikId && z ? oknoOtwarte("zawodnik", zawodnikId) : undefined), [zawodnikId]); // eslint-disable-line react-hooks/exhaustive-deps -- 2.1.22: po restarcie strony wracamy do profilu
  const widoczny = !!z;
  const mojKlubowicz = z?.klubId === s.mojKlub;
  const moraleKolor = !z ? K.tekst : z.morale > 65 ? K.zielony : z.morale > 35 ? K.akcent : K.czerwony;

  return (
    <ArkuszEkranu widoczny={widoczny} onZamknij={onClose} wys="88%" kolumny={false}
      naglowek={z ? <PasekArkusza nadtytul={`Profil${z.klubId && s.kluby[z.klubId] ? ` · ${s.kluby[z.klubId].nazwa}` : " zawodnika · bez klubu"}`} kolor={KOLOR_POZ[z.poz]} onZamknij={onClose} etykieta="Zamknij profil" /> : undefined}
      nakladki={<>
        <EdytorZawodnika s={s} zawodnikId={edycja ? zawodnikId : null} onClose={() => setEdycja(false)} odswiez={odswiez} />
        <Rozmowa s={s} z={z} widoczny={rozmowa} onClose={() => setRozmowa(false)} odswiez={odswiez} />
      </>}>
      {z && (<>
              {/* nagłówek profilu (studio graficzne): duży portret w obręczy w barwach klubu, nazwisko, pozycja i OVR obok,
                  szczegóły (urodzenie, język, cechy) na pełnej szerokości karty — bez ściśniętej kolumny tekstu */}
              <View style={[{ padding: 12, borderRadius: 18, borderWidth: 1, borderColor: "rgba(255,255,255,0.12)", overflow: "hidden" },
                web({ backgroundImage: `linear-gradient(135deg, ${(z.klubId && s.kluby[z.klubId] ? barwyKlubu(s.kluby[z.klubId].nazwa)[0] : "#1f7a43")}88 0%, rgba(0,0,0,0) 55%), ${G.karta}`, boxShadow: "0 14px 30px rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.15)" })]}>
                {/* numer na koszulce jako znak wodny karty i pasek koloru pozycji (jak karta zawodnika w grafice TV) */}
                {numerNaKoszulce(s, z) ? <View pointerEvents="none" style={{ position: "absolute", right: 10, bottom: -18 }}><Text style={{ fontSize: 120, fontWeight: "900", fontStyle: "italic", color: "rgba(255,255,255,0.05)", fontFamily: CZCIONKA }}>{numerNaKoszulce(s, z)}</Text></View> : null}
                <View pointerEvents="none" style={{ position: "absolute", left: 18, right: 18, top: 0, height: 3, borderBottomLeftRadius: 3, borderBottomRightRadius: 3, backgroundColor: KOLOR_POZ[z.poz] ?? M.akcent, opacity: 0.9 }} />
                <View style={[st.wiersz, { justifyContent: "space-between", alignItems: "flex-start", gap: 10 }]}>
                <View style={{ alignItems: "center" }}>
                  <View style={[{ padding: 3, borderRadius: 50, borderWidth: 2, borderColor: (z.klubId && s.kluby[z.klubId] ? barwyKlubu(s.kluby[z.klubId].nazwa)[0] : K.liniaMocna) }, web({ boxShadow: "0 8px 18px rgba(0,0,0,0.55), 0 0 0 1px rgba(255,255,255,0.18)" })]}>
                    <TwarzZawodnika s={s} z={z} rozmiar={84} />
                  </View>
                </View>
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[st.tytul, { fontSize: 20, lineHeight: 24 }]}>{z.imie} <Text style={{ fontWeight: "900" }}>{z.nazwisko}</Text></Text>
                  <Text style={[st.maly, { marginTop: 3 }]}>
                    <Text style={{ color: KOLOR_POZ[z.poz], fontWeight: "700" }}>{etykietaPoz(z.poz, z.pozS)}</Text>{z.pozycjeDodatkowe?.length ? <Text style={{ color: K.niebieski }}> (też: {z.pozycjeDodatkowe.map((p) => SKROT_POZ[p]).join(", ")})</Text> : null} · {narodowoscKraju(z.kraj)?.flaga ?? "🇵🇱"} {z.kraj ?? "Polska"}{z.kraj && !narodowoscKraju(z.kraj)?.ue ? " (spoza UE)" : ""}
                  </Text>
                  <View style={[st.wiersz, { marginTop: 8, gap: 10, alignItems: "center", flexWrap: "wrap" }]}>
                    <PierscienOVR ovr={z.umiej} potencjal={potencjalWidoczny(s, z)?.srodek} rozmiar={72} klucz={z.id} />
                    {(() => { // OVR na innych pozycjach (z umiejętności) — gdzie jeszcze mógłby grać
                      const inne = (z.pozycjeDodatkowe ?? []).map((p) => [p, ovrNaPozycjiZ(z, p)] as const);
                      return inne.length ? <Text style={[st.maly, { fontSize: 11 }]}>{inne.map(([p, v]) => `${SKROT_POZ[p]} ${Math.floor(v)}`).join(" · ")}</Text> : null;
                    })()}
                  </View>
                </View>
                {z.klubId && s.kluby[z.klubId] && !(s.kluby[z.klubId].juniorzy ?? []).includes(z.id) ? ( // junior akademii: bez numeru i kompletu meczowego (gra w stroju akademii)
                  <StrojZawodnika s={s} klub={s.kluby[z.klubId]} numer={z.numer} nazwisko={z.nazwisko} bramkarz={z.poz === "BR"} />
                ) : <StrojBezNumeru s={s} z={z} />}
                </View>
                <View style={{ marginTop: 10, paddingTop: 8, borderTopWidth: 1, borderTopColor: K.linia }}>
                  <Text style={[st.maly, { marginTop: 0 }]}>
                    {numerNaKoszulce(s, z) ? <Text style={{ color: K.tekst, fontWeight: "900" }}>#{numerNaKoszulce(s, z)} · </Text> : null}ur. <Text style={{ fontWeight: "700", color: K.tekst }}>{dataUrodzenia(z, s.sezon)}</Text> ({odm(z.wiek, "rok", "lata", "lat")}) · noga {NOGA_NAZWA[z.noga]}{z.realny && z.wartoscReal ? ` · realna wycena (start gry): ${z.wartoscReal >= 1e6 ? liczba(z.wartoscReal / 1e6, 3) + " mln €" : Math.round(z.wartoscReal / 1e3) + " tys. €"}` : ""}
                  </Text>
                  {(() => { // budowa ciała (engine/budowa.ts): wzrost, waga, BMI, typ sylwetki — prawdziwe dane albo DNA
                    const b = budowaZawodnika(z, z.klubId ? s.kluby[z.klubId]?.poziom : undefined);
                    return (<View>
                      <BudowaInfo b={b} grajacy nadwaga={nadwaga(z)} wiek={z.wiek} />
                      <Text style={[st.maly, { marginTop: 2, fontSize: 11 }]}>{opisSylwetkiDlugi(b, true, { wiek: z.wiek })}{z.wagaMeczowa ? ` Waga meczowa: ${Math.round(z.wagaMeczowa)} kg.` : ""}</Text>
                    </View>);
                  })()}
                  {z.kraj && z.kraj !== "Polska" && (
                    <View style={{ marginTop: 4 }}>
                      <Text style={[st.maly]}>🗣 Język ojczysty: <Text style={{ color: K.tekst, fontWeight: "700" }}>{NAZWA_JEZYKA[jezykZawodnika(z)]}</Text>{mowiPoAngielskuZamiastOjczystego(z) ? " (w szatni po angielsku)" : ""} · polski: <Text style={{ color: polski(z) >= 80 ? K.zielony : polski(z) >= 55 ? M.akcent : K.czerwony, fontWeight: "700" }}>{Math.round(polski(z))}% — {NAZWA_POZIOMU[poziom(polski(z))]}</Text></Text>
                      <View style={{ height: 4, backgroundColor: K.karta2, borderRadius: 2, marginTop: 3, width: 160 }}><View style={{ width: `${Math.round(polski(z))}%`, height: 4, backgroundColor: polski(z) >= 80 ? K.zielony : polski(z) >= 55 ? M.akcent : K.czerwony, borderRadius: 2 }} /></View>
                    </View>
                  )}
                  {z.cechy && z.cechy.length > 0 && (
                    <View style={[st.wiersz, { flexWrap: "wrap", gap: 4, marginTop: 6 }]}>
                      {z.cechy.map((c) => (
                        <Text key={c} style={{ fontSize: 10, fontWeight: "700", color: M.akcent, borderWidth: 1, borderColor: M.akcent, borderRadius: 6, paddingHorizontal: 5, paddingVertical: 2 }}>
                          {CECHA_NAZWA[c]}
                        </Text>
                      ))}
                    </View>
                  )}
                </View>
              </View>
              {/* P115: porównanie 2–3 zawodników (kadra, transfery, skauting — ten sam profil) */}
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12, alignItems: "center" }}><PrzyciskPorownania id={z.id} /></View>
              <PasekPorownania s={s} />
              <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, marginTop: 12 }}>
                {mojKlubowicz && (
                  <Pressable style={[st.przyciskMaly, { flexGrow: 1, minWidth: 100, minHeight: 44, marginBottom: 0, alignItems: "center", justifyContent: "center", borderColor: K.zielony }]} onPress={() => setRozmowa(true)}>
                    <TekstZIkona tekst="💬 Porozmawiaj" styl={[st.przyciskMalyTekst, { color: K.zielony }]} kolorIkony={K.zielony} />
                  </Pressable>
                )}
                {mojKlubowicz && (
                  <Pressable style={[st.przyciskMaly, { flexGrow: 1, minWidth: 100, minHeight: 44, marginBottom: 0, alignItems: "center", justifyContent: "center", borderColor: M.akcent }]} onPress={() => setNumerOkno(true)}>
                    <TekstZIkona tekst={`👕 Numer ${z.numer || "—"}`} styl={[st.przyciskMalyTekst, { color: M.akcent }]} kolorIkony={M.akcent} />
                  </Pressable>
                )}
                <Pressable style={[st.przyciskMaly, { flexGrow: 1, minWidth: 100, minHeight: 44, marginBottom: 0, alignItems: "center", justifyContent: "center", borderColor: K.niebieski }]} onPress={() => setEdycja(true)}>
                  <TekstZIkona tekst={`✎ Edytuj`} styl={[st.przyciskMalyTekst, { color: K.niebieski }]} kolorIkony={K.niebieski} />
                </Pressable>
              </View>
              {numerOkno && mojKlubowicz && z.klubId ? (
                <View style={[st.karta, { marginHorizontal: 0, marginTop: 10 }]}>
                  <Text style={st.naglowek}>👕 Napis nad numerem — {z.imie} {z.nazwisko}</Text>
                  <ZmianaNapisu s={s} z={z} kto="menedzer" onZmiana={odswiez} />
                </View>
              ) : null}
              {numerOkno && mojKlubowicz && z.klubId && (() => {
                const klub = s.kluby[z.klubId!];
                const siatka = siatkaNumerow(s, z); const okno = oknoZmianyNumerow(s, klub);
                const wybierzNr = (n: number) => {
                  const r = zmienNumerGracza(s, z.id, n, { zamien: true });
                  const wynik = (w: typeof r) => { komunikat(w.tekst); if (w.ok) { setNumerOkno(false); odswiez(); } };
                  if (!r.ok && r.potrzebaDokupienia) { potwierdz(`${r.tekst}\n\nDokupić koszulkę?`, () => wynik(zmienNumerGracza(s, z.id, n, { zamien: true, dokup: true })), "Dokup", { tytul: "Numer na koszulce", zniszcz: false }); return; }
                  wynik(r);
                };
                return (
                  <View style={[st.karta, { marginHorizontal: 0, marginTop: 10, borderColor: M.akcent }]}>
                    <Text style={st.naglowek}>👕 Wybierz numer dla {z.imie} {z.nazwisko}</Text>
                    <Text style={st.maly}>{zasadyNumeracji(klub.poziom)}</Text>
                    <Text style={[st.maly, { marginTop: 2 }]}>Zajęty numer (niebieski) — zamiana z kolegą (dostanie numer {z.numer || "—"}). 🔒 — numer zastrzeżony po legendzie.{szczebelNumeracji(klub.poziom) === "komplet" ? " Szare — poza kompletem (trzeba dokupić koszulkę)." : ""}</Text>
                    {!okno.ok && <Text style={[st.maly, { color: K.czerwony, marginTop: 4, fontWeight: "700" }]}>⛔ {okno.powod}</Text>}
                    <View style={[st.wiersz, { flexWrap: "wrap", gap: 4, marginTop: 6, opacity: okno.ok ? 1 : 0.5 }]}>
                      {siatka.map(({ n, ktos: inny, zastrzezony: zs, pozaKompletem, dokupiony }) => {
                        const moj = n === z.numer; const szary = pozaKompletem && !dokupiony;
                        return (
                          <Pressable key={n} disabled={zs || moj || !okno.ok} onPress={() => wybierzNr(n)} accessibilityLabel={`Numer ${n}${inny ? `, nosi ${inny.nazwisko}` : ""}`}
                            style={{ width: 38, height: 34, borderRadius: 8, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: moj ? M.akcent : inny ? K.niebieski : K.linia, backgroundColor: moj ? akcentA(0.25) : zs ? "rgba(255,255,255,0.04)" : "transparent", opacity: zs ? 0.4 : szary ? 0.55 : 1 }}>
                            <Text style={{ color: moj ? M.akcent : inny ? K.niebieski : szary ? K.szary : K.tekst, fontWeight: "800", fontSize: 12.5 }}>{zs ? "🔒" : n}</Text>
                          </Pressable>
                        );
                      })}
                    </View>
                    <Pressable onPress={() => setNumerOkno(false)} style={[st.przyciskMaly, { marginTop: 8, alignItems: "center" }]}><Text style={st.przyciskMalyTekst}>Zamknij</Text></Pressable>
                  </View>
                );
              })()}

              {/* rynekTransferowy: wszystkie decyzje transferowe (sprzedaż, wypożyczenie z warunkami, listy, wymiana, przedłużenie,
                  rozwiązanie; cudzy: oferta, wypożyczenie, wymiana, obserwacja, odstępne, odkup) w jednej karcie */}
              <AkcjeTransferowe s={s} z={z} odswiez={odswiez} onClose={onClose} />
              {/* zlecenia skautingowe (#1158): gwiazdki z raportu i zlecenie obserwacji */}
              {z.klubId !== s.mojKlub && (() => {
                const r = s.raportySkauta?.[z.id]; const trwa = (s.personel?.obserwacje ?? []).find((o) => o.zId === z.id); const p = trwa ? null : planObserwacji(s, z.id);
                return (
                  <View style={[st.karta, { marginTop: 12 }]}>
                    <View style={[st.wiersz, { gap: 6 }]}><Ikona nazwa="lupa" rozmiar={16} /><Text style={[st.tekst, { fontWeight: "800" }]}>Raport skauta</Text></View>
                    {r ? <OcenaRaportu o={ocenaGwiazdek(s, r, z)} /> : <Text style={st.maly}>Nikt z naszych go jeszcze nie oglądał.</Text>}
                    {trwa ? <Text style={[st.maly, { marginTop: 4 }]}>Obserwuje: {trwa.skaut} — raport za {odm(Math.max(0, trwa.dzienDo - (s.licznikDni ?? 0)), "dzień", "dni", "dni")}.</Text>
                      : p && (
                        <View style={[st.wiersz, { gap: 6, marginTop: 6, flexWrap: "wrap" }]}>
                          {(["zwykly", "pilny"] as const).map((pr) => { const pl = planObserwacji(s, z.id, pr)!; return (
                            <Pressable key={pr} style={st.przyciskMaly} onPress={() => { const b = zlecObserwacje(s, z.id, pr); if (b) komunikat(b); odswiez(); }}>
                              <Text style={st.przyciskMalyTekst}>{pr === "pilny" ? "Pilnie" : "Zleć obserwację"} · {odm(pl.dni, "dzień", "dni", "dni")} · {zl(pl.koszt)}</Text>
                            </Pressable>); })}
                          <Text style={[st.maly, { width: "100%" }]}>Pojedzie: {p.skaut.nazwa}. Pilna obserwacja to jeden mecz — szybciej, ale mniej pewnie.</Text>
                        </View>
                      )}
                  </View>
                );
              })()}

              {(() => { const b = bilansSezonu(s, z); return (
              <View style={{ marginTop: 14 }}>
                <SiatkaKafli kolumny={3} kafle={[
                  { etykieta: "Mecze", wartosc: b.mecze },
                  z.poz === "BR" ? { etykieta: "Czyste konta", wartosc: z.czysteKonta, kolor: K.niebieski } : { etykieta: "Gole", wartosc: b.gole, kolor: K.zielony },
                  { etykieta: "Asysty", wartosc: b.asysty, kolor: K.niebieski },
                  { etykieta: "Forma", wartosc: `${z.forma > 0 ? "+" : ""}${dec(z.forma, 1)}`, kolor: z.forma >= 1 ? K.zielony : z.forma <= -1 ? K.czerwony : K.tekst },
                  { etykieta: "Kondycja", wartosc: `${Math.round(z.kondycja)}%`, kolor: z.kondycja >= 80 ? K.zielony : z.kondycja >= 60 ? K.akcent : K.czerwony },
                  { etykieta: "Morale", wartosc: `${Math.round(z.morale)}%`, kolor: moraleKolor },
                ]} />
              </View>
              ); })()}
              <RadarProfilu s={s} z={z} />
              <StatystykiZawodnika s={s} z={z} />
              <PlanRozwojuKarta s={s} z={z} odswiez={odswiez} />
              <Atrybuty s={s} z={z} odswiez={odswiez} />
              {z.klubId && (() => {
                // #195 porównanie z zawodnikami ligi (percentyle): OVR, gole i asysty na tle tej samej ligi i pozycji
                const liga = s.ligi.find((l) => l.kluby.includes(z.klubId!)); if (!liga) return null;
                const pula = liga.kluby.flatMap((id) => s.kluby[id]?.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter((x): x is NonNullable<typeof z> => !!x && x.poz === z.poz);
                if (pula.length < 5) return null;
                const pc = (f: (x: NonNullable<typeof z>) => number) => Math.round((pula.filter((x) => f(x) < f(z)).length / (pula.length - 1 || 1)) * 100);
                const wiersze: [string, number][] = [["Umiejętności (OVR)", pc((x) => x.umiej)], ["Gole w sezonie", pc((x) => x.gole)], ["Asysty w sezonie", pc((x) => x.asysty)], ["Forma", pc((x) => x.forma)]];
                return (
                  <Sekcja tytul="Na tle ligi" ikona="📈" styl={{ marginHorizontal: 0, marginTop: 14 }} prawy={<Text style={{ color: K.szary, fontSize: 11, fontFamily: CZCIONKA }}>{pula.length} na poz. {z.poz}</Text>}>
                    {wiersze.map(([et, v]) => (
                      <View key={et} style={[st.wiersz, { marginTop: 4 }]}>
                        <Text style={[st.maly, { width: 130 }]}>{et}</Text>
                        <View style={{ flex: 1, height: 8, backgroundColor: K.linia, borderRadius: 4 }}><View style={{ width: `${Math.max(2, v)}%`, height: 8, borderRadius: 4, backgroundColor: v >= 75 ? K.zielony : v >= 40 ? M.akcent : K.czerwony }} /></View>
                        <Text style={[st.maly, { width: 92, textAlign: "right" }]} numberOfLines={1}>lepszy od {v}%</Text>
                      </View>
                    ))}
                  </Sekcja>
                );
              })()}
              {z.klubId === s.mojKlub && s.kluby[s.mojKlub]?.zawodnicy.includes(z.id) ? (<>
                <ProsbaDoMenedzera s={s} zid={z.id} odswiez={odswiez} />
                <TestyPrzygotowan z={z} styl={{ marginHorizontal: 0, marginTop: 14 }} />
                <RozwojMinuty s={s} z={z} styl={{ marginHorizontal: 0, marginTop: 14 }} />
                <PlanNauki s={s} z={z} odswiez={odswiez} edycja={z.klubId === s.mojKlub && !s.karieraZawodnika} styl={{ marginHorizontal: 0, marginTop: 14 }} />
                <PanelSzatni s={s} zid={z.id} styl={{ marginHorizontal: 0, marginTop: 14 }} />
              </>) : null}
              {z.klubId === s.mojKlub ? <RozglosZawodnika s={s} zid={z.id} odswiez={odswiez} styl={{ marginHorizontal: 0, marginTop: 14 }} /> : null}
              {z.klubId === s.mojKlub ? <ZycieIHala s={s} zid={z.id} odswiez={odswiez} styl={{ marginHorizontal: 0, marginTop: 14 }} /> : null}
              <SprzetZawodnika s={s} z={z} />
              <KartaOsobowosci s={s} z={z} />
              <KartaCeluKariery s={s} z={z} />
              <Sekcja tytul="Dane i kontrakt" ikona="📄" styl={{ marginHorizontal: 0, marginTop: 14 }}>
                {z.wychowanek && <Wiersz etyk="Wychowanek" wart={`🎓 ${z.wychowanek}${z.pochodzenie ? ` · ${z.pochodzenie}` : ""}`} kolor={K.zielony} />}
                {!z.wychowanek && z.pochodzenie && <Wiersz etyk="Pochodzenie" wart={z.pochodzenie} />}
                {z.reprezentant && <Wiersz etyk="Reprezentacja" wart={`🏟 ${z.reprezentant}${z.kadraStat?.mecze ? ` · ${z.kadraStat.mecze} m., ${z.kadraStat.gole} g.` : ""}`} kolor={K.akcent} />}
                {z.kadraStat?.debiut && <Wiersz etyk="Debiut w kadrze" wart={z.kadraStat.debiut} />}
                {(() => { const zg = zgrupowanieTeraz(s, z); return zg ? <Wiersz etyk="Na zgrupowaniu" wart={`🛫 ${zg}`} kolor={K.akcent} /> : null; })()}
                {z.jun && z.jun.sezon === s.sezon && z.jun.m > 0 && <Wiersz etyk={`Liga juniorów ${z.jun.kat} (sezon)`} wart={`${z.jun.m} m. · ${z.jun.g} g. · ${z.jun.a} as. · śr. ${dec(z.jun.oc / z.jun.m, 1)}${z.jun.wyr ? ` · ⭐×${z.jun.wyr}` : ""}`} kolor={K.zielony} />}
                {sezonyJuniorskie(z, s.sezon).map((j, i) => <Wiersz key={i} etyk={`Juniorzy ${j.kat} ${sezonTxt(j.sezon)}`} wart={`${j.m} m. · ${j.g} g. · ${j.a} as. · śr. ${j.sr}`} />)}
                <Wiersz etyk="Morale" wart={`${Math.round(z.morale)}%${z.prosiOTransfer ? " — chce odejść" : ""}`} kolor={moraleKolor} />
                <Wiersz etyk="Kondycja" wart={`${Math.round(z.kondycja)}%`} />
                {z.klubId === s.mojKlub && <Wiersz etyk="Zgranie z drużyną" wart={`${Math.round(z.zgranie ?? 80)}%${(z.zgranie ?? 80) < 55 ? "  — wciąż się wgrywa" : (z.zgranie ?? 80) >= 90 ? "  — w pełni zgrany" : ""}`} kolor={(z.zgranie ?? 80) >= 75 ? K.zielony : (z.zgranie ?? 80) >= 50 ? K.akcent : K.czerwony} />}
                <Wiersz etyk="Forma" wart={`${z.forma > 0 ? "+" : ""}${dec(z.forma, 1)}${z.forma >= 3 ? "  🔥 gorąca passa" : z.forma <= -3 ? "  🥶 słaba passa" : ""}`} kolor={z.forma >= 3 ? K.zielony : z.forma <= -3 ? K.czerwony : K.tekst} />
                {z.ocenaMeczu != null && <Wiersz etyk="Ocena ostatniego meczu" wart={`${dec(z.ocenaMeczu, 1)} / 10`} kolor={z.ocenaMeczu >= 7 ? K.zielony : z.ocenaMeczu >= 5.5 ? K.akcent : K.czerwony} />}
                <Wiersz etyk="Kontrakt" wart={`${NAZWA_KONTRAKTU[z.kontraktTyp]} · do ${dataKontraktu(z.kontraktDo)}${latDoKonca(s, z) <= 1 && z.klubId ? " (ostatni sezon)" : ""}${z.opcjaKlubu ? ` · opcja klubu +${z.opcjaKlubu} rok` : ""}${z.kontraktTyp === "zawodowy" && z.kontraktOd != null && s.sezon - z.kontraktOd < (z.wiek - (s.sezon - z.kontraktOd) < 28 ? 3 : 2) ? " · okres ochronny" : ""}`} />
                <Wiersz etyk="Pensja" wart={`${zl(z.pensja)}/kolejkę`} />
                <Wiersz etyk="Agent" wart={z.agent ?? "brak (zawodnik bez agenta)"} kolor={z.agent ? K.tekst : K.szary} />
                {z.podatnosc != null && (
                  <Wiersz
                    etyk="Podatność na urazy"
                    wart={`${z.podatnosc >= 1.25 ? "wysoka (szklany)" : z.podatnosc >= 1.05 ? "podwyższona" : z.podatnosc <= 0.95 ? "niska (odporny)" : "przeciętna"}${z.urazy ? ` · urazów w karierze: ${z.urazy}` : ""}`}
                    kolor={z.podatnosc >= 1.25 ? K.czerwony : z.podatnosc <= 0.95 ? K.zielony : K.tekst}
                  />
                )}
                {z.klauzula ? <Wiersz etyk="Klauzula wykupu" wart={zl(z.klauzula)} kolor={K.akcent} /> : null}
                <KartaZapisow s={s} z={z} Wiersz={Wiersz} />
                {z.macierzysty && (
                  <Wiersz
                    etyk="Wypożyczenie"
                    kolor={K.niebieski}
                    wart={z.macierzysty === s.mojKlub
                      ? `oddany do ${z.klubId && s.kluby[z.klubId] ? dopKlubu(s.kluby[z.klubId].nazwa) : "?"} (wraca ${(z.wypozyczenieDo ?? s.sezon) + 1})`
                      : `u Was ${s.kluby[z.macierzysty] ? zKlubu(s.kluby[z.macierzysty].nazwa) : "z ?"} (wraca ${(z.wypozyczenieDo ?? s.sezon) + 1})`}
                  />
                )}
                {z.doplataMacierzystego ? <Wiersz etyk="Dopłata macierzystego" wart={`${zl(z.doplataMacierzystego)}/kolejkę`} /> : null}
                {(() => { const b = bilansSezonu(s, z); return <Wiersz etyk="W sezonie" wart={`${b.mecze} mecz. · ${b.gole} gol. · 🟨${z.kartki}${z.zawieszenie ? ` · ⛔${z.zawieszenie}` : ""}${b.rez.mecze ? ` (w tym w innym zespole klubu: ${b.rez.mecze} mecz. · ${b.rez.gole} gol.)` : ""}`} />; })() /* 2.1.25 (G23): jawny podział — rezerwy (PZPN IX/140) */}
                {(() => { const l = licznikiKartek(s, z); if (l.length < 2 && !l[0]?.pauza) return null; return <Wiersz etyk="Kartki wg rozgrywek" wart={l.map((x) => `${x.rozgrywki}: 🟨${x.zolte}${x.pauza ? ` ⛔${x.pauza}` : ""}`).join(" · ")} />; })() /* 2.1.21 (P25): osobne liczniki — liga, Puchar Polski, UEFA */}
                {(() => { const d = dorobekSpozaKlubu(z); if (!d) return null; const k = statyKlubowe(s, z); return <Wiersz etyk="W obecnym klubie" wart={`${k.mecze} mecz. · ${k.gole} gol. (wcześniej w innym klubie: ${d.mecze} mecz. · ${d.gole} gol.)`} />; })()}
                {z.kontuzja > 0 && <Wiersz etyk="Kontuzja" wart={z.uraz ? opisPowrotu(s, z) : `${odm(z.kontuzja, "kolejka", "kolejki", "kolejek")}`} kolor={K.czerwony} />}
                {z.uraz && (() => { const e = etapUrazu(s, z); if (!e) return null; const u = z.uraz!; const caly = Math.max(1, u.do - u.od), uplyw = Math.min(caly, caly - e.dni);
                  return (
                    <View style={{ paddingVertical: 4 }}>
                      <View style={{ height: 6, backgroundColor: K.linia, borderRadius: 3, overflow: "hidden", flexDirection: "row" }}>
                        <View style={{ width: `${Math.round(uplyw / caly * 100)}%`, backgroundColor: e.etap === "leczenie" ? K.czerwony : e.etap === "trening indywidualny" ? M.akcent : K.zielony }} />
                      </View>
                      <Text style={[st.maly, { fontSize: 11, marginTop: 2 }]}>Leczenie → trening indywidualny → pełny trening → gra. Po powrocie przez ok. 3 tygodnie większe ryzyko nawrotu (fizjoterapeuta je zmniejsza).</Text>
                    </View>
                  ); })()}
              </Sekcja>


              {mojKlubowicz && (() => {
                const plan = stanTreninguOdczyt(s)?.indyw[z.id];
                return (
                  <View style={{ marginTop: 14 }}>
                    <Text style={st.naglowek}>🏋 Trening indywidualny</Text>
                    {plan ? (
                      <View style={[st.wiersz, { justifyContent: "space-between", gap: 8, marginTop: 4 }]}>
                        <Text style={[st.maly, { flex: 1 }]}>Plan: <Text style={{ color: M.akcent, fontWeight: "800" }}>{nazwaCelu(plan.um)}</Text> — {opisCelu(plan.um)}{(plan.p ?? 0) > 0.05 ? ` · postęp +${(plan.p ?? 0).toFixed(1).replace(".", ",")}` : ""}</Text>
                        <Pressable onPress={() => { ustawPlanIndywidualny(s, z.id, null); odswiez(); }}><Text style={{ color: K.czerwony, fontWeight: "800", fontSize: 12.5 }}>Zakończ</Text></Pressable>
                      </View>
                    ) : <Text style={st.maly}>Dotknij dowolnej umiejętności na karcie (wyżej — także osobowość, słabsza noga, podatność na kontuzje) i wybierz „Trenuj tę umiejętność”. Limit planów zależy od sztabu.</Text>}
                    {z.treningIndywidualny ? (
                      <Pressable style={[st.chip, st.chipAktywny, { alignSelf: "flex-start", marginTop: 6 }]} onPress={() => { usunTreningIndywidualny(s, z.id); odswiez(); }}>
                        <Text style={{ color: K.naZlocie, fontWeight: "600", fontSize: 12 }}>{ETYKIETA_ATRYB[z.treningIndywidualny]} (dawny plan grupowy) ✕</Text>
                      </Pressable>
                    ) : null}

                    <Text style={[st.naglowek, { marginTop: 12 }]}>🎓 Nauka nowej pozycji</Text>
                    {z.naukaPozycji ? (
                      <View>
                        <Text style={st.maly}>Uczy się: <Text style={{ color: K.niebieski, fontWeight: "700" }}>{ETYKIETA_POZ[z.naukaPozycji.poz]} ({SKROT_POZ[z.naukaPozycji.poz]})</Text> · {Math.floor(z.naukaPozycji.postep)}% · ~{Math.max(1, Math.ceil((100 - z.naukaPozycji.postep) / Math.max(0.1, tempoNauki(s, z))))} tyg.</Text>
                        <View style={{ height: 6, backgroundColor: K.linia, borderRadius: 3, marginTop: 4, overflow: "hidden" }}>
                          <View style={{ width: `${Math.min(100, Math.floor(z.naukaPozycji.postep))}%`, height: 6, backgroundColor: K.niebieski }} />
                        </View>
                        <Pressable style={[st.przyciskMaly, { marginTop: 6, borderColor: K.czerwony, alignSelf: "flex-start" }]} onPress={() => { przerwijNauke(s, z.id); odswiez(); }}>
                          <Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>Przerwij naukę</Text>
                        </Pressable>
                      </View>
                    ) : (
                      <>
                        <Text style={st.maly}>Po kilkunastu tygodniach zyska pozycję, nie tracąc dotychczasowych ({ileNauki(s)}/{limitNauki(s)}).</Text>
                        <View style={[st.wiersz, { flexWrap: "wrap", gap: 6, marginTop: 6 }]}>
                          {pozycjeDoNauki(z).map((p) => (
                            <Pressable key={p} style={st.chip} onPress={() => { const b = ustawNaukePozycji(s, z.id, p); if (b) komunikat(b); odswiez(); }}>
                              <Text style={{ color: K.tekst, fontWeight: "600", fontSize: 12 }}>{SKROT_POZ[p]} · {ETYKIETA_POZ[p]}</Text>
                            </Pressable>
                          ))}
                        </View>
                      </>
                    )}
                  </View>
                );
              })()}

              <BiografiaZawodnika s={s} z={z} />
              <WykresRozwoju s={s} z={z} />

              <KarieraReprezentacyjna z={z} />
              <View style={{ marginTop: 16 }}><NagrodyZawodnika z={z} /></View>
              <HistoriaKariery s={s} z={z} />

              {mojKlubowicz && (
                <Pressable style={[st.przyciskMaly, { marginTop: 16, alignItems: "center", borderColor: s.kapitan === z.id ? M.akcent : K.linia }]}
                  onPress={() => { s.kapitan = z.id; odswiez(); }}>
                  <Text style={[st.przyciskMalyTekst, { color: s.kapitan === z.id ? M.akcent : K.tekst }]}>
                    {s.kapitan === z.id ? "⭐ Kapitan drużyny" : "Mianuj kapitanem"}
                  </Text>
                </Pressable>
              )}
              {mojKlubowicz && (() => {
                const role = roleDla(z); if (!role.length) return null;
                const akt = rolaZawodnika(s, z);
                return (
                  <View style={{ marginTop: 14 }}>
                    <Text style={st.naglowek}>Rola taktyczna</Text>
                    <View style={[st.wiersz, { flexWrap: "wrap" }]}>
                      {role.map((r) => {
                        const wybrana = akt?.kod === r.kod;
                        return (
                          <Pressable key={r.kod} onPress={() => { s.taktyka.role = { ...(s.taktyka.role ?? {}), [z.id]: r.kod }; odswiez(); }} style={[st.chip, wybrana && st.chipAktywny]}>
                            <Text style={{ color: wybrana ? K.naZlocie : K.tekst, fontWeight: "600", fontSize: 12 }}>{r.nazwa} <Text style={{ color: wybrana ? K.naZlocie : kolorOceny(50 + (dopasowanieRoli(z, r) - 1) * 80), fontWeight: "900" }}>{Math.round(dopasowanieRoli(z, r) * 100)}%</Text></Text>
                          </Pressable>
                        );
                      })}
                    </View>
                    {akt && <Text style={[st.maly, { marginTop: 2 }]}>{akt.opis} Kluczowe: {akt.klucze.map((k) => `${DEF_UM[k].nazwa.toLowerCase()} ${Math.round(detale(z)[IDX[k]])}`).join(", ")}. Dopasowanie {Math.round(dopasowanieRoli(z, akt) * 100)}% (poniżej 75% rola szkodzi drużynie).</Text>}
                  </View>
                );
              })()}

              <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 14 }]} onPress={onClose}>
                <Text style={st.przyciskTekst}>Zamknij</Text>
              </Pressable>
      </>)}
    </ArkuszEkranu>
  );
}
