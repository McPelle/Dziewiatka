// Zakładka „Taktyka” w Składzie — czytelne sekcje jak w FM, ale zrozumiale: ustawienie (formacje standardowe i własne,
// zgranie taktyczne), instrukcje zespołowe (w posiadaniu / bez piłki / przejścia), stałe fragmenty, krycie indywidualne,
// plany na wynik i instrukcje indywidualne. Realia: część narzędzi wymaga licencji/sztabu (kłódka z wyjaśnieniem),
// a efekt zależy od jakości wykonania (licencja, sztab, inteligencja piłkarzy, zgranie).
import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import { FORMACJE, przydzielSloty } from "../engine/mecz";
import {
  dostepnaOpcja, efektTaktyki, INSTRUKCJE_ZAW, jakoscWykonania, najgrozniejszy, opisUstawienia, poziomOpcji, POWOD_BLOKADY,
  siatkaAktualna, usunFormacje, walidujSiatke, wczytajFormacje, WYMAGANY_POZIOM, zapiszFormacje, zgranieTaktyczne,
} from "../engine/taktyka";
import type { Nastawienie, PlanTaktyczny, StanGry, Taktyka, Zawodnik } from "../engine/types";
import { SKROT_POZ, opisDopasowania } from "../data/pozycje";
import { kolorOceny, Sekcja } from "./komponenty";
import { CZCIONKA, K, st } from "./styl";
import { M } from "./motyw";
import { AsystentTaktyki } from "./taktyka/AsystentTaktyki";
import { EdytorSfg } from "./taktyka/EdytorSfg"; // sesja 6: P32
import { OdprawaRywala } from "./taktyka/OdprawaRywala"; // sesja 6: P39
import { formacjeGry, paskiZgrania } from "../engine/taktykaZespolu"; // sesja 6: P30, P38
import { najblizszyRywal, przewidywanaXI } from "../engine/generatorTaktyki/rywal"; // sesja 6: P31 — cel krycia
import { PasekLiczb } from "./ds/ekranyGry";
import { TytulSekcji } from "./ds/ekrany";
import { KolumnyUkladu } from "./ds/uklad";
import { Ikona, TekstZIkona } from "./Ikona"; // generatorTaktyki: asystent AUTO i plan na mecz

type Opcja<T extends string> = [T, string];
function Wybor<T extends string>({ tytul, opis, wartosc, opcje, na, blokada }: { tytul: string; opis?: string; wartosc: T; opcje: Opcja<T>[]; na: (v: T) => void; blokada?: string }) {
  return (
    <View style={{ marginTop: 8, opacity: blokada ? 0.55 : 1 }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>{blokada ? <Ikona nazwa="klodka" rozmiar={14} kolor={K.szary} /> : null}<Text style={{ color: K.tekst, fontSize: 13, fontWeight: "800", fontFamily: CZCIONKA }}>{tytul}</Text></View>
      <View style={[st.wiersz, { flexWrap: "wrap" }]}>
        {opcje.map(([v, et]) => {
          const akt = v === wartosc;
          return (
            <Pressable key={v} disabled={!!blokada} onPress={() => na(v)} style={[st.chip, akt && st.chipAktywny]} accessibilityRole="radio" accessibilityState={{ selected: akt, disabled: !!blokada }}>
              <Text style={{ color: akt ? K.naZlocie : K.tekst, fontWeight: "600", fontSize: 12.5 }}>{et}</Text>
            </Pressable>
          );
        })}
      </View>
      {blokada ? <Text style={[st.maly, { fontSize: 11 }]}>{blokada}</Text> : opis ? <Text style={[st.maly, { fontSize: 11 }]}>{opis}</Text> : null}
    </View>
  );
}
const tak = (b?: boolean) => (b ? "tak" : "nie");

export function TaktykaPanel({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const t = s.taktyka;
  const [nazwaF, setNazwaF] = useState("");
  const [info, setInfo] = useState<string | null>(null);
  const P = poziomOpcji(s);
  const blok = (op: keyof typeof WYMAGANY_POZIOM) => (dostepnaOpcja(s, op) ? undefined : POWOD_BLOKADY[WYMAGANY_POZIOM[op]]);
  const ust = <K2 extends keyof Taktyka>(k: K2, v: Taktyka[K2]) => { t[k] = v; odswiez(); };
  const xi = t.sklad.map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const ef = efektTaktyki(s, s.mojKlub, xi);
  const J = jakoscWykonania(s, xi);
  const siatka = siatkaAktualna(s);
  const wal = walidujSiatke(siatka);
  const zg = zgranieTaktyczne(s);
  const standard = formacjeGry(Object.keys(FORMACJE)); // sesja 6 (P30): + 4-3-1-2, 4-2-2-2, 3-4-2-1, 3-2-4-1
  const pz = paskiZgrania(s, zg); // sesja 6 (P38): zgranie formacji i instrukcji
  const rywalXI = (() => { try { const r = najblizszyRywal(s); return r ? przewidywanaXI(s, r.klubId).xi : []; } catch { return []; } })();
  const wlasne = (t.wlasneFormacje ?? []).filter((f) => !f.robocza || f.nazwa === t.formacja);
  const wszystkieF = [...standard, ...wlasne.map((f) => f.nazwa)];
  const plan = (k: "prowadzimy" | "przegrywamy") => t.plany?.[k];
  const ustPlan = (k: "prowadzimy" | "przegrywamy", p: Partial<PlanTaktyczny> | null) => { t.plany = { ...(t.plany ?? {}), [k]: p ? { ...(t.plany?.[k] ?? {}), ...p } : undefined }; odswiez(); };
  const NAST: Opcja<Nastawienie>[] = [["autobus", "Autobus"], ["obronne", "Obronne"], ["zrownowazone", "Zrównoważone"], ["ofensywne", "Ofensywne"]];

  const NAZWA_NAST: Record<string, string> = { autobus: "Autobus", obronne: "Obronne", zrownowazone: "Zrównow.", ofensywne: "Ofensywne" };
  return (
    <KolumnyUkladu maks={2}>
      {/* tablica taktyki (ds/ekranyGry PasekLiczb) — ten sam język co belki zakładek kariery (etap 3) */}
      <PasekLiczb tytul="Twoja taktyka" statystyki={[
        { e: "Formacja", v: t.formacja.length > 9 ? t.formacja.slice(0, 9) + "…" : t.formacja, kolor: M.akcent },
        { e: "Nastawienie", v: NAZWA_NAST[t.nastawienie] ?? t.nastawienie },
        { e: "Wykonanie", v: `${Math.round(J * 100)}%`, kolor: kolorOceny(J * 100) },
        { e: "Zgranie", v: `${zg}%`, kolor: kolorOceny(zg) },
      ]} />
      <AsystentTaktyki s={s} odswiez={odswiez} />
      <Sekcja tytul="Twoje możliwości" ikona="🎓" styl={{ marginTop: 12 }}>
        <View style={[st.wiersz, { justifyContent: "space-between" }]}>
          <Text style={st.maly}>Poziom narzędzi: <Text style={{ color: M.akcent, fontWeight: "800" }}>{["", "podstawowy", "rozszerzony", "pełny"][P]}</Text> (licencja UEFA {s.trenerLicencja ?? "C"}{s.kluby[s.mojKlub]?.sztab?.asystent ? `, asystent ${s.kluby[s.mojKlub].sztab!.asystent!.poziom}` : ""}{s.kluby[s.mojKlub]?.sztab?.analityk ? `, analityk ${s.kluby[s.mojKlub].sztab!.analityk!.poziom}` : ""})</Text>
        </View>
        <View style={[st.wiersz, { gap: 8, marginTop: 6 }]}>
          <Text style={[st.maly, { width: 128 }]}>Jakość wykonania</Text>
          <View style={{ flex: 1, height: 8, backgroundColor: K.linia, borderRadius: 4, overflow: "hidden" }}><View style={{ width: `${Math.round(J * 100)}%`, height: 8, backgroundColor: kolorOceny(J * 100) }} /></View>
          <Text style={{ color: kolorOceny(J * 100), fontWeight: "900", width: 40, textAlign: "right" }}>{Math.round(J * 100)}%</Text>
        </View>
        <View style={[st.wiersz, { gap: 8, marginTop: 4 }]}>
          <Text style={[st.maly, { width: 128 }]}>Zgranie z ustawieniem</Text>
          <View style={{ flex: 1, height: 8, backgroundColor: K.linia, borderRadius: 4, overflow: "hidden" }}><View style={{ width: `${zg}%`, height: 8, backgroundColor: kolorOceny(zg) }} /></View>
          <Text style={{ color: kolorOceny(zg), fontWeight: "900", width: 40, textAlign: "right" }}>{zg}%</Text>
        </View>
        <View style={[st.wiersz, { gap: 8, marginTop: 4 }]}>
          <Text style={[st.maly, { width: 128 }]}>Zgranie z instrukcjami</Text>
          <View style={{ flex: 1, height: 8, backgroundColor: K.linia, borderRadius: 4, overflow: "hidden" }}><View style={{ width: `${pz.instrukcje}%`, height: 8, backgroundColor: kolorOceny(pz.instrukcje) }} /></View>
          <Text style={{ color: kolorOceny(pz.instrukcje), fontWeight: "900", width: 40, textAlign: "right" }}>{pz.instrukcje}%</Text>
        </View>
        {pz.zmiana ? <Text style={[st.maly, { fontSize: 11, color: M.akcent }]}>Zmieniłeś instrukcje — drużyna uczy się ich od nowa (zgranie spadło; rośnie z każdym meczem i treningiem „Zgranie zespołu”).</Text> : null}
        <Text style={[st.maly, { fontSize: 11, marginTop: 4 }]}>Jakość = licencja i sztab + praca zespołowa, decyzje i koncentracja piłkarzy + zgranie. W klasie B nawet dobry plan wykonuje się „mniej więcej” — efekty instrukcji są mniejsze. Zgranie rośnie z meczami i treningiem „Zgranie zespołu”.</Text>
        {ef.opis.length > 0 && <View style={{ marginTop: 6 }}>{ef.opis.map((o, i) => <Text key={i} style={[st.maly, { color: K.tekst }]}>• {o}</Text>)}</View>}
        <Text style={[st.maly, { marginTop: 4 }]}>Bilans instrukcji: atak <Text style={{ color: ef.atak >= 1 ? K.zielony : K.czerwony, fontWeight: "800" }}>{ef.atak >= 1 ? "+" : ""}{Math.round((ef.atak - 1) * 100)}%</Text> · ryzyko z tyłu <Text style={{ color: ef.przeciek <= 1 ? K.zielony : K.czerwony, fontWeight: "800" }}>{ef.przeciek >= 1 ? "+" : ""}{Math.round((ef.przeciek - 1) * 100)}%</Text> · posiadanie {ef.posiadanie >= 0 ? "+" : ""}{Math.round(ef.posiadanie)} pp · zmęczenie {Math.round((ef.zmeczenie - 1) * 100)}%</Text>
      </Sekcja>

      <Sekcja tytul="Ustawienie" ikona="📐">
        <Text style={[st.maly, { marginTop: 2 }]}>Aktualnie: <Text style={{ color: M.akcent, fontWeight: "800" }}>{t.formacja}</Text> · {opisUstawienia(siatka)}</Text>
        {wal.uwagi.map((u, i) => <Text key={i} style={[st.maly, { color: M.akcent }]}>⚠ {u}</Text>)}
        <TytulSekcji wKarcie tytul="Formacje standardowe" licznik={standard.length} />
        <View style={[st.wiersz, { flexWrap: "wrap" }]}>
          {standard.map((n) => (
            <Pressable key={n} onPress={() => { wczytajFormacje(s, n); if (t.auto) t.auto = true; odswiez(); }} style={[st.chip, n === t.formacja && st.chipAktywny]}>
              <Text style={{ color: n === t.formacja ? K.naZlocie : K.tekst, fontWeight: "700" }}>{n}</Text>
            </Pressable>
          ))}
        </View>
        <TytulSekcji wKarcie tytul="Własne formacje" licznik={wlasne.length || undefined} />
        <Text style={[st.maly, { fontSize: 11 }]}>Przesuwaj zawodników na boisku („Ustaw skład na boisku”) na dowolne pola siatki — 10 z pola + bramkarz. Powstaje ustawienie robocze; zapisz je pod nazwą. Nowa formacja wymaga zgrania (kilka meczów i treningów).</Text>
        {wlasne.length === 0 && <Text style={[st.maly, { marginTop: 4 }]}>Brak zapisanych.</Text>}
        {wlasne.map((f) => (
          <View key={f.nazwa} style={[st.wiersz, { gap: 6, marginTop: 6 }]}>
            <Text style={[st.tekst, { flex: 1, fontSize: 14 }]} numberOfLines={1}>{f.nazwa}{f.robocza ? " (robocza)" : ""} <Text style={st.maly}>· {opisUstawienia(f.sloty)} · zgranie {zgranieTaktyczne(s, f.nazwa)}%</Text></Text>
            <Pressable style={[st.przyciskMaly, f.nazwa === t.formacja && { borderColor: M.akcent }]} onPress={() => { const b = wczytajFormacje(s, f.nazwa); setInfo(b); odswiez(); }}><Text style={st.przyciskMalyTekst}>{f.nazwa === t.formacja ? "✓ Aktywna" : "Ustaw"}</Text></Pressable>
            <Pressable style={[st.przyciskMaly, { borderColor: K.czerwony }]} onPress={() => { usunFormacje(s, f.nazwa); odswiez(); }}><Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>✕</Text></Pressable>
          </View>
        ))}
        <View style={[st.wiersz, { gap: 6, marginTop: 8 }]}>
          <TextInput value={nazwaF} onChangeText={setNazwaF} placeholder="nazwa, np. 4-2-3-1 na wyjazdy" placeholderTextColor={K.szary} maxLength={24} style={[st.input, { flex: 1, minWidth: 0, width: 0, paddingVertical: 9 }]} />
          <Pressable style={[st.przyciskMaly, { minHeight: 44, justifyContent: "center", marginBottom: 0 }]} onPress={() => { const b = zapiszFormacje(s, nazwaF); setInfo(b ?? `✓ Zapisano „★ ${nazwaF.trim()}”.`); if (!b) setNazwaF(""); odswiez(); }}>
            <TekstZIkona tekst={`💾 Zapisz ustawienie`} styl={st.przyciskMalyTekst} />
          </Pressable>
        </View>
        {info ? <Text style={[st.maly, { marginTop: 4, color: info.startsWith("✓") ? K.zielony : K.czerwony }]}>{info}</Text> : null}
        {t.sklad.length === 11 && (() => {
          const role = przydzielSloty(s, t.sklad, t.formacja, !!t.reczneSloty);
          return (
            <View style={{ marginTop: 8 }}>
              <TytulSekcji wKarcie tytul="Obsada pozycji" styl={{ marginTop: 0 }} />
              <View style={[st.wiersz, { flexWrap: "wrap", gap: 4 }]}>
                {role.map((r, i) => {
                  const z = r.id ? s.zawodnicy[r.id] : null; const poza = r.dopas < 0.999; const o = opisDopasowania(r.dopas);
                  return (
                    <View key={i} style={{ borderWidth: 1, borderColor: poza ? o.kolor : K.linia, borderRadius: 6, paddingHorizontal: 6, paddingVertical: 3, marginBottom: 2 }}>
                      <Text style={{ fontSize: 10, color: poza ? o.kolor : K.szary, fontWeight: "700" }}>{SKROT_POZ[r.slot]}{z ? ` · ${Math.floor(z.umiej * r.dopas)}` : ""}{poza && z ? ` (${Math.round((r.dopas - 1) * 100)}%)` : ""}</Text>
                      <Text style={{ fontSize: 11, color: K.tekst }} numberOfLines={1}>{z ? z.nazwisko : "—"}{poza ? " ⚠" : ""}</Text>
                    </View>
                  );
                })}
              </View>
              {role.some((r) => r.dopas < 0.999) && <Text style={[st.maly, { color: M.akcent, marginTop: 2 }]}>⚠ = gra poza swoją pozycją (liczba = OVR na tej pozycji). Naucz go pozycji w Centrum treningu.</Text>}
            </View>
          );
        })()}
      </Sekcja>

      <Sekcja tytul="Ogólne" ikona="🧭">
        <Wybor tytul="Nastawienie" wartosc={t.nastawienie} opcje={NAST} na={(v) => ust("nastawienie", v)} opis="Ile ryzykujemy: autobus = minimum ataku, ofensywne = więcej goli po obu stronach." />
        <Wybor tytul="Tempo gry" wartosc={t.tempo ?? "normalne"} opcje={[["wolne", "Wolne"], ["normalne", "Normalne"], ["szybkie", "Szybkie"]]} na={(v) => ust("tempo", v)} opis="Szybkie = więcej sytuacji i zmęczenia; opłaca się przy dobrych decyzjach i technice." />
      </Sekcja>

      <Sekcja tytul="W posiadaniu piłki" ikona="⚽">
        <Wybor tytul="Styl rozegrania" wartosc={t.rozegranie ?? "mieszane"} opcje={[["krotkie", "Krótkie podania"], ["mieszane", "Mieszane"], ["dlugie", "Długie piłki"], ["bezposrednie", "Bezpośrednio"]]} na={(v) => ust("rozegranie", v)} opis="Krótkie wymagają techniki i opanowania; długie — wysokiego, silnego napastnika; bezpośrednio — szybkich." />
        <Wybor tytul="Kierunek ataku" wartosc={t.kanal ?? "mieszany"} opcje={[["skrzydla", "Skrzydłami"], ["mieszany", "Mieszany"], ["srodek", "Środkiem"]]} na={(v) => ust("kanal", v)} opis="Skrzydłami = dośrodkowania i główki; środkiem = podania prostopadłe (wizja, technika)." />
        <Wybor tytul="Szerokość" wartosc={t.szerokosc ?? "normalna"} opcje={[["waska", "Wąsko"], ["normalna", "Normalnie"], ["szeroka", "Szeroko"]]} na={(v) => ust("szerokosc", v)} />
        <Wybor tytul="Kontrataki" wartosc={tak(t.kontry) as "tak" | "nie"} opcje={[["nie", "Nie"], ["tak", "Tak — czekamy i wychodzimy szybko"]]} na={(v) => ust("kontry", v === "tak")} opis="Opłaca się z szybkimi napastnikami i przeciw silniejszym." />
      </Sekcja>

      <Sekcja tytul="Bez piłki" ikona="🛡">
        <Wybor tytul="Linia obrony" wartosc={t.liniaObrony ?? "normalna"} opcje={[["niska", "Nisko (blok)"], ["normalna", "Normalnie"], ["wysoka", "Wysoko"]]} na={(v) => ust("liniaObrony", v)} opis="Wysoka linia potrzebuje szybkich obrońców (albo bramkarza-libero)." />
        <Wybor tytul="Pułapka ofsajdowa" wartosc={tak(t.pulapka) as "tak" | "nie"} opcje={[["nie", "Nie"], ["tak", "Tak"]]} na={(v) => ust("pulapka", v === "tak")} blokada={blok("pulapka")} opis="Działa przy zgranej, skoncentrowanej linii — źle wykonana kończy się sam na sam." />
        <Wybor tytul="Intensywność pressingu" wartosc={t.pressing ?? "sredni"} opcje={[["niski", "Niska"], ["sredni", "Średnia"], ["wysoki", "Wysoka"]]} na={(v) => ust("pressing", v)} opis="Wysoka = odbiory wysoko, ale zmęczenie i kartki; potrzebna pracowitość i wytrzymałość." />
        <Wybor tytul="Linia pressingu" wartosc={t.liniaPressingu ?? "srednia"} opcje={[["niska", "Własna połowa"], ["srednia", "Środek"], ["wysoka", "Pod bramką rywala"]]} na={(v) => ust("liniaPressingu", v)} blokada={blok("liniaPressingu")} />
        <Wybor tytul="Ustawienie bez piłki" wartosc={t.ksztaltBezPilki ?? "formacja"} opcje={[["formacja", "Jak formacja"], ["kompaktowy", "Blok 4-5-1"], ["piatka", "Obrona piątką"], ["wysoki", "Napastnicy z przodu"]]} na={(v) => ust("ksztaltBezPilki", v)} blokada={blok("ksztaltBezPilki")} opis="Zmiana kształtu między fazami wymaga zgranej drużyny; blok — pracowitych pomocników." />
        <Wybor tytul="Krycie" wartosc={t.krycie ?? "strefowe"} opcje={[["strefowe", "Strefowe"], ["za_czlowiekiem", "Za człowiekiem"]]} na={(v) => ust("krycie", v)} opis="Za człowiekiem — przy dobrym kryciu i koncentracji obrońców." />
      </Sekcja>

      <Sekcja tytul="Przejścia" ikona="🔁">
        <Wybor tytul="Ustawienie z piłką" wartosc={t.ksztaltZPilka ?? "formacja"} opcje={[["formacja", "Jak formacja"], ["boczni_wysoko", "Boczni wysoko (2-3-5)"], ["trojka_z_tylu", "Trójka z tyłu (3-2-5)"]]} na={(v) => ust("ksztaltZPilka", v)} blokada={blok("ksztaltZPilka")} opis="Boczni wysoko — potrzebują szybkości i dośrodkowań; trójka z tyłu — spokojnego rozegrania." />
        <Wybor tytul="Po stracie piłki" wartosc={t.poStracie ?? "mieszane"} opcje={[["kontrpressing", "Kontrpressing"], ["mieszane", "Zależnie od sytuacji"], ["powrot", "Szybki powrót"]]} na={(v) => ust("poStracie", v)} blokada={blok("poStracie")} opis="Kontrpressing męczy i wymaga pracowitych zawodników; powrót zamyka środek, ale mniej odbiorów wysoko." />
        <Wybor tytul="Po odbiorze piłki" wartosc={t.przejscie ?? "mieszane"} opcje={[["kontra", "Szybki atak"], ["mieszane", "Zależnie od sytuacji"], ["utrzymanie", "Uspokój grę"]]} na={(v) => ust("przejscie", v)} blokada={blok("przejscie")} />
        <Wybor tytul="Bramkarz przy wznowieniu" wartosc={t.wznowienie ?? "mieszane"} opcje={[["krotko", "Krótko do obrońców"], ["mieszane", "Różnie"], ["dlugo", "Długo"], ["szybko", "Szybki wyrzut"]]} na={(v) => ust("wznowienie", v)} blokada={blok("wznowienie")} opis="Krótko — tylko z bramkarzem grającym nogami; szybki wyrzut napędza kontry." />
        <Wybor tytul="Gra na czas przy prowadzeniu (końcówka)" wartosc={tak(t.graNaCzas) as "tak" | "nie"} opcje={[["nie", "Nie"], ["tak", "Tak"]]} na={(v) => ust("graNaCzas", v === "tak")} opis="Wolniej, mniej sytuacji obu stron, ale więcej żółtych kartek i doliczonego czasu." />
      </Sekcja>

      <Sekcja tytul="Stałe fragmenty" ikona="🎯">
        {blok("sfg") ? <View style={{ flexDirection: "row", alignItems: "center", gap: 6, opacity: 0.75 }}><Ikona nazwa="klodka" rozmiar={14} kolor={K.szary} /><Text style={[st.maly, { flex: 1 }]}>{blok("sfg")} Stałe fragmenty ustawia wtedy asystent.</Text></View>
          : <EdytorSfg s={s} odswiez={odswiez} />}
      </Sekcja>

      <Sekcja tytul="Odprawa przed meczem" ikona="📋">
        <OdprawaRywala s={s} />
      </Sekcja>

      <Sekcja tytul="Krycie indywidualne" ikona="🎯">
        {(() => {
          const b = blok("kryjNaj");
          const kand = xi.filter((z) => z.poz === "OBR" || z.poz === "POM");
          return (
            <View style={{ opacity: b ? 0.55 : 1 }}>
              <Text style={st.maly}>Najgroźniejszy zawodnik rywala (wybiera analiza przed meczem) dostaje „cień” — mniej strzela, ale kryjący mniej daje w ataku.</Text>
              <Wybor tytul="Kryj najgroźniejszego" wartosc={tak(t.kryjNaj?.aktywne) as "tak" | "nie"} opcje={[["nie", "Nie"], ["tak", "Tak"]]} na={(v) => { t.kryjNaj = { ...(t.kryjNaj ?? {}), aktywne: v === "tak" }; odswiez(); }} blokada={b} />
              {!b && t.kryjNaj?.aktywne && (
                <View style={[st.wiersz, { flexWrap: "wrap", marginTop: 4 }]}>
                  <Pressable onPress={() => { t.kryjNaj = { aktywne: true }; odswiez(); }} style={[st.chip, !t.kryjNaj?.kryjacy && st.chipAktywny]}><Text style={{ color: !t.kryjNaj?.kryjacy ? K.naZlocie : K.tekst, fontSize: 12 }}>Auto</Text></Pressable>
                  {kand.map((z) => <Pressable key={z.id} onPress={() => { t.kryjNaj = { aktywne: true, kryjacy: z.id }; odswiez(); }} style={[st.chip, t.kryjNaj?.kryjacy === z.id && st.chipAktywny]}><Text style={{ color: t.kryjNaj?.kryjacy === z.id ? K.naZlocie : K.tekst, fontSize: 12 }}>{z.nazwisko}</Text></Pressable>)}
                </View>
              )}
              {!b && t.kryjNaj?.aktywne && s.raportRywala && (() => { const r = s.kluby[s.raportRywala!.klubId]; const n = r ? najgrozniejszy(r.zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean)) : undefined; return n ? <Text style={[st.maly, { marginTop: 4 }]}>Najbliższy rywal: groźny {n.imie} {n.nazwisko} ({n.pozS ? SKROT_POZ[n.pozS] : n.poz}).</Text> : null; })()}
            </View>
          );
        })()}
      </Sekcja>

      <Sekcja tytul="Plany na wynik" ikona="⏱">
        {(() => {
          const b = blok("plany");
          return (["prowadzimy", "przegrywamy"] as const).map((k) => {
            const p = plan(k);
            return (
              <View key={k} style={{ opacity: b ? 0.55 : 1, marginTop: 6, paddingTop: 6, borderTopWidth: k === "przegrywamy" ? 1 : 0, borderTopColor: K.linia }}>
                <View style={{ flexDirection: "row", alignItems: "center", gap: 5 }}>{b ? <Ikona nazwa="klodka" rozmiar={14} kolor={K.szary} /> : null}<Text style={{ color: K.tekst, fontWeight: "900", fontFamily: CZCIONKA }}>Gdy {k}{p ? "" : " — bez zmian"}</Text></View>
                {b ? <Text style={[st.maly, { fontSize: 11 }]}>{b}</Text> : <>
                  <Wybor tytul="Od minuty" wartosc={String(p?.odMinuty ?? 60) as "60"} opcje={(["55", "60", "70", "75", "80"] as const).map((m) => [m, `${m}'`] as Opcja<"60">)} na={(v) => ustPlan(k, { odMinuty: Number(v) })} />
                  <Wybor tytul="Nastawienie" wartosc={(p?.nastawienie ?? "bez") as Nastawienie | "bez"} opcje={[["bez", "Bez zmian"], ...NAST] as Opcja<Nastawienie | "bez">[]} na={(v) => ustPlan(k, { nastawienie: v === "bez" ? undefined : v })} />
                  <Wybor tytul="Formacja" wartosc={(p?.formacja ?? "bez") as string} opcje={[["bez", "Bez zmian"], ...wszystkieF.map((f) => [f, f] as Opcja<string>)]} na={(v) => ustPlan(k, { formacja: v === "bez" ? undefined : v })} />
                  {k === "prowadzimy" && <Wybor tytul="Gra na czas" wartosc={tak(p?.graNaCzas) as "tak" | "nie"} opcje={[["nie", "Nie"], ["tak", "Tak"]]} na={(v) => ustPlan(k, { graNaCzas: v === "tak" })} />}
                  {p && <Pressable onPress={() => ustPlan(k, null)} accessibilityRole="button" style={{ marginTop: 4, minHeight: 44, justifyContent: "center", alignSelf: "flex-start" }}><Text style={[st.maly, { color: K.czerwony, fontWeight: "700" }]}>Usuń plan</Text></Pressable>}
                </>}
              </View>
            );
          });
        })()}
        <Text style={[st.maly, { fontSize: 11, marginTop: 6 }]}>Plan włącza się sam (mecz na żywo i symulacja) — np. przy prowadzeniu od 75' „obronne” i gra na czas, przy przegrywaniu od 60' „ofensywne” i trzech napastników.</Text>
      </Sekcja>

      <Sekcja tytul="Instrukcje indywidualne" ikona="🗣">
        {(() => {
          const b = blok("instrukcjeZaw");
          if (b) return <View style={{ flexDirection: "row", alignItems: "center", gap: 6, opacity: 0.75 }}><Ikona nazwa="klodka" rozmiar={14} kolor={K.szary} /><Text style={[st.maly, { flex: 1 }]}>{b}</Text></View>;
          if (!xi.length) return <Text style={st.maly}>Ustaw jedenastkę, by dać zawodnikom zadania.</Text>;
          return xi.map((z) => {
            const ins = t.instrukcjeZaw?.[z.id] ?? [];
            const dost = INSTRUKCJE_ZAW.filter((d) => d.dla.includes(z.poz));
            if (!dost.length) return null;
            return (
              <View key={z.id} style={{ paddingVertical: 5, borderTopWidth: 1, borderTopColor: K.linia }}>
                <Text style={{ color: K.tekst, fontWeight: "800", fontSize: 13, fontFamily: CZCIONKA }}>{z.pozS ? SKROT_POZ[z.pozS] : z.poz} {z.nazwisko}</Text>
                <View style={[st.wiersz, { flexWrap: "wrap" }]}>
                  {dost.map((d) => {
                    const akt = ins.includes(d.kod);
                    return (
                      <Pressable key={d.kod} accessibilityLabel={`${d.nazwa}: ${d.opis}`} onPress={() => { const nowe = akt ? ins.filter((x) => x !== d.kod) : [...ins, d.kod].filter((x) => !(d.kod === "zostanZTylu" && x === "podlaczaj") && !(d.kod === "podlaczaj" && x === "zostanZTylu")); t.instrukcjeZaw = { ...(t.instrukcjeZaw ?? {}), [z.id]: nowe }; odswiez(); }}
                        style={[st.chip, akt && st.chipAktywny, { paddingVertical: 4 }]}>
                        <Text style={{ color: akt ? K.naZlocie : K.tekst, fontSize: 11.5 }}>{d.nazwa}</Text>
                      </Pressable>
                    );
                  })}
                </View>
                {ins.includes("kryjCzlowieka") && (P < 3 ? <Text style={[st.maly, { fontSize: 11 }]}>{POWOD_BLOKADY[3]}</Text> : (
                  <View style={[st.wiersz, { flexWrap: "wrap" }]}>
                    <Text style={[st.maly, { width: "100%" }]}>Kogo kryje (przewidywana jedenastka rywala):</Text>
                    {rywalXI.filter((r) => r.poz !== "BR").map((r) => { const ak = t.zespol?.kryj?.[z.id] === r.id; return (
                      <Pressable key={r.id} onPress={() => { const k = { ...(t.zespol?.kryj ?? {}) }; if (ak) delete k[z.id]; else k[z.id] = r.id; t.zespol = { ...(t.zespol ?? {}), kryj: k }; odswiez(); }} style={[st.chip, ak && st.chipAktywny, { paddingVertical: 4 }]}>
                        <Text style={{ color: ak ? K.naZlocie : K.tekst, fontSize: 11.5 }}>{r.pozS ? SKROT_POZ[r.pozS] : r.poz} {r.nazwisko}</Text>
                      </Pressable>); })}
                  </View>))}
              </View>
            );
          });
        })()}
        <Text style={[st.maly, { fontSize: 11, marginTop: 6 }]}>Instrukcja działa, gdy zawodnik ma do niej umiejętności (np. „strzelaj z dystansu” przy słabym strzale z dystansu szkodzi). Role ustawisz w profilu zawodnika.</Text>
      </Sekcja>
    </KolumnyUkladu>
  );
}
