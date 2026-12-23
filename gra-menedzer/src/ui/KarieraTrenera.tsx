import { wojKlubu } from "../engine/regiony";
import { wiekTreneraGracza, dnaTreneraGracza } from "./wiekOsoby";
import { Gablota3D } from "./three/Trofea3D";
import { odm } from "../engine/losuj";
import { grafika3D } from "./three/Stadion3DWidok";
import { rekordyKlubu } from "../engine/zywySwiat";
import { Alert, Platform, Pressable, Text, View } from "react-native";
import { dec, sezonTxt, zl } from "./format";
import { latTrenera, przedluzKontraktTrenera } from "../engine/sezon";
import type { StanGry } from "../engine/types";
import { TwarzSztabu } from "./Twarz";
import { HerbKlubuNazwa } from "./HerbKlubuNazwa";
import { PustyStan, SiatkaKafli } from "./komponenty";
import { K, st } from "./styl";
import { M } from "./motyw";
import { TekstZIkona } from "./Ikona";
import { DOTYK } from "./ds/tokeny";
import { useEffect, useState } from "react";
import { aktualizujKronike } from "../engine/dziennik";
import { Dziennik, DziennikSkrot } from "./Dziennik";
import { Muzeum } from "./Muzeum";
import { GaleriaZdjec } from "./ZdjecieDruzyny";
import { ProfilTrenera } from "./ProfilTrenera";
import { GaleriaSlaw, ListaNagrod, ListaTrofeow } from "./Trofea";
import { gablotaTrenera } from "../engine/nagrody";
import { zMiejscowosci } from "../engine/audyt2026/miejsce";
import { zKlubem } from "../engine/odmiana";
import { ArkuszEkranu } from "./ds/arkusz";
import { PrzebiegSezonu } from "./historia/PrzebiegSezonu"; // punkt 194
import { komunikat } from "./okna";

// komunikaty w stylu gry (ui/okna) — bez systemowych okienek

function Info({ etyk, wart, kolor }: { etyk: string; wart: string; kolor?: string }) {
  return (
    <View style={[st.wiersz, { justifyContent: "space-between", paddingVertical: 5, borderTopWidth: 1, borderTopColor: K.linia }]}>
      <Text style={st.maly}>{etyk}</Text>
      <Text style={[st.tekst, { fontSize: 14, fontWeight: "700", color: kolor ?? K.tekst }]}>{wart}</Text>
    </View>
  );
}

export function KarieraTrenera({ s, widoczny, onClose, odswiez }: { s: StanGry; widoczny: boolean; onClose: () => void; odswiez: () => void }) {
  const kariera = s.trenerKariera ?? [];
  const sum = kariera.reduce((a, w) => ({ mecze: a.mecze + w.mecze, w: a.w + w.w, r: a.r + w.r, p: a.p + w.p, bz: a.bz + w.bz, bp: a.bp + w.bp, awanse: a.awanse + w.awanse, spadki: a.spadki + w.spadki, tytuly: a.tytuly + w.tytuly }), { mecze: 0, w: 0, r: 0, p: 0, bz: 0, bp: 0, awanse: 0, spadki: 0, tytuly: 0 });
  const pktProc = sum.mecze ? Math.round(((sum.w * 3 + sum.r) / (sum.mecze * 3)) * 100) : 0;
  const finalny = !s.zwolniony && latTrenera(s) <= 1;
  const historia = [...(s.historia ?? [])].reverse();
  const puchary = (s.historia ?? []).filter((h) => h.puchar).length;
  const sezonow = s.historia?.length ?? 0;
  const WYNIK: Record<string, { t: string; k: string }> = {
    mistrz: { t: "Mistrz", k: K.akcent }, awans: { t: "Awans", k: K.zielony }, spadek: { t: "Spadek", k: K.czerwony }, utrzymanie: { t: "Utrzymanie", k: K.szary },
  };

  const [okno, setOkno] = useState<null | "dziennik" | "muzeum" | "zdjecia" | "galeria">(null);
  const gablota = gablotaTrenera(s);
  const [profil, setProfil] = useState(false);
  useEffect(() => { if (widoczny) aktualizujKronike(s); }, [widoczny, s]);
  const przedluz = () => { const b = przedluzKontraktTrenera(s); odswiez(); komunikat(b ?? "Kontrakt przedłużony."); };

  return (
    <ArkuszEkranu widoczny={widoczny} onZamknij={onClose} wys="92%" kolumny={false} nakladki={<>
      <Dziennik s={s} widoczny={okno === "dziennik"} onClose={() => setOkno(null)} />
      <Muzeum s={s} widoczny={okno === "muzeum"} onClose={() => setOkno(null)} odswiez={odswiez} />
      <GaleriaZdjec s={s} widoczny={okno === "zdjecia"} onClose={() => setOkno(null)} odswiez={odswiez} />
      <GaleriaSlaw s={s} widoczny={okno === "galeria"} onClose={() => setOkno(null)} />
      {profil && <ProfilTrenera s={s} widoczny={profil} onClose={() => setProfil(false)} odswiez={odswiez} />}
    </>} ikona="📈" nadtytul={s.trener} tytul="Kariera trenera" liczby={[
      { e: "Mecze", v: sum.mecze }, { e: "Zwycięstwa", v: sum.w, kolor: K.zielony },
      { e: "Punkty", v: `${pktProc}%`, kolor: M.akcent }, { e: "Kluby", v: kariera.length },
    ]}>
            {Platform.OS === "web" && grafika3D() && <View style={{ marginBottom: 12 }}><Gablota3D historia={s.historia ?? []} trofea={gablota} woj={s.kluby[s.mojKlub] ? wojKlubu(s.kluby[s.mojKlub]) : undefined} /></View>}
            {(() => { const r = rekordyKlubu(s); return r.mecze > 0 ? (
              <View style={[st.karta, { marginHorizontal: 0, marginBottom: 10 }]}>
                <Text style={st.naglowek}>🏅 Rekordy (Twoja kariera)</Text>
                <Text style={st.maly}>Mecze: {Math.max(r.mecze, sum.mecze)} · najdłuższa seria zwycięstw: {r.maxSeria} · bez porażki: {r.maxBez}</Text>
                {r.najwyzszaWygrana && <Text style={st.maly}>Najwyższa wygrana: {r.najwyzszaWygrana.my}:{r.najwyzszaWygrana.oni} {zKlubem(r.najwyzszaWygrana.rywal)} ({sezonTxt(r.najwyzszaWygrana.sezon)})</Text>}
                {r.najwyzszaPorazka && <Text style={st.maly}>Najwyższa porażka: {r.najwyzszaPorazka.my}:{r.najwyzszaPorazka.oni} {zKlubem(r.najwyzszaPorazka.rywal)} ({sezonTxt(r.najwyzszaPorazka.sezon)})</Text>}
                {r.krol && <Text style={st.maly}>Najlepszy strzelec za Twojej kadencji: {r.krol[0]} — {odm(r.krol[1], "gol", "gole", "goli")}</Text>}
              </View>) : null; })()}
            <View style={[st.wiersz, { gap: 14 }]}>
              <TwarzSztabu s={s} klubId={s.mojKlub} osobaId="trener-moj" seed={s.trenerSeed ?? s.trener} wiek={wiekTreneraGracza(s)} rozmiar={54} zdjecie={s.trenerZdjecie} rola="trener" dna={dnaTreneraGracza(s)} />
              <View style={{ flex: 1 }}>
                <Text style={st.tytul}>{s.trener}</Text>
                <Text style={st.maly}>Trener · {kariera.length} {kariera.length === 1 ? "klub" : "kluby/klubów"} w karierze</Text>
                {s.trenerAgent ? <Text style={st.maly}>Agent: {s.trenerAgent}</Text> : null}
                {s.trenerMiasto || s.trenerBylyPilkarz ? <Text style={st.maly}>{[s.trenerMiasto ? zMiejscowosci(s.trenerMiasto) : "", s.trenerBylyPilkarz ? `były piłkarz: ${s.trenerBylyPilkarz}` : ""].filter(Boolean).join(" · ")}</Text> : null}
                <Pressable onPress={() => setProfil(true)} accessibilityRole="button" style={{ minHeight: DOTYK, justifyContent: "center", alignSelf: "flex-start" }}><TekstZIkona tekst="✏️ Edytuj profil i licencję ›" styl={[st.maly, { color: M.akcent, fontWeight: "700" }]} kolorIkony={M.akcent} /></Pressable>
              </View>
            </View>

            <View style={[st.karta, { marginHorizontal: 0, marginTop: 14 }]}>
              <DziennikSkrot s={s} onWiecej={() => setOkno("dziennik")} />
              <View style={[st.wiersz, { gap: 8, marginTop: 10 }]}>
                {([["dziennik", "📖 Dziennik"], ["muzeum", "🏛 Muzeum klubu"], ["zdjecia", "📸 Zdjęcia drużyny"]] as const).map(([k, et]) => (
                  <Pressable key={k} accessibilityRole="button" style={[st.przyciskMaly, { flex: 1, alignItems: "center", justifyContent: "center", paddingHorizontal: 6 }]} onPress={() => setOkno(k)}>
                    <View style={{ maxWidth: "100%" }}><TekstZIkona tekst={et} styl={[st.przyciskMalyTekst, { fontSize: 12.5, textAlign: "center" }]} linie={2} rozmiarIkony={15} /></View>
                  </Pressable>
                ))}
              </View>
            </View>

            {s.rekordy && (s.rekordy.najlepszeMiejsce || s.rekordy.najwiecejPkt || s.rekordy.topStrzelec || s.rekordy.najwieksza) && (
              <View style={{ marginTop: 16 }}>
                <Text style={st.naglowek}>📜 Rekordy klubu</Text>
                {s.rekordy.najlepszeMiejsce && <Text style={st.maly}>Najlepsze miejsce: <Text style={{ color: K.tekst, fontWeight: "700" }}>{s.rekordy.najlepszeMiejsce.miejsce}. w {s.rekordy.najlepszeMiejsce.liga}</Text> (sezon {sezonTxt(s.rekordy.najlepszeMiejsce.sezon)})</Text>}
                {s.rekordy.najwiecejPkt && <Text style={st.maly}>Najwięcej punktów w sezonie: <Text style={{ color: K.tekst, fontWeight: "700" }}>{s.rekordy.najwiecejPkt.pkt}</Text> ({s.rekordy.najwiecejPkt.liga})</Text>}
                {s.rekordy.topStrzelec && <Text style={st.maly}>Rekord strzelecki sezonu: <Text style={{ color: K.tekst, fontWeight: "700" }}>{s.rekordy.topStrzelec.imie} {s.rekordy.topStrzelec.nazwisko} — {odm(s.rekordy.topStrzelec.gole, "gol", "gole", "goli")}</Text></Text>}
                {s.rekordy.najwieksza && <Text style={st.maly}>Najwyższa wygrana: <Text style={{ color: K.tekst, fontWeight: "700" }}>{s.rekordy.najwieksza.wynik}</Text> {zKlubem(s.rekordy.najwieksza.rywal)} ({s.rekordy.najwieksza.uSiebie ? "u siebie" : "na wyjeździe"})</Text>}
              </View>
            )}

            <View style={{ marginTop: 16 }}>
              <Text style={st.naglowek}>🏆 Gablota i bilans</Text>
              <SiatkaKafli kolumny={4} kafle={[
                { etykieta: "Tytuły", wartosc: sum.tytuly, ikona: "🏆", kolor: sum.tytuly ? K.akcent : K.tekst },
                { etykieta: "Puchary", wartosc: puchary, ikona: "🥇", kolor: puchary ? K.akcent : K.tekst },
                { etykieta: "Awanse", wartosc: sum.awanse, ikona: "⬆", kolor: sum.awanse ? K.zielony : K.tekst },
                { etykieta: "Sezony", wartosc: sezonow },
                { etykieta: "Mecze", wartosc: sum.mecze },
                { etykieta: "W-R-P", wartosc: `${sum.w}-${sum.r}-${sum.p}` },
                { etykieta: "Punkty %", wartosc: `${pktProc}%`, kolor: !sum.mecze ? K.tekst : pktProc >= 55 ? K.zielony : pktProc >= 40 ? K.akcent : K.czerwony },
                { etykieta: "Bramki", wartosc: `${sum.bz}:${sum.bp}` },
              ]} />
            </View>

            {!s.zwolniony && (
              <View style={{ marginTop: 16 }}>
                <Text style={st.naglowek}>Kontrakt</Text>
                <Info etyk="Klub" wart={s.kluby[s.mojKlub]?.nazwa ?? "—"} />
                <Info etyk="Obowiązuje do" wart={`${s.trenerKontraktDo ?? "—"}${latTrenera(s) === 0 ? " (ostatni sezon)" : ` (jeszcze ${latTrenera(s)} sez.)`}`} kolor={latTrenera(s) === 0 ? K.akcent : K.tekst} />
                <Info etyk="Wartość" wart={`${zl(s.trenerPensja ?? 0)}/sezon`} />
                {finalny && (
                  <Pressable style={[st.przyciskMaly, { marginTop: 10, alignItems: "center", borderColor: M.akcent }]} onPress={przedluz}>
                    <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>Przedłuż kontrakt</Text>
                  </Pressable>
                )}
              </View>
            )}

            <Text style={[st.naglowek, { marginTop: 18 }]}>Prowadzone kluby</Text>
            {kariera.length === 0 ? (
              <PustyStan maly ikona="📋" tytul="Brak historii" podpowiedz="Tu pojawią się kluby, które prowadziłeś." />
            ) : (
              [...kariera].reverse().map((w, i) => {
                const obecny = w.do === null;
                const lata = obecny ? `${w.od}–teraz` : w.od === w.do ? `${w.od}` : `${w.od}–${w.do}`;
                const medale = [w.tytuly ? `🏆×${w.tytuly}` : "", w.awanse ? `⬆×${w.awanse}` : "", w.spadki ? `⬇×${w.spadki}` : ""].filter(Boolean).join(" ");
                return (
                  <View key={i} style={{ paddingVertical: 8, borderTopWidth: 1, borderTopColor: K.linia }}>
                    <View style={[st.wiersz, { justifyContent: "space-between" }]}>
                      <HerbKlubuNazwa s={s} nazwa={w.klub} rozmiar={16} />
                      <Text style={[st.tekst, { fontWeight: obecny ? "800" : "600", color: obecny ? K.tekst : K.szary, flex: 1 }]} numberOfLines={1}>{obecny ? "▸ " : ""}{w.klub}</Text>
                      <Text style={st.maly}>{lata}</Text>
                    </View>
                    <View style={[st.wiersz, { justifyContent: "space-between", marginTop: 2 }]}>
                      <Text style={st.maly}>{w.mecze} mecz. · {w.w}-{w.r}-{w.p} · bramki {w.bz}:{w.bp}</Text>
                      {medale ? <Text style={[st.maly, { color: M.akcent }]}>{medale}</Text> : null}
                    </View>
                  </View>
                );
              })
            )}

            {kariera.length > 0 && (
              <View style={{ marginTop: 12 }}>
                <Text style={st.naglowek}>Łącznie w karierze</Text>
                <Info etyk="Mecze" wart={`${sum.mecze} (${sum.w} wyg. · ${sum.r} rem. · ${sum.p} por.)`} />
                <Info etyk="Punkty na mecz" wart={sum.mecze ? dec((sum.w * 3 + sum.r) / sum.mecze, 2) : "—"} />
                <Info etyk="Skuteczność" wart={`${pktProc}%`} kolor={pktProc >= 55 ? K.zielony : pktProc >= 40 ? K.akcent : K.czerwony} />
                <Info etyk="Bramki" wart={`${sum.bz} : ${sum.bp}`} />
                <Info etyk="Osiągnięcia" wart={`🏆 ${sum.tytuly} · ⬆ ${sum.awanse} · ⬇ ${sum.spadki}`} />
              </View>
            )}

            <View style={[st.karta, { marginHorizontal: 0, marginTop: 12 }]}>
              <Text style={st.naglowek}>🏆 Gablota kariery — trofea</Text>
              <ListaTrofeow trofea={gablota} />
              {(s.nagrodyTrenera ?? []).length > 0 && (<>
                <Text style={[st.naglowek, { marginTop: 10 }]}>🎖 Nagrody indywidualne trenera</Text>
                <ListaNagrod nagrody={s.nagrodyTrenera ?? []} />
              </>)}
              <Pressable style={[st.przyciskMaly, { marginTop: 8, justifyContent: "center" }]} onPress={() => setOkno("galeria")} accessibilityRole="button"><TekstZIkona tekst="🌟 Galeria Sław i katalog nagród" styl={st.przyciskMalyTekst} /></Pressable>
            </View>

            {s.pozycjeSezonu?.miejsca.length && s.pozycjeSezonu.sezon === s.sezon ? (
              <View style={{ marginTop: 18 }}>
                <Text style={st.naglowek}>Przebieg sezonu {sezonTxt(s.sezon)} — miejsce po kolejkach</Text>
                <Text style={st.maly}>{s.pozycjeSezonu.liga}</Text>
                <PrzebiegSezonu pozycje={s.pozycjeSezonu.miejsca} druzyn={s.pozycjeSezonu.druzyn} />
              </View>
            ) : null}

            {historia.length > 0 && (
              <View style={{ marginTop: 18 }}>
                <Text style={st.naglowek}>Pozycja w tabeli — sezon po sezonie</Text>
                {/* wykres słupkowy: im wyżej w tabeli i wyższa liga, tym wyższy słupek (szczebel × miejsce) */}
                <View style={{ flexDirection: "row", alignItems: "flex-end", height: 110, gap: 4, marginTop: 6, marginBottom: 4 }}>
                  {(s.historia ?? []).slice(-16).map((h, i) => {
                    const lvl = Math.max(0, s.ligi.findIndex((l) => l.nazwa === h.liga));
                    const ocena = Math.max(0.06, (s.ligi.length - lvl - (h.miejsce - 1) / 18) / s.ligi.length);
                    const kol = h.wynik === "awans" || h.wynik === "mistrz" ? K.zielony : h.wynik === "spadek" ? K.czerwony : K.akcent;
                    return (
                      <View key={i} style={{ flex: 1, alignItems: "center" }}>
                        <Text style={{ color: K.tekst, fontSize: 10 }}>{h.miejsce}.</Text>
                        <View style={{ width: "80%", height: 80 * ocena, backgroundColor: kol, borderRadius: 3 }} />
                        <Text style={{ color: K.szary, fontSize: 10 }}>{String(h.sezon).slice(2)}</Text>
                      </View>
                    );
                  })}
                </View>
                <Text style={[st.maly, { marginBottom: 8 }]}>Zielony — awans, czerwony — spadek. Wysokość słupka: szczebel ligi i miejsce w tabeli.</Text>
                <Text style={st.naglowek}>Historia sezonów</Text>
                {historia.map((h, i) => {
                  const w = WYNIK[h.wynik] ?? { t: h.wynik, k: K.tekst };
                  return (
                    <View key={i} style={{ paddingVertical: 7, borderTopWidth: 1, borderTopColor: K.linia }}>
                      <View style={[st.wiersz, { justifyContent: "space-between" }]}>
                        <Text style={[st.tekst, { fontSize: 14, flex: 1 }]} numberOfLines={1}>
                          <Text style={{ fontWeight: "800" }}>{h.sezon}</Text> · {h.liga} · {h.miejsce}. miejsce
                        </Text>
                        <Text style={{ color: w.k, fontWeight: "800", fontSize: 13 }}>{w.t}</Text>
                      </View>
                      {h.pozycje?.length ? <PrzebiegSezonu pozycje={h.pozycje} druzyn={h.druzyn ?? Math.max(...h.pozycje)} maly kolor={w.k} /> : null}
                      {h.puchar ? <Text style={[st.maly, { color: M.akcent }]}>🥇 Puchar {h.puchar === "glowny" ? "główny" : "regionalny"} zdobyty!</Text> : null}
                      {(h.wyroznienia ?? []).map((x, j) => <Text key={j} style={st.maly}>{x}</Text>)}
                    </View>
                  );
                })}
              </View>
            )}

            <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 16 }]} onPress={onClose}>
              <Text style={st.przyciskTekst}>Zamknij</Text>
            </Pressable>
    </ArkuszEkranu>
  );
}
