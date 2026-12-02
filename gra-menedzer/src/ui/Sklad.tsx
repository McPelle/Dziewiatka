import { dlaczegoNieGra, wymogiPrzedMeczem } from "../engine/asystentPrzepisow";
import { czyUE, limitSpozaUE } from "../engine/mecz";
import { EdytorZawodnika } from "./EdytorZawodnika";
import { ZespolyKlubu } from "./ZespolyKlubu";
import { useState } from "react";
import { Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import { zl } from "./format";
import { tekstRocznika } from "./wiekOsoby";
import { autoSklad, FORMACJE, POZYCJE, przydzielSloty, silaSkladu } from "../engine/mecz";
import { SKROT_POZ, opisDopasowania } from "../data/pozycje";
import { dataKontraktu, jestMlodziezowcem, liczySieJakoMlodziezowiec, wymogMlodziezowca } from "../engine/swiat";
import { domyslnyWykonawca, poziomAkademii, treningiMoje, ustawWykonawca, wicekapitanowie, wykonawca, zwolnijZawodnika } from "../engine/sezon";
import type { Nastawienie, StanGry, Zawodnik } from "../engine/types";
import { Akademia } from "./Akademia";
import { BoiskoEdytor } from "./BoiskoEdytor";
import { Trening } from "./Trening";
import { fokus, intensywnosc } from "../engine/trening";
import { barwyKlubu } from "./barwy";
import { ProfilZawodnika } from "./ProfilZawodnika";
import { etapUrazu } from "../engine/urazy";
import { TwarzZawodnika } from "./Twarz";
import { CZCIONKA, K, KOLOR_POZ, st } from "./styl";
import { M } from "./motyw";
import { kolorOceny, OcenaOVR, PlakietkaPoz, PustyStan, Sekcja, SiatkaKafli, Zakladki } from "./komponenty";

const NASTAWIENIA: [Nastawienie, string][] = [["autobus", "Autobus"], ["obronne", "Obronne"], ["zrownowazone", "Zrównoważone"], ["ofensywne", "Ofensywne"]];

export function Sklad({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [tworz, setTworz] = useState(false);
  const [nazwaSkladu, setNazwaSkladu] = useState("");
  const [infoZapis, setInfoZapis] = useState<string | null>(null);
  const [profil, setProfil] = useState<string | null>(null);
  const [akademia, setAkademia] = useState(false);
  const [trening, setTrening] = useState(false);
  const [sfg, setSfg] = useState<"karne" | "wolne" | "rozne" | null>(null);
  const [boisko, setBoisko] = useState(false);
  const [widok, setWidok] = useState<"kadra" | "taktyka" | "klub">("kadra");
  const t = s.taktyka;
  const kadra = [...s.kluby[s.mojKlub].zawodnicy, ...(s.powolaniKlubowi ?? [])]
    .map((id) => s.zawodnicy[id]).filter(Boolean)
    .sort((a, b) => POZYCJE.indexOf(a.poz) - POZYCJE.indexOf(b.poz) || b.umiej - a.umiej);
  const sila = silaSkladu(s, t.sklad, t.formacja, !!t.reczneSloty);
  const pozM = s.kluby[s.mojKlub].poziom; const wymM = wymogMlodziezowca(pozM, s.sciezka, s.ligi[pozM - 1]?.nazwa); const ileM = t.sklad.filter((id) => s.zawodnicy[id] && liczySieJakoMlodziezowiec(s.zawodnicy[id], pozM, s.sciezka)).length; const maMlodziezowca = ileM >= wymM;
  const f = FORMACJE[t.formacja];
  const wSkladzie = (poz: string) => t.sklad.filter((id) => s.zawodnicy[id]?.poz === poz).length;

  const [powod, setPowod] = useState<ReturnType<typeof dlaczegoNieGra>>(null);
  const przelacz = (z: Zawodnik) => {
    if (z.kontuzja > 0 || z.zawieszenie > 0 || s.niedostepni[z.id]) { setPowod(dlaczegoNieGra(s, z)); return; }
    t.auto = false;
    t.reczneSloty = false;
    if (t.sklad.includes(z.id)) t.sklad = t.sklad.filter((x) => x !== z.id);
    else if (t.sklad.length < 11) t.sklad = [...t.sklad, z.id];
    t.plan = { formacja: t.formacja, sklad: [...t.sklad], reczneSloty: false }; // ręczny wybór — zostaje po kolejce
    odswiez();
  };

  return (
    <ScrollView style={st.ekran} contentContainerStyle={{ paddingBottom: 30 }}>
      {tworz && <EdytorZawodnika s={s} zawodnikId={null} nowy onClose={() => setTworz(false)} odswiez={odswiez} />}
      <View style={[st.karta, { paddingVertical: 12 }]}>
        <SiatkaKafli kolumny={4} kafle={[
          { etykieta: "Układ", wartosc: t.formacja.replace(" diament", "◆"), kolor: K.akcent },
          { etykieta: "Skład", wartosc: `${t.sklad.length}/11`, kolor: t.sklad.length === 11 ? K.zielony : K.czerwony },
          { etykieta: "Atak", wartosc: sila.atak.toFixed(0), kolor: kolorOceny(sila.atak) },
          { etykieta: "Obrona", wartosc: sila.obrona.toFixed(0), kolor: kolorOceny(sila.obrona) },
        ]} />
      </View>
      <Pressable onPress={() => setBoisko(true)} style={({ pressed }) => [st.karta, st.wiersz, { borderColor: M.akcentBrzeg, borderLeftWidth: 3, borderLeftColor: M.akcent, overflow: "hidden", opacity: pressed ? 0.9 : 1, justifyContent: "space-between" }]}>
        <View style={{ flex: 1 }}>
          <Text style={{ color: K.tekst, fontSize: 16, fontWeight: "900", fontFamily: CZCIONKA }}>⚽ Ustaw skład na boisku</Text>
          <Text style={{ color: K.szary, fontSize: 12, marginTop: 2, fontFamily: CZCIONKA }}>Przeciągaj zawodników palcem na pozycje — jak w FIFie.</Text>
        </View>
        <Text style={{ color: M.akcent, fontSize: 22, fontWeight: "900" }}>›</Text>
      </Pressable>
      <BoiskoEdytor s={s} widoczny={boisko} onClose={() => setBoisko(false)} odswiez={odswiez} />
      <Zakladki opcje={[["kadra", "👥 Kadra"], ["taktyka", "📋 Taktyka"], ["klub", "⚙️ Ustawienia"]]} wartosc={widok} na={setWidok} />
      {widok === "kadra" && <>
        <Sekcja tytul="Wybór jedenastki" ikona="🤖">
            <View style={[st.wiersz, { justifyContent: "space-between", marginTop: 4 }]}>
              <Text style={st.maly}>
                Skład {t.sklad.length}/11 · atak {sila.atak.toFixed(0)} · obrona {sila.obrona.toFixed(0)}
              </Text>
              <Pressable
                style={[st.przyciskMaly, t.auto && { borderColor: M.akcent }]}
                onPress={() => { t.auto = !t.auto; t.reczneSloty = false; if (t.auto) { t.sklad = autoSklad(s, s.mojKlub, t.formacja); t.reczneSloty = true; t.plan = undefined; } else t.plan = { formacja: t.formacja, sklad: [...t.sklad], reczneSloty: false }; odswiez(); }}
              >
                <Text style={[st.przyciskMalyTekst, t.auto && { color: M.akcent }]}>{t.auto ? "✓ Auto skład" : "Auto skład"}</Text>
              </Pressable>
            </View>
            <Text style={[st.maly, { marginTop: 4, color: t.auto ? M.akcent : K.zielony }]}>
              {t.auto ? "🤖 Asystent wybiera jedenastkę przed każdym meczem (forma, kondycja, pozycje, przepisy PZPN)." : t.plan ? "📌 Twój skład jest zapamiętany — po każdej kolejce wraca dokładnie ten sam. Za niedostępnych (kontuzja, kartki) wchodzi rezerwowy na tę samą pozycję, a po meczu Twoja jedenastka wraca." : "Ustaw skład ręcznie albo włącz auto skład."}
            </Text>
            {/* Szybkie warianty składu (od asystenta) */}
            <View style={[st.wiersz, { flexWrap: "wrap", gap: 6, marginTop: 8 }]}>
              {([
                ["💪 Najmocniejszy", () => autoSklad(s, s.mojKlub, t.formacja)],
                ["🔄 Rotacja (świeży)", () => { const kop = { ...s.niedostepni }; for (const id of s.kluby[s.mojKlub].zawodnicy) { const z = s.zawodnicy[id]; if (z && z.kondycja < 82 && z.poz !== "BR") s.niedostepni[id] = "odpoczynek"; } const x = autoSklad(s, s.mojKlub, t.formacja); s.niedostepni = kop; return x; }],
                ["🧒 Szansa dla młodych", () => { const kop = { ...s.niedostepni }; const kadra = s.kluby[s.mojKlub].zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean); const mlodzi = kadra.filter((z) => z.wiek <= 21 && z.poz !== "BR").length; if (mlodzi >= 4) for (const z of kadra) if (z.wiek >= 29 && z.poz !== "BR") s.niedostepni[z.id] = "odpoczynek"; const x = autoSklad(s, s.mojKlub, t.formacja); s.niedostepni = kop; return x; }],
              ] as [string, () => string[]][]).map(([n, f]) => (
                <Pressable key={n} style={st.przyciskMaly} onPress={() => { t.sklad = f(); t.auto = false; t.reczneSloty = true; t.plan = { formacja: t.formacja, sklad: [...t.sklad], reczneSloty: true }; odswiez(); }}>
                  <Text style={st.przyciskMalyTekst}>{n}</Text>
                </Pressable>
              ))}
            </View>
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
        {POZYCJE.map((poz) => {
          const lista = kadra.filter((z) => z.poz === poz);
          return (
            <Sekcja key={poz} tytul={{ BR: "Bramkarze", OBR: "Obrońcy", POM: "Pomocnicy", NAP: "Napastnicy" }[poz] ?? poz} akcent={KOLOR_POZ[poz]}
              prawy={<Text style={{ color: K.szary, fontSize: 12, fontWeight: "800", fontFamily: CZCIONKA }}>XI {wSkladzie(poz)}/{f[poz]} · {lista.length}</Text>}>
              {lista.length === 0 && <PustyStan maly ikona="👤" tytul="Brak zawodników na tej pozycji" podpowiedz="Poszukaj na rynku (Transfery) albo w akademii." />}
              {lista.map((z, idx) => {
                const gra = t.sklad.includes(z.id);
                const brak = z.kontuzja > 0 ? `🚑 ${z.uraz ? `${z.uraz.typ} · wraca za ${etapUrazu(s, z)?.dni ?? 0} dni` : `kontuzja ${z.kontuzja} kol.`}` : z.zawieszenie > 0 ? `⛔ pauza ${z.zawieszenie} kol.` : s.niedostepni[z.id];
                const rok = dataKontraktu(z.kontraktDo).split(" ").pop();
                return (
                  <View key={z.id} style={[st.wiersz, { paddingVertical: 8, minHeight: 58, borderTopWidth: idx ? 1 : 0, borderTopColor: K.linia, opacity: brak ? 0.5 : 1 }]}>
                    <Pressable onPress={() => przelacz(z)} hitSlop={8} accessibilityLabel={gra ? `Zdejmij ${z.nazwisko} ze składu` : `Wstaw ${z.nazwisko} do składu`}
                      style={{ width: 30, height: 30, borderRadius: 15, backgroundColor: gra ? M.akcent : "rgba(255,255,255,0.04)", borderWidth: 1.5, borderColor: gra ? M.akcent : K.liniaMocna, marginRight: 10, alignItems: "center", justifyContent: "center" }}>
                      {gra && <Text style={{ color: K.naZlocie, fontWeight: "900" }}>✓</Text>}
                    </Pressable>
                    <Pressable onPress={() => setProfil(z.id)} style={{ marginRight: 10 }}>
                      <TwarzZawodnika s={s} z={z} rozmiar={40} />
                    </Pressable>
                    <Pressable style={{ flex: 1, minWidth: 0 }} onPress={() => setProfil(z.id)} accessibilityLabel={`Profil ${z.imie} ${z.nazwisko}`}>
                      <Text style={{ color: K.tekst, fontSize: 15, fontWeight: "800", fontFamily: CZCIONKA }} numberOfLines={1}>
                        <Text style={{ color: K.szary, fontWeight: "700" }}>{z.numer ? `${z.numer} ` : ""}</Text>{z.imie} {z.nazwisko}{jestMlodziezowcem(z) ? " 🟢" : ""}{z.kartki > 0 ? ` 🟨${z.kartki}` : ""}{z.prosiOTransfer ? " ✈" : ""}
                      </Text>
                      <View style={[st.wiersz, { gap: 6, marginTop: 3 }]}>
                        <PlakietkaPoz poz={z.poz} etykieta={z.pozS ? SKROT_POZ[z.pozS] : z.poz} maly />
                        <Text style={{ flex: 1, color: brak ? K.czerwony : K.szary, fontSize: 12.5, fontFamily: CZCIONKA }} numberOfLines={1}>
                          {brak ? brak : `${z.wiek} l. · do ${rok} · ${zl(z.pensja)}/kol.${z.pozycjeDodatkowe?.length ? ` · też ${z.pozycjeDodatkowe.map((p) => SKROT_POZ[p]).join(", ")}` : ""}`}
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
        <Text style={[st.maly, { marginHorizontal: 12, marginTop: 10 }]}>Dotknij kółka, by wstawić/zdjąć ze składu. Dotknij nazwiska, by otworzyć profil (kontrakt, morale, kariera).</Text>
        <Pressable onPress={() => setTworz(true)} style={[st.przyciskMaly, { marginHorizontal: 12, marginTop: 12, minHeight: 44, justifyContent: "center", alignItems: "center" }]}>
          <Text style={st.przyciskMalyTekst}>➕ Stwórz zawodnika (kreator twarzy albo własne zdjęcie)</Text>
        </Pressable>
      </>}
      {widok === "taktyka" && (
        <Sekcja tytul="Taktyka zespołu" ikona="📋">
          <Text style={st.naglowek}>Formacja</Text>
          <View style={[st.wiersz, { flexWrap: "wrap" }]}>
            {Object.keys(FORMACJE).map((nazwa) => (
              <Pressable
                key={nazwa}
                onPress={() => { t.formacja = nazwa; t.reczneSloty = false; if (t.auto) { t.sklad = autoSklad(s, s.mojKlub, nazwa); t.reczneSloty = true; } odswiez(); }}
                style={[st.chip, nazwa === t.formacja && st.chipAktywny]}
              >
                <Text style={{ color: nazwa === t.formacja ? K.naZlocie : K.tekst, fontWeight: "700" }}>{nazwa}</Text>
              </Pressable>
            ))}
          </View>
          {t.sklad.length === 11 && (() => {
            const role = przydzielSloty(s, t.sklad, t.formacja, !!t.reczneSloty);
            return (
              <View style={{ marginTop: 6 }}>
                <Text style={st.naglowek}>Ustawienie — role ({t.formacja})</Text>
                <View style={[st.wiersz, { flexWrap: "wrap", gap: 4 }]}>
                  {role.map((r, i) => {
                    const z = r.id ? s.zawodnicy[r.id] : null;
                    const poza = r.dopas < 0.999;
                    const o = opisDopasowania(r.dopas);
                    return (
                      <View key={i} style={{ borderWidth: 1, borderColor: poza ? o.kolor : K.linia, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3, marginBottom: 2 }}>
                        <Text style={{ fontSize: 10, color: poza ? o.kolor : K.szary, fontWeight: "700" }}>{SKROT_POZ[r.slot]}{z ? ` · ${Math.floor(z.umiej * r.dopas)}` : ""}{poza && z ? ` (${Math.round((r.dopas - 1) * 100)}%)` : ""}</Text>
                        <Text style={{ fontSize: 11, color: K.tekst }} numberOfLines={1}>{z ? z.nazwisko : "—"}{poza ? " ⚠" : ""}</Text>
                      </View>
                    );
                  })}
                </View>
                {role.some((r) => r.dopas < 0.999) && <Text style={[st.maly, { color: M.akcent, marginTop: 2 }]}>⚠ = gra poza swoją pozycją — liczba po pozycji to jego OVR na tej pozycji (np. ŚP na LP ok. −18%, ŚP na LO ok. −34%). Naucz go pozycji w Centrum treningu, by grał pełną siłą.</Text>}
              </View>
            );
          })()}
          <Text style={st.naglowek}>Nastawienie</Text>
          <View style={[st.wiersz, { flexWrap: "wrap" }]}>
            {NASTAWIENIA.map(([n, opis]) => (
              <Pressable key={n} onPress={() => { t.nastawienie = n; odswiez(); }} style={[st.chip, n === t.nastawienie && st.chipAktywny]}>
                <Text style={{ color: n === t.nastawienie ? K.naZlocie : K.tekst, fontWeight: "600" }}>{opis}</Text>
              </Pressable>
            ))}
          </View>
          <Text style={st.naglowek}>Tempo gry</Text>
          <View style={[st.wiersz, { flexWrap: "wrap" }]}>
            {([["wolne", "Wolne"], ["normalne", "Normalne"], ["szybkie", "Szybkie"]] as const).map(([n, opis]) => {
              const akt = (t.tempo ?? "normalne") === n;
              return <Pressable key={n} onPress={() => { t.tempo = n; odswiez(); }} style={[st.chip, akt && st.chipAktywny]}><Text style={{ color: akt ? K.naZlocie : K.tekst, fontWeight: "600" }}>{opis}</Text></Pressable>;
            })}
          </View>
          <Text style={st.naglowek}>Pressing</Text>
          <View style={[st.wiersz, { flexWrap: "wrap" }]}>
            {([["niski", "Niski"], ["sredni", "Średni"], ["wysoki", "Wysoki"]] as const).map(([n, opis]) => {
              const akt = (t.pressing ?? "sredni") === n;
              return <Pressable key={n} onPress={() => { t.pressing = n; odswiez(); }} style={[st.chip, akt && st.chipAktywny]}><Text style={{ color: akt ? K.naZlocie : K.tekst, fontWeight: "600" }}>{opis}</Text></Pressable>;
            })}
          </View>
          <Text style={[st.maly, { marginTop: 2 }]}>Szybkie tempo = więcej bramek, większe zmęczenie. Wysoki pressing = więcej odbiorów, ale ryzyko z tyłu i zmęczenie.</Text>
          <Text style={st.naglowek}>Styl ataku</Text>
          <View style={[st.wiersz, { flexWrap: "wrap" }]}>
            {([["normalny", "Zbalansowany"], ["posiadanie", "Posiadanie"], ["skrzydla", "Skrzydłami"], ["dlugie", "Długie piłki"], ["kontra", "Z kontry"]] as const).map(([n, opis]) => {
              const akt = (t.stylAtaku ?? "normalny") === n;
              return <Pressable key={n} onPress={() => { t.stylAtaku = n; odswiez(); }} style={[st.chip, akt && st.chipAktywny]}><Text style={{ color: akt ? K.naZlocie : K.tekst, fontWeight: "600" }}>{opis}</Text></Pressable>;
            })}
          </View>
          <Text style={st.naglowek}>Linia obrony</Text>
          <View style={[st.wiersz, { flexWrap: "wrap" }]}>
            {([["niska", "Niska (blok)"], ["normalna", "Normalna"], ["wysoka", "Wysoka (pułapka ofsajdowa)"]] as const).map(([n, opis]) => {
              const akt = (t.liniaObrony ?? "normalna") === n;
              return <Pressable key={n} onPress={() => { t.liniaObrony = n; odswiez(); }} style={[st.chip, akt && st.chipAktywny]}><Text style={{ color: akt ? K.naZlocie : K.tekst, fontWeight: "600" }}>{opis}</Text></Pressable>;
            })}
          </View>
          <Text style={st.naglowek}>Szerokość</Text>
          <View style={[st.wiersz, { flexWrap: "wrap" }]}>
            {([["waska", "Wąska"], ["normalna", "Normalna"], ["szeroka", "Szeroka"]] as const).map(([n, opis]) => {
              const akt = (t.szerokosc ?? "normalna") === n;
              return <Pressable key={n} onPress={() => { t.szerokosc = n; odswiez(); }} style={[st.chip, akt && st.chipAktywny]}><Text style={{ color: akt ? K.naZlocie : K.tekst, fontWeight: "600" }}>{opis}</Text></Pressable>;
            })}
          </View>
          <Text style={st.naglowek}>Krycie</Text>
          <View style={[st.wiersz, { flexWrap: "wrap" }]}>
            {([["strefowe", "Strefowe"], ["za_czlowiekiem", "Za człowiekiem"]] as const).map(([n, opis]) => {
              const akt = (t.krycie ?? "strefowe") === n;
              return <Pressable key={n} onPress={() => { t.krycie = n; odswiez(); }} style={[st.chip, akt && st.chipAktywny]}><Text style={{ color: akt ? K.naZlocie : K.tekst, fontWeight: "600" }}>{opis}</Text></Pressable>;
            })}
          </View>
          <Text style={[st.maly, { marginTop: 2 }]}>Posiadanie/kontra kontrolują mecz; wysoka linia podnosi atak, ale odkrywa tyły; szeroko = więcej miejsca z przodu i z tyłu.</Text>
        </Sekcja>
      )}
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
            <Text style={[st.przyciskMalyTekst, { color: K.niebieski }]}>🎓 Akademia młodzieży (poziom {poziomAkademii(s.kluby[s.mojKlub])}/5)</Text>
          </Pressable>
        </Sekcja>
        <Sekcja tytul="Kapitan i stałe fragmenty" ikona="©️">
          {s.kapitan && s.zawodnicy[s.kapitan] && (
            <Text style={[st.maly, { marginTop: 4 }]}>Kapitan: <Text style={{ color: M.akcent, fontWeight: "700" }}>{s.zawodnicy[s.kapitan].imie} {s.zawodnicy[s.kapitan].nazwisko}</Text> (zmienisz w profilu zawodnika)</Text>
          )}
          {(() => { const wice = wicekapitanowie(s); return wice.length ? (
            <Text style={[st.maly, { marginTop: 2 }]}>Rada drużyny (wicekapitanowie): {wice.map((z) => `${z.imie} ${z.nazwisko}`).join(", ")}</Text>
          ) : null; })()}
          <View style={{ marginTop: 6 }}>
            <Text style={st.maly}>⚽ Stałe fragmenty gry (wykonawcy):</Text>
            {([["karne", "Rzuty karne"], ["wolne", "Rzuty wolne"], ["rozne", "Rzuty rożne"]] as const).map(([r, etyk]) => {
              const id = wykonawca(s, r); const z = id ? s.zawodnicy[id] : undefined;
              const domysl = domyslnyWykonawca(s, s.mojKlub, r);
              return (
                <Pressable key={r} onPress={() => setSfg(r)} style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 3 }]}>
                  <Text style={st.maly}>{etyk}</Text>
                  <Text style={[st.maly, { color: M.akcent, fontWeight: "700" }]}>{z ? `${z.imie} ${z.nazwisko}` : "—"}{id && id === domysl ? " (auto)" : ""} ✎</Text>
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
              }}><Text style={st.przyciskMalyTekst}>💾 Zapisz</Text></Pressable>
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
          {s.kluby[s.mojKlub].rezerwaId && (
            <Text style={[st.maly, { marginTop: 4 }]}>Rezerwy: {s.kluby[s.kluby[s.mojKlub].rezerwaId!].nazwa} — zawodnicy poza składem grają tam (kondycja, rozwój).</Text>
          )}
          <ZespolyKlubu s={s} odswiez={odswiez} />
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
              <Text style={st.tytul}>Wykonawca: {sfg === "karne" ? "rzuty karne" : sfg === "wolne" ? "rzuty wolne" : "rzuty rożne"}</Text>
              <Pressable style={[st.przyciskMaly, { alignItems: "center", marginVertical: 8, borderColor: M.akcent }]} onPress={() => { if (sfg) ustawWykonawca(s, sfg, null); setSfg(null); odswiez(); }}>
                <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>Auto (najlepszy dostępny)</Text>
              </Pressable>
              {sfg && [...s.kluby[s.mojKlub].zawodnicy].map((id) => s.zawodnicy[id]).filter((z) => z && z.poz !== "BR")
                .sort((a, b) => {
                  const oc = (z: Zawodnik) => { const at = z.atrybuty; if (!at) return z.umiej; if (sfg === "karne") return at.str + (z.cechy?.includes("egzekutor") ? 8 : 0); if (sfg === "wolne") return at.str * 0.6 + at.dry * 0.5 + at.pod * 0.2; return at.pod * 0.6 + at.dry * 0.5; };
                  return oc(b) - oc(a);
                })
                .map((z) => {
                  const wybrany = s.wykonawcy?.[sfg] === z.id;
                  return (
                    <Pressable key={z.id} onPress={() => { ustawWykonawca(s, sfg, z.id); setSfg(null); odswiez(); }} style={{ paddingVertical: 8, minHeight: 44, borderTopWidth: 1, borderTopColor: K.linia }}>
                      <Text style={[st.tekst, { fontSize: 14, color: wybrany ? M.akcent : K.tekst }]} numberOfLines={1}>{z.poz} {z.imie} {z.nazwisko}{wybrany ? " ✓" : ""}</Text>
                      <Text style={[st.maly, { marginTop: 2 }]}>str {z.atrybuty?.str ?? "—"} · tech {z.atrybuty?.dry ?? "—"} · pod {z.atrybuty?.pod ?? "—"}</Text>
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
