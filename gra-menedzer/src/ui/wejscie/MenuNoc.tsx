// EW1 (2.4.0): menu główne „Noc meczowa” — kafle z obrazami i zawodnik klubu gracza na tle stadionu, hali albo plaży. Wejścia, zapisy i nazwy te same co w dotychczasowym menu
// (MenuGlowne.tsx zostaje w kodzie; przełącznik w Wejscie.tsx). „Kontynuuj” zawsze na górze, wszystkie tryby od razu na ekranie, dodatki niżej na tej samej liście.
import { createElement, useEffect, useState, type ReactNode } from "react";
import { Image, Pressable, ScrollView, Text, useWindowDimensions, View } from "react-native";
import type { Klub } from "../../engine/types";
import { nazwaLigi } from "../../data/nazwyLigOficjalne";
import { Herb } from "../Herb";
import { Ikona } from "../Ikona";
import { grafika3D } from "../leniwe/grafika";
import { leniwy } from "../leniwe/leniwy";
import { PodpowiedzInstalacji } from "../magazyn/PodpowiedzInstalacji";
import { nastepnaCiekawostka } from "../menu/ciekawostkiLadowania";
import { okazjeDnia } from "../menu/poraDnia";
import { LICZBA_WOJEWODZTW_MENU, type MenuGlowne, type TrybMenu } from "../MenuGlowne";
import { PODTYTUL_GRY } from "../nazwaGry";
import { CZCIONKA, K, web } from "../styl";
import { uriZasobu } from "../uriZasobu";
import { tekstWersji } from "../wersja";
import { LOGO_NAPIS, LOGO_NAPIS_WH } from "../zasoby/logo";
import { silnikGry } from "../zapisMenu";
import { RogDzwieku } from "./Przelaczniki";
import { AKCENT, CZCIONKA_NAGLOWKA, Drobny, Naglowek, OBRAZY, Obrazek, SWIATY, ZNAK_PROPORCJE, Warstwa, ZLOTO, adresObrazu, ruchWejscia, useStrefy, wczytajZawczasu, type Swiat } from "./wspolne";
import { ODSTEP_FAKTU, pismoKarty, sezonTxt, ukladMenu, type UkladMenu } from "./uklad";
import { useZawodnikKlubu, ZawodnikMenu } from "./Zawodnik";
import type { ArkuszKariery as ArkuszKarieryT, OknoKariery } from "./ArkuszKariery";
import type { UstawieniaMenu as UstawieniaMenuT } from "./UstawieniaMenu";

export type PropsMenu = Parameters<typeof MenuGlowne>[0];
const UstawieniaMenu = leniwy<Parameters<typeof UstawieniaMenuT>[0]>(() => import("./UstawieniaMenu").then((m) => m.UstawieniaMenu), { ladujGdy: (p) => p.widoczne });
const ArkuszKariery = leniwy<Parameters<typeof ArkuszKarieryT>[0]>(() => import("./ArkuszKariery").then((m) => m.ArkuszKariery), { ladujGdy: (p) => p.widoczny });
const KLUCZ_TRYBU = "dz_tryb_menu", CZAS_SWIATA = 14000;
const trybZPamieci = (): TrybMenu => { try { return window.localStorage?.getItem(KLUCZ_TRYBU) === "zawodnik" ? "zawodnik" : "menedzer"; } catch { return "menedzer"; } };
/** data-dzw="wybor" — po tych przyciskach chodzą strzałki klawiatury. */
const WYBOR = { dataSet: { dzw: "wybor" } } as object;
type StanPrzycisku = { pressed: boolean; hovered?: boolean; focused?: boolean };
/** Wspólny wygląd kafla: ciemne szkło, złota ramka przy najechaniu i z klawiatury, lekkie wciśnięcie. */
const szklo = (s: StanPrzycisku, r: number, zloty = false) => ({ borderRadius: r, overflow: "hidden" as const, borderWidth: zloty ? 1.5 : 1, borderColor: zloty || s.hovered || s.focused ? AKCENT : "rgba(255,255,255,0.17)", backgroundColor: "rgba(12,20,33,0.86)", transform: [{ scale: s.pressed ? 0.98 : 1 }], ...web({ backgroundImage: zloty ? "linear-gradient(110deg, rgba(255,206,71,.22), rgba(16,26,42,.90) 46%, rgba(8,14,24,.94))" : "linear-gradient(160deg, rgba(22,34,54,.82), rgba(8,14,24,.90))", boxShadow: "0 14px 30px rgba(0,0,0,.42), inset 0 1px 0 rgba(255,255,255,.12)", transition: "transform .12s ease-out, border-color .12s ease-out", outline: "none" }) });

/** Złota karta na samej górze: „Kontynuuj karierę” albo — bez zapisu — „Nowa kariera”. */
function KartaGlowna({ u, nad, tytul, pod, znak, na, etykieta }: { u: UkladMenu; nad?: string; tytul: string; pod: string; znak: ReactNode; na: () => void; etykieta: string }) {
  const g = u.glowna, f = pismoKarty(g, u.kolumna, tytul, pod, nad);
  return <Pressable onPress={na} accessibilityRole="button" accessibilityLabel={etykieta} {...WYBOR} style={(s: StanPrzycisku) => ({ minHeight: g.wys, flexDirection: "row", alignItems: "center", gap: g.wciecie * 0.75, paddingHorizontal: g.wciecie, paddingVertical: 5, ...szklo(s, Math.max(13, g.wys * 0.13), true) })}>
    <View pointerEvents="none" style={{ position: "absolute", left: 0, top: 0, bottom: 0, width: Math.max(4, g.wys * 0.05), backgroundColor: AKCENT }} />
    <View style={{ width: g.herb, alignItems: "center", justifyContent: "center" }}>{znak}</View>
    <View style={{ flex: 1, minWidth: 0 }}>
      {nad ? <Text numberOfLines={2} style={{ color: AKCENT, fontSize: f.nad, lineHeight: Math.round(f.nad * 1.2), fontWeight: "700", letterSpacing: f.odstepNad, textTransform: "uppercase", fontFamily: CZCIONKA_NAGLOWKA }}>{nad}</Text> : null}
      <Naglowek rozmiar={f.nazwa} styl={{ marginTop: 2 }} wiersze={2} cien={false}>{tytul}</Naglowek>
      <Drobny rozmiar={f.pod} styl={{ marginTop: 2 }} wiersze={2}>{pod}</Drobny>
    </View>
    <View style={{ width: g.graj, height: g.graj, borderRadius: 99, alignItems: "center", justifyContent: "center", backgroundColor: AKCENT, ...web({ backgroundImage: ZLOTO, boxShadow: "0 4px 0 #9c6a07, 0 0 22px rgba(255,206,71,.38)" }) }}>{createElement("svg", { width: g.graj * 0.42, height: g.graj * 0.42, viewBox: "0 0 24 24", "aria-hidden": true }, createElement("path", { d: "M7 4l13 8-13 8z", fill: "#1d1405" }))}</View>
  </Pressable>;
}
/** Kafel z obrazem: tytuł na dole, ikona w rogu (wysoki kafel) albo przy tytule (niski). */
function Kafel({ wys, pismo: pismo0, pod, tytul, opis: opis0, ikona, obraz, poz, na, szer, u, waski }: { wys: number; pismo: number; pod: number; tytul: string; opis?: string; ikona: string; obraz: unknown; poz: string; na: () => void; szer: string; u: UkladMenu; /** trzy kafle w rzędzie: ikona nad tytułem, mniejsze pismo, bez opisu */ waski?: boolean }) {
  const kolumna = waski || u.kolumnyKafli === 4, pismo = waski ? pismo0 * 0.84 : u.kolumnyKafli === 4 && szer === "16%" ? pismo0 * 0.93 /* pięć kafli w rzędzie: „Ustawienia” i „menedżera” z oddechem od brzegu */ : pismo0, opis = waski ? undefined : opis0, wysoki = wys >= 128 && !kolumna, znak = pismo * 1.55;
  return <Pressable onPress={na} accessibilityRole="button" accessibilityLabel={opis0 ? `${tytul}. ${opis0}` : tytul} {...WYBOR} style={(s: StanPrzycisku) => ({ width: szer as `${number}%`, flexGrow: 1, height: wys, ...szklo(s, Math.max(12, wys * 0.075)) })}>
    <Obrazek src={uriZasobu(obraz)} poz={poz} /><Warstwa tlo="linear-gradient(0deg, rgba(5,9,16,.84) 0%, rgba(5,9,16,.44) 36%, rgba(5,9,16,0) 72%), linear-gradient(90deg, rgba(5,9,16,.52) 0%, rgba(5,9,16,0) 64%)" />
    {wysoki ? <View style={{ position: "absolute", left: pismo * 0.6, top: pismo * 0.55, width: znak, height: znak, borderRadius: 9, alignItems: "center", justifyContent: "center", backgroundColor: "rgba(7,12,20,.62)", borderWidth: 1, borderColor: "rgba(255,255,255,.2)" }}><Ikona nazwa={ikona} rozmiar={pismo * 0.95} kolor={AKCENT} /></View> : null}
    {kolumna ? <View style={{ position: "absolute", left: pismo * 0.6, top: pismo * 0.5 }}><Ikona nazwa={ikona} rozmiar={pismo * 1.1} kolor={AKCENT} /></View> : null /* niski kafel: ikona zawsze w górnym rogu, tytuł na dole — pod dwoma wierszami tytułu nie stoi na literach */}
    <View style={{ position: "absolute", left: pismo * 0.65, right: pismo * 0.45, bottom: pismo * 0.5, flexDirection: "row", alignItems: "center", gap: pismo * 0.4 }}>
      {wysoki || kolumna ? null : <Ikona nazwa={ikona} rozmiar={pismo * 1.25} kolor={AKCENT} />}
      <View style={{ flexShrink: 1, minWidth: 0, ...web({ filter: "drop-shadow(0 2px 5px rgba(0,0,0,.8))" }) }}><Naglowek rozmiar={pismo} wiersze={2} cien={false}>{tytul}</Naglowek>{opis && (wysoki ? u.typ !== "pion" || szer === "100%" : u.typ === "szeroki") ? <Drobny rozmiar={pod} styl={{ marginTop: 2 }}>{opis}</Drobny> : null}</View>
    </View>
  </Pressable>;
}
const Maly = ({ u, ikona, tytul, na }: { u: UkladMenu; ikona: string; tytul: string; na: () => void }) => <Pressable onPress={na} accessibilityRole="button" accessibilityLabel={tytul} {...WYBOR} style={(s: StanPrzycisku) => ({ flex: 1, height: u.maly.wys, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: u.maly.pismo * 0.42, paddingHorizontal: 2, ...szklo(s, 12) })}>
  {u.kolumna < (tytul.length > 12 ? 350 : 310) ? null : <Ikona nazwa={ikona} rozmiar={u.maly.pismo * 1.2} kolor="#9db0c6" />}<Text numberOfLines={1} style={{ color: "#dfe8f3", fontSize: u.maly.pismo, fontWeight: "700", fontFamily: CZCIONKA }}>{tytul}</Text></Pressable>;

/** Tło: jeden z trzech światów, co kilkanaście sekund następny (płynnie); słaby telefon i „ogranicz ruch” — nieruchomy stadion. */
function TloMenu({ u, W, swiat, ruch }: { u: UkladMenu; W: number; swiat: Swiat; ruch: boolean }) {
  const [warstwy, setWarstwy] = useState<Swiat[]>([swiat]); useEffect(() => { setWarstwy((w) => (w[w.length - 1] === swiat ? w : [...w.slice(-1), swiat])); }, [swiat]);
  return <>{warstwy.map((n) => <Obrazek key={n} pilny={n === swiat} src={u.typ === "pion" ? uriZasobu(OBRAZY.tlo[n].pion) : adresObrazu(OBRAZY.tlo[n].poziom, W)} poz={u.typ === "pion" ? "50% 0%" : "50% 60%"} klasa={ruch ? "dzw-ruch" : undefined} naGotowe={() => { if (n === swiat) setTimeout(() => setWarstwy((w) => (w.length > 1 ? [swiat] : w)), 900); }}
    styl={{ transition: "opacity .85s ease-in-out", ...(u.typ === "pion" ? { height: "66%" } : {}), ...(ruch ? { animation: "dzw-zoom 26s ease-in-out infinite alternate", transformOrigin: "50% 70%" } : {}) }} />)}</>;
}

export function MenuNoc({ podStartem, stan, meta, czeka, naKontynuuj, naNowa, naWczytaj, naSzybki, naWyzwania, metaKZ, naKontynuujKZ, naNowyZawodnik, naWczytajKZ, naTrening }: PropsMenu & { /** start jeszcze zasłania menu: logo czeka na przylot, tło i zawodnik się wczytują */ podStartem: boolean; /** wejście do treningu (sesja Silnik, GT1); bez niego kafla „Trening” nie ma */ naTrening?: () => void }) {
  const { width: W, height: H } = useWindowDimensions(), B = useStrefy(W, H), okazja = okazjeDnia(new Date()).napis, u = ukladMenu(W, H, B, !!okazja), ruch = ruchWejscia(), pion = u.typ === "pion";
  const [tryb, setTrybS] = useState<TrybMenu>(trybZPamieci), setTryb = (t: TrybMenu) => { setTrybS(t); try { window.localStorage?.setItem(KLUCZ_TRYBU, t); } catch { /* */ } };
  // jak w dotychczasowym menu: zapis wczytuje się w tle, do tego czasu wizytówka z „meta”; liga z silnika
  const klub = stan ? stan.kluby[stan.mojKlub] : meta ? ({ nazwa: meta.nazwa, herb: meta.herb } as unknown as Klub) : null, liga = stan ? silnikGry()?.mojaLiga(stan)?.nazwa ?? meta?.liga : meta?.liga, sezon = stan ? stan.sezon : meta?.sezon;
  const jestM = !!klub, jestZ = !!metaKZ && !!naKontynuujKZ, glowny: TrybMenu | null = tryb === "zawodnik" && jestZ ? "zawodnik" : jestM ? "menedzer" : jestZ ? "zawodnik" : null;
  const [arkusz, setArkusz] = useState<null | "menedzer" | "zawodnik" | "ustawienia">(null), [ciek, setCiek] = useState(nastepnaCiekawostka), [swiat, setSwiat] = useState<Swiat>("stadion");
  useEffect(() => { const t = setInterval(() => setCiek(nastepnaCiekawostka()), 12000); return () => clearInterval(t); }, []);
  useEffect(() => { if (podStartem || !ruch) return; const t = setTimeout(() => { if (!document.hidden) setSwiat((s) => SWIATY[(SWIATY.findIndex(([n]) => n === s) + 1) % SWIATY.length][0]); }, CZAS_SWIATA); return () => clearTimeout(t); }, [swiat, podStartem, ruch]);
  useEffect(() => { if (podStartem) return; const n = SWIATY[(SWIATY.findIndex(([x]) => x === swiat) + 1) % SWIATY.length][0]; const t = setTimeout(() => { if (ruch) wczytajZawczasu(pion ? uriZasobu(OBRAZY.tlo[n].pion) : adresObrazu(OBRAZY.tlo[n].poziom, W)); }, 4000); return () => clearTimeout(t); }, [swiat, podStartem, pion]);
  const zdjecie = useZawodnikKlubu(stan, klub?.nazwa ?? null, u.zawodnik.wys, !podStartem);
  // strzałki na klawiaturze: najbliższy przycisk w danym kierunku (Enter i spacja — jak wszędzie w grze)
  useEffect(() => { if (podStartem || arkusz) return; const f = (e: KeyboardEvent) => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (!k || e.metaKey || e.ctrlKey || e.altKey) return; const w = [...document.querySelectorAll<HTMLElement>('[data-dzw="wybor"]')], a = document.activeElement as HTMLElement | null; if (!w.length) return; e.preventDefault(); if (!a || !w.includes(a)) { w[0].focus(); return; }
    // odległość między brzegami: najpierw rząd tuż obok, w nim przycisk na wprost
    const ra = a.getBoundingClientRect(), poz = !!k[0]; let naj: HTMLElement | null = null, ile = Infinity; for (const x of w) { if (x === a) continue; const r = x.getBoundingClientRect(), wzdl = poz ? (k[0] > 0 ? r.left - ra.right : ra.left - r.right) : k[1] > 0 ? r.top - ra.bottom : ra.top - r.bottom, bok = poz ? Math.max(0, r.top - ra.bottom, ra.top - r.bottom) : Math.max(0, r.left - ra.right, ra.left - r.right), srodki = poz ? Math.abs(r.top + r.height / 2 - ra.top - ra.height / 2) : Math.abs(r.left + r.width / 2 - ra.left - ra.width / 2), d = wzdl + bok * 3 + srodki * 0.05 + (poz ? 0 : r.left * 0.002) /* spod szerokiej karty: lewy kafel */; if (wzdl > -4 && d < ile) { ile = d; naj = x; } } (naj as HTMLElement | null)?.focus(); }; window.addEventListener("keydown", f); return () => window.removeEventListener("keydown", f); }, [podStartem, arkusz]);

  const herb = (nazwa: string, plik: string | undefined, r: number) => <Herb klub={{ nazwa, herb: plik } as unknown as Klub} rozmiar={r} />;
  const nazwaKZ = metaKZ?.nazwa ?? "", klubKZ = nazwaKZ.replace(/^.*\((.*)\)$/, "$1"), osobaKZ = nazwaKZ.replace(/\s*\([^()]*\)$/, ""), podKZ = metaKZ ? `${klubKZ !== nazwaKZ ? klubKZ + "\u00a0· " : ""}${metaKZ.liga ? nazwaLigi(metaKZ.liga) : ""}\u00a0· sezon\u00a0${sezonTxt(metaKZ.sezon)}` : "", podM = `${liga ? nazwaLigi(liga) : ""}\u00a0· sezon\u00a0${sezonTxt(sezon ?? 2026)}${czeka ? "\u00a0· wczytywanie…" : ""}`;
  const karta = glowny === "zawodnik" ? <KartaGlowna u={u} nad="Kontynuuj karierę zawodnika" tytul={osobaKZ} pod={podKZ} znak={herb(klubKZ, metaKZ?.herb, u.glowna.herb)} na={() => { setTryb("zawodnik"); naKontynuujKZ?.(); }} etykieta={`Kontynuuj karierę zawodnika: ${nazwaKZ}`} />
    : glowny === "menedzer" ? <KartaGlowna u={u} nad="Kontynuuj karierę" tytul={klub!.nazwa} pod={podM} znak={<Herb klub={klub!} rozmiar={u.glowna.herb} />} na={() => { setTryb("menedzer"); naKontynuuj(); }} etykieta={`Kontynuuj karierę: ${klub!.nazwa}`} />
    : <KartaGlowna u={u} tytul="Nowa kariera" pod="Wybierz ligę, województwo i klub" znak={<Ikona nazwa="tarczaPlus" rozmiar={u.glowna.herb * 0.72} kolor={AKCENT} />} na={naNowa} etykieta="Nowa kariera" />;
  // okno kafla zapamiętuje ostatni rodzaj kariery, żeby treść nie zmieniała się w trakcie zamykania
  const [ostatnie, setOstatnie] = useState<TrybMenu>("menedzer"); useEffect(() => { if (arkusz === "menedzer" || arkusz === "zawodnik") setOstatnie(arkusz); }, [arkusz]);
  const ktore = arkusz === "menedzer" || arkusz === "zawodnik" ? arkusz : ostatnie, okno: OknoKariery = ktore === "menedzer" ? { rodzaj: "menedzer", wToku: jestM ? { tytul: klub!.nazwa, podpis: podM, klub: klub! } : null, naKontynuuj: () => { setTryb("menedzer"); naKontynuuj(); }, naNowa: () => { setTryb("menedzer"); naNowa(); }, naWczytaj: () => { setTryb("menedzer"); naWczytaj(); } }
    : { rodzaj: "zawodnik", wToku: jestZ ? { tytul: osobaKZ, podpis: podKZ, klub: { nazwa: klubKZ, herb: metaKZ?.herb } as unknown as Klub } : null, naKontynuuj: () => { setTryb("zawodnik"); naKontynuujKZ?.(); }, naNowa: () => { setTryb("zawodnik"); naNowyZawodnik?.(); }, naWczytaj: naWczytajKZ ? () => { setTryb("zawodnik"); naWczytajKZ(); } : undefined };
  useEffect(() => { if (podStartem) return; const t = setTimeout(() => { ArkuszKariery.wczytaj().catch(() => { /* bez internetu: wczyta się przy otwarciu */ }); }, 2500); return () => clearTimeout(t); }, [podStartem]);
  const k = u.kafel, pol = u.kolumnyKafli === 4 ? (naTrening ? "16%" : "20%") : "42%", dwa = u.kolumnyKafli === 2, trzy = dwa && !!naTrening, dolny = trzy ? "30%" : pol; // z treningiem w niższym rzędzie stoją trzy kafle
  const kafle = [
    <Kafel key="m" u={u} szer={pol} wys={k.wys1} pismo={k.pismo1} pod={k.pod} tytul="Kariera menedżera" opis={jestM && glowny !== "menedzer" ? `W toku: ${klub!.nazwa}` : "Od klasy C po Ekstraklasę"} ikona="teczka" obraz={OBRAZY.kafel.menedzer} poz="50% 22%" na={() => setArkusz("menedzer")} />,
    naNowyZawodnik ? <Kafel key="z" u={u} szer={pol} wys={k.wys1} pismo={k.pismo1} pod={k.pod} tytul="Kariera zawodnika" opis={jestZ && glowny !== "zawodnik" ? `W toku: ${osobaKZ}` : "Od akademii do reprezentacji"} ikona="koszulka" obraz={OBRAZY.kafel.zawodnik} poz="50% 24%" na={() => setArkusz("zawodnik")} /> : null,
    naSzybki ? <Kafel key="s" u={u} szer={dolny} waski={trzy} wys={k.wys2} pismo={k.pismo2} pod={k.pod} tytul="Szybki mecz" opis="Dowolne drużyny, mecz na żywo w 3D" ikona="blyskawica" obraz={OBRAZY.kafel.mecz} poz="50% 58%" na={naSzybki} /> : null,
    naTrening ? <Kafel key="t" u={u} szer={dolny} waski={trzy} wys={k.wys2} pismo={k.pismo2} pod={k.pod} tytul="Trening" opis="Boisko, hala i plaża" ikona="pacholek" obraz={OBRAZY.kafel.trening} poz="50% 74%" na={naTrening} /> : null,
    <Kafel key="u" u={u} szer={dolny} waski={trzy} wys={k.wys2} pismo={k.pismo2} pod={k.pod} tytul="Ustawienia" opis="Muzyka, dźwięk i grafika" ikona="zebatka" obraz={OBRAZY.kafel.ustawienia} poz="50% 30%" na={() => setArkusz("ustawienia")} />,
  ];
  const krotko = u.typ !== "szeroki", fPaska = krotko ? 12 : u.maly.pismo * 0.9, cienNapisu = web({ textShadow: "0 1px 6px rgba(0,0,0,.9)" });
  const kreska = (n: Swiat) => <View style={{ height: 3, borderRadius: 2, backgroundColor: "rgba(255,255,255,.28)", overflow: "hidden" }}>{n === swiat ? createElement("div", { key: n + (podStartem ? 0 : 1), className: ruch ? "dzw-ruch" : undefined, style: { height: 3, background: AKCENT, transformOrigin: "0 50%", ...(ruch && !podStartem ? { animation: `dzw-pasek ${CZAS_SWIATA}ms linear both` } : {}) } }) : null}</View>;
  // które tło: na telefonie nazwa i trzy krótkie kreski (nie wchodzą na dłoń zawodnika), na szerokim ekranie trzy podpisane kreski
  const paski = <View accessibilityRole="tablist" style={{ flexDirection: "row", alignItems: "center", gap: krotko ? 6 : u.margines * 0.5 }}>{krotko ? <Text style={{ color: "#fff", fontSize: fPaska, fontWeight: "700", fontFamily: CZCIONKA, minWidth: 48, ...cienNapisu }}>{SWIATY.find(([n]) => n === swiat)![1]}</Text> : null}
    {SWIATY.map(([n, t]) => { const akt = n === swiat; return <Pressable key={n} onPress={() => setSwiat(n)} accessibilityRole="tab" accessibilityState={{ selected: akt }} accessibilityLabel={`Tło: ${t}`} hitSlop={{ top: 16, bottom: 16, left: 3, right: 3 }} style={{ width: krotko ? 24 : fPaska * 5.4, paddingVertical: krotko ? 8 : 4 }}>
      {krotko ? null : <Text style={{ color: akt ? "#fff" : "#a9bacd", fontSize: fPaska, fontWeight: "700", marginBottom: fPaska * 0.35, fontFamily: CZCIONKA, ...cienNapisu }}>{t}</Text>}{kreska(n)}</Pressable>; })}</View>;
  const zapisNadpis = glowny === "zawodnik" ? "Nowy zawodnik nadpisze autozapis kariery zawodnika (zapisy w „Wczytaj zawodnika” i kariera menedżera zostają)." : jestM ? "Nowa kariera nadpisze obecny autozapis (zapisy w „Wczytaj grę” zostają)." : null, szary = { color: "#a9b8c9", fontSize: 11, textAlign: "center" as const, fontFamily: CZCIONKA };
  const wysLogo = u.logo.napis * LOGO_NAPIS_WH[1] / LOGO_NAPIS_WH[0], goraListy = pion ? Math.max(8, H - B.gora - B.dol - u.gora - Math.max(u.logo.tarcza / ZNAK_PROPORCJE, u.okragly) - u.spod - u.blok - 34) : u.typ === "szeroki" ? u.odstep * 1.3 : u.odstep;
  const niski = u.typ === "niski", maska = `linear-gradient(180deg, transparent 0, #000 ${niski ? 6 : 12}px, #000 calc(100% - ${B.dol + (niski ? 2 : 14)}px), transparent calc(100% - ${Math.round(B.dol * 0.35)}px))`; // telefon poziomo: gaśnie dopiero pas pod paskiem domowym
  // dymek „Teraz gra” (Odtwarzacz.tsx) w menu schodzi pod nagłówek: nie zasłania logo ani przycisków dźwięku
  const podNaglowkiem = u.typ === "niski" ? 0 : Math.round(u.gora + Math.max(u.typ === "pion" ? u.logo.tarcza / ZNAK_PROPORCJE : 0, u.okragly) + 4);
  useEffect(() => { const r = document.documentElement.style; r.setProperty("--dz-dymek-nizej", `${podNaglowkiem}px`); return () => { r.removeProperty("--dz-dymek-nizej"); }; }, [podNaglowkiem]);
  const wjazd = (i: number) => (podStartem ? { opacity: 0 } : ruch ? web({ animation: `dzw-wjazd .42s cubic-bezier(.2,.8,.2,1) ${i * 55}ms both` }) : {});

  return <View style={{ flex: 1, backgroundColor: "#060b13" }}>
    {/* tło na cały ekran, także pod wyspą i paskiem domowym; wszystko, co się czyta i dotyka, stoi w bezpiecznej strefie */}
    {createElement("div", { "aria-hidden": true, style: { position: "fixed", inset: 0, overflow: "hidden", background: "#060b13", pointerEvents: "none" } },
      <TloMenu u={u} W={W} swiat={swiat} ruch={ruch} />,
      pion ? <Warstwa tlo="linear-gradient(180deg, rgba(4,8,15,.70) 0%, rgba(4,8,15,.06) 17%, rgba(4,8,15,0) 38%, rgba(6,11,19,.55) 54%, #060b13 66%)" /> : <Warstwa tlo="linear-gradient(180deg, rgba(4,8,15,.45) 0%, rgba(4,8,15,0) 24%)" />,
      <ZawodnikMenu adres={zdjecie} uklad={u.zawodnik} ruch={ruch} stan={stan} wolno={!podStartem} wstrzymany={!!arkusz} />,
      pion ? <Warstwa tlo={`linear-gradient(0deg, #060b13 0, #060b13 ${Math.round(u.zawodnik.dol - 2)}px, rgba(6,11,19,.82) ${Math.round(u.zawodnik.dol + u.zawodnik.wys * 0.08)}px, rgba(6,11,19,0) ${Math.round(u.zawodnik.dol + u.zawodnik.wys * 0.32)}px)`} />
        : <Warstwa tlo="linear-gradient(90deg, rgba(4,8,15,.94) 0%, rgba(4,8,15,.80) 38%, rgba(4,8,15,.16) 60%, rgba(4,8,15,0) 100%), linear-gradient(0deg, rgba(4,8,15,.85) 0%, rgba(4,8,15,0) 26%)" />)}
    {/* telefon poziomo: przyciski dźwięku stoją nad kaflami, nie na głowie zawodnika */}
    <View style={{ flexDirection: "row", alignItems: "center", justifyContent: "space-between", paddingTop: u.gora, paddingHorizontal: u.margines, zIndex: 3, ...(u.typ === "niski" ? { maxWidth: u.kolumna + 2 * u.margines } : {}) }}>
      <View style={{ flexDirection: "row", alignItems: "center", gap: u.logo.tarcza * 0.22 }}>
        {createElement("div", { "data-dzw": "tarcza", style: { position: "relative", width: u.logo.tarcza, height: u.logo.tarcza / ZNAK_PROPORCJE, opacity: podStartem ? 0 : 1 } }, <Obrazek src={uriZasobu(OBRAZY.znak)} styl={{ objectFit: "contain", transition: "none", filter: "drop-shadow(0 6px 14px rgba(0,0,0,.6))" }} />)}
        <View><View>{createElement("div", { "data-dzw": "napis", style: { width: u.logo.napis, height: wysLogo, opacity: podStartem ? 0 : 1 } }, <Image source={{ uri: LOGO_NAPIS }} style={{ width: u.logo.napis, height: wysLogo }} resizeMode="contain" />)}</View>
          {u.typ === "szeroki" ? <View style={wjazd(0)}><Text style={{ color: AKCENT, fontSize: Math.max(11, u.logo.napis * 0.052), fontWeight: "700", letterSpacing: u.logo.napis * 0.0195, textTransform: "uppercase", marginTop: u.logo.napis * 0.02, fontFamily: CZCIONKA_NAGLOWKA }}>{PODTYTUL_GRY}</Text></View> : null}</View>
      </View>
      <View style={wjazd(1)}><RogDzwieku rozmiar={u.okragly} /></View>
    </View>
    {/* lista sięga brzegu ekranu i tam łagodnie gaśnie (pod paskiem domowym nic się nie dotyka) */}
    <ScrollView style={{ flex: 1, marginBottom: -B.dol, ...web({ WebkitMaskImage: maska, maskImage: maska }) }} showsVerticalScrollIndicator={false} contentContainerStyle={{ paddingTop: goraListy, paddingBottom: 18 + B.dol, paddingHorizontal: u.margines, ...(pion ? { alignItems: "center" } : {}) }}>
      <View style={{ width: u.kolumna, maxWidth: "100%" }}>
        {pion ? <View style={[{ marginBottom: u.odstep }, wjazd(0)]}>{paski}</View> : null}
        <View style={wjazd(1)}>{karta}</View>
        {dwa ? <><View style={[{ flexDirection: "row", gap: u.odstep, marginTop: u.odstep }, wjazd(2)]}>{kafle.slice(0, 2)}</View><View style={[{ flexDirection: "row", gap: u.odstep, marginTop: u.odstep }, wjazd(3)]}>{kafle.slice(2)}</View></> : <View style={[{ flexDirection: "row", gap: u.odstep, marginTop: u.odstep }, wjazd(2)]}>{kafle}</View>}
        <View style={[{ flexDirection: "row", gap: u.odstep, marginTop: u.odstep }, wjazd(4)]}>
          {glowny ? <Maly u={u} ikona="tarczaPlus" tytul="Nowa kariera" na={naNowa} /> : naNowyZawodnik ? <Maly u={u} ikona="koszulka" tytul="Nowy zawodnik" na={naNowyZawodnik} /> : null}
          <Maly u={u} ikona="dyskietka" tytul="Wczytaj grę" na={naWczytaj} />{naWyzwania ? <Maly u={u} ikona="cel" tytul="Wyzwania" na={naWyzwania} /> : null}
        </View>
        <View style={wjazd(5)}>
          <PodpowiedzInstalacji />
          {okazja ? <Text style={{ color: AKCENT, fontSize: 12.5, fontWeight: "800", textAlign: pion ? "center" : "left", marginTop: pion ? 14 : niski ? ODSTEP_FAKTU : 10, fontFamily: CZCIONKA }}>{okazja}</Text> : null}
          <View style={{ marginTop: pion ? 14 : niski ? ODSTEP_FAKTU : 10, minHeight: u.fakt || undefined, justifyContent: "center", borderRadius: 12, paddingHorizontal: 12, paddingVertical: pion ? 9 : niski ? 4 : 7, borderWidth: 1, borderColor: "rgba(255,206,71,0.22)", backgroundColor: "rgba(20,22,24,0.62)" }}>
            {niski ? <View style={{ flexDirection: "row", alignItems: "flex-start", gap: 7 }}><Ikona nazwa="zarowka" rozmiar={14} kolor={AKCENT} /><Text style={{ flex: 1, color: K.tekst, fontSize: 12, lineHeight: 15, fontFamily: CZCIONKA }}><Text style={{ color: AKCENT, fontSize: 11, fontWeight: "900", letterSpacing: 1 }}>CZY WIESZ, ŻE… </Text>{ciek}</Text></View>
              : <View style={{ flexDirection: "row", alignItems: "center", gap: 6 }}><Ikona nazwa="zarowka" rozmiar={14} kolor={AKCENT} /><Text style={{ color: AKCENT, fontSize: 11, fontWeight: "900", letterSpacing: 1, fontFamily: CZCIONKA }}>CZY WIESZ, ŻE…</Text>{pion ? null : <Text style={{ flex: 1, color: K.tekst, fontSize: 12.5, fontFamily: CZCIONKA }}>{ciek}</Text>}</View>}
            {pion ? <Text style={{ color: K.tekst, fontSize: 12.5, marginTop: 3, fontFamily: CZCIONKA }}>{ciek}</Text> : null}</View>
          {zapisNadpis ? <Text style={[szary, { marginTop: pion ? 12 : niski ? u.stopka : 8, textAlign: pion ? "center" : "left" }]}>{zapisNadpis}</Text> : null}
          <View style={{ marginTop: pion ? 10 : niski && !zapisNadpis ? u.stopka : 5, flexDirection: pion ? "column" : "row", flexWrap: pion ? "nowrap" : "wrap", alignItems: "center", gap: pion ? 4 : 14, opacity: 0.85 }}>
            <Text style={szary}>{LICZBA_WOJEWODZTW_MENU} województw · od klasy C po Ekstraklasę{!grafika3D() ? " · 3D wyłączone w Ustawieniach" : ""}</Text>
            <Text style={szary}>© {new Date().getFullYear()} McPelle. All rights reserved.</Text>
            <Text accessibilityLabel={`Wersja gry ${tekstWersji()}`} style={szary}>{tekstWersji()}</Text></View>
        </View>
      </View>
    </ScrollView>
    {pion ? null : <View style={[{ position: "absolute", right: u.margines, bottom: u.typ === "szeroki" ? u.margines * 0.7 : 6, zIndex: 3 }, wjazd(5)]}>{paski}</View>}

    <ArkuszKariery widoczny={arkusz === "menedzer" || arkusz === "zawodnik"} okno={okno} naZamknij={() => setArkusz(null)} />
    <UstawieniaMenu widoczne={arkusz === "ustawienia"} naZamknij={() => setArkusz(null)} />
  </View>;
}
