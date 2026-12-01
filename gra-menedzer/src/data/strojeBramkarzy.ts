// Prawdziwe stroje bramkarskie klubów (kolory przybliżone z publicznych źródeł: sklepy klubowe, producenci strojów,
// footballkitarchive, media). Klucz = nazwa klubu (zespoły rezerw korzystają ze strojów pierwszej drużyny).
// Kluby bez potwierdzonych danych dostają w grze generowane, różne komplety (strojeDane.ts).
export type StrojBR = { baza: string; dodatek: string; wzor: "jednolity" | "pasy" | "rekaw"; nazwa: string; zrodlo?: string };
export const STROJE_BRAMKARZY: Record<string, StrojBR[]> = {
};
