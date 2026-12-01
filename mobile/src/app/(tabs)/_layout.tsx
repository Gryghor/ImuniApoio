import { Tabs } from "expo-router";
import { House, Settings, UserRound } from "lucide-react-native";
import { opcoesVisuaisAbas } from "@/constants/navegacao";
import { BarraNavegacao } from "@/components/ui/BarraNavegacao";
import { useTema } from "@/stores/tema";

export default function LayoutoAbas() {
  const { tema } = useTema();
  return (
    <Tabs tabBar={(propriedades) => <BarraNavegacao {...propriedades} />} screenOptions={opcoesVisuaisAbas(tema)}>
      <Tabs.Screen name="index" options={{ title: "Início", headerShown: false, tabBarIcon: ({ color, size }) => <House color={color} size={size} /> }} />
      <Tabs.Screen name="perfil" options={{ title: "Perfil", tabBarIcon: ({ color, size }) => <UserRound color={color} size={size} /> }} />
      <Tabs.Screen name="configuracoes" options={{ title: "Configurações", tabBarLabel: "Ajustes", tabBarIcon: ({ color, size }) => <Settings color={color} size={size} /> }} />
    </Tabs>
  );
}
