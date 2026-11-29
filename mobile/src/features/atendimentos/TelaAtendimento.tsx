import { useEffect, useRef, useState, type ComponentRef } from "react";
import { ActivityIndicator, Image, Keyboard, KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, View } from "react-native";
import { Texto as Text, CampoTexto as TextInput } from "@/components/ui/Tipografia";
import { router } from "expo-router";
import { ArrowLeft, Bot, Camera, Download, Info, Paperclip, Send, X } from "lucide-react-native";
import type { LucideIcon } from "lucide-react-native";
import * as SeletorImagens from "expo-image-picker";
import { SafeAreaView } from "react-native-safe-area-context";
import { tema } from "@/constants/tema";
import { TextoTitulo } from "@/components/ui/TextoTitulo";
import { corrigirAplicacoes, criarAtendimento, dataLocalHoje, exibirData, obterGrupoEtapa, obterPergunta, receberLeitura, responderEtapa, resumirRegistros, type AplicacaoParaConferencia, type EstadoAtendimento, type FotoCartao } from "./fluxo";
import { TabelaAplicacoes } from "./TabelaAplicacoes";
import { estilos } from "./estilos";
import { exportarTranscricao } from "./exportar";
import { EditorFoto } from "./EditorFoto";
import { processarCartao } from "./leituraCartao";

function BotaoConversa({ texto, aoPressionar, secundario = false, desabilitado = false, icone: Icone }: {
  texto: string; aoPressionar: () => void; secundario?: boolean; desabilitado?: boolean; icone?: LucideIcon;
}) {
  return (
    <Pressable accessibilityRole="button" accessibilityState={{ disabled: desabilitado }} disabled={desabilitado} onPress={aoPressionar}
      style={({ pressed }) => [estilos.botao, secundario && estilos.botaoSecundario, pressed && estilos.pressionado, desabilitado && estilos.desabilitado]}>
      {Icone ? <Icone size={tema.icones.pequeno} color={secundario ? tema.cores.conversa.acento : tema.cores.sobreAcao} /> : null}
      <Text style={[estilos.textoBotao, secundario && estilos.textoBotaoSecundario]}>{texto}</Text>
    </Pressable>
  );
}

function Mensagem({ texto, pessoa = false }: { texto: string; pessoa?: boolean }) {
  return (
    <View style={[estilos.linhaMensagem, pessoa && estilos.linhaPessoa]}>
      {!pessoa ? <View style={estilos.avatarMensagem}><Bot size={tema.icones.medio} color={tema.cores.conversa.acento} /></View> : null}
      <View style={[estilos.balao, pessoa && estilos.resposta]}>
        <Text accessibilityLabel={`${pessoa ? "Você" : "Assistente"}: ${texto}`} style={[estilos.texto, pessoa && estilos.textoPessoa]}>{texto}</Text>
      </View>
    </View>
  );
}

const grupos = ["Identificação", "Fotos do cartão", "Revisão das aplicações", "Conferência"];
const camposTexto = ["nascimento", "avaliacao"];

export default function TelaAtendimento() {
  const [historico, definirHistorico] = useState<EstadoAtendimento[]>(() => [criarAtendimento()]);
  const [resposta, definirResposta] = useState("");
  const [erro, definirErro] = useState("");
  const [ocupado, definirOcupado] = useState(false);
  const [processandoFotos, definirProcessandoFotos] = useState(false);
  const [fotoAberta, definirFotoAberta] = useState<FotoCartao | null>(null);
  const [fotosParaEditar, definirFotosParaEditar] = useState<SeletorImagens.ImagePickerAsset[]>([]);
  const [mostrarInformacoes, definirMostrarInformacoes] = useState(false);
  const [mostrarCorrecao, definirMostrarCorrecao] = useState(false);
  const [erroCorrecao, definirErroCorrecao] = useState("");
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const seletorAberto = useRef(false);
  const leituraAtual = useRef<AbortController | null>(null);
  useEffect(() => () => leituraAtual.current?.abort(), []);
  const estado = historico[historico.length - 1];
  const grupo = obterGrupoEtapa(estado.etapa);
  const resumo = resumirRegistros(estado.registros);
  const ehData = camposTexto.includes(estado.etapa);
  const temCampo = camposTexto.includes(estado.etapa);
  const podeEnviar = temCampo && !ocupado && resposta.trim().length > 0;
  const emConferencia = estado.etapa === "revisao" || estado.etapa === "resultado";

  function abrirCorrecao() {
    definirErroCorrecao("");
    definirMostrarCorrecao(true);
  }

  function salvarCorrecoes(linhas: AplicacaoParaConferencia[]) {
    try {
      const corrigido = corrigirAplicacoes(estado, linhas);
      definirHistorico((anterior) => [...anterior, corrigido]);
      definirMostrarCorrecao(false);
      definirErroCorrecao("");
      definirErro("");
      Keyboard.dismiss();
    } catch (falha) {
      definirErroCorrecao(falha instanceof Error ? falha.message : "Não foi possível salvar as correções.");
    }
  }

  function avancar(valor = resposta) {
    try {
      const proximo = responderEtapa(estado, valor);
      definirHistorico((anterior) => [...anterior, proximo]);
      definirResposta("");
      definirErro("");
      Keyboard.dismiss();
    } catch (falha) {
      definirErro(falha instanceof Error ? falha.message : "Não foi possível registrar a resposta.");
    }
  }

  function voltar() {
    if (historico.length <= 1) return;
    const ultimaResposta = estado.mensagens.at(-1)?.texto ?? "";
    const anterior = historico[historico.length - 2];
    const respostaAnterior = camposTexto.includes(anterior.etapa) ? ultimaResposta : "";
    definirResposta(["Dose não identificada", "Data não identificada", "Sem observação"].includes(respostaAnterior) ? "" : respostaAnterior);
    definirHistorico((itens) => itens.slice(0, -1));
    definirErro("");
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
    definirHistorico((anterior) => anterior.map((item, indice) => {
      if (indice !== anterior.length - 1 || item.etapa !== "fotos") return item;
      return { ...item, fotos: [...item.fotos, { uri, nome: `Foto ${item.fotos.length + 1}` }] };
    }));
    definirFotosParaEditar((fotos) => fotos.slice(1));
  }

  async function lerFotos() {
    if (leituraAtual.current || ocupado || !estado.fotos.length) return;
    const cancelamento = new AbortController();
    leituraAtual.current = cancelamento;
    definirOcupado(true);
    definirProcessandoFotos(true);
    definirErro("");
    try {
      const resultado = await processarCartao(estado.fotos, cancelamento.signal);
      if (cancelamento.signal.aborted) return;
      const proximo = receberLeitura(estado, resultado);
      definirHistorico((anterior) => anterior.at(-1) === estado ? [...anterior, proximo] : anterior);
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
    const posicao = historico.findLastIndex((item) => item.etapa === "fotos");
    if (posicao >= 0) definirHistorico((anterior) => anterior.slice(0, posicao + 1));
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
    if (ehData) {
      const numeros = valor.replace(/\D/g, "").slice(0, 8);
      definirResposta(numeros.replace(/^(\d{2})(\d)/, "$1/$2").replace(/^(\d{2}\/\d{2})(\d)/, "$1/$2"));
    } else definirResposta(valor);
    definirErro("");
  }

  return (
    <SafeAreaView style={estilos.tela}>
      <KeyboardAvoidingView style={estilos.teclado} behavior={Platform.OS === "ios" ? "padding" : "height"}>
        <View style={estilos.cabecalho}>
          <Pressable accessibilityRole="button" accessibilityLabel="Voltar ao início" disabled={ocupado} style={estilos.iconeBotao} onPress={() => router.back()}>
            <ArrowLeft size={tema.icones.medio} color={tema.cores.texto} />
          </Pressable>
          <View style={estilos.avatar}><Bot size={tema.icones.medio} color={tema.cores.conversa.acento} /></View>
          <View style={estilos.identidade}>
            <Text style={estilos.nome}>ImuniApoio</Text>
            <Text style={estilos.status}>Assistente de atendimento</Text>
          </View>
          <Pressable accessibilityRole="button" accessibilityLabel="Informações do atendimento" style={estilos.iconeBotao} onPress={() => definirMostrarInformacoes(true)}>
            <Info size={tema.icones.pequeno} color={tema.cores.textoSecundario} />
          </Pressable>
        </View>

        <ScrollView ref={rolagem} style={estilos.conversa} contentContainerStyle={estilos.conteudo} keyboardShouldPersistTaps="handled"
          onContentSizeChange={() => rolagem.current?.scrollToEnd({ animated: true })}>
          <Text style={estilos.marcador}>Novo atendimento</Text>
          {estado.mensagens.map((mensagem, indice) => <Mensagem key={indice} pessoa={mensagem.autor === "pessoa"} texto={mensagem.texto} />)}
          <View accessibilityLiveRegion="polite"><Mensagem texto={obterPergunta(estado)} /></View>
          {estado.etapa === "inicio" ? <Mensagem texto="Depois de adicionar as fotos, solicite a leitura do cartão. As imagens serão enviadas pelo servidor à Maritaca AI, e as aplicações identificadas preencherão a tabela para você conferir e corrigir." /> : null}

          {estado.fotos.length > 0 && grupo >= 1 ? (
            <View style={estilos.formulario}>
              <Text style={estilos.discreto}>Cartão de vacinação · toque na foto para ampliar</Text>
              <ScrollView horizontal contentContainerStyle={estilos.fotos}>
                {estado.fotos.map((foto, indice) => (
                  <View key={`${foto.uri}-${indice}`} style={estilos.foto}>
                    <Pressable accessibilityRole="button" accessibilityLabel={`Ampliar ${foto.nome}`} onPress={() => definirFotoAberta(foto)}>
                      <Image source={{ uri: foto.uri }} style={estilos.imagem} resizeMode="contain" accessibilityLabel={foto.nome} />
                    </Pressable>
                    {estado.etapa === "fotos" ? <BotaoConversa texto="Remover" secundario desabilitado={ocupado} aoPressionar={() => definirHistorico((itens) => itens.map((item, posicao) => posicao === itens.length - 1 ? { ...item, fotos: item.fotos.filter((_, posicaoFoto) => posicaoFoto !== indice).map((foto, posicaoFoto) => ({ ...foto, nome: `Foto ${posicaoFoto + 1}` })) } : item))} /> : null}
                  </View>
                ))}
              </ScrollView>
            </View>
          ) : null}

          {emConferencia ? (
            <View style={estilos.formulario}>
              <Text style={estilos.autor}>Resumo do caso {estado.codigo}</Text>
              <Text style={estilos.discreto}>Nascimento: {exibirData(estado.nascimento)} · Avaliação: {exibirData(estado.avaliacao)}</Text>
              <TabelaAplicacoes registros={estado.registros} />
              <BotaoConversa texto="Corrigir aplicações na tabela" secundario aoPressionar={abrirCorrecao} />
              {resumo.total > 0 ? <Mensagem texto={`${resumo.total} registro(s), ${resumo.comData} com data e ${resumo.paraRevisar} com leitura pendente ou duvidosa. Este resumo não classifica doses pendentes nem substitui a avaliação profissional.`} /> : null}
            </View>
          ) : null}
        </ScrollView>

        <View style={estilos.rodape}>
          <View style={estilos.contexto}>
            <Text style={estilos.etapa}>{grupos[grupo]} · {grupo + 1} de 4</Text>
            {historico.length > 1 ? <Pressable accessibilityRole="button" disabled={ocupado} style={estilos.corrigir} onPress={emConferencia ? abrirCorrecao : voltar}><Text style={estilos.textoLink}>{emConferencia ? "Corrigir aplicações" : "Corrigir resposta"}</Text></Pressable> : null}
          </View>

          {estado.etapa === "fotos" ? <View style={estilos.acoesFotos}>
            <View style={estilos.origensFotos}>
              <BotaoConversa texto={estado.fotos.length ? "Tirar outra foto" : "Tirar foto"} icone={Camera} secundario aoPressionar={() => anexarFotos("camera")} desabilitado={ocupado} />
              <BotaoConversa texto="Galeria" icone={Paperclip} secundario aoPressionar={() => anexarFotos("galeria")} desabilitado={ocupado} />
            </View>
            {processandoFotos ? <ActivityIndicator color={tema.cores.marca} accessibilityLabel="Lendo as fotos do cartão" /> : null}
            <Text accessibilityLiveRegion="polite" style={estilos.discreto}>{processandoFotos ? "Lendo as fotos e organizando as aplicações. Aguarde…" : ocupado ? "Aguardando fotos…" : estado.fotos.length ? `${estado.fotos.length} foto(s) adicionada(s). Você pode incluir mais antes de continuar.` : "Adicione pelo menos uma foto do cartão para continuar."}</Text>
            <Text style={estilos.notaRodape}>As fotos serão enviadas à Maritaca AI para leitura. Confira os resultados antes de concluir.</Text>
            <BotaoConversa texto={processandoFotos ? "Lendo cartão…" : "Ler cartão e continuar"} aoPressionar={lerFotos} desabilitado={ocupado || !estado.fotos.length} />
            {processandoFotos ? <BotaoConversa texto="Cancelar leitura" secundario aoPressionar={cancelarLeitura} /> : null}
          </View> : null}

          {estado.etapa !== "nascimento" && estado.etapa !== "fotos" ? <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={estilos.opcoes} keyboardShouldPersistTaps="handled">
            {estado.etapa === "inicio" ? <BotaoConversa texto="Vamos começar" aoPressionar={() => avancar()} /> : null}
            {estado.etapa === "avaliacao" ? <BotaoConversa texto={`Usar hoje (${exibirData(dataLocalHoje())})`} secundario aoPressionar={() => avancar(exibirData(dataLocalHoje()))} /> : null}
            {estado.etapa === "revisao" ? <>
              {!estado.registros.length ? <BotaoConversa texto="Voltar às fotos" secundario aoPressionar={voltarFotos} /> : null}
              <BotaoConversa texto="Abrir tabela de revisão" secundario aoPressionar={abrirCorrecao} />
              <BotaoConversa texto="Concluir conferência" aoPressionar={() => avancar("concluir")} desabilitado={!estado.registros.length} />
            </> : null}
            {estado.etapa === "resultado" ? <BotaoConversa texto={ocupado ? "Exportando…" : "Exportar CSV"} icone={Download} aoPressionar={exportar} desabilitado={ocupado} /> : null}
          </ScrollView> : null}

          {erro ? <Text accessibilityRole="alert" accessibilityLiveRegion="assertive" style={estilos.erro}>{erro}</Text> : null}
          {temCampo ? <View style={estilos.compositor}>
            <TextInput key={estado.etapa} accessibilityLabel={obterPergunta(estado)} value={resposta} onChangeText={atualizarResposta}
              placeholder={ehData ? "DD/MM/AAAA" : "Escreva sua mensagem…"}
              editable={!ocupado} placeholderTextColor={tema.cores.textoSecundario} keyboardType={ehData ? "number-pad" : "default"}
              autoCapitalize="sentences" autoCorrect={false}
              maxLength={ehData ? 10 : 500}
              style={estilos.campo} returnKeyType="send" onSubmitEditing={podeEnviar ? () => avancar() : undefined} />
            <Pressable accessibilityRole="button" accessibilityLabel="Enviar resposta" accessibilityState={{ disabled: !podeEnviar }} disabled={!podeEnviar} onPress={() => avancar()}
              style={({ pressed }) => [estilos.enviar, !podeEnviar && estilos.desabilitado, pressed && estilos.pressionado]}>
              <Send size={tema.icones.pequeno} color={tema.cores.sobreAcao} />
            </Pressable>
          </View> : null}
          <Text style={estilos.notaRodape}>Leitura automática · confira cada aplicação</Text>
        </View>
      </KeyboardAvoidingView>

      {fotosParaEditar.length ? <EditorFoto key={fotosParaEditar[0].uri} foto={fotosParaEditar[0]} restantes={fotosParaEditar.length}
        aoConfirmar={confirmarFoto} aoDescartar={() => definirFotosParaEditar((fotos) => fotos.slice(1))} aoCancelar={() => definirFotosParaEditar([])} /> : null}

      <Modal visible={mostrarCorrecao} animationType="slide" onRequestClose={() => definirMostrarCorrecao(false)}>
        <SafeAreaView style={estilos.modal}>
          <BotaoConversa texto="Cancelar" icone={X} secundario aoPressionar={() => definirMostrarCorrecao(false)} />
          <TextoTitulo>Conferência das aplicações</TextoTitulo>
          <Text style={estilos.discreto}>Caso {estado.codigo} · Edite as informações identificadas no cartão.</Text>
          <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={estilos.formulario}>
            {mostrarCorrecao ? <TabelaAplicacoes registros={estado.registros} editavel aoSalvar={salvarCorrecoes} /> : null}
            {erroCorrecao ? <Text accessibilityRole="alert" accessibilityLiveRegion="assertive" style={estilos.erro}>{erroCorrecao}</Text> : null}
          </ScrollView>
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
