import { Stack } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useFonts, Montserrat_400Regular, Montserrat_600SemiBold, Montserrat_700Bold, Montserrat_800ExtraBold } from "@expo-google-fonts/montserrat";
import { tema } from "@/constants/tema";
import { opcoesVisuaisPilha } from "@/constants/navegacao";

export default function LayoutoRaiz() {
  const [fontesCarregadas, erroFontes] = useFonts({ Montserrat_400Regular, Montserrat_600SemiBold, Montserrat_700Bold, Montserrat_800ExtraBold });
  if (erroFontes) throw erroFontes;
  if (!fontesCarregadas) return <View style={estilos.carregamento}><ActivityIndicator color={tema.cores.marca} accessibilityLabel="Carregando o aplicativo" /></View>;
  return (
    <>
      <StatusBar style="auto" />
      <Stack screenOptions={opcoesVisuaisPilha} />
    </>
  );
}

const estilos = StyleSheet.create({ carregamento: { flex: 1, alignItems: "center", justifyContent: "center", backgroundColor: tema.cores.identidade.superficie } });
