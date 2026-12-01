import { useEffect, useState, type ComponentProps } from "react";
import type { Tabs } from "expo-router";
import { Keyboard, Platform, Pressable, View } from "react-native";
import { Texto as Text } from "@/components/ui/Tipografia";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { criarEstilosNavegacao } from "@/constants/navegacao";
import { useEstilosTema } from "@/stores/tema";

type PropriedadesBarra = Parameters<NonNullable<ComponentProps<typeof Tabs>["tabBar"]>>[0];

export function BarraNavegacao({ state, descriptors, emitter, navigateToTab }: PropriedadesBarra) {
  const { tema, estilos } = useEstilosTema(criarEstilosNavegacao);
  const areaSegura = useSafeAreaInsets();
  const [tecladoVisivel, definirTecladoVisivel] = useState(false);

  useEffect(() => {
    const mostrar = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillShow" : "keyboardDidShow", () => definirTecladoVisivel(true));
    const ocultar = Keyboard.addListener(Platform.OS === "ios" ? "keyboardWillHide" : "keyboardDidHide", () => definirTecladoVisivel(false));
    return () => { mostrar.remove(); ocultar.remove(); };
  }, []);

  if (tecladoVisivel) return null;

  return (
    <View pointerEvents="box-none" style={[estilos.posicionamento, { bottom: Math.max(areaSegura.bottom, tema.navegacao.afastamentoInferior) }]}>
      <View role="tablist" accessibilityLabel="Navegação principal" style={estilos.capsula}>
        {state.routes.map((rota, indice) => {
          const { options } = descriptors[rota.key];
          const ativa = state.index === indice;
          const rotulo = typeof options.tabBarLabel === "string" ? options.tabBarLabel : options.title ?? rota.name;
          const cor = ativa ? tema.cores.sobreAcao : tema.cores.navegacao.inativo;
          return (
            <Pressable key={rota.key} accessibilityRole="tab" accessibilityLabel={rotulo} accessibilityState={{ selected: ativa }}
              onPress={() => {
                const evento = emitter.emit({ type: "tabPress", target: rota.key, canPreventDefault: true });
                if (!ativa && !evento.defaultPrevented) navigateToTab(rota.key);
              }}
              onLongPress={() => emitter.emit({ type: "tabLongPress", target: rota.key })}
              style={({ pressed }) => [estilos.item, ativa && estilos.itemAtivo, pressed && estilos.pressionado]}>
              <View style={estilos.icone}>{options.tabBarIcon?.({ focused: ativa, color: cor, size: tema.icones.medio })}</View>
              <Text numberOfLines={1} style={[estilos.legenda, ativa && estilos.legendaAtiva]}>{rotulo}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}
