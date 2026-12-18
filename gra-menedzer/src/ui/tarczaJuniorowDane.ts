// Łatka 2.1.10: dane tarczy lig juniorów (bez React Native — używane też przez testery).
export type SzczebelJun = "centralna" | "makro" | "wojewodzka" | "okregowa";
export const KOLORY_TARCZY_JUN: Record<SzczebelJun, { tlo: string; obrys: string; pas: string; tekst: string }> = {
  centralna: { tlo: "#12245c", obrys: "#e9c46a", pas: "#e9c46a", tekst: "#ffffff" },
  makro: { tlo: "#14532d", obrys: "#cfd8dc", pas: "#cfd8dc", tekst: "#ffffff" },
  wojewodzka: { tlo: "#7a1631", obrys: "#ffffff", pas: "#ffffff", tekst: "#ffffff" },
  okregowa: { tlo: "#2f3640", obrys: "#ffffff", pas: "#9aa4b0", tekst: "#ffffff" },
};
export const czyLigaJuniorow = (nazwa: string) => /Juniorów/i.test(nazwa) && !/Puchar/i.test(nazwa);
export function szczebelJun(nazwa: string): SzczebelJun { return /Centralna/i.test(nazwa) ? "centralna" : /Makroregionalna/i.test(nazwa) ? "makro" : /Okręgowa/i.test(nazwa) ? "okregowa" : "wojewodzka"; }
export function kategoriaJun(nazwa: string): "U-17" | "U-19" { return /U-?17|Młodszych|B1/i.test(nazwa) ? "U-17" : "U-19"; }

