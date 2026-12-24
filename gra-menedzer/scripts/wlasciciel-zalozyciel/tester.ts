// Sesja 6: właściciel-założyciel (własny klub jako sp. z o.o. / S.A.) nie może zostać zwolniony przez własny zarząd —
// zostaje nacisk i wiadomości. Kontrola: stowarzyszenie (zarząd wybierają członkowie) — zwolnienie możliwe.
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import type { StanGry } from "../../src/engine/types";
import { nowaGra } from "../../src/engine/swiat";
import { nowySezon, rozpocznijKariere } from "../../src/engine/sezon";
import { dalejDzien } from "../../src/engine/dzien";
import { SCIEZKI } from "../../src/data/sciezki";
import { trybDolaczenia, ZAKLADANIE_DOMYSLNE, type FormaPrawna } from "../../src/engine/zakladanieKlubu";
import { stworzWlasnyKlub, type OpcjeKlubu } from "../../src/engine/wlasnyKlub";
import { wlascicielZalozyciel } from "../../src/engine/trudnosc/haki";

const bledy: string[] = [];
const ok = (w: boolean, opis: string) => { if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };

function kariera(forma: FormaPrawna, ziarno: number) {
  ustawZiarno(ziarno);
  const s = nowaGra("Trener Testowy", SCIEZKI.find((x) => x.id === "tarnow-i")!);
  const idx = s.ligi.findIndex((l) => /^Klasa B/.test(l.nazwa));
  const o: OpcjeKlubu = { nazwa: "KS Zalesie Testowe", skrot: "ZAL", miasto: "Zalesie", rokZalozenia: 2026, barwy: ["#c8102e", "#ffffff"], stadion: "", pojemnosc: 300,
    wlasciciel: forma === "spzoo" || forma === "sa" ? "spolka" : "stowarzyszenie", budzet: "sredni", zastepujeId: s.ligi[idx].kluby[0], dolacz: trybDolaczenia(s, idx) === "dopisanie",
    herbProjekt: { kolo: true, wzor: "pas", mono: "Z" }, tozsamosc: { przydomek: "Testowi" }, akademia: 1, murawa: "naturalna", oswietlenie: false,
    zakladanie: { ...ZAKLADANIE_DOMYSLNE, forma, sztab: "sam" } };
  const id = stworzWlasnyKlub(s, o); rozpocznijKariere(s, id);
  s.trudnosc = "legendarny"; // najniecierpliwszy zarząd (próg 20%, od 33% sezonu) — warunek zwolnienia w trakcie sezonu spełniony
  s.taktyka.auto = true; s.taktyka.asystent = { zakres: "wszystko", tryb: "auto" };
  let dni = 0; let nacisk = false;
  while (!s.koniecSezonu && dni++ < 520 && !s.zwolniony) {
    s.zarzad = 0; dalejDzien(s);
    nacisk ||= s.wiadomosci.some((w) => /Wspólnicy i sponsorzy/.test(w.tekst)); // skrzynka jest przycinana — sprawdzenie co dzień
  }
  const zwolnionyWSezonie = !!s.zwolniony;
  if (!s.zwolniony && s.koniecSezonu) { s.zarzad = 0; s.trenerKontraktDo = s.sezon - 1; nowySezon(s); }
  return { s, zwolnionyWSezonie, nacisk, poSezonie: !!s.zwolniony, wl: (x: StanGry) => wlascicielZalozyciel(x) };
}

for (const forma of (process.argv[2] ? [process.argv[2]] : ["spzoo", "sa"]) as ("spzoo" | "sa")[]) {
  const k = kariera(forma, 2121);
  ok(k.wl(k.s), `${forma}: kariera rozpoznana jako właściciel-założyciel`);
  ok(!k.zwolnionyWSezonie && k.nacisk, `${forma}: zaufanie zarządu 0 przez cały sezon — bez zwolnienia, wiadomości o nacisku wspólników`);
  ok(!k.poSezonie && (k.s.trenerKontraktDo ?? 0) >= k.s.sezon, `${forma}: po sezonie (zaufanie 0, wygasły kontrakt) — dalej na ławce, kontrakt przedłużony`);
}
const st = kariera("stowarzyszenie", 2121);
ok(!st.wl(st.s), "stowarzyszenie: nie jest właścicielem-założycielem (zarząd wybierają członkowie)");
ok(st.zwolnionyWSezonie && st.s.powodWolny === "zwolniony", "stowarzyszenie: zaufanie 0 — zwolnienie w trakcie sezonu jak dotąd");

if (bledy.length) { console.log(`\n✗ ${bledy.length} błędów`); process.exit(1); }
console.log("\nOK — właściciel-założyciel nie zwalnia sam siebie");
