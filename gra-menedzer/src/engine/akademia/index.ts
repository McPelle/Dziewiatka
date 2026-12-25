// Akademia klubu — publiczne API (engine/akademia). Rozbudowuje istniejące moduły zamiast je dublować:
//  • juniorzy.ts (skład U-19/U-17, nabór „z ulicy”, promocje, wypożyczenia) — tu: mnożniki naboru i rozwoju, tydzień;
//  • generatorTalentow (kotwice talentów, wirtualne roczniki, kategorie, kadra wojewódzka) — tu: szkoła, rodzice, testy,
//    wiek biologiczny, ścieżka rozwoju, drużyny dziecięce i certyfikacja z roczników;
//  • ligaJuniorow (ligi U-19/U-17, CLJ) — tu: mistrzostwa juniorów na przełomie sezonu;
//  • lista2Reszta (licencje trenerów akademii) — tu: licencje do certyfikacji;
//  • generatorTreningu/szkoleniePzpn (etapy PZPN) — tu: trening wg etapu;
//  • generatorFinansow (plan budżetu, pozycja „młodzież”) — tu: rozbicie i dodatkowe przepływy;
//  • sezon.ts (ekwiwalent V/88, podkupienie z akademii) — tu: agenci, umowy (kontrakt chroni przed podkupieniem).
import type { StanGry, Zawodnik } from "../types";
import { stanAkademii, kronika } from "./stan";
import { mnoznikAkademii } from "./rozwoj";
import { kwartalUrodzenia, wiekBiologiczny } from "./zawodnik";
import { GWIAZDKI_CERT, typowaSkladka } from "./realia";
import { duzeMiasto } from "./stan";
import type { PolitykaAkademii } from "./typy";
import { imieINazwisko } from "../odmiana";

export * from "./typy";
export { stanAkademii, migrujAkademie, sprzatnijNieobecnych, legendaAkademii, duzeMiasto } from "./stan";
export { NAZWA_CERT, GWIAZDKI_CERT, KOLEJNOSC_CERT, WYMAGANIA_CERT, KWOTA_NA_DRUZYNE, GRUPY_KADR, NAZWA_ZPN_WOJ, profilSzczebla, typowaSkladka, stypendiumSzczebla, URAZY_WZROSTOWE } from "./realia";
export { druzynyDzieciece, ocenaCertyfikatu, dotacjaCertyfikatu, zlozWniosekCertyfikatu, type DruzynaDziecieca, type OcenaCert } from "./certyfikacja";
export { finanseAkademii, dzieciWSzkoleniu, type FinanseAkademii } from "./finanse";
export { podpiszUmoweSzkoleniowa, podpiszPierwszyKontrakt, rozmowaZRodzicami, maKontraktAkademii, type FunkcjaEkwiwalentu } from "./umowy";
export { kartaWychowanka, sciezkaRozwoju, szkolaJuniora, rodzinaJuniora, testyMotoryczne, wiekBiologiczny, kwartalUrodzenia, rozkladRae, wychowankowieKlubu, normaAkademii, type KartaWychowanka, type EtapSciezki } from "./zawodnik";
export { skladnikiRozwoju, mnoznikAkademii, zarejestrujWplywSztabuAkademii, type WplywSztabuAkademii } from "./rozwoj";
export { tydzienAkademii } from "./tydzien";
export { sezonAkademii, transferyWychowankow, bilansWychowankow, type ZaleznosciRoku } from "./rok";

/** Mnożnik szansy naboru „z ulicy” (juniorzy.naborUlicy): UKS-y partnerskie, wysokość składki, certyfikat. */
export function mnoznikNaboru(s: StanGry): number {
  const st = s.akademiaKlubu; const k = s.kluby[s.mojKlub];
  if (!st || !k || st.klubId !== k.id) return 1;
  const typ = typowaSkladka(k.poziom, duzeMiasto(k));
  const skl = st.polityka.skladka <= 0 ? 1.15 : Math.max(0.75, Math.min(1.1, 1 - (st.polityka.skladka - typ) / (typ * 2.5)));
  return Math.max(0.6, Math.min(1.6, (1 + st.polityka.uksPartnerzy * 0.04) * skl * (1 + GWIAZDKI_CERT[st.cert.poziom] * 0.03)));
}

/** Mnożnik rozwoju juniora z akademii (juniorzy.rozwojJuniorow). */
export function mnoznikRozwojuAkademii(s: StanGry, z: Zawodnik, miesiac: number): number {
  return mnoznikAkademii(s, z, s.akademiaKlubu?.klubId === s.mojKlub ? s.akademiaKlubu : undefined, miesiac);
}

/** Po wypatrzeniu adepta (juniorzy.naborUlicy) — efekt daty urodzenia (RAE): bez korekty część drobnych, późno urodzonych
 *  chłopców odpada na testach siłowo-szybkościowych (zwraca false — nie przyjęty). Z korektą (ocena wg wieku biologicznego)
 *  zostają, a późno dojrzewający dostają trochę wyższy potencjał. */
export function poNaborzeAkademii(s: StanGry, z: Zawodnik): boolean {
  const st = stanAkademii(s); if (!st) return true;
  const kw = kwartalUrodzenia(s, z);
  const pozny = kw >= 3 && wiekBiologiczny(z).biologiczny < z.wiek + 0.6;
  if (!pozny) return true;
  if (!st.polityka.korektaRae) return Math.random() > (kw === 4 ? 0.45 : 0.3);
  z.potencjal = Math.min(94, z.potencjal + 2);
  kronika(s, st, "🔎", `${imieINazwisko(z)} (urodzony w ${kw === 4 ? "IV" : "III"} kwartale, drobniejszy od rówieśników) przyjęty dzięki ocenianiu wg wieku biologicznego — w starym systemie odpadłby na testach siłowych.`, false);
  return true;
}

/** Zmiana polityki akademii przez gracza (UI). */
export function ustawPolitykeAkademii(s: StanGry, zmiana: Partial<PolitykaAkademii>): string | null {
  const st = stanAkademii(s); if (!st) return "Brak akademii.";
  const k = s.kluby[s.mojKlub];
  if (zmiana.uksPartnerzy != null) {
    const n = Math.max(0, Math.min(12, Math.round(zmiana.uksPartnerzy)));
    const dodane = n - st.polityka.uksPartnerzy;
    if (dodane > 0) {
      const koszt = dodane * (k.poziom <= 2 ? 12_000 : k.poziom <= 4 ? 5_000 : 1_500);
      if (k.kasa < koszt) return `Umowa partnerska z UKS-em to sprzęt i szkolenia dla trenerów — brakuje ${(koszt - k.kasa).toLocaleString("pl-PL")} zł.`;
      k.kasa -= koszt;
      kronika(s, st, "🤝", `Akademia podpisała ${dodane === 1 ? "umowę partnerską z kolejnym UKS-em" : `${dodane} umowy partnerskie z UKS-ami`} z okolicy: komplety piłek i znaczników, konsultacje dla trenerów, pierwszeństwo w obserwacji najzdolniejszych dzieci (koszt ${koszt.toLocaleString("pl-PL")} zł).`, false);
    }
    st.polityka.uksPartnerzy = n;
  }
  if (zmiana.skladka != null) st.polityka.skladka = Math.max(0, Math.min(600, Math.round(zmiana.skladka / 10) * 10));
  if (zmiana.korektaRae != null) st.polityka.korektaRae = zmiana.korektaRae;
  if (zmiana.obozy != null) st.polityka.obozy = zmiana.obozy;
  if (zmiana.internat != null) st.polityka.internat = zmiana.internat;
  if (zmiana.sms != null) st.polityka.sms = zmiana.sms;
  if (zmiana.naborDyrektor != null) st.polityka.naborDyrektor = zmiana.naborDyrektor; // 2.1.20: false — nabór prowadzi gracz
  return null;
}
