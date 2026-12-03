// Mapa: ekran (klucz zrzutu) → plik źródłowy → wykonawca (program/agent, który powinien poprawkę zrobić).
// Klucz ekranu = „sekcja/nazwa” bez numeru i rozmiaru, np. „kariera/sklad_kadra”, „mecz3d_ekstraklasa_noc/kamera_tv”.

export const WYKONAWCY = {
  ui: "studio graficzne (UI 2D)",
  mecz3d: "studio obrazu meczu (3D)",
  rozmowy: "studio rozmów (rozmowy/konferencje 3D)",
  herby: "herby i logotypy",
  twarze: "studio twarzy i portretów",
  nagrody: "agent nagród (trofea, muzeum)",
  stadiony: "studio stadionów",
  mapa: "studio map",
  stroje: "studio strojów",
  silnik: "laboratorium silnika meczu",
  dane: "dane świata (ligi, kluby)",
  wydajnosc: "wydajność (paczka, 3D)",
};

/** [wzorzec klucza, pliki źródłowe, wykonawca, nazwa ekranu dla ludzi] — pierwsze dopasowanie wygrywa */
const REGULY = [
  [/^menu\/menu$/, ["src/ui/MenuGlowne.tsx"], "ui", "Menu główne"],
  [/^menu\/(nowa_kariera|region_|liga_|klub_ekstraklasa)/, ["src/ui/NowaGra.tsx", "src/ui/WyborRegionu.tsx"], "ui", "Nowa kariera — wybór ligi/klubu"],
  [/^menu\/kreator_klubu/, ["src/ui/KreatorKlubu.tsx", "src/ui/HerbGen.tsx"], "ui", "Kreator własnego klubu"],
  [/^menu\/szybki_mecz/, ["src/ui/SzybkiMecz.tsx"], "ui", "Szybki mecz — wybór drużyn"],
  [/^menu\/wyzwania/, ["src/ui/Wyzwania.tsx"], "ui", "Wyzwania"],
  [/\/samouczek/, ["src/ui/Samouczek.tsx"], "ui", "Samouczek"],
  [/\/rozmowa_3d|\/rozmowa_opcje/, ["src/ui/three/Rozmowa3D.tsx", "src/ui/Rozmowa.tsx"], "rozmowy", "Rozmowa z zawodnikiem 3D"],
  [/konferencja|_okno\d/, ["src/ui/Konferencja.tsx", "src/ui/three/Konferencja3D.tsx"], "rozmowy", "Konferencja / okna wyskakujące"],
  [/\/profil_zawodnika/, ["src/ui/ProfilZawodnika.tsx", "src/ui/Twarz.tsx"], "ui", "Profil zawodnika"],
  [/\/sklad_taktyka/, ["src/ui/TaktykaPanel.tsx", "src/ui/Sklad.tsx"], "ui", "Skład — taktyka"],
  [/\/sklad_/, ["src/ui/Sklad.tsx", "src/ui/BoiskoXI.tsx"], "ui", "Skład"],
  [/\/tabela/, ["src/ui/Tabela.tsx"], "ui", "Tabela"],
  [/\/terminarz/, ["src/ui/Terminarz.tsx"], "ui", "Terminarz"],
  [/\/transfery/, ["src/ui/Transfery.tsx"], "ui", "Transfery"],
  [/\/historia_transferow/, ["src/ui/HistoriaTransferow.tsx"], "ui", "Historia transferów"],
  [/\/wiecej_otoczenie/, ["src/ui/Osiagniecia.tsx", "src/ui/Wiecej.tsx"], "ui", "Więcej — osiągnięcia/otoczenie"],
  [/\/wiecej/, ["src/ui/Wiecej.tsx"], "ui", "Więcej — centrum klubu"],
  [/\/trening/, ["src/ui/Trening.tsx"], "ui", "Trening"],
  [/\/akademia/, ["src/ui/Akademia.tsx"], "ui", "Akademia"],
  [/\/skauting|\/scouting/, ["src/ui/SkautPanel.tsx", "src/ui/Scouting.tsx"], "ui", "Skauting"],
  [/\/sztab/, ["src/ui/Sztab.tsx"], "ui", "Sztab"],
  [/\/stroje/, ["src/ui/Stroje.tsx", "src/ui/StrojSvg.tsx", "src/ui/strojeDane.ts"], "stroje", "Stroje"],
  [/\/finanse/, ["src/ui/Finanse.tsx", "src/ui/StrukturaBudzetu.tsx"], "ui", "Finanse"],
  [/\/ustawienia_muzyka/, ["src/ui/Odtwarzacz.tsx"], "ui", "Muzyka"],
  [/\/ustawienia_grafika/, ["src/ui/Grafika.tsx"], "ui", "Ustawienia grafiki"],
  [/\/sponsorzy/, ["src/ui/Sponsorzy.tsx", "src/ui/LogoMarki.tsx"], "ui", "Sponsorzy"],
  [/\/sklep/, ["src/ui/Sklep.tsx"], "ui", "Sklep klubowy"],
  [/\/album_kart/, ["src/ui/AlbumKart.tsx", "src/ui/KartaKolekcjonerska.tsx"], "ui", "Album kart"],
  [/\/dziennik/, ["src/ui/Dziennik.tsx"], "ui", "Dziennik kariery"],
  [/\/muzeum/, ["src/ui/Muzeum.tsx"], "nagrody", "Muzeum klubu"],
  [/\/zdjecia/, ["src/ui/ZdjecieDruzyny.tsx"], "twarze", "Zdjęcia drużyny"],
  [/\/kronika/, ["src/ui/KronikaKlubu.tsx"], "ui", "Kronika klubu"],
  [/\/stadion/, ["src/ui/three/Stadion3DWidok.tsx", "src/ui/WidokStadionu.tsx"], "stadiony", "Stadion"],
  [/\/moj_klub/, ["src/ui/WidokKlubu.tsx"], "ui", "Mój klub"],
  [/\/kariera_trenera|\/trofea/, ["src/ui/KarieraTrenera.tsx", "src/ui/three/Trofea3D.tsx"], "nagrody", "Kariera trenera / trofea"],
  [/\/puchar/, ["src/ui/PucharEkran.tsx"], "ui", "Puchar"],
  [/\/wszystkie_ligi/, ["src/ui/PrzegladLig.tsx"], "ui", "Wszystkie ligi"],
  [/\/encyklopedia/, ["src/ui/Encyklopedia.tsx"], "ui", "Encyklopedia"],
  [/\/autorzy/, ["src/ui/AutorzyZdjec.tsx"], "ui", "Autorzy zdjęć"],
  [/\/mapa/, ["src/ui/MapaWojewodztwa.tsx"], "mapa", "Mapa województwa"],
  [/\/wiadomosci/, ["src/ui/Pulpit.tsx"], "ui", "Wiadomości"],
  [/\/decyzje/, ["src/ui/Pulpit.tsx", "src/ui/PanelDnia.tsx"], "ui", "Decyzje"],
  [/\/wybor_klubu/, ["src/ui/NowaGra.tsx"], "ui", "Nowa kariera — wybór klubu"],
  [/\/(przedmecz|wybor)/, ["src/ui/PrzedMeczem.tsx", "src/ui/SzybkiMecz.tsx"], "ui", "Przedmecz"],
  [/\/(mecz_2d|widok_2d)/, ["src/ui/MeczNaZywo.tsx", "src/ui/Boisko.tsx"], "ui", "Mecz — widok 2D"],
  [/\/(kamera_|start|mecz_3d)/, ["src/ui/three/Mecz3D.tsx", "src/ui/three/stadion3d.ts", "src/ui/three/zawodnik3d.ts"], "mecz3d", "Mecz 3D"],
  [/\/klub/, ["src/ui/Pulpit.tsx", "src/ui/KafelkiPulpitu.tsx"], "ui", "Pulpit klubu"],
  [/^kariery_/, ["src/ui/Pulpit.tsx"], "ui", "Kariera (inna liga)"],
];

/** Klucz ekranu ze ścieżki pliku zrzutu: „390x844/012_kariera_sklad_kadra_2.png” → „kariera/sklad_kadra” */
export function kluczEkranu(rekord) {
  const nazwa = rekord.nazwa ?? ""; // „kariera / sklad_kadra_2”
  const [sekcja, ekran = ""] = nazwa.split(" / ");
  return `${sekcja}/${ekran.replace(/_\d+$/, "")}`;
}

export function zrodlo(klucz) {
  // kariery w innych ligach: „kariery_mazowieckie_iv/tabela” → reguła ekranu po ukośniku
  const k = klucz.startsWith("kariery_") ? "kariera/" + klucz.split("/")[1] : klucz;
  for (const [wz, pliki, wyk, nazwa] of REGULY) if (wz.test(k)) return { pliki, wykonawca: WYKONAWCY[wyk], nazwaEkranu: nazwa };
  return { pliki: ["src/ui/"], wykonawca: WYKONAWCY.ui, nazwaEkranu: klucz };
}

/** Automatyczna uwaga (kontrole.mjs) → poprawka z wykonawcą zależnym od typu usterki */
export function poprawkaZUsterki(klucz, u) {
  const z = zrodlo(klucz);
  const opis = (u.opis ?? u.typ) + (u.tekst ? ` „${String(u.tekst).replace(/\s+/g, " ").slice(0, 60)}”` : "");
  switch (u.typ) {
    case "biale_tlo": return { problem: `Herb/logo z białym tłem: ${opis}`, priorytet: 2, pliki: ["src/ui/Herb.tsx", "scripts/herby-logotypy/"], wykonawca: WYKONAWCY.herby };
    case "pusty_obraz": return /portret|svg/i.test(opis)
      ? { problem: `Pusty portret: ${opis}`, priorytet: 1, pliki: ["src/ui/Twarz.tsx", "src/ui/portretPuli.ts"], wykonawca: WYKONAWCY.twarze }
      : { problem: `Brakujący obraz: ${opis}`, priorytet: 1, pliki: z.pliki, wykonawca: z.wykonawca };
    case "pusta_scena": return { problem: `Pusta scena 3D: ${opis}`, priorytet: 1, pliki: z.pliki, wykonawca: z.wykonawca };
    case "jednolity": return { problem: `Ekran prawie jednolity (niezaładowany?): ${opis}`, priorytet: 1, pliki: z.pliki, wykonawca: z.wykonawca };
    case "konsola": return { problem: `Błędy konsoli: ${opis}`, priorytet: 2, pliki: z.pliki, wykonawca: z.wykonawca };
    case "nachodzace": return { problem: `Nachodzące przyciski: ${opis}`, priorytet: 2, pliki: z.pliki, wykonawca: z.wykonawca };
    case "poza_ekranem": case "poziomy_scroll": return { problem: `Element poza ekranem: ${opis}`, priorytet: 2, pliki: z.pliki, wykonawca: z.wykonawca };
    case "kontrast": return { problem: `Słaby kontrast: ${opis}`, priorytet: 3, pliki: z.pliki, wykonawca: z.wykonawca };
    case "obciety": return { problem: "Ucięte teksty (wielokropek)", propozycja: "sprawdzić, czy skrót nie gubi informacji; szerszy wiersz albo 2 linie", grupa: "obciety|" + z.pliki[0], przyklad: u.tekst ? String(u.tekst).replace(/\s+/g, " ").slice(0, 50) : null, priorytet: 3, pliki: z.pliki, wykonawca: z.wykonawca };
    default: return { problem: opis, priorytet: 3, pliki: z.pliki, wykonawca: z.wykonawca };
  }
}
