// Przedmioty jako obrazy z 3D („wygląd 3D, koszt 2D”): trofea i medale z Blendera (gablota, lista trofeów, nagrody zawodnika,
// feta) oraz herb klubu jako emaliowana odznaka 3D (duże herby w nagłówkach i kartach). Do czasu gotowego obrazu i bez WebGL
// / przy lekkiej grafice — dotychczasowa grafika 2D (emoji, herb z pliku). Render raz (obrazPrzedmiotu.ts), potem z pamięci.
import { useEffect, useRef, useState, type ReactNode } from "react";
import { Image, Text, View } from "react-native";
import { obrazPrzedmiotu, obrazPrzedmiotuZPamieci, przedmioty3dWlaczone, pxPrzedmiotu, type OpcjePrzedmiotu } from "./obrazPrzedmiotu";

/** Obraz przedmiotu albo null (placeholder). */
export function useObrazPrzedmiotu(o: OpcjePrzedmiotu | null): string | null {
  const wl = !!o && przedmioty3dWlaczone();
  const klucz = o ? JSON.stringify(o) : "";
  const [obraz, setObraz] = useState<string | null>(() => (wl && o ? obrazPrzedmiotuZPamieci(o) : null));
  const zyje = useRef(true); useEffect(() => () => { zyje.current = false; }, []);
  useEffect(() => {
    if (!wl || !o) { setObraz(null); return; }
    const z = obrazPrzedmiotuZPamieci(o); if (z) { setObraz(z); return; }
    let aktualny = true;
    void obrazPrzedmiotu(o, { pilne: true, czeka: () => aktualny && zyje.current }).then((u) => { if (aktualny && zyje.current && u) setObraz(u); });
    return () => { aktualny = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [klucz, wl]);
  return obraz;
}

/** Wpis trofeum → opcje obrazu (null: tytuł / voucher bez przedmiotu — zostaje ikona 2D). */
export function opcjeTrofeum(t: { model3d?: string | null; forma?: string; medal?: "zloty" | "srebrny" | "brazowy"; rozgrywki?: string; kod?: string }, px: number): OpcjePrzedmiotu | null {
  if (t.model3d) return { rodzaj: "trofeum", model: t.model3d, forma: t.forma, szer: px, wys: px };
  if (t.forma === "medale" && t.medal) return { rodzaj: "medal", medal: t.medal, wstazka: /ekstraklasa/i.test(t.rozgrywki ?? "") || /^ekstraklasa/.test(t.kod ?? "") ? "#1b2a5c" : "#c8102e", szer: px, wys: px };
  if (t.forma === "puchar" || t.forma === "patera" || t.forma === "statuetka") return { rodzaj: "trofeum", forma: t.forma, szer: px, wys: px };
  return null;
}

/** Trofeum/medal 3D w miejscu ikony; `zapas` — dotychczasowa ikona (emoji) do czasu obrazu i bez 3D. */
export function Trofeum3D({ t, rozmiar = 24, zapas }: { t: Parameters<typeof opcjeTrofeum>[0]; rozmiar?: number; zapas: string }) {
  const o = opcjeTrofeum(t, pxPrzedmiotu(rozmiar));
  const obraz = useObrazPrzedmiotu(o);
  return (
    <View style={{ width: rozmiar, height: rozmiar, alignItems: "center", justifyContent: "center" }} accessibilityLabel={undefined}>
      {obraz ? <Image source={{ uri: obraz }} style={{ width: rozmiar, height: rozmiar }} resizeMode="contain" />
        : <Text style={{ fontSize: Math.round(rozmiar * 0.75), lineHeight: rozmiar }}>{zapas}</Text>}
    </View>
  );
}

/** Medal 3D (złoty/srebrny/brązowy) w miejscu emoji 🥇🥈🥉. */
export function Medal3D({ medal, rozmiar = 20, wstazka, zapas }: { medal: "zloty" | "srebrny" | "brazowy"; rozmiar?: number; wstazka?: string; zapas: string }) {
  const obraz = useObrazPrzedmiotu({ rodzaj: "medal", medal, wstazka, szer: pxPrzedmiotu(rozmiar), wys: pxPrzedmiotu(rozmiar) });
  return (
    <View style={{ width: rozmiar, height: rozmiar, alignItems: "center", justifyContent: "center" }}>
      {obraz ? <Image source={{ uri: obraz }} style={{ width: rozmiar, height: rozmiar }} resizeMode="contain" />
        : <Text style={{ fontSize: Math.round(rozmiar * 0.75), lineHeight: rozmiar }}>{zapas}</Text>}
    </View>
  );
}

/** Próg: herby od tego rozmiaru (nagłówki, karty meczu, klub) jako odznaka 3D; mniejsze (wiersze list) zostają 2D. */
export const PROG_HERBU_3D = 40;

/** Herb klubu jako emaliowana odznaka 3D. `children` — herb 2D (placeholder i zapas). */
export function Herb3D({ uri, kolor, rozmiar, children }: { uri: string; kolor?: string; rozmiar: number; children: ReactNode }) {
  const px = pxPrzedmiotu(rozmiar);
  const obraz = useObrazPrzedmiotu({ rodzaj: "herb", uri, kolor, szer: px, wys: px });
  const [zly, setZly] = useState<string | null>(null); // 2.1.17: obraz odznaki się nie wczytał (zwolniony blob:) → herb 2D, nie puste pole
  if (!obraz || zly === obraz) return <>{children}</>;
  return <Image source={{ uri: obraz }} style={{ width: "100%", height: "100%" }} resizeMode="contain" accessibilityIgnoresInvertColors onError={() => setZly(obraz)} />;
}
