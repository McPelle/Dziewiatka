import { dlaczegoNieGra, wymogiPrzedMeczem } from "../engine/asystentPrzepisow";
import { zlMies } from "../engine/przepisyKadrowe/pensje"; // punkt 43 (#19): pensje w zł/mies.
import { czyUE, limitSpozaUE } from "../engine/mecz";
import { EdytorZawodnika } from "./EdytorZawodnika";
import { EkranRezerw, maZespolyRezerw } from "./rezerwy/EkranRezerw"; // Skład → Rezerwy (plan zejść, przesunięcia, sekcja rezerw)
import { ZgloszenieKadry } from "./kadryLimity/ZgloszenieKadry"; // limity kadr: lista zgłoszeń, ostrzeżenie, rezerwy
import { KapitanowieWybor } from "./KapitanowieWybor";
import { useState } from "react";
import { Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { zl } from "./format";
import { tekstRocznika } from "./wiekOsoby";
import { autoSklad, FORMACJE, POZYCJE, przydzielSloty, silaSkladu } from "../engine/mecz";
import { SKROT_POZ } from "../data/pozycje";
import { dataKontraktu, jestMlodziezowcem, liczySieJakoMlodziezowiec, wymogMlodziezowca } from "../engine/swiat";
import { domyslnyWykonawca, poziomAkademii, treningiMoje, ustawWykonawca, wykonawca, zwolnijZawodnika } from "../engine/sezon";
import type { StanGry, Zawodnik } from "../engine/types";
import { Akademia } from "./Akademia";
import { BoiskoEdytor } from "./BoiskoEdytor";
import { Trening } from "./Trening";
import { fokus, intensywnosc } from "../engine/trening";
import { barwyKlubu } from "./barwy";
import { ProfilZawodnika } from "./ProfilZawodnika";
import { TaktykaPanel } from "./TaktykaPanel";
import { um } from "../engine/umiejetnosci";
import { etykietaFormacji } from "../engine/generatorTaktyki/formacje";
import { etapUrazu } from "../engine/urazy";
import { TwarzZawodnika } from "./Twarz";
import { CZCIONKA, K, KOLOR_POZ, st } from "./styl";
import { NaglowekArkusza } from "./ds/naglowki"; // 1.16: nagłówek okna z systemu wizualnego
import { M } from "./motyw";
import { kolorOceny, OcenaOVR, PlakietkaPoz, PustyStan, Sekcja, Zakladki } from "./komponenty";
import { NaglowekZakladki } from "./ds/ekrany";
import { KartkiDruzyny } from "./statystykiLigowe/KartkiDruzyny"; // punkt 39
import { MiniForma } from "./statystykiLigowe/StatystykiZawodnika"; // punkt 35: forma 5 ostatnich ocen
import { KolumnyUkladu } from "./ds/uklad";
import { useUklad } from "./ds/responsywnosc";
import { useStopniowo, wierszWirtualny } from "./ds/listaStopniowa";
import { rozmiarNazwy, szerNazwyKadry } from "./ds/tekst"; // P6: wirtualizacja długiej listy kadry
import { KafelIkony, TekstZIkona } from "./Ikona";
import { imieINazwisko } from "../engine/odmiana";
import { odm } from "../engine/losuj";
import { TRYBY, zastosujTryb } from "../engine/generatorTaktyki"; // tryby asystenta AUTO
import { TrybyAsystenta } from "./taktyka/TrybyAsystenta";


export function Sklad({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [tworz, setTworz] = useState(false);
  const [nazwaSkladu, setNazwaSkladu] = useState("");
  const [infoZapis, setInfoZapis] = useState<string | null>(null);
  const [profil, setProfil] = useState<string | null>(null);
  const [akademia, setAkademia] = useState(false);
  const [trening, setTrening] = useState(false);
  const [sfg, setSfg] = useState<"karne" | "wolne" | "rozne" | null>(null);
  const [boisko, setBoisko] = useState(false);
  const [widok, setWidok] = useState<"kadra" | "taktyka" | "klub" | "rezerwy" | "kartki">("kadra");
  const t = s.taktyka;
  const kadra = [...s.kluby[s.mojKlub].zawodnicy, ...(s.powolaniKlubowi ?? [])]
    .map((id) => s.zawodnicy[id]).filter(Boolean)
    .sort((a, b) => POZYCJE.indexOf(a.poz) - POZYCJE.indexOf(b.poz) || b.umiej - a.umiej);
  const sila = silaSkladu(s, t.sklad, t.formacja, !!t.reczneSloty);
  const pozM = s.kluby[s.mojKlub].poziom; const wymM = wymogMlodziezowca(pozM, s.sciezka, s.ligi[pozM - 1]?.nazwa); const ileM = t.sklad.filter((id) => s.zawodnicy[id] && liczySieJakoMlodziezowiec(s.zawodnicy[id], pozM, s.sciezka)).length; const maMlodziezowca = ileM >= wymM;
  const f = FORMACJE[t.formacja];
  const u = useUklad(); const szerNazwy = szerNazwyKadry(u.kolumny > 1 ? Math.min(u.maxTresc, u.szer - u.szerMenu) / 2 : Math.min(u.szer - u.szerMenu, u.maxTresc)); // P10: miejsce na nazwisko w wierszu
  const widoczne = useStopniowo(kadra.length); let przes = 0; // P6: wiersze kadry partiami (portrety 3D nie blokują wejścia)
  const niedostepnych = kadra.filter((z) => z.kontuzja > 0 || z.zawieszenie > 0 || s.niedostepni[z.id]).length;
  const wSkladzie = (poz: string) => t.sklad.filter((id) => s.zawodnicy[id]?.poz === poz).length;

  const [powod, setPowod] = useState<ReturnType<typeof dlaczegoNieGra>>(null);
  const przelacz = (z: Zawodnik) => {
    if (z.kontuzja > 0 || z.zawieszenie > 0 || s.niedostepni[z.id]) { setPowod(dlaczegoNieGra(s, z)); return; }
    t.auto = false;
    t.reczneSloty = false;
    const brW = t.sklad.find((x) => s.zawodnicy[x]?.poz === "BR");
    if (t.sklad.includes(z.id)) t.sklad = t.sklad.filter((x) => x !== z.id);
    else if (z.poz === "BR" && brW) t.sklad = t.sklad.map((x) => (x === brW ? z.id : x)); // bramkarz tylko w bramce: drugi bramkarz zmienia pierwszego, nie gra w polu
    else if (t.sklad.length < 11) t.sklad = [...t.sklad, z.id];
    t.plan = { formacja: t.formacja, sklad: [...t.sklad], reczneSloty: false }; // ręczny wybór — zostaje po kolejce
    odswiez();
  };

  return (
    <ScrollView style={st.ekran} contentContainerStyle={{ paddingBottom: 30 }}>
      {tworz && <EdytorZawodnika s={s} zawodnikId={null} nowy onClose={() => setTworz(false)} odswiez={odswiez} />}
      {/* belka ekranu (ds/ekrany → NaglowekZakladki): kadra, ustawienie, siła formacji — liczby jak na tablicy trenera */}
      <NaglowekZakladki ikona="👥" nadtytul={`Kadra · ${odm(kadra.length, "zawodnik", "zawodników", "zawodników")}`} tytul={s.kluby[s.mojKlub].nazwa}
        podtytul={`${etykietaFormacji(t.formacja).dopisek ? `${etykietaFormacji(t.formacja).uklad} ${etykietaFormacji(t.formacja).dopisek}` : etykietaFormacji(t.formacja).uklad}${niedostepnych ? ` · niedostępni: ${niedostepnych}` : " · wszyscy do dyspozycji"}`}
        statystyki={[
          { e: "Układ", v: etykietaFormacji(t.formacja).uklad, kolor: M.akcent },
          { e: "Skład", v: `${t.sklad.length}/11`, kolor: t.sklad.length === 11 ? K.zielony : K.czerwony },
          { e: "Atak", v: sila.atak.toFixed(0), kolor: kolorOceny(sila.atak) },
          { e: "Obrona", v: sila.obrona.toFixed(0), kolor: kolorOceny(sila.obrona) },
        ]} />
      <Pressable onPress={() => setBoisko(true)} accessibilityRole="button" style={({ pressed }) => [st.karta, st.wiersz, { gap: 12, borderColor: M.akcentBrzeg, overflow: "hidden", transform: [{ scale: pressed ? 0.985 : 1 }], justifyContent: "space-between" }]}>
        <KafelIkony znak="⚽" rozmiar={42} />
        <View style={{ flex: 1 }}>
          <Text style={{ color: K.tekst, fontSize: 16, fontWeight: "900", fontFamily: CZCIONKA }}>Ustaw skład na boisku</Text>
          <Text style={{ color: K.szary, fontSize: 12.5, marginTop: 2, fontFamily: CZCIONKA }}>Przeciągaj zawodników palcem na pozycje na boisku.</Text>
        </View>
        <Text style={{ color: M.akcent, fontSize: 22, fontWeight: "900" }}>›</Text>
      </Pressable>
      <BoiskoEdytor s={s} widoczny={boisko} onClose={() => setBoisko(false)} odswiez={odswiez} />
      <Zakladki opcje={maZespolyRezerw(s) ? [["kadra", "Kadra"], ["taktyka", "Taktyka"], ["rezerwy", "Rezerwy"], ["kartki", "Kartki"], ["klub", "Ust."]] /* 5 zakładek na 390 px — bez ikon, żeby nazwy się mieściły */ : [["kadra", "👥 Kadra"], ["taktyka", "📋 Taktyka"], ["kartki", "Kartki"], ["klub", "⚙️ Ust."]]} wartosc={widok} na={setWidok} />
      {widok === "rezerwy" && <EkranRezerw s={s} odswiez={odswiez} />}
      {widok === "kartki" && <KartkiDruzyny s={s} onZawodnik={setProfil} />}
      {widok === "kadra" && <>
        <Sekcja tytul="Wybór jedenastki" ikona="🤖">
            <View style={[st.wiersz, { justifyContent: "space-between", marginTop: 4 }]}>
              <Text style={st.maly}>
                Skład {t.sklad.length}/11 · atak {sila.atak.toFixed(0)} · obrona {sila.obrona.toFixed(0)}
              </Text>
              <Pressable
                style={[st.przyciskMaly, t.auto && { borderColor: M.akcent }]}
                onPress={() => { t.auto = !t.auto; t.reczneSloty = false; if (t.auto) { const p = zastosujTryb(s, t.asystent?.tryb ?? "auto"); if (!p?.poprawny) { t.sklad = autoSklad(s, s.mojKlub, t.formacja); t.reczneSloty = true; t.plan = undefined; } } else t.plan = { formacja: t.formacja, sklad: [...t.sklad], reczneSloty: false }; odswiez(); }}
              >
                <Text style={[st.przyciskMalyTekst, t.auto && { color: M.akcent }]}>{t.auto ? "✓ AUTO (asystent)" : "AUTO (asystent)"}</Text>
              </Pressable>
            </View>
            <Text style={[st.maly, { marginTop: 4, color: t.auto ? M.akcent : K.zielony }]}>
              {t.auto ? `🤖 Asystent (tryb: ${TRYBY[t.asystent?.tryb ?? "auto"].krotko.toLowerCase()}) przygotowuje przed każdym meczem całą drużynę: skład, ławkę, ustawienie, role i zadania, instrukcje, stałe fragmenty, kapitana, plany na wynik i zmiany — wg przepisów meczu (Taktyka → Asystent trenera → Odprawa).` : t.plan ? "📌 Twój skład jest zapamiętany — po każdej kolejce wraca dokładnie ten sam. Za niedostępnych (kontuzja, kartki) wchodzi rezerwowy na tę samą pozycję, a po meczu Twoja jedenastka wraca." : "Ustaw skład ręcznie albo włącz auto skład."}
            </Text>
            {/* Tryby asystenta (generatorTaktyki): każdy przygotowuje CAŁĄ drużynę — skład, ławkę, formację, role, instrukcje, SFG, plany i zmiany */}
            <TrybyAsystenta s={s} odswiez={odswiez} />
            {(() => { // ostrzeżenia o ustawieniu
              const pr = przydzielSloty(s, t.sklad, t.formacja, !!t.reczneSloty);
              const zle = pr.filter((r) => r.id && ((s.zawodnicy[r.id]?.poz === "BR") !== (r.slot === "BR")));
              const bezBr = !t.sklad.some((id) => s.zawodnicy[id]?.poz === "BR");
              if (!zle.length && !bezBr) return null;
              return <Text style={[st.maly, { marginTop: 6, color: K.czerwony, fontWeight: "700" }]}>⚠ {bezBr ? "W składzie nie ma bramkarza! " : ""}{zle.map((r) => `${s.zawodnicy[r.id!].nazwisko} gra na pozycji ${r.slot}`).join(", ")}{zle.length ? " — bramkarz w polu albo zawodnik z pola w bramce traci większość umiejętności." : ""}</Text>;
            })()}
            <Text style={[st.maly, { marginTop: 8 }]}>
              Potrzeba: {POZYCJE.map((p) => `${p} ${wSkladzie(p)}/${f[p]}`).join(" · ")}. Dotknij zawodnika, żeby go wstawić lub zdjąć
              (wyłącza auto skład).
            </Text>
            {(() => { const pz = s.kluby[s.mojKlub].poziom; const lim = limitSpozaUE(pz, s.sciezka, s.ligi[pz - 1]?.nazwa); if (lim >= 99) return null;
              const ile = s.taktyka.sklad.filter((id) => s.zawodnicy[id] && !czyUE(s.zawodnicy[id]) && !(pz >= 5 && s.zawodnicy[id].kraj === "Ukraina")).length;
              if (!ile && !s.kluby[s.mojKlub].zawodnicy.some((id) => s.zawodnicy[id] && !czyUE(s.zawodnicy[id]))) return null;
              return <Text style={[st.maly, { marginTop: 6, color: ile <= lim ? K.zielony : K.czerwony, fontWeight: "700" }]}>{ile <= lim ? `🟢 Zawodnicy spoza UE na boisku: ${ile}/${lim} — OK` : `⚠ Zawodników spoza UE na boisku: ${ile}, limit ${lim} — asystent wymieni nadmiarowych przed meczem`}{pz >= 5 ? " (Ukraińcy nie liczą się do limitu ZPN)" : ""}</Text>; })()}
            {wymM > 0 && (
              <Text style={[st.maly, { marginTop: 6, color: maMlodziezowca ? K.zielony : K.czerwony, fontWeight: "700" }]}>
                {maMlodziezowca ? `🟢 Młodzieżowcy (${tekstRocznika(s.sezon)}) w składzie: ${ileM}/${wymM} — OK` : `⚠ Młodzieżowcy w składzie: ${ileM}/${wymM}! Muszą grać cały mecz — inaczej walkower 0:3 (przepis PZPN).`}
                {s.mlodziezoweWystepy != null ? `  ·  wystąpień młodzieżowców w sezonie: ${s.mlodziezoweWystepy}` : ""}
              </Text>
            )}
        </Sekcja>
        <ZgloszenieKadry s={s} odswiez={odswiez} />
        <KolumnyUkladu maks={2}>
        {POZYCJE.map((poz) => {
          const lista = kadra.filter((z) => z.poz === poz);
          const od = przes; przes += lista.length;
          return (
            <Sekcja key={poz} tytul={{ BR: "Bramkarze", OBR: "Obrońcy", POM: "Pomocnicy", NAP: "Napastnicy" }[poz] ?? poz} akcent={KOLOR_POZ[poz]}
              prawy={<Text style={{ color: K.szary, fontSize: 12, fontWeight: "800", fontFamily: CZCIONKA }}>XI {wSkladzie(poz)}/{f[poz]} · {lista.length}</Text>}>
              {lista.length === 0 && <PustyStan maly ikona="👤" tytul="Brak zawodników na tej pozycji" podpowiedz="Poszukaj na rynku (Transfery) albo w akademii." />}
              {lista.slice(0, Math.max(0, widoczne - od)).map((z, idx) => {
                const gra = t.sklad.includes(z.id);
                const brak = z.kontuzja > 0 ? `🚑 ${z.uraz ? `${z.uraz.typ} · wraca za ${odm(etapUrazu(s, z)?.dni ?? 0, "dzień", "dni", "dni")}` : `kontuzja ${z.kontuzja} kol.`}` : z.zawieszenie > 0 ? `⛔ pauza ${z.zawieszenie} kol.` : s.niedostepni[z.id];
                const rok = dataKontraktu(z.kontraktDo).split(" ").pop();
                return (
                  <View key={z.id} style={[st.wiersz, { paddingVertical: 8, minHeight: 58, borderTopWidth: idx ? 1 : 0, borderTopColor: K.linia, opacity: brak ? 0.5 : 1 }, wierszWirtualny(62)]}>
                    <Pressable onPress={() => przelacz(z)} hitSlop={8} accessibilityLabel={gra ? `Zdejmij ${z.nazwisko} ze składu` : `Wstaw ${z.nazwisko} do składu`}
                      style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: gra ? M.akcent : "rgba(255,255,255,0.04)", borderWidth: 1.5, borderColor: gra ? M.akcent : K.liniaMocna, marginRight: 10, alignItems: "center", justifyContent: "center" }}>
                      {gra && <Text style={{ color: K.naZlocie, fontWeight: "900" }}>✓</Text>}
                    </Pressable>
                    <Pressable onPress={() => setProfil(z.id)} style={{ marginRight: 10 }}>
                      <TwarzZawodnika s={s} z={z} rozmiar={40} />
                    </Pressable>
                    <Pressable style={{ flex: 1, minWidth: 0 }} onPress={() => setProfil(z.id)} accessibilityLabel={`Profil ${imieINazwisko(z)}`}>
                      {/* P10: długie nazwiska („44 Apostolos Konstantopoulos”) — mniejsza czcionka i 2. linia zamiast „…” (ds/tekst) */}
                      <Text style={{ color: K.tekst, ...rozmiarNazwy(`${z.numer ?? ""} ${z.imie} ${z.nazwisko}${jestMlodziezowcem(z) || z.kartki > 0 || z.prosiOTransfer ? " 🟢🟨" : ""}`, szerNazwy), fontWeight: "800", fontFamily: CZCIONKA }} numberOfLines={2}>
                        <Text style={{ color: K.szary, fontWeight: "700" }}>{z.numer ? `${z.numer} ` : ""}</Text>{z.imie} {z.nazwisko}{jestMlodziezowcem(z) ? " 🟢" : ""}{z.kartki > 0 ? ` 🟨${z.kartki}` : ""}{z.prosiOTransfer ? " ✈" : ""}
                      </Text>
                      <View style={[st.wiersz, { gap: 6, marginTop: 3 }]}>
                        <PlakietkaPoz poz={z.poz} etykieta={z.pozS ? SKROT_POZ[z.pozS] : z.poz} maly />
                        <MiniForma z={z} />
                        <Text style={{ flex: 1, color: brak ? K.czerwony : K.szary, fontSize: 12.5, lineHeight: 16, fontFamily: CZCIONKA }} numberOfLines={2}>
                          {brak ? brak : `${z.wiek} l. · do ${rok} · ${zlMies(s, z.pensja)}${z.pozycjeDodatkowe?.length ? ` · też ${z.pozycjeDodatkowe.map((p) => SKROT_POZ[p]).join(", ")}` : ""}`}
                        </Text>
                      </View>
                    </Pressable>
                    <Pressable onPress={() => setProfil(z.id)} style={{ marginLeft: 8 }} accessibilityLabel={`OVR ${Math.floor(z.umiej)}`}>
                      <OcenaOVR v={z.umiej} rozmiar={40} podpis={`pot. ${Math.floor(z.potencjal)}`} />
                    </Pressable>
                  </View>
                );
              })}
            </Sekcja>
          );
        })}
        </KolumnyUkladu>
        <Text style={[st.maly, { marginHorizontal: 12, marginTop: 10 }]}>Dotknij kółka, by wstawić/zdjąć ze składu. Dotknij nazwiska, by otworzyć profil (kontrakt, morale, kariera).</Text>
        <Pressable onPress={() => setTworz(true)} style={[st.przyciskMaly, { marginHorizontal: 12, marginTop: 12, minHeight: 44, justifyContent: "center", alignItems: "center" }]}>
          <TekstZIkona tekst={`➕ Stwórz zawodnika (kreator twarzy albo własne zdjęcie)`} styl={st.przyciskMalyTekst} />
        </Pressable>
      </>}
      {widok === "taktyka" && <TaktykaPanel s={s} odswiez={odswiez} />}
      {widok === "klub" && <>
        <Sekcja tytul="Trening i akademia" ikona="🏋️">
          <Pressable style={[st.karta, { marginTop: 4, marginHorizontal: 0 }]} onPress={() => setTrening(true)}>
            <View style={[st.wiersz, { justifyContent: "space-between", alignItems: "center" }]}>
              <View style={{ flex: 1, marginRight: 8 }}>
                <Text style={[st.tekst, { fontWeight: "700" }]}>
                  {s.treningAuto ? "🧠 Prowadzi sztab" : fokus(s).ikona + " " + fokus(s).etykieta} · {intensywnosc(s).ikona} {intensywnosc(s).etykieta}
                </Text>
                <Text style={st.maly}>{treningiMoje(s)}× w tygodniu · fokus, intensywność, trening indywidualny i nauka pozycji</Text>
              </View>
              <Text style={[st.przyciskMalyTekst, { color: K.niebieski }]}>Centrum ›</Text>
            </View>
          </Pressable>
          <Pressable style={[st.przyciskMaly, { marginTop: 8, alignItems: "center", borderColor: K.niebieski }]} onPress={() => setAkademia(true)}>
            <TekstZIkona tekst={`🎓 Akademia młodzieży (poziom ${poziomAkademii(s.kluby[s.mojKlub])}/5)`} styl={[st.przyciskMalyTekst, { color: K.niebieski }]} kolorIkony={K.niebieski} />
          </Pressable>
        </Sekcja>
        <Sekcja tytul="Kapitan i stałe fragmenty" ikona="©️">
          <KapitanowieWybor s={s} odswiez={odswiez} />
          <View style={{ marginTop: 6 }}>
            <Text style={st.maly}>⚽ Stałe fragmenty gry (wykonawcy):</Text>
            {([["karne", "Rzuty karne"], ["wolne", "Rzuty wolne"], ["rozne", "Rzuty rożne"]] as const).map(([r, etyk]) => {
              const id = wykonawca(s, r); const z = id ? s.zawodnicy[id] : undefined;
              const domysl = domyslnyWykonawca(s, s.mojKlub, r);
              return (
                <Pressable key={r} onPress={() => setSfg(r)} style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 3 }]}>
                  <Text style={st.maly}>{etyk}</Text>
                  <Text style={[st.maly, { color: M.akcent, fontWeight: "700" }]}>{z ? `${imieINazwisko(z)}` : "—"}{id && id === domysl ? " (auto)" : ""} ✎</Text>
                </Pressable>
              );
            })}
          </View>
        </Sekcja>
          {/* Zapisane składy */}
          <View style={st.karta}>
            <Text style={st.naglowek}>💾 Zapisane składy</Text>
            <View style={[st.wiersz, { gap: 6 }]}>
              <TextInput value={nazwaSkladu} onChangeText={setNazwaSkladu} placeholder="nazwa, np. Na derby" placeholderTextColor={K.szary} maxLength={24}
                style={[st.input, { flex: 1, minWidth: 0, width: 0, paddingVertical: 9 }]} />
              <Pressable style={[st.przyciskMaly, { minHeight: 44, justifyContent: "center", marginBottom: 0, opacity: t.sklad.length === 11 ? 1 : 0.4 }]} disabled={t.sklad.length !== 11} onPress={() => {
                const nazwa = nazwaSkladu.trim() || `Skład ${(t.zapisane?.length ?? 0) + 1}`;
                const byl = (t.zapisane ?? []).some((x) => x.nazwa === nazwa);
                t.zapisane = [...(t.zapisane ?? []).filter((x) => x.nazwa !== nazwa), { nazwa, formacja: t.formacja, sklad: [...t.sklad] }].slice(-10);
                setNazwaSkladu(""); setInfoZapis(byl ? `✓ Nadpisano skład „${nazwa}”.` : `✓ Zapisano skład „${nazwa}”.`); odswiez();
              }}><TekstZIkona tekst={`💾 Zapisz`} styl={st.przyciskMalyTekst} /></Pressable>
            </View>
            {t.sklad.length !== 11 ? <Text style={[st.maly, { marginTop: 4 }]}>Aby zapisać, ustaw 11 zawodników (teraz: {t.sklad.length}).</Text>
              : infoZapis ? <Text style={[st.maly, { marginTop: 4, color: K.zielony, fontWeight: "700" }]}>{infoZapis}</Text> : null}
            {(t.zapisane ?? []).length === 0 ? <Text style={[st.maly, { marginTop: 4 }]}>Brak zapisanych składów — ustaw jedenastkę i zapisz ją pod nazwą (np. „Liga”, „Puchar”, „Rotacja”).</Text> : null}
            {(t.zapisane ?? []).map((zs) => {
              const brak = zs.sklad.filter((id) => !s.kluby[s.mojKlub].zawodnicy.includes(id)).length;
              return (
                <View key={zs.nazwa} style={[st.wiersz, { gap: 6, marginTop: 6 }]}>
                  <Text style={[st.tekst, { flex: 1 }]} numberOfLines={1}>{zs.nazwa} <Text style={st.maly}>· {zs.formacja}{brak ? ` · ${brak} już poza klubem` : ""}</Text></Text>
                  <Pressable style={st.przyciskMaly} onPress={() => { t.formacja = zs.formacja; t.sklad = zs.sklad.filter((id) => s.kluby[s.mojKlub].zawodnicy.includes(id)); t.auto = false; t.reczneSloty = t.sklad.length === 11; t.plan = { formacja: zs.formacja, sklad: [...t.sklad], reczneSloty: t.reczneSloty }; odswiez(); }}><Text style={st.przyciskMalyTekst}>Wczytaj</Text></Pressable>
                  <Pressable style={[st.przyciskMaly, { borderColor: K.czerwony }]} onPress={() => { t.zapisane = (t.zapisane ?? []).filter((x) => x !== zs); odswiez(); }}><Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>✕</Text></Pressable>
                </View>
              );
            })}
          </View>
        <View style={[st.karta]}>
          <Text style={st.naglowek}>📋 Przepisy przed meczem</Text>
          {wymogiPrzedMeczem(s).map((w, i) => <Text key={i} style={[st.maly, { marginTop: 3 }]}>• {w}</Text>)}
          <Text style={[st.maly, { marginTop: 3 }]}>• Dotknij kółka przy niedostępnym zawodniku — asystent wyjaśni, dlaczego nie może zagrać.</Text>
        </View>
        <View style={{ marginHorizontal: 12 }}>
          {maZespolyRezerw(s) && (
            <Pressable onPress={() => setWidok("rezerwy")} accessibilityRole="button"><Text style={[st.maly, { marginTop: 4, color: M.akcent }]}>🔁 {s.kluby[s.mojKlub].rezerwaId && s.kluby[s.kluby[s.mojKlub].rezerwaId!] ? `Rezerwy: ${s.kluby[s.kluby[s.mojKlub].rezerwaId!].nazwa}` : "Zespoły klubu"} — kto schodzi na mecz, przesunięcia i powołania: zakładka Rezerwy ›</Text></Pressable>
          )}
        </View>
      </>}
      <Modal visible={!!powod} transparent animationType="fade" onRequestClose={() => setPowod(null)}>
        <Pressable onPress={() => setPowod(null)} style={{ flex: 1, backgroundColor: "rgba(0,0,0,0.6)", justifyContent: "center", padding: 20 }}>
          <View style={[st.karta, { margin: 0 }]}>
            <Text style={[st.naglowek, { marginBottom: 6 }]}>⚖️ {powod?.tytul}</Text>
            <Text style={st.tekst}>{powod?.wyjasnienie}</Text>
            <Text style={[st.maly, { marginTop: 8 }]}>Podstawa: {powod?.podstawa}</Text>
            <Text style={[st.maly, { marginTop: 10, color: M.akcent }]}>Dotknij, by zamknąć</Text>
          </View>
        </Pressable>
      </Modal>
      <ProfilZawodnika s={s} zawodnikId={profil} onClose={() => setProfil(null)} odswiez={odswiez} />
      <Akademia s={s} widoczny={akademia} onClose={() => setAkademia(false)} odswiez={odswiez} />
      <Trening s={s} widoczny={trening} onClose={() => setTrening(false)} odswiez={odswiez} otworzProfil={(id) => { setTrening(false); setProfil(id); }} />
      <Modal visible={!!sfg} transparent animationType="slide" onRequestClose={() => setSfg(null)}>
        <View style={st.zaslona}>
          <View style={[st.arkusz, { maxHeight: "80%" }]}>
            <ScrollView contentContainerStyle={{ padding: 18 }}>
              <NaglowekArkusza ikona="🎯" nadtytul="Stałe fragmenty gry" tytul={`Wykonawca: ${sfg === "karne" ? "rzuty karne" : sfg === "wolne" ? "rzuty wolne" : "rzuty rożne"}`} onZamknij={() => setSfg(null)} />
              <Pressable style={[st.przyciskMaly, { alignItems: "center", marginVertical: 8, borderColor: M.akcent }]} onPress={() => { if (sfg) ustawWykonawca(s, sfg, null); setSfg(null); odswiez(); }}>
                <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>Auto (najlepszy dostępny)</Text>
              </Pressable>
              {sfg && [...s.kluby[s.mojKlub].zawodnicy].map((id) => s.zawodnicy[id]).filter((z) => z && z.poz !== "BR")
                .sort((a, b) => {
                  const oc = (z: Zawodnik) => sfg === "karne" ? um(z, "karne") * 0.7 + um(z, "opan") * 0.3 + (z.cechy?.includes("egzekutor") ? 6 : 0) : sfg === "wolne" ? um(z, "wolne") * 0.8 + um(z, "dyst") * 0.2 : um(z, "rozne") * 0.8 + um(z, "dosr") * 0.2;
                  return oc(b) - oc(a);
                })
                .map((z) => {
                  const wybrany = s.wykonawcy?.[sfg] === z.id;
                  return (
                    <Pressable key={z.id} onPress={() => { ustawWykonawca(s, sfg, z.id); setSfg(null); odswiez(); }} style={{ paddingVertical: 8, minHeight: 44, borderTopWidth: 1, borderTopColor: K.linia }}>
                      <Text style={[st.tekst, { fontSize: 14, color: wybrany ? M.akcent : K.tekst }]} numberOfLines={1}>{z.poz} {z.imie} {z.nazwisko}{wybrany ? " ✓" : ""}</Text>
                      <Text style={[st.maly, { marginTop: 2 }]}>{sfg === "karne" ? `karne ${Math.round(um(z, "karne"))} · opanowanie ${Math.round(um(z, "opan"))}` : sfg === "wolne" ? `rzuty wolne ${Math.round(um(z, "wolne"))} · z dystansu ${Math.round(um(z, "dyst"))}` : `rożne ${Math.round(um(z, "rozne"))} · dośrodkowania ${Math.round(um(z, "dosr"))}`}</Text>
                    </Pressable>
                  );
                })}
              <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 12 }]} onPress={() => setSfg(null)}>
                <Text style={st.przyciskTekst}>Zamknij</Text>
              </Pressable>
            </ScrollView>
          </View>
        </View>
      </Modal>
    </ScrollView>
  );
}
