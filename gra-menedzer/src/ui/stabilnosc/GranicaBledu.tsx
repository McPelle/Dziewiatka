// Lokalna granica błędu: wyjątek w renderze jednego ekranu (zakładki, okna) NIE zrywa całej gry.
// Bez niej React odmontowuje całe drzewo — na telefonie zostawał pusty ekran, a gracz zamykał i otwierał grę od nowa (menu).
// Zamiast tego: komunikat w miejscu ekranu + „Spróbuj ponownie” (ponowny render) i opcjonalnie „Wróć” (np. do zakładki Klub).
// Przed pokazaniem komunikatu wołany jest `naBlad` (App: natychmiastowy autozapis kariery).
import { KafelIkony } from "../Ikona";
import { Component, type ReactNode } from "react";
import { Pressable, Text, View } from "react-native";
import { CZCIONKA, K } from "../styl";
import { zapiszBlad } from "./czarnaSkrzynka";

type P = { children: ReactNode; nazwa?: string; naBlad?: (e: unknown) => void; naWroc?: () => void; wrocTekst?: string; /** zamiast komunikatu (np. pasek nagłówka: pusty pasek) */ zapas?: ReactNode; /** zmiana klucza = czysta granica (np. nowa zakładka) */ klucz?: string };
type S = { blad: string | null; klucz?: string; proby: number };

export const bledyEkranow: { czas: number; ekran: string; tekst: string }[] = []; // ostatnie błędy (diagnostyka, scripts/stabilnosc)

export class GranicaBledu extends Component<P, S> {
  state: S = { blad: null, klucz: this.props.klucz, proby: 0 };
  static getDerivedStateFromError(e: unknown): Partial<S> { return { blad: String((e as Error)?.message ?? e).slice(0, 200) }; }
  static getDerivedStateFromProps(p: P, s: S): Partial<S> | null { return p.klucz !== s.klucz ? { klucz: p.klucz, blad: null, proby: 0 } : null; }
  componentDidCatch(e: unknown) {
    bledyEkranow.unshift({ czas: Date.now(), ekran: this.props.nazwa ?? "ekran", tekst: String((e as Error)?.stack ?? e).slice(0, 600) }); bledyEkranow.length = Math.min(bledyEkranow.length, 20);
    console.error(`Błąd ekranu „${this.props.nazwa ?? "?"}” (gra działa dalej):`, e);
    try { zapiszBlad(`ekran:${this.props.nazwa ?? "?"}`, e); } catch { /* */ } // 2.1.22: czarna skrzynka
    try { this.props.naBlad?.(e); } catch { /* */ }
  }
  render() {
    if (!this.state.blad) return this.props.children;
    if (this.props.zapas !== undefined) return this.props.zapas;
    const ponow = () => this.setState((s) => ({ blad: null, proby: s.proby + 1 }));
    return (
      <View style={{ flex: 1, alignItems: "center", justifyContent: "center", padding: 24 }}>
        <View style={{ maxWidth: 360, width: "100%", backgroundColor: "rgba(16,26,40,0.96)", borderRadius: 16, borderWidth: 1, borderColor: "rgba(255,206,71,0.35)", padding: 18 }}>
          {/* stan błędu w języku systemu wizualnego (ds): ikona wektorowa w kafelku + tytuł */}
          <View style={{ flexDirection: "row", alignItems: "center", gap: 12 }}>
            <KafelIkony nazwa="ostrzezenie" rozmiar={44} kolor={K.akcent} />
            <Text style={{ flex: 1, color: K.akcent, fontSize: 16, fontWeight: "900", fontFamily: CZCIONKA }}>Ten ekran chwilowo się nie wyświetlił</Text>
          </View>
          <Text style={{ color: "rgba(255,255,255,0.82)", fontSize: 13, lineHeight: 19, marginTop: 10, fontFamily: CZCIONKA }}>
            Kariera jest zapisana i gra działa dalej. Spróbuj ponownie albo przejdź do innej zakładki.
          </Text>
          <View style={{ flexDirection: "row", gap: 8, marginTop: 14 }}>
            {this.state.proby < 3 && (
              <Pressable onPress={ponow} style={({ pressed }) => ({ flex: 1, minHeight: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", backgroundColor: K.akcent, opacity: pressed ? 0.8 : 1 })}>
                <Text style={{ color: "#15300c", fontWeight: "900", fontSize: 13, fontFamily: CZCIONKA }}>Spróbuj ponownie</Text>
              </Pressable>
            )}
            {this.props.naWroc && (
              <Pressable onPress={() => { this.setState({ blad: null, proby: 0 }); this.props.naWroc?.(); }} style={({ pressed }) => ({ flex: 1, minHeight: 44, borderRadius: 12, alignItems: "center", justifyContent: "center", borderWidth: 1, borderColor: "rgba(255,255,255,0.3)", opacity: pressed ? 0.8 : 1 })}>
                <Text style={{ color: "#fff", fontWeight: "800", fontSize: 13, fontFamily: CZCIONKA }}>{this.props.wrocTekst ?? "Wróć"}</Text>
              </Pressable>
            )}
          </View>
        </View>
      </View>
    );
  }
}
