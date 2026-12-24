// Centrum treningowe — rozbudowa: plan tygodnia (jednostki dni, szablony, auto-plan, mezocykl, prewencja, psycholog,
import { potencjalWidoczny, tekstPotencjalu } from "../../engine/potencjalWidoczny"; // P62
// otwarty trening), monitoring obciążeń (ACWR, wellness, sen, wykresy), raporty asystenta, indywidualizacja (plany na
// umiejętność, mentorzy) i podgląd zawodnika, metodyka szkolenia młodzieży PZPN.
import { ovrTxt } from "../format";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry, Zawodnik } from "../../engine/types";
import { planTygodnia, fmtData, type Dzien } from "../../engine/dzien";
import { rytmTygodnia, szczebelPoziomu } from "../../engine/generatorTreningu/plan";
import { JEDNOSTKI, SZABLONY, autoSzablon, etykietaMd, fazaMezo, jednostkaDnia, uwagiMetodyczne } from "../../engine/generatorTreningu/metodyka";
import { acwr, stanTreningu, stanTreninguOdczyt, type KodJednostki } from "../../engine/generatorTreningu/stan";
import { NAZWA_MONITORINGU, podsumowanieObciazen, poziomMonitoringu, strefaAcwr } from "../../engine/generatorTreningu/obciazenia";
import { UM_INDYWIDUALNE, ilePlanow, kandydaciMentora, kosztPsychologa, limitPlanow, opisPlanu, ustawMentora, ustawPlanIndywidualny } from "../../engine/generatorTreningu/indywidualne";
import { przygotowanieMeczu } from "../../engine/generatorTreningu/przygotowanie";
import { otwartyZaplanowany, zaplanujOtwartyTrening } from "../../engine/generatorTreningu/realia";
import { obciazenieDruzynyDni } from "../../engine/generatorTreningu/tydzien";
import { CERTYFIKATY_SZKOLEK, ETAPY_PZPN, ZASADY_GRASSROOTS, certyfikatAkademii, etapPzpn, juniorzyWgKategorii } from "../../engine/generatorTreningu/szkoleniePzpn";
import { DEF_UM, um, type KluczUm } from "../../engine/umiejetnosci";
import { GRUPY_KARTY, KATALOG, celNiedostepny, fokusDotyczy, grupaCelu, nazwaCelu, wartoscCelu, type CelTreningu } from "../../engine/generatorTreningu/katalogUm";
import { fokusUmiejetnosci, ustawFokusUmiejetnosci } from "../../engine/generatorTreningu/blizniak";
import { K, st, CZCIONKA } from "../styl";
import { M } from "../motyw";
import { PustyStan, Sekcja, SiatkaKafli, WierszDanych } from "../komponenty";
import { Ikona } from "../Ikona";
import { TwarzZawodnika } from "../Twarz";
import { imieINazwisko } from "../../engine/odmiana";
import { ArkuszEkranu } from "../ds/arkusz";

const pl = (x: number, d = 1) => x.toFixed(d).replace(".", ",");
const kolorStrefy = (x: number) => { const k = strefaAcwr(x).kod; return k === "ok" ? K.zielony : k === "nisko" ? K.niebieski : k === "uwaga" ? M.akcent : K.czerwony; };
const kolorWell = (w: number) => (w >= 70 ? K.zielony : w >= 55 ? M.akcent : K.czerwony);
const DNI = ["Pon", "Wt", "Śr", "Czw", "Pt", "Sob", "Nd"];

/** Proste słupki (bez bibliotek): wartości, wysokość, kolor lub funkcja koloru, podpisy co n. */
export function Slupki({ wartosci, wys = 70, kolor = M.akcent2, podpisy, co = 1, linia }: { wartosci: number[]; wys?: number; kolor?: string | ((v: number, i: number) => string); podpisy?: string[]; co?: number; linia?: number }) {
  const max = Math.max(1, ...wartosci, linia ?? 0);
  return (
    <View>
      <View style={{ height: wys, flexDirection: "row", alignItems: "flex-end", gap: 2 }}>
        {linia != null ? <View style={{ position: "absolute", left: 0, right: 0, bottom: (linia / max) * wys, height: 1, backgroundColor: K.liniaMocna }} /> : null}
        {wartosci.map((v, i) => (
          <View key={i} style={{ flex: 1, height: Math.max(1, (v / max) * wys), backgroundColor: typeof kolor === "function" ? kolor(v, i) : kolor, borderTopLeftRadius: 2, borderTopRightRadius: 2, opacity: v > 0 ? 0.9 : 0.25 }} />
        ))}
      </View>
      {podpisy ? (
        <View style={{ flexDirection: "row", gap: 2, marginTop: 3 }}>
          {podpisy.map((p, i) => <Text key={i} style={{ flex: 1, color: K.szary, fontSize: 10, textAlign: "center", fontFamily: CZCIONKA }} numberOfLines={1}>{i % co === 0 ? p : ""}</Text>)}
        </View>
      ) : null}
    </View>
  );
}

function Przelacznik({ wl, na }: { wl: boolean; na: () => void }) {
  return (
    // cel dotyku 44 px (#69 etap 5): tor 50×28 w środku Pressable 56×44
    <Pressable onPress={na} accessibilityRole="switch" accessibilityState={{ checked: wl }} style={{ minWidth: 56, minHeight: 44, alignItems: "center", justifyContent: "center" }}>
      <View style={{ width: 50, height: 28, borderRadius: 14, backgroundColor: wl ? K.zielony : K.linia, justifyContent: "center", padding: 3 }}>
        <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: "#fff", alignSelf: wl ? "flex-end" : "flex-start" }} />
      </View>
    </Pressable>
  );
}
function OpcjaPrzelacznik({ tytul, opis, wl, na, ikona }: { tytul: string; opis: string; wl: boolean; na: () => void; ikona: string }) {
  return (
    <View style={[st.wiersz, { gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: K.linia }]}>
      <Ikona nazwa={ikona} rozmiar={20} kolor={wl ? K.zielony : K.szary} />
      <View style={{ flex: 1 }}>
        <Text style={[st.tekst, { fontWeight: "800", fontSize: 14 }]}>{tytul}</Text>
        <Text style={st.maly}>{opis}</Text>
      </View>
      <Przelacznik wl={wl} na={na} />
    </View>
  );
}

// ——————————————————————————— PLAN TYGODNIA ———————————————————————————
export function PanelPlanu({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const stT = stanTreningu(s);
  const [wybor, setWybor] = useState<number | null>(null);
  const [kom, setKom] = useState<string | null>(null);
  const k = s.kluby[s.mojKlub];
  const sz = szczebelPoziomu(k.poziom);
  const tyg: Dzien[] = s.okres ? [] : planTygodnia(s);
  const sloty = s.okres ? [] : rytmTygodnia(s, tyg);
  const ileSesji = sloty.reduce((a, x) => a + x.boisko, 0);
  const mezo = fazaMezo(s, stT);
  const prz = przygotowanieMeczu(s);
  const autoSz = !s.okres && stT.auto ? autoSzablon(s, tyg, sz) : null;
  const dzisIdx = s.dzien ?? 0;
  const DOSTEPNE: KodJednostki[] = ["auto", "odnowa", "sila", "wytrzymalosc", "szybkosc", "aktywacja", "taktyka", "rywal", "sfg", "technika", "finalizacja", "male_gry", "mentalny", "prewencja", "wolne"];
  return (
    <View>
      <Sekcja tytul="Szablon tygodnia" ikona="🗓">
        <Text style={[st.maly, { marginBottom: 6 }]}>Mikrocykl wg dnia meczowego: MD+1 regeneracja, MD-4 siła, MD-3 wytrzymałość, MD-2 szybkość, MD-1 aktywacja i stałe fragmenty.</Text>
        <View style={[st.wiersz, { flexWrap: "wrap", gap: 6 }]}>
          {SZABLONY.map((x) => {
            const akt = !stT.auto && stT.szablon === x.kod;
            return (
              <Pressable key={x.kod} onPress={() => { stT.szablon = x.kod; stT.auto = false; odswiez(); }} style={[st.chip, { marginBottom: 0 }, akt && st.chipAktywny]}>
                <View style={[st.wiersz, { gap: 5 }]}><Ikona nazwa={x.ikona} rozmiar={14} kolor={akt ? K.naZlocie : K.szary} /><Text style={{ color: akt ? K.naZlocie : K.tekst, fontWeight: "700", fontSize: 12.5 }}>{x.nazwa}</Text></View>
              </Pressable>
            );
          })}
        </View>
        <Text style={[st.maly, { marginTop: 6 }]}>{SZABLONY.find((x) => x.kod === (autoSz ?? stT.szablon))?.opis}</Text>
        <OpcjaPrzelacznik ikona="robot" tytul="Auto-plan asystenta" opis={stT.auto ? `Co tydzień dobiera szablon — teraz: ${SZABLONY.find((x) => x.kod === autoSz)?.nazwa ?? "—"}.` : "Asystent dobiera szablon do tygodnia (dwa mecze, przerwa, hit z mocnym rywalem, młoda kadra)."} wl={stT.auto} na={() => { stT.auto = !stT.auto; odswiez(); }} />
        <OpcjaPrzelacznik ikona="wzrost" tytul="Periodyzacja 3:1 (mezocykl)" opis={stT.mezo ? `Faza: ${mezo} — trzy tygodnie budowania, tydzień rozładowania.` : "Trzy tygodnie narastających obciążeń i tydzień rozładowania (mniej objętości)."} wl={stT.mezo} na={() => { stT.mezo = !stT.mezo; if (stT.mezo) stT.mezoStart = s.licznikDni ?? 0; odswiez(); }} />
        <OpcjaPrzelacznik ikona="tarczaPlus" tytul="Program prewencyjny „11+”" opis="Rozgrzewka prewencyjna w każdym treningu — mniej urazów kolan, stawów skokowych i mięśni dwugłowych." wl={stT.prewencja} na={() => { stT.prewencja = !stT.prewencja; odswiez(); }} />
        <OpcjaPrzelacznik ikona="zarowka" tytul="Psycholog sportowy" opis={`Trening mentalny raz w tygodniu: koncentracja, opanowanie, odporność na presję · ${kosztPsychologa(k.poziom).toLocaleString("pl")} zł/tydz.`} wl={stT.psycholog} na={() => { stT.psycholog = !stT.psycholog; odswiez(); }} />
      </Sekcja>

      {s.okres ? (
        <Sekcja tytul="Ten tydzień" ikona="📅"><PustyStan maly ikona="🏋" tytul="Okres przygotowawczy" podpowiedz="Zajęcia, sparingi i obozy planujesz w Panelu okresu. Szablon tygodnia zacznie działać od pierwszej kolejki." /></Sekcja>
      ) : (
        <Sekcja tytul="Ten tydzień — plan dzień po dniu" ikona="📅">
          {tyg.map((d) => {
            const slot = sloty.find((x) => x.idx === d.idx);
            const trening = d.typ === "trening" && !!slot?.boisko;
            const nr = sloty.filter((x) => x.boisko && x.idx < d.idx).length;
            const w = trening ? jednostkaDnia(s, d, tyg, slot!.md, slot!.mdPo, sz, nr, ileSesji) : null;
            const wl = stT.dni[d.idx];
            const kod: KodJednostki = w?.j.kod ?? "auto";
            const ostrz = trening ? uwagiMetodyczne(kod, slot!.md, slot!.mdPo) : null;
            const minal = d.idx < dzisIdx;
            return (
              <View key={d.idx} style={{ borderTopWidth: 1, borderTopColor: K.linia, paddingVertical: 7, opacity: minal ? 0.45 : 1 }}>
                <Pressable disabled={!trening || minal} onPress={() => setWybor(wybor === d.idx ? null : d.idx)} style={[st.wiersz, { gap: 10 }]}>
                  <View style={{ width: 44, alignItems: "center" }}>
                    <Text style={{ color: d.idx === dzisIdx ? M.akcent : K.tekst, fontWeight: "900", fontSize: 13 }}>{DNI[d.idx]}</Text>
                    <Text style={{ color: K.szary, fontSize: 10.5 }}>{d.data.getDate()}.{String(d.data.getMonth() + 1).padStart(2, "0")}</Text>
                  </View>
                  <View style={{ flex: 1, minWidth: 0 }}>
                    {trening ? (
                      <>
                        <Text style={[st.tekst, { fontWeight: "800", fontSize: 14 }]} numberOfLines={1}>{etykietaMd(slot!.md, slot!.mdPo)} · {kod === "auto" ? "wg mikrocyklu sztabu" : JEDNOSTKI[kod].nazwa}{slot!.boisko >= 2 ? " · 2 sesje" : ""}</Text>
                        <Text style={st.maly} numberOfLines={2}>{kod === "auto" ? "Sztab dobierze zajęcia do odległości od meczu i fokusu." : `${JEDNOSTKI[kod].opis} · RPE ${JEDNOSTKI[kod].rpe}`}{wl && wl !== "auto" ? " · Twój wybór" : ""}</Text>
                      </>
                    ) : (
                      <Text style={[st.tekst, { fontSize: 13.5, color: d.typ === "mecz" || d.typ === "puchar" || d.typ === "europa" ? M.akcent : K.szary, fontWeight: d.typ === "mecz" ? "900" : "600" }]} numberOfLines={1}>{d.ikona} {d.tytul}{d.typ === "trening" && !slot?.boisko ? " — bez zajęć drużynowych" : ""}</Text>
                    )}
                  </View>
                  {trening && !minal ? <Ikona nazwa={JEDNOSTKI[kod].ikona} rozmiar={20} kolor={wl && wl !== "auto" ? M.akcent : K.szary} /> : null}
                </Pressable>
                {ostrz ? <Text style={[st.maly, { color: K.czerwony, marginLeft: 54, marginTop: 2 }]}>⚠ {ostrz}</Text> : null}
                {wybor === d.idx && (
                  <View style={[st.wiersz, { flexWrap: "wrap", gap: 5, marginTop: 6, marginLeft: 54 }]}>
                    {DOSTEPNE.map((j) => {
                      const akt = (wl ?? "auto") === j;
                      return (
                        <Pressable key={j} onPress={() => { if (j === "auto") delete stT.dni[d.idx]; else stT.dni[d.idx] = j; setWybor(null); odswiez(); }} style={[st.chip, { marginBottom: 0, paddingHorizontal: 9 }, akt && st.chipAktywny]}>
                          <Text style={{ color: akt ? K.naZlocie : K.tekst, fontSize: 12, fontWeight: "700" }}>{j === "auto" ? "Wg sztabu" : JEDNOSTKI[j].krotko}</Text>
                        </Pressable>
                      );
                    })}
                  </View>
                )}
              </View>
            );
          })}
          <Text style={[st.maly, { marginTop: 6 }]}>Dotknij dnia treningowego, żeby wybrać jednostkę. Wybór obowiązuje co tydzień w ten dzień, dopóki go nie zmienisz.</Text>
          {Object.keys(stT.dni).length ? <Pressable onPress={() => { stT.dni = {}; odswiez(); }} style={[st.przyciskMaly, { alignSelf: "flex-start", marginTop: 6 }]}><Text style={st.przyciskMalyTekst}>Wyczyść własne jednostki</Text></Pressable> : null}
        </Sekcja>
      )}

      <Sekcja tytul="Przygotowanie do meczu" ikona="🎯">
        <SiatkaKafli kolumny={3} kafle={[
          { etykieta: "SFG", wartosc: `${Math.round(stT.tydz.sfg)}′`, kolor: prz.sfg >= 1.02 ? K.zielony : prz.sfg <= 0.97 ? K.czerwony : K.tekst },
          { etykieta: "Rywal", wartosc: `${Math.round(stT.tydz.rywal)}′` },
          { etykieta: "Atak", wartosc: `${prz.atak >= 1 ? "+" : ""}${pl((prz.atak - 1) * 100)}%`, kolor: (prz.atak - 1) + (1 - prz.obrona) > 0.002 ? K.zielony : (prz.atak - 1) + (1 - prz.obrona) < -0.002 ? K.czerwony : K.tekst, pod: `obrona ${prz.obrona <= 1 ? "+" : "−"}${pl(Math.abs(1 - prz.obrona) * 100)}%` },
        ]} />
        <Text style={[st.maly, { marginTop: 6 }]}>{prz.opis.length ? prz.opis.join(" · ") : "Typowy tydzień przygotowań — bez wyraźnej przewagi ani straty."}</Text>
        {k.poziom <= 4 ? (
          <Pressable disabled={otwartyZaplanowany(s)} onPress={() => { setKom(zaplanujOtwartyTrening(s) ?? "Najbliższy trening będzie otwarty dla kibiców."); odswiez(); }} style={[st.przyciskMaly, { alignSelf: "flex-start", marginTop: 8, opacity: otwartyZaplanowany(s) ? 0.5 : 1 }]}>
            <Text style={st.przyciskMalyTekst}>{otwartyZaplanowany(s) ? "Otwarty trening zaplanowany" : "Otwórz trening dla kibiców"}</Text>
          </Pressable>
        ) : null}
        {kom ? <Text style={[st.maly, { color: M.akcent, marginTop: 4 }]}>{kom}</Text> : null}
      </Sekcja>
    </View>
  );
}

// ——————————————————————————— OBCIĄŻENIA ———————————————————————————
export function PanelObciazen({ s, otworz }: { s: StanGry; otworz: (id: string) => void }) {
  const stT = stanTreninguOdczyt(s);
  const pod = podsumowanieObciazen(s);
  const mon = poziomMonitoringu(s);
  const dni = obciazenieDruzynyDni(s);
  if (!stT || !pod) return <PustyStan ikona="📊" tytul="Brak danych z monitoringu" podpowiedz="Pierwsze dane po kolejnym dniu treningowym." />;
  const kadra = (s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && stT.obc[z.id]) as Zawodnik[])
    .sort((a, b) => (b.kontuzja > 0 ? -1 : 0) - (a.kontuzja > 0 ? -1 : 0) || acwr(stT.obc[b.id]) - acwr(stT.obc[a.id]));
  const hist = stT.hist.slice(-12);
  const dokl = mon >= 2;
  return (
    <View>
      <Sekcja tytul="Monitoring obciążeń" ikona="📊" prawy={<Text style={{ color: K.szary, fontSize: 11 }}>{NAZWA_MONITORINGU[mon]}</Text>}>
        <SiatkaKafli kolumny={2} kafle={[
          { etykieta: "ACWR", wartosc: dokl ? pl(pod.acwr, 2) : pod.acwr > 1.3 ? "wysoko" : pod.acwr < 0.8 ? "nisko" : "ok", kolor: kolorStrefy(pod.acwr) },
          { etykieta: "Wellness", wartosc: Math.round(pod.well), kolor: kolorWell(pod.well) },
          { etykieta: "Sen", wartosc: `${pl(pod.sen)} h` },
          { etykieta: "Przeciążeni", wartosc: pod.przeciazeni.length, kolor: pod.przeciazeni.length ? K.czerwony : K.zielony },
        ]} />
        <Text style={[st.maly, { marginTop: 8, marginBottom: 4 }]}>Obciążenie drużyny dzień po dniu (minuty × RPE, średnia na zawodnika)</Text>
        {dni.length ? <Slupki wartosci={dni} wys={64} kolor={(v) => (v > 700 ? K.czerwony : v > 450 ? M.akcent : M.akcent2)} /> : <Text style={st.maly}>—</Text>}
        <Text style={[st.maly, { marginTop: 6 }]}>Stosunek obciążeń ostrych (7 dni) do przewlekłych (28 dni): 0,8–1,3 — bezpiecznie; powyżej 1,5 — wyraźnie większe ryzyko urazu. Gwałtowne skoki (powrót po urazie, po urlopie) są groźniejsze niż sama duża praca.</Text>
        {!dokl ? <Text style={[st.maly, { color: M.akcent, marginTop: 4 }]}>Bez pulsometrów sztab ocenia obciążenie w przybliżeniu — trener przygotowania fizycznego da dokładne dane.</Text> : null}
      </Sekcja>
      {hist.length >= 2 ? (
        <Sekcja tytul="Tydzień po tygodniu" ikona="📈">
          <Text style={st.maly}>Średnie obciążenie tygodnia (j.u.)</Text>
          <Slupki wartosci={hist.map((h) => h.au)} wys={56} podpisy={hist.map((h) => h.data)} co={2} />
          <Text style={[st.maly, { marginTop: 8 }]}>Średni OVR kadry</Text>
          <Slupki wartosci={hist.map((h) => Math.max(0.1, h.ovr - Math.min(...hist.map((x) => x.ovr)) + 0.3))} wys={40} kolor={K.niebieski} podpisy={hist.map((h) => pl(h.ovr))} co={3} />
        </Sekcja>
      ) : null}
      <Sekcja tytul="Zawodnicy" ikona="👥">
        {kadra.map((z) => {
          const r = stT.obc[z.id]; const x = acwr(r);
          return (
            <Pressable key={z.id} onPress={() => otworz(z.id)} style={[st.wiersz, { gap: 8, paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }]}>
              <TwarzZawodnika s={s} z={z} rozmiar={30} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[st.tekst, { fontSize: 13.5, fontWeight: "700" }]} numberOfLines={1}>{z.nazwisko} <Text style={st.maly}>{z.poz} · {z.wiek} l.</Text></Text>
                <View style={{ height: 16, marginTop: 2 }}><Slupki wartosci={r.h.slice(-14).map((v) => v * 10)} wys={14} kolor={K.szary} /></View>
              </View>
              {z.kontuzja > 0 ? <Text style={{ color: K.czerwony, fontSize: 12, fontWeight: "800" }}>uraz</Text> : (
                <View style={{ alignItems: "flex-end", minWidth: 74 }}>
                  <Text style={{ color: kolorStrefy(x), fontWeight: "900", fontSize: 14 }}>{dokl ? pl(x, 2) : strefaAcwr(x).opis}</Text>
                  <Text style={{ color: kolorWell(r.w), fontSize: 11 }}>wellness {r.w} · sen {pl(r.sen / 10)} h</Text>
                </View>
              )}
            </Pressable>
          );
        })}
      </Sekcja>
    </View>
  );
}

// ——————————————————————————— RAPORTY ———————————————————————————
export function PanelRaportow({ s }: { s: StanGry }) {
  const stT = stanTreninguOdczyt(s);
  const [otw, setOtw] = useState(0);
  const um = Object.entries(stT?.tydz.um ?? {}).sort((a, b) => b[1] - a[1]).slice(0, 10);
  const raportyDni = (s.raportyDni ?? []).slice(0, 3);
  return (
    <View>
      <Sekcja tytul="Co trenujemy w tym tygodniu" ikona="🎯">
        {um.length ? um.map(([k, v]) => (
          <View key={k} style={[st.wiersz, { gap: 8, marginVertical: 2 }]}>
            <Text style={[st.maly, { width: 128 }]} numberOfLines={1}>{DEF_UM[k as KluczUm]?.nazwa ?? k}</Text>
            <View style={{ flex: 1, height: 8, backgroundColor: K.linia, borderRadius: 4, overflow: "hidden" }}><View style={{ width: `${Math.round(100 * v / um[0][1])}%`, height: 8, backgroundColor: M.akcent2 }} /></View>
          </View>
        )) : <Text style={st.maly}>Jeszcze nie było zajęć w tym tygodniu.</Text>}
      </Sekcja>
      <Sekcja tytul="Raporty asystenta" ikona="📋">
        {!stT?.raporty.length ? <PustyStan maly ikona="📋" tytul="Pierwszy raport w poniedziałek" podpowiedz="Asystent podsumowuje każdy tydzień: obciążenia, postępy, urazy, sugestie." /> : stT.raporty.map((r, i) => (
          <View key={r.k} style={{ borderTopWidth: i ? 1 : 0, borderTopColor: K.linia, paddingVertical: 6 }}>
            <Pressable onPress={() => setOtw(otw === i ? -1 : i)} style={[st.wiersz, { justifyContent: "space-between" }]}>
              <Text style={[st.tekst, { fontWeight: "800", fontSize: 14 }]}>{r.tytul}</Text>
              <Text style={{ color: K.szary }}>{otw === i ? "▲" : "▼"}</Text>
            </Pressable>
            {otw === i && r.wpisy.map((w, j) => <Text key={j} style={[st.tekst, { fontSize: 13, marginTop: 4, lineHeight: 18 }]}>{w}</Text>)}
          </View>
        ))}
      </Sekcja>
      {raportyDni.length ? (
        <Sekcja tytul="Ostatnie dni" ikona="🗓">
          {raportyDni.map((r, i) => (
            <View key={i} style={{ borderTopWidth: i ? 1 : 0, borderTopColor: K.linia, paddingVertical: 6 }}>
              <Text style={[st.tekst, { fontWeight: "800", fontSize: 13.5 }]}>{r.data} · {r.tytul}</Text>
              {r.wpisy.slice(0, 6).map((w, j) => <Text key={j} style={[st.maly, { marginTop: 2 }]} numberOfLines={2}>{w}</Text>)}
            </View>
          ))}
        </Sekcja>
      ) : null}
    </View>
  );
}

// ——————————————————————————— KADRA: plany indywidualne, mentorzy ———————————————————————————
export function PanelIndywidualny({ s, otworz, odswiez }: { s: StanGry; otworz: (id: string) => void; odswiez: () => void }) {
  const stT = stanTreninguOdczyt(s);
  const kadra = s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const plany = kadra.filter((z) => stT?.indyw[z.id]);
  const pary = Object.entries(stT?.mentor ?? {}).map(([m, w]) => [s.zawodnicy[m], s.zawodnicy[w]] as const).filter(([a, b]) => a && b);
  const mlodzi = kadra.filter((z) => z.wiek <= 23).sort((a, b) => ((potencjalWidoczny(s, b)?.srodek ?? b.umiej) - b.umiej) - ((potencjalWidoczny(s, a)?.srodek ?? a.umiej) - a.umiej));
  return (
    <View>
      <Sekcja tytul={`Plany indywidualne (${ilePlanow(s)}/${limitPlanow(s)})`} ikona="🎯">
        {plany.length ? plany.map((z) => { const p = stT!.indyw[z.id]; return (
          <Pressable key={z.id} onPress={() => otworz(z.id)} style={[st.wiersz, { gap: 8, paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }]}>
            <TwarzZawodnika s={s} z={z} rozmiar={30} />
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[st.tekst, { fontSize: 13.5, fontWeight: "700" }]} numberOfLines={1}>{z.imie} {z.nazwisko}</Text>
              <Text style={st.maly} numberOfLines={2}>{nazwaCelu(p.um)}: {opisPlanu(p.um, z.poz === "BR")}</Text>
            </View>
            <Text style={{ color: K.zielony, fontWeight: "900" }}>{p.um === "slabN" ? `${Math.floor(um(z, "slabN"))}/5` : `${Math.round(wartoscCelu(z, p.um))}`}{(p.p ?? 0) > 0.05 ? ` (+${pl(p.p ?? 0)})` : ""}</Text>
          </Pressable>
        ); }) : <PustyStan maly ikona="🎯" tytul="Brak planów indywidualnych" podpowiedz="Dotknij zawodnika (zakładka Obciążenia lub lista niżej), żeby dać mu plan na konkretną umiejętność." />}
      </Sekcja>
      <Sekcja tytul="Mentorzy" ikona="🤝">
        {pary.length ? pary.map(([y, m]) => (
          <View key={y!.id} style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 5, borderTopWidth: 1, borderTopColor: K.linia }]}>
            <Text style={[st.tekst, { fontSize: 13.5, flex: 1 }]} numberOfLines={1}>{m!.nazwisko} → {y!.imie} {y!.nazwisko} ({y!.wiek} l.)</Text>
            <Pressable onPress={() => { ustawMentora(s, y!.id, null); odswiez(); }}><Text style={{ color: K.czerwony, fontWeight: "800", fontSize: 12.5 }}>Zakończ</Text></Pressable>
          </View>
        )) : <Text style={st.maly}>Doświadczony zawodnik pomaga młodemu: decyzje, koncentracja, profesjonalizm. Przydzielisz go w podglądzie młodego zawodnika.</Text>}
      </Sekcja>
      <Sekcja tytul="Młodzi — kto rokuje" ikona="🌟">
        {mlodzi.slice(0, 10).map((z) => { const e = etapPzpn(z.wiek); return (
          <Pressable key={z.id} onPress={() => otworz(z.id)} style={[st.wiersz, { gap: 8, paddingVertical: 5, borderTopWidth: 1, borderTopColor: K.linia }]}>
            <TwarzZawodnika s={s} z={z} rozmiar={28} />
            <Text style={[st.tekst, { flex: 1, fontSize: 13.5 }]} numberOfLines={1}>{z.nazwisko} <Text style={st.maly}>{z.wiek} l. · {z.poz}{e ? ` · ${e.kat.toLowerCase()}` : ""}</Text></Text>
            <Text style={{ color: K.szary, fontSize: 12 }}>{stT?.mentor[z.id] ? "mentor ✓" : ""}{stT?.indyw[z.id] ? " plan ✓" : ""}</Text>
          </Pressable>
        ); })}
      </Sekcja>
    </View>
  );
}

// ——————————————————————————— METODYKA MŁODZIEŻY (PZPN) ———————————————————————————
export function PanelMetodyki({ s }: { s: StanGry }) {
  const gr = juniorzyWgKategorii(s);
  return (
    <View>
      <Sekcja tytul="Szkolenie młodzieży" ikona="🎓" prawy={<Text style={{ color: K.szary, fontSize: 11 }}>certyfikat: {certyfikatAkademii(s)}</Text>}>
        {ETAPY_PZPN.map((e) => { const g = gr.find((x) => x.etap.kat === e.kat); return (
          <View key={e.kat} style={{ borderTopWidth: 1, borderTopColor: K.linia, paddingVertical: 6 }}>
            <Text style={[st.tekst, { fontWeight: "800", fontSize: 13.5 }]}>{e.kat} <Text style={st.maly}>({e.wiek[0]}–{e.wiek[1]} l.) · {e.gra}{g ? ` · w klubie: ${g.zawodnicy.length}` : ""}</Text></Text>
            <Text style={st.maly}>{e.etap} · {e.treningi} · trener: {e.licencja}</Text>
            <Text style={[st.maly, { color: "#c9d6e4" }]}>{e.akcenty.join(" · ")}</Text>
          </View>
        ); })}
      </Sekcja>
      <Sekcja tytul="Zasady szkolenia dzieci" ikona="💡">
        {ZASADY_GRASSROOTS.map((z, i) => <Text key={i} style={[st.maly, { marginVertical: 2 }]}>• {z}</Text>)}
        <Text style={[st.maly, { marginTop: 6 }]}>Certyfikaty szkółek: {CERTYFIKATY_SZKOLEK.map((c) => `${c.nazwa} — ${c.opis}`).join("; ")}.</Text>
      </Sekcja>
    </View>
  );
}

// ——————————————————————————— PODGLĄD ZAWODNIKA ———————————————————————————
export function PodgladTreningowy({ s, id, onClose, odswiez, otworzProfil }: { s: StanGry; id: string | null; onClose: () => void; odswiez: () => void; otworzProfil?: (id: string) => void }) {
  const [wybGrupy, setWybGrupy] = useState<{ id: string; g: string } | null>(null);
  const [kom, setKom] = useState<string | null>(null);
  const z = id ? s.zawodnicy[id] : undefined;
  if (!z) return null;
  const stT = stanTreningu(s);
  const r = stT.obc[z.id];
  const plan = stT.indyw[z.id];
  const ovrH = stT.ovrHist[z.id] ?? [];
  const e = etapPzpn(z.wiek);
  const mentor = stT.mentor[z.id] ? s.zawodnicy[stT.mentor[z.id]] : undefined;
  const kand = z.wiek <= 23 ? kandydaciMentora(s, z).slice(0, 4) : [];
  // grupy jak na karcie zawodnika — każda umiejętność do wyboru (bramkarskie tylko u bramkarzy)
  const grupy = GRUPY_KARTY.filter((g) => g.k !== "br" || z.poz === "BR").map((g) => ({ k: g.k, t: g.tytul, kl: g.klucze.filter((x) => UM_INDYWIDUALNE.includes(x) && !celNiedostepny(z, x)) }));
  // domyślnie grupa z aktualnym planem, bramkarz — bramkarskie, reszta — techniczne
  const grupa = wybGrupy?.id === z.id ? wybGrupy.g : (plan ? grupy.find((g) => g.kl.includes(plan.um))?.k : undefined) ?? (z.poz === "BR" ? "br" : "tech");
  const setGrupa = (g: string) => setWybGrupy({ id: z.id, g });
  const akt = grupy.find((g) => g.k === grupa) ?? grupy[0];
  const ust = (k: CelTreningu | null) => { setKom(ustawPlanIndywidualny(s, z.id, k) ?? (k ? `Plan: ${nazwaCelu(k).toLowerCase()} — ${opisPlanu(k, z.poz === "BR")}.` : "Plan zakończony.")); odswiez(); };
  return (
    <ArkuszEkranu widoczny={true} onZamknij={onClose} wys="92%" kolumny={false} ikona="🏋" nadtytul="Trening indywidualny" tytul={`${z.imie} ${z.nazwisko}`}>
            <View style={[st.wiersz, { gap: 10 }]}>
              <TwarzZawodnika s={s} z={z} rozmiar={52} />
              <View style={{ flex: 1 }}>
                <Text style={st.tytul} numberOfLines={1}>{z.imie} {z.nazwisko}</Text>
                <Text style={st.maly}>{z.poz} · {z.wiek} l. · OVR {ovrTxt(z.umiej)} / pot. {tekstPotencjalu(s, z)}{e ? ` · ${e.kat.toLowerCase()}` : ""}</Text>
              </View>
            </View>
            {r ? (
              <Sekcja tytul="Obciążenie i samopoczucie" ikona="❤" styl={{ marginHorizontal: 0, marginTop: 10 }}>
                <SiatkaKafli kolumny={2} kafle={[
                  { etykieta: "ACWR", wartosc: pl(acwr(r), 2), kolor: kolorStrefy(acwr(r)) },
                  { etykieta: "Wellness", wartosc: r.w, kolor: kolorWell(r.w) },
                  { etykieta: "Sen", wartosc: `${pl(r.sen / 10)} h` },
                  { etykieta: "Bolesność", wartosc: `${pl(r.bol ?? 0)}/10` },
                ]} />
                <Text style={[st.maly, { marginTop: 6 }]}>Ostatnie 28 dni (j.u.)</Text>
                <Slupki wartosci={r.h.map((v) => v * 10)} wys={50} kolor={(v) => (v > 700 ? K.czerwony : v > 400 ? M.akcent : M.akcent2)} />
                {(r.mikro ?? 0) > 0 ? <Text style={[st.maly, { color: M.akcent, marginTop: 4 }]}>Zgłoszone przeciążenia w sezonie: {r.mikro}</Text> : null}
              </Sekcja>
            ) : null}
            {ovrH.length >= 2 ? (
              <Sekcja tytul="Rozwój (OVR co tydzień)" ikona="📈" styl={{ marginHorizontal: 0 }}>
                <Slupki wartosci={ovrH.map((v) => Math.max(0.1, v - Math.min(...ovrH) + 0.3))} wys={44} kolor={K.niebieski} podpisy={ovrH.map((v) => pl(v))} co={4} />
              </Sekcja>
            ) : null}
            <Sekcja tytul="Plan indywidualny" ikona="🎯" styl={{ marginHorizontal: 0 }}>
              {plan ? <WierszDanych pierwszy etyk={nazwaCelu(plan.um)} wart={plan.um === "slabN" ? `${pl(um(z, "slabN"), 2)}/5` : pl(wartoscCelu(z, plan.um))} /> : null}
              {plan ? <Text style={[st.maly, { marginBottom: 4 }]}>{opisPlanu(plan.um)}{KATALOG[plan.um].kto ? ` · prowadzi: ${KATALOG[plan.um].kto}` : ""}</Text> : null}
              <View style={[st.wiersz, { flexWrap: "wrap", gap: 5, marginTop: 4 }]}>
                {grupy.map((g) => <Pressable key={g.k} onPress={() => setGrupa(g.k)} style={[st.chip, { marginBottom: 0 }, grupa === g.k && st.chipAktywny]}><Text style={{ color: grupa === g.k ? K.naZlocie : K.tekst, fontSize: 12, fontWeight: "800" }}>{g.t}</Text></Pressable>)}
              </View>
              <View style={[st.wiersz, { flexWrap: "wrap", gap: 5, marginTop: 6 }]}>
                {akt.kl.map((k) => { const a = plan?.um === k; return (
                  <Pressable key={k} onPress={() => ust(a ? null : k)} style={[st.chip, { marginBottom: 0, paddingHorizontal: 8 }, a && st.chipAktywny]}>
                    <Text style={{ color: a ? K.naZlocie : K.tekst, fontSize: 12 }}>{nazwaCelu(k)} {k === "slabN" ? `${Math.floor(um(z, k))}/5` : Math.round(wartoscCelu(z, k))}</Text>
                  </Pressable>
                ); })}
              </View>
              {kom ? <Text style={[st.maly, { color: M.akcent, marginTop: 6 }]}>{kom}</Text> : null}
            </Sekcja>
            {z.wiek <= 23 ? (
              <Sekcja tytul="Mentor" ikona="🤝" styl={{ marginHorizontal: 0 }}>
                {mentor ? <WierszDanych pierwszy etyk="Opiekun" wart={`${imieINazwisko(mentor)} (${mentor.wiek} l.)`} /> : <Text style={st.maly}>Brak mentora.</Text>}
                <View style={[st.wiersz, { flexWrap: "wrap", gap: 5, marginTop: 4 }]}>
                  {kand.map((m) => <Pressable key={m.id} onPress={() => { setKom(ustawMentora(s, z.id, mentor?.id === m.id ? null : m.id) ?? (mentor?.id === m.id ? "Mentoring zakończony." : `${m.nazwisko} będzie opiekunem.`)); odswiez(); }} style={[st.chip, { marginBottom: 0 }, mentor?.id === m.id && st.chipAktywny]}><Text style={{ color: mentor?.id === m.id ? K.naZlocie : K.tekst, fontSize: 12 }}>{m.nazwisko} ({m.wiek})</Text></Pressable>)}
                </View>
              </Sekcja>
            ) : null}
            {e ? <Text style={[st.maly, { marginTop: 4 }]}>Etap szkolenia: {e.etap} — {e.akcenty.join(", ")}.</Text> : null}
            <View style={[st.wiersz, { gap: 8, marginTop: 12 }]}>
              {otworzProfil ? <Pressable style={[st.przyciskMaly, { flex: 1 }]} onPress={() => otworzProfil(z.id)}><Text style={st.przyciskMalyTekst}>Profil zawodnika</Text></Pressable> : null}
              <Pressable style={[st.przycisk, { flex: 1, marginHorizontal: 0 }]} onPress={onClose}><Text style={st.przyciskTekst}>Zamknij</Text></Pressable>
            </View>
    </ArkuszEkranu>
  );
}

// ——————————————————————————— FOKUS DRUŻYNY NA JEDNĄ UMIEJĘTNOŚĆ ———————————————————————————
/** Wybór dowolnej umiejętności z karty zawodnika (grupy jak na karcie) jako fokusu drużyny. */
export function FokusUmiejetnosci({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const fu = fokusUmiejetnosci(s);
  const [grupa, setGrupa] = useState<string>(fu ? grupaCelu(fu) : "tech");
  const kadra = s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const akt = GRUPY_KARTY.find((g) => g.k === grupa) ?? GRUPY_KARTY[0];
  const sr = (k: CelTreningu) => { const l = kadra.filter((z) => fokusDotyczy(z, k)); return l.length ? l.reduce((a, z) => a + wartoscCelu(z, k), 0) / l.length : 0; };
  return (
    <Sekcja tytul="Fokus drużyny na umiejętność" ikona="🔎" styl={{ marginHorizontal: 0 }}>
      <Text style={st.maly}>Każda umiejętność z karty zawodnika ma swoje ćwiczenia. Wybrana umiejętność dostaje część tygodnia, którą fokus rozkłada zwykle na całą grupę — reszta treningu bez zmian.</Text>
      {fu ? (
        <View style={{ marginTop: 6 }}>
          <WierszDanych pierwszy etyk="Teraz" wart={`${nazwaCelu(fu)} · śr. w kadrze ${fu === "slabN" ? `${pl(sr(fu))}/5` : Math.round(sr(fu))}`} />
          {KATALOG[fu].cw.map((c, i) => <Text key={i} style={[st.maly, { marginTop: 2 }]}>• <Text style={{ color: K.tekst, fontWeight: "700" }}>{c.nazwa}</Text> — {c.opis}</Text>)}
          <Text style={[st.maly, { marginTop: 2 }]}>Dotyczy: {kadra.filter((z) => fokusDotyczy(z, fu)).length} zawodników{KATALOG[fu].tempo < 0.5 ? " · cecha charakteru — zmienia się powoli" : ""}.</Text>
          <Pressable onPress={() => { ustawFokusUmiejetnosci(s, null); odswiez(); }} style={[st.przyciskMaly, { alignSelf: "flex-start", marginTop: 6 }]}><Text style={st.przyciskMalyTekst}>Wyłącz fokus na umiejętność</Text></Pressable>
        </View>
      ) : null}
      <View style={[st.wiersz, { flexWrap: "wrap", gap: 5, marginTop: 8 }]}>
        {GRUPY_KARTY.map((g) => <Pressable key={g.k} onPress={() => setGrupa(g.k)} style={[st.chip, { marginBottom: 0 }, grupa === g.k && st.chipAktywny]}><Text style={{ color: grupa === g.k ? K.naZlocie : K.tekst, fontSize: 12, fontWeight: "800" }}>{g.tytul}</Text></Pressable>)}
      </View>
      <View style={[st.wiersz, { flexWrap: "wrap", gap: 5, marginTop: 6 }]}>
        {akt.klucze.map((k) => { const a = fu === k; return (
          <Pressable key={k} onPress={() => { ustawFokusUmiejetnosci(s, a ? null : k); odswiez(); }} style={[st.chip, { marginBottom: 0, paddingHorizontal: 8 }, a && st.chipAktywny]}>
            <Text style={{ color: a ? K.naZlocie : K.tekst, fontSize: 12 }}>{nazwaCelu(k)}</Text>
          </Pressable>
        ); })}
      </View>
    </Sekcja>
  );
}

/** Mapa: każda umiejętność z karty → ćwiczenia (metodyka). */
export function MapaUmiejetnosci() {
  const [otw, setOtw] = useState<string | null>(null);
  return (
    <Sekcja tytul="Umiejętności i ich ćwiczenia" ikona="📚">
      <Text style={st.maly}>Każda umiejętność z karty zawodnika ma ćwiczenia — dotknij grupy.</Text>
      {GRUPY_KARTY.map((g) => (
        <View key={g.k} style={{ borderTopWidth: 1, borderTopColor: K.linia, paddingVertical: 6 }}>
          <Pressable onPress={() => setOtw(otw === g.k ? null : g.k)} style={[st.wiersz, { justifyContent: "space-between" }]}>
            <Text style={[st.tekst, { fontWeight: "800", fontSize: 13.5 }]}>{g.tytul} <Text style={st.maly}>({g.klucze.length})</Text></Text>
            <Text style={{ color: K.szary }}>{otw === g.k ? "▲" : "▼"}</Text>
          </Pressable>
          {otw === g.k ? g.klucze.map((k) => (
            <Text key={k} style={[st.maly, { marginTop: 3 }]}><Text style={{ color: K.tekst, fontWeight: "700" }}>{nazwaCelu(k)}</Text>: {KATALOG[k].cw.map((c) => c.nazwa.toLowerCase()).join("; ")}{KATALOG[k].kto ? ` (${KATALOG[k].kto})` : ""}</Text>
          )) : null}
        </View>
      ))}
    </Sekcja>
  );
}
export { fmtData };
