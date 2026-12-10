// Generator naszywek rozgrywek — API (README.md w katalogu).
//  • naszywkaMeczu(s, mecz, klubId, o?) — naszywki klubu w TYM meczu (liga/baraż/STS PP/PP ZPN/Superpuchar/UEFA/reprezentacja/sparing)
//  • rozgrywkiMeczu(s, mecz, klubId)    — rozpoznane rozgrywki meczu (szczebel z żywego stanu: awans/spadek → nowa naszywka)
//  • naszywkiDlaRozgrywek(s, r, klubId) — to samo dla gotowego opisu rozgrywek; ZRODLA — tabela źródeł (URL)
export * from "./typy";
export { naszywkaMeczu, naszywkiDlaRozgrywek, naszywkaRekawa, type OpcjeNaszywek, type StanNaszywek } from "./naszywki";
export { rozgrywkiMeczu, ligaKlubuWSezonie, fazaUefaZNazwy } from "./rozgrywki";
export { ZRODLA, zrodlo, type KluczZrodla } from "./zrodla";
export { deduplikujNaszywki, kluczObrazuNaszywki, POJEMNOSC_MIEJSC } from "./naszywki";
export { planRekawow, sprawdzPlan, opaskaNaRekaw, kontrast, wejscieZNaszywek, wierszeSponsora, REKAW, type PlanRekawow, type WejscieRekawow, type ElementRekawa } from "./rekawy";
export { rozgrywkiKadry, reprZRodzajuR, reprZEdycji, reprZNazwy, gwiazdkiMistrza, mistrzSwiata, obroncaLigiNarodow, rokTurnieju, kampaniaUefa, nazwaReprRodzaju, ustawKontekstReprezentacji, kontekstReprezentacji, naszywkiReprezentacji, type RozgrywkiKadry, type KontekstReprezentacji } from "./reprezentacje";
export { rozgrywkiKlubu, triumfyUefa, obroncaUefa, honorowaLM, klubowyMistrzSwiata, skrotZpnKlubu, type RozgrywkiKlubu } from "./kluby";
export { LIGI_ZAGRANICZNE, krajKlubuZagranicznego, naszywkiLigiZagranicznej, type LigaZagraniczna } from "./zagraniczne";
