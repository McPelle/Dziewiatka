// Edycja profilu trenera gracza + licencja trenerska (ważność, uprawnienia na szczeblach, doszkalanie) wg realiów PZPN.
import { DrabinaLicencji } from "./trener/DrabinaLicencji"; // P111: droga UEFA C → Pro (wspólna z karierą po karierze zawodnika)
import { KreatorMenedzera } from "./trener/KreatorMenedzera";
import { STROJE_LAWKI, STYLE_PRACY } from "../engine/kreatorMenedzera";
import { wiekTreneraGracza, dnaTreneraGracza } from "./wiekOsoby";
import { TekstZIkona } from "./Ikona";
import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import type { StanGry } from "../engine/types";
import { doszkalanie, godzinyDoszkalania, GODZINY_DOSZKALANIA, FORMY_DOSZKALANIA, OPLATA_PRZEDLUZENIA, trybPrzedluzenia, oplataKonferencji, type FormaDoszkalania, imieNazwisko, stanLicencji, uprawnieniaLicencji, zmienDaneTrenera } from "../engine/trenerProfil";
import { KURSY, nastepnaLicencja, punktyDorobku, zapiszNaKurs } from "../engine/licencje";
import { K, st } from "./styl";
import { M, akcentA } from "./motyw";
import { TwarzSztabu } from "./Twarz";
import { zl } from "./format";
import { BudowaInfo } from "./BudowaInfo";
import { budowaTreneraGracza } from "../engine/budowaGra";
import { SciezkaLicencji } from "./menu/SciezkaLicencji";
import { ArkuszEkranu } from "./ds/arkusz";

const Pole = ({ et, v, set, ph }: { et: string; v: string; set: (x: string) => void; ph?: string }) => (
  <View style={{ marginTop: 8 }}>
    <Text style={st.maly}>{et}</Text>
    <TextInput value={v} onChangeText={set} placeholder={ph} placeholderTextColor={K.szary}
      style={[st.input, { minWidth: 0, paddingVertical: 10, marginTop: 4 }]} />
  </View>
);

export function ProfilTrenera({ s, widoczny, onClose, odswiez }: { s: StanGry; widoczny: boolean; onClose: () => void; odswiez: () => void }) {
  const [im0, nz0] = imieNazwisko(s);
  const [imie, setImie] = useState(im0); const [nazwisko, setNazwisko] = useState(nz0);
  const [dataUr, setDataUr] = useState(s.trenerDataUr ?? ""); const [miasto, setMiasto] = useState(s.trenerMiasto ?? "");
  const [narod, setNarod] = useState(s.trenerNarodowosc ?? "Polska"); const [pilkarz, setPilkarz] = useState(s.trenerBylyPilkarz ?? "");
  const [wzr, setWzr] = useState(s.trenerWzrost ? String(s.trenerWzrost) : ""); const [kg, setKg] = useState(s.trenerWaga ? String(Math.round(s.trenerWaga)) : "");
  const [info, setInfo] = useState<string | null>(null);
  const [kreator, setKreator] = useState(false);
  if (!widoczny) return null;
  const lic = stanLicencji(s); const upr = uprawnieniaLicencji(s); const nast = nastepnaLicencja(s);
  const zapisz = () => {
    const w = Number(wzr), k = Number(kg.replace(",", ".")); // budowa ciała trenera (kreator) — puste = z DNA
    if (w >= 150 && w <= 215) s.trenerWzrost = Math.round(w); if (k >= 45 && k <= 160) s.trenerWaga = Math.round(k * 10) / 10;
    const b = zmienDaneTrenera(s, { imie, nazwisko, dataUr: dataUr || undefined, miasto, narodowosc: narod, pilkarz }); setInfo(b ?? "✔ Zapisano. Dane trenera zaktualizowane w klubie i w ewidencji związku."); odswiez(); };
  return (
    <ArkuszEkranu widoczny={true} onZamknij={onClose} wys="92%" kolumny={false} nakladki={<>
      {kreator ? <KreatorMenedzera s={s} onZamknij={() => setKreator(false)} onZapisano={() => { setImie(s.trener.split(" ")[0] ?? ""); setNazwisko(s.trener.split(" ").slice(1).join(" ")); setDataUr(s.trenerDataUr ?? ""); setInfo("✔ Menedżer zapisany — nowy wygląd na ławce, w szatni i na konferencjach."); odswiez(); }} /> : null}
    </>} ikona="🧥" nadtytul="Menedżer" tytul="Profil trenera">
            {/* nagłówek jak karta menedżera: twarz, nazwisko, licencja, klub */}
            <View style={[st.karta, st.wiersz, { marginHorizontal: 0, marginTop: 0, gap: 12, borderColor: akcentA(0.45) }]}>
              <TwarzSztabu s={s} klubId={s.mojKlub} osobaId="trener-moj" seed={s.trenerSeed ?? s.trener} wiek={wiekTreneraGracza(s)} rozmiar={60} zdjecie={s.trenerZdjecie} rola="trener" dna={dnaTreneraGracza(s)} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[st.maly, { fontSize: 11, fontWeight: "900", letterSpacing: 1.6, textTransform: "uppercase", color: M.akcent }]}>Profil trenera</Text>
                <Text style={[st.tytul, { fontSize: 19 }]} numberOfLines={1}>{imie} {nazwisko}</Text>
                <View style={[st.wiersz, { gap: 6, marginTop: 4, flexWrap: "wrap" }]}>
                  <View style={{ paddingHorizontal: 8, paddingVertical: 2, borderRadius: 6, backgroundColor: akcentA(0.16), borderWidth: 1, borderColor: M.akcent }}><Text style={{ color: M.akcent, fontSize: 11.5, fontWeight: "900" }}>UEFA {s.trenerLicencja ?? "C"}</Text></View>
                  <Text style={[st.maly, { fontSize: 12, flexShrink: 1 }]} numberOfLines={1}>{s.kluby[s.mojKlub]?.nazwa}</Text>
                </View>
                <BudowaInfo b={budowaTreneraGracza(s)} maly />
              </View>
            </View>
            {/* łatka 1.12: kreator menedżera — wygląd (DNA, starzenie, 3D 360°), strój na ławkę, licencja, przeszłość, styl pracy */}
            <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 12 }]} onPress={() => setKreator(true)} accessibilityRole="button">
              <Text style={st.przyciskTekst}>🧥 Kreator menedżera — wygląd, ławka, licencja, styl</Text>
            </Pressable>
            {s.trenerProfil ? <Text style={[st.maly, { marginTop: 4 }]}>Styl: {STYLE_PRACY[s.trenerProfil.styl]?.et ?? "—"} · strój na ławkę: {STROJE_LAWKI.find(([v]) => v === s.trenerProfil?.strojLawka.gora)?.[1] ?? "wg szczebla"}</Text> : null}
            <Text style={[st.naglowek, { marginTop: 14 }]}>Dane osobowe</Text>
            <Text style={st.maly}>Twoje dane w karierze — widoczne w protokołach meczowych, konferencjach i kronice klubu.</Text>
            <Pole et="Imię" v={imie} set={setImie} />
            <Pole et="Nazwisko (może być dwuczłonowe)" v={nazwisko} set={setNazwisko} />
            <Pole et="Data urodzenia (DD.MM.RRRR)" v={dataUr} set={setDataUr} ph="np. 14.03.1985" />
            <Pole et="Miejsce urodzenia / pochodzenia" v={miasto} set={setMiasto} ph="np. Gdańsk" />
            <Pole et="Narodowość" v={narod} set={setNarod} />
            <Pole et="Kariera zawodnicza (opcjonalnie)" v={pilkarz} set={setPilkarz} ph="np. obrońca, IV liga pomorska" />
            <View style={{ flexDirection: "row", gap: 10 }}>
              <View style={{ flex: 1 }}><Pole et="Wzrost (cm)" v={wzr} set={setWzr} ph="np. 181" /></View>
              <View style={{ flex: 1 }}><Pole et="Waga (kg)" v={kg} set={setKg} ph="np. 84" /></View>
            </View>
            {info && <Text style={[st.maly, { marginTop: 8, color: info.startsWith("✔") ? K.zielony : K.czerwony }]}>{info}</Text>}
            <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 12 }]} onPress={zapisz}><Text style={st.przyciskTekst}>Zapisz dane</Text></Pressable>

            <View style={[st.karta, { marginHorizontal: 0, marginTop: 16 }]}>
              <Text style={st.naglowek}>🎓 Licencja trenerska UEFA {s.trenerLicencja ?? "C"}</Text>
              <Text style={st.maly}>Wydana przez PZPN · ważna do 31.12.{lic.waznaDo} r. — przedłużenie co 3 lata po {GODZINY_DOSZKALANIA} pkt szkoleń uzupełniających (konferencje, warsztaty, szkolenia online). Zebrane: {Math.min(godzinyDoszkalania(s), GODZINY_DOSZKALANIA)}/{GODZINY_DOSZKALANIA} pkt.</Text>
              <Text style={st.maly}>{(() => { const tp = trybPrzedluzenia(s), op = OPLATA_PRZEDLUZENIA[tp][(s.trenerLicencja ?? "C") as "C" | "B" | "A" | "PRO"]; return `Opłata za przedłużenie: ${op > 0 ? `${op} zł` : "bez opłaty"}${tp === "nadzwyczajny" ? " (wniosek po terminie — tryb nadzwyczajny)" : ""}.`; })()}</Text>
              {lic.obcokrajowiec && <Text style={st.maly}>Trener z zagranicy: licencja uznawana w ramach Konwencji Trenerskiej UEFA.</Text>}
              <Text style={[st.maly, { marginTop: 6, color: lic.spelnia ? K.zielony : K.czerwony }]}>Obecny szczebel wymaga UEFA {lic.wymaganaTeraz} — {lic.spelnia ? "spełniasz wymóg" : "prowadzisz zespół warunkowo, zapisz się na kurs"}.</Text>
              <SciezkaLicencji s={s} wymagana={lic.wymaganaTeraz} />
              <DrabinaLicencji s={s} />
              <Text style={[st.maly, { marginTop: 8, fontWeight: "800" }]}>Uprawnienia do prowadzenia drużyn seniorów:</Text>
              {upr.map((u) => <Text key={u.szczebel} style={[st.maly, { color: u.ok ? K.tekst : K.szary }]}>{u.ok ? "✅" : "🔒"} {u.szczebel} (wymagana UEFA {u.wymagana})</Text>)}
              {nast && <Text style={[st.maly, { marginTop: 8 }]}>Kolejny kurs: UEFA {nast} — {KURSY[nast].opis} Koszt {zl(KURSY[nast].koszt)}, ok. {KURSY[nast].tygodnie} tyg. Dorobek: {punktyDorobku(s)}/{KURSY[nast].pkt} pkt.</Text>}
              <View style={[st.wiersz, { gap: 8, marginTop: 8, flexWrap: "wrap" }]}>
                {nast && !s.kursLicencji && <Pressable style={[st.przyciskMaly, { borderColor: M.akcent }]} onPress={() => { setInfo(zapiszNaKurs(s) ?? `✔ Zapisano na kurs UEFA ${nast}.`); odswiez(); }}><TekstZIkona tekst={`📚 Zapisz się na kurs`} styl={[st.przyciskMalyTekst, { color: M.akcent }]} kolorIkony={M.akcent} /></Pressable>}
                {s.kursLicencji && <Text style={st.maly}>📚 Trwa kurs UEFA {s.kursLicencji.cel} — zostało {s.kursLicencji.pozostalo} tyg.</Text>}
                {(Object.keys(FORMY_DOSZKALANIA) as FormaDoszkalania[]).map((f) => { const d = FORMY_DOSZKALANIA[f], koszt = oplataKonferencji((s.trenerLicencja ?? "C") as "C" | "B" | "A" | "PRO", f); return (
                  <Pressable key={f} style={[st.przyciskMaly, { borderColor: K.niebieski }]} onPress={() => { setInfo(doszkalanie(s, f) ?? `✔ ${(s.wiadomosci[0]?.tekst ?? "Szkolenie zaliczone.").replace(/^🎓\s*/, "")}`); odswiez(); }}><Text style={[st.przyciskMalyTekst, { color: K.niebieski }]}>{d.online ? "💻" : "🧑‍🏫"} {d.krotko} · {d.pkt} pkt · {koszt > 0 ? zl(koszt) : "bezpłatnie"}</Text></Pressable>); })}
              </View>
            </View>
            <Pressable style={[st.przyciskMaly, { marginTop: 14, alignSelf: "center" }]} onPress={onClose}><Text style={st.przyciskMalyTekst}>Zamknij</Text></Pressable>
    </ArkuszEkranu>
  );
}
