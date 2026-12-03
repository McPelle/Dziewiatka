// Laboratorium silnika z włączonym / wyłączonym Studiem życia klubu — kontrola dryfu (wyniki mają być identyczne,
// bo wariant domyślny decyzji nie zmienia wspólnego stanu gry: kasy, zarządu, kibiców, morale).
//   npx tsx scripts/zycie-klubu/lab.ts --zycie 0|1 <opcje laboratorium…>
//   np. npx tsx scripts/zycie-klubu/lab.ts --zycie 1 --sezony 1 --poziom 1,6 --mecze 0 --na-zywo 0 --puchar 0 --ziarno 7 --cicho --json po.json
import { ustawZycieKlubu } from "../../src/engine/generatorZyciaKlubu";

const i = process.argv.indexOf("--zycie");
const wl = i < 0 || process.argv[i + 1] !== "0";
if (i >= 0) process.argv.splice(i, 2);
ustawZycieKlubu(wl);
process.stderr.write(`[zycie-klubu/lab] Studio życia klubu: ${wl ? "WŁĄCZONE" : "wyłączone"}\n`);
void import("../laboratorium/symuluj");
