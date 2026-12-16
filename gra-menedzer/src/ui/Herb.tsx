import { useState } from "react";
import { Image, Platform, View, type ImageSourcePropType } from "react-native";
import { HERBY } from "../data/herby";
import { barwyKlubu } from "../data/barwy";
import { rokZalozenia } from "../data/zalozenie";
import { HerbGenerowany } from "./HerbGen";
import { kluczHerbu, nazwaPierwszejDruzyny } from "./herbKlucz";
import type { Klub } from "../engine/types";
import { uriZasobu } from "./uriZasobu";

/** Obraz herbu klubu (uri) — do tekstur 3D (herb wtopiony w tkaninę stroju). */
export function uriHerbu(klub: Pick<Klub, "nazwa" | "herb" | "herbWlasny">): string | null {
  if (klub.herbWlasny) return klub.herbWlasny;
  const k = kluczHerbu(klub); return (k && uriZasobu(HERBY[k])) || null;
}

export { kluczHerbu, nazwaPierwszejDruzyny }; // logika klucza: ui/herbKlucz.ts (bez react-native)

export function Herb({ klub, rozmiar = 28, bezPoswiaty }: { klub: Klub; rozmiar?: number; /** na stroju: bez jasnej poświaty (na webie rysowała się jako szary kwadrat) */ bezPoswiaty?: boolean }) {
  if (klub.herbWlasny) // własny herb gracza (wgrany plik)
    return (
      <View style={{ width: rozmiar, height: rozmiar, alignItems: "center", justifyContent: "center" }}>
        <HerbWlasny klub={klub} rozmiar={rozmiar} />
      </View>
    );
  const klucz = kluczHerbu(klub); // HerbObraz key={klucz}: licznik nieudanych prób nie przechodzi na inny klub w tym samym miejscu listy
  const zrodlo = klucz ? HERBY[klucz] : undefined;
  if (zrodlo) {
    // Herb bez tła (wycięty, przezroczysty) — delikatna jasna poświata dla czytelności na ciemnym tle, bez pudełka.
    return (
      // na webie box-shadow rysował jasny kwadrat wokół pola herbu — tam poświata idzie po kształcie (drop-shadow wg kanału alfa)
      <View style={[{ width: rozmiar, height: rozmiar, alignItems: "center", justifyContent: "center" }, bezPoswiaty ? null : Platform.OS === "web" ? ({ filter: "drop-shadow(0 0 1.5px rgba(255,255,255,0.45))" } as object) : { shadowColor: "#ffffff", shadowOpacity: 0.55, shadowRadius: 3, shadowOffset: { width: 0, height: 0 } }]}>
        <HerbObraz key={klucz} zrodlo={zrodlo} klub={klub} rozmiar={rozmiar} />
      </View>
    );
  }
  // Brak pliku → oryginalny, proceduralny herb w prawdziwych barwach klubu (patrz HerbGen.tsx).
  const nazwa = nazwaPierwszejDruzyny(klub.nazwa) ?? klub.nazwa; // rezerwy bez pliku — ten sam emblemat co pierwsza drużyna
  const [tlo, akcent] = barwyKlubu(nazwa);
  return <HerbGenerowany nazwa={nazwa} tlo={tlo} akcent={akcent} rok={klub.zalozony ?? rokZalozenia(nazwa)} rozmiar={rozmiar} projekt={klub.herbProjekt} />;
}

/** Obraz herbu z ponowieniem: gdy pobranie się nie uda (np. chwilowy limit serwera), próbuje jeszcze 3 razy z przerwą,
 *  a potem pokazuje herb proceduralny w barwach klubu — nigdy puste pole. */
function HerbObraz({ zrodlo, klub, rozmiar }: { zrodlo: ImageSourcePropType; klub: Klub; rozmiar: number }) {
  const [proba, setProba] = useState(0);
  if (proba > 3) {
    const nazwa = nazwaPierwszejDruzyny(klub.nazwa) ?? klub.nazwa;
    const [tlo, akcent] = barwyKlubu(nazwa);
    return <HerbGenerowany nazwa={nazwa} tlo={tlo} akcent={akcent} rok={klub.zalozony ?? rokZalozenia(nazwa)} rozmiar={rozmiar} projekt={klub.herbProjekt} />;
  }
  const src: ImageSourcePropType = proba > 0 && typeof zrodlo === "object" && zrodlo && "uri" in (zrodlo as object)
    ? { ...(zrodlo as { uri: string }), uri: (zrodlo as { uri: string }).uri + ((zrodlo as { uri: string }).uri.includes("?") ? "&" : "?") + "p=" + proba }
    : zrodlo;
  const obraz = <Image key={proba} source={src} style={proba > 0 ? { position: "absolute", width: "100%", height: "100%" } : { width: "100%", height: "100%" }} resizeMode="contain"
    onError={() => setTimeout(() => setProba((p) => p + 1), 1500 * (proba + 1))} />;
  if (proba === 0) return obraz;
  // po pierwszym błędzie (np. 404 po podmianie pliku w trakcie budowy) od razu herb proceduralny pod spodem — udane ponowienie go przykryje
  const nazwa = nazwaPierwszejDruzyny(klub.nazwa) ?? klub.nazwa;
  const [tlo, akcent] = barwyKlubu(nazwa);
  return (
    <View style={{ width: rozmiar, height: rozmiar, alignItems: "center", justifyContent: "center" }}>
      <HerbGenerowany nazwa={nazwa} tlo={tlo} akcent={akcent} rok={klub.zalozony ?? rokZalozenia(nazwa)} rozmiar={rozmiar} projekt={klub.herbProjekt} />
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
