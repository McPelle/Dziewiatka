// Scenariusze arkusza oprawy stadionu: klub (szczebel, pojemność) × opis meczu (MeczOpis generatora naszywek/reklam).
// Wspólne dla harnessu (przeglądarka) i zrzuty.mjs. Dowolne rozgrywki: --scenariusz '{"id":"x","poziom":4,"poj":2500,"opis":{...}}'.
export const SCENARIUSZE = [
  { id: "klasaB", tytul: "Klasa B — mecz ligowy", poziom: 8, poj: 300 },
  { id: "ivLiga", tytul: "IV liga — mecz ligowy", poziom: 5, poj: 2000 },
  { id: "iiiLiga", tytul: "Betclic 3. Liga — mecz ligowy", poziom: 4, poj: 3000 },
  { id: "1liga", tytul: "Betclic 1. Liga — mecz ligowy", poziom: 2, poj: 9000 },
  { id: "ekstraklasa", tytul: "PKO BP Ekstraklasa — mecz ligowy", klub: "Lech Poznań", poziom: 1, poj: 42837 },
  { id: "pp_wczesna", tytul: "STS Puchar Polski — 1/32 finału (gospodarz z IV ligi)", poziom: 5, poj: 2500, opis: { rodzaj: "pucharPolski", nazwa: "STS Puchar Polski — 1/32 finału" } },
  { id: "pp_final", tytul: "STS Puchar Polski — finał", klub: "Legia Warszawa", poziom: 1, poj: 58000, opis: { rodzaj: "pucharPolski", nazwa: "STS Puchar Polski — Finał", cwiercfinalPlus: true } },
  { id: "lm_elim", tytul: "Liga Mistrzów — 2. runda eliminacji", klub: "Lech Poznań", poziom: 1, poj: 42837, opis: { rodzaj: "uefa", uefa: "LM", fazaUefa: "eliminacje", nazwa: "Liga Mistrzów — 2. runda eliminacji" } },
  { id: "lm_liga", tytul: "Liga Mistrzów — faza ligowa", klub: "Lech Poznań", poziom: 1, poj: 42837, opis: { rodzaj: "uefa", uefa: "LM", fazaUefa: "ligowa", nazwa: "Liga Mistrzów — Faza ligowa" } },
  { id: "lk", tytul: "Liga Konferencji — faza ligowa", klub: "Legia Warszawa", poziom: 1, poj: 31103, opis: { rodzaj: "uefa", uefa: "LK", fazaUefa: "ligowa", nazwa: "Liga Konferencji — Faza ligowa" } },
  { id: "repr", tytul: "Reprezentacja Polski — Liga Narodów", klub: "Legia Warszawa", poziom: 1, poj: 58000, opis: { rodzaj: "reprezentacja", repr: "ligaNarodow", kraj: "POL", kat: "A", nazwa: "Liga Narodów UEFA" } },
  { id: "turniej", tytul: "EURO 2028 — turniej finałowy", klub: "Legia Warszawa", poziom: 1, poj: 58000, opis: { rodzaj: "reprezentacja", repr: "turniejME", kraj: "POL", kat: "A", rok: 2028, nazwa: "Mistrzostwa Europy 2028" } },
  { id: "sparing", tytul: "Sparing (klub III ligi)", poziom: 4, poj: 2500, opis: { rodzaj: "sparing", nazwa: "Sparing" } },
  { id: "superpuchar", tytul: "STS Superpuchar Polski", klub: "Lech Poznań", poziom: 1, poj: 42837, opis: { rodzaj: "superpuchar", nazwa: "STS Superpuchar Polski" } },
  { id: "pp_zpn", tytul: "Puchar Polski ZPN — finał wojewódzki", poziom: 5, poj: 2500, opis: { rodzaj: "pucharZPN", nazwa: "Puchar Polski (ZPN) — Finał" } },
];
export const UJECIA = ["tv", "tunel", "wywiad", "kolo", "bramka"];
