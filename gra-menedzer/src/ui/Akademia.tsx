import { useState } from "react";
import { PrzyjeciaAkademiiPanel, ZgodySeniorskiePanel } from "./przepisyKadrowe/PanelePrzepisow"; // punkt 43 (ocalone)
import { ArkuszEkranu } from "./ds/arkusz"; // P10: jeden arkusz ekranu (zakładki w jednym rzędzie nad treścią)
import { kwotaSkrot } from "./ds/ekrany";
import { Alert, Platform, Pressable, Text, View } from "react-native";
import { dec, zl } from "./format";
import { kosztAkademii, naborAkademii, poziomAkademii, rozbudujAkademie, wychowankowie } from "../engine/sezon";
import { LIMIT_JUNIOROW, promujJuniora, skladJun, wypozyczJuniora, zwolnijJuniora } from "../engine/juniorzy";
import { oknoOtwarte } from "../engine/sezon";
import { finalCljMlodszych, ligiCljKrajowe, mojPucharJun, mojaLigaJun, mojeWynikiJun, najblizszeMeczeJun, raportAkademii, tabelaJun, wPucharzeJun } from "../engine/ligaJuniorow";
import type { KatJun, StanGry } from "../engine/types";
import { SKROT_POZ } from "../data/pozycje";
import { ProfilZawodnika } from "./ProfilZawodnika";
import { K, KOLOR_POZ, st } from "./styl";
import { M, akcentA } from "./motyw";
import { OcenaOVR, PlakietkaPoz, PustyStan, WierszKarta } from "./komponenty";
import { TwarzZawodnika } from "./Twarz";
import { Ikona } from "./Ikona";
import { nazwaLigi } from "../data/nazwyLigOficjalne";
import { imieINazwisko } from "../engine/odmiana";
import { stanAkademii } from "../engine/akademia";
import { KartaWychowankaModal } from "./akademia/KartaWychowanka";
import { KartaMeczu, type MeczKarty, type WpisPrzebiegu } from "./mecz/KartaMeczu";
import { FinanseAkademiiWidok, KronikaAkademii, NaborAkademii, PrzegladAkademii, RocznikiAkademii, SzkolaIRodzice, WychowankowieAkademii } from "./akademia/Widoki";
import { komunikat } from "./okna";

// komunikaty w stylu gry (ui/okna) — bez systemowych okienek
type Widok = "akademia" | "roczniki" | "U19" | "U17" | "wychowankowie" | "nabor" | "szkola" | "finanse" | "kronika";

export function Akademia({ s, widoczny, onClose, odswiez }: { s: StanGry; widoczny: boolean; onClose: () => void; odswiez: () => void }) {
  const [widok, setWidok] = useState<Widok>("akademia");
  const [profil, setProfil] = useState<string | null>(null);
  const [karta, setKarta] = useState<string | null>(null);
  const klub = s.kluby[s.mojKlub];
  const poziom = poziomAkademii(klub);
  const nabor = naborAkademii(s);

  const rozbuduj = () => { const b = rozbudujAkademie(s); odswiez(); if (b) komunikat(b); };
  const WIDOKI: [Widok, string][] = [["akademia", "Przegląd"], ["roczniki", "Roczniki"], ["U19", "U-19"], ["U17", "U-17"], ["wychowankowie", "Wychowankowie"], ["nabor", "Nabór"], ["szkola", "Szkoła i rodzice"], ["finanse", "Finanse"], ["kronika", "Kronika"]];
  const sa = widoczny ? stanAkademii(s) : undefined;
  const p = sa ? { s, sa, odswiez, otworz: setKarta } : null;

  return (
    <ArkuszEkranu widoczny={widoczny} onZamknij={onClose} ikona="🎓" nadtytul={klub.nazwa} tytul="Akademia i juniorzy" podtytul={`Budżet klubu ${zl(klub.kasa)}`}
      // tablica akademii (ds/ekranyGry PasekLiczb): poziom, juniorzy U-19/U-17 względem limitu, budżet
      liczby={[
        { e: "Poziom", v: `${poziom}/5`, kolor: M.akcent },
        { e: "Juniorzy", v: `${(klub.juniorzy ?? []).length}/${LIMIT_JUNIOROW}` },
        { e: "U-19 / U-17", v: `${skladJun(s, s.mojKlub, "U19").length}/${skladJun(s, s.mojKlub, "U17").length}` },
        { e: "Budżet", v: kwotaSkrot(klub.kasa), kolor: klub.kasa < 0 ? K.czerwony : K.zielony },
      ]}
      // P10: dziewięć widoków w JEDNYM rzędzie zakładek (przewijany, pełne nazwy) zamiast trzech rzędów zawijanych chipów
      zakladki={{ opcje: WIDOKI, wartosc: widok, na: setWidok }} kolumny={false}
      nakladki={<>
      <KartaWychowankaModal s={s} id={karta} onClose={() => setKarta(null)} odswiez={odswiez} onProfil={(id) => { setKarta(null); setProfil(id); }} />
      <ProfilZawodnika s={s} zawodnikId={profil} onClose={() => setProfil(null)} odswiez={odswiez} />
      </>}>
            {widok === "akademia" ? (
              <>
                <AkademiaWidok s={s} poziom={poziom} nabor={nabor} kosztAk={kosztAkademii(s)} rozbuduj={rozbuduj} otworz={setKarta} />
                {p && <PrzegladAkademii {...p} />}
                <PrzyjeciaAkademiiPanel s={s} />{/* punkt 43: przyjęcia (zgoda rodziców, badania, karta) */}
                <ZgodySeniorskiePanel s={s} odswiez={odswiez} />{/* punkt 43: 14/15-latkowie w seniorach */}
              </>
            ) : widok === "U19" || widok === "U17" ? (
              <KategoriaWidok s={s} kat={widok} odswiez={odswiez} otworz={setKarta} />
            ) : !p ? null
              : widok === "roczniki" ? <RocznikiAkademii {...p} />
              : widok === "wychowankowie" ? <WychowankowieAkademii {...p} />
              : widok === "nabor" ? <NaborAkademii {...p} />
              : widok === "szkola" ? <SzkolaIRodzice {...p} />
              : widok === "finanse" ? <FinanseAkademiiWidok {...p} />
              : <KronikaAkademii {...p} />}
    </ArkuszEkranu>
  );
}


function AkademiaWidok({ s, poziom, nabor, kosztAk, rozbuduj, otworz }: any) {
  const mlodzi = wychowankowie(s);
  const klub = s.kluby[s.mojKlub];
  const ileJun = (klub.juniorzy ?? []).length;
  return (
    <>
      <View style={{ marginTop: 14 }}>
        <Text style={st.naglowek}>Poziom akademii</Text>
        <View style={[st.wiersz, { justifyContent: "space-between" }]}>
          <Text style={{ fontSize: 24, letterSpacing: 2 }}>{"★".repeat(poziom)}<Text style={{ color: K.linia }}>{"★".repeat(5 - poziom)}</Text></Text>
          <Text style={[st.tekst, { fontWeight: "800" }]}>{poziom}/5</Text>
        </View>
        {poziom < 5 ? (
          <Pressable style={[st.przyciskMaly, { marginTop: 8, alignItems: "center", borderColor: M.akcent }]} onPress={rozbuduj}>
            <Text style={[st.przyciskMalyTekst, { color: M.akcent }]}>Rozbuduj akademię — {zl(kosztAk)}</Text>
          </Pressable>
        ) : (
          <Text style={[st.maly, { marginTop: 8, color: K.zielony }]}>Najwyższy poziom — najlepsze warunki do szkolenia.</Text>
        )}
      </View>

      <View style={{ marginTop: 16 }}>
        <Text style={st.naglowek}>Akademia (U-19 / U-17) — {ileJun}/{LIMIT_JUNIOROW} miejsc{ileJun < LIMIT_JUNIOROW ? ` · wolne: ${LIMIT_JUNIOROW - ileJun}` : " · komplet"}</Text>
        <Text style={st.maly}>Adepci „z ulicy” dołączają w trakcie sezonu (lepsza akademia = częściej i zdolniejsi). Nabór rocznikowy zasila U-19/U-17 na starcie sezonu.</Text>
        <Text style={[st.maly, { marginTop: 4 }]}>Nabór rocznikowy: {nabor.minIlu}–{nabor.maxIlu} · potencjał do <Text style={{ fontWeight: "800" }}>{nabor.potencjalDo}</Text> · talent {nabor.szansaTalentu}%</Text>
      </View>

      <Text style={[st.naglowek, { marginTop: 16 }]}>Wychowankowie w pierwszym zespole (młodzieżowcy) — {mlodzi.length}</Text>
      {mlodzi.length === 0 ? (
        <PustyStan maly ikona="🎓" tytul="Brak U-21 w pierwszym zespole" podpowiedz="Powołuj juniorów do seniorów w zakładkach U-19/U-17." />
      ) : mlodzi.map((z: any) => {
        const roznica = z.potencjal - z.umiej; const znak = roznica >= 20 ? "gwiazda" : roznica >= 12 ? "wGore" : "";
        return (
          <WierszKarta key={z.id} onPress={() => otworz(z.id)}
            lewy={<TwarzZawodnika s={s} z={z} rozmiar={40} />}
            tytul={<>{imieINazwisko(z)}{znak ? <>{" "}<Ikona nazwa={znak} rozmiar={15} kolor={M.akcent} /></> : null}</>}
            meta={<><Text style={{ color: KOLOR_POZ[z.poz], fontWeight: "900" }}>{z.pozS ? SKROT_POZ[z.pozS as keyof typeof SKROT_POZ] : z.poz}</Text> · {z.wiek} lat{z.potencjal - z.umiej >= 12 ? ` · rośnie o ${Math.floor(z.potencjal - z.umiej)}` : ""}</>}
            prawy={<OcenaOVR v={z.umiej} rozmiar={36} podpis={`pot. ${Math.floor(z.potencjal)}`} />} />
        );
      })}
    </>
  );
}

function KategoriaWidok({ s, kat, odswiez, otworz }: { s: StanGry; kat: KatJun; odswiez: () => void; otworz: (id: string) => void }) {
  const sklad = skladJun(s, s.mojKlub, kat);
  const liga = mojaLigaJun(s, kat);
  const puchar = mojPucharJun(s, kat);
  const tab = liga ? tabelaJun(liga, s.kluby) : [];
  const wyniki = mojeWynikiJun(s, kat);
  const pelno = s.kluby[s.mojKlub].zawodnicy.length >= 26;
  const [kartaM, setKartaM] = useState<MeczKarty | null>(null); // karta meczu juniorów (relacja / zapowiedź)
  const nazwaJun = `${s.kluby[s.mojKlub].nazwa} ${kat === "U19" ? "U-19" : "U-17"}`;
  const kartaJun = (m: { rywal: string; dom: boolean; moje?: number; ich?: number; strzelcy?: string[]; najlepszy?: string; kolejka: number }): MeczKarty => {
    const rid = Object.values(s.kluby).find((k) => m.rywal.startsWith(k.nazwa) && k.id !== s.mojKlub)?.id;
    const przebieg: WpisPrzebiegu[] = (m.strzelcy ?? []).map((id) => ({ lewo: m.dom, t: `⚽ ${s.zawodnicy[id] ? imieINazwisko(s.zawodnicy[id]) : "?"}`, id }));
    if (m.najlepszy && s.zawodnicy[m.najlepszy]) przebieg.push({ lewo: m.dom, t: `⭐ ${imieINazwisko(s.zawodnicy[m.najlepszy])} — najlepszy w drużynie`, id: m.najlepszy });
    const gra = m.moje != null && m.ich != null;
    return { dom: m.dom ? `jun:${s.mojKlub}` : `jun:${rid ?? m.rywal}`, gosc: m.dom ? `jun:${rid ?? m.rywal}` : `jun:${s.mojKlub}`, nazwy: m.dom ? [nazwaJun, m.rywal] : [m.rywal, nazwaJun],
      wynikTekst: gra ? (m.dom ? `${m.moje}:${m.ich}` : `${m.ich}:${m.moje}`) : undefined, rozgrywki: liga ? nazwaLigi(liga.nazwa) : `Liga juniorów ${kat}`, opis: `${m.kolejka}. kolejka`, przebieg };
  };

  return (
    <>
      <Text style={[st.naglowek, { marginTop: 14 }]}>Skład {kat === "U19" ? "U-19 (juniorzy starsi)" : "U-17 (juniorzy młodsi)"} — {sklad.length}</Text>
      {sklad.length === 0 ? (
        <PustyStan maly ikona="🧒" tytul="Brak zawodników w tej kategorii" podpowiedz="Adepci dołączą z akademii (nabór na starcie sezonu)." />
      ) : sklad.map((z) => (
        <View key={z.id} style={[st.wiersz, { paddingVertical: 6, borderTopWidth: 1, borderTopColor: K.linia }]}>
          <Pressable onPress={() => otworz(z.id)} style={[st.wiersz, { flex: 1, minWidth: 0 }]}>
            <View style={{ marginRight: 8 }}><TwarzZawodnika s={s} z={z} rozmiar={36} /></View>
            <View style={{ marginRight: 8 }}><PlakietkaPoz poz={z.poz} etykieta={z.pozS ? SKROT_POZ[z.pozS as keyof typeof SKROT_POZ] : z.poz} maly /></View>
            <View style={{ flex: 1, minWidth: 0 }}>
              <Text style={[st.tekst, { fontSize: 14 }]} numberOfLines={1}>{z.imie} {z.nazwisko}{z.potencjal - z.umiej >= 18 ? " 🌟" : ""}</Text>
              <Text style={st.maly}>{z.wiek} l. · OVR {Math.floor(z.umiej)} / pot. {Math.floor(z.potencjal)} · #{[...sklad].sort((a, b) => b.potencjal - a.potencjal).findIndex((x) => x.id === z.id) + 1} w kategorii{z.jun && z.jun.sezon === s.sezon && z.jun.m ? ` · ${z.jun.m} m., ${z.jun.g} g.` : ""}</Text>
            </View>
          </Pressable>
          <View style={{ gap: 4 }}>
            <Pressable disabled={pelno} style={[st.przyciskMaly, { borderColor: pelno ? K.szary : K.zielony, opacity: pelno ? 0.5 : 1 }]}
              onPress={() => { const b = promujJuniora(s, z.id); odswiez(); if (b) komunikat(b); }}>
              <Text style={[st.przyciskMalyTekst, { color: pelno ? K.szary : K.zielony }]}>Powołaj ›</Text>
            </Pressable>
            {z.wiek >= 16 && oknoOtwarte(s) && (
              <Pressable style={[st.przyciskMaly, { borderColor: K.niebieski }]}
                onPress={() => { const b = wypozyczJuniora(s, z.id); odswiez(); if (b) komunikat(b); }}>
                <Text style={[st.przyciskMalyTekst, { color: K.niebieski }]}>Wypożycz</Text>
              </Pressable>
            )}
          </View>
        </View>
      ))}
      {pelno && sklad.length > 0 && <Text style={[st.maly, { marginTop: 6, color: M.akcent }]}>Kadra pierwszej drużyny pełna ({s.kluby[s.mojKlub].zawodnicy.length}/26) — zwolnij miejsce (sprzedaż, wypożyczenie, rozwiązanie umowy), żeby powołać juniora.</Text>}

      {(() => {
        const zSt = sklad.filter((z) => z.jun && z.jun.sezon === s.sezon && z.jun.kat === kat && z.jun.m > 0)
          .sort((a, b) => b.jun!.g - a.jun!.g || b.jun!.oc / b.jun!.m - a.jun!.oc / a.jun!.m);
        if (!zSt.length) return null;
        return (
          <>
            <Text style={[st.naglowek, { marginTop: 16 }]}>📊 Statystyki sezonu {kat}</Text>
            <View style={[st.wiersz, { paddingVertical: 3 }]}>
              <Text style={[st.maly, { flex: 1 }]}>Zawodnik</Text>
              {["M", "G", "A", "Śr.", "⭐"].map((h) => <Text key={h} style={[st.maly, { width: 34, textAlign: "center", fontWeight: "800" }]}>{h}</Text>)}
            </View>
            {zSt.map((z, i) => (
              <Pressable key={z.id} onPress={() => otworz(z.id)} style={[st.wiersz, { paddingVertical: 4, borderTopWidth: 1, borderTopColor: K.linia }]}>
                <Text style={[st.tekst, { flex: 1, fontSize: 13 }]} numberOfLines={1}>{i === 0 && z.jun!.g > 0 ? "👟 " : ""}{z.imie ? `${z.imie[0]}. ` : ""}{z.nazwisko}</Text>
                <Text style={[st.maly, { width: 34, textAlign: "center" }]}>{z.jun!.m}</Text>
                <Text style={[st.tekst, { width: 34, textAlign: "center", fontWeight: "800" }]}>{z.jun!.g}</Text>
                <Text style={[st.maly, { width: 34, textAlign: "center" }]}>{z.jun!.a}</Text>
                <Text style={[st.maly, { width: 34, textAlign: "center", color: z.jun!.oc / z.jun!.m >= 7 ? K.zielony : K.szary }]}>{dec(z.jun!.oc / z.jun!.m, 1)}</Text>
                <Text style={[st.maly, { width: 34, textAlign: "center", color: M.akcent }]}>{z.jun!.wyr || ""}</Text>
              </Pressable>
            ))}
            <Text style={[st.maly, { fontSize: 10.5 }]}>⭐ = ile razy talent kolejki. Dobre występy (ocena 7,5+) przyspieszają rozwój.</Text>
          </>
        );
      })()}

      {(() => {
        const mecze = (s.meczeJun ?? []).filter((m) => m.kat === kat && m.sezon === s.sezon).slice(0, 5);
        const nast = najblizszeMeczeJun(s, kat);
        return (
          <>
            {nast.length > 0 && <Text style={[st.naglowek, { marginTop: 16 }]}>📅 Najbliższe mecze</Text>}
            {nast.map((m) => <Pressable key={m.kolejka} onPress={() => setKartaM(kartaJun(m))} style={({ pressed }) => [st.wiersz, { minHeight: 32, opacity: pressed ? 0.6 : 1 }]}><Text style={[st.maly, { flex: 1 }]}>Kolejka {m.kolejka}: {m.dom ? "u siebie" : "wyjazd"} — {m.rywal}</Text><Text style={[st.maly, { color: M.akcent }]}>zapowiedź ›</Text></Pressable>)}
            {mecze.length > 0 && <Text style={[st.naglowek, { marginTop: 12 }]}>🧾 Ostatnie mecze</Text>}
            {mecze.map((m, i) => (
              <Pressable key={i} onPress={() => setKartaM(kartaJun(m))} style={({ pressed }) => ({ paddingVertical: 4, borderTopWidth: i ? 1 : 0, borderTopColor: K.linia, opacity: pressed ? 0.6 : 1 })}>
                <Text style={[st.tekst, { fontSize: 13.5, color: m.moje > m.ich ? K.zielony : m.moje < m.ich ? K.czerwony : K.tekst }]}>{m.moje}:{m.ich} {m.dom ? "vs" : "@"} {m.rywal} <Text style={[st.maly, { color: M.akcent }]}>›</Text></Text>
                <Text style={st.maly}>{m.strzelcy.length ? `⚽ ${m.strzelcy.map((id) => s.zawodnicy[id]?.nazwisko ?? "?").join(", ")}` : "bez goli"}{m.najlepszy && s.zawodnicy[m.najlepszy] ? ` · ⭐ ${s.zawodnicy[m.najlepszy].nazwisko}` : ""}</Text>
              </Pressable>
            ))}
            <KartaMeczu s={s} mecz={kartaM} onClose={() => setKartaM(null)} />
            <Text style={[st.naglowek, { marginTop: 14 }]}>📝 Raport trenera akademii</Text>
            {raportAkademii(s, kat).map((r) => <Pressable key={r.id} onPress={() => otworz(r.id)}><Text style={[st.maly, { paddingVertical: 2 }]}>• {r.tekst}</Text></Pressable>)}
          </>
        );
      })()}

      {liga && (
        <>
          <Text style={[st.naglowek, { marginTop: 16 }]}>{nazwaLigi(liga.nazwa)}</Text>
          <Text style={[st.maly, { marginBottom: 4 }]}>Ostatnie: {wyniki.length ? wyniki.map((w) => `${w.moje}:${w.ich}`).join("  ") : "—"}</Text>
          {tab.map((w, i) => {
            const moj = w.klubId === s.mojKlub;
            return (
              <View key={w.klubId} style={[st.wiersz, { paddingVertical: 3, backgroundColor: moj ? akcentA(0.12) : undefined, borderRadius: 6, paddingHorizontal: 4 }]}>
                <Text style={[st.maly, { width: 22, textAlign: "right" }]}>{i + 1}.</Text>
                <Text style={[st.tekst, { flex: 1, fontSize: 13, fontWeight: moj ? "800" : "400" }]} numberOfLines={1}> {s.kluby[w.klubId]?.nazwa ?? "?"}</Text>
                <Text style={[st.maly, { width: 42, textAlign: "center" }]}>{w.bz}:{w.bs}</Text>
                <Text style={[st.tekst, { width: 30, textAlign: "right", fontWeight: "800" }]}>{w.pkt}</Text>
              </View>
            );
          })}
        </>
      )}

      {ligiCljKrajowe(s, kat).filter((clj) => clj !== liga).map((clj) => { // 2.1.22/2.1.23 (P102, P107): CLJ U-19 i grupy CLJ U-17 — cała Polska
        return (
          <View key={clj.nazwa}>
            <Text style={[st.naglowek, { marginTop: 16 }]}>{clj.nazwa} — cała Polska</Text>
            {tabelaJun(clj, s.kluby).map((w, i) => (
              <View key={w.klubId} style={[st.wiersz, { paddingVertical: 3, paddingHorizontal: 4 }]}>
                <Text style={[st.maly, { width: 22, textAlign: "right" }]}>{i + 1}.</Text>
                <Text style={[st.tekst, { flex: 1, fontSize: 13 }]} numberOfLines={1}> {s.kluby[w.klubId]?.nazwa ?? "?"}</Text>
                <Text style={[st.maly, { width: 42, textAlign: "center" }]}>{w.bz}:{w.bs}</Text>
                <Text style={[st.tekst, { width: 30, textAlign: "right", fontWeight: "800" }]}>{w.pkt}</Text>
              </View>
            ))}
          </View>
        );
      })}
      {kat === "U17" && (() => { // 2.1.23 (P107): rozstrzygnięcia CLJ U-17 (dwumecz finałowy) i CLJ U-15 (runda finałowa) minionego sezonu
        const f = finalCljMlodszych(s); const n = (id?: string) => (id ? s.kluby[id]?.nazwa ?? "?" : "—");
        if (!f.u17 && !f.u15) return null;
        return (
          <>
            {f.u17 && <Text style={[st.maly, { marginTop: 12 }]}>Mistrz Polski U-17 (miniony sezon): {n(f.u17.mistrz)} — finał z {n(f.u17.wicemistrz)} ({f.u17.opis[0]}){f.u17.trzeci ? `, 3. miejsce: ${n(f.u17.trzeci)}` : ""}</Text>}
            {f.u15 && <Text style={[st.maly, { marginTop: 4 }]}>Mistrz Polski U-15 (miniony sezon): {n(f.u15.mistrz)} — finał z {n(f.u15.wicemistrz)} ({f.u15.opis[2]})</Text>}
          </>
        );
      })()}

      {puchar && (
        <>
          <Text style={[st.naglowek, { marginTop: 16 }]}>{puchar.nazwa}</Text>
          <Text style={st.tekst}>
            {puchar.zwyciezca
              ? (puchar.zwyciezca === s.mojKlub ? "🥇 Zdobyliście puchar!" : `Zdobywca: ${s.kluby[puchar.zwyciezca]?.nazwa ?? "?"}`)
              : wPucharzeJun(s, kat) ? `W grze — runda ${puchar.runda + 1} (${puchar.pary.length} par).` : "Odpadliście z pucharu."}
          </Text>
        </>
      )}
    </>
  );
}
