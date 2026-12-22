// Profile transmisji (K2): jeden silnik komentarza i profil dla każdego rodzaju meczu (plan „Komentatorzy”, sekcja 3).
// Poziom meczu zmienia TYLKO styl, atmosferę i oprawę. Duet (2 osoby) jest zawsze ten sam co do liczby: nigdy „sam spiker”.
// Profil wybiera: zapowiedź po pierwszym gwizdku, tematy w ciszy (klimat z tabeli planu), tempo i gęstość komentarza
// (hala i plaża — streszczone), łagodność ocen (młodzież — bez ostrej krytyki nieletnich), oprawę (studio, hymn, słownik
// wymowy obcych nazwisk). Szczegóły studia (K10), słownik wymowy (K9) i przepisy hali i plaży (K14) to kolejne punkty;
// tu są flagi i zdania ogólne. Fakty o przepisach w zdaniach profilu są ze źródeł (UEFA: zniesienie reguły goli na wyjeździe
// od sezonu 2021/22; FIFA Futsal Laws: czas zatrzymywany, faule akumulowane i 10 m, 4 sekundy; FIFA Beach Soccer Laws i BSWW:
// brak remisów, dogrywka 3 min, rzuty karne). Czysty moduł bez importów silnika.
import { szczebelLigi, type Szczebel } from "./szczebel";
import type { GrupaKomentatorow, RodzajRozgrywek } from "./typy";

export type IdProfilu =
  | "lokalna" | "regionalna" | "rezerwy" | "ligaZawodowa" | "pucharWojewodzki" | "pucharKrajowy" | "uefa" | "kadra" | "mlodziez" | "futsal" | "plaza";

export interface ProfilTransmisji {
  id: IdProfilu;
  /** grupa komentatorów (sekcja 4 planu) */
  grupa: GrupaKomentatorow;
  /** klimat z tabeli planu (opis dla ustawień i testów, nie trafia do zdań) */
  klimat: string;
  /** o czym mówią (tematy z tabeli planu) */
  tematy: readonly string[];
  oprawa: {
    transmisja: "klubowa" | "regionalna" | "telewizja" | "europejska" | "reprezentacja";
    /** studio przed i po meczu (K10) */
    studio: boolean;
    /** hymn przed meczem */
    hymn: boolean;
    /** słownik wymowy obcych nazwisk (K9) */
    slownikWymowy: boolean;
    /** hala i plaża: komentarz streszczony (tylko ważne chwile i krótkie podsumowania) */
    streszczony: boolean;
  };
  styl: {
    /** mnożnik odstępu drobnych zdań (> 1 — rzadziej) */
    odstep: number;
    /** mnożnik emocji głosu */
    emocja: number;
    /** czy ekspert może ostro krytykować (młodzież: nie) */
    krytyka: boolean;
    /** mnożnik szansy, że ekspert zabierze głos */
    ekspert: number;
  };
  /** kategorie zdań profilu (frazyDuetu): zapowiedź i uwagi w ciszy */
  zapowiedz: `zap_${IdProfilu}`;
  cisza: `cisza_${IdProfilu}`;
}

const P = (id: IdProfilu, grupa: GrupaKomentatorow, klimat: string, tematy: string[], oprawa: Partial<ProfilTransmisji["oprawa"]> & { transmisja: ProfilTransmisji["oprawa"]["transmisja"] },
  styl: Partial<ProfilTransmisji["styl"]> = {}): ProfilTransmisji => ({
  id, grupa, klimat, tematy,
  oprawa: { studio: false, hymn: false, slownikWymowy: false, streszczony: false, ...oprawa },
  styl: { odstep: 1, emocja: 1, krytyka: true, ekspert: 1, ...styl },
  zapowiedz: `zap_${id}` as const, cisza: `cisza_${id}` as const,
});

/** Wszystkie profile (jedna tabela, sekcja 3 planu). */
export const PROFILE: Record<IdProfilu, ProfilTransmisji> = {
  lokalna: P("lokalna", "lokalni", "lokalna transmisja klubowa, swojsko, z szacunkiem dla amatorów", ["boisko", "pogoda", "kibice", "derby sąsiednich miejscowości", "zawodnicy po pracy"], { transmisja: "klubowa" }, { odstep: 1.15, emocja: 0.9 }),
  regionalna: P("regionalna", "regionalni", "regionalne radio lub telewizja", ["tabela", "awans", "utrzymanie", "derby regionu"], { transmisja: "regionalna" }),
  rezerwy: P("rezerwy", "regionalni", "jak szczebel, na którym grają rezerwy", ["statystyki z meczu", "talenty z rezerw"], { transmisja: "regionalna" }),
  ligaZawodowa: P("ligaZawodowa", "zawodowi", "pełna telewizja, studio przed i po meczu", ["analiza taktyki", "forma", "kluczowe momenty"], { transmisja: "telewizja", studio: true }, { emocja: 1.05 }),
  pucharWojewodzki: P("pucharWojewodzki", "regionalni", "mały kontra duży", ["szansa na sensację"], { transmisja: "regionalna" }),
  pucharKrajowy: P("pucharKrajowy", "zawodowi", "wielkie emocje", ["sensacje", "dogrywka", "karne"], { transmisja: "telewizja", studio: true }, { emocja: 1.1 }),
  uefa: P("uefa", "zawodowi", "europejski wieczór", ["dwumecz bez reguły goli na wyjeździe", "rywal z zagranicy", "wymowa obcych nazwisk"], { transmisja: "europejska", studio: true, slownikWymowy: true }, { emocja: 1.1 }),
  kadra: P("kadra", "zawodowi", "najwyższa ranga, hymn", ["eliminacje", "turniej", "grupa"], { transmisja: "reprezentacja", studio: true, hymn: true, slownikWymowy: true }, { emocja: 1.15 }),
  mlodziez: P("mlodziez", "mlodziez", "ton wspierający", ["rozwój", "talent", "bez ostrej krytyki nieletnich"], { transmisja: "regionalna" }, { krytyka: false, emocja: 0.95 }),
  futsal: P("futsal", "futsal", "szybki rytm, komentarz streszczony", ["zatrzymywany czas", "faule akumulowane", "rzut z 10 m", "lotny bramkarz", "4 sekundy"], { transmisja: "regionalna", streszczony: true }, { odstep: 1.8, ekspert: 0.7 }),
  plaza: P("plaza", "plaza", "piasek, widowisko, komentarz streszczony", ["przewrotki", "brak remisów", "dogrywka 3 min", "karne"], { transmisja: "regionalna", streszczony: true }, { odstep: 1.8, ekspert: 0.7 }),
};

/** Dane meczu do wyboru profilu (bez trybu kariery). */
export interface MeczDoProfilu {
  /** poziom gospodarza (1 = Ekstraklasa…; zależy od struktury województwa, więc tylko rezerwowo) */
  poziom: number;
  /** nazwa ligi gospodarza z danych gry — decyduje o szczeblu */
  liga?: string;
  rozgrywki?: RodzajRozgrywek;
  /** nazwa pucharu: „STS Puchar Polski — …” / „STS Superpuchar Polski” (centralne) albo „Puchar Polski (ZPN) — …” (wojewódzki) */
  puchar?: string;
  mlodziez?: boolean;
  rezerwy?: boolean;
  dyscyplina?: "pilka" | "futsal" | "plaza";
}

/** Grupa szczebla ligowego: II liga i wyżej — zawodowi; III, IV, V liga i okręgówka — regionalni; klasy A, B, C i niżej — lokalni. */
export function grupaSzczebla(sz: Szczebel): GrupaKomentatorow {
  return sz === "ekstraklasa" || sz === "I" || sz === "II" ? "zawodowi" : sz === "III" || sz === "IV" || sz === "V" || sz === "okregowa" ? "regionalni" : "lokalni";
}

/** Puchar centralny (PZPN: STS Puchar Polski i Superpuchar Polski) czy wojewódzki (ZPN). */
export const pucharCentralny = (nazwa: string | undefined) => !!nazwa && /^(STS )?(Puchar Polski|Superpuchar Polski)(?! \(ZPN\))/.test(nazwa.trim()) && !/ZPN|na szczeblu|regionaln|Dolnego Śląska/i.test(nazwa);

/** Profil transmisji meczu. */
export function profilMeczu(m: MeczDoProfilu): ProfilTransmisji {
  if (m.dyscyplina === "futsal") return PROFILE.futsal;
  if (m.dyscyplina === "plaza") return PROFILE.plaza;
  if (m.mlodziez) return PROFILE.mlodziez;
  if (m.rozgrywki === "kadra") return PROFILE.kadra;
  if (m.rozgrywki === "uefa") return PROFILE.uefa;
  const sz = szczebelLigi(m.liga, m.poziom), g = grupaSzczebla(sz);
  if (m.rozgrywki === "puchar") return pucharCentralny(m.puchar) ? PROFILE.pucharKrajowy : PROFILE.pucharWojewodzki;
  if (m.rezerwy) return { ...PROFILE.rezerwy, grupa: g }; // rezerwy: komentatorzy szczebla, na którym grają
  return g === "zawodowi" ? PROFILE.ligaZawodowa : g === "regionalni" ? PROFILE.regionalna : PROFILE.lokalna;
}

/** Rozpoznanie rodzaju meczu z danych meczu gry (id drużyn, nazwa pucharu z m.puchar, flaga UEFA). Wspólne dla 4 karier. */
export function rodzajZMeczu(o: { dom: string; gosc: string; puchar?: string; uefa?: boolean; nazwyDruzyn?: string[] }): Pick<MeczDoProfilu, "rozgrywki" | "mlodziez" | "puchar"> {
  const p = (o.puchar ?? "").trim();
  const mlodziez = /\bU-?\s?(1[0-9]|2[01])\b|junior|CLJ|młodzież/i.test(p) || (o.nazwyDruzyn ?? []).some((n) => /\bU-?\s?(1[0-9]|2[01])\b|junior/i.test(n));
  if (/^kadra-/.test(o.dom) || /^kadra-/.test(o.gosc)) return { rozgrywki: "kadra", mlodziez, puchar: p || undefined };
  if (o.uefa || /Liga Mistrzów|Liga Europy|Liga Konferencji|Superpuchar UEFA/i.test(p)) return { rozgrywki: "uefa", mlodziez, puchar: p || undefined };
  if (!p || /^Sparing/i.test(p)) return { rozgrywki: "liga", mlodziez }; // mecz towarzyski: profil szczebla gospodarza
  return { rozgrywki: "puchar", mlodziez, puchar: p };
}
