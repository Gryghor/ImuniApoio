import { StyleSheet, View } from "react-native";
import { Texto as Text } from "@/components/ui/Tipografia";
import { TextoTitulo } from "@/components/ui/TextoTitulo";
import { tema } from "@/constants/tema";

export default function TelaConfiguracoes() {
  return (
    <View style={estilos.container}>
      <TextoTitulo>Configurações</TextoTitulo>
      <Text>Preferências do aplicativo aparecerão aqui.</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  container: { flex: 1, gap: tema.espacamentos.pequeno, justifyContent: "center", padding: tema.espacamentos.pagina }
});
