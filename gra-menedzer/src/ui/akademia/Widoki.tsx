// Zakładki rozbudowanego ekranu akademii (Akademia.tsx): przegląd i certyfikacja, roczniki, wychowankowie, nabór,
import { potencjalWidoczny, tekstPotencjalu } from "../../engine/potencjalWidoczny"; // P62
// szkoła i rodzice, finanse, kronika. Dane wyłącznie z silnika (engine/akademia, generatorTalentow, juniorzy).
import { Alert, Platform, Pressable, Text, View } from "react-native";
import type { StanGry, Zawodnik } from "../../engine/types";
import {
  GWIAZDKI_CERT, KOLEJNOSC_CERT, NAZWA_CERT, WYMAGANIA_CERT, bilansWychowankow, druzynyDzieciece, finanseAkademii, legendaAkademii, mnoznikNaboru,
  ocenaCertyfikatu, profilSzczebla, rodzinaJuniora, rozkladRae, szkolaJuniora, typowaSkladka, duzeMiasto, ustawPolitykeAkademii,
  wychowankowieKlubu, zlozWniosekCertyfikatu, type PoziomCertyfikatu, type StanAkademii,
} from "../../engine/akademia";
import { rocznikiAkademii } from "../../engine/generatorTalentow/opis";
import { statusMlodego } from "../../engine/generatorTalentow/kategorie";
import { naborAkademii } from "../../engine/sezon";
import { imieINazwisko } from "../../engine/odmiana";
import { liczba, sezonTxt, zl } from "../format";
import { K, KOLOR_POZ, st } from "../styl";
import { M, akcentA } from "../motyw";
import { OcenaOVR, PustyStan, WierszDanych, WierszKarta } from "../komponenty";
import { Twarz, TwarzZawodnika } from "../Twarz";
import { IkonaLubEmoji } from "../Ikona";
import { Pasek } from "./KartaWychowanka";
import { WierszKadrowicza } from "../reprezentacje/WierszKadrowicza";
import { odm } from "../../engine/losuj";
import { komunikat } from "../okna";

// komunikaty w stylu gry (ui/okna) — bez systemowych okienek
type P = { s: StanGry; sa: StanAkademii; odswiez: () => void; otworz: (id: string) => void };
const juniorzy = (s: StanGry): Zawodnik[] => (s.kluby[s.mojKlub]?.juniorzy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean);
const gwiazdki = (p: PoziomCertyfikatu) => (GWIAZDKI_CERT[p] ? "★".repeat(GWIAZDKI_CERT[p]) : p === "zielony" ? "●" : "—");

function Przelacznik({ etyk, opis, wl, na }: { etyk: string; opis?: string; wl: boolean; na: (v: boolean) => void }) {
  return (
    <Pressable onPress={() => na(!wl)} style={[st.wiersz, { gap: 10, paddingVertical: 8, borderTopWidth: 1, borderTopColor: K.linia }]}>
      <View style={{ flex: 1 }}>
        <Text style={[st.tekst, { fontSize: 14, fontWeight: "700" }]}>{etyk}</Text>
        {opis ? <Text style={[st.maly, { fontSize: 12 }]}>{opis}</Text> : null}
      </View>
      <View style={{ width: 46, height: 26, borderRadius: 13, backgroundColor: wl ? K.zielony : "rgba(255,255,255,0.12)", justifyContent: "center", paddingHorizontal: 3 }}>
        <View style={{ width: 20, height: 20, borderRadius: 10, backgroundColor: "#fff", alignSelf: wl ? "flex-end" : "flex-start" }} />
      </View>
    </Pressable>
  );
}

function Licznik({ etyk, opis, wartosc, minus, plus }: { etyk: string; opis?: string; wartosc: string; minus: () => void; plus: () => void }) {
  return (
    <View style={[st.wiersz, { gap: 8, paddingVertical: 8, borderTopWidth: 1, borderTopColor: K.linia }]}>
      <View style={{ flex: 1 }}>
        <Text style={[st.tekst, { fontSize: 14, fontWeight: "700" }]}>{etyk}</Text>
        {opis ? <Text style={[st.maly, { fontSize: 12 }]}>{opis}</Text> : null}
      </View>
      <Pressable onPress={minus} style={[st.przyciskMaly, { paddingHorizontal: 12 }]}><Text style={st.przyciskMalyTekst}>−</Text></Pressable>
      <Text style={[st.tekst, { minWidth: 64, textAlign: "center", fontWeight: "800" }]}>{wartosc}</Text>
      <Pressable onPress={plus} style={[st.przyciskMaly, { paddingHorizontal: 12 }]}><Text style={st.przyciskMalyTekst}>+</Text></Pressable>
    </View>
  );
}

function WpisKroniki({ ikona, tekst, sezon }: { ikona: string; tekst: string; sezon?: number }) {
  return (
    <View style={[st.wiersz, { alignItems: "flex-start", gap: 8, paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }]}>
      <View style={{ width: 20, alignItems: "center", paddingTop: 1 }}><IkonaLubEmoji znak={ikona} rozmiar={15} kolor={M.akcent2} /></View>
      <Text style={[st.maly, { flex: 1, color: K.tekst, fontSize: 13 }]}>{sezon != null ? <Text style={{ color: K.szary }}>{sezonTxt(sezon)} · </Text> : null}{tekst}</Text>
    </View>
  );
}

// ——————————————————————————————————————— przegląd ———————————————————————————————————————
export function PrzegladAkademii({ s, sa, odswiez, otworz }: P) {
  const k = s.kluby[s.mojKlub];
  const prof = profilSzczebla(k.poziom);
  const oc = ocenaCertyfikatu(s, sa);
  const leg = legendaAkademii(sa);
  const iTeraz = KOLEJNOSC_CERT.indexOf(sa.cert.poziom), iMoze = KOLEJNOSC_CERT.indexOf(oc.osiagalny);
  const nastepny = KOLEJNOSC_CERT[Math.min(4, iTeraz + 1)] as Exclude<PoziomCertyfikatu, "brak">;
  const puchar = sa.puchary[0]; // najnowszy sezon (engine/akademia/tydzien.ts: unshift)
  return (
    <>
      <View style={{ marginTop: 14 }}>
        <Text style={st.naglowek}>{prof.nazwa}</Text>
        <Text style={st.maly}>{prof.opis}.</Text>
        <Text style={[st.maly, { marginTop: 4 }]}>Rozgrywki: {prof.druzynyMlodziezowe}.</Text>
      </View>

      <View style={{ marginTop: 16, padding: 12, borderRadius: 14, borderWidth: 1, borderColor: akcentA(0.35), backgroundColor: akcentA(0.06) }}>
        <View style={[st.wiersz, { justifyContent: "space-between" }]}>
          <Text style={[st.naglowek, { marginBottom: 2 }]}>Certyfikat PZPN szkółek</Text>
          <Text style={{ color: M.akcent, fontSize: 18, letterSpacing: 2 }}>{gwiazdki(sa.cert.poziom)}</Text>
        </View>
        <Text style={[st.tekst, { fontWeight: "800" }]}>{NAZWA_CERT[sa.cert.poziom]}</Text>
        <Text style={st.maly}>{sa.cert.poziom !== "brak" ? `od sezonu ${sezonTxt(sa.cert.od)} · wizyty monitorujące: ${sa.cert.wizyty}${sa.cert.ocena != null ? ` · ocena roczna ${sa.cert.ocena}/100` : ""}` : "klub nie przystąpił do programu"}</Text>
        <Text style={[st.maly, { marginTop: 6 }]}>Drużyny dziecięce: {oc.druzyny} w {oc.kategorie} kategoriach · spełnia wymogi: {NAZWA_CERT[oc.osiagalny]}</Text>
        {oc.spelnione.slice(0, 4).map((t) => <Text key={t} style={[st.maly, { color: K.zielony, fontSize: 12 }]}>✓ {t}</Text>)}
        {oc.braki.slice(0, 4).map((t) => <Text key={t} style={[st.maly, { color: K.czerwony, fontSize: 12 }]}>✗ {t}</Text>)}
        {sa.cert.wniosek ? (
          <Text style={[st.maly, { marginTop: 8, color: M.akcent }]}>Wniosek o poziom „{NAZWA_CERT[sa.cert.wniosek]}” czeka na ocenę roczną (koniec sezonu).</Text>
        ) : iMoze > iTeraz ? (
          <Pressable style={[st.przyciskMaly, { marginTop: 8, borderColor: M.akcent }]} onPress={() => { const b = zlozWniosekCertyfikatu(s, sa, oc.osiagalny); odswiez(); komunikat(b ?? "Wniosek złożony — decyzja po ocenie rocznej."); }}>
            <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>Złóż wniosek: {NAZWA_CERT[oc.osiagalny]}</Text>
          </Pressable>
        ) : iTeraz < 4 ? (
          <>
            <Text style={[st.maly, { marginTop: 8, fontWeight: "800" }]}>Wymagania — {NAZWA_CERT[nastepny]}:</Text>
            {WYMAGANIA_CERT[nastepny].map((t) => <Text key={t} style={[st.maly, { fontSize: 12 }]}>• {t}</Text>)}
          </>
        ) : null}
      </View>

      {leg && (
        <View style={{ marginTop: 16 }}>
          <Text style={st.naglowek}>Legenda akademii</Text>
          <View style={[st.wiersz, { gap: 12 }]}>
            <Twarz seed={`${leg.imie} ${leg.nazwisko}`} dna={leg.dna} rola="trener" wiek={leg.wiek} rozmiar={52} />
            <View style={{ flex: 1 }}>
              <Text style={[st.tekst, { fontWeight: "800" }]}>{imieINazwisko(leg)}</Text>
              <Text style={st.maly}>{odm(leg.wiek, "rok", "lata", "lat")} · trener juniorów w klubie od {leg.od} r. ({odm(s.sezon - leg.od, "rok", "lata", "lat")}). Wychował pokolenia — chłopcy do 16 lat rozwijają się u niego szybciej.</Text>
            </View>
          </View>
        </View>
      )}

      {(puchar || sa.zloty) && (
        <View style={{ marginTop: 16 }}>
          <Text style={st.naglowek}>Wyróżnienia</Text>
          {sa.zloty && <WpisKroniki ikona="🌟" tekst={`Złoty rocznik ${sa.zloty.rocznik} — wyjątkowe pokolenie (od sezonu ${sezonTxt(sa.zloty.sezon)}).`} />}
          {puchar?.deyna && <WpisKroniki ikona="🏅" tekst={`Puchar im. K. Deyny (U-14): ${puchar.deyna}`} sezon={puchar.sezon} />}
          {puchar?.gorski && <WpisKroniki ikona="🏅" tekst={`Puchar im. K. Górskiego (U-13): ${puchar.gorski}`} sezon={puchar.sezon} />}
          {puchar && puchar.powolani.length > 0 && <View style={{ marginTop: 6 }}>
            <Text style={[st.maly, { fontWeight: "800", marginBottom: 2 }]}>Powołani do kadry wojewódzkiej</Text>
            {puchar.powolani.map((id) => { const z = s.zawodnicy[id]; if (!z) return null; const kl = (z.klubId ? s.kluby[z.klubId] : undefined) ?? k; return (
              <WierszKadrowicza key={id} s={s} imie={z.imie} nazwisko={z.nazwisko} klub={kl?.nazwa} onPress={() => otworz(id)} />); })}
          </View>}
        </View>
      )}

      <View style={{ marginTop: 16 }}>
        <Text style={st.naglowek}>Ostatnio w akademii</Text>
        {sa.kronika.length === 0 ? <Text style={st.maly}>Spokojne tygodnie — treningi, mecze, szkoła.</Text>
          : sa.kronika.slice(0, 5).map((w, i) => <WpisKroniki key={i} ikona={w.ikona} tekst={w.tekst} sezon={w.sezon} />)}
      </View>
    </>
  );
}

// ——————————————————————————————————————— roczniki ———————————————————————————————————————
export function RocznikiAkademii({ s, sa, otworz }: P) {
  const k = s.kluby[s.mojKlub];
  const roczniki = rocznikiAkademii(s, k);
  const dziecieci = druzynyDzieciece(k);
  return (
    <>
      <Text style={[st.naglowek, { marginTop: 14 }]}>Roczniki od juniora starszego do skrzata</Text>
      <Text style={st.maly}>Kategoria liczy się od rocznika: od 1 lipca każdy rocznik przechodzi o szczebel wyżej. Najstarsi (U-14+) to realni zawodnicy akademii, młodsze roczniki to grupy dzieci prowadzone przez trenerów.</Text>
      {roczniki.map((r) => {
        const zaw = (r.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean);
        const zloty = sa.zloty?.rocznik === r.rocznik;
        return (
          <View key={r.rocznik} style={{ marginTop: 12, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: zloty ? M.akcent : K.linia, backgroundColor: zloty ? akcentA(0.07) : "rgba(255,255,255,0.02)" }}>
            <View style={[st.wiersz, { justifyContent: "space-between" }]}>
              <Text style={[st.tekst, { fontWeight: "800" }]}>Rocznik {r.rocznik}{zloty ? " · złoty rocznik" : ""}</Text>
              <Text style={st.maly}>{r.kategoria.nazwa} {r.kategoria.kod}</Text>
            </View>
            <Text style={[st.maly, { fontSize: 12 }]}>gra {r.kategoria.format}, {r.kategoria.czas} · trener {r.trener}{r.dzieci != null ? ` · w grupie ${r.dzieci}` : ""}</Text>
            {zaw.length > 0 && (
              <View style={[st.wiersz, { flexWrap: "wrap", gap: 6, marginTop: 8 }]}>
                {zaw.map((z) => (
                  <Pressable key={z.id} onPress={() => otworz(z.id)} style={{ alignItems: "center", width: 58 }}>
                    <TwarzZawodnika s={s} z={z} rozmiar={40} />
                    <Text style={[st.maly, { fontSize: 10.5, textAlign: "center" }]} numberOfLines={1}>{z.nazwisko}</Text>
                    <Text style={{ fontSize: 10, color: KOLOR_POZ[z.poz], fontWeight: "800" }}>{z.poz} · {tekstPotencjalu(s, z)}</Text>
                  </Pressable>
                ))}
              </View>
            )}
            {(r.wyroznieni ?? []).map((d, i) => (
              <Text key={i} style={[st.maly, { fontSize: 12, marginTop: 3 }]}>
                <Text style={{ color: d.pr ? M.akcent : K.tekst, fontWeight: "700" }}>{d.imie} {d.nazwisko}</Text> ({d.poz}) — {d.uwaga}
              </Text>
            ))}
            {r.kategoria.u >= 14 && zaw.length === 0 && <Text style={[st.maly, { fontSize: 12, marginTop: 4 }]}>Najlepsi z rocznika odeszli albo grają w seniorach — rocznik gra w lidze okręgowej.</Text>}
          </View>
        );
      })}

      <Text style={[st.naglowek, { marginTop: 18 }]}>Drużyny dziecięce (certyfikacja)</Text>
      {dziecieci.map((d) => (
        <WierszDanych key={d.kod + d.u} etyk={`${d.kat} ${d.kod} (${d.u}) · ${d.format}`} wart={`${d.druzyny} ${d.druzyny === 1 ? "drużyna" : d.druzyny >= 2 && d.druzyny <= 4 ? "drużyny" : "drużyn"} · ${d.dzieci} dzieci`} kolor={d.druzyny ? undefined : K.szary} />
      ))}
      {sa.zdjecia.length > 0 && <Text style={[st.maly, { marginTop: 8 }]}>Zdjęcia roczników w gablocie klubu: {sa.zdjecia.map(sezonTxt).join(", ")}.</Text>}
    </>
  );
}

// ——————————————————————————————————————— wychowankowie ———————————————————————————————————————
export function WychowankowieAkademii({ s, sa, otworz }: P) {
  const k = s.kluby[s.mojKlub];
  const wsz = wychowankowieKlubu(s, k).filter((z) => !(k.juniorzy ?? []).includes(z.id));
  const bil = bilansWychowankow(s, k.nazwa);
  const grupy: [string, Zawodnik[]][] = [
    ["W pierwszej drużynie", wsz.filter((z) => z.klubId === k.id)],
    ["Wypożyczeni", wsz.filter((z) => z.klubId !== k.id && z.juniorMacierzysty)],
    ["W innych klubach", wsz.filter((z) => z.klubId && z.klubId !== k.id && !z.juniorMacierzysty)],
    ["Bez klubu / koniec kariery", wsz.filter((z) => !z.klubId)],
  ];
  return (
    <>
      <View style={[st.wiersz, { gap: 8, marginTop: 14 }]}>
        {[["wychowanków w świecie", String(wsz.length)], ["odeszło (4 sezony)", String(bil.ile)], ["zarobione", zl(bil.kwota)]].map(([e, w]) => (
          <View key={e} style={{ flex: 1, padding: 10, borderRadius: 12, borderWidth: 1, borderColor: K.linia, alignItems: "center" }}>
            <Text style={[st.tekst, { fontWeight: "900", fontSize: 16 }]} numberOfLines={1}>{w}</Text>
            <Text style={[st.maly, { fontSize: 11, textAlign: "center" }]}>{e}</Text>
          </View>
        ))}
      </View>
      {grupy.map(([tytul, lista]) => lista.length === 0 ? null : (
        <View key={tytul} style={{ marginTop: 14 }}>
          <Text style={st.naglowek}>{tytul} — {lista.length}</Text>
          {lista.slice(0, 25).map((z) => {
            const sm = statusMlodego(s, z);
            return (
              <WierszKarta key={z.id} onPress={() => otworz(z.id)} lewy={<TwarzZawodnika s={s} z={z} rozmiar={38} />}
                tytul={imieINazwisko(z)}
                meta={<><Text style={{ color: KOLOR_POZ[z.poz], fontWeight: "900" }}>{z.poz}</Text> · {z.wiek} lat{z.klubId && z.klubId !== k.id ? ` · ${s.kluby[z.klubId]?.nazwa ?? ""}` : ""}{sm.mlodziezowiec ? " · młodzieżowiec" : ""}</>}
                prawy={<OcenaOVR v={z.umiej} rozmiar={34} />} />
            );
          })}
        </View>
      ))}
      {(sa.odejscia ?? []).length > 0 && (
        <View style={{ marginTop: 14 }}>
          <Text style={st.naglowek}>Odejścia z akademii</Text>
          {[...(sa.odejscia ?? [])].reverse().slice(0, 12).map((o, i) => (
            <WpisKroniki key={i} ikona={o.kwota ? "💰" : "👋"} sezon={o.sezon} tekst={`${o.n} → ${o.do}${o.kwota ? ` · ${zl(o.kwota)}` : ""} (${o.powod})`} />
          ))}
        </View>
      )}
      {wsz.length === 0 && <PustyStan maly ikona="🎓" tytul="Pierwsi wychowankowie dopiero rosną" podpowiedz="Powołuj juniorów do seniorów — każdy debiut zapisuje się w historii akademii." />}
    </>
  );
}

// ——————————————————————————————————————— nabór ———————————————————————————————————————
export function NaborAkademii({ s, sa, odswiez }: P) {
  const k = s.kluby[s.mojKlub];
  const nab = naborAkademii(s);
  const rae = rozkladRae(s, juniorzy(s));
  const maxRae = Math.max(1, ...rae);
  const ustaw = (z: Parameters<typeof ustawPolitykeAkademii>[1]) => { const b = ustawPolitykeAkademii(s, z); odswiez(); if (b) komunikat(b); };
  const kosztUks = k.poziom <= 2 ? 12_000 : k.poziom <= 4 ? 5_000 : 1_500;
  return (
    <>
      <Text style={[st.naglowek, { marginTop: 14 }]}>Nabór</Text>
      <Text style={st.maly}>Nabór rocznikowy na start sezonu: {nab.minIlu}–{nab.maxIlu} zawodników, potencjał do {nab.potencjalDo}, szansa na talent {nab.szansaTalentu}%. W trakcie sezonu trenerzy wypatrują dzieci na otwartych treningach, turniejach orlików i w szkołach.</Text>
      <WierszDanych etyk="Siła naboru (UKS-y, składka, certyfikat)" wart={`×${(Math.round(mnoznikNaboru(s) * 100) / 100).toString().replace(".", ",")}`} kolor={mnoznikNaboru(s) >= 1 ? K.zielony : K.czerwony} />

      <Licznik etyk="UKS-y i szkółki partnerskie" opis={`umowa o współpracy: sprzęt, szkolenia trenerów, pierwszeństwo obserwacji · ${zl(kosztUks)} za umowę`} wartosc={String(sa.polityka.uksPartnerzy)}
        minus={() => ustaw({ uksPartnerzy: sa.polityka.uksPartnerzy - 1 })} plus={() => ustaw({ uksPartnerzy: sa.polityka.uksPartnerzy + 1 })} />
      <Przelacznik etyk="Ocena wg wieku biologicznego" opis="trenerzy nie skreślają drobnych, późno urodzonych chłopców — korekta efektu daty urodzenia" wl={sa.polityka.korektaRae} na={(v) => ustaw({ korektaRae: v })} />
      <Przelacznik etyk="Nabór prowadzę sam" opis={sa.polityka.naborDyrektor === false ? "dyrektor akademii nie uzupełnia grup U-17 i U-19 — o naborze decydujesz Ty" : "wyłączone: dyrektor akademii uzupełnia U-17 i U-19 do minimum na przełomie sezonu"} wl={sa.polityka.naborDyrektor === false} na={(v) => ustaw({ naborDyrektor: !v })} />

      <Text style={[st.naglowek, { marginTop: 16 }]}>Efekt daty urodzenia w akademii</Text>
      <Text style={st.maly}>W typowych akademiach dominują urodzeni w I kwartale — fizycznie dojrzalsi wygrywają selekcję, choć nie muszą być zdolniejsi.</Text>
      <View style={[st.wiersz, { alignItems: "flex-end", gap: 10, height: 96, marginTop: 10 }]}>
        {rae.map((n, i) => (
          <View key={i} style={{ flex: 1, alignItems: "center" }}>
            <Text style={[st.maly, { fontSize: 11 }]}>{n}</Text>
            <View style={{ width: "70%", height: Math.max(3, (n / maxRae) * 64), borderRadius: 4, backgroundColor: i === 0 ? M.akcent : i === 3 ? K.niebieski : M.akcent2 }} />
            <Text style={[st.maly, { fontSize: 11 }]}>{["I", "II", "III", "IV"][i]} kw.</Text>
          </View>
        ))}
      </View>
    </>
  );
}

// ——————————————————————————————————————— szkoła i rodzice ———————————————————————————————————————
export function SzkolaIRodzice({ s, sa, odswiez, otworz }: P) {
  const jun = juniorzy(s);
  const ustaw = (z: Parameters<typeof ustawPolitykeAkademii>[1]) => { const b = ustawPolitykeAkademii(s, z); odswiez(); if (b) komunikat(b); };
  return (
    <>
      <Text style={[st.naglowek, { marginTop: 14 }]}>Szkoła i internat</Text>
      <Przelacznik etyk="Współpraca ze szkołą mistrzostwa sportowego" opis="klasy piłkarskie, plan lekcji pod dwa treningi dziennie" wl={sa.polityka.sms} na={(v) => ustaw({ sms: v })} />
      <Przelacznik etyk="Internat dla dojeżdżających" opis="klub płaci za pokój i wyżywienie chłopców spoza miasta" wl={sa.polityka.internat} na={(v) => ustaw({ internat: v })} />

      {sa.agenci.length > 0 && (
        <>
          <Text style={[st.naglowek, { marginTop: 16, borderLeftColor: K.czerwony }]}>Menedżerowie wokół juniorów</Text>
          {sa.agenci.map((a) => {
            const z = s.zawodnicy[a.zid]; if (!z) return null;
            return (
              <Pressable key={a.id} onPress={() => otworz(z.id)} style={{ paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }}>
                <Text style={[st.tekst, { fontSize: 13.5 }]}>{imieINazwisko(z)} ({z.wiek} l.) — {a.imie} {a.nazwisko}{a.klub ? `, ${a.klub}` : a.zagr ? `, akademia klubu ${a.zagr}` : ""}</Text>
                <View style={[st.wiersz, { gap: 8, marginTop: 3 }]}>
                  <Pasek wartosc={a.presja} kolor={a.presja >= 60 ? K.czerwony : M.akcent} />
                  <Text style={[st.maly, { width: 30, textAlign: "right" }]}>{Math.round(a.presja)}</Text>
                </View>
              </Pressable>
            );
          })}
          <Text style={[st.maly, { fontSize: 12, marginTop: 4 }]}>Umowa szkoleniowa, pierwszy kontrakt i rozmowa z rodzicami obniżają presję. Bez umowy po sezonie zostaje tylko ekwiwalent.</Text>
        </>
      )}

      <Text style={[st.naglowek, { marginTop: 16 }]}>Juniorzy — szkoła i dom</Text>
      {jun.length === 0 ? <PustyStan maly ikona="🎓" tytul="Brak juniorów" /> : jun.map((z) => {
        const sz = szkolaJuniora(s, z, sa); const r = rodzinaJuniora(s, z, sa);
        return (
          <Pressable key={z.id} onPress={() => otworz(z.id)} style={{ paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }}>
            <View style={[st.wiersz, { justifyContent: "space-between" }]}>
              <Text style={[st.tekst, { fontSize: 13.5, fontWeight: "700", flex: 1 }]} numberOfLines={1}>{imieINazwisko(z)}{sa.umowy[z.id] ? (sa.umowy[z.id].typ === "zawodowa" ? " · kontrakt" : " · umowa") : ""}</Text>
              <Text style={[st.tekst, { fontSize: 13, fontWeight: "800", color: sz.srednia < 3 ? K.czerwony : sz.srednia >= 4.5 ? K.zielony : K.tekst }]}>{sz.srednia.toFixed(2).replace(".", ",")}</Text>
            </View>
            <Text style={[st.maly, { fontSize: 12 }]} numberOfLines={1}>{sz.klasa} · {sz.nazwa}</Text>
            <Text style={[st.maly, { fontSize: 12 }]} numberOfLines={1}>rodzice: {r.typ} · {r.internat ? "internat" : r.dojazd}{sa.wzrostowe?.[z.id] ? ` · uraz: ${sa.wzrostowe[z.id][0]}` : ""}</Text>
          </Pressable>
        );
      })}
    </>
  );
}

// ——————————————————————————————————————— finanse ———————————————————————————————————————
export function FinanseAkademiiWidok({ s, sa, odswiez }: P) {
  const k = s.kluby[s.mojKlub];
  const f = finanseAkademii(s, sa);
  const ustaw = (z: Parameters<typeof ustawPolitykeAkademii>[1]) => { const b = ustawPolitykeAkademii(s, z); odswiez(); if (b) komunikat(b); };
  const typ = typowaSkladka(k.poziom, duzeMiasto(k));
  const ks = sa.ksiega[sa.ksiega.length - 1];
  const POZ: [keyof typeof ks, string][] = [["certyfikat", "Dotacja z certyfikacji"], ["granty", "Granty i programy"], ["skladki", "Składki (ponad typową stawkę)"], ["obozy", "Obozy"], ["stypendia", "Stypendia kontraktów"], ["internat", "Internat"], ["kary", "Kary i opłaty"], ["ekwiwalenty", "Ekwiwalenty i udziały"]];
  return (
    <>
      <Text style={[st.naglowek, { marginTop: 14 }]}>Koszt szkolenia w sezonie — {zl(f.koszt)}</Text>
      <Text style={st.maly}>{liczba(f.dzieci)} dzieci i młodzieży w szkoleniu · {f.koszt && f.dzieci ? `${zl(f.koszt / f.dzieci)} na zawodnika` : ""}</Text>
      {f.pozycjeKosztow.map((p, i) => (
        <View key={p.nazwa} style={{ paddingVertical: 5, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }}>
          <View style={[st.wiersz, { justifyContent: "space-between" }]}><Text style={[st.tekst, { fontSize: 13.5 }]}>{p.nazwa}</Text><Text style={[st.tekst, { fontSize: 13.5, fontWeight: "700" }]}>{zl(p.kwota)}</Text></View>
          {p.opis ? <Text style={[st.maly, { fontSize: 11.5 }]}>{p.opis}</Text> : null}
        </View>
      ))}

      <Text style={[st.naglowek, { marginTop: 16 }]}>Przychody</Text>
      {f.przychody.map((p, i) => (
        <View key={p.nazwa} style={{ paddingVertical: 5, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }}>
          <View style={[st.wiersz, { justifyContent: "space-between", gap: 8 }]}><Text style={[st.tekst, { fontSize: 13.5, flex: 1 }]}>{p.nazwa}</Text><Text style={[st.tekst, { fontSize: 13.5, fontWeight: "700", color: K.zielony }]}>{zl(p.kwota)}</Text></View>
          {p.opis ? <Text style={[st.maly, { fontSize: 11.5 }]}>{p.opis}</Text> : null}
        </View>
      ))}

      <Text style={[st.naglowek, { marginTop: 16 }]}>Decyzje</Text>
      <Licznik etyk="Składka miesięczna" opis={`typowo w okolicy: ${typ} zł · 0 zł = szkolenie bezpłatne (więcej chętnych)`} wartosc={`${f.skladka} zł`}
        minus={() => ustaw({ skladka: f.skladka - (f.skladka > 100 ? 20 : 10) })} plus={() => ustaw({ skladka: f.skladka + (f.skladka >= 100 ? 20 : 10) })} />
      <Text style={[st.maly, { fontSize: 12 }]}>Saldo wobec typowej składki: <Text style={{ color: f.saldoPolityki >= 0 ? K.zielony : K.czerwony, fontWeight: "800" }}>{f.saldoPolityki >= 0 ? "+" : ""}{zl(f.saldoPolityki)}</Text> na sezon.</Text>
      <Przelacznik etyk="Letni obóz i zimowe zgrupowanie" opis="część kosztów pokrywają rodzice; integruje roczniki i przyspiesza rozwój" wl={sa.polityka.obozy} na={(v) => ustaw({ obozy: v })} />

      {ks && (
        <>
          <Text style={[st.naglowek, { marginTop: 16 }]}>Rozliczenie sezonu {sezonTxt(ks.sezon)} (poza planem budżetu)</Text>
          {POZ.map(([kl, e]) => { const v = ks[kl] as number; return v ? <WierszDanych key={kl} etyk={e} wart={`${v > 0 ? "+" : ""}${zl(v)}`} kolor={v > 0 ? K.zielony : K.czerwony} /> : null; })}
          {POZ.every(([kl]) => !(ks[kl] as number)) && <Text style={st.maly}>Jeszcze bez rozliczeń w tym sezonie.</Text>}
        </>
      )}
    </>
  );
}

// ——————————————————————————————————————— kronika ———————————————————————————————————————
export function KronikaAkademii({ sa }: P) {
  return (
    <>
      <Text style={[st.naglowek, { marginTop: 14 }]}>Kronika akademii</Text>
      {sa.kronika.length === 0 ? <PustyStan maly ikona="📖" tytul="Kronika jest jeszcze pusta" podpowiedz="Wpisy pojawią się z pierwszymi wydarzeniami: powołania, umowy, turnieje, matury." />
        : sa.kronika.map((w, i) => <WpisKroniki key={i} ikona={w.ikona} tekst={w.tekst} sezon={w.sezon} />)}
    </>
  );
}

