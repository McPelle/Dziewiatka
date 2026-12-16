// Życie piłkarza (2.0.6 B) — wspólny panel obu trybów: zakładka „Życie” w karierze zawodnika i sekcja w profilu
// zawodnika u menedżera. Dane wyłącznie z engine/smaczkiB (widokZyciaB). Decyzje podejmuje gracz tylko dla swojej
// postaci; u menedżera to sprawy osobiste zawodnika (AI) — widok bez przycisków.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import {
  widokZyciaB, ustawPlanPrzerwy, zatrudnijTrenera, zwolnijTrenera, ustawSesje, zapiszNaKursCzynny, ustawFormeRozliczenia,
  wniosekOOdwolanie, przyjmijLokalnego, odrzucLokalnego, wykonajObowiazek, dodajRytual, porzucRytual, odpowiedzNaKonflikt, wybierzPo35,
} from "../../engine/smaczkiB";
import { decydujeGracz } from "../../engine/smaczkiB/stan";
import { zl } from "../../engine/losuj";
import { PustyStan, Sekcja, SiatkaKafli, WierszDanych, Zakladki } from "../komponenty";
import { komunikat, potwierdz } from "../okna";
import { CZCIONKA, K, st } from "../styl";

type Props = { s: StanGry; zid: string; odswiez?: () => void; styl?: object };
type Zak = "dziennik" | "klub" | "rozwoj" | "pieniadze" | "glowa" | "zasady";
const ZAK: [Zak, string][] = [["dziennik", "Dziennik"], ["klub", "Klub"], ["rozwoj", "Rozwój"], ["pieniadze", "Pieniądze"], ["glowa", "Głowa"], ["zasady", "Zasady"]];
const PL = (x: number, m = 1) => x.toFixed(m).replace(".", ",");

function Przycisk({ t, na, kolor }: { t: string; na: () => void; kolor?: string }) {
  return <Pressable onPress={na} accessibilityRole="button" style={[st.przyciskMaly, { alignItems: "center", marginTop: 6 }, kolor ? { borderColor: kolor } : null]}><Text style={st.przyciskMalyTekst}>{t}</Text></Pressable>;
}
function Chip({ t, on, na }: { t: string; on: boolean; na: () => void }) {
  return <Pressable onPress={na} accessibilityRole="button" accessibilityState={{ selected: on }} style={[st.chip, on && st.chipAktywny, { marginRight: 6, marginTop: 6 }]}><Text style={[{ color: K.tekst, fontWeight: "700", fontSize: 13, fontFamily: CZCIONKA }, on && st.chipTekstAktywny]}>{t}</Text></Pressable>;
}

export function PanelZycia({ s, zid, odswiez, styl }: Props) {
  const [zak, setZak] = useState<Zak>("dziennik");
  const w = widokZyciaB(s, zid);
  if (!w) return null;
  const gracz = decydujeGracz(s, zid);
  const akcja = (t: string) => { komunikat(t); odswiez?.(); };
  return (
    <View>
      <Zakladki opcje={ZAK} wartosc={zak} na={setZak} />
      {zak === "dziennik" ? (
        <Sekcja tytul="Z życia piłkarza" ikona="📓" styl={styl}>
          {w.log.length ? w.log.slice(0, 30).map((x, i) => <Text key={i} style={[st.maly, { marginTop: i ? 6 : 0 }, x.waga >= 3 ? { color: K.tekst, fontWeight: "700" } : null]}>{x.data} · {x.ikona} {x.tekst}</Text>) : <PustyStan maly ikona="📓" tytul="Jeszcze cicho" podpowiedz="Obozy, święta, testy, wyjazdy, sprawy w szatni — pojawią się tu z kolejnymi dniami." />}
        </Sekcja>
      ) : null}

      {zak === "klub" ? (
        <>
          <Sekcja tytul="Obóz" ikona="🏨" styl={styl}>
            {w.oboz.teraz ? <Text style={st.tekst}>Teraz: {w.oboz.teraz.miasto} ({w.oboz.teraz.obiekt}) · dzień {w.oboz.teraz.dzien + 1}/{w.oboz.teraz.dni}{w.oboz.teraz.wspollokator ? ` · pokój z: ${s.zawodnicy[w.oboz.teraz.wspollokator]?.nazwisko ?? "—"}` : ""}</Text> : <Text style={st.maly}>Brak obozu w tej chwili.</Text>}
            {w.oboz.archiwum.slice(0, 6).map((a, i) => <WierszDanych key={i} pierwszy={i === 0} etyk={`${a.sezon}/${String((a.sezon + 1) % 100).padStart(2, "0")} · ${a.rodzaj}`} wart={`${a.miasto}${a.wspollokator ? ` · z: ${a.wspollokator}` : ""}${a.kary ? ` · kary ${a.kary}` : ""}`} />)}
          </Sekcja>
          <Sekcja tytul="Testy wydolnościowe" ikona="🫀" styl={styl}>
            {w.testy.length ? w.testy.slice(0, 6).map((t, i) => <WierszDanych key={i} pierwszy={i === 0} etyk={`${t.sezon} · ${t.rodzaj}`} wart={`beep ${t.beep} · VO2max ${PL(t.vo2Leger)} · Yo-Yo ${t.yoyo} m · ${t.ocena}${t.retest ? ` · retest ${t.retest.zmiana >= 0 ? "+" : ""}${t.retest.zmiana} m` : ""}`} />) : <Text style={st.maly}>Testy na starcie okresu przygotowawczego (beep test, Yo-Yo, sprint 30 m, skok, tkanka tłuszczowa).</Text>}
          </Sekcja>
          <Sekcja tytul="Wyjazdy" ikona="🚌" styl={styl}>
            <WierszDanych pierwszy etyk="Twoje miejsce w autokarze" wart={w.wyjazdy.miejsce} />
            {w.wyjazdy.lista.slice(0, 6).map((x, i) => <Text key={i} style={[st.maly, { marginTop: 4 }]}>• {x.data} · {x.rywal}: {x.km} km, {PL(x.godz)} h · {x.transport}{x.nocleg ? " · nocleg" : ""} · {x.posilek}</Text>)}
          </Sekcja>
          <Sekcja tytul="Szatnia" ikona="🧑‍🤝‍🧑" styl={styl}>
            <SiatkaKafli kolumny={2} kafle={[{ etykieta: "Kasa drużyny", wartosc: zl(w.szatnia.kasa) }, { etykieta: "Grupy w szatni", wartosc: w.szatnia.grupy.length }]} />
            {w.szatnia.grupy.map((g, i) => <Text key={i} style={[st.maly, { marginTop: 4 }, g.moja ? { color: K.akcent } : null]}>• {g.nazwa}: {g.nazwiska.join(", ")}</Text>)}
            {w.szatnia.konflikty.slice(0, 5).map((k) => (
              <View key={k.id} style={{ marginTop: 6 }}>
                <Text style={st.maly}>💢 {s.zawodnicy[k.z2]?.nazwisko ?? "kolega"} — {k.powod} · {k.status === "otwarty" ? "otwarty" : k.status === "zazegnany" ? "zażegnany" : `kara ${zl(k.kara ?? 0)}`}</Text>
                {gracz && k.status === "otwarty" ? <View style={{ flexDirection: "row", gap: 8 }}><Przycisk t="Przeproś" na={() => akcja(odpowiedzNaKonflikt(s, zid, k.id, "przeprosic"))} /><Przycisk t="Postaw się" kolor="#ff9f43" na={() => akcja(odpowiedzNaKonflikt(s, zid, k.id, "postawic"))} /></View> : null}
              </View>
            ))}
          </Sekcja>
          <Sekcja tytul="Kartki i dyscyplina" ikona="🟨" styl={styl}>
            <SiatkaKafli kolumny={3} kafle={[{ etykieta: "Żółte w sezonie", wartosc: w.dyscyplina.kartki }, { etykieta: "Pauza", wartosc: w.dyscyplina.pauza }, { etykieta: "Sprawy", wartosc: w.dyscyplina.stan?.sprawy.length ?? 0 }]} />
            {(w.dyscyplina.stan?.sprawy ?? []).slice(0, 6).map((x, i) => <Text key={i} style={[st.maly, { marginTop: 4 }]}>• {x.data}: {x.tekst}</Text>)}
            {gracz ? w.dyscyplina.orzeczenia.filter((o) => o.odwolanie?.status === "mozliwe").map((o) => <Przycisk key={o.id} t={`Poproś klub o odwołanie (${o.tresc.slice(0, 40)}…)`} na={() => akcja(wniosekOOdwolanie(s, zid, o.id))} />) : null}
          </Sekcja>
        </>
      ) : null}

      {zak === "rozwoj" ? (
        <>
          <Sekcja tytul="Trener personalny" ikona="🏋" styl={styl}>
            {w.trener.aktualny ? (
              <>
                <Text style={st.tekst}>{w.trener.aktualny.imie} {w.trener.aktualny.nazwisko} · {w.trener.spec} · {zl(w.trener.aktualny.koszt)}/mies. · {w.trener.aktualny.sesjeTydz}× w tygodniu · sesji: {w.trener.aktualny.sesje}</Text>
                {gracz ? <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{[1, 2, 3].map((n) => <Chip key={n} t={`${n}×/tydz.`} on={w.trener.aktualny!.sesjeTydz === n} na={() => akcja(ustawSesje(s, zid, n))} />)}</View> : null}
                {gracz ? <Przycisk t="Zakończ współpracę" kolor="#ff6470" na={() => potwierdz("Zakończyć współpracę z trenerem personalnym?", () => akcja(zwolnijTrenera(s, zid)), "Zakończ")} /> : null}
              </>
            ) : w.trener.oferty.map((o, i) => (
              <View key={i} style={{ marginTop: i ? 8 : 0 }}>
                <WierszDanych pierwszy etyk={`${o.imie} ${o.nazwisko} (${o.miasto})`} wart={`${o.spec} · jakość ${o.jakosc} · ${zl(o.koszt)}/mies.`} />
                {gracz ? <Przycisk t="Zatrudnij (2× w tygodniu)" na={() => akcja(zatrudnijTrenera(s, zid, i, 2))} /> : null}
              </View>
            ))}
          </Sekcja>
          <Sekcja tytul="Kurs trenerski PZPN" ikona="🎓" styl={styl}>
            {w.kurs.wToku ? <Text style={st.tekst}>{w.kurs.wToku.nazwa} · zjazdy: {w.kurs.wToku.zjazdy} · nieobecności: {w.kurs.wToku.nieob}</Text> : w.kurs.dostepny ? (
              <>
                <Text style={st.maly}>{w.kurs.dostepny.nazwa}: {w.kurs.dostepny.blokada ?? w.kurs.dostepny.powod}</Text>
                {gracz && !w.kurs.dostepny.blokada ? <Przycisk t={`Zapisz się: ${w.kurs.dostepny.nazwa}`} na={() => akcja(zapiszNaKursCzynny(s, zid))} /> : null}
              </>
            ) : <Text style={st.maly}>Brak kursu do podjęcia.</Text>}
            {w.kurs.uprawnienia.map((u, i) => <WierszDanych key={i} pierwszy={i === 0} etyk={u.nazwa} wart={`od ${u.od}`} kolor="#3fd47f" />)}
          </Sekcja>
          <Sekcja tytul="Kadra wojewódzka" ikona="🎽" styl={styl}>
            <WierszDanych pierwszy etyk="Związek" wart={w.kadraWoj.zpn} />
            <WierszDanych etyk="Kategoria" wart={w.kadraWoj.kat ?? "poza wiekiem kadr wojewódzkich"} />
            {w.kadraWoj.ranking && w.kadraWoj.kat ? <WierszDanych etyk="Miejsce w obserwacji" wart={`${w.kadraWoj.ranking.miejsce}. (powołuje się ok. ${w.kadraWoj.ranking.limit})`} /> : null}
            {w.kadraWoj.stan ? <SiatkaKafli kolumny={3} kafle={[{ etykieta: "Powołania", wartosc: w.kadraWoj.stan.powolania }, { etykieta: "Mecze", wartosc: w.kadraWoj.stan.mecze }, { etykieta: "Gole", wartosc: w.kadraWoj.stan.gole }]} /> : null}
          </Sekcja>
          <Sekcja tytul="Kalendarz i przerwa zimowa" ikona="📅" styl={styl}>
            {w.kalendarz.swieta.slice(0, 14).map((x, i) => <WierszDanych key={i} pierwszy={i === 0} etyk={x.data} wart={x.nazwa} />)}
            <Text style={[st.maly, { marginTop: 8 }]}>Plan na przerwę zimową: {w.kalendarz.przerwa ? w.kalendarz.plany[w.kalendarz.przerwa.plan].nazwa : "jeszcze nieustalony"}</Text>
            {gracz ? <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{(Object.keys(w.kalendarz.plany) as (keyof typeof w.kalendarz.plany)[]).map((p) => <Chip key={p} t={w.kalendarz.plany[p].nazwa} on={w.kalendarz.przerwa?.plan === p} na={() => akcja(ustawPlanPrzerwy(s, zid, p))} />)}</View> : null}
          </Sekcja>
        </>
      ) : null}

      {zak === "pieniadze" ? (
        <>
          <Sekcja tytul="Podatki i ZUS" ikona="🧾" styl={styl}>
            <WierszDanych pierwszy etyk="Forma" wart={w.podatki.nazwaFormy} />
            <WierszDanych etyk="Brutto / miesiąc" wart={zl(w.podatki.bruttoMies)} />
            <WierszDanych etyk="Składki ZUS" wart={zl(w.podatki.symulacja.zus)} />
            <WierszDanych etyk="Zdrowotna" wart={zl(w.podatki.symulacja.zdrowotna)} />
            <WierszDanych etyk="Zaliczka PIT" wart={zl(w.podatki.symulacja.zaliczka)} />
            <WierszDanych etyk="Na rękę" wart={zl(w.podatki.symulacja.netto)} kolor="#3fd47f" />
            {w.podatki.stan?.lata.slice(0, 3).map((r) => <Text key={r.rok} style={[st.maly, { marginTop: 4 }]}>• {r.rok}: brutto {zl(r.brutto)}, PIT {zl(r.pitNalezny)}{r.rozliczony ? ` · zeznanie: ${(r.wynik ?? 0) >= 0 ? `zwrot ${zl(r.wynik ?? 0)}` : `dopłata ${zl(-(r.wynik ?? 0))}`}` : ""}</Text>)}
            {gracz && w.podatki.bruttoMies > 0 ? <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{(["zlecenie", "etat", "dzialalnosc"] as const).map((f) => <Chip key={f} t={w.podatki.formy[f]} on={w.podatki.forma === f} na={() => akcja(ustawFormeRozliczenia(s, zid, f))} />)}</View> : null}
          </Sekcja>
          <Sekcja tytul="Lokalni sponsorzy" ikona="🥖" styl={styl}>
            <WierszDanych pierwszy etyk="Rozpoznawalność w mieście" wart={`${w.sponsorzy.popularnosc}/100`} />
            {w.sponsorzy.umowy.map((u) => (
              <View key={u.id} style={{ marginTop: 6 }}>
                <Text style={st.tekst}>{u.firma} · {zl(u.miesiecznie)}/mies. + {u.barter}</Text>
                <Text style={st.maly}>Obowiązek: {u.obowiazek} · wpisy {u.wpisy}{u.naruszenia ? ` · uwagi ${u.naruszenia}` : ""}</Text>
                {gracz ? <Przycisk t="Wykonaj obowiązek" na={() => akcja(wykonajObowiazek(s, zid, u.id))} /> : null}
              </View>
            ))}
            {w.sponsorzy.oferty.map((u) => (
              <View key={u.id} style={{ marginTop: 6 }}>
                <Text style={st.maly}>Oferta: {u.firma} ({u.wlasciciel}) — {zl(u.miesiecznie)}/mies. + {u.barter}; {u.obowiazek}</Text>
                {gracz ? <View style={{ flexDirection: "row", gap: 8 }}><Przycisk t="Przyjmij" na={() => akcja(przyjmijLokalnego(s, zid, u.id))} /><Przycisk t="Odrzuć" na={() => akcja(odrzucLokalnego(s, zid, u.id))} /></View> : null}
              </View>
            ))}
          </Sekcja>
          <Sekcja tytul="Transfer czy wypożyczenie?" ikona="⚖️" styl={styl}>
            {w.oferty?.analizy.length ? (
              <>
                {w.oferty.rada ? <Text style={[st.tekst, { marginBottom: 6 }]}>{w.oferty.rada}</Text> : null}
                {w.oferty.analizy.map((a, i) => (
                  <View key={a.id} style={{ marginTop: i ? 8 : 0 }}>
                    <WierszDanych pierwszy etyk={`${a.typ} · ${a.klub}`} wart={`${a.rola} · szansa gry ${Math.round(a.szansaGry * 100)}%`} />
                    {a.plusy.slice(0, 3).map((p, j) => <Text key={`p${j}`} style={[st.maly, { color: "#3fd47f" }]}>+ {p}</Text>)}
                    {a.minusy.slice(0, 3).map((p, j) => <Text key={`m${j}`} style={[st.maly, { color: "#ff9f43" }]}>− {p}</Text>)}
                    <Text style={st.maly}>Kroki: {a.kroki.join(" → ")}</Text>
                  </View>
                ))}
              </>
            ) : <Text style={st.maly}>Brak ofert do porównania — gdy przyjdą, tu zobaczysz rolę w nowym klubie, szansę gry i kroki w Extranecie.</Text>}
          </Sekcja>
        </>
      ) : null}

      {zak === "glowa" ? (
        <>
          <Sekcja tytul="Przesądy i rytuały" ikona="🍀" styl={styl}>
            <WierszDanych pierwszy etyk="Siła wiary (pewność siebie przed meczem)" wart={`+${PL(w.rytualy.sila)}`} />
            {w.rytualy.moje.map((r) => (
              <View key={r.id} style={{ marginTop: 6 }}>
                <Text style={st.tekst}>{r.nazwa} · wiara {r.wiara}/100 · wykonany {r.wykonane}×, złamany {r.zlamane}×</Text>
                {gracz ? <Przycisk t="Porzuć" na={() => akcja(porzucRytual(s, zid, r.id))} /> : null}
              </View>
            ))}
            {gracz && w.rytualy.moje.length < w.rytualy.maks ? <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 6 }}>{w.rytualy.katalog.filter((k) => !w.rytualy.moje.some((m) => m.id === k.id)).map((k) => <Chip key={k.id} t={k.nazwa} on={false} na={() => akcja(dodajRytual(s, zid, k.id))} />)}</View> : null}
          </Sekcja>
          {w.wiek >= w.po35.prog - 1 || w.po35.stan?.oferty.length ? (
            <Sekcja tytul="Życie po 35" ikona="🧓" styl={styl}>
              {(w.po35.stan?.oferty ?? []).map((op) => (
                <View key={op} style={{ marginTop: 6 }}>
                  <Text style={st.tekst}>{w.po35.opcje[op].nazwa}{w.po35.stan?.wybrane.includes(op) ? " · zgoda" : ""}</Text>
                  {gracz && !w.po35.stan?.wybrane.includes(op) ? <Przycisk t="Zgódź się" na={() => akcja(wybierzPo35(s, zid, op))} /> : null}
                </View>
              ))}
              {w.po35.stan?.grupaDzieci ? <Text style={[st.maly, { marginTop: 6 }]}>Grupa dzieci: {w.po35.stan.grupaDzieci.kat}, {w.po35.stan.grupaDzieci.dzieci} dzieci, treningów: {w.po35.stan.grupaDzieci.treningi}</Text> : null}
              {w.po35.stan?.oldbojeMecze ? <Text style={st.maly}>Mecze oldbojów: {w.po35.stan.oldbojeMecze}</Text> : null}
              {!w.po35.dzieciOk ? <Text style={[st.maly, { marginTop: 6 }]}>Do trenowania dzieci potrzebna licencja trenerska (kurs PZPN w zakładce Rozwój).</Text> : null}
            </Sekcja>
          ) : null}
        </>
      ) : null}

      {zak === "zasady" ? (
        <Sekcja tytul="Jak to działa" ikona="📘" styl={styl}>
          {w.zasady.map((z, i) => <Text key={z.kod} style={[st.maly, { marginTop: i ? 6 : 0 }]}>• {z.tresc}{z.model ? " (uproszczenie gry)" : ""}</Text>)}
        </Sekcja>
      ) : null}
    </View>
  );
}
