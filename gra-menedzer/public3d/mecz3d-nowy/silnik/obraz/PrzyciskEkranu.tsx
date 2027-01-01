// Okrągłe przyciski ekranu meczu (pauza, zamknięcie, kamera) w stylu sterowania: pole dotyku 44 px, w bezpiecznej strefie telefonu (poza wycięciem).
import React, { useRef } from "react";
import { useUkladPoziomy } from "../../../../src/ui/mecz3d/PowlokaPozioma";
import { tarczaEkranu, type ZnakEkranu } from "./rysunekSterowania";

export function PrzyciskEkranu({ id, opis, znak, onPress, prawy = false, wlaczony }: { id: string; opis: string; znak: ZnakEkranu; onPress: () => void; /** prawy górny róg zamiast lewego */ prawy?: boolean; /** otwiera panel: czy jest otwarty */ wlaczony?: boolean }) {
  const uk = useUkladPoziomy(), kiedy = useRef(0), zrob = (t: number) => { if (t - kiedy.current < 400) return; kiedy.current = t; onPress(); };
  // `pointerup` — przycisk działa także drugim palcem, gdy kciuk trzyma drążek (telefon nie wysyła wtedy `click`); `click` — klawiatura, czytnik ekranu i mysz
  return <button type="button" data-testid={id} aria-label={opis} aria-expanded={wlaczony} onClick={(e) => zrob(e.timeStamp)} onPointerUp={(e) => { const r = e.currentTarget.getBoundingClientRect(); if (e.pointerType !== "mouse" && e.clientX > r.left - 10 && e.clientX < r.right + 10 && e.clientY > r.top - 10 && e.clientY < r.bottom + 10) zrob(e.timeStamp); }}
    style={{ position: "absolute", ...(prawy ? { right: uk.strefy.r + 8 } : { left: uk.strefy.l + 8 }), top: Math.max(6, uk.strefy.t + 4), width: 44, height: 44, borderRadius: 22, border: 0, background: "none", display: "flex", alignItems: "center", justifyContent: "center", padding: 0, zIndex: 60, touchAction: "manipulation", WebkitTapHighlightColor: "transparent", cursor: "pointer" }}><span style={{ display: "block", pointerEvents: "none" }} dangerouslySetInnerHTML={{ __html: tarczaEkranu(znak, 38, !!wlaczony) }} /></button>;
}
