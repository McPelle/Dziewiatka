// Lekkie ustawienia grafiki bez three.js — te same reguły co w src/ui/three/Stadion3DWidok.tsx (grafika3D, lekkaGrafika, jestIOS).
// Ekrany ładowane na starcie biorą je stąd, żeby nie wciągać silnika 3D do paczki startowej.
// UWAGA: zmieniając reguły w Stadion3DWidok.tsx, zmień je też tutaj (albo niech Stadion3DWidok importuje je z tego pliku).
export const jestIOS = () => typeof navigator !== "undefined" && (/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && (navigator as any).maxTouchPoints > 1));
export const lekkaGrafika = () => { if (typeof window === "undefined") return false; const v = window.localStorage?.getItem("dz_lekka"); return v === "1" || (v === null && jestIOS()); };
export const grafika3D = () => typeof window !== "undefined" && !!window.WebGLRenderingContext && window.localStorage?.getItem("dz_3d") !== "0";
