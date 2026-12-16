// Tester łatki 1.12 (kreatory): kreator menedżera, napis na koszulce wg szczebla, dopisanie/zastąpienie klubu wg klasy
// i województwa, proces zakładania klubu, rejestracja zawodnika w Extranecie, unikalność twarzy, zapis/wczytanie z migracją
// starych zapisów, determinizm. Wszystko na wspólnych modułach silnika — w obu trybach (menedżer / kariera zawodnika).
//   npx tsx scripts/latka112/tester.ts
import { ustawZiarno } from "../testy-gry/srodowisko"; // MUSI być pierwsze
import fs from "node:fs"; import path from "node:path";
import type { StanGry, Zawodnik } from "../../src/engine/types";
import { nowaGra, nowyZawodnik } from "../../src/engine/swiat";
import { rozpocznijKariere } from "../../src/engine/sezon";
import { SCIEZKI } from "../../src/data/sciezki";
import { swiatDlaKreatora, klubyStartowe, stworzKariereZawodnika, walidujKreator } from "../../src/engine/karieraZawodnika";
import { ocenNapis, szczebelNapisu, zasadyNapisu, walidujTrescNapisu, zmienNapisKoszulki, napisNaKoszulce, migrujNapisy } from "../../src/engine/napisKoszulki";
import { trybDolaczenia, procesZakladania, ZAKLADANIE_DOMYSLNE, FORMY, type ZakladanieKlubu } from "../../src/engine/zakladanieKlubu";
import { stworzWlasnyKlub, type OpcjeKlubu } from "../../src/engine/wlasnyKlub";
import { walidujKlub } from "../../src/engine/tworzenieKlubu";
import { kategoriaWiekowa, krokiRejestracji, walidujRejestracje, przyjmijNowegoZawodnika, propozycjeIdoli, walidujNowegoZawodnika } from "../../src/engine/rejestracjaZawodnika";
import { aktualizujExtranet } from "../../src/engine/extranet";
import { walidujMenedzera, zastosujMenedzera, daneZStanu, licencjaMaks, wplywStylu, PROFIL_DOMYSLNY, type DaneMenedzera } from "../../src/engine/kreatorMenedzera";
import { preferencjeStrojuTrenera, ubiorSztabu, regulaminLawki, rozgrywkiLawki, ustawPreferencjeStrojuTrenera } from "../../src/engine/generatorUbioru";
import { propozycjeTwarzy, walidujWyglad } from "../../src/engine/tworzenieZawodnika";
import { kluczWygladu, ustawWygladOsoby } from "../../src/engine/wygladOsoby";
import { przygotujZTekstu } from "../../src/ui/zapis";

const GRA = path.resolve(__dirname, "../..");
const bledy: string[] = [];
let n = 0;
const ok = (w: boolean, opis: string) => { n++; if (w) console.log(`✓ ${opis}`); else { bledy.push(opis); console.log(`✗ ${opis}`); } };
const r6 = (x: unknown) => JSON.stringify(x, (_k, v) => (typeof v === "number" ? Math.round(v * 1e6) / 1e6 : v));
const sciezka = (id: string) => SCIEZKI.find((x) => x.id === id)!;
const menedzer = (id: string, z: number) => { ustawZiarno(z); const s = nowaGra("Trener Testowy", sciezka(id)); return s; };
const idxLigi = (s: StanGry, re: RegExp) => s.ligi.findIndex((l) => re.test(l.nazwa));

// ——— 1. napis na koszulce wg szczebla ———
console.log("1. Napis na koszulce — przepisy szczebla i walidacja");
{
  ok(szczebelNapisu(1) === "ekstraklasa" && szczebelNapisu(2) === "centralny" && szczebelNapisu(4) === "centralny" && szczebelNapisu(5) === "zpn" && szczebelNapisu(9) === "zpn" && szczebelNapisu(7, { uefa: true }) === "uefa", "szczeble: Ekstraklasa / centralny (1.–3. liga) / ZPN / UEFA");
  ok(zasadyNapisu(1).wymagany && zasadyNapisu(3).wymagany && !zasadyNapisu(6).wymagany && zasadyNapisu(1, { uefa: true }).wymagany, "nazwiska obowiązkowe w Ekstraklasie, na szczeblu centralnym i w UEFA; w ligach ZPN — dobrowolne");
  const z = { imie: "Jakub", nazwisko: "Nazimek" };
  ok(ocenNapis(z, { typ: "nazwisko" }, 1).naKoszulce === "NAZIMEK", "domyślnie nazwisko, wielkimi literami (NAZIMEK — nie łapie się na filtr słów)");
  ok(ocenNapis(z, { typ: "imie" }, 6).naKoszulce === "JAKUB", "imię zamiast nazwiska");
  ok(ocenNapis(z, { typ: "wlasny", tekst: "J. Nazimek" }, 2).dozwolony, "własny „J. NAZIMEK” (inicjał + nazwisko) dozwolony na szczeblu centralnym");
  ok(!ocenNapis(z, { typ: "wlasny", tekst: "Rakieta" }, 2).dozwolony && ocenNapis(z, { typ: "wlasny", tekst: "Rakieta" }, 7).dozwolony, "własny tekst spoza imienia i nazwiska: odrzucony centralnie, dozwolony w lidze ZPN");
  ok(!ocenNapis(z, { typ: "wlasny", tekst: "Rakieta" }, 7, { uefa: true }).dozwolony && ocenNapis(z, { typ: "pseudonim", tekst: "Kuba" }, 1, { uefa: true }).dozwolony, "UEFA: własny tekst odrzucony, pseudonim dozwolony (do zatwierdzenia)");
  ok(walidujTrescNapisu("KURWA").length > 0 && walidujTrescNapisu("Ku.rwa").length > 0 && walidujTrescNapisu("Ch*j").length > 0, "wulgaryzmy (także z kropkami i gwiazdkami) odrzucone");
  ok(walidujTrescNapisu("Konfederacja").length > 0 && walidujTrescNapisu("PIS").length > 0 && walidujTrescNapisu("Hitler").length > 0, "polityka i ekstremizm odrzucone");
  ok(walidujTrescNapisu("Pisarek").length === 0 && walidujTrescNapisu("Kuba").length === 0 && walidujTrescNapisu("Ó'Brien-Żak").length === 0, "zwykłe nazwiska i pseudonimy (Pisarek, Kuba, Ó'Brien-Żak) przechodzą");
  ok(walidujTrescNapisu("A").length > 0 && walidujTrescNapisu("BARDZODLUGINAPISXX").length > 0 && walidujTrescNapisu("www.bet.pl").length > 0 && walidujTrescNapisu("<b>").length > 0, "za krótki, za długi, adres/reklama i znaki specjalne odrzucone");
  ok(napisNaKoszulce({ ...z, napisKoszulki: { typ: "pseudonim", tekst: "Kuba" } }, { poziom: 8, zawszeNapis: true }) === "KUBA", "napisNaKoszulce: pseudonim w meczu i podglądzie 3D");
}

// ——— 2. dopisanie / zastąpienie wg klasy i województwa ———
console.log("2. Tworzenie klubu — dopisanie (B/C) albo zastąpienie (od A w górę)");
{
  let jest = { bA: 0, aDop: 0, aZast: 0, wyzej: 0, zle: 0 };
  for (const sc of SCIEZKI) {
    const s = { ligi: sc.ligi.map((l) => ({ nazwa: l.nazwa })) } as unknown as StanGry;
    sc.ligi.forEach((l, i) => {
      const t = trybDolaczenia(s, i), nz = l.nazwa;
      const typ = /klasa\s*([abc])\b/i.exec(nz)?.[1]?.toUpperCase();
      const nizszeBC = sc.ligi.slice(i + 1).some((x) => /klasa\s*[bc]\b/i.test(x.nazwa));
      const oczek = typ === "B" || typ === "C" ? "dopisanie" : typ === "A" ? (nizszeBC ? "zastapienie" : "dopisanie") : "zastapienie";
      if (t !== oczek) jest.zle++;
      if (typ === "B" || typ === "C") jest.bA++; else if (typ === "A") (t === "dopisanie" ? jest.aDop++ : jest.aZast++); else jest.wyzej++;
    });
  }
  ok(jest.zle === 0, `wszystkie ${SCIEZKI.length} ścieżek: B/C dopisanie (${jest.bA} lig), A z B/C poniżej — zastąpienie (${jest.aZast}), A jako najniższa — dopisanie (${jest.aDop}), wyżej zastąpienie (${jest.wyzej})`);
  ok(jest.aDop > 0 && jest.aZast > 0, "są województwa/podokręgi z klasą A jako najniższą (np. podlaskie) i z B/C pod A");
}

// ——— 3. proces zakładania + stworzWlasnyKlub w obu trybach ———
console.log("3. Proces zakładania klubu wg PZPN (oba tryby, determinizm)");
function opcje(s: StanGry, idx: number, zakl: ZakladanieKlubu, nazwa: string): OpcjeKlubu {
  const L = s.ligi[idx];
  return { nazwa, skrot: nazwa.slice(3, 6).toUpperCase(), miasto: "Zalesie", rokZalozenia: 2026, barwy: ["#c8102e", "#ffffff"], stadion: "", pojemnosc: 300, wlasciciel: "stowarzyszenie", budzet: "sredni",
    zastepujeId: L.kluby[0], dolacz: trybDolaczenia(s, idx) === "dopisanie", herbProjekt: { kolo: true, wzor: "pas", mono: "Z" }, tozsamosc: { przydomek: "Testowi" }, akademia: 1, murawa: "naturalna", oswietlenie: false, zakladanie: zakl };
}
{
  const a = menedzer("tarnow-i", 1201); ustawZiarno(1201); const b = swiatDlaKreatora("tarnow-i");
  const iB = idxLigi(a, /^Klasa B/), iA = idxLigi(a, /^Klasa A/);
  ok(iB > 0 && iA > 0, `Tarnów: klasa A (${a.ligi[iA]?.nazwa}) i B (${a.ligi[iB]?.nazwa})`);
  const pB = procesZakladania(a, iB, ZAKLADANIE_DOMYSLNE), pA = procesZakladania(a, iA, { ...ZAKLADANIE_DOMYSLNE, obiekt: "budowa", kadra: "wolni", sztab: "pelny" });
  ok(pB.tryb === "dopisanie" && pA.tryb === "zastapienie", "proces: klasa B — dopisanie, klasa A — zastąpienie");
  ok(["forma", "zgloszenie", "licencja", "obiekt", "kadra", "sztab"].every((id) => pB.kroki.some((k) => k.id === id)), `kroki: forma prawna/KRS, zgłoszenie do ZPN, licencja trenera, obiekt, kadra, sztab (${pB.kroki.length})`);
  ok(pA.koszt > pB.koszt && pA.tygodnie >= pB.tygodnie, `koszt i czas zależą od decyzji (B gminny ${pB.koszt} zł / A budowa + pełny sztab ${pA.koszt} zł)`);
  const zleE = procesZakladania(a, 0, { ...ZAKLADANIE_DOMYSLNE, forma: "stowarzyszenie" });
  ok(zleE.bledy.some((x) => /spółki/.test(x)) && procesZakladania(a, 0, { ...ZAKLADANIE_DOMYSLNE, forma: "sa", obiekt: "budowa" }).bledy.every((x) => !/spółki/.test(x)), "Ekstraklasa tylko dla spółek (ustawa o sporcie art. 15 ust. 3)");
  ok(procesZakladania(a, 2, { ...ZAKLADANIE_DOMYSLNE, forma: "uks" }).bledy.some((x) => /UKS|uczniowsk/i.test(x)), "UKS nie na szczeblu centralnym");
  // walidacja trybu w strażniku kreatora
  const oB = opcje(a, iB, ZAKLADANIE_DOMYSLNE, "KS Zalesie Testowe");
  ok(walidujKlub(a, oB).length === 0, `strażnik przepuszcza dopisanie w klasie B${walidujKlub(a, oB).length ? `: ${walidujKlub(a, oB).join(" | ")}` : ""}`);
  ok(walidujKlub(a, { ...oB, dolacz: false }).some((x) => /dopisuje/.test(x)), "strażnik: zastąpienie w klasie B odrzucone (tu się dopisuje)");
  const oA = opcje(a, iA, { ...ZAKLADANIE_DOMYSLNE, obiekt: "budowa" }, "KS Orły Testowe");
  ok(walidujKlub(a, { ...oA, dolacz: true }).some((x) => /stała/.test(x)), "strażnik: dopisanie w klasie A (pod nią B) odrzucone — tylko zastąpienie");
  const nB0 = a.ligi[iB].kluby.length, nA0 = a.ligi[iA].kluby.length;
  ustawZiarno(55); const idB = stworzWlasnyKlub(a, JSON.parse(JSON.stringify(oB)));
  ustawZiarno(56); const idA = stworzWlasnyKlub(a, JSON.parse(JSON.stringify(oA)));
  ok(a.ligi[iB].kluby.length === nB0 + 1 && a.ligi[iA].kluby.length === nA0, `klasa B: grupa ${nB0} → ${a.ligi[iB].kluby.length}; klasa A: bez zmiany liczby (${nA0})`);
  ok(r6(a.kluby[idB].zakladanie) === r6(ZAKLADANIE_DOMYSLNE) && a.kluby[idA].zakladanie?.obiekt === "budowa", "klub zapamiętuje decyzje zakładania (forma, obiekt, kadra, sztab)");
  ok(a.wiadomosci.some((w) => /🏛/.test(w.tekst) && /dopisany/.test(w.tekst)) && a.wiadomosci.some((w) => /🏛/.test(w.tekst) && /przejął/.test(w.tekst)), "wiadomości o rejestracji klubu (dopisany / przejął miejsce)");
  // ten sam klub w karierze zawodnika
  ustawZiarno(55); const idB2 = stworzWlasnyKlub(b, JSON.parse(JSON.stringify(opcje(b, iB, ZAKLADANIE_DOMYSLNE, "KS Zalesie Testowe"))));
  const bez = (k: unknown) => r6({ ...(k as object), zawodnicy: undefined });
  ok(idB === idB2 && bez(a.kluby[idB]) === bez(b.kluby[idB2]), "ten sam klub (z procesem zakładania) w karierze menedżera i zawodnika");
  ok(klubyStartowe(b, "amator").some((x) => x.klubId === idB2), "kariera zawodnika: „Zacznij w swoim klubie” — klub na liście startowej");
  // podlaskie: klasa A najniższa → dopisanie
  const p = menedzer("podlaskie-a2", 1202); const iPA = idxLigi(p, /^Klasa A/);
  ok(iPA === p.ligi.length - 1 && trybDolaczenia(p, iPA) === "dopisanie", `podlaskie: klasa A najniższa (${p.ligi[iPA].nazwa}) — dopisanie`);
  const oP = opcje(p, iPA, { ...ZAKLADANIE_DOMYSLNE, forma: "uks", obiekt: "wynajem" }, "UKS Puszcza Testowa");
  const nP = p.ligi[iPA].kluby.length; ustawZiarno(57); const idP = stworzWlasnyKlub(p, oP);
  ok(walidujKlub(p, { ...oP, nazwa: "UKS Inna Nazwa" }).every((x) => !/stała|dopisuje/.test(x)) && p.ligi[iPA].kluby.length === nP + 1, "podlaskie: nowy klub dopisany do klasy A");
  ok(p.kluby[idP].wlasciciel !== "spolka" && (p.kluby[idP].pojemnosc ?? 0) > 0, "UKS: właściciel niespółkowy, wynajem — pojemność od sąsiada");
  ok(FORMY.spzoo.dotacje === false && FORMY.stowarzyszenie.dotacje === true, "spółki bez dotacji gminy, stowarzyszenia z dotacjami");
}

// ——— 4. rejestracja zawodnika (Extranet) — oba tryby ———
console.log("4. Rejestracja zawodnika w Extranecie PZPN");
{
  ok(kategoriaWiekowa(2008, 2026).oznaczenie === "A1" && kategoriaWiekowa(2010, 2026).oznaczenie === "B1" && kategoriaWiekowa(2012, 2026).oznaczenie === "C1" && kategoriaWiekowa(2015, 2026).oznaczenie === "D2" && kategoriaWiekowa(2000, 2026).oznaczenie === "senior",
    "kategorie 2026/27: 2008 U-19 A1, 2010 U-17 B1, 2012 U-15 C1, 2015 U-12 D2, starsi — seniorzy");
  ok(walidujRejestracje({ wiek: 16 }, { badania: true }).some((x) => /rodzica/.test(x)) && !walidujRejestracje({ wiek: 16 }, { zgodaRodzica: true }).length && !walidujRejestracje({ wiek: 19 }, {}).length, "niepełnoletni wymaga zgody rodzica, pełnoletni nie");
  ok(walidujRejestracje({ wiek: 20 }, { ulubionyNumer: 120 }).length > 0 && walidujRejestracje({ wiek: 20 }, { idol: "x".repeat(60) }).length > 0, "smaczki: ulubiony numer 1–99, teksty do 40 znaków");
  const id = propozycjeIdoli("abc"); ok(id.length === 4 && r6(id) === r6(propozycjeIdoli("abc")) && new Set(id).size === 4, `idole fikcyjni, deterministyczni (${id[0]})`);
  const kr = krokiRejestracji({ wiek: 16, dataUr: "01.01.2010", imie: "A", nazwisko: "B" }, { badania: false }, { sezon: 2026, poziom: 8, klub: "KS X" });
  ok(kr.some((k) => k.id === "zgoda" && k.wymagany && !k.ok) && kr.some((k) => k.id === "potwierdzenie" && /ZPN/.test(k.tytul)), "kroki: profil, kategoria, zgoda rodzica, badania, potwierdzenie (ZPN/PZPN), klub macierzysty");

  // kariera zawodnika: kreator z rejestracją i napisem
  ustawZiarno(1301); let b = swiatDlaKreatora("tarnow-i");
  const kl = klubyStartowe(b, "amator")[0]; const dna = propozycjeTwarzy(b, 1, "rej")[0];
  const d = { imie: "Tomasz", nazwisko: "Rejestrowy", dataUr: `10.05.${b.sezon - 17}`, pozS: "SP" as const, noga: "prawa" as const, wzrost: 178, start: "amator" as const, klubId: kl.klubId, dna,
    rejestracja: { badania: true, zgodaRodzica: false, idol: "Teodor Zagajewski", ulubionyNumer: 17, pochodzenie: "Wólka" }, napis: { typ: "pseudonim" as const, tekst: "Tomek" } };
  ok(walidujKreator(b, d).some((x) => /rodzica/.test(x)), "kreator kariery zawodnika: brak zgody rodzica (17 l.) blokuje start");
  ok(walidujKreator(b, { ...d, rejestracja: { ...d.rejestracja, zgodaRodzica: true }, napis: { typ: "wlasny", tekst: "Kurwa" } }).some((x) => /Napis/.test(x)), "kreator: obraźliwy napis blokuje start");
  b = stworzKariereZawodnika(b, { ...d, rejestracja: { ...d.rejestracja, zgodaRodzica: true } });
  const zb = b.zawodnicy[b.karieraZawodnika!.zawodnikId];
  ok(!!zb.rejestracja && zb.rejestracja.zgodaRodzica === true && zb.rejestracja.badania && zb.rejestracja.organ === "ZPN" && zb.rejestracja.idol === "Teodor Zagajewski" && zb.rejestracja.oznaczenie === "A2", `kariera zawodnika: rejestracja zapisana (nr ${zb.rejestracja?.nrExtranet}, ${zb.rejestracja?.kategoria} ${zb.rejestracja?.oznaczenie})`);
  ok(zb.napisKoszulki?.typ === "pseudonim" && napisNaKoszulce(zb, { poziom: 8, zawszeNapis: true }) === "TOMEK", "kariera zawodnika: pseudonim na koszulce");

  // menedżer tworzy piłkarza: ten sam moduł
  const a = menedzer("tarnow-i", 1301); rozpocznijKariere(a, kl.klubId);
  aktualizujExtranet(a); // start kariery — karty zastane
  const k = a.kluby[a.mojKlub];
  const zm = nowyZawodnik(a, k.poziom, "POM", { wiek: 17 }) as Zawodnik; Object.assign(zm, { imie: "Tomasz", nazwisko: "Rejestrowy", dna, dataUr: `10.05.${a.sezon - 17}`, klubId: k.id });
  a.zawodnicy[zm.id] = zm; k.zawodnicy.push(zm.id);
  ok(walidujNowegoZawodnika(zm, { badania: true }, undefined, k.poziom).some((x) => /rodzica/.test(x)), "menedżer: ta sama walidacja (zgoda rodzica)");
  const wpis = przyjmijNowegoZawodnika(a, zm, { rejestracja: { ...d.rejestracja, zgodaRodzica: true }, napis: d.napis });
  ok(/Extranet/.test(wpis) && r6({ ...zm.rejestracja }) === r6({ ...zb.rejestracja }), "menedżer i kariera zawodnika: identyczna rejestracja dla tych samych danych");
  aktualizujExtranet(a);
  const karta = (a as unknown as { extranet: { dzis: number; karty: Record<string, { potwierdzony: number; badaniaDo: number }> } }).extranet;
  const kk = karta.karty[zm.id];
  ok(!!kk && kk.potwierdzony === karta.dzis + 1 && kk.badaniaDo > karta.dzis, "Extranet: karta z rejestracji — potwierdzenie ZPN jutro, badania ważne");
  const zm2 = nowyZawodnik(a, k.poziom, "OBR", { wiek: 22 }) as Zawodnik; zm2.klubId = k.id; a.zawodnicy[zm2.id] = zm2; k.zawodnicy.push(zm2.id);
  przyjmijNowegoZawodnika(a, zm2, { rejestracja: { badania: false } }); aktualizujExtranet(a);
  ok(karta.karty[zm2.id].badaniaDo === 0 && zm2.rejestracja?.zgodaRodzica === null, "bez badań — badania do zrobienia (karta bez orzeczenia), pełnoletni bez zgody rodzica");

  // zmiana napisu w karierze: zawodnik sam / menedżer swoim
  ok(zmienNapisKoszulki(b, zb.id, { typ: "wlasny", tekst: "T. Rejestrowy" }, "zawodnik") === null && zb.napisKoszulki?.tekst === "T. Rejestrowy", "kariera zawodnika: zawodnik sam zmienia napis");
  ok(zmienNapisKoszulki(a, zm.id, { typ: "wlasny", tekst: "T. Rejestrowy" }, "menedzer") === null && r6(zm.napisKoszulki) === r6(zb.napisKoszulki), "menedżer zmienia napis swojemu zawodnikowi — ten sam wynik (parytet)");
  const obcy = Object.values(a.zawodnicy).find((x) => x.klubId && x.klubId !== a.mojKlub)!;
  ok(zmienNapisKoszulki(a, obcy.id, { typ: "imie" }, "menedzer") !== null, "menedżer nie zmieni napisu zawodnikowi innego klubu");
  ok(zmienNapisKoszulki(a, zm.id, { typ: "pseudonim", tekst: "Hitler" }, "menedzer") !== null && zm.napisKoszulki?.tekst === "T. Rejestrowy", "niedozwolony napis nie nadpisuje poprzedniego");
}

// ——— 5. kreator menedżera ———
console.log("5. Kreator menedżera — wygląd, licencja, styl, strój na ławkę");
{
  const a = menedzer("tarnow-i", 1401); rozpocznijKariere(a, a.ligi[a.ligi.length - 1].kluby[0]);
  const dna = propozycjeTwarzy(a, 1, "trener")[0];
  const zajete = new Set(Object.values(a.zawodnicy).map((z) => z.dna));
  ok(!zajete.has(dna), "twarz menedżera z puli unikalnych DNA (nie ma jej żaden zawodnik)");
  const d: DaneMenedzera = { imie: "Marek", nazwisko: "Ławkowy", dataUr: "14.03.1984", miasto: "Gniezno", wzrost: 183, dna, wyglad: { wersja: 1, v: { zarost: 2, waga: 88 } }, licencja: "B",
    profil: { ...PROFIL_DOMYSLNY, styl: "motywator", strojLawka: { gora: "garnitur", czapka: "zimowa", szalik: "tak" }, przeszlosc: { typ: "pilkarz", szczebel: "amator", lat: 10 } } };
  ok(walidujMenedzera(a, d).length === 0, `walidacja przepuszcza poprawnego menedżera${walidujMenedzera(a, d).length ? `: ${walidujMenedzera(a, d).join(" | ")}` : ""}`);
  ok(walidujMenedzera(a, { ...d, licencja: "A" }).some((x) => /najwyżej/.test(x)) && walidujMenedzera(a, { ...d, licencja: "PRO", profil: { ...d.profil, przeszlosc: { typ: "pilkarz", szczebel: "zawodowy" } } }).some((x) => /Pro/.test(x)), "licencja startowa ograniczona przeszłością; UEFA Pro tylko kursem");
  ok(licencjaMaks({ typ: "odZera" }) === "C" && licencjaMaks({ typ: "pilkarz", szczebel: "zawodowy" }) === "A", "od zera — UEFA C, były zawodowiec — do UEFA A");
  ok(walidujMenedzera(a, { ...d, dataUr: `01.01.${a.sezon - 16}` }).some((x) => /pełnoletni/.test(x)) && walidujMenedzera(a, { ...d, imie: "x" }).length > 0, "wiek ≥ 18, poprawne imię");
  const zawodnikDna = Object.values(a.zawodnicy).find((z) => z.dna != null)!.dna!;
  ok(walidujMenedzera(a, { ...d, dna: zawodnikDna }).length > 0, "strażnik unikalności: twarz istniejącego piłkarza odrzucona");
  zastosujMenedzera(a, d);
  ok(a.trener === "Marek Ławkowy" && a.trenerDna === dna && a.trenerLicencja === "B" && a.trenerProfil?.styl === "motywator" && /amatorska/.test(a.trenerBylyPilkarz ?? ""), "zapis: imię, DNA, licencja, styl, przeszłość");
  ok(a.trenerWyglad?.v.zarost === 2 && a.trenerWaga === 88 && kluczWygladu(dna) !== kluczWygladu(dna + 1), "wygląd w rejestrze (zarost, waga) — portrety i 3D trenera");
  ok(r6(preferencjeStrojuTrenera("trener-moj")) === r6(d.profil.strojLawka), "preferencja stroju na ławkę w generatorze ubioru sztabu");
  const reg = regulaminLawki(rozgrywkiLawki("zpn"));
  const ub = ubiorSztabu({ id: "trener-moj" }, "trener", { temp: 12, opad: "brak", wiatr: 0 } as never, reg, { kolor: "#123456", dodatek: "#ffffff" });
  ok(ub.gora === "garnitur" && ub.czapka === "zimowa" && ub.szalik === true, `ubiór na ławce wg wyboru: ${ub.gora}, czapka ${ub.czapka}, szalik ${ub.szalik}`);
  const ubD = ubiorSztabu({ id: "trener-moj" }, "trener", { temp: 30, opad: "brak", wiatr: 0 } as never, reg, { kolor: "#123456", dodatek: "#ffffff" });
  ok(ubD.gora !== "garnitur", `pogoda dalej ma głos (upał: ${ubD.gora})`);
  ok(wplywStylu(a, "morale") === 1.15 && wplywStylu(a, "zgranie") === 1 && wplywStylu({}, "morale") === 1, "styl pracy: łagodny wpływ (motywator — morale ×1,15), bez profilu brak wpływu");
  // kariera zawodnika → menedżer (daneZStanu)
  ustawZiarno(1402); let b = swiatDlaKreatora("tarnow-i"); const kl = klubyStartowe(b, "amator")[0];
  b = stworzKariereZawodnika(b, { imie: "Paweł", nazwisko: "Następca", dataUr: `01.02.${b.sezon - 21}`, pozS: "SO", noga: "lewa", wzrost: 186, start: "amator", klubId: kl.klubId, dna: propozycjeTwarzy(b, 1, "nast")[0] });
  const zz = b.zawodnicy[b.karieraZawodnika!.zawodnikId];
  const dz = daneZStanu(b, 1);
  ok(dz.imie === "Paweł" && dz.dna === zz.dna && dz.profil.przeszlosc.typ === "pilkarz" && dz.profil.zKarieryZawodnika === true, "kariera zawodnika: kreator menedżera startuje z twarzą i przeszłością zawodnika (ta sama osoba)");
  ustawWygladOsoby(dna, null);
  // determinizm: dwa identyczne światy → identyczny stan trenera
  const c1 = menedzer("tarnow-i", 1403), c2 = menedzer("tarnow-i", 1403);
  const d1 = { ...d, dna: propozycjeTwarzy(c1, 1, "t")[0] }, d2 = { ...d, dna: propozycjeTwarzy(c2, 1, "t")[0] };
  zastosujMenedzera(c1, d1); zastosujMenedzera(c2, d2);
  const tr = (s: StanGry) => r6([s.trener, s.trenerDna, s.trenerWyglad, s.trenerProfil, s.trenerLicencja, s.trenerDataUr, s.trenerWzrost, s.trenerWaga]);
  ok(tr(c1) === tr(c2), "determinizm: ten sam świat i dane → ten sam menedżer");
  // NowaGra: kreator przed wyborem klubu (świat podglądu) → te same dane stosowane po wyborze klubu w świecie startowym
  const pod = menedzer("tarnow-i", 1404);
  const dN: DaneMenedzera = { ...d, imie: "Nowy", nazwisko: "Startowy", dna: propozycjeTwarzy(pod, 1, "nowa")[0], profil: { ...d.profil, styl: "taktyk" } };
  ok(walidujMenedzera(pod, dN).length === 0, "nowa gra: kreator menedżera działa na świecie podglądu (przed wyborem klubu)");
  const e = menedzer("krakow-i", 1405); rozpocznijKariere(e, e.ligi[e.ligi.length - 1].kluby[1]);
  zastosujMenedzera(e, dN);
  ok(e.trener === "Nowy Startowy" && e.trenerDna === dN.dna && e.trenerProfil?.styl === "taktyk" && e.trenerLicencja === "B" && !!e.kluby[e.mojKlub], "nowa gra: po wyborze klubu menedżer z kreatora trafia do świata startowego (imię, twarz, styl, licencja)");
  ustawWygladOsoby(dN.dna, null);
}

// ——— 6. unikalność twarzy ———
console.log("6. Unikalność twarzy (zawodnicy i menedżer)");
{
  const a = menedzer("krakow-i", 1501);
  const t = propozycjeTwarzy(a, 12, "u");
  const zaj = new Set(Object.values(a.zawodnicy).map((z) => z.dna));
  ok(new Set(t).size === 12 && t.every((x) => !zaj.has(x)), "12 propozycji twarzy: różne między sobą i od wszystkich osób świata");
  const zz = Object.values(a.zawodnicy).find((z) => z.dna != null)!;
  ok(walidujWyglad(a, zz.dna!, undefined).length > 0, "kreator zawodnika: DNA istniejącego zawodnika odrzucone");
}

// ——— 7. zapis / wczytanie + migracja ———
console.log("7. Zapis i wczytanie (z migracją starych zapisów)");
{
  const a = menedzer("tarnow-i", 1601); rozpocznijKariere(a, a.ligi[a.ligi.length - 1].kluby[0]);
  const dna = propozycjeTwarzy(a, 1, "zap")[0];
  zastosujMenedzera(a, { imie: "Adam", nazwisko: "Zapisowy", dataUr: "01.01.1980", wzrost: 180, dna, wyglad: { wersja: 1, v: { zarost: 3 } }, licencja: "C", profil: { ...PROFIL_DOMYSLNY, strojLawka: { gora: "dres", czapka: "z daszkiem", szalik: "nie" } } });
  const z0 = a.zawodnicy[a.kluby[a.mojKlub].zawodnicy[0]];
  zmienNapisKoszulki(a, z0.id, { typ: "pseudonim", tekst: "Zapis" }, "menedzer");
  const t = JSON.stringify(a);
  ustawPreferencjeStrojuTrenera("trener-moj", null); ustawWygladOsoby(dna, null);
  const w = przygotujZTekstu(t);
  ok(r6(w.trenerProfil) === r6(a.trenerProfil) && r6(w.trenerWyglad) === r6(a.trenerWyglad) && w.trenerLicencja === "C", "zapis → wczytanie: profil, wygląd, licencja menedżera zachowane");
  ok(r6(preferencjeStrojuTrenera("trener-moj")) === r6(a.trenerProfil!.strojLawka) && kluczWygladu(dna).length > 0, "po wczytaniu: preferencja stroju i wygląd wracają do rejestrów (ławka 3D, portrety)");
  ok(w.zawodnicy[z0.id].napisKoszulki?.tekst === "Zapis", "napis na koszulce zachowany");
  // stary zapis (sprzed 1.12): brak pól, a do tego zepsuty napis
  const stary = JSON.parse(t) as StanGry;
  delete stary.trenerProfil; delete stary.trenerWyglad;
  (stary.zawodnicy[z0.id] as { napisKoszulki?: unknown }).napisKoszulki = { typ: "cokolwiek" };
  const z1 = stary.kluby[stary.mojKlub].zawodnicy[1]; (stary.zawodnicy[z1] as { napisKoszulki?: unknown }).napisKoszulki = { typ: "wlasny", tekst: "Kurwa" };
  ustawPreferencjeStrojuTrenera("trener-moj", { gora: "kurtka", czapka: "brak", szalik: "nie" });
  const ws = przygotujZTekstu(JSON.stringify(stary));
  ok(!ws.zawodnicy[z0.id].napisKoszulki && !ws.zawodnicy[z1].napisKoszulki, "migracja: niepoprawne i obraźliwe napisy ze starych zapisów usunięte (wraca nazwisko)");
  ok(preferencjeStrojuTrenera("trener-moj") === undefined && wplywStylu(ws, "morale") === 1, "stary zapis bez profilu menedżera: brak preferencji stroju (generator wg szczebla i pogody), brak wpływu stylu");
  ok(migrujNapisy(ws) === 0, "migracja idempotentna");
}

// ——— 8. parytet statyczny (moduły wspólne) ———
console.log("8. Jeden silnik — wspólne moduły w UI obu trybów");
{
  const czytaj = (p: string) => fs.readFileSync(path.join(GRA, p), "utf8");
  const ma = (p: string, re: RegExp) => re.test(czytaj(p));
  ok(ma("src/ui/zawodnik/KreatorZawodnika.tsx", /KartaRejestracji/) && ma("src/ui/EdytorZawodnika.tsx", /KartaRejestracji/), "rejestracja: ten sam komponent w kreatorze kariery zawodnika i w kreatorze zawodnika menedżera");
  ok(ma("src/engine/karieraZawodnika/kreator.ts", /przyjmijNowegoZawodnika/) && ma("src/ui/EdytorZawodnika.tsx", /przyjmijNowegoZawodnika/), "rejestracja i napis: ta sama funkcja silnika w obu trybach");
  ok(ma("src/ui/zawodnik/KarieraZawodnika.tsx", /ZmianaNapisu[^]*kto="zawodnik"/) && ma("src/ui/ProfilZawodnika.tsx", /ZmianaNapisu[^]*kto="menedzer"/), "zmiana napisu: ten sam komponent (zawodnik sam / menedżer)");
  ok(ma("src/ui/zawodnik/EdytorWygladu.tsx", /PodgladNaZywo/) && ma("src/ui/trener/KreatorMenedzera.tsx", /zawodnik\/EdytorWygladu/) && ma("src/ui/trener/KreatorMenedzera.tsx", /kreator\/Ramka/), "kreator menedżera na tej samej ramie i edytorze wyglądu co kreator zawodnika");
  ok(ma("src/ui/KreatorKlubu.tsx", /trybDolaczenia/) && !ma("src/ui/KreatorKlubu.tsx", /ligaOtwarta/), "kreator klubu: dopisanie/zastąpienie z engine/zakladanieKlubu");
  ok(ma("src/ui/stroj360/Widok360.tsx", /komplet\.odswiez/) && ma("src/ui/stroj360/scena360.ts", /kluczTex/) && !ma("src/ui/zawodnik/EdytorWygladu.tsx", /<Stroj360 key=/), "podgląd na żywo: jedna scena, zmiana wyglądu bez ponownego montowania (klucz odswiez, tekstury z pamięci)");
  ok(ma("src/ui/three/Mecz3D.tsx", /napisNaKoszulce/) && ma("src/ui/Stroje.tsx", /napisNaKoszulce/), "napis widoczny w meczu 3D i w stroju 360° profilu");
}

console.log(`\n${n - bledy.length}/${n} sprawdzeń`);
if (bledy.length) { console.log(`BŁĘDY: ${bledy.length}`); process.exit(1); }
console.log("OK — łatka 1.12: kreatory");
