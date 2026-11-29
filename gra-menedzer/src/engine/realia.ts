// Realia polskiej piłki — partia urealnień (lista 100 propozycji): przepisy ZPN, życie niższych lig, kalendarz
// wiejski i szkolny, zebrania stowarzyszeń, bufet meczowy, kierownik ds. bezpieczeństwa, prąd przy oświetleniu,
// obowiązek drużyn młodzieżowych, powroty z emigracji, turniej o Puchar Wójta, dni miasta. Wołane z sezon.ts.
import { los, losInt, szansa, wybierz, zl } from "./losuj";
import { nowyZawodnik, KADRA } from "./swiat";
import { NARODOWOSCI } from "../data/narodowosci";
import { zpnGracza } from "./zpn";
import type { StanGry, Zawodnik } from "./types";

const moj = (s: StanGry) => s.kluby[s.mojKlub];
const kadra = (s: StanGry): Zawodnik[] => moj(s).zawodnicy.map((id) => s.zawodnicy[id]).filter(Boolean);
const wiejski = (s: StanGry) => { const k = moj(s); return k.poziom >= 7 || (k.pojemnosc ?? 0) < 600; };

/** Nieobecności kalendarzowe (dopisywane do losowych przed każdą kolejką): żniwa, matura, wesela, praca sezonowa. */
export function sezonoweNieobecnosci(s: StanGry, n: number): void {
  const k = moj(s); if (!k || k.poziom < 6) return;
  const r = s.kolejka, pol = Math.ceil(n / 2);
  const z = kadra(s).filter((x) => !s.niedostepni[x.id]);
  const dodaj = (lista: Zawodnik[], ile: number, powod: string) => { for (const x of lista.sort(() => Math.random() - 0.5).slice(0, ile)) s.niedostepni[x.id] = powod; };
  // żniwa (sierpień — pierwsze kolejki jesieni) i wykopki (koniec września) w klubach wiejskich
  if (wiejski(s) && (r <= 1 || r === 6) && szansa(0.7)) dodaj(z.filter((x) => x.wiek >= 20), losInt(1, 2), r <= 1 ? "żniwa w gospodarstwie rodziców" : "wykopki — pomaga w polu");
  // matura i sesja (maj): juniorzy i studenci
  if (r >= n - 5 && r <= n - 4) dodaj(z.filter((x) => x.wiek <= 19), losInt(1, 2), "matura — egzaminy");
  if (r === n - 3) dodaj(z.filter((x) => x.wiek >= 20 && x.wiek <= 24), 1, "sesja na studiach");
  // wesela (czerwiec/wrzesień — sobotnie mecze), komunie (maj)
  if ((r === 2 || r === 4 || r === n - 2) && szansa(0.5)) dodaj(z.filter((x) => x.wiek >= 22), 1, wybierz(["wesele brata", "wesele kolegi z drużyny (świadek)", "wesele w rodzinie"]));
  if (r === n - 6 && szansa(0.4)) dodaj(z.filter((x) => x.wiek >= 28), 1, "komunia dziecka");
  // praca sezonowa za granicą (wyjazd zimą/latem) — niższe klasy
  if (k.poziom >= 7 && (r === pol || r === pol + 1) && szansa(0.35)) dodaj(z.filter((x) => x.wiek >= 21 && x.wiek <= 32), 1, "wyjazd do pracy w Niemczech (wróci za kilka tygodni)");
}

/** Tydzień realiów (po kolejce r z n). */
export function tydzienRealiow(s: StanGry, r: number, n: number): string[] {
  const out: string[] = [];
  const k = moj(s); if (!k) return out;
  const z = zpnGracza(s); const pol = Math.ceil(n / 2);
  const liga = s.ligi.find((l) => l.kluby.includes(k.id));
  const para = liga?.terminarz[s.kolejka]?.find(([a, b]) => a === k.id || b === k.id);
  const uSiebie = !!para && para[0] === k.id;

  // Mecz u siebie w niższych ligach: bufet/grill (przychód), kierownik ds. bezpieczeństwa i służba porządkowa (koszt), prąd.
  if (uSiebie && k.poziom >= 5) {
    const widz = Math.round((k.poziom >= 8 ? 60 : k.poziom >= 7 ? 110 : k.poziom >= 6 ? 220 : 400) * los(0.7, 1.4) * (0.6 + (s.zaufanieKibicow ?? 60) / 100));
    const bufet = Math.round(widz * los(4, 9) / 10) * 10;
    const ochrona = k.poziom <= 5 ? 900 : k.poziom === 6 ? 450 : 0; // służba porządkowa i kierownik ds. bezpieczeństwa — wymóg regulaminów rozgrywek ZPN (IV liga, okręgówka)
    const prad = k.oswietlenie && r % 2 === 0 && (r < 4 || r >= pol - 3) ? (k.poziom <= 5 ? 600 : 250) : 0; // mecze wieczorne jesienią/wiosną
    k.kasa += bufet - ochrona - prad;
    if (r % 5 === 2) out.push(`🌭 Dzień meczowy u siebie: bufet i grill +${zl(bufet)}${ochrona ? `, służba porządkowa i kierownik ds. bezpieczeństwa −${zl(ochrona)}` : ""}${prad ? `, prąd przy oświetleniu −${zl(prad)}` : ""}.`);
  }

  // Obowiązek drużyn młodzieżowych (licencja/regulamin ZPN od IV ligi w górę) — sprawdzane na starcie sezonu.
  if (r === 1 && k.poziom <= 5) {
    const jun = (k.juniorzy ?? []).length;
    if (jun < 11) {
      const kara = k.poziom <= 3 ? 20000 : k.poziom === 4 ? 6000 : 2500;
      k.kasa -= kara; out.push(`📑 ${k.poziom <= 4 ? "Licencja PZPN" : `Regulamin ${z.dop}`}: wymagana co najmniej jedna drużyna młodzieżowa zgłoszona do rozgrywek — w akademii tylko ${jun} zawodników. Kara/licencja z nadzorem: −${zl(kara)}. Rozbuduj akademię.`);
    }
  }

  // Turniej o Puchar Wójta/Burmistrza (przed sezonem, kluby lokalne) — morale, zgranie, prestiż w gminie.
  if (r === 1 && k.poziom >= 6) {
    const miejsce = losInt(1, 4); const wygr = miejsce === 1;
    for (const x of kadra(s)) { x.zgranie = Math.min(100, (x.zgranie ?? 70) + 2); if (wygr) x.morale = Math.min(100, x.morale + 3); }
    out.push(`🏆 Turniej o Puchar ${k.poziom >= 7 ? "Wójta Gminy" : "Burmistrza"} ${k.miasto}: ${miejsce}. miejsce${wygr ? " — puchar trafia do klubowej gabloty, gmina przychylniej patrzy na dotację" : ""}.`);
    if (wygr) s.zarzad = Math.min(100, s.zarzad + 1);
  }

  // Dni miasta / dożynki (lato): mecz pokazowy, festyn, wpływy.
  if (r === 2 && k.poziom >= 5 && szansa(0.6)) {
    const kw = Math.round((k.poziom >= 7 ? losInt(400, 1500) : losInt(1000, 4000)) / 100) * 100;
    k.kasa += kw; s.zaufanieKibicow = Math.min(100, (s.zaufanieKibicow ?? 60) + 2);
    out.push(`🎪 ${k.poziom >= 7 ? "Dożynki gminne" : `Dni ${k.miasto}`}: klub prowadzi stoisko i rozgrywa mecz pokazowy z oldbojami — +${zl(kw)}, nowi kibice.`);
  }

  // Powrót z emigracji: latem do niższych lig wraca zawodnik, który grał w klubie przed wyjazdem do pracy.
  if (r === 1 && k.poziom >= 6 && szansa(0.45)) {
    const x = nowyZawodnik(s, Math.min(12, k.poziom), wybierz(KADRA), { wiek: losInt(24, 31) });
    x.klubId = null; x.kontraktTyp = "amator"; x.pensja = 0; x.kariera = [];
    x.wychowanek = k.nazwa; s.wolni.push(x.id);
    const kraj = wybierz(["Niemiec", "Holandii", "Anglii", "Norwegii", "Irlandii"]);
    out.push(`✈️ Wraca z ${kraj}: ${x.imie} ${x.nazwisko} (${x.poz}, ${x.wiek} l., OVR ~${Math.floor(x.umiej)}) — wychowanek, przed wyjazdem do pracy grał u Was. Jest wolnym zawodnikiem — możesz go podpisać (Transfery → Wolni).`);
  }

  // Walne zebranie członków stowarzyszenia (co 4 lata): absolutorium dla zarządu, czasem zmiana prezesa.
  if (r === pol - 2 && k.poziom >= 5 && (k.wlasciciel === "stowarzyszenie" || k.wlasciciel === undefined) && s.sezon % 4 === 0) {
    const nowyPrezes = s.zarzad < 45 && szansa(0.6);
    if (nowyPrezes) { s.zarzad = 55; out.push(`🗳 Walne zebranie członków stowarzyszenia: nowy prezes klubu. Zaufanie zarządu wraca do neutralnego poziomu — nowy zarząd daje Ci kredyt zaufania.`); }
    else { s.zarzad = Math.min(100, s.zarzad + 3); out.push(`🗳 Walne zebranie członków stowarzyszenia: absolutorium dla zarządu i wybór na kolejną kadencję. Kierunek klubu bez zmian.`); }
  }

  // Szkolne Ligi Sportowe / UKS: jesienią trener szkolnej drużyny poleca talent do akademii.
  if (r === 5 && szansa(0.35)) {
    const x = nowyZawodnik(s, Math.min(12, k.poziom + 1), wybierz(KADRA), { mlody: true });
    x.wiek = losInt(14, 16); x.potencjal = Math.min(90, Math.max(x.potencjal, Math.round(x.umiej + los(18, 30))));
    x.klubId = k.id; x.kontraktTyp = "amator"; x.pensja = 0; x.kariera = []; x.wychowanek = k.nazwa; x.pochodzenie = k.miasto;
    k.juniorzy = [...(k.juniorzy ?? []), x.id];
    out.push(`🏫 Szkolny Związek Sportowy: nauczyciel WF z ${k.miasto} poleca ${x.imie} ${x.nazwisko} (${x.wiek} l., ${x.poz}, pot. ~${Math.floor(x.potencjal)}) — dołącza do akademii.`);
  }

  // Sezon turystyczny (wybrzeże i góry): lipiec/sierpień — więcej turystów na meczach u siebie.
  if (uSiebie && r <= 3 && k.poziom >= 5) {
    const turyst = (z.kod === "POM" || z.kod === "ZZPN" || z.kod === "WM") || (z.kod === "MZPN" && /Zakopane|Nowy Targ|Szczawnica|Krynica|Rabka|Limanowa|Nowy Sącz/.test(k.miasto)) || (z.kod === "DOL" && /Karpacz|Szklarska|Jelenia Góra|Kudowa|Polanica|Duszniki|Świeradów/.test(k.miasto));
    if (turyst) { const kw = Math.round(los(300, 1200) / 50) * 50; k.kasa += kw; if (r === 1) out.push(`🏖 Sezon turystyczny: na trybunach letnicy i wczasowicze — dodatkowe bilety i bufet +${zl(kw)}.`); }
  }

  void NARODOWOSCI;
  return out;
}
