// Edycja profilu trenera gracza + licencja trenerska (ważność, uprawnienia na szczeblach, doszkalanie) wg realiów PZPN.
import { useState } from "react";
import { Modal, Pressable, ScrollView, Text, TextInput, View } from "react-native";
import type { StanGry } from "../engine/types";
import { doszkalanie, imieNazwisko, stanLicencji, uprawnieniaLicencji, zmienDaneTrenera } from "../engine/trenerProfil";
import { KURSY, nastepnaLicencja, punktyDorobku, zapiszNaKurs } from "../engine/licencje";
import { K, st } from "./styl";
import { zl } from "./format";

const Pole = ({ et, v, set, ph }: { et: string; v: string; set: (x: string) => void; ph?: string }) => (
  <View style={{ marginTop: 8 }}>
    <Text style={st.maly}>{et}</Text>
    <TextInput value={v} onChangeText={set} placeholder={ph} placeholderTextColor={K.szary}
      style={{ color: K.tekst, borderWidth: 1, borderColor: K.linia, borderRadius: 10, paddingHorizontal: 10, paddingVertical: 8, marginTop: 3, fontSize: 15 }} />
  </View>
);

export function ProfilTrenera({ s, widoczny, onClose, odswiez }: { s: StanGry; widoczny: boolean; onClose: () => void; odswiez: () => void }) {
  const [im0, nz0] = imieNazwisko(s);
  const [imie, setImie] = useState(im0); const [nazwisko, setNazwisko] = useState(nz0);
  const [dataUr, setDataUr] = useState(s.trenerDataUr ?? ""); const [miasto, setMiasto] = useState(s.trenerMiasto ?? "");
  const [narod, setNarod] = useState(s.trenerNarodowosc ?? "Polska"); const [pilkarz, setPilkarz] = useState(s.trenerBylyPilkarz ?? "");
  const [info, setInfo] = useState<string | null>(null);
  if (!widoczny) return null;
  const lic = stanLicencji(s); const upr = uprawnieniaLicencji(s); const nast = nastepnaLicencja(s);
  const zapisz = () => { const b = zmienDaneTrenera(s, { imie, nazwisko, dataUr: dataUr || undefined, miasto, narodowosc: narod, pilkarz }); setInfo(b ?? "✔ Zapisano. Dane trenera zaktualizowane w klubie i w ewidencji związku."); odswiez(); };
  return (
    <Modal visible transparent animationType="slide" onRequestClose={onClose}>
      <View style={st.zaslona}>
        <View style={[st.arkusz, { maxHeight: "92%", paddingBottom: 16 }]}>
          <ScrollView contentContainerStyle={{ padding: 18 }}>
            <Text style={st.tytul}>🪪 Profil trenera</Text>
            <Text style={st.maly}>Twoje dane w karierze — widoczne w protokołach meczowych, konferencjach i kronice klubu.</Text>
            <Pole et="Imię" v={imie} set={setImie} />
            <Pole et="Nazwisko (może być dwuczłonowe)" v={nazwisko} set={setNazwisko} />
            <Pole et="Data urodzenia (DD.MM.RRRR)" v={dataUr} set={setDataUr} ph="np. 14.03.1985" />
            <Pole et="Miejsce urodzenia / pochodzenia" v={miasto} set={setMiasto} ph="np. Gdańsk" />
            <Pole et="Narodowość" v={narod} set={setNarod} />
            <Pole et="Kariera zawodnicza (opcjonalnie)" v={pilkarz} set={setPilkarz} ph="np. obrońca, IV liga pomorska" />
            {info && <Text style={[st.maly, { marginTop: 8, color: info.startsWith("✔") ? K.zielony : K.czerwony }]}>{info}</Text>}
            <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 12 }]} onPress={zapisz}><Text style={st.przyciskTekst}>Zapisz dane</Text></Pressable>

            <View style={[st.karta, { marginHorizontal: 0, marginTop: 16 }]}>
              <Text style={st.naglowek}>🎓 Licencja trenerska UEFA {s.trenerLicencja ?? "C"}</Text>
              <Text style={st.maly}>Wydana przez PZPN · ważna do 30.06.{lic.waznaDo} r. — przedłużenie co 3 lata po zaliczeniu doszkalania (konferencje szkoleniowe trenerów).</Text>
              {lic.obcokrajowiec && <Text style={st.maly}>Trener z zagranicy: licencja uznawana w ramach Konwencji Trenerskiej UEFA.</Text>}
              <Text style={[st.maly, { marginTop: 6, color: lic.spelnia ? K.zielony : K.czerwony }]}>Obecny szczebel wymaga UEFA {lic.wymaganaTeraz} — {lic.spelnia ? "spełniasz wymóg" : "prowadzisz zespół warunkowo, zapisz się na kurs"}.</Text>
              <Text style={[st.maly, { marginTop: 8, fontWeight: "800" }]}>Uprawnienia do prowadzenia drużyn seniorów:</Text>
              {upr.map((u) => <Text key={u.szczebel} style={[st.maly, { color: u.ok ? K.tekst : K.szary }]}>{u.ok ? "✅" : "🔒"} {u.szczebel} (wymagana UEFA {u.wymagana})</Text>)}
              {nast && <Text style={[st.maly, { marginTop: 8 }]}>Kolejny kurs: UEFA {nast} — {KURSY[nast].opis} Koszt {zl(KURSY[nast].koszt)}, ok. {KURSY[nast].tygodnie} tyg. Dorobek: {punktyDorobku(s)}/{KURSY[nast].pkt} pkt.</Text>}
              <View style={[st.wiersz, { gap: 8, marginTop: 8, flexWrap: "wrap" }]}>
                {nast && !s.kursLicencji && <Pressable style={[st.przyciskMaly, { borderColor: K.akcent }]} onPress={() => { setInfo(zapiszNaKurs(s) ?? `✔ Zapisano na kurs UEFA ${nast}.`); odswiez(); }}><Text style={[st.przyciskMalyTekst, { color: K.akcent }]}>📚 Zapisz się na kurs</Text></Pressable>}
                {s.kursLicencji && <Text style={st.maly}>📚 Trwa kurs UEFA {s.kursLicencji.cel} — zostało {s.kursLicencji.pozostalo} tyg.</Text>}
                <Pressable style={[st.przyciskMaly, { borderColor: K.niebieski }]} onPress={() => { setInfo(doszkalanie(s) ?? "✔ Doszkalanie zaliczone — licencja przedłużona."); odswiez(); }}><Text style={[st.przyciskMalyTekst, { color: K.niebieski }]}>🧑‍🏫 Doszkalanie (przedłużenie)</Text></Pressable>
              </View>
            </View>
            <Pressable style={[st.przyciskMaly, { marginTop: 14, alignSelf: "center" }]} onPress={onClose}><Text style={st.przyciskMalyTekst}>Zamknij</Text></Pressable>
          </ScrollView>
        </View>
      </View>
    </Modal>
  );
}
