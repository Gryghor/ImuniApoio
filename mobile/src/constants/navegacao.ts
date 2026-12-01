import { StyleSheet } from "react-native";
import type { Tema } from "@/constants/tema";

export const opcoesVisuaisPilha = (tema: Tema) => ({
  headerShown: false,
  headerTitleStyle: { fontFamily: tema.tipografia.familias.forte },
  animation: "fade" as const,
  animationDuration: 220,
  contentStyle: { backgroundColor: tema.cores.identidade.superficie }
});

export const criarEstilosNavegacao = (tema: Tema) => StyleSheet.create({
  posicionamento: { position: "absolute", left: 0, right: 0, alignItems: "center", paddingHorizontal: tema.navegacao.margem },
  capsula: {
    width: "100%",
    maxWidth: tema.navegacao.larguraMaxima,
    height: tema.navegacao.altura,
    flexDirection: "row",
    alignItems: "stretch",
    padding: tema.espacamentos.pequeno,
    backgroundColor: tema.cores.navegacao.fundo,
    borderWidth: tema.dimensoes.borda,
    borderColor: tema.cores.navegacao.borda,
    borderRadius: tema.navegacao.raio,
    boxShadow: `0px 8px 28px ${tema.cores.navegacao.sombra}`,
    elevation: tema.espacamentos.pequeno
  },
  item: { flex: 1, minWidth: 0, alignItems: "center", justifyContent: "center", gap: tema.espacamentos.minimo, borderRadius: tema.raios.circular },
  itemAtivo: { backgroundColor: tema.cores.navegacao.ativo },
  icone: { width: tema.icones.medio, height: tema.icones.medio, alignItems: "center", justifyContent: "center" },
  legenda: { fontSize: tema.tipografia.tamanhos.legenda, fontWeight: tema.tipografia.pesos.medio, color: tema.cores.navegacao.inativo, textAlign: "center" },
  legendaAtiva: { color: tema.cores.sobreAcao },
  pressionado: { opacity: tema.interacao.opacidadePressionado }
});

export const opcoesVisuaisAbas = (tema: Tema) => ({
  animation: "fade" as const,
  tabBarActiveTintColor: tema.cores.sobreAcao,
  tabBarInactiveTintColor: tema.cores.navegacao.inativo,
  tabBarHideOnKeyboard: true,
  headerStyle: { backgroundColor: tema.cores.identidade.superficie },
  headerTintColor: tema.cores.titulo,
  headerTitleStyle: { fontFamily: tema.tipografia.familias.forte },
  sceneStyle: { backgroundColor: tema.cores.identidade.superficie }
});
