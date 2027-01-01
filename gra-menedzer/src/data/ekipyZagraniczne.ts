// ZG3: zagraniczni przyjaciele polskich kibiców (relacje: relacjeKibicowSiec.RELACJE_ZAGRANICZNE) — nazwa na trybunie, barwy i położenie miasta.
// Barwy Zemunu: rsssf.org/colours/serbia.html (niebiesko-zielone); Voždovac tamże (biało-czerwone, źródła różnią się kolejnością); Sopron — jedno źródło (czerwono-białe). VSS Košice: barwy nieznalezione — płótno białe z czarnym napisem (luka).
// Pozostałe barwy: powszechnie znane barwy klubów. Klucz = nazwa z danych relacji.
export interface EkipaZagraniczna { nazwa: string; miasto: string; gps: [number, number]; barwy: [string, string] }
const e = (nazwa: string, miasto: string, a: number, b: number, k1: string, k2: string): EkipaZagraniczna => ({ nazwa, miasto, gps: [a, b], barwy: [k1, k2] });
const BANIK = e("Banik Ostrawa", "Ostrawa", 49.84, 18.29, "#0a3d91", "#ffffff");
export const EKIPY_ZAGRANICZNE: Record<string, EkipaZagraniczna> = {
  "Energie Cottbus": e("Energie Cottbus", "Cottbus", 51.76, 14.33, "#d7141a", "#ffffff"), "Preußen Munster": e("Preußen Münster", "Münster", 51.96, 7.63, "#111111", "#ffffff"),
  "Tatran Presov": e("Tatran Prešov", "Prešov", 49.0, 21.24, "#0f8a3c", "#ffffff"), "Banik Ostrawa": BANIK, "Banik Ostrava": BANIK, "Pelister Bitola": e("Pelister Bitola", "Bitola", 41.03, 21.33, "#0f8a3c", "#ffffff"),
  "MŠK Žilina": e("MŠK Žilina", "Žylina", 49.22, 18.74, "#ffd700", "#0f8a3c"), "Hajduk Split": e("Hajduk Split", "Split", 43.51, 16.44, "#ffffff", "#0b3fa0"), "1. FC Magdeburg": e("1. FC Magdeburg", "Magdeburg", 52.12, 11.63, "#0b4ea2", "#ffffff"),
  "FK Zemun": e("FK Zemun", "Zemun", 44.84, 20.41, "#1e4fa8", "#0f8a3c"), "ADO Den Haag": e("ADO Den Haag", "Haga", 52.07, 4.3, "#0f7a3c", "#ffd700"), "FC Sopron": e("FC Sopron", "Sopron", 47.68, 16.59, "#d7141a", "#ffffff"),
  "Vasas SC Budapeszt": e("Vasas Budapeszt", "Budapeszt", 47.5, 19.04, "#c8102e", "#0b2f7a"), "BATE Borysów": e("BATE Borysów", "Borysów", 54.23, 28.5, "#ffd700", "#0b3fa0"), "Feyenoord Rotterdam": e("Feyenoord Rotterdam", "Rotterdam", 51.92, 4.48, "#d7141a", "#ffffff"),
  "BFC Dynamo": e("BFC Dynamo", "Berlin", 52.52, 13.4, "#7a1022", "#ffffff"), "NK Osijek": e("NK Osijek", "Osijek", 45.55, 18.69, "#0b4ea2", "#ffffff"), "Ligallo Fondo Norte – Real Saragossa": e("Real Saragossa", "Saragossa", 41.65, -0.89, "#ffffff", "#0b3fa0"),
  "Videoton Szekesfehervar": e("Videoton Székesfehérvár", "Székesfehérvár", 47.19, 18.41, "#c8102e", "#0b2f7a"), "Spartacus Nyíregyháza": e("Spartacus Nyíregyháza", "Nyíregyháza", 47.96, 21.72, "#c8102e", "#0b3fa0"), "Atletico Madryt": e("Atletico Madryt", "Madryt", 40.42, -3.7, "#cb1c2b", "#ffffff"),
  "FC VSS Košice": e("VSS Košice", "Koszyce", 48.72, 21.26, "#ffffff", "#111111"), "Inter Mediolan – Curva Nord Milano": e("Inter Mediolan", "Mediolan", 45.46, 9.19, "#0a3a9a", "#111111"), "Sporting Charleroi": e("Sporting Charleroi", "Charleroi", 50.41, 4.44, "#111111", "#ffffff"),
  "ETO Győr": e("ETO Győr", "Győr", 47.68, 17.64, "#0f8a3c", "#ffffff"), "CSKA Moskwa": e("CSKA Moskwa", "Moskwa", 55.75, 37.62, "#c8102e", "#0b2f7a"), "Lazio Rzym": e("Lazio Rzym", "Rzym", 41.9, 12.5, "#87ceeb", "#ffffff"), "Slovan Bratysława": e("Slovan Bratysława", "Bratysława", 48.15, 17.11, "#5bb0e6", "#ffffff"),
  "Diósgyőri VTK": e("Diósgyőri VTK", "Miszkolc", 48.1, 20.78, "#d7141a", "#ffffff"), "Vozdovac Belgrad": e("Voždovac Belgrad", "Belgrad", 44.78, 20.48, "#ffffff", "#d7141a"), "SFC Opava": e("SFC Opava", "Opawa", 49.94, 17.9, "#ffd700", "#0b3fa0"), "Ferencváros": e("Ferencváros", "Budapeszt", 47.47, 19.09, "#0b7a3c", "#ffffff"),
};
export const barwyZagraniczne: Record<string, [string, string]> = Object.fromEntries(Object.values(EKIPY_ZAGRANICZNE).map((x) => [x.nazwa, x.barwy]));
