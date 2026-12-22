// Statystyki meczu (2.1.20): ziarno losowania (P43), pełne statystyki obu drużyn (P44), zapis i analiza po meczu (P45),
// wskaźniki na 90 minut (P49), pomiar różnic modelu szybkiego i modelu na żywo (P52). Opis: README.md.
export * from "./typy";
export { hash32, ziarnoKarieryMeczow, ziarnoLosuMeczu, zLosem, zLosemMeczu } from "./los";
export { noweStatyDruzyn, stanStatyPelne, tabelaPelnych, zbierzMinute } from "./zbieranie";
export { MAKS_ZAPISOW, statyDlaWyniku, zapiszMeczNaZywo, zapiszMeczSzybki, zapisaneStaty } from "./zapis";
export { na90, sumaLicznikow, type Na90 } from "./na90";
export { POMIAR_MODELI, roznicaModeli, ostrzezenieModelu, type PomiarModeli } from "./modele";
