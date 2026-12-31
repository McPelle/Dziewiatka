import { useMemo, useState } from "react";
import { Platform, Pressable, Text, View } from "react-native";
import { aktywniSponsorzy, producentStrojow } from "../engine/sezon";
import type { Klub, StanGry, Zawodnik } from "../engine/types";
import { Herb, uriHerbu } from "./Herb";
import { webglDostepny } from "./leniwe/stroj3d";
import { sponsorzyStroju, type SponsorzyStroju } from "./sponsorzyStroju";
import { LogoMarki } from "./LogoMarki";
import { K, st, web } from "./styl";

import { kity, kompletRoli, type Kit } from "./strojeDane";
import { naszywkaLigi, StrojSvg, StrojSvgPlaski } from "./StrojSvg";
import { NAZWA_WARIANTU_GETROW, type WariantGetrow } from "../engine/kompletMeczowy";
import type { Komplet360 } from "./stroj360/Stroj360";
import { strojMeczu } from "./naszywkiObraz";
import { NAZWA_MIEJSCA } from "../engine/generatorReklamStroju";
import type { EdycjaProjektu, NaszywkiProjektu, OpaskiProjektu } from "./three/wzorStroju";
import { katalogEdycji, nazwiskoNaKoszulce, numerNaSpodenkach } from "../engine/generatorBrandinguLig/edycje";
import { fairPlay } from "../engine/generatorBrandinguLig/smaczki";
import { napisNaKoszulce } from "../engine/napisKoszulki"; // łatka 1.12: napis wybrany przez zawodnika (nazwisko / imię / pseudonim / własny)
import { dataGry } from "../engine/extranet";
import { jestDerby } from "../engine/derby";
import { rozgrywkiKlubu } from "../engine/generatorNaszywek";
import type { Rozgrywki360 } from "./stroj360/typy";
import { NAZWY_WARIANTOW, WARIANT_OPASKI, type WariantOpaski } from "./three/opaskaZnaki";
import { StrojObraz3D } from "./obraz3d/StrojObraz3D";
import { strojZawodnikaTeraz } from "./strojOsoby";

export { uriHerbu };
export { kity };

/** Komplet (grafika SVG: koszulka z rękawami i kołnierzem, spodenki, getry) z naszywką ligi, herbem, producentem i sponsorem. */
function Koszulka({ kit, klub, sponsor, producent, skrot, numer, nazwisko, tyl, bramkarz, sponsorzy, naszywki, edycja, opaski, podpis, rozgrywki, rozgrywkiStart }: { kit: Kit; klub: Klub; sponsor?: string; producent?: string; skrot: string; numer?: number; nazwisko?: string; tyl?: boolean; bramkarz?: boolean; sponsorzy?: SponsorzyStroju; naszywki?: NaszywkiProjektu; edycja?: EdycjaProjektu; opaski?: OpaskiProjektu; podpis?: string; rozgrywki?: Rozgrywki360[]; rozgrywkiStart?: number }) {
  const W = 92, k = W / 100;
  const w3d = Platform.OS === "web" && webglDostepny(); // stroje 3D: herb i producent są nadrukiem na tkaninie
  return (
    <View style={{ alignItems: "center", width: W + 8, marginBottom: 12 }}>
      <View style={{ width: W, height: W * 1.5 }}>
        <StrojSvg kit={kit} szer={W} bramkarz={bramkarz} tyl={tyl} numer={tyl ? (numer && numer > 0 ? numer : bramkarz ? 1 : 10) : undefined}
          nazwisko={tyl ? nazwisko : undefined} sponsor={tyl ? undefined : sponsor ?? skrot} naszywka={naszywkaLigi(klub.poziom)}
          sponsorzy={sponsorzy} naszywki={naszywki} herb={uriHerbu(klub)} edycja={edycja} opaski={opaski} podglad360={{ tytul: `${klub.nazwa} — ${podpis ?? kit.nazwa}`, rozgrywki, rozgrywkiStart }} />
        {!tyl && !w3d && (
          <>
            {/* herb klubu na lewej piersi zawodnika (na rysunku po prawej), logo producenta po drugiej stronie — naszyte/nadrukowane:
                bez tła i poświaty, tylko cienki cień haftu; lekko przygaszone jak nadruk na tkaninie */}
            <View style={{ position: "absolute", top: 13.5 * k, left: 57 * k, opacity: 0.96, ...web({ filter: "drop-shadow(0 0.5px 0.4px rgba(0,0,0,0.4)) saturate(0.92)" }) }}><Herb klub={klub} rozmiar={14} bezPoswiaty /></View>
            {producent ? <View style={{ position: "absolute", top: 15 * k, left: 31 * k, opacity: 0.9 }}><LogoMarki nazwa={producent} rozmiar={12} /></View> : null}
          </>
        )}
      </View>
      <Text style={[st.maly, { fontSize: 11, marginTop: 4, fontWeight: "700", textAlign: "center" }]}>{podpis ?? kit.nazwa}</Text>
    </View>
  );
}

/** Koszulka konkretnego zawodnika — strój domowy klubu z jego numerem i nazwiskiem. */
export function StrojZawodnika({ s, klub, numer, nazwisko, bramkarz }: { s: StanGry; klub: Klub; numer?: number; nazwisko?: string; bramkarz?: boolean }) {
  const k = kity(klub);
  // podgląd 360° wprost w profilu: ta sama postać co w meczu (twarz, karnacja i sylwetka z DNA), komplety zawodnika (bramkarz — bramkarskie)
  const z = (klub.zawodnicy ?? []).map((id) => s.zawodnicy[id]).find((x) => x && x.nazwisko === nazwisko && (x.numer ?? 0) === (numer ?? 0));
  const sez = `${s.sezon}/${String(s.sezon + 1).slice(2)}`;
  const komplety: Komplet360[] = (bramkarz ? k.bramkarz : k.pole).map((kt) => ({ etykieta: /\d{4}/.test(kt.nazwa) ? kt.nazwa : `${kt.nazwa.replace(/^BR\s*/, "Bramkarski ")} ${sez}`, kit: kt, bramkarz }));
  const smZ = strojMeczu(s, null, klub.id, { bezEdycji: true }); // nazwisko na plecach wg szczebla (ligi ZPN — często same numery)
  // obraz z 3D (ta sama postać, cienie, tkanina) zamiast żywej sceny w profilu — obrót palcem w oknie 360° po dotknięciu
  return <StrojObraz3D komplety={komplety} kompakt szer={104} wys={156} numer={numer || undefined} nazwisko={nazwisko && smZ.nadruki.nazwiska ? (z ? napisNaKoszulce(z, { poziom: klub.poziom, zawszeNapis: true }) : nazwiskoNaKoszulce(nazwisko)) : undefined} herb={uriHerbu(klub)}
    sponsorzy={sponsorzyStroju(s, klub)} naszywki={smZ.projekt} zawodnik={z} poziom={klub.poziom} tytul={`${nazwisko ?? ""} — stroje ${klub.nazwa} ${sez}`} />;
}

/** PK85: junior akademii i zawodnik bez klubu też mają w profilu strój do obracania — ten sam co na portrecie (strojOsoby): akademia klubu bez numeru i nazwiska albo losowy neutralny strój treningowy. */
export function StrojBezNumeru({ s, z }: { s: StanGry; z: Zawodnik }) {
  const o = strojZawodnikaTeraz(s, z.klubId ? z : { ...z, wiek: Math.min(z.wiek, 34) }); // weteran na portrecie jest w cywilnym — tu zawsze strój piłkarski
  return <StrojObraz3D komplety={[{ etykieta: o.rodzaj === "akademia" ? "Akademia" : "Treningowy", kit: o.kit, numer: 0, bramkarz: z.poz === "BR" }]} kompakt szer={104} wys={156} sponsorzy={o.sponsor ? { piers: o.sponsor } as SponsorzyStroju : undefined}
    herb={o.klubStroju ? uriHerbu(o.klubStroju) : undefined} zawodnik={z} poziom={o.klubStroju?.poziom} tytul={`${z.nazwisko} — ${o.opis}`} />;
}

/** Zawodnicy klubu do zdjęć strojów: kapitan (albo „dziesiątka”, albo pierwszy z pola) i pierwszy bramkarz (najlepiej z „jedynką”). */
function modeleStrojow(s: StanGry, klub: Klub): { pole: Zawodnik | null; bramkarz: Zawodnik | null } {
  const kadra = (klub.zawodnicy ?? []).map((id) => s.zawodnicy[id]).filter(Boolean) as Zawodnik[];
  const kapId = klub.id === s.mojKlub ? s.kapitan : s.kapitanowie?.[klub.id]?.[0];
  const pole = kadra.filter((z) => z.poz !== "BR"), br = kadra.filter((z) => z.poz === "BR");
  return {
    pole: pole.find((z) => z.id === kapId) ?? pole.find((z) => z.numer === 10) ?? pole[0] ?? null,
    bramkarz: br.find((z) => z.numer === 1) ?? br[0] ?? null,
  };
}

/** Opis zestawu naszywek do podpisu (nazwy naszywek albo udokumentowany brak). */
const opisNaszywek = (sm: ReturnType<typeof strojMeczu>) => `${sm.naszywki.rozgrywki.nazwa}: ${sm.naszywki.naszywki.length ? sm.naszywki.naszywki.map((n) => n.nazwa).join(" · ") : sm.naszywki.brak ?? "bez naszywek"}`;

export function Stroje({ s, klub, odswiez }: { s: StanGry; klub: Klub; /** zapis wyboru (tylko własny klub) — bez niego wykończenia opaski nie można zmienić */ odswiez?: () => void }) {
  const kit = kity(klub);
  const dom = kompletRoli(kit, "dom"); // kapitan, żałoba, edycje specjalne i naszywki — zawsze na komplecie domowym
  const moj = klub.id === s.mojKlub;
  // rozgrywki klubu (chipy): liga, Puchar Polski (centralny / ZPN), Superpuchar, LM (eliminacje / faza ligowa), LE, LK, sparing —
  // naszywki i reklamy wg regulaminu wybranych rozgrywek, przełączane na żywo w miniaturach, w podglądzie 360° i w oknie 360°
  const lista = useMemo(() => rozgrywkiKlubu(s, klub.id), [klub.id, klub.poziom]); // eslint-disable-line react-hooks/exhaustive-deps
  const [wybor, setWybor] = useState(0);
  const iw = Math.min(wybor, lista.length - 1);
  const sponsorGlowny = moj ? aktywniSponsorzy(s).find((sp) => sp.typ === "glowny")?.nazwa : undefined;
  const producent = moj ? producentStrojow(s) : undefined;
  let dzis: Date | undefined; try { dzis = dataGry(s); } catch { dzis = undefined; }
  const warianty = useMemo(() => lista.map((r) => strojMeczu(s, r.mecz, klub.id, { data: dzis, kit: dom, bezEdycji: true })), [lista, s.sezon, dzis?.getTime(), klub.opaskaWariant]); // eslint-disable-line react-hooks/exhaustive-deps
  const rozgrywki360: Rozgrywki360[] = useMemo(() => warianty.map((w, i) => ({ etykieta: lista[i].etykieta, naszywki: w.projekt, sponsorzy: w.reklamy.naKoszulce, opis: opisNaszywek(w) })), [warianty, lista]);
  const wersja = lista[iw]?.klucz;
  const sm = warianty[iw];
  // derby klubu (pierwszy rywal z ligi, z którym gra derby) — do katalogu edycji specjalnych
  let derbyN: string | null = null;
  try { const lg = s.ligi.find((l) => l.kluby.includes(klub.id)); for (const r of lg?.kluby ?? []) { if (r === klub.id) continue; const d = jestDerby(s, klub.id, r); if (d) { derbyN = d; break; } } } catch { derbyN = null; }
  const katalog = sm.naszywki.wersja === "uefa" || wersja === "sparing" ? [] : katalogEdycji(s, sm.naszywki.rozgrywki, klub.id, { barwy: [dom.baza, dom.dodatek], wzor: dom.wzorSvg ?? dom.wzor, derby: derbyN });
  const fp = fairPlay(sm.naszywki.rozgrywki), ns = numerNaSpodenkach(sm.naszywki.rozgrywki);
  const sponzy: SponsorzyStroju = sm.reklamy.naKoszulce;
  const modele = useMemo(() => modeleStrojow(s, klub), [klub.id, klub.zawodnicy?.length, s.kapitan]); // eslint-disable-line react-hooks/exhaustive-deps
  const rzad = (kits: typeof kit.pole, bramkarz?: boolean) => (
    <View style={[st.wiersz, { flexWrap: "wrap", justifyContent: "space-around" }]}>
      {kits.map((kt) => (
        <Koszulka key={kt.nazwa} kit={kt} klub={klub} sponsor={sponzy.piers ?? sponsorGlowny} producent={producent} skrot={klub.skrot.replace(/\d+$/, "")} bramkarz={bramkarz} sponsorzy={sponzy} naszywki={sm.projekt} rozgrywki={rozgrywki360} rozgrywkiStart={iw} />
      ))}
    </View>
  );
  return (
    <View>
      <Text style={[st.maly, { marginTop: 4, fontWeight: "700" }]}>Rozgrywki — naszywki i reklamy wg regulaminu:</Text>
      <View style={[st.wiersz, { gap: 6, marginTop: 4, flexWrap: "wrap" }]}>
        {lista.map((r, i) => (
          <Pressable key={r.klucz} onPress={() => setWybor(i)} accessibilityRole="button" accessibilityState={{ selected: i === iw }} style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 12, borderRadius: 22, borderWidth: 1, borderColor: i === iw ? K.akcent : K.liniaMocna, backgroundColor: i === iw ? K.akcent + "33" : "transparent" }}>
            <Text style={[st.maly, { fontWeight: "700" }]}>{r.etykieta}</Text>
          </Pressable>
        ))}
      </View>
      <Text style={[st.maly, { marginTop: 4 }]}>{opisNaszywek(sm)}</Text>
      <Text style={[st.naglowek, { marginTop: 6 }]}>Strój 360°</Text>
      {/* obraz z 3D: prawdziwi zawodnicy klubu (twarz i sylwetka z DNA) w strojach — raz wyrenderowany, potem zwykła grafika;
          dotknięcie: okno 360° (obrót palcem) */}
      <StrojObraz3D komplety={[...kit.pole.map((kt) => ({ etykieta: kt.nazwa, kit: kt, numer: modele.pole?.numer || 10 })), ...kit.bramkarz.map((kt) => ({ etykieta: kt.nazwa, kit: kt, bramkarz: true, numer: modele.bramkarz?.numer || 1 }))]}
        modele={modele} szer={320} wys={420} herb={uriHerbu(klub)} sponsorzy={sponzy} naszywki={sm.projekt} osoba={`manekin:${klub.id}`} poziom={klub.poziom} tytul={`${klub.nazwa} — stroje ${s.sezon}/${String(s.sezon + 1).slice(2)}`} style={{ alignSelf: "stretch", width: "100%" }} />
      <Text style={[st.naglowek, { marginTop: 8 }]}>Stroje zawodnika</Text>
      {rzad(kit.pole)}
      <Text style={[st.naglowek, { marginTop: 8 }]}>Stroje bramkarza</Text>
      {rzad(kit.bramkarz, true)}
      <Text style={[st.naglowek, { marginTop: 8 }]}>Kapitan i żałoba</Text>
      <View style={[st.wiersz, { flexWrap: "wrap", justifyContent: "space-around" }]}>
        <Koszulka kit={dom} klub={klub} producent={producent} skrot={klub.skrot.replace(/\d+$/, "")} sponsorzy={sponzy} naszywki={sm.projekt} opaski={sm.opaski(true)} podpis="Opaska kapitana" key={klub.opaskaWariant ?? "A"} />
        <Koszulka kit={dom} klub={klub} producent={producent} skrot={klub.skrot.replace(/\d+$/, "")} sponsorzy={sponzy} naszywki={sm.projekt} opaski={{ zaloba: true }} podpis="Czarna opaska (żałoba)" />
      </View>
      {moj && odswiez && !s.karieraZawodnika ? ( // 2.2.0: wykończenie opaski klubu — barwy, herb i znak rozgrywek zostają te same
        <View style={[st.wiersz, { gap: 6, marginTop: 4, flexWrap: "wrap", justifyContent: "center" }]}>
          {(Object.keys(NAZWY_WARIANTOW) as WariantOpaski[]).map((w) => { const ten = (klub.opaskaWariant ?? WARIANT_OPASKI) === w;
            return (
              <Pressable key={w} onPress={() => { klub.opaskaWariant = w; odswiez(); }} accessibilityRole="button" accessibilityState={{ selected: ten }} accessibilityLabel={`Opaska: ${NAZWY_WARIANTOW[w]}`}
                style={{ minHeight: 44, justifyContent: "center", paddingHorizontal: 12, borderRadius: 22, borderWidth: ten ? 2 : 1, borderColor: ten ? K.akcent : "rgba(255,255,255,0.25)" }}>
                <Text style={[st.maly, { fontWeight: "700" }]}>{NAZWY_WARIANTOW[w]}</Text>
              </Pressable>
            ); })}
        </View>
      ) : null}
      <Text style={[st.maly, { marginTop: 2 }]}>Kapitan: {sm.kapitan.opis}. Żałoba: czarne opaski całej drużyny i minuta ciszy (pamięć zmarłego) — znak żałoby, nie hasło; na opaskach i strojach żadnych haseł politycznych ani światopoglądowych (przepisy gry).</Text>
      <Text style={[st.maly, { marginTop: 2 }]}>Numer na spodenkach: {ns.nogawka === "prawa" ? "przód prawej nogawki" : "przód, dowolna nogawka"}, {ns.wysCm[0]}–{ns.wysCm[1]} cm{ns.obowiazkowy ? "" : " (w ligach ZPN — zwyczaj, nie obowiązek)"}; nazwisko wielkimi literami z polskimi znakami (np. {nazwiskoNaKoszulce("Żółkiewski")}). Fair Play: {fp.opis}.</Text>
      {katalog.length > 0 && (
        <>
          <Text style={[st.naglowek, { marginTop: 8 }]}>Edycje specjalne {s.sezon}/{String(s.sezon + 1).slice(2)}</Text>
          <View style={[st.wiersz, { flexWrap: "wrap", justifyContent: "space-around" }]}>
            {katalog.map(({ edycja }) => (
              <Koszulka key={edycja.rodzaj} kit={dom} klub={klub} producent={producent} skrot={klub.skrot.replace(/\d+$/, "")}
                sponsorzy={sponzy} naszywki={sm.projekt} edycja={edycja.projekt as EdycjaProjektu} podpis={edycja.nazwa} tyl={!!edycja.projekt.napisKark && !edycja.projekt.herbJubileuszowy && !edycja.projekt.piersCharytatywna} numer={10} />
            ))}
          </View>
          {katalog.map(({ edycja, kiedy }) => (
            <Text key={edycja.rodzaj} style={[st.maly, { marginTop: 2 }]}>• {edycja.nazwa} ({kiedy}): {edycja.opis}. Zgoda: {edycja.zgoda.wymagana ? `${edycja.zgoda.kto} — ${edycja.zgoda.tryb}` : edycja.zgoda.tryb}.</Text>
          ))}
        </>
      )}
      <Text style={[st.naglowek, { marginTop: 8 }]}>Komplet meczowy</Text>
      <Text style={[st.maly, { marginTop: 2 }]}>Śliniak pod kołnierzem: {sm.sliniak.jest ? `${sm.sliniak.marka ?? "sponsor tytularny"} na wszystkich kompletach (3 z pola i 3 bramkarskie)` : `brak — ${sm.sliniak.powod}`}.</Text>
      <Text style={[st.maly, { marginTop: 2 }]}>Numery i nazwiska: {sm.nadruki.opis}.</Text>
      <View style={[st.wiersz, { flexWrap: "wrap", justifyContent: "space-around", marginTop: 4 }]}>
        {(["zrolowane", "doKolana", "nadKolano"] as WariantGetrow[]).map((w, i) => (
          <View key={w} style={{ alignItems: "center", width: 96 }}>
            <StrojSvgPlaski kit={dom} szer={64} nogi={{ wariant: w, tasma: i === 1 ? "podKolanem" : null, nagolennik: "#1e88e5", buty: ["#111111", "#f4f4f4", "#d4ff1e"][i] }} />
            <Text style={[st.maly, { fontSize: 11, textAlign: "center" }]}>{NAZWA_WARIANTU_GETROW[w]}{i === 1 ? " + taśma" : ""}</Text>
          </View>
        ))}
      </View>
      <Text style={[st.maly, { marginTop: 2 }]}>Na mecz: ochraniacze obowiązkowe w każdym wieku i zakryte getrem (także pod zrolowanym getrem — nic nie wystaje), jeden pas podtrzymujący pod ochraniaczem, taśma tylko w kolorze getra; w chłodzie długi rękaw albo koszulka termoaktywna w kolorze rękawa i legginsy w kolorze spodenek (cała drużyna jednakowo); rękawiczki dozwolone, komin na boisku zakazany — tylko na ławce; bramkarz w kolorze odróżniającym go od obu drużyn i sędziów, w mrozie może zagrać w spodniach dresowych; buty i korki dobierane do murawy (wkręty na mokrą trawę, korki na sztuczną).</Text>
      <Text style={[st.maly, { marginTop: 4 }]}>Na koszulce: {Object.entries(sponzy).filter(([m]) => m !== "producent").map(([m, n]) => `${n} (${NAZWA_MIEJSCA[m as keyof typeof NAZWA_MIEJSCA] ?? m})`).join(", ") || "bez reklam"}.</Text>
      {sm.reklamy.utraceni.length > 0 && (
        <Text style={[st.maly, { marginTop: 2, color: K.akcent }]}>Bez koszulki w tej wersji: {sm.reklamy.utraceni.map((e) => e.nazwa).join(", ")} — klauzula: ekspozycja zastępcza na stadionie i w programie.</Text>
      )}
      <Text style={[st.maly, { marginTop: 2, opacity: 0.8 }]}>{sm.reklamy.zasady.opis}.</Text>
      {moj && aktywniSponsorzy(s).length > 0 && (
        <Text style={[st.maly, { marginTop: 4 }]}>Wygasły kontrakt = znika ze stroju; nadmiarowi sponsorzy — bandy, ścianka, program meczowy (zakładka Sponsorzy).</Text>
      )}
    </View>
  );
}
