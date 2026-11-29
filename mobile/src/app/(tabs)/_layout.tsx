import { Tabs } from "expo-router";
import { House, Settings, UserRound } from "lucide-react-native";
import { opcoesVisuaisAbas } from "@/constants/navegacao";
import { BarraNavegacao } from "@/components/ui/BarraNavegacao";
import { tema } from "@/constants/tema";

export default function LayoutoAbas() {
  return (
    <Tabs tabBar={(propriedades) => <BarraNavegacao {...propriedades} />} screenOptions={{ ...opcoesVisuaisAbas, headerTitleStyle: { fontFamily: tema.tipografia.familias.forte } }}>
      <Tabs.Screen name="index" options={{ title: "Início", headerShown: false, tabBarIcon: ({ color, size }) => <House color={color} size={size} /> }} />
      <Tabs.Screen name="perfil" options={{ title: "Perfil", tabBarIcon: ({ color, size }) => <UserRound color={color} size={size} /> }} />
      <Tabs.Screen name="configuracoes" options={{ title: "Configurações", tabBarIcon: ({ color, size }) => <Settings color={color} size={size} /> }} />
    </Tabs>
  );
}
