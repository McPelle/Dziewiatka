// PIŁKI POLSKICH ROZGRYWEK (PL1, 2.2.0): każdy z 16 związków ma własną piłkę ligową (IV liga → klasa C — jedna na związek), własną
// pucharową (etap podokręgowy i wojewódzki) i własną na superpuchar; do tego STS Puchar Polski i finał, Superpuchar Polski,
// Superpuchar UEFA oraz ligi i puchary hali i plaży. Barwy — z emblematu związku (te same co oprawa i naszywka), wzór paneli —
// inny w każdym województwie. Na piłce znak rozgrywek i związku (PilkaMeczu.herby — ta sama reguła co naszywka: własny znak
// klasy albo podokręgu, a gdy go nie ma — znak związku), więc po awansie i spadku piłka zmienia się razem z ligą.
// Prawdziwych piłek tych rozgrywek źródła nie podają (szukane 30.12.2026) — poza wpisami PILKI_ZPN — dlatego projekt gry.
import type { KodZpn } from "../zpn";
import type { BarwyPilki, PilkaDef, WzorPilki } from "./katalog";
import type { ProducentPilki } from "./marki";

// Umowa na piłki — jedna na związek (jego ligi, puchar i superpuchar), jak w rzeczywistości. Źródła (30.12.2026): zzpn.pl, kpzpn.pl, pomorski-zpn.pl,
// strony W-M i Dolnośląskiego ZPN, mzpn.pl, malopolskizpn.pl, lzpn.org, szpnkielce.pl, slzpn.pl, lubuskizpn.pl, pilkaopolska.pl, ozpnkrosno.pl, dziennikwschodni.pl,
// wielkopolskizpn.pl; Podlaski — brak źródła (marka gry). Prawdziwy wzór znany: PILKI_ZPN (index.ts) i ZZPN; reszta — własny wzór w barwach związku.
type Wpis = { barwy: [string, string, string]; liga: WzorPilki; puchar: WzorPilki; superpuchar: WzorPilki; model: string; producent?: ProducentPilki };
const Z: Record<KodZpn, Wpis> = {
  POM: { barwy: ["#af1c0f", "#d88c84", "#5a0e08"], liga: "fale", puchar: "smigla", superpuchar: "pierscienie", model: "Bryza", producent: "adidas" },
  ZZPN: { barwy: ["#1b3a81", "#7f211a", "#8fa3cf"], liga: "cyklon", puchar: "platki", superpuchar: "szewrony", model: "Cyklon", producent: "keeza" },
  WM: { barwy: ["#0c7dad", "#249d24", "#76ccf8"], liga: "pierscienie", puchar: "luski", superpuchar: "platki", model: "Tysiąc Jezior", producent: "adidas" },
  POD: { barwy: ["#0e6138", "#b81621", "#f6d98a"], liga: "smigla", puchar: "koronka", superpuchar: "warstwy", model: "Puszcza" },
  KP: { barwy: ["#076cb5", "#cb9d5d", "#a1c8e3"], liga: "szewrony", puchar: "warstwy", superpuchar: "luski", model: "Kujawiak", producent: "adidas" },
  WLKP: { barwy: ["#146cb4", "#cdb69e", "#0b3a63"], liga: "platki", puchar: "plaster", superpuchar: "szyb", model: "Warta", producent: "redbox" },
  LUB: { barwy: ["#2a7629", "#628045", "#d9c7ae"], liga: "luski", puchar: "szewrony", superpuchar: "fasety", model: "Winnica", producent: "keeza" },
  MAZ: { barwy: ["#e4042d", "#1a1a1a", "#c9ccd2"], liga: "blyskawice", puchar: "fasety", superpuchar: "smigla", model: "Mazur", producent: "kipsta" },
  LOD: { barwy: ["#f90414", "#f5cf04", "#1a1a1a"], liga: "splot", puchar: "blyskawice", superpuchar: "koronka", model: "Czółenko", producent: "kipsta" },
  LUBL: { barwy: ["#8a6d2f", "#e5c36a", "#1a1a1a"], liga: "fasety", puchar: "parzenica", superpuchar: "splot", model: "Roztocze", producent: "macron" },
  SWK: { barwy: ["#e71c24", "#fcac18", "#961c24"], liga: "warstwy", puchar: "splot", superpuchar: "blyskawice", model: "Łysica", producent: "keeza" },
  DOL: { barwy: ["#ec2425", "#d0ab5b", "#1a1a1a"], liga: "arlekin", puchar: "szyb", superpuchar: "parzenica", model: "Karkonosz", producent: "adidas" },
  OPO: { barwy: ["#1c4d9e", "#fcdd04", "#0e2a5a"], liga: "koronka", puchar: "fale", superpuchar: "plaster", model: "Kroszonka", producent: "keeza" },
  SLA: { barwy: ["#059de2", "#d4b068", "#0a3f66"], liga: "szyb", puchar: "arlekin", superpuchar: "fale", model: "Szyb", producent: "keeza" },
  MZPN: { barwy: ["#c4964c", "#1a1a1a", "#8a6420"], liga: "parzenica", puchar: "pierscienie", superpuchar: "arlekin", model: "Hejnał", producent: "erima" },
  PKR: { barwy: ["#06325f", "#da052d", "#8fb0cf"], liga: "plaster", puchar: "wstegi", superpuchar: "korona", model: "Bieszczad", producent: "keeza" },
};
/** Jasna baza (widoczność na murawie), znak i napisy w najciemniejszej barwie związku. */
const ciemna = (b: string[]) => [...b].sort((x, y) => lum(x) - lum(y))[0];
const lum = (h: string) => parseInt(h.slice(1, 3), 16) * 0.3 + parseInt(h.slice(3, 5), 16) * 0.59 + parseInt(h.slice(5, 7), 16) * 0.11;
const barwy = (b: [string, string, string], baza = "#f7f7f5", linia = "#b9bec8"): BarwyPilki => ({ baza, p1: b[0], p2: b[1], p3: b[2], linia, znak: ciemna(b) });
const zimowa = (b: BarwyPilki): BarwyPilki => ({ ...b, baza: "#ff7a1a", linia: "#c85a10" });
const def = (id: string, producent: ProducentPilki, model: string, wzor: WzorPilki, b: BarwyPilki, /** tylko napis z prawdziwej piłki (zdjęcie); piłki gry — bez napisów (decyzja gracza 30.12) */ napis?: string, pewnosc: PilkaDef["pewnosc"] = "niepotwierdzone"): PilkaDef =>
  ({ id, producent, model, wzor, barwy: b, zimowa: zimowa(b), zimowaProducenta: false, pewnosc, napis });
const ZLOTO = "#d4af37", KREM = "#f3eddc";

/** Id piłek związku: liga (IV → C), puchar, superpuchar. */
export const pilkaZwiazku = (kod: string, r: "liga" | "puchar" | "superpuchar") => `zpn:${kod}:${r}`;

export const PILKI_PL: Record<string, PilkaDef> = Object.fromEntries([
  ...Object.entries(Z).flatMap(([kod, z]) => { const p = z.producent ?? "neutralna"; return [
    kod === "ZZPN" // zdjęcia sklepu producenta; związek zobowiązuje do gry tą piłką od IV ligi do klasy B
      ? def(pilkaZwiazku(kod, "liga"), p, z.model, z.liga, { baza: "#f8f8f8", p1: "#1f3f72", p2: "#ff6a55", p3: "#ffd23c", linia: "#b9bec8", znak: "#1f3f72", p4: "#1fa3d6" }, undefined, "potwierdzone") : def(pilkaZwiazku(kod, "liga"), p, z.model, z.liga, barwy(z.barwy)),
    def(pilkaZwiazku(kod, "puchar"), p, `${z.model} Puchar`, z.puchar, barwy([z.barwy[0], ZLOTO, z.barwy[2]], "#f7f7f5", z.barwy[1])),
    def(pilkaZwiazku(kod, "superpuchar"), p, `${z.model} Super`, z.superpuchar, barwy([ZLOTO, z.barwy[0], z.barwy[1]], KREM, "#b9962c")),
  ]; }),
  // puchary centralne: oficjalnej piłki organizator nie podaje — projekt gry w barwach rozgrywek (biel, czerwień, srebro; finał i Superpuchar — złoto)
  def("pp", "neutralna", "Droga na Narodowy", "wstegi", barwy(["#d5152b", "#a9adb5", "#7a0c18"])),
  def("ppfinal", "neutralna", "Narodowy Finał", "wstegi", barwy([ZLOTO, "#d5152b", "#7a0c18"], KREM, "#b9962c")),
  def("sp", "neutralna", "Korona", "korona", barwy(["#d5152b", ZLOTO, "#14183a"], "#f7f7f5", "#b9962c")),
  // Superpuchar UEFA 2026 (Salzburg, 12.08.2026): piłka o skręconych szwach, biel, głęboki błękit, turkus, jaskrawa żółtozieleń —
  // footyheadlines.com (ujawnienie); od 2027/28 inny dostawca (uefa.com)
  def("spuefa", "adidas", "Skręt Super", "jubileusz", { baza: "#f7f8fa", p1: "#12308f", p2: "#18b5bd", p3: "#c9ec2b", linia: "#0d1a5c", znak: "#0d1a5c" }, "SALZBURG 26", "przeciek"),
  // hala (rozmiar 4): Futsal Ekstraklasa — zdjęcia sportano.pl; 1. liga, Puchar Polski kobiet i mężczyzn, Ekstraliga kobiet, młodzież — jedna umowa
  // federacji do 2030 i ta sama piłka ze znakiem PZPN Futsal (pzpn.pl, magic-sport.com, desportivo.pl); 2. liga i superpuchar — ta sama umowa, wersja barwna gry
  def("futsal:1", "select", "Mimas Hala", "mimas", { baza: "#f7f8fa", p1: "#1c55c4", p2: "#0d0f1a", p3: "#d8f01e", linia: "#b9bec8", znak: "#14183a", p4: "#d3202f" }, undefined, "potwierdzone"),
  ...([["futsal:2", "Ognik Hala", "#e23a2a", "#e8dc1e", "potwierdzone"], ["futsal:3", "Ognik Hala II", "#1f6fd1", "#35b8e8", "niepotwierdzone"], ["futsal:puchar", "Ognik Hala", "#e23a2a", "#e8dc1e", "potwierdzone"], ["futsal:superpuchar", "Ognik Super", "#c8102e", "#c9a227", "niepotwierdzone"]] as const)
    .map(([id, n, p1, p2, pew]) => def(id, "joma", n, "pedzel", { baza: "#fafafa", p1, p2, p3: p1, linia: "#121212", znak: "#121212" }, undefined, pew)),
  // plaża (rozmiar 5): regulamin PZPN 2026 nie podaje modelu — projekt gry w barwach widocznych na piasku
  def("plaza:1", "neutralna", "Laguna", "fale", barwy(["#0b4f8a", "#f2c230", "#1b7fc4"])),
  def("plaza:2", "neutralna", "Wydma", "wiry", barwy(["#f28c28", "#0b4f8a", "#1b7fc4"])),
  def("plaza:final", "neutralna", "Laguna Finał", "fale", barwy([ZLOTO, "#0b4f8a", "#1b7fc4"], KREM, "#b9962c")),
  def("plaza:puchar", "neutralna", "Muszla", "luski", barwy(["#0b4f8a", ZLOTO, "#d5152b"])),
].map((d) => [d.id, d]));
