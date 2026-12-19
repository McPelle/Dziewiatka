// Osobowość i pochodzenie zawodnika (łatka 2.1.10) — JEDEN edytor dla kreatora kariery zawodnika (krok „Osobowość”)
// i „Stwórz zawodnika” menedżera (zakładka „Osobowość”), plus karty do profilu: osobowość i cel kariery (oba tryby).
// Dane i wpływy: engine/tozsamosc (README.md). Każda opcja działa w grze — opisy pod wyborem mówią, na co wpływa.
import { useMemo, useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";
import type { Pozycja, StanGry, Zawodnik } from "../../engine/types";
import {
  AGENCI, CELE, CHARAKTERY, CIESZYNKI, RODZINY, RYTUALY, SCIEZKI_KARIERY, STYLE, WPLYW_SCIEZKI, NAGRODY_ETAPU,
  klubyMlodziezowe, miastaWojewodztwa, wojewodztwaSwiata, pochodzenieZawodnika, postepCeluKariery, tozsamoscPelna, nazwaZ, stylDozwolony, WPLYW_STYLU,
  type IdCieszynki, type TozsamoscZawodnika,
} from "../../engine/tozsamosc";
import { Sekcja, WierszDanych } from "../komponenty";
import { CZCIONKA, K, st } from "../styl";
import { ODST } from "../ds/tokeny";

function Chip({ t, akt, on, wyl }: { t: string; akt: boolean; on: () => void; wyl?: boolean }) {
  return (
    <Pressable onPress={wyl ? undefined : on} accessibilityRole="button" accessibilityState={{ selected: akt, disabled: !!wyl }} accessibilityLabel={t}
      style={({ pressed }) => [st.chip, akt && st.chipAktywny, { paddingHorizontal: 11, opacity: wyl ? 0.4 : 1, transform: [{ scale: pressed ? 0.96 : 1 }] }]}>
      <Text style={[{ color: K.tekst, fontSize: 13, fontWeight: "700", fontFamily: CZCIONKA }, akt && st.chipTekstAktywny]}>{t}</Text>
    </Pressable>
  );
}
function Pole({ etykieta, children, opis }: { etykieta: string; children: React.ReactNode; opis?: string }) {
  return (
    <View style={{ marginTop: ODST.m }}>
      <Text style={{ color: K.szary, fontSize: 12, fontWeight: "800", letterSpacing: 1, textTransform: "uppercase", marginBottom: 6, fontFamily: CZCIONKA }}>{etykieta}</Text>
      <View style={{ flexDirection: "row", flexWrap: "wrap" }}>{children}</View>
      {opis ? <Text style={{ color: K.szary, fontSize: 12, marginTop: 4, fontFamily: CZCIONKA }}>{opis}</Text> : null}
    </View>
  );
}

/** Edytor osobowości i pochodzenia. `start` — typ startu kariery zawodnika (ścieżka startowa); brak = zawodnik menedżera.
 *  `poz` — pozycja (2.1.11: styl gry dopasowany do pozycji; domyślny styl z DNA wg pozycji). */
export function EdytorTozsamosci({ s, t, setT, miasto, setMiasto, wiek, start, wojDomyslne, ziarno, poz }: {
  s: StanGry; t: TozsamoscZawodnika; setT: (t: TozsamoscZawodnika) => void; miasto: string; setMiasto: (m: string) => void;
  wiek: number; start?: string; wojDomyslne?: string; ziarno: string; poz?: Pozycja;
}) {
  const pelna = tozsamoscPelna({ id: `kreator|${ziarno}`, tozsamosc: t, poz });
  const u = (p: Partial<TozsamoscZawodnika>) => setT({ ...t, ...p });
  const woj = t.woj ?? wojDomyslne ?? "";
  const woje = useMemo(() => wojewodztwaSwiata(s), [s]);
  const miasta = useMemo(() => (woj ? miastaWojewodztwa(s, woj) : []), [s, woj]);
  const [szukM, setSzukM] = useState(""); const [szukK, setSzukK] = useState("");
  const miastaW = (szukM.trim() ? miasta.filter((m) => m.toLowerCase().includes(szukM.trim().toLowerCase())) : miasta).slice(0, 18);
  const mlodz = useMemo(() => (woj ? klubyMlodziezowe(s, woj, miasto || undefined) : []), [s, woj, miasto]);
  const mlodzW = (szukK.trim() ? mlodz.filter((k) => `${k.nazwa} ${k.miasto}`.toLowerCase().includes(szukK.trim().toLowerCase())) : mlodz).slice(0, 12);
  const cz = t.cieszynki ?? [];
  const przelacz = (id: IdCieszynki) => {
    const n = cz.includes(id) ? cz.filter((x) => x !== id) : cz.length >= 4 ? cz : [...cz, id];
    u({ cieszynki: n, ulubiona: t.ulubiona && n.includes(t.ulubiona) ? t.ulubiona : n[0] });
  };
  const ch = CHARAKTERY.find((x) => x.id === pelna.charakter)!;
  const sc = SCIEZKI_KARIERY.find((x) => x.id === (t.sciezka ?? "akademia"))!;
  const cel = CELE.find((x) => x.id === pelna.cel)!;
  const sciezkaDozw = (id: string) => id === "akademia" || (start == null ? true : wiek >= WPLYW_SCIEZKI[id as keyof typeof WPLYW_SCIEZKI].wiekMin && (id !== "poznyTalent" || start === "amator") && (id !== "powrotZZagranicy" || start !== "akademiaU17"));
  return (
    <View style={st.karta}>
      <Pole etykieta="Charakter" opis={`${ch.opis}. W grze: ${ch.wplyw}.`}>
        {CHARAKTERY.map((x) => <Chip key={x.id} t={`${x.ikona} ${x.nazwa}`} akt={pelna.charakter === x.id} on={() => u({ charakter: x.id })} />)}
      </Pole>
      <Pole etykieta={`Cieszynki (${cz.length}/4)`} opis={cz.length ? `Ulubiona — na ważne gole: ${nazwaZ(CIESZYNKI, t.ulubiona ?? cz[0])}. Dotknij ★, żeby zmienić. Zobaczysz je w relacjach meczów (w meczu 3D — wkrótce).` : "Wybierz od 1 do 4 — pojawią się w relacjach po Twoich golach."}>
        {CIESZYNKI.map((x) => <Chip key={x.id} t={`${cz.includes(x.id) ? "✓ " : ""}${x.nazwa}`} akt={cz.includes(x.id)} on={() => przelacz(x.id)} wyl={!cz.includes(x.id) && cz.length >= 4} />)}
      </Pole>
      {cz.length > 1 ? (
        <Pole etykieta="Ulubiona cieszynka">
          {cz.map((id) => <Chip key={id} t={`${(t.ulubiona ?? cz[0]) === id ? "★" : "☆"} ${nazwaZ(CIESZYNKI, id)}`} akt={(t.ulubiona ?? cz[0]) === id} on={() => u({ ulubiona: id })} />)}
        </Pole>
      ) : null}
      <Pole etykieta="Województwo pochodzenia" opis="Kibice klubów z Twojego regionu lubią swoich: wyższa popularność, a transfer do klubu z domu to „powrót do domu”.">
        {woje.map((w) => <Chip key={w} t={w} akt={woj === w} on={() => { u({ woj: w, klubMlodziezowyId: undefined }); setMiasto(""); }} />)}
      </Pole>
      {woj ? (<>
        <Pole etykieta="Miasto" opis={miasto ? `Pochodzenie: ${miasto} (${woj}).` : "Miasta z klubami w świecie gry."}>
          {miasta.length > 18 ? <TextInput value={szukM} onChangeText={setSzukM} placeholder="Szukaj miasta" placeholderTextColor={K.szary} style={[st.input, { width: "100%", marginBottom: 6 }]} accessibilityLabel="Szukaj miasta" /> : null}
          {miastaW.map((m) => <Chip key={m} t={m} akt={miasto === m} on={() => setMiasto(m)} />)}
        </Pole>
        <Pole etykieta="Klub młodzieżowy" opis={t.klubMlodziezowyId ? `Pierwsze kroki: ${s.kluby[t.klubMlodziezowyId]?.nazwa ?? "—"} — kibice tego klubu zawsze będą Cię witać jak swojego.` : "Kluby niższych lig (III liga i niżej) z wybranego województwa."}>
          {mlodz.length > 12 ? <TextInput value={szukK} onChangeText={setSzukK} placeholder="Szukaj klubu" placeholderTextColor={K.szary} style={[st.input, { width: "100%", marginBottom: 6 }]} accessibilityLabel="Szukaj klubu młodzieżowego" /> : null}
          <Chip t="— brak —" akt={!t.klubMlodziezowyId} on={() => u({ klubMlodziezowyId: undefined })} />
          {mlodzW.map((k) => <Chip key={k.klubId} t={k.nazwa} akt={t.klubMlodziezowyId === k.klubId} on={() => u({ klubMlodziezowyId: k.klubId })} />)}
        </Pole>
      </>) : null}
      {start != null ? (
        <Pole etykieta="Ścieżka startowa" opis={`${sc.opis}${sc.id !== "akademia" ? ` · poziom startowy ${WPLYW_SCIEZKI[sc.id].ovr > 0 ? "+" : ""}${String(WPLYW_SCIEZKI[sc.id].ovr).replace(".", ",")}, potencjał ${WPLYW_SCIEZKI[sc.id].potencjal > 0 ? "+" : ""}${WPLYW_SCIEZKI[sc.id].potencjal}` : ""}.`}>
          {SCIEZKI_KARIERY.map((x) => <Chip key={x.id} t={`${x.ikona} ${x.nazwa}`} akt={(t.sciezka ?? "akademia") === x.id} on={() => u({ sciezka: x.id })} wyl={!sciezkaDozw(x.id)} />)}
        </Pole>
      ) : null}
      <Pole etykieta="Agent" opis={AGENCI.find((x) => x.id === pelna.agent)!.opis + " — działa, gdy podpiszesz umowę z agentem."}>
        {AGENCI.map((x) => <Chip key={x.id} t={`${x.ikona} ${x.nazwa}`} akt={pelna.agent === x.id} on={() => u({ agent: x.id })} />)}
      </Pole>
      <Pole etykieta="Rodzina" opis={RODZINY.find((x) => x.id === pelna.rodzina)!.opis + " (zakładka „Życie”)."}>
        {RODZINY.map((x) => <Chip key={x.id} t={`${x.ikona} ${x.nazwa}`} akt={pelna.rodzina === x.id} on={() => u({ rodzina: x.id })} />)}
      </Pole>
      <Pole etykieta="Cel kariery" opis={`${cel.opis}: ${cel.etapy.map((e) => e.tekst).join(" → ")}. Za każdy etap: morale, popularność i lepsze oferty sponsorów.`}>
        {CELE.map((x) => <Chip key={x.id} t={`${x.ikona} ${x.nazwa}`} akt={pelna.cel === x.id} on={() => u({ cel: x.id })} />)}
      </Pole>
      <Pole etykieta="Rytuał przedmeczowy" opis={`${RYTUALY.find((x) => x.id === pelna.rytual)!.dzien} W grze: relacja z tunelu przed meczem, raport dnia meczowego, gest przy wyjściu na murawę w meczu 3D i odrobina spokoju w ważnych momentach (opanowanie +${RYTUALY.find((x) => x.id === pelna.rytual)!.opan}).`}>
        {RYTUALY.map((x) => <Chip key={x.id} t={`${x.ikona} ${x.nazwa}`} akt={pelna.rytual === x.id} on={() => u({ rytual: x.id })} />)}
      </Pole>
      {(() => { const sx = STYLE.find((x) => x.id === pelna.styl)!; const zly = !stylDozwolony(sx.id, poz); const w = WPLYW_STYLU[sx.id];
        return (
          <Pole etykieta="Styl gry" opis={zly ? `„${sx.nazwa}” nie pasuje do tej pozycji — wybierz inny styl.` : `${sx.opis}. W meczu: ${sx.wplyw}${sx.id !== "klasyczny" && w.zmeczenie !== 1 ? ` (zmęczenie ×${String(w.zmeczenie).replace(".", ",")})` : ""}.`}>
            {STYLE.map((x) => <Chip key={x.id} t={`${x.ikona} ${x.nazwa}`} akt={pelna.styl === x.id} on={() => u({ styl: x.id })} wyl={!stylDozwolony(x.id, poz) && pelna.styl !== x.id} />)}
          </Pole>
        ); })()}
    </View>
  );
}

/** Karta „Osobowość i pochodzenie” w profilu (oba tryby; generowani zawodnicy — z DNA). */
export function KartaOsobowosci({ s, z, styl }: { s: StanGry; z: Zawodnik; styl?: object }) {
  const p = tozsamoscPelna(z); const po = pochodzenieZawodnika(s, z);
  const ch = CHARAKTERY.find((x) => x.id === p.charakter)!;
  return (
    <Sekcja tytul="Osobowość i pochodzenie" ikona="🧭" styl={styl ?? { marginHorizontal: 0, marginTop: 14 }}>
      <WierszDanych pierwszy etyk="Charakter" wart={`${ch.ikona} ${ch.nazwa}`} />
      {po.miasto || po.woj ? <WierszDanych etyk="Pochodzenie" wart={[po.miasto, po.woj].filter(Boolean).join(", ")} /> : null}
      {po.klubMlodziezowy ? <WierszDanych etyk="Klub młodzieżowy" wart={po.klubMlodziezowy} /> : null}
      <WierszDanych etyk="Droga do piłki" wart={nazwaZ(SCIEZKI_KARIERY, p.sciezka)} />
      <WierszDanych etyk="Typ agenta" wart={nazwaZ(AGENCI, p.agent)} />
      <WierszDanych etyk="Rodzina" wart={nazwaZ(RODZINY, p.rodzina)} />
      <WierszDanych etyk="Cieszynki" wart={p.cieszynki.map((c) => `${c === p.ulubiona ? "★ " : ""}${nazwaZ(CIESZYNKI, c)}`).join(" · ")} />
      <WierszDanych etyk="Rytuał przedmeczowy" wart={`${RYTUALY.find((x) => x.id === p.rytual)?.ikona ?? ""} ${nazwaZ(RYTUALY, p.rytual)}`} />
      {(() => { const sx = STYLE.find((x) => x.id === p.styl); const ok = !!sx && stylDozwolony(sx.id, z.poz);
        return (<>
          <WierszDanych etyk="Styl gry" wart={sx ? `${sx.ikona} ${sx.nazwa}${ok ? "" : " (poza pozycją — gra klasycznie)"}` : "—"} />
          {sx && ok && sx.id !== "klasyczny" ? <Text style={[st.maly, { marginTop: 2 }]}>W meczu: {sx.wplyw}.</Text> : null}
        </>); })()}
    </Sekcja>
  );
}

/** Karta celu kariery: etapy, postęp i nagrody (profil, „Więcej” kariery zawodnika). */
export function KartaCeluKariery({ s, z, styl }: { s: StanGry; z: Zawodnik; styl?: object }) {
  const c = postepCeluKariery(s, z);
  return (
    <Sekcja tytul={`Cel kariery: ${c.nazwa}`} ikona={c.ikona} styl={styl ?? { marginHorizontal: 0, marginTop: 14 }}
      prawy={<Text style={{ color: K.szary, fontSize: 12, fontFamily: CZCIONKA }}>{c.ukonczone}/{c.etapy.length}</Text>}>
      <View style={{ height: 8, backgroundColor: K.linia, borderRadius: 4, marginVertical: 6 }}>
        <View style={{ width: `${Math.max(3, (c.ukonczone / c.etapy.length) * 100)}%`, height: 8, borderRadius: 4, backgroundColor: c.ukonczone === c.etapy.length ? K.zielony : K.akcent }} />
      </View>
      {c.etapy.map((e, i) => (
        <View key={e.id} style={{ flexDirection: "row", gap: 10, paddingVertical: 6, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia }}>
          <Text style={{ fontSize: 16, width: 22, color: e.ok ? K.zielony : K.szary }}>{e.ok ? "✓" : `${i + 1}.`}</Text>
          <View style={{ flex: 1 }}>
            <Text style={{ color: e.ok ? K.tekst : K.szary, fontSize: 14, fontWeight: "800", fontFamily: CZCIONKA }}>{e.tekst}</Text>
            <Text style={{ color: K.szary, fontSize: 12, fontFamily: CZCIONKA }}>Nagroda: morale +{NAGRODY_ETAPU[i].morale}, popularność +{NAGRODY_ETAPU[i].pop}, sponsorzy +{NAGRODY_ETAPU[i].sponsor}%</Text>
          </View>
        </View>
      ))}
      {c.bonusSponsor ? <Text style={[st.maly, { marginTop: 6 }]}>Premia do ofert sponsorskich z celu: +{c.bonusSponsor}%</Text> : null}
    </Sekcja>
  );
}

/** Dane do zapisu: wybory gracza + to, co edytor pokazał jako domyślne (z DNA kreatora) — zapisany zawodnik ma dokładnie to, co widział gracz. */
export function tozsamoscZEdytora(t: TozsamoscZawodnika, ziarno: string, wojDomyslne?: string, poz?: Pozycja): TozsamoscZawodnika {
  const p = tozsamoscPelna({ id: `kreator|${ziarno}`, tozsamosc: t, poz });
  return { ...p, sciezka: t.sciezka ?? "akademia", ...t, cieszynki: p.cieszynki, ulubiona: p.ulubiona, ...((t.woj ?? wojDomyslne) ? { woj: t.woj ?? wojDomyslne } : {}) };
}
