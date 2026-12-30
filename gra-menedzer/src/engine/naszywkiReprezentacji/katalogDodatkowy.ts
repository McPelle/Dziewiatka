// KATALOG DODATKOWY (GP1): rozgrywki reprezentacji spoza cykli decyzji generatora gospodarzy — kobiety (seniorki i młodzież),
// młodzieżowe turnieje regionalne, igrzyska azjatyckie, FUTSAL i PIŁKA PLAŻOWA — na sześciu kontynentach, od najniższej kategorii
// do seniorów. Każda edycja ma gospodarza (ogłoszony — prawdziwy; dalej losowa rotacja z ziarna kariery, bez powtórki, dopóki nie
// zagrają wszyscy), własną naszywkę, piłkę (futsal — rozmiar 4, trawa i plaża — 5) i maskotkę. Nazwy rozgrywek się nie zmieniają.
// Pole `znane` — tylko dane potwierdzone (źródła w komentarzach, nigdy w UI); lata bez ogłoszonego gospodarza losuje gra.
import type { CyklD, KatR, RozgrywkaR } from "./katalog";

type Dysc = "futsal" | "plaza" | undefined;
type Org = "FIFA" | "UEFA" | "CONMEBOL" | "CAF" | "AFC" | "CONCACAF" | "OFC";
const B: Record<Org, [string, string, string]> = {
  FIFA: ["#326295", "#d4af37", "#0d1b2a"], UEFA: ["#0b1d4f", "#c0c6d0", "#13a3e0"], CONMEBOL: ["#0d2240", "#d4af37", "#c8102e"], CAF: ["#00733b", "#f2b705", "#c8102e"],
  AFC: ["#0a3d91", "#c8a24a", "#e4002b"], CONCACAF: ["#111111", "#c99a2e", "#00a3e0"], OFC: ["#0b4f6c", "#00a3ad", "#f5b335"],
};
const p = (t: string) => t.split(" ");
/** Pule gospodarzy: federacje z obiektami dla danego turnieju (bez zakazanych — filtr BEZ_GOSPODARZA w losowaniu). */
const UE = p("ENG SCO WAL NIR IRL NOR SWE DEN FIN ISL EST LVA LTU NED BEL LUX ESP POR AUT SUI GER POL CZE SVK HUN CRO SVN BIH SRB MNE MKD ALB KOS ROU BUL MDA GRE GEO ARM AZE ITA MLT TUR CYP FRA KAZ");
const UE_D = p("ENG SCO WAL IRL NOR SWE DEN FIN NED BEL ESP POR AUT SUI GER POL CZE HUN CRO SRB ROU ITA TUR FRA");
const UE_F = p("ESP POR ITA KAZ CRO SVN POL CZE HUN SRB ROU FRA AZE GEO FIN SVK NED BEL LVA LTU");
const UE_P = p("POR ESP ITA SUI FRA POL GER TUR AZE GEO GRE HUN CZE EST LVA LTU MDA ROU NED DEN ENG NOR");
const SA = p("ARG BOL BRA CHI COL ECU PAR PER URU VEN"), CA = p("MAR EGY TUN ALG RSA SEN CIV GHA NGA CMR KEN TAN UGA RWA ANG ZAM MOZ GAB CPV NAM BOT GAM MLI BEN TOG ETH");
const AS = p("JPN KOR CHN AUS THA VIE MAS IDN PHI SGP IND UZB KGZ TJK TKM QAT UAE KSA BHR KUW OMA JOR LBN IRQ IRN TPE HKG NEP BAN"), SEA = p("THA VIE MAS IDN PHI SGP LAO CAM BRU TLS");
const NC = p("USA CAN MEX CRC PAN HON SLV GUA NCA JAM TRI DOM CUW PUR CUB"), OC = p("NZL FIJ SAM TGA VAN SOL PNG NCL TAH COK");
const COS = p("ANG BOT COM SWZ LES MAD MWI MRI MOZ NAM SEY RSA ZAM ZIM"), CEC = p("BDI DJI ETH KEN RWA TAN UGA"), WAF = p("CPV GAM GNB GUI LBR MLI MTN SEN SLE BEN BFA CIV GHA NIG NGA TOG"), UNA = p("MAR ALG TUN EGY");
const SAF = p("BAN BHU IND MDV NEP PAK SRI"), WAZ = p("BHR IRQ KUW OMA QAT KSA UAE JOR LBN"), CAZ = p("UZB KGZ TJK TKM IRN"), GCC = p("BHR IRQ KUW OMA QAT KSA UAE"), ALL_F = p("ESP POR ITA KAZ CRO SVN POL CZE BRA ARG PAR COL URU MAR EGY RSA ANG IRN JPN THA UZB IDN KUW VIE TPE CHN MEX USA CRC PAN GUA CUB NZL AUS LTU NED FRA");
const ALL_P = p("BRA PAR ARG CHI URU PER ECU COL SEN MTN MAR EGY SEY JPN OMA UAE KSA QAT BHR THA IDN TAH FIJ MEX SLV CRC USA PAN BAH GUA");

type Wiersz = [klucz: string, nazwa: string, etykieta: string, org: Org, konf: string, kat: KatR, napis: string[], co: number, od: number, pula: string[], znane?: CyklD["znane"], kandydaci?: CyklD["kandydaci"]];
const ZNAK: Record<Org, RozgrywkaR["znak"]> = { FIFA: "kula", UEFA: "uszy", CONMEBOL: "waza", CAF: "gwiazda", AFC: "czara", CONCACAF: "laur", OFC: "fala" };
function T(d: Dysc, w: Wiersz, typ: "turniej" | "eliminacje" | "liga" = "turniej"): RozgrywkaR {
  const [klucz, nazwa, etykieta, org, konf, kat, napis, co, od, pula, znane, kandydaci] = w, el = typ === "eliminacje";
  const styl = el ? "konfEl" : typ === "liga" ? "konfLiga" : org === "FIFA" ? "fifaPuchar" : /region|:(cosafa|cecafa|wafu|unaf|saff|waff|cafa|gulf|asean|sea|baltic|syrenka)/.test(klucz) ? "region" : "konf";
  return { klucz, nazwa, etykieta, org, konf: konf.split(" "), kat: [kat], typ, repr: el ? "eliminacjeKontynentalne" : "kontynentalny", skrot: d ? `${d === "futsal" ? "futsal" : "plaża"} ${etykieta}` : etykieta.replace(/^El\. /, ""), styl, napis, barwy: B[org], znak: d === "plaza" ? "fala" : d === "futsal" && !el ? "pilka" : ZNAK[org], dysc: d, cyklD: { co, od, pula, znane, kandydaci } };
}
const E = (d: Dysc, w: Wiersz) => T(d, w, "eliminacje");

export const KATALOG_DODATKOWY: RozgrywkaR[] = [
  // ——— KOBIETY, trawa ———
  T(undefined, ["uefa:lnK", "Liga Narodów UEFA kobiet", "Liga Narodów kobiet", "UEFA", "UEFA", "K", ["WOMEN'S", "NATIONS LEAGUE"], 2, 2027, UE_D], "liga"),
  E(undefined, ["uefa:elEuk", "Eliminacje EURO kobiet", "El. EURO kobiet", "UEFA", "UEFA", "K", ["WOMEN'S EURO", "QUALIFIERS"], 4, 2029, UE_D]),
  E(undefined, ["uefa:elMsK", "Eliminacje MŚ kobiet (UEFA)", "El. MŚ kobiet", "UEFA", "UEFA", "K", ["WOMEN'S WORLD CUP", "EUROPEAN QUALIFIERS"], 4, 2027, UE_D]),
  E(undefined, ["uefa:elU19K", "Eliminacje ME U-19 kobiet", "El. ME U-19 kobiet", "UEFA", "UEFA", "K", ["WOMEN'S U-19", "QUALIFYING"], 1, 2027, UE]),
  E(undefined, ["uefa:elU17K", "Eliminacje ME U-17 kobiet", "El. ME U-17 kobiet", "UEFA", "UEFA", "K", ["WOMEN'S U-17", "QUALIFYING"], 1, 2027, UE]),
  T(undefined, ["conmebol:copaK", "Copa América kobiet", "Copa América kobiet", "CONMEBOL", "CONMEBOL", "K", ["COPA AMÉRICA", "FEMENINA"], 4, 2029, SA]), // 2025 Ekwador; 2029 — gospodarz nieogłoszony
  E(undefined, ["conmebol:elMsK", "Liga Narodów CONMEBOL kobiet (eliminacje MŚ)", "El. MŚ kobiet CONMEBOL", "CONMEBOL", "CONMEBOL", "K", ["LIGA DE NACIONES", "FEMENINA"], 4, 2027, SA]),
  T(undefined, ["conmebol:sudU20K", "Sudamericano U-20 kobiet", "Sudamericano U-20 kobiet", "CONMEBOL", "CONMEBOL", "K", ["SUDAMERICANO", "SUB-20 FEMENINO"], 2, 2028, SA, { 2028: ["PER"] }]), // CONMEBOL, kalendarz 2028
  T(undefined, ["conmebol:sudU17K", "Sudamericano U-17 kobiet", "Sudamericano U-17 kobiet", "CONMEBOL", "CONMEBOL", "K", ["SUDAMERICANO", "SUB-17 FEMENINO"], 1, 2027, SA, { 2027: ["PAR"], 2028: ["PAR"] }]), // CONMEBOL, kalendarze 2027 i 2028
  T(undefined, ["caf:pnaK", "Puchar Narodów Afryki kobiet", "PNA kobiet", "CAF", "CAF", "K", ["WOMEN'S AFRICA", "CUP OF NATIONS"], 2, 2026, CA, { 2026: ["MAR"] }]), // cafonline.com; 2028 — przetarg otwarty
  E(undefined, ["caf:elPnaK", "Eliminacje Pucharu Narodów Afryki kobiet", "El. PNA kobiet", "CAF", "CAF", "K", ["WOMEN'S AFCON", "QUALIFIERS"], 2, 2028, CA]),
  T(undefined, ["caf:u17K", "Puchar Narodów Afryki U-17 kobiet", "PNA U-17 kobiet", "CAF", "CAF", "K", ["U-17 WOMEN'S", "AFCON"], 2, 2028, CA]), // utworzony przez CAF 21.11.2026
  E(undefined, ["caf:elU20K", "Eliminacje MŚ U-20 kobiet (CAF)", "El. MŚ U-20 kobiet CAF", "CAF", "CAF", "K", ["U-20 WOMEN'S WC", "QUALIFIERS"], 2, 2028, CA]),
  T(undefined, ["afc:paK", "Puchar Azji kobiet", "Puchar Azji kobiet", "AFC", "AFC", "K", ["WOMEN'S", "ASIAN CUP"], 3, 2026, AS, { 2026: ["AUS"], 2029: ["UZB"] }]), // the-afc.com
  E(undefined, ["afc:elPaK", "Eliminacje Pucharu Azji kobiet", "El. Pucharu Azji kobiet", "AFC", "AFC", "K", ["WOMEN'S ASIAN CUP", "QUALIFIERS"], 3, 2029, AS]),
  T(undefined, ["afc:u20K", "Puchar Azji U-20 kobiet", "Puchar Azji U-20 kobiet", "AFC", "AFC", "K", ["U-20 WOMEN'S", "ASIAN CUP"], 2, 2026, AS, { 2026: ["THA"], 2028: ["CHN"], 2030: ["CHN"] }]), // the-afc.com
  T(undefined, ["afc:u17K", "Puchar Azji U-17 kobiet", "Puchar Azji U-17 kobiet", "AFC", "AFC", "K", ["U-17 WOMEN'S", "ASIAN CUP"], 1, 2026, AS, { 2026: ["CHN"], 2027: ["CHN"], 2028: ["CHN"] }]), // the-afc.com
  E(undefined, ["afc:elU20K", "Eliminacje Pucharu Azji U-20 kobiet", "El. Pucharu Azji U-20 kobiet", "AFC", "AFC", "K", ["U-20 WOMEN'S AC", "QUALIFIERS"], 2, 2028, AS]),
  E(undefined, ["afc:elU17K", "Eliminacje Pucharu Azji U-17 kobiet", "El. Pucharu Azji U-17 kobiet", "AFC", "AFC", "K", ["U-17 WOMEN'S AC", "QUALIFIERS"], 1, 2027, AS]),
  T(undefined, ["concacaf:chK", "Mistrzostwa CONCACAF kobiet", "Mistrzostwa CONCACAF kobiet", "CONCACAF", "CONCACAF", "K", ["CONCACAF W", "CHAMPIONSHIP"], 4, 2030, NC]),
  T(undefined, ["concacaf:gcK", "Złoty Puchar CONCACAF kobiet", "Złoty Puchar kobiet", "CONCACAF", "CONCACAF", "K", ["CONCACAF", "W GOLD CUP"], 4, 2029, NC]),
  T(undefined, ["concacaf:lnK", "Liga Narodów CONCACAF kobiet", "Liga Narodów CONCACAF kobiet", "CONCACAF", "CONCACAF", "K", ["CONCACAF W", "NATIONS LEAGUE"], 4, 2028, NC], "liga"),
  T(undefined, ["concacaf:u20K", "Mistrzostwa CONCACAF U-20 kobiet", "CONCACAF U-20 kobiet", "CONCACAF", "CONCACAF", "K", ["CONCACAF", "WOMEN'S U-20"], 2, 2027, NC]),
  T(undefined, ["concacaf:u17K", "Mistrzostwa CONCACAF U-17 kobiet", "CONCACAF U-17 kobiet", "CONCACAF", "CONCACAF", "K", ["CONCACAF", "WOMEN'S U-17"], 1, 2027, NC]),
  T(undefined, ["ofc:ncK", "Puchar Narodów OFC kobiet", "Puchar OFC kobiet", "OFC", "OFC", "K", ["OFC WOMEN'S", "NATIONS CUP"], 4, 2029, OC]), // 2025 Fidżi; dalej co cztery lata
  T(undefined, ["ofc:u19K", "Mistrzostwa OFC U-19 kobiet", "OFC U-19 kobiet", "OFC", "OFC", "K", ["OFC WOMEN'S", "U-19"], 2, 2027, OC, { 2027: ["SAM"] }]), // oceaniafootball.com
  T(undefined, ["ofc:u16K", "Mistrzostwa OFC U-16 kobiet", "OFC U-16 kobiet", "OFC", "OFC", "K", ["OFC WOMEN'S", "U-16"], 1, 2027, OC, { 2027: ["SAM"] }]), // oceaniafootball.com
  T(undefined, ["caf:cosafaK", "Puchar COSAFA kobiet", "COSAFA kobiet", "CAF", "CAF", "K", ["COSAFA WOMEN'S", "CHAMPIONSHIP"], 1, 2027, COS]),
  T(undefined, ["caf:cecafaK", "Mistrzostwa CECAFA kobiet", "CECAFA kobiet", "CAF", "CAF", "K", ["CECAFA", "WOMEN'S"], 2, 2027, CEC]),
  T(undefined, ["caf:wafuK", "Puchar WAFU kobiet", "WAFU kobiet", "CAF", "CAF", "K", ["WAFU", "WOMEN'S CUP"], 2, 2027, WAF]),
  T(undefined, ["afc:aseanK", "Mistrzostwa ASEAN kobiet", "ASEAN kobiet", "AFC", "AFC", "K", ["ASEAN", "WOMEN'S"], 2, 2027, SEA]),
  T(undefined, ["afc:saffK", "Mistrzostwa SAFF kobiet", "SAFF kobiet", "AFC", "AFC", "K", ["SAFF", "WOMEN'S"], 2, 2028, SAF]),
  T(undefined, ["afc:waffK", "Mistrzostwa WAFF kobiet", "WAFF kobiet", "AFC", "AFC", "K", ["WAFF", "WOMEN'S"], 2, 2028, WAZ]),
  // ——— MŁODZIEŻ i turnieje regionalne, trawa ———
  T(undefined, ["uefa:elitaU20", "Elite League U-20", "Elite League U-20", "UEFA", "UEFA", "U20", ["U-20", "ELITE LEAGUE"], 1, 2027, UE_D], "liga"),
  T(undefined, ["uefa:baltic", "Puchar Bałtycki", "Puchar Bałtycki", "UEFA", "UEFA", "A", ["BALTIC", "CUP"], 2, 2028, p("EST LVA LTU")]),
  T(undefined, ["uefa:balticU21", "Puchar Bałtycki U-21", "Puchar Bałtycki U-21", "UEFA", "UEFA", "U21", ["BALTIC CUP", "U-21"], 2, 2027, p("EST LVA LTU FIN")]),
  T(undefined, ["uefa:syrenka", "Puchar Syrenki U-17", "Puchar Syrenki", "UEFA", "UEFA", "U17", ["PUCHAR", "SYRENKI U-17"], 1, 2027, ["POL"]]), // turniej PZPN — zawsze w Polsce
  T(undefined, ["conmebol:sudU15", "Sudamericano U-15", "Sudamericano U-15", "CONMEBOL", "CONMEBOL", "U15", ["SUDAMERICANO", "SUB-15"], 2, 2027, SA]),
  T(undefined, ["concacaf:u15", "Mistrzostwa CONCACAF U-15", "CONCACAF U-15", "CONCACAF", "CONCACAF", "U15", ["CONCACAF", "U-15"], 2, 2027, NC]),
  T(undefined, ["caf:cosafaU20", "Puchar COSAFA U-20", "COSAFA U-20", "CAF", "CAF", "U20", ["COSAFA", "U-20"], 1, 2027, COS]),
  T(undefined, ["caf:cosafaU17", "Puchar COSAFA U-17", "COSAFA U-17", "CAF", "CAF", "U17", ["COSAFA", "U-17"], 1, 2027, COS]),
  T(undefined, ["caf:cecafaU20", "Mistrzostwa CECAFA U-20", "CECAFA U-20", "CAF", "CAF", "U20", ["CECAFA", "U-20"], 2, 2028, CEC]),
  T(undefined, ["caf:cecafaU17", "Mistrzostwa CECAFA U-17", "CECAFA U-17", "CAF", "CAF", "U17", ["CECAFA", "U-17"], 2, 2028, CEC]),
  T(undefined, ["caf:wafuU20", "Turniej WAFU U-20", "WAFU U-20", "CAF", "CAF", "U20", ["WAFU", "U-20"], 2, 2028, WAF]),
  T(undefined, ["caf:wafuU17", "Turniej WAFU U-17", "WAFU U-17", "CAF", "CAF", "U17", ["WAFU", "U-17"], 1, 2028, WAF]),
  T(undefined, ["caf:unafU20", "Turniej UNAF U-20", "UNAF U-20", "CAF", "CAF", "U20", ["UNAF", "U-20"], 2, 2028, UNA]),
  T(undefined, ["caf:unafU17", "Turniej UNAF U-17", "UNAF U-17", "CAF", "CAF", "U17", ["UNAF", "U-17"], 1, 2028, UNA]),
  T(undefined, ["afc:igrzyska", "Igrzyska Azjatyckie — turniej piłkarski (U-23)", "Igrzyska Azjatyckie", "AFC", "AFC", "U23", ["ASIAN GAMES", "FOOTBALL"], 4, 2026, AS, { 2026: ["JPN"], 2030: ["QAT"], 2034: ["KSA"] }]), // OCA: Aichi-Nagoja, Doha, Rijad
  T(undefined, ["afc:igrzyskaK", "Igrzyska Azjatyckie — turniej piłkarski kobiet", "Igrzyska Azjatyckie kobiet", "AFC", "AFC", "K", ["ASIAN GAMES", "WOMEN"], 4, 2026, AS, { 2026: ["JPN"], 2030: ["QAT"], 2034: ["KSA"] }]),
  T(undefined, ["afc:seaU23", "Igrzyska Azji Południowo-Wschodniej (U-23)", "SEA Games", "AFC", "AFC", "U23", ["SEA GAMES", "FOOTBALL"], 2, 2027, SEA, { 2027: ["MAS"], 2029: ["SGP"], 2031: ["LAO"], 2033: ["PHI"] }]), // oca.asia
  T(undefined, ["afc:aseanU23", "Mistrzostwa ASEAN U-23", "ASEAN U-23", "AFC", "AFC", "U23", ["ASEAN", "U-23"], 2, 2027, SEA]),
  T(undefined, ["afc:aseanU19", "Mistrzostwa ASEAN U-19", "ASEAN U-19", "AFC", "AFC", "U19", ["ASEAN", "U-19"], 2, 2028, SEA]),
  T(undefined, ["afc:aseanU16", "Mistrzostwa ASEAN U-16", "ASEAN U-16", "AFC", "AFC", "U16", ["ASEAN", "U-16"], 2, 2028, SEA]),
  T(undefined, ["afc:saffU20", "Mistrzostwa SAFF U-20", "SAFF U-20", "AFC", "AFC", "U20", ["SAFF", "U-20"], 2, 2028, SAF]),
  T(undefined, ["afc:saffU17", "Mistrzostwa SAFF U-17", "SAFF U-17", "AFC", "AFC", "U17", ["SAFF", "U-17"], 1, 2027, SAF]),
  T(undefined, ["afc:waffU23", "Mistrzostwa WAFF U-23", "WAFF U-23", "AFC", "AFC", "U23", ["WAFF", "U-23"], 2, 2028, WAZ]),
  T(undefined, ["afc:gulfU23", "Puchar Zatoki U-23", "Puchar Zatoki U-23", "AFC", "AFC", "U23", ["GULF CUP", "U-23"], 2, 2027, GCC, { 2027: ["IRQ"] }]), // Basra 21.03–3.04.2027
  T(undefined, ["afc:cafa", "Puchar Narodów CAFA (Azja Środkowa)", "Puchar CAFA", "AFC", "AFC", "A", ["CAFA", "NATIONS CUP"], 2, 2027, CAZ]),
  // ——— FUTSAL ———
  T("futsal", ["fifa:msF", "Mistrzostwa Świata w futsalu", "MŚ futsal", "FIFA", "*", "A", ["FIFA FUTSAL", "WORLD CUP"], 4, 2028, ALL_F, undefined, { 2028: ["IDN", "KUW", "ESP", "MAR", "FRA"] }]), // zgłoszeni kandydaci; decyzja FIFA nieogłoszona
  T("futsal", ["fifa:msFK", "Mistrzostwa Świata w futsalu kobiet", "MŚ futsal kobiet", "FIFA", "*", "K", ["FIFA FUTSAL", "WOMEN'S WORLD CUP"], 4, 2029, ALL_F]), // 2025 Filipiny
  E("futsal", ["fifa:elMsF", "Eliminacje MŚ w futsalu", "El. MŚ futsal", "FIFA", "*", "A", ["FUTSAL WORLD CUP", "QUALIFIERS"], 4, 2028, ALL_F]),
  T("futsal", ["uefa:euroF", "Mistrzostwa Europy w futsalu", "EURO futsal", "UEFA", "UEFA", "A", ["UEFA", "FUTSAL EURO"], 4, 2030, UE_F, undefined, { 2030: ["CRO", "FIN", "FRA", "GEO", "KAZ", "POL", "ESP"] }]), // uefa.com: wybór we wrześniu 2027
  E("futsal", ["uefa:elEuroF", "Eliminacje mistrzostw Europy w futsalu", "El. EURO futsal", "UEFA", "UEFA", "A", ["FUTSAL EURO", "QUALIFYING"], 4, 2030, UE_F]),
  T("futsal", ["uefa:u19F", "Mistrzostwa Europy U-19 w futsalu", "EURO U-19 futsal", "UEFA", "UEFA", "U19", ["UEFA U-19", "FUTSAL EURO"], 2, 2027, UE_F.slice(0, 15), { 2027: ["KAZ"] }]), // uefa.com: Astana
  E("futsal", ["uefa:elU19F", "Eliminacje mistrzostw Europy U-19 w futsalu", "El. EURO U-19 futsal", "UEFA", "UEFA", "U19", ["U-19 FUTSAL EURO", "QUALIFYING"], 2, 2027, UE_F]),
  T("futsal", ["uefa:euroFK", "Mistrzostwa Europy w futsalu kobiet", "EURO futsal kobiet", "UEFA", "UEFA", "K", ["UEFA WOMEN'S", "FUTSAL EURO"], 4, 2027, UE_F.slice(0, 16), { 2027: ["CRO"] }]), // uefa.com
  E("futsal", ["uefa:elEuroFK", "Eliminacje mistrzostw Europy w futsalu kobiet", "El. EURO futsal kobiet", "UEFA", "UEFA", "K", ["W FUTSAL EURO", "QUALIFYING"], 4, 2027, UE_F]),
  T("futsal", ["conmebol:copaF", "Copa América w futsalu", "Copa América futsal", "CONMEBOL", "CONMEBOL", "A", ["COPA AMÉRICA", "FUTSAL"], 2, 2028, SA]),
  T("futsal", ["conmebol:copaFK", "Copa América w futsalu kobiet", "Copa América futsal kobiet", "CONMEBOL", "CONMEBOL", "K", ["COPA AMÉRICA", "FUTSAL FEMENINA"], 2, 2027, SA, { 2027: ["BRA"] }]), // CONMEBOL, kalendarz 2027
  T("futsal", ["conmebol:sudU20F", "Sudamericano U-20 w futsalu", "Sudamericano U-20 futsal", "CONMEBOL", "CONMEBOL", "U20", ["SUDAMERICANO", "FUTSAL SUB-20"], 2, 2028, SA]),
  T("futsal", ["conmebol:sudU17F", "Sudamericano U-17 w futsalu", "Sudamericano U-17 futsal", "CONMEBOL", "CONMEBOL", "U17", ["SUDAMERICANO", "FUTSAL SUB-17"], 2, 2028, SA]),
  T("futsal", ["caf:pnaF", "Puchar Narodów Afryki w futsalu", "PNA futsal", "CAF", "CAF", "A", ["FUTSAL", "AFCON"], 2, 2026, CA, { 2026: ["MAR"] }]), // cafonline.com
  E("futsal", ["caf:elPnaF", "Eliminacje Pucharu Narodów Afryki w futsalu", "El. PNA futsal", "CAF", "CAF", "A", ["FUTSAL AFCON", "QUALIFIERS"], 2, 2028, CA]),
  T("futsal", ["caf:pnaFK", "Puchar Narodów Afryki w futsalu kobiet", "PNA futsal kobiet", "CAF", "CAF", "K", ["WOMEN'S", "FUTSAL AFCON"], 2, 2027, CA]),
  T("futsal", ["afc:paF", "Puchar Azji w futsalu", "Puchar Azji futsal", "AFC", "AFC", "A", ["FUTSAL", "ASIAN CUP"], 2, 2028, AS, { 2028: ["KGZ"], 2030: ["CHN"] }]), // AFC XI 2026: rekomendacja komisji (insideworldfootball.com, 24.kg)
  E("futsal", ["afc:elPaF", "Eliminacje Pucharu Azji w futsalu", "El. Pucharu Azji futsal", "AFC", "AFC", "A", ["FUTSAL ASIAN CUP", "QUALIFIERS"], 2, 2028, AS]),
  T("futsal", ["afc:paFK", "Puchar Azji w futsalu kobiet", "Puchar Azji futsal kobiet", "AFC", "AFC", "K", ["WOMEN'S FUTSAL", "ASIAN CUP"], 2, 2028, AS, { 2028: ["CHN"] }]), // insideworldfootball.com 30.11.2026
  T("futsal", ["afc:aseanF", "Mistrzostwa ASEAN w futsalu", "ASEAN futsal", "AFC", "AFC", "A", ["ASEAN", "FUTSAL"], 1, 2027, SEA]),
  T("futsal", ["concacaf:chF", "Mistrzostwa CONCACAF w futsalu", "CONCACAF futsal", "CONCACAF", "CONCACAF", "A", ["CONCACAF", "FUTSAL"], 4, 2028, NC]),
  T("futsal", ["concacaf:chFK", "Mistrzostwa CONCACAF w futsalu kobiet", "CONCACAF futsal kobiet", "CONCACAF", "CONCACAF", "K", ["CONCACAF W", "FUTSAL"], 4, 2029, NC]),
  T("futsal", ["ofc:ncF", "Puchar Narodów OFC w futsalu", "Puchar OFC futsal", "OFC", "OFC", "A", ["OFC FUTSAL", "NATIONS CUP"], 2, 2028, OC]),
  T("futsal", ["ofc:ncFK", "Puchar Narodów OFC w futsalu kobiet", "Puchar OFC futsal kobiet", "OFC", "OFC", "K", ["OFC FUTSAL", "WOMEN'S CUP"], 2, 2028, OC]),
  // ——— PIŁKA PLAŻOWA ———
  T("plaza", ["fifa:msP", "Mistrzostwa Świata w piłce plażowej", "MŚ plaża", "FIFA", "*", "A", ["BEACH SOCCER", "WORLD CUP"], 2, 2027, ALL_P, { 2027: ["SLV"] }]), // FIFA 16.12.2026
  E("plaza", ["fifa:elMsP", "Eliminacje MŚ w piłce plażowej", "El. MŚ plaża", "FIFA", "*", "A", ["BEACH WORLD CUP", "QUALIFIERS"], 2, 2027, UE_P]),
  T("plaza", ["uefa:ebsl", "Euro Beach Soccer League", "Euro Beach Soccer League", "UEFA", "UEFA", "A", ["EURO BEACH", "SOCCER LEAGUE"], 1, 2027, UE_P, { 2027: ["ITA"] }]), // Superfinał 2027 — Viareggio (BSWW)
  T("plaza", ["uefa:ebslK", "Euro Beach Soccer League kobiet", "Euro Beach Soccer League kobiet", "UEFA", "UEFA", "K", ["WOMEN'S EURO", "BEACH LEAGUE"], 1, 2027, UE_P]),
  T("plaza", ["conmebol:copaP", "Copa América w piłce plażowej", "Copa América plaża", "CONMEBOL", "CONMEBOL", "A", ["COPA AMÉRICA", "FÚTBOL PLAYA"], 2, 2027, SA, { 2027: ["BRA"] }]), // CONMEBOL, kalendarz 2027
  T("plaza", ["conmebol:sudU20P", "Sudamericano U-20 w piłce plażowej", "Sudamericano U-20 plaża", "CONMEBOL", "CONMEBOL", "U20", ["SUDAMERICANO", "PLAYA SUB-20"], 2, 2027, SA, { 2027: ["CHI"] }]), // CONMEBOL, kalendarz 2027
  T("plaza", ["caf:pnaP", "Puchar Narodów Afryki w piłce plażowej", "PNA plaża", "CAF", "CAF", "A", ["BEACH SOCCER", "AFCON"], 2, 2026, CA, { 2026: ["SEN"] }]), // cafonline.com
  T("plaza", ["caf:cosafaP", "Puchar COSAFA w piłce plażowej", "COSAFA plaża", "CAF", "CAF", "A", ["COSAFA BEACH", "SOCCER"], 1, 2027, p("RSA MOZ SEY MAD MRI COM ANG TAN NAM")]),
  T("plaza", ["afc:paP", "Puchar Azji w piłce plażowej", "Puchar Azji plaża", "AFC", "AFC", "A", ["BEACH SOCCER", "ASIAN CUP"], 2, 2028, p("THA UAE OMA JPN CHN BHR KUW QAT KSA IRN IDN MAS VIE LBN")]),
  T("plaza", ["concacaf:chP", "Mistrzostwa CONCACAF w piłce plażowej", "CONCACAF plaża", "CONCACAF", "CONCACAF", "A", ["CONCACAF", "BEACH SOCCER"], 2, 2027, p("MEX SLV CRC USA BAH PAN GUA TRI DOM PUR CUW")]),
  T("plaza", ["ofc:ncP", "Puchar Narodów OFC w piłce plażowej", "Puchar OFC plaża", "OFC", "OFC", "A", ["OFC BEACH SOCCER", "NATIONS CUP"], 2, 2026, OC, { 2026: ["TAH"] }]), // 22–31.10.2026 Tahiti (pina.com.fj)
];
