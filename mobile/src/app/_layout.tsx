import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from "expo-router";
import { StatusBar } from "expo-status-bar";
import { ActivityIndicator, StyleSheet, View } from "react-native";
import { useFonts, Montserrat_400Regular, Montserrat_600SemiBold, Montserrat_700Bold, Montserrat_800ExtraBold } from "@expo-google-fonts/montserrat";
import { opcoesVisuaisPilha } from "@/constants/navegacao";
import { ProvedorTema, useTema } from "@/stores/tema";
import { ProvedorAtendimento } from "@/stores/atendimento";

export default function LayoutoRaiz() {
  return <ProvedorTema><ProvedorAtendimento><NavegacaoRaiz /></ProvedorAtendimento></ProvedorTema>;
}

function NavegacaoRaiz() {
  const { modo, tema, carregado } = useTema();
  const [fontesCarregadas, erroFontes] = useFonts({ Montserrat_400Regular, Montserrat_600SemiBold, Montserrat_700Bold, Montserrat_800ExtraBold });
  if (erroFontes) throw erroFontes;
  const escuro = modo === "escuro";
  const base = escuro ? DarkTheme : DefaultTheme;
  const { cores } = tema;
  return (
    <ThemeProvider value={{ ...base, colors: { ...base.colors, primary: cores.marca, background: cores.identidade.superficie, card: cores.identidade.superficie, text: cores.titulo, border: cores.identidade.borda } }}>
      <StatusBar style={escuro ? "light" : "dark"} />
      {fontesCarregadas && carregado ? <Stack screenOptions={opcoesVisuaisPilha(tema)} /> :
        <View style={[estilos.carregamento, { backgroundColor: cores.identidade.superficie }]}><ActivityIndicator color={cores.marca} accessibilityLabel="Carregando o aplicativo" /></View>}
    </ThemeProvider>
  );
}

const estilos = StyleSheet.create({ carregamento: { flex: 1, alignItems: "center", justifyContent: "center" } });
