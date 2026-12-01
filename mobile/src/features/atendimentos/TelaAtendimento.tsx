import { useEffect, useRef, useState, type ComponentRef, type ReactNode } from "react";
import { AccessibilityInfo, Animated, Easing, Image, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View, type NativeScrollEvent, type NativeSyntheticEvent } from "react-native";
import { Texto as Text, CampoTexto as TextInput } from "@/components/ui/Tipografia";
import { router, useNavigation } from "expo-router";
import { ArrowDown, ArrowLeft, ArrowRight, Bot, Calendar, Camera, Check, CircleAlert, CircleCheck, Download, Images, Info, ScanLine, Send, X } from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";
import * as SeletorImagens from "expo-image-picker";
import { SafeAreaView } from "react-native-safe-area-context";
import { TextoTitulo } from "@/components/ui/TextoTitulo";
import { corrigirAplicacoes, corrigirDataIdentificacao, dataLocalHoje, exibirData, exibirHoraMensagem, formatarEntradaData, obterGrupoEtapa, obterMensagensDaEtapa, receberLeitura, responderEtapa, resumirRegistros, voltarParaFotos, type AplicacaoParaConferencia, type CampoIdentificacao, type EstadoAtendimento, type FotoCartao, type MensagemConversa } from "./fluxo";
import { TabelaAplicacoes } from "./TabelaAplicacoes";
import { ResultadoVacinal } from "./ResultadoVacinal";
import { useEstilosAtendimento } from "./estilos";
import { exportarTranscricao } from "./exportar";
import { EditorFoto } from "./EditorFoto";
import { processarCartao } from "./leituraCartao";
import { useAtendimento, type RascunhoAtendimento } from "@/stores/atendimento";

function BotaoConversa({ texto, aoPressionar, secundario = false, desabilitado = false, icone: Icone }: {
  texto: string; aoPressionar: () => void; secundario?: boolean; desabilitado?: boolean; icone?: LucideIcon;
}) {
  const { tema, estilos } = useEstilosAtendimento();
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: desabilitado }} disabled={desabilitado} onPress={aoPressionar}
      style={({ pressed }) => [estilos.botao, secundario && estilos.botaoSecundario, pressed && estilos.pressionado, desabilitado && estilos.desabilitado]}>
      {Icone ? <Icone size={tema.icones.pequeno} color={secundario ? tema.cores.conversa.acento : tema.cores.sobreAcao} /> : null}
      <Text style={[estilos.textoBotao, secundario && estilos.textoBotaoSecundario]}>{texto}</Text>
    </Pressable>
  );
}

function RespostaRapida({ texto, aoPressionar, desabilitada = false, principal = false }: {
  texto: string; aoPressionar: () => void; desabilitada?: boolean; principal?: boolean;
}) {
  const { estilos } = useEstilosAtendimento();
  return <Pressable accessibilityRole="button" accessibilityState={{ disabled: desabilitada }} disabled={desabilitada}
    onPress={aoPressionar} style={({ pressed }) => [estilos.respostaRapida, principal && estilos.respostaRapidaPrincipal, pressed && estilos.pressionado, desabilitada && estilos.desabilitado]}>
    <Text style={[estilos.textoRespostaRapida, principal && estilos.enfase]}>{texto}</Text>
  </Pressable>;
}

function AvisoConversa({ children, icone: Icone = Info }: { children: ReactNode; icone?: LucideIcon }) {
  const { tema, estilos } = useEstilosAtendimento();
  return <View style={estilos.aviso}>
    <Icone size={tema.icones.pequeno} color={tema.cores.marca} />
    <View style={estilos.textoFlexivel}>{children}</View>
  </View>;
}

function TextoAssistente({ texto, anunciarAutor = false, discreto = false }: { texto: string; anunciarAutor?: boolean; discreto?: boolean }) {
  const { estilos } = useEstilosAtendimento();
  return <Text accessibilityLabel={anunciarAutor ? `Assistente: ${texto.replaceAll("**", "")}` : undefined} style={discreto ? estilos.discreto : estilos.texto}>{texto.split(/\*\*([^*]+)\*\*/g).map((trecho, indice) =>
    indice % 2 ? <Text key={indice} style={[discreto && estilos.discreto, estilos.enfase]}>{trecho}</Text> : trecho
  )}</Text>;
}

function Mensagem({ mensagem, mostrarAvatar = true, atual = false }: { mensagem: MensagemConversa; mostrarAvatar?: boolean; atual?: boolean }) {
  const { tema, estilos } = useEstilosAtendimento();
  const pessoa = mensagem.autor === "pessoa";
  const hora = exibirHoraMensagem(mensagem.enviadoEm);
  const horario = <Text accessibilityLabel={`Enviada às ${hora}`} style={[estilos.horaMensagem, pessoa && estilos.horaPessoa]}>{hora}</Text>;

  if (mensagem.autor === "assistente" && mensagem.aviso) {
    return <AvisoConversa icone={mensagem.aviso === "correcao" ? CircleCheck : Info}>
      <TextoAssistente texto={mensagem.texto} anunciarAutor discreto />
      {horario}
    </AvisoConversa>;
  }
  return (
    <View style={[estilos.linhaMensagem, pessoa && estilos.linhaPessoa]}>
      {!pessoa ? <View style={mostrarAvatar ? estilos.avatarMensagem : estilos.espacoAvatar}>{mostrarAvatar ? <Bot size={16} color={tema.cores.conversa.acento} /> : null}</View> : null}
      <View style={[estilos.balao, pessoa && estilos.resposta, atual && estilos.balaoAtual]}>
        {pessoa ? <Text accessibilityLabel={`Você: ${mensagem.texto}`} style={[estilos.texto, estilos.textoPessoa]}>{mensagem.texto}</Text> : <>
          <TextoAssistente texto={mensagem.texto} anunciarAutor />
          {mensagem.itens?.length ? <View role="list" style={estilos.listaMensagem}>
            {mensagem.itens.map((item) => <View key={item} role="listitem" style={estilos.itemLista}>
              <View style={estilos.marcadorLista} />
              <View style={estilos.textoFlexivel}><TextoAssistente texto={item} /></View>
            </View>)}
          </View> : null}
        </>}
        {horario}
      </View>
    </View>
  );
}

const grupos = ["Identificação", "Fotos do cartão", "Revisão das aplicações", "Conferência"];
const ajusteTeclado = Platform.OS === "web" ? undefined : "padding";

function useAreaVisivelWeb(ativo: boolean) {
  const [areaVisivel, definirAreaVisivel] = useState<{ maxHeight: number; top: number }>();

  useEffect(() => {
    if (Platform.OS !== "web" || !ativo || !window.visualViewport) return;
    const viewport = window.visualViewport;
    function ajustar() {
      const altura = Math.floor(viewport.height);
      const tecladoSobreposto = viewport.scale === 1 && window.innerHeight - altura > 1;
      definirAreaVisivel(tecladoSobreposto ? { maxHeight: altura, top: viewport.offsetTop } : undefined);
    }

    ajustar();
    viewport.addEventListener("resize", ajustar);
    viewport.addEventListener("scroll", ajustar);
    return () => {
      viewport.removeEventListener("resize", ajustar);
      viewport.removeEventListener("scroll", ajustar);
      definirAreaVisivel(undefined);
    };
  }, [ativo]);

  return ativo ? areaVisivel : undefined;
}

function MensagemAssistente({ mensagem, mostrarAvatar, atual, atraso, animar }: { mensagem: MensagemConversa; mostrarAvatar: boolean; atual: boolean; atraso: number; animar: boolean }) {
  const entrada = useRef(new Animated.Value(animar ? 0 : 1)).current;

  useEffect(() => {
    if (!animar) { entrada.setValue(1); return; }
    const animacao = Animated.timing(entrada, { toValue: 1, delay: atraso, duration: 200, useNativeDriver: Platform.OS !== "web" });
    animacao.start();
    return () => animacao.stop();
  }, [entrada, atraso, animar]);

  return <Animated.View accessibilityLiveRegion="polite" style={{ opacity: entrada, transform: [{ translateY: entrada.interpolate({ inputRange: [0, 1], outputRange: [8, 0] }) }] }}>
    <Mensagem mensagem={mensagem} mostrarAvatar={mostrarAvatar} atual={atual} />
  </Animated.View>;
}

function IndicadorResposta({ lendoFotos, reduzirMovimento }: { lendoFotos: boolean; reduzirMovimento: boolean }) {
  const { tema, estilos } = useEstilosAtendimento();
  const pulsacao = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduzirMovimento) return;
    const animacao = Animated.loop(Animated.timing(pulsacao, {
      toValue: 1, duration: 800, easing: Easing.linear, useNativeDriver: Platform.OS !== "web", isInteraction: false
    }));
    animacao.start();
    return () => animacao.stop();
  }, [pulsacao, reduzirMovimento]);

  return <View style={estilos.linhaMensagem} accessible accessibilityRole="progressbar" accessibilityLiveRegion="polite"
    accessibilityLabel={lendoFotos ? "Lendo as fotos do cartão" : "Assistente preparando a resposta"}>
    <View style={estilos.avatarMensagem}><Bot size={16} color={tema.cores.conversa.acento} /></View>
    <View style={[estilos.balao, estilos.pontos]}>
      {[0, 0.2, 0.4].map((atraso) => <Animated.View key={atraso} style={[estilos.ponto, {
        opacity: reduzirMovimento ? 0.65 : pulsacao.interpolate({
          inputRange: [atraso, atraso + 0.2, atraso + 0.4], outputRange: [0.4, 1, 0.4], extrapolate: "clamp"
        })
      }]} />)}
    </View>
  </View>;
}

export default function TelaAtendimento() {
  const { rascunho, garantirAtendimento } = useAtendimento();
  useEffect(garantirAtendimento, [garantirAtendimento]);
  return rascunho ? <ConversaAtendimento key={rascunho.id} rascunho={rascunho} /> : null;
}

function ConversaAtendimento({ rascunho }: { rascunho: RascunhoAtendimento }) {
  const { tema, estilos } = useEstilosAtendimento();
  const navegacao = useNavigation();
  const { atualizarRascunho } = useAtendimento();
  const { resposta, correcao } = rascunho;
  const [erro, definirErro] = useState("");
  const [ocupado, definirOcupado] = useState(false);
  const [processandoFotos, definirProcessandoFotos] = useState(false);
  const [transicao, definirTransicao] = useState<{ anterior: EstadoAtendimento; mensagens: EstadoAtendimento["mensagens"] } | null>(null);
  const estado = transicao?.anterior ?? rascunho.estado;
  const mensagensAoAbrir = useRef(rascunho.estado.mensagens.length);
  const [fotoAberta, definirFotoAberta] = useState<FotoCartao | null>(null);
  const [fotosParaEditar, definirFotosParaEditar] = useState<SeletorImagens.ImagePickerAsset[]>([]);
  const [mostrarInformacoes, definirMostrarInformacoes] = useState(false);
  const [mostrarCorrecao, definirMostrarCorrecao] = useState(false);
  const [erroCorrecao, definirErroCorrecao] = useState("");
  const [campoFocado, definirCampoFocado] = useState(false);
  const [reduzirMovimento, definirReduzirMovimento] = useState(true);
  const [longeDoFim, definirLongeDoFim] = useState(false);
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const acompanhandoConversa = useRef(true);
  const ultimoDeslocamento = useRef(0);
  const seletorAberto = useRef(false);
  const leituraAtual = useRef<AbortController | null>(null);
  const temporizadorResposta = useRef<ReturnType<typeof setTimeout> | null>(null);
  useEffect(() => () => {
    leituraAtual.current?.abort();
    if (temporizadorResposta.current !== null) clearTimeout(temporizadorResposta.current);
  }, []);
  useEffect(() => {
    let ativo = true;
    const atualizar = (reduzido: boolean) => { if (ativo) definirReduzirMovimento(reduzido); };
    const evento = AccessibilityInfo.addEventListener("reduceMotionChanged", atualizar);
    void AccessibilityInfo.isReduceMotionEnabled().then(atualizar).catch(() => {});
    return () => { ativo = false; evento.remove(); };
  }, []);
  const grupo = obterGrupoEtapa(estado.etapa);
  const resumo = resumirRegistros(estado.registros);
  const valorCampo = correcao?.valor ?? resposta;
  const aguardandoResposta = transicao !== null;
  const temCampo = !aguardandoResposta && (correcao !== null || estado.etapa === "nascimento" || estado.etapa === "avaliacao");
  const podeEnviar = temCampo && !ocupado && valorCampo.trim().length > 0;
  const podeCorrigirIdentificacao = estado.etapa === "avaliacao" || estado.etapa === "fotos";
  const tituloCorrecao = correcao?.campo === "nascimento" ? "Nova data de nascimento" : "Nova data da avaliação";
  const emConferencia = estado.etapa === "revisao" || estado.etapa === "resultado";
  const mensagensDaEtapa = obterMensagensDaEtapa(estado);
  const mensagensVisiveis = transicao?.mensagens ?? estado.mensagens;
  const pergunta = mensagensDaEtapa[0].texto.replaceAll("**", "");
  const areaVisivelWeb = useAreaVisivelWeb(temCampo || mostrarCorrecao);
  const tituloCabecalho = estado.etapa === "inicio" ? "Novo atendimento" : grupo === 2 ? "Revisão" : grupos[grupo];

  useEffect(() => {
    if (!mostrarCorrecao || !areaVisivelWeb) return;
    const quadro = requestAnimationFrame(() => {
      const campo = document.activeElement;
      if (campo?.matches("input, textarea")) campo.scrollIntoView({ block: "nearest", inline: "nearest" });
    });
    return () => cancelAnimationFrame(quadro);
  }, [mostrarCorrecao, areaVisivelWeb]);

  function rolarAoFim(animado = false) {
    acompanhandoConversa.current = true;
    definirLongeDoFim(false);
    rolagem.current?.scrollToEnd({ animated: animado && !reduzirMovimento });
  }

  function acompanharConversa() {
    if (acompanhandoConversa.current) rolarAoFim();
  }

  function editarRascunho(campos: Partial<RascunhoAtendimento>) {
    atualizarRascunho(rascunho.id, (anterior) => ({ ...anterior, ...campos }));
  }

  function atualizarFotos(atualizar: (fotos: FotoCartao[]) => FotoCartao[]) {
    atualizarRascunho(rascunho.id, (anterior) => ({ ...anterior, estado: { ...anterior.estado, fotos: atualizar(anterior.estado.fotos) } }));
  }

  function voltarAoInicio() {
    Keyboard.dismiss();
    leituraAtual.current?.abort();
    if (estado.etapa === "inicio" && temporizadorResposta.current !== null) {
      clearTimeout(temporizadorResposta.current);
      temporizadorResposta.current = null;
      definirTransicao(null);
    }
    if (router.canGoBack()) router.back();
    else router.replace("/(tabs)");
  }

  function apresentarResposta(proximo: EstadoAtendimento) {
    if (temporizadorResposta.current !== null || proximo === estado) return;
    const entregandoCodigo = estado.etapa === "inicio";
    const indiceResposta = proximo.mensagens.findIndex((mensagem, indice) => indice >= estado.mensagens.length && mensagem.autor === "assistente");
    const inicioResposta = indiceResposta === -1 ? proximo.mensagens.length : indiceResposta;
    rolarAoFim();
    definirTransicao({ anterior: estado, mensagens: proximo.mensagens.slice(0, inicioResposta) });
    if (!entregandoCodigo) editarRascunho({ estado: proximo });
    temporizadorResposta.current = setTimeout(() => {
      temporizadorResposta.current = null;
      if (!entregandoCodigo || navegacao.isFocused()) {
        const enviadoEm = Date.now();
        const mensagens = proximo.mensagens.map((mensagem, indice) => indice >= inicioResposta ? { ...mensagem, enviadoEm } : mensagem);
        editarRascunho({ estado: { ...proximo, mensagens } });
      }
      definirTransicao(null);
    }, 500);
  }

  function aoRolar({ nativeEvent }: NativeSyntheticEvent<NativeScrollEvent>) {
    const { contentOffset, contentSize, layoutMeasurement } = nativeEvent;
    const voltandoNoHistorico = contentOffset.y < ultimoDeslocamento.current;
    ultimoDeslocamento.current = contentOffset.y;
    const pertoDoFim = contentSize.height - layoutMeasurement.height - contentOffset.y <= tema.espacamentos.rodape * 2;
    // O conteúdo pode crescer antes de a rolagem acompanhar a conversa.
    if (!pertoDoFim && !voltandoNoHistorico) return;
    if (acompanhandoConversa.current === pertoDoFim) return;
    acompanhandoConversa.current = pertoDoFim;
    definirLongeDoFim(!pertoDoFim);
  }

  function abrirCorrecao() {
    definirErroCorrecao("");
    definirMostrarCorrecao(true);
  }

  function salvarCorrecoes(linhas: AplicacaoParaConferencia[]) {
    try {
      const corrigido = corrigirAplicacoes(estado, linhas);
      apresentarResposta(corrigido);
      definirMostrarCorrecao(false);
      definirErroCorrecao("");
      definirErro("");
      Keyboard.dismiss();
    } catch (falha) {
      definirErroCorrecao(falha instanceof Error ? falha.message : "Não foi possível salvar as correções.");
    }
  }

  function avancar(valor = resposta) {
    if (temporizadorResposta.current !== null) return;
    try {
      const proximo = responderEtapa(estado, valor);
      apresentarResposta(proximo);
      editarRascunho({ resposta: "" });
      definirErro("");
      Keyboard.dismiss();
    } catch (falha) {
      definirErro(falha instanceof Error ? falha.message : "Não foi possível registrar a resposta.");
    }
  }

  function iniciarCorrecao(campo: CampoIdentificacao) {
    rolarAoFim();
    editarRascunho({ correcao: { campo, valor: exibirData(estado[campo]) } });
    definirErro("");
  }

  function encerrarCorrecao() {
    editarRascunho({ correcao: null });
    definirErro("");
    Keyboard.dismiss();
  }

  function enviarResposta() {
    if (!correcao) { avancar(); return; }
    try {
      const corrigido = corrigirDataIdentificacao(estado, correcao.campo, correcao.valor);
      apresentarResposta(corrigido);
      encerrarCorrecao();
    } catch (falha) {
      definirErro(falha instanceof Error ? falha.message : "Não foi possível corrigir a data.");
    }
  }

  async function anexarFotos(origem: "galeria" | "camera") {
    if (seletorAberto.current) return;
    seletorAberto.current = true;
    definirOcupado(true);
    definirErro("");
    try {
      if (origem === "camera" && Platform.OS !== "web") {
        const permissao = await SeletorImagens.requestCameraPermissionsAsync();
        if (!permissao.granted) {
          definirErro(permissao.canAskAgain ? "Permita o acesso à câmera para fotografar o cartão ou selecione fotos da galeria." : "O acesso à câmera está bloqueado. Ative a permissão nas configurações do aparelho ou selecione fotos da galeria.");
          return;
        }
      }
      const resultado = origem === "camera"
        ? await SeletorImagens.launchCameraAsync({ mediaTypes: ["images"], cameraType: SeletorImagens.CameraType.back, quality: 1, exif: false, allowsEditing: false })
        : await SeletorImagens.launchImageLibraryAsync({ mediaTypes: ["images"], allowsMultipleSelection: true, quality: 1, exif: false });
      if (!resultado.canceled) {
        definirFotosParaEditar(resultado.assets);
      }
    } catch {
      definirErro(origem === "camera" ? "Não foi possível abrir a câmera. Verifique a permissão ou selecione fotos da galeria." : "Não foi possível abrir as fotos. Verifique a permissão de acesso às imagens e tente novamente.");
    } finally {
      seletorAberto.current = false;
      definirOcupado(false);
    }
  }

  function confirmarFoto(uri: string) {
    rolarAoFim();
    atualizarFotos((fotos) => [...fotos, { uri, nome: `Foto ${fotos.length + 1}` }]);
    definirFotosParaEditar((fotos) => fotos.slice(1));
  }

  async function lerFotos() {
    if (leituraAtual.current || ocupado || !estado.fotos.length) return;
    const cancelamento = new AbortController();
    const solicitadoEm = Date.now();
    rolarAoFim();
    leituraAtual.current = cancelamento;
    definirOcupado(true);
    definirProcessandoFotos(true);
    definirErro("");
    try {
      const resultado = await processarCartao(estado.fotos, cancelamento.signal);
      if (cancelamento.signal.aborted) return;
      const proximo = receberLeitura(estado, resultado, solicitadoEm);
      rolarAoFim();
      atualizarRascunho(rascunho.id, (anterior) => anterior.estado === estado ? { ...anterior, estado: proximo } : anterior);
    } catch (falha) {
      if (!cancelamento.signal.aborted) definirErro(falha instanceof Error ? falha.message : "Não foi possível ler o cartão. Tente novamente.");
    } finally {
      if (leituraAtual.current === cancelamento) leituraAtual.current = null;
      if (!cancelamento.signal.aborted) { definirOcupado(false); definirProcessandoFotos(false); }
    }
  }

  function cancelarLeitura() {
    leituraAtual.current?.abort();
    leituraAtual.current = null;
    definirOcupado(false);
    definirProcessandoFotos(false);
    definirErro("Leitura cancelada. Suas fotos foram mantidas para tentar novamente.");
  }

  function voltarFotos() {
    apresentarResposta(voltarParaFotos(estado));
    definirErro("");
  }

  async function exportar() {
    definirOcupado(true);
    definirErro("");
    try {
      await exportarTranscricao(estado);
    } catch (falha) {
      definirErro(falha instanceof Error ? falha.message : "Não foi possível exportar a transcrição.");
    } finally {
      definirOcupado(false);
    }
  }

  function atualizarResposta(valor: string) {
    const data = formatarEntradaData(valor);
    if (correcao) editarRascunho({ correcao: { ...correcao, valor: data } });
    else editarRascunho({ resposta: data });
    definirErro("");
  }

  return (
    <SafeAreaView style={estilos.tela}>
      <KeyboardAvoidingView style={[estilos.teclado, !mostrarCorrecao && areaVisivelWeb]} behavior={ajusteTeclado}>
        <View style={estilos.cabecalho}>
          <View style={estilos.cabecalhoLinha}>
            <Pressable accessibilityRole="button" accessibilityLabel="Voltar ao início"
              style={({ pressed }) => [estilos.iconeBotao, pressed && estilos.pressionado]} onPress={voltarAoInicio}>
              <ArrowLeft size={tema.icones.medio} color={tema.cores.conversa.acento} />
            </Pressable>
            <View style={estilos.identidade}>
              <View style={estilos.linhaTitulo}>
                <Text accessibilityRole="header" style={estilos.nome}>{tituloCabecalho}</Text>
                <Text aria-hidden style={estilos.contadorEtapa}>{grupo + 1}/{grupos.length}</Text>
              </View>
              {estado.codigo ? <Text style={estilos.codigoCaso} accessibilityLabel={`Código do caso ${estado.codigo}`}>{estado.codigo}</Text> : null}
            </View>
            <Pressable accessibilityRole="button" accessibilityLabel="Informações do atendimento"
              style={({ pressed }) => [estilos.iconeBotao, pressed && estilos.pressionado]} onPress={() => definirMostrarInformacoes(true)}>
              <Info size={tema.icones.pequeno} color={tema.cores.conversa.acento} />
            </Pressable>
          </View>
          <View style={estilos.segmentos} accessible accessibilityRole="progressbar"
            accessibilityLabel={grupos[grupo]} aria-valuemin={0} aria-valuemax={grupos.length} aria-valuenow={grupo + 1}
            aria-valuetext={`Etapa ${grupo + 1} de ${grupos.length}`}>
            {grupos.map((etapa, indice) => <View key={etapa} style={[estilos.segmento, indice < grupo && estilos.segmentoConcluido, indice === grupo && estilos.segmentoAtual]} />)}
          </View>
        </View>

        <View style={estilos.conversa}>
          <ScrollView ref={rolagem} style={estilos.conversa} contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled"
            keyboardDismissMode={Platform.OS === "web" ? "none" : Platform.OS === "ios" ? "interactive" : "on-drag"}
            onLayout={() => { if (campoFocado) rolarAoFim(); else acompanharConversa(); }}
            onContentSizeChange={acompanharConversa} onScroll={aoRolar} scrollEventThrottle={32}>
            {mensagensVisiveis.map((mensagem, indice) => {
              if (mensagem.autor === "pessoa") return <Mensagem key={indice} mensagem={mensagem} />;
              const anterior = mensagensVisiveis[indice - 1];
              const mostrarAvatar = anterior?.autor !== "assistente" || !!anterior.aviso;
              return <MensagemAssistente key={indice} mensagem={mensagem} mostrarAvatar={mostrarAvatar}
                atual={indice === mensagensVisiveis.length - 1} atraso={mostrarAvatar ? 0 : 100}
                animar={!reduzirMovimento && indice >= mensagensAoAbrir.current} />;
            })}

            {estado.fotos.length > 0 && grupo >= 1 ? (
              <View style={estilos.cartao}>
                <View style={estilos.contexto}><Text style={estilos.autor}>Fotos do cartão</Text><Text style={estilos.status}>{estado.fotos.length} {estado.fotos.length === 1 ? "foto" : "fotos"}</Text></View>
                <ScrollView horizontal contentContainerStyle={estilos.fotos} keyboardShouldPersistTaps="handled">
                  {estado.fotos.map((foto, indice) => (
                    <View key={`${foto.uri}-${indice}`} style={estilos.foto}>
                      <Pressable accessibilityRole="button" accessibilityLabel={`Ampliar ${foto.nome}`} onPress={() => definirFotoAberta(foto)}>
                        <Image source={{ uri: foto.uri }} style={estilos.imagem} resizeMode="contain" accessibilityLabel={foto.nome} />
                      </Pressable>
                      {estado.etapa === "fotos" ? <BotaoConversa texto="Remover" secundario desabilitado={ocupado || aguardandoResposta || !!correcao}
                        aoPressionar={() => atualizarFotos((fotos) => fotos.filter((_, posicaoFoto) => posicaoFoto !== indice).map((foto, posicaoFoto) => ({ ...foto, nome: `Foto ${posicaoFoto + 1}` })))} /> : null}
                    </View>
                  ))}
                </ScrollView>
              </View>
            ) : null}

            {emConferencia ? (
              <View style={estilos.cartao}>
                <Text style={estilos.autor}>Resumo do caso</Text>
                <Text style={estilos.discreto}>Nascimento: {exibirData(estado.nascimento)} · Avaliação: {exibirData(estado.avaliacao)}</Text>
                <TabelaAplicacoes registros={estado.registros} />
                {resumo.total > 0 ? <AvisoConversa><Text style={estilos.discreto}>{`${resumo.total} registro(s), ${resumo.comData} com data e ${resumo.paraRevisar} com leitura pendente ou duvidosa.`}</Text></AvisoConversa> : null}
              </View>
            ) : null}
            {estado.etapa === "resultado" && !aguardandoResposta ? <ResultadoVacinal estado={estado} /> : null}
            {aguardandoResposta || processandoFotos ? <IndicadorResposta lendoFotos={processandoFotos} reduzirMovimento={reduzirMovimento} /> : null}
          </ScrollView>
          {longeDoFim ? <Pressable accessibilityRole="button" accessibilityLabel="Ir para a mensagem mais recente" onPress={() => rolarAoFim(true)}
            style={({ pressed }) => [estilos.irAoFim, pressed && estilos.pressionado]}><ArrowDown size={tema.icones.pequeno} color={tema.cores.marca} /></Pressable> : null}
        </View>

        {!aguardandoResposta ? <View style={estilos.rodape}>
          {erro ? <View style={[estilos.aviso, estilos.avisoErro]} accessibilityRole="alert" accessibilityLiveRegion="assertive">
            <CircleAlert size={tema.icones.pequeno} color={tema.cores.conversa.erro} /><Text style={[estilos.erro, estilos.textoFlexivel]}>{erro}</Text>
          </View> : null}

          {correcao ? <View style={estilos.contexto}>
            <Text accessibilityRole="header" style={estilos.etapa}>{tituloCorrecao}</Text>
            <Pressable accessibilityRole="button" accessibilityLabel="Cancelar correção" style={({ pressed }) => [estilos.corrigir, pressed && estilos.pressionado]} onPress={encerrarCorrecao}>
              <Text style={estilos.textoLink}>Cancelar</Text>
            </Pressable>
          </View> : null}

          {podeCorrigirIdentificacao && !correcao && !processandoFotos ? (
            <ScrollView key={estado.etapa} horizontal accessibilityLabel="Respostas rápidas" style={estilos.faixaRespostasRapidas}
              contentContainerStyle={estilos.respostasRapidas} keyboardShouldPersistTaps="handled">
              {estado.etapa === "fotos" ? <RespostaRapida texto="Corrigir avaliação" principal desabilitada={ocupado} aoPressionar={() => iniciarCorrecao("avaliacao")} /> :
                <RespostaRapida texto="Usar hoje" principal aoPressionar={() => avancar(exibirData(dataLocalHoje()))} />}
              <RespostaRapida texto="Corrigir nascimento" desabilitada={ocupado} aoPressionar={() => iniciarCorrecao("nascimento")} />
            </ScrollView>
          ) : null}

          {estado.etapa === "inicio" ? <BotaoConversa texto="Vamos começar" icone={ArrowRight} aoPressionar={() => avancar()} /> : null}

          {estado.etapa === "fotos" && !correcao ? processandoFotos ? (
            <BotaoConversa texto="Cancelar leitura" icone={X} secundario aoPressionar={cancelarLeitura} />
          ) : <>
            <View style={estilos.opcoes}>
              <BotaoConversa texto={estado.fotos.length ? "Tirar outra foto" : "Tirar foto"} icone={Camera} secundario aoPressionar={() => anexarFotos("camera")} desabilitado={ocupado} />
              <BotaoConversa texto="Galeria" icone={Images} secundario aoPressionar={() => anexarFotos("galeria")} desabilitado={ocupado} />
            </View>
            <BotaoConversa texto="Ler cartão e continuar" icone={ScanLine} aoPressionar={lerFotos} desabilitado={ocupado || !estado.fotos.length} />
          </> : null}

          {emConferencia ? <>
            <View style={estilos.opcoes}>
              {estado.etapa === "revisao" && !estado.registros.length ? <BotaoConversa texto="Voltar às fotos" secundario aoPressionar={voltarFotos} /> : null}
              <BotaoConversa texto={estado.registros.length ? "Corrigir aplicações" : "Adicionar aplicações"} secundario aoPressionar={abrirCorrecao} desabilitado={ocupado} />
            </View>
            {estado.etapa === "revisao" ? <BotaoConversa texto="Concluir conferência" icone={Check} aoPressionar={() => avancar("concluir")} desabilitado={!estado.registros.length} /> :
              <BotaoConversa texto={ocupado ? "Exportando…" : "Exportar CSV"} icone={Download} aoPressionar={exportar} desabilitado={ocupado} />}
          </> : null}

          {temCampo ? <View style={[estilos.compositor, campoFocado && estilos.compositorFocado, erro && estilos.compositorInvalido]}>
            <Calendar size={tema.icones.pequeno} color={campoFocado ? tema.cores.marca : tema.cores.textoSecundario} />
            <TextInput key={correcao?.campo ?? "resposta"} autoFocus={!!correcao} accessibilityLabel={correcao ? tituloCorrecao : pergunta}
              accessibilityState={{ disabled: ocupado }} aria-invalid={!!erro} value={valorCampo} onChangeText={atualizarResposta}
              onFocus={() => { definirCampoFocado(true); rolarAoFim(); }} onBlur={() => definirCampoFocado(false)}
              placeholder="DD/MM/AAAA" editable={!ocupado} placeholderTextColor={tema.cores.textoSecundario} keyboardType="number-pad" autoCorrect={false} maxLength={10}
              style={estilos.campo} returnKeyType="send" onSubmitEditing={podeEnviar ? enviarResposta : undefined} />
            <Pressable accessibilityRole="button" accessibilityLabel={correcao ? "Salvar correção" : "Enviar resposta"}
              accessibilityState={{ disabled: !podeEnviar }} disabled={!podeEnviar} onPress={enviarResposta}
              style={({ pressed }) => [estilos.enviar, !podeEnviar && estilos.desabilitado, pressed && estilos.pressionado]}>
              {correcao ? <Check size={tema.icones.pequeno} color={tema.cores.sobreAcao} /> : <Send size={tema.icones.pequeno} color={tema.cores.sobreAcao} />}
            </Pressable>
          </View> : null}
        </View> : null}
      </KeyboardAvoidingView>

      {fotosParaEditar.length ? <EditorFoto key={fotosParaEditar[0].uri} foto={fotosParaEditar[0]} restantes={fotosParaEditar.length}
        aoConfirmar={confirmarFoto} aoDescartar={() => definirFotosParaEditar((fotos) => fotos.slice(1))} aoCancelar={() => definirFotosParaEditar([])} /> : null}

      <Modal visible={mostrarCorrecao} animationType="slide" onRequestClose={() => definirMostrarCorrecao(false)}>
        <SafeAreaView style={estilos.tela}>
          <KeyboardAvoidingView behavior={ajusteTeclado} style={[estilos.tecladoModal, areaVisivelWeb]}>
            <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={estilos.formularioModal}>
              <BotaoConversa texto="Cancelar" icone={X} secundario aoPressionar={() => definirMostrarCorrecao(false)} />
              <TextoTitulo>Conferência das aplicações</TextoTitulo>
              <Text style={estilos.discreto}>Caso {estado.codigo} · Edite as informações identificadas no cartão.</Text>
              {mostrarCorrecao ? <TabelaAplicacoes registros={estado.registros} editavel aoSalvar={salvarCorrecoes} /> : null}
              {erroCorrecao ? <Text accessibilityRole="alert" accessibilityLiveRegion="assertive" style={estilos.erro}>{erroCorrecao}</Text> : null}
            </ScrollView>
          </KeyboardAvoidingView>
        </SafeAreaView>
      </Modal>

      <Modal visible={mostrarInformacoes} animationType="slide" onRequestClose={() => definirMostrarInformacoes(false)}>
        <SafeAreaView style={estilos.modal}>
          <BotaoConversa texto="Fechar" icone={X} secundario aoPressionar={() => definirMostrarInformacoes(false)} />
          <ScrollView contentContainerStyle={estilos.informacoes}>
            <TextoTitulo>Sobre este atendimento</TextoTitulo>
            <Text style={estilos.texto}>O assistente solicita os dados do caso e as fotos do cartão. O backend envia as imagens para leitura pela Maritaca AI com o modelo Sabiazinho-4. A etapa 3 mostra as aplicações identificadas para revisão e correção por você.</Text>
            <Text style={estilos.texto}>Use casos simulados ou imagens anonimizadas. Evite nomes, CPF ou outros identificadores pessoais.</Text>
            <Text style={estilos.texto}>Ao solicitar a leitura, as fotos são enviadas ao backend e à Maritaca AI. Este aplicativo não salva as fotos nem o resultado no banco. As correções ficam nesta sessão; exporte a transcrição antes de sair.</Text>
            <Text style={estilos.texto}>Registros parciais ou ilegíveis precisam de revisão. Eles não significam que a dose não foi aplicada. O ImuniApoio não substitui avaliação profissional ou os sistemas oficiais de registro.</Text>
          </ScrollView>
        </SafeAreaView>
      </Modal>
      <Modal visible={fotoAberta !== null} animationType="slide" onRequestClose={() => definirFotoAberta(null)}>
        <SafeAreaView style={estilos.modal}>
          <BotaoConversa texto="Fechar foto" icone={X} aoPressionar={() => definirFotoAberta(null)} />
          {fotoAberta ? <Image source={{ uri: fotoAberta.uri }} resizeMode="contain" style={estilos.imagemAmpliada} accessibilityLabel="Foto do cartão ampliada" /> : null}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}
