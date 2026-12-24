// P58 (2.1.20): rozwój a minuty — wskaźnik z silnika (rownowaga/rozwoj: mnoznikMinut), obie kariery.
import { Text } from "react-native";
import type { StanGry, Zawodnik } from "../../engine/types";
import { wskaznikRozwojuMinut } from "../../engine/rownowaga/rozwoj";
import { Sekcja, SiatkaKafli } from "../komponenty";
import { st } from "../styl";

const x = (v: number) => `×${v.toFixed(2).replace(".", ",")}`;
export function RozwojMinuty({ s, z, styl }: { s: StanGry; z: Zawodnik; styl?: object }) {
  const w = wskaznikRozwojuMinut(s, z);
  return (
    <Sekcja tytul="Rozwój a minuty" ikona="⏳" styl={styl}>
      {w.objety ? <SiatkaKafli kolumny={3} kafle={[
        { etykieta: "Teraz", wartosc: x(w.teraz), pod: `${w.udzial}% meczów`, kolor: w.teraz >= 1.2 ? "#3fd47f" : w.teraz <= 0.95 ? "#ff6470" : undefined },
        { etykieta: "Regularna gra", wartosc: x(w.regularnie) },
        { etykieta: "Sama ławka", wartosc: x(w.lawka) },
      ]} /> : null}
      <Text style={[st.maly, { marginTop: 4 }]}>Tempo rozwoju treningowego: {w.opis}.</Text>
    </Sekcja>
  );
}
