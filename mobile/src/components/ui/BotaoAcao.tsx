import { useId, useState } from "react";
import { Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from "react-native";
import Svg, { Defs, LinearGradient, Rect, Stop } from "react-native-svg";
import { Texto as Text } from "@/components/ui/Tipografia";
import { ArrowUpRight, type LucideIcon } from "lucide-react-native";
import type { Tema } from "@/constants/tema";
import { useEstilosTema } from "@/stores/tema";

type PropriedadesBotaoAcao = {
  titulo: string;
  descricao: string;
  dicaAcessibilidade: string;
  icone: LucideIcon;
  aoPressionar: () => void;
  style?: StyleProp<ViewStyle>;
  bordaDegrade?: "verde" | "amarelo";
};

export function BotaoAcao({ titulo, descricao, dicaAcessibilidade, icone: Icone, aoPressionar, style, bordaDegrade }: PropriedadesBotaoAcao) {
  const { tema, estilos } = useEstilosTema(criarEstilos);
  const cores = tema.cores.inicio.atalho;
  const [sobCursor, definirSobCursor] = useState(false);
  const identificadorDegrade = `borda-${useId().replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const coresDegrade = bordaDegrade ? cores.bordasDegrade[bordaDegrade] : null;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={titulo}
      accessibilityHint={dicaAcessibilidade}
      onPress={aoPressionar}
      onHoverIn={() => definirSobCursor(true)}
      onHoverOut={() => definirSobCursor(false)}
      style={({ pressed }) => [estilos.botao, { backgroundColor: pressed ? cores.pressionado : sobCursor ? cores.hover : cores.fundo, borderColor: cores.borda }, coresDegrade && estilos.comDegrade, style]}
    >
      {({ pressed }) => <>
      {coresDegrade ? <View pointerEvents="none" accessible={false} style={StyleSheet.absoluteFill}>
        <Svg width="100%" height="100%" style={StyleSheet.absoluteFill}>
          <Defs>
            <LinearGradient id={identificadorDegrade} x1="0%" y1="0%" x2="100%" y2="100%">
              <Stop offset="0%" stopColor={coresDegrade[0]} />
              <Stop offset="100%" stopColor={coresDegrade[1]} />
            </LinearGradient>
          </Defs>
          <Rect width="100%" height="100%" rx={tema.raios.cartao} fill={`url(#${identificadorDegrade})`} />
        </Svg>
        <View style={[estilos.fundoDegrade, { backgroundColor: pressed ? cores.pressionado : sobCursor ? cores.hover : cores.fundo }]} />
      </View> : null}
      <View style={estilos.cabecalho}>
        <Icone size={tema.icones.medio} color={cores.icone} strokeWidth={tema.icones.tracoMarca} />
        <ArrowUpRight size={tema.icones.pequeno} color={sobCursor || pressed ? cores.icone : tema.cores.inicio.texto} strokeWidth={tema.icones.tracoAcao} />
      </View>
      <View style={estilos.conteudo}>
        <Text style={estilos.titulo}>{titulo}</Text>
        <Text style={estilos.descricao}>{descricao}</Text>
      </View>
      </>}
    </Pressable>
  );
}

const criarEstilos = (tema: Tema) => StyleSheet.create({
  botao: {
    minHeight: tema.inicio.alturaAtalho,
    borderRadius: tema.raios.cartao,
    padding: tema.inicio.paddingAtalho,
    backgroundColor: tema.cores.inicio.cartao,
    borderWidth: tema.dimensoes.borda,
    alignItems: "stretch",
    justifyContent: "space-between",
    gap: tema.espacamentos.pagina,
    minWidth: 0
  },
  comDegrade: { borderWidth: 0, padding: tema.inicio.paddingAtalho + tema.dimensoes.borda },
  fundoDegrade: { ...StyleSheet.absoluteFill, margin: tema.dimensoes.borda, borderRadius: tema.raios.cartao - tema.dimensoes.borda, backgroundColor: tema.cores.inicio.atalho.fundo },
  cabecalho: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: tema.espacamentos.pequeno },
  conteudo: { flex: 1, gap: tema.espacamentos.pequeno },
  titulo: { color: tema.cores.inicio.titulo, fontSize: tema.tipografia.tamanhos.corpo, fontWeight: tema.tipografia.pesos.forte, lineHeight: tema.inicio.entrelinhaAtalho, minHeight: tema.inicio.entrelinhaAtalho * 2 },
  descricao: { color: tema.cores.inicio.texto, fontSize: tema.tipografia.tamanhos.auxiliar, lineHeight: tema.inicio.entrelinhaAtalho }
});
