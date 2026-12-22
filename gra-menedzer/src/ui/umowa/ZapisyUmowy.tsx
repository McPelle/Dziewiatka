// Zapisy umowy (łatka 2.1.9) — JEDEN komponent dla obu karier: negocjacje menedżera (NegocjacjePanel) i żądania zawodnika
// (zawodnik/KontraktZawodnika), karta umowy w profilu zawodnika i w zakładce Kontrakt. Logika: engine/kontrakty/zapisy.
import type { ReactElement } from "react";
import { Pressable, Text, View } from "react-native";
import type { StanGry, Zawodnik } from "../../engine/types";
import type { WarunkiKontraktu } from "../../engine/transfery";
import { MODEL_ZAPISOW, NAZWA_FORMY, NAZWA_HP, NAZWA_SWIADCZENIA, klauzulaOdejsciaCzynna, opisZapisow, rozbicieWynagrodzenia, skorzystajZKlauzuliOdejscia, zapisyZawodnika, type FormaUmowy, type Swiadczenie } from "../../engine/kontrakty/zapisy";
import { klauzula } from "../../engine/futsalPlaza/zgoda";
import { kolejekLigi } from "../../engine/przepisyKadrowe/pensje";
import { zl } from "../format";
import { K, st } from "../styl";
import { komunikat, potwierdz } from "../okna";

const HP = ["zakaz", "zaZgoda", "dozwolone"] as const;
const SW: Swiadczenie[] = ["mieszkanie", "samochod", "praca"];
const FORMY: FormaUmowy[] = ["praca", "zlecenie", "dzialalnosc"];
const r10 = (x: number) => Math.round(x / 10) * 10;

function Chip({ t, akt, na }: { t: string; akt: boolean; na: () => void }) {
  return (
    <Pressable onPress={na} accessibilityRole="button" accessibilityState={{ selected: akt }} style={[st.chip, akt && st.chipAktywny, { minHeight: 36, justifyContent: "center" }]}>
      <Text style={{ color: akt ? K.naZlocie : K.tekst, fontSize: 12 }}>{akt ? "✓ " : ""}{t}</Text>
    </Pressable>
  );
}

/** Edytor zapisów w negocjacjach (oba tryby). `oczek` — oczekiwania drugiej strony (podpowiedź „zależy mu”). */
export function EdytorZapisow<T extends WarunkiKontraktu>({ s, w, setW, poziom, wiek, amator, oczek }: { s: StanGry; w: T; setW: (w: T) => void; poziom: number; wiek: number; amator?: boolean; oczek?: WarunkiKontraktu }) {
  const baza = Math.max(w.pensja, oczek?.pensja ?? 0);
  const prz = (k: keyof WarunkiKontraktu, v: unknown) => setW({ ...w, [k]: v });
  const kw = (k: "premiaAwans" | "premiaUtrzymanie" | "premiaLojalnosc" | "wystepyKwota" | "premiaPunkt", pk: number) => (w[k] ? undefined : r10(Math.max(baza, 50) * pk));
  const sw = new Set(w.swiadczenia ?? []);
  return (
    <View style={{ marginTop: 6, width: "100%" }}>
      <Text style={[st.maly, { fontWeight: "800", color: K.tekst }]}>Hala i plaża (futsal, piłka plażowa){oczek?.halaPlaza && (oczek.wagaHP ?? 0) >= 0.04 ? " · zawodnikowi na tym zależy" : ""}</Text>
      <View style={[st.wiersz, { flexWrap: "wrap", gap: 4, marginTop: 3 }]}>
        {HP.map((h) => <Chip key={h} t={NAZWA_HP[h]} akt={(w.halaPlaza ?? "zaZgoda") === h} na={() => prz("halaPlaza", h)} />)}
      </View>
      {!amator ? (<>
        <Text style={[st.maly, { fontWeight: "800", color: K.tekst, marginTop: 6 }]}>Premie i spadek</Text>
        <View style={[st.wiersz, { flexWrap: "wrap", gap: 4, marginTop: 3 }]}>
          {poziom >= 2 ? <Chip t={`Za awans${w.premiaAwans ? ` ${zl(w.premiaAwans)}` : ""}`} akt={!!w.premiaAwans} na={() => prz("premiaAwans", kw("premiaAwans", MODEL_ZAPISOW.awansPk))} /> : null}
          <Chip t={`Za utrzymanie${w.premiaUtrzymanie ? ` ${zl(w.premiaUtrzymanie)}` : ""}`} akt={!!w.premiaUtrzymanie} na={() => prz("premiaUtrzymanie", kw("premiaUtrzymanie", MODEL_ZAPISOW.utrzymaniePk))} />
          <Chip t={`Za występy${w.wystepyKwota ? ` ${zl(w.wystepyKwota)} (${w.wystepyProg}+ m.)` : ""}`} akt={!!w.wystepyKwota} na={() => setW({ ...w, wystepyKwota: kw("wystepyKwota", MODEL_ZAPISOW.wystepyPk), wystepyProg: w.wystepyKwota ? undefined : Math.round(kolejekLigi(s, poziom) * MODEL_ZAPISOW.wystepyUdzial) })} />
          <Chip t={`Za punkt${w.premiaPunkt ? ` ${zl(w.premiaPunkt)}` : ""}`} akt={!!w.premiaPunkt} na={() => prz("premiaPunkt", kw("premiaPunkt", MODEL_ZAPISOW.punktPk))} />
          <Chip t={`Lojalnościowa${w.premiaLojalnosc ? ` ${zl(w.premiaLojalnosc)}/sez.` : ""}`} akt={!!w.premiaLojalnosc} na={() => prz("premiaLojalnosc", kw("premiaLojalnosc", MODEL_ZAPISOW.lojalnoscPk))} />
          {poziom >= 2 ? <Chip t={`Pensja po spadku −${w.obnizkaPoSpadku || MODEL_ZAPISOW.obnizka(poziom)}%`} akt={!!w.obnizkaPoSpadku} na={() => prz("obnizkaPoSpadku", w.obnizkaPoSpadku ? undefined : MODEL_ZAPISOW.obnizka(poziom))} /> : null}
          {poziom >= 2 ? <Chip t="Odejście po spadku bez odstępnego" akt={!!w.odejsciePoSpadku} na={() => prz("odejsciePoSpadku", w.odejsciePoSpadku ? undefined : true)} /> : null}
        </View>
      </>) : null}
      {!amator ? (<>
        <Text style={[st.maly, { fontWeight: "800", color: K.tekst, marginTop: 6 }]}>Forma umowy i wizerunek</Text>
        <View style={[st.wiersz, { flexWrap: "wrap", gap: 4, marginTop: 3 }]}>
          {FORMY.map((f) => <Chip key={f} t={NAZWA_FORMY[f]} akt={(w.formaUmowy ?? "praca") === f} na={() => prz("formaUmowy", f)} />)}
          {MODEL_ZAPISOW.wizerunekMax(poziom) ? [0, 10, 20].filter((p) => p <= MODEL_ZAPISOW.wizerunekMax(poziom)).map((p) => <Chip key={`w${p}`} t={p ? `wizerunek ${p}%` : "bez licencji wizerunku"} akt={(w.wizerunekProc ?? 0) === p} na={() => prz("wizerunekProc", p || undefined)} />) : null}
        </View>
      </>) : null}
      {poziom >= MODEL_ZAPISOW.swiadczeniaOdPoziomu ? (<>
        <Text style={[st.maly, { fontWeight: "800", color: K.tekst, marginTop: 6 }]}>Świadczenia{oczek?.swiadczenia?.length ? ` · zawodnik oczekuje: ${oczek.swiadczenia.map((x) => NAZWA_SWIADCZENIA[x]).join(", ")}` : ""}</Text>
        <View style={[st.wiersz, { flexWrap: "wrap", gap: 4, marginTop: 3 }]}>
          {SW.map((x) => <Chip key={x} t={NAZWA_SWIADCZENIA[x]} akt={sw.has(x)} na={() => { const n = new Set(sw); if (n.has(x)) n.delete(x); else n.add(x); prz("swiadczenia", n.size ? SW.filter((y) => n.has(y)) : undefined); }} />)}
        </View>
      </>) : null}
      {wiek < 19 ? <View style={[st.wiersz, { marginTop: 6 }]}><Chip t="Umowa szkoleniowa (szkoła, internat)" akt={!!w.szkola} na={() => prz("szkola", w.szkola ? undefined : true)} /></View> : null}
      <Text style={[st.maly, { fontSize: 10.5, marginTop: 4 }]}>Premie z zapisów wypłaca klub po sezonie; świadczenia i szkoła to koszt klubu co kolejkę. Zapis o hali i plaży decyduje, czy zawodnik może grać w futsalu i na plaży (za zgodą klubu — każdą prośbę rozpatruje klub).</Text>
    </View>
  );
}

/** Wiersze zapisów w karcie umowy (oba tryby) + klauzula odejścia po spadku (gracz w karierze zawodnika). */
export function KartaZapisow({ s, z, gracz, odswiez, Wiersz }: { s: StanGry; z: Zawodnik; gracz?: boolean; odswiez?: () => void; Wiersz: (p: { etyk: string; wart: string; kolor?: string }) => ReactElement | null }) {
  const x = zapisyZawodnika(z);
  // 2.1.10: umowa amatorska / szkoleniowa (junior) — zapis „hala i plaża” też widoczny (ta sama wartość co w panelu „Hala i plaża”)
  const hp = z.klubId ? `hala i plaża: ${NAZWA_HP[klauzula(s, z)]}${z.kontraktTyp === "amator" ? " (umowa amatorska — bez ograniczeń)" : ""}` : null;
  const szk = z.wiek < 19 ? " · szkoła: nauka łączona z treningami (umowa szkoleniowa)" : "";
  if (!x) return hp ? <Wiersz etyk="Zapisy umowy" wart={z.kontraktTyp === "amator" ? hp + szk : `${hp}${szk} · pozostałe bez dodatkowych zapisów (umowa sprzed zmian)`} /> : null;
  const op = opisZapisow(x); if (hp && !x.halaPlaza) op.unshift(hp);
  return (
    <>
      <Wiersz etyk="Zapisy umowy" wart={op.length ? op.join(" · ") : "brak"} />
      {z.pensja ? (() => { const r = rozbicieWynagrodzenia(z.pensja * kolejekLigi(s, s.kluby[z.klubId ?? ""]?.poziom ?? 5), x.formaUmowy, x.wizerunekProc); return <Wiersz etyk="Wynagrodzenie roczne" wart={`brutto ${zl(r.brutto)}${r.wizerunek ? ` (w tym wizerunek ${zl(r.wizerunek)})` : ""} · ZUS ${zl(r.zus)} · zdrowotna ${zl(r.zdrowotna)} · PIT ${zl(r.pit)} · netto ok. ${zl(r.netto)}`} />; })() : null}
      {gracz && klauzulaOdejsciaCzynna(s, z) ? (
        <Pressable onPress={() => potwierdz("Skorzystać z klauzuli odejścia po spadku? Umowa zostanie rozwiązana bez odstępnego — zostajesz wolnym zawodnikiem.", () => { const b = skorzystajZKlauzuliOdejscia(s, z.id); komunikat(b ?? "Umowa rozwiązana. Jesteś wolnym zawodnikiem — kluby mogą Cię zarejestrować od razu."); odswiez?.(); }, "Odchodzę")} accessibilityRole="button" style={[st.przyciskMaly, { alignItems: "center", marginTop: 6, borderColor: "#ff9f43" }]}>
          <Text style={st.przyciskMalyTekst}>Skorzystaj z klauzuli odejścia po spadku</Text>
        </Pressable>
      ) : null}
    </>
  );
}
