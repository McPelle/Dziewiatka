// Kompozycyjne teksty reżysera: wymyślone firmy (bez prawdziwych marek), media opisowo (bez nazw realnych redakcji),
// transparenty kibiców (bez wulgaryzmów i polityki), tytuły działaczy wg szczebla i modelu własności.
import { BRANZE_REGIONU } from "../region";
import { zpnGracza } from "../zpn";
import type { Klub, StanGry } from "../types";
import type { Rng } from "./los";
import type { Szczebel } from "./typy";

export const zl = (n: number) => `${Math.round(n).toLocaleString("pl-PL")} zł`;
/** Kwota zaokrąglona „po ludzku” (50 zł, 100 zł, 500 zł, 1000 zł). */
export const kwota = (x: number) => { const a = Math.abs(x); const k = a < 1000 ? 50 : a < 10000 ? 100 : a < 100000 ? 500 : 1000; return Math.max(k, Math.round(x / k) * k); };

const MIES_D = ["stycznia", "lutego", "marca", "kwietnia", "maja", "czerwca", "lipca", "sierpnia", "września", "października", "listopada", "grudnia"];
const DNI = ["niedziela", "poniedziałek", "wtorek", "środa", "czwartek", "piątek", "sobota"];
export const dataTxt = (d: Date) => `${DNI[d.getDay()]}, ${d.getDate()} ${MIES_D[d.getMonth()]}`;

// ——— Firmy (wymyślone): rdzeń + rdzeń/końcówka + forma prawna + branża regionu ———
const RDZ_A = ["Mar", "Jan", "Kow", "Wik", "Ter", "Agro", "Eko", "Stal", "Drew", "Kam", "Rol", "Hen", "Gra", "Bog", "Zbys", "Sta", "Mir", "Tom", "Las", "Wod", "Mleko", "Piek", "Bart", "Kraw", "Ryb"];
const RDZ_B = ["bud", "trans", "pol", "mex", "tech", "stal", "drew", "rol", "met", "bet", "kop", "max", "plast", "serwis", "gaz", "term", "lux", "trak", "flex", "spaw"];
const FORMY_MALE = ["P.H.U.", "F.H.U.", "P.P.H.U.", "Zakład", "s.c."];
const FORMY_DUZE = ["sp. z o.o.", "S.A.", "Sp. k.", "Group sp. z o.o."];
const RODZINNE = ["Stolarnia", "Piekarnia", "Masarnia", "Warsztat samochodowy", "Ubojnia drobiu", "Hurtownia owoców", "Skup złomu", "Usługi koparką", "Tartak", "Ferma drobiu"];
const NAZW_RODZ = ["Wiśniewscy", "Kubiakowie", "Zającowie", "Nowakowie", "Mazurowie", "Kaczmarkowie", "Pawlakowie", "Grabowscy", "Sobczakowie", "Michalakowie", "Wróblowie", "Dudkowie"];
const ZAKAZANE = /orlen|lotos|budimex|mostostal|polsat|comarch|asseco|tauron|energa|enea|amica|fakro|atlas|inea|polbud|ekobud/i;
const kap = (t: string) => t[0].toUpperCase() + t.slice(1);

export function branzaRegionu(s: StanGry, r: Rng): string {
  const lista = BRANZE_REGIONU[zpnGracza(s).kod] ?? ["firma budowlana", "firma transportowa", "hurtownia", "zakład produkcyjny", "producent mebli"];
  return r.wybierz(lista);
}
/** Wymyślona firma dopasowana do szczebla: rodzinny biznes w B-klasie, spółka w Ekstraklasie. */
export function firma(s: StanGry, szczebel: Szczebel, r: Rng, miasto?: string): { nazwa: string; branza: string } {
  const branza = branzaRegionu(s, r);
  for (let i = 0; i < 8; i++) {
    let n: string;
    if (szczebel === "amatorski" && r.szansa(0.45)) n = `${r.wybierz(RODZINNE)} ${r.wybierz(NAZW_RODZ)}${miasto && r.szansa(0.4) ? ` (${miasto})` : ""}`;
    else {
      const rdzen = `${r.wybierz(RDZ_A)}${r.szansa(0.5) ? "-" + kap(r.wybierz(RDZ_B)) : r.wybierz(RDZ_B)}`;
      n = szczebel === "zawodowy" ? `${rdzen} ${r.wybierz(FORMY_DUZE)}` : r.szansa(0.5) ? `${r.wybierz(FORMY_MALE)} „${rdzen}”` : `${rdzen} ${r.wybierz(["sp. z o.o.", "s.c.", "Sp. j."])}`;
    }
    if (!ZAKAZANE.test(n)) return { nazwa: n, branza };
  }
  return { nazwa: `P.H.U. „Wik-Trans”`, branza };
}

// ——— Media opisowo (żadnych nazw prawdziwych redakcji) ———
export function media(szczebel: Szczebel, r: Rng): string {
  return r.wybierz(szczebel === "zawodowy"
    ? ["ogólnopolski portal sportowy", "jeden z tabloidów", "popularny kanał piłkarski w sieci", "dziennikarz ogólnopolskiej gazety sportowej"]
    : szczebel === "polzawodowy"
      ? ["regionalny portal sportowy", "wojewódzki dziennik", "regionalne radio", "lokalna telewizja kablowa"]
      : ["tygodnik powiatowy", "gminny portal", "lokalna grupa kibiców w sieci", "profil klubu sąsiadów w mediach społecznościowych"]);
}

// ——— Działacze wg szczebla i modelu własności ———
/** Najważniejszy działacz klubu: przypadek „m” (mianownik), „d” (dopełniacz/biernik), „n” (narzędnik), „c” (celownik). */
export function prezes(k: Klub, szczebel: Szczebel, p: "m" | "d" | "n" | "c" = "m"): string {
  const glowa = k.wlasciciel === "inwestor" ? "właściciel" : "prezes";
  const reszta = k.wlasciciel === "inwestor" ? "klubu" : k.wlasciciel === "samorzad" ? (szczebel === "amatorski" ? "klubu gminnego" : "klubu miejskiego") : k.wlasciciel === "stowarzyszenie" ? "stowarzyszenia" : szczebel === "zawodowy" ? "spółki" : szczebel === "polzawodowy" ? "zarządu" : "klubu";
  const odm = glowa === "prezes" ? { m: "prezes", d: "prezesa", n: "prezesem", c: "prezesowi" } : { m: "właściciel", d: "właściciela", n: "właścicielem", c: "właścicielowi" };
  return `${odm[p]} ${reszta}`;
}

// ——— Transparenty protestu (kompozycyjne; bez wulgaryzmów, polityki i adresów do osób prywatnych) ———
const T_ADRES = ["ZARZĄD", "PIŁKARZE", "PREZESIE", "TRENERZE"];
const T_TRESC = ["GDZIE AMBICJA?", "WSTYD!", "HERB NA PIERSI TO NIE OZDOBA", "GRAJCIE Z SERCEM ALBO ODEJDŹCIE", "SZACUNEK TRZEBA WYWALCZYĆ", "DOŚĆ OBIETNIC — CZAS NA WYNIKI", "MY JESTEŚMY Z WAMI ZAWSZE. A WY?", "GDZIE PLAN NA TEN KLUB?"];
export function transparent(k: Klub, r: Rng): string {
  if (r.szansa(0.25)) return `${k.miasto.toUpperCase()} ZASŁUGUJE NA WIĘCEJ`;
  if (r.szansa(0.2) && k.wlasciciel === "inwestor") return "KLUB TO KIBICE, NIE TABELKA W EXCELU";
  return `${r.wybierz(T_ADRES)}, ${r.wybierz(T_TRESC)}`;
}
export function kibiceKto(r: Rng): string {
  return r.wybierz(["część kibiców z trybuny za bramką", "najwierniejsi kibice", "grupa kibiców z młyna", "kibice z sektora rodzinnego i młyna", "stali bywalcy z trybuny krytej"]);
}
