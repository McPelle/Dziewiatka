// Ekran pełnego sztabu i personelu klubu (generatorSztabu): Ludzie (karty każdej osoby), Zadania, Umowy, Rynek (negocjacje),
// Licencje (kryteria personalne, kursy, ławka, „trener w protokole”), Sprawy (decyzje, odprawa, typer, dziennik).
import { useStopniowo, wierszWirtualny } from "../ds/listaStopniowa"; // P7: wirtualizacja listy personelu
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import {
  ATR, DEF, NAZWA_GRUPY, ROLE, charakterCzlonka, jakosc, kursDla, licencjaWazna, nazwaKw, nazwaRoli, negocjuj, obowiazkiTrenera, obsadaLawki,
  odpowiedzSztabu, odprawa, przedluz, przydzielZadanie, roleDoObsadzenia, rynekRoli, stanPersonelu, ustawFiguranta, wymogiPersonelu,
  wyslijNaKurs, zatrudnij, zLicencjaPierwszego, zwolnij, poziomZAtr, wymaganaTrenera,
  GRUPY as GRUPY_MLODZ, IKONA_ROLI, glebokosc, kadraAkademii, kursTreneraGrupy, mnoznikGrupy, limitRoli, spelniaGrupy, stazeDla, tytulOsoby, wyslijNaStaz, wymaganaGrupy,
  type CzlonekSztabu, type FormaUmowy, type GrupaPersonelu, type KandydatSztabu, type RolaPersonelu, type WynikNegocjacji,
} from "../../engine/generatorSztabu";
import { rozmowcaPracownik, type Rozmowca } from "../../engine/generatorRozmow";
import type { StanGry } from "../../engine/types";
import { narodowoscKraju } from "../../data/narodowosci";
import { TwarzSztabu } from "../Twarz";
import { PasekAtrybutu, SiatkaKafli } from "../komponenty";
import { K, st } from "../styl";
import { M } from "../motyw";
import { zl } from "../format";
import { komunikat, potwierdz } from "../okna";
import { odm } from "../../engine/losuj";
import { Ikona } from "../Ikona";
import { Gwiazdki } from "../Gwiazdki";
import { RaportDyrektora } from "../statystykiLigowe/RaportDyrektora"; // punkt 45: mój klub na tle ligi

type Zakl = "ludzie" | "wplyw" | "akademia" | "zadania" | "umowy" | "rynek" | "licencje" | "sprawy" | "raport";
const ZAKL: [Zakl, string][] = [["ludzie", "Ludzie"], ["wplyw", "Wpływ"], ["akademia", "Akademia"], ["zadania", "Zadania"], ["umowy", "Umowy"], ["rynek", "Rynek"], ["licencje", "Licencje"], ["sprawy", "Sprawy"], ["raport", "Raport"]];
const FORMA: Record<FormaUmowy, string> = { etat: "umowa o pracę", kontrakt: "kontrakt", b2b: "umowa B2B", zlecenie: "umowa zlecenie", zaMecz: "płatne za mecz", spolecznie: "społecznie", dyzur: "dyżur (za mecz)" };
const gw = (n: number) => "★".repeat(n) + "☆".repeat(Math.max(0, 5 - n));
const info = (t: string | null) => { if (t) komunikat(t); };
const plk = (c: { plec: "M" | "K" }, m: string, k: string) => (c.plec === "K" ? k : m);

function Pasek({ v, kolor }: { v: number; kolor: string }) {
  return <View style={{ height: 5, backgroundColor: K.karta2, borderRadius: 3, flex: 1 }}><View style={{ width: `${Math.max(3, Math.min(100, v))}%`, height: 5, backgroundColor: kolor, borderRadius: 3 }} /></View>;
}
function Chip({ t, akt, on, kolor }: { t: string; akt?: boolean; on: () => void; kolor?: string }) {
  return <Pressable onPress={on} style={[st.chip, { minHeight: 34, paddingVertical: 5, paddingHorizontal: 10, marginRight: 6, marginBottom: 6 }, akt && st.chipAktywny, kolor ? { borderColor: kolor } : null]}><Text style={{ color: akt ? K.naZlocie : K.tekst, fontSize: 12.5, fontWeight: "700" }}>{t}</Text></Pressable>;
}
function Przycisk({ t, kolor = M.akcent, on }: { t: string; kolor?: string; on: () => void }) {
  return <Pressable onPress={on} style={[st.przyciskMaly, { borderColor: kolor, paddingVertical: 7, paddingHorizontal: 10 }]}><Text style={[st.przyciskMalyTekst, { color: kolor, fontSize: 12.5 }]}>{t}</Text></Pressable>;
}

function Twarzyczka({ s, c, r = 40 }: { s: StanGry; c: CzlonekSztabu; r?: number }) {
  return <TwarzSztabu s={s} klubId={s.mojKlub} osobaId={c.id} seed={`${c.imie} ${c.nazwisko}`} plec={c.plec} rozmiar={r} wiek={c.wiek} rola="sztab" dna={c.dna} kraj={c.kraj} />;
}

/** Karta jednej osoby — wszystko o niej. */
function KartaOsoby({ s, c, odswiez, onRozmowa }: { s: StanGry; c: CzlonekSztabu; odswiez: () => void; onRozmowa?: (r: Rozmowca) => void }) {
  const k = s.kluby[s.mojKlub];
  const ch = charakterCzlonka(s, c, k.poziom);
  const d = DEF[c.rola];
  const kurs = kursDla(s, c);
  const lic = d.trener && c.licencjaOd != null ? (licencjaWazna(c, s.sezon) ? `ważna do 31.12.${c.licencjaOd + 3} r. · doszkalanie ${c.doszkalanie ?? 0}/15 pkt` : "⚠ wygasła — brak doszkalania") : null;
  return (
    <View style={{ marginTop: 6, paddingTop: 8, borderTopWidth: 1, borderTopColor: K.linia }}>
      <View style={[st.wiersz, { gap: 10, alignItems: "flex-start" }]}>
        <Twarzyczka s={s} c={c} r={64} />
        <View style={{ flex: 1 }}>
          <Text style={[st.maly, { fontSize: 12 }]}>{narodowoscKraju(c.kraj)?.flaga ?? "🇵🇱"} {c.wiek} l. · ur. {c.urodziny} · w klubie od {c.od} r.{c.kraj ? ` · polski ${Math.round(c.polski ?? 0)}%` : ""}</Text>
          <Text style={[st.maly, { fontSize: 12, color: K.tekst }]}>🎓 {nazwaKw(c.rola, c.kw)}{lic ? ` — ${lic}` : ""}</Text>
          {c.kurs && <Text style={[st.maly, { fontSize: 12, color: M.akcent }]}>📚 {c.kurs.nazwa}: zostało {Math.ceil(c.kurs.dniZostalo / 7)} tyg., potem egzamin</Text>}
          <Text style={[st.maly, { fontSize: 12 }]}>📄 {FORMA[c.forma]} · {c.pensja ? `${zl(c.pensja)}/tydz.` : "bez wynagrodzenia"}{c.umowaDo != null ? ` · do czerwca ${c.umowaDo + 1}` : ""}{c.tylkoMecze ? " · tylko na mecze" : ""}</Text>
          {c.funkcje?.length ? <Text style={[st.maly, { fontSize: 12, color: K.niebieski }]}>🔁 Pełni też: {c.funkcje.map((f) => nazwaRoli(f, c.plec).toLowerCase()).join(", ")}</Text> : null}
        </View>
      </View>
      <View style={{ marginTop: 6 }}>
        {d.atr.map((a) => <PasekAtrybutu key={a} etykieta={ATR[a]} v={(c.atr[a] ?? 1) * 5} szerEtykiety={150} />)}
      </View>
      <Text style={[st.maly, { fontSize: 12, marginTop: 4, color: "#c9d6e6" }]}>🧠 {ch.cechy.join(" · ")}</Text>
      <Text style={[st.maly, { fontSize: 12 }]}>❤ konik: {ch.konik} · ➖ {ch.slabostka}</Text>
      <View style={[st.wiersz, { gap: 8, marginTop: 6 }]}><Text style={[st.maly, { width: 120, fontSize: 12 }]}>Zadowolenie {c.zadowolenie}</Text><Pasek v={c.zadowolenie} kolor={c.zadowolenie >= 60 ? K.zielony : c.zadowolenie >= 30 ? M.akcent : K.czerwony} /></View>
      <View style={[st.wiersz, { gap: 8, marginTop: 4 }]}><Text style={[st.maly, { width: 120, fontSize: 12 }]}>Zaufanie trenera {Math.round(c.relacjaTrener)}</Text><Pasek v={c.relacjaTrener} kolor={K.niebieski} /></View>
      {c.byly && <Text style={[st.maly, { fontSize: 12, marginTop: 4 }]}>⚽ Był{plk(c, "", "a")} {c.byly.pozycja === "BR" ? "bramkarzem" : "zawodnikiem"} klubu w latach {c.byly.od}–{c.byly.do} ({odm(c.byly.mecze, "mecz", "mecze", "meczów")}){c.byly.legenda ? " — legenda z kroniki klubu" : ""}.</Text>}
      {c.kuszony && <Text style={[st.maly, { fontSize: 12, color: K.czerwony }]}>📞 Kuszony przez {c.kuszony.klub} ({zl(c.kuszony.pensja)}/tydz.)</Text>}
      {c.smaczki.map((x) => <Text key={x.kod} style={[st.maly, { fontSize: 12, marginTop: 3, fontStyle: "italic" }]}>✦ {x.opis}</Text>)}
      <View style={[st.wiersz, { gap: 6, flexWrap: "wrap", marginTop: 8 }]}>
        {onRozmowa && <Przycisk t="💬 Rozmowa" kolor={K.niebieski} on={() => onRozmowa(rozmowcaPracownik(s, d.rozmowca, { id: c.id, dna: c.dna, imie: c.imie, nazwisko: c.nazwisko, poziom: poziomZAtr(c.atr), pensja: c.pensja, wiek: c.wiek, kraj: c.kraj, polski: c.polski }))} />}
        {kurs && !c.kurs && <Przycisk t={`🎓 ${kurs.nazwa} (${zl(kurs.koszt)})`} on={() => { info(wyslijNaKurs(s, c.id)); odswiez(); }} />}
        {c.forma !== "spolecznie" && <Przycisk t="Przedłuż +1 rok" kolor={K.zielony} on={() => { info(przedluz(s, c.id, 1)); odswiez(); }} />}
        {c.forma !== "spolecznie" && <Przycisk t="+10% i 2 lata" kolor={K.zielony} on={() => { info(przedluz(s, c.id, 2, Math.round((c.pensja * 1.1) / 10) * 10)); odswiez(); }} />}
        <Przycisk t="Zwolnij" kolor={K.czerwony} on={() => potwierdz(`Zwolnić: ${c.imie} ${c.nazwisko} (${nazwaRoli(c.rola, c.plec).toLowerCase()})?\n\nOdprawa: ${zl(odprawa(s, c))}.${s.sezon - c.od >= 20 ? "\nTo człowiek-instytucja — szatnia to odczuje." : ""}`, () => { info(zwolnij(s, c.id)); odswiez(); }, "Zwolnij")} />
      </View>
    </View>
  );
}

function Ludzie({ s, odswiez, onRozmowa }: { s: StanGry; odswiez: () => void; onRozmowa?: (r: Rozmowca) => void }) {
  const stn = stanPersonelu(s);
  const [otw, setOtw] = useState<string | null>(null);
  const k = s.kluby[s.mojKlub];
  const grupy: GrupaPersonelu[] = ["trenerzy", "medyczni", "organizacja", "skauting", "klub"];
  const obsadzone = new Set(stn.osoby.flatMap((o) => [o.rola, ...(o.funkcje ?? [])]));
  const ob = obowiazkiTrenera(k.poziom, obsadzone);
  // P7 (punkt 53): długi personel (Ekstraklasa: kilkadziesiąt osób z portretami) — wiersze partiami i bez układania poza
  // ekranem (ds/listaStopniowa: na natywnych partie co klatkę), żeby arkusz Sztabu otwierał się od razu
  const widoczne = useStopniowo(stn.osoby.length, 6, 8);
  let nrWiersza = 0;
  return (
    <View>
      {ob.length > 0 && <View style={[st.karta, { marginHorizontal: 0, marginTop: 6, borderColor: M.akcent, borderWidth: 1 }]}><Text style={st.naglowek}>Na Twojej głowie</Text>{ob.map((t) => <Text key={t} style={[st.maly, { fontSize: 12.5 }]}>• {t}</Text>)}</View>}
      {grupy.map((g) => {
        const os = stn.osoby.filter((o) => DEF[o.rola].grupa === g).sort((a, b) => ROLE.findIndex((r) => r.rola === a.rola) - ROLE.findIndex((r) => r.rola === b.rola));
        return (
          <View key={g} style={{ marginTop: 10 }}>
            <Text style={st.naglowek}>{NAZWA_GRUPY[g]} ({os.length})</Text>
            {!os.length && <Text style={[st.maly, { fontSize: 12 }]}>Nikt — {g === "trenerzy" ? "pracujesz sam" : "brak osób w tym dziale"}.</Text>}
            {os.map((c) => { if (nrWiersza++ >= widoczne) return null; const wRoli = os.filter((o) => o.rola === c.rola); const nr = wRoli.indexOf(c); const gl = glebokosc(c.rola, obsadzone as Set<RolaPersonelu>); return (
              <View key={c.id} style={[st.karta, { marginHorizontal: 0, marginTop: 6, padding: 10, marginLeft: Math.min(3, gl) * 12, borderLeftWidth: gl ? 2 : 1, borderLeftColor: gl ? M.akcent : K.linia }, otw === c.id ? null : wierszWirtualny(76)]}>
                <Pressable onPress={() => setOtw(otw === c.id ? null : c.id)} style={[st.wiersz, { gap: 10 }]}>
                  <Twarzyczka s={s} c={c} />
                  <View style={{ flex: 1, minWidth: 0 }}>
                    <View style={[st.wiersz, { gap: 5 }]}><Ikona nazwa={IKONA_ROLI[c.rola]} rozmiar={15} /><Text style={[st.tekst, { fontWeight: "800", fontSize: 14.5, flexShrink: 1 }]} numberOfLines={2}>{c.imie} {c.nazwisko}</Text>{c.zTrenerem && <Ikona nazwa="osoby" rozmiar={14} kolor={K.zielony} />}</View>
                    <View style={[st.wiersz, { gap: 6 }]}><Text style={[st.maly, { fontSize: 12, flexShrink: 1 }]} numberOfLines={2}>{tytulOsoby(c, nr, wRoli.length)}{c.funkcje?.length ? ` + ${c.funkcje.length}` : ""}</Text><Gwiazdki wartosc={jakosc(c)} rozmiar={11} /></View>
                    <Text style={[st.maly, { fontSize: 11.5 }]} numberOfLines={2}>{nazwaKw(c.rola, c.kw)}{c.zadanie ? ` · ${DEF[c.rola].zadania.find((z) => z.kod === c.zadanie)?.nazwa ?? c.zadanie}` : ""}{c.staz ? ` · na stażu (${c.staz.gdzie}, ${odm(c.staz.dniZostalo, "dzień", "dni", "dni")})` : ""}{wRoli.length > 1 && nr === 0 ? ` · ${wRoli.length}/${limitRoli(k.poziom, c.rola)} etatów` : ""}</Text>
                  </View>
                  <View accessibilityLabel={`zadowolenie ${c.zadowolenie}`} style={{ width: 12, height: 12, borderRadius: 6, backgroundColor: c.zadowolenie >= 60 ? K.zielony : c.zadowolenie >= 30 ? M.akcent : K.czerwony }} />
                </Pressable>
                {otw === c.id && <KartaOsoby s={s} c={c} odswiez={odswiez} onRozmowa={onRozmowa} />}
                {otw === c.id && !c.staz && stazeDla(s, c).length > 0 && (
                  <View style={[st.wiersz, { flexWrap: "wrap", gap: 5, marginTop: 6 }]}>
                    <Text style={[st.maly, { width: "100%" }]}>Staż w innym klubie (nieobecność, potem wyraźny postęp):</Text>
                    {stazeDla(s, c).map((x) => <Chip key={x.gdzie} t={`${x.gdzie} · ${odm(x.dni, "dzień", "dni", "dni")} · ${zl(x.koszt)}`} on={() => { info(wyslijNaStaz(s, c.id, x.gdzie)); odswiez(); }} />)}
                  </View>
                )}
              </View>
            ); })}
          </View>
        );
      })}
    </View>
  );
}

function Zadania({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const stn = stanPersonelu(s);
  const os = stn.osoby.filter((o) => DEF[o.rola].zadania.length);
  return (
    <View>
      <Text style={[st.maly, { marginTop: 8, fontSize: 12.5 }]}>Przydziel każdemu zadanie na najbliższe tygodnie. Zadanie wpływa na trening, odprawę, urazy, skauting i atmosferę.</Text>
      {os.map((c) => (
        <View key={c.id} style={[st.karta, { marginHorizontal: 0, marginTop: 8, padding: 10 }]}>
          <Text style={[st.tekst, { fontWeight: "800", fontSize: 14 }]}>{DEF[c.rola].ikona} {c.imie} {c.nazwisko} <Text style={st.maly}>· {nazwaRoli(c.rola, c.plec).toLowerCase()}</Text></Text>
          <View style={[st.wiersz, { flexWrap: "wrap", marginTop: 6 }]}>
            {DEF[c.rola].zadania.filter((z) => z.kod !== "dron" || c.smaczki.some((x) => x.kod === "dron")).map((z) => <Chip key={z.kod} t={z.nazwa} akt={c.zadanie === z.kod} on={() => { info(przydzielZadanie(s, c.id, c.zadanie === z.kod ? null : z.kod)); odswiez(); }} />)}
          </View>
          {c.zadanie && <Text style={[st.maly, { fontSize: 11.5 }]}>{DEF[c.rola].zadania.find((z) => z.kod === c.zadanie)?.opis}</Text>}
        </View>
      ))}
      {!os.length && <Text style={[st.maly, { marginTop: 8 }]}>Brak personelu, któremu można przydzielić zadania.</Text>}
    </View>
  );
}

function Umowy({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const stn = stanPersonelu(s);
  const os = [...stn.osoby].sort((a, b) => (a.umowaDo ?? 9999) - (b.umowaDo ?? 9999));
  const suma = stn.osoby.reduce((a, c) => a + c.pensja, 0);
  return (
    <View>
      <SiatkaKafli kolumny={3} styl={{ marginTop: 8 }} kafle={[
        { etykieta: "Osób", wartosc: stn.osoby.length, kolor: K.zielony },
        { etykieta: "Płace / tydz.", wartosc: zl(suma), kolor: K.akcent },
        { etykieta: "Wygasa teraz", wartosc: os.filter((c) => c.umowaDo != null && c.umowaDo <= s.sezon).length, kolor: K.czerwony },
      ]} />
      {os.map((c) => (
        <View key={c.id} style={[st.wiersz, { paddingVertical: 7, borderTopWidth: 1, borderTopColor: K.linia, gap: 8 }]}>
          <View style={{ flex: 1, minWidth: 0 }}>
            <Text style={[st.tekst, { fontSize: 13.5, fontWeight: "700" }]} numberOfLines={1}>{c.imie} {c.nazwisko}</Text>
            <Text style={[st.maly, { fontSize: 11.5 }]} numberOfLines={2}>{nazwaRoli(c.rola, c.plec).toLowerCase()} · {FORMA[c.forma]} · {c.pensja ? `${zl(c.pensja)}/tydz.` : "bez wynagrodzenia"}{c.umowaDo != null ? ` · do ${c.umowaDo + 1}` : ""}{c.umowaDo != null && c.umowaDo <= s.sezon ? " ⚠ wygasa" : ""} · odprawa {zl(odprawa(s, c))}</Text>
          </View>
          {c.forma !== "spolecznie" && <Przycisk t="+1 rok" kolor={K.zielony} on={() => { info(przedluz(s, c.id, 1)); odswiez(); }} />}
        </View>
      ))}
    </View>
  );
}

function Rynek({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const stn = stanPersonelu(s);
  const k = s.kluby[s.mojKlub];
  const [rola, setRola] = useState<RolaPersonelu>(() => roleDoObsadzenia(stn, k.poziom).find((r) => !r.jest && wymogiPersonelu(k.poziom).some((w) => w.rola === r.rola))?.rola ?? "asystent2");
  const [oferta, setOferta] = useState<Record<string, { mn: number; lata: number; wynik?: WynikNegocjacji }>>({});
  const lista = rynekRoli(s, rola);
  const role = roleDoObsadzenia(stn, k.poziom);
  return (
    <View>
      <Text style={[st.maly, { marginTop: 8, fontSize: 12.5 }]}>Wybierz stanowisko. Kandydaci zmieniają się co tydzień; oczekiwania zależą od ambicji i szczebla klubu.</Text>
      <View style={[st.wiersz, { flexWrap: "wrap", marginTop: 6 }]}>
        {role.map((r) => <Chip key={r.rola} t={`${DEF[r.rola].ikona} ${DEF[r.rola].nazwa}${r.jest ? ` ${r.jest}/${r.limit}` : ""}`} akt={rola === r.rola} kolor={!r.jest && wymogiPersonelu(k.poziom).some((w) => w.rola === r.rola) ? K.czerwony : undefined} on={() => setRola(r.rola)} />)}
      </View>
      <Text style={[st.maly, { fontSize: 12 }]}>{DEF[rola].opis}</Text>
      {lista.map((kand: KandydatSztabu) => {
        const o = oferta[kand.id] ?? { mn: 1, lata: Math.max(1, kand.minLata) };
        const pensja = Math.round((kand.oczekiwania * o.mn) / 10) * 10;
        const ust = (x: Partial<typeof o>) => setOferta({ ...oferta, [kand.id]: { ...o, ...x, wynik: x.wynik } });
        return (
          <View key={kand.id} style={[st.karta, { marginHorizontal: 0, marginTop: 8, padding: 10 }]}>
            <View style={[st.wiersz, { gap: 10 }]}>
              <Twarzyczka s={s} c={kand} />
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[st.tekst, { fontWeight: "800", fontSize: 14 }]} numberOfLines={1}>{narodowoscKraju(kand.kraj)?.flaga ?? "🇵🇱"} {kand.imie} {kand.nazwisko}, {kand.wiek} l.</Text>
                <Text style={[st.maly, { fontSize: 12 }]}><Text style={{ color: M.akcent }}>{gw(poziomZAtr(kand.atr))}</Text> · {nazwaKw(kand.rola, kand.kw)}</Text>
                <Text style={[st.maly, { fontSize: 11.5 }]} numberOfLines={2}>{kand.skad} · chce {kand.oczekiwania ? `${zl(kand.oczekiwania)}/tydz.` : "działać społecznie"}{kand.minLata > 1 ? `, min. ${kand.minLata} lata` : ""}</Text>
              </View>
            </View>
            {kand.smaczki.slice(0, 1).map((x) => <Text key={x.kod} style={[st.maly, { fontSize: 11.5, fontStyle: "italic", marginTop: 4 }]}>✦ {x.opis}</Text>)}
            {kand.oczekiwania > 0 && (
              <View style={[st.wiersz, { flexWrap: "wrap", marginTop: 6, alignItems: "center" }]}>
                <Text style={[st.maly, { marginRight: 6 }]}>Oferta: {zl(pensja)}/tydz.</Text>
                {[0.8, 0.9, 1, 1.1].map((m) => <Chip key={m} t={`${Math.round(m * 100)}%`} akt={o.mn === m} on={() => ust({ mn: m })} />)}
                {[1, 2, 3].map((l) => <Chip key={`l${l}`} t={`${l} ${l === 1 ? "rok" : "lata"}`} akt={o.lata === l} on={() => ust({ lata: l })} />)}
              </View>
            )}
            <View style={[st.wiersz, { gap: 6, marginTop: 4, flexWrap: "wrap" }]}>
              <Przycisk t={kand.oczekiwania ? "Złóż ofertę" : "Przyjmij do klubu"} kolor={K.zielony} on={() => {
                const w = negocjuj(s, kand, { pensja, lata: o.lata });
                if (w.wynik === "przyjmuje") { info(zatrudnij(s, kand, { pensja: w.pensja, lata: o.lata })); setOferta({}); odswiez(); return; }
                ust({ wynik: w, mn: w.wynik === "kontra" ? Math.max(o.mn, Math.round((w.pensja / Math.max(1, kand.oczekiwania)) * 100) / 100) : o.mn });
              }} />
              {o.wynik?.wynik === "kontra" && <Przycisk t={`Zgoda na ${zl(o.wynik.pensja)}`} on={() => { info(zatrudnij(s, kand, { pensja: o.wynik!.pensja, lata: Math.max(o.lata, kand.minLata) })); setOferta({}); odswiez(); }} />}
            </View>
            {o.wynik && <Text style={[st.maly, { fontSize: 12, color: o.wynik.wynik === "odmowa" ? K.czerwony : M.akcent, marginTop: 4 }]}>{o.wynik.tekst}</Text>}
          </View>
        );
      })}
    </View>
  );
}

function Licencje({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const stn = stanPersonelu(s);
  const k = s.kluby[s.mojKlub];
  const lawka = obsadaLawki(s);
  const kandFig = zLicencjaPierwszego(s, stn);
  const wym = wymaganaTrenera(s);
  const RANGA_L: Record<string, number> = { C: 0, B: 1, A: 2, PRO: 3 };
  const maLic = (RANGA_L[s.trenerLicencja ?? "C"] ?? 0) >= (RANGA_L[wym] ?? 0);
  return (
    <View>
      <View style={[st.karta, { marginHorizontal: 0, marginTop: 8, borderWidth: 1, borderColor: stn.brakiLicencji.length ? K.czerwony : K.zielony }]}>
        <Text style={st.naglowek}>Kryteria personalne — {s.ligi[k.poziom - 1]?.nazwa}</Text>
        {wymogiPersonelu(k.poziom).map((w) => {
          const ok = stn.osoby.some((o) => (o.rola === w.rola || (w.zamienniki ?? []).includes(o.rola) || o.funkcje?.includes(w.rola)) && o.kw >= w.minKw && licencjaWazna(o, s.sezon));
          return <Text key={w.rola + w.opis} style={[st.maly, { fontSize: 12.5, color: ok ? K.zielony : w.kat === "C" ? K.szary : K.czerwony }]}>{ok ? "✅" : w.kat === "C" ? "▫️" : "❌"} {w.opis}{w.kat === "C" ? " (zalecenie)" : ""}</Text>;
        })}
        {stn.brakiLicencji.length > 0 && <Text style={[st.maly, { fontSize: 12, marginTop: 6 }]}>Braki: {stn.brakiLicencji.join("; ")}. Kontrola po 3. kolejce — kara, a przy procedurze licencyjnej uwagi Komisji.</Text>}
      </View>
      <View style={[st.karta, { marginHorizontal: 0, marginTop: 8 }]}>
        <Text style={st.naglowek}>Ławka w dniu meczu</Text>
        <Text style={[st.maly, { fontSize: 12 }]}>Regulamin: {lawka.regulamin}.</Text>
        {lawka.miejsca.map((m, i) => <Text key={i} style={[st.maly, { fontSize: 12.5, color: m.strefa === "lawka" ? K.tekst : K.szary }]}>{m.strefa === "lawka" ? "🪑" : m.strefa === "dodatkowe" ? "➕" : "🏟"} {m.trener ? `${s.trener} — trener` : `${m.osoba!.imie} ${m.osoba!.nazwisko} — ${nazwaRoli(m.osoba!.rola, m.osoba!.plec).toLowerCase()}`}{m.strefa === "dodatkowe" ? " (miejsce dodatkowe za zgodą sędziego)" : m.strefa === "trybuna" ? " (na trybunie — limit strefy technicznej)" : ""}</Text>)}
      </View>
      <View style={[st.karta, { marginHorizontal: 0, marginTop: 8 }]}>
        <Text style={st.naglowek}>Trener w protokole</Text>
        <Text style={[st.maly, { fontSize: 12.5 }]}>Liga wymaga licencji UEFA {wym === "PRO" ? "Pro" : wym}; Ty masz UEFA {s.trenerLicencja === "PRO" ? "Pro" : s.trenerLicencja ?? "C"}.{stn.figurant ? ` W protokołach figuruje: ${stn.osoby.find((o) => o.id === stn.figurant)?.nazwisko ?? "?"}.` : ""}</Text>
        {!stn.figurant && maLic ? <Text style={[st.maly, { fontSize: 12, color: K.zielony, marginTop: 4 }]}>✅ Masz wymaganą licencję — w protokole wpisujesz siebie.</Text> : kandFig.map((c) => <View key={c.id} style={{ marginTop: 6 }}><Przycisk t={stn.figurant === c.id ? `✓ ${c.nazwisko} wpisany — cofnij` : `Wpisz ${c.nazwisko} (${nazwaKw(c.rola, c.kw)})`} on={() => { info(ustawFiguranta(s, stn.figurant === c.id ? null : c.id)); odswiez(); }} /></View>)}
        {!kandFig.length && !maLic && <Text style={[st.maly, { fontSize: 12 }]}>Nikt w sztabie nie ma licencji wymaganej na tym szczeblu.</Text>}
      </View>
      <View style={[st.karta, { marginHorizontal: 0, marginTop: 8 }]}>
        <Text style={st.naglowek}>Kursy i doszkalanie</Text>
        {stn.osoby.filter((c) => kursDla(s, c) || c.kurs || DEF[c.rola].trener).map((c) => {
          const kr = kursDla(s, c);
          return (
            <View key={c.id} style={[st.wiersz, { gap: 8, paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }]}>
              <View style={{ flex: 1, minWidth: 0 }}>
                <Text style={[st.tekst, { fontSize: 13, fontWeight: "700" }]} numberOfLines={2}>{c.imie} {c.nazwisko} · {nazwaKw(c.rola, c.kw)}</Text>
                <Text style={[st.maly, { fontSize: 11.5 }]}>{c.kurs ? `📚 ${c.kurs.nazwa} — ${Math.ceil(c.kurs.dniZostalo / 7)} tyg.` : kr ? `następny: ${kr.nazwa}, ${kr.tygodnie} tyg., ${zl(kr.koszt)}` : "najwyższy stopień"}{DEF[c.rola].trener && c.licencjaOd != null ? ` · licencja ${licencjaWazna(c, s.sezon) ? `do ${c.licencjaOd + 3}` : "wygasła"} · doszkalanie ${c.doszkalanie ?? 0}/15 h` : ""}</Text>
              </View>
              {kr && !c.kurs && <Przycisk t="Wyślij" on={() => { info(wyslijNaKurs(s, c.id)); odswiez(); }} />}
            </View>
          );
        })}
      </View>
    </View>
  );
}

function Sprawy({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const stn = stanPersonelu(s);
  const typer = Object.entries(stn.typer).map(([id, v]) => ({ c: stn.osoby.find((o) => o.id === id), ...v })).filter((x) => x.c).sort((a, b) => b.pkt - a.pkt);
  return (
    <View>
      {stn.decyzje.map((d) => (
        <View key={d.id} style={[st.karta, { marginHorizontal: 0, marginTop: 8, borderWidth: 1, borderColor: M.akcent }]}>
          <Text style={[st.tekst, { fontWeight: "800" }]}>{d.tytul}</Text>
          <Text style={[st.maly, { fontSize: 12.5, marginTop: 4 }]}>{d.tekst}</Text>
          {d.opcje.map((o) => <Pressable key={o.kod} onPress={() => { info(odpowiedzSztabu(s, d.id, o.kod)); odswiez(); }} style={[st.przyciskMaly, { marginTop: 6 }]}><Text style={[st.przyciskMalyTekst, { fontSize: 13 }]}>{o.tekst}</Text><Text style={[st.maly, { fontSize: 11 }]}>{o.skutek}</Text></Pressable>)}
        </View>
      ))}
      {!stn.decyzje.length && <Text style={[st.maly, { marginTop: 8 }]}>Brak spraw czekających na Twoją decyzję.</Text>}
      {stn.odprawaOstatnia && (
        <View style={[st.karta, { marginHorizontal: 0, marginTop: 8 }]}>
          <Text style={st.naglowek}>Ostatnia odprawa przedmeczowa</Text>
          {stn.odprawaOstatnia.tekst.map((t, i) => <Text key={i} style={[st.maly, { fontSize: 12.5, marginTop: 2 }]}>{t}</Text>)}
        </View>
      )}
      {typer.length > 0 && (
        <View style={[st.karta, { marginHorizontal: 0, marginTop: 8 }]}>
          <Text style={st.naglowek}>Typer sztabu (o pączki)</Text>
          {typer.slice(0, 8).map((x, i) => <Text key={x.c!.id} style={[st.maly, { fontSize: 12.5 }]}>{i + 1}. {x.c!.imie} {x.c!.nazwisko} — {x.pkt} pkt ({x.trafione} dokładnych)</Text>)}
        </View>
      )}
      <View style={[st.karta, { marginHorizontal: 0, marginTop: 8 }]}>
        <Text style={st.naglowek}>Z życia sztabu</Text>
        {stn.dziennik.slice(0, 14).map((w, i) => <Text key={i} style={[st.maly, { fontSize: 12, marginTop: 3 }]}>{w.tekst}</Text>)}
        {!stn.dziennik.length && <Text style={st.maly}>Na razie spokojnie.</Text>}
      </View>
    </View>
  );
}

/** Pełny sztab i personel (wstawiany w ekran Sztab). */
/** Mierzalny wpływ personelu (generatorSztabu/wplyw.ts): co dają ludzie, ile kosztują, czy mieszczą się w widełkach. */
function Wplyw({ s }: { s: StanGry }) {
  const stn = stanPersonelu(s); const e = stn.efekty; const k = s.kluby[s.mojKlub];
  if (!e) return <Text style={[st.maly, { marginTop: 8 }]}>Wpływ policzymy po pierwszym dniu pracy sztabu.</Text>;
  const proc = (v: number) => `${v >= 0 ? "+" : "−"}${Math.abs(v * 100).toFixed(1)}%`;
  const wiersze: [string, string, string, number][] = [
    ["wGore", "Rozwój zawodników na treningu", proc(e.trening), e.trening / 0.1],
    ["krzyz", "Ryzyko urazów", proc(-e.urazy), e.urazy / 0.15],
    ["serce", "Regeneracja", `+${e.regeneracja} pkt/tydz.`, e.regeneracja / 4],
    ["slupki", "Przygotowanie pod rywala", proc(e.analiza), e.analiza / 0.08],
    ["ekierka", "Stałe fragmenty gry", proc(e.sfg), e.sfg / 0.1],
    ["lupa", "Raporty skautów", `${e.raporty}/tydz. · ${odm(e.regiony, "obszar", "obszary", "obszarów")}`, e.raporty / 6],
    ["ksiazki", "Akademia (rozwój juniorów)", proc(e.mlodziez), e.mlodziez / 0.15],
  ];
  return (
    <View>
      <SiatkaKafli kolumny={3} styl={{ marginTop: 8 }} kafle={[
        { etykieta: "Sztab sportowy", wartosc: `${e.sportowy} (${e.widelki[0]}–${e.widelki[1]})`, kolor: e.sportowy < e.widelki[0] ? K.czerwony : K.zielony },
        { etykieta: "Chemia ze sztabem", wartosc: e.chemia, kolor: e.chemia >= 60 ? K.zielony : e.chemia >= 40 ? M.akcent : K.czerwony },
        { etykieta: "Płace / pułap", wartosc: `${zl(e.place)} / ${zl(e.pulap)}`, kolor: e.place > e.pulap ? K.czerwony : K.akcent },
      ]} />
      {wiersze.map(([ik, t, w, f]) => (
        <View key={t} style={[st.wiersz, { gap: 8, paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }]}>
          <Ikona nazwa={ik} rozmiar={16} />
          <View style={{ flex: 1 }}><Text style={[st.tekst, { fontSize: 13 }]}>{t}</Text><Pasek v={Math.max(0, Math.min(1, f)) * 100} kolor={M.akcent} /></View>
          <Text style={[st.tekst, { fontWeight: "800", fontSize: 13 }]}>{w}</Text>
        </View>
      ))}
      <Text style={[st.maly, { marginTop: 8, fontSize: 11.5 }]}>Każda kolejna osoba w tej samej roli daje coraz mniej (drugi fizjoterapeuta ok. połowę pierwszego). Osoby tylko na mecze i wolontariusze liczą się częściowo. {k.poziom >= 6 ? "W lidze okręgowej i niżej większość pracy to społecznicy i łączone funkcje." : ""}</Text>
    </View>
  );
}

/** Trenerzy grup młodzieżowych (#1157): I trener i asystenci każdej grupy, licencje wg wymogów, kursy. */
function KadraAkademii({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const stn = stanPersonelu(s);
  const kadra = kadraAkademii(s, stn);
  if (!kadra.length) return <Text style={[st.maly, { marginTop: 8 }]}>Klub nie prowadzi grup młodzieżowych.</Text>;
  return (
    <View>
      <Text style={[st.maly, { marginTop: 8, fontSize: 12 }]}>Trener grupy wpływa na rozwój juniorów w jej wieku — dobry trener daje dużo, każdy kolejny asystent coraz mniej. Brak wymaganej licencji to gorsze szkolenie i problem przy certyfikacji akademii. Na kurs kolejnego stopnia trener idzie po roku pracy z obecną licencją; w czasie kursu (zjazdy) poświęca grupie mniej czasu. Najlepsi mogą awansować do sztabu pierwszej drużyny.</Text>
      {GRUPY_MLODZ.filter((g) => kadra.some((t) => t.grupa === g.kod)).map((g) => {
        const os = kadra.filter((t) => t.grupa === g.kod).sort((a, b) => (a.funkcja === "trener" ? -1 : 1) - (b.funkcja === "trener" ? -1 : 1));
        const wym = wymaganaGrupy(s, g.kod);
        return (
          <View key={g.kod} style={[st.karta, { marginHorizontal: 0, marginTop: 8, padding: 10 }]}>
            <View style={[st.wiersz, { justifyContent: "space-between" }]}><Text style={[st.tekst, { fontWeight: "800" }]}>{g.nazwa}</Text><Text style={st.maly}>wymóg: {wym} · rozwój {(() => { const m = mnoznikGrupy(s, os); return `${m >= 1 ? "+" : "−"}${Math.abs((m - 1) * 100).toFixed(1).replace(".", ",")}%`; })()}</Text></View>
            {os.map((t) => { const ok = t.funkcja !== "trener" || spelniaGrupy(s, t); return (
              <View key={t.id} style={[st.wiersz, { gap: 8, marginTop: 6, marginLeft: t.funkcja === "trener" ? 0 : 12 }]}>
                <TwarzSztabu s={s} klubId={s.mojKlub} osobaId={t.id} seed={`${t.imie} ${t.nazwisko}`} dna={t.dna} rozmiar={30} plec={t.plec} wiek={t.wiek} rola="sztab" />
                <View style={{ flex: 1, minWidth: 0 }}>
                  <Text style={[st.tekst, { fontSize: 13.5 }]} numberOfLines={1}>{t.imie} {t.nazwisko} <Text style={st.maly}>· {t.funkcja === "trener" ? "I trener" : "asystent"} · {t.wiek} l.</Text></Text>
                  <View style={[st.wiersz, { gap: 6 }]}><Text style={[st.maly, { color: ok ? K.szary : K.czerwony }]}>{t.licencja}{t.kurs ? ` → kurs ${t.kurs.licencja} (${odm(t.kurs.dni, "dzień", "dni", "dni")})` : ""} · {t.forma === "spolecznie" ? "społecznie" : `${zl(t.pensja)}/tydz.`}</Text><Gwiazdki wartosc={t.q} rozmiar={10} /></View>
                  {t.smaczki.map((x) => <Text key={x} style={[st.maly, { fontStyle: "italic", fontSize: 11 }]}>{x}</Text>)}
                </View>
                {!t.kurs && !t.l2r && <Chip t="Kurs" on={() => { const e = kursTreneraGrupy(s, t.id); info(e ?? (t.kurs ? `${t.imie} ${t.nazwisko} zaczyna kurs ${t.kurs.licencja}: ${odm(t.kurs.dni, "dzień", "dni", "dni")}, koszt ${zl(t.kurs.koszt)}.` : null)); odswiez(); }} />}
              </View>
            ); })}
          </View>
        );
      })}
    </View>
  );
}

export function PersonelKlubu({ s, odswiez, onRozmowa }: { s: StanGry; odswiez: () => void; onRozmowa?: (r: Rozmowca) => void }) {
  const [z, setZ] = useState<Zakl>("ludzie");
  const stn = stanPersonelu(s);
  const k = s.kluby[s.mojKlub];
  const placa = stn.osoby.reduce((a, c) => a + c.pensja, 0);
  return (
    <View>
      <SiatkaKafli kolumny={3} styl={{ marginBottom: 4 }} kafle={[
        { etykieta: "Personel", wartosc: stn.osoby.length, kolor: K.zielony },
        { etykieta: "Płace / tydz.", wartosc: zl(placa), kolor: K.akcent },
        { etykieta: "Sprawy", wartosc: stn.decyzje.length, kolor: stn.decyzje.length ? K.czerwony : K.szary },
      ]} />
      {stn.brakiLicencji.length > 0 && <View style={[st.wiersz, { gap: 6 }]}><Ikona nazwa="ostrzezenie" rozmiar={14} kolor={K.czerwony} /><Text style={[st.maly, { color: K.czerwony, fontSize: 12, flex: 1 }]}>Braki w kryteriach licencyjnych: {stn.brakiLicencji.length} ({s.ligi[k.poziom - 1]?.nazwa}) — zakładka Licencje.</Text></View>}
      {Object.keys(stn.wakaty ?? {}).length > 0 && <Text style={[st.maly, { color: K.czerwony, fontSize: 12 }]}>Wakaty: {Object.entries(stn.wakaty ?? {}).map(([r, d]) => `${nazwaRoli(r as RolaPersonelu, "M").toLowerCase()} (${odm(d, "dzień", "dni", "dni")} bez obsady)`).join(", ")}{stn.nadzor ? " · klub pod nadzorem Komisji Licencyjnej" : ""}</Text>}
      <View style={[st.wiersz, { flexWrap: "wrap", marginTop: 6 }]}>
        {ZAKL.map(([v, t]) => <Chip key={v} t={v === "sprawy" && stn.decyzje.length ? `${t} (${stn.decyzje.length})` : t} akt={z === v} on={() => setZ(v)} />)}
      </View>
      {z === "ludzie" && <Ludzie s={s} odswiez={odswiez} onRozmowa={onRozmowa} />}
      {z === "wplyw" && <Wplyw s={s} />}
      {z === "akademia" && <KadraAkademii s={s} odswiez={odswiez} />}
      {z === "zadania" && <Zadania s={s} odswiez={odswiez} />}
      {z === "umowy" && <Umowy s={s} odswiez={odswiez} />}
      {z === "rynek" && <Rynek s={s} odswiez={odswiez} />}
      {z === "licencje" && <Licencje s={s} odswiez={odswiez} />}
      {z === "sprawy" && <Sprawy s={s} odswiez={odswiez} />}
      {z === "raport" && <RaportDyrektora s={s} />}
    </View>
  );
}
