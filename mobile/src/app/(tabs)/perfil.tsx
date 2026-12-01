import { StyleSheet, View } from "react-native";
import { Texto as Text } from "@/components/ui/Tipografia";
import { TextoTitulo } from "@/components/ui/TextoTitulo";
import type { Tema } from "@/constants/tema";
import { useEstilosTema } from "@/stores/tema";

export default function TelaPerfil() {
  const { estilos } = useEstilosTema(criarEstilos);
  return (
    <View style={estilos.container}>
      <TextoTitulo>Perfil</TextoTitulo>
      <Text>Seus dados pessoais aparecerão aqui.</Text>
    </View>
  );
}

const criarEstilos = (tema: Tema) => StyleSheet.create({
  container: { flex: 1, gap: tema.espacamentos.pequeno, justifyContent: "center", padding: tema.espacamentos.pagina, backgroundColor: tema.cores.identidade.superficie }
});
