import { useState } from "react";
import { router } from "expo-router";
import { Image, Modal, Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from "react-native";
import { Texto as Text } from "@/components/ui/Tipografia";
import { ArrowRight, History, Info, MessageCircle, UserRound } from "lucide-react-native";
import { SafeAreaView, useSafeAreaInsets } from "react-native-safe-area-context";
import { BotaoAcao } from "@/components/ui/BotaoAcao";
import { TextoTitulo } from "@/components/ui/TextoTitulo";
import type { Tema } from "@/constants/tema";
import { useEstilosTema } from "@/stores/tema";
import { useAtendimento } from "@/stores/atendimento";

export default function TelaInicio() {
  const { tema, estilos } = useEstilosTema(criarEstilos);
  const { rascunho, iniciarNovoAtendimento, cancelarAtendimento } = useAtendimento();
  const [mensagem, definirMensagem] = useState("");
  const [confirmacao, definirConfirmacao] = useState<"cancelar" | "novo" | null>(null);
  const areaSegura = useSafeAreaInsets();
  const { width: largura } = useWindowDimensions();
  const codigoEmAndamento = rascunho?.estado.etapa !== "resultado" ? rascunho?.estado.codigo : null;
  const alturaAbas = tema.navegacao.altura + Math.max(areaSegura.bottom, tema.navegacao.afastamentoInferior);

  function abrirNovo() {
    iniciarNovoAtendimento();
    router.push("/novo-atendimento");
  }

  function confirmarAcao() {
    definirConfirmacao(null);
    if (confirmacao === "novo") abrirNovo();
    else if (codigoEmAndamento) cancelarAtendimento(codigoEmAndamento);
  }

  return (
    <SafeAreaView style={estilos.tela} edges={["top", "left", "right"]}>
      <ScrollView style={estilos.rolagem} contentContainerStyle={[estilos.container, { paddingBottom: codigoEmAndamento ? tema.espacamentos.controle : alturaAbas + tema.espacamentos.secao }]}>
        <View style={estilos.cabecalho}>
          <View style={estilos.saudacao}>
            <Text style={estilos.secao}>Início</Text>
            <TextoTitulo variante="destaque" style={estilos.titulo}>Olá, bem-vindo!</TextoTitulo>
          </View>
          <Image source={require("../../../assets/mascote-imuneApoio.png")} style={estilos.logo} resizeMode="contain" accessibilityLabel="Logo ImuniApoio" />
        </View>

        <Pressable accessibilityRole="button" accessibilityLabel="Novo atendimento" accessibilityHint="Inicia a conferência do cartão de vacinação"
          onPress={() => codigoEmAndamento ? definirConfirmacao("novo") : abrirNovo()} style={({ pressed }) => [estilos.principal, pressed && estilos.pressionado]}>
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

      {codigoEmAndamento ? <View style={[estilos.areaAndamento, { paddingBottom: alturaAbas + tema.espacamentos.pequeno }]}>
        <View style={estilos.capsulaAndamento}>
          <View style={estilos.identidadeAndamento}>
            <View style={estilos.iconeAndamento}><MessageCircle size={tema.icones.pequeno} color={tema.cores.marca} /></View>
            <View style={estilos.dadosAndamento}>
              <Text style={estilos.tituloAndamento}>Atendimento em andamento</Text>
              <Text style={estilos.codigoAndamento}>{codigoEmAndamento}</Text>
            </View>
          </View>
          <View style={estilos.acoesAndamento}>
            <Pressable accessibilityRole="button" accessibilityLabel="Cancelar atendimento" onPress={() => definirConfirmacao("cancelar")}
              style={({ pressed }) => [estilos.botaoAndamento, estilos.botaoSecundario, pressed && estilos.pressionado]}>
              <Text style={estilos.rotuloSecundario}>Cancelar</Text>
            </Pressable>
            <Pressable accessibilityRole="button" accessibilityLabel="Continuar atendimento" onPress={() => router.push("/novo-atendimento")}
              style={({ pressed }) => [estilos.botaoAndamento, pressed && estilos.pressionado]}>
              <Text style={estilos.rotuloBotao}>Continuar</Text>
            </Pressable>
          </View>
        </View>
      </View> : null}

      <Modal transparent visible={confirmacao !== null} animationType="fade" onRequestClose={() => definirConfirmacao(null)}>
        <View style={estilos.fundoConfirmacao}>
          <View accessibilityViewIsModal style={estilos.caixaConfirmacao}>
            <TextoTitulo>{confirmacao === "novo" ? "Começar outro atendimento?" : "Cancelar atendimento?"}</TextoTitulo>
            <Text style={estilos.mensagem}>Os dados inseridos no caso {codigoEmAndamento} serão descartados.</Text>
            <View style={estilos.acoesAndamento}>
              <Pressable accessibilityRole="button" style={({ pressed }) => [estilos.botaoAndamento, estilos.botaoSecundario, pressed && estilos.pressionado]}
                onPress={() => definirConfirmacao(null)}><Text style={estilos.rotuloSecundario}>Manter caso</Text></Pressable>
              <Pressable accessibilityRole="button" style={({ pressed }) => [estilos.botaoAndamento, pressed && estilos.pressionado]}
                onPress={confirmarAcao}><Text style={estilos.rotuloBotao}>{confirmacao === "novo" ? "Começar outro" : "Descartar caso"}</Text></Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </SafeAreaView>
  );
}

const criarEstilos = (tema: Tema) => StyleSheet.create({
  tela: { flex: 1, backgroundColor: tema.cores.inicio.fundo },
  rolagem: { flex: 1, minHeight: 0 },
  container: { flexGrow: 1, width: "100%", maxWidth: tema.inicio.larguraMaxima, alignSelf: "center", padding: tema.espacamentos.entreAcoes, gap: tema.espacamentos.medio, paddingBottom: tema.espacamentos.rodape },
  cabecalho: { flexDirection: "row", alignItems: "center", justifyContent: "space-between", gap: tema.espacamentos.pequeno, marginBottom: tema.espacamentos.controle },
  saudacao: { flex: 1, gap: tema.espacamentos.minimo },
  secao: { color: tema.cores.identidade.azul, fontSize: tema.tipografia.tamanhos.auxiliar, fontWeight: tema.tipografia.pesos.forte },
  titulo: { color: tema.cores.inicio.titulo },
  logo: { width: tema.inicio.larguraLogo, height: tema.inicio.larguraLogo / tema.inicio.proporcaoLogo, backgroundColor: tema.cores.identidade.fundoLogo, borderRadius: tema.raios.controle },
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
  mensagem: { flexShrink: 1, color: tema.cores.texto, fontSize: tema.tipografia.tamanhos.auxiliar, lineHeight: tema.tipografia.entrelinhas.corpo },
  areaAndamento: { width: "100%", maxWidth: tema.inicio.larguraMaxima, alignSelf: "center", paddingHorizontal: tema.espacamentos.controle },
  capsulaAndamento: { backgroundColor: tema.cores.identidade.superficie, borderRadius: tema.raios.cartao, borderWidth: tema.dimensoes.borda, borderColor: tema.cores.identidade.borda, padding: tema.espacamentos.medio, gap: tema.espacamentos.pequeno },
  identidadeAndamento: { flexDirection: "row", alignItems: "center", gap: tema.espacamentos.pequeno },
  iconeAndamento: { width: tema.dimensoes.avatarChat, height: tema.dimensoes.avatarChat, alignItems: "center", justifyContent: "center", borderRadius: tema.raios.circular, backgroundColor: tema.cores.identidade.suave },
  dadosAndamento: { flex: 1, minWidth: 0 },
  tituloAndamento: { color: tema.cores.titulo, fontSize: tema.tipografia.tamanhos.auxiliar, fontWeight: tema.tipografia.pesos.forte },
  codigoAndamento: { color: tema.cores.textoSecundario, fontSize: tema.tipografia.tamanhos.legenda },
  acoesAndamento: { flexDirection: "row", gap: tema.espacamentos.pequeno },
  botaoAndamento: { flex: 1, minWidth: 0, minHeight: tema.dimensoes.alturaControle, justifyContent: "center", alignItems: "center", padding: tema.espacamentos.pequeno, borderRadius: tema.raios.circular, backgroundColor: tema.cores.acoes.secundaria },
  botaoSecundario: { backgroundColor: tema.cores.identidade.suave },
  rotuloBotao: { color: tema.cores.sobreAcao, fontSize: tema.tipografia.tamanhos.auxiliar, fontWeight: tema.tipografia.pesos.forte, textAlign: "center" },
  rotuloSecundario: { color: tema.cores.marca, fontSize: tema.tipografia.tamanhos.auxiliar, fontWeight: tema.tipografia.pesos.medio, textAlign: "center" },
  fundoConfirmacao: { flex: 1, justifyContent: "center", alignItems: "center", padding: tema.espacamentos.pagina, backgroundColor: tema.cores.conversa.mascaraFoto },
  caixaConfirmacao: { width: "100%", maxWidth: tema.login.larguraMaxima, backgroundColor: tema.cores.identidade.superficie, borderRadius: tema.raios.cartao, padding: tema.espacamentos.entreAcoes, gap: tema.espacamentos.medio }
});
