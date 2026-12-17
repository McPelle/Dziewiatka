// P10: lista wirtualna (FlatList) dla długich list, które same są przewijanym obszarem ekranu/arkusza (dziennik kariery po wielu
// sezonach, archiwa): renderowane są tylko wiersze w oknie widoku (+ zapas), reszta montuje się przy przewijaniu — na telefonie
// stała pamięć i płynne przewijanie niezależnie od długości listy. Treść nad listą (nagłówek, liczby, filtry) idzie w `naglowek`
// (ListHeaderComponent — przewija się razem z listą, jak dotąd). Listy osadzone w zwykłym ScrollView zostają przy
// ds/listaStopniowa (partie + content-visibility).
import { type ReactElement, type ReactNode } from "react";
import { FlatList, Platform } from "react-native";
import { PARAMETRY_LISTY } from "./listaWirtualnaParametry";

export function ListaWirtualna<T>({ dane, render, klucz, naglowek, stopka, pusta, styl, wysWiersza }: {
  dane: readonly T[]; render: (w: T, i: number) => ReactElement | null; klucz: (w: T, i: number) => string;
  naglowek?: ReactElement; stopka?: ReactElement; pusta?: ReactNode; styl?: object;
  /** stała wysokość wiersza [px] — przewijanie do pozycji bez mierzenia (opcjonalnie) */ wysWiersza?: number;
}) {
  return (
    <FlatList
      data={dane as T[]}
      renderItem={({ item, index }) => render(item, index)}
      keyExtractor={klucz}
      ListHeaderComponent={naglowek}
      ListFooterComponent={stopka}
      ListEmptyComponent={pusta ? <>{pusta}</> : undefined}
      initialNumToRender={PARAMETRY_LISTY.start}
      maxToRenderPerBatch={PARAMETRY_LISTY.partia}
      windowSize={PARAMETRY_LISTY.okno}
      updateCellsBatchingPeriod={PARAMETRY_LISTY.odstepPartii}
      removeClippedSubviews={Platform.OS !== "web"}
      getItemLayout={wysWiersza ? (_d, i) => ({ length: wysWiersza, offset: wysWiersza * i, index: i }) : undefined}
      contentContainerStyle={styl}
      keyboardShouldPersistTaps="handled"
      style={{ flexGrow: 1, flexShrink: 1, flexBasis: 0 }}
    />
  );
}
