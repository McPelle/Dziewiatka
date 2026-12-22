// Zakładka „Kontrakt” kariery zawodnika (łatka 2.0.2): umowa, portfel, agent, oferty klubów (negocjacje: pensja, długość,
// odstępne, premie za gole i mecze, udział w następnym transferze), spory przed izbą, zasady. Logika wyłącznie we wspólnym
// engine/kontrakty (te same reguły co u menedżera); giełda plotek i prezentacja po transferze — te same komponenty co u menedżera.
import { EdytorZapisow, KartaZapisow } from "../umowa/ZapisyUmowy";
import { zlMies, naMiesiac, zMiesiecznej } from "../../engine/przepisyKadrowe/pensje"; // punkt 43 (#19): pensje w zł/mies.
import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import type { StanGry } from "../../engine/types";
import {
  ofertyZawodnika, negocjujOferte, przyjmijOferte, odrzucOferte, opisOfertyWarunkow, NAZWA_OFERTY, NAZWA_ETAPU, NAZWA_TYPU, typKontraktu, maksLat,
  portfelZawodnika, mandatAgenta, kandydaciNaAgenta, podpiszMandat, wypowiedzMandat, blokadaMandatu, mozliweSpory, zlozSpor, NAZWA_SPORU,
  ZASADY_KONTRAKTOW, stanKontraktow, type OfertaZawodnika, type WarunkiOferty,
} from "../../engine/kontrakty";
import { kzStan, mojZawodnik } from "../../engine/karieraZawodnika";
import { klauzuleTransferowe } from "../../engine/przepisyTransferowe/odsprzedaz";
import { zl } from "../../engine/losuj";
import { Sekcja, WierszDanych } from "../komponenty";
import { GieldaPlotek } from "../GieldaPlotek";
import { Prezentacja } from "../Prezentacja";
import { komunikat, potwierdz } from "../okna";
import { K, st, CZCIONKA } from "../styl";
import { KolumnyUkladu } from "../ds/uklad";

const KOLOR_ETAPU: Record<string, string> = { nowa: "#ffce47", negocjacje: "#9db0c6", test: "#9db0c6", zgodaKlubu: "#9db0c6", medyczne: "#9db0c6", czekaNaOkno: "#9db0c6", zrealizowana: "#3fd47f", odrzucona: "#ff6470", wygasla: "#ff9f43" };

const WierszZapisu = ({ etyk, wart, kolor }: { etyk: string; wart: string; kolor?: string }) => <WierszDanych etyk={etyk} wart={wart} kolor={kolor} />;

function Pole({ etyk, wart, na, maks }: { etyk: string; wart: number; na: (v: number) => void; maks?: number }) {
  return (
    <View style={{ width: "48%", marginBottom: 6 }}>
      <Text style={[st.maly, { fontSize: 11 }]}>{etyk}</Text>
      <TextInput value={String(wart)} onChangeText={(t) => { const v = Number(t.replace(/\D/g, "") || 0); na(maks != null ? Math.min(maks, v) : v); }} keyboardType="number-pad" inputMode="numeric" style={[st.input, { padding: 8, fontSize: 14 }]} accessibilityLabel={etyk} />
    </View>
  );
}

function Negocjacje({ s, o, z, odswiez }: { s: StanGry; o: OfertaZawodnika; z: ReturnType<typeof mojZawodnik>; odswiez: () => void }) {
  const [w, setW] = useState<WarunkiOferty>({ ...o.warunki });
  const amator = o.kontrakt === "amator";
  const ustaw = (k: keyof WarunkiOferty) => (v: number) => setW((x) => ({ ...x, [k]: v }));
  return (
    <View style={{ marginTop: 8 }}>
      <Text style={[st.naglowek, { marginBottom: 6 }]}>Twoje żądania</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap", justifyContent: "space-between" }}>
        <Pole etyk={`Długość (lata, maks. ${maksLat(z.wiek)})`} wart={w.lata} na={ustaw("lata")} maks={maksLat(z.wiek)} />
        {!amator ? <Pole etyk="Pensja (zł/mies.)" wart={naMiesiac(s, w.pensja, s.kluby[o.klubId]?.poziom)} na={(v) => setW((x) => ({ ...x, pensja: zMiesiecznej(s, v, s.kluby[o.klubId]?.poziom) }))} /> : null}
        {!amator ? <Pole etyk="Premia za podpis (zł)" wart={w.premia} na={ustaw("premia")} /> : null}
        {!amator ? <Pole etyk="Premia za gola (zł)" wart={w.bonusGol} na={ustaw("bonusGol")} /> : null}
        {!amator ? <Pole etyk="Premia za mecz (zł)" wart={w.bonusMecz} na={ustaw("bonusMecz")} /> : null}
        {o.kontrakt === "zawodowy" ? <Pole etyk="Odstępne (zł, 0 = bez)" wart={w.klauzula} na={ustaw("klauzula")} /> : null}
        {!amator ? <Pole etyk="Udział w następnym transferze (%)" wart={w.udzial ?? 0} na={ustaw("udzial")} maks={20} /> : null}
        <EdytorZapisow s={s} w={w} setW={setW} poziom={s.kluby[o.klubId]?.poziom ?? 5} wiek={z.wiek} amator={amator} />
      </View>
      <Pressable onPress={() => { const b = negocjujOferte(s, o.id, w); komunikat(b ?? "Żądania wysłane — odpowiedź klubu w ciągu 1–2 dni."); odswiez(); }} accessibilityRole="button" style={[st.przyciskMaly, { alignItems: "center" }]}>
        <Text style={st.przyciskMalyTekst}>Wyślij żądania</Text>
      </Pressable>
    </View>
  );
}

function KartaOferty({ s, o, odswiez }: { s: StanGry; o: OfertaZawodnika; odswiez: () => void }) {
  const z = mojZawodnik(s); const k = s.kluby[o.klubId];
  const [neg, setNeg] = useState(false);
  const czeka = o.etap === "nowa";
  return (
    <View style={[st.karta, { marginHorizontal: 0, borderColor: KOLOR_ETAPU[o.etap] ?? K.linia }]}>
      <Text style={[st.tekst, { fontWeight: "800" }]}>{k?.nazwa ?? "Klub"} · {NAZWA_OFERTY[o.typ]}</Text>
      <Text style={[st.maly, { color: KOLOR_ETAPU[o.etap] }]}>{NAZWA_ETAPU[o.etap]}{o.powod ? ` — ${o.powod}` : ""}</Text>
      {o.typ !== "test" ? <Text style={[st.maly, { marginTop: 3, color: K.tekst }]}>{NAZWA_TYPU[o.kontrakt]}: {opisOfertyWarunkow(s, o)}</Text> : null}
      {o.kwota > 0 && o.typ !== "przedluzenie" ? <Text style={st.maly}>Dla Twojego klubu: {zl(o.kwota)}{o.ods ? ` (+${o.ods}% od następnego transferu)` : ""}</Text> : null}
      {o.dziennik.slice(-3).map((d, i) => <Text key={i} style={[st.maly, { fontSize: 11.5, marginTop: 2 }]}>• {d}</Text>)}
      {czeka ? (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 6, marginTop: 6 }}>
          <Pressable onPress={() => potwierdz(o.typ === "test" ? `Jechać na testy do ${k?.nazwa}?` : `Przyjąć ofertę ${k?.nazwa}?`, () => { const b = przyjmijOferte(s, o.id); if (b) komunikat(b); odswiez(); }, "Tak")} accessibilityRole="button" style={[st.przyciskMaly, { borderColor: "#3fd47f" }]}><Text style={st.przyciskMalyTekst}>{o.typ === "test" ? "Jadę na testy" : "Przyjmuję"}</Text></Pressable>
          {o.typ !== "test" && o.typ !== "wypozyczenie" ? <Pressable onPress={() => setNeg(!neg)} accessibilityRole="button" style={st.przyciskMaly}><Text style={st.przyciskMalyTekst}>{neg ? "Zwiń" : "Negocjuj"}</Text></Pressable> : null}
          <Pressable onPress={() => { const b = odrzucOferte(s, o.id); if (b) komunikat(b); odswiez(); }} accessibilityRole="button" style={[st.przyciskMaly, { borderColor: "#ff6470" }]}><Text style={st.przyciskMalyTekst}>Odrzucam</Text></Pressable>
        </View>
      ) : null}
      {czeka && neg ? <Negocjacje s={s} o={o} z={z} odswiez={odswiez} /> : null}
    </View>
  );
}

export function KontraktZawodnika({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const z = mojZawodnik(s); const kz = kzStan(s); const k = s.kluby[s.mojKlub];
  const typ = typKontraktu(z);
  const p = portfelZawodnika(s, z.id);
  const m = mandatAgenta(s, z);
  const oferty = ofertyZawodnika(s, z.id);
  const otwarte = oferty.filter((o) => !["zrealizowana", "odrzucona", "wygasla"].includes(o.etap));
  const zamkniete = oferty.filter((o) => !otwarte.includes(o)).slice(-5).reverse();
  const spory = (s.kontrakty?.spory ?? []).filter((x) => x.zid === z.id).slice(-4).reverse();
  const prez = (s.kontrakty?.prezentacje ?? []).find((x) => x.zid === z.id && !x.pokazana && x.klubId === s.mojKlub);
  const [pokazAgentow, setPokazAgentow] = useState(false);
  return (
    <KolumnyUkladu maks={2}>
      {prez ? <Prezentacja s={s} id={z.id} onClose={() => { prez.pokazana = true; for (const x of stanKontraktow(s).prezentacje) if (x.zid === z.id) x.pokazana = true; odswiez(); }} /> : null}
      <Sekcja tytul="Umowa" ikona="📄">
        <WierszDanych pierwszy etyk="Status" wart={NAZWA_TYPU[typ]} />
        <WierszDanych etyk="Umowa" wart={kz.umowa.opis} />
        {typ !== "amator" ? <WierszDanych etyk="Pensja" wart={zlMies(s, z.pensja)} /> : null}
        {z.bonusy && (z.bonusy.gol || z.bonusy.mecz) ? <WierszDanych etyk="Premie" wart={`gol ${zl(z.bonusy.gol)} · mecz ${zl(z.bonusy.mecz)}`} /> : null}
        {z.klauzula ? <WierszDanych etyk="Odstępne" wart={zl(z.klauzula)} /> : null}
        {z.udzialTransferu ? <WierszDanych etyk="Udział w transferze" wart={`${z.udzialTransferu}%`} /> : null}
        {klauzuleTransferowe(s, z).map(([e, w]) => <WierszDanych key={e} etyk={e} wart={w} />)}
        <KartaZapisow s={s} z={z} gracz odswiez={odswiez} Wiersz={WierszZapisu} />
        {z.macierzysty ? <WierszDanych etyk="Wypożyczenie" wart={`z klubu ${s.kluby[z.macierzysty]?.nazwa ?? ""} do końca sezonu`} /> : null}
        {z.prosiOTransfer ? <Text style={[st.maly, { marginTop: 4 }]}>Klub zgodził się na Twoje odejście — czekasz na oferty.</Text> : null}
        <Text style={[st.maly, { marginTop: 6 }]}>O nowy kontrakt albo zgodę na transfer poprosisz trenera i zarząd w dziale Szatnia (Więcej → Szatnia).</Text>
      </Sekcja>
      <Sekcja tytul="Portfel" ikona="💰">
        <WierszDanych pierwszy etyk="Saldo" wart={zl(p.saldo)} />
        <WierszDanych etyk="Pensje w sezonie" wart={zl(p.pensje)} />
        <WierszDanych etyk="Premie w sezonie" wart={zl(p.premie)} />
        {p.zalegle > 0 ? <WierszDanych etyk="Zaległości klubu" wart={`${zl(p.zalegle)} (${p.kolejkiZaleglosci} kol.)`} kolor="#ff6470" /> : null}
      </Sekcja>
      <Sekcja tytul="Agent" ikona="🕴">
        {m ? (<>
          <WierszDanych pierwszy etyk="Agent" wart={`${m.agent}${m.licencja ? " · licencja FIFA" : " · bez licencji"}`} />
          <WierszDanych etyk="Prowizja" wart={`${m.proc}% wynagrodzenia`} />
          <WierszDanych etyk="Umowa do" wart={`30 czerwca ${m.do + 1}`} />
          <WierszDanych etyk="Skuteczność" wart={"★".repeat(m.jakosc) + "☆".repeat(5 - m.jakosc)} />
          <Pressable onPress={() => potwierdz("Wypowiedzieć umowę z agentem?", () => { const b = wypowiedzMandat(s, z); if (b) komunikat(b); odswiez(); }, "Wypowiadam")} accessibilityRole="button" style={[st.przyciskMaly, { alignItems: "center", marginTop: 6 }]}><Text style={st.przyciskMalyTekst}>Wypowiedz umowę</Text></Pressable>
        </>) : (<>
          <Text style={st.maly}>{blokadaMandatu(z) ?? "Nie masz agenta. Agent przynosi więcej ofert i lepsze warunki, ale bierze prowizję."}</Text>
          {!blokadaMandatu(z) ? <Pressable onPress={() => setPokazAgentow(!pokazAgentow)} accessibilityRole="button" style={[st.przyciskMaly, { alignItems: "center", marginTop: 6 }]}><Text style={st.przyciskMalyTekst}>{pokazAgentow ? "Zwiń" : "Szukaj agenta"}</Text></Pressable> : null}
          {pokazAgentow ? kandydaciNaAgenta(s, z).map((c) => (
            <View key={c.agent} style={{ paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }}>
              <Text style={[st.tekst, { fontWeight: "700" }]}>{c.agent} · {c.agencja}</Text>
              <Text style={st.maly}>{c.opis} · {c.licencja ? "licencja FIFA" : "bez licencji"} · prowizja {c.proc}% · {"★".repeat(c.jakosc)}</Text>
              <Pressable onPress={() => { const b = podpiszMandat(s, z, c); komunikat(b ?? `Podpisujesz umowę z agentem ${c.agent} na 2 lata.`); setPokazAgentow(false); odswiez(); }} accessibilityRole="button" style={[st.przyciskMaly, { alignItems: "center", marginTop: 4 }]}><Text style={st.przyciskMalyTekst}>Podpisz (2 lata)</Text></Pressable>
            </View>
          )) : null}
        </>)}
      </Sekcja>
      <Sekcja tytul={`Oferty${otwarte.length ? ` (${otwarte.length})` : ""}`} ikona="📨">
        {!otwarte.length ? <Text style={st.maly}>Brak ofert. Grasz, zbierasz noty — kluby patrzą. Na transfer potrzebne jest okno transferowe; zaproszenia na testy przychodzą przez cały sezon.</Text> : null}
        {otwarte.map((o) => <KartaOferty key={o.id} s={s} o={o} odswiez={odswiez} />)}
        {zamkniete.length ? <Text style={[st.naglowek, { marginTop: 8, marginBottom: 4 }]}>Ostatnie</Text> : null}
        {zamkniete.map((o) => <Text key={o.id} style={[st.maly, { marginTop: 2 }]}><Text style={{ color: KOLOR_ETAPU[o.etap], fontWeight: "800" }}>{NAZWA_ETAPU[o.etap]}</Text> · {s.kluby[o.klubId]?.nazwa ?? "klub"} ({NAZWA_OFERTY[o.typ]}){o.powod ? ` — ${o.powod}` : ""}</Text>)}
      </Sekcja>
      {typ !== "amator" || spory.length ? (
        <Sekcja tytul="Spory o kontrakt" ikona="⚖">
          {mozliweSpory(s, z).map((x) => (
            <View key={x.powod} style={{ paddingVertical: 4 }}>
              <Text style={[st.maly, { color: x.mozna ? K.tekst : K.szary }]}>{NAZWA_SPORU[x.powod]}: {x.opis}</Text>
              {x.mozna ? <Pressable onPress={() => potwierdz(`Złożyć wniosek do izby (${NAZWA_SPORU[x.powod]})?`, () => { const b = zlozSpor(s, z.id, x.powod); komunikat(b ?? "Wniosek złożony — decyzja izby za 2–4 tygodnie."); odswiez(); }, "Składam")} accessibilityRole="button" style={[st.przyciskMaly, { alignItems: "center", marginTop: 3 }]}><Text style={st.przyciskMalyTekst}>Złóż wniosek</Text></Pressable> : null}
            </View>
          ))}
          {spory.map((x) => <Text key={x.id} style={[st.maly, { marginTop: 3 }]}>• {NAZWA_SPORU[x.powod]} ({zl(x.kwota)}): {x.st === "toczy" ? "sprawa w toku" : x.wynik ?? x.st}</Text>)}
        </Sekcja>
      ) : null}
      <GieldaPlotek s={s} />
      <Sekcja tytul="Zasady" ikona="📘">
        {ZASADY_KONTRAKTOW.map((t, i) => <Text key={i} style={[st.maly, { marginTop: 3 }]}>• {t}</Text>)}
        <Text style={[st.maly, { marginTop: 6, fontFamily: CZCIONKA }]}>Klub: {k.nazwa}.</Text>
      </Sekcja>
    </KolumnyUkladu>
  );
}
