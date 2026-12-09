// Ekran Sponsorzy — zakładki: Umowy (sloty, warunki, satysfakcja, ekspozycja), Oferty (szukanie partnerów, negocjacje,
// podpis), Sprawy (decyzje), Obsługa (wymogi i realizacja świadczeń, eventy, wizyty, poziom obsługi), Raporty (ekwiwalent
// reklamowy, wpływy), Przepisy (pola reklamowe PZPN/UEFA, zakazy branż, zmiana sponsora w sezonie), Historia.
// Logika: engine/generatorSponsorow (+ sezon.ts: sloty, kara za zerwanie). Loga sponsorów: LogoMarki (generowane, oryginalne).
import { Ikona } from "../Ikona";
import { useState } from "react";
import { Alert, Platform, Pressable, ScrollView, Text, View } from "react-native";
import { zKlubem } from "../../engine/odmiana";
import { zFirma } from "../../engine/audyt2026/firma";
import { blokadaSlotu, karaZaZerwanie, nazwaSponsora, SPONSOR_GRUPY, umowaSponsora, zerwijSponsora } from "../../engine/sezon";
import type { Sponsor, SponsorTyp, StanGry } from "../../engine/types";
import {
  BRANZE, ZADANIA, dzialanie, konfliktyOferty, negocjuj, odrzucOferte, osobaPoId, podpiszOferte, podsumowanieSponsorow, przepisyReklam,
  realizacjaUmowy, rozstrzygnijSprawe, satysfakcjaSkladniki, stanSponsoringu, szukajPartnerow, ustawObsluge, zadanieDostepne, zaslonyUefa, type OfertaSponsora,
} from "../../engine/generatorSponsorow";
import { NAZWA_MIEJSCA, reklamyStroju } from "../../engine/generatorReklamStroju";
import { wplaconoUmowa, wplywySezonu } from "../../engine/poprawkiGracza/sponsorzy";
import { LogoMarki } from "../LogoMarki";
import { K, st } from "../styl";
import { M } from "../motyw";
import { zl } from "../format";
import { PustyStan, Sekcja, SiatkaKafli, WierszDanych } from "../komponenty";
import { odm } from "../../engine/losuj";
import { ChipIkony, PasekLiczb } from "../ds/ekranyGry";
import { TytulSekcji, kwotaSkrot } from "../ds/ekrany";

const komunikat = (t: string) => (Platform.OS === "web" ? window.alert(t) : Alert.alert("", t));
const potwierdz = (t: string, ok: () => void) => {
  if (Platform.OS === "web") { if (window.confirm(t)) ok(); }
  else Alert.alert("Potwierdź", t, [{ text: "Anuluj", style: "cancel" }, { text: "Tak", onPress: ok }]);
};
type Zakl = "umowy" | "oferty" | "sprawy" | "obsluga" | "raporty" | "przepisy" | "historia";
const IKONA_ZAKL: Record<Zakl, string> = { umowy: "umowa", oferty: "lupa", sprawy: "teczka", obsluga: "osoby", raporty: "slupki", przepisy: "ksiazka", historia: "kalendarz" };
const ZAKL: [Zakl, string][] = [["umowy", "Umowy"], ["oferty", "Oferty"], ["sprawy", "Sprawy"], ["obsluga", "Obsługa"], ["raporty", "Raporty"], ["przepisy", "Przepisy"], ["historia", "Historia"]];
const POCHODZENIE: Record<string, string> = { agencja: "agencja marketingowa", bezposrednio: "firma", lokalny: "lokalny przedsiębiorca", bylyZawodnik: "były zawodnik klubu", gmina: "samorząd", barter: "barter", konkurencja: "konkurencja", jubileusz: "jubileusz", przedluzenie: "przedłużenie", start: "umowa zastana" };
const pochodzenieUmowy = (u: { ["zrodlo"]: string }): string => { const k = u["zrodlo"]; return POCHODZENIE[k] ?? k; };

function Chip({ tekst, akt, onPress, kolor }: { tekst: string; akt?: boolean; onPress: () => void; kolor?: string }) {
  return <Pressable onPress={onPress} style={[st.chip, akt && st.chipAktywny, { paddingVertical: 5, minHeight: 44, paddingHorizontal: 12 }, kolor ? { borderColor: kolor } : null]}><Text style={{ color: akt ? K.naZlocie : kolor ?? K.tekst, fontSize: 12.5, fontWeight: "800" }}>{tekst}</Text></Pressable>;
}
const Maly = ({ children, kolor, r = 11 }: { children: React.ReactNode; kolor?: string; r?: number }) => <Text style={[st.maly, { fontSize: r, color: kolor ?? K.szary }]}>{children}</Text>;
const kolorSat = (x: number) => (x >= 70 ? K.zielony : x >= 40 ? M.akcent : K.czerwony);

function opisWarunkow(sp: Sponsor, sezon: number): string[] {
  const u = sp.umowa; if (!u) return [];
  const out: string[] = [];
  const P = u.premie; const pr: string[] = [];
  if (P.awans) pr.push(`awans ${zl(P.awans)}`); if (P.utrzymanie) pr.push(`utrzymanie ${zl(P.utrzymanie)}`); if (P.puchar) pr.push(`puchar ${zl(P.puchar)}`);
  if (P.europa) pr.push(`puchary europejskie ${zl(P.europa)}`); if (P.mistrzostwo) pr.push(`mistrzostwo ${zl(P.mistrzostwo)}`); if (P.frekwencja) pr.push(`frekwencja ≥${P.frekwencja.prog} — ${zl(P.frekwencja.kwota)}`);
  if (sp.premiaWygrana) pr.push(`${zl(sp.premiaWygrana)} za każde zwycięstwo`);
  if (pr.length) out.push(`Premie: ${pr.join(", ")}`);
  const kl: string[] = [];
  if (u.klauzule.spadekObnizka) kl.push(`po spadku −${Math.round(u.klauzule.spadekObnizka * 100)}%`); if (u.klauzule.awansPodwyzka) kl.push(`po awansie +${Math.round(u.klauzule.awansPodwyzka * 100)}%`);
  if (u.klauzule.skandal) kl.push("etyczna"); if (u.klauzule.wylacznosc) kl.push("wyłączność branżowa"); if (u.klauzule.opcjaPrzedluzenia) kl.push("opcja przedłużenia");
  if (kl.length) out.push(`Klauzule: ${kl.join(", ")}`);
  if (u.barter) out.push(`Barter: ${u.barter.opis} (ok. ${zl(u.barter.wartoscRoczna)}/sezon)`);
  if (u.sprzet) out.push(`Umowa sprzętowa: ${u.sprzet.komplety} kompletów i sprzęt za ok. ${zl(u.sprzet.wartoscRoczna)}/sezon`);
  if (u.agencja) out.push(`Agencja ${u.agencja.nazwa} — prowizja ${Math.round(u.agencja.prowizja * 100)}%`);
  if (u.licencjaMF) out.push(`Bukmacher legalny: ${u.licencjaMF}`);
  out.push(`Długość: ${sp.sezonDo - sezon + 1} sez. (do ${sp.sezonDo})`);
  return out;
}

// ——— Umowy ———
function Umowy({ s, odswiez, doOfert }: { s: StanGry; odswiez: () => void; doOfert: (t: SponsorTyp) => void }) {
  const [rozw, setRozw] = useState<SponsorTyp | null>(null);
  const klub = s.kluby[s.mojKlub];
  const rekLiga = reklamyStroju(s, null, s.mojKlub);
  const gdzie = (nazwa: string) => { const e = rekLiga.ekspozycja.find((x) => x.nazwa === nazwa); if (!e) return null; const dod = e.dodatkowe.filter((m) => m !== e.miejsce).map((m) => NAZWA_MIEJSCA[m]); return `${NAZWA_MIEJSCA[e.miejsce]}${dod.length ? ` + ${dod.join(", ")}` : ""}`; };
  const zerwij = (typ: SponsorTyp) => { const u = umowaSponsora(s, typ)!; potwierdz(`Zerwać umowę ${zKlubem(u.nazwa)}? Kara umowna: ${zl(karaZaZerwanie(s, typ))}.`, () => { const b = zerwijSponsora(s, typ); odswiez(); if (b) komunikat(b); }); };
  const zasl = zaslonyUefa(s);
  return (
    <View>
      {zasl ? <Sekcja tytul={`Mecz UEFA — ${zasl.kraj}`} ikona="ostrzezenie"><Maly r={12.5} kolor={M.akcent}>{zasl.opis}: {zasl.sponsorzy.join(", ")}.</Maly></Sekcja> : null}
      {SPONSOR_GRUPY.map((g) => (
        <Sekcja key={g.nazwa} tytul={g.nazwa} ikona="umowa">
          {g.typy.map((typ) => {
            const sp = umowaSponsora(s, typ); const blok = blokadaSlotu(klub, typ); const u = sp?.umowa; const otw = rozw === typ;
            const prezes = osobaPoId(s, u?.prezesId);
            return (
              <View key={typ} style={{ borderTopWidth: 1, borderTopColor: K.linia, paddingVertical: 7 }}>
                <Pressable onPress={() => setRozw(otw ? null : typ)} accessibilityRole="button" accessibilityState={{ expanded: otw }} style={[st.wiersz, { gap: 8, minHeight: 44 }]}>
                  {sp ? <LogoMarki nazwa={sp.nazwa} rozmiar={30} /> : <View style={{ width: 30, height: 30, borderRadius: 6, borderWidth: 1, borderColor: K.linia, borderStyle: "dashed" }} />}
                  <View style={{ flex: 1 }}>
                    <Maly>{nazwaSponsora(typ)}{sp?.patron ? " · patron" : ""}{u ? ` · ${BRANZE[u.branza]?.nazwa ?? ""}` : ""}</Maly>
                    {sp ? <Text style={st.tekst} numberOfLines={2}>{sp.nazwa} <Text style={st.maly}>· {sp.wartosc > 0 ? `${zl(sp.wartosc)}/sez.` : "barter"}</Text></Text>
                      : blok ? <View style={[st.wiersz, { gap: 5 }]}><Ikona nazwa="klodka" rozmiar={13} kolor={K.szary} /><Maly>{blok}</Maly></View> : <Text style={{ color: K.czerwony, fontSize: 13 }}>wolne miejsce</Text>}
                    {u ? <Maly kolor={kolorSat(u.satysfakcja)}>Satysfakcja {Math.round(u.satysfakcja)}/100{u.zgloszenie?.stan === "oczekuje" ? " · strój w zgłoszeniu" : ""}{u.nieprzedluzy ? " · nie przedłuży" : ""}</Maly> : null}
                  </View>
                  {!blok && !sp ? <Pressable style={[st.przyciskMaly, { marginBottom: 0 }]} onPress={() => doOfert(typ)}><Text style={st.przyciskMalyTekst}>Szukaj</Text></Pressable> : <Text style={{ color: K.szary }}>{otw ? "▲" : "▼"}</Text>}
                </Pressable>
                {otw && sp ? (
                  <View style={{ marginTop: 6, backgroundColor: K.karta, borderRadius: 8, padding: 8, gap: 2 }}>
                    {u?.firma && u.firma !== sp.nazwa ? <Maly>Firma: {u.firma}</Maly> : null}
                    {prezes ? <Maly>{prezes.bylyZawodnik ? "Właściciel (były zawodnik klubu)" : "Prezes"}: {prezes.imie} {prezes.nazwisko}, {prezes.wiek} l.</Maly> : null}
                    {u ? <Maly>Kontakt: {pochodzenieUmowy(u)} · współpraca od {u.odSezonu}</Maly> : null}
                    {opisWarunkow(sp, s.sezon).map((t, i) => <Maly key={i}>{t}</Maly>)}
                    {gdzie(sp.nazwa) ? <Maly>📍 {gdzie(sp.nazwa)}</Maly> : null}
                    <Maly kolor={K.zielony}>Wpłynęło w tym sezonie: {zl(wplaconoUmowa(s, sp))} z {zl(sp.wartosc)}</Maly>
                    {(() => { const c = satysfakcjaSkladniki(s, sp); return <Maly>Ocena sponsora → {c.cel}: {c.skladniki.filter((x) => x[1]).map(([a, b]) => `${a} ${b > 0 ? "+" : ""}${b}`).join(", ")}</Maly>; })()}
                    <View style={[st.wiersz, { gap: 6, marginTop: 4 }]}>
                      <Pressable style={[st.przyciskMaly, { marginBottom: 0 }]} onPress={() => doOfert(typ)}><Text style={st.przyciskMalyTekst}>Inne oferty</Text></Pressable>
                      <Pressable style={[st.przyciskMaly, { borderColor: K.czerwony, marginBottom: 0 }]} onPress={() => zerwij(typ)}><Text style={[st.przyciskMalyTekst, { color: K.czerwony }]}>Zerwij ({zl(karaZaZerwanie(s, typ))})</Text></Pressable>
                    </View>
                  </View>
                ) : null}
              </View>
            );
          })}
        </Sekcja>
      ))}
      <Sekcja tytul={`Ekspozycja — ${rekLiga.rozgrywki.nazwa}`} ikona="koszulka">
        <Maly r={12}>Koszulka: {rekLiga.ekspozycja.filter((e) => e.naStroju).map((e) => `${e.napis} — ${NAZWA_MIEJSCA[e.miejsce]}`).join("; ") || "bez sponsora"}.</Maly>
        <Maly r={12}>Stadion i program: {rekLiga.ekspozycja.filter((e) => !e.naStroju).map((e) => `${e.napis} — ${NAZWA_MIEJSCA[e.miejsce]}`).join("; ") || "brak"}.</Maly>
        {rekLiga.konflikty.map((k) => <Maly key={k.sponsor}>⚖ {k.sponsor}: {k.skutek}</Maly>)}
        {rekLiga.zablokowani.map((k) => <Maly key={k.nazwa} kolor={K.czerwony}>⛔ {k.nazwa}: {k.powod}</Maly>)}
      </Sekcja>
    </View>
  );
}

// ——— Oferty ———
function KartaOferty({ s, of, odswiez }: { s: StanGry; of: OfertaSponsora; odswiez: () => void }) {
  const sp = of.sponsor; const u = sp.umowa; const aktywna = of.status === "otwarta" || of.status === "kontra";
  const konf = aktywna ? konfliktyOferty(s, of) : [];
  const obecny = umowaSponsora(s, sp.typ);
  const podpisz = () => {
    const dalej = () => { const b = podpiszOferte(s, of.id); odswiez(); komunikat(b ?? `Podpisano: ${sp.nazwa}.`); };
    if (obecny) potwierdz(`Trwa umowa z ${zFirma(obecny.nazwa, "narz")} do ${obecny.sezonDo}. Zmiana = kara ${zl(karaZaZerwanie(s, sp.typ))}. Podpisać umowę z ${zFirma(sp.nazwa, "narz")}?`, dalej); else dalej();
  };
  return (
    <View style={{ borderTopWidth: 1, borderTopColor: K.linia, paddingVertical: 8, opacity: aktywna ? 1 : 0.55 }}>
      <View style={[st.wiersz, { gap: 8 }]}>
        <LogoMarki nazwa={sp.nazwa} rozmiar={30} />
        <View style={{ flex: 1 }}>
          <Text style={st.tekst} numberOfLines={1}>{sp.nazwa}</Text>
          <Maly>{nazwaSponsora(sp.typ)} · {BRANZE[u.branza]?.nazwa} · {pochodzenieUmowy(u)}</Maly>
        </View>
        <Text style={{ color: sp.wartosc > 0 ? K.zielony : M.akcent, fontWeight: "900" }}>{sp.wartosc > 0 ? zl(sp.wartosc) : "barter"}</Text>
      </View>
      {of.opis ? <Maly>{of.opis}</Maly> : null}
      {opisWarunkow(sp, s.sezon).map((t, i) => <Maly key={i}>{t}</Maly>)}
      <Maly>Wymogi: {[u.wymogi.bandy && "logo na bandach", u.wymogi.program && "program meczowy", u.wymogi.socialMies && `${odm(u.wymogi.socialMies, "post", "posty", "postów")}/mies.`, u.wymogi.eventySezon && odm(u.wymogi.eventySezon, "event", "eventy", "eventów"), u.wymogi.wizytySezon && `${odm(u.wymogi.wizytySezon, "wizyta", "wizyty", "wizyt")} zawodników`, u.wymogi.lozaVip && `${odm(u.wymogi.lozaVip, "miejsce", "miejsca", "miejsc")} w loży`].filter(Boolean).join(", ") || "brak"}</Maly>
      {of.blokada ? <Maly kolor={K.czerwony} r={12}>⛔ {of.blokada}</Maly> : null}
      {konf.filter((x) => x !== of.blokada).map((x) => <Maly key={x} kolor={K.czerwony}>⚖ {x}</Maly>)}
      {of.ostatniaOdpowiedz ? <Maly kolor={M.akcent} r={12}>💬 {of.ostatniaOdpowiedz}</Maly> : null}
      {aktywna && !of.blokada ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 6 }}>
          {ZADANIA.filter((z) => zadanieDostepne(of, z.z, s.sezon)).map((z) => <Chip key={z.etykieta} tekst={z.etykieta} onPress={() => { const r = negocjuj(s, of.id, z.z); odswiez(); if (!r.ok) komunikat(r.tekst); }} />)}
        </View>
      ) : null}
      {aktywna ? (
        <View style={[st.wiersz, { gap: 6 }]}>
          {!of.blokada && !konf.length ? <Pressable style={[st.przyciskMaly, { borderColor: K.zielony, marginBottom: 0 }]} onPress={podpisz}><Text style={[st.przyciskMalyTekst, { color: K.zielony }]}>Podpisz</Text></Pressable> : null}
          <Pressable style={[st.przyciskMaly, { marginBottom: 0 }]} onPress={() => { odrzucOferte(s, of.id); odswiez(); }}><Text style={st.przyciskMalyTekst}>Odrzuć</Text></Pressable>
          <Maly>ważna jeszcze {odm(Math.max(0, of.wazna - (s.licznikDni ?? 0)), "dzień", "dni", "dni")} · cierpliwość {"●".repeat(of.cierpliwosc)}{"○".repeat(Math.max(0, 3 - of.cierpliwosc))}</Maly>
        </View>
      ) : <Maly>{of.status === "podpisana" ? "✔ podpisana" : of.status === "odrzucona" ? "odrzucona" : "wycofana"}</Maly>}
    </View>
  );
}
function Oferty({ s, odswiez, typ, setTyp }: { s: StanGry; odswiez: () => void; typ: SponsorTyp | null; setTyp: (t: SponsorTyp | null) => void }) {
  const klub = s.kluby[s.mojKlub];
  const st2 = stanSponsoringu(s);
  const lista = st2.oferty.filter((o) => !typ || o.sponsor.typ === typ);
  const szukaj = (t: SponsorTyp) => { setTyp(t); const r = szukajPartnerow(s, t); odswiez(); if (r.komunikat) komunikat(r.komunikat); };
  return (
    <View>
      <Sekcja tytul="Szukaj partnera" ikona="lupa">
        <Maly r={12}>Dział marketingu dzwoni do firm, agencji i lokalnych przedsiębiorców (raz w tygodniu na slot). Wybierz miejsce umowy:</Maly>
        <View style={{ flexDirection: "row", flexWrap: "wrap", marginTop: 6 }}>
          {SPONSOR_GRUPY.flatMap((g) => g.typy).filter((t) => !blokadaSlotu(klub, t)).map((t) => <Chip key={t} tekst={nazwaSponsora(t).replace(/^Sponsor (na )?/, "").replace(/ \(.*\)$/, "")} akt={typ === t} onPress={() => szukaj(t)} />)}
          {typ ? <Chip tekst="Wszystkie" onPress={() => setTyp(null)} /> : null}
        </View>
      </Sekcja>
      <Sekcja tytul={typ ? `Oferty — ${nazwaSponsora(typ)}` : "Oferty i negocjacje"} ikona="umowa">
        {lista.length ? lista.slice(0, 15).map((o) => <KartaOferty key={o.id} s={s} of={o} odswiez={odswiez} />) : <PustyStan maly ikona="📨" tytul="Brak ofert" podpowiedz="Wybierz miejsce umowy powyżej albo poczekaj na zapytania — lepsze wyniki i pełne trybuny przyciągają firmy." />}
      </Sekcja>
    </View>
  );
}

// ——— Sprawy ———
function Sprawy({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const lista = stanSponsoringu(s).sprawy;
  const otwarte = lista.filter((x) => !x.rozstrzygnieta), zamkniete = lista.filter((x) => x.rozstrzygnieta).slice(0, 10);
  return (
    <View>
      <Sekcja tytul="Do decyzji" ikona="teczka">
        {otwarte.length ? otwarte.map((x) => (
          <View key={x.id} style={{ borderTopWidth: 1, borderTopColor: K.linia, paddingVertical: 8 }}>
            <Text style={[st.tekst, { fontWeight: "800" }]}>{x.tytul}</Text>
            <Maly r={12.5}>{x.tekst}</Maly>
            <Maly>Termin: {odm(Math.max(0, x.termin - (s.licznikDni ?? 0)), "dzień", "dni", "dni")} (potem: „{x.opcje.find((o) => o.id === x.domyslna)?.etykieta}”)</Maly>
            {x.opcje.map((o) => (
              <Pressable key={o.id} style={[st.przyciskMaly, { marginTop: 4 }]} onPress={() => { const t = rozstrzygnijSprawe(s, x.id, o.id); odswiez(); komunikat(t); }}>
                <Text style={st.przyciskMalyTekst}>{o.etykieta}</Text>{o.opis ? <Text style={{ color: K.szary, fontSize: 11, textAlign: "center" }}>{o.opis}</Text> : null}
              </Pressable>
            ))}
          </View>
        )) : <PustyStan maly ikona="🤝" tytul="Spokój u partnerów" podpowiedz="Tu pojawią się sprawy sponsorów: derby, prośby, konkurencja, kłopoty firm." />}
      </Sekcja>
      {zamkniete.length ? <Sekcja tytul="Ostatnio rozstrzygnięte" ikona="ksiazka">{zamkniete.map((x) => <View key={x.id} style={{ borderTopWidth: 1, borderTopColor: K.linia, paddingVertical: 5 }}><Text style={[st.maly, { color: K.tekst }]}>{x.tytul}</Text><Maly>{x.rozstrzygnieta?.tekst}</Maly></View>)}</Sekcja> : null}
    </View>
  );
}

// ——— Obsługa ———
function Obsluga({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const st2 = stanSponsoringu(s); const p = podsumowanieSponsorow(s);
  const lista = (s.sponsorzy ?? []).filter((x) => x.sezonDo >= s.sezon);
  const akcja = (r: "event" | "wizyta" | "post", n?: string) => { const t = dzialanie(s, r, n); odswiez(); komunikat(t); };
  return (
    <View>
      <Sekcja tytul="Poziom obsługi partnerów" ikona="sluchawki">
        <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
          {(["minimalna", "standard", "premium"] as const).map((o) => <Chip key={o} tekst={o === "premium" ? "Premium (dodatkowa osoba)" : o === "standard" ? "Standard" : "Minimalna"} akt={st2.obsluga === o} onPress={() => { ustawObsluge(s, o); odswiez(); }} />)}
        </View>
        <Maly r={12}>Premium: więcej postów, raporty dla partnerów, obsługa loży — koszt {zl(p.kosztObslugi || 0)}/mies. (przy włączonej). Minimalna: sponsorzy szybciej tracą cierpliwość.</Maly>
        <View style={[st.wiersz, { gap: 6, marginTop: 6 }]}>
          <Pressable style={[st.przyciskMaly, { marginBottom: 0 }]} onPress={() => akcja("event")}><Text style={st.przyciskMalyTekst}>Event sponsorski</Text></Pressable>
        </View>
      </Sekcja>
      <Sekcja tytul="Wymogi i realizacja świadczeń (sezon)" ikona="umowa">
        {lista.length ? lista.map((sp) => {
          const u = sp.umowa; if (!u) return null; const r = realizacjaUmowy(s, sp);
          return (
            <View key={sp.nazwa} style={{ borderTopWidth: 1, borderTopColor: K.linia, paddingVertical: 6 }}>
              <View style={[st.wiersz, { gap: 8 }]}><LogoMarki nazwa={sp.nazwa} rozmiar={22} /><Text style={[st.tekst, { flex: 1, fontSize: 14 }]} numberOfLines={1}>{sp.nazwa}</Text><Text style={{ color: kolorSat(u.satysfakcja), fontWeight: "900" }}>{Math.round(u.satysfakcja)}</Text></View>
              <Maly>{u.wymogi.bandy ? "bandy ✔ · " : ""}{u.wymogi.program ? "program ✔ · " : ""}posty {r.posty}/{u.wymogi.socialMies}·mies. · eventy {r.eventy}/{u.wymogi.eventySezon} · wizyty {r.wizyty}/{u.wymogi.wizytySezon}{u.wymogi.lozaVip ? ` · loża ${s.kluby[s.mojKlub].obiekty?.loze ? `${u.wymogi.lozaVip} miejsc` : "BRAK loży!"}` : ""}</Maly>
              <View style={[st.wiersz, { gap: 6, marginTop: 3 }]}>
                <Chip tekst="Wizyta zawodników" onPress={() => akcja("wizyta", sp.nazwa)} />
                <Chip tekst="Post z partnerem" onPress={() => akcja("post", sp.nazwa)} />
              </View>
            </View>
          );
        }) : <PustyStan maly ikona="umowa" tytul="Brak aktywnych umów" />}
      </Sekcja>
    </View>
  );
}

// ——— Raporty ———
function Raporty({ s }: { s: StanGry }) {
  const st2 = stanSponsoringu(s); const w = wplywySezonu(s);
  return (
    <View>
      <Sekcja tytul="Wpływy od sponsorów w sezonie" ikona="monety">
        <WierszDanych pierwszy etyk="Razem" wart={zl(w.razem)} kolor={K.zielony} />
        <WierszDanych etyk="Raty po kolejkach" wart={zl(w.raty)} />
        <WierszDanych etyk="Zaliczki przy podpisie" wart={zl(w.zaliczki)} />
        <WierszDanych etyk="Premie" wart={zl(w.premie)} />
        {w.ostatnie.slice(0, 5).map((x, i) => <Maly key={i}>• {x.kolejka ? `po ${x.kolejka}. kolejce` : "przed sezonem"}: {x.nazwa} +{zl(x.kwota)}</Maly>)}
      </Sekcja>
      {st2.raporty.slice(0, 4).map((r) => {
        const suma = r.pozycje.reduce((a, x) => a + x.ekwiwalent, 0), koszt = r.pozycje.reduce((a, x) => a + x.kwota, 0);
        return (
          <Sekcja key={r.klucz} tytul={`Ekwiwalent reklamowy ${r.klucz}`} ikona="slupki" prawy={<Text style={{ color: suma >= koszt ? K.zielony : K.czerwony, fontWeight: "900" }}>{koszt ? `${(suma / koszt).toFixed(1).replace(".", ",")}×` : ""}</Text>}>
            <Maly r={12}>Stadion {r.pozycje[0]?.widzowieStadion.toLocaleString("pl-PL")} widzów · TV/internet {r.pozycje[0]?.widzowieTv.toLocaleString("pl-PL")} · razem ekwiwalent {zl(suma)} przy wartości umów {zl(koszt)}/mies.</Maly>
            {r.pozycje.slice(0, 10).map((x) => <WierszDanych key={x.nazwa} etyk={x.nazwa} wart={`${zl(x.ekwiwalent)} · ${x.satysfakcja}/100`} kolor={x.ekwiwalent >= x.kwota ? K.zielony : undefined} />)}
          </Sekcja>
        );
      })}
      {!st2.raporty.length ? <PustyStan ikona="📊" tytul="Pierwszy raport po miesiącu" podpowiedz="Co miesiąc: widownia stadionu, transmisje, zasięgi w mediach klubu — ekwiwalent reklamowy dla każdego partnera." /> : null}
    </View>
  );
}

// ——— Przepisy ———
function Przepisy({ s }: { s: StanGry }) {
  const p = przepisyReklam(s);
  return (
    <View>
      <Sekcja tytul="Liga — pola reklamowe na stroju" ikona="koszulka"><Maly r={12.5}>{p.liga.opis}.</Maly>
        {Object.entries(p.liga.limity).map(([m, v]) => <WierszDanych key={m} etyk={NAZWA_MIEJSCA[m as keyof typeof NAZWA_MIEJSCA] ?? m} wart={`≤ ${v} cm²`} />)}</Sekcja>
      <Sekcja tytul="STS Puchar Polski" ikona="puchar"><Maly r={12.5}>{p.pp.opis}.</Maly></Sekcja>
      <Sekcja tytul="Puchary UEFA" ikona="globus"><Maly r={12.5}>{p.uefa.opis}.</Maly>
        {p.kraje.map((k) => <Maly key={k.kraj}>• {k.kraj}: {k.opis}.</Maly>)}</Sekcja>
      <Sekcja tytul="Prawo — branże" ikona="ksiazka">{p.prawo.map((t) => <Maly key={t} r={12}>• {t}</Maly>)}</Sekcja>
      <Sekcja tytul="Zmiana sponsora w trakcie sezonu" ikona="umowa"><Maly r={12.5}>{p.zmiana}</Maly></Sekcja>
    </View>
  );
}

function Historia({ s }: { s: StanGry }) {
  const st2 = stanSponsoringu(s);
  return (
    <View>
      <Sekcja tytul="Zakończone umowy" ikona="ksiazka">
        {st2.historia.length ? st2.historia.slice(0, 30).map((h, i) => <WierszDanych key={i} pierwszy={i === 0} etyk={`${h.nazwa} (${nazwaSponsora(h.typ).toLowerCase()}) ${h.od}–${h.do}`} wart={h.powod} />) : <PustyStan maly ikona="ksiazka" tytul="Jeszcze żadna umowa się nie skończyła" />}
      </Sekcja>
      {st2.wierzytelnosci.length ? <Sekcja tytul="Wierzytelności (upadłości sponsorów)" ikona="ksiazka">{st2.wierzytelnosci.map((w) => <WierszDanych key={w.nazwa} etyk={w.nazwa} wart={w.odzysk != null ? `odzyskano ${zl(w.odzysk)} z ${zl(w.kwota)}` : `${zl(w.kwota)} u syndyka`} />)}</Sekcja> : null}
      <Sekcja tytul="Dziennik współpracy" ikona="umowa">{st2.dziennik.slice(0, 25).map((d, i) => <Maly key={i} r={11.5}>• {d.tekst}</Maly>)}</Sekcja>
    </View>
  );
}

export function EkranSponsorow({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const [zakl, setZakl] = useState<Zakl>("umowy");
  const [typ, setTyp] = useState<SponsorTyp | null>(null);
  const p = podsumowanieSponsorow(s);
  const doOfert = (t: SponsorTyp) => { setTyp(t); const r = szukajPartnerow(s, t); setZakl("oferty"); odswiez(); if (r.komunikat) komunikat(r.komunikat); };
  return (
    <View style={{ marginTop: 6 }}>
      <TytulSekcji tytul={`Sponsorzy i partnerzy · ${p.szczebel}`} styl={{ marginHorizontal: 0, marginTop: 6 }} />
      {/* tablice sponsoringu (ds/ekranyGry PasekLiczb) zamiast sześciu kafli — pełne kwoty w zakładkach poniżej */}
      <PasekLiczb wKarcie statystyki={[
        { e: "Gotówka / sezon", v: kwotaSkrot(p.gotowka), kolor: K.zielony },
        { e: "Barter i sprzęt", v: kwotaSkrot(p.barter) },
        { e: "Satysfakcja", v: `${p.sat}/100`, kolor: kolorSat(p.sat) },
      ]} />
      <PasekLiczb wKarcie statystyki={[
        { e: "Ekwiwalent", v: kwotaSkrot(p.ekw) },
        { e: "Oferty", v: p.otwarteOferty },
        { e: "Sprawy", v: p.otwarteSprawy, kolor: p.otwarteSprawy ? M.akcent : undefined },
      ]} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginTop: 10, marginHorizontal: -12 }} contentContainerStyle={{ paddingHorizontal: 12 }}>
        {ZAKL.map(([z, t]) => <ChipIkony key={z} ikona={IKONA_ZAKL[z]} tekst={t} aktywny={zakl === z} onPress={() => setZakl(z)}
          licznik={z === "sprawy" && p.otwarteSprawy ? p.otwarteSprawy : z === "oferty" && p.otwarteOferty ? p.otwarteOferty : undefined} />)}
      </ScrollView>
      {zakl === "umowy" && <Umowy s={s} odswiez={odswiez} doOfert={doOfert} />}
      {zakl === "oferty" && <Oferty s={s} odswiez={odswiez} typ={typ} setTyp={setTyp} />}
      {zakl === "sprawy" && <Sprawy s={s} odswiez={odswiez} />}
      {zakl === "obsluga" && <Obsluga s={s} odswiez={odswiez} />}
      {zakl === "raporty" && <Raporty s={s} />}
      {zakl === "przepisy" && <Przepisy s={s} />}
      {zakl === "historia" && <Historia s={s} />}
      <Maly r={11}>Widełki sponsora głównego na tym szczeblu: {zl(p.widelkiGlowny[0])}–{zl(p.widelkiGlowny[1])} za sezon. Przy podpisie partner przelewa 20% rocznej kwoty, resztę w ratach po kolejkach; zerwanie trwającej umowy kosztuje 50% wartości pozostałych sezonów.</Maly>
    </View>
  );
}
