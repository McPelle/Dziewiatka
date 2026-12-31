// Zdjęcie drużyny na początku sezonu: cała kadra w trzech rzędach (dwa stoją, pierwszy siedzi), trener
// i sztab po bokach, w tle trybuna w barwach klubu z herbem. Renderowanie jest w pełni deterministyczne
// z minimalnych danych zdjęcia (sezon + osoby z numerami) — patrz src/engine/zdjeciaDruzyny.ts.
import { useEffect, useMemo, useState } from "react";
import { Dimensions, Image, PixelRatio, Platform, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import type { Klub, StanGry, TwarzCechy } from "../engine/types";
import { kadrZdjecia, zdjeciaDruzyny, zdjecieSezonu, zrobZdjecieDruzyny, type OsobaNaZdjeciu, type ZdjecieDruzyny as Zdjecie } from "../engine/zdjeciaDruzyny";
import { aktualizujKronike } from "../engine/dziennik";
import { barwyKlubu, hashNazwy, odcien } from "./barwy";
import { Herb } from "./Herb";
import { kity, type Kit } from "./strojeDane";
import { StrojSvg } from "./StrojSvg";
import { CZCIONKA, K, st, web } from "./styl";
import { M } from "./motyw";
import { TekstZIkona } from "./Ikona";
import { domyslneCechy, SKORY, Twarz, dnaOsoby } from "./Twarz";
import { indeksSkoryOsoby } from "./karnacjaPortretu";
import { webglDostepny } from "./leniwe/twarz3d";
import { proporcjaZdjecia, wejscieZdjecia3D } from "./zdjecie/opis";
import { przygotujZdjecie3D, sluchajPodgladu, zdjecie3D, zdjecie3DZPamieci } from "./zdjecie/zdjecie3d";
import type { WejscieZdjecia3D } from "./zdjecie/typy";
import { inicjalINazwisko, imieINazwisko } from "../engine/odmiana";
import { kontrast } from "../engine/realizmMeczu/oprawaRozgrywek/kolory";
import { ArkuszEkranu } from "./ds/arkusz";

const sezTxt = (r: number) => `${r}/${String((r + 1) % 100).padStart(2, "0")}`;

// ——— Postać na zdjęciu ———
// Portret (Twarz) na kompletnym stroju SVG (StrojSvg: koszulka z numerem, spodenki, getry, ręce i kolana w kolorze skóry).
// Pierwszy rząd siedzi na ławce (widać strój do kolan, ławka zasłania resztę), sztab w dresach z długimi rękawami.
function Postac({ seed, cechy, kraj, zdjecie, kit, numer, w, siedzi, dres, pilka, dna, wiek, rola, bramkarz, realna }: {
  realna?: boolean; // prawdziwa osoba (z.realny) — cechy wyglądu z danych tylko wtedy
  dna?: number; wiek?: number; rola?: "zawodnik" | "trener" | "sztab"; bramkarz?: boolean;
  seed: string; cechy?: TwarzCechy; kraj?: string; zdjecie?: string; kit: Kit; numer?: number; w: number; siedzi: boolean; dres?: boolean; pilka?: boolean;
}) {
  const glowa = w * 0.7;
  const skora = SKORY[(cechy?.skora ?? indeksSkoryOsoby({ seed: seed || "?", dna, wiek, kraj, rola }) ?? domyslneCechy(seed, kraj).skora) % SKORY.length]; // ręce/kolana = karnacja twarzy (engine/karnacja)
  const szerStroju = w * 1.08;
  const wysStroju = szerStroju * 1.5;
  const top = glowa * 0.74; // koszulka zaczyna się pod brodą
  const H = siedzi ? top + wysStroju * 0.8 : top + wysStroju;
  const kitDres: Kit = dres ? { ...kit, spodenki: odcien(kit.baza, -0.1), getry: "#15171d" } : kit;
  const glowaEl = (
      <View style={{ position: "absolute", top: zdjecie ? 0 : top - glowa * 0.84 }}>
        <Twarz seed={seed} rozmiar={glowa} cechy={cechy} kraj={kraj} zdjecie={zdjecie} jersey={kit.baza} dodatek={kit.dodatek} wzor={dres ? "jednolity" : kit.wzor} dna={dna} wiek={wiek} rola={rola} nastroj={0.6} bezRamki={!zdjecie} realna={realna} />
      </View>
  );
  return (
    <View style={{ width: w, height: H, alignItems: "center" }}>
      {/* głowa 3D bez medalionu: pod koszulką, która zakrywa obciętą szyję; zdjęcie gracza — w medalionie na wierzchu */}
      {!zdjecie && glowaEl}
      <View style={{ position: "absolute", top, left: (w - szerStroju) / 2, width: szerStroju, height: siedzi ? wysStroju * 0.8 : wysStroju, overflow: "hidden" }}>
        <StrojSvg kit={kitDres} szer={szerStroju} bramkarz={bramkarz || dres} skora={skora} numer={!dres && numer ? numer : undefined} podglad360={dres ? undefined : { tryb: "stroj", tytul: numer ? `Komplet z numerem ${numer}` : "Komplet" }} />
      </View>
      {pilka && <View style={{ position: "absolute", top: top + wysStroju * 0.5, left: w * 0.22, width: w * 0.56, height: w * 0.56, borderRadius: w * 0.28, backgroundColor: "#f4f4f4", borderWidth: Math.max(1, w * 0.035), borderColor: "#1b1b1b" }}>
        <View style={{ position: "absolute", left: w * 0.19, top: w * 0.19, width: w * 0.14, height: w * 0.14, backgroundColor: "#1b1b1b", borderRadius: w * 0.03 }} />
      </View>}
      {zdjecie && glowaEl}
    </View>
  );
}

const ORDER = { BR: 0, OBR: 1, POM: 2, NAP: 3 } as const;
const BAZA_WZROSTU = { BR: 189, OBR: 184, POM: 178, NAP: 181 } as const;
/** Rozstawia rząd od środka na zewnątrz (najwyżsi / kapitan w środku) — jak u fotografa. */
function odSrodka<T>(lista: T[]): T[] {
  const wynik: T[] = [];
  lista.forEach((x, i) => { if (i % 2 === 0) wynik.push(x); else wynik.unshift(x); });
  return wynik;
}

/** Podział kadry na rzędy (deterministycznie): tył = najwyżsi + bramkarze, przód (siedzą) = najniżsi + kapitan. */
export function rzedyZdjecia(z: Zdjecie): { tyl: OsobaNaZdjeciu[]; srodek: OsobaNaZdjeciu[]; przod: OsobaNaZdjeciu[] } {
  const wz = (o: OsobaNaZdjeciu) => (o.wzrost ?? BAZA_WZROSTU[o.poz] + (hashNazwy(o.id) % 9) - 4) + (o.poz === "BR" ? 6 : 0);
  const gracze = [...z.zawodnicy].sort((a, b) => wz(b) - wz(a) || ORDER[a.poz] - ORDER[b.poz] || a.numer - b.numer);
  const n = gracze.length;
  const nPrzod = Math.ceil(n / 3), nSrodek = Math.ceil((n - nPrzod) / 2);
  let tyl = gracze.slice(0, n - nPrzod - nSrodek);
  let srodek = gracze.slice(n - nPrzod - nSrodek, n - nPrzod);
  let przod = gracze.slice(n - nPrzod);
  const kap = gracze.find((o) => o.kapitan);
  if (kap && !przod.includes(kap)) { // kapitan zawsze siedzi w środku pierwszego rzędu
    const zam = przod[0];
    przod = [kap, ...przod.slice(1)];
    tyl = tyl.map((o) => (o === kap ? zam : o));
    srodek = srodek.map((o) => (o === kap ? zam : o));
  } else if (kap) przod = [kap, ...przod.filter((o) => o !== kap)];
  return { tyl: odSrodka(tyl), srodek: odSrodka(srodek), przod: odSrodka(przod) };
}

// ——— Samo zdjęcie: scena 3D (zdjecie/scena3d.ts — jedna scena i jeden renderer na całe zdjęcie, obraz w pamięci i IndexedDB) ———
const gestosc = () => Math.min(2, Math.max(1, PixelRatio.get() || 1));
const z3d = () => Platform.OS === "web" && webglDostepny();
function wejscie(s: StanGry, zdjecie: Zdjecie, W: number): WejscieZdjecia3D | null {
  try { return wejscieZdjecia3D(s, zdjecie, rzedyZdjecia(zdjecie), Math.min(1500, Math.round(W * gestosc()))); } catch { return null; }
}
/** Ekran klubu: kod sceny i modele postaci wczytane w tle, a zdjęcie, które galeria pokaże jako pierwsze, wyrenderowane zawczasu. */
export function przygotujZdjecieDruzyny(s: StanGry, opoznienie?: number): () => void {
  if (!z3d()) return () => undefined;
  return przygotujZdjecie3D(() => {
    const lista = zdjeciaDruzyny(s).filter((z) => z.klubId === s.mojKlub);
    const z = lista[lista.length - 1] ?? (!s.zwolniony ? kadrZdjecia(s) : null);
    return z ? wejscie(s, z, Math.max(280, Math.min(Dimensions.get("window").width - 36, 760))) : null;
  }, opoznienie);
}

/** Kolor numeru na szkicu: barwa stroju, a gdy zlewa się z koszulką (np. numer pola na stroju bramkarza) — czerń albo biel (zawsze ≥ 4,5:1). */
const numerNa = (koszulka: string, dodatek: string) => kontrast(koszulka, dodatek) >= 4.5 ? dodatek : kontrast(koszulka, "#000000") > kontrast(koszulka, "#ffffff") ? "#000000" : "#ffffff";
/** Szkic od razu (zanim obraz 3D będzie gotowy): sylwetki w barwach stroju w trzech rzędach — tani, bez portretów i renderów. */
function SzkicZdjecia({ we, W, H }: { we: WejscieZdjecia3D; W: number; H: number }) {
  const rzad = (l: WejscieZdjecia3D["tyl"], y: number, sk: number, siedzi: boolean) => {
    const w = Math.min(W * 0.92 / Math.max(1, l.length), W / 6) * sk;
    return (
      <View style={{ position: "absolute", top: y, left: 0, right: 0, flexDirection: "row", justifyContent: "center" }}>
        {l.map((m, i) => {
          const br = m.typ === "zawodnik" && m.o.poz === "BR", kol = m.typ === "sztab" ? "#2a3140" : br ? we.bramkarz.baza : we.pole.baza;
          return (
            <View key={i} style={{ width: w, alignItems: "center" }}>
              <View style={{ width: w * 0.42, height: w * 0.42, borderRadius: w, backgroundColor: "#d9b49a" }} />
              <View style={{ width: w * 0.86, height: w * (siedzi ? 0.8 : 1.15), borderTopLeftRadius: w * 0.3, borderTopRightRadius: w * 0.3, backgroundColor: kol, marginTop: 1, alignItems: "center", justifyContent: "center" }}>
                {m.typ === "zawodnik" && m.o.numer ? <Text style={{ color: numerNa(kol, br ? we.bramkarz.dodatek : we.pole.dodatek), fontWeight: "900", fontSize: Math.max(7, w * 0.26) }}>{m.o.numer}</Text> : null}
              </View>
            </View>
          );
        })}
      </View>
    );
  };
  return (
    <View style={{ width: W, height: H, backgroundColor: we.kolory[0] }}>
      <View style={{ position: "absolute", left: 0, right: 0, bottom: 0, height: H * 0.42, backgroundColor: "#2f8f46" }} />
      <View style={{ position: "absolute", left: W * 0.22, right: W * 0.22, top: H * 0.04, height: H * 0.14, backgroundColor: "rgba(0,0,0,0.35)", borderRadius: 4 }} />
      {rzad(we.tyl, H * 0.22, 0.9, false)}
      {rzad(we.srodek, H * 0.38, 0.95, false)}
      {rzad(we.przod, H * 0.56, 1, true)}
    </View>
  );
}

export function ZdjecieDruzyny({ s, zdjecie, szerokosc }: { s: StanGry; zdjecie: Zdjecie; szerokosc: number }) {
  const W = Math.max(280, szerokosc);
  const uzyj3d = z3d();
  const we = useMemo(() => (uzyj3d ? wejscie(s, zdjecie, W) : null), [uzyj3d, s, zdjecie, W]);
  const klucz = we ? `${we.szer}x${we.wys}|${zdjecie.sezon}|${zdjecie.klubId}|${zdjecie.zawodnicy.length}` : "";
  const [obraz, setObraz] = useState<string | null>(() => (we ? zdjecie3DZPamieci(we) : null));
  const [porazka, setPorazka] = useState(false);
  const [podglad, setPodglad] = useState<string | null>(null); // render progresywny: najpierw niska rozdzielczość
  useEffect(() => {
    if (!we) return;
    const z = zdjecie3DZPamieci(we); setObraz(z); setPorazka(false); setPodglad(null);
    if (z) return;
    let zyje = true;
    const odepnij = sluchajPodgladu(we, (u) => { if (zyje) setPodglad(u); });
    zdjecie3D(we, () => zyje).then((u) => { if (!zyje) return; if (u) setObraz(u); else setPorazka(true); }).catch(() => zyje && setPorazka(true)).finally(odepnij);
    return () => { zyje = false; odepnij(); };
  }, [we, klucz]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!we || porazka) return <ZdjecieDruzyny2D s={s} zdjecie={zdjecie} szerokosc={szerokosc} />; // bez WebGL — zapas 2D
  const H = Math.round(W * proporcjaZdjecia(we.tyl.length, we.srodek.length, we.przod.length));
  const ramka = { width: W, height: H, borderRadius: 6, overflow: "hidden" as const, backgroundColor: "#0b1a10", borderWidth: 3, borderColor: "#f4efe3" };
  return (
    <View style={ramka} {...({ dataSet: { zdjecie3d: obraz ? "gotowe" : podglad ? "podglad" : "szkic" } } as object)}>
      {obraz || podglad
        ? <Image source={{ uri: (obraz ?? podglad)! }} style={{ width: W - 6, height: H - 6 }} resizeMode="cover" accessibilityLabel={`Zdjęcie drużyny ${zdjecie.klubNazwa}, sezon ${sezTxt(zdjecie.sezon)}`} />
        : (
          <View style={web({ filter: "blur(2px)" })}>
            <SzkicZdjecia we={we} W={W - 6} H={H - 6} />
          </View>
        )}
      {!obraz && !podglad && <Text style={{ position: "absolute", left: 0, right: 0, bottom: 8, textAlign: "center", color: "#fff", fontWeight: "800", fontSize: 12, fontFamily: CZCIONKA, textShadowColor: "#000", textShadowRadius: 4 }}>📸 Fotograf ustawia drużynę…</Text>}
      <Text style={{ position: "absolute", right: 6, bottom: 4, color: "rgba(255,255,255,0.75)", fontSize: Math.max(7, W * 0.018), fontFamily: CZCIONKA, fontStyle: "italic" }}>Fot. klubowa · {sezTxt(zdjecie.sezon)}</Text>
    </View>
  );
}

// ——— Zapas 2D (bez WebGL): portrety na strojach SVG ———
function ZdjecieDruzyny2D({ s, zdjecie, szerokosc }: { s: StanGry; zdjecie: Zdjecie; szerokosc: number }) {
  const W = Math.max(280, szerokosc);
  const klub: Klub = s.kluby[zdjecie.klubId] ?? ({ nazwa: zdjecie.klubNazwa } as Klub);
  const komplety = kity(klub);
  const pole = komplety.pole[0], br = komplety.bramkarz[0];
  const [kol1, kol2] = barwyKlubu(klub.nazwa);
  const dres: Kit = { baza: "#1c2230", dodatek: kol1, wzor: "jednolity", nazwa: "Dres" };
  const { tyl, srodek, przod } = useMemo(() => rzedyZdjecia(zdjecie), [zdjecie]);
  const osobySztabu = [{ imie: "", nazwisko: zdjecie.trener, rola: "trener" }, ...zdjecie.sztab];
  // trener i pierwszy asystent siedzą na skrajach pierwszego rzędu, reszta sztabu stoi po bokach środkowego
  const przodSztab = osobySztabu.slice(0, 2), srodekSztab = osobySztabu.slice(2);
  const lewi = przodSztab.filter((_, i) => i % 2 === 0), prawi = przodSztab.filter((_, i) => i % 2 === 1);
  const lewiS = srodekSztab.filter((_, i) => i % 2 === 0), prawiS = srodekSztab.filter((_, i) => i % 2 === 1);
  const maxRzad = Math.max(tyl.length, srodek.length + srodekSztab.length, przod.length + przodSztab.length);
  const w = Math.min(W * 0.95 / Math.max(1, maxRzad), W / 6.5);
  const skala = [0.9, 0.95, 1]; // perspektywa: dalsze rzędy nieco mniejsze
  const krok = w * 0.95;
  const yTyl = W * 0.075 + Math.max(30, w * 1.15);
  const ySrodek = yTyl + krok, yPrzod = ySrodek + krok;
  const H = yPrzod + w * 2.25;
  const yTrybunaKoniec = yTyl + w * 0.95;
  const fotoGracza = (id: string) => s.zawodnicy[id]?.zdjecie;
  const fotoTrenera = zdjecie.trener === s.trener ? s.trenerZdjecie : undefined;

  const rzad = (osoby: OsobaNaZdjeciu[], y: number, sk: number, siedzi: boolean, sztabL: typeof osobySztabu = [], sztabP: typeof osobySztabu = []) => {
    const ww = w * sk;
    const elementy = [
      ...sztabL.map((p) => ({ k: `l${p.nazwisko}${p.rola}`, el: <Postac rola={p.rola === "trener" ? "trener" : "sztab"} seed={p.rola === "trener" ? p.nazwisko : `${imieINazwisko(p)}`} zdjecie={p.rola === "trener" ? fotoTrenera : undefined} kit={dres} w={ww} siedzi={siedzi} dres /> })),
      ...osoby.map((o) => ({ k: o.id, el: <Postac seed={o.imie + o.nazwisko} realna={!!s.zawodnicy[o.id]?.realny} dna={s.zawodnicy[o.id]?.dna ?? dnaOsoby("zawodnik", o.id)} cechy={o.twarz} kraj={o.kraj} zdjecie={fotoGracza(o.id)} kit={o.poz === "BR" ? br : pole} bramkarz={o.poz === "BR"} numer={o.numer} w={ww} siedzi={siedzi} pilka={siedzi && o.kapitan} /> })),
      ...sztabP.map((p) => ({ k: `p${p.nazwisko}${p.rola}`, el: <Postac rola="sztab" seed={`${imieINazwisko(p)}`} kit={dres} w={ww} siedzi={siedzi} dres /> })),
    ];
    return (
      <View style={{ position: "absolute", top: y, left: 0, right: 0, flexDirection: "row", justifyContent: "center" }} pointerEvents="none">
        {elementy.map((e, i) => <View key={e.k} style={{ marginTop: ((hashNazwy(e.k) % 5) - 2) * w * 0.012, marginHorizontal: -ww * 0.02, zIndex: i }}>{e.el}</View>)}
      </View>
    );
  };

  const rzedySiedzen = Math.floor(yTrybunaKoniec / 7);
  return (
    <View style={{ width: W, height: H, borderRadius: 6, overflow: "hidden", backgroundColor: "#0b1a10", borderWidth: 3, borderColor: "#f4efe3" }}>
      <Svg width={W} height={H} style={{ position: "absolute", top: 0, left: 0 }}>
        <Defs>
          <LinearGradient id="niebo" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#9cc7e8" /><Stop offset="1" stopColor="#dfeaf2" /></LinearGradient>
          <LinearGradient id="murawa" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#2f8f46" /><Stop offset="1" stopColor="#1d6a33" /></LinearGradient>
          <LinearGradient id="swiatlo" x1="0" y1="0" x2="0" y2="1"><Stop offset="0" stopColor="#ffffff" stopOpacity="0.12" /><Stop offset="1" stopColor="#000000" stopOpacity="0.18" /></LinearGradient>
        </Defs>
        <Rect x={0} y={0} width={W} height={W * 0.05} fill="url(#niebo)" />
        {/* dach trybuny */}
        <Rect x={0} y={W * 0.035} width={W} height={W * 0.03} fill="#2b2f36" />
        {/* rzędy krzesełek w barwach klubu */}
        {Array.from({ length: rzedySiedzen }, (_, r) => {
          const y = W * 0.065 + r * 7;
          if (y > yTrybunaKoniec) return null;
          return <Rect key={r} x={0} y={y} width={W} height={5} fill={r % 2 === 0 ? kol1 : odcien(kol1, -0.12)} opacity={0.92} />;
        })}
        {Array.from({ length: rzedySiedzen }, (_, r) => <Rect key={`b${r}`} x={0} y={W * 0.065 + r * 7 + 5} width={W} height={2} fill={odcien(kol2, -0.35)} opacity={0.5} />)}
        {/* przejścia między sektorami */}
        {[0.12, 0.32, 0.68, 0.88].map((x) => <Rect key={x} x={W * x - 3} y={W * 0.065} width={6} height={yTrybunaKoniec - W * 0.065} fill="#5b6068" opacity={0.85} />)}
        {/* bandy reklamowe */}
        <Rect x={0} y={yTrybunaKoniec} width={W} height={W * 0.035} fill="#14161b" />
        <Rect x={0} y={yTrybunaKoniec + W * 0.03} width={W} height={2} fill={kol2} />
        {/* murawa z pasami koszenia */}
        <Rect x={0} y={yTrybunaKoniec + W * 0.035} width={W} height={H} fill="url(#murawa)" />
        {Array.from({ length: 8 }, (_, i) => <Rect key={`m${i}`} x={(W / 8) * i} y={yTrybunaKoniec + W * 0.035} width={W / 16} height={H} fill="#ffffff" opacity={0.035} />)}
        {/* ławka dla siedzących */}
        <Rect x={W * 0.02} y={yPrzod + w * 1.62} width={W * 0.96} height={w * 0.22} rx={3} fill="#c9c2b2" />
        <Rect x={W * 0.02} y={yPrzod + w * 1.84} width={W * 0.96} height={w * 0.06} fill="#8d877a" />
        <Rect x={0} y={0} width={W} height={H} fill="url(#swiatlo)" />
      </Svg>

      {/* baner z herbem na trybunie */}
      <View style={{ position: "absolute", top: W * 0.07, left: W * 0.2, right: W * 0.2, height: Math.max(28, yTyl - W * 0.085), borderRadius: 4, backgroundColor: odcien(kol1, -0.18), borderWidth: 2, borderColor: kol2, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: W * 0.02, paddingHorizontal: 6 }}>
        <Herb klub={klub} rozmiar={Math.max(22, Math.min(W * 0.1, yTyl - W * 0.1))} />
        <View style={{ flexShrink: 1 }}>
          <Text numberOfLines={1} style={{ color: kol2 === kol1 ? "#fff" : kol2, fontWeight: "900", fontSize: Math.max(9, W * 0.032), fontFamily: CZCIONKA, letterSpacing: 0.5 }}>{zdjecie.klubNazwa.toUpperCase()}</Text>
          <Text numberOfLines={1} style={{ color: "#f4efe3", fontWeight: "700", fontSize: Math.max(7, W * 0.02), fontFamily: CZCIONKA }}>SEZON {sezTxt(zdjecie.sezon)}{zdjecie.liga ? ` · ${zdjecie.liga}` : ""}</Text>
        </View>
      </View>

      {rzad(tyl, yTyl, skala[0], false)}
      {rzad(srodek, ySrodek, skala[1], false, lewiS, prawiS)}
      {rzad(przod, yPrzod, skala[2], true, lewi, prawi)}

      {/* podpis w rogu jak na odbitce */}
      <Text style={{ position: "absolute", right: 6, bottom: 4, color: "rgba(255,255,255,0.7)", fontSize: Math.max(7, W * 0.018), fontFamily: CZCIONKA, fontStyle: "italic" }}>Fot. klubowa · {sezTxt(zdjecie.sezon)}</Text>
    </View>
  );
}

/** Podpis pod zdjęciem — kto gdzie stoi (od lewej). */
export function PodpisZdjecia({ zdjecie }: { zdjecie: Zdjecie }) {
  const { tyl, srodek, przod } = rzedyZdjecia(zdjecie);
  const os = (l: OsobaNaZdjeciu[]) => l.map((o) => `${inicjalINazwisko(o)} (${o.numer || "—"})${o.kapitan ? " ©" : ""}`).join(", ");
  const sztab = [`${zdjecie.trener} (trener)`, ...zdjecie.sztab.map((p) => `${imieINazwisko(p)} (${p.rola})`)].join(", ");
  return (
    <View style={{ marginTop: 8 }}>
      <Text style={st.maly}><Text style={{ color: K.tekst, fontWeight: "700" }}>Górny rząd od lewej: </Text>{os(tyl)}</Text>
      <Text style={st.maly}><Text style={{ color: K.tekst, fontWeight: "700" }}>Środkowy rząd: </Text>{os(srodek)}</Text>
      <Text style={st.maly}><Text style={{ color: K.tekst, fontWeight: "700" }}>Siedzą: </Text>{os(przod)}</Text>
      <Text style={st.maly}><Text style={{ color: K.tekst, fontWeight: "700" }}>Sztab: </Text>{sztab}</Text>
    </View>
  );
}

// ——— Galeria zdjęć (jedno na sezon) ———
export function GaleriaZdjec({ s, widoczny, onClose, odswiez, klubId }: { s: StanGry; widoczny: boolean; onClose: () => void; odswiez?: () => void; klubId?: string }) {
  const { width } = useWindowDimensions();
  const [wybrane, setWybrane] = useState<number | null>(null);
  const [, setTik] = useState(0);
  useEffect(() => { if (widoczny) aktualizujKronike(s); }, [widoczny, s]);
  const lista = zdjeciaDruzyny(s).filter((z) => !klubId || z.klubId === klubId);
  const podglad = !s.zwolniony && !zdjecieSezonu(s) && (!klubId || klubId === s.mojKlub) ? kadrZdjecia(s) : null;
  const idx = wybrane != null && wybrane < lista.length ? wybrane : lista.length - 1;
  const aktualne = idx >= 0 ? lista[idx] : null;
  const pokaz = aktualne ?? podglad;
  const szer = Math.min(width - 36, 760);
  const odswiezWszystko = () => { setTik((t) => t + 1); odswiez?.(); };

  return (
    <ArkuszEkranu widoczny={widoczny} onZamknij={onClose} wys="94%" kolumny={false} ikona="📸" nadtytul={(klubId ? s.kluby[klubId]?.nazwa : s.kluby[s.mojKlub]?.nazwa) ?? "Klub"} tytul="Zdjęcia drużyny" podtytul="Pamiątkowe zdjęcie całej kadry na początek każdego sezonu.">
            {lista.length > 0 && (
              <ScrollView horizontal showsHorizontalScrollIndicator={false} style={{ marginBottom: 10 }}>
                {lista.map((z, i) => (
                  <Pressable key={`${z.sezon}-${z.klubId}`} onPress={() => setWybrane(i)} style={[st.chip, i === idx && st.chipAktywny]}>
                    <Text style={{ color: i === idx ? K.naZlocie : K.tekst, fontSize: 12, fontWeight: "700" }}>{sezTxt(z.sezon)} · {s.kluby[z.klubId]?.nazwa ?? z.klubNazwa}</Text>
                  </Pressable>
                ))}
              </ScrollView>
            )}
            {pokaz ? (
              <>
                {!aktualne && <Text style={[st.maly, { color: M.akcent, marginBottom: 6 }]}>Podgląd — zdjęcie na ten sezon nie zostało jeszcze zrobione.</Text>}
                <ScrollView horizontal contentContainerStyle={{ flexGrow: 1, justifyContent: "center" }}>
                  <ZdjecieDruzyny s={s} zdjecie={pokaz} szerokosc={szer} />
                </ScrollView>
                <PodpisZdjecia zdjecie={pokaz} />
              </>
            ) : <Text style={st.maly}>Brak zdjęć — pierwsze powstanie po starcie sezonu.</Text>}
            {!s.zwolniony && (!klubId || klubId === s.mojKlub) && (
              <Pressable style={[st.przyciskMaly, { marginTop: 12, alignItems: "center", borderColor: M.akcent }]} onPress={() => { const zr = zrobZdjecieDruzyny(s, !!zdjecieSezonu(s)); if (zr) setWybrane(zdjeciaDruzyny(s).filter((z) => !klubId || z.klubId === klubId).length - 1); odswiezWszystko(); }}>
                <TekstZIkona tekst={zdjecieSezonu(s) ? `🔁 Powtórz zdjęcie na sezon ${sezTxt(s.sezon)}` : `📸 Zrób zdjęcie na sezon ${sezTxt(s.sezon)}`} styl={[st.przyciskMalyTekst, { color: M.akcent }]} kolorIkony={M.akcent} />
              </Pressable>
            )}
            <Pressable style={[st.przycisk, { marginHorizontal: 0, marginTop: 16 }]} onPress={onClose}>
              <Text style={st.przyciskTekst}>Zamknij</Text>
            </Pressable>
    </ArkuszEkranu>
  );
}
