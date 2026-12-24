// Dzień poziomu trudności (#1159) — hak: engine/dzien.ts obok kibiceDzien.
//  • zarząd: każda zmiana zaufania z całego silnika (wyniki, finanse, licencja, ultimatum, zebrania) skalowana wg poziomu
//    (spadki × zarzadKary, wzrosty × zarzadNagrody) — jedno miejsce zamiast dziesiątek haków; reset przy zmianie klubu;
//  • cel sezonu dopasowany do poziomu raz na sezon (Legendarny w najniższej klasie: awans w 1. sezonie);
//  • po kolejce: presja mediów, pamięć kibiców (rewanż), ultimatum, sponsor wstrzymuje premię, mecenas i wyrozumiałość (Łatwy);
//  • asystent: przypomnienia (licencja, wygasające kontrakty, zmęczenie) wg poziomu podpowiedzi;
//  • licencja: przy odmowie zarząd reaguje dodatkowo (tolerancja wg poziomu; przepisy PZPN bez zmian);
//  • licznik sezonów na poziomie, etap kariery z poziomem, wpis w dzienniku kariery.
import { polowaLigi } from "../kalendarz";
import { wplac } from "../ksiegaFinansow/ksiega";
import { minPojemnoscLicencji } from "../licencjaKlubu";
import { zapiszMoment } from "../dziennik";
import { jestDerby } from "../derby";
import { CEL_PUCHARY, celMiejsca, progCeluMiejsca, progMiejscaNajnizszej } from "../swiat";
import type { StanGry } from "../types";
import { hasz01 } from "./haki";
import { OPISY, PARAMETRY, poziomTrudnosci, rangaPoziomu } from "./poziomy";
import { mecenas, pamiecKibicow, presjaMediow, sponsorWstrzymuje, tekstCelu, ultimatum, wyrozumialosc } from "./smaczki";
import { stanTrudnosci, type StanTrudnosci } from "./stan";

const kl = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const wiad = (s: StanGry, t: string) => { if (t) s.wiadomosci.unshift({ sezon: s.sezon, kolejka: s.kolejka, tekst: t }); };

export function trudnoscDzien(s: StanGry): void {
  const k = s.kluby?.[s.mojKlub];
  if (!k) return;
  const st = stanTrudnosci(s);
  const p = poziomTrudnosci(s), P = PARAMETRY[p];
  // ——— zaufanie zarządu: skalowanie zmian od ostatniego dnia ———
  if (s.zwolniony || st.zarzadKlub !== s.mojKlub || st.zarzadOst == null || !Number.isFinite(st.zarzadOst)) {
    st.zarzadKlub = s.mojKlub;
  } else {
    const d = s.zarzad - st.zarzadOst;
    if (Math.abs(d) > 1e-6 && Math.abs(d) < 30) s.zarzad = kl(st.zarzadOst + d * (d < 0 ? P.zarzadKary : P.zarzadNagrody), 0, 100);
  }
  if (s.zwolniony) { st.zarzadOst = s.zarzad; return; }
  // ——— sezon: licznik, etap, cel ———
  const ost = (st as StanTrudnosci & { ostSezon?: number });
  if (ost.ostSezon == null) ost.ostSezon = s.sezon;
  else if (s.sezon > ost.ostSezon) { st.sezony[p] = (st.sezony[p] ?? 0) + (s.sezon - ost.ostSezon); ost.ostSezon = s.sezon; st.przypomnienia = []; }
  const etap = (s.trenerKariera ?? []).find((w) => w.do == null);
  if (etap) {
    const kl2 = `${etap.klub}|${etap.od}`;
    if (!st.etapy[kl2]) {
      st.etapy[kl2] = p;
      try { zapiszMoment(s, { klucz: `trudnosc|${kl2}`, typ: "inne", ikona: "🎚", tytul: `Poziom trudności: ${OPISY[p].nazwa}`, opis: `${etap.klub} — praca od sezonu ${etap.od}/${String((etap.od + 1) % 100).padStart(2, "0")} na poziomie ${OPISY[p].nazwa}.`, waga: 1 }); } catch { /* dziennik */ }
    }
  }
  if (st.celSezon !== s.sezon && s.cel) dopasujCel(s, st);
  // ——— licencja: odmowa — reakcja zarządu wg poziomu ———
  if (s.licencjaAwans?.sezon === s.sezon && !s.licencjaAwans.przyznana && st.licencja !== s.sezon) {
    st.licencja = s.sezon;
    if (P.licencjaTolerancja > 0) {
      s.zarzad = kl(s.zarzad - P.licencjaTolerancja, 0, 100);
      wiad(s, `🤵 Zarząd po odmowie licencji: „${rangaPoziomu(p) >= 3 ? "To kompromitacja całego klubu. Ktoś za to odpowie." : "Mieliśmy na to cały sezon."}” — zaufanie −${P.licencjaTolerancja}.`);
    }
  }
  // ——— po kolejce ———
  const kluczK = `${s.sezon}|${s.kolejka}`;
  if (st.kolejkaOst !== kluczK) {
    st.kolejkaOst = kluczK;
    try { poKolejce(s, st); } catch (e) { console.warn("trudnosc — po kolejce", e); }
  }
  st.zarzadOst = s.zarzad;
}

function dopasujCel(s: StanGry, st: StanTrudnosci): void {
  const k = s.kluby[s.mojKlub]; const p = poziomTrudnosci(s), P = PARAMETRY[p];
  st.celSezon = s.sezon;
  const przed = s.cel; st.celPrzed = przed;
  const liga = s.ligi[k.poziom - 1]; if (!liga) return;
  const n = liga.kluby.length;
  const najnizsza = k.poziom >= s.ligi.length;
  const bezAwansu = !!k.rezerwaDla; // rezerwy: bez prawa awansu do ligi pierwszego zespołu
  const szczyt = k.poziom <= 1 ? CEL_PUCHARY : bezAwansu ? "Górna połowa tabeli" : "Awans";
  const dol = najnizsza ? celMiejsca(progMiejscaNajnizszej(n)) : "Utrzymanie";
  const drabina = [dol, "Górna połowa tabeli", szczyt].filter((x, i, a) => a.indexOf(x) === i);
  const idx = przed === szczyt ? drabina.length - 1 : przed === "Górna połowa tabeli" ? drabina.indexOf("Górna połowa tabeli") : progCeluMiejsca(przed) || przed === "Utrzymanie" ? 0 : -1;
  if (idx < 0) return;
  let nowy = przed;
  if (P.celZarzadu < 0) nowy = drabina[Math.max(0, idx - 1)];
  else if (P.celZarzadu === 2) nowy = drabina[Math.min(drabina.length - 1, idx + 1)];
  else if (P.celZarzadu === 1) {
    // ambitny cel tylko dla klubu z górnej połowy rankingu siły (renoma)
    const rank = [...liga.kluby].sort((a, b) => (s.kluby[b]?.renoma ?? 0) - (s.kluby[a]?.renoma ?? 0)).indexOf(k.id);
    if (rank >= 0 && rank < n / 2) nowy = drabina[Math.min(drabina.length - 1, idx + 1)];
  }
  if (najnizsza && p === "legendarny" && !bezAwansu) nowy = "Awans";
  if (nowy === przed) return;
  s.cel = nowy;
  wiad(s, tekstCelu(s, przed, nowy, p === "legendarny", najnizsza));
}

function poKolejce(s: StanGry, st: StanTrudnosci): void {
  const k = s.kluby[s.mojKlub]; const p = poziomTrudnosci(s), P = PARAMETRY[p], r = rangaPoziomu(p);
  const pom = st.idKariery ?? s.trener ?? "kariera";
  // Łatwy: mecenas na początku sezonu
  if (p === "latwy" && st.mecenas !== s.sezon && s.kolejka >= 1) {
    st.mecenas = s.sezon;
    const kw = [150000, 80000, 40000, 20000, 10000, 6000, 4000, 2500, 2000][kl(k.poziom - 1, 0, 8)];
    wplac(s, k.id, kw, "dotacje");
    wiad(s, mecenas(s, st, kw * P.wplywy).tekst);
  }
  // ostatni mecz (z tej kolejki)
  const a = s.archiwumMeczow ?? []; const m = a[a.length - 1];
  const swiezy = m && m.sezon === s.sezon && m.kolejka === s.kolejka - 1 || (m && m.sezon === s.sezon && m.kolejka === s.kolejka);
  if (m && swiezy && m.my < m.oni && !st.uzyte.includes(`mecz|${m.sezon}|${m.kolejka}|${m.rywal}`)) {
    st.uzyte.push(`mecz|${m.sezon}|${m.kolejka}|${m.rywal}`);
    const rywal = Object.values(s.kluby).find((x) => x.nazwa === m.rywal);
    let derby = false; try { derby = !!rywal && !!(m.dom ? jestDerby(s, k.id, rywal.id) : jestDerby(s, rywal.id, k.id)); } catch { /* */ }
    const wysoka = m.oni - m.my >= 3;
    const wynik = `${m.my}:${m.oni}`;
    if ((derby || wysoka) && P.pamiecKibicow > 0 && rywal) {
      st.pamiec.push({ sezon: s.sezon, kolejka: m.kolejka, rywal: m.rywal, rywalId: rywal.id, wynik, derby });
      if (st.pamiec.length > 12) st.pamiec.splice(0, st.pamiec.length - 12);
    }
    const seria = k.seria ?? -1;
    const liga = s.ligi[k.poziom - 1];
    if (p === "latwy") { if (hasz01(pom, s.sezon, s.kolejka, "spokoj") < 0.35) wiad(s, wyrozumialosc(s, st, m.rywal).tekst); }
    else if (hasz01(pom, s.sezon, s.kolejka, "media") < Math.min(0.95, P.media * (seria <= -2 ? 1.6 : 1) * (derby || wysoka ? 1.5 : 1))) {
      wiad(s, presjaMediow(s, st, { rywal: m.rywal, wynik, seria, uSiebie: m.dom, derby, wysoka, liczba: liga?.kluby.length }, r).tekst);
      if (r >= 3) for (const id of k.zawodnicy) { const z = s.zawodnicy[id]; if (z) z.morale = Math.max(0, z.morale - 1); } // presja w szatni
    }
    if (seria <= -P.ultimatumPoSerii && P.ultimatumPoSerii < 5 && !st.uzyte.includes(`ult|${s.sezon}|${Math.floor(s.kolejka / 6)}`)) {
      st.uzyte.push(`ult|${s.sezon}|${Math.floor(s.kolejka / 6)}`);
      s.zarzad = kl(s.zarzad - 3, 0, 100);
      wiad(s, ultimatum(s, st, seria).tekst);
    }
    if (p === "legendarny" && seria <= -3 && k.kasa > 0 && !st.uzyte.includes(`spons|${s.sezon}`)) {
      st.uzyte.push(`spons|${s.sezon}`);
      const kw = Math.round([60000, 30000, 15000, 8000, 4000, 2000, 1000, 600, 400][kl(k.poziom - 1, 0, 8)] / 100) * 100;
      wplac(s, k.id, -kw, "sponsorzy");
      wiad(s, sponsorWstrzymuje(s, st, kw).tekst);
    }
  }
  // pamięć kibiców: najbliższy rywal ligowy, z którym przegraliśmy boleśnie
  const liga = s.ligi[k.poziom - 1];
  const para = liga?.terminarz?.[s.kolejka]?.find(([d, g]) => d === k.id || g === k.id);
  if (para && P.pamiecKibicow > 0) {
    const rid = para[0] === k.id ? para[1] : para[0];
    const pm = [...st.pamiec].reverse().find((x) => x.rywalId === rid && s.sezon - x.sezon <= P.pamiecKibicow && !(x.sezon === s.sezon && x.kolejka >= s.kolejka));
    const kluczP = `pam|${s.sezon}|${s.kolejka}|${rid}`;
    if (pm && !st.uzyte.includes(kluczP)) {
      st.uzyte.push(kluczP);
      wiad(s, pamiecKibicow(s, st, pm).tekst);
      if (r >= 3) s.zaufanieKibicow = kl((s.zaufanieKibicow ?? 60) - 1, 0, 100); // kibice czekają na rewanż
    }
  }
  if (st.uzyte.length > 120) st.uzyte.splice(0, st.uzyte.length - 120);
  // asystent: przypomnienia
  przypomnienia(s, st);
}

function przypomnienia(s: StanGry, st: StanTrudnosci): void {
  const P = PARAMETRY[poziomTrudnosci(s)]; if (P.podpowiedzi === 0) return;
  const k = s.kluby[s.mojKlub]; const liga = s.ligi[k.poziom - 1]; if (!liga) return;
  const n = liga.terminarz.length, pol = polowaLigi(s, k.poziom, n);
  const juz = (st.przypomnienia ??= []);
  const raz = (klucz: string, t: string) => { if (!juz.includes(klucz)) { juz.push(klucz); wiad(s, t); } };
  // licencja na wyższy szczebel (centralny) — przed złożeniem wniosku
  if (k.poziom >= 2 && k.poziom <= 5 && s.kolejka === Math.max(1, pol - 4)) {
    const min = minPojemnoscLicencji(k.poziom - 1), ma = k.pojemnosc ?? 0;
    if (ma < min) raz("lic", `🧑‍💼 Asystent: za kilka kolejek wniosek licencyjny na wyższy szczebel — stadion ma ${ma.toLocaleString("pl-PL")} miejsc, wymóg to ${min.toLocaleString("pl-PL")}. Warto zacząć rozbudowę albo szukać stadionu zastępczego.`);
  }
  if (P.podpowiedzi < 2) return;
  // wygasające kontrakty kluczowych zawodników (od rundy wiosennej)
  if (s.kolejka === pol) {
    const wyg = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && (z.kontraktDo ?? 99999) <= s.sezon).sort((a, b) => b.umiej - a.umiej).slice(0, 3);
    if (wyg.length) raz("kontr", `🧑‍💼 Asystent: kontrakty wygasają po sezonie m.in. ${wyg.map((z) => `${z.imie} ${z.nazwisko}`).join(", ")} — porozmawiaj o przedłużeniu, zanim zgłoszą się inne kluby.`);
  }
  // zmęczenie XI
  const zm = (s.taktyka?.sklad ?? []).map((id) => s.zawodnicy[id]).filter((z) => z && z.kondycja < 60);
  if (zm.length >= 3) raz(`zm|${s.kolejka}`, `🧑‍💼 Asystent: ${zm.length} zawodników z podstawowej jedenastki ma kondycję poniżej 60% — rozważ rotację albo lżejszy trening.`);
}
