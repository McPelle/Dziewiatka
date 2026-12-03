// Bot decyzji gracza: codziennie podejmuje decyzje jak (nieco chaotyczny) człowiek — przez publiczne API silnika,
// to samo, które wywołuje UI. Każda akcja w try/catch: wyjątek z API to błąd gry (zgłaszany z ziarnem).
// Losowość bota ma własny strumień (prng z ziarna kariery), więc przebieg jest powtarzalny.
import type { StanGry, SponsorTyp, Trening, Nastawienie } from "../../src/engine/types";
import {
  rynek, cenaKupna, kup, zwolnijZawodnika, przedluzKontrakt, przedluzKontraktTrenera, przyjmijOferte, przyjmijOferteTrenera,
  odpowiedzKonferencja, ofertySponsorow, umowaSponsora, podpiszSponsora, blokadaSlotu, SPONSOR_GRUPY, OBIEKTY_NAZWY,
  wariantyRozbudowy, oknoOtwarte, cenaWywolawcza, bilansKolejki, pensjaPoTransferze, wolneKlubyDlaZwolnionego, przejmijKlub,
  barazDoRozegrania, symulujBarazGracza, zerwijSponsora,
} from "../../src/engine/sezon";
import { zlozOferte, zlozPrzedluzenie, zaproponujKontrakt, podbijOferte, zerwijNegocjacje, decyzjaMedyczna, czekaNaCiebie } from "../../src/engine/transfery";
import { odrzucOferteZa, kontrofertaZa } from "../../src/engine/rynekGracza";
import { odrzucOferte as odrzucOferteTrenera } from "../../src/engine/ofertyPracy";
import { tematyRozmowy, zastosujRozmowe } from "../../src/engine/rozmowy";
import { decyzjeRezysera, podejmijDecyzje } from "../../src/engine/generatorWydarzen";
import { anulujPrzetarg, oglosPrzetarg, wybierzOferte } from "../../src/engine/budowy";
import { autoSklad, FORMACJE } from "../../src/engine/mecz";
import { ustawAutoBadania, badaniaCalejKadry } from "../../src/engine/extranet";
import { prng } from "./srodowisko";

export interface BladAkcji { akcja: string; komunikat: string; stos?: string }
export class Bot {
  los: () => number;
  licznik: Record<string, number> = {};   // ile razy wykonano akcję (pokrycie)
  bledy: BladAkcji[] = [];
  constructor(ziarno: number) { this.los = prng(ziarno ^ 0x5bd1e995); }
  szansa(p: number) { return this.los() < p; }
  wybierz<T>(t: readonly T[]): T | undefined { return t.length ? t[Math.floor(this.los() * t.length)] : undefined; }

  /** Wykonaj akcję API; wyjątek → zapis błędu (gra nie może się wysypać na legalnym wywołaniu z UI). */
  akcja(nazwa: string, f: () => unknown) {
    try { const r = f(); this.licznik[nazwa] = (this.licznik[nazwa] ?? 0) + 1; return r; }
    catch (e) { const er = e as Error; this.bledy.push({ akcja: nazwa, komunikat: String(er?.message ?? e), stos: er?.stack?.split("\n").slice(0, 8).join("\n") }); return undefined; }
  }

  /** Decyzje przed kolejnym dniem. */
  dzien(s: StanGry) {
    if (s.zwolniony) { this.szukajPracy(s); return; }
    const k = s.kluby[s.mojKlub]; if (!k) return;
    const dz = s.dzien ?? 0;
    this.akcja("extranet:auto-badania", () => ustawAutoBadania(s, !this.szansa(0.03)));
    // konferencja prasowa — odpowiedź na wszystkie pytania
    for (let i = 0; i < 12 && s.konferencja; i++) { const n = s.konferencja.opcje.length; this.akcja("konferencja", () => odpowiedzKonferencja(s, Math.floor(this.los() * Math.max(1, n)))); }
    // decyzje reżysera wydarzeń — część zostawiamy do terminu (decyzja domyślna)
    for (const d of decyzjeRezysera(s)) if (this.szansa(0.7)) { const o = this.wybierz(d.decyzja.opcje); if (o) this.akcja("rezyser:decyzja", () => podejmijDecyzje(s, d.id, o.id)); }
    // oferty za Twoich zawodników
    for (let i = s.oferty.length - 1; i >= 0; i--) {
      if (!s.oferty[i] || !this.szansa(0.5)) continue;
      const r = this.los();
      if (r < 0.2) this.akcja("oferta:przyjmij", () => przyjmijOferte(s, i));
      else if (r < 0.6) this.akcja("oferta:odrzuc", () => odrzucOferteZa(s, i));
      else if (!s.oferty[i]?.kontra) this.akcja("oferta:kontra", () => kontrofertaZa(s, i));
    }
    // oferty pracy dla trenera — rzadko przyjmujemy (test zmiany klubu w trakcie kariery)
    for (let i = (s.ofertyTrenera ?? []).length - 1; i >= 0; i--) {
      const o = s.ofertyTrenera![i]; if (!o || !this.szansa(0.3)) continue;
      if (o.obecny ? this.szansa(0.8) : this.szansa(0.06)) this.akcja("trener:przyjmij-oferte", () => przyjmijOferteTrenera(s, i));
      else this.akcja("trener:odrzuc-oferte", () => odrzucOferteTrenera(s, i));
      if (s.mojKlub !== k.id) return; // nowy klub — reszta decyzji od jutra
    }
    this.negocjacje(s);
    const tydz = (s.licznikDni ?? 0) % 7; // rytm tygodniowy także w okresach przygotowawczych (tam s.dzien stoi)
    if (tydz === 0) this.tydzien(s);
    if (tydz === 2 && this.szansa(0.4)) this.rozmowa(s);
    if (tydz === 4 || (dz === 5 && !s.okres)) this.sklad(s);
  }

  negocjacje(s: StanGry) {
    for (const n of s.negocjacje ?? []) {
      if (!czekaNaCiebie(n, s)) continue;
      if (n.etap === "klub") { if (this.szansa(0.6) && n.rundyKlub < 3) this.akcja("transfer:podbij", () => podbijOferte(s, n.id, Math.round(n.oferta.kwota * 1.3 / 100) * 100 + 100)); else this.akcja("transfer:zerwij", () => zerwijNegocjacje(s, n.id)); }
      else if (n.etap === "zawodnik" && n.zadania) { if (this.szansa(0.85)) { const w = n.zadania; this.akcja("kontrakt:propozycja", () => zaproponujKontrakt(s, n.id, this.szansa(0.5) ? { ...w } : { ...w, pensja: Math.round(w.pensja * 0.9), lata: Math.max(1, Math.min(5, w.lata)) })); } else this.akcja("kontrakt:zerwij", () => zerwijNegocjacje(s, n.id)); }
      else if (n.etap === "medyczne") this.akcja("transfer:medyczne", () => decyzjaMedyczna(s, n.id, this.wybierz(["kontynuuj", "renegocjuj", "zerwij"] as const)!));
    }
  }

  /** Poniedziałek: transfery, kontrakty, sponsorzy, budowy, trening. */
  tydzien(s: StanGry) {
    const k = s.kluby[s.mojKlub];
    // trening
    const TR: Trening[] = ["ogolny", "atak", "obrona", "kondycja", "stale", "technika", "zgranie", "mlodziez", "bramkarski"];
    if (this.szansa(0.3)) { s.trening = this.wybierz(TR)!; this.licznik["trening:fokus"] = (this.licznik["trening:fokus"] ?? 0) + 1; }
    if (this.szansa(0.15)) s.treningIntensywnosc = this.wybierz(["lekki", "normalny", "intensywny"] as const);
    if (this.szansa(0.05)) this.akcja("extranet:badania-kadry", () => badaniaCalejKadry(s));
    // kadra za duża → zwolnij najsłabszego; za mała → wolni zawodnicy
    if (k.zawodnicy.length > 30) {
      const najsl = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((z) => z && z.id !== s.kapitan).sort((a, b) => a.umiej - b.umiej)[0];
      if (najsl) this.akcja("kadra:zwolnij", () => zwolnijZawodnika(s, najsl.id));
    }
    this.transfery(s);
    // przedłużenia kontraktów kończących się w tym sezonie (negocjacje albo szybkie przedłużenie)
    for (const id of k.zawodnicy) {
      const z = s.zawodnicy[id]; if (!z || z.kontraktDo > s.sezon || z.macierzysty || !this.szansa(0.25)) continue;
      if (this.szansa(0.5)) this.akcja("kontrakt:przedluz-negocjacje", () => zlozPrzedluzenie(s, id)); else this.akcja("kontrakt:przedluz", () => przedluzKontrakt(s, id));
    }
    if ((s.trenerKontraktDo ?? 99999) <= s.sezon && this.szansa(0.3)) this.akcja("trener:przedluz", () => przedluzKontraktTrenera(s));
    // sponsorzy: wolne sloty
    for (const g of SPONSOR_GRUPY) for (const typ of g.typy as SponsorTyp[]) {
      if (!this.szansa(0.15) || blokadaSlotu(k, typ)) continue;
      if (!umowaSponsora(s, typ)) { const o = this.wybierz(this.akcja("sponsor:oferty", () => ofertySponsorow(s, typ)) as ReturnType<typeof ofertySponsorow> ?? []); if (o) this.akcja("sponsor:podpisz", () => podpiszSponsora(s, o)); }
      else if (this.szansa(0.01)) this.akcja("sponsor:zerwij", () => zerwijSponsora(s, typ));
    }
    // budowy: przetarg i wybór oferty
    if (s.przetarg) { const n = s.przetarg.oferty.length; const b = n ? this.akcja("budowa:wybierz-oferte", () => wybierzOferte(s, Math.floor(this.los() * n))) : "brak ofert"; if (b && s.przetarg) this.akcja("budowa:anuluj-przetarg", () => anulujPrzetarg(s)); }
    else if (this.szansa(0.12) && k.kasa > 0) {
      if (this.szansa(0.3)) { const w = wariantyRozbudowy(s); const i = w.findIndex((x) => x.koszt < k.kasa * 0.5); if (i >= 0) this.akcja("budowa:przetarg-stadion", () => oglosPrzetarg(s, { rodzaj: "stadion", wariant: i })); }
      else { const typ = this.wybierz(Object.keys(OBIEKTY_NAZWY))!; this.akcja("budowa:przetarg-obiekt", () => oglosPrzetarg(s, { rodzaj: "obiekt", typ } as never)); }
    }
  }

  transfery(s: StanGry) {
    const k = s.kluby[s.mojKlub];
    if (!this.szansa(0.35)) return;
    const r = rynek(s);
    const okno = oknoOtwarte(s);
    const kand = [...r.wolni, ...(okno ? r.zKlubow : [])].filter((z) => z && !z.macierzysty).sort((a, b) => b.umiej - a.umiej).slice(0, 40);
    for (let proby = 0; proby < 2; proby++) {
      const z = this.wybierz(kand); if (!z) break;
      const wPoz = k.zawodnicy.map((id) => s.zawodnicy[id]).filter((x) => x && x.poz === z.poz).sort((a, b) => a.umiej - b.umiej);
      if (wPoz.length && z.umiej < wPoz[0].umiej + 2 && k.zawodnicy.length >= 18) continue;
      const cena = z.klubId ? (this.akcja("transfer:cena", () => cenaWywolawcza(s, z.id)) as number | undefined) ?? 0 : 0;
      if (cena > Math.max(0, k.kasa) * 0.5) continue;
      if (bilansKolejki(s, pensjaPoTransferze(s, z.id)).bilans < 0 && k.zawodnicy.length >= 16) continue;
      if (this.szansa(0.25)) { if (cenaKupna(s, z.id) <= Math.max(0, k.kasa) * 0.5) this.akcja("transfer:kup", () => kup(s, z.id)); }
      else this.akcja("transfer:oferta", () => zlozOferte(s, z.id, { kwota: Math.round(cena * (0.8 + this.los() * 0.4) / 100) * 100, pensja: Math.max(1, Math.round(z.pensja * 1.1)), lata: 1 + Math.floor(this.los() * 3) }));
    }
  }

  rozmowa(s: StanGry) {
    const k = s.kluby[s.mojKlub];
    const z = s.zawodnicy[this.wybierz(k.zawodnicy) ?? ""]; if (!z) return;
    const tematy = this.akcja("rozmowa:tematy", () => tematyRozmowy(s, z)) as ReturnType<typeof tematyRozmowy> | undefined;
    const t = this.wybierz(tematy ?? []); const o = t && this.wybierz(t.opcje);
    if (o) this.akcja("rozmowa", () => zastosujRozmowe(s, z, o));
  }

  /** Skład: zwykle asystent (auto), czasem ręcznie — inna formacja, nastawienie i jedenastka. */
  sklad(s: StanGry) {
    const t = s.taktyka;
    if (this.szansa(0.25)) {
      const f = this.wybierz(Object.keys(FORMACJE))!;
      const sk = this.akcja("sklad:auto-sklad", () => autoSklad(s, s.mojKlub, f)) as string[] | undefined;
      if (sk?.length) { t.auto = false; t.formacja = f; t.sklad = sk; t.plan = { formacja: f, sklad: [...sk] }; this.licznik["sklad:reczny"] = (this.licznik["sklad:reczny"] ?? 0) + 1; }
    } else if (!t.auto && this.szansa(0.5)) { t.auto = true; t.plan = undefined; this.licznik["sklad:asystent"] = (this.licznik["sklad:asystent"] ?? 0) + 1; }
    if (this.szansa(0.2)) t.nastawienie = this.wybierz(["autobus", "obronne", "zrownowazone", "ofensywne"] as Nastawienie[])!;
  }

  szukajPracy(s: StanGry) {
    const of = s.ofertyTrenera ?? [];
    if (of.length && this.szansa(0.7)) { this.akcja("trener:przyjmij-oferte", () => przyjmijOferteTrenera(s, Math.floor(this.los() * of.length))); if (!s.zwolniony) return; }
    const wolne = this.akcja("trener:wolne-kluby", () => wolneKlubyDlaZwolnionego(s)) as string[] | undefined;
    const id = this.wybierz(wolne ?? []);
    if (id) this.akcja("trener:przejmij-klub", () => przejmijKlub(s, id));
  }

  /** Koniec sezonu: Twoje baraże (symulacja). */
  koniecSezonu(s: StanGry) {
    for (let i = 0; i < 6 && barazDoRozegrania(s); i++) this.akcja("baraz:symuluj", () => symulujBarazGracza(s));
  }
}
