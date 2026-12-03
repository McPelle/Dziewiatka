import type { ReactNode } from "react";
import { Image, Text, View } from "react-native";
import { CZCIONKA, web } from "./styl";
import { plikLogo, useKontrastLogo } from "./kontrastLogo";
import { kluczLogoLigi } from "./logoKlucz";
import { LOGA_LIG_GEN, LOGA_LIG_WZORY } from "./logaLigGen";
export { kluczLogoLigi };

// Oryginalne logo rozgrywek szczebla centralnego (PKO BP Ekstraklasa, Betclic 1./2./3. Liga) — z Transfermarktu (użytek prywatny).
// Niższe ligi (IV liga → klasa B) nie mają jednolitych logotypów — prowadzą je wojewódzkie ZPN: pokazujemy plakietkę ligi.
const LOGA = {
  ekstraklasa: require("../../assets/ligi/ekstraklasa.png"),
  l1: require("../../assets/ligi/1liga.png"),
  l2: require("../../assets/ligi/2liga.png"),
  l3: require("../../assets/ligi/3liga.png"),
  superpuchar: require("../../assets/ligi/superpuchar.png"),
  pucharpolski: require("../../assets/ligi/pucharpolski.png"),
  lm: require("../../assets/ligi/ligamistrzow.png"),
  le: require("../../assets/ligi/ligaeuropy.png"),
  lk: require("../../assets/ligi/ligakonferencji.png"),
  ekstraklasaZnak: require("../../assets/ligi/ekstraklasa_znak.png"),
  zpnPom: require("../../assets/ligi/zpn_pomorski.png"),
  zpnKp: require("../../assets/ligi/zpn_kujawsko.png"),
  zpnZach: require("../../assets/ligi/zpn_zachodnio.png"),
  zpnMal: require("../../assets/ligi/zpn_malopolski.png"),
  l4Kp: require("../../assets/ligi/4liga_kujawsko.png"),
  l4Zach: require("../../assets/ligi/4liga_zachodnio.png"),
  zpnWm: require("../../assets/ligi/zpn_warminsko.png"),
  zpnLub: require("../../assets/ligi/zpn_lubuski.png"),
  zpnOpo: require("../../assets/ligi/zpn_opolski.png"),
  zpnDol: require("../../assets/ligi/zpn_dolnoslaski.png"),
  zpnSla: require("../../assets/ligi/zpn_slaski.png"),
  l4Sla: require("../../assets/ligi/4liga_slaska.png"),
  aZyw: require("../../assets/ligi/a_zywiec.png"),
  bZyw: require("../../assets/ligi/b_zywiec.png"),
  l4Dol: require("../../assets/ligi/4liga_dolnoslaska.png"),
  okrDol: require("../../assets/ligi/okr_dolnoslaska.png"),
  aDol: require("../../assets/ligi/a_dolnoslaska.png"),
  bDol: require("../../assets/ligi/b_dolnoslaska.png"),
  l4Opo: require("../../assets/ligi/4liga_opolska.png"),
  okrOpo: require("../../assets/ligi/okr_opolska.png"),
  aOpo: require("../../assets/ligi/klasaA_opolska.png"),
  bOpo: require("../../assets/ligi/klasaB_opolska.png"),
  zpnPod: require("../../assets/ligi/zpn_podlaski.png"),
  l4Wm: require("../../assets/ligi/4liga_warminsko.png"),
  ppWm: require("../../assets/ligi/puchar_warminsko.png"),
  l4Mal: require("../../assets/ligi/4liga_malopolska.png"),
  // ZPN 6 województw z generatora — oryginalne znaki związków (źródła: scripts/herby-logotypy/dane/zrodla_logotypow.json)
  zpnMaz: require("../../assets/ligi/zpn_mazowiecki.png"),
  zpnPkr: require("../../assets/ligi/zpn_podkarpacki.png"),
  zpnLbl: require("../../assets/ligi/zpn_lubelski.png"),
  zpnSwk: require("../../assets/ligi/zpn_swietokrzyski.png"),
  zpnWlkp: require("../../assets/ligi/zpn_wielkopolski.png"),
  zpnLdz: require("../../assets/ligi/zpn_lodzki.png"),
};
// proporcje (szerokość / wysokość) wyciętych logo — bez tła, jasne wersje dla ciemnego interfejsu
const PROP: Record<keyof typeof LOGA, number> = { ekstraklasa: 4.65, ekstraklasaZnak: 0.99, l1: 0.92, l2: 0.92, l3: 0.924, superpuchar: 0.835, pucharpolski: 0.575, lm: 1.05, le: 0.685, lk: 1.01, zpnPom: 1, zpnKp: 0.985, zpnZach: 1, zpnMal: 0.835, l4Kp: 0.785, l4Zach: 3.213, zpnWm: 0.756, l4Mal: 0.662, zpnPod: 0.835, l4Wm: 0.753, ppWm: 0.654, zpnLub: 0.989, zpnOpo: 1.06, l4Opo: 1.302, okrOpo: 0.982, aOpo: 1.035, bOpo: 1.0, zpnDol: 0.809, zpnSla: 1, l4Sla: 1.712, aZyw: 2.107, bZyw: 2.107, l4Dol: 0.875, okrDol: 1, aDol: 1, bDol: 1, zpnMaz: 0.994, zpnPkr: 0.949, zpnLbl: 0.982, zpnSwk: 0.895, zpnWlkp: 1, zpnLdz: 0.988 };
/** Źródło obrazu emblematu ligi (bez renderu) — generator naszywek (ui/naszywkiObraz.ts). `zpn` = znak związku (puchary ZPN). */
export function zrodloLogoLigi(nazwa: string, poziom?: number, zpn?: boolean): { src: unknown; prop: number; plik?: string } | null {
  const dokl = zpn ? undefined : LOGA_LIG_GEN?.[nazwa];
  const wz = zpn || dokl ? undefined : (LOGA_LIG_WZORY ?? []).find(([w]) => w.test(nazwa));
  const g = dokl ?? wz?.[1];
  if (g) return { src: g.src, prop: g.prop, plik: plikLogo(dokl ? { nazwa } : { wzor: wz?.[0] }) };
  const k = kluczLogoLigi(nazwa, zpn ? undefined : poziom);
  return k ? { src: LOGA[k], prop: PROP[k], plik: plikLogo({ klucz: k }) } : null;
}
/** Zasób logo rozgrywek po kluczu (ekstraklasaZnak, l1–l3, pucharpolski, superpuchar, lm, le, lk). `plik` — klucz w generatorze kontrastu. */
export function zrodloZasobuLigi(klucz: keyof typeof LOGA): { src: unknown; prop: number; plik?: string } { return { src: LOGA[klucz], prop: PROP[klucz], plik: plikLogo({ klucz }) }; }
/** Nazwa, po której dobieramy logo całego SZCZEBLA (kafelek „Klasa A” w wyborze województwa): gdy wszystkie grupy szczebla
 *  mają ten sam oryginalny emblemat (np. PROTON A Klasa WZPN, KEEZA ŚZPN, klasy DZPN/OZPN) — nazwa pierwszej grupy; gdy grupy mają
 *  różne emblematy (podokręgi) albo żadna go nie ma — `zapas` (znak związku województwa). */
export function nazwaLogoSzczebla(grupy: string[], zapas: string): string {
  const znak = (n: string) => { const g = LOGA_LIG_GEN?.[n] ?? (LOGA_LIG_WZORY ?? []).find(([w]) => w.test(n))?.[1]; return g ? g.src : kluczLogoLigi(n); };
  if (!grupy.length) return zapas;
  const z0 = znak(grupy[0]);
  return z0 != null && grupy.every((n) => znak(n) === z0) ? grupy[0] : zapas;
}
/** Plakietka logo: tło i obrys z generatora kontrastu (scripts/loga-lig/kontrast.py → src/data/kontrastLogoLig.ts), żeby emblemat
 *  NIGDY nie zlewał się z tłem interfejsu. `plakietka`: true = zaokrąglony kafelek, "kolo" = okrągła odznaka (np. róg herbu). */
const BEZ_TLA = true;
export type RodzajPlakietki = boolean | "kolo";
function Plakietka({ plik, src, rodzaj, szer, wys, rozmiar, cien, children }: { plik?: string; src: unknown; rodzaj: RodzajPlakietki; szer: number; wys: number; rozmiar: number; cien?: boolean; children: (halo?: string, hs?: number) => ReactNode }) {
  const k = useKontrastLogo(plik, src, !!rodzaj);
  if (!rodzaj) return <>{children()}</>;
  // Decyzja gracza: emblematy lig i ZPN zawsze BEZ TŁA (jak oryginały wycięte z tła). Kontrast z tłem interfejsu daje tylko
  // cienka poświata wokół sylwetki (halo z generatora kontrastu; logo ciemne → jasna poświata). Kafelek poniżej nieużywany.
  // halo/hs liczy scripts/loga-lig/kontrast.py względem ciemnego UI (sylwetka < 3:1 z granatem) — logo bez wpisu: pomiar w przeglądarce
  if (BEZ_TLA) return <>{children(k.halo, k.hs)}</>;
  const pad = Math.max(2, Math.round(rozmiar * 0.16));
  const kolo = rodzaj === "kolo";
  const bok = kolo ? Math.max(szer, wys) * 1.18 + pad * 2 : 0; // koło mieści prostokąt logo (przekątna ≈ 1,2 × dłuższy bok dla logo ~kwadratowych)
  return (
    <View style={[{ alignItems: "center", justifyContent: "center", backgroundColor: k.tlo, borderWidth: Math.max(1, rozmiar / 22), borderColor: k.obrys },
      kolo ? { width: bok, height: bok, borderRadius: bok / 2 } : { paddingHorizontal: pad, paddingVertical: pad * 0.8, borderRadius: Math.max(4, rozmiar * 0.26) },
      cien === false ? null : web({ boxShadow: k.jasne ? "0 1px 4px rgba(0,0,0,0.55)" : "0 1px 4px rgba(0,0,0,0.55), inset 0 1px 0 rgba(255,255,255,0.10)" })]}>
      {children(k.halo, k.hs)}
    </View>
  );
}
// poświata: (hs + 1) warstw drop-shadow 0,7 px — im ciemniejsza sylwetka, tym wyraźniejszy jasny kontur
const stylHalo = (halo?: string, hs = 1) => (halo ? web({ filter: Array.from({ length: Math.min(2, hs + 1) }, () => `drop-shadow(0 0 0.7px ${halo})`).join(" ") }) : null);

export function LogoLigi({ nazwa, poziom, rozmiar = 28, znak, maxSzer, plakietka, cien }: { nazwa: string; poziom?: number; rozmiar?: number; znak?: boolean; maxSzer?: number; plakietka?: RodzajPlakietki; cien?: boolean }) {
  // oficjalny emblemat grupy (np. mazowieckie ligi MZPN) albo całego szczebla województwa (wzór nazwy) — przed znakiem związku
  // `?? []`: plik logaLigGen.ts jest generowany (scripts/herby-logotypy) — build ze starszą wersją bez wzorów nie wywraca ekranu
  const dokl = LOGA_LIG_GEN?.[nazwa];
  const wz = dokl ? undefined : (LOGA_LIG_WZORY ?? []).find(([w]) => w.test(nazwa));
  const g = dokl ?? wz?.[1];
  if (g) {
    const szer = Math.min(rozmiar * g.prop, maxSzer ?? rozmiar * 1.6); // szerokie emblematy (np. WZPN ~2,9:1) nie wychodzą poza miejsce
    const plik = plikLogo(dokl ? { nazwa } : { wzor: wz?.[0] });
    return <Plakietka plik={plik} src={g.src} rodzaj={plakietka ?? false} szer={szer} wys={szer / g.prop} rozmiar={rozmiar} cien={cien}>{(halo, hs) => <Image source={g.src} style={[{ width: szer, height: szer / g.prop, resizeMode: "contain" }, stylHalo(halo, hs)]} />}</Plakietka>;
  }
  const k0 = kluczLogoLigi(nazwa, poziom); const k = k0 === "ekstraklasa" && znak ? "ekstraklasaZnak" : k0; // znak = sama piłka Ekstraklasy (małe miejsca)
  if (k) {
    // szerokie logo nie może wychodzić poza swoje miejsce: maks. 1,6× wysokości (pełne logo Ekstraklasy — wyjątek, ma własną ramkę)
    const maks = maxSzer ?? (k === "ekstraklasa" ? Infinity : rozmiar * 1.6);
    const szer = Math.min(rozmiar * PROP[k], maks);
    const wys = szer / PROP[k];
    return <Plakietka plik={plikLogo({ klucz: k })} src={LOGA[k]} rodzaj={plakietka ?? false} szer={szer} wys={wys} rozmiar={rozmiar} cien={cien}>{(halo, hs) => <Image source={LOGA[k]} style={[{ width: szer, height: wys, resizeMode: "contain" }, stylHalo(halo, hs)]} />}</Plakietka>;
  }
  const skrot = /Puchar|PP/i.test(nazwa) ? "🏆" : /IV liga/i.test(nazwa) ? "IV" : /V liga/i.test(nazwa) ? "V" : /okręg/i.test(nazwa) ? "OKR" : /klasa A|A klasa/i.test(nazwa) ? "A" : /klasa B|B klasa/i.test(nazwa) ? "B" : /klasa C|C klasa/i.test(nazwa) ? "C" : "•";
  // plakietka generowana (brak oryginału) — sama jest plakietką: granat z białym obrysem (kontrast 12:1) + cień jak u pozostałych
  return (
    <View style={[{ width: rozmiar, height: rozmiar, borderRadius: plakietka === "kolo" ? rozmiar / 2 : rozmiar * 0.22, backgroundColor: "#1d3d8f", borderWidth: 1.5, borderColor: "#fff", alignItems: "center", justifyContent: "center" }, plakietka && cien !== false ? web({ boxShadow: "0 1px 4px rgba(0,0,0,0.55)" }) : null]}>
      <Text style={{ color: "#fff", fontWeight: "900", fontSize: rozmiar * (skrot.length > 2 ? 0.3 : 0.42), fontFamily: CZCIONKA }}>{skrot}</Text>
    </View>
  );
}
