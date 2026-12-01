import { StyleSheet, type TextProps } from "react-native";
import { Texto as Text } from "@/components/ui/Tipografia";
import type { Tema } from "@/constants/tema";
import { useEstilosTema } from "@/stores/tema";

type PropriedadesTextoTitulo = TextProps & {
  variante?: "padrao" | "destaque" | "abertura";
};

export function TextoTitulo({ variante = "padrao", style, ...propriedades }: PropriedadesTextoTitulo) {
  const { estilos } = useEstilosTema(criarEstilos);
  return <Text accessibilityRole="header" {...propriedades} style={[estilos.titulo, estilos[variante], style]} />;
}

const criarEstilos = (tema: Tema) => StyleSheet.create({
  titulo: { fontWeight: tema.tipografia.pesos.forte, color: tema.cores.titulo },
  padrao: { fontSize: tema.tipografia.tamanhos.titulo },
  destaque: { fontSize: tema.tipografia.tamanhos.destaque },
  abertura: { fontSize: tema.tipografia.tamanhos.abertura }
});
