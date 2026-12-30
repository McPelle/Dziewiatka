// Rozgłos (łatka 2.0.4) — wspólne panele obu trybów: zakładki „Kadra”, „Media” i „Sponsor” w karierze zawodnika oraz sekcje
// w profilu zawodnika u menedżera. Dane wyłącznie z engine/rozglos (widokKadry, widokMediow, rynkoskop, widokSponsora).
// Kariera zawodnika: gracz odpowiada na wywiady, publikuje wpisy, decyduje o sponsorze. Kariera menedżera: to sprawy osobiste
// zawodnika (AI i agent) — menedżer widzi wszystko, a przy zgrupowaniu poza oknem FIFA może zatrzymać zawodnika w klubie.
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry } from "../../engine/types";
import type { WywiadR } from "../../engine/rozglos/typy";
import {
  widokKadry, zatrzymajNaMecze, zwolnijNaKadre, widokMediow, rynkoskop, odpowiedzNaWywiad, opublikujWpis, ustawAutoMedia,
  widokSponsora, przyjmijOferteSponsora, odrzucOferteSponsora, zerwijUmoweSponsora, isoNaTxt, PROG_FANKLUBU,
  NAZWA_TONU_WYWIADU, NAZWA_TONU_WPISU, type TonWpisu, rozmowaZSelekcjonerem, rozmowaSelekcjoneraZKlubem,
} from "../../engine/rozglos";
import type { LiniaRozmowy } from "../../engine/generatorRozmow/szatnia";
import { RozmowaWidok } from "../szatnia/RozmowaWidok"; // P106: rozmowa z selekcjonerem — ten sam widok rozmowy co w szatni
import { zl } from "../../engine/losuj";
import { PustyStan, Sekcja, SiatkaKafli, WierszDanych, Zakladki } from "../komponenty";
import { komunikat, potwierdz } from "../okna";
import { CZCIONKA, K, st } from "../styl";
import { Wywiad3D } from "./Wywiad3D"; // 1.15: wywiad w 3D (żywe postacie)

type Props = { s: StanGry; zid: string; odswiez?: () => void; styl?: object };
const sezonTxt = (r: number) => `${r}/${String((r + 1) % 100).padStart(2, "0")}`;
const liczba = (n: number) => (n >= 1e6 ? `${(n / 1e6).toFixed(1).replace(".", ",")} mln` : n >= 1e4 ? `${Math.round(n / 1000)} tys.` : String(n));
const ROLA: Record<string, string> = { powolany: "powołany", rezerwa: "lista rezerwowa", zatrzymany: "zatrzymany przez klub", odeslany: "odesłany do klubu" };

function Przycisk({ t, na, kolor }: { t: string; na: () => void; kolor?: string }) {
  return <Pressable onPress={na} accessibilityRole="button" style={[st.przyciskMaly, { alignItems: "center", marginTop: 6 }, kolor ? { borderColor: kolor } : null]}><Text style={st.przyciskMalyTekst}>{t}</Text></Pressable>;
}
function Chip({ t, on, na }: { t: string; on: boolean; na: () => void }) {
  return <Pressable onPress={na} accessibilityRole="button" accessibilityState={{ selected: on }} style={[st.chip, on && st.chipAktywny]}><Text style={[{ color: K.tekst, fontWeight: "700", fontSize: 13, fontFamily: CZCIONKA }, on && st.chipTekstAktywny]}>{t}</Text></Pressable>;
}

// ——— Kadra ———
export function PanelKadry({ s, zid, odswiez, styl }: Props) {
  const w = widokKadry(s, zid, { ranking: true });
  if (!w) return null;
  const akcja = (b: string | null, ok: string) => { komunikat(b ?? ok); odswiez?.(); };
  return (
    <>
      <Sekcja tytul="Reprezentacja" ikona="🇵🇱" styl={styl}>
        <Text style={[st.tekst, { fontWeight: "800" }]}>{w.status.ikona} {w.status.tekst}</Text>
        {w.biezace?.powod ? <Text style={[st.maly, { marginTop: 4 }]}>{w.biezace.powod}</Text> : null}
        {w.biezace && (w.biezace.mozeZatrzymac || w.biezace.mozePuscic) ? (
          <View style={{ marginTop: 6 }}>
            <Text style={st.maly}>Zgrupowanie poza oknem FIFA — klub może poprosić o pozostawienie zawodnika na mecze o punkty (do startu zgrupowania).</Text>
            {w.biezace.mozeZatrzymac ? <Przycisk t="Zatrzymaj na mecze ligowe" kolor="#ffce47" na={() => potwierdz("Zatrzymać zawodnika w klubie? Spadnie jego morale i zaufanie do trenera.", () => akcja(zatrzymajNaMecze(s, w.biezace!.id, zid), "Zawodnik zostaje w klubie."), "Zatrzymaj")} /> : null}
            {w.biezace.mozePuscic ? <Przycisk t="Puść na zgrupowanie" na={() => akcja(zwolnijNaKadre(s, w.biezace!.id, zid), "Zawodnik jedzie na zgrupowanie.")} /> : null}
          </View>
        ) : null}
        {w.biezace?.mecze.length ? w.biezace.mecze.map((m, i) => <WierszDanych key={i} pierwszy={i === 0} etyk={`${isoNaTxt(m.data)} · ${m.faza}`} wart={`${m.rywal}${m.wynik ? ` ${m.wynik}` : ""}${m.zagral ? " · zagrał" : ""}`} />) : null}
        <SiatkaKafli kolumny={3} styl={{ marginTop: 8 }} kafle={[
          { etykieta: "Powołania", wartosc: w.powolania },
          { etykieta: "Mecze w kadrach", wartosc: w.statystyki.reduce((a, x) => a + x.mecze, 0) },
          { etykieta: "Gole", wartosc: w.statystyki.reduce((a, x) => a + x.gole, 0) },
        ]} />
      </Sekcja>
      {w.ranking ? (
        <Sekcja tytul={`Obserwacja sztabu — ${w.ranking.nazwa}`} ikona="👀" styl={styl}>
          <WierszDanych pierwszy etyk="Miejsce w puli rocznika" wart={`${w.ranking.miejsce}.`} />
          <WierszDanych etyk="Na pozycji" wart={`${w.ranking.naPozycji}. (powołuje się ok. ${w.ranking.limit})`} kolor={w.ranking.naPozycji <= w.ranking.limit ? "#3fd47f" : undefined} />
          <Text style={[st.maly, { marginTop: 4 }]}>{w.ranking.opis}</Text>
        </Sekcja>
      ) : null}
      {w.polak ? <RozmowaSelekcjonera s={s} zid={zid} odswiez={odswiez} styl={styl} /> : null}
      {w.terminy.length ? (
        <Sekcja tytul="Terminy kadr" ikona="📅" styl={styl}>
          {w.terminy.map((t, i) => <WierszDanych key={i} pierwszy={i === 0} etyk={`${isoNaTxt(t.od).slice(0, 5)}–${isoNaTxt(t.do)}`} wart={`${t.nazwa}${t.typ === "okno" ? " (okno FIFA)" : t.obowiazkowe ? " · okno FIFA" : " · poza oknem"}${t.ja ? ` · ${ROLA[t.ja]}` : ""}`} kolor={t.ja === "powolany" ? K.akcent : undefined} />)}
        </Sekcja>
      ) : null}
      {w.statystyki.length || w.mecze.length ? (
        <Sekcja tytul="Bilans w reprezentacjach" ikona="📊" styl={styl}>
          {w.statystyki.map((x, i) => <WierszDanych key={x.druzyna} pierwszy={i === 0} etyk={x.druzyna} wart={`${x.mecze} m. · ${x.gole} g.${x.debiut ? ` · debiut ${x.debiut}` : ""}`} />)}
          {w.mecze.slice(0, 8).map((m, i) => <Text key={i} style={[st.maly, { marginTop: 3 }]}>• {m.data} · {m.kat}: {m.rywal} {m.wynik} ({m.rozgrywki}){m.gole ? ` · ⚽×${m.gole}` : ""}{m.debiut ? " · debiut" : ""}</Text>)}
        </Sekcja>
      ) : null}
      {w.historia.length ? (
        <Sekcja tytul="Zgrupowania" ikona="🗂" styl={styl}>
          {w.historia.slice(0, 10).map((h, i) => <WierszDanych key={h.id} pierwszy={i === 0} etyk={`${h.nazwa} · ${isoNaTxt(h.od).slice(0, 5)}`} wart={ROLA[h.rola]} />)}
        </Sekcja>
      ) : null}
    </>
  );
}

// ——— P106: rozmowa z selekcjonerem (dodatek; kariera zawodnika — gracz pyta, kariera menedżera — selekcjoner o zawodniku klubu) ———
function RozmowaSelekcjonera({ s, zid, odswiez, styl }: Props) {
  const [wynik, setWynik] = useState<{ linie: LiniaRozmowy[]; zasady?: string[]; zgId?: string; mozeZatrzymac?: boolean; mozePuscic?: boolean } | string | null>(null);
  const gracz = !!s.karieraZawodnika && s.karieraZawodnika.zawodnikId === zid;
  const menedzer = !s.karieraZawodnika && s.zawodnicy[zid]?.klubId === s.mojKlub;
  if (!gracz && !menedzer) return null;
  const akcja = (b: string | null, ok: string) => { komunikat(b ?? ok); setWynik(null); odswiez?.(); };
  return (
    <Sekcja tytul="Rozmowa z selekcjonerem" ikona="📞" styl={styl}>
      {gracz ? (
        <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
          <Przycisk t="Zapytaj o szanse powołania" na={() => setWynik(rozmowaZSelekcjonerem(s, zid, "szanse"))} />
          <Przycisk t="Dlaczego nie ma mnie w kadrze?" na={() => setWynik(rozmowaZSelekcjonerem(s, zid, "pominiecie"))} />
        </View>
      ) : <Przycisk t="Porozmawiaj z selekcjonerem o zawodniku" na={() => setWynik(rozmowaSelekcjoneraZKlubem(s, zid))} />}
      {typeof wynik === "string" ? <Text style={[st.maly, { marginTop: 6 }]}>{wynik}</Text> : wynik ? (
        <>
          <RozmowaWidok linie={wynik.linie} kto={{ zawodnik: "Ty", trener: s.trener || "Trener" }} />
          {wynik.zasady?.length ? wynik.zasady.map((z, i) => <Text key={i} style={[st.maly, { marginTop: 3 }]}>• {z}</Text>) : null}
          {wynik.zgId && wynik.mozeZatrzymac ? <Przycisk t="Zatrzymaj na mecze ligowe" kolor="#ffce47" na={() => potwierdz("Zatrzymać zawodnika w klubie? Spadnie jego morale i zaufanie do trenera.", () => akcja(zatrzymajNaMecze(s, wynik.zgId!, zid), "Zawodnik zostaje w klubie."), "Zatrzymaj")} /> : null}
          {wynik.zgId && wynik.mozePuscic ? <Przycisk t="Puść na zgrupowanie" na={() => akcja(zwolnijNaKadre(s, wynik.zgId!, zid), "Zawodnik jedzie na zgrupowanie.")} /> : null}
        </>
      ) : <Text style={[st.maly, { marginTop: 6 }]}>{gracz ? "Selekcjoner odpowie z tej samej oceny, którą sztab wybiera kadrę: forma, gra w klubie, poziom ligi, pozycja, wiek i zdrowie." : "Selekcjoner powie, czy zawodnik jest w orbicie kadry, a przy powołaniu — jakie są zasady zwolnienia na zgrupowanie."}</Text>}
    </Sekcja>
  );
}

// ——— Media ———
export function PanelMediow({ s, zid, odswiez, styl }: Props) {
  const w = widokMediow(s, zid);
  const r = rynkoskop(s, zid);
  const [ton, setTon] = useState<TonWpisu>("podziekowanie");
  const [ostatni, setOstatni] = useState<{ w: WywiadR; odp: string } | null>(null);
  if (!w) return null;
  const czeka = w.gracz ? w.czeka : null;
  return (
    <>
      <Sekcja tytul={`${w.serwis} — ${w.handle}`} ikona="📱" styl={styl}>
        <SiatkaKafli kolumny={3} kafle={[
          { etykieta: "Obserwujący", wartosc: liczba(w.obs) },
          { etykieta: "Popularność", wartosc: w.pop, kolor: w.pop >= 60 ? "#3fd47f" : w.pop >= 30 ? "#ffce47" : undefined, pod: w.opisPop },
          { etykieta: "Fan-klub", wartosc: w.fanklub ? liczba(w.fanklub.czlonkowie) : "—", pod: w.fanklub ? "członków" : `od ${PROG_FANKLUBU} pkt` },
        ]} />
        {w.fanklub ? <Text style={[st.maly, { marginTop: 6 }]}>🎉 {w.fanklub.nazwa} (od {w.fanklub.od})</Text> : null}
        {w.przysp.length ? w.przysp.slice(0, 3).map((p, i) => <Text key={i} style={[st.maly, { marginTop: 3 }]}>🎶 „{p}”</Text>) : null}
        {w.gracz ? (
          <Pressable onPress={() => { ustawAutoMedia(s, zid, !w.autoMedia); odswiez?.(); }} accessibilityRole="switch" accessibilityState={{ checked: w.autoMedia }} style={{ marginTop: 8 }}>
            <Text style={[st.maly, { color: K.tekst }]}>{w.autoMedia ? "☑" : "☐"} Agent prowadzi profil (wpisy po meczu i obowiązkowe wpisy z marką)</Text>
          </Pressable>
        ) : <Text style={[st.maly, { marginTop: 6 }]}>Profil prowadzi zawodnik z agentem — wywiady i wpisy to jego decyzje.</Text>}
      </Sekcja>
      {czeka ? (
        <Sekcja tytul={`Wywiad: ${czeka.redakcja} (${czeka.mecz})`} ikona="🎤" styl={styl}>
          <Wywiad3D s={s} zid={zid} wywiad={czeka} />
          <Text style={[st.tekst, { fontStyle: "italic" }]}>{czeka.reporter}: „{czeka.pytanie}”</Text>
          {czeka.opcje.map((o) => (
            <Pressable key={o.ton} onPress={() => { setOstatni({ w: czeka, odp: o.tekst }); const b = odpowiedzNaWywiad(s, zid, czeka.id, o.ton); komunikat(b ?? "Wywiad poszedł w świat."); odswiez?.(); }} accessibilityRole="button" style={[st.przyciskMaly, { marginTop: 6 }]}>
              <Text style={[st.przyciskMalyTekst, { textAlign: "left" }]}>{NAZWA_TONU_WYWIADU[o.ton]}</Text>
              <Text style={[st.maly, { color: K.tekst, marginTop: 2 }]}>„{o.tekst}”</Text>
            </Pressable>
          ))}
          <Text style={[st.maly, { marginTop: 4 }]}>Bez odpowiedzi w ciągu kilku dni wypowie się za Ciebie agent.</Text>
        </Sekcja>
      ) : ostatni ? (
        <Sekcja tytul={`Wywiad: ${ostatni.w.redakcja} (${ostatni.w.mecz})`} ikona="🎤" styl={styl}>
          <Wywiad3D s={s} zid={zid} wywiad={ostatni.w} odpowiedz={ostatni.odp} />
          <Text style={[st.tekst, { fontStyle: "italic" }]}>„{ostatni.odp}”</Text>
        </Sekcja>
      ) : null}
      {w.gracz ? (
        <Sekcja tytul="Nowy wpis" ikona="✏️" styl={styl}>
          <View style={{ flexDirection: "row", flexWrap: "wrap" }}>
            {(Object.keys(NAZWA_TONU_WPISU) as TonWpisu[]).map((t) => <Chip key={t} t={NAZWA_TONU_WPISU[t]} on={ton === t} na={() => setTon(t)} />)}
          </View>
          <Przycisk t="Opublikuj" na={() => { const b = opublikujWpis(s, zid, ton); komunikat(b ?? "Wpis opublikowany."); odswiez?.(); }} />
        </Sekcja>
      ) : null}
      <Sekcja tytul={`Tablica — ${w.serwis}`} ikona="💬" styl={styl}>
        {w.wpisy.length ? w.wpisy.slice(0, 12).map((p) => (
          <View key={p.id} style={{ marginTop: 8, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.06)" }}>
            <Text style={[st.maly, { color: p.wlasny ? K.akcent : K.tekst, fontWeight: "800" }]}>{p.autor}{p.podpis ? ` · ${p.podpis}` : ""} · {p.data}</Text>
            <Text style={[st.tekst, { marginTop: 2 }]}>{p.tekst}</Text>
            <Text style={[st.maly, { marginTop: 2 }]}>❤ {liczba(p.serca)} · ↻ {liczba(p.udost)}</Text>
            {p.kom.map((k, i) => <Text key={i} style={[st.maly, { marginTop: 2, marginLeft: 10 }]}>↳ {k.nick}: {k.tekst}</Text>)}
          </View>
        )) : <PustyStan maly ikona="💬" tytul="Na razie cisza" podpowiedz="Wpisy kibiców pojawiają się po meczach, powołaniach i plotkach." />}
      </Sekcja>
      {w.wywiady.some((x) => x.wybor) ? (
        <Sekcja tytul="Wywiady" ikona="🎙" styl={styl}>
          {w.wywiady.filter((x) => x.wybor).slice(0, 6).map((x, i) => <WierszDanych key={x.id} pierwszy={i === 0} etyk={`${x.data} · ${x.redakcja}`} wart={`${NAZWA_TONU_WYWIADU[x.wybor!]}${x.auto ? " (agent)" : ""}`} />)}
        </Sekcja>
      ) : null}
      {w.plotki.length ? (
        <Sekcja tytul="Plotki" ikona="🗞" styl={styl}>
          {w.plotki.map((p, i) => <Text key={i} style={[st.maly, { marginTop: 3, color: K.tekst }]}>• {p.t}{p.st ? ` (${p.st})` : ""}</Text>)}
        </Sekcja>
      ) : null}
      {r ? (
        <Sekcja tytul={`${r.serwis} — wycena i rankingi`} ikona="📈" styl={styl}>
          <WierszDanych pierwszy etyk="Wartość rynkowa" wart={`${zl(r.zl)}${r.zmiana != null ? ` (${r.zmiana >= 0 ? "+" : ""}${String(r.zmiana).replace(".", ",")}% m/m)` : ""}`} kolor={r.zmiana != null ? (r.zmiana >= 0 ? "#3fd47f" : "#ff6470") : undefined} />
          {r.rankingi.map((x) => <WierszDanych key={x.nazwa} etyk={x.nazwa} wart={`${x.miejsce}. z ${x.z}`} />)}
          {r.top.length ? <Text style={[st.maly, { marginTop: 6 }]}>Najdrożsi w lidze: {r.top.map((t, i) => `${i + 1}. ${t.nazwa}${t.ja ? " ★" : ""} (${zl(t.zl)})`).join(" · ")}</Text> : null}
        </Sekcja>
      ) : null}
      {w.log.length ? (
        <Sekcja tytul="Ostatnio" ikona="🕑" styl={styl}>
          {w.log.slice(0, 10).map((l, i) => <Text key={i} style={[st.maly, { marginTop: 3, color: K.tekst }]}>{l.data} {l.ikona} {l.tekst}</Text>)}
        </Sekcja>
      ) : null}
    </>
  );
}

// ——— Sponsor ———
export function PanelSponsora({ s, zid, odswiez, styl }: Props) {
  const w = widokSponsora(s, zid);
  if (!w) return null;
  const u = w.umowa;
  return (
    <>
      <Sekcja tytul="Sponsor sprzętowy" ikona="👟" styl={styl}>
        {u ? (<>
          <Text style={[st.tekst, { fontWeight: "800" }]}>{u.marka}{u.sygnowana ? " · edycja sygnowana korków" : ""}</Text>
          <WierszDanych pierwszy etyk="Umowa" wart={`${sezonTxt(u.od)}–${sezonTxt(u.do)} · od ${u.odData}`} />
          <WierszDanych etyk="Kwota" wart={`${zl(u.kwotaRok)} / rok (rata ${zl(Math.round(u.kwotaRok / 12))})`} />
          <WierszDanych etyk="Premie" wart={`gol ${zl(u.premiaGol)} · powołanie ${zl(u.premiaKadra)}`} />
          <WierszDanych etyk="Obowiązki" wart={`${u.sesje} sesje zdjęciowe / sezon · ${u.postyMies} wpis(y) z marką / mies.`} />
          <WierszDanych etyk="W tym miesiącu" wart={`${u.postyWMies}/${u.postyMies} wpisów · sesje do końca sezonu: ${w.sesjeDoKonca}`} kolor={u.postyWMies >= u.postyMies ? "#3fd47f" : "#ffce47"} />
          <WierszDanych etyk="Wypłacono" wart={`${zl(u.wyplacono)} (premie ${zl(u.premie)}, potrącenia ${zl(u.kary)})`} />
          <WierszDanych etyk="Naruszenia" wart={`${u.naruszenia}/3`} kolor={u.naruszenia ? "#ff6470" : undefined} />
          <WierszDanych etyk="Kara za zerwanie" wart={zl(u.kara)} />
          <WierszDanych etyk="Buty" wart={`${u.par} par na sezon`} />
          {w.gracz ? <Przycisk t="Zerwij umowę" kolor="#ff6470" na={() => potwierdz(`Zerwać umowę z ${u.marka}? Kara: ${zl(u.kara)} z portfela (masz ${zl(w.saldo)}).`, () => { const b = zerwijUmoweSponsora(s, zid); komunikat(b ?? "Umowa zerwana."); odswiez?.(); }, "Zrywam")} /> : null}
        </>) : <Text style={st.tekst}>{w.wiek ? "Bez umowy sprzętowej — gra w butach kupionych sam." : "Za młody na umowę sprzętową (marki podpisują od 15 lat)."}</Text>}
      </Sekcja>
      {w.oferty.length ? (
        <Sekcja tytul="Oferty marek" ikona="✉️" styl={styl}>
          {w.oferty.map((o) => (
            <View key={o.id} style={{ marginTop: 6, paddingBottom: 6, borderBottomWidth: 1, borderBottomColor: "rgba(255,255,255,0.06)" }}>
              <Text style={[st.tekst, { fontWeight: "800" }]}>{o.marka} · {zl(o.kwotaRok)} / rok · {o.sezony} {o.sezony === 1 ? "sezon" : "sezony"}</Text>
              <Text style={[st.maly, { marginTop: 2 }]}>Premie: gol {zl(o.premiaGol)}, powołanie {zl(o.premiaKadra)} · {o.sesje} sesje / sezon · {o.postyMies} wpis(y) / mies. · kara {zl(o.kara)} · {o.par} par butów{o.sygnowana ? " · edycja sygnowana" : ""}</Text>
              <Text style={[st.maly, { marginTop: 4, color: K.tekst, fontStyle: "italic" }]}>{o.list}</Text>
              {w.gracz ? (
                <View style={{ flexDirection: "row", gap: 8 }}>
                  <Przycisk t="Podpisuję" kolor="#3fd47f" na={() => potwierdz(`Podpisać umowę z ${o.marka}?`, () => { const b = przyjmijOferteSponsora(s, zid, o.id); komunikat(b ?? "Umowa podpisana."); odswiez?.(); }, "Podpisuję")} />
                  <Przycisk t="Odrzucam" kolor="#ff6470" na={() => { const b = odrzucOferteSponsora(s, zid, o.id); if (b) komunikat(b); odswiez?.(); }} />
                </View>
              ) : null}
            </View>
          ))}
        </Sekcja>
      ) : null}
      {w.historia.length ? (
        <Sekcja tytul="Poprzednie umowy" ikona="🗂" styl={styl}>
          {w.historia.map((h, i) => <WierszDanych key={i} pierwszy={i === 0} etyk={h.marka} wart={`${sezonTxt(h.od)}–${sezonTxt(h.do)} · ${h.koniec}`} />)}
        </Sekcja>
      ) : null}
    </>
  );
}

/** Kariera menedżera (profil zawodnika): kadra, media i sponsor w jednym miejscu — te same panele co zakładki kariery zawodnika. */
export function RozglosZawodnika({ s, zid, odswiez, styl }: Props) {
  const [zak, setZak] = useState<"kadra" | "media" | "sponsor">("kadra");
  return (
    <View style={{ marginTop: 14 }}>
      <Zakladki opcje={[["kadra", "Kadra"], ["media", "Media"], ["sponsor", "Sponsor"]]} wartosc={zak} na={setZak} />
      {zak === "kadra" ? <PanelKadry s={s} zid={zid} odswiez={odswiez} styl={styl} /> : zak === "media" ? <PanelMediow s={s} zid={zid} odswiez={odswiez} styl={styl} /> : <PanelSponsora s={s} zid={zid} odswiez={odswiez} styl={styl} />}
    </View>
  );
}
