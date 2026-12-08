// Obrazy 3D — odcisk kodu nadruków (obraz3d/odcisk.ts) znany BEZ wczytywania kawałka 3D: zapamiętany w localStorage po
// ostatnim wczytaniu. Klucze obrazów z IndexedDB trafiają od razu po starcie gry; gdy po wczytaniu kawałka odcisk okaże się
// inny (nowe wydanie ze zmienionymi nadrukami), stare obrazy przestają pasować i renderują się od nowa.
const LS = "dz_obraz3d_odcisk";
let odcisk = (() => { try { return localStorage.getItem(LS) ?? ""; } catch { return ""; } })();
export const odciskZnany = () => odcisk;
export function ustalOdcisk(o: string) { if (o === odcisk) return; odcisk = o; try { localStorage.setItem(LS, o); } catch { /* */ } }
