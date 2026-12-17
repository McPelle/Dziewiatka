// Sędziowie międzynarodowi FIFA spoza UEFA — oficjalna lista obsady MŚ 2026 („FIFA World Cup 2026 — List of appointed FIFA Match
// Officials”, FIFA, dokument z komunikatu „FIFA World Cup 2026 match referees appointed”: 52 sędziów, 88 asystentów, 30 sędziów
// wideo z sześciu konfederacji). Tu — tylko federacje SPOZA UEFA (UEFA: data/sedziowieUefa.ts). Zapis jak w dokumencie FIFA
// (bez znaków diakrytycznych): [imię, nazwisko]. g — sędziowie główni, a — asystenci, v — sędziowie wideo (VMO).
// Pełnej Listy Międzynarodowej FIFA 2026 (wszystkie federacje) gra nie zawiera — luka: docs/LUKI_P5.txt.
export interface ZespolFifa { g: [string, string][]; a: [string, string][]; v: [string, string][] }
/** kod FIFA federacji → sędziowie z listy MŚ 2026 */
export const SEDZIOWIE_FIFA_MS2026: Record<string, ZespolFifa> = {
  ALG: { g: [["Mustapha", "Ghorbal"]], a: [["Mokrane", "Gourari"], ["Abbes Akram", "Zerhouni"]], v: [] },
  ANG: { g: [], a: [["Jerson", "Santos"]], v: [] },
  ARG: { g: [["Yael", "Falcon Perez"], ["Dario", "Herrera"], ["Facundo", "Tello"]], a: [["Cristian", "Navarro"], ["Juan Pablo", "Belatti"], ["Gabriel", "Chade"], ["Facundo", "Rodriguez"], ["Maximiliano", "Del Yesso"]], v: [["Hernan", "Mastrangelo"]] },
  AUS: { g: [["Alireza", "Faghani"]], a: [["George", "Lakrindis"], ["James", "Lindsay"]], v: [["Shaun", "Evans"]] },
  BRA: { g: [["Raphael", "Claus"], ["Ramon", "Abatti"], ["Wilton", "Sampaio"]], a: [["Bruno", "Boschilia"], ["Bruno", "Pires"], ["Rafael", "Alves"], ["Danilo", "Manis"], ["Rodrigo", "Figueiredo"]], v: [["Rodolpho", "Toski"]] },
  CAN: { g: [["Drew", "Fischer"]], a: [["Lyes", "Arfa"], ["Micheal", "Barwegen"]], v: [] },
  CHI: { g: [["Cristian", "Garay"]], a: [["Jose", "Retamal"], ["Miguel", "Rocha"]], v: [["Juan", "Lara"]] },
  CHN: { g: [["Ning", "Ma"]], a: [["Fei", "Zhou"]], v: [["Ming", "Fu"]] },
  CMR: { g: [], a: [["Elvis", "Noupue"]], v: [] },
  COL: { g: [["Andres", "Rojas"]], a: [["Alexander", "Guzman"]], v: [["Nicolas", "Gallo"]] },
  CRC: { g: [["Juan", "Calderon"]], a: [["Juan Carlos", "Mora"]], v: [] },
  EGY: { g: [["Amin", "Mohamed"]], a: [["Mahmoud", "Abouelregal"], ["Ahmed", "Hossam Taha"]], v: [["Mahmoud", "Ashour"]] },
  GAB: { g: [["Pierre", "Atcho"]], a: [["Amos", "Abeigne"], ["Boris", "Ditsoga"]], v: [] },
  HON: { g: [["Hector Said", "Martinez"]], a: [["Walter", "Lopez"], ["Christian", "Ramirez"]], v: [] },
  JAM: { g: [["Oshane", "Nation"]], a: [], v: [] },
  JOR: { g: [["Adham", "Makhadmeh"]], a: [["Mohammad", "Al Kalaf"], ["Ahmad", "Al Roalle"]], v: [] },
  JPN: { g: [["Yusuke", "Araki"]], a: [["Jun", "Mihara"]], v: [] },
  KSA: { g: [["Khalid", "Al Turais"]], a: [["Mohammed", "Al Abakry"]], v: [["Abdullah", "Alshehri"]] },
  MAR: { g: [["Jalal", "Jayed"]], a: [["Mostafa", "Akarkad"], ["Zakaria", "Brinsi"]], v: [["Hamza", "El Fariq"]] },
  MEX: { g: [["Katia", "Garcia"], ["Cesar", "Ramos"]], a: [["Alberto", "Morin"], ["Marco", "Bisguerra"], ["Sandra", "Ramirez"]], v: [["Erick", "Miranda"], ["Guillermo", "Pacheco"]] },
  MTN: { g: [["Dahane", "Beida"]], a: [], v: [] },
  NCA: { g: [], a: [["Antonio", "Pupiro"]], v: [["Tatiana", "Guzman"]] },
  NZL: { g: [["Campbell-Kirk", "Kawana-Waugh"]], a: [["Isaac", "Trevis"]], v: [] },
  PAR: { g: [["Juan Gabriel", "Benitez"]], a: [["Eduardo", "Cardozo"], ["Milciades", "Saldivar"]], v: [] },
  PER: { g: [["Kevin", "Ortega"]], a: [["Michael", "Orue"]], v: [] },
  QAT: { g: [["Abdulrahman", "Al Jassim"]], a: [["Saoud", "Al Maqaleh"], ["Taleb", "Al Marri"]], v: [["Khamis", "Al-Marri"]] },
  RSA: { g: [["Abongile", "Tom"]], a: [["Zakhele", "Siwela"]], v: [] },
  SLV: { g: [["Ivan", "Barton"]], a: [["David", "Moran"]], v: [] },
  SOM: { g: [["Omar Abdulkadir", "Artan"]], a: [], v: [] },
  TRI: { g: [], a: [["Caleb", "Wales"]], v: [] },
  UAE: { g: [["Omar", "Al Ali"]], a: [["Mohamed", "Al Hammadi"]], v: [["Mohammed", "Obaid Khadim"]] },
  URU: { g: [["Gustavo", "Tejera"]], a: [["Carlos", "Barreiro"], ["Nicolas", "Taran"]], v: [["Antonio", "Garcia"], ["Leodan", "Gonzalez"]] },
  USA: { g: [["Ismail", "Elfath"], ["Tori", "Penso"]], a: [["Brooke", "Mayo"], ["Kyle", "Atkins"], ["Kathryn", "Nesbitt"], ["Corey", "Parker"]], v: [["Joe", "Dickerson"], ["Armando", "Villarreal"]] },
  UZB: { g: [["Ilgiz", "Tantashev"]], a: [["Timur", "Gaynullin"], ["Andrey", "Tsapenko"]], v: [] },
  VEN: { g: [["Jesus", "Valenzuela"]], a: [["Tulio", "Moreno"], ["Jorge", "Urrego"]], v: [["Juan", "Soto"]] },
};
