// KOPIA dla nowego meczu — powstaje z src/ui/leniwe/trojwymiar.tsx (public3d/mecz3d-nowy/narzedzia/wloz-do-gry.mjs). Zmieniaj źródło, nie ten plik.
// Sceny 3D i ekrany z 3D ładowane przy pierwszym użyciu (osobne kawałki JS: three.js, modele GLB, tekstury, otoczenie OSM).
// Paczka startowa gry nie zawiera silnika 3D — menu pokazuje się od razu (z tłem 2D), a 3D dochodzi w tle.
// Te same nazwy i właściwości co oryginały w src/ui/three/* — w ekranach zmienia się tylko ścieżka importu.
import { ActivityIndicator, Text, View } from "react-native";
import { poSpokoju } from "../../../../leniwe/spokoj";
import { wczytajDaneGry } from "../../../../zapisMenu"; // punkt 35: tło 3D menu po danych gry (te same obietnice co App; bez silnika w paczce startowej)
import type * as Mecz from "../../../../three/Mecz3D";
import type * as MeczG from "../mecz3d/MeczGrany3D";
import type * as Szatnia from "../../../../three/Szatnia3D";
import type * as Cwiczenia from "../../../../three/Cwiczenia3D";
import type * as Menu from "../../../../three/Stadion3DMenu";
import type * as Biuro from "../../../../menu/BiuroTrenera3D";
import type * as MapaM from "../../../../menu/Mapa3D";
import type * as Widok from "../../../../three/Stadion3DWidok";
import type * as Baza from "../../../../three/BazaTreningowa3D";
import type * as Osr from "../../../../three/osrodek/Osrodek3D";
import type * as Trofea from "../../../../three/Trofea3D";
import type * as Prez from "../../../../three/Prezentacja3D";
import type * as Konf from "../../../../Konferencja";
import type * as Konf3 from "../../../../three/Konferencja3D";
import type * as Rozm3 from "../../../../three/Rozmowa3D";
import type * as Rozm from "../../../../Rozmowa";
import type * as Muz from "../../../../Muzeum";
import type * as Kar from "../../../../KarieraTrenera";
import { TloStadion } from "../../../../TloStadion";
import { leniwy } from "../../../../leniwe/leniwy";
import { KadrSceny, kluczKadruSceny, TloMenuZKadru } from "../../../../leniwe/kadrTla";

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
// punkt 35: 3D dopiero po wczytaniu danych gry i w bezczynności (leniwe/spokoj.ts) — wcześniej ok. 2 s blokady dotyku zaraz po menu
export const Stadion3DMenu = leniwy<Props<typeof Menu.Stadion3DMenu>>(() => import("../../../../three/Stadion3DMenu").then((m) => m.Stadion3DMenu), { zastepczy: () => <TloMenuZKadru />, opoznij: 400, czekaj: () => poSpokoju(wczytajDaneGry) }); // 1.6.1: od razu ostatni kadr stadionu 3D
// biuro trenera: nowa scena (pora dnia z zegara i słońca w mieście klubu, okazje sezonowe, pulpit na monitorze) — src/ui/menu/BiuroTrenera3D.tsx
export const Biuro3D = leniwy<Props<typeof Biuro.BiuroTrenera3D>>(() => import("../../../../menu/BiuroTrenera3D").then((m) => m.BiuroTrenera3D), { zastepczy: (p) => <TloMenuZKadru klucz={kluczKadruSceny("menu-biuro", p.klub.id)} /> /* P9: prerender biura */, opoznij: 600, czekaj: () => poSpokoju(wczytajDaneGry) });

// mapa województwa 3D (makieta terenu z klubami) — kawałek z three.js tylko po włączeniu „3D” na mapie
export const Mapa3D = leniwy<Props<typeof MapaM.Mapa3D>>(() => import("../../../../menu/Mapa3D").then((m) => m.Mapa3D), { zastepczy: (p) => <Wczytywanie wysokosc={p.wysokosc} napis="Wczytywanie mapy 3D…" />, naBlad: (p) => p.onBlad?.() });

// ——— mecz, szatnia, rozgrzewka/trening ———
// prawdziwe otoczenie stadionów rywali zagranicznych (puchary, reprezentacje) — wczytywane razem ze sceną (osobny kawałek)
const zagraniczne = () => import("../../../../reprezentacje/otoczenieRywali").catch(() => undefined).then(() => import("../../../../three/otoczenieZagraniczne")).then((m) => m.przygotujOtoczenieZagraniczne()).catch(() => undefined);
export const Mecz3D = leniwy<Props<typeof Mecz.Mecz3D>>(() => Promise.all([import("../../../../three/Mecz3D"), zagraniczne()]).then(([m]) => m.Mecz3D), {
  zastepczy: () => <Wczytywanie wysokosc={260} napis="Wczytywanie stadionu 3D…" />,
  naBlad: (p) => p.onBlad?.(), // brak kawałka (offline bez pamięci) → mecz w 2D, jak przy awarii WebGL
});
// Nowa scena meczu (sesja 4, mecz3d/MeczGrany3D): pełny ekran poziomo; błąd ładowania → stara scena (zapas)
// 2.1.24 (sesja 5, hak): ubiór (mecz3d/ubiorPostaci) i emocje twarzy (mecz3d/emocjePostaci) rejestrują haki nowej sceny — ładowane razem ze sceną
// + otoczenie meczu sesji 7 (three/otoczenieNowejSceny: ławki, służby, media, flagi, oprawy, race) — rejestruje hak otoczenia sceny
// (mecz3d/haki) w tym samym kawałku co scena; brak kawałka otoczenia nie zatrzymuje meczu
export const MeczGrany3D = leniwy<Props<typeof MeczG.MeczGrany3D>>(() => Promise.all([import("../mecz3d/MeczGrany3D"), import("../mecz3d/ubiorPostaci"), import("../../../../mecz3d/emocjePostaci"), import("../three/otoczenieNowejSceny").catch(() => undefined)]).then(([m]) => m.MeczGrany3D), {
  zastepczy: () => <Wczytywanie wysokosc={260} napis="Wczytywanie stadionu 3D…" />,
  naBlad: (p) => p.onBlad?.(),
});
// P9: prerender — do czasu wczytania three.js i modeli widać ostatni kadr tej sceny (KadrSceny), pierwszy raz ramka wczytywania
export const Szatnia3D = leniwy<Props<typeof Szatnia.Szatnia3D>>(() => import("../../../../three/Szatnia3D").then((m) => m.Szatnia3D), { zastepczy: (p) => <KadrSceny klucz={kluczKadruSceny(p.przerwa ? "szatnia-przerwa" : "szatnia", p.klub.id)} proporcja={16 / 10} napis="Wczytywanie szatni 3D…" /> });
export const Cwiczenia3D = leniwy<Props<typeof Cwiczenia.Cwiczenia3D>>(() => import("../../../../three/Cwiczenia3D").then((m) => m.Cwiczenia3D), { zastepczy: (p) => <Wczytywanie wysokosc={p.wysokosc} /> });

// ——— klub: stadion i baza treningowa ———
export const Stadion3DWidok = leniwy<Props<typeof Widok.Stadion3DWidok>>(() => Promise.all([import("../../../../three/Stadion3DWidok"), zagraniczne()]).then(([m]) => m.Stadion3DWidok), { zastepczy: (p) => <Wczytywanie wysokosc={p.wysokosc} /> });
export const BazaTreningowa3D = leniwy<Props<typeof Baza.BazaTreningowa3D>>(() => import("../../../../three/BazaTreningowa3D").then((m) => m.BazaTreningowa3D), { zastepczy: (p) => <Wczytywanie wysokosc={p.wysokosc} /> });
export const LegendaBazy = leniwy<Props<typeof Baza.LegendaBazy>>(() => import("../../../../three/BazaTreningowa3D").then((m) => m.LegendaBazy));
export const Osrodek3D = leniwy<Props<typeof Osr.Osrodek3D>>(() => import("../../../../three/osrodek/Osrodek3D").then((m) => m.Osrodek3D), { zastepczy: (p) => <Wczytywanie wysokosc={p.wysokosc} /> });

// ——— trofea, prezentacja nowego zawodnika ———
export const Feta3D = leniwy<Props<typeof Trofea.Feta3D>>(() => import("../../../../three/Trofea3D").then((m) => m.Feta3D), { zastepczy: () => <Wczytywanie /> });
export const Prezentacja3D = leniwy<Props<typeof Prez.Prezentacja3D>>(() => import("../../../../three/Prezentacja3D").then((m) => m.Prezentacja3D), { zastepczy: (p) => <KadrSceny klucz={kluczKadruSceny("prezentacja", p.klub.id)} proporcja={16 / 10} /> });

// ——— 1.15: sceny rozmów 3D w panelach (wywiad zawodnika, rozmowa z trenerem w karierze zawodnika) ———
export const Konferencja3DLeniwa = leniwy<Props<typeof Konf3.Konferencja3D>>(() => import("../../../../three/Konferencja3D").then((m) => m.Konferencja3D), { zastepczy: (p) => <KadrSceny klucz={kluczKadruSceny("konferencja", p.klub.id)} proporcja={16 / 9} /> });
export const Rozmowa3DLeniwa = leniwy<Props<typeof Rozm3.Rozmowa3D>>(() => import("../../../../three/Rozmowa3D").then((m) => m.Rozmowa3D), { zastepczy: (p) => <KadrSceny klucz={kluczKadruSceny("rozmowa", p.klub.id)} proporcja={16 / 10} /> });

// ——— całe ekrany z 3D (okna): kawałek pobiera się, gdy okno pierwszy raz ma się otworzyć ———
export const KonferencjaEkran = leniwy<Props<typeof Konf.KonferencjaEkran>>(() => import("../../../../Konferencja").then((m) => m.KonferencjaEkran), { ladujGdy: (p) => !!p.s.konferencja });
export const Rozmowa = leniwy<Props<typeof Rozm.Rozmowa>>(() => import("../../../../Rozmowa").then((m) => m.Rozmowa), { ladujGdy: (p) => !!p.widoczny });
export const Muzeum = leniwy<Props<typeof Muz.Muzeum>>(() => import("../../../../Muzeum").then((m) => m.Muzeum), { ladujGdy: (p) => !!p.widoczny });
export const KarieraTrenera = leniwy<Props<typeof Kar.KarieraTrenera>>(() => import("../../../../KarieraTrenera").then((m) => m.KarieraTrenera), { ladujGdy: (p) => !!p.widoczny });
