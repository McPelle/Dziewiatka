// Sceny 3D i ekrany z 3D ładowane przy pierwszym użyciu (osobne kawałki JS: three.js, modele GLB, tekstury, otoczenie OSM).
// Paczka startowa gry nie zawiera silnika 3D — menu pokazuje się od razu (z tłem 2D), a 3D dochodzi w tle.
// Te same nazwy i właściwości co oryginały w src/ui/three/* — w ekranach zmienia się tylko ścieżka importu.
import { ActivityIndicator, Text, View } from "react-native";
import type * as Mecz from "../three/Mecz3D";
import type * as Szatnia from "../three/Szatnia3D";
import type * as Cwiczenia from "../three/Cwiczenia3D";
import type * as Menu from "../three/Stadion3DMenu";
import type * as Biuro from "../three/Biuro3D";
import type * as Widok from "../three/Stadion3DWidok";
import type * as Baza from "../three/BazaTreningowa3D";
import type * as Trofea from "../three/Trofea3D";
import type * as Prez from "../three/Prezentacja3D";
import type * as Konf from "../Konferencja";
import type * as Rozm from "../Rozmowa";
import type * as Muz from "../Muzeum";
import type * as Kar from "../KarieraTrenera";
import { TloStadion } from "../TloStadion";
import { leniwy } from "./leniwy";

type Props<T> = T extends (p: infer P) => any ? P : never;

/** Ramka „wczytywanie 3D" o wysokości sceny — żeby układ ekranu nie skakał. */
function Wczytywanie({ wysokosc = 220, napis = "Wczytywanie grafiki 3D…" }: { wysokosc?: number; napis?: string }) {
  return (
    <View style={{ height: wysokosc, borderRadius: 12, backgroundColor: "#0b1a12", alignItems: "center", justifyContent: "center" }}>
      <ActivityIndicator color="#ffce47" />
      <Text style={{ color: "#9fb3a6", fontSize: 12, marginTop: 8 }}>{napis}</Text>
    </View>
  );
}

// ——— tło menu i biuro: najpierw klikalne menu z tłem 2D, 3D dochodzi po chwili ———
export const Stadion3DMenu = leniwy<Props<typeof Menu.Stadion3DMenu>>(() => import("../three/Stadion3DMenu").then((m) => m.Stadion3DMenu), { zastepczy: () => <TloStadion />, opoznij: 1200 });
export const Biuro3D = leniwy<Props<typeof Biuro.Biuro3D>>(() => import("../three/Biuro3D").then((m) => m.Biuro3D), { zastepczy: () => <TloStadion />, opoznij: 600 });

// ——— mecz, szatnia, rozgrzewka/trening ———
// prawdziwe otoczenie stadionów rywali zagranicznych (puchary, reprezentacje) — wczytywane razem ze sceną (osobny kawałek)
const zagraniczne = () => import("../reprezentacje/otoczenieRywali").catch(() => undefined).then(() => import("../three/otoczenieZagraniczne")).then((m) => m.przygotujOtoczenieZagraniczne()).catch(() => undefined);
export const Mecz3D = leniwy<Props<typeof Mecz.Mecz3D>>(() => Promise.all([import("../three/Mecz3D"), zagraniczne()]).then(([m]) => m.Mecz3D), {
  zastepczy: () => <Wczytywanie wysokosc={260} napis="Wczytywanie stadionu 3D…" />,
  naBlad: (p) => p.onBlad?.(), // brak kawałka (offline bez pamięci) → mecz w 2D, jak przy awarii WebGL
});
export const Szatnia3D = leniwy<Props<typeof Szatnia.Szatnia3D>>(() => import("../three/Szatnia3D").then((m) => m.Szatnia3D), { zastepczy: () => <Wczytywanie napis="Wczytywanie szatni 3D…" /> });
export const Cwiczenia3D = leniwy<Props<typeof Cwiczenia.Cwiczenia3D>>(() => import("../three/Cwiczenia3D").then((m) => m.Cwiczenia3D), { zastepczy: (p) => <Wczytywanie wysokosc={p.wysokosc} /> });

// ——— klub: stadion i baza treningowa ———
export const Stadion3DWidok = leniwy<Props<typeof Widok.Stadion3DWidok>>(() => Promise.all([import("../three/Stadion3DWidok"), zagraniczne()]).then(([m]) => m.Stadion3DWidok), { zastepczy: (p) => <Wczytywanie wysokosc={p.wysokosc} /> });
export const BazaTreningowa3D = leniwy<Props<typeof Baza.BazaTreningowa3D>>(() => import("../three/BazaTreningowa3D").then((m) => m.BazaTreningowa3D), { zastepczy: (p) => <Wczytywanie wysokosc={p.wysokosc} /> });
export const LegendaBazy = leniwy<Props<typeof Baza.LegendaBazy>>(() => import("../three/BazaTreningowa3D").then((m) => m.LegendaBazy));

// ——— trofea, prezentacja nowego zawodnika ———
export const Feta3D = leniwy<Props<typeof Trofea.Feta3D>>(() => import("../three/Trofea3D").then((m) => m.Feta3D), { zastepczy: () => <Wczytywanie /> });
export const Prezentacja3D = leniwy<Props<typeof Prez.Prezentacja3D>>(() => import("../three/Prezentacja3D").then((m) => m.Prezentacja3D), { zastepczy: () => <Wczytywanie /> });

// ——— całe ekrany z 3D (okna): kawałek pobiera się, gdy okno pierwszy raz ma się otworzyć ———
export const KonferencjaEkran = leniwy<Props<typeof Konf.KonferencjaEkran>>(() => import("../Konferencja").then((m) => m.KonferencjaEkran), { ladujGdy: (p) => !!p.s.konferencja });
export const Rozmowa = leniwy<Props<typeof Rozm.Rozmowa>>(() => import("../Rozmowa").then((m) => m.Rozmowa), { ladujGdy: (p) => !!p.widoczny });
export const Muzeum = leniwy<Props<typeof Muz.Muzeum>>(() => import("../Muzeum").then((m) => m.Muzeum), { ladujGdy: (p) => !!p.widoczny });
export const KarieraTrenera = leniwy<Props<typeof Kar.KarieraTrenera>>(() => import("../KarieraTrenera").then((m) => m.KarieraTrenera), { ladujGdy: (p) => !!p.widoczny });
