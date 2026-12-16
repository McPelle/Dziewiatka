// Spójny zestaw ikon interfejsu (studio graficzne, 2026-12): rysowane wektorowo ikony liniowe 24×24 (jedna grubość kreski,
// zaokrąglone końce) zamiast systemowych emoji, które na każdym telefonie wyglądają inaczej i „tanio” w nagłówkach i kafelkach.
// Ikony są własne (proste ścieżki SVG), barwione kolorem motywu (barwy klubu w karierze). Emoji bez odpowiednika zostają emoji.
//   <Ikona nazwa="puchar" />            — po nazwie
//   <IkonaLubEmoji znak="🏆" />         — po emoji (mapa EMOJI → nazwa); brak w mapie → zwykłe emoji
//   <KafelIkony znak="💰" />            — ikona w „pudełku” 3D (kafelki menu, nagłówki)
//   <TekstZIkona tekst="💰 Finanse" />  — wiodące emoji napisu zamienione na ikonę
import type { ReactNode } from "react";
import { Text, View, type TextStyle } from "react-native";
import Svg, { Path } from "react-native-svg";
import { G as GR, K, web } from "./styl";
import { M, akcentA } from "./motyw";

/** okrąg jako ścieżka (łuki) */
const o = (cx: number, cy: number, r: number) => `M${cx - r} ${cy}a${r} ${r} 0 1 0 ${2 * r} 0a${r} ${r} 0 1 0 ${-2 * r} 0`;
/** elipsa jako ścieżka */
const e = (cx: number, cy: number, rx: number, ry: number) => `M${cx - rx} ${cy}a${rx} ${ry} 0 1 0 ${2 * rx} 0a${rx} ${ry} 0 1 0 ${-2 * rx} 0`;

/** Ścieżki ikon (siatka 24×24, kreska). Drugi element (opcjonalny) — części wypełnione półprzezroczyście (głębia). */
export const IKONY: Record<string, [string, string?]> = {
  koszulka: ["M8 3L4 5.5 2.5 10l3 1.2 1-1.7V21h11V9.5l1 1.7 3-1.2L20 5.5 16 3c-.8 1.8-2.2 2.6-4 2.6S8.8 4.8 8 3z", "M8 3L4 5.5 2.5 10l3 1.2 1-1.7V21h11V9.5l1 1.7 3-1.2L20 5.5 16 3c-.8 1.8-2.2 2.6-4 2.6S8.8 4.8 8 3z"],
  puchar: ["M7 4h10v5c0 2.8-2.2 5-5 5s-5-2.2-5-5zM7 6H4v2c0 1.9 1.5 3.2 3.4 3.3M17 6h3v2c0 1.9-1.5 3.2-3.4 3.3M12 14v4M9 18h6v3H9z", "M7 4h10v5c0 2.8-2.2 5-5 5s-5-2.2-5-5z"],
  pilka: [o(12, 12, 9) + "M12 7.5l3.8 2.8-1.4 4.5H9.6l-1.4-4.5zM12 7.5V3M15.8 10.3l4.7-1.3M14.4 14.8L17 19M9.6 14.8L7 19M8.2 10.3L3.5 9", "M12 7.5l3.8 2.8-1.4 4.5H9.6l-1.4-4.5z"],
  stadion: [e(12, 9, 9, 3.6) + "M3 9v5.5c0 2.3 4 4.2 9 4.2s9-1.9 9-4.2V9" + e(12, 9, 5, 1.6) + "M5 5V2.5M19 5V2.5", e(12, 9, 5, 1.6)],
  monety: [e(9, 7, 6, 2.4) + "M3 7v4c0 1.3 2.7 2.4 6 2.4M3 11v4c0 1.3 2.7 2.4 6 2.4" + e(15, 13, 6, 2.4) + "M9 13v4c0 1.3 2.7 2.4 6 2.4s6-1.1 6-2.4v-4", e(15, 13, 6, 2.4)],
  sluchawki: ["M4 15v-3a8 8 0 0116 0v3M4 14h3v6H5.5A1.5 1.5 0 014 18.5zM20 14h-3v6h1.5a1.5 1.5 0 001.5-1.5z", "M4 14h3v6H5.5A1.5 1.5 0 014 18.5zM20 14h-3v6h1.5a1.5 1.5 0 001.5-1.5z"],
  transfer: ["M4 8h14M14 4l4 4-4 4M20 16H6M10 12l-4 4 4 4"],
  umowa: ["M6 3h8l4 4v14H6zM14 3v4h4M9 11h6M9 14h4M8.5 18.5c1-1.2 2-1.2 2.6 0s1.6 1 2.4-.2 1.6-1 2.5.2", "M6 3h8l4 4v14H6z"],
  torba: ["M5 8h14l-1 13H6zM9 8V6.5a3 3 0 016 0V8", "M5 8h14l-1 13H6z"],
  karty: ["M9 4.5h9a1 1 0 011 1V19a1 1 0 01-1 1H9a1 1 0 01-1-1V5.5a1 1 0 011-1zM8 7.2l-3 .9a1 1 0 00-.7 1.2l2.9 10.2M13.5 9.5l.9 1.8 2 .3-1.5 1.4.4 2-1.8-1-1.8 1 .4-2-1.5-1.4 2-.3z", "M9 4.5h9a1 1 0 011 1V19a1 1 0 01-1 1H9a1 1 0 01-1-1V5.5a1 1 0 011-1z"],
  ksiazka: ["M4 5c2.5-1 5.5-1 8 .5C14.5 4 17.5 4 20 5v14c-2.5-1-5.5-1-8 .5-2.5-1.5-5.5-1.5-8-.5zM12 5.5v14", "M12 5.5C14.5 4 17.5 4 20 5v14c-2.5-1-5.5-1-8 .5z"],
  muzeum: ["M3 9l9-5 9 5zM5.5 9v8M10 9v8M14 9v8M18.5 9v8M4 17h16M3 20h18", "M3 9l9-5 9 5z"],
  aparat: ["M4 7.5h3.5L9 5h6l1.5 2.5H20a1 1 0 011 1V18a1 1 0 01-1 1H4a1 1 0 01-1-1V8.5a1 1 0 011-1z" + o(12, 13, 3.5), o(12, 13, 3.5)],
  wykres: ["M4 4v16h16M7 15l4-4 3 2.5L20 7M16 7h4v4"],
  slupki: ["M5 20v-7M10 20V6M15 20v-9M20 20v-5M3 20h19", "M8.5 20V6h3v14zM3.5 20v-7h3v7z"],
  globus: [o(12, 12, 9) + "M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18M5 7.5h14M5 16.5h14"],
  ksiazki: ["M4 4h4v16H4zM9 4h4v16H9zM14.5 5l3.8-1L21 19l-3.8 1zM4 8h4M9 8h4M4 16h4M9 16h4", "M4 4h4v16H4z"],
  czapka: ["M2 9l10-5 10 5-10 5zM6 11v5c2 2 10 2 12 0v-5M22 9v5", "M2 9l10-5 10 5-10 5z"],
  teczka: ["M4 8h16v11H4zM9 8V5.5h6V8M4 13h16M11 13v2h2v-2", "M4 8h16v11H4z"],
  pacholek: ["M10 4h4l4.5 15h-13zM8 12.5h8M9.2 8.5h5.6M3 19.5h18", "M8 12.5h8l-.75-4h-6.5z"],
  stoper: [o(12, 13.5, 7) + "M12 13.5l3-3M10 3h4M12 3v3.5M18.5 7l1.3-1.3", o(12, 13.5, 7)],
  tarczaPlus: ["M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6zM12 8.5v6.5M8.75 11.75h6.5", "M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z"],
  tarcza: ["M12 3l7 3v5c0 4.5-3 8-7 10-4-2-7-5.5-7-10V6z", "M12 3l7 3v5c0 4.5-3 8-7 10z"],
  klodka: ["M6 11h12v9H6zM8.5 11V8a3.5 3.5 0 017 0v3M12 14.5v2", "M6 11h12v9H6z"],
  dymek: ["M4 5h16v11H10l-4 4v-4H4zM8 9.5h8M8 12.5h5", "M4 5h16v11H10l-4 4v-4H4z"],
  cel: [o(12, 12, 9) + o(12, 12, 5.5) + o(12, 12, 2), o(12, 12, 2)],
  kalendarz: ["M4 6h16v14H4zM4 10h16M8 3v5M16 3v5M8 14h2M14 14h2M8 17h2", "M4 6h16v4H4z"],
  osoby: [o(9, 8, 3) + "M3.5 19c0-3.5 2.5-5.5 5.5-5.5s5.5 2 5.5 5.5" + o(16.5, 9, 2.4) + "M15.6 13.6c3-.2 4.9 1.9 4.9 4.9", o(9, 8, 3)],
  osoba: [o(12, 8, 4) + "M4.5 21c0-4.5 3.3-7 7.5-7s7.5 2.5 7.5 7", o(12, 8, 4)],
  zarowka: ["M9 18h6M10 21h4M12 3a6 6 0 00-6 6c0 2.4 1.4 3.9 2.5 5 .5.6.5 1.2.5 2h6c0-.8 0-1.4.5-2 1.1-1.1 2.5-2.6 2.5-5a6 6 0 00-6-6z", "M12 3a6 6 0 00-6 6c0 2.4 1.4 3.9 2.5 5 .5.6.5 1.2.5 2h6c0-.8 0-1.4.5-2 1.1-1.1 2.5-2.6 2.5-5a6 6 0 00-6-6z"],
  dokument: ["M6 3h8l4 4v14H6zM14 3v4h4M9 11h6M9 14h6M9 17h4", "M6 3h8l4 4v14H6z"],
  pinezka: ["M12 21v-7M8 4h8l-1 6 3 3H6l3-3z", "M8 4h8l-1 6 3 3H6l3-3z"],
  ekierka: ["M4 20V4l16 16zM4 14l2 0M4 10h1.5M8 20v-2M12 20v-1.5M8 16l-1 0", "M4 20V4l16 16z"],
  kompas: [o(12, 12, 9) + "M15.5 8.5l-2 5-5 2 2-5z", "M15.5 8.5l-2 5-5 2 2-5z"],
  robot: ["M6 8h12v10H6zM12 4.5V8" + o(12, 4, 0.6) + "M9.5 12v1.5M14.5 12v1.5M9.5 16h5M4 11.5v3M20 11.5v3", "M6 8h12v10H6z"],
  megafon: ["M4 10v4h3l8 4V6l-8 4zM18 9c1.2 1.5 1.2 4.5 0 6M7 14l1 5h2.5l-1-4", "M4 10v4h3l8 4V6l-8 4z"],
  radar: ["M12 3l8 4.5v9L12 21l-8-4.5v-9zM12 7.5l4 2.3v4.5l-4 2.2-4-2.2V9.8zM12 3v4.5M20 7.5l-4 2.3M20 16.5l-4-2.2M12 21v-4.5M4 16.5l4-2.2M4 7.5l4 2.3", "M12 7.5l4 2.3v4.5l-4 2.2-4-2.2V9.8z"],
  odswiez: ["M19.5 9A8 8 0 005.6 7.2L4 9M4 4.5V9h4.5M4.5 15a8 8 0 0013.9 1.8L20 15M20 19.5V15h-4.5"],
  hantel: ["M3 10v4M6 7.5v9M18 7.5v9M21 10v4M6 12h12", "M4.5 7.5h3v9h-3zM16.5 7.5h3v9h-3z"],
  bilet: ["M3 7h18v3a2 2 0 000 4v3H3v-3a2 2 0 000-4zM14.5 7v2M14.5 11v2M14.5 15v2", "M3 7h18v3a2 2 0 000 4v3H3v-3a2 2 0 000-4z"],
  copyright: [o(12, 12, 9) + "M14.5 9.5c-1.5-1.5-5.5-1-5.5 2.5s4 4 5.5 2.5"],
  krzyz: ["M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z", "M10 4h4v6h6v4h-6v6h-4v-6H4v-4h6z"],
  zamknij: ["M6.5 6.5l11 11M17.5 6.5l-11 11"], // ✕ zamknięcia okien — wektor, nie znak czcionki (na części Androidów ✕ nie miał glifu)
  lupa: [o(10.5, 10.5, 6.5) + "M15.3 15.3L20.5 20.5", o(10.5, 10.5, 6.5)],
  wGore: ["M12 19.5V5M6 11l6-6 6 6", "M6 11l6-6 6 6z"],
  gwiazda: ["M12 3.5l2.6 5.4 5.9.7-4.4 4 1.2 5.9L12 16.6l-5.3 2.9 1.2-5.9-4.4-4 5.9-.7z", "M12 3.5l2.6 5.4 5.9.7-4.4 4 1.2 5.9L12 16.6l-5.3 2.9 1.2-5.9-4.4-4 5.9-.7z"],
  gazeta: ["M4 5h13v14H6a2 2 0 01-2-2zM17 9h3v8a2 2 0 01-2 2M7 8h7M7 11.5h7M7 15h4", "M7 8h7v0"],
  schowek: ["M8.5 3.5h7v3h-7zM8 5H5v16h14V5h-3M8 11h8M8 14.5h8M8 18h5", "M8.5 3.5h7v3h-7z"],
  zebatka: [o(12, 12, 3) + "M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3L7 7M17 17l1.7 1.7M5.3 18.7L7 17M17 7l1.7-1.7" + o(12, 12, 6.8), o(12, 12, 3)],
  mapa: ["M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2zM9 4v14M15 6v14", "M9 4l6 2v14l-6-2z"],
  mikrofon: ["M9 4a3 3 0 016 0v7a3 3 0 01-6 0zM6 11a6 6 0 0012 0M12 17v4M9 21h6", "M9 4a3 3 0 016 0v7a3 3 0 01-6 0z"],
  ostrzezenie: ["M12 3.5L21.5 20h-19zM12 9.5v5M12 17.2v.3", "M12 3.5L21.5 20h-19z"],
  zaznacz: ["M5 12.5l4.5 4.5L19 7"],
  dom: ["M3.5 11L12 4l8.5 7M6 9.5V20h12V9.5M10 20v-5h4v5", "M10 20v-5h4v5z"],
  dyskietka: ["M5 4h11l3 3v13H5zM8 4v5h7V4M8 20v-6h8v6", "M8 14h8v6H8z"],
  blyskawica: ["M13 2.5L5 13.5h6l-1 8 8-11h-6z", "M13 2.5L5 13.5h6l-1 8 8-11h-6z"],
  medal: ["M8 3l4 6 4-6M6 3h4M14 3h4" + o(12, 15, 5.5) + "M12 12.3l.9 1.8 2 .3-1.4 1.4.3 2-1.8-.9-1.8.9.3-2-1.4-1.4 2-.3z", o(12, 15, 5.5)],
  flaga: ["M5 21V4M5 4.5c3-1.5 5 1.5 8 0s4-1 6 0v8c-2-1-3-1.5-6 0s-5-1.5-8 0", "M5 4.5c3-1.5 5 1.5 8 0s4-1 6 0v8c-2-1-3-1.5-6 0s-5-1.5-8 0z"],
  serce: ["M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0112 7.3 4.3 4.3 0 0119.5 10c0 5.4-7.5 10-7.5 10z", "M12 20s-7.5-4.6-7.5-10A4.3 4.3 0 0112 7.3 4.3 4.3 0 0119.5 10c0 5.4-7.5 10-7.5 10z"],
  ogien: ["M12 21c-3.6 0-6-2.4-6-5.6 0-3.7 3.3-5.3 3.6-9.4 2.6 1.6 3.4 3.8 3.4 5.4 1-.7 1.6-1.9 1.7-3.2 1.9 1.8 3.3 4.3 3.3 7.2 0 3.2-2.4 5.6-6 5.6z", "M12 21c-1.8 0-3-1.2-3-2.8 0-1.9 1.6-2.6 1.8-4.7 1.3.8 1.7 1.9 1.7 2.7.5-.4.8-1 .9-1.6 1 .9 1.6 2.2 1.6 3.6 0 1.6-1.2 2.8-3 2.8z"],
  szpital: ["M4 20V7h16v13M2.5 20h19M10 10.5h4M12 8.5v4M9 20v-4h6v4", "M4 7h16v13H4z"],
  gwizdek: ["M3 12a5 5 0 005 5h1.5l9-6.5L21 9l-1-2-4.5 1.5H8a5 5 0 00-5 3.5z" + o(8, 12.2, 1.6), o(8, 12.2, 1.6)],
  rekawica: ["M7 21v-4L4.5 12V7.5a1.5 1.5 0 013 0V11M7.5 9V4.5a1.5 1.5 0 013 0V10M10.5 9.5V3.5a1.5 1.5 0 013 0V10M13.5 9.5v-5a1.5 1.5 0 013 0v6M16.5 10.5l1.2-1.4a1.5 1.5 0 012.3 1.9L16 17v4z", "M7 17h9v4H7z"],
  zegar: [o(12, 12, 9) + "M12 7v5l3 2"],
  autobus: ["M5 4h14v13H5zM5 11h14M7.5 17v2.5M16.5 17v2.5M8 14.2h.5M15.5 14.2h.5", "M5 4h14v7H5z"],
  // budowa ciała (engine/budowa.ts): miarka wzrostu z sylwetką, waga łazienkowa, sylwetka (typ budowy)
  wzrost: ["M17 3v18M15 3h4M15 21h4M17 7h2M17 11h2M17 15h2" + o(8.5, 5, 2) + "M8.5 8v6.5M5 10.5l3.5-1.5 3.5 1.5M8.5 14.5L6.5 21M8.5 14.5l2 6.5", o(8.5, 5, 2)],
  waga: ["M4 6h16a1 1 0 011 1v12a1 1 0 01-1 1H4a1 1 0 01-1-1V7a1 1 0 011-1zM7.5 12a4.5 4.5 0 019 0M12 12l2-2.5M9 16.5h6", "M7.5 12a4.5 4.5 0 019 0z"],
  sylwetka: [o(12, 4.5, 2.2) + "M8 9h8l1 6h-2l-.5 6.5h-5L9 15H7z", "M8 9h8l1 6h-2l-.5 6.5h-5L9 15H7z"],
  // #69 etap 5 — ikony elementów sterujących, które dotąd były emoji (odtwarzacz, filtry, rozmowy, sklep, kontrakty)
  tv: ["M3 7h18v12H3zM8 3l4 4 4-4M7 22h10", "M3 7h18v12H3z"],
  drzwi: ["M6 21V3h12v18M3 21h18M14.5 12.5v.5", "M6 3h12v18H6z"],
  plus: [o(12, 12, 9) + "M12 7.5v9M7.5 12h9", o(12, 12, 9)],
  magnes: ["M5 4h4v8a3 3 0 006 0V4h4v8a7 7 0 01-14 0zM5 8h4M15 8h4", "M5 4h4v4H5zM15 4h4v4h-4z"],
  korona: ["M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z", "M3 8l4.5 4L12 5l4.5 7L21 8l-2 11H5z"],
  odtworz: ["M8 5.5v13l10.5-6.5z", "M8 5.5v13l10.5-6.5z"],
  pauza: ["M7 5h3.5v14H7zM13.5 5H17v14h-3.5z", "M7 5h3.5v14H7zM13.5 5H17v14h-3.5z"],
  poprzedni: ["M6 5v14M18 5.5v13L8.5 12z", "M18 5.5v13L8.5 12z"],
  nastepny: ["M18 5v14M6 5.5v13l9.5-6.5z", "M6 5.5v13l9.5-6.5z"],
  losowo: ["M3 7h3.5c4.5 0 6.5 10 11 10H21M3 17h3.5c1.6 0 2.8-1.2 3.9-2.8M13.6 9.8C14.7 8.2 15.9 7 17.5 7H21M18.5 4.5L21 7l-2.5 2.5M18.5 14.5L21 17l-2.5 2.5"],
  glosnik: ["M4 9.5h3.5L12 5.5v13l-4.5-4H4zM15.5 9a4 4 0 010 6M18 6.5a7.5 7.5 0 010 11", "M4 9.5h3.5L12 5.5v13l-4.5-4H4z"],
  slonce: [o(12, 12, 4) + "M12 2.5V5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3L7 7M17 17l1.7 1.7M5.3 18.7L7 17M17 7l1.7-1.7", o(12, 12, 4)],
  sniezka: ["M12 3v18M4.2 7.5l15.6 9M4.2 16.5l15.6-9M9.5 4.5L12 6.5l2.5-2M9.5 19.5l2.5-2 2.5 2M3.8 10.3l3.1-.6-1-3M20.2 13.7l-3.1.6 1 3M3.8 13.7l3.1.6-1 3M20.2 10.3l-3.1-.6 1-3"],
  kostka: ["M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1z" + o(8.5, 8.5, 0.9) + o(15.5, 15.5, 0.9) + o(12, 12, 0.9) + o(15.5, 8.5, 0.9) + o(8.5, 15.5, 0.9), "M5 4h14a1 1 0 011 1v14a1 1 0 01-1 1H5a1 1 0 01-1-1V5a1 1 0 011-1z"],
  pobierz: ["M12 4v11M7.5 10.5L12 15l4.5-4.5M4 19.5h16"],
  wyslij: ["M12 15V4M7.5 8.5L12 4l4.5 4.5M4 14v5.5h16V14"],
  olowek: ["M4 20l1-4.5L16 4.5l3.5 3.5-11 11zM14 7l3.5 3.5", "M4 20l1-4.5L16 4.5l3.5 3.5-11 11z"],
  telefon: ["M6.5 3.5l3 .5 1.5 4-2 1.5c1 2.4 2.6 4 5 5l1.5-2 4 1.5.5 3c-.2 1.2-1.3 2-2.5 2C10.5 19 5 13.5 4.5 6c0-1.2.8-2.3 2-2.5z", "M6.5 3.5l3 .5 1.5 4-2 1.5c1 2.4 2.6 4 5 5l1.5-2 4 1.5.5 3c-.2 1.2-1.3 2-2.5 2C10.5 19 5 13.5 4.5 6c0-1.2.8-2.3 2-2.5z"],
  ucho: ["M7 9.5a5 5 0 0110 0c0 3-2.5 4-3 6.5-.4 2-1.6 3.5-3.5 3.5-1.6 0-2.8-1-3-2.5M10 10a2 2 0 014 0c0 1.2-1 1.6-1.5 2.5"],
  kosz: ["M3 10h18l-2 10H5zM7 10l3-6M17 10l-3-6M9 13.5V17M12 13.5V17M15 13.5V17", "M3 10h18l-2 10H5z"],
  etykieta: ["M3.5 12.5V4h8.5l8.5 8.5-8 8z" + o(8, 8.5, 1.5), "M3.5 12.5V4h8.5l8.5 8.5-8 8z"],
  nozyczki: [o(6.5, 7, 2.5) + o(6.5, 17, 2.5) + "M8.7 8.3L20 17M8.7 15.7L20 7"],
  zakaz: [o(12, 12, 8.5) + "M6 6l12 12"],
  tort: ["M4 20h16M5 20v-6.5h14V20M5 16c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 4.5 0M12 13.5V9.5M12 7c-.9-.9-.9-2 0-3 .9 1 .9 2.1 0 3z", "M5 13.5h14V20H5z"],
  bramka: ["M3 19V6h18v13M3 6l3 4h12l3-4M6 10v9M18 10v9M9 10v9M12 10v9M15 10v9M6 13h12M6 16h12"],
  paleta: ["M12 3a9 9 0 000 18c1.2 0 1.8-.8 1.8-1.7 0-1.4-1.2-1.6-1.2-2.8 0-.9.7-1.5 1.6-1.5H17a4 4 0 004-4c0-4.4-4-8-9-8z" + o(7.5, 11, 1.2) + o(10, 7, 1.2) + o(15, 7.5, 1.2), "M12 3a9 9 0 000 18c1.2 0 1.8-.8 1.8-1.7 0-1.4-1.2-1.6-1.2-2.8 0-.9.7-1.5 1.6-1.5H17a4 4 0 004-4c0-4.4-4-8-9-8z"],
  // archetypy kreatora klubu (16.12): wieś, miasto, ambitny projekt, klub robotniczy, kibice, DNA
  klosy: ["M12 21V6M12 6c-1.4-1-1.4-2.8 0-4 1.4 1.2 1.4 3 0 4zM12 10.5c-2.2 0-3.8-1.4-4-3.5 2.2 0 3.8 1.4 4 3.5zM12 10.5c2.2 0 3.8-1.4 4-3.5-2.2 0-3.8 1.4-4 3.5zM12 14.5c-2.2 0-3.8-1.4-4-3.5 2.2 0 3.8 1.4 4 3.5zM12 14.5c2.2 0 3.8-1.4 4-3.5-2.2 0-3.8 1.4-4 3.5zM12 18.5c-2.2 0-3.8-1.4-4-3.5 2.2 0 3.8 1.4 4 3.5zM12 18.5c2.2 0 3.8-1.4 4-3.5-2.2 0-3.8 1.4-4 3.5z", "M12 10.5c-2.2 0-3.8-1.4-4-3.5 2.2 0 3.8 1.4 4 3.5zM12 14.5c2.2 0 3.8-1.4 4-3.5-2.2 0-3.8 1.4-4 3.5zM12 18.5c-2.2 0-3.8-1.4-4-3.5 2.2 0 3.8 1.4 4 3.5z"],
  miasto: ["M2.5 21h19M4 21v-9h5v9M9 21V4h6v17M15 21v-7h5v7M11 7h2M11 10h2M11 13h2M11 16h2M6 15h1M6 18h1M17 17h1", "M9 21V4h6v17z"],
  rakieta: ["M12 2.5c3.2 2.2 4.7 6 4.1 10.5L14.5 16h-5l-1.6-3C7.3 8.5 8.8 4.7 12 2.5zM12 8a1.7 1.7 0 100 3.4A1.7 1.7 0 0012 8zM8 12.5L5 15v4l3.5-2.2M16 12.5l3 2.5v4l-3.5-2.2M10.5 18.5L12 21.5l1.5-3", "M12 2.5c3.2 2.2 4.7 6 4.1 10.5L14.5 16h-5l-1.6-3C7.3 8.5 8.8 4.7 12 2.5z"],
  mlot: ["M5 20.5l8.3-8.3M10.2 7.1L14 3.3l5.3 5.3-3.8 3.8zM14 3.3l1.5-1M19.3 8.6l1-1.5", "M10.2 7.1L14 3.3l5.3 5.3-3.8 3.8z"],
  szalik: ["M3 15.5L15.5 3 19 6.5 6.5 19zM6.2 12.3l3.5 3.5M9.3 9.2l3.5 3.5M12.4 6.1l3.5 3.5M3 15.5l-1.2 1.2M4.2 16.7L3 17.9M5.3 17.8l-1.2 1.2M15.5 3l1.2-1.2M17.8 5.3l1.2-1.2M19 6.5l1.2-1.2", "M6.2 12.3l3.5 3.5-3.2 3.2L3 15.5zM12.4 6.1l3.5 3.5 3.1-3.1L15.5 3z"],
  dna: ["M7 2.5c0 4.7 10 4.7 10 9.5s-10 4.8-10 9.5M17 2.5c0 4.7-10 4.7-10 9.5s10 4.8 10 9.5M8.3 5.5h7.4M9.8 9h4.4M9.8 15h4.4M8.3 18.5h7.4"],
};

/** Emoji używane w interfejsie → ikona wektorowa (wariant z „️” jest normalizowany). */
export const EMOJI: Record<string, keyof typeof IKONY> = {
  "👕": "koszulka", "🎽": "koszulka", "🏆": "puchar", "🥇": "medal", "🏅": "medal", "🎖": "medal", "⚽": "pilka", "🏟": "stadion", "💰": "monety", "💵": "monety", "💸": "monety", "🪙": "monety",
  "🎧": "sluchawki", "🎵": "sluchawki", "🔄": "transfer", "🔁": "odswiez", "↔": "transfer", "🤝": "umowa", "✍": "umowa", "📝": "umowa", "🛍": "torba", "🛒": "torba", "🃏": "karty",
  "📖": "ksiazka", "📔": "ksiazka", "🏛": "muzeum", "📸": "aparat", "📷": "aparat", "📈": "wykres", "📊": "slupki", "🌍": "globus", "🌐": "globus", "📚": "ksiazki",
  "🎓": "czapka", "🧰": "teczka", "💼": "teczka", "🏃": "pacholek", "⏱": "stoper", "⏲": "stoper", "🛡": "tarcza", "🏗": "tarczaPlus", "🔒": "klodka", "🔐": "klodka", "💬": "dymek", "🗨": "dymek",
  "🎯": "cel", "📅": "kalendarz", "🗓": "kalendarz", "📆": "kalendarz", "👥": "osoby", "👤": "osoba", "🧑": "osoba", "👔": "osoba", "💡": "zarowka", "📄": "dokument", "🧾": "dokument", "📃": "dokument",
  "📌": "pinezka", "📍": "pinezka", "📐": "ekierka", "🧭": "kompas", "🤖": "robot", "🗣": "megafon", "📣": "megafon", "📢": "megafon", "🕸": "radar", "🏋": "hantel", "💪": "hantel",
  "🎟": "bilet", "🎫": "bilet", "©": "copyright", "🚑": "krzyz", "🩺": "krzyz", "🔍": "lupa", "🔎": "lupa", "⭐": "gwiazda", "🌟": "gwiazda", "📰": "gazeta", "🗞": "gazeta",
  "📋": "schowek", "⚙": "zebatka", "🛠": "zebatka", "🗺": "mapa", "🎙": "mikrofon", "🎤": "mikrofon", "⚠": "ostrzezenie", "✅": "zaznacz", "✔": "zaznacz", "🏠": "dom", "🏡": "dom",
  "💾": "dyskietka", "⚡": "blyskawica", "🚩": "flaga", "🏁": "flaga", "🇵🇱": "flaga", "❤": "serce", "🔥": "ogien", "🏥": "szpital", "🧤": "rekawica", "🕐": "zegar", "⏰": "zegar", "🚌": "autobus", "📏": "wzrost", "⚖": "waga",
  // #69 etap 5
  "👑": "korona", "▶": "odtworz", "⏸": "pauza", "⏮": "poprzedni", "⏭": "nastepny", "🔀": "losowo", "🔊": "glosnik", "🔉": "glosnik", "🔈": "glosnik", "☀": "slonce", "🌞": "slonce",
  "❄": "sniezka", "🎲": "kostka", "⬇": "pobierz", "📥": "pobierz", "📤": "wyslij", "✏": "olowek", "✎": "olowek", "🖊": "olowek", "📞": "telefon", "☎": "telefon",
  "👂": "ucho", "🧺": "kosz", "🏷": "etykieta", "🆓": "etykieta", "✂": "nozyczki", "🚫": "zakaz", "⛔": "zakaz", "🎂": "tort", "🥅": "bramka", "🎨": "paleta", "⏳": "zegar", "📺": "tv", "🚪": "drzwi", "➕": "plus", "🧲": "magnes", "⬆": "wGore", "🎥": "aparat", "📑": "dokument", "👏": "gwiazda", "✓": "zaznacz", "📭": "gazeta", "🔇": "zakaz", "⌛": "zegar", "📒": "ksiazka", "🧬": "dna", "🌾": "klosy", "🏙": "miasto", "🌆": "miasto", "🚀": "rakieta", "⚒": "mlot", "🔨": "mlot", "🧣": "szalik", "🎚": "zebatka", "🏢": "dom",
};

const norm = (z: string) => z.replace(/[︎️]/g, "").trim();
/** Nazwa ikony dla emoji (albo undefined). */
export function ikonaDla(znak: string | undefined | null): keyof typeof IKONY | undefined {
  if (!znak) return undefined;
  return EMOJI[norm(znak)];
}

/** Ikona wektorowa: kreska w kolorze `kolor` (domyślnie akcent motywu), płaszczyzny półprzezroczyste dla głębi. */
export function Ikona({ nazwa, rozmiar = 20, kolor = M.akcent, grubosc = 1.8, wypelnienie = 0.18 }: { nazwa: keyof typeof IKONY | string; rozmiar?: number; kolor?: string; grubosc?: number; wypelnienie?: number }) {
  const d = IKONY[nazwa];
  if (!d) return null;
  return (
    <Svg width={rozmiar} height={rozmiar} viewBox="0 0 24 24">
      {d[1] && wypelnienie > 0 ? <Path d={d[1]} fill={kolor} opacity={wypelnienie} /> : null}
      <Path d={d[0]} stroke={kolor} strokeWidth={grubosc} strokeLinecap="round" strokeLinejoin="round" fill="none" />
    </Svg>
  );
}

/** Ikona dla emoji; gdy emoji nie ma odpowiednika — samo emoji (bez zmian w wyglądzie). */
export function IkonaLubEmoji({ znak, rozmiar = 18, kolor }: { znak: string; rozmiar?: number; kolor?: string }) {
  const n = ikonaDla(znak);
  if (n) return <Ikona nazwa={n} rozmiar={rozmiar} kolor={kolor} />;
  return <Text style={{ fontSize: rozmiar * 0.88 }}>{znak}</Text>;
}

/** Ikona w „pudełku” 3D: ciemny gradient, światło na krawędzi i poświata w kolorze akcentu (kafelki menu). */
export function KafelIkony({ znak, nazwa, rozmiar = 42, kolor = M.akcent }: { znak?: string; nazwa?: string; rozmiar?: number; kolor?: string }) {
  const n = nazwa ?? ikonaDla(znak);
  return (
    <View style={{ width: rozmiar, height: rozmiar, borderRadius: rozmiar * 0.29, backgroundColor: K.karta2, borderWidth: 1, borderColor: K.liniaMocna, alignItems: "center", justifyContent: "center",
      ...web({ backgroundImage: `radial-gradient(120% 90% at 30% 15%, ${akcentA(0.22)} 0%, rgba(255,255,255,0.02) 55%), ${GR.ciemny}`, boxShadow: `0 3px 0 rgba(0,0,0,0.5), inset 0 1px 0 rgba(255,255,255,0.18), 0 0 14px ${akcentA(0.16)}` }) }}>
      {n ? <Ikona nazwa={n} rozmiar={rozmiar * 0.56} kolor={kolor} /> : <Text style={{ fontSize: rozmiar * 0.52 }}>{znak}</Text>}
    </View>
  );
}

const WIODACE = /^((?:[\u{1F1E6}-\u{1F1FF}]{2})|[\p{Extended_Pictographic}©®↔✔✓][️︎‍\p{Extended_Pictographic}]*)\s*/u; // także flagi (para liter regionalnych)
/** Rozdziela wiodące emoji napisu: ["💰", "Finanse"]; bez emoji → [null, tekst]. */
export function rozdzielEmoji(t: string): [string | null, string] {
  const m = WIODACE.exec(t);
  return m ? [m[1], t.slice(m[0].length)] : [null, t];
}

/** Napis z wiodącym emoji zamienionym na ikonę wektorową (gdy jest w mapie); inaczej zwykły napis. */
export function TekstZIkona({ tekst, styl, kolorIkony, rozmiarIkony, prawy, linie }: { tekst: string; styl?: TextStyle | TextStyle[]; kolorIkony?: string; rozmiarIkony?: number; prawy?: ReactNode; linie?: number }) {
  const [em, reszta] = rozdzielEmoji(tekst);
  const n = ikonaDla(em);
  if (!n) return <Text style={styl} numberOfLines={linie}>{tekst}{prawy}</Text>;
  const fs = (Array.isArray(styl) ? Object.assign({}, ...styl) : styl ?? {}).fontSize ?? 15;
  return (
    <View style={{ flexDirection: "row", alignItems: "center", gap: 7, flexShrink: 1 }}>
      <Ikona nazwa={n} rozmiar={rozmiarIkony ?? Math.round(fs * 1.15)} kolor={kolorIkony} />
      <Text style={[styl as TextStyle, { flexShrink: 1 }]} numberOfLines={linie}>{reszta}{prawy}</Text>
    </View>
  );
}
