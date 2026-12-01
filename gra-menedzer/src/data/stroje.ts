// Prawdziwe stroje klubów (komplety z pola: domowy, wyjazdowy, trzeci) — kolory z prezentacji strojów, sklepów klubowych,
// zdjęć meczowych i stron klubów. Kluby bez danych dostają komplety generowane z prawdziwych barw klubowych,
// a w ostateczności z barw herbu (BARWY_Z_HERBU).
export type StrojPole = { nazwa: string; baza: string; dodatek: string; wzor: "jednolity" | "pasy" | "rekaw"; spodenki?: string; getry?: string };
export const STROJE_KLUBOW: Record<string, StrojPole[]> = {
};
/** Dwa dominujące kolory herbu (gdy klub nie ma potwierdzonych barw) — liczone z pliku herbu. */
export const BARWY_Z_HERBU: Record<string, [string, string]> = {
};
