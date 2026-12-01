import { useEffect, useRef, useState, type ComponentRef } from "react";
import { Image, Keyboard, KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, useWindowDimensions, View } from "react-native";
import { Texto as Text, CampoTexto as TextInput } from "@/components/ui/Tipografia";
import { router } from "expo-router";
import { ArrowRight, Eye, EyeOff, LockKeyhole, Mail } from "lucide-react-native";
import { SafeAreaView } from "react-native-safe-area-context";
import { TextoTitulo } from "@/components/ui/TextoTitulo";
import type { Tema } from "@/constants/tema";
import { useEstilosTema } from "@/stores/tema";

type ErrosFormulario = { email?: string; senha?: string };

export default function TelaLogin() {
  const { tema, estilos } = useEstilosTema(criarEstilos);
  const [email, definirEmail] = useState("");
  const [senha, definirSenha] = useState("");
  const [senhaVisivel, definirSenhaVisivel] = useState(false);
  const [campoFocado, definirCampoFocado] = useState<"email" | "senha" | null>(null);
  const [erros, definirErros] = useState<ErrosFormulario>({});
  const [tecladoVisivel, definirTecladoVisivel] = useState(false);
  const [alturaDisponivelWeb, definirAlturaDisponivelWeb] = useState<number | null>(null);
  const rolagem = useRef<ComponentRef<typeof ScrollView>>(null);
  const campoSenha = useRef<ComponentRef<typeof TextInput>>(null);
  const campoEmail = useRef<ComponentRef<typeof TextInput>>(null);
  const { width: largura, height: altura } = useWindowDimensions();
  const modoDigitacao = tecladoVisivel || (campoFocado !== null && altura < tema.login.alturaCompacta);
  const larguraLogo = Math.min(largura - tema.espacamentos.pagina * 2, modoDigitacao ? tema.login.larguraLogoCompacta : tema.login.larguraLogo);

  useEffect(() => {
    const mostrar = () => definirTecladoVisivel(true);
    const ocultar = () => definirTecladoVisivel(false);
    const eventos = [
      Keyboard.addListener("keyboardWillShow", mostrar),
      Keyboard.addListener("keyboardDidShow", mostrar),
      Keyboard.addListener("keyboardWillHide", ocultar),
      Keyboard.addListener("keyboardDidHide", ocultar)
    ];
    return () => eventos.forEach((evento) => evento.remove());
  }, []);

  useEffect(() => {
    if (Platform.OS !== "web" || !window.visualViewport) return;
    const viewport = window.visualViewport;
    const ajustarAltura = () => {
      const tecladoAberto = campoFocado !== null && viewport.height < window.innerHeight - tema.login.alturaMinimaTeclado;
      definirAlturaDisponivelWeb(tecladoAberto ? viewport.height : null);
      definirTecladoVisivel(tecladoAberto);
    };
    ajustarAltura();
    viewport.addEventListener("resize", ajustarAltura);
    return () => viewport.removeEventListener("resize", ajustarAltura);
  }, [campoFocado]);

  function ajustarRolagem() {
    if (!modoDigitacao || !campoFocado) return;
    if (campoFocado === "senha") rolagem.current?.scrollToEnd({ animated: true });
    else rolagem.current?.scrollTo({ y: 0, animated: true });
  }

  useEffect(() => {
    if (!modoDigitacao || !campoFocado) return;
    const quadro = requestAnimationFrame(() => {
      if (campoFocado === "senha") rolagem.current?.scrollToEnd({ animated: true });
      else rolagem.current?.scrollTo({ y: 0, animated: true });
    });
    return () => cancelAnimationFrame(quadro);
  }, [modoDigitacao, campoFocado]);

  function entrar() {
    const validacao: ErrosFormulario = {};
    if (!email.trim()) validacao.email = "Informe seu e-mail.";
    else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) validacao.email = "Informe um e-mail válido.";
    if (!senha.trim()) validacao.senha = "Informe sua senha.";
    definirErros(validacao);
    if (validacao.email) { campoEmail.current?.focus(); return; }
    if (validacao.senha) { campoSenha.current?.focus(); return; }
    Keyboard.dismiss();
    router.replace("/(tabs)");
  }

  return (
    <SafeAreaView style={estilos.tela}>
      <KeyboardAvoidingView style={[estilos.teclado, alturaDisponivelWeb !== null && { maxHeight: alturaDisponivelWeb }]} behavior={Platform.OS === "ios" ? "padding" : undefined}>
        <ScrollView ref={rolagem} style={estilos.areaRolagem} keyboardShouldPersistTaps="handled" keyboardDismissMode={Platform.OS === "web" ? "none" : Platform.OS === "ios" ? "interactive" : "on-drag"}
          contentContainerStyle={[estilos.rolagem, modoDigitacao && estilos.rolagemDigitacao]} onContentSizeChange={ajustarRolagem}>
          <View style={[estilos.container, modoDigitacao && estilos.containerDigitacao]}>
            <View style={estilos.apresentacao}>
              <Image source={require("../../../assets/mascote-imuneApoio.png")} resizeMode="contain"
                style={[estilos.logo, { width: larguraLogo, height: larguraLogo / tema.inicio.proporcaoLogo }]} accessibilityLabel="Logo ImuniApoio" />
              {!modoDigitacao ? <View style={estilos.boasVindas}>
                <Text style={estilos.etiqueta}>BEM-VINDO AO IMUNIAPOIO</Text>
                <TextoTitulo variante="destaque" style={estilos.titulo}>Bom ter você por aqui.</TextoTitulo>
                <Text style={estilos.subtitulo}>Acesse sua conta para começar a conferência do cartão de vacinação.</Text>
              </View> : null}
            </View>

            <View style={estilos.formulario}>
              <View style={estilos.grupoCampo}>
                <Text nativeID="rotulo-email" style={estilos.rotulo}>E-mail</Text>
                <View style={[estilos.campo, campoFocado === "email" && estilos.campoFocado, erros.email && estilos.campoInvalido]}>
                  <Mail size={tema.icones.pequeno} color={campoFocado === "email" ? tema.cores.marca : tema.cores.textoSecundario} />
                  <TextInput ref={campoEmail} accessibilityLabel="E-mail" aria-labelledby="rotulo-email" aria-invalid={!!erros.email}
                    value={email} onChangeText={(valor) => { definirEmail(valor); definirErros((anteriores) => ({ ...anteriores, email: undefined })); }}
                    onFocus={() => definirCampoFocado("email")} onBlur={() => definirCampoFocado(null)}
                    placeholder="seuemail@exemplo.com" placeholderTextColor={tema.cores.textoSecundario}
                    keyboardType="email-address" autoCapitalize="none" autoCorrect={false} autoComplete="email" textContentType="emailAddress"
                    returnKeyType="next" submitBehavior="submit" onSubmitEditing={() => campoSenha.current?.focus()} style={estilos.entrada} />
                </View>
                {erros.email ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={estilos.erro}>{erros.email}</Text> : null}
              </View>

              <View style={estilos.grupoCampo}>
                <Text nativeID="rotulo-senha" style={estilos.rotulo}>Senha</Text>
                <View style={[estilos.campo, campoFocado === "senha" && estilos.campoFocado, erros.senha && estilos.campoInvalido]}>
                  <LockKeyhole size={tema.icones.pequeno} color={campoFocado === "senha" ? tema.cores.marca : tema.cores.textoSecundario} />
                  <TextInput ref={campoSenha} accessibilityLabel="Senha" aria-labelledby="rotulo-senha" aria-invalid={!!erros.senha}
                    value={senha} onChangeText={(valor) => { definirSenha(valor); definirErros((anteriores) => ({ ...anteriores, senha: undefined })); }}
                    onFocus={() => definirCampoFocado("senha")} onBlur={() => definirCampoFocado(null)}
                    placeholder="Digite sua senha" placeholderTextColor={tema.cores.textoSecundario} secureTextEntry={!senhaVisivel}
                    autoCapitalize="none" autoCorrect={false} autoComplete="current-password" textContentType="password"
                    returnKeyType="go" onSubmitEditing={entrar} style={estilos.entrada} />
                  <Pressable accessibilityRole="button" accessibilityLabel={senhaVisivel ? "Ocultar senha" : "Mostrar senha"}
                    onPress={() => { definirSenhaVisivel((visivel) => !visivel); campoSenha.current?.focus(); }} style={estilos.visibilidade}>
                    {senhaVisivel ? <EyeOff size={tema.icones.pequeno} color={tema.cores.textoSecundario} /> : <Eye size={tema.icones.pequeno} color={tema.cores.textoSecundario} />}
                  </Pressable>
                </View>
                {erros.senha ? <Text accessibilityRole="alert" accessibilityLiveRegion="polite" style={estilos.erro}>{erros.senha}</Text> : null}
              </View>

              <Pressable accessibilityRole="button" accessibilityLabel="Entrar" onPress={entrar} style={({ pressed }) => [estilos.botao, pressed && estilos.pressionado]}>
                <Text style={estilos.textoBotao}>Entrar</Text><ArrowRight size={tema.icones.pequeno} color={tema.cores.sobreAcao} />
              </Pressable>
            </View>

            {!modoDigitacao ? <View style={estilos.rodape}>
              <View style={estilos.faixa} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
                <View style={estilos.faixaAzul} /><View style={estilos.faixaVerde} /><View style={estilos.faixaAmarela} />
              </View>
              <Text style={estilos.textoRodape}>Apoio em cada etapa da vacinação.</Text>
            </View> : null}
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const criarEstilos = (tema: Tema) => StyleSheet.create({
  tela: { flex: 1, backgroundColor: tema.cores.identidade.superficie },
  teclado: { flex: 1 },
  areaRolagem: { flex: 1 },
  rolagem: { flexGrow: 1, justifyContent: "center", paddingVertical: tema.espacamentos.secao },
  rolagemDigitacao: { justifyContent: "flex-start", paddingVertical: tema.espacamentos.medio },
  containerDigitacao: { gap: tema.espacamentos.entreAcoes },
  container: { width: "100%", maxWidth: tema.login.larguraMaxima, alignSelf: "center", paddingHorizontal: tema.espacamentos.pagina, gap: tema.espacamentos.secao },
  apresentacao: { alignItems: "center", gap: tema.espacamentos.secao },
  logo: { backgroundColor: tema.cores.identidade.fundoLogo, borderRadius: tema.raios.balao },
  boasVindas: { alignItems: "center", gap: tema.espacamentos.medio },
  etiqueta: { color: tema.cores.marca, fontSize: tema.tipografia.tamanhos.legenda, fontWeight: tema.tipografia.pesos.forte },
  titulo: { color: tema.cores.inicio.titulo, textAlign: "center", lineHeight: tema.login.entrelinhaTitulo },
  subtitulo: { color: tema.cores.textoSecundario, fontSize: tema.tipografia.tamanhos.corpo, lineHeight: tema.tipografia.entrelinhas.corpo, textAlign: "center" },
  formulario: { gap: tema.espacamentos.entreAcoes },
  grupoCampo: { gap: tema.espacamentos.pequeno },
  rotulo: { color: tema.cores.titulo, fontSize: tema.tipografia.tamanhos.corpo, fontWeight: tema.tipografia.pesos.medio },
  campo: { flexDirection: "row", alignItems: "center", minHeight: tema.login.alturaCampo, borderWidth: tema.dimensoes.borda, borderColor: tema.cores.identidade.borda, borderRadius: tema.raios.balao, backgroundColor: tema.cores.inicio.atalho.fundo, paddingLeft: tema.espacamentos.controle, paddingRight: tema.espacamentos.minimo, gap: tema.espacamentos.medio },
  campoFocado: { borderColor: tema.cores.marca, backgroundColor: tema.cores.identidade.superficie },
  campoInvalido: { borderColor: tema.cores.conversa.erro },
  entrada: { flex: 1, minWidth: 0, minHeight: tema.login.alturaCampo, paddingVertical: tema.espacamentos.controle, paddingRight: tema.espacamentos.medio, color: tema.cores.texto, fontSize: tema.tipografia.tamanhos.corpo, outlineWidth: 0 },
  visibilidade: { width: tema.dimensoes.alturaControle, height: tema.dimensoes.alturaControle, alignItems: "center", justifyContent: "center" },
  erro: { color: tema.cores.conversa.erro, fontSize: tema.tipografia.tamanhos.auxiliar },
  botao: { minHeight: tema.login.alturaBotao, flexDirection: "row", alignItems: "center", justifyContent: "center", gap: tema.espacamentos.medio, backgroundColor: tema.cores.acoes.secundaria, borderRadius: tema.raios.circular, marginTop: tema.espacamentos.pequeno },
  textoBotao: { color: tema.cores.sobreAcao, fontSize: tema.tipografia.tamanhos.apoio, fontWeight: tema.tipografia.pesos.forte },
  pressionado: { opacity: tema.interacao.opacidadePressionado },
  rodape: { alignItems: "center", gap: tema.espacamentos.medio },
  faixa: { width: tema.inicio.larguraLogo, height: tema.espacamentos.minimo, flexDirection: "row", borderRadius: tema.raios.circular, overflow: "hidden" },
  faixaAzul: { flex: 3, backgroundColor: tema.cores.marca },
  faixaVerde: { flex: 2, backgroundColor: tema.cores.identidade.verde },
  faixaAmarela: { flex: 1, backgroundColor: tema.cores.identidade.amarelo },
  textoRodape: { color: tema.cores.textoSecundario, fontSize: tema.tipografia.tamanhos.auxiliar, textAlign: "center" }
});
