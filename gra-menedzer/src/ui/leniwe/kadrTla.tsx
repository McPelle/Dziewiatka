// Zapamiętany kadr sceny 3D tła menu (łatka 1.6.1): stadion 3D włącza się chwilę po pokazaniu menu (osobny kawałek JS,
// budowa sceny), więc menu od razu pokazuje ostatnią klatkę tej sceny z poprzedniego uruchomienia — a żywe 3D płynnie
// przechodzi z niej, bez mignięcia rysunkiem 2D. Pierwsze uruchomienie (brak kadru) — rysunek 2D jak dotąd.
// Ten plik jest w paczce startowej: bez three.js, tylko localStorage i <Image>.
import { ActivityIndicator, Image, Text, View } from "react-native";
import { TloStadion } from "../TloStadion";

// 2.1.23: nowy klucz — stary mógł przechować kadr z białą płytą zamiast murawy (stary wpis jest usuwany, to tylko obrazek)
export const KLUCZ_KADRU_MENU = "dz_kadr_menu2";
try { if (typeof window !== "undefined") window.localStorage?.removeItem("dz_kadr_menu"); } catch { /* */ }

export function odczytajKadr(klucz = KLUCZ_KADRU_MENU): string | null {
  try { const v = typeof window !== "undefined" ? window.localStorage?.getItem(klucz) : null; return v && v.startsWith("data:image/") ? v : null; } catch { return null; }
}

/** Zapis klatki z płótna WebGL (wołać zaraz po renderer.render — bez preserveDrawingBuffer bufor jest jeszcze ważny). */
export function zapiszKadr(zrodlo: HTMLCanvasElement, klucz = KLUCZ_KADRU_MENU, maks = 540, minDl = 20000): boolean {
  try {
    const w = Math.min(maks, zrodlo.width), h = Math.round(zrodlo.height * (w / Math.max(1, zrodlo.width)));
    if (!w || !h) return false;
    const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
    const g = cv.getContext("2d"); if (!g) return false;
    g.drawImage(zrodlo, 0, 0, w, h);
    const url = cv.toDataURL("image/jpeg", 0.72);
    if (url.length > minDl && url.length < 400000) { window.localStorage?.setItem(klucz, url); return true; } // pusta (czarna) klatka jest bardzo mała — nie zapisuj
  } catch { /* brak miejsca lub tryb prywatny — zostaje rysunek 2D */ }
  return false;
}

// ——— P9 (pkt 61): PRERENDER KAŻDEJ SCENY 3D — ta sama zasada co tło menu, dla konferencji, rozmów, szatni, prezentacji,
// biura i stadionu klubu: ekran od razu pokazuje ostatni kadr tej sceny (zanim dojdzie three.js i modele), żywe 3D płynnie
// przechodzi z niego, a urządzenie BEZ WebGL (albo po utracie kontekstu) zostaje przy statycznym kadrze zamiast pustej ramki.
// Kadry: localStorage, JPEG ≤ 480 px (~20–60 kB), najwyżej MAKS_KADROW scen naraz (najstarsze usuwane).
const INDEKS_KADROW = "dz_kadry_idx", MAKS_KADROW = 12;
/** Klucz kadru sceny: nazwa sceny z fabryki renderera + kontekst (klub — inny herb i barwy). */
export const kluczKadruSceny = (scena: string, kontekst?: string | number | null) => `dz_kadr_${scena}${kontekst != null && kontekst !== "" ? `_${kontekst}` : ""}`;
/** Zapis kadru sceny (wołać zaraz po narysowaniu klatki). Zwraca true, gdy zapisano. */
export function zapiszKadrSceny(zrodlo: HTMLCanvasElement, klucz: string): boolean {
  if (!zapiszKadr(zrodlo, klucz, 480, 6000)) return false;
  try {
    const ls = window.localStorage; let idx: string[] = []; try { idx = JSON.parse(ls.getItem(INDEKS_KADROW) || "[]"); } catch { idx = []; }
    idx = idx.filter((k) => k !== klucz); idx.push(klucz);
    while (idx.length > MAKS_KADROW) { const st = idx.shift(); if (st) ls.removeItem(st); }
    ls.setItem(INDEKS_KADROW, JSON.stringify(idx));
  } catch { /* */ }
  return true;
}

/**
 * Prerender sceny w ekranie: zapamiętany kadr (statyczny obraz z 3D) z napisem albo — gdy kadru jeszcze nie ma — ramka wczytywania.
 * `statyczny` — urządzenie bez 3D (brak WebGL / utrata kontekstu): kadr bez kółka, z dyskretnym podpisem.
 */
export function KadrSceny({ klucz, wysokosc, proporcja, napis = "Wczytywanie grafiki 3D…", statyczny }: { klucz: string; wysokosc?: number; proporcja?: number; napis?: string; statyczny?: boolean }) {
  const k = odczytajKadr(klucz);
  const ramka = { width: "100%" as const, ...(wysokosc ? { height: wysokosc } : { aspectRatio: proporcja ?? 16 / 9 }), borderRadius: 12, overflow: "hidden" as const, backgroundColor: "#0b1a12" };
  if (!k) return (
    <View style={[ramka, { alignItems: "center", justifyContent: "center" }]}>
      {statyczny ? null : <ActivityIndicator color="#ffce47" />}
      <Text style={{ color: "#9fb3a6", fontSize: 12, marginTop: 8 }}>{statyczny ? "Grafika 3D niedostępna na tym urządzeniu" : napis}</Text>
    </View>
  );
  return (
    <View style={ramka}>
      <Image source={{ uri: k }} style={{ width: "100%", height: "100%" }} resizeMode="cover" />
      {statyczny ? null : <View style={{ position: "absolute", right: 8, bottom: 8, flexDirection: "row", alignItems: "center", gap: 6, backgroundColor: "rgba(0,0,0,0.45)", borderRadius: 10, paddingHorizontal: 8, paddingVertical: 4 }}>
        <ActivityIndicator size="small" color="#ffce47" /><Text style={{ color: "#e8eef5", fontSize: 11 }}>3D…</Text>
      </View>}
    </View>
  );
}

/** Zastępcze tło menu: zapamiętany kadr sceny 3D albo (pierwsze uruchomienie) rysunek 2D. */
export function TloMenuZKadru({ klucz = KLUCZ_KADRU_MENU }: { klucz?: string }) {
  const k = odczytajKadr(klucz);
  if (!k) return <TloStadion />;
  return <View style={{ flex: 1, width: "100%", height: "100%", backgroundColor: "#05080e" }}><Image source={{ uri: k }} style={{ width: "100%", height: "100%" }} resizeMode="cover" /></View>;
}
