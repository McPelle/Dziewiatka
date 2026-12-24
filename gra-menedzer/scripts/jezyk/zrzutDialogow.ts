// Pkt 47 (sesja 2): zrzut tekstów, które gra naprawdę pokazuje (skrzynka, dziennik kariery) po N dniach kariery
// menedżera — do sprawdzenia poprawności polszczyzny LanguageTool (sprawdzDialogi.mjs). Narzędzie testowe, poza grą.
// npx tsx scripts/jezyk/zrzutDialogow.ts <plik.json> [dni=120] [ziarno=47]
import fs from "fs";
import { swiatKariery } from "../latka19/scenariusz";
import { dalejDzien } from "../../src/engine/dzien";

const dni = Number(process.argv[3] ?? 120), s = swiatKariery(Number(process.argv[4] ?? 47), "menedzer");
const teksty = new Set<string>(); const zbierz = () => { for (const w of [...s.wiadomosci, ...(s.wiadomosciWazne ?? [])]) teksty.add(w.tekst); };
for (let i = 0; i < dni; i++) { dalejDzien(s); zbierz(); }
const dz = JSON.stringify(s.dziennik ?? {}); for (const m of dz.matchAll(/"(?:tekst|opis|tytul)":"((?:[^"\\]|\\.){12,})"/g)) teksty.add(JSON.parse(`"${m[1]}"`));
fs.writeFileSync(process.argv[2], JSON.stringify([...teksty]));
console.error(`dni ${dni}: tekstów ${teksty.size}`);
