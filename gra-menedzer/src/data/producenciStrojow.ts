// Fikcyjne marki strojów (dostawcy strojów klubowych) — bez znaków towarowych i bez podobieństwa do prawdziwych producentów.
// Kolejność stała (indeksy w zapisach i migracjaMarek); nowe marki tylko na końcu. Logo: generator logo (ui/logoSponsora).
export const PRODUCENCI: string[] = [
  "Kolos", "Sportivo", "Vigor", "Aero", "Pulsar", "Atleta", "Rexon", "Volt", "Kadar", "Orkan", "Rapid", "Zenit",
  "Primo", "Falcon", "Olimp", "Strefa", "Taurus", "Nord", "Legio", "Victor", "Arena", "Kondor", "Spark", "Furia",
  "Impuls", "Dynamo", "Tytan", "Grom", "Fenix", "Kometa", "Sprinter", "Maraton", "Gladiator", "Atom", "Lider", "Mistral",
  "Wulkan", "Huragan", "Lawina", "Szpada", "Rekin", "Wichura", "Sfera", "Kobra", "Tarcza", "Oszczep",
  "Halny", "Bryza", "Iskra", "Brzask", // 1.6.3: +4 na końcu (kolejność bez zmian — zapisy); indeks 41: „Pumax” → „Wichura” (migracjaMarek)
  // paczka P2 (punkt 45): +50 na końcu (kolejność dawnych 50 bez zmian — zapisy); nazwy własne, bez kolizji z istniejącymi
  // markami gry i bez podobieństwa do prawdziwych producentów (tester scripts/paczka-p2); logo z generatora logo (ui/logoSponsora)
  "Rozbieg", "Przełom", "Zawieja", "Kaskada", "Halniak", "Morena", "Monsun", "Turnia", "Przełęcz", "Rydwan", "Galop", "Cwał",
  "Werwa", "Polot", "Animusz", "Zapał", "Śmiałek", "Hart", "Wydma", "Urwisko", "Zorza", "Gejzer", "Szkwał", "Nawałnica",
  "Rubin", "Szafir", "Onyks", "Malachit", "Jaspis", "Kwarc", "Granit", "Bazalt", "Mosiądz", "Antracyt", "Krzemień", "Ryś", "Żbik",
  "Borsuk", "Kozica", "Świstak", "Tur", "Muflon", "Lis", "Kuna", "Wydra", "Gronostaj", "Puszcza", "Knieja", "Matecznik", "Rozmach",
]; // 100 fikcyjnych marek strojów
