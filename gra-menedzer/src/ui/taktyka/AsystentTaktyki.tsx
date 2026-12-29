// Asystent trenera (generatorTaktyki) w zakładce „Taktyka”: kto decyduje przed meczem (ręcznie / asystent wybiera skład /
// asystent decyduje o wszystkim), plan na najbliższy mecz w czytelnych zakładkach pod iPhone'a: Plan (ustawienie,
// mentalność, instrukcje, ranking formacji), Skład XI (role i zadania, ławka, kapitanowie), Stałe fragmenty, Rywal,
// Przepisy i Uzasadnienie (raport asystenta po polsku). „Zastosuj” zapisuje plan w taktyce jednym dotknięciem.
import { useMemo, useState } from "react";
import { Pressable, Text, View } from "react-native";
import { nazwaRoli, planAsystentaBezpieczny, zastosujPlan, zastosujTryb, TRYBY, TRYBY_LISTA, type PlanAsystenta, type TrybAsystenta } from "../../engine/generatorTaktyki";
import { KAT_POZ, SKROT_POZ } from "../../data/pozycje";
import { imieINazwisko } from "../../engine/odmiana";
import type { StanGry } from "../../engine/types";
import { PlakietkaPoz, Sekcja } from "../komponenty";
import { CZCIONKA, K, KOLOR_POZ, st } from "../styl";
import { M } from "../motyw";
import { DlaczegoPrzepisu } from "../DlaczegoPrzepisu";

type Widok = "odprawa" | "plan" | "xi" | "sfg" | "rywal" | "przepisy" | "raport";
const WIDOKI: [Widok, string][] = [["odprawa", "Odprawa"], ["plan", "Plan"], ["xi", "Skład XI"], ["sfg", "Stałe fragmenty"], ["rywal", "Rywal"], ["przepisy", "Przepisy"], ["raport", "Uzasadnienie"]];
const NAST: Record<string, string> = { autobus: "Autobus", obronne: "Obronne", zrownowazone: "Zrównoważone", ofensywne: "Ofensywne" };
const KOL_ZAD: Record<string, string> = { obrona: K.niebieski, wsparcie: K.akcent2, atak: K.czerwony };
const T = { fontFamily: CZCIONKA } as const;

function Wiersz({ et, w, kolor }: { et: string; w: string; kolor?: string }) {
  return (
    <View style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: K.linia, gap: 10 }]}>
      <Text style={[st.maly, { flexShrink: 0, maxWidth: "46%" }]}>{et}</Text>
      <Text style={{ ...T, color: kolor ?? K.tekst, fontSize: 13.5, fontWeight: "700", flex: 1, textAlign: "right" }}>{w}</Text>
    </View>
  );
}
function Punkty({ lista, kolor, dlaczego }: { lista: string[]; kolor?: string; dlaczego?: boolean }) {
  return <View style={{ marginTop: 4 }}>{lista.map((x, i) => <View key={i}><Text style={{ ...T, color: kolor ?? K.tekst, fontSize: 13.5, lineHeight: 19, marginTop: 5 }}>• {x}</Text>{dlaczego ? <DlaczegoPrzepisu tekst={x} styl={{ marginLeft: 10 }} /> : null}</View>)}</View>;
}

export function AsystentTaktyki({ s, odswiez }: { s: StanGry; odswiez: () => void }) {
  const t = s.taktyka;
  const [widok, setWidok] = useState<Widok>("odprawa");
  const [wersja, setWersja] = useState(0);
  const [info, setInfo] = useState<string | null>(null);
  const zakres: "auto" | "reczny" = !t.auto ? "reczny" : "auto";
  const tryb: TrybAsystenta = t.asystent?.tryb ?? "auto";
  const [podglad, setPodglad] = useState<TrybAsystenta>(tryb);
  const plan: PlanAsystenta | null = useMemo(() => planAsystentaBezpieczny(s, { tryb: podglad }),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [wersja, s.sezon, s.kolejka, s.mojKlub, t.sklad.join(","), t.formacja, t.auto, podglad]);
  const nz = (id?: string) => (id && s.zawodnicy[id] ? s.zawodnicy[id].nazwisko : "—");
  const ustawZakres = (z: "auto" | "reczny") => {
    if (z === "reczny") { t.auto = false; t.plan = { formacja: t.formacja, sklad: [...t.sklad], reczneSloty: !!t.reczneSloty }; }
    else { const p = zastosujTryb(s, podglad); if (p && !p.poprawny) setInfo(`Plan niezgodny z przepisami: ${p.bledy.join(", ")}.`); }
    setWersja((x) => x + 1); odswiez();
  };
  const wybierzTryb = (tr: TrybAsystenta) => {
    setPodglad(tr);
    if (t.auto) { const p = zastosujTryb(s, tr); setInfo(p?.poprawny ? `Tryb „${TRYBY[tr].nazwa}”: asystent przygotował całą drużynę — ${p.formacja}, ${NAST[p.nastawienie].toLowerCase()}.` : "Asystent nie może teraz przygotować planu w tym trybie."); }
    else setInfo(null);
    setWersja((x) => x + 1); odswiez();
  };
  const zastosuj = (formacja?: string) => {
    const p = planAsystentaBezpieczny(s, formacja ? { formacja, tryb: podglad } : { tryb: podglad });
    if (!p) { setInfo("Asystent nie może teraz przygotować planu — ustaw skład ręcznie."); return; }
    if (!p.poprawny) { setInfo(`Plan niezgodny z przepisami: ${p.bledy.join(", ")}.`); return; }
    zastosujPlan(s, p, "wszystko");
    setInfo(`Zastosowano plan asystenta: ${p.formacja}, nastawienie ${NAST[p.nastawienie].toLowerCase()}.`);
    setWersja((x) => x + 1); odswiez();
  };
  const r = plan?.rywal;
  return (
    <Sekcja tytul="Asystent trenera" ikona="🧑‍🏫" styl={{ marginTop: 12 }}>
      <Text style={{ ...T, color: K.tekst, fontSize: 13, fontWeight: "800", marginTop: 2 }}>Kto decyduje przed meczem?</Text>
      <View style={[st.wiersz, { flexWrap: "wrap", marginTop: 6 }]}>
        {([["reczny", "Ręcznie"], ["auto", "Asystent (AUTO)"]] as ["auto" | "reczny", string][]).map(([v, et]) => {
          const akt = v === zakres;
          return (
            <Pressable key={v} onPress={() => ustawZakres(v)} style={[st.chip, akt && st.chipAktywny]} accessibilityRole="radio" accessibilityState={{ selected: akt }}>
              <Text style={{ color: akt ? K.naZlocie : K.tekst, fontWeight: "700", fontSize: 13 }}>{et}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={[st.maly, { fontSize: 12 }]}>{zakres === "reczny" ? "Ty ustawiasz skład i taktykę — asystent tylko podpowiada poniżej." : "Asystent przed każdym meczem przygotowuje całą drużynę: skład i ławkę, ustawienie, role i zadania, instrukcje, stałe fragmenty, kapitana, plany na wynik i zmiany — zgodnie z przepisami meczu."}</Text>
      <Text style={{ ...T, color: K.tekst, fontSize: 13, fontWeight: "800", marginTop: 10 }}>Tryb asystenta</Text>
      <View style={[st.wiersz, { flexWrap: "wrap", marginTop: 6 }]}>
        {TRYBY_LISTA.map((tr) => {
          const akt = tr === podglad;
          return (
            <Pressable key={tr} onPress={() => wybierzTryb(tr)} style={[st.chip, akt && st.chipAktywny, { minHeight: 40, justifyContent: "center" }]} accessibilityRole="radio" accessibilityState={{ selected: akt }}>
              <Text style={{ color: akt ? K.naZlocie : K.tekst, fontWeight: "700", fontSize: 13 }}>{TRYBY[tr].krotko}{t.auto && tr === tryb ? " ✓" : ""}</Text>
            </Pressable>
          );
        })}
      </View>
      <Text style={[st.maly, { fontSize: 12 }]}>{TRYBY[podglad].opis}{!t.auto ? " Podgląd — „Zastosuj” ustawi całą drużynę." : ""}</Text>
      {!plan ? <Text style={[st.maly, { marginTop: 8 }]}>Asystent nie może teraz przygotować planu.</Text> : <>
        <View style={{ marginTop: 10, padding: 10, borderRadius: 12, backgroundColor: "rgba(255,255,255,0.04)", borderWidth: 1, borderColor: K.linia }}>
          <Text style={{ ...T, color: K.szary, fontSize: 11.5, fontWeight: "800", letterSpacing: 0.6 }}>{r ? `${r.puchar ? "PUCHAR · " : ""}${r.uSiebie ? "U SIEBIE" : "NA WYJEŹDZIE"}` : "NAJBLIŻSZY MECZ"}</Text>
          <Text style={{ ...T, color: K.tekst, fontSize: 16, fontWeight: "900", marginTop: 2 }} numberOfLines={2}>{r ? r.nazwa : "Brak meczu w tej kolejce"}</Text>
          <Text style={[st.maly, { marginTop: 2 }]}>Plan: <Text style={{ color: M.akcent, fontWeight: "800" }}>{plan.formacja}</Text> · {NAST[plan.nastawienie]}{r ? ` · rywal ${r.formacja}` : ""}</Text>
        </View>
        {(zakres === "reczny" || podglad !== tryb) && (
          <Pressable onPress={() => zastosuj()} style={[st.przyciskMaly, { marginTop: 10, minHeight: 44, justifyContent: "center", borderColor: M.akcent }]} accessibilityRole="button">
            <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>Zastosuj plan: {TRYBY[podglad].nazwa.toLowerCase()}</Text>
          </Pressable>
        )}
        {info ? <Text style={[st.maly, { marginTop: 6, color: K.zielony, fontWeight: "700" }]}>{info}</Text> : null}
        {info ? <DlaczegoPrzepisu key={info} tekst={info} /> : null}
        <View style={[st.wiersz, { flexWrap: "wrap", marginTop: 10 }]}>
          {WIDOKI.map(([v, et]) => {
            const akt = v === widok;
            return (
              <Pressable key={v} onPress={() => setWidok(v)} accessibilityRole="tab" accessibilityState={{ selected: akt }}
                style={{ minHeight: 40, justifyContent: "center", paddingHorizontal: 12, marginRight: 6, marginBottom: 6, borderRadius: 10, borderWidth: 1, borderColor: akt ? M.akcent : K.linia, backgroundColor: akt ? "rgba(255,206,71,0.12)" : "transparent" }}>
                <Text style={{ ...T, color: akt ? M.akcent : K.tekst, fontSize: 13, fontWeight: "800" }}>{et}</Text>
              </Pressable>
            );
          })}
        </View>
        {widok === "odprawa" && plan.odprawa && <View>
          <Text style={{ ...T, color: M.akcent, fontSize: 14.5, fontWeight: "900", marginTop: 2 }}>{plan.odprawa.tytul}</Text>
          {plan.odprawa.sekcje.map((sk) => (
            <View key={sk.naglowek} style={{ marginTop: 10 }}>
              <Text style={{ ...T, color: sk.naglowek === "Co zmieniłem" ? K.akcent : K.tekst, fontSize: 13, fontWeight: "800" }}>{sk.naglowek}</Text>
              <Punkty lista={sk.zdania} />
            </View>
          ))}
        </View>}
        {widok === "plan" && <View>
          <Wiersz et="Ustawienie" w={plan.formacja} kolor={M.akcent} />
          <Wiersz et="Mentalność" w={NAST[plan.nastawienie]} />
          <Wiersz et="Pressing" w={`${({ niski: "niski", sredni: "średni", wysoki: "wysoki" })[plan.instrukcje.pressing]}, linia ${({ niska: "własna połowa", srednia: "środek", wysoka: "pod bramką rywala" })[plan.instrukcje.liniaPressingu]}`} />
          <Wiersz et="Linia obrony" w={`${({ niska: "niska", normalna: "normalna", wysoka: "wysoka" })[plan.instrukcje.liniaObrony]}${plan.instrukcje.pulapka ? " + pułapka ofsajdowa" : ""}`} />
          <Wiersz et="Rozegranie" w={({ krotkie: "krótkie podania", mieszane: "mieszane", dlugie: "długie piłki", bezposrednie: "bezpośrednio" })[plan.instrukcje.rozegranie]} />
          <Wiersz et="Atak" w={`${({ skrzydla: "skrzydłami", mieszany: "mieszany", srodek: "środkiem" })[plan.instrukcje.kanal]}, ${({ waska: "wąsko", normalna: "normalna szerokość", szeroka: "szeroko" })[plan.instrukcje.szerokosc]}`} />
          <Wiersz et="Tempo" w={({ wolne: "wolne", normalne: "normalne", szybkie: "szybkie" })[plan.instrukcje.tempo]} />
          <Wiersz et="Po odbiorze" w={plan.instrukcje.kontry ? "kontra" : ({ kontra: "szybki atak", mieszane: "zależnie od sytuacji", utrzymanie: "utrzymanie piłki" })[plan.instrukcje.przejscie]} />
          <Wiersz et="Bramkarz wznawia" w={({ krotko: "krótko", mieszane: "różnie", dlugo: "długo", szybko: "szybko (kontra)" })[plan.instrukcje.wznowienie]} />
          <Wiersz et="Krycie" w={plan.instrukcje.krycie === "strefowe" ? "strefowe" : "każdy swojego"} />
          {plan.plany.prowadzimy && <Wiersz et="Gdy prowadzimy" w={`od ${plan.plany.prowadzimy.odMinuty}' ${NAST[plan.plany.prowadzimy.nastawienie].toLowerCase()}${plan.plany.prowadzimy.graNaCzas ? ", gra na czas" : ""}`} />}
          {plan.plany.przegrywamy && <Wiersz et="Gdy przegrywamy" w={`od ${plan.plany.przegrywamy.odMinuty}' ${NAST[plan.plany.przegrywamy.nastawienie].toLowerCase()}, szybkie tempo`} />}
          <Text style={{ ...T, color: K.tekst, fontSize: 13, fontWeight: "800", marginTop: 12 }}>Ranking ustawień</Text>
          {plan.rankingFormacji.slice(0, 5).map((f, i) => {
            const max = plan.rankingFormacji[0].wynik, min = plan.rankingFormacji[Math.min(4, plan.rankingFormacji.length - 1)].wynik;
            const proc = max === min ? 100 : 40 + 60 * (f.wynik - min) / (max - min);
            return (
              <Pressable key={f.nazwa} onPress={() => zastosuj(f.nazwa)} accessibilityRole="button" style={{ marginTop: 8, minHeight: 44 }}>
                <View style={[st.wiersz, { justifyContent: "space-between" }]}>
                  <Text style={{ ...T, color: i === 0 ? M.akcent : K.tekst, fontSize: 14, fontWeight: "800" }}>{i + 1}. {f.nazwa}</Text>
                  <Text style={[st.maly, { fontSize: 12 }]}>zgranie {f.zgranie}% · użyj ›</Text>
                </View>
                <View style={{ height: 6, borderRadius: 3, backgroundColor: K.linia, marginTop: 4, overflow: "hidden" }}><View style={{ width: `${Math.round(proc)}%`, height: 6, backgroundColor: i === 0 ? M.akcent : K.niebieski }} /></View>
                <Text style={[st.maly, { fontSize: 11.5, marginTop: 2 }]} numberOfLines={2}>{f.powod}</Text>
              </Pressable>
            );
          })}
        </View>}
        {widok === "xi" && <View>
          {plan.xi.map((m) => {
            const z = s.zawodnicy[m.id]; if (!z) return null;
            return (
              <View key={m.id} style={[st.wiersz, { gap: 8, paddingVertical: 6, borderBottomWidth: 1, borderBottomColor: K.linia }]}>
                <PlakietkaPoz poz={KAT_POZ[m.slot]} etykieta={SKROT_POZ[m.slot]} maly />
                <View style={{ flex: 1 }}>
                  <Text style={{ ...T, color: K.tekst, fontSize: 14, fontWeight: "800" }} numberOfLines={1}>{imieINazwisko(z)}{plan.opaska === m.id ? "  ©" : ""}</Text>
                  <Text style={[st.maly, { fontSize: 12 }]} numberOfLines={1}>{nazwaRoli(z, m.rola)}{m.dopas < 0.95 ? " · poza pozycją" : ""}</Text>
                </View>
                <View style={{ paddingHorizontal: 8, paddingVertical: 3, borderRadius: 8, borderWidth: 1, borderColor: KOL_ZAD[m.zadanie] }}><Text style={{ ...T, color: KOL_ZAD[m.zadanie], fontSize: 11.5, fontWeight: "800" }}>{m.zadanie}</Text></View>
              </View>
            );
          })}
          <Text style={{ ...T, color: K.tekst, fontSize: 13, fontWeight: "800", marginTop: 12 }}>Ławka ({plan.lawka.length})</Text>
          <Text style={[st.maly, { marginTop: 4, lineHeight: 19 }]}>{plan.lawka.map((id) => { const z = s.zawodnicy[id]; return z ? `${z.nazwisko} (${z.pozS ? SKROT_POZ[z.pozS] : z.poz})` : ""; }).join(", ") || "—"}</Text>
          <Text style={{ ...T, color: K.tekst, fontSize: 13, fontWeight: "800", marginTop: 12 }}>Kapitanowie</Text>
          {plan.kapitanowie.map((id, i) => <Wiersz key={id} et={["Kapitan", "Wicekapitan", "3. kapitan"][i] ?? ""} w={`${nz(id)}${plan.xi.some((m) => m.id === id) ? "" : " (ławka)"}`} kolor={i === 0 ? M.akcent : undefined} />)}
          {plan.opaska && plan.opaska !== plan.kapitanowie[0] ? <Text style={[st.maly, { marginTop: 4 }]}>Opaskę na boisku założy {nz(plan.opaska)}.</Text> : null}
          {plan.planZmian.length > 0 && <>
            <Text style={{ ...T, color: K.tekst, fontSize: 13, fontWeight: "800", marginTop: 12 }}>Plan zmian</Text>
            {plan.planZmian.map((z, i) => <Wiersz key={i} et={`${z.minuta}' · ${z.powod}`} w={`${nz(z.schodzi)} → ${nz(z.wchodzi)}`} />)}
          </>}
        </View>}
        {widok === "sfg" && <View>
          <Wiersz et="Rzuty karne" w={plan.sfg.karne.map(nz).join(" → ") || "—"} />
          <Wiersz et="Wolne — strzał" w={nz(plan.sfg.wolneStrzal)} />
          <Wiersz et="Wolne — dośrodkowanie" w={nz(plan.sfg.wolneDosr)} />
          <Wiersz et="Rożne z lewej" w={nz(plan.sfg.rozneLewa)} />
          <Wiersz et="Rożne z prawej" w={nz(plan.sfg.rozneP)} />
          <Wiersz et="Styl rożnych" w={({ dokrecane: "dokręcane do bramki", wykrecane: "wykręcane od bramki", mieszane: "na zmianę" })[plan.sfg.rozneStyl]} />
          <Wiersz et="Na główki idą" w={plan.sfg.doPolaKarnego.map(nz).join(", ") || "—"} />
          <Wiersz et="Asekurują" w={plan.sfg.asekuracja.map(nz).join(", ") || "—"} />
          <Text style={{ ...T, color: K.tekst, fontSize: 13, fontWeight: "800", marginTop: 12 }}>Obrona stałych fragmentów</Text>
          <Wiersz et="Krycie przy rożnych" w={({ strefowe: "strefa", indywidualne: "indywidualne", mieszane: "mieszane" })[plan.sfg.obronaRoznych]} />
          <Wiersz et="Strefa 6 m" w={plan.sfg.strefa.map(nz).join(", ") || "—"} />
          <Wiersz et="Bliższy słupek" w={plan.sfg.slupekBliski ? nz(plan.sfg.slupekBliski) : "nikt"} />
          <Wiersz et="Dalszy słupek" w={plan.sfg.slupekDaleki ? nz(plan.sfg.slupekDaleki) : "nikt"} />
          <Wiersz et="Zostaje do kontry" w={plan.sfg.naKontre ? nz(plan.sfg.naKontre) : "wszyscy wracają"} />
          <Wiersz et="Mur" w={({ maly: "mały (2–3)", normalny: "normalny", duzy: "duży (5–6)" })[plan.sfg.mur]} />
          {plan.sfg.wrzutAutu && <Wiersz et="Długi aut" w={nz(plan.sfg.wrzutAutu)} />}
        </View>}
        {widok === "rywal" && <View>
          {r ? <>
            <Wiersz et="Ustawienie rywala" w={r.formacja} />
            <Wiersz et="Styl" w={r.styl} />
            <Wiersz et="Siła względem nas" w={r.bezKadry ? "brak danych o kadrze" : r.silaWzgl > 1 ? `słabszy (${r.silaWzgl.toFixed(1).replace(".", ",")} pkt)` : r.silaWzgl < -1 ? `mocniejszy (${(-r.silaWzgl).toFixed(1).replace(".", ",")} pkt)` : "wyrównany"} kolor={r.silaWzgl > 1 ? K.zielony : r.silaWzgl < -1 ? K.czerwony : undefined} />
            {r.gwiazda && <Wiersz et="Najgroźniejszy" w={imieINazwisko(s.zawodnicy[r.gwiazda])} />}
            {r.slabaStrona && <Wiersz et="Słabsza flanka" w={r.slabaStrona === "lewa" ? "lewa (nasza prawa)" : "prawa (nasza lewa)"} />}
            {r.derby && <Wiersz et="Uwaga" w={/ryzyka/i.test(r.derby) ? "mecz podwyższonego ryzyka" : "derby"} kolor={K.akcent} />}
            <Text style={{ ...T, color: K.tekst, fontSize: 13, fontWeight: "800", marginTop: 12 }}>Instrukcje pod rywala</Text>
            {plan.instrukcjeRywal.length ? <Punkty lista={plan.instrukcjeRywal.map((x) => x.tekst)} /> : <Text style={st.maly}>Bez specjalnych instrukcji — gramy swoje.</Text>}
          </> : <Text style={st.maly}>W tej kolejce nie ma meczu ligowego ani pucharowego.</Text>}
        </View>}
        {widok === "przepisy" && <View>
          <Punkty lista={plan.przepisy} dlaczego />
          {plan.uwagi.length > 0 && <><Text style={{ ...T, color: K.akcent, fontSize: 13, fontWeight: "800", marginTop: 12 }}>Uwagi sztabu</Text><Punkty lista={plan.uwagi} kolor={K.akcent} /></>}
        </View>}
        {widok === "raport" && <Punkty lista={plan.raport} />}
      </>}
      {/* kolory pozycji w legendzie zadań */}
      <View style={[st.wiersz, { gap: 12, marginTop: 10, flexWrap: "wrap" }]}>
        {(["obrona", "wsparcie", "atak"] as const).map((z) => <Text key={z} style={{ ...T, color: KOL_ZAD[z], fontSize: 11.5, fontWeight: "700" }}>■ {z}</Text>)}
        <Text style={{ ...T, color: KOLOR_POZ.BR, fontSize: 11.5 }}>© opaska</Text>
      </View>
    </Sekcja>
  );
}
