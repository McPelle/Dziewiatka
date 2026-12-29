import { wiekOsoby } from "./wiekOsoby";
import { potencjalWidoczny, tekstPotencjalu } from "../engine/potencjalWidoczny"; // P62: potencjał jako przedział
import { zlMies } from "../engine/przepisyKadrowe/pensje"; // punkt 43 (#19): pensje w zł/mies.
import { TekstZIkona } from "./Ikona";
import { ArkuszEkranu } from "./ds/arkusz"; // P10: jeden arkusz ekranu
import { TytulSekcji, kwotaSkrot } from "./ds/ekrany";
import { useState } from "react";
import { charakterOsoby } from "../engine/charakter";
import { Pressable, Text, View } from "react-native";
import { useOdroczone, useStopniowo, wierszWirtualny } from "./ds/listaStopniowa"; // P6: wirtualizacja listy sztabu
import { zl } from "./format";
import { brakiLicencyjne, dnaKandydataSztabu, kosztSztabuNaKolejke, kwalifikacjaSztabu, NAZWA_ROLI, przedluzSztab, wymogiLicencyjne, ROLE_SZTABU, rynekSztabu, zatrudnijSztab, zwolnijSztab } from "../engine/sztab";
import { sciagnijTalent, wiekMinimalny } from "../engine/skauting";
import { SkautPanel } from "./SkautPanel";
import { NAZWA_KONTRAKTU, urodzony } from "../engine/swiat";
import { narodowoscKraju } from "../data/narodowosci";
import { KURSY, nastepnaLicencja, punktyDorobku, wymaganaLicencja, zapiszNaKurs } from "../engine/licencje";
import { jezykKraju, JEZYKI_DO_NAUKI, pensjaTlumacza, potrzebneJezyki, rynekTlumaczy, tlumaczDla, tlumaczeKlubu, zatrudnijTlumacza, zwolnijTlumacza, jezykiTrenera, kosztKursu, kosztKursuTrenera, NAZWA_JEZYKA, jezykZawodnika, poziomJezykaTrenera, polski, type Jezyk } from "../engine/jezyki";
import type { Pracownik, RolaSztabu, StanGry } from "../engine/types";
import { ProfilZawodnika } from "./ProfilZawodnika";
import { Rozmowa } from "./leniwe/trojwymiar"; // rozmowa 3D ładowana przy pierwszym otwarciu
import { rozmowcaKierownik, rozmowcaLekarz, rozmowcaPracownik, rozmowcaPrezes, type Rozmowca, type RolaRozmowcy } from "../engine/generatorRozmow";
import { TwarzSztabu, dnaOsoby } from "./Twarz";
import { K, st } from "./styl";
import { M } from "./motyw";
import { BudowaInfo } from "./BudowaInfo";
import { budowaPracownika } from "../engine/budowaGra";
import { potwierdz } from "./okna";
import { sezonTxt } from "./format";
import { imieINazwisko } from "../engine/odmiana";
import { PersonelKlubu } from "./sztab/PersonelKlubu";
import { odm } from "../engine/losuj";
import { komunikat } from "./okna";

const info = (t: string) => komunikat(t); // okno w stylu gry (ui/okna)

function gwiazdki(poziom: number) {
  return "★".repeat(poziom) + "☆".repeat(5 - poziom);
}

export function Sztab({ s, widoczny, onClose, odswiez }: { s: StanGry; widoczny: boolean; onClose: () => void; odswiez: () => void }) {
  const [rynek, setRynek] = useState<{ rola: RolaSztabu; lista: Pracownik[] } | null>(null);
  const [profil, setProfil] = useState<string | null>(null);
  const [rynekTl, setRynekTl] = useState(false);
  const [rozmowa, setRozmowa] = useState<Rozmowca | null>(null);
  const klub = s.kluby[s.mojKlub];
  const sztab = klub?.sztab ?? {};
  const koszt = kosztSztabuNaKolejke(s);
  const widoczne = useStopniowo(widoczny ? ROLE_SZTABU.length : 0, 6, 6);
  // P10: personel, licencja, języki i skauting dochodzą po pierwszym obrazie okna (cel: sztab otwarty < 0,8 s na telefonie)
  const reszta = useOdroczone(widoczny);

  return (
    <ArkuszEkranu widoczny={widoczny} onZamknij={onClose} ikona="🧰" nadtytul={s.kluby[s.mojKlub]?.nazwa} tytul="Sztab szkoleniowy" kolumny={false}
      podtytul={<>Specjaliści realnie wpływają na zespół. Łączny koszt: <Text style={{ color: M.akcent, fontWeight: "700" }}>{zl(koszt)}/kolejkę</Text>.</>}
      // tablica sztabu (ds/ekranyGry PasekLiczb) — ten sam język co Finanse i Trening
      liczby={[
        { e: "Obsadzone", v: `${ROLE_SZTABU.filter((r) => sztab[r.rola]).length}/${ROLE_SZTABU.length}`, kolor: K.zielony },
        { e: "Koszt / kol.", v: kwotaSkrot(koszt), kolor: M.akcent },
        { e: "Licencja UEFA", v: s.trenerLicencja === "PRO" ? "Pro" : (s.trenerLicencja ?? "C"), kolor: K.niebieski }, // Audyt 2026: „UEFA PRO” nie mieścił się na iPhonie (390 px)
      ]}
      nakladki={<>
      <ProfilZawodnika s={s} zawodnikId={profil} onClose={() => setProfil(null)} odswiez={odswiez} />
      {rozmowa && <Rozmowa s={s} rozmowca={rozmowa} widoczny={!!rozmowa} onClose={() => setRozmowa(null)} odswiez={odswiez} />}
      </>}>
            <TytulSekcji wKarcie tytul="Rozmowy w klubie" licznik={3} />
            <View style={[st.wiersz, { gap: 8, flexWrap: "wrap", marginBottom: 6 }]}>
              {([["🏛 Prezes", () => rozmowcaPrezes(s)], ["🩺 Lekarz klubowy", () => rozmowcaLekarz(s)], ["🧺 Kierownik drużyny", () => rozmowcaKierownik(s)]] as [string, () => Rozmowca][]).map(([et, f]) => (
                <Pressable key={et} accessibilityRole="button" style={[st.przyciskMaly, { borderColor: K.niebieski, justifyContent: "center" }]} onPress={() => setRozmowa(f())}>
                  <TekstZIkona tekst={et} styl={[st.przyciskMalyTekst, { color: K.niebieski }]} kolorIkony={K.niebieski} />
                </Pressable>
              ))}
            </View>
            <TytulSekcji wKarcie tytul="Specjaliści" licznik={ROLE_SZTABU.length} />
            {/* 2.1.20 [sztab]: kto przedłuża umowy i obsadza wakaty — gracz albo dyrektor sportowy (sztab.ts, generatorSztabu/nowySezon.ts) */}
            <Pressable accessibilityRole="switch" accessibilityState={{ checked: s.kadrySam !== false }} onPress={() => { s.kadrySam = s.kadrySam === false; odswiez(); }}
              style={[st.wiersz, { gap: 10, paddingVertical: 8, marginBottom: 6, borderTopWidth: 1, borderTopColor: K.linia }]}>
              <View style={{ flex: 1 }}>
                <Text style={[st.tekst, { fontSize: 14, fontWeight: "700" }]}>Prowadzę sztab sam</Text>
                <Text style={[st.maly, { fontSize: 12 }]}>{s.kadrySam !== false ? "przedłużenia i wakaty są po Twojej stronie — wygasła umowa oznacza odejście" : "wyłączone: dyrektor sportowy przedłuża umowy albo znajduje następców i obsadza wakaty na przełomie sezonu"}</Text>
              </View>
              <View style={{ width: 46, height: 26, borderRadius: 13, backgroundColor: s.kadrySam !== false ? K.zielony : "rgba(255,255,255,0.12)", justifyContent: "center", paddingHorizontal: 3 }}>
                <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: "#fff", alignSelf: s.kadrySam !== false ? "flex-end" : "flex-start" }} />
              </View>
            </Pressable>
            {(() => { const br = brakiLicencyjne(s); const w = wymogiLicencyjne(klub.poziom); if (!w.length) return <Text style={[st.maly, { marginBottom: 8 }]}>📑 Na tym szczeblu ZPN nie wymaga etatowego sztabu (licencja: tylko trener z uprawnieniami). Specjaliści dają przewagę sportową.</Text>; return (
              <View style={[st.karta, { marginHorizontal: 0, marginBottom: 10, borderColor: br.length ? K.czerwony : K.zielony, borderWidth: 1 }]}>
                <Text style={st.naglowek}>📑 Kryteria personalne licencji (PZPN)</Text>
                {w.map((x) => { const ob = klub.sztab?.[x.rola]?.poziom ?? 0; return <Text key={x.rola} style={[st.maly, { color: ob >= x.minPoziom ? K.zielony : K.czerwony }]}>{ob >= x.minPoziom ? "✅" : "❌"} {NAZWA_ROLI[x.rola]} — {x.opis}</Text>; })}
                {br.length > 0 && <Text style={[st.maly, { marginTop: 4 }]}>Braki przy kontroli w 3. kolejce sezonu = kara finansowa Komisji ds. Licencji. Wakat po kontroli: 60 dni na następcę, potem kara co 4 tygodnie.</Text>}
              </View>); })()}
            {ROLE_SZTABU.slice(0, widoczne).map((r) => {
              const czlonek = sztab[r.rola];
              const otwarty = rynek?.rola === r.rola;
              return (
                <View key={r.rola} style={[st.karta, { marginHorizontal: 0, marginBottom: 8 }, wierszWirtualny(150)]}>
                  <View style={[st.wiersz, { justifyContent: "space-between", alignItems: "flex-start" }]}>
                    <View style={{ flex: 1, marginRight: 8 }}>
                      <Text style={[st.tekst, { fontWeight: "800" }]}>{r.ikona} {r.nazwa}</Text>
                      <Text style={st.maly}>{r.opis}</Text>
                      {(() => { const w = wymogiLicencyjne(klub.poziom).find((x) => x.rola === r.rola); if (!w) return null; const ok = (czlonek?.poziom ?? 0) >= w.minPoziom; return <Text style={[st.maly, { fontSize: 11, color: ok ? K.zielony : K.czerwony }]}>{ok ? "✅" : "⚠️"} Wymóg licencyjny: {w.opis} (min. {gwiazdki(w.minPoziom)})</Text>; })()}
                      {czlonek ? (
                        <View style={[st.wiersz, { gap: 8, marginTop: 6, alignItems: "flex-start" }]}>
                          <TwarzSztabu s={s} klubId={s.mojKlub} osobaId={`${imieINazwisko(czlonek)}`} seed={`${imieINazwisko(czlonek)}`} rozmiar={34} wiek={wiekOsoby(s, czlonek)} rola="sztab" kraj={czlonek.kraj} dna={czlonek.dna ?? dnaOsoby("sztab", `${imieINazwisko(czlonek)}`)} />
                          <View style={{ flex: 1 }}>
                            <Text style={[st.tekst, { fontSize: 14 }]}>{narodowoscKraju(czlonek.kraj)?.flaga ?? "🇵🇱"} {czlonek.imie} {czlonek.nazwisko}</Text>
                            <Text style={[st.maly, { fontSize: 11 }]}>🎂 {urodzony(czlonek.id ?? czlonek.imie + czlonek.nazwisko, czlonek.wiek, s.sezon)}{czlonek.kraj && czlonek.kraj !== "Polska" ? ` · ${czlonek.kraj} · ${NAZWA_JEZYKA[jezykKraju(czlonek.kraj)]}, polski ${Math.round(czlonek.polski ?? 0)}%${(czlonek.polski ?? 0) < 55 ? " — bez tłumacza pracuje słabiej" : ""}` : ""}</Text>
                            <BudowaInfo b={budowaPracownika(czlonek)} maly />
                            <Text style={st.maly}><Text style={{ color: M.akcent }}>{gwiazdki(czlonek.poziom)}</Text> · {zlMies(s, czlonek.pensja)}</Text>
                            {(() => { const ch = charakterOsoby(czlonek); return <Text style={[st.maly, { fontSize: 11, color: "#c9d6e6" }]}>🧠 {ch.temperament} · {ch.styl}{"\n"}➕ {ch.mocna} · ➖ {ch.slaba}</Text>; })()}
                            <Text style={[st.maly, { fontSize: 11 }]}>🎓 {kwalifikacjaSztabu({ ...czlonek, rola: r.rola })}{czlonek.specjalizacja ? ` · specjalizacja: ${czlonek.specjalizacja}` : ""}</Text>
                            <Text style={st.maly}>
                              {NAZWA_KONTRAKTU[czlonek.kontraktTyp ?? "amator"]}{czlonek.kontraktDo != null ? ` · umowa do ${czlonek.kontraktDo}` : ""}
                              {czlonek.kontraktDo != null && czlonek.kontraktDo <= s.sezon ? <Text style={{ color: K.czerwony }}> ⚠ wygasa</Text> : null}
                            </Text>
                          </View>
                        </View>
                      ) : (
                        <Text style={[st.maly, { marginTop: 4, color: K.szary }]}>Wakat — brak specjalisty</Text>
                      )}
                    </View>
                    <View style={{ gap: 6 }}>
                      {czlonek && (
                        <Pressable style={[st.przyciskMaly, { borderColor: K.niebieski }]} onPress={() => setRozmowa(rozmowcaPracownik(s, r.rola as RolaRozmowcy, czlonek))}>
                          <TekstZIkona tekst="💬 Rozmowa" styl={[st.przyciskMalyTekst, { color: K.niebieski }]} kolorIkony={K.niebieski} />
                        </Pressable>
                      )}
                      <Pressable style={[st.przyciskMaly, { borderColor: M.akcent }]} onPress={() => setRynek(otwarty ? null : { rola: r.rola, lista: rynekSztabu(s, r.rola) })}>
                        <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>{otwarty ? "Zwiń" : czlonek ? "Zmień" : "Zatrudnij"}</Text>
                      </Pressable>
                      {czlonek && (
                        <Pressable style={[st.przyciskMaly, { borderColor: K.zielony }]} onPress={() => { const b = przedluzSztab(s, r.rola, 2); if (b) info(b); else { odswiez(); info(`✓ Umowa przedłużona — ${imieINazwisko(czlonek)} do końca sezonu ${sezonTxt(sztab[r.rola]?.kontraktDo ?? s.sezon)}.`); } }}>
                          <Text style={[st.przyciskMalyTekst, { color: K.zielony }]}>Przedłuż +2</Text>
                        </Pressable>
                      )}
                      {czlonek && (
                        <Pressable style={[st.przyciskMaly, { borderColor: K.czerwony }]} onPress={() => {
                          const lic = wymogiLicencyjne(klub.poziom).some((x) => x.rola === r.rola);
                          potwierdz(`Zwolnić: ${imieINazwisko(czlonek)} (${r.nazwa})?\n\nMoże to oznaczać odprawę z kasy klubu.${lic ? "\n⚠ Ta rola jest wymagana w licencji PZPN — w trakcie sezonu masz 60 dni na następcę (potem kara co 4 tygodnie); brak przy kontroli w 3. kolejce = kara finansowa." : ""}`, () => { zwolnijSztab(s, r.rola); odswiez(); }, "Zwolnij");
                        }}>
                          <Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>Zwolnij</Text>
                        </Pressable>
                      )}
                    </View>
                  </View>
                  {otwarty && (
                    <View style={{ marginTop: 8, borderTopWidth: 1, borderTopColor: K.linia, paddingTop: 6 }}>
                      <Text style={[st.maly, { marginBottom: 4 }]}>Rynek wolnych specjalistów — wybierz długość kontraktu:</Text>
                      {rynek!.lista.map((kand, i) => (
                        <View key={kand.id ?? i} style={{ paddingVertical: 5, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }}>
                          <View style={[st.wiersz, { gap: 8 }]}>
                            <TwarzSztabu s={s} klubId={null} osobaId={`${imieINazwisko(kand)}`} seed={`${imieINazwisko(kand)}`} rozmiar={30} wiek={wiekOsoby(s, kand)} rola="sztab" kraj={kand.kraj} dna={dnaKandydataSztabu(kand)} />
                            <View style={{ flex: 1 }}>
                              <Text style={[st.tekst, { fontSize: 14 }]}>{narodowoscKraju(kand.kraj)?.flaga ?? "🇵🇱"} {kand.imie} {kand.nazwisko}</Text>
                              <Text style={[st.maly, { fontSize: 11 }]}>🎂 {urodzony(kand.id ?? kand.imie + kand.nazwisko, kand.wiek, s.sezon)}{kand.kraj && kand.kraj !== "Polska" ? ` · ${NAZWA_JEZYKA[jezykKraju(kand.kraj)]}, polski ${Math.round(kand.polski ?? 0)}%` : ""}</Text>
                              <BudowaInfo b={budowaPracownika(kand)} maly />
                              <Text style={st.maly}><Text style={{ color: M.akcent }}>{gwiazdki(kand.poziom)}</Text> · {zlMies(s, kand.pensja)} · podpis {zl(kand.pensja * 4)}</Text>
                              <Text style={[st.maly, { fontSize: 11 }]}>🎓 {kwalifikacjaSztabu({ ...kand, rola: r.rola })}{kand.specjalizacja ? ` · ${kand.specjalizacja}` : ""}</Text>
                            </View>
                          </View>
                          <View style={[st.wiersz, { gap: 6, marginTop: 4, flexWrap: "wrap" }]}>
                            {[1, 2, 3].map((lata) => (
                              <Pressable key={lata} style={[st.przyciskMaly, { borderColor: K.zielony }]} onPress={() => {
                                const b = zatrudnijSztab(s, r.rola, kand, lata);
                                if (b) info(b); else { setRynek(null); odswiez(); }
                              }}>
                                <Text style={[st.przyciskMalyTekst, { color: K.zielony }]}>Podpisz {lata} {lata === 1 ? "rok" : "lata"}</Text>
                              </Pressable>
                            ))}
                          </View>
                        </View>
                      ))}
                    </View>
                  )}
                </View>
              );
            })}

            {!reszta ? <Text style={[st.maly, { marginTop: 12 }]}>Wczytuję personel, licencję i języki…</Text> : (<>
            <Text style={[st.naglowek, { marginTop: 12 }]}>Cały sztab i personel klubu</Text>
            {widoczne >= ROLE_SZTABU.length ? <PersonelKlubu s={s} odswiez={odswiez} onRozmowa={setRozmowa} /> : <Text style={st.maly}>Wczytywanie personelu…</Text>}

            <Text style={[st.naglowek, { marginTop: 12 }]}>Licencja i języki</Text>
            {/* licencja trenerska UEFA */}
            {(() => { const cel = nastepnaLicencja(s); const wym = wymaganaLicencja(s.kluby[s.mojKlub].poziom, s.ligi[s.kluby[s.mojKlub].poziom - 1]?.nazwa, s.sciezka); const k = cel ? KURSY[cel] : null; return (
              <View style={[st.karta, { marginHorizontal: 0, marginBottom: 10 }]}>
                <Text style={st.naglowek}>🎓 Licencja trenerska UEFA</Text>
                <Text style={st.maly}>Masz: <Text style={{ color: K.tekst, fontWeight: "800" }}>UEFA {s.trenerLicencja ?? "C"}</Text> · Twoja liga wymaga: UEFA {wym} · dorobek: {punktyDorobku(s)} pkt</Text>
                {s.kursLicencji ? <Text style={[st.maly, { color: M.akcent, marginTop: 4 }]}>📚 Trwa kurs UEFA {s.kursLicencji.cel} — zostało {s.kursLicencji.pozostalo} tyg., potem egzamin. Do tego czasu prowadzisz zespół warunkowo.</Text>
                  : k && cel ? (<>
                    <Text style={[st.maly, { marginTop: 4 }]}>{k.opis} Koszt {zl(k.koszt)}, {odm(k.tygodnie, "tydzień", "tygodnie", "tygodni")}, wymagany dorobek {k.pkt} pkt.</Text>
                    <Pressable onPress={() => { const b = zapiszNaKurs(s); if (b) info(b); odswiez(); }} style={[st.przyciskMaly, { marginTop: 6, alignItems: "center", borderColor: M.akcent }]}><Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>Zapisz się na kurs UEFA {cel}</Text></Pressable>
                  </>) : <Text style={[st.maly, { marginTop: 4 }]}>Najwyższa licencja — UEFA Pro.</Text>}
              </View>); })()}
            {/* języki: tłumacz klubowy i kurs polskiego dla obcokrajowców */}
            {(() => {
              const k = s.kluby[s.mojKlub];
              const obcy = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.kraj && z.kraj !== "Polska");
              const slabo = obcy.filter((z) => polski(z!) < 55);
              return (
                <View style={[st.karta, { marginHorizontal: 0, marginBottom: 10 }]}>
                  <Text style={st.naglowek}>🗣 Języki w szatni</Text>
                  <Text style={st.maly}>Obcokrajowców: {obcy.length} · słabo mówiących po polsku: {slabo.length}{slabo.length ? ` (${slabo.slice(0, 4).map((z) => `${z!.nazwisko} — ${NAZWA_JEZYKA[jezykZawodnika(z!)]}, ${Math.round(polski(z!))}%`).join("; ")})` : ""}</Text>
                  <Text style={[st.naglowek, { marginTop: 8 }]}>👥 Tłumacze klubu</Text>
                  <Text style={[st.maly, { fontSize: 11.5, marginBottom: 4 }]}>Tłumacze i kursy płatne co tydzień (/tydz.), sztab — umowy miesięczne (zł/mies.).</Text>
                  {potrzebneJezyki(s).length ? <Text style={st.maly}>Szatnia potrzebuje: {potrzebneJezyki(s).map((j) => `${NAZWA_JEZYKA[j]}${tlumaczDla(s, j) ? " ✓" : " ✗"}`).join(", ")}</Text> : <Text style={st.maly}>Wszyscy dogadują się po polsku — tłumacz niepotrzebny.</Text>}
                  {tlumaczeKlubu(s).map((t) => (
                    <View key={t.id} style={[st.wiersz, { marginTop: 6, gap: 8 }]}>
                      <View style={{ flex: 1 }}>
                        <Text style={[st.tekst, { fontSize: 13.5 }]}>{t.imie} {t.nazwisko} · {"★".repeat(t.jakosc)}{"☆".repeat(5 - t.jakosc)}</Text>
                        <Text style={[st.maly, { fontSize: 11 }]}>🎂 {urodzony(t.id, t.wiek, s.sezon)} · języki: {t.jezyki.map((j) => NAZWA_JEZYKA[j as Jezyk]).join(", ")} · {zl(t.pensja)}/tydz.</Text>
                      </View>
                      <Pressable onPress={() => potwierdz(`Zwolnić tłumacza ${imieINazwisko(t)}? Zawodnicy słabo mówiący po polsku stracą pomoc w rozmowach.`, () => { zwolnijTlumacza(s, t.id); odswiez(); }, "Zwolnij")} style={[st.przyciskMaly, { borderColor: K.czerwony }]}><Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>Zwolnij</Text></Pressable>
                    </View>))}
                  <Pressable onPress={() => { setRynekTl(!rynekTl); if (!rynekTl) rynekTlumaczy(s); }} style={[st.przyciskMaly, { marginTop: 8, alignItems: "flex-start" }]}><Text style={st.przyciskMalyTekst}>{rynekTl ? "▲ Ukryj kandydatów" : "＋ Zatrudnij tłumacza (kandydaci)"}</Text></Pressable>
                  {rynekTl && (<>
                    {rynekTlumaczy(s).map((t) => (
                      <View key={t.id} style={[st.wiersz, { marginTop: 6, gap: 8 }]}>
                        <View style={{ flex: 1 }}>
                          <Text style={[st.tekst, { fontSize: 13 }]}>{t.imie} {t.nazwisko} · {"★".repeat(t.jakosc)}{"☆".repeat(5 - t.jakosc)}</Text>
                          <Text style={[st.maly, { fontSize: 11 }]}>🎂 {urodzony(t.id, t.wiek, s.sezon)} · {t.jezyki.map((j) => `${NAZWA_JEZYKA[j as Jezyk]}${potrzebneJezyki(s).includes(j as Jezyk) ? " ★" : ""}`).join(", ")} · {zl(pensjaTlumacza(t.jakosc, t.jezyki.length, k.poziom))}/tydz.</Text>
                        </View>
                        <Pressable onPress={() => { const b = zatrudnijTlumacza(s, t); if (b) info(b); odswiez(); }} style={[st.przyciskMaly, { borderColor: K.zielony }]}><Text style={[st.przyciskMalyTekst, { color: K.zielony }]}>Zatrudnij</Text></Pressable>
                      </View>))}
                    <Pressable onPress={() => { rynekTlumaczy(s, true); odswiez(); }} style={{ marginTop: 6 }}><Text style={[st.maly, { color: K.niebieski }]}>⟳ Inni kandydaci</Text></Pressable>
                  </>)}
                  <Text style={[st.maly, { fontSize: 10.5, marginTop: 4 }]}>Tłumacz pomaga tylko w swoich językach: w szatni, na odprawach, w rozmowach i na konferencjach. Członek sztabu-cudzoziemiec z tłumaczem pracuje prawie na pełnych obrotach. ★ — język potrzebny Twojej szatni.</Text>
                  <Pressable onPress={() => { s.kursPolskiego = !s.kursPolskiego; odswiez(); }} style={[st.przyciskMaly, { marginTop: 6, alignItems: "flex-start", borderColor: s.kursPolskiego ? K.zielony : K.linia }]}>
                    <Text style={st.przyciskMalyTekst}>{s.kursPolskiego ? "✅" : "⬜"} Kurs języka polskiego — {zl(kosztKursu(k.poziom))}/tydz.</Text>
                    <Text style={[st.maly, { fontSize: 11 }]}>Lektorka 2× w tygodniu po treningu. Nauka ok. 2,5× szybsza (Słowianie i młodzi najszybciej).</Text>
                  </Pressable>
                  <Text style={[st.naglowek, { marginTop: 10 }]}>🎓 Twoje języki (trener)</Text>
                  {Object.entries(jezykiTrenera(s)).filter(([, v]) => (v ?? 0) > 0).map(([j, v]) => (
                    <View key={j} style={{ marginTop: 4 }}>
                      <Text style={st.maly}><Text style={{ color: K.tekst, fontWeight: "700" }}>{NAZWA_JEZYKA[j as Jezyk]}</Text> · {Math.round(v ?? 0)}% — {poziomJezykaTrenera(v ?? 0)}{s.naukaJezykaTrenera === j ? " · 📚 trwa kurs" : ""}</Text>
                      <View style={{ height: 4, backgroundColor: K.karta2, borderRadius: 2, marginTop: 2 }}><View style={{ width: `${Math.round(v ?? 0)}%`, height: 4, backgroundColor: M.akcent, borderRadius: 2 }} /></View>
                    </View>))}
                  <Text style={[st.maly, { marginTop: 6 }]}>Ucz się języka (kurs {zl(kosztKursuTrenera(k.poziom))}/tydz., szybciej, gdy masz w kadrze zawodników mówiących tym językiem). Im lepiej znasz język zawodnika, tym lepiej rozumie Twoje odprawy i rozmowy.</Text>
                  <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 5, marginTop: 6 }}>
                    {JEZYKI_DO_NAUKI.map((j) => <Pressable key={j} onPress={() => { s.naukaJezykaTrenera = s.naukaJezykaTrenera === j ? undefined : j; jezykiTrenera(s); odswiez(); }} style={[st.chip, { marginBottom: 0, paddingVertical: 4 }, s.naukaJezykaTrenera === j && st.chipAktywny]}><Text style={{ color: s.naukaJezykaTrenera === j ? K.naZlocie : K.tekst, fontSize: 11.5 }}>{NAZWA_JEZYKA[j]}{obcy.some((z) => jezykZawodnika(z!) === j) ? " ★" : ""}</Text></Pressable>)}
                  </View>
                  <Text style={[st.maly, { fontSize: 10.5, marginTop: 4 }]}>★ — język, którym mówi ktoś z Twojej kadry. Jeden kurs naraz; dotknij ponownie, by przerwać.</Text>
                </View>
              );
            })()}
            <SkautPanel s={s} odswiez={odswiez} profil={setProfil} />
            {(s.odkryci ?? []).length > 0 && (
              <View style={[st.karta, { marginHorizontal: 0, marginBottom: 8 }]}>
                <Text style={[st.maly, { marginBottom: 4 }]}>🌱 Odkryte talenty (watchlista akademii — dorastają co sezon):</Text>
                {(s.odkryci ?? []).map((id) => {
                  const z = s.zawodnicy[id];
                  if (!z) return null;
                  const minW = wiekMinimalny(z);
                  const moze = z.wiek >= minW;
                  const fl = narodowoscKraju(z.kraj)?.flaga ?? "🇵🇱";
                  return (
                    <View key={id} style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 4, borderTopWidth: 1, borderTopColor: K.linia }]}>
                      <Pressable style={{ flex: 1 }} onPress={() => setProfil(id)}>
                        <Text style={[st.tekst, { fontSize: 14 }]} numberOfLines={1}>{fl} {z.imie} {z.nazwisko}</Text>
                        <Text style={st.maly}>{z.wiek} l. · {z.poz} · OVR {Math.floor(z.umiej)} · <Text style={{ color: M.akcent }}>pot. {tekstPotencjalu(s, z)}</Text></Text>
                      </Pressable>
                      <Pressable disabled={!moze} style={[st.przyciskMaly, { borderColor: moze ? K.zielony : K.szary, opacity: moze ? 1 : 0.5 }]} onPress={() => { const b = sciagnijTalent(s, id); if (b) info(b); else odswiez(); }}>
                        <Text style={[st.przyciskMalyTekst, { color: moze ? K.zielony : K.szary }]}>{moze ? "Ściągnij ›" : `od ${minW} l.`}</Text>
                      </Pressable>
                      <Pressable style={[st.przyciskMaly, { borderColor: K.czerwony, marginLeft: 6, paddingHorizontal: 10 }]} onPress={() => { s.odkryci = (s.odkryci ?? []).filter((x) => x !== id); if (!s.zawodnicy[id]?.klubId && !s.wolni.includes(id)) s.wolni.push(id); odswiez(); }}>
                        <Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>✕</Text>
                      </Pressable>
                    </View>
                  );
                })}
              </View>
            )}

            </>)}
    </ArkuszEkranu>
  );
}
