// Koniec kariery (łatka 2.0.5) — ekrany kariery zawodnika: propozycja zarządu (przed końcem), podsumowanie kariery
import { DrabinaLicencji } from "../trener/DrabinaLicencji"; // P111: droga UEFA C → Pro
// (statystyki, trofea, rekordy, oś czasu, galeria portretów z DNA, miejsce w historii klubu) i życie po karierze
// (ścieżki, kursy PZPN, uprawnienia, oferty pracy trenera → kariera menedżera tą samą osobą). Dane wyłącznie z silnika
// (engine/koniecKariery, engine/karieraZawodnika); teksty dla gracza bez źródeł (bezZrodel).
import { Pressable, ScrollView, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import { bezZrodel } from "../../engine/bezZrodel";
import { kzStan, zakonczKariereZawodnika, ocenaKoncaZawodnika } from "../../engine/karieraZawodnika";
import { OPIS_CZYNNIKA, SCIEZKI, ZASADY, mozeObjac, ofertyTrenera, opisKursu, przejdzDoKarieryMenedzera, sciezkiDostepne, wybierzSciezke, zapiszNaKurs, licencjaPoKarierze, type SciezkaPoKarierze } from "../../engine/koniecKariery";
import { Sekcja, WierszDanych } from "../komponenty";
import { Twarz } from "../Twarz";
import { paletaKlubu } from "../motyw";
import { CZCIONKA, K, st } from "../styl";
import { komunikat, potwierdz } from "../okna";

const sez = (x: number) => `${x}/${String((x + 1) % 100).padStart(2, "0")}`;
const PL = (x: number, m = 2) => x.toFixed(m).replace(".", ",");

/** Propozycja zarządu i ocena „czy to już czas” (ta sama ocena, której świat używa dla zawodników AI). */
export function DecyzjaOKoncu({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const kz = kzStan(s);
  if (kz.koniec) return null;
  const o = kz.druzyna === "seniorzy" ? ocenaKoncaZawodnika(s) : null;
  const p = kz.propozycjaKonca;
  const czynniki = o ? (Object.keys(o.czynniki) as (keyof typeof o.czynniki)[]).filter((k) => o.czynniki[k] >= 0.25).sort((a, b) => o.czynniki[b] - o.czynniki[a]) : [];
  return (
    <Sekcja tytul="Koniec kariery" ikona="👟">
      {p ? (
        <View style={{ marginBottom: 8 }}>
          <Text style={[st.tekst, { fontSize: 14, lineHeight: 20 }]}>{p.tekst}</Text>
          <Text style={[st.maly, { marginTop: 4 }]}>Propozycja: {p.oferta}.</Text>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 8 }}>
            <Pressable onPress={() => potwierdz("Przyjąć propozycję i zakończyć karierę? Będzie pożegnanie, podsumowanie i wybór drogi po karierze.", () => { zakonczKariereZawodnika(s, "propozycjaKlubu"); odswiez(); }, "Kończę")} accessibilityRole="button" style={[st.przycisk, { flex: 1, marginHorizontal: 0 }]}><Text style={st.przyciskTekst}>Przyjmuję</Text></Pressable>
            <Pressable onPress={() => { kz.propozycjaKonca = undefined; odswiez(); }} accessibilityRole="button" style={[st.przyciskDrugi, { flex: 1, marginHorizontal: 0 }]}><Text style={st.przyciskDrugiTekst}>Gram dalej</Text></Pressable>
          </View>
        </View>
      ) : null}
      <Text style={st.maly}>Nie ma limitu wieku — w niższych ligach gra się i po czterdziestce, a w klasach A–C nawet po pięćdziesiątce. O końcu decydujesz Ty.</Text>
      {czynniki.length ? <Text style={[st.maly, { marginTop: 4 }]}>Co podpowiada organizm i klub: {czynniki.map((k) => OPIS_CZYNNIKA[k]).join("; ")}.</Text> : null}
      <Pressable onPress={() => potwierdz("Zakończyć karierę? Klub przygotuje pożegnanie, a Ty wybierzesz drogę po karierze.", () => { zakonczKariereZawodnika(s, "wybor"); odswiez(); }, "Kończę")}
        accessibilityRole="button" style={[st.przyciskDrugi, { marginHorizontal: 0 }]}><Text style={st.przyciskDrugiTekst}>Zakończ karierę</Text></Pressable>
    </Sekcja>
  );
}

/** Zakładka „Po karierze”: podsumowanie + ścieżki + przejście w karierę trenera. */
export function PoKarierze({ s, odswiez, onKarieraTrenera }: { s: StanGry; odswiez: () => void; onKarieraTrenera?: (s: StanGry) => void }) {
  const pk = s.poKarierze;
  if (!pk) return <Text style={[st.maly, { padding: 12 }]}>Kariera trwa.</Text>;
  const p = pk.podsumowanie;
  const sc = sciezkiDostepne(s);
  const lic = licencjaPoKarierze(s);
  const oferty = lic ? ofertyTrenera(s) : [];
  const kurs = opisKursu(s);
  const wybierz = (x: SciezkaPoKarierze) => potwierdz(`Wybrać ścieżkę: ${SCIEZKI[x].nazwa}? Uprawnienia zdobyte wcześniej zostają.`, () => { try { komunikat(wybierzSciezke(s, x)); } catch (e) { komunikat(e instanceof Error ? e.message : String(e)); } odswiez(); }, "Wybieram");
  const obejmij = (klubId: string, nazwa: string) => {
    const b = mozeObjac(s, klubId); if (b) { komunikat(b); return; }
    potwierdz(`Objąć ${nazwa} jako trener? Gra przejdzie do kariery menedżera — ta sama osoba, ten sam świat (bieżący zapis kariery menedżera zostanie zastąpiony).`, () => {
      try { przejdzDoKarieryMenedzera(s, klubId); onKarieraTrenera?.(s); } catch (e) { komunikat(e instanceof Error ? e.message : String(e)); }
    }, "Obejmuję");
  };
  return (
    <View>
      <Sekcja tytul={`${p.imie} ${p.nazwisko} — kariera ${sez(p.sezonOd)}–${sez(p.sezonDo)}`} ikona="🏁">
        <WierszDanych pierwszy etyk="Wiek" wart={`${p.wiekStart}–${p.wiekKoniec} lat`} />
        <WierszDanych etyk="Mecze / gole / asysty" wart={`${p.mecze} / ${p.gole} / ${p.asysty}`} />
        {p.minuty ? <WierszDanych etyk="Minuty" wart={String(p.minuty)} /> : null}
        {p.srNota != null ? <WierszDanych etyk="Średnia not" wart={PL(p.srNota)} /> : null}
        <WierszDanych etyk="Najwyższy szczebel" wart={p.najwyzszaLiga} />
        <WierszDanych etyk="W historii klubu" wart={p.historiaKlubu.opis} />
        {p.ceremonia?.zastrzezonyNumer ? <WierszDanych etyk="Zastrzeżony numer" wart={String(p.ceremonia.zastrzezonyNumer)} kolor={K.akcent} /> : null}
      </Sekcja>
      {p.ceremonia?.opisy.length ? (
        <Sekcja tytul="Pożegnanie" ikona="🎇">{p.ceremonia.opisy.map((t, i) => <Text key={i} style={[st.tekst, { fontSize: 13.5, lineHeight: 19, marginBottom: 6 }]}>{t}</Text>)}</Sekcja>
      ) : null}
      <Sekcja tytul="Kluby" ikona="🧳">
        {p.kluby.map((x, i) => <WierszDanych key={x.klub} pierwszy={i === 0} etyk={`${x.klub} (${x.od}–${x.do})`} wart={`${x.mecze} m., ${x.gole} g.`} />)}
      </Sekcja>
      {p.trofea.length || p.nagrody.length || p.rekordy.length ? (
        <Sekcja tytul="Trofea i rekordy" ikona="🏆">
          {p.trofea.map((t, i) => <Text key={`t${i}`} style={st.maly}>🏆 {sez(t.sezon)} — {t.nazwa} ({t.klub})</Text>)}
          {p.nagrody.map((t, i) => <Text key={`n${i}`} style={st.maly}>🏅 {sez(t.sezon)} — {t.nazwa}</Text>)}
          {p.rekordy.map((r, i) => <WierszDanych key={`r${i}`} pierwszy={i === 0 && !p.trofea.length && !p.nagrody.length} etyk={r.opis} wart={r.wartosc} />)}
        </Sekcja>
      ) : null}
      {p.galeria.length ? (
        <Sekcja tytul="Galeria" ikona="🖼">
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 10, paddingVertical: 4 }}>
            {p.galeria.map((x) => { const pal = x.klub ? paletaKlubu(x.klub) : null; return (
              <View key={`${x.sezon}-${x.rola}`} style={{ alignItems: "center", width: 84 }} accessibilityLabel={`Sezon ${x.sezon}: ${x.wiek} lat`}>
                <Twarz seed={p.imie + p.nazwisko} dna={p.dna} wiek={x.wiek} rola={x.rola} rozmiar={70} jersey={pal?.akcent ?? "#1f7a43"} dodatek={pal?.akcent2} />
                <Text style={[st.maly, { fontSize: 10.5, textAlign: "center" }]} numberOfLines={2}>{x.wiek} l. · {sez(x.sezon)}</Text>
              </View>); })}
          </ScrollView>
        </Sekcja>
      ) : null}
      <Sekcja tytul="Oś czasu" ikona="🕰">
        {[...p.os, ...pk.os.filter((w) => w.rodzaj !== "koniec")].sort((a, b) => a.sezon - b.sezon).map((w, i) => <Text key={i} style={[st.maly, { marginBottom: 3 }]}>{w.ikona} {w.sezon} — {w.tekst}</Text>)}
      </Sekcja>
      <Sekcja tytul="Co dalej?" ikona="🧭">
        {pk.sciezka ? <Text style={[st.tekst, { fontSize: 14, marginBottom: 6 }]}>Teraz: {SCIEZKI[pk.sciezka].nazwa}{pk.praca ? ` — ${pk.praca.opis}` : ""}.</Text> : null}
        {kurs ? <Text style={[st.maly, { marginBottom: 6 }]}>📚 {kurs}</Text> : null}
        {pk.uprawnienia.filter((u) => !u.kod.startsWith("nzal-")).length ? <Text style={[st.maly, { marginBottom: 6 }]}>Uprawnienia: {pk.uprawnienia.filter((u) => !u.kod.startsWith("nzal-")).map((u) => u.nazwa).join(", ")}.</Text> : null}
        {sc.map((x) => (
          <Pressable key={x.sciezka} onPress={() => x.dostepna && wybierz(x.sciezka)} disabled={!x.dostepna} accessibilityRole="button"
            style={({ pressed }) => ({ paddingVertical: 8, borderTopWidth: 1, borderTopColor: K.linia, opacity: !x.dostepna ? 0.45 : pressed ? 0.7 : 1, minHeight: 44 })}>
            <Text style={[st.tekst, { fontSize: 14, fontWeight: "800", fontFamily: CZCIONKA }]}>{x.ikona} {x.nazwa}{pk.sciezka === x.sciezka ? " ✓" : ""}{x.pasuje >= 0.6 ? " · pasuje do Ciebie" : ""}</Text>
            <Text style={st.maly}>{x.opis}</Text>
            {x.warunek ? <Text style={[st.maly, { color: K.szary }]}>{bezZrodel(x.warunek)}</Text> : null}
          </Pressable>
        ))}
        {pk.sciezka === "trener" ? <DrabinaLicencji s={s} /> : null}
        {pk.sciezka === "trener" && !pk.kurs ? <Pressable onPress={() => { komunikat(zapiszNaKurs(s) ?? "Masz najwyższą licencję."); odswiez(); }} accessibilityRole="button" style={[st.przyciskDrugi, { marginHorizontal: 0 }]}><Text style={st.przyciskDrugiTekst}>Zapisz się na kolejny kurs</Text></Pressable> : null}
      </Sekcja>
      {oferty.length ? (
        <Sekcja tytul="Oferty pracy trenera" ikona="📋">
          {oferty.map((o) => (
            <Pressable key={o.klubId} onPress={() => obejmij(o.klubId, o.klub)} accessibilityRole="button" style={({ pressed }) => ({ paddingVertical: 8, borderTopWidth: 1, borderTopColor: K.linia, minHeight: 44, opacity: pressed ? 0.7 : 1 })}>
              <Text style={[st.tekst, { fontSize: 14, fontWeight: "800" }]}>{o.klub}{o.dawny ? " · Twój dawny klub" : ""}</Text>
              <Text style={st.maly}>{o.liga} · wymagana licencja UEFA {o.wymagana === "PRO" ? "Pro" : o.wymagana}</Text>
            </Pressable>
          ))}
        </Sekcja>
      ) : null}
      <Sekcja tytul="Zasady" ikona="📜">{ZASADY.map((x) => <Text key={x.kod} style={[st.maly, { marginBottom: 4 }]}>• {bezZrodel(x.tresc)}</Text>)}</Sekcja>
    </View>
  );
}
