import { useState } from "react";
import { router } from "expo-router";
import { Image, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Texto as Text } from "@/components/ui/Tipografia";
import { ArrowRight, History, Info, UserRound } from "lucide-react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { BotaoAcao } from "@/components/ui/BotaoAcao";
import { TextoTitulo } from "@/components/ui/TextoTitulo";
import { tema } from "@/constants/tema";

export default function TelaInicio() {
  const [mensagem, definirMensagem] = useState("");
  const areaSegura = useSafeAreaInsets();
  const { width: largura } = useWindowDimensions();

  return (
    <SafeAreaView style={estilos.tela} edges={["top", "left", "right"]}>
      <ScrollView contentContainerStyle={[estilos.container, { paddingBottom: tema.navegacao.altura + Math.max(areaSegura.bottom, tema.navegacao.afastamentoInferior) + tema.espacamentos.secao }]}>
        <View style={estilos.cabecalho}>
          <View style={estilos.saudacao}>
            <Text style={estilos.secao}>Início</Text>
            <TextoTitulo variante="destaque" style={estilos.titulo}>Olá, bem-vindo!</TextoTitulo>
          </View>
          <Image source={require("../../../assets/mascote-imuneApoio.png")} style={estilos.logo} resizeMode="contain" accessibilityLabel="Logo ImuniApoio" />
        </View>

        <Pressable accessibilityRole="button" accessibilityLabel="Novo atendimento" accessibilityHint="Inicia a conferência do cartão de vacinação"
          onPress={() => router.push("/novo-atendimento")} style={({ pressed }) => [estilos.principal, pressed && estilos.pressionado]}>
          <View pointerEvents="none" style={estilos.decoracao} />
          <View style={estilos.etiqueta}><Text style={estilos.textoEtiqueta}>Novo atendimento</Text></View>
          <View style={estilos.conteudoPrincipal}>
            <Text style={estilos.descricaoPrincipal}>Confira as aplicações do seu cartão de vacinação, passo a passo.</Text>
            <View style={estilos.seta}><ArrowRight size={tema.icones.medio} color={tema.cores.identidade.azul} /></View>
          </View>
        </Pressable>

        <View style={[estilos.atalhos, largura < tema.inicio.larguraMinimaDuasColunas && estilos.atalhosEmpilhados]}>
          <BotaoAcao titulo="Atendimentos anteriores" descricao="Consulte seu histórico de conferências." dicaAcessibilidade="Mostra a disponibilidade do histórico de atendimentos"
            icone={History} bordaDegrade="verde" style={estilos.atalho} aoPressionar={() => definirMensagem("O histórico de atendimentos estará disponível em breve.")} />
          <BotaoAcao titulo="Meu perfil" descricao="Suas informações em um só lugar." dicaAcessibilidade="Abre a tela de perfil"
            icone={UserRound} bordaDegrade="amarelo" style={estilos.atalho} aoPressionar={() => router.push("/(tabs)/perfil")} />
        </View>

        {mensagem ? <View style={estilos.aviso}>
          <Info size={tema.icones.pequeno} color={tema.cores.marca} />
          <Text accessibilityLiveRegion="polite" style={estilos.mensagem}>{mensagem}</Text>
        </View> : null}
      </ScrollView>
    </SafeAreaView>
  );
}

const estilos = StyleSheet.create({
  tela: { flex: 1, backgroundColor: tema.cores.inicio.fundo },
  container: { flexGrow: 1, width: "100%", maxWidth: tema.inicio.larguraMaxima, alignSelf: "center", padding: tema.espacamentos.entreAcoes, gap: tema.espacamentos.medio, paddingBottom: tema.espacamentos.rodape },
  cabecalho: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: tema.espacamentos.pequeno, marginBottom: tema.espacamentos.controle },
  saudacao: { flex: 1, gap: tema.espacamentos.minimo },
  secao: { color: tema.cores.identidade.azul, fontSize: tema.tipografia.tamanhos.auxiliar, fontWeight: tema.tipografia.pesos.forte },
  titulo: { color: tema.cores.inicio.titulo },
  logo: { width: tema.inicio.larguraLogo, height: tema.inicio.larguraLogo / tema.inicio.proporcaoLogo },
  principal: { minHeight: tema.inicio.alturaPrincipal, padding: tema.espacamentos.pagina, backgroundColor: tema.cores.inicio.principal, borderRadius: tema.raios.cartao, alignItems: "flex-start", justifyContent: "space-between", gap: tema.espacamentos.pagina, overflow: "hidden" },
  decoracao: { position: "absolute", width: tema.inicio.decoracao, height: tema.inicio.decoracao, right: tema.inicio.deslocamentoDecoracao, top: tema.inicio.deslocamentoDecoracao, backgroundColor: tema.cores.inicio.destaque, borderRadius: tema.raios.circular },
  etiqueta: { paddingHorizontal: tema.espacamentos.controle, paddingVertical: tema.espacamentos.pequeno, backgroundColor: tema.cores.inicio.etiqueta, borderRadius: tema.raios.circular },
  textoEtiqueta: { color: tema.cores.sobreAcao, fontSize: tema.tipografia.tamanhos.corpo, fontWeight: tema.tipografia.pesos.forte },
  conteudoPrincipal: { flexDirection: "row", alignItems: "center", gap: tema.espacamentos.pagina },
  descricaoPrincipal: { flex: 1, color: tema.cores.inicio.textoPrincipal, fontSize: tema.tipografia.tamanhos.corpo, lineHeight: tema.tipografia.entrelinhas.corpo },
  seta: { width: tema.inicio.tamanhoSeta, height: tema.inicio.tamanhoSeta, alignItems: "center", justifyContent: "center", borderRadius: tema.raios.circular, backgroundColor: tema.cores.identidade.superficie },
  atalhos: { flexDirection: "row", gap: tema.espacamentos.medio, alignItems: "stretch" },
  atalhosEmpilhados: { flexDirection: "column" },
  atalho: { flex: 1 },
  pressionado: { opacity: tema.interacao.opacidadePressionado },
  aviso: { flexDirection: "row", alignItems: "center", gap: tema.espacamentos.medio, padding: tema.espacamentos.controle, backgroundColor: tema.cores.identidade.suave, borderRadius: tema.raios.controle },
  mensagem: { flex: 1, color: tema.cores.texto, fontSize: tema.tipografia.tamanhos.auxiliar, lineHeight: tema.tipografia.entrelinhas.corpo }
});
