import { StyleSheet, type TextProps } from "react-native";
import { Texto as Text } from "@/components/ui/Tipografia";
import { tema } from "@/constants/tema";

type PropriedadesTextoTitulo = TextProps & {
  variante?: "padrao" | "destaque" | "abertura";
};

export function TextoTitulo({ variante = "padrao", style, ...propriedades }: PropriedadesTextoTitulo) {
  return <Text accessibilityRole="header" {...propriedades} style={[estilos.titulo, estilos[variante], style]} />;
}

const estilos = StyleSheet.create({
  titulo: { fontWeight: tema.tipografia.pesos.forte, color: tema.cores.titulo },
  padrao: { fontSize: tema.tipografia.tamanhos.titulo },
  destaque: { fontSize: tema.tipografia.tamanhos.destaque },
  abertura: { fontSize: tema.tipografia.tamanhos.abertura }
});
