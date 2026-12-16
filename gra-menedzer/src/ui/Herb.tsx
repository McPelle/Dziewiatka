import { useEffect, useRef, useState } from "react";
import { AppState, Image, Platform, View, type ImageSourcePropType } from "react-native";
import { naWznowienie, odstepPonowienia, widokHerbu, wznowHerby } from "./herbPonawianie";
import { HERBY } from "../data/herby";
import { HERBY_OBCE } from "../data/herbyObce";
import { HERB_PO_NAZWIE } from "../data/herbyNazwy";
import { barwyKlubu } from "../data/barwy";
import { rokZalozenia } from "../data/zalozenie";
import { HerbGenerowany } from "./HerbGen";
import { kluczHerbuKlubuObcego } from "./herbZNazwy";
import type { Klub } from "../engine/types";
import { uriZasobu } from "./uriZasobu";

/** Obraz herbu klubu (uri) — do tekstur 3D (herb wtopiony w tkaninę stroju). */
export function uriHerbu(klub: Pick<Klub, "nazwa" | "herb" | "herbWlasny">): string | null {
  if (klub.herbWlasny) return klub.herbWlasny;
  const k = kluczHerbu(klub); return (k && uriZasobu(HERBY[k])) || null;
}

const REZERWA = /\s+(II|III|IV|2|3)(?=\s|\/|$)/;
/** Nazwa pierwszej drużyny dla zespołu rezerw („Arka II Gdynia” → „Arka Gdynia”, „Cracovia II” → „Cracovia”). */
export function nazwaPierwszejDruzyny(nazwa: string): string | null {
  if (!REZERWA.test(nazwa)) return null;
  return nazwa.replace("II/KS", "KS").replace(REZERWA, "").replace(/\s+/g, " ").trim();
}
/** Klucz herbu klubu: rezerwy → herb pierwszej drużyny; potem pole `herb`; potem mapa po nazwie (wszystkie województwa). */
export function kluczHerbu(klub: Pick<Klub, "nazwa" | "herb">): string | undefined {
  const pierwsza = nazwaPierwszejDruzyny(klub.nazwa);
  if (pierwsza && HERB_PO_NAZWIE[pierwsza] && HERBY[HERB_PO_NAZWIE[pierwsza]]) return HERB_PO_NAZWIE[pierwsza];
  if (klub.herb && HERBY[klub.herb]) return klub.herb;
  if (klub.herb?.startsWith("obcy-") && HERBY_OBCE[klub.herb]) { HERBY[klub.herb] = HERBY_OBCE[klub.herb]; return klub.herb; } // klub-gość z pucharów (oryginalny herb obcy)
  const k = HERB_PO_NAZWIE[klub.nazwa];
  if (k && HERBY[k]) return k;
  // klub obcy w świecie gry (klub-gość pucharów) bez pola `herb` (stare zapisy, kluby bez herbu w danych) → oryginał po nazwie i kraju
  const o = kluczHerbuKlubuObcego(klub);
  if (o && !HERBY[o] && HERBY_OBCE[o]) HERBY[o] = HERBY_OBCE[o];
  return o && HERBY[o] ? o : undefined;
}

export function Herb({ klub, rozmiar = 28, bezPoswiaty }: { klub: Klub; rozmiar?: number; /** na stroju: bez jasnej poświaty (na webie rysowała się jako szary kwadrat) */ bezPoswiaty?: boolean }) {
  if (klub.herbWlasny) // własny herb gracza (wgrany plik)
    return (
      <View style={{ width: rozmiar, height: rozmiar, alignItems: "center", justifyContent: "center" }}>
        <HerbWlasny klub={klub} rozmiar={rozmiar} />
      </View>
    );
  const klucz = kluczHerbu(klub);
  const zrodlo = klucz ? HERBY[klucz] : undefined;
  if (zrodlo) {
    // Herb bez tła (wycięty, przezroczysty) — delikatna jasna poświata dla czytelności na ciemnym tle, bez pudełka.
    return (
      // na webie box-shadow rysował jasny kwadrat wokół pola herbu — tam poświata idzie po kształcie (drop-shadow wg kanału alfa)
      <View style={[{ width: rozmiar, height: rozmiar, alignItems: "center", justifyContent: "center" }, bezPoswiaty ? null : Platform.OS === "web" ? ({ filter: "drop-shadow(0 0 1.5px rgba(255,255,255,0.45))" } as object) : { shadowColor: "#ffffff", shadowOpacity: 0.55, shadowRadius: 3, shadowOffset: { width: 0, height: 0 } }]}>
        <HerbObraz zrodlo={zrodlo} rozmiar={rozmiar} />
      </View>
    );
  }
  // Brak pliku → oryginalny, proceduralny herb w prawdziwych barwach klubu (patrz HerbGen.tsx).
  const nazwa = nazwaPierwszejDruzyny(klub.nazwa) ?? klub.nazwa; // rezerwy bez pliku — ten sam emblemat co pierwsza drużyna
  const [tlo, akcent] = barwyKlubu(nazwa);
  return <HerbGenerowany nazwa={nazwa} tlo={tlo} akcent={akcent} rok={klub.zalozony ?? rokZalozenia(nazwa)} rozmiar={rozmiar} projekt={klub.herbProjekt} />;
}

// zdarzenia wznowienia (raz na aplikację): powrót na pierwszy plan (AppState — iOS, Android, web) i odzyskanie sieci (web: „online”)
let _podpieto = false;
function podepnijWznowienie() {
  if (_podpieto) return; _podpieto = true;
  try { AppState.addEventListener("change", (st) => { if (st === "active") wznowHerby(); }); } catch { /* środowisko bez AppState */ }
  if (Platform.OS === "web" && typeof window !== "undefined") window.addEventListener("online", () => wznowHerby());
}

/** Neutralny cień tarczy — pole herbu w czasie ponawiania pobrania (bez inicjałów i barw: to nie jest herb). */
function CienTarczy({ rozmiar }: { rozmiar: number }) {
  return <View accessibilityLabel="Herb" style={{ width: rozmiar * 0.78, height: rozmiar * 0.9, borderTopLeftRadius: rozmiar * 0.12, borderTopRightRadius: rozmiar * 0.12, borderBottomLeftRadius: rozmiar * 0.4, borderBottomRightRadius: rozmiar * 0.4, backgroundColor: "rgba(255,255,255,0.08)", borderWidth: 1, borderColor: "rgba(255,255,255,0.14)" }} />;
}

/** Obraz herbu z ponowieniem (herbPonawianie): po błędzie pobrania ponawia z narastającym odstępem (1 s, 3 s, 10 s, potem co 30 s)
 *  i od razu po powrocie aplikacji na pierwszy plan / odzyskaniu sieci; w czasie oczekiwania — neutralny cień tarczy. Oryginał
 *  nigdy nie zamienia się na stałe w herb generowany. */
function HerbObraz({ zrodlo, rozmiar }: { zrodlo: ImageSourcePropType; rozmiar: number }) {
  const [bledy, setBledy] = useState(0), [proba, setProba] = useState(0), [wczytany, setWczytany] = useState(false);
  const zegar = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => { if (zegar.current) clearTimeout(zegar.current); }, []);
  useEffect(() => {
    if (bledy === 0 || wczytany) return;
    podepnijWznowienie();
    const ponow = () => { if (zegar.current) { clearTimeout(zegar.current); zegar.current = null; } setProba((p) => p + 1); };
    const odpinanie = naWznowienie(ponow);
    zegar.current = setTimeout(ponow, odstepPonowienia(bledy));
    return () => { odpinanie(); if (zegar.current) { clearTimeout(zegar.current); zegar.current = null; } };
  }, [bledy, wczytany]);
  const src: ImageSourcePropType = proba > 0 && typeof zrodlo === "object" && zrodlo && "uri" in (zrodlo as object)
    ? { ...(zrodlo as { uri: string }), uri: (zrodlo as { uri: string }).uri + ((zrodlo as { uri: string }).uri.includes("?") ? "&" : "?") + "p=" + proba }
    : zrodlo;
  const widok = widokHerbu({ maOryginal: true, bledy, wczytany });
  const obraz = <Image key={proba} source={src} style={widok === "cien" ? { position: "absolute", width: "100%", height: "100%" } : { width: "100%", height: "100%" }} resizeMode="contain"
    onLoad={() => setWczytany(true)} onError={() => { setWczytany(false); setBledy((b) => b + 1); }} />;
  if (widok === "obraz") return obraz;
  return (
    <View style={{ width: rozmiar, height: rozmiar, alignItems: "center", justifyContent: "center" }}>
      <CienTarczy rozmiar={rozmiar} />
      {obraz}
    </View>
  );
}

/** Własny herb gracza (wgrany plik) — gdy obraz się nie wczyta, herb proceduralny w barwach klubu zamiast pustego pola. */
function HerbWlasny({ klub, rozmiar }: { klub: Klub; rozmiar: number }) {
  const [blad, setBlad] = useState(false);
  if (blad) { const [tlo, akcent] = barwyKlubu(klub.nazwa); return <HerbGenerowany nazwa={klub.nazwa} tlo={tlo} akcent={akcent} rok={klub.zalozony ?? rokZalozenia(klub.nazwa)} rozmiar={rozmiar} projekt={klub.herbProjekt} />; }
  return <Image source={{ uri: klub.herbWlasny }} style={{ width: "100%", height: "100%" }} resizeMode="contain" onError={() => setBlad(true)} />;
}
