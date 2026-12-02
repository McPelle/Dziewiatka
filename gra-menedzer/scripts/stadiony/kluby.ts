// Eksport listy klubów z danych gry (wszystkie ścieżki/województwa: src/data/sciezki.ts) dla pipeline'u stadionów.
// Użycie: npx tsx scripts/stadiony/kluby.ts <plik.json>
// Pola: nazwa, miasto, woj, poziom (1 = Ekstraklasa), stadion, adres, gps (współrzędne miejscowości, jeśli znane), pojemnosc.
import { writeFileSync } from "fs";
import { SCIEZKI } from "../../src/data/sciezki";
import { wojKlubu } from "../../src/engine/regiony";
import { wspolrzedneMiasta } from "../../src/data/miasta";
import { pojemnoscKlubu } from "../../src/data/pojemnosci";

const out: Record<string, { nazwa: string; miasto: string; woj: string; poziom: number; stadion: string; adres: string; gps?: [number, number]; pojemnosc?: number }> = {};
for (const sc of SCIEZKI) sc.ligi.forEach((l, i) => {
  for (const k of l.kluby) {
    const o = out[k.nazwa];
    if (o && o.poziom <= i + 1) continue;
    const woj = wojKlubu({ nazwa: k.nazwa, miasto: k.miasto }) ?? "";
    out[k.nazwa] = { nazwa: k.nazwa, miasto: k.miasto, woj, poziom: i + 1, stadion: k.stadion ?? "", adres: k.adres ?? "", gps: wspolrzedneMiasta(k.miasto, woj || undefined), pojemnosc: pojemnoscKlubu(k.nazwa) };
  }
});
writeFileSync(process.argv[2], JSON.stringify(Object.values(out)));
console.log("klubów:", Object.keys(out).length);
