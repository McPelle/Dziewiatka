// Światło nieba na ludziach tam, gdzie scena nie ma mapy otoczenia („Słaby”: szczeble bez poświaty). W 4K trzy czwarte światła w cieniu twarzy daje niebo HDRI; bez niego zostawała słaba półkula światła i ostre słońce,
// więc policzek, broda i szyja robiły się brudne, a cień pod nosem twardy (JL1, uwaga gracza). Tu to samo niebo w 9 liczbach na kanał: bez tekstury i bez próbkowania, kilka mnożeń na piksel.
// Tylko ludzie: siatki ze szkieletem i materiały ze znakiem `OSOBA` (włosy, osoby upieczone przy boisku, widzowie z bliska). Murawa, trybuny i bandy na „Słabym” mają własne, dobrane wcześniej barwy i się nie zmieniają.
import * as THREE from "three";
import { SILA_HDRI, type NieboHdri } from "../zasoby/niebaHdri";

/** harmoniki sferyczne (rzędy 0–2, po r, g, b) z map zasoby/niebaHdriDane.ts — scripts/grafika4k/nieboSh.ts */
const NIEBA_SH: Record<NieboHdri, readonly number[]> = {
  dzien: [1.492, 1.612, 1.889, 1.31, 1.356, 1.391, 0.699, 0.734, 0.753, 1.032, 1.094, 1.148, 1.421, 1.452, 1.393, 0.974, 0.99, 0.94, -0.545, -0.554, -0.526, 0.813, 0.84, 0.84, -0.398, -0.378, -0.31],
  pochmurno: [2.334, 2.494, 2.868, 0.852, 0.931, 1.107, 0.626, 0.61, 0.59, 0.368, 0.312, 0.237, 0.16, 0.139, 0.109, 0.269, 0.261, 0.255, 0.054, 0.035, -0.001, 0.322, 0.298, 0.265, 0.142, 0.092, 0.001],
  zmierzch: [4.036, 3.339, 3.795, 0.823, 0.836, 1.239, 2.949, 2.123, 1.757, 1.746, 1.103, 0.657, 0.188, 0.15, 0.139, 0.206, 0.198, 0.263, 1.899, 1.347, 0.94, 2.299, 1.473, 0.916, 1.29, 0.687, 0.172],
  noc: [2.47, 2.713, 3.105, 0.823, 0.928, 1.087, 0.125, 0.333, 0.51, 0.685, 0.79, 0.891, 0.181, 0.231, 0.282, 0.04, 0.107, 0.163, -0.03, -0.042, -0.008, 0.524, 0.59, 0.696, 0.442, 0.41, 0.356],
};
/** Podmiana fragmentów shadera three.js (raz na aplikację): w scenie z sondą światła liczy się ona tylko na ludziach. Scen bez sondy to nie dotyczy. */
{
  const C = THREE.ShaderChunk as unknown as Record<string, string>, k = "irradiance += getLightProbeIrradiance( lightProbe, geometryNormal );", dekl = "\n#ifdef USE_LIGHT_PROBES\n\tvarying float vOsoba;\n\t#define MA_OSOBE\n#endif\n", ton = "gl_FragColor.rgb = toneMapping( gl_FragColor.rgb );";
  if (C.lights_fragment_begin.includes(k) && !C.lights_pars_begin.includes("vOsoba")) {
    C.lights_fragment_begin = C.lights_fragment_begin.replace(k, "if ( vOsoba > 0.5 ) " + k); C.lights_pars_begin = dekl + C.lights_pars_begin; C.skinning_pars_vertex = dekl + C.skinning_pars_vertex;
    // krzywa obrazu jak w 4K (tv/kompozytorTV.film): krzywa ACES z three.js wybielała skórę w słońcu na kredę i robiła ze strojów neon, więc ta sama osoba na „Słabym” wyglądała inaczej
    if (C.tonemapping_fragment.includes(ton) && C.tonemapping_pars_fragment.includes("uniform float toneMappingExposure")) {
      C.tonemapping_pars_fragment += `
float krLudzi( float x ) { const float A = 0.24, B = 0.30, C = 0.10, D = 0.22, E = 0.012, F = 0.30; return ( ( x * ( A * x + C * B ) + D * E ) / ( x * ( A * x + B ) + D * F ) ) - E / F; }
vec3 filmLudzi( vec3 c ) { c = max( c, vec3( 0.0 ) ); float l = max( 1e-4, dot( c, vec3( 0.2126, 0.7152, 0.0722 ) ) ), m = max( c.r, max( c.g, c.b ) ), b = krLudzi( 7.5 ), lp = mix( l, m, 0.35 ), t = krLudzi( lp * 2.0 ) / b;
	vec3 w = mix( c * ( t / lp ), vec3( krLudzi( c.r * 2.0 ), krLudzi( c.g * 2.0 ), krLudzi( c.b * 2.0 ) ) / b, 0.45 ); float n = max( w.r, max( w.g, w.b ) ); if ( n > 1.0 ) w = mix( w / n, vec3( 1.0 ), clamp( ( 1.0 - 1.0 / n ) * 1.4, 0.0, 1.0 ) ); return w; }\n`;
      C.tonemapping_fragment = C.tonemapping_fragment.replace(ton, `
	#ifdef MA_OSOBE
		gl_FragColor.rgb = vOsoba > 0.5 ? filmLudzi( gl_FragColor.rgb * toneMappingExposure ) : toneMapping( gl_FragColor.rgb );
	#else
		${ton}
	#endif`);
    }
    C.skinning_vertex += "\n#ifdef USE_LIGHT_PROBES\n\t#if defined( USE_SKINNING ) || defined( OSOBA )\n\t\tvOsoba = 1.0;\n\t#else\n\t\tvOsoba = 0.0;\n\t#endif\n#endif\n";
  }
}
/** Dokłada do sceny światło nieba dla ludzi. `moc` — jak environmentIntensity przed mnożnikiem HDRI (swiatloMeczu.hdri). */
export function swiatloNiebaLudzi(scena: THREE.Scene, niebo: NieboHdri, moc: number): THREE.LightProbe {
  const v = NIEBA_SH[niebo], sh = new THREE.SphericalHarmonics3().set(Array.from({ length: 9 }, (_, i) => new THREE.Vector3(v[i * 3], v[i * 3 + 1], v[i * 3 + 2]))), s = new THREE.LightProbe(sh, moc * SILA_HDRI); s.name = "nieboLudzi"; scena.add(s); return s;
}
