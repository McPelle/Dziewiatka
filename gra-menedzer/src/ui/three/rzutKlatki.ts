// 2.3.0 UBIÓR: nadruk koszulki (herb, znak producenta, sponsor, numer, pasy) przypięty do klatki piersiowej. Rzut projektu bierze pozycję spoczynkową siatki — z rękami w bok — a gdy ręce opadają,
// obojczyk i ramię ciągną materiał obok znaku o 7–11 mm nierówno: herb i znak się wyginały, a brzeg pasa przy kołnierzu miał schodek. Tu rzut dostaje położenie punktu względem kości klatki
// w bieżącej pozie, więc znaki są proste przy każdym ułożeniu rąk; ku rękawom i pod klatką płynnie wraca rzut spoczynkowy. Bez tekstur i atrybutów, liczy karta graficzna.
/** Numer kości klatki (spine_03) w szkielecie piłkarza — pilnuje go test (scripts/ubior/test_rzutKlatki.ts). */
export const KOSC_KLATKI = 4;
/** Zakres: pełny do |x| = 0,14 m, znika do 0,2 m (szew rękawa) i od 1,38 w dół do 1,28 m. */
export const ZAKRES_RZUTU = { x0: 0.14, x1: 0.2, y0: 1.28, y1: 1.38 } as const;
/** Deklaracja w części wspólnej obu shaderów. */
export const RZUT_KLATKI_VAR = "varying vec3 vRzM;";
/** Po `#include <skinning_vertex>` (macierze kości z `skinbase_vertex`). */
export const RZUT_KLATKI_VERT = `
vRzM = position;
#ifdef USE_SKINNING
{ float mR = (1.0 - smoothstep(${ZAKRES_RZUTU.x0}, ${ZAKRES_RZUTU.x1.toFixed(2)}, abs(position.x))) * smoothstep(${ZAKRES_RZUTU.y0}, ${ZAKRES_RZUTU.y1}, position.y);
  if (mR > 0.0) { mat4 kR = getBoneMatrix(${KOSC_KLATKI}.0); vec4 b0 = bindMatrix * vec4(position, 1.0), b1 = (boneMatX * b0) * skinWeight.x + (boneMatY * b0) * skinWeight.y + (boneMatZ * b0) * skinWeight.z + (boneMatW * b0) * skinWeight.w;
    vec3 q = inverse(mat3(kR)) * (b1.xyz - kR[3].xyz); /* wzrost i szerokość osoby skalują osie osobno, więc macierz nie jest samym obrotem */ vRzM.xy += (q - b0.xyz).xy * mR; /* macierz wiązania jest jednostkowa (pilnuje test) */ } }
#endif`;
