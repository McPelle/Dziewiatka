// Gra kilku osób na jednym urządzeniu (hot-seat) — zarządzanie: dołączanie menedżerów, podmiana profili, kolejka tury,
// przekazanie urządzenia i raport asystenta „gdy Cię nie było". Warstwa NAD stanem: silnik gry działa jak w karierze
// jednoosobowej dla aktywnego menedżera; kluby czekających prowadzi w tle asystent ich ustawieniami (hak w sezon.ts,
// engine/hotseat/stan.ts → taktykaCzlowieka). Dzień kalendarza rusza dopiero, gdy wszyscy zakończą turę, i zawsze
// w kontekście gospodarza kalendarza (menedżer z najdłuższym sezonem ligowym), żeby nikt nie stracił kolejek.
import type { Klub, StanGry, Zawodnik } from "../types";
import { dodajWiadomosc } from "../skrzynka";
import { celSezonu, losujAgenta, tabelaLigi } from "../swiat";
import { celSezonuZgodny } from "../celeZarzadu";
import { wymaganaLicencja } from "../licencje";
import { otworzKarieraTrenera, przygotujKolejke, wartoscKontraktuTrenera } from "../sezon";
import { przypiszTrenera, uwolnijTrenera } from "../../data/trenerzy";
import { haszDna, zajeteDna } from "../dna";
import { MAKS_MENEDZEROW, PROFIL_KLUCZE, domyslneProfilu, gospodarzKalendarza, hotseatWlaczony, type MenedzerHS, type StanHotseat, type ZnacznikHS } from "./stan";
import { normalizujPoziom } from "../trudnosc/poziomy";
import { ustawPoziomStart } from "../trudnosc/stan";

export * from "./stan";

const KOLORY = ["#1ee68f", "#ffce47", "#5aa9ff", "#ff7a7a"];
type Rek = Record<string, unknown>;

function dziennik(h: StanHotseat, tekst: string) {
  (h.dziennik ??= []).unshift({ tura: h.tura, tekst });
  if (h.dziennik.length > 30) h.dziennik.length = 30;
}

/** Wyjmuje profil aktywnego menedżera ze stanu (pola PROFIL_KLUCZE). */
function wyjmijProfil(s: StanGry): Rek {
  const r = s as unknown as Rek; const p: Rek = {};
  for (const k of PROFIL_KLUCZE) if (r[k] !== undefined) p[k] = r[k];
  return p;
}
/** Kładzie profil na wierzch stanu: pola spoza profilu zostają wyczyszczone, wymagane — uzupełnione wartościami startowymi. */
function wlozProfil(s: StanGry, p: Rek, imie: string, klubId: string) {
  const r = s as unknown as Rek;
  for (const k of PROFIL_KLUCZE) delete r[k];
  const dom = domyslneProfilu(imie, klubId);
  for (const [k, v] of Object.entries(dom)) r[k] = p[k] !== undefined ? p[k] : v;
  for (const [k, v] of Object.entries(p)) if (v !== undefined) r[k] = v;
}

function pozycjaW(s: StanGry, klubId: string): number {
  const k = s.kluby[klubId]; const l = k ? s.ligi[k.poziom - 1] : undefined; if (!l) return 0;
  try { return tabelaLigi(s, l).findIndex((w) => w.klubId === klubId) + 1; } catch { return 0; }
}

function znacznik(s: StanGry, klubId: string): ZnacznikHS {
  const k = s.kluby[klubId];
  const kadra = [...(k?.zawodnicy ?? [])];
  const zw = (f: (z: Zawodnik) => boolean) => kadra.filter((id) => { const z = s.zawodnicy[id]; return !!z && f(z); });
  return { licznikDni: s.licznikDni ?? 0, sezon: s.sezon, kolejka: s.kolejka, kasa: k?.kasa ?? 0, pozycja: pozycjaW(s, klubId), kadra,
    kontuzjowani: zw((z) => z.kontuzja > 0), zawieszeni: zw((z) => z.zawieszenie > 0) };
}

const nazw = (s: StanGry, id: string) => { const z = s.zawodnicy[id]; return z ? `${z.imie.charAt(0)}. ${z.nazwisko}` : "—"; };
const kwota = (n: number) => `${n >= 0 ? "+" : "−"}${Math.abs(Math.round(n)).toLocaleString("pl-PL")} zł`;
const dni = (n: number) => `${n} ${n === 1 ? "dzień" : "dni"}`;
const lista = (a: string[], max = 4) => a.length <= max ? a.join(", ") : `${a.slice(0, max).join(", ")} i ${a.length - max} innych`;

/** Raport asystenta dla menedżera, który właśnie wrócił do urządzenia: co się stało z jego klubem, gdy czekał. */
export function raportAsystenta(s: StanGry, g: MenedzerHS): string[] {
  const z = g.znacznik; const k = s.kluby[g.klubId]; if (!z || !k) return [];
  const minelo = (s.licznikDni ?? 0) - z.licznikDni;
  if (minelo <= 0 && z.kolejka === s.kolejka && z.sezon === s.sezon) return [];
  const out: string[] = [];
  // mecze ligowe rozegrane pod nieobecność menedżera (ustawieniem z jego taktyki)
  const l = s.ligi[k.poziom - 1];
  if (l && z.sezon === s.sezon) {
    const mecze: string[] = []; let w = 0, r = 0, p = 0;
    for (let i = z.kolejka; i < Math.min(s.kolejka, l.wyniki.length); i++) {
      const m = (l.wyniki[i] ?? []).find((x) => x.dom === g.klubId || x.gosc === g.klubId);
      if (!m || m.anulowany) continue;
      const dom = m.dom === g.klubId; const my = dom ? m.gd : m.gg, oni = dom ? m.gg : m.gd;
      if (my > oni) w++; else if (my === oni) r++; else p++;
      const rywal = s.kluby[dom ? m.gosc : m.dom]?.nazwa ?? "rywal";
      mecze.push(`${my}:${oni} ${dom ? "z" : "na wyjeździe z"} ${rywal}${m.walkower ? " (walkower)" : ""}`);
    }
    if (mecze.length) out.push(`Mecze (${w}-${r}-${p}): ${lista(mecze, 3)}.`);
    const poz = pozycjaW(s, g.klubId);
    if (poz && z.pozycja && poz !== z.pozycja) out.push(`Tabela: ${poz}. miejsce (${poz < z.pozycja ? `awans o ${z.pozycja - poz}` : `spadek o ${poz - z.pozycja}`}).`);
  } else if (z.sezon !== s.sezon) out.push(`Rozpoczął się sezon ${s.sezon}/${String((s.sezon + 1) % 100).padStart(2, "0")} — ${k.nazwa} gra w ${s.ligi[k.poziom - 1]?.nazwa ?? "swojej lidze"}.`);
  const teraz = new Set(k.zawodnicy); const bylo = new Set(z.kadra);
  const odeszli = z.kadra.filter((id) => !teraz.has(id)).map((id) => nazw(s, id));
  const doszli = k.zawodnicy.filter((id) => !bylo.has(id)).map((id) => nazw(s, id));
  if (odeszli.length) out.push(`Odeszli z kadry: ${lista(odeszli)}.`);
  if (doszli.length) out.push(`Nowi w kadrze: ${lista(doszli)}.`);
  const kontuzja = k.zawodnicy.filter((id) => (s.zawodnicy[id]?.kontuzja ?? 0) > 0 && !z.kontuzjowani.includes(id)).map((id) => nazw(s, id));
  const wrocili = z.kontuzjowani.filter((id) => teraz.has(id) && (s.zawodnicy[id]?.kontuzja ?? 0) === 0).map((id) => nazw(s, id));
  const pauza = k.zawodnicy.filter((id) => (s.zawodnicy[id]?.zawieszenie ?? 0) > 0 && !z.zawieszeni.includes(id)).map((id) => nazw(s, id));
  if (kontuzja.length) out.push(`Nowe urazy: ${lista(kontuzja)}.`);
  if (wrocili.length) out.push(`Wrócili do zdrowia: ${lista(wrocili)}.`);
  if (pauza.length) out.push(`Pauzują za kartki: ${lista(pauza)}.`);
  const dk = k.kasa - z.kasa;
  if (Math.abs(dk) >= 1) out.push(`Kasa klubu: ${kwota(dk)} (stan ${Math.round(k.kasa).toLocaleString("pl-PL")} zł).`);
  if (!out.length) out.push("Spokojnie — bez meczów, urazów i zmian w kadrze.");
  return [`🔁 Raport asystenta — pod Twoją nieobecność (${dni(Math.max(0, minelo))}):`, ...out];
}

/** Podmienia aktywnego menedżera: profil bieżącego trafia do kolejki, profil wskazanego — na wierzch stanu. */
export function przelaczNa(s: StanGry, i: number): void {
  const h = s.hotseat; if (!h || i === h.aktywny || !h.gracze[i]) return;
  const cur = h.gracze[h.aktywny];
  if (cur) { cur.klubId = s.mojKlub || cur.klubId; cur.imie = s.trener || cur.imie; cur.profil = wyjmijProfil(s); cur.znacznik = znacznik(s, cur.klubId); }
  const nxt = h.gracze[i];
  wlozProfil(s, nxt.profil ?? {}, nxt.imie, nxt.klubId);
  nxt.profil = undefined; h.aktywny = i;
  const rap = raportAsystenta(s, nxt);
  if (rap.length) dodajWiadomosc(s, rap.join(" "));
  nxt.znacznik = undefined;
}

function wlaczJesliTrzeba(s: StanGry): StanHotseat {
  if (!s.hotseat) s.hotseat = { gracze: [{ id: "m1", imie: s.trener, klubId: s.mojKlub, kolor: KOLORY[0], od: { sezon: s.sezon, licznikDni: s.licznikDni ?? 0 }, tury: 0 }], aktywny: 0, tura: 0, licznik: 1 };
  return s.hotseat;
}

/** Kluby, które może objąć nowy menedżer: pierwsze zespoły w piramidzie, niezajęte przez ludzi. */
export function klubyDoObjecia(s: StanGry): Klub[] {
  const zajete = new Set([s.mojKlub, ...(s.hotseat?.gracze.map((g) => g.klubId) ?? [])]);
  const out: Klub[] = [];
  for (const l of s.ligi) for (const id of l.kluby) {
    const k = s.kluby[id];
    if (k && !zajete.has(id) && !k.rezerwaDla && !k.pozaPiramida && !k.pozaLiga && !k.wycofany) out.push(k);
  }
  return out;
}

/** Unikalne DNA wyglądu trenera-gościa (twarz w profilu, konferencjach i 3D) — stałe dla imienia i klubu. */
function dnaGoscia(s: StanGry, imie: string, klubId: string): number {
  const zaj = zajeteDna(s); if (s.trenerDna != null) zaj.add(s.trenerDna >>> 0);
  for (const g of s.hotseat?.gracze ?? []) { const d = g.profil?.trenerDna; if (typeof d === "number") zaj.add(d >>> 0); }
  let d = haszDna(`trener:hotseat:${imie}:${klubId}`);
  while (zaj.has(d)) d = (d + 0x9e3779b1) >>> 0;
  return d;
}

/**
 * Dołącza do kariery nowego menedżera (człowieka) z wybranym klubem. Klub traci trenera AI (wraca na rynek wolnych
 * trenerów), menedżer dostaje kontrakt, licencję wymaganą na szczeblu, cel zarządu i agenta — jak przy przejęciu klubu.
 * Zwraca komunikat błędu albo null.
 */
export function dodajMenedzera(s: StanGry, imieSurowe: string, klubId: string, poziom?: string): string | null {
  const imie = imieSurowe.replace(/\s+/g, " ").trim().slice(0, 40);
  if (imie.length < 3) return "Podaj imię i nazwisko menedżera.";
  if (s.zwolniony || !s.kluby[s.mojKlub]) return "Gospodarz kariery musi prowadzić klub, żeby zaprosić innych.";
  if ((s.hotseat?.gracze.length ?? 1) >= MAKS_MENEDZEROW) return `Najwyżej ${MAKS_MENEDZEROW} menedżerów na jednym urządzeniu.`;
  if (s.meczLive || s.meczLivePuchar || s.meczLiveUefa || s.meczLiveSparing) return "Najpierw dokończ mecz na żywo.";
  if (!klubyDoObjecia(s).some((k) => k.id === klubId)) return "Tego klubu nie można objąć (prowadzi go już człowiek albo nie gra w piramidzie).";
  const nazwy = new Set([s.trener, ...(s.hotseat?.gracze.map((g) => g.imie) ?? [])].map((x) => x.toLowerCase()));
  if (nazwy.has(imie.toLowerCase())) return "Taki menedżer już jest w tej karierze.";
  const h = wlaczJesliTrzeba(s);
  const k = s.kluby[klubId];
  const nr = (h.licznik ?? h.gracze.length) + 1; h.licznik = nr;
  const nowy: MenedzerHS = { id: `m${nr}`, imie, klubId, kolor: KOLORY[h.gracze.length % KOLORY.length], od: { sezon: s.sezon, licznikDni: s.licznikDni ?? 0 }, tury: 0,
    gotowy: h.dzienGotowy ? true : false };
  h.gracze.push(nowy);
  const wraca = h.aktywny; const idx = h.gracze.length - 1;
  // inicjalizacja profilu gościa w jego kontekście (funkcje silnika piszą do s.*), potem powrót do zapraszającego
  const zapr = h.gracze[wraca]; zapr.klubId = s.mojKlub; zapr.imie = s.trener; zapr.profil = wyjmijProfil(s); zapr.znacznik = znacznik(s, zapr.klubId);
  wlozProfil(s, {}, imie, klubId); h.aktywny = idx;
  try {
    if (k.trenerNazwisko) { uwolnijTrenera(s, k); delete k.trenerImie; delete k.trenerNazwisko; delete k.trenerId; delete k.trenerDna; }
  } catch (e) { console.warn("hotseat — trener AI", e); }
  s.startPoziom = k.poziom;
  s.trenerDna = dnaGoscia(s, imie, klubId);
  s.trenerSeed = `hotseat:${nowy.id}:${imie}`;
  s.trenerAgent = losujAgenta(k.poziom, k.woj);
  s.trenerLicencja = wymaganaLicencja(k.poziom, s.ligi[k.poziom - 1]?.nazwa, s.sciezka); s.trenerLicencjaOd = s.sezon;
  s.trenerKontraktDo = s.sezon + (k.poziom <= 3 ? 2 : 1); s.trenerPensja = wartoscKontraktuTrenera(k.poziom, k.renoma);
  s.zaufanieKibicow = 60;
  otworzKarieraTrenera(s, k.nazwa);
  ustawPoziomStart(s, normalizujPoziom(poziom)); // engine/trudnosc (#1159): każdy menedżer ma własny poziom (w profilu)
  try { s.cel = celSezonuZgodny(s, celSezonu(s, klubId)); } catch { s.cel = ""; }
  try { if (!s.okres) przygotujKolejke(s); } catch (e) { console.warn("hotseat — przygotowanie kolejki gościa", e); }
  dodajWiadomosc(s, `👥 ${imie} obejmuje ${k.nazwa}. Witaj w karierze wieloosobowej: grasz na zmianę z innymi menedżerami na tym urządzeniu. Gdy skończysz swoją turę, naciśnij „Zakończ turę" i przekaż urządzenie. Gdy czekasz, Twój asystent gra Twoją taktyką i Twoją jedenastką (jeśli wszyscy są zdrowi).`, true);
  if (s.cel) dodajWiadomosc(s, `🎯 Cel zarządu na ten sezon: ${s.cel}.`);
  nowy.znacznik = znacznik(s, klubId);
  nowy.profil = wyjmijProfil(s);
  wlozProfil(s, zapr.profil ?? {}, zapr.imie, zapr.klubId); zapr.profil = undefined; zapr.znacznik = undefined; h.aktywny = wraca;
  dziennik(h, `${imie} dołącza i obejmuje ${k.nazwa}.`);
  dodajWiadomosc(s, `👥 Do kariery dołącza ${imie} (${k.nazwa}). Dzień rusza dopiero, gdy wszyscy zakończą turę.`);
  return null;
}

/** Menedżer odchodzi z kariery (tylko czekający — aktywny najpierw kończy turę). Jego klub dostaje trenera AI. */
export function usunMenedzera(s: StanGry, i: number): string | null {
  const h = s.hotseat; if (!h || !h.gracze[i]) return "Nie ma takiego menedżera.";
  if (i === h.aktywny) return "Aktywny menedżer nie może odejść w swojej turze — najpierw ją zakończ.";
  const g = h.gracze[i]; const k = s.kluby[g.klubId];
  if (k && !k.trenerNazwisko) { try { przypiszTrenera(s, k); } catch (e) { console.warn("hotseat — trener AI po odejściu", e); } }
  h.gracze.splice(i, 1);
  if (h.aktywny > i) h.aktywny--;
  dziennik(h, `${g.imie} kończy grę — ${k?.nazwa ?? "klub"} przejmuje trener AI.`);
  dodajWiadomosc(s, `👥 ${g.imie} kończy grę. ${k?.nazwa ?? "Klub"} prowadzi teraz trener wybrany przez zarząd.`);
  if (h.gracze.length < 2) { s.hotseat = undefined; dodajWiadomosc(s, "👤 Wracasz do gry jednoosobowej."); }
  else if (h.gracze.every((x) => x.gotowy) && !h.dzienGotowy) h.dzienGotowy = true;
  return null;
}

export type WynikTury = "przekazanie" | "dzien" | null;

/**
 * Aktywny menedżer kończy turę. Następny w kolejce (po kolei od bieżącego) przejmuje urządzenie; gdy wszyscy są gotowi —
 * urządzenie wraca do gospodarza kalendarza, który rozgrywa dzień zwykłym przyciskiem „Dalej".
 */
export function zakonczTure(s: StanGry): WynikTury {
  const h = s.hotseat; if (!h || !hotseatWlaczony(s)) return null;
  const n = h.gracze.length; const cur = h.aktywny;
  const ja = h.gracze[cur]; ja.gotowy = true; ja.tury = (ja.tury ?? 0) + 1;
  for (let j = 1; j < n; j++) {
    const idx = (cur + j) % n;
    if (!h.gracze[idx].gotowy) { przelaczNa(s, idx); h.przekazanie = true; dziennik(h, `${ja.imie} → ${h.gracze[idx].imie}`); return "przekazanie"; }
  }
  h.dzienGotowy = true;
  const host = gospodarzKalendarza(s);
  if (host !== cur) { przelaczNa(s, host); h.przekazanie = true; dziennik(h, `Wszyscy gotowi — dzień rozgrywa ${h.gracze[host].imie}.`); return "przekazanie"; }
  return "dzien";
}

/** Nowy menedżer potwierdził, że ma urządzenie — ekran przekazania znika. */
export function potwierdzPrzekazanie(s: StanGry): void {
  if (s.hotseat) s.hotseat.przekazanie = false;
}

/** Kolejka tury do paska: kto gra, kto czeka, kto już skończył. */
export function kolejkaTury(s: StanGry): { imie: string; klub: string; kolor: string; status: "aktywny" | "gotowy" | "czeka"; gospodarz: boolean }[] {
  const h = s.hotseat; if (!h) return [];
  const host = gospodarzKalendarza(s);
  return h.gracze.map((g, i) => {
    const kid = i === h.aktywny ? s.mojKlub : g.klubId;
    return { imie: i === h.aktywny ? s.trener : g.imie, klub: s.kluby[kid]?.nazwa ?? "—", kolor: g.kolor,
      status: i === h.aktywny ? "aktywny" : g.gotowy ? "gotowy" : "czeka", gospodarz: i === host };
  });
}

/** Migracja/naprawa przy wczytaniu zapisu (ui/zapis.ts): menedżerowie bez klubu odpadają, indeksy w zakresie. */
export function naprawHotseat(s: StanGry): void {
  const h = s.hotseat; if (!h) return;
  if (!Array.isArray(h.gracze) || !h.gracze.length) { s.hotseat = undefined; return; }
  if (!(h.aktywny >= 0 && h.aktywny < h.gracze.length)) h.aktywny = 0;
  const akt = h.gracze[h.aktywny];
  h.gracze = h.gracze.filter((g) => g === akt || (!!s.kluby[g.klubId] && !!g.profil));
  h.aktywny = h.gracze.indexOf(akt); akt.profil = undefined;
  h.tura ??= 0;
  if (h.gracze.length < 2) s.hotseat = undefined;
}
