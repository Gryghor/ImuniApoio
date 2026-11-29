import { StyleSheet, View } from "react-native";
import { Texto as Text } from "@/components/ui/Tipografia";
import { TextoTitulo } from "@/components/ui/TextoTitulo";
import { tema } from "@/constants/tema";

export default function TelaPerfil() {
  return (
    <View style={estilos.container}>
      <TextoTitulo>Perfil</TextoTitulo>
      <Text>Seus dados pessoais aparecerão aqui.</Text>
    </View>
  );
}

const estilos = StyleSheet.create({
  container: { flex: 1, gap: tema.espacamentos.pequeno, justifyContent: "center", padding: tema.espacamentos.pagina }
});
