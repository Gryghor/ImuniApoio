import { Platform, ScrollView, StyleSheet, Switch, View } from "react-native";
import { Moon } from "lucide-react-native";
import { Texto as Text } from "@/components/ui/Tipografia";
import { TextoTitulo } from "@/components/ui/TextoTitulo";
import type { Tema } from "@/constants/tema";
import { useEstilosTema, useTema } from "@/stores/tema";

export default function TelaConfiguracoes() {
  const { modo, definirModo } = useTema();
  const { tema, estilos } = useEstilosTema(criarEstilos);
  const escuro = modo === "escuro";

  return (
    <ScrollView style={estilos.tela} contentContainerStyle={estilos.container}>
      <TextoTitulo>Aparência</TextoTitulo>
      <View style={estilos.cartao}>
        <View style={estilos.icone}><Moon size={tema.icones.pequeno} color={tema.cores.marca} /></View>
        <View style={estilos.rotulo}>
          <Text style={estilos.titulo}>Modo escuro</Text>
          <Text style={estilos.descricao}>Sua preferência fica salva neste dispositivo.</Text>
        </View>
        <Switch {...Platform.select({ web: { activeThumbColor: tema.cores.sobreAcao } })}
          accessibilityLabel="Modo escuro" value={escuro} onValueChange={(ativo) => definirModo(ativo ? "escuro" : "claro")}
          trackColor={{ false: tema.cores.borda, true: tema.cores.acoes.secundaria }}
          ios_backgroundColor={tema.cores.borda} thumbColor={tema.cores.sobreAcao} />
      </View>
    </ScrollView>
  );
}

const criarEstilos = (tema: Tema) => StyleSheet.create({
  tela: { flex: 1, backgroundColor: tema.cores.fundo },
  container: { width: "100%", maxWidth: tema.dimensoes.larguraConteudo, alignSelf: "center", padding: tema.espacamentos.pagina, gap: tema.espacamentos.medio, paddingBottom: tema.navegacao.altura + tema.espacamentos.rodape },
  cartao: { flexDirection: "row", alignItems: "center", gap: tema.espacamentos.medio, padding: tema.espacamentos.controle, borderRadius: tema.raios.balao, backgroundColor: tema.cores.identidade.superficie, borderColor: tema.cores.identidade.borda, borderWidth: tema.dimensoes.borda },
  icone: { width: tema.dimensoes.avatarChat, height: tema.dimensoes.avatarChat, alignItems: "center", justifyContent: "center", borderRadius: tema.raios.controle, backgroundColor: tema.cores.identidade.suave },
  rotulo: { flex: 1, gap: tema.espacamentos.minimo },
  titulo: { color: tema.cores.titulo, fontWeight: tema.tipografia.pesos.forte },
  descricao: { color: tema.cores.textoSecundario, fontSize: tema.tipografia.tamanhos.legenda }
});
