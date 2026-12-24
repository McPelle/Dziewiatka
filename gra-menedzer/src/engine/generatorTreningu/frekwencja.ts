// Frekwencja na treningu. Zawodowcy są niemal zawsze (choroba, sprawy rodzinne za zgodą klubu), a w niższych ligach
// decyduje życie: praca na zmiany, nadgodziny, studia i sesja, gospodarstwo w żniwa, małe dziecko, budowa domu, dojazd,
// pogoda i… zwykła ochota. Profil „poza boiskiem” czytamy z biografii zawodnika (generatorKarier) — co w niej napisano,
// to widać na treningu (kto „pracuje na zmiany”, ten czasem opuszcza środowy trening).
import { biografiaZawodnika, indeksMiejsc } from "../generatorKarier";
import type { IndeksMiejsc } from "../generatorKarier/miejsca";
import { um } from "../umiejetnosci";
import type { StanGry, Zawodnik } from "../types";
import { losZ, wazone, wez, type Los } from "./los";
import type { PogodaDnia, Szczebel } from "./typy";
import { przyNowejGrze } from "../resetModulow";
import { podpisKlubow } from "../podpisKlubow";

export interface ProfilPoza { praca: boolean; zmiany: boolean; student: boolean; uczen: boolean; rolnik: boolean; osp: boolean; dziecko: boolean; budowa: boolean; fach?: string }

const cache = new Map<string, ProfilPoza>();
let ixCache: { s: StanGry; p: string; ix: IndeksMiejsc } | null = null; // p: podpis klubów (indeks z bieżącego stanu — także po awansach)
przyNowejGrze(() => { cache.clear(); ixCache = null; }); // paczka 1.14: id zawodnika z poprzedniej gry to inna osoba

const dniOd = (data: Date, d: string) => { const [y, m, dd] = d.split("-").map(Number); return (data.getTime() - new Date(y, (m || 1) - 1, dd || 1).getTime()) / 86400000; };

/** Profil zawodnika poza boiskiem — z biografii (tekst „Poza boiskiem”) i wydarzeń z życia. */
export function profilPoza(s: StanGry, z: Zawodnik, data: Date): ProfilPoza {
  const zy = z.bio?.z ?? [];
  const k = `${z.id}|${s.sezon}|${zy.length}|${z.kontraktTyp}|${z.wiek}`;
  const c = cache.get(k); if (c) return c;
  const p: ProfilPoza = { praca: false, zmiany: false, student: false, uczen: z.wiek <= 18, rolnik: false, osp: false, dziecko: false, budowa: false };
  if (z.kontraktTyp !== "zawodowy" && !z.realny) {
    try {
      { const pk = podpisKlubow(s.kluby); if (!ixCache || ixCache.s !== s || ixCache.p !== pk) ixCache = { s, p: pk, ix: indeksMiejsc(s) }; }
      const bio = biografiaZawodnika(s, z, ixCache.ix);
      const t = (bio.sekcje.find((x) => x.klucz === "poza")?.tekst ?? []).join(" ");
      p.praca = /pracuje|na etacie|dorabia/.test(t);
      p.zmiany = /na zmiany|zmianach/.test(t);
      p.student = /[Ss]tudiuje/.test(t);
      p.uczen = /Uczy się/.test(t) || p.uczen;
      p.rolnik = /gospodarstwo/.test(t);
      p.osp = /straży pożarnej/.test(t);
      const fach = t.match(/jako ([a-ząćęłńóśźż ]+?)[.,]/);
      if (fach) p.fach = fach[1];
    } catch { /* biografia niedostępna — profil domyślny */ }
  }
  for (const e of zy) {
    const ile = dniOd(data, e[0]);
    if (e[1] === "zmiany" && ile < 200) p.zmiany = true;
    if ((e[1] === "praca" || e[1] === "awansPraca") && z.kontraktTyp !== "zawodowy") p.praca = true;
    if (e[1] === "utrataPracy" && ile < 120) { p.praca = false; p.zmiany = false; }
    if (e[1] === "studia" && ile < 365 * 4) p.student = true;
    if (e[1] === "dyplom") p.student = false;
    if (e[1] === "dziecko" && ile < 300) p.dziecko = true;
    if (e[1] === "dom" && ile < 400) p.budowa = true;
  }
  if (z.kontraktTyp === "amator" && z.wiek >= 19 && !p.student && !p.uczen) p.praca = true;
  if (cache.size > 3000) cache.clear();
  cache.set(k, p);
  return p;
}

export interface WynikObecnosci { p: number; jest: boolean; powod?: string; spoznienie?: { min: number; powod: string } }

/** Szansa obecności i losowanie (deterministyczne z dnia i zawodnika). `wieczor` — zajęcia po pracy. */
export function obecnosc(s: StanGry, z: Zawodnik, data: Date, klucz: string, szczebel: Szczebel, pog: PogodaDnia, wieczor: boolean, sesjaNr = 0): WynikObecnosci {
  const r: Los = losZ("obecnosc", z.id, klucz, sesjaNr);
  const m = data.getMonth(), dzienTyg = data.getDay();
  const prof = um(z, "prof"), morale = z.morale ?? 60;
  const przyczyny: [string, number][] = [];
  let p: number;
  if (z.kontraktTyp === "zawodowy" || szczebel === "pro") {
    p = 0.985;
    if (m <= 2 || m >= 10) przyczyny.push(["przeziębienie — zostaje w domu, żeby nie zarazić szatni", 1.4]);
    przyczyny.push(["sprawy rodzinne (zgoda klubu)", 0.6], ["infekcja żołądkowa", 0.6], ["ból zęba — wizyta u stomatologa", 0.3]);
  } else {
    const pp = profilPoza(s, z, data);
    p = z.kontraktTyp === "polprofesjonalny" ? 0.95 : 0.9;
    if (pp.praca) { p -= z.kontraktTyp === "amator" ? 0.04 : 0.02; przyczyny.push([wez(r, ["nadgodziny w pracy", "szef nie puścił wcześniej z pracy", "wyjazd służbowy", "inwentaryzacja w firmie"]), 2]); }
    if (pp.zmiany) { p -= 0.14; przyczyny.push([wez(r, ["praca na drugą zmianę", "nocna zmiana", "zmiana w zakładzie do 22:00"]), 5]); }
    if (pp.student) { const sesja = m === 0 || m === 1 || m === 5; p -= sesja ? 0.12 : 0.03; przyczyny.push([sesja ? "sesja egzaminacyjna" : wez(r, ["zajęcia na uczelni do wieczora", "kolokwium następnego dnia"]), sesja ? 4 : 1.5]); }
    if (pp.uczen) { p -= 0.02; przyczyny.push([wez(r, ["korepetycje przed maturą", "rodzice kazali się uczyć", "wycieczka szkolna"]), 1]); }
    if (pp.rolnik) { const zniwa = m >= 6 && m <= 7, wiosna = m === 3 || m === 4 || m === 8; p -= zniwa ? 0.3 : wiosna ? 0.1 : 0; if (zniwa || wiosna) przyczyny.push([zniwa ? "żniwa — kombajn nie poczeka" : wez(r, ["siew w gospodarstwie", "wykopki"]), zniwa ? 8 : 3]); }
    if (pp.dziecko) { p -= 0.05; przyczyny.push([wez(r, ["chore dziecko", "zostaje z dzieckiem — żona na nocce", "nieprzespana noc z małym"]), 2]); }
    if (pp.budowa) { p -= 0.04; przyczyny.push(["budowa domu — przyjechała ekipa od dachu", 1.5]); }
    if (pp.osp && szczebel === "amator") przyczyny.push(["wyjazd do akcji z ochotniczą strażą", 0.5]);
    if (szczebel === "amator") {
      if (pog.kod === "ulewa") p -= 0.08; else if (pog.kod === "deszcz") p -= 0.04;
      if (pog.kod === "snieg" || pog.kod === "mroz") p -= 0.07;
      if (dzienTyg === 5) p -= 0.03; // piątek wieczór
      przyczyny.push([wez(r, ["auto w warsztacie — nie miał jak dojechać", "nie odbiera telefonu", "„coś mu wypadło”", "wesele w rodzinie", "imieniny teściowej"]), 1.2], ["przeziębienie", m <= 2 || m >= 10 ? 1.5 : 0.5]);
    } else przyczyny.push(["przeziębienie", m <= 2 || m >= 10 ? 1.2 : 0.4], ["sprawy rodzinne", 0.6]);
    if (morale < 35) { p -= 0.08; przyczyny.push(["obrażony po ostatnich decyzjach trenera — „zapomniał” przyjść", 2]); }
    p += (prof - 50) / 500 + ((z.relacja ?? 60) - 60) / 800;
    if (wieczor && szczebel !== "amator") p -= 0.01;
  }
  p = Math.max(0.3, Math.min(0.995, p));
  const jest = r() < p;
  const wynik: WynikObecnosci = { p, jest };
  if (!jest) wynik.powod = wazone(r, przyczyny.length ? przyczyny : [["sprawy osobiste", 1] as [string, number]], (x) => x[1])[0];
  else if (szczebel !== "pro" && wieczor && r() < (szczebel === "amator" ? 0.07 : 0.03) * (prof < 40 ? 1.8 : 1)) {
    wynik.spoznienie = { min: 5 + Math.floor(r() * 25), powod: wez(r, ["prosto z pracy, w roboczych ciuchach", "korek na wylotówce", "szukał miejsca do zaparkowania", "zaspał po nocce", "zapomniał korków i wracał do domu", "autobus nie przyjechał"]) };
  } else if (szczebel === "pro" && r() < 0.006 * (prof < 40 ? 3 : 1)) {
    wynik.spoznienie = { min: 3 + Math.floor(r() * 12), powod: wez(r, ["korek na obwodnicy", "„budzik nie zadzwonił”", "sesja zdjęciowa u sponsora przeciągnęła się"]) };
  }
  return wynik;
}
